# KC Hipodrom Kamnica - podatkovni model

## 1. Namen

Podatkovni model je začetni načrt podatkov, ki jih bo uporabljala aplikacija KC Hipodrom Kamnica. Temelji na [opisu projekta](./opis-projekta.md) in [uporabniških scenarijih](./uporabniski-scenariji.md).

Podatke bova shranjevali v **Supabase PostgreSQL**. Za zdaj so določene glavne entitete, njihovi podatki in povezave. Izvedene spremembe so v `supabase/migrations`.

## 2. Glavne entitete

| Entiteta | Predvideni podatki | Namen |
|---|---|---|
| **Uporabniški profil** | ID uporabnika, ime, vloga, vidnost prisotnosti | Podatki o uporabniku, povezani s prijavo v Supabase Authentication. |
| **Konj** | ID, ime, lastnik, sklic na fotografijo, pasma, letnica rojstva, ID boksa, prehrana, navodila za sprehajalko in izpust, kompatibilnost, posebna nega, opombe | Podatki o posameznem konju in njegovi oskrbi. |
| **Objekt** | ID, ime, vrsta, kapaciteta, položaj na tlorisu | Podatki o manežah, sprehajalki, izpustih, boksih in drugih objektih. |
| **Dnevni načrt** | ID, uporabnik, datum, predvideni prihod in odhod | Napoved uporabnikovega obiska. |
| **Napoved uporabe objekta** | ID, dnevni načrt, objekt, začetek in konec uporabe, število konj, povezani termin | Posamezna uporaba objekta v okviru dnevnega načrta. |
| **Organizirani termin** | ID, vrsta (trening/jahalna šola), datum, začetek, konec, objekt, trener/inštruktor, ekskluzivnost, število konj, po potrebi število udeležencev | Skupen zapis za treninge in jahalno šolo. |
| **Prisotnost** | ID, uporabnik, dejanski prihod in odhod | Evidenca ročno označene prisotnosti na klubu. |
| **Opravilo** | ID, konj, vrsta, datum in čas, navodila, status, ustvarjalec, morebitni zahtevek, opomba lastnika, izvedba in preklic | Posamezno opravilo za oskrbo konja. |
| **Zahtevek za opravilo** | ID, konj, predlagatelj, vrsta, datum in čas, navodila, status, čas oddaje, odločitev vodje in čas odločitve | Predlog lastnika, ki postane opravilo šele po potrditvi vodje. |

Vsaka entiteta bo imela svoj identifikator (**ID**). Povezane podatke bova hranili prek identifikatorjev, ne s ponavljanjem istih podatkov v več tabelah.

## 3. Povezave med entitetami

- **Uporabnik – konji:** član ali trener ima lahko več konj. V tabeli `konji` se `lastnik_id` (UUID) sklicuje na `uporabniki.id`. Vrednost `NULL` pomeni klubsko lastništvo. Profila, ki je lastnik konja, ni mogoče izbrisati (`ON DELETE RESTRICT`).
- **Uporabnik – dnevni načrti – napovedi uporabe:** uporabnik lahko ustvari več dnevnih načrtov; posamezen načrt lahko vključuje več objektov in časov uporabe.
- **Objekt – napovedi in organizirani termini:** na isti objekt se lahko nanašajo različne napovedi in termini.
- **Trener/inštruktor – organizirani termini:** vsak termin ima odgovornega trenerja oziroma inštruktorja.
- **Uporabnik – prisotnosti:** uporabnik ima lahko več zapisov prihodov in odhodov.
- **Konj – opravila in zahteve:** posamezen konj ima lahko več opravil in zahtev za nova opravila.

Napoved uporabe objekta lahko vsebuje tudi povezavo do konja, kadar je ta podatek potreben, na primer pri načrtovanem izpustu.

## 4. Osnovna pravila

### Dnevni načrti in zasedenost

Dnevni načrt je **napoved**, zapis prisotnosti pa podatek o dejanskem prihodu in odhodu. Zato bosta shranjena ločeno.

A01 uporablja lokalni datum načrta oziroma termina in polodprte časovne intervale. Ob polnoči se dan konča z vrednostjo TIME '24:00'. Uporabo čez polnoč je treba razdeliti po datumih. Funkcija `pregled_zasedenosti_v2` za vsak časovni objekt izračuna 76 četrturnih vrhov med 05.00 in 24.00.

