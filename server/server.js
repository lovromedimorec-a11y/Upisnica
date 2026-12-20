// Upisnica – lokalni poslužitelj.
// Pokretanje: node server/server.js   (ili dvoklik na pokreni.bat na Windowsima)
// Zatim u pregledniku: http://localhost:8080
"use strict";
process.removeAllListeners("warning"); // SQLite u Node.js javlja "experimental" upozorenje
const http = require("http");
const fs = require("fs");
const path = require("path");
const baza = require("./baza");
const { pretvori } = require("./pretvorba");
const { traziIsbn, traziIzdanja, preuzmiNaslovnicu } = require("./isbn");
const { predloziKategoriju } = require("./kategorija");
const { simuliraniSken, trajanje } = require("./simulacija");
const { spawn } = require("child_process");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 8080;
// Zadano je aplikacija dostupna samo na ovom računalu. Za pristup s drugih računala
// u lokalnoj mreži pokrenite s MREZA=1 (vidi README).
const HOST = process.env.MREZA === "1" ? "0.0.0.0" : "127.0.0.1";
const JAVNO = path.join(__dirname, "..", "public");
const SKICA = path.join(__dirname, "..", "sucelje", "Upisnica.dc.html");
const SKENOVI = path.join(__dirname, "..", "podaci", "skenovi");
fs.mkdirSync(SKENOVI, { recursive: true });

// Naslovnice: izrezana naslovnica čeka u podaci/naslovnice-cekanje/<kalkulacija>/<šifra>.jpg
// i tek kad se kalkulacija završi prelazi u podaci/naslovnice/<šifra>.jpg, i to samo ako je
// artikl još u kalkulaciji (Lovro, 10. 12.). Sirovi skenovi brišu se nakon reza ili nakon 24 sata.
const CEKANJE = path.join(__dirname, "..", "podaci", "naslovnice-cekanje");
const NASLOVNICE = path.join(__dirname, "..", "podaci", "naslovnice");
fs.mkdirSync(CEKANJE, { recursive: true });
fs.mkdirSync(NASLOVNICE, { recursive: true });
for (const f of fs.readdirSync(SKENOVI)) {
  const p = path.join(SKENOVI, f);
  try { if (Date.now() - fs.statSync(p).mtimeMs > 24 * 3600 * 1000) fs.unlinkSync(p); } catch (e) { }
}
const SIFRA = /^[\w-]{1,40}$/;
function zavrsiNaslovnice(k) {
  const mapa = path.join(CEKANJE, String(Number(k.id)));
  if (!fs.existsSync(mapa)) return;
  const sifre = new Set((k.items || []).map(a => String(a.sku)));
  let n = 0;
  for (const f of fs.readdirSync(mapa)) {
    const cijelo = f.replace(/\.jpg$/, ""), m = /^(.+)(-[2-5])\.jpg$/.exec(f);
    const [sku, nastavak] = sifre.has(cijelo) ? [cijelo, ""] : m ? [m[1], m[2]] : [cijelo, ""];
    if (sifre.has(sku) && SIFRA.test(sku)) { fs.copyFileSync(path.join(mapa, f), path.join(NASLOVNICE, sku + nastavak + ".jpg")); n++; }
  }
  fs.rmSync(mapa, { recursive: true, force: true });
  console.log("Kalkulacija " + k.id + " završena: spremljeno slika " + n + ".");
}
function odbaciNaslovnice(id) { fs.rmSync(path.join(CEKANJE, String(Number(id))), { recursive: true, force: true }); }

