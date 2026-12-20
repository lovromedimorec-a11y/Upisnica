# Upisnica

Radeća referentna aplikacija za unos knjiga u antikvarijatu Knjiga.hr.

Upisnica nije zamjena za postojeći admin. Ona je živi uzorak: pokazuje točno kako unos knjiga treba izgledati i raditi, a izvođač je preslikava u svoj sustav. Raspored, kućice, redoslijed tipke Tab, prijedlozi, pravila zaključavanja i indeksiranja moraju u preslici biti jednaki ovoj aplikaciji.

## Pokretanje (Windows)

1. Instalirajte **Node.js LTS** (verzija 22.13 ili novija) s <https://nodejs.org>. Dovoljno je jednom.
2. Preuzmite ovaj repozitorij (na GitHubu: zeleni gumb **Code → Download ZIP**) i raspakirajte ga, npr. u `C:\Upisnica`.
3. Dvaput kliknite **`pokreni.bat`**. Otvorit će se crni prozor (poslužitelj) i preglednik na adresi <http://localhost:8080>.
4. Pri prvom pokretanju upišite svoje ime i PIN (4–8 znamenki). Taj djelatnik je administrator.

Dok radite, crni prozor mora ostati otvoren. Zatvaranjem prozora aplikacija se gasi, a svi podaci ostaju spremljeni.

### Dodavanje djelatnika

U mapi aplikacije otvorite naredbeni redak i upišite:

```
node server/dodaj-djelatnika.js "Ime Prezime" 1234
```

### Pristup s drugih računala u radnji

Zadano je aplikacija dostupna samo na računalu na kojem radi. Da je otvore i druga računala u istoj mreži, pokrenite je s `set MREZA=1` prije `node server\server.js`, a na drugim računalima otvorite `http://<ime-ili-IP-računala>:8080`.

### Rad bez skenera (simulacija)

Kad skener nije priključen, ili aplikacija ne radi na Windowsima, Upisnica sama simulira skener. „Sken” je slika stakla s nacrtanom knjigom (naslov i autor iz Upisnice, format ako je upisan), u kutu prema postavci okreta. Preko okvira Skener 3 sekunde teče animacija skeniranja, a Esc je prekida. Rez, hrbat, format, skenovi 2–5, OCR i spremanje rade jednako kao s pravim skenerom. Stražnja korica za OCR ima otisnut tekst: na Windowsima ga čita pravi Windows OCR, a na drugim sustavima vraća se taj tekst. Na svakoj simuliranoj slici piše SIMULACIJA, a u prozoru servera piše „SIMULACIJA skenera”. Čim se pravi skener priključi, skenira se njime. Kod je u `server/simulacija.js`.

### Postavka skenera

Datoteka `podaci/skener.json` vrijedi za računalo na kojem je skener spojen. Skenira se cijelo staklo, a knjiga se uvijek stavlja u kut stakla označen strelicom, jer skener ondje počinje snimati (suprotni rub stakla ne doseže).

- `"okret": 0` (zadano): sken je uspravan, korica je u gornjem lijevom kutu okvira, a rez se radi klikom na njezin donji desni kut. Za skener koji knjigu u kutu sa strelicom vidi uspravno (glavni skener u radnji).
- `"okret": 180`: za skener sa strelicom u kutu bližem djelatniku (npr. Canon CanoScan LiDE 400, strelica dolje lijevo). Knjiga leži normalno okrenuta, aplikacija sken okrene, korica je u donjem desnom kutu okvira, a rez se radi klikom na njezin gornji lijevi kut.

### OCR stražnje korice

Gumb OCR skenira stražnju koricu na 300 DPI i prikaže sken u okviru Skener (naslovnica se dotle skloni). Djelatnik označi tekst klikom na jedan kut i zatim na suprotni; samo taj dio ide u ugrađeno prepoznavanje teksta u Windowsima, a tekst se dodaje u Opis. Enter šalje cijeli sken, Esc odustaje. Sken stražnje korice se ne čuva. Za točna slova č, ć, ž, š i đ hrvatski mora biti dodan u Windowsima: Postavke → Vrijeme i jezik → Jezik i regija → Dodaj jezik → Hrvatski (dovoljno je s mogućnošću „Optičko prepoznavanje znakova”).

### Gdje su podaci

Artikli i kalkulacije su u datoteci `podaci/upisnica.sqlite`, a naslovnice u mapi `podaci/naslovnice/` (jedna JPEG datoteka po šifri artikla). Naslovnica se trajno sprema tek kad se kalkulacija završi; do tada čeka u `podaci/naslovnice-cekanje/`, a za artikle uklonjene iz kalkulacije se odbacuje. Za sigurnosnu kopiju dovoljno je kopirati cijelu mapu `podaci` dok aplikacija ne radi. Mapa `podaci/` se ne sprema na GitHub.

Pri prvom pokretanju baza se puni stvarnim artiklima iz izvoza (Znanje, Algoritam). **Nabavna cijena se nigdje ne učitava ni ne sprema**: to je poslovna tajna i ostaje samo u sustavu izvođača.

## Za izvođača: kako je aplikacija građena

| Dio | Datoteka | Što radi |
|---|---|---|
| Sučelje i logika | `sucelje/Upisnica.dc.html` | Jedini izvor sučelja: CSS, HTML predložak i sva pravila unosa (klasa `Component`). Ista datoteka pokreće i skicu u Claudeu. |
| Pretvorba | `server/pretvorba.js` | Prevodi predložak (`{{ ime }}`, `<sc-if>`, `<sc-for>`) u Preact/htm. Ništa ne mijenja u pravilima. |
| Pokretanje u pregledniku | `public/app.js` | Prijava, učitavanje iz baze, spremanje promjena, skaliranje plohe 1440×900. |
| Poslužitelj | `server/server.js` | Node.js bez dodatnih paketa; JSON API pod `/api/`. |
| Baza | `server/baza.js` | SQLite (ugrađen u Node.js). Tablice: `djelatnici`, `sesije`, `artikli`, `kalkulacije`, `stavke`, `postavke`. |

Najvažnija pravila (sva su u `sucelje/Upisnica.dc.html`):

- **Prikaz:** radna ploha je uvijek 1440×900 i samo se razmjerno skalira. Nema prilagodljivog preslagivanja.
- **Indeksiranje:** novi autor ili izdavač upisuje se u trajni popis tek kad se kalkulacija završi, i samo ako ga još koristi neki artikl te kalkulacije (`pendAut`, `pendIzd` → `autoriNovi`, `izdNovi`).
- **Zaključavanje kućica:** klik na naziv kućice; zaključana vrijednost prenosi se na sljedeći artikl.
- **Tijek:** Popis kalkulacija → Kalkulacija → Upisnica.

### Što je u ovoj verziji još simulirano

- Pretraga vanjskih kataloga (NSK, KGZ, Google Books, Open Library) radi nad malim ugrađenim uzorkom.
- AI prijedlozi i dodatni skenovi 2–5 prikazuju zamišljeni rezultat. Skener i OCR su pravi (Windows WIA i Windows OCR).
- Šifre artikala i brojeve kalkulacija dodjeljuje preglednik. U pravom sustavu mora ih dodjeljivati poslužitelj, da dva računala ne dobiju isti broj.
- Promjene s jednog računala druga računala vide tek nakon osvježavanja (F5).
