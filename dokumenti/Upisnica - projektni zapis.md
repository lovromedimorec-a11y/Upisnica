# Upisnica – projektni zapis

Novi sustav unosa knjiga za Knjiga.hr: ideje, odluke i rješenja · Dec 3, 2026 · @Lovro

## Popis obaveza

Zadaci za Dec 4, 2026; gotovi su označeni kvačicom.

- [x] Omogućiti odabir linija za hrbat knjige na skenu i automatski izračun dimenzija
- [x] Smisliti rješenje za „Više” (riješeno 10. 12., vidi odlomak Panel „Više”)
- [x] Smisliti rješenje za količine
- [x] Omogućiti nazive kalkulacija
- [ ] Omogućiti ispis kalkulacija u Unos knjiga → Sve kalkulacije

**Za neki drugi put:**

- [ ] Test ISBN pretrage na 50–100 knjiga iz baze: koja polja popunjavaju NSK, Google Books i Open Library, a koja ostaju prazna (npr. uvez). Potrebno: popis ISBN-ova iz baze, besplatan Google Books API ključ i podatak od izvođača kojim kanalom sustav dohvaća NSK (web katalog traži hCaptcha, pa automatski upit ne prolazi). Open Library već je dostupan. Povezan prijedlog: kursor nakon odabira ide na prvo prazno polje, a ne uvijek na cijenu.
- [ ] Izvlačenje opisa s online knjižara
- [ ] Na kraju: simulacija upisa po scenarijima (knjige koje imamo i koje nemamo; 8 situacija od „količina +1” do ručnog upisa), najprije kao popis scenarija, kasnije sa stvarnim knjigama iz baze
- [ ] Pretraživanje knjiga prema autoru: upisati autora, zaključati kućicu, a prijedlozi naslova tada prikazuju samo njegove naslove koje imamo u bazi (zapisano 4. 12.)

## Polazište i cilj

Cilj projekta je da djelatnik knjigu s ISBN-om unese u nekoliko sekundi: skenira barkod, odabere ponuđeno izdanje, upiše cijenu i spremi. Sve ostalo sustav popunjava sam, a čovjek samo provjerava.

Knjiga.hr je obiteljski antikvarijat koji prodaje rabljene knjige i izdaje nove (Ex libris). Knjige unose svi zaposlenici, u administracijsko sučelje web trgovine Knjiga.hr. Sučelje izrađuje vanjski izvođač (CODE D, Rijeka), pa ovaj projekt ne mijenja kod, nego izvođaču daje specifikaciju i interaktivnu simulaciju.

Sadašnji unos ima tri glavna problema:

- **Previše ulaza.** Na unos vode četiri mjesta („Brzi unos” u izborniku i zaglavlju kataloga te dva gumba „+ Nova knjiga”), pa djelatnici ne rade jednako.
- **Previše radnji.** Pretraga je zaseban korak, a polja se popunjavaju na više kartica i mišem.
- **Nedosljedna automatika.** AI opis i „Dopuni polja” rade nepouzdano, a izvori podataka nisu jasno poredani.

Šira namjera vlasnika je automatizirati birokratske poslove kako bi ostalo više vremena za kreativni rad. Unos knjiga je prvi takav posao.

## Načela

Svaka odluka u projektu provjerava se prema pet načela koja je postavio vlasnik.

1. **Jedan ekran, bez pomicanja.** Upisnica sva stane u visinu prozora i ništa se ne pomiče prema dolje.
2. **Samo nužni podaci.** Na ekranu je samo ono što djelatnik upisuje ili provjerava. Ono što sustav računa sam (nabavna cijena, težina) ne prikazuje se.
3. **Minimum radnji.** Nijedan klik ni pritisak tipke koji nije nužan.
4. **Tipkovnica.** U Upisnici se kreće tipkom Tab naprijed i Shift+Tab natrag, a sprema se s Ctrl+Enter. Gumbi koji se rijetko koriste rade samo na klik i Tab ih preskoči. Ovo vrijedi samo za Upisnicu; ostali prozori normalno se koriste mišem.
5. **Manje grešaka.** Sustav provjerava unos dok se piše, ponuđene vrijednosti zamjenjuju slobodan upis, a boje polja odmah pokazuju porijeklo podatka: tirkizno je popunio sustav, žuto traži pozornost, crveno je greška.

## Struktura: kalkulacije i Upisnica

Sva četiri dosadašnja ulaza zamjenjuje jedna stavka bočnog izbornika, **„Unos knjiga”**. Ona vodi kroz tri prozora:

1. **Popis kalkulacija.** Sve kalkulacije, najnovija na vrhu. Redak prikazuje broj, datum, naziv i dobavljača, djelatnika, broj artikala, iznos i status (Otvorena ili Završena). Gumb „+ Nova kalkulacija” otvara karticu Kalkulacija nove, prazne kalkulacije.
2. **Kalkulacija.** Artikli jedne kalkulacije, zadnji na vrhu: redni broj upisa (prvi upisani je 1.; nakon uklanjanja se prenumerira), sličica naslovnice, šifra, naslov i autor, izdavač i godina, prodajna cijena te oznaka „novi artikl” ili „količina +1”. U zaglavlju su neobavezan naziv i dobavljač, a gumb „+ Upiši knjigu” otvara Upisnicu. Dvoklik na redak otvara artikl u Upisnici za ispravak. Crveni gumb „Ukloni” miče artikl, a zeleni „Završi kalkulaciju” zaključuje kalkulaciju. Otvorena kalkulacija bez ijednog artikla (npr. kad su svi uklonjeni) umjesto „Završi” ima crveni gumb „Obriši kalkulaciju”; završena ili neprazna kalkulacija ne može se obrisati.
3. **Upisnica.** Ekran za upis podataka o knjizi, opisan u sljedećem poglavlju.

Tijek upisa (4. 12.): Unos knjiga → + Nova kalkulacija → Kalkulacija (naziv po želji, dobavljač) → + Upiši knjigu → Upisnica.

**Kalkulacija** je dokument koji okuplja sve artikle jednog unosa; u starom programu zvala se primka. Pravila:

