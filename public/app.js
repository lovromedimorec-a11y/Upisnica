// Upisnica – pokretanje u pregledniku.
// Sučelje i logika dolaze iz skice (/sucelje.js nastaje iz sucelje/Upisnica.dc.html).
// Ova datoteka dodaje ono što skica nema: prijavu djelatnika, učitavanje iz baze,
// trajno spremanje promjena i razmjerno skaliranje plohe 1440×900.
import { h, render, Component } from "./vendor/preact.mjs";
import htm from "./vendor/htm.mjs";
import { napraviPredlozak, napraviLogiku } from "/sucelje.js";

const html = htm.bind(h);
const SIRINA = 1440, VISINA = 900;
const ploha = document.getElementById("ploha");

// ---------- skaliranje ----------
function skaliraj() {
  const s = Math.min(window.innerWidth / SIRINA, window.innerHeight / VISINA);
  const x = (window.innerWidth - SIRINA * s) / 2, y = (window.innerHeight - VISINA * s) / 2;
  ploha.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
}
window.addEventListener("resize", skaliraj);
skaliraj();

// ---------- poslužitelj ----------
async function zahtjev(put, tijelo) {
  const r = await fetch(put, tijelo === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(tijelo) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.greska || ("Greška " + r.status));
  return d;
}

// ---------- spremanje promjena ----------
// Nakon svake promjene stanja uspoređuju se trajni dijelovi (artikli, kalkulacije, brojači,
// autori i izdavači koji čekaju indeksiranje) s prethodnim stanjem; promijenjeni zapisi
// šalju se poslužitelju u jednom paketu.
const red = { artikli: new Map(), kalkulacije: new Map(), obrisane: new Set(), obrisaniArtikli: new Set(), postavke: {} };
let tajmer = null, salje = false;
const banner = document.getElementById("spremanje");

function zakazi() { clearTimeout(tajmer); tajmer = setTimeout(posalji, 300); }

async function posalji() {
  if (salje) return zakazi();
  const paket = {
    artikli: [...red.artikli.values()],
    kalkulacije: [...red.kalkulacije.values()],
    obrisaneKalkulacije: [...red.obrisane],
    obrisaniArtikli: [...red.obrisaniArtikli],
    postavke: red.postavke,
  };
  if (!paket.artikli.length && !paket.kalkulacije.length && !paket.obrisaneKalkulacije.length && !paket.obrisaniArtikli.length && !Object.keys(paket.postavke).length) return;
  red.artikli = new Map(); red.kalkulacije = new Map(); red.obrisane = new Set(); red.obrisaniArtikli = new Set(); red.postavke = {};
  salje = true;
  try {
    await zahtjev("/api/promjene", paket);
    banner.style.display = "none";
  } catch (e) {
    // Vrati u red (novije promjene istog zapisa imaju prednost) i pokušaj ponovo.
    paket.artikli.forEach(a => { if (!red.artikli.has(a.sku)) red.artikli.set(a.sku, a); });
    paket.kalkulacije.forEach(k => { if (!red.kalkulacije.has(k.id)) red.kalkulacije.set(k.id, k); });
    paket.obrisaneKalkulacije.forEach(id => red.obrisane.add(id));
    red.postavke = Object.assign({}, paket.postavke, red.postavke);
    banner.textContent = "Spremanje nije uspjelo, pokušavam ponovo…";
    banner.style.display = "block";
    setTimeout(zakazi, 3000);
  } finally { salje = false; }
}

window.addEventListener("beforeunload", e => {
  if (tajmer || salje || red.artikli.size || red.kalkulacije.size) { posalji(); e.preventDefault(); e.returnValue = ""; }
});

const TRAJNE_POSTAVKE = ["pendAut", "pendIzd", "autoriNovi", "izdNovi", "indeksi", "nextSku", "nextK"];

