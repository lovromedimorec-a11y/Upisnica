// Dohvat podataka o knjizi po ISBN-u iz vanjskih izvora (Lovro 17.12.): Open Library i Google Books.
// NSK i KGZ dodaju se kad bude poznat službeni kanal (Z39.50/SRU); njihov web katalog se ne smije „strugati”.
// Google Books radi i bez ključa (uz dnevno ograničenje); ključ se po želji upisuje u podaci/kljucevi.json
// kao { "googleBooks": "…" } — upisuje ga djelatnik, nikad se ne šalje pregledniku.
"use strict";
const fs = require("fs");
const path = require("path");

const KLJUCEVI = path.join(__dirname, "..", "podaci", "kljucevi.json");
const spremnik = new Map(); // ISBN → { vrijeme, rezultati } (pamti se 24 h dok poslužitelj radi)

function kljuc() {
  try { return String(JSON.parse(fs.readFileSync(KLJUCEVI, "utf8")).googleBooks || "").trim(); } catch (e) { return ""; }
}

// „Ivo Andrić” → „Andrić, Ivo”; već okrenuta imena ostaju; čestice (de, von, van…) idu uz prezime.
function prezimeIme(ime) {
  ime = String(ime || "").replace(/\s+/g, " ").trim();
  if (!ime || ime.includes(",")) return ime;
  const d = ime.split(" ");
  if (d.length === 1) return ime;
  let i = d.length - 1;
  while (i > 1 && /^(de|da|di|del|della|van|von|der|den|la|le|du|dos|das)$/i.test(d[i - 1])) i--;
  return d.slice(i).join(" ") + ", " + d.slice(0, i).join(" ");
}
const godina = s => ((String(s || "").match(/\b(1[5-9]\d\d|20\d\d)\b/) || [])[1] || "");