- **Svaki djelatnik ima svoju kalkulaciju.** Više ljudi može upisivati istodobno, ali nikad dvoje u istu. Tuđu otvorenu kalkulaciju drugi djelatnik može preuzeti gumbom „Preuzmi kalkulaciju”, npr. kad kolega završi smjenu prije nego što je dovrši; od tada je vodi on i može je završiti, a sustav pamti preuzimanje. U završenu kalkulaciju ne upisuje se.
- **Dobavljač vrijedi za cijelu kalkulaciju.** Primjeri: Građani (otkup rabljenih knjiga od fizičkih osoba, zadano), Ex libris (vlastito izdavaštvo), izdavač od kojeg su knjige naručene. Zadan je Građani, a mijenja se u zaglavlju kartice Kalkulacija, ne u Upisnici, jer se odnosi na sve artikle, a ne na pojedini. Može se mijenjati sve dok je kalkulacija otvorena (odluka 4. 12.), a promjena vrijedi za sve njezine artikle; završena kalkulacija se ne mijenja.
- **Naziv kalkulacije je neobavezan.** Služi za orijentaciju, jer je dobavljač većinom isti (Građani), a dnevno zna biti dvije ili tri kalkulacije. Upisuje ga djelatnik kad mu zatreba, u polju u zaglavlju kartice Kalkulacija, dok je kalkulacija otvorena. Softver naziv ne izmišlja; bez naziva u popisu piše „Bez naziva”, a na vrhu broj kalkulacije.
- **Kartice „Kalkulacija” i „Upisnica”** stoje ispod zaglavlja i prebacuju između popisa artikala i unosa. Kartica se zove samo „Kalkulacija”, bez broja, jer označava vrstu prikaza. Koja je kalkulacija otvorena, piše na vrhu ekrana: „Kalkulacija br. 120” ili, ako joj je upisan naziv, sam naziv (npr. „Otkup sa sajma”). Na dnu kartice Kalkulacija stalno stoji redak sa zbrojem: broj artikala, koliko je novih artikala, a koliko „količina +1”, te ukupna prodajna vrijednost. Nabavna vrijednost i razlika u cijeni ne prikazuju se, jer se računaju po istom pravilu (odluka 4. 12.). Dobavljač je u izborniku kartice Kalkulacija; u Upisnici na vrhu stoje samo naziv ili broj kalkulacije i šifra nove knjige.
- **„Završi kalkulaciju” radi samo na klik.** U starom sustavu Ctrl+Enter je zaključivao primku; kod nas Ctrl+Enter sprema artikl, pa se kalkulacija ne smije moći zaključiti slučajno.

**Navigacija.** Gumbi Natrag i Naprijed su u gornjem lijevom kutu, desno od loga Knjiga.hr, jer se program pokreće prečacem s radne površine kao instalirana web aplikacija (PWA): otvara se u vlastitom prozoru bez adresne trake i gumba preglednika. Svaki prozor (popis kalkulacija, kalkulacija, Upisnica) ipak treba imati svoju adresu u povijesti, da rade i Alt+← i Alt+→. Oni pomiču prozore, a ne poništavaju radnje: iz Upisnice Natrag vodi na kalkulaciju, a Naprijed natrag u Upisnicu. Ako ima nespremljenih podataka, Natrag najprije traži potvrdu. Gumb Osvježi uklonjen je 4. 12. 2026. jer nije nužan (F5 i dalje radi); lako se vraća ako zatreba.

## Upisnica polje po polje

Upisnica ima dva stupca. Lijevo su podaci o knjizi u mreži od četiri stupca, ispod njih Opis, koji zauzima preostalu visinu, i redak s gumbom „Spremi i sljedeća”. Desno je okvir Skenera u omjeru knjige 7 : 10. Iznad su naslov ekrana, šifra nove knjige i jedan redak stanja s kratkom porukom.

Tab prolazi samo kroz polja koja popunjava čovjek, redom kojim se gleda knjiga: naslovnica, impresum, fizički opis, cijena. Naslov je prvo polje, a ISBN drugo, desno od njega: pretraga počinje naslovom, a tek kad ga nema u bazi, djelatnik Tabom prelazi na ISBN.

**Raspored redaka (4. 12.).** 1: Naslov i ISBN. 2: Autor, Izdavač, Mjesto, Godina (kućica za 4 znamenke). 3: Stranice (4 znamenke), Uvez (M → Meki, T → Tvrdi), Format (5 znakova, npr. 14x20), Stanje (N, KN, VD, D) i, na kraju retka, Prodajna cijena; odmah iza Stanja je Količina (zadano 1, Tab je preskoči; prečac „8\*20” u Prodajnoj uklonjen je 4. 12. na Lovrin zahtjev, pa se količina upisuje samo u Kol), a Prodajna cijena ostaje odvojena na kraju retka. Količina se nakon spremanja vraća na 1; kod postojećeg artikla dodaje se zalihi („količina +20”). U kalkulaciji redak pokazuje „× 20”, a redak sa zbrojem i broj primjeraka. 4: Kategorija i Podkategorija. Ispod: Opis. Tab ide istim redom (Uvez je sada 7., Format 8.). Stanje KN (kao novo) dodano na zahtjev vlasnika.

**Autor i Naslov: sužavanje i Tab (4. 12.).** Autor radi kao Naslov: nakon tri slova prezimena nude se autori iz popisa, a svako sljedeće slovo sužava popis (zarez i ime sužavaju dalje, npr. Matoš / Matošec). Kad ostane jedan jedini autor, Tab ga upisuje i prelazi dalje, bez Entera; dok ih ima više, Tab ostavlja upisano i ide dalje. Isto vrijedi za Naslov: kad u bazi ostane jedan jedini artikl, Tab ga preuzima i popunjava kućice. Ako tako Tab preuzme pogrešan naslov, vraća se gumbom Poništi odabir.

**Izdavač (4. 12.).** Ista logika kao Naslov i Autor: nakon tri slova nude se izdavači čiji naziv tako počinje, svako slovo sužava popis, a kad ostane jedan, Tab ga upisuje i prelazi dalje. Uz izdavača se automatski upisuje Mjesto. Logika Stranica, Godine i ISBN-a ostaje kakva jest (Lovro, 4. 12.).

**Izgled prijedloga (4. 12.).** Prema snimci postojećeg sustava: Naslov, Autor i Izdavač nude prijedloge u istom jednostavnom popisu, jedan redak po stavci, s istaknutim upisanim dijelom. Kod Naslova je uz desni rub sitno dopisano autor, izdavač, godina i šifra (ili vanjski izvor), da se izdanja mogu razlikovati. Izdavači uključuju i nakladničke nizove (npr. „Znanje - Hit”, „Znanje - Zora”). Tab upisuje stavku kad ostane jedna ili kad upisani tekst točno odgovara jednoj od njih (npr. „znanje” → „Znanje”).

**Format cijene (4. 12.).** Prodajna cijena uvijek se zapisuje i prikazuje kao 0,00 €: decimalni zarez, dvije decimale, razmak i znak eura (npr. 6,00 €; iznosi od tisuću nadalje s točkom, 1.234,00 €). Upisuje se samo broj (6, 6,5 ili 6.5), a kad kursor izađe iz kućice, sustav ga sam pretvori u 6,00 €. Isto vrijedi u retku kalkulacije, u zbroju i u popisu kalkulacija.

**Novi autori (4. 12., Lovrina odluka).** Kad upisano prezime i ime ne odgovaraju nijednom autoru u popisu, u padajućem izborniku pojavi se „+ Dodaj novog autora: Prezime, Ime” (po uzoru na „Traži u NSK” kod naslova). Enter ili klik dodaje autora u popis tek kad se kalkulacija završi (vidi niže); do tada se nudi samo unutar te kalkulacije. Sustav sam složi oblik „Prezime, Ime” i velika početna slova („miroslav krleža” → „Krleža, Miroslav”); samo prezime bez imena ne može se dodati. Tab nikad ne dodaje novog autora, samo Enter ili klik, kako se tipfeleri ne bi upisivali sami. Novi izdavači dodaju se na isti način (vidi niže).

