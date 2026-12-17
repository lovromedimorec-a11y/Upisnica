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

module.exports = { traziIsbn, prezimeIme, preuzmiNaslovnicu };