// Postavke skenera za ovo računalo (podaci/skener.json). Skeneri kreću s različitih strana stakla,
// pa se sken po potrebi okreće: "okret": 0 (zadano) ili 180 (npr. Canon CanoScan LiDE 400).
const POSTAVKE_SKENERA = path.join(__dirname, "..", "podaci", "skener.json");
if (!fs.existsSync(POSTAVKE_SKENERA)) fs.writeFileSync(POSTAVKE_SKENERA, JSON.stringify({ okret: 0 }, null, 2) + "\n");
// Opcije skenera (Lovro 11.12.): djelatnik ih mijenja u Upisnici (lijevi stupac → Opcije skenera).
const SKENER_ZADANO = { uredjaj: "", okret: 0, zrcalo: false, kutReza: "auto", dpiN: "75", dpiO: "300", dpiX: "150", rezerva: "1", sivo: true, profili: {} };
const KUTEVI = ["auto", "GL", "GD", "DL", "DD"];
// Profil jednog skenera: samo poznate postavke s dopuštenim vrijednostima.
function cistiProfil(b) {
  const p = {}, dpi = v => ["75", "150", "300", "600"].includes(String(v)) ? String(v) : null;
  if ([0, 90, 180, 270].includes(Number(b.okret))) p.okret = Number(b.okret);
  if (typeof b.zrcalo === "boolean") p.zrcalo = b.zrcalo;
  if (KUTEVI.includes(b.kutReza)) p.kutReza = b.kutReza;
  ["dpiN", "dpiO", "dpiX"].forEach(k => { if (dpi(b[k])) p[k] = dpi(b[k]); });
  const r = parseFloat(String(b.rezerva).replace(",", ".")); if (r >= 0 && r <= 5) p.rezerva = String(r);
  if (typeof b.sivo === "boolean") p.sivo = b.sivo;
  return p;
}
function postavkeSkenera() {
  let s = {}; try { s = JSON.parse(fs.readFileSync(POSTAVKE_SKENERA, "utf8")) || {}; } catch (e) { }
  return Object.assign({}, SKENER_ZADANO, s);
}
function spremiPostavkeSkenera(b) {
  const p = postavkeSkenera();
  if (typeof b.uredjaj === "string" && b.uredjaj.length < 300) p.uredjaj = b.uredjaj;
  Object.assign(p, cistiProfil(b));
  if (b.profili && typeof b.profili === "object") {
    const prof = {};
    Object.keys(b.profili).slice(0, 20).forEach(id => { if (id.length < 300 && b.profili[id] && typeof b.profili[id] === "object") prof[id] = cistiProfil(b.profili[id]); });
    p.profili = prof;
  }
  fs.writeFileSync(POSTAVKE_SKENERA, JSON.stringify(p, null, 2) + "\n");
  return p;
}
// Trajanje skenova (za traku napretka): po DPI-ju zadnjih 8 skenova, visina u cm i trajanje u s.
function zapamtiTrajanje(dpi, visina, sekunde) {
  try {
    let s = {}; try { s = JSON.parse(fs.readFileSync(POSTAVKE_SKENERA, "utf8")) || {}; } catch (e) { }
    const vr = s.vremena || {}, k = String(dpi);
    vr[k] = (vr[k] || []).concat([{ v: Math.round(visina * 10) / 10, t: Math.round(sekunde * 10) / 10 }]).slice(-8);
    s.vremena = vr;
    fs.writeFileSync(POSTAVKE_SKENERA, JSON.stringify(s, null, 2) + "\n");
  } catch (e) { console.log("Trajanje skena nije zapamćeno: " + e.message); }
}
function popisSkenera() {
  return new Promise((ok, ne) => {
    if (process.platform !== "win32") return ok([]);
    const ps = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "skener.ps1"), "-Popis"], { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "";
    ps.stdout.on("data", d => { out += d.toString("utf8"); }); ps.stderr.on("data", d => { err += d.toString("utf8"); });
    const rok = setTimeout(() => ps.kill(), 30000);
    ps.on("close", code => { clearTimeout(rok);
      if (code !== 0) return ne(new Error((err.trim().split(/\r?\n/).pop()) || "Popis skenera nije dostupan."));
      ok(out.split(/\r?\n/).filter(r => r.startsWith("UREDJAJ:")).map(r => { const [id, naziv] = r.slice(8).split("|"); return { id: id.trim(), naziv: (naziv || id).trim() }; }));
    });
  });
}
function okretSkena() {
  try { const o = Number(JSON.parse(fs.readFileSync(POSTAVKE_SKENERA, "utf8")).okret) || 0; return [0, 90, 180, 270].includes(o) ? o : 0; }
  catch (e) { return 0; }
}