**Zaključavanje kućica (4. 12., Lovrina odluka).** Načelo: zaključavanje se temelji na logici „na temelju prethodnog artikla”, odnosno zaključana kućica u sljedeći artikl prenosi vrijednost iz prethodno upisanog artikla iste kalkulacije. Klik na naziv kućice zaključava je za sljedeće knjige u kalkulaciji, a ponovni klik otključava. Mogu se zaključati: Autor, Izdavač (s Mjestom), Godina, Uvez, Format, Stanje, Količina, Prodajna cijena, Kategorija i Podkategorija (zaključavanje Podkategorije zaključa i Kategoriju; zaključavanje Kategorije zaključa samo nju; otključavanje Kategorije otključa i Podkategoriju). Zaključana kućica ima obojen naziv i isprekidani ljubičasti rub (bez ikone lokota), ne može se mijenjati, Tab je preskoči, a nakon spremanja zadržava vrijednost. Kad se iz prijedloga odabere knjiga, zaključane kućice zadržavaju svoju vrijednost. Pri ulasku u novu ili drugu kalkulaciju Upisnica se potpuno prazni, a zaključani ostaju samo Količina (1) i Stanje (VD); ostalo se zaključava ručno po potrebi. Primjer: puna kutija knjiga izdavača Znanje, Izdavač se zaključa i ne upisuje se svaki put.

**Prazne kućice pri spremanju (4. 12., Lovrina odluka).** Ako neka kućica nedostaje, spremanje pita „Jeste li sigurni?” i zacrveni prazne kućice (Enter sprema, Esc vraća u prvu praznu). Ne odnosi se na ISBN i Opis. Podkategorija se traži samo kad je kategorija ima.

**Tab nakon Prodajne (4. 12., Lovrina odluka).** Tab iz Prodajne cijene ide u Kategoriju (popis se ne otvara odmah, nego tek nakon tri upisana slova), zatim u Podkategoriju, pa u Opis. Zaključanu kategoriju ili podkategoriju Tab preskoči.

**Podkategorija iz kućice Kategorija (4. 12., po uzoru na postojeći sustav).** Od tri upisana slova kućica Kategorija nudi i podkategorije čiji naziv sadrži upisano (npr. „proza” → Proza za djecu, Domaća proza, Strana proza, Kratka proza), uz naziv nadređene kategorije. Odabir podkategorije popunjava obje kućice: kategoriju (npr. 002 Književnost) i podkategoriju (002.010 Strana proza).

**Bez šifri kategorija na ekranu (4. 12., Lovrina odluka).** Šifre kategorija i podkategorija (npr. 002, 002.011) su pozadinska logika sustava i ne prikazuju se korisniku: ni u kućicama, ni u padajućim popisima, ni u porukama. Prikazuju se samo nazivi (npr. Književnost › Strana proza). U bazi i prema webu šifre ostaju.

**Enter u kategoriji i boje kućica (4. 12., Lovrina odluka).** Enter na podkategoriji (ponuđenoj u kućici Kategorija ili Podkategorija) popunjava obje kućice i prebacuje kursor u Opis; isto vrijedi za kategoriju bez podkategorija. Kao kod Naslova, Autora i Izdavača: kad u Kategoriji ili Podkategoriji ostane samo jedan prijedlog, Tab ga upisuje; kad ih je više, bira se Enterom. Ispravno popunjena kućica (upisom ili odabirom) postaje zelena. Kućice koje je popunio sustav ostaju tirkizne. Prazan ISBN više nije žut, nego ostaje prazan i neobojen; žuto ostaje samo za neispravan ISBN.

**Zelena = gotov zadatak (4. 12., Lovrina odluka).** Kućica postaje zelena tek kad upis zadovoljava njezina pravila: Autor i Izdavač moraju postojati u popisu (indeksirani; novi autor tek nakon „Dodaj novog autora”), ISBN mora biti valjan, Godina četiri znamenke (1450–2026), Stranice cijeli broj veći od 0, Uvez Meki ili Tvrdi, Format oblika 14x20, Stanje N, KN, VD ili D, Prodajna u formatu 0,00 €, a Kategorija i Podkategorija moraju biti odabrane s popisa i međusobno odgovarati. Dok pravilo nije zadovoljeno, kućica ostaje neobojena.

**Gumb Odbaci (4. 12., Lovrina odluka; zamjenjuje „Poništi odabir”).** Jedan gumb „Odbaci” stoji lijevo od „Spremi i sljedeća” i stalno je prisutan na ekranu. Ako je zadnja radnja bio odabir izdanja iz prijedloga, Odbaci vraća kućice na stanje prije odabira (upisani naslov ostaje). Ako nije, Odbaci prazni cijeli nespremljeni upis, a zaključane kućice ostaju. Bez dodatnog pitanja. Spremljeni artikl uklanja se gumbom „Ukloni” u kartici Kalkulacija (u pravom sustavu uz povrat zalihe).

**Enter = upiši i idi dalje (4. 12., Lovrina odluka).** U svakoj kućici s prijedlozima Enter upisuje odabrani prijedlog i kursor odmah prelazi u sljedeću kućicu: Autor → Izdavač, Izdavač → Godina (Mjesto se upiše samo), Kategorija → Podkategorija (ili Opis ako je nema), Podkategorija → Opis, Naslov → prva kućica koju izvor nije popunio. Zaključane kućice se preskoče.

**VAŽNO – autor se indeksira tek kad se kalkulacija završi (4. 12., Lovrina odluka).** Novi autor dodan sa „+ Dodaj novog autora” nudi se samo unutar iste kalkulacije (uz oznaku „novi autor”). U trajni popis autora ulazi tek kad se kalkulacija završi, i to samo ako ga još koristi neki artikl te kalkulacije. Ako je autor upisan pogrešno, pa je artikl ispravljen ili uklonjen, pogrešan autor se nikad ne indeksira. Isto vrijedi za autore novih artikala spremljenih u otvorenoj kalkulaciji.

**Isto za izdavače (4. 12., Lovrina odluka).** Kad upisani izdavač ne postoji, nudi se „+ Dodaj novog izdavača”; Enter ga dodaje i kursor prelazi u Mjesto, koje se upiše jednom. Novi izdavač nudi se samo u istoj kalkulaciji, a u trajni popis (zajedno s mjestom) ulazi tek kad se kalkulacija završi i samo ako ga još koristi neki artikl. Time je ujedno odlučeno i otvoreno pitanje kako se dodaju novi izdavači.

**Uvijek mogućnost novog unosa (4. 12.).** Kućice s indeksom (Autor, Izdavač) na kraju padajućeg izbornika uvijek nude novi unos, jer postoje autori istog imena i prezimena. Kad ime već postoji, stavka glasi „+ Dodaj novog autora istog imena” i stvara zaseban zapis.

