# Brzi unos knjiga – specifikacija izmjena

Nov 27, 2026 · @Lovro

## Svrha

Cilj izmjena je da djelatnik knjigu s ISBN-om unese u nekoliko sekundi: skenira barkod, upiše cijenu i spremi. Sve ostalo sustav popunjava sam, a čovjek samo provjerava.

Tri načela vrijede za cijeli ekran:

- **Minimum radnji:** nijedan klik ni pritisak tipke koji nije nužan.
- **Minimum grešaka:** sustav provjerava unos i upozorava prije spremanja, a ponuđene vrijednosti zamjenjuju slobodan upis gdje god je moguće.
- **Samo nužne informacije:** sve stane na jedan ekran, bez pomicanja prema dolje.

Interaktivna skica koja prikazuje traženo ponašanje: [Skica brzog unosa knjiga](https://claude.ai/artifact/MykgtjB13wsmj6cUoJpxXA). Pretraga kataloga i skener u skici su simulirani.

## Jedan ulaz: „Unos knjiga”

Unos knjige sada ima dva ulaza: „Brzi unos” u bočnom izborniku i gumb „+ Nova knjiga” u katalogu knjiga. Oba se zamjenjuju jednom stavkom bočnog izbornika, „Unos knjiga”.

- Stavka stoji pri vrhu izbornika i otvara popis kalkulacija (vidi poglavlje Kalkulacije i Upisnica). Kad se otvori Upisnica, kursor je u polju Naslov.
- „Brzi unos” se uklanja iz izbornika. Gumb „+ Nova knjiga” može ostati kao prečac, ali vodi na isti ekran.
- Postoji samo jedan obrazac za novu knjigu, pa se izmjene rade na jednom mjestu i svi djelatnici rade jednako.

Sada na unos vode četiri mjesta: „Brzi unos” u bočnom izborniku, gumb „Brzi unos” u zaglavlju kataloga te dva gumba „+ Nova knjiga” (gornja traka i zaglavlje kataloga). Sva četiri vode na „Unos knjiga” ili se uklanjaju.

Sadašnji „Brzi unos” nije samo unos nove knjige: najprije pretražuje postojeće knjige i dodaje ih u „Stavke primke” s dobavljačem. Novi ekran to zadržava: skenirani ISBN najprije se traži u vlastitoj bazi; ako knjiga postoji, nudi se „Dodaj primjerak” na primku, a ako ne postoji, otvara se unos nove knjige. Svaki unos pripada otvorenoj kalkulaciji (vidi sljedeće poglavlje).

## Kalkulacije i Upisnica

Unos je organiziran u tri prozora. Ekran za upis podataka o knjizi zove se **Upisnica**. Kalkulacija je dokument koji okuplja sve artikle jednog unosa (u postojećem programu: primka).

1. **Popis kalkulacija.** Stavka „Unos knjiga” otvara popis svih kalkulacija, najnovija na vrhu. Svaki redak prikazuje broj, datum, naziv i dobavljača, djelatnika, broj artikala, iznos i status (Otvorena ili Završena). Naziv je neobavezan opis koji upisuje djelatnik (npr. „Otkup – obitelj Kovačić, 2 kutije”); upisuje se i mijenja u zaglavlju kartice Kalkulacija dok je kalkulacija otvorena. Kartica se zove samo „Kalkulacija”, bez broja; na vrhu ekrana (u kartici Kalkulacija i u Upisnici) piše naziv, a ako ga nema, „Kalkulacija br. N”. Dobavljač i zbroj prikazuju se samo u kartici Kalkulacija, ne u Upisnici. Na dnu kartice Kalkulacija, ispod popisa artikala i izvan dijela koji se pomiče, stalno stoji redak sa zbrojem: broj artikala, broj novih artikala, broj artikala „količina +1” i ukupna prodajna vrijednost u eurima. Nabavna vrijednost i razlika u cijeni ondje se ne prikazuju. Kalkulacija bez naziva prikazuje se kao „Bez naziva”. Gumb „+ Nova kalkulacija” otvara karticu Kalkulacija nove, prazne kalkulacije, gdje djelatnik po potrebi upisuje naziv i mijenja dobavljača, a zatim gumbom „+ Upiši knjigu” otvara Upisnicu. Tijek: Unos knjiga → + Nova kalkulacija → Kalkulacija → + Upiši knjigu → Upisnica.
2. **Kalkulacija.** Popis artikala unesenih u tu kalkulaciju, zadnji na vrhu, jedan redak po artiklu: redni broj upisa u kalkulaciji (prvi upisani artikl je 1., pa najnoviji na vrhu ima najveći broj; nakon uklanjanja artikla brojevi se prenumeriraju bez rupa), sličica naslovnice, šifra, naslov i autor (u dva retka), izdavač i godina izdanja (u dva retka), prodajna cijena te oznaka „novi artikl” ili „količina +1”. Dvoklik na redak otvara artikl u Upisnici za ispravak (zasebnog gumba Uredi nema). Crveni gumb „Ukloni” uklanja artikl iz kalkulacije. Zeleni gumb „Završi kalkulaciju” mijenja status u Završena; u završenu se više ne upisuje. Ako otvorena kalkulacija nema nijedan artikl (npr. svi su uklonjeni), umjesto gumba „Završi kalkulaciju” prikazuje se crveni gumb „Obriši kalkulaciju”, koji je briše i vraća na popis kalkulacija. Završena kalkulacija i kalkulacija s artiklima ne mogu se obrisati. Stanje knjige se u retku ne prikazuje.
3. **Upisnica.** Ekran opisan u ovom dokumentu.

**Pravila:**

- **Dobavljač** vrijedi za cijelu kalkulaciju. Bira se u zaglavlju kartice Kalkulacija, uz naziv, a ne u Upisnici, jer se odnosi na sve artikle kalkulacije, zadano Građani. Može se mijenjati sve dok je kalkulacija otvorena, a promjena vrijedi za sve njezine artikle; u završenoj kalkulaciji je zaključan. Primjeri: Građani (rabljene knjige otkupljene od fizičkih osoba, zadano), Ex libris (vlastito izdavaštvo), drugi izdavač od kojeg su knjige naručene.
- **Svaki djelatnik ima svoju kalkulaciju.** Više ljudi može upisivati istodobno, ali nikad dvoje u istu kalkulaciju. Tuđu otvorenu kalkulaciju drugi djelatnik može preuzeti gumbom „Preuzmi kalkulaciju” (npr. kad kolega završi smjenu, a kalkulacija nije dovršena): od tada je vodi on, može upisivati i završiti je, a prethodni djelatnik u nju više ne upisuje. Sustav pamti tko je kalkulaciju preuzeo. Završena kalkulacija ostaje zaključana.
- **Kartice Kalkulacija i Upisnica** stoje u traci ispod zaglavlja i prebacuju između popisa artikala otvorene kalkulacije i Upisnice.
- **Zaglavlje Upisnice** pokazuje jedan redak: broj kalkulacije, broj artikala i ukupni iznos.
- **Tipkovnica:** zahtjev za što manje korištenja miša odnosi se samo na Upisnicu. Popis kalkulacija i pregled kalkulacije normalno se koriste mišem.

**Svijetli i tamni način (cijeli sustav).** Sve što se vidi prati odabrani način, uključujući trake za pomicanje (scrollbar), padajuće izbornike i polja za upis: u tamnom načinu sve je tamno, u svijetlom sve svijetlo. Zadane bijele trake preglednika ne smiju se pojaviti u tamnom načinu. Tehnički: `color-scheme: dark` ili `light` na korijenskom elementu prema odabranom načinu, te tanke trake u bojama teme (`scrollbar-width: thin; scrollbar-color: <klizač> <podloga>`). Simulacija prikazuje samo tamni način.

## Pretraga u poljima ISBN i Naslov

Zasebni korak pretrage prije unosa uklanja se. Pretraga se odvija izravno u poljima ISBN i Naslov na ekranu unosa.

**Preduvjet:** pretraga mora obuhvaćati cijeli katalog (sada 111.929 artikala). Lokalna baza sadrži sve naslove, ali tražilica ispisuje „lokalna baza (331 knjiga)”. To je vjerojatno greška u prikazu ili brojanju koju izvođač treba provjeriti.

**Polje ISBN:**

1. Ako ISBN postoji u bazi, ispod polja otvara se padajući izbornik s artiklima tog ISBN-a. Svaki redak jasno prikazuje sličicu naslovnice, naslov, autora, izdavača, godinu, broj stranica i šifru. Prvi redak je označen, pa Enter odmah popunjava sva polja, bez prelaska na drugu karticu i bez miša.
2. Ako ISBN ne postoji u bazi, sustav ga traži u vanjskim izvorima redom: NSK, Google Books, Open Library i pronađeno izdanje prikazuje u istom padajućem izborniku, s oznakom izvora. Enter upisuje podatke u polja, tirkizno označene. Kursor prelazi na prvu praznu nezaključanu kućicu redom Taba (ako su sve pune, na prodajnu cijenu). Izdavač iz izvora povezuje se s istoimenim indeksiranim izdavačem; mjesto iz izvora ima prednost pred našim indeksom (izdavači sele), a iz indeksa se uzima samo kad ga izvor nema. Svaka ponuda ima sličicu naslovnice (Open Library po ISBN-u; bez slike inicijali), a e-knjige se ne nude (vidi Dopune 17. 12.).

**Polje Naslov:**

1. Nakon trećeg upisanog slova ispod polja prikazuje se najviše deset artikala iz baze sa sličnim naslovom. Svaki redak sadrži sličicu naslovnice, naslov, autora, izdavača i godinu.
2. Odabir popunjava sva polja podacima tog artikla.
3. Zadnji redak izbornika uvijek je „Traži u NSK i vanjskim bazama →” (i kad u bazi nema pogodaka). Vanjski katalozi po naslovu pretražuju se samo na zahtjev: strelicom i Enterom ili klikom na taj redak, najbolje nakon što je upisan i autor. Upit se usmjerava po jeziku: naslov na hrvatskom, srpskom ili bosanskom (prepoznaje se po slovima č, ć, đ, š, ž, ćirilici i čestim riječima) traži se samo u domaćim bazama (NSK, zatim KGZ), naslov na engleskom samo u stranima (Google Books, Open Library), a kad jezik nije jasan, u svima redom NSK → KGZ → Google Books → Open Library. Isto vrijedi za ISBN po oznaci zemlje (978-953 Hrvatska, 978-86 Srbija i bivša Jugoslavija, 978-9958 i 978-9926 BiH → NSK i KGZ; 978-0 i 978-1 engleska izdanja → strane baze). Rezultati se prikazuju u istom izborniku s oznakom izvora, izdavačem, godinom i brojem stranica, da se odabere točno izdanje. Ništa se ne upisuje bez Entera. Automatski upit pri tipkanju ne radi se, jer isti naslov ima mnogo izdanja, a strane baze slabo pokrivaju stara domaća izdanja.

**Odabir prijedloga:** strelicama i Enterom ili klikom miša; Enter upisuje odabrano i prelazi na sljedeću kućicu. Tab preuzima prijedlog samo kad ostane jedan ili kad upis točno odgovara jednom, inače prelazi dalje bez odabira. Esc zatvara izbornik.

**Novi artikl iz postojećeg:** kad je odabran postojeći artikl i djelatnik promijeni neki podatak (npr. stanje), Ctrl+Enter prikazuje pitanje „Stvoriti novi artikl različit od onoga na zalihi?”. Enter (DA) stvara novi artikl s novom šifrom i svim podacima, uz promijenjene vrijednosti. Esc (NE) vraća na uređivanje. Ako nijedan podatak nije promijenjen, sustav bez pitanja povećava količinu postojećeg artikla za 1 i otvara sljedeći unos.

**Naknadno traženje ISBN-a** (gumb sa žaruljicom uz prazan ISBN; Lovro, 17. 12.): iz upisanog naslova, autora, izdavača i godine sustav traži izdanja s ISBN-om u vanjskim izvorima i prikazuje izbornik izdanja (najbolje poklapanje prvo; godina nosi najviše, zatim naslov, izdavač, uvez, autor, broj stranica). Naslovi se uspoređuju bez podnaslova, velikih slova, dijakritika i interpunkcije („-” = „:”). Svaka stavka ima redak razlika prema našem upisu (npr. „≠ god. 2012 · izdavač Vintage Canada”) ili „✓ poklapa se s upisom”. **Odabir upisuje samo ISBN**; ostali upisani podaci se ne mijenjaju, a kućice u kojima se izvor razlikuje dobiju narančasti obrub i, na prijelaz mišem, vrijednost iz izvora. Obrub nestaje kad djelatnik kućicu promijeni. E-knjige se ne nude. Domaća izdanja slabo su pokrivena dok se ne spoji NSK.

## Tijek rada

**Knjiga s ISBN-om:**

1. Kursor je u polju ISBN čim se ekran otvori. Djelatnik skenira barkod ili upiše 13 znamenki i pritisne Enter.
2. Sustav traži knjigu redom: u vlastitoj bazi, zatim u javnom katalogu. Pronađene podatke upisuje u polja i označava ih bojom.
3. Ako knjiga ima naslovnicu u bazi, prikazuje se desno. Ako nema, djelatnik stavlja knjigu na skener i pritiska F2.
4. Kursor skoči ravno na prodajnu cijenu. Djelatnik je upiše i provjeri označena polja.
5. Ctrl+Enter sprema knjigu i otvara prazan ekran s kursorom u polju ISBN.

**Knjiga bez ISBN-a (stara knjiga):**

1. Djelatnik upisuje naslov (i po potrebi autora), a sustav po njima pretražuje vlastitu bazu i javne kataloge.
2. Djelatnik bira točno izdanje s popisa pronađenih, a podaci se upisuju u polja. Ako izdanja nema nigdje, ostala polja upisuje ručno.
3. Polje ISBN ostaje prazno i neobojeno. Klik na gumb sa žaruljicom uz ISBN pretražuje katalog i dopunjava ISBN ili bilježi da izdanje nema ISBN.
4. Dalje jednako kao kod knjige s ISBN-om: cijena, provjera, Ctrl+Enter.

**Za sada isključeno:** prepoznavanje knjige sa slike (fotografija ili sken naslovnice i impresuma, kamera, „Foto AI”). O tome ćemo odlučiti kasnije. Skener i dalje služi za sliku naslovnice na webshopu.

## Raspored ekrana

Cijeli ekran unosa zauzima točno visinu prozora i nikad se ne pomiče prema dolje.

- **Gore:** naslov ekrana, šifra (SKU) nove knjige i jedan redak stanja s kratkom porukom („Pronađeno. Upišite cijenu.”, „Spremljeno: 027193 Očevi i djeca.”).
- **Lijevo:** podaci o knjizi u mreži od četiri stupca, zatim kategorija i podkategorija, ispod njih opis koji zauzima preostalu visinu, a na dnu gumb „Spremi i sljedeća”.
- **Desno:** okvir skenera u omjeru knjige 7 : 10 (uspravno), visok koliko ekran dopušta. Ispod njega, slijeva: suženi odabir DPI-ja, gumbi mjesta skena 1–5, gumb Izreži (ikona), gumb Hrbat i gumb Skeniraj.

Oznake „AUTO”, upute za tipke i ostali tekst koji nije nužan ne prikazuju se. Automatski popunjena polja razlikuju se samo bojom (tirkizno), a polje koje traži pozornost žuto je ili crveno.

**Navigacija:** u gornjem lijevom kutu cijelog administracijskog sučelja, iznad naziva Knjiga.hr, stoje dva gumba: Natrag i Naprijed (Osvježi je za sada uklonjen; F5 i dalje radi). Pomiču prozore, a ne utječu na radnje unutar prozora: iz Upisnice Natrag vodi na popis artikala kalkulacije, a Naprijed natrag u Upisnicu, kao povijest u pregledniku. Gumbi su potrebni jer se program pokreće prečacem s radne površine kao instalirana web aplikacija (PWA), u vlastitom prozoru bez adresne trake i gumba preglednika. Svaki prozor (popis kalkulacija, kalkulacija, Upisnica) treba imati svoju adresu u povijesti, da Natrag i Naprijed vode između prozora, a ne izvan programa. Prečaci Alt+←, Alt+→ i F5 rade i dalje. Ako na ekranu ima nespremljenih podataka, Natrag najprije traži potvrdu, da se unos ne izgubi slučajno. To su drugi gumbi od postojećih strelica ← → u traci artikla, koje listaju između knjiga.

## Polja i tipka Tab

Tab prolazi samo kroz polja koja popunjava čovjek, redom kojim se gleda knjiga: naslovnica, impresum, fizički opis, cijena. Naslov je prvo polje, a ISBN drugo (desno od naslova): pretraga počinje naslovom, a tek kad naslova nema u bazi, djelatnik Tabom prelazi na ISBN i skenira barkod. Kursor je na početku u polju Naslov. Shift+Tab ide unatrag. Polja koja popunjava sustav Tab preskoči, ali se mišem mogu ispraviti.

| Tab | Polje | Kako se popunjava |
| --- | --- | --- |
| 2 | ISBN | Skener ili upis; prima samo znamenke, crtice i razmake sam uklanja; sprema se bez crtica; najviše 13 znamenki (prihvaća i stari ISBN od 10); kućica je dovoljno široka da se vidi cijeli broj |
| 1 | Naslov | Baza, katalog ili AI s naslovnice |
| 3 | Autor | Isto; oblik „Prezime, Ime” |
| 4 | Izdavač | Isto; padajući popis poznatih izdavača |
| — | Mjesto | Automatski iz izdavača (npr. Matica hrvatska → Zagreb), prema dosadašnjim unosima |
| 5 | Godina | Baza, katalog ili AI |
| 6 | Broj stranica | Baza ili katalog |
| 7 | Format (cm) | Baza ili katalog; oblik „14x20” |
| 8 | Uvez | Zadano prazno; tipka M upisuje „Meki”, T upisuje „Tvrdi”, Backspace briše |
| 9 | Stanje | Izbor: N, KN, VD, D; zadano VD (zaključano) |
| 10 | Prodajna cijena | Upisuje čovjek; nakon pronađene knjige kursor skoči ovamo |
| — | Nabavna cijena | Automatski iz prodajne i marže; ne prikazuje se u Upisnici |
| — | Težina (g) | Automatski po formuli (vidi Otvorena pitanja); ne prikazuje se u Upisnici |
| — | Kategorija i podkategorija | Ručno ili žaruljicom (odmah upisuje obje kućice; vidi napomenu „Žaruljica uz Kategoriju” ispod tablice). Dvije kućice jedna uz drugu, u retku ispod Stanja i Prodajne. Tab iz Prodajne dolazi u Kategoriju bez otvaranja popisa; popis se otvara nakon tri slova i nudi i podkategorije (npr. „proza”). Odabir podkategorije popunjava obje kućice i vodi u Opis; odabir kategorije koja ima podkategorije odmah otvara popis podkategorija. Šifre (002.011) se ne prikazuju; × briše odabir |
| 11 | Opis | Opis izdavača automatski; za stare knjige AI na klik |
| 12 | Spremi i sljedeća | Ili Ctrl+Enter iz bilo kojeg polja |

**NAPOMENA ZA IZVOĐAČA (CODE D): ŽARULJICA UZ KATEGORIJU (17. 12. 2026., Lovrina odluka).** Desno od kućice Podkategorija stoji gumb sa žaruljicom (Tab ga preskače, samo klik). Klik **odmah upisuje** kategoriju i podkategoriju, bez izbornika s prijedlozima; upisane kućice označene su tirkizno (automatski), a redak stanja kaže odakle je odluka. Djelatnik ispravlja ako ne odgovara. Zaključane kućice se ne mijenjaju. Za razliku od sadašnjeg weba, kategorija se **ne upisuje sama pri unosu**, nego samo na klik.

- **Najprije naša baza (besplatno):** ako barem 80 % artikala istog autora (najmanje dva) ima istu podkategoriju, upisuje se ona. Ako autora nemamo, gleda se izdavač ili niz (npr. „Znanje – Hit”): najmanje 5 artikala i 70 % u istoj podkategoriji.
- **Inače AI:** jezični model dobiva naslov, autora, izdavača, godinu i opis te **cijeli naš popis kategorija i podkategorija** (iz Indeksa) i smije vratiti samo šifru s tog popisa (podkategoriju, a ako nijedna ne odgovara, kategoriju) i jednu rečenicu razloga. Nove kategorije ili niše AI ne smije izmišljati. Odgovor se provjerava: šifra koje nema na popisu odbacuje se.
- **Bez AI-ja** (nema ključa ili AI ne odgovara): upisuje se najbolja procjena iz baze uz oznaku „nesigurno”, a ako ni nje nema, javlja se da kategorija nije određena.
- **Referentna aplikacija:** server/kategorija.js (poziv Anthropic API-ja, model Claude) i funkcija odrediKategoriju u sucelje/Upisnica.dc.html. API ključ čuva se samo na poslužitelju, nikad u pregledniku. U referentnoj aplikaciji AI dio nije isproban (nema ključa); izvođač bira AI uslugu i model prema svom sustavu. Procjena troška: oko 2 centa po kliku s najjačim modelom, oko 0,1 centa s manjim (za razvrstavanje vjerojatno dovoljnim).

**Tipke:** Enter u polju ISBN pokreće pretragu, F2 skenira naslovnicu, Ctrl+Enter sprema i otvara sljedeću knjigu. U opisu Tab ne smije umetati razmak nego prelazi na gumb Spremi.

**Gumbi samo na klik** (Tab ih preskoči), mali kvadratići s ikonom žaruljice:

- uz ISBN: pretražuje javni katalog i dopunjava ISBN;
- desno od natpisa „Opis”: AI piše opis knjige; do njega gumb „OCR” koji skenira stražnju koricu (uvijek 300 DPI, neovisno o odabiru za naslovnicu). Klik na OCR odmah skenira (kad je Format poznat, punu širinu stakla, a visinu samo do visine knjige uz rezervu) i otvara zaseban privremeni tab „OCR” uz skenove 1–5. Tijek: rez kao kod skenova 2–5 (zadano slobodan rez s dva klika; gumb Izreži mijenja na rez iz kuta), zatim označavanje polja teksta, svako s dva klika (prvi kut, suprotni kut). Kad se polje zatvori, samo taj dio ide u prepoznavanje, a tekst se nastavlja u Opisu kao novi odlomak. Polja ostaju numerirana na skenu, pa se zaredom može označiti više polja. Retci se spajaju u odlomke, a prazan red ostaje gdje je u izvorniku veći razmak. Enter: cijela korica. Esc uvijek vraća jedan korak: prvi kut, zatim zadnje polje (njegov tekst uklanja se iz Opisa, a prvi kut tog polja ostaje), redom do reza, zatim isključuje alat za rez (polja se tada označavaju na cijelom skenu) i na kraju zatvara tab; × u kutu zatvara ga odmah. Ponovni klik na OCR skenira ispočetka. OCR tab i njegov sken se ne spremaju (Lovro, 11. 12.).

## Izvori podataka

Sustav podatke traži ovim redom i staje čim ih nađe:

1. **Vlastita baza** (oko 99.000 naslova): ako naslov već postoji, preuzimaju se svi podaci i naslovnica.
2. **Javni knjižnični katalog:** redom Nacionalna i sveučilišna knjižnica (NSK), Google Books i Open Library, kako sustav radi i sada. Pretraga po ISBN-u, a za knjige bez ISBN-a po naslovu, autoru i godini. Izvođač treba provjeriti način pristupa svakom katalogu i uvjete korištenja.
3. **Opis izdavača:** tekst sa stražnje korice koji izdavači daju knjižarama, preuzet s web stranica izdavača i knjižara (Znanje, Školska knjiga, VBZ, Profil, Superknjižara, Planetopija). Preuzima se samo izdavačev opis, ne recenzije ni vlastiti komentari knjižare. Sada AI opis dodaje nedosljedno; ubuduće se to radi pri svakom unosu.
4. **AI:** kategorija na klik žaruljice (vidi napomenu za izvođača ispod tablice polja) i opis na klik kad izdavačeva opisa nema.

Svako polje pamti odakle je došlo (baza, katalog, AI ili čovjek), da bi se na ekranu moglo obojiti i da bi se kasnije znalo što je provjereno.

**Postojeće stanje:** kartica „Slika & Tražilica” već ima jednu tražilicu (ISBN, naslov ili autor) koja pretražuje lokalnu bazu, NSK, Google Books i Open Library. Izmjena se nadograđuje na nju: rezultati se upisuju izravno u polja bez zasebnog koraka, a tražilica postaje polje ISBN na glavnom ekranu. Pod tražilicom piše „lokalna baza (331 knjiga)”, iako katalog ima 111.929 artikala: prema vlasniku baza sadrži sve naslove, pa je broj vjerojatno greška u prikazu.

## Skener naslovnice

Skeniranje se pokreće iz istog ekrana, bez otvaranja drugog programa: klikom bilo gdje na okvir Skenera, tipkom F2 ili gumbom Skeniraj. Klik na okvir odmah pokreće fizički skener s odabranim DPI-jem. Okvir tijekom rada prikazuje faze (pokretanje, skeniranje uz liniju koja prelazi preko slike); automatsko rezanje rubova za sada se ne radi, a slika se otkriva odozgo prema dolje kako stiže sa skenera. Dok skeniranje traje, novi klik se ne prima. Ako naslovnica već postoji, klik skenira ponovo i zamjenjuje je.

- **Rezolucija:** padajući izbor 75, 150, 300 i 600 DPI ispod okvira, posebno za naslovnicu, OCR i dodatne skenove. Zadane vrijednosti postavljaju se u Opcijama skenera: naslovnica 75, OCR 300, dodatni skenovi 150 DPI (Lovro, 11. 12.).
- **Rezanje:** hrbat i prednja korica skeniraju se zajedno, a knjiga se uvijek polaže u kut sa strelicom skenera (vidi Položaj knjige i okret). Nakon skena naslovnice (sken 1) sustav je odmah u načinu reza: pravokutnik se crta od gornjeg lijevog kuta skena do kursora, uz ispis širine i visine u cm uživo (pikseli ÷ DPI × 2,54), a jedan klik na donji desni kut korice izreže sliku. Shift+klik postavlja prvi kut ručno (rez s dva klika, kad knjiga nije u kutu). Gumb Izreži vraća prvotni sken i zadani način reza; ponovni pritisak dok rez još nije napravljen mijenja način: rez iz kuta (jedan klik) ili slobodan rez (dva klika na bilo koja dva suprotna kuta) (Lovro, 17. 12.). Nakon reza sustav sam prelazi na liniju hrpta: okomita linija prati miš unutar izrezane slike i ispisuje širinu korice i hrpta; klik na granicu hrpta i korice upisuje u polje Format širinu korice (od linije do desnog ruba) i visinu reza, zaokruženo na cijeli cm, kao vrijednost sustava (tirkizno); ručni upis ima prednost. Esc ili Enter u koraku hrpta znači knjigu bez hrpta: Format je cijeli rez (Lovro, 10. 12.). Esc uvijek vraća jedan korak: poništava prvi kut kod reza s dva klika, nakon reza vraća prvotni sken, a zatim isključuje alat za rez (naslovnica se sprema samo izrezana) (Lovro, 17. 12.). Prvotni, neizrezani sken vraća gumb Izreži (ikona rezanja). Okvir Skener pri kliku prima fokus, pa tipke rade i kad miš više nije nad skenom. Gumb Hrbat ponovo otvara liniju hrpta. Debljina hrpta sprema se u pozadini (moguća buduća osnova za težinu). Spremljena slika je hrbat i korica zajedno (JPEG izrezan prema rezu); linija služi samo za mjerenje. Naslovnica se trajno sprema tek kad se kalkulacija završi, i samo za artikle koji su tada još u kalkulaciji; do tada čeka uz kalkulaciju (Lovro, 10. 12.). Sirovi sken briše se nakon reza. Klik na sken nakon skeniranja ne pokreće novi sken; novi sken je gumb Skeniraj ili F2. Mjerenje vrijedi samo za sken 1. Automatsko prepoznavanje rubova se ne radi. Rotacija ostaje.
- **Opcije skenera (11. 12.):** zasebna stavka u lijevom izborniku (POSTAVKE). Vrijedi za računalo i može je mijenjati svaki djelatnik. Raspored je kao u Upisnici: lijevo kućice postavki, desno okvir Skener s probnim skenom na kojem se svaka promjena odmah vidi. Postavke su skener (popis spojenih uređaja), okret slike 0, 90, 180 ili 270° uz zrcaljenje, početni kut reza, zadani DPI za naslovnicu, OCR i dodatne skenove, rezerva oko formata (zadano 1 cm) i OCR u sivim tonovima. Knjiga se uvijek polaže u kut stakla sa strelicom, jer skener ondje počinje snimati. Iz okreta sustav zna u kojem je kutu okvira korica (0 gornji lijevi, 90 gornji desni, 180 donji desni, 270 donji lijevi; zrcaljenje zamjenjuje lijevo i desno), pa rez kreće iz tog kuta. Postavke se pamte kao profil po skeneru, pa novi skener dobiva svoje. Promjene su nacrt dok se ne spreme gumbom „Spremi za ovaj skener”; prije spremanja sustav prikazuje popis promjena i pita „Jeste li sigurni?” (Enter potvrđuje, Esc odustaje). Izlaskom iz opcija nespremljeni nacrt se odbacuje. Primjer: glavni skener u radnji ima okret 0, Canon CanoScan LiDE 400 okret 180. Mjere u cm računaju se iz DPI-ja skena.
- **Prikaz izrezane korice:** nakon reza korica se povećava koliko okvir dopušta i centrira se, s jednakim trakama lijevo i desno (ili gore i dolje) u boji pozadine. Ne razvlači se i ne reže (Lovro, 10. 12.).
- **PRILAGODITI RAJKOVOM RJEŠENJU SPREMANJA SLIKA NASLOVNICA.** Referentna aplikacija sprema slike u lokalnu mapu (podaci/naslovnice, npr. 068479.jpg i 068479-2.jpg do -5.jpg). U sadašnjem sustavu baza i webshop su na internetu, a slike u cloudu; način spremanja određuje izvođač (Rajko). Iz aplikacije se preuzimaju samo pravila: rez, naziv po šifri artikla i spremanje tek nakon završetka kalkulacije (Lovro, 17. 12.).
- **Dodatni skenovi 2–5 (11. 12.):** vrijede isti zakoni kao za sken 1: rez, Enter bez reza, Esc korak natrag. Razlika (Lovro, 17. 12.): ovdje je zadan slobodan rez s dva klika, jer se knjiga pri skeniranju unutrašnjosti priljubi uz onaj rub koji treba (lijevo ili desno); gumb Izreži mijenja na rez iz kuta. Esc nakon prvotnog skena isključuje alat za rez i sken ostaje cijel (briše se gumbom ×). Kad je Format poznat, skenira se puna širina stakla, a visina samo do visine knjige uz rezervu (vrijeme skena ovisi o visini, jer glava putuje po visini stakla; knjiga mora biti uz rub od kojeg skener kreće), pa skener radi kraće, a skraćeni sken odmah se povećava da ispuni okvir. Naslovnica (sken 1) uvijek se skenira s cijelog stakla. Skenovi se spremaju uz artikl kao naslovnica, tek nakon završetka kalkulacije: naslovnica nosi šifru artikla (npr. 068479.jpg), a dodatni skenovi 068479-2.jpg do 068479-5.jpg.
- **Tijekom skeniranja (11. 12.):** okvir Skener ostaje prazan, bez animacije, trake napretka ili natpisa; što se događa piše samo u traci poruka (npr. „Skeniranje na 75 DPI…”). Esc prekida skeniranje bez slike. Pregled uživo i promjena brzine fizičkog skenera nisu mogući, jer WIA sliku daje tek na kraju skena.
- **Okvir** prikazuje sliku u omjeru knjige i što veći, jer je to jedini element ekrana koji treba vizualnu provjeru.
- Ako naslovnica već postoji u bazi, prikazuje se odmah i skeniranje nije potrebno.

**Zaključavanje kućica (načelo „na temelju prethodnog artikla”).** Zaključana kućica u sljedeći artikl prenosi vrijednost iz prethodno upisanog artikla iste kalkulacije. Klik na naziv kućice je zaključava, a ponovni klik otključava. Zaključavati se mogu Autor, Izdavač (zajedno s Mjestom), Godina, Uvez, Format, Stanje, Količina, Prodajna cijena, Kategorija i Podkategorija. Zaključavanje Podkategorije zaključava i Kategoriju, a zaključavanje Kategorije zaključava samo nju. Otključavanje Kategorije otključava i Podkategoriju. Zaključana kućica ima obojen naziv i isprekidani rub u boji naglaska, bez ikone. Ne može se mijenjati, Tab je preskače, a nakon spremanja zadržava vrijednost. Kad se iz prijedloga odabere knjiga, zaključane kućice zadržavaju svoju vrijednost. Pri ulasku u novu ili drugu kalkulaciju Upisnica se potpuno prazni, a zaključane ostaju samo Količina (1) i Stanje (VD).

**Prijedlozi (Naslov, Autor, Izdavač).** Nakon tri upisana slova nudi se padajući popis, jedan redak po stavci, s istaknutim upisanim dijelom. Svako novo slovo sužava popis. Kad ostane jedna stavka, ili kad upis točno odgovara jednoj stavci, Tab je preuzima bez Entera. Kod Naslova redak ima i malu naslovnicu te autora, izdavača, godinu i šifru. Izdavači uključuju i nakladničke nizove (npr. „Znanje - Hit”). Uz izdavača se automatski upisuje Mjesto. Kad upisani autor ne postoji, nudi se „+ Dodaj novog autora: Prezime, Ime”, koji se dodaje samo Enterom ili klikom, nikad Tabom. Sustav sam slaže oblik „Prezime, Ime”. Gumb „Odbaci” vraća kućice na stanje prije odabira iz prijedloga.

**Prodajna cijena.** Uvijek u formatu 0,00 € (npr. 6,00 €; 1.234,00 €). Upisuje se samo broj, a format se primjenjuje kad kursor izađe iz kućice. Količina se upisuje samo u kućicu Kol (zadano 1).

**Provjera praznih kućica pri spremanju.** Ako je pri „Spremi i sljedeća” (Ctrl+Enter) neka kućica prazna, sustav pita „Jeste li sigurni?” i navodi prazne kućice, koje se zacrvene. Enter (DA) sprema knjigu ovakvu kakva je, a Esc (NE) vraća kursor u prvu praznu kućicu. Provjeravaju se sve kućice osim ISBN-a i Opisa, jer neke knjige nemaju ISBN ili opis. Podkategorija se traži samo ako odabrana kategorija ima podkategorije. Naslov i prodajna cijena i dalje su obavezni i bez njih se ne može spremiti.

**Indeksiranje novih autora i izdavača (važno).** Novi autor („+ Dodaj novog autora” ili autor novog artikla) ulazi u trajni popis autora tek kad se kalkulacija završi, i samo ako ga u tom trenutku koristi barem jedan artikl te kalkulacije. Do tada se nudi samo unutar iste kalkulacije, s oznakom „novi autor”. Tako se pogrešno upisan autor, koji je u međuvremenu ispravljen ili uklonjen, nikad ne indeksira. Isto pravilo vrijedi za izdavače („+ Dodaj novog izdavača”, nakon čega kursor ide u Mjesto; mjesto se pamti uz izdavača). Ostala pravila za kućice: Enter na prijedlogu upisuje ga i prelazi u sljedeću kućicu; Tab upisuje prijedlog kad je ostao samo jedan; kućica je zelena tek kad upis zadovoljava njezina pravila; gumb „Odbaci” (crven, stalno vidljiv) poništava zadnji odabir izdanja ili prazni nespremljeni upis (zaključane kućice ostaju).

**Stalna stavka za novi unos.** Na kraju padajućeg izbornika autora i izdavača uvijek stoji „+ Dodaj novog autora/izdavača”, i kad upis odgovara postojećem imenu. Tako se mogu unijeti dva autora istog imena i prezimena (rijetko, ali moguće). Kad ime već postoji, stavka glasi „+ Dodaj novog autora istog imena” i stvara zaseban zapis. Tab je nikad ne odabire; dodaje se samo Enterom ili klikom. Izvođač treba predvidjeti kako će se takvi zapisi razlikovati u popisu i na webu (npr. godine rođenja ili napomena).

**Panel „Više”.** Gumb „Više” u zaglavlju okvira Skenera, samo na klik, zamjenjuje Skener panelom istih dimenzija (Esc ili „Skener” vraća Skener). Polja:

- **Osobe:** jedan redak s izborom uloge (autor, prevoditelj, ilustrator, urednik) i upisom imena; „+ Dodaj osobu” dodaje novi redak, × ga uklanja, a broj redaka nije ograničen. Prijedlozi iz istog popisa osoba kao Autor, oblik „Prezime, Ime”. Nova osoba vrijedi samo u toj kalkulaciji i ulazi u trajni popis kad se kalkulacija završi, ako je neki artikl još koristi. Artikl pamti svaku osobu s njezinom ulogom. Podnaslov nema zasebnu kućicu: upisuje se u Naslov, u nastavku naslova.
- **Akcijska cijena:** format 0,00 €.
- **Marža, nabavna cijena, težina:** računa sustav (tirkizno); ručna izmjena vrijedi samo za taj artikl.
- **Ključne riječi:** AI prijedlog, ručno se dodaju i brišu.
- **Info kutak:** interna bilješka, vidljiva samo administratorima; nikad se ne prikazuje na webu ni u izvozu.
- **Porez i KPD 2025:** postavlja sustav (KPD prema kategoriji ili zadanoj šifri za knjige; prikazano radi rijetkog ispravka, npr. razglednice i grafike). Točne šifre potvrđuje knjigovođa.

Antikvarne oznake, niz ili biblioteka, broj izdanja i napomena o oštećenjima upisuju se u Opis.

**Zakoni Upisnice (sažetak, 4. 12.).** Pravila za cijeli obrazac na jednom mjestu; gdje se razlikuju od starijih dijelova ovog dokumenta, vrijedi ovaj sažetak.

- **Redoslijed Taba:** Naslov → ISBN → Autor → Izdavač → Godina → Str. → Uvez → Format → Stanje → Prodajna → Kategorija → Podkategorija → Opis. Shift+Tab ide natrag. Mjesto se puni uz izdavača; kursor u Mjesto ide samo kod novog izdavača. Kol i gumbi koji rade samo na klik ne troše Tab. Zaključane kućice Tab preskoči.
- **Prijedlozi:** nakon tri slova, sužavaju se sa svakim slovom. Tab preuzima prijedlog kad ostane jedan ili kad upis točno odgovara; Enter upisuje odabrano i prelazi na sljedeću kućicu; Esc zatvara izbornik. Novi autor ili izdavač dodaje se samo Enterom ili klikom.
- **Boje:** tirkizno = upisao sustav; zeleno = čovjek ispravno popunio; neobojeno = nedovršeno; crveno = prazna kućica pri spremanju; žuto = samo upisan, a neispravan ISBN.
- **Spremanje:** Ctrl+Enter ili „Spremi i sljedeća”. Ako nedostaje kućica (osim ISBN-a i Opisa), upit „Jeste li sigurni?”: Enter sprema, Esc vodi u prvu praznu. Nakon spremanja obrazac se prazni, a zaključane kućice zadržavaju vrijednost.
- **Odbaci:** crveni gumb, uvijek vidljiv; poništava odabir izdanja ili prazni nespremljeni upis, a zaključane kućice ostaju.
- **Zaključavanje:** klik na naziv kućice, „na temelju prethodnog artikla”. Nova kalkulacija vraća sve na početak; zaključani ostaju samo Stanje VD i Količina 1.
- **Indeksiranje:** novi autori i izdavači ulaze u stalni popis tek kad se kalkulacija završi, i samo ako ih koristi neki artikl te kalkulacije.
- **Završi kalkulaciju** radi samo na klik, nikad tipkom.

Izvođač treba provjeriti može li se izabrani skener upravljati iz preglednika, uključujući odabir DPI-ja (ovisi o modelu i upravljačkom programu).

**Referentna aplikacija (10. 12.).** Ponašanje opisano u ovom dokumentu radi i u radećoj referentnoj aplikaciji (privatni repozitorij [lovromedimorec-a11y/Upisnica](https://github.com/lovromedimorec-a11y/Upisnica)): Node.js i SQLite, pravi skener preko Windows WIA i ugrađeni Windows OCR. Izvođač je preslikava 1:1 u svoj sustav; gdje se dokument i aplikacija razlikuju, provjeriti s Lovrom.

## Provjere i boje

Sustav provjerava unos dok se piše i ne dopušta spremanje dok obavezna polja nisu ispravna.

| Provjera | Kada | Prikaz |
| --- | --- | --- |
| ISBN nije valjan (kontrolna znamenka) | Odmah | Žuto + poruka „Skenirajte ponovo” |
| ISBN prazan, a knjiga učitana | Nakon učitavanja | Neobojeno (prazan ISBN nije greška; od 4. 12.) |
| Godina manja od 1450. ili veća od tekuće | Odmah | Crveno |
| Broj stranica 0 ili nerealno velik | Odmah | Crveno |
| Prodajna cijena prazna ili 0 | Pri spremanju | Crveno, spremanje blokirano |
| Naslov prazan | Pri spremanju | Crveno, spremanje blokirano |
| Stanje „novo” uz staru godinu | Pri spremanju | Upozorenje, spremanje dopušteno |

Boje: tirkizno je polje koje je popunio sustav; zeleno je kućica koju je čovjek ispravno popunio (upis zadovoljava pravila kućice); neobojeno je nedovršeno; žuto je samo upisan, a neispravan ISBN; crveno je prazna kućica pri spremanju ili greška. Polje koje je čovjek promijenio gubi tirkiznu boju.

## Dopune 17. 12. 2026.

Sve je ugrađeno u referentnu aplikaciju i skicu.

- **Indeksi (novi ekran, KATALOG u lijevom stupcu).** Pregled i uređivanje indeksiranih podataka; mijenja svaki djelatnik. Kartice: Autori i osobe, Izdavači (s mjestom), Kategorije, Podkategorije. Radnje: ispravak (vrijedi za sve artikle), spajanje duplikata u ispravnu stavku, dodavanje, brisanje samo neiskorištenih stavki; svaka radnja uz potvrdu (Enter potvrđuje, Esc odustaje). Kategorije se uređuju, ali ne spajaju. **Ispravak mjesta izdavača mijenja mjesto na svim artiklima tog izdavača** (mjesto označava izdavača); potvrda kaže koliko je artikala zahvaćeno.
- **Kategorije i podkategorije** zamijenjene popisom s weba (37 kategorija). Postojeće šifre zadržane, nove podkategorije dobile su sljedeće slobodne šifre; uklonjene 027 Grafike, 028 Publicistika i 035 Petikat (nisu na webu, nijedan artikl ih ne koristi).
- **Pretraga po ISBN-u u vanjskim izvorima:** Open Library i Google Books (Google radi i bez ključa, ali uz malu zajedničku dnevnu kvotu; vlastiti besplatni ključ preporučuje se). NSK i KGZ čekaju službeni pristup (Z39.50/SRU). Strana izdanja izvan engleskog govornog područja (npr. 978-2, francuska) slabo su pokrivena; mogući dodatni izvori su nacionalne knjižnice (BnF, DNB).
- **Naslovnica iz izvora:** kad Open Library ima naslovnicu, ona se nakon odabira izdanja prikazuje u okviru Skener kao prijedlog s oznakom izvora i sprema se kao sken; F2 skenira preko nje. Googleove slike se ne koriste (uvjeti korištenja).
- **Sličice naslovnica u svim izbornicima prijedloga** (ISBN, Naslov, žaruljica) umjesto inicijala autora: za artikle iz baze naša spremljena naslovnica, za vanjske izvore Open Library po ISBN-u. Bez slike ostaju inicijali.
- **E-knjige se ne nude** u pretrazi izdanja: prepoznaju se po oznaci izvora (eBook, elektronički izvor, OverDrive) ili po oznaci distributera e-knjiga u ISBN-u (978-1-281, -282, -283, 978-0-585). Zaglavlje izbornika kaže koliko je skriveno. Gdje izvor zna oblik, uz izdanje piše Tvrdi ili Meki i to se boduje prema kućici Uvez.
- **Brisanje prazne kalkulacije s popisa:** u „Sve kalkulacije” na kraju retka crveni ×, samo za otvorenu kalkulaciju bez artikala.
- **Gumb „Ukloni” u otvorenoj kalkulaciji:** novi artikl ulazi u bazu odmah pri spremanju (dobiva šifru i vide ga svi djelatnici, pa ne nastaju duplikati), a u prijedlozima nosi oznaku „u otvorenoj kalkulaciji br. N”. „Ukloni” takav artikl **briše iz baze**; kod retka „količina +N” vraća zalihu na prethodno stanje. Novi artikli koji nisu ni u jednoj kalkulaciji (zaostali prije ovog ispravka) dobivaju zalihu 0.
- **OCR:** okolina označenih polja zatamnjuje se samo jednom (jedan sloj s otvorima), a zeleni okvir polja ostaje jasno vidljiv bez obzira na broj polja.
- **Upute u Skeneru samo u traci poruka:** okvir Skener ne prikazuje nikakvu traku s uputama preko skena (prije je pokrivala knjigu); upute za rez, hrbat i OCR pišu se samo u traci poruka na dnu ekrana, kao i stanje tijekom skeniranja (Lovro, 17. 12.).
- **Skenovi 2–5 i OCR:** puna širina stakla, visina do visine knjige iz Formata uz rezervu; zadan slobodan rez s dva klika, gumb Izreži mijenja na rez iz kuta; Esc: prvi kut → prvotni sken → isključi alat (vidi Skener naslovnice i Opis).
- **Kursor pri rezu i označavanju OCR-a:** dvobojni križić (bijeli obrub, crna linija) s ružičastim središtem, vidljiv na svakoj boji korice.
- **Opis bez provjere pravopisa:** preglednik ne podcrtava riječi u Opisu crvenom bojom (tekst je većinom preuzet s korice).
- **Indeksi, Spoji:** nakon klika na Spoji kursor ide u tražilicu Indeksa, a Esc uvijek odustaje od spajanja, i kad fokus nije u kućici.

## Otvorena pitanja

- [ ] **Formula težine.** Pretpostavka: (stranice ÷ 2) × širina (m) × visina (m) × 80 g/m² × faktor uveza. Za meki uvez faktor 1,15 daje točno 434 g, koliko sadašnji sustav prikazuje za knjigu 14×20 cm od 337 stranica. Treba potvrditi gramažu i faktor za tvrdi uvez (u skici 1,35).
- [ ] **Nabavna cijena.** Kako se točno računa iz prodajne i marže, i vrijedi li isti omjer za sve dobavljače? U skici: prodajna × (1 − marža).
- [ ] **Postojeći gumb „Dopuni polja”.** Što sada radi i odakle povlači podatke? O tome ovisi što se može ponovo iskoristiti.
- [ ] **Skener.** Proizvođač i model.
- [ ] **Stablo kategorija.** Glavne kategorije (001–041, 40 stavki) dobivene su i ugrađene u skicu; od podkategorija poznata je samo 002.010 Strana proza. Treba popis podkategorija za kategorije koje ih imaju.
- [ ] **Dodatni prijedlozi** (čekaju odluku): upozorenje na duplikat i „Dodaj primjerak”, prijedlog cijene, skupni unos za kutije, zvučni signal, antikvarne oznake (posveta, potpis, prvo izdanje).

* [ ] **Isti primjerak bez promjena.** Riješeno: povećava se količina postojećeg artikla, bez pitanja.

- [ ] **Mjesto KGZ-a u redu izvora.** Riješeno: KGZ se ne koristi. Izvori su lokalna baza, NSK, Google Books i Open Library.

## Prikaz na različitim ekranima (10. 12. 2026., Lovrina odluka)

Sučelje je statično i jednako na svim računalima (stolna računala i laptopi). Ne koristi se prilagodljivi (responsive) raspored koji preslaguje ili sužava kućice.

- Sučelje se crta u jednoj osnovnoj veličini (radna ploha fiksne širine i visine u pikselima). Osnovna veličina je 1440×900 CSS piksela (omjer 16:10), kao u skici; taj raspored je Lovro odabrao kao ciljani izgled. Na ekranima drugačijeg omjera ploha se razmjerno smanji ili poveća da stane po visini (npr. na laptopu 1920×1080 uz mjerilo 125 % u pregledniku na oko 79 %), a sa strane ostaju prazne trake.
- Cijela radna ploha razmjerno se povećava ili smanjuje da stane u prozor aplikacije (npr. CSS transform scale prema manjem od omjera širine i visine prozora). Raspored kućica, omjer skenera 7:10 i redoslijed Taba ostaju isti na svakom ekranu.
- Ako omjer ekrana nije isti kao omjer radne plohe, preostali prostor sa strane ostaje prazan, u boji teme (svijetla/tamna).
- Unutar radne plohe ne koriste se visine vezane uz prozor (100vh, %) ni pomicanje (scroll).
- Skaliranje mora uzeti u obzir Windows skaliranje (125 %, 150 %) i zoom preglednika, tako da rezultat bude isti bez obzira na te postavke.