function zabiljeziPromjene(prije, sada) {
  if (prije.db !== sada.db) {
    const stari = new Map(prije.db.map(r => [r.sku, r]));
    sada.db.forEach(r => { if (stari.get(r.sku) !== r) { red.artikli.set(r.sku, r); red.obrisaniArtikli.delete(r.sku); } });
    const novi = new Set(sada.db.map(r => r.sku));
    prije.db.forEach(r => { if (!novi.has(r.sku)) { red.obrisaniArtikli.add(r.sku); red.artikli.delete(r.sku); } });
  }
  if (prije.kalks !== sada.kalks) {
    const stari = new Map(prije.kalks.map(k => [k.id, k]));
    const ids = new Set();
    sada.kalks.forEach(k => { ids.add(k.id); if (stari.get(k.id) !== k) { red.kalkulacije.set(k.id, k); red.obrisane.delete(k.id); } });
    prije.kalks.forEach(k => { if (!ids.has(k.id)) { red.obrisane.add(k.id); red.kalkulacije.delete(k.id); } });
  }
  TRAJNE_POSTAVKE.forEach(k => { if (prije[k] !== sada[k] && sada[k] !== undefined) red.postavke[k] = sada[k]; });
  if (red.artikli.size || red.kalkulacije.size || red.obrisane.size || red.obrisaniArtikli.size || Object.keys(red.postavke).length) zakazi();
}

// ---------- naslovnica ----------
// Iz skena se izreže rez (hrbat i korica, u cm na plohi 20,8 × 29,7), uz okret skenera,
// i šalje se poslužitelju kao JPEG. Poslužitelj ga drži uz kalkulaciju dok se ona ne završi.
function ucitajSliku(url) {
  return new Promise((ok, ne) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ne(new Error("Sken se ne može učitati.")); i.src = url; });
}
// Izreže dio skena (cr u cm, u okviru Skener) u platno. Sken se najprije okrene (0/90/180/270) i po potrebi zrcali,
// kao u okviru; ax, ay: pomak (cm) okvira u okrenutoj slici (= minus položaj slike u okviru).
async function izrezi({ url, okret = 0, zrcalo = false, cr, sw, sh, dpi, ax = 0, ay = 0 }) {
  const slika = await ucitajSliku(url);
  const W0 = slika.naturalWidth, H0 = slika.naturalHeight, rot = okret === 90 || okret === 270;
  const W = rot ? H0 : W0, H = rot ? W0 : H0;
  const cijela = document.createElement("canvas"); cijela.width = W; cijela.height = H;
  const c1 = cijela.getContext("2d");
  c1.translate(W / 2, H / 2); if (zrcalo) c1.scale(-1, 1); c1.rotate(okret * Math.PI / 180);
  c1.drawImage(slika, -W0 / 2, -H0 / 2);
  // cm → točke: po DPI-ju skena, inače razmjerno plohi sw × sh.
  const px = dpi ? (v => v / 2.54 * dpi) : null;
  const x = Math.max(0, Math.round(px ? px(cr.x0 + ax) : cr.x0 / sw * W)), y = Math.max(0, Math.round(px ? px(cr.y0 + ay) : cr.y0 / sh * H));
  const w = Math.max(1, Math.min(W - x, Math.round(px ? px(cr.w) : cr.w / sw * W))), h = Math.max(1, Math.min(H - y, Math.round(px ? px(cr.h) : cr.h / sh * H)));
  const rez = document.createElement("canvas"); rez.width = w; rez.height = h;
  rez.getContext("2d").drawImage(cijela, x, y, w, h, 0, 0, w, h);
  return rez;
}

async function posaljiNaslovnicu(n) {
  const jpeg = (await izrezi(n)).toDataURL("image/jpeg", 0.9);
  await zahtjev("/api/naslovnica", { kalk: n.kalk, sku: n.sku, broj: n.broj || 1, jpeg, sken: n.url });
}

// OCR označenog dijela skena stražnje korice: rez ide poslužitelju (Windows OCR), sam sken se briše.
async function prepoznajTekst(n) {
  const png = (await izrezi(n)).toDataURL("image/png");
  return zahtjev("/api/ocr", { slika: png, sken: n.url });
}

