// Žaruljica uz Kategoriju (Lovro 17.12.): kad naša baza nema siguran prijedlog, AI (Claude) bira podkategoriju
// isključivo s našeg popisa. Rezultat se odmah upisuje u kućice; djelatnik ga po potrebi ispravi.
// API ključ upisuje djelatnik sam u podaci/kljucevi.json kao { "anthropic": "…" }; nikad se ne šalje pregledniku.
// Poziv ide izravno na HTTP sučelje (fetch), jer aplikacija namjerno nema npm paketa (pokreni.bat bez instalacije).
"use strict";
const fs = require("fs");
const path = require("path");

const KLJUCEVI = path.join(__dirname, "..", "podaci", "kljucevi.json");
const MODEL = "claude-opus-5-5";

function kljuc() {
  try { return String(JSON.parse(fs.readFileSync(KLJUCEVI, "utf8")).anthropic || "").trim(); } catch (e) { return ""; }
}
const imaKljuc = () => !!kljuc();

// knjiga: { naslov, autor, izdavac, godina, opis }; popis: [[šifra, naziv], …] (kategorije i podkategorije, iz Indeksa)
async function predloziKategoriju(knjiga, popis) {
  const k = kljuc();
  if (!k) throw Object.assign(new Error("Nema AI ključa (podaci/kljucevi.json, \"anthropic\")."), { bezKljuca: true });
  const sifre = new Map((popis || []).map(p => [String(p[0]), String(p[1])]));
  if (!sifre.size) throw new Error("Popis kategorija je prazan.");
  const popisTxt = [...sifre].map(([s, n]) => s + " " + n).join("\n");
  const o = knjiga || {};
  const podaci = [
    "Naslov: " + (o.naslov || ""), o.autor ? "Autor: " + o.autor : "", o.izdavac ? "Izdavač: " + o.izdavac : "",
    o.godina ? "Godina: " + o.godina : "", o.opis ? "Opis: " + String(o.opis).slice(0, 1500) : "",
  ].filter(Boolean).join("\n");
  const sustav =
    "Razvrstavaš knjige hrvatskog antikvarijata u kategorije njihove web trgovine. Smiješ izabrati samo šifru s popisa koji dobiješ; " +
    "nove kategorije ne izmišljaš. Biraj podkategoriju (šifra oblika 002.010) kad neka odgovara, inače samo kategoriju (šifra oblika 002). " +
    "Odgovori točno u dva retka: u prvom retku samo šifra, u drugom jedna kratka rečenica na hrvatskom zašto.\n\nPopis kategorija:\n" + popisTxt;
  const kontrola = new AbortController(); const t = setTimeout(() => kontrola.abort(), 60000);
  let r;
  try {
    r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: kontrola.signal,
      headers: { "content-type": "application/json", "x-api-key": k, "anthropic-version": "2026-10-21", "anthropic-beta": "server-side-fallback-2026-07-01" },
      body: JSON.stringify({
        model: MODEL, max_tokens: 2000, output_config: { effort: "low" }, fallbacks: "default",
        system: sustav, messages: [{ role: "user", content: podaci }],
      }),
    });
  } finally { clearTimeout(t); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 401 ? "AI ključ nije ispravan." : r.status === 429 ? "AI je trenutno preopterećen, pokušajte ponovo." : "AI greška " + r.status + ((d.error && d.error.message) ? ": " + d.error.message : ""));
  if (d.stop_reason === "refusal") throw new Error("AI je odbio odgovoriti za ovu knjigu.");
  const tekst = (d.content || []).filter(b => b.type === "text").map(b => b.text).join("\n").trim();
  const m = tekst.match(/\b\d{3}(?:\.\d{3})?\b/);
  if (!m || !sifre.has(m[0])) throw new Error("AI nije vratio šifru s našeg popisa.");
  const razlog = tekst.split("\n").slice(1).join(" ").trim();
  return { sifra: m[0], naziv: sifre.get(m[0]), razlog };
}

module.exports = { predloziKategoriju, imaKljuc };
