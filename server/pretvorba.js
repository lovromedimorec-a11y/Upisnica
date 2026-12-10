// Pretvara skicu (sucelje/Upisnica.dc.html, format Claude Design canvasa) u JavaScript
// koji preglednik izvršava s Preactom i htm-om. Skica ostaje jedini izvor sučelja:
// kad se skica promijeni, aplikacija pri sljedećem pokretanju koristi novu verziju.
//
// Format skice:
//   <helmet> ... </helmet>      fontovi i CSS
//   predložak                    HTML s rupama {{ ime }}, <sc-if value> i <sc-for list as>
//   <script type="text/x-dc">   logika: class Component extends DCLogic { renderVals() {...} }
"use strict";
const fs = require("fs");

const VOID = /<(input|img|br|hr|meta|link)\b([^>]*?)\s*\/?>/g;

function izmedju(s, a, b) {
  const i = s.indexOf(a);
  if (i < 0) throw new Error("U skici nedostaje " + a);
  const j = s.indexOf(b, i + a.length);
  if (j < 0) throw new Error("U skici nedostaje " + b);
  return s.slice(i + a.length, j);
}

// Rupa {{ x.y }} postaje ${x.y}; ime mora biti jednostavan put (a, a.b, a.b.c).
function rupa(expr) {
  const e = expr.trim();
  if (!/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(e)) throw new Error("Nepodržana rupa: {{" + expr + "}}");
  return e;
}

function predlozakUHtm(t) {
  t = t.replace(/<!--[\s\S]*?-->/g, "");
  t = t.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

  // Atributi po oznakama: preimenovanje događaja koje Preact ne zna (onDoubleClick)
  // i onChange na tekstnim poljima (u Reactu onChange znači svaki pritisak tipke).
  t = t.replace(/<([a-z][\w-]*)(\s[^>]*)?>/g, (m, tag, attrs) => {
    if (!attrs) return m;
    if (tag === "sc-if" || tag === "sc-for") return m;
    let a = attrs.replace(/\sonDoubleClick=/g, " onDblClick=");
    if (tag === "input" || tag === "textarea") a = a.replace(/\sonChange=/g, " onInput=");
    return "<" + tag + a + ">";
  });

  // Atribut koji je samo rupa: bez navodnika, da vrijednost (funkcija, broj, bool) prođe netaknuta.
  t = t.replace(/([\w-]+)="\{\{([^}]+)\}\}"/g, (m, name, e) => name + "=${" + rupa(e) + "}");
  // Ostale rupe (u tekstu i u miješanim atributima).
  t = t.replace(/\{\{([^}]+)\}\}/g, (m, e) => "${" + rupa(e) + "}");

  t = t.replace(VOID, (m, tag, attrs) => "<" + tag + attrs + " />");

  t = t.replace(/<sc-if\s+value=\$\{([^}]+)\}[^>]*>/g, (m, e) => "${(" + e + ") ? html`");
  t = t.replace(/<\/sc-if>/g, "` : null}");
  t = t.replace(/<sc-for\s+list=\$\{([^}]+)\}\s+as="([A-Za-z_$][\w$]*)"[^>]*>/g, (m, e, as) => "${((" + e + ") || []).map((" + as + ") => html`");
  t = t.replace(/<\/sc-for>/g, "`)}");
  if (/<\/?sc-/.test(t)) throw new Error("Ostala je neprevedena sc- oznaka");
  return t.trim();
}

// Sučelje je statično (1440×900, samo se razmjerno skalira), pa pravila za uske ekrane
// (@media max-width) ne smiju preslagivati raspored u uskom prozoru preglednika.
function bezUskihEkrana(css) {
  let out = "", i = 0;
  for (;;) {
    const j = css.indexOf("@media", i);
    if (j < 0) return out + css.slice(i);
    const glava = css.slice(j, css.indexOf("{", j));
    if (!/max-width/.test(glava)) { out += css.slice(i, j + 6); i = j + 6; continue; }
    out += css.slice(i, j);
    let k = css.indexOf("{", j), dubina = 0;
    for (; k < css.length; k++) { if (css[k] === "{") dubina++; else if (css[k] === "}" && --dubina === 0) break; }
    i = k + 1;
  }
}

function pretvori(putanja) {
  const s = fs.readFileSync(putanja, "utf8");
  const helmet = izmedju(s, "<helmet>", "</helmet>");
  const css = bezUskihEkrana(izmedju(helmet, "<style>", "</style>"));
  const tijelo = izmedju(s, "</helmet>", "</x-dc>");
  const skripta = s.slice(s.indexOf("<script type=\"text/x-dc\""));
  const logika = izmedju(skripta, ">", "</script>");

  const htm = predlozakUHtm(tijelo);
  const js =
    "// Ova datoteka nastaje automatski iz sucelje/Upisnica.dc.html (server/pretvorba.js). Ne mijenjati ručno.\n" +
    "export function napraviPredlozak(html) {\n" +
    "  const f = new Function('html', 'v', 'with (v) { return html`" + htm.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n") + "`; }');\n" +
    "  return function (v) { return f(html, v); };\n" +
    "}\n" +
    "export function napraviLogiku(DCLogic) {\n" + logika + "\n;return Component;\n}\n";
  return { css, js };
}

module.exports = { pretvori };
