# KC Hipodrom Kamnica

Projekt pri predmetu **Razvoj vseprisotnih informacijskih rešitev (RVIR)** v študijskem letu **2026/2027**.

## Članici ekipe:
- Ana Cvetko
- Živa Šumak

## Opis projekta

KC Hipodrom Kamnica je načrtovani prototip Android aplikacije za člane in osebje konjeniškega kluba Hipodrom Kamnica. Članom bo omogočal načrtovanje obiskov in pregled napovedane zasedenosti objektov, osebju pa pregled podatkov o konjih in dnevnih opravil.

Osrednja funkcionalnost bo **interaktivni tloris kluba**, na katerem bo mogoče preveriti napovedano zasedenost posameznih objektov. Podrobnejši opis funkcionalnosti je v [opisu projekta](./dokumentacija/opis-projekta.md), uporabniške vloge in pravice pa v [uporabniških scenarijih](./dokumentacija/uporabniski-scenariji.md).

## Tehnologije

- **React Native, Expo in TypeScript** – razvoj Android aplikacije.
- **Supabase** – podatkovna baza PostgreSQL, prijava uporabnikov in dostop do podatkov z upoštevanjem pravic (RLS).
- **Git, GitHub in GitHub Actions** – sodelovanje pri razvoju, nadzor različic in samodejno preverjanje kode.
- **Figma Make** – priprava vizualne zasnove in interaktivnih mockupov.

## Lokalni zagon

Za zagon projekta sta potrebna **Node.js** in **npm**.

Projekt prenesemo in namestimo odvisnosti:

```bash
git clone https://github.com/zivasumak/kc-hipodrom-kamnica.git
cd kc-hipodrom-kamnica
npm install
```

### Povezava s Supabase

