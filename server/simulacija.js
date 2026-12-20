// Simulirani skener (Lovro 20.12.): kad skener nije priključen (ili aplikacija ne radi na Windowsima),
// Upisnica sama „skenira” — vraća sliku stakla s nacrtanom knjigom, kakvu bi vratio pravi skener.
// Preglednik zatim 3 sekunde prikazuje animaciju skeniranja (public/app.js, animacijaSkena).
// Slika je SVG istih dimenzija u točkama kao pravi sken (DPI, površina), s knjigom u kutu stakla
// prema Opcijama skenera (okret, zrcaljenje), pa rez, hrbat, okret, skenovi 2–5, OCR i spremanje
// rade jednako kao s pravim skenerom. Na svakoj slici piše „SIMULACIJA”, da se ne zamijeni za pravi sken.
"use strict";

const STAKLO_S = 21.6, STAKLO_V = 29.7; // površina stakla u cm (kao CanoScan LiDE 400)

function xml(s) { return String(s || "").replace(/[<>&"']/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c])); }
function broj(s) { let h = 0; for (const c of String(s || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
const BOJE = ["#2f4a6d", "#7a2e2e", "#2e5d4b", "#5b3a6e", "#8a5a1f", "#34495e", "#6d2f4a"];

// Prelamanje teksta u retke (širina u cm, veličina slova u cm; prosječna širina slova ≈ 0,5 visine).
function retci(tekst, sirina, vel) {
  const max = Math.max(8, Math.floor(sirina / (vel * 0.5)));
  const out = []; let r = "";
  for (const w of String(tekst).split(/\s+/).filter(Boolean)) {
    if (r && (r + " " + w).length > max) { out.push(r); r = w; } else r = r ? r + " " + w : w;
  }
  if (r) out.push(r);
  return out;
}
function tekstBlok(x, y, sirina, vel, tekst, boja, sredina, debelo) {
  return retci(tekst, sirina, vel).map((r, i) =>
    `<text x="${sredina ? x + sirina / 2 : x}" y="${(y + vel + i * vel * 1.35).toFixed(3)}" font-size="${vel}" fill="${boja}"${sredina ? ' text-anchor="middle"' : ""}${debelo ? ' font-weight="700"' : ""}>${xml(r)}</text>`).join("");
}
function oznaka(x, y, s, v) { // „SIMULACIJA” dijagonalno preko površine
  const vel = Math.min(s, v) / 7;
  return `<text x="${x + s / 2}" y="${y + v / 2}" font-size="${vel.toFixed(2)}" font-weight="700" fill="#c0392b" fill-opacity="0.22" text-anchor="middle" dominant-baseline="middle" transform="rotate(-35 ${x + s / 2} ${y + v / 2})">SIMULACIJA</text>`;
}

// Tekst stražnje korice (služi i za OCR): izmišljen, ali u obliku izdavačeva opisa.
function opisKorice(naslov, autor) {
  const a = String(autor || "").split(",").reverse().map(s => s.trim()).filter(Boolean).join(" ") || "Autor";
  const n = naslov || "Ova knjiga";
  return [
    `${n} priča je o obitelji koja se nakon dugo godina vraća u kuću na obali i u njoj pronalazi stara pisma, fotografije i tragove ljudi koje je vrijeme gotovo izbrisalo.`,
    `${a} piše toplo i precizno, s mnogo humora i razumijevanja za male ljudske slabosti. Roman je preveden na nekoliko jezika i nagrađen domaćim književnim nagradama.`,
    `„Knjiga koja se čita u jednom dahu, a pamti godinama.”`,
  ];
}

// Raspored u prikazu (kako ga djelatnik vidi, nakon okreta): knjiga u kutu stakla.
function knjiga(vrsta, d, sirina, visina) {
  const fm = String(d.format || "").match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)/);
  let fs = fm ? parseFloat(fm[1].replace(",", ".")) : 14, fv = fm ? parseFloat(fm[2].replace(",", ".")) : 20.5;
  const str = parseInt(d.str, 10);
  const hrbat = vrsta === "naslovnica" ? (str ? Math.max(0.4, Math.round(str * 0.006 * 10) / 10) : 1.8) : 0;
  let s = fs + hrbat, v = fv;
  s = Math.min(s, sirina - 0.4); v = Math.min(v, visina - 0.2);
  return { s, v, hrbat: Math.min(hrbat, s / 3) };
}

function crtajKnjigu(vrsta, d, k) {
  const { s, v, hrbat } = k;
  const boja = BOJE[broj(d.naslov) % BOJE.length];
  const naslov = d.naslov || "Naslov knjige", autor = d.autor || "";
  if (vrsta === "probni") {
    return `<rect width="${s}" height="${v}" fill="#2f4a6d"/>` +
      tekstBlok(0.6, v * 0.42, s - 1.2, 1.1, "KNJIGA", "#fff", true, true) +
      tekstBlok(0.6, v * 0.42 + 1.8, s - 1.2, 0.55, "uspravna = ispravan okret", "#fff", true) + oznaka(0, 0, s, v);
  }
  if (vrsta === "naslovnica") {
    const x = hrbat, w = s - hrbat;
    return `<rect width="${s}" height="${v}" fill="${boja}"/>` +
      (hrbat ? `<rect width="${hrbat}" height="${v}" fill="#000" fill-opacity="0.28"/><line x1="${hrbat}" y1="0" x2="${hrbat}" y2="${v}" stroke="#000" stroke-opacity="0.45" stroke-width="0.04"/>` +
        `<text x="${hrbat / 2}" y="${v / 2}" font-size="${Math.min(0.5, hrbat * 0.5).toFixed(2)}" fill="#fff" text-anchor="middle" dominant-baseline="middle" transform="rotate(90 ${hrbat / 2} ${v / 2})">${xml((autor.split(",")[0] || "") + " · " + naslov)}</text>` : "") +
      `<rect x="${x + 0.8}" y="${v * 0.62}" width="${w - 1.6}" height="0.06" fill="#fff" fill-opacity="0.7"/>` +
      tekstBlok(x + 0.8, v * 0.14, w - 1.6, 0.6, autor.toUpperCase(), "#fff", true) +
      tekstBlok(x + 0.8, v * 0.28, w - 1.6, 1.15, naslov.toUpperCase(), "#fff", true, true) +
      tekstBlok(x + 0.8, v * 0.88, w - 1.6, 0.45, "SIMULIRANI SKEN", "#fff", true) + oznaka(x, 0, w, v);
  }
  if (vrsta === "ocr") {
    const odl = opisKorice(naslov, autor); let y = 1.4, out = `<rect width="${s}" height="${v}" fill="#f3efe4"/><rect width="${s}" height="1" fill="${boja}"/>`;
    for (const o of odl) { const t = tekstBlok(1.2, y, s - 2.4, 0.42, o, "#1a1a1a"); out += t; y += retci(o, s - 2.4, 0.42).length * 0.42 * 1.35 + 0.7; }
    out += `<rect x="${s - 5}" y="${v - 3.2}" width="3.8" height="2.2" fill="#fff"/>`;
    for (let i = 0; i < 30; i++) out += `<rect x="${(s - 4.8 + i * 0.115).toFixed(3)}" y="${v - 3}" width="${(i % 3 === 0 ? 0.06 : 0.03)}" height="1.4" fill="#000"/>`;
    out += `<text x="1.2" y="${v - 1.4}" font-size="0.4" fill="#c0392b" fill-opacity="0.6" font-weight="700">SIMULACIJA</text>`;
    return out;
  }
  // Skenovi 2–5: unutrašnje stranice
  const naslovi = { 2: "NASLOVNA STRANICA", 3: "SADRŽAJ", 4: "IZ UNUTRAŠNJOSTI", 5: "POLEĐINA" };
  let out = `<rect width="${s}" height="${v}" fill="#fbf8f1"/>` + tekstBlok(1, 1.2, s - 2, 0.45, naslovi[d.broj] || "STRANICA", "#888", true);
  if (Number(d.broj) === 2) out += tekstBlok(1, v * 0.22, s - 2, 0.55, autor, "#222", true) + tekstBlok(1, v * 0.32, s - 2, 0.95, naslov, "#111", true, true);
  else for (let i = 0; i < 22; i++) out += `<rect x="1.2" y="${(3 + i * 0.7).toFixed(2)}" width="${((s - 2.4) * (0.6 + ((i * 37) % 40) / 100)).toFixed(2)}" height="0.18" fill="#bbb"/>`;
  return out + oznaka(0, 0, s, v);
}

// Vraća { svg, w, h }: w × h u točkama pri zadanom DPI-ju, kao slika pravog skenera.
function simuliraniSken({ dpi, sirina, visina, okret = 0, zrcalo = false, podaci = {} }) {
  const rw = sirina > 0 ? Math.min(sirina, STAKLO_S) : STAKLO_S, rh = visina > 0 ? Math.min(visina, STAKLO_V) : STAKLO_V;
  const rot = okret === 90 || okret === 270;
  const dw = rot ? rh : rw, dh = rot ? rw : rh; // prikaz nakon okreta
  const vrsta = podaci.vrsta || "naslovnica";
  const kut = ({ 0: "GL", 90: "GD", 180: "DD", 270: "DL" }[okret] || "GL");
  const k2 = zrcalo ? kut[0] + (kut[1] === "L" ? "D" : "L") : kut;
  const kn = knjiga(vrsta, podaci, dw, dh);
  const kx = k2[1] === "D" ? dw - kn.s : 0, ky = k2[0] === "D" ? dh - kn.v : 0;
  const staklo = `<rect width="${dw}" height="${dh}" fill="#d9d6cf"/>` + oznaka(0, 0, dw, dh) +
    `<g transform="translate(${kx} ${ky})"><rect x="0.06" y="0.08" width="${kn.s}" height="${kn.v}" fill="#000" fill-opacity="0.18"/>${crtajKnjigu(vrsta, podaci, kn)}</g>`;
  // Prikaz → sirova slika: obrnuto od preglednika (koji radi scaleX(-1) rotate(okret) oko središta).
  const tf = `translate(${rw / 2} ${rh / 2}) rotate(${-okret}) scale(${zrcalo ? -1 : 1} 1) translate(${-dw / 2} ${-dh / 2})`;
  const w = Math.round(rw / 2.54 * dpi), h = Math.round(rh / 2.54 * dpi);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${rw} ${rh}" font-family="Segoe UI, Arial, sans-serif"><g transform="${tf}">${staklo}</g></svg>`;
  // Isti prizor kako ga djelatnik vidi (nakon okreta), za animaciju skeniranja u pregledniku.
  const prikaz = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dw} ${dh}" preserveAspectRatio="none" font-family="Segoe UI, Arial, sans-serif">${staklo}</svg>`;
  return { svg, w, h, prikaz, tekst: vrsta === "ocr" ? opisKorice(podaci.naslov, podaci.autor).join("\n\n") : "" };
}

module.exports = { simuliraniSken };