// Skeniranje: PowerShell skripta upravlja skenerom preko Windows WIA i sprema JPEG u podaci/skenovi.
let skeniranjeUTijeku = false, trenutniSken = null;
// Esc tijekom skeniranja: prekida skeniranje bez slike (WIA ne predaje djelomičnu sliku).
function prekiniSken() { if (trenutniSken) { trenutniSken.prekinut = true; trenutniSken.kill(); return true; } return false; }
// Simulirani skener (Lovro 20.12.): kad skener nije priključen ili aplikacija ne radi na Windowsima,
// Upisnica sama „skenira” (server/simulacija.js), s trajanjem kao pravi skener; Esc prekida jednako.
const simTekstovi = new Map(); // sken stražnje korice → njegov tekst (OCR izvan Windowsa)
function simuliraj(dpi, sirina, visina, podaci) {
  return new Promise((ok, ne) => {
    if (skeniranjeUTijeku) return ne(new Error("Skeniranje je već u tijeku."));
    skeniranjeUTijeku = true;
    const p = postavkeSkenera();
    const r = simuliraniSken({ dpi, sirina, visina, okret: okretSkena(), zrcalo: !!p.zrcalo, podaci: podaci || {} });
    const ime = "sim-" + Date.now() + "-" + crypto.randomBytes(4).toString("hex") + ".svg";
    const sek = trajanje(dpi, visina);
    console.log("SIMULACIJA skenera (skener nije spojen): " + ((podaci && podaci.vrsta) || "sken") + " na " + dpi + " DPI, " + sek.toFixed(1) + " s…");
    const kraj = () => { skeniranjeUTijeku = false; trenutniSken = null; };
    const t = setTimeout(() => {
      kraj();
      fs.writeFileSync(path.join(SKENOVI, ime), r.svg);
      if (r.tekst) simTekstovi.set("/skenovi/" + ime, r.tekst);
      ok({ url: "/skenovi/" + ime, w: r.w, h: r.h, dpi, sim: true });
    }, sek * 1000);
    trenutniSken = { kill() { clearTimeout(t); kraj(); console.log("Simulirano skeniranje prekinuto (Esc)."); ne(Object.assign(new Error("Skeniranje prekinuto."), { prekinuto: true })); } };
  });
}
function skeniraj(dpi, sirina, visina, sivo, podaci) {
  if (process.platform !== "win32") return simuliraj(dpi, sirina, visina, podaci);
  return skenirajWia(dpi, sirina, visina, sivo).catch(e => {
    if (!e.prekinuto && /nije pronađen/i.test(e.message)) return simuliraj(dpi, sirina, visina, podaci);
    throw e;
  });
}
function skenirajWia(dpi, sirina, visina, sivo) {
  return new Promise((ok, ne) => {
    if (skeniranjeUTijeku) return ne(new Error("Skeniranje je već u tijeku."));
    skeniranjeUTijeku = true;
    const osnova = Date.now() + "-" + crypto.randomBytes(4).toString("hex");
    const izlaz = path.join(SKENOVI, osnova); // skripta dodaje nastavak (.jpg, .png ili .bmp)
    // stdin mora biti zatvoren: PowerShell pokrenut s preusmjerenim ulazom inače čeka unos i nikad ne završi.
    const pocetak = Date.now();
    console.log("Skeniranje na " + dpi + " DPI" + (visina ? " (površina " + sirina + " × " + visina + " cm)" : " (cijelo staklo)") + "…");
    const ps = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "skener.ps1"), "-Dpi", String(dpi), "-Izlaz", izlaz, "-Okret", String(okretSkena()), "-Sirina", String(sirina || 0), "-Visina", String(visina || 0)].concat(postavkeSkenera().uredjaj ? ["-Uredjaj", postavkeSkenera().uredjaj] : [], sivo ? ["-Sivo"] : []),
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    trenutniSken = ps;
    let izlazTekst = "", greskaTekst = "", gotovo = false;
    ps.stdout.on("data", d => { izlazTekst += d.toString("utf8"); });
    ps.stderr.on("data", d => { greskaTekst += d.toString("utf8"); });
    const kraj = (e) => {
      if (gotovo) return; gotovo = true; clearTimeout(rok); skeniranjeUTijeku = false; trenutniSken = null;
      if (ps.prekinut) { console.log("Skeniranje prekinuto (Esc)."); return ne(Object.assign(new Error("Skeniranje prekinuto."), { prekinuto: true })); }
      const s = ((Date.now() - pocetak) / 1000).toFixed(1);
      const m = izlazTekst.match(/DATOTEKA:(.+)/);
      const ime = m ? path.basename(m[1].trim()) : "";
      const v = izlazTekst.match(/VELICINA:(\d+)x(\d+)/);
      if (!e && ime && fs.existsSync(path.join(SKENOVI, ime)) && v) zapamtiTrajanje(dpi, Number(v[2]) / dpi * 2.54, (Date.now() - pocetak) / 1000);
      if (!e && ime && fs.existsSync(path.join(SKENOVI, ime))) { console.log("Sken gotov za " + s + " s: " + ime + (v ? " | slika " + v[1] + "×" + v[2] + " točaka = " + (v[1] / dpi * 2.54).toFixed(1) + " × " + (v[2] / dpi * 2.54).toFixed(1) + " cm" : "")); return ok({ url: "/skenovi/" + ime, w: v ? Number(v[1]) : 0, h: v ? Number(v[2]) : 0, dpi }); }
      const poruka = (greskaTekst || "").trim().split(/\r?\n/).filter(Boolean).pop() || (e && e.message) || "Skeniranje nije uspjelo.";
      console.log("Skeniranje nije uspjelo (" + s + " s): " + poruka + (izlazTekst.trim() ? " | " + izlazTekst.trim() : ""));
      ne(new Error(poruka));
    };
    const rok = setTimeout(() => { ps.kill(); kraj(new Error("Skener nije odgovorio u 90 sekundi.")); }, 90000);
    ps.on("error", kraj);
    ps.on("close", code => kraj(code === 0 ? null : new Error("Skeniranje nije uspjelo (kod " + code + ").")));
  });
}