async function dohvati(url, ms) {
  const kontrola = new AbortController(); const t = setTimeout(() => kontrola.abort(), ms || 8000);
  try {
    const r = await fetch(url, { signal: kontrola.signal, headers: { "User-Agent": "Upisnica/1.0 (unos knjiga)" } });
    if (r.status === 429) throw new Error("dnevno ograničenje upita");
    if (!r.ok) throw new Error("odgovor " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

async function openLibrary(isbn) {
  const d = await dohvati("https://openlibrary.org/api/books?bibkeys=ISBN:" + isbn + "&jscmd=data&format=json");
  const b = d["ISBN:" + isbn]; if (!b) return [];
  return [{
    src: "Open Library", isbn,
    naslov: [b.title, b.subtitle].filter(Boolean).join(": "),
    autor: prezimeIme(((b.authors || [])[0] || {}).name),
    osobe: (b.authors || []).slice(1).map(a => prezimeIme(a.name)),
    izdavac: ((b.publishers || [])[0] || {}).name || "",
    mjesto: ((b.publish_places || [])[0] || {}).name || "",
    godina: godina(b.publish_date),
    str: b.number_of_pages ? String(b.number_of_pages) : "",
    opis: "", slika: (b.cover || {}).large || (b.cover || {}).medium || "", jezik: "", // Open Library: naslovnice se smiju slobodno koristiti
  }];
}

async function googleBooks(isbn) {
  const k = kljuc();
  const d = await dohvati("https://www.googleapis.com/books/v1/volumes?q=isbn:" + isbn + (k ? "&key=" + encodeURIComponent(k) : ""));
  return (d.items || []).slice(0, 3).map(it => {
    const v = it.volumeInfo || {};
    return {
      src: "Google Books", isbn,
      naslov: [v.title, v.subtitle].filter(Boolean).join(": "),
      autor: prezimeIme((v.authors || [])[0]),
      osobe: (v.authors || []).slice(1).map(prezimeIme),
      izdavac: v.publisher || "", mjesto: "",
      godina: godina(v.publishedDate),
      str: v.pageCount ? String(v.pageCount) : "",
      opis: String(v.description || "").replace(/<[^>]+>/g, "").trim(),
      slika: "", // Googleovi uvjeti ne dopuštaju preuzimanje njihovih slika za vlastitu trgovinu (Lovro 17.12.: samo Open Library)
      jezik: v.language || "",
    };
  });
}

// Vraća { rezultati: [...], greske: { izvor: poruka } }. Prazni zapisi (bez naslova) se odbacuju.
async function traziIsbn(isbn) {
  isbn = String(isbn || "").replace(/[^0-9Xx]/g, "").toUpperCase();
  if (!/^(\d{9}[\dX]|\d{13})$/.test(isbn)) throw new Error("Neispravan ISBN.");
  const s = spremnik.get(isbn);
  if (s && Date.now() - s.vrijeme < 24 * 3600 * 1000) return s.rez;
  const izvori = { "Open Library": openLibrary, "Google Books": googleBooks };
  const rezultati = [], greske = {};
  await Promise.all(Object.keys(izvori).map(async ime => {
    try { (await izvori[ime](isbn)).filter(r => r.naslov).forEach(r => rezultati.push(r)); }
    catch (e) { greske[ime] = e.name === "AbortError" ? "ne odgovara" : e.message; }
  }));
  // Redoslijed: najpotpuniji zapis prvi.
  const bod = r => ["naslov", "autor", "izdavac", "mjesto", "godina", "str", "opis"].filter(k => r[k]).length;
  rezultati.sort((a, b) => bod(b) - bod(a));
  const rez = { rezultati, greske };
  if (!Object.keys(greske).length) spremnik.set(isbn, { vrijeme: Date.now(), rez });
  return rez;
}

// Obrnuta pretraga (Lovro 17.12., žaruljica uz ISBN): iz naslova, autora, (izdavača, godine) traže se izdanja s ISBN-om.
// Poslužitelj samo skuplja kandidate; usporedbu s našim upisom i bodovanje radi sučelje (vidi razlike).
const glavniNaslov = t => String(t || "").split(/\s[-–—]\s|:|\s\/\s|\./)[0].replace(/\s+/g, " ").trim();
const prezime = a => String(a || "").split(",")[0].trim();
const spremnikT = new Map();

// Oblik izdanja (Lovro 17.12., opcija A): e-knjige se skrivaju iz ponude, tvrdi/meki uvez boduje se prema kućici Uvez.
// E-knjiga je sigurna kad je izvor tako označi (eBook, Electronic resource, OverDrive) ili kad ISBN nosi oznaku
// distributera e-knjiga (978-1-281/282/283 Ingram MyiLibrary, 978-0-585 netLibrary).
const E_PREFIKSI = ["9781281", "9781282", "9781283", "9780585"];
function oblikIzdanja(format) {
  const f = String(format || "").toLowerCase();
  if (/e-?book|electronic|digital|online|kindle|epub|audio|cd-rom/.test(f)) return "e";
  if (/hard|cloth|tvrd|gebunden|relié|rilegato/.test(f)) return "Tvrdi";
  if (/paper|soft|mass market|broš|broch|taschenbuch|meki/.test(f)) return "Meki";
  return "";
}
function izdanjeOL(e, rad) {
  const isbn = (e.isbn_13 || [])[0] || (e.isbn_10 || [])[0] || (e.isbn || []).filter(x => x.length === 13)[0] || (e.isbn || [])[0] || "";
  return {
    src: "Open Library", isbn,
    naslov: [e.title || rad.title, e.subtitle].filter(Boolean).join(": "),
    autor: prezimeIme((rad.author_name || [])[0]),
    izdavac: (e.publishers || e.publisher || [])[0] || "",
    mjesto: (e.publish_places || e.publish_place || [])[0] || "",
    godina: godina([].concat(e.publish_date || "").join(" ")),
    str: e.number_of_pages ? String(e.number_of_pages) : (e.number_of_pages_median ? String(e.number_of_pages_median) : ""),
    oblik: oblikIzdanja(e.physical_format), eknjiga: oblikIzdanja(e.physical_format) === "e" || !!((e.identifiers || {}).overdrive),
  };
}

async function openLibraryTrazi(q) {
  const osnova = "https://openlibrary.org/search.json?title=" + encodeURIComponent(glavniNaslov(q.naslov)) + (q.autor ? "&author=" + encodeURIComponent(prezime(q.autor)) : "");
  const polja = "&fields=key,title,author_name,edition_count,editions,editions.key,editions.title,editions.subtitle,editions.isbn,editions.publisher,editions.publish_date,editions.publish_place,editions.number_of_pages_median&limit=5";
  const upiti = [dohvati(osnova + polja, 10000)];
  if (q.godina) upiti.push(dohvati(osnova + "&publish_year=" + encodeURIComponent(q.godina) + polja, 10000).catch(() => ({ docs: [] })));
  const odg = await Promise.all(upiti);
  const radovi = []; const out = [];
  odg.forEach(d => (d.docs || []).forEach(rad => {
    if (!radovi.some(r => r.key === rad.key)) radovi.push(rad);
    ((rad.editions || {}).docs || []).forEach(e => out.push(izdanjeOL(e, rad)));
  }));
  // Sva izdanja triju najboljih djela (do 200 po djelu); kod vrlo poznatih djela pomaže upit s godinom iznad.
  await Promise.all(radovi.slice(0, 3).map(async rad => {
    try { const d = await dohvati("https://openlibrary.org" + rad.key + "/editions.json?limit=200", 10000); (d.entries || []).forEach(e => out.push(izdanjeOL(e, rad))); } catch (e) { /* dovoljno je ono što je već nađeno */ }
  }));
  return out;
}

async function googleBooksTrazi(q) {
  const k = kljuc();
  const upit = 'intitle:"' + glavniNaslov(q.naslov) + '"' + (q.autor ? "+inauthor:" + prezime(q.autor) : "");
  const d = await dohvati("https://www.googleapis.com/books/v1/volumes?q=" + encodeURIComponent(upit).replace(/%2B/g, "+") + "&maxResults=20" + (k ? "&key=" + encodeURIComponent(k) : ""), 10000);
  return (d.items || []).map(it => {
    const v = it.volumeInfo || {}; const id = v.industryIdentifiers || [];
    const isbn = ((id.find(x => x.type === "ISBN_13") || id.find(x => x.type === "ISBN_10")) || {}).identifier || "";
    return { src: "Google Books", isbn, naslov: [v.title, v.subtitle].filter(Boolean).join(": "), autor: prezimeIme((v.authors || [])[0]), izdavac: v.publisher || "", mjesto: "", godina: godina(v.publishedDate), str: v.pageCount ? String(v.pageCount) : "", oblik: "", eknjiga: false };
  });
}

function isbn13(v) {
  const d = String(v || "").replace(/[^0-9X]/gi, "").toUpperCase();
  if (/^\d{13}$/.test(d)) return d;
  if (!/^\d{9}[\dX]$/.test(d)) return "";
  const b = "978" + d.slice(0, 9); let z = 0; for (let i = 0; i < 12; i++) z += Number(b[i]) * (i % 2 ? 3 : 1);
  return b + ((10 - z % 10) % 10);
}
// Vraća { rezultati: [izdanja s ISBN-om, bez duplikata], greske }.
async function traziIzdanja(q) {
  q = { naslov: String(q.naslov || "").trim(), autor: String(q.autor || "").trim(), godina: String(q.godina || "").trim() };
  if (glavniNaslov(q.naslov).length < 2) throw new Error("Za traženje ISBN-a upišite barem naslov.");
  const kljucS = JSON.stringify(q); const s = spremnikT.get(kljucS);
  if (s && Date.now() - s.vrijeme < 24 * 3600 * 1000) return s.rez;
  const izvori = { "Open Library": openLibraryTrazi, "Google Books": googleBooksTrazi };
  const sva = [], greske = {};
  await Promise.all(Object.keys(izvori).map(async ime => {
    try { (await izvori[ime](q)).forEach(r => sva.push(r)); }
    catch (e) { greske[ime] = e.name === "AbortError" ? "ne odgovara" : e.message; }
  }));
  // Isto izdanje iz više zapisa (ISBN-10 i -13, oba izvora) spaja se u jedan; prazni podaci se nadopunjuju.
  const poIsbn = new Map(); const rezultati = [];
  sva.forEach(r => {
    const d = isbn13(r.isbn); if (!d) return;
    const x = poIsbn.get(d);
    if (!x) { const n = Object.assign({}, r, { isbn: d }); poIsbn.set(d, n); rezultati.push(n); return; }
    ["naslov", "autor", "izdavac", "mjesto", "godina", "str", "oblik"].forEach(k => { if (!x[k] && r[k]) x[k] = r[k]; });
    if (r.eknjiga) x.eknjiga = true;
  });
  rezultati.forEach(r => { if (E_PREFIKSI.some(p => r.isbn.startsWith(p))) r.eknjiga = true; if (r.oblik === "e") { r.eknjiga = true; r.oblik = ""; } });
  const rez = { rezultati: rezultati.slice(0, 300), greske };
  if (!Object.keys(greske).length) spremnikT.set(kljucS, { vrijeme: Date.now(), rez });
  return rez;
}

// Preuzima naslovnicu iz Open Libraryja u podaci/skenovi (kao sirovi sken), samo s covers.openlibrary.org.
async function preuzmiNaslovnicu(url, mapa) {
  let u; try { u = new URL(String(url || "")); } catch (e) { throw new Error("Neispravna adresa naslovnice."); }
  if (u.protocol !== "https:" || u.hostname !== "covers.openlibrary.org") throw new Error("Naslovnica se preuzima samo iz Open Libraryja.");
  u.searchParams.set("default", "false"); // bez zamjenske slike kad naslovnice nema
  const kontrola = new AbortController(); const t = setTimeout(() => kontrola.abort(), 12000);
  try {
    const r = await fetch(u, { signal: kontrola.signal, redirect: "follow", headers: { "User-Agent": "Upisnica/1.0 (unos knjiga)" } });
    if (!r.ok) throw new Error("Open Library nema naslovnicu ove knjige.");
    const tip = r.headers.get("content-type") || "";
    const buf = Buffer.from(await r.arrayBuffer());
    if (!/jpe?g/.test(tip) || buf.length < 2000 || buf.length > 10 * 1024 * 1024) throw new Error("Open Library nema upotrebljivu naslovnicu.");
    const ime = "izvor-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ".jpg";
    fs.writeFileSync(path.join(mapa, ime), buf);
    return { url: "/skenovi/" + ime };
  } finally { clearTimeout(t); }
}

module.exports = { traziIsbn, traziIzdanja, prezimeIme, preuzmiNaslovnicu };
