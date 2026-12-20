# Upisnica

Radeći primjerak novog unosa knjiga za antikvarijat Knjiga.hr.

Upisnica nije zamišljena kao zamjena za postojeći admin. Ona je živi uzorak koji pokazuje kako bismo voljeli da unos knjiga izgleda i radi. Svaki detalj (raspored, kućice, redoslijed tipke Tab, prijedlozi, zaključavanje i indeksiranje) dugo smo prilagođavali načinu na koji mi radimo, pa bi bilo idealno da tvoja verzija bude što sličnija ovoj. Naravno, odstupanja su moguća i dobrodošla gdje tvoj sustav nešto rješava drukčije ili bolje. Detaljna objašnjenja i prijedlozi su u dokumentu `dokumenti/Upisnica - prijedlozi za Rajka.docx`.

## Pokretanje (Windows)

1. Instaliraj **Node.js LTS** (verzija 22.13 ili novija) s <https://nodejs.org>. Dovoljno je jednom.
2. Preuzmi ovaj repozitorij (na GitHubu: zeleni gumb **Code → Download ZIP**) i raspakiraj ga, npr. u `C:\Upisnica`.
3. Dvaput klikni **`pokreni.bat`**. Otvorit će se crni prozor (poslužitelj) i preglednik na adresi <http://localhost:8080>.
4. Pri prvom pokretanju upiši svoje ime i PIN (4–8 znamenki). Taj djelatnik je administrator.

Dok radiš, crni prozor treba ostati otvoren. Kad ga zatvoriš, aplikacija se gasi, a svi podaci ostaju spremljeni.

### Dodavanje djelatnika

U mapi aplikacije otvori naredbeni redak i upiši:

```
node server/dodaj-djelatnika.js "Ime Prezime" 1234
```

### Pristup s drugih računala

Zadano je aplikacija dostupna samo na računalu na kojem radi. Ako je želiš otvoriti i s drugih računala u istoj mreži, pokreni je s `set MREZA=1` prije `node server\server.js`, a na drugim računalima otvori `http://<ime-ili-IP-računala>:8080`.

### Rad bez skenera (simulacija)

Ako kod sebe nemaš skener, Upisnica sama simulira njegov rad kad skener nije priključen (ili kad aplikacija ne radi na Windowsima). „Sken” je slika stakla s nacrtanom knjigom (naslov i autor iz Upisnice, format ako je upisan), u kutu prema postavci okreta. Preko okvira Skener 3 sekunde teče animacija skeniranja, a Esc je prekida. Rez, hrbat, format, skenovi 2–5, OCR i spremanje rade jednako kao s pravim skenerom. Stražnja korica za OCR ima otisnut tekst: na Windowsima ga čita pravi Windows OCR, a na drugim sustavima vraća se taj tekst. Na svakoj simuliranoj slici piše SIMULACIJA, a u prozoru servera „SIMULACIJA skenera”. Čim se pravi skener priključi, skenira se njime. Kod je u `server/simulacija.js`.

### Postavke skenera

Postavke se mijenjaju u aplikaciji, na ekranu **Opcije skenera** (lijevi stupac, POSTAVKE), i spremaju se u `podaci/skener.json` za računalo na kojem je skener spojen. Skenira se cijelo staklo, a knjiga se polaže u kut stakla sa strelicom, jer skener ondje počinje snimati (suprotni rub stakla ne doseže).

- **Okret 0°** (zadano): sken je uspravan, korica je u gornjem lijevom kutu okvira, a rez se radi klikom na njezin donji desni kut. Za skener koji knjigu u kutu sa strelicom vidi uspravno (glavni skener u radnji).
- **Okret 180°**: za skener sa strelicom u kutu bližem djelatniku (npr. Canon CanoScan LiDE 400, strelica dolje lijevo). Knjiga leži normalno okrenuta, aplikacija sken okrene, korica je u donjem desnom kutu okvira, a rez se radi klikom na njezin gornji lijevi kut.
- Mogući su i okreti 90° i 270°, zrcaljenje te ručni odabir kuta od kojeg počinje rez.

### OCR stražnje korice