// OCR stražnje korice: preglednik pošalje označeni dio skena (300 DPI), poslužitelj ga čita ugrađenim Windows OCR-om (server/ocr.ps1).
// Redci se spajaju u odlomke (Lovro 11.12., opcija A): gdje je na korici veći razmak između redaka,
// u Opisu je prazan red. Riječi prelomljene crticom na kraju retka spajaju se natrag.
function slozenTekst(t) {
  const redci = String(t || "").split(/\r?\n/).map(r => {
    const m = /^(\d+)\t(\d+)\t(.*)$/.exec(r);
    return m ? { y: Number(m[1]), h: Number(m[2]), t: m[3].trim() } : { y: null, h: 0, t: r.trim() };
  }).filter(r => r.t);
  const visine = redci.map(r => r.h).filter(h => h > 0).sort((a, b) => a - b);
  const h = visine.length ? visine[Math.floor(visine.length / 2)] : 0; // uobičajena visina retka
  const koraci = [];
  for (let i = 1; i < redci.length; i++) if (redci[i].y !== null && redci[i - 1].y !== null) koraci.push(redci[i].y - redci[i - 1].y);
  const uobicajeni = koraci.filter(k => k > 0).sort((a, b) => a - b)[Math.floor(koraci.filter(k => k > 0).length / 2)] || 0;
  const odlomci = [];
  let out = "";
  redci.forEach((r, i) => {
    const p = redci[i - 1];
    const korak = p && r.y !== null && p.y !== null ? r.y - p.y : 0;
    const noviOdlomak = p && h > 0 && uobicajeni > 0 && (korak > uobicajeni * 1.45 || korak < 0);
    if (noviOdlomak && out) { odlomci.push(out); out = ""; }
    if (!out) { out = r.t; return; }
    if (/[A-Za-zČĆŽŠĐčćžšđ]-$/.test(out) && /^[a-zčćžšđ]/.test(r.t)) out = out.slice(0, -1) + r.t;
    else out += " " + r.t;
  });
  if (out) odlomci.push(out);
  return odlomci.map(o => o.replace(/\s+/g, " ").trim()).join("\n\n");
}
function prepoznaj(dataUrl) {
  const m = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if (!m) return Promise.reject(new Error("Označeni dio skena nije ispravna slika."));
  const slika = path.join(SKENOVI, "ocr-" + Date.now() + (m[1] === "png" ? ".png" : ".jpg"));
  fs.mkdirSync(SKENOVI, { recursive: true });
  fs.writeFileSync(slika, Buffer.from(m[2], "base64"));
  return new Promise((ok, ne) => {
    const izlaz = slika + ".txt";
    const pocetak = Date.now();
    console.log("Prepoznavanje teksta…");
    const ps = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "ocr.ps1"), "-Slika", slika, "-Izlaz", izlaz],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "";
    ps.stdout.on("data", d => { out += d.toString("utf8"); });
    ps.stderr.on("data", d => { err += d.toString("utf8"); });
    const rok = setTimeout(() => ps.kill(), 60000);
    ps.on("close", code => {
      clearTimeout(rok);
      let tekst = null;
      try { tekst = fs.readFileSync(izlaz, "utf8"); } catch (e) { }
      fs.rm(slika, { force: true }, () => {}); fs.rm(izlaz, { force: true }, () => {});
      const s = ((Date.now() - pocetak) / 1000).toFixed(1);
      const upozorenje = /UPOZORENJE: hrvatski OCR nije instaliran/.test(err);
      if (code === 0 && tekst !== null) {
        console.log("Tekst prepoznat za " + s + " s (" + ((out.match(/JEZIK:(\S+)/) || [])[1] || "?") + ").");
        return ok({ tekst: slozenTekst(tekst), bezHrvatskog: upozorenje });
      }
      const poruka = err.trim().split(/\r?\n/).filter(r => r && !/^UPOZORENJE/.test(r)).pop() || "Prepoznavanje teksta nije uspjelo.";
      console.log("OCR nije uspio (" + s + " s): " + poruka);
      ne(new Error(poruka));
    });
  });
}

