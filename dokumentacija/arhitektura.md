# KC Hipodrom Kamnica - začetna arhitektura

## 1. Osnovna zasnova

Aplikacijo razvijava kot **Android prototip** z uporabo React Native, Expo in TypeScript. Za prijavo uporabnikov in shranjevanje podatkov bova uporabili Supabase. Lastnega strežnika ne bova postavljali.

Predviden potek delovanja:

```text
Uporabnik (Android aplikacija)
          ↓
Uporabniški vmesnik (zasloni in komponente)
          ↓
Logika aplikacije (preverjanje vnosov, pravila in izračuni)
          ↓
Dostop do podatkov (Supabase API)
          ↓
Supabase
├── Authentication – prijava uporabnikov
└── PostgreSQL – podatkovna baza z RLS za preverjanje pravic
```

Tako bova ločili prikaz podatkov, pravila delovanja in komunikacijo z bazo. To bo olajšalo pregledovanje kode in poznejše spremembe.

## 2. Izbrane tehnologije

| Tehnologija | Namen |
|---|---|
| **React Native in Expo** | Razvoj in preizkušanje Android aplikacije. |
| **TypeScript** | Preglednejša koda in preverjanje podatkovnih tipov. |
| **Supabase PostgreSQL** | Shranjevanje podatkov o uporabnikih, konjih, objektih, obiskih, terminih in opravilih. |
| **Supabase Authentication** | Prijava uporabnikov. |
| **Supabase API in RLS** | Dostop do podatkov ter preverjanje pravic glede na uporabnika in njegovo vlogo. |
| **GitHub in GitHub Actions** | Sodelovanje, sledenje spremembam in samodejno preverjanje kode. |
| **Figma Make** | Vizualna zasnova in interaktivni mockupi zaslonov. |

Te tehnologije sva izbrali, ker omogočajo razvoj brez lastnega strežnika in uporabo večinoma brezplačnih orodij. Figma je namenjena zasnovi videza; dejansko mobilno aplikacijo bova izdelali v React Native.

## 3. Organizacija aplikacije

Kodo nameravava razdeliti na tri preproste dele:

- **Uporabniški vmesnik:** zasloni, obrazci in ponovno uporabne komponente. Tu uporabnik vidi podatke in vnaša spremembe.
- **Logika aplikacije:** preverjanje vnosov, obdelava časovnih intervalov, izračun napovedane zasedenosti in priprava opozoril.
- **Dostop do podatkov:** funkcije, ki prek Supabase pridobijo ali shranijo podatke.

Primer predvidene strukture:

```text
src/
  components/   skupne komponente vmesnika
  screens/      zasloni aplikacije
  logic/        pravila in izračuni
  data/         dostop do Supabase
  types/        skupni TypeScript tipi
```

**To je načrt, ne že ustvarjena struktura map.** Dodajali jih bova postopoma, ko jih bova potrebovali.

## 4. Pomembna pravila pri razvoju

**Tloris in zasedenost (A01).** PostgreSQL izračuna vrhove s tekočo vsoto dogodkov in združi enake trenutke pred izračunom. Zaščiten RPC dnevno vrne geometrijo in trojice [vrh, vrste terminov, ekskluzivne vrste]. Dostop zahteva profil in datum od danes do danes + 7 v Europe/Ljubljana. Funkcija ima prazen search_path. Vloge uporabljajo isti agregat. A01 kliče `pregled_zasedenosti_v2`. Za prejšnje odjemalce je še na voljo stari RPC. Neposredni dostop do terminov je omejen na lastne termine trenerja in vse termine vodje.

`useForecast` vzdržuje eno naročnino na spremembo števca `tloris_signal`. Po spremembi, ponovni povezavi ali vrnitvi v aplikacijo prebere novi agregat. Preklic zahtev in preverjanje datuma preprečita mešanje odgovorov. Čas in pragove obravnava `logic/occupancy.ts`. Izbor vodi `ClubMap`, pogled in dotike `MapViewport`, risanje `MapDrawing`, podrobnosti `FacilitySheet`. Sprememba ure uporabi že prenesene intervale. Gesture Handler in Reanimated na UI-niti premikata plast SVG. Ob koncu geste se izriše oster izrez. [Podrobnosti A01](a01.md).

**Treningi in jahalna šola.** Obe dejavnosti bosta uporabljali skupen model organiziranih terminov. Pri dodajanju in spreminjanju terminov bo treba preverjati tudi konflikte ekskluzivne uporabe objektov.

**Konji in opravila.** Podatki o konjih in opravila bodo povezani. Lastnik konja bo lahko dodal opombo ali preklical še neizvedeno opravilo. Za novo opravilo bo poslal zahtevo, ki jo mora potrditi vodja, preden se pojavi na konjarjevem seznamu. Kompatibilnost konj bo služila informativnim opozorilom, ne samodejnemu razporejanju.

**Vloge in pravice.** Po prijavi bo aplikacija prikazala funkcionalnosti glede na uporabnikovo vlogo. Pravice ne bodo preverjene samo s skrivanjem gumbov, ampak tudi v Supabase z Row Level Security (RLS). Pri prisotnosti bo treba upoštevati uporabnikovo nastavitev vidnosti.

## 5. Preverjanje delovanja in nadaljnji razvoj

Ob vnosih bova preverjali obvezne podatke in smiselnost časovnih intervalov. Pri pridobivanju podatkov bova predvideli prikaz nalaganja, razumljiva sporočila ob napakah in možnost ponovnega poskusa, če povezava ne deluje.

Začetni projekt **Expo + TypeScript** je že pripravljen. Na GitHubu je vzpostavljen začetni **GitHub Actions** za preverjanje TypeScript in ESLint. Povezava s Supabase in glavne funkcionalnosti aplikacije še niso implementirane.

V naslednjih fazah bova dodajali zaslone, povezavo z bazo, pravila dostopa in avtomatizirane teste. Posebej bova preizkusili izračun zasedenosti in pravila opravil. Pred končno oddajo načrtujeva tudi gradnjo in preizkus Android APK.

Dokument opisuje **začetno arhitekturo**. Podatkovne entitete in povezave so predstavljene v [podatkovni-model.md](./podatkovni-model.md), glavne funkcionalnosti v [opis-projekta.md](./opis-projekta.md), uporabniške vloge in pravice pa v [uporabniski-scenariji.md](./uporabniski-scenariji.md).