**Panel „Više” (10. 12., Lovrina odluka).** Panel se otvara samo na klik i ne troši Tab. Sadrži: osobe u retcima s izborom uloge (autor, prevoditelj, ilustrator, urednik) i „+ Dodaj osobu” za svaku sljedeću (svi iz zajedničkog popisa osoba s autorima, oblik „Prezime, Ime”, nova osoba ulazi u popis tek kad se kalkulacija završi); akcijsku cijenu (0,00 €); maržu, nabavnu cijenu i težinu (računa sustav); ključne riječi; Info kutak (interna bilješka vidljiva samo administratorima, ne ide na web); porez i KPD, koje sustav postavlja sam (KPD prema kategoriji ili zadanoj šifri za knjige; točnu šifru potvrditi s knjigovođom). Podnaslov se upisuje u kućicu Naslov, u nastavku naslova. U Opis, a ne u „Više”, upisuju se antikvarne oznake (posveta, potpis, prvo izdanje), niz ili biblioteka, broj izdanja i napomena o oštećenjima; filter za web po tim oznakama nije potreban.

Prikaz na različitim ekranima (10. 12., Lovrina odluka): sve mora biti statično i pregledno. Odabran je prijedlog A: sučelje ima jednu fiksnu osnovnu veličinu i na svakom ekranu se samo razmjerno skalira, bez preslagivanja kućica. Osnovna veličina ostaje 1440×900 (16:10). Probane su 1536×800 i 1536×710 (prema laptopu u pregledniku), ali je 1536×710 bila previše razvučena, pa je Lovro odabrao izgled 1440×900 kao ciljani, uz razmjerno smanjivanje na manjim ekranima.

**Zakoni Upisnice (sažetak, 4. 12.).** Pravila koja vrijede za cijeli obrazac, na jednom mjestu:

- **Redoslijed Taba:** Naslov → ISBN → Autor → Izdavač → Godina → Str. → Uvez → Format → Stanje → Prodajna → Kategorija → Podkategorija → Opis. Shift+Tab ide natrag. Mjesto se puni samo uz izdavača (kursor u Mjesto ide samo kod novog izdavača). Kol i gumbi koji rade samo na klik ne troše Tab. Zaključane kućice Tab preskoči.
- **Prijedlozi:** pojavljuju se nakon tri slova i sužavaju se sa svakim slovom. Tab preuzima prijedlog kad ostane jedan ili kad upis točno odgovara; Enter upisuje odabrano i prelazi na sljedeću kućicu; Esc zatvara izbornik. Novi autor ili izdavač dodaje se samo Enterom ili klikom.
- **Boje:** tirkizno je ono što je upisao sustav; zeleno je kućica koju je čovjek ispravno popunio; neobojeno je nedovršeno; crveno je prazna kućica pri spremanju; žuto samo upisan, a neispravan ISBN.
- **Spremanje:** Ctrl+Enter ili „Spremi i sljedeća”. Ako nedostaje neka kućica (osim ISBN-a i Opisa), sustav pita „Jeste li sigurni?”: Enter sprema, Esc vodi u prvu praznu. Nakon spremanja obrazac se prazni, a zaključane kućice zadržavaju vrijednost.
- **Odbaci:** crveni gumb, uvijek vidljiv. Poništava odabir izdanja ili prazni nespremljeni upis; zaključane kućice ostaju.
- **Zaključavanje:** klik na naziv kućice, „na temelju prethodnog artikla”. Nova kalkulacija sve vraća na početak; zaključani ostaju samo Stanje VD i Količina 1.
- **Indeksiranje:** novi autori i izdavači ulaze u stalni popis tek kad se kalkulacija završi, i samo ako ih koristi neki artikl te kalkulacije.
- **Završi kalkulaciju** radi samo na klik, nikad tipkom.

| Tab | Polje | Kako se popunjava | Razlog |
| --- | --- | --- | --- |
| 2 | ISBN | Skener ili upis; samo znamenke, najviše 13; crtice i razmaci uklanjaju se sami | Skener daje 13 znamenki, a stare knjige imaju ISBN od 10; kućica je dovoljno široka za cijeli broj |
| 1 | Naslov | Baza ili katalog; pretraga nakon 3 slova | Kod starih knjiga naslov je jedini ulaz u pretragu |
| 3 | Autor | Isto; oblik „Prezime, Ime” | Jednak zapis u cijeloj bazi |
| 4 | Izdavač | Isto; obična kućica bez padajućeg izbornika (4. 12.) | Manje tipfelera, a o izdavaču ovisi Mjesto |
| — | Mjesto | Automatski iz izdavača (npr. Matica hrvatska → Zagreb) | Uvijek isto za istog izdavača |
| 5 | Godina | Baza ili katalog | — |
| 6 | Stranice | Baza ili katalog | Potrebne za težinu |
| 8 | Format (cm) | Oblik „14x20” | Potreban za težinu |
| 7 | Uvez | Zadano prazno; tipka M upisuje „Meki”, T „Tvrdi”, Backspace briše | Jedna tipka umjesto padajućeg izbornika |
| 9 | Stanje | Jedna tipka: N → N, K → KN, V → VD, D → D; zadano VD; bez padajućeg izbornika | Gotovo sve rabljene knjige su VD |
| 10 | Prodajna cijena | Upisuje čovjek; nakon pronađene knjige kursor skače ovamo | Jedino što sustav ne može znati |
| — | Kategorija i podkategorija | AI predlaže; vidi poglavlje Kategorije | — |
| 11 | Opis | Opis izdavača automatski; OCR stražnje korice ili AI na klik | Posvete i bilješke upisuje čovjek |
| 12 | Spremi i sljedeća | Ili Ctrl+Enter iz bilo kojeg polja | — |

**Što se ne prikazuje.** Nabavna cijena (iz prodajne i marže) i težina (po formuli iz stranica, formata i uveza) računaju se u pozadini i spremaju, ali nisu na ekranu, jer djelatnik na njih ne utječe.

**Gumbi samo na klik**, mali kvadratići koje Tab preskače: žaruljica uz ISBN (naknadno traženje ISBN-a za knjigu koja ga nema upisanog), žaruljica uz Opis (AI opis) i gumb „OCR” uz nju.

**Više (4. 12., na probi).** Gumb „Više” u zaglavlju okvira Skenera, samo na klik, privremeno zamjenjuje Skener panelom istih dimenzija (Esc ili gumb „Skener” vraća Skener). U panelu: marža, nabavna cijena i težina, izračunate i tirkizne, ručno promjenjive samo za taj artikl; ključne riječi koje generira AI (oznake s × i upis novih); te „Za računovodstvo”: porez i KPD, samo za čitanje, prema pravilu iz dobavljača i stanja. Iz sadašnjeg „Više” izbačeni su galerija, dobavljač, jezik, PDF odlomak, AI naslovnice i kvačice objave (nebitne). Tržišne cijene: možda u budućnosti. Napomena: Google od 2009. ne koristi meta oznaku „keywords” za rangiranje; ključne riječi koriste samo ako se prikazuju na stranici ili ih koristi tražilica weba (pitati izvođača). Količina je na prvom ekranu (vidi Raspored redaka).

**Provjere.** Neispravna kontrolna znamenka ISBN-a samo upozorava, jer stare knjige ponekad imaju tiskarsku grešku. Prazan ISBN kod učitane knjige označen je žuto kao podsjetnik. Spremanje je blokirano bez naslova i bez prodajne cijene veće od 0.

## Pretraga i izvori podataka