// Simulirani skener (Lovro 20.12.): kad pravi skener nije priključen, preko okvira Skener 3 sekunde
// teče svjetlosna traka koja otkriva „skeniranu” knjigu; Esc prekida kao kod pravog skena.
const TRAJANJE_SIMULACIJE = 3000;
let animacija = null;
function prekiniAnimaciju() {
  if (!animacija) return false;
  const a = animacija; animacija = null; clearTimeout(a.t); a.el.remove();
  a.ne(Object.assign(new Error("Skeniranje prekinuto."), { prekinuto: true }));
  return true;
}
function animacijaSkena(d, p) {
  return new Promise((ok, ne) => {
    let okvir = document.querySelector(".scanbox");
    if (p && p.vrsta === "probni") { const n = [...document.querySelectorAll("span")].find(s => s.textContent.trim() === "SKENER · PROBA"); okvir = n && n.parentElement && n.parentElement.nextElementSibling; }
    if (!okvir || !d.prikaz) return setTimeout(() => ok(d), TRAJANJE_SIMULACIJE);
    const r = okvir.getBoundingClientRect();
    const el = document.createElement("div");
    el.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;overflow:hidden;border-radius:6px;z-index:50;pointer-events:none;background:#d9d6cf`;
    el.innerHTML = `<img src="${d.prikaz}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:fill">` +
      `<div style="position:absolute;left:0;right:0;bottom:0;top:0;background:#0b1222;animation:simPokrov ${TRAJANJE_SIMULACIJE}ms linear forwards"></div>` +
      `<div style="position:absolute;left:-4%;right:-4%;top:0;height:4px;margin-top:-2px;background:#c7f9ff;box-shadow:0 0 18px 6px rgba(94,234,212,.75),0 0 60px 18px rgba(94,234,212,.35);border-radius:2px;animation:simTraka ${TRAJANJE_SIMULACIJE}ms linear forwards"></div>` +
      `<div style="position:absolute;right:8px;bottom:8px;padding:4px 8px;border-radius:6px;background:rgba(192,57,43,.9);color:#fff;font:700 11px/1 Inter,sans-serif;letter-spacing:.05em">SIMULACIJA</div>`;
    if (!document.getElementById("sim-anim-css")) { const st = document.createElement("style"); st.id = "sim-anim-css"; st.textContent = "@keyframes simPokrov{from{top:0}to{top:100%}}@keyframes simTraka{from{top:0}to{top:100%}}"; document.head.appendChild(st); }
    document.body.appendChild(el);
    const a = { el, ne, t: setTimeout(() => { if (animacija === a) animacija = null; el.remove(); ok(d); }, TRAJANJE_SIMULACIJE) };
    animacija = a;
  });
}

// ---------- prijava ----------
class Prijava extends Component {
  constructor(p) { super(p); this.state = { ime: p.djelatnici[0] || "", pin: "", greska: "" }; }
  async posalji(e) {
    e.preventDefault();
    try {
      const put = this.props.prviPut ? "/api/prvi-djelatnik" : "/api/prijava";
      const ja = await zahtjev(put, { ime: this.state.ime, pin: this.state.pin });
      this.props.gotovo(ja);
    } catch (err) { this.setState({ greska: err.message, pin: "" }); }
  }
  render(p, s) {
    return html`<div class="prijava"><form onSubmit=${e => this.posalji(e)}>
      <h1>Upisnica</h1>
      ${p.prviPut
        ? html`<p>Prvo pokretanje. Upišite ime prvog djelatnika (administratora) i odaberite PIN od 4 do 8 znamenki.</p>
               <label>Ime</label><input value=${s.ime} onInput=${e => this.setState({ ime: e.target.value })} autofocus />`
        : html`<label>Djelatnik</label>
               <select value=${s.ime} onChange=${e => this.setState({ ime: e.target.value })}>${p.djelatnici.map(d => html`<option value=${d}>${d}</option>`)}</select>`}
      <label>PIN</label>
      <input type="password" inputmode="numeric" autocomplete="off" value=${s.pin} onInput=${e => this.setState({ pin: e.target.value })} autofocus=${!p.prviPut} />
      <div class="greska">${s.greska}</div>
      <button type="submit">${p.prviPut ? "Spremi i uđi" : "Prijava"}</button>
    </form></div>`;
  }
}

