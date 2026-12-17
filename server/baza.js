// Baza podataka Upisnice: jedna SQLite datoteka u mapi podaci/.
// Koristi SQLite ugrađen u Node.js (22.13 ili noviji), bez dodatnih paketa.
"use strict";
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
let DatabaseSync;
try { ({ DatabaseSync } = require("node:sqlite")); }
catch (e) {
  console.error("Ova verzija Node.js-a (" + process.version + ") nema ugrađen SQLite. Instalirajte Node.js LTS 22.13 ili noviji s https://nodejs.org");
  process.exit(1);
}

const MAPA = path.join(__dirname, "..", "podaci");
fs.mkdirSync(MAPA, { recursive: true });
const db = new DatabaseSync(path.join(MAPA, "upisnica.sqlite"));

db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS djelatnici (
  id        INTEGER PRIMARY KEY,
  ime       TEXT NOT NULL UNIQUE,
  pin_hash  TEXT NOT NULL,
  sol       TEXT NOT NULL,
  admin     INTEGER NOT NULL DEFAULT 0,
  stvoreno  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sesije (
  token        TEXT PRIMARY KEY,
  djelatnik_id INTEGER NOT NULL REFERENCES djelatnici(id) ON DELETE CASCADE,
  istjece      TEXT NOT NULL
);

-- Artikl: stupci služe za pregled i pretragu, a "podaci" je cijeli zapis kakav koristi sučelje.
-- Nabavna cijena se namjerno ne vodi (poslovna tajna, ostaje samo u sustavu izvođača).
CREATE TABLE IF NOT EXISTS artikli (
  sku         TEXT PRIMARY KEY,
  naslov      TEXT, autor TEXT, izdavac TEXT, mjesto TEXT, godina TEXT,
  str         TEXT, format TEXT, uvez TEXT, stanje TEXT, prod TEXT,
  kat         TEXT, podkat TEXT, isbn TEXT,
  podaci      TEXT NOT NULL,
  izmijenio   TEXT,
  izmijenjeno TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS artikli_naslov ON artikli(naslov);
CREATE INDEX IF NOT EXISTS artikli_autor  ON artikli(autor);
CREATE INDEX IF NOT EXISTS artikli_isbn   ON artikli(isbn);

CREATE TABLE IF NOT EXISTS kalkulacije (
  id          INTEGER PRIMARY KEY,
  naziv       TEXT, datum TEXT, dobavljac TEXT, djelatnik TEXT, status TEXT,
  podaci      TEXT NOT NULL,
  izmijenjeno TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stavke (
  kalkulacija_id INTEGER NOT NULL REFERENCES kalkulacije(id) ON DELETE CASCADE,
  rb             INTEGER NOT NULL,
  sku            TEXT, naslov TEXT, kol INTEGER, prod TEXT, tip TEXT,
  podaci         TEXT NOT NULL,
  PRIMARY KEY (kalkulacija_id, rb)
);

-- Brojači i stanja koja nisu artikli ni kalkulacije (npr. novi autori koji čekaju indeksiranje).
CREATE TABLE IF NOT EXISTS postavke (
  kljuc     TEXT PRIMARY KEY,
  vrijednost TEXT NOT NULL
);
`);

// ---------- djelatnici i prijava ----------
function hash(pin, sol) { return crypto.scryptSync(String(pin), sol, 32).toString("hex"); }

function brojDjelatnika() { return db.prepare("SELECT COUNT(*) n FROM djelatnici").get().n; }

function dodajDjelatnika(ime, pin, admin) {
  ime = String(ime || "").trim();
  if (!ime) throw new Error("Ime je obavezno.");
  if (!/^\d{4,8}$/.test(String(pin))) throw new Error("PIN mora imati 4 do 8 znamenki.");
  const sol = crypto.randomBytes(16).toString("hex");
  db.prepare("INSERT INTO djelatnici (ime, pin_hash, sol, admin) VALUES (?, ?, ?, ?)").run(ime, hash(pin, sol), sol, admin ? 1 : 0);
}

function popisDjelatnika() { return db.prepare("SELECT ime FROM djelatnici ORDER BY ime").all().map(r => r.ime); }

function prijava(ime, pin) {
  const d = db.prepare("SELECT * FROM djelatnici WHERE ime = ?").get(String(ime || ""));
  if (!d) return null;
  const a = Buffer.from(hash(pin, d.sol), "hex"), b = Buffer.from(d.pin_hash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const token = crypto.randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sesije (token, djelatnik_id, istjece) VALUES (?, ?, datetime('now', '+12 hours'))").run(token, d.id);
  return { token, ime: d.ime, admin: !!d.admin };
}

function sesija(token) {
  if (!token) return null;
  db.prepare("DELETE FROM sesije WHERE istjece < datetime('now')").run();
  return db.prepare("SELECT d.ime, d.admin FROM sesije s JOIN djelatnici d ON d.id = s.djelatnik_id WHERE s.token = ?").get(token) || null;
}

function odjava(token) { db.prepare("DELETE FROM sesije WHERE token = ?").run(token); }

// ---------- artikli ----------
const STUPCI = ["naslov", "autor", "izdavac", "mjesto", "godina", "str", "format", "uvez", "stanje", "prod", "kat", "podkat", "isbn"];

function cisti(a) {
  const r = Object.assign({}, a);
  delete r.nab; delete r.nabavna; // nikad ne spremati nabavnu cijenu
  return r;
}

const upisArtikla = db.prepare(
  "INSERT INTO artikli (sku, " + STUPCI.join(", ") + ", podaci, izmijenio, izmijenjeno) VALUES (?, " + STUPCI.map(() => "?").join(", ") + ", ?, ?, datetime('now')) " +
  "ON CONFLICT(sku) DO UPDATE SET " + STUPCI.map(c => c + " = excluded." + c).join(", ") + ", podaci = excluded.podaci, izmijenio = excluded.izmijenio, izmijenjeno = excluded.izmijenjeno"
);

function spremiArtikl(a, tko) {
  if (!a || !a.sku) throw new Error("Artikl nema šifru.");
  a = cisti(a);
  upisArtikla.run(String(a.sku), ...STUPCI.map(c => a[c] == null ? null : String(a[c])), JSON.stringify(a), tko || null);
}

function sviArtikli() { return db.prepare("SELECT podaci FROM artikli ORDER BY sku").all().map(r => JSON.parse(r.podaci)); }
function brojArtikala() { return db.prepare("SELECT COUNT(*) n FROM artikli").get().n; }

// ---------- kalkulacije ----------
function spremiKalkulaciju(k) {
  if (!k || k.id == null) throw new Error("Kalkulacija nema broj.");
  const zapis = Object.assign({}, k); delete zapis.mine; // "moja" ovisi o tome tko gleda
  const stavke = (zapis.items || []).map(cisti);
  zapis.items = stavke;
  db.exec("BEGIN");
  try {
    db.prepare(
      "INSERT INTO kalkulacije (id, naziv, datum, dobavljac, djelatnik, status, podaci, izmijenjeno) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now')) " +
      "ON CONFLICT(id) DO UPDATE SET naziv = excluded.naziv, datum = excluded.datum, dobavljac = excluded.dobavljac, djelatnik = excluded.djelatnik, status = excluded.status, podaci = excluded.podaci, izmijenjeno = excluded.izmijenjeno"
    ).run(Number(zapis.id), zapis.naziv || null, zapis.datum || null, zapis.dob || null, zapis.user || null, zapis.status || null, JSON.stringify(zapis));
    db.prepare("DELETE FROM stavke WHERE kalkulacija_id = ?").run(Number(zapis.id));
    const ins = db.prepare("INSERT INTO stavke (kalkulacija_id, rb, sku, naslov, kol, prod, tip, podaci) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    stavke.forEach((s, i) => ins.run(Number(zapis.id), i + 1, s.sku || null, s.naslov || null, Number(s.kol) || 1, s.prod || null, s.tip || null, JSON.stringify(s)));
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
}

// Brisanje novog artikla koji je uklonjen iz otvorene kalkulacije (Lovro 17.12., opcija A).
// Briše se samo artikl nastao u Upisnici (ima broj kalkulacije) i samo ako ga nijedna kalkulacija više ne navodi.
function obrisiNoviArtikl(sku) {
  const r = db.prepare("SELECT podaci FROM artikli WHERE sku = ?").get(String(sku)); if (!r) return false;
  const a = JSON.parse(r.podaci); if (a.kalk == null) return false;
  if (db.prepare("SELECT COUNT(*) n FROM stavke WHERE sku = ?").get(String(sku)).n) return false;
  db.prepare("DELETE FROM artikli WHERE sku = ?").run(String(sku)); return true;
}
function obrisiKalkulaciju(id) { db.prepare("DELETE FROM kalkulacije WHERE id = ?").run(Number(id)); }

function statusKalkulacije(id) { const r = db.prepare("SELECT status FROM kalkulacije WHERE id = ?").get(Number(id)); return r ? r.status : null; }

function sveKalkulacije() { return db.prepare("SELECT podaci FROM kalkulacije ORDER BY id DESC").all().map(r => JSON.parse(r.podaci)); }

// ---------- postavke ----------
function postavka(k, zadano) {
  const r = db.prepare("SELECT vrijednost FROM postavke WHERE kljuc = ?").get(k);
  return r ? JSON.parse(r.vrijednost) : zadano;
}
function spremiPostavku(k, v) {
  db.prepare("INSERT INTO postavke (kljuc, vrijednost) VALUES (?, ?) ON CONFLICT(kljuc) DO UPDATE SET vrijednost = excluded.vrijednost").run(k, JSON.stringify(v));
}

// Najveća šifra i broj kalkulacije u bazi, da novi brojevi nikad ne pregaze postojeće.
function sljedeciBrojevi() {
  const s = db.prepare("SELECT MAX(CAST(sku AS INTEGER)) m FROM artikli").get().m || 0;
  const k = db.prepare("SELECT MAX(id) m FROM kalkulacije").get().m || 0;
  return { nextSku: Math.max(s + 1, postavka("nextSku", 0)), nextK: Math.max(k + 1, postavka("nextK", 1)) };
}

function uTransakciji(fn) {
  db.exec("BEGIN");
  try { const r = fn(); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; }
}

module.exports = {
  brojDjelatnika, dodajDjelatnika, popisDjelatnika, prijava, sesija, odjava,
  spremiArtikl, sviArtikli, brojArtikala,
  spremiKalkulaciju, obrisiKalkulaciju, obrisiNoviArtikl, sveKalkulacije, statusKalkulacije,
  postavka, spremiPostavku, sljedeciBrojevi, uTransakciji,
};