Pretraga se odvija izravno u poljima ISBN i Naslov, bez zasebne tražilice. Rezultati se prikazuju u padajućem izborniku, a podaci se upisuju tek kad djelatnik pritisne Enter.

Usmjeravanje po jeziku (4. 12.): naslovi i ISBN-ovi hrvatskih, srpskih i bosanskih izdanja traže se samo u domaćim bazama (NSK, zatim KGZ), engleski samo u stranima (Google Books, Open Library), a nejasni u svima. Jezik se prepoznaje po slovima č, ć, đ, š, ž, ćirilici i čestim riječima, a ISBN po oznaci zemlje (953 Hrvatska, 86 Srbija i bivša Jugoslavija, 9958 i 9926 BiH). **Redoslijed izvora:** vlastita baza → NSK (Nacionalna i sveučilišna knjižnica) → KGZ (Knjižnice grada Zagreba, drugi domaći izvor od 4. 12.) → Google Books → Open Library. Sustav staje kod prvog izvora koji nađe knjigu. Svaki pogodak nosi oznaku izvora, a polja koja je popunio sustav obojena su tirkizno.

**Polje ISBN.** Nakon skena i Entera:

1. Ako ISBN postoji u bazi, izbornik prikazuje artikle s tim ISBN-om (sličica, naslov, autor, izdavač, godina, stranice, šifra, zaliha). Prvi je označen, pa Enter odmah popunjava sva polja.
2. Ako ne postoji, sustav ga traži u vanjskim izvorima i nudi pronađeno izdanje s oznakom izvora. Enter upisuje podatke, a kursor prelazi na prodajnu cijenu.

**Polje Naslov.** Nakon trećeg slova prikazuje se najviše deset artikala iz baze sa sličnim naslovom. Zadnji redak izbornika uvijek je „Traži u NSK, KGZ i vanjskim bazama →”: vanjski katalozi po naslovu (i autoru) pretražuju se samo na zahtjev, redom NSK → KGZ → Google Books → Open Library, a djelatnik bira točno izdanje Enterom. Automatski se ne pretražuju, jer isti naslov ima mnogo izdanja, a strane baze slabo pokrivaju stara domaća izdanja.

**Odabir.** Strelicama i Enterom ili klikom; Enter upisuje odabrano i prelazi na sljedeću kućicu. Tab preuzima prijedlog samo kad ostane jedan ili kad upis točno odgovara jednom (od 4. 12.), inače prelazi dalje bez odabira. Esc zatvara izbornik. Tako pretraga nikad ne pregazi ono što je djelatnik već upisao.

**Postojeći artikl.** Ako je odabran artikl iz baze i ništa se ne promijeni, Ctrl+Enter bez pitanja povećava količinu za 1. Ako se promijeni neki podatak (npr. stanje), sustav pita „Stvoriti novi artikl?”: Enter (DA) stvara novi artikl s novom šifrom, a Esc (NE) vraća na uređivanje.

**Naknadno traženje ISBN-a** (žaruljica uz ISBN): ISBN iz kataloga upisuje se samo ako se poklapaju autor, izdavač i godina. Ako ima više mogućih izdanja ili nijedno ne odgovara točno, ništa se ne upisuje.

**Opis izdavača** je tekst sa stražnje korice koji izdavači daju knjižarama. Preuzima se s web stranica izdavača i knjižara (Znanje, Školska knjiga, VBZ, Profil, Superknjižara, Planetopija), ali nikad recenzije ili vlastiti komentari knjižare. AI piše opis samo na klik, kad izdavačeva opisa nema.

**Preduvjet.** Pretraga mora obuhvaćati cijeli katalog. Sadašnja tražilica ispisuje „lokalna baza (331 knjiga)”, iako baza sadrži sve naslove; to je vjerojatno greška u prikazu koju izvođač treba provjeriti.

## Kategorije

Kategorija i podkategorija stoje u dvije kućice jedna uz drugu, u retku ispod Stanja i Prodajne cijene. Desno od Stanja i Prodajne ostala su dva prazna mjesta, za polja koja se planiraju naknadno. AI kategoriju već sada predlaže dobro, pa obje kućice Tab preskače, a čovjek ih mijenja samo kad AI pogriješi.

Pretraga radi kao u sadašnjem sustavu:

- **Kategorija:** klik otvara popis svih 40 kategorija sa šiframa (001–041, bez 037), a upis šifre ili naziva ga filtrira. Kategorije s podkategorijama imaju strelicu ›. Odabir takve kategorije (ili tipka →) odmah otvara njezine podkategorije.
- **Podkategorija:** upis pretražuje sve podkategorije, a ispod svakog naziva piše nadređena kategorija. Odabir podkategorije sam postavlja kategoriju.
- Strelice, Enter i Esc rade kao u polju ISBN, a × briše odabir.

Stablo se ne prepisuje u ovaj zapis jer ga sustav već ima. U simulaciji su potpune podkategorije za 002 Književnost (002.001–002.019) i djelomične za 004, 005, 010, 011, 012, 013 i 018, ukupno 75. Puni popis vlasnik će poslati kad zatreba.

## Skener i OCR

Skener se pokreće iz same Upisnice, bez otvaranja drugog programa. Okvir Skenera je najveći element ekrana, pa je u njega lako kliknuti.

- **Naslovnica:** klik bilo gdje na okvir Skenera, tipka F2 ili gumb Skeniraj odmah pokreće fizički skener. Tijekom skeniranja okvir ostaje prazan, bez animacije i trake napretka; stanje piše samo u traci poruka, a Esc prekida sken (Lovro, 11. 12.). Dok skeniranje traje, novi klik se ne prima. Ako naslovnica već postoji, klik skenira ponovo i zamjenjuje je.
- **Rezolucija:** 75, 150, 300 ili 600 DPI; zadano 75 DPI, koliko je dovoljno za web. Odabir se pamti do promjene.
- **Dodatni skenovi (od 11. 12. pravi sken):** kod antikvarnih izdanja skenira se i unutrašnjost (naslovna stranica, sadržaj, posveta) ili poleđina. Ispod okvira, uz suženi izbornik DPI, stoji pet gumba 1–5: 1 je naslovnica, 2–5 dodatni skenovi. Za skenove 2–5 vrijede isti zakoni kao za sken 1 (rez iz kuta knjige, Enter bez reza, Esc korak natrag). Kad je Format poznat, skeniraju samo površinu formata uz rezervu, a skraćeni sken odmah se povećava preko cijelog okvira; naslovnica se i dalje skenira s cijelog stakla. Spremaju se uz artikl kao naslovnica, nakon završetka kalkulacije: 068479.jpg je naslovnica, 068479-2.jpg do 068479-5.jpg dodatni skenovi (Lovro odobrio crticu). Popunjena mjesta imaju točkicu; sken se briše gumbom × u kutu okvira.
- **Rezanje:** dogovoreno 4. 12. Hrbat i prednja korica skeniraju se zajedno (da se knjiga na polici prepozna po hrptu), a knjiga se uvijek polaže u kut sa strelicom skenera (od 10. 12., vidi Radeća aplikacija). Nakon skena sustav podrazumijeva rez: jedan klik na donji desni kut korice izreže sliku od kuta skena do tog točka, uz ispis mjera uživo (Shift+klik: rez s dva klika, ako knjiga nije u kutu). Zatim sustav sam prelazi na liniju hrpta: okomita linija prati miš i ispisuje širinu korice i hrpta, a klik na granicu hrpta i korice upisuje Format (korica bez hrpta, zaokruženo na cijeli cm), tirkizno. Enter u tom koraku znači knjigu bez hrpta (brošure): Format je cijeli rez. Esc vraća prvotni sken; gumb Izreži (ikona) radi isto, a gumb Hrbat ponovo otvara liniju. Spremljena slika ostaje hrbat i korica zajedno. Klik na sken nakon skeniranja više ne skenira ponovo; novi sken je gumb Skeniraj ili F2. Mjerenje vrijedi samo za sken 1. Automatsko prepoznavanje rubova se ne radi.
- **OCR stražnje korice (11. 12.):** klik na gumb „OCR” uz žaruljicu kod Opisa odmah skenira stražnju koricu (zadano 300 DPI, samo površinu formata kad je poznat) i otvara zaseban privremeni tab „OCR” uz skenove 1–5. Tijek: rez iz kuta knjige, zatim polja teksta, svako s dva klika (prvi kut, suprotni kut). Kad se polje zatvori, njegov tekst odmah ide u Opis i nastavlja se kao novi odlomak; može se označiti više polja zaredom, a na skenu ostaju numerirana. Retci se spajaju u odlomke, prazan red ostaje gdje je u izvorniku veći razmak (opcija A). Esc uvijek vraća jedan korak: prvi kut, zatim zadnje polje (njegov tekst se uklanja iz Opisa, a prvi kut ostaje), redom do reza, na kraju zatvara tab. Ponovni klik na OCR skenira ispočetka. OCR tab i njegov sken se ne spremaju.