// ---------- pokretanje ----------
async function pokreni() {
  const stanje = await zahtjev("/api/stanje");
  if (!stanje.prijavljen) {
    const okvir = document.createElement("div");
    document.body.appendChild(okvir);
    render(html`<${Prijava} prviPut=${stanje.prviPut} djelatnici=${stanje.djelatnici} gotovo=${() => location.reload()} />`, okvir);
    return;
  }
  window.TRENUTNI = stanje.prijavljen;
  window.NASLOVNICA = n => posaljiNaslovnicu(n).catch(e => { console.error("Naslovnica:", e); banner.textContent = "Naslovnica artikla " + n.sku + " nije spremljena: " + e.message; banner.style.display = "block"; });
  window.OCR = n => prepoznajTekst(n); // označeni dio skena stražnje korice → Windows OCR na poslužitelju
  // Pravi skener preko poslužitelja (Windows WIA). p = { sirina, visina } u cm: skenira se samo ta površina od kuta knjige.
  // sim: podaci za simulirani skener (kad pravi nije spojen poslužitelj crta knjigu s ovim naslovom, autorom i formatom).
  const simPodaci = p => { const u = window.upisnica, f = (u && u.state && u.state.f) || {};
    return { vrsta: (p && p.vrsta) || "naslovnica", broj: p && p.broj, naslov: f.naslov || "", autor: f.autor || "", format: f.format || "", str: f.str || "" }; };
  window.SKENER = (dpi, p) => zahtjev("/api/skeniraj", Object.assign({ dpi: Number(dpi), sim: simPodaci(p) }, p || {})).then(d => d.sim ? animacijaSkena(d, p) : d).then(d => ({ url: d.url, okret: d.okret || 0, zrcalo: !!d.zrcalo, w: d.w, h: d.h, dpi: d.dpi, vremena: d.vremena, sim: !!d.sim }),
    e => { if (/prekinuto/i.test(e.message)) e.prekinuto = true; throw e; });
  window.OBRISI_SKEN = url => zahtjev("/api/sken-obrisi", { sken: url }).catch(() => {}); // OCR tab zatvoren: privremeni sken se briše
  window.SKENER_PREKID = () => { if (prekiniAnimaciju()) return; zahtjev("/api/skeniraj-prekid", {}).catch(() => {}); }; // Esc tijekom skeniranja
  const podaci = await zahtjev("/api/podaci");
  window.SKENER_POSTAVKE_POCETNE = podaci.skener; // Opcije skenera za ovo računalo (podaci/skener.json)
  window.SKENER_SPREMI = p => zahtjev("/api/skener-postavke", p);
  // Naslovnica iz izvora (Lovro 17.12.): poslužitelj je preuzme u skenove, a ovdje se doznaju njezine točke.
  window.NASLOVNICA_IZVOR = async url => { const d = await zahtjev("/api/naslovnica-izvor", { url }); const i = await ucitajSliku(d.url); return { url: d.url, w: i.naturalWidth, h: i.naturalHeight }; };
  window.ISBN = isbn => zahtjev("/api/isbn?isbn=" + encodeURIComponent(isbn)); // vanjski izvori po ISBN-u (poslužitelj)
  window.KATEGORIJA_AI = (knjiga, popis) => zahtjev("/api/kategorija", { knjiga, popis }); // AI bira kategoriju s našeg popisa (poslužitelj)
  window.ISBN_TRAZI = q => zahtjev("/api/isbn-trazi?naslov=" + encodeURIComponent(q.naslov || "") + "&autor=" + encodeURIComponent(q.autor || "") + "&godina=" + encodeURIComponent(q.godina || "")); // obrnuta pretraga: ISBN iz naslova, autora, godine
  window.SKENER_UREDJAJI = () => zahtjev("/api/skener-uredjaji").then(d => d.uredjaji || []);
  pokreniUpisnicu(stanje.prijavljen, podaci);
}