const VRSTE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

// Sučelje se prevodi iz skice pri prvom zahtjevu i ponovo kad se skica promijeni.
let prijevod = null, prijevodVrijeme = 0;
function sucelje() {
  const t = fs.statSync(SKICA).mtimeMs;
  if (!prijevod || t !== prijevodVrijeme) { prijevod = pretvori(SKICA); prijevodVrijeme = t; }
  return prijevod;
}

function posalji(res, status, tijelo, vrsta, dodatno) {
  res.writeHead(status, Object.assign({ "Content-Type": vrsta || "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }, dodatno || {}));
  res.end(typeof tijelo === "string" || Buffer.isBuffer(tijelo) ? tijelo : JSON.stringify(tijelo));
}

function kolacic(req, ime) {
  const m = (req.headers.cookie || "").split(/;\s*/).find(c => c.startsWith(ime + "="));
  return m ? decodeURIComponent(m.slice(ime.length + 1)) : null;
}

function citajJson(req) {
  return new Promise((ok, ne) => {
    if (!/^application\/json/.test(req.headers["content-type"] || "")) return ne(new Error("Očekuje se JSON."));
    const dijelovi = []; let n = 0;
    req.on("data", d => { n += d.length; if (n > 50 * 1024 * 1024) { ne(new Error("Prevelik zahtjev.")); req.destroy(); } else dijelovi.push(d); });
    req.on("end", () => { try { ok(JSON.parse(Buffer.concat(dijelovi).toString("utf8") || "{}")); } catch (e) { ne(new Error("Neispravan JSON.")); } });
    req.on("error", ne);
  });
}

function postaviSesiju(res, token) {
  return { "Set-Cookie": "upisnica=" + token + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200" };
}

const POSTAVKE = ["pendAut", "pendIzd", "autoriNovi", "izdNovi", "indeksi"];

async function api(req, res, put) {
  const token = kolacic(req, "upisnica");
  const ja = baza.sesija(token);

  if (req.method === "GET" && put === "/api/stanje") {
    return posalji(res, 200, { prijavljen: ja ? { ime: ja.ime, admin: !!ja.admin } : null, prviPut: baza.brojDjelatnika() === 0, djelatnici: baza.popisDjelatnika() });
  }
  if (req.method === "POST" && put === "/api/prvi-djelatnik") {
    if (baza.brojDjelatnika() > 0) return posalji(res, 403, { greska: "Prvi djelatnik već postoji." });
    const b = await citajJson(req);
    baza.dodajDjelatnika(b.ime, b.pin, true);
    const p = baza.prijava(b.ime, b.pin);
    return posalji(res, 200, { ime: p.ime, admin: p.admin }, null, postaviSesiju(res, p.token));
  }
  if (req.method === "POST" && put === "/api/prijava") {
    const b = await citajJson(req);
    const p = baza.prijava(b.ime, b.pin);
    if (!p) return posalji(res, 401, { greska: "Pogrešno ime ili PIN." });
    return posalji(res, 200, { ime: p.ime, admin: p.admin }, null, postaviSesiju(res, p.token));
  }
  if (req.method === "POST" && put === "/api/odjava") {
    if (token) baza.odjava(token);
    return posalji(res, 200, { ok: true }, null, { "Set-Cookie": "upisnica=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" });
  }

  if (!ja) return posalji(res, 401, { greska: "Niste prijavljeni." });

  if (req.method === "GET" && put === "/api/podaci") {
    const postavke = {}; POSTAVKE.forEach(k => { postavke[k] = baza.postavka(k, k.endsWith("Novi") ? [] : {}); });
    return posalji(res, 200, { artikli: baza.sviArtikli(), kalkulacije: baza.sveKalkulacije(), postavke, brojevi: baza.sljedeciBrojevi(), skener: postavkeSkenera() });
  }
  if (req.method === "POST" && put === "/api/pocetni-podaci") {
    if (baza.brojArtikala() > 0) return posalji(res, 409, { greska: "Baza već ima artikle." });
    const b = await citajJson(req);
    baza.uTransakciji(() => (b.artikli || []).forEach(a => baza.spremiArtikl(a, "početni uvoz")));
    return posalji(res, 200, { uvezeno: (b.artikli || []).length });
  }
  if (req.method === "POST" && put === "/api/promjene") {
    const b = await citajJson(req);
    baza.uTransakciji(() => {
      (b.artikli || []).forEach(a => baza.spremiArtikl(a, ja.ime));
      (b.obrisaneKalkulacije || []).forEach(id => baza.obrisiKalkulaciju(id));
      Object.keys(b.postavke || {}).forEach(k => { if (POSTAVKE.includes(k) || k === "nextSku" || k === "nextK") baza.spremiPostavku(k, b.postavke[k]); });
    });
    (b.obrisaneKalkulacije || []).forEach(id => odbaciNaslovnice(id));
    (b.kalkulacije || []).forEach(k => {
      const prije = baza.statusKalkulacije(k.id);
      baza.spremiKalkulaciju(k);
      if (k.status === "Završena" && prije !== "Završena") zavrsiNaslovnice(k);
    });
    (b.obrisaniArtikli || []).forEach(sku => baza.obrisiNoviArtikl(sku)); // nakon kalkulacija, da stavka više ne postoji
    return posalji(res, 200, { ok: true });
  }
  if (req.method === "POST" && put === "/api/ocr") {
    const b = await citajJson(req);
    // Sken stražnje korice ostaje dok je OCR tab otvoren (više polja); briše se kad se tab zatvori (/api/sken-obrisi).
    // Simulirani sken izvan Windowsa (nema Windows OCR-a): vraća se tekst nacrtan na simuliranoj korici.
    if (process.platform !== "win32" && simTekstovi.has(String(b.sken || ""))) return posalji(res, 200, { tekst: simTekstovi.get(String(b.sken)), sim: true });
    try { return posalji(res, 200, await prepoznaj(b.slika)); }
    catch (e) { return posalji(res, 500, { greska: e.message }); }
  }
  if (req.method === "POST" && put === "/api/sken-obrisi") {
    const b = await citajJson(req);
    const sken = /^\/skenovi\/([\w-]+\.(jpg|png|bmp|svg))$/.exec(String(b.sken || ""));
    if (sken) fs.rm(path.join(SKENOVI, sken[1]), { force: true }, () => {});
    return posalji(res, 200, { ok: true });
  }
  if (req.method === "POST" && put === "/api/naslovnica") {
    const b = await citajJson(req);
    const kalk = Number(b.kalk), sku = String(b.sku || "");
    if (!Number.isInteger(kalk) || !SIFRA.test(sku)) return posalji(res, 400, { greska: "Neispravna kalkulacija ili šifra." });
    if (baza.statusKalkulacije(kalk) === "Završena") return posalji(res, 409, { greska: "Kalkulacija je već završena." });
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.jpeg || ""));
    if (!m) return posalji(res, 400, { greska: "Naslovnica mora biti JPEG." });
    const mapa = path.join(CEKANJE, String(kalk));
    fs.mkdirSync(mapa, { recursive: true });
    const broj = Number(b.broj) || 1; // 1 = naslovnica (šifra.jpg), 2–5 = dodatni skenovi (šifra-2.jpg …)
    if (![1, 2, 3, 4, 5].includes(broj)) return posalji(res, 400, { greska: "Neispravan broj skena." });
    fs.writeFileSync(path.join(mapa, sku + (broj > 1 ? "-" + broj : "") + ".jpg"), Buffer.from(m[1], "base64"));
    const sken = /^\/skenovi\/([\w-]+\.(jpg|png|bmp|svg))$/.exec(String(b.sken || ""));
    if (sken) fs.rm(path.join(SKENOVI, sken[1]), { force: true }, () => {});
    return posalji(res, 200, { ok: true });
  }
  if (req.method === "GET" && put.startsWith("/naslovnice/")) {
    const m = /^\/naslovnice\/([\w-]{1,40})\.jpg$/.exec(put);
    if (!m) return posalji(res, 404, { greska: "Nema naslovnice." });
    return fs.readFile(path.join(NASLOVNICE, m[1] + ".jpg"), (e, d) => e ? posalji(res, 404, { greska: "Nema naslovnice." }) : posalji(res, 200, d, "image/jpeg"));
  }
  if (req.method === "POST" && put === "/api/skeniraj") {
    const b = await citajJson(req);
    const dpi = Number(b.dpi);
    if (![75, 150, 300, 600].includes(dpi)) return posalji(res, 400, { greska: "Nepodržan DPI." });
    const cm = v => { const n = Number(v); return n > 0 && n < 60 ? Math.round(n * 10) / 10 : 0; };
    try { return posalji(res, 200, Object.assign(await skeniraj(dpi, cm(b.sirina), cm(b.visina), b.sivo === true, b.sim && typeof b.sim === "object" ? b.sim : null), { okret: okretSkena(), zrcalo: !!postavkeSkenera().zrcalo, vremena: postavkeSkenera().vremena || {} })); }
    catch (e) { return posalji(res, e.prekinuto ? 409 : 500, { greska: e.message, prekinuto: !!e.prekinuto }); }
  }
  if (req.method === "POST" && put === "/api/naslovnica-izvor") {
    try { return posalji(res, 200, await preuzmiNaslovnicu((await citajJson(req)).url, SKENOVI)); }
    catch (e) { return posalji(res, 400, { greska: e.name === "AbortError" ? "Open Library ne odgovara." : e.message }); }
  }
  if (req.method === "GET" && put === "/api/isbn") {
    try { return posalji(res, 200, await traziIsbn(new URL(req.url, "http://x").searchParams.get("isbn"))); }
    catch (e) { return posalji(res, 400, { greska: e.message }); }
  }
  if (req.method === "POST" && put === "/api/kategorija") {
    const b = await citajJson(req);
    try { return posalji(res, 200, await predloziKategoriju(b.knjiga, b.popis)); }
    catch (e) { return posalji(res, e.bezKljuca ? 409 : 400, { greska: e.name === "AbortError" ? "AI ne odgovara." : e.message, bezKljuca: !!e.bezKljuca }); }
  }
  if (req.method === "GET" && put === "/api/isbn-trazi") {
    const sp = new URL(req.url, "http://x").searchParams;
    try { return posalji(res, 200, await traziIzdanja({ naslov: sp.get("naslov"), autor: sp.get("autor"), godina: sp.get("godina") })); }
    catch (e) { return posalji(res, 400, { greska: e.message }); }
  }
  if (req.method === "GET" && put === "/api/skener-uredjaji") {
    try { return posalji(res, 200, { uredjaji: await popisSkenera() }); }
    catch (e) { return posalji(res, 500, { greska: e.message }); }
  }
  if (req.method === "POST" && put === "/api/skener-postavke") {
    return posalji(res, 200, { postavke: spremiPostavkeSkenera(await citajJson(req)) });
  }
  if (req.method === "POST" && put === "/api/skeniraj-prekid") {
    return posalji(res, 200, { prekinuto: prekiniSken() });
  }
  if (req.method === "GET" && put.startsWith("/skenovi/")) {
    const ime = put.slice("/skenovi/".length);
    const m = ime.match(/^[\w-]+\.(jpg|png|bmp|svg)$/);
    if (!m) return posalji(res, 404, { greska: "Nema skena." });
    const vrsta = { jpg: "image/jpeg", png: "image/png", bmp: "image/bmp", svg: "image/svg+xml" }[m[1]];
    return fs.readFile(path.join(SKENOVI, ime), (e, d) => e ? posalji(res, 404, { greska: "Nema skena." }) : posalji(res, 200, d, vrsta));
  }
  if (req.method === "POST" && put === "/api/djelatnici") {
    if (!ja.admin) return posalji(res, 403, { greska: "Samo administrator dodaje djelatnike." });
    const b = await citajJson(req);
    baza.dodajDjelatnika(b.ime, b.pin, !!b.admin);
    return posalji(res, 200, { ok: true });
  }
  return posalji(res, 404, { greska: "Nepoznat zahtjev." });
}

function datoteka(res, put) {
  if (put === "/") put = "/index.html";
  if (put === "/favicon.ico") { res.writeHead(204); return res.end(); }
  if (put === "/sucelje.js") return posalji(res, 200, sucelje().js, VRSTE[".js"]);
  if (put === "/sucelje.css") return posalji(res, 200, sucelje().css, VRSTE[".css"]);
  const p = path.normalize(path.join(JAVNO, put));
  if (!p.startsWith(JAVNO + path.sep)) return posalji(res, 403, "Zabranjeno", "text/plain");
  fs.readFile(p, (e, d) => {
    if (e) return posalji(res, 404, "Nema datoteke", "text/plain; charset=utf-8");
    posalji(res, 200, d, VRSTE[path.extname(p)] || "application/octet-stream");
  });
}

const server = http.createServer(async (req, res) => {
  let put;
  try { put = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch (e) { return posalji(res, 400, "Neispravna adresa", "text/plain"); }
  try {
    if (put.startsWith("/api/") || put.startsWith("/skenovi/") || put.startsWith("/naslovnice/")) return await api(req, res, put);
    if (req.method !== "GET") return posalji(res, 405, "Nije dopušteno", "text/plain");
    return datoteka(res, put);
  } catch (e) {
    console.error(e);
    return posalji(res, 400, { greska: e.message || "Greška." });
  }
});

server.listen(PORT, HOST, () => {
  console.log("Upisnica radi: http://localhost:" + PORT + (HOST === "0.0.0.0" ? "  (dostupna i drugim računalima u mreži)" : ""));
  console.log("Za zaustavljanje zatvorite ovaj prozor ili pritisnite Ctrl+C.");
});