Prepoznati tekst djelatnik mora pregledati, jer OCR griješi u pojedinim slovima, osobito kod starih knjiga te slova č, ć i đ. Ako naslovnica već postoji u bazi, prikazuje se odmah i skeniranje nije potrebno.

## Radeća aplikacija

Od 10. 12. skica nije samo simulacija: od nje je napravljena radeća referentna aplikacija (živi primjerak sustava) koju izvođač CODE D preslikava 1:1 u svoj sustav. Ne spaja se na njihovu bazu i ne ide u produkciju. Kod je u privatnom repozitoriju [lovromedimorec-a11y/Upisnica](https://github.com/lovromedimorec-a11y/Upisnica); nove verzije idu izravno na glavnu granu (main) i istodobno u Lovrinu lokalnu mapu.

- **Tehnika:** Node.js (22.13 ili novije, bez dodatnih paketa) s ugrađenom bazom SQLite; pokretanje datotekom pokreni.bat, adresa localhost:8080, prijava imenom i PIN-om. Sučelje je ista datoteka kao skica, pa se svaka promjena skice prenosi i u aplikaciju. Nabavna cijena se nigdje ne učitava ni ne sprema.
- **Skener:** pravi skener preko Windows WIA. Skenira se cijelo staklo, a knjiga se uvijek polaže u kut stakla označen strelicom, jer skener ondje počinje snimati i suprotni rub ne doseže. Postavka okreta vrijedi za svako računalo posebno: okret 0 (glavni skener u radnji) prikazuje koricu u gornjem lijevom kutu okvira i reže se klikom na donji desni kut; okret 180 (Canon CanoScan LiDE 400 na Lovrinu laptopu, strelica dolje lijevo) dopušta da knjiga leži normalno okrenuta, korica se prikazuje uspravno u donjem desnom kutu, a reže se klikom na gornji lijevi kut.
- **Prikaz reza:** izrezana korica centrira se u okviru, s jednakim trakama lijevo i desno; ne razvlači se i ne reže (Lovro, 10. 12.).
- **Hrbat:** Esc ili Enter u koraku hrpta prihvaća knjigu bez hrpta.
- **Naslovnica:** izrezana slika čeka uz kalkulaciju i trajno se sprema tek kad se kalkulacija završi (Lovro: „sken se mora spremiti isključivo nakon zaključavanja kalkulacije”).
- **PRILAGODITI RAJKOVOM RJEŠENJU SPREMANJA SLIKA NASLOVNICA (17. 12.):** aplikacija sprema slike u lokalnu mapu, a u sadašnjem sustavu slike su u cloudu uz bazu i webshop. Kako točno, zna Rajko; izvođač preuzima samo pravila (rez, naziv po šifri, spremanje nakon završetka kalkulacije).
- **OCR:** ugrađeni Windows OCR, besplatan i bez interneta (Lovrin izbor); za točna slova č, ć, ž, š i đ u Windowsima mora biti dodan hrvatski jezik. Ako bude preslab, alternativa je Tesseract ili AI.
- **Još simulirano:** AI prijedlozi i vanjski katalozi.
- **Način rada (10. 12.):** zbog potrošnje tokena izmjene sučelja rade se u skici, a u aplikaciju se prenose u paketu kad Lovro to zatraži; skener, OCR i poslužitelj mijenjaju se izravno u aplikaciji.
- **Opcije skenera (11. 12.):** nova stavka u lijevom izborniku (POSTAVKE), po računalu, mijenja je svaki djelatnik. Lijevo postavke, desno okvir Skener s probnim skenom. Profil po skeneru: okret slike 0/90/180/270° i zrcaljenje (umjesto „položaja knjige”), početni kut reza, zadani DPI (naslovnica 75, OCR 300, dodatni 150), rezerva 1 cm, OCR sivo. Promjene se spremaju za odabrani skener tek nakon potvrde „Jeste li sigurni?” s popisom promjena. Sprema se u podaci/skener.json.
- **Skeniranje (11. 12.):** Esc prekida sken bez slike; djelomična slika nije moguća (WIA). Brzina fizičkog skenera ne može se mijenjati, a pregled uživo nije moguć. Okvir je tijekom skeniranja prazan.
- **Neisprobano na uređaju (11. 12.):** OCR tab, skenovi 2–5, Opcije skenera, prekid skena Escom, okret 270 i zrcaljenje. Lovro ih isprobava i javlja ishod.
- **Indeksi (17. 12.):** ekran u lijevom stupcu (KATALOG) za pregled i uređivanje autora i osoba, izdavača s mjestom, kategorija i podkategorija; ispravak vrijedi za sve artikle, duplikati se spajaju, briše se samo neiskorišteno, sve uz potvrdu. Promjena mjesta izdavača vrijedi za sve njegove artikle (Lovro: mjesto označava izdavača). Popisi spremljeni u Indeksima imaju prednost pred onima ugrađenima u kod.
- **Vanjski izvori (17. 12.):** pretraga po ISBN-u u Open Libraryju i Google Booksu (Google bez ključa ima malu zajedničku kvotu; ključ upisuje Lovro sam u podaci/kljucevi.json). Naslovnica iz Open Libraryja kao prijedlog u okviru Skener. Žaruljica uz prazan ISBN traži izdanja po naslovu, autoru, izdavaču i godini i upisuje samo ISBN; kućice s razlikom dobiju narančasti obrub. Sličice naslovnica u izbornicima; e-knjige se ne nude. NSK i KGZ čekaju službeni pristup; francuska i druga europska izdanja slabo su pokrivena.
- **Kalkulacije (17. 12.):** crveni × briše otvorenu praznu kalkulaciju s popisa. Novi artikl ulazi u bazu odmah pri spremanju (vide ga svi, oznaka „u otvorenoj kalkulaciji br. N”); Ukloni ga briše iz baze, a kod „količina +N” vraća zalihu. Zaostali artikli bez kalkulacije (npr. Oblivion) dobili su zalihu 0.
- **Kategorija na klik (17. 12.):** žaruljica uz Kategoriju odmah upisuje kategoriju i podkategoriju (Lovro ne želi prijedloge, ispravlja sam): najprije iz naše baze (isti autor, inače izdavač ili niz), inače AI isključivo s našeg popisa. U aplikaciji AI ne mora raditi; bitno je da ga izvođač ugradi (napomena u specifikaciji).
- **Skener i rez (17. 12.):** upute za rez i OCR više ne prekrivaju knjigu, pišu se samo u traci poruka. Skenovi 2–5 i OCR skeniraju punu širinu stakla, a visinu samo do visine knjige (knjiga se pri skeniranju unutrašnjosti priljubi uz lijevi ili desni rub). Gumb Izreži: kod skenova 2–5 i OCR-a prvi pritisak daje slobodan rez s dva klika, drugi rez iz kuta; kod naslovnice obrnuto. Esc: prvi kut → prvotni sken → isključi alat. Lovro isprobao na skeneru: radi.
- **Sitnice (17. 12.):** Opis bez crvenog podcrtavanja pravopisa; kursor pri rezu i OCR-u dvobojni križić s ružičastim središtem; u Indeksima Esc nakon „Spoji” ponovo odustaje.

## Odbačena rješenja i razlozi

Ova rješenja su razmotrena ili isprobana u simulaciji i svjesno odbačena. Zapisuju se da se ne bi ponovo predlagala bez novog razloga.

| Rješenje | Zašto je odbačeno |
| --- | --- |
| Prepoznavanje knjige sa slike (kamera, „Foto AI”) | Za sada isključeno; o tome kasnije |
| Pretraga vanjskih kataloga po naslovu | Automatska pretraga odbačena (mnogo izdanja istog naslova); od 4. 12. postoji pretraga na zahtjev, zadnjim retkom izbornika naslova |
| Automatsko popunjavanje odmah nakon skena | Vlasnik želi vidjeti ključne podatke u izborniku i potvrditi Enterom |
| Zasebna tražilica ispod skenera (stari sustav) | Dodatan korak i dvostruki upis; ista pretraga radi u poljima ISBN i Naslov |
| Pojas sa zadnja tri upisa u Upisnici | Uzima prostor Opisu; pregled je u kartici Kalkulacija |
| Poseban obrazac za dobavljača pri otvaranju kalkulacije | Vizualno loše; dobavljač se bira u zaglavlju kartice Kalkulacija |
| Pet razina stanja (N, KN, VD, D, L) iz starog sustava | Loše rješenje; ostaju VD, D i N |
| Polje Jezik | Nepotrebno |
| Nabavna cijena i težina na ekranu | Računaju se same; djelatnik na njih ne utječe |
| Gumb „Uredi” u retku kalkulacije | Zamijenjen dvoklikom na redak |
| Natpis „Klik pokreće skener” pri prelasku mišem | Nepotreban |
| Automatsko rezanje rubova naslovnice | Za sada isključeno |
| Kamera i dvostruke slikovne površine (stari sustav) | Zauzimaju ekran za funkciju koja se ne koristi |

Iz starog sustava zadržane su tri ideje u doređenom obliku: pretraga baza unutar Upisnice, dobavljač vidljiv uz unos i pregled upisanih artikala (u kartici Kalkulacija).

## Otvorena pitanja

Ova pitanja čekaju odluku vlasnika ili odgovor izvođača.

- [ ] **ISBN-10 u ISBN-13.** Treba li sustav pri spremanju stari ISBN od 10 znamenki pretvoriti u 13 znamenki, da se u bazi sve vodi jednako?
- [ ] **Formula težine.** Pretpostavka: (stranice ÷ 2) × širina (m) × visina (m) × 80 g/m² × faktor uveza. Faktor 1,15 za meki uvez daje točno 434 g, koliko sadašnji sustav prikazuje za knjigu 14 × 20 cm od 337 stranica. Faktor za tvrdi uvez nije potvrđen (u skici 1,35).
- [ ] **Nabavna cijena.** Kako se točno računa iz prodajne i marže, i vrijedi li isti omjer za sve dobavljače? U skici: prodajna × 0,6 (marža 40 %).
- [ ] **Kategorije.** 010.004 i 010.006 obje se zovu „Teorija književnosti”. 011.001 Filozofija ima vlastite podkategorije, pa stablo ima tri razine; treba odlučiti gdje se bira treća razina. Puni popis podkategorija još nije dobiven.
- [ ] **Skener.** Proizvođač i model, te može li ga preglednik pokrenuti izravno, uključujući odabir DPI-ja.
- [ ] **„Dopuni polja”.** Što postojeći gumb sada radi i odakle povlači podatke.
- [ ] **Podnaslov i dodatni autor.** U postojećem sučelju „+ Dodaj podnaslov” i „+ Dodaj autora” aktiviraju se tipkom Tab. Rješenje još nije odabrano.
- [ ] **Dodatni prijedlozi.** Prijedlog cijene, skupni unos za kutije, zvučni signal, antikvarne oznake (posveta, potpis, prvo izdanje).
- [ ] **Dva prazna mjesta** u retku Stanja i Prodajne: vlasnik planira nova polja.
- [ ] **Kasnije:** izvoz kataloga za Meta i Google oglase.

## Kronologija odluka

Odluke su dosad donesene u pet radnih dana; novije su na vrhu.

| Datum | Odluka |
| --- | --- |
| 17. 12. 2026. | Napomena PRILAGODITI RAJKOVOM RJEŠENJU SPREMANJA SLIKA NASLOVNICA; ekran Indeksi (autori, izdavači s mjestom, kategorije, podkategorije; ispravak, spajanje, dodavanje, brisanje neiskorištenih, uz potvrdu; mjesto izdavača mijenja se na svim artiklima); kategorije s weba (37), uklonjene 027, 028, 035; OCR zatamnjuje okolinu samo jednom; pretraga po ISBN-u u Open Libraryju i Google Booksu (kursor na prvu praznu kućicu, mjesto iz izvora ima prednost); naslovnica iz Open Libraryja kao prijedlog; žaruljica uz ISBN traži ISBN iz naslova, autora, izdavača i godine i upisuje samo ISBN, razlike narančasto; sličice naslovnica u izbornicima; e-knjige se ne nude, Tvrdi/Meki prema Uvezu; crveni × za praznu otvorenu kalkulaciju; Ukloni briše novi artikl iz baze i vraća zalihu; žaruljica uz Kategoriju odmah upisuje kategoriju (naša baza, inače AI s našeg popisa; napomena za izvođača); Opis bez provjere pravopisa; dvobojni križić pri rezu i OCR-u; Esc nakon Spoji u Indeksima; upute Skenera samo u traci poruka; skenovi 2–5 i OCR pune širine, visina do visine knjige; gumb Izreži s dva načina (rez iz kuta / slobodan rez), Esc isključuje alat (isprobano na skeneru) |
| 11. 12. 2026. | OCR v2: klik odmah skenira, zaseban privremeni tab OCR, rez iz kuta knjige, više polja zaredom u Opis (odlomci, opcija A), Esc korak po korak (zadnje polje i njegov tekst); skenovi 2–5 pravi, isti zakoni kao sken 1, spremaju se kao 068479-2…-5.jpg; OCR i skenovi 2–5 skeniraju samo površinu formata, naslovnica cijelo staklo; Esc prekida sken; Opcije skenera (profil po skeneru, okret 0/90/180/270 + zrcaljenje, kut reza, zadani DPI, rezerva, sivo, potvrda pri spremanju); okvir prazan tijekom skeniranja |
| 10. 12. 2026. | Skener: cijelo staklo, knjiga u kut sa strelicom; okret po računalu (LiDE 400: knjiga normalno okrenuta, korica dolje desno, rez gornjim lijevim kutom); izrezana korica centrirana; Esc u koraku hrpta = bez hrpta; naslovnica se trajno sprema tek nakon Završi kalkulaciju; OCR ugrađenim Windows OCR-om, samo označenog dijela teksta; izmjene sučelja u skici, u aplikaciju u paketu na zahtjev |
| 10. 12. 2026. | Od skice radeća referentna aplikacija (Node.js + SQLite, pravi skener) u privatnom repozitoriju na GitHubu, nove verzije izravno na glavnu granu i u Lovrinu mapu; CODE D je preslikava 1:1 |
| 10. 12. 2026. | Ekrani: fiksna ploha 1440×900 koja se samo razmjerno skalira (prijedlog A); panel „Više” s osobama (uloga + ime), akcijskom cijenom, Info kutkom i KPD-om; antikvarne oznake u Opis |
| 4. 12. 2026. | Unos podataka: prijedlozi za Naslov, Autor i Izdavač nakon tri slova (Tab kad ostane jedan, Enter upiše i prelazi dalje); novi autori i izdavači indeksiraju se tek kad se kalkulacija završi, a na kraju izbornika uvijek stoji novi unos (istoimenjaci); zaključavanje kućica „na temelju prethodnog artikla”; cijena uvijek 0,00 €, količina samo u Kol; zelena kućica = ispravan upis; upit „Jeste li sigurni?” za prazne kućice; Kategorija nakon tri slova nudi i podkategorije, bez šifri; crveni gumb Odbaci |
| 4. 12. 2026. | Rez jednim klikom (donji desni kut), linija hrpta jednim klikom popunjava Format, Enter za knjige bez hrpta, Esc vraća prvotni sken; dodatni skenovi 1–5 (na probi); svijetli način u simulaciji; redak sa zbrojem kalkulacije |
| 4. 12. 2026. | Redak sa zbrojem na dnu kalkulacije (artikli, novi prema postojećima, prodajna vrijednost); redni broj artikla s prenumeracijom; dobavljač promjenjiv dok je kalkulacija otvorena; Natrag i Naprijed uz logo |
| 4. 12. 2026. | Redak artikla: naslovnica, šifra, naslov i autor, izdavač i godina, cijena, novi/postojeći, Ukloni (stanje maknuto); prazna otvorena kalkulacija može se obrisati; broj artikala, iznos i dobavljač samo u kartici Kalkulacija |
| 4. 12. 2026. | Nova kalkulacija otvara karticu Kalkulacija; dobavljač premješten iz Upisnice u zaglavlje kalkulacije; Upisnica se otvara gumbom + Upiši knjigu |
| 4. 12. 2026. | KGZ drugi domaći izvor (NSK → KGZ); neobavezan naziv kalkulacije u kartici Kalkulacija, na vrhu ekrana naziv ili „Kalkulacija br.”, kartica bez broja; izvlačenje opisa s knjižara odgođeno za drugi put |
| 4. 12. 2026. | Pretraga vanjskih baza po naslovu na zahtjev: redak „Traži u NSK i vanjskim bazama →” na dnu izbornika naslova; gumb Osvježi uklonjen |
| 4. 12. 2026. | Tuđa otvorena kalkulacija može se preuzeti (gumb „Preuzmi kalkulaciju”), npr. kad kolega završi smjenu; preuzimatelj je dovršava i zaključuje |
| 3. 12. 2026. | Gumb OCR uz Opis skenira stražnju koricu i upisuje tekst; okvir se zove Skener i pokreće se klikom, bez natpisa i automatskog rezanja |
| 3. 12. 2026. | Kategorija i podkategorija u jednom retku, pretraga kao u sadašnjem sustavu; dobivene podkategorije za Književnost i dio drugih kategorija |
| 3. 12. 2026. | Nabavna i težina skrivene; pojas zadnjih upisa uklonjen; dobavljač u retku gumba Spremi; ISBN kućica proširena |
| 3. 12. 2026. | U kalkulaciji dvoklik uređuje, crveni Ukloni, zeleni Završi; odbačeno pet razina stanja i polje Jezik |
| 3. 12. 2026. | Struktura Popis kalkulacija → Kalkulacija → Upisnica; svaki djelatnik svoja kalkulacija; gumbi Natrag, Naprijed, Osvježi |
| 3. 12. 2026. | Pretraga u poljima ISBN i Naslov s izbornikom i Enterom; nepromijenjen artikl = količina +1, promijenjen = upit za novi artikl |
| 3. 12. 2026. | Izvori: baza → NSK → Google Books → Open Library; KGZ se ne koristi; prepoznavanje sa slike isključeno |
| 3. 12. 2026. | Jedan ulaz „Unos knjiga” umjesto četiri |
| 27. 11. 2026. | Uvez zadano prazan, M i T; ISBN samo znamenke; žaruljice uz ISBN i Opis samo na klik |
| 27. 11. 2026. | Upisnica na jednom ekranu bez pomicanja, samo nužni podaci, Tab i Shift+Tab; skener desno u omjeru knjige |
| 27. 11. 2026. | Opis izdavača sa stražnje korice preuzima se automatski |

## Materijali

Zapis, simulacija i specifikacija zajedno čine cijeli projekt. Ovaj zapis je plan koji se može prenijeti u novi razgovor: dovoljno je zalijepiti poveznicu ili tekst.

- [Simulacija Upisnice](https://claude.ai/artifact/MykgtjB13wsmj6cUoJpxXA#play-Main): interaktivna skica preko cijelog zaslona. Pretraga, katalozi i skener su simulirani, a probni podaci izmišljeni.
- [Specifikacija za izvođača](https://claude.ai/artifact/KxBzu6mgirrEsfSeN78Af6): što izvođač treba napraviti, polje po polje.
- Web trgovina: [knjiga.hr](https://knjiga.hr/)