Ob prvem zagonu v korenu projekta kopiraj `.env.example` v `.env.local`. V [Supabase Dashboardu](https://supabase.com/dashboard) odpri skupni projekt in v oknu **Connect** poišči vrednosti za obe spremenljivki.

- `EXPO_PUBLIC_SUPABASE_URL` je **Project URL**.
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` je **Publishable key**.

Vrednosti `EXPO_PUBLIC_*` so vidne v aplikaciji, zato uporabi samo javni ključ. Git ignorira `.env.local`. Po spremembi nastavitev znova naloži aplikacijo.

Za preizkus aplikacije uporabi lokalni Supabase z vsemi [migracijami](./supabase/migrations/) v časovnem vrstnem redu in [objekti A01](./supabase/a01_objekti.sql). Pri nadgradnji baze s starimi dodelitvami morajo biti ustrezni objekti vneseni že pred migracijo `20261216120000_dejanski_boksi.sql`. Za en zagon v emulatorju Android lahko v terminalu izpustiš nalaganje datotek `.env` in uporabiš lokalni javni ključ `Publishable` iz `supabase status`.

```bash
EXPO_NO_DOTENV=1 EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321 EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="<lokalni javni ključ>" npx expo start --clear
```

Za brskalnik uporabi naslov `http://127.0.0.1:54321`. Za telefon v istem omrežju uporabi lokalni IP računalnika namesto `10.0.2.2`.

### Potrditev e-pošte na telefonu

1. Ko je [potrditvena stran](./docs/index.html) na veji `main`, v **Settings → Pages → Build and deployment** izberi **Deploy from a branch**, `main`, `/docs` in **Save**.
2. Preveri, da se `https://zivasumak.github.io/kc-hipodrom-kamnica/` odpre brez prijave. V skupnem projektu Supabase v **Authentication → URL Configuration → Site URL** vpiši ta naslov s končno poševnico in shrani.
3. V **Sign In / Providers** pusti **Confirm email** vklopljen. Povezava v predlogi **Confirm signup** naj uporablja `{{ .ConfirmationURL }}`. Preizkusi z novo registracijo. E-pošto potrdi Supabase, nato se ročno prijavi v aplikaciji.

### Ponastavitev gesla

Ko je [stran za novo geslo](./docs/ponastavitev-gesla.html) objavljena na GitHub Pages, v Supabase odpri **Authentication → URL Configuration → Redirect URLs → Add URL**. Dodaj samo `https://zivasumak.github.io/kc-hipodrom-kamnica/ponastavitev-gesla.html` in shrani. **Site URL** za registracijo ostane nespremenjen. Povezava v predlogi **Reset password** naj uporablja `{{ .ConfirmationURL }}`.

Na prijavi izberi **Pozabljeno geslo?**, vnesi e-poštni naslov in izberi **Pošlji povezavo**. Povezavo iz sporočila odpri na poljubni napravi, dvakrat vnesi novo geslo z vsaj osmimi znaki in izberi **Spremeni geslo**. Nato se v aplikaciji prijavi ročno.

### Zagon aplikacije

Razvojni strežnik zaženemo z ukazom:

```bash
npx expo start
```

Za preizkušanje na Android telefonu uporabimo aplikacijo **Expo Go** in skeniramo QR-kodo, ki se prikaže v terminalu. Telefon in računalnik morata biti povezana v isto omrežje.

Za preverjanje projekta v brskalniku lahko uporabimo:

```bash
npx expo start --web
```

Aplikacija je namenjena Androidu, spletni prikaz pa uporabljamo samo za razvojno preverjanje.

## Gradnja in namestitev Android APK

1. V repozitoriju na GitHubu odpri **Settings → Secrets and variables → Actions → Variables**. Z **New repository variable** dodaj vsako spremenljivko posebej. Za `EXPO_PUBLIC_SUPABASE_URL` uporabi **Project URL**, za `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` pa **Publishable key** iz Supabase. Obe vrednosti sta vidni v APK, zato nikoli ne uporabi ključa `service_role`.
2. [Gradnja Android APK](.github/workflows/android-apk.yml) se samodejno zažene ob pushu na vejo `main`. Gradnjo lahko sprožiš tudi ročno prek **Actions → Gradnja Android APK → Run workflow**. Ob Pull Requestih se izvajajo statična analiza in avtomatizirani testi, brez samodejne gradnje APK-ja.
3. Na telefonu se prijavi v GitHub, odpri uspešen zagon in v razdelku **Artifacts** prenesi `eKCKamnica-release.apk`. Datoteka je na voljo 7 dni.
4. Odpri APK in izberi **Namesti**. Če Android to zahteva, začasno dovoli namestitev iz uporabljenega brskalnika ali upravitelja datotek. Po namestitvi dovoljenje izklopi.

Expo Prebuild pripravi projekt Android, Gradle pa v APK vključi JavaScript in ga podpiše z razvojnim ključem iz predloge Expo. Podpis je namenjen le preizkušanju prototipa. Aplikacija deluje brez Expo Go, razvojnega strežnika Metro in računalnika. Za prijavo v Supabase potrebuješ internet.

## Enotski testi

V korenu projekta z Node.js 24 (enako kot v CI) zaženi vse teste z ukazom

```bash
npm test
```

Vgrajeni `node:test` izvede teste enkrat in se samodejno zaključi. Za zagon ne potrebuješ strežnika Expo, datoteke `.env.local`, povezave s Supabase ali interneta.

Nov primer dodaj v ustrezno datoteko v mapi `tests/` ali ustvari datoteko `ime.test.ts` po vzoru [testov zasedenosti](./tests/occupancy.test.ts). Pri uvozu funkcije navedi končnico `.ts`. V `test(...)` opiši pričakovano vedenje in z `assert.equal(dejanskiRezultat, pričakovaniRezultat)` preveri rezultat. Nato znova zaženi `npm test`.

## Ročni preizkus Supabase

### Testni računi

1. V **Authentication → Users → Add user → Create new user** ustvari štiri račune z različnimi testnimi e-naslovi in gesli. Za vsak nov račun posebej izberi **Auto Confirm User**. Projektne nastavitve potrjevanja e-pošte pusti vključene.
2. Trigger `po_registraciji_uporabnika` za vsak račun ustvari profil v `public.uporabniki`. V **Table Editor** poišči nove profile po `id`, ki se ujema z UID računa. Vrstic ne dodajaj ročno.
3. Prvemu obdrži privzeto vlogo `clan`. Samo preostalim trem novim profilom v stolpcu `vloga` nastavi po eno od vrednosti `trener_instruktor`, `konjar` in `vodja_lastnik`.

### Preizkus API-ja s prijavljeno sejo

V lokalnem odjemalcu HTTP uporabi osnovni URL iz `.env.local`. Vsem zahtevam dodaj glavo `apikey: <javni ključ>`, zahtevama POST pa še `Content-Type: application/json`. Gesel in žetonov ne shranjuj v projekt.
Za lokalni Supabase v odjemalcu HTTP na računalniku uporabi `http://127.0.0.1:54321`. Vsem zahtevam dodaj glavo `apikey: <javni ključ>`, zahtevama POST pa še `Content-Type: application/json`. Gesel in žetonov ne shranjuj v projekt.

1. `POST /auth/v1/token?grant_type=password` s telesom `{"email":"<testni e-naslov>","password":"<geslo>"}`. Iz odgovora vzemi `user.id` in za vse naslednje zahteve nastavi `Authorization: Bearer <access_token>`.
2. `GET /rest/v1/uporabniki?select=id,ime,vloga` mora vrniti samo en profil z istim `id` in pričakovano vlogo.
3. `GET /rest/v1/objekti?select=id,ime` vrne seznam objektov.
4. `POST /rest/v1/rpc/pregled_zasedenosti_v2` s telesom `{"p_datum":"YYYY-MM-DD"}` (vstavi današnji ljubljanski datum) po namestitvi A01 vrne po eno vrstico na objekt, s 76 intervali za časovne objekte in praznim seznamom za bokse.

## Dokumentacija

Projektna dokumentacija je v mapi [`dokumentacija`](./dokumentacija/). V njej so zbrani [opis projekta](./dokumentacija/opis-projekta.md), [uporabniški scenariji](./dokumentacija/uporabniski-scenariji.md), [začetni podatkovni model](./dokumentacija/podatkovni-model.md), [začetna arhitektura](./dokumentacija/arhitektura.md) in [razvojni načrt](./dokumentacija/nacrt-razvoja.md).


## Trenutno stanje

Skupni odjemalec Supabase uporablja generirane TypeScript tipe sheme `public`. [Tloris A01](./dokumentacija/a01.md) uporablja Supabase. [Dnevno načrtovanje A02](./dokumentacija/a02.md) zapisuje napovedi v Supabase. [Prisotnost A03](./dokumentacija/a03.md) uporablja ločeno evidenco dejanskih obiskov. [Treningi in jahalna šola A04](./dokumentacija/a04.md) uporabljajo skupni urnik in izračun A01. [Upravljanje objektov A05](./dokumentacija/a05.md) omogoča vodji urejanje imen in kapacitet pod Klub → Objekti. Boksi ostanejo v tem pregledu samo za ogled. [Prijave na jahalno šolo A07](./dokumentacija/a07.md) in običajne treninge so članom na voljo v zavihku **Termini**, kjer lahko urejajo želje glede konj in se odjavijo. Trener in vodja vidita prijave ob terminih, ki jih upravljata. [Termini in prestavitve A09](./dokumentacija/a09.md) vključujejo izbiro lastnega ali klubskega konja pri običajnih treningih, [dodeljevanje klubskih konj A08](./dokumentacija/a08.md) in obravnavo prestavitev individualnih treningov v urniku in Sporočilih. Zasedenost pri skupni uporabi temelji na aktivnih prijavah, individualni trening pa prispeva enega konja.

Prijava, profili konj in upravljanje opravil uporabljajo podatke iz Supabase. Član in trener v zavihku Opravila oddajata zahtevke za svoje konje. V Sporočilih spremljata status, vodja pa tam zahtevke potrjuje ali zavrača. Potrditev ustvari opravilo. Obvestila in pošiljanje sporočil so še predstavitveni.

Konj ima lahko en dodeljen boks (`konji.boks_id` → `objekti.id`), vsak boks pa največ enega konja. Samo vodja v profilu konja z **Upravljaj boks** spreminja dodelitev. Vodja in konjar v zavihku **Konji** pregledujeta dodelitve po hlevih A–E. Skupine temeljijo na oznakah boksov, preostali objekti vrste boks so pod **Drugi boksi**. Na tlorisu vsi prijavljeni vidijo status boksa. Član in trener vidita le imena svojih konj, vodja in konjar pa imena vseh. Dodelitev ne dokazuje prisotnosti konja in ne vpliva na napovedano zasedenost.

GitHub Actions ob dogodkih `push` in `pull_request` preveri kodo s TypeScriptom in ESLintom ter izvede enotske teste.