function pokreniUpisnicu(ja, podaci) {
  const predlozak = napraviPredlozak(html);
  const sva = v => new Proxy(v, { has: (t, k) => k !== "html" }); // nepoznato ime u predlošku = prazno

  class DCLogic extends Component {
    render() { return predlozak(sva(this.renderVals())); }
  }
  const Skica = napraviLogiku(DCLogic);


  class Upisnica extends Skica {
    constructor(p) {
      super(p);
      window.upisnica = this; // za otklanjanje grešaka u konzoli preglednika
      const st = this.state;
      // Prvo pokretanje: baza je prazna, pa se u nju upisuju artikli iz skice (stvarni izvoz Znanja i Algoritma).
      this.pocetniUvoz = podaci.artikli.length === 0 ? st.db : null;
      Object.assign(st, {
        db: podaci.artikli.length ? podaci.artikli : st.db,
        // Svaku otvorenu kalkulaciju može nastaviti bilo tko (Lovro 18.12.).
        kalks: podaci.kalkulacije.map(k => Object.assign({}, k, { mine: true, items: k.items || [] })),
        nextSku: Math.max(podaci.brojevi.nextSku, Number(st.nextSku) || 0),
        nextK: podaci.brojevi.nextK,
        pendAut: podaci.postavke.pendAut || {},
        pendIzd: podaci.postavke.pendIzd || {},
        autoriNovi: podaci.postavke.autoriNovi || [],
        izdNovi: podaci.postavke.izdNovi || [],
        indeksi: podaci.postavke.indeksi || null,
        view: "popis", curK: null,
      });
    }
    componentDidMount() {
      if (super.componentDidMount) super.componentDidMount();
      if (this.pocetniUvoz) zahtjev("/api/pocetni-podaci", { artikli: this.pocetniUvoz }).catch(e => console.error("Početni uvoz:", e));
      // Čišćenje (Lovro 17.12.): novi artikl koji nije ni u jednoj kalkulaciji (ostao prije ispravka „Ukloni”) dobiva zalihu 0.
      const uKalk = new Set(); this.state.kalks.forEach(k => (k.items || []).forEach(a => uKalk.add(a.sku)));
      const siroce = this.state.db.filter(r => r.kalk != null && !uKalk.has(r.sku) && Number(r.kol) !== 0);
      if (siroce.length) this.setState({ db: this.state.db.map(r => siroce.includes(r) ? Object.assign({}, r, { kol: 0 }) : r) });
      this.bojaPozadine();
    }
    componentDidUpdate(pp, prije) {
      if (super.componentDidUpdate) super.componentDidUpdate(pp, prije);
      zabiljeziPromjene(prije, this.state);
      this.bojaPozadine();
    }
    // Prazan prostor oko plohe prati svijetlu ili tamnu temu.
    bojaPozadine() {
      const el = this.base;
      if (el && el.nodeType === 1) document.body.style.background = getComputedStyle(el).backgroundColor;
    }
  }

  render(html`<${Upisnica} />
    <div id="odjava"><span>${ja.ime}</span><button type="button" onClick=${async () => { await posalji(); await zahtjev("/api/odjava", {}); location.reload(); }}>Odjava</button></div>`, ploha);
}

pokreni().catch(e => {
  document.body.innerHTML = '<div class="prijava"><form><h1>Upisnica se ne može pokrenuti</h1><p></p></form></div>';
  document.querySelector(".prijava p").textContent = e.message;
  console.error(e);
});