`napovedi_uporabe.stevilo_konj` ima privzeto vrednost 1. `organizirani_termini.stevilo_konj` hrani stare ocene. A01 pri skupni uporabi šteje aktivne prijave iz `prijave_sole` z `odjava IS NULL` ali enega konja za individualni trening. Ekskluzivna uporaba rezervira celoten objekt. Neprazen `termin_id` pomeni, da so vsi konji napovedi vključeni v termin. Povezavo lahko potrdi samo skrbniški postopek po preverjanju udeležbe. Napoved mora biti v celoti znotraj neekskluzivnega termina istega dne in objekta. Pri povezovanju velja omejitev števila mest, za individualne treninge ena, za stare termine brez omejitve pa stara ocena. Pred spreminjanjem potrjenih podatkov mora skrbnik povezavo odstraniti. Ob izbrisu termina ostane napoved samostojna. Delno vključeno skupino je treba razdeliti na dve napovedi. Brez izrecne povezave ni mogoče sklepati, da zapisa pomenita istega konja.

`objekti.oznaka` je enoličen ključ za uvoz. `casovni` loči objekte z napovedmi od boksov. V koordinatnem sistemu SVG (0, 450, 1200, 1600) sta pozicija_x in pozicija_y sidro napisa. Geometrija JSONB vsebuje polmer `r` ali `points` v obliki »x,y x,y x,y« s celimi pozitivnimi koordinatami. Zasuk je že v točkah. Tloris prikazuje 35 boksov s številko `number`. Podrobnosti boksa se povežejo s konjem prek ID-ja objekta. [Namestitev in preizkus](a01.md).

Če je kapaciteta presežena, aplikacija uporabnika opozori, vendar mu ne prepreči oddaje napovedi. **Ekskluzivni organizirani termin** objekt rezervira za trening ali jahalno šolo; konfliktnega ekskluzivnega termina ni dovoljeno shraniti. Podatki o kompatibilnosti konj so namenjeni informativnim opozorilom, ne samodejnemu razporejanju.

### Konji in opravila

V tabeli `konji` baza samodejno ustvari primarni ključ `id` (BIGINT). Obvezno polje `ime` mora vsebovati vsaj en znak, ki ni presledek ali drug beli znak. Neobvezni `konji.boks_id` (BIGINT UNIQUE) omogoča največ enega konja na boks. Vrednost `NULL` pomeni, da konj nima dodeljenega boksa. Baza samodejno nastavi `boks_vrsta` na konstanto `boks`. Sestavljeni tuji ključ na `objekti(id, vrsta)` prepreči izbiro druge vrste objekta, brisanje dodeljenega boksa in spremembo njegove vrste.

Migracija za vsako staro številko od 1 do 10 poišče boks z ustrezno oznako od `b1` do `b10`. Če ujemanja ni, se ustavi pred odstranitvijo starega stolpca. Nove konje ustvarimo brez boksa. Samo vodja lahko prek `dodeli_boks` dodeli, zamenja ali odstrani boks klubskega ali zasebnega konja. Običajni vnos in urejanje konja ne vključujeta dodelitve.

Neobvezna `letnica_rojstva` (INTEGER) mora biti štirimestna in ne sme presegati trenutnega leta. Neobvezna besedilna polja so `fotografija` (sklic na sliko), `pasma`, `prehrana`, `navodila_sprehajalka`, `navodila_izpust`, `kompatibilnost` (informativni opis), `posebna_nega` in `opombe`.

RLS dovoljuje članu in trenerju pregled, dodajanje in urejanje samo svojih konj. Vodja vidi vse konje, dodaja in ureja pa samo klubske. Konjar lahko vse konje le pregleduje. Brez prijave ali povezanega profila dostopa ni. Nobena vloga ne more izbrisati konja ali spremeniti njegovega ID-ja ali lastnika.

Fotografije (JPEG, PNG ali WebP) so v zasebnem prostoru Supabase Storage `fotografije-konj`. Stolpec `fotografija` vsebuje pot `<id konja>/fotografija` ali `NULL`. Aplikacija po shranitvi konja naloži sliko na to pot in jo ob zamenjavi prepiše. Za prikaz pridobi podpisano povezavo, ki velja pet minut. Politike na `storage.objects` preverijo ID konja v poti. Sliko lahko pregledujejo vsi, ki vidijo konja, naloži ali zamenja pa jo lahko le oseba s pravico urejanja tega konja.

