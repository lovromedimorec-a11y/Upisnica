// Dodavanje djelatnika iz naredbenog retka:
//   node server/dodaj-djelatnika.js "Ime Prezime" 1234
//   node server/dodaj-djelatnika.js "Ime Prezime" 1234 admin
"use strict";
process.removeAllListeners("warning");
const baza = require("./baza");
const [ime, pin, uloga] = process.argv.slice(2);
if (!ime || !pin) { console.log('Upotreba: node server/dodaj-djelatnika.js "Ime Prezime" PIN [admin]'); process.exit(1); }
try { baza.dodajDjelatnika(ime, pin, uloga === "admin"); console.log("Dodan djelatnik: " + ime + (uloga === "admin" ? " (administrator)" : "")); }
catch (e) { console.error("Nije dodano: " + e.message); process.exit(1); }