Gumb OCR skenira stražnju koricu (zadano 300 DPI) i otvara privremeni tab „OCR” u okviru Skener. Sken se najprije izreže, a zatim se tekst označava klikom na jedan kut i na suprotni. Samo taj dio ide u ugrađeno prepoznavanje teksta u Windowsima, a tekst se dodaje u Opis. Može se označiti više polja zaredom. Esc vraća korak unatrag, a Enter u OCR-u ne radi ništa. Sken stražnje korice se ne čuva. Za točna slova č, ć, ž, š i đ hrvatski treba biti dodan u Windowsima: Postavke → Vrijeme i jezik → Jezik i regija → Dodaj jezik → Hrvatski (dovoljno je s mogućnošću „Optičko prepoznavanje znakova”).

### Gdje su podaci

Artikli i kalkulacije su u datoteci `podaci/upisnica.sqlite`, a naslovnice u mapi `podaci/naslovnice/` (jedna JPEG datoteka po šifri artikla, dodatni skenovi kao `šifra-2.jpg` … `šifra-5.jpg`). Naslovnica se trajno sprema tek kad se kalkulacija završi; do tada čeka u `podaci/naslovnice-cekanje/`, a za artikle uklonjene iz kalkulacije se odbacuje. Za sigurnosnu kopiju dovoljno je kopirati cijelu mapu `podaci` dok aplikacija ne radi. Mapa `podaci/` se ne sprema na GitHub.

Pri prvom pokretanju baza se puni stvarnim artiklima iz izvoza (Znanje, Algoritam). **Nabavna cijena se nigdje ne učitava ni ne sprema**: to je poslovna tajna i ostaje samo u tvom sustavu.

## Kako je aplikacija građena

| Dio | Datoteka | Što radi |
|---|---|---|
| Sučelje i logika | `sucelje/Upisnica.dc.html` | Jedini izvor sučelja: CSS, HTML predložak i sva pravila unosa (klasa `Component`). Ista datoteka pokreće i skicu u Claudeu. |
| Pretvorba | `server/pretvorba.js` | Prevodi predložak (`{{ ime }}`, `<sc-if>`, `<sc-for>`) u Preact/htm. Ništa ne mijenja u pravilima. |
| Pokretanje u pregledniku | `public/app.js` | Prijava, učitavanje iz baze, spremanje promjena, skaliranje plohe 1440×900. |
| Poslužitelj | `server/server.js` | Node.js bez dodatnih paketa; JSON API pod `/api/`. |
| Baza | `server/baza.js` | SQLite (ugrađen u Node.js). Tablice: `djelatnici`, `sesije`, `artikli`, `kalkulacije`, `stavke`, `postavke`. |

Pravila koja su nam najvažnija (sva su u `sucelje/Upisnica.dc.html`):

- **Prikaz:** radna ploha je uvijek 1440×900 i samo se razmjerno skalira. Nema prilagodljivog preslagivanja.
- **Indeksiranje:** novi autor ili izdavač upisuje se u trajni popis tek kad se kalkulacija završi, i samo ako ga još koristi neki artikl te kalkulacije (`pendAut`, `pendIzd` → `autoriNovi`, `izdNovi`).
- **Zaključavanje kućica:** klik na naziv kućice; zaključana vrijednost prenosi se na sljedeći artikl.
- **Tijek:** Popis kalkulacija → Kalkulacija → Upisnica.

### Što je u ovoj verziji još pojednostavljeno

- Vanjski katalozi: po ISBN-u se stvarno pretražuju Open Library i Google Books (`server/isbn.js`; ključ za Google Books po želji u `podaci/kljucevi.json`). NSK i KGZ još nisu spojeni, a pretraga po naslovu radi nad malim ugrađenim uzorkom.
- AI za kategoriju radi samo kad je u `podaci/kljucevi.json` upisan ključ (`"anthropic"`); bez njega se predlaže kategorija iz naše baze.
- Šifre artikala i brojeve kalkulacija dodjeljuje preglednik. U tvom sustavu vjerojatno je bolje da ih dodjeljuje poslužitelj, da dva računala ne dobiju isti broj.
- Promjene s jednog računala druga računala vide tek nakon osvježavanja (F5).