#### Opravila in zahtevki za opravila

Tabeli `opravila` in `zahtevki_opravil` imata samodejni primarni ključ `id` (BIGINT IDENTITY). Obvezni so `konj_id` (BIGINT → `konji.id`), `vrsta` (TEXT), `datum` (DATE), `predvideni_cas` (TIME), `navodila` (TEXT z vsaj enim znakom, ki ni beli znak) in `status` (TEXT). Dovoljene vrste so `hranjenje`, `ciscenje_boksa`, `izpust`, `sprehajalka`, `krtacenje`, `posebna_nega` in `drugo`. Datum je lahko tudi v preteklosti.

Uporabniški ID-ji so UUID s sklicem na `uporabniki.id`. Baza določi uporabnika iz `auth.uid()` in vse čase dogodkov (TIMESTAMPTZ). Vsi tuji ključi obeh tabel uporabljajo `ON DELETE RESTRICT`.

- **Zahtevek** ima obvezni polji `predlagatelj_id` in `ustvarjeno_ob`. Pri privzetem statusu `caka_na_potrditev` sta `odlocil_id` in `odloceno_ob` prazna (`NULL`), pri `potrjeno` ali `zavrnjeno` pa sta oba obvezna. Odločitev je dokončna.
- **Opravilo** ima obvezen `ustvaril_id` vodje. Neobvezna `opomba_lastnika` (TEXT) in `opomba_ob` sta izpolnjena skupaj. Privzeto je opravilo `nacrtovano` brez izvedbe ali preklica. Pri `opravljeno` sta izpolnjena samo podatka o izvedbi (`opravil_id`, `opravljeno_ob`), pri `preklicano` samo podatka o preklicu (`preklical_id`, `preklicano_ob`). Obe končni stanji preprečita nadaljnje spremembe.
- **Povezava** `opravila.zahtevek_id` (BIGINT UNIQUE → `zahtevki_opravil.id`) je pri neposredno ustvarjenem opravilu `NULL`. Potrditev ustvari eno povezano opravilo, zavrnitev nobenega.

RLS dovoljuje pregled opravil za konje, ki jih uporabnik vidi po pravilih tabele `konji`. Član in trener vidita svoje zahtevke, vodja vse, konjar nobenega. Aplikacija lahko tabeli neposredno le bere. Zapisovanje je dovoljeno samo prek funkcij RPC s prijavo in ustreznim profilom. Brisanje ni dovoljeno.

| Funkcija | Kdo jo lahko uporabi in kaj naredi |
|---|---|
| `ustvari_opravilo`, `uredi_opravilo` | Vodja ustvari opravilo za poljubnega konja ali pri načrtovanem opravilu spremeni vrsto, datum, čas in navodila. |
| `oddaj_zahtevek`, `shrani_opombo_lastnika` | Član ali trener za svojega konja odda zahtevek ali doda oziroma spremeni opombo pri načrtovanem opravilu. |
| `preklici_opravilo`, `zakljuci_opravilo` | Načrtovano opravilo lahko prekliče lastnik konja ali vodja. Izvedbo lahko zabeleži konjar ali vodja, ki je opravilo izvedel. |
| `odloci_o_zahtevku` | Vodja potrdi ali zavrne čakajoči zahtevek. Zaklep vrstice prepreči dvojno odločitev. Nastanek opravila in potrditev se shranita v isti transakciji. |
| `imena_pri_opravilih` | Vrne le `id` in `ime` izvajalcev vidnih opravil, vodji tudi predlagateljev zahtevkov. |

### Uporabniške pravice

Aplikacija bo prikazovala podatke glede na vlogo uporabnika. Trener/inštruktor ima tudi pravice člana. Vidnost prisotnosti drugih uporabnikov bo odvisna od njihove nastavitve zasebnosti.

Pravice za dostop in spreminjanje podatkov bova preverjali tudi v bazi s **Supabase Row Level Security (RLS)** in, kjer bo potrebno, z dodatnimi preverjanji posameznih sprememb.

## 5. Kaj morava še določiti?

Pred izdelavo dejanske baze morava potrditi:

- dokončen način zapisa uporabniških vlog;
- ravnanje ob brisanju objekta, ki je že povezan z načrti ali termini.

To je **začetni podatkovni model**, zato še ne vsebuje SQL ukazov ali končne sheme baze. Med razvojem ga bova dopolnjevali glede na potrjena pravila in dejansko implementacijo.