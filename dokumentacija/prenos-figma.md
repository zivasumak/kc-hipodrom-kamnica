# Prenos Figma Make v Android

## Druga faza · pregled vseh vlog v Expo Go

Zaženi `npx expo start --clear` in izberi »Ogled brez vnosa podatkov«. Na prijavi ali z gumbom Demo v glavi aplikacije izberi vlogo. Spodnja vrstica prikazuje zavihke iz spodnje tabele. Prikaz je vezan na parameter tab poti /domov. Kontekst v src/data/store.tsx ohrani začasne spremembe med menjavami vlog. Izhod iz dema ali ponovni zagon jih izbriše. Razvojni izbirnik je omejen na __DEV__. Ne nadomešča prijave ali RLS.

Za demonstracijo uporabi vzorčni teden od 12. do 16. maja. Danes pomeni 14. maj, jutri 15. maj. Časi klikov, opomb in izvedb se vzamejo iz naprave.

1. Kot član na Domov označi prihod, shrani načrt in preveri spremembo v ustreznem polurnem intervalu na tlorisu. V Profil uredi vidnost prisotnosti in podatke svojega konja.
2. V Opravila oddaj zahtevek za jutri. V Sporočilih preveri stanje. Ne zapusti dema.
3. Kot vodja v Sporočilih potrdi zahtevek. Kot konjar v To-do izberi Jutri in označi opravilo kot opravljeno. Kot vodja preveri Zaposleni → Jutri → Luka Koren.
4. Kot trener v Šola/trening poskusi dodati trening ob 17.00 v veliko manežo 14. maja. Prekrivanje z izključno jahalno šolo sproži opozorilo. Izberi malo manežo in preveri napoved.
5. Kot vodja v Klub uredi kapaciteto ali dodaj objekt. Novi objekti se pojavijo pod tlorisom. Hlev A in B na njem sta orientacijski oznaki. Interaktivni boksi hleva A so v zavihku Konji.

Imena, izvajalci, kontakti, podatki o prisotnosti, urniki in številke so vzorčni. Prikaz uporablja enega trenerja in za nove naloge enega demo konjarja. Izmene, vreme, Google, obnova gesla, sporočila, objave in obvestila nimajo zunanje storitve. Odobritve zahtevkov v Sporočilih delujejo lokalno. Fotografska vira sta povezavi Unsplash iz izvirnega App.tsx (photo-1682636109994-4f2bbee2fd72 in photo-1583009713525-e3a169b82ba0). Pred objavo preverita pravice uporabe in kontaktne podatke.

## Prva faza · zgodovinski pregled

Vstopna točka index.ts naloži Expo Router. Datoteke v src/app določajo poti. Prijava in registracija uporabljata isti obrazec v src/screens/Auth.tsx. Obe odpreta demonstracijski pogled iste članice. Izhod iz dema vrne uporabnika na prijavo. Ni seje, preverjanja identitete ali povezave s Supabase.

Mobilna predloga uporablja svetlo ozadje #f8f7f4, bele kartice, rjave in olivne poudarke, DM Sans za besedilo in Manrope za naslove. Na ozkem zaslonu skrije naslovno fotografijo. Portret konja je namenjen poznejšim pogledom. Logotip eKCKamnica in ikone spodnje vrstice so prirejeni iz prototipa.

## Pregled izvirne navigacije in obseg po prvi fazi

| Vloga | Zavihki v vrstnem redu prototipa | Kaj ostaja |
|---|---|---|
| Član | Domov, Opravila, Sporočila, Profil | Prisotnost z vidnostjo, dnevni načrt, konji, opomba in preklic opravila, zahteva za novo opravilo, profil |
| Trener/inštruktor | Domov, Šola/trening, Opravila, Sporočila, Profil | Članske pravice in lastni termini, preverjanje konfliktov izključne uporabe |
| Konjar | Domov, Konji, To-do, Sporočila, Profil | Pregled boksov in navodil za oskrbo, potrjena opravila, beleženje izvajalca in časa |
| Vodja/lastnik | Domov, Zaposleni, Konji, Sporočila, Klub | Pregled izvedbe, odobritev zahtevkov, klubski konji, objekti, kapacitete, termini in opravila |

V prototipu so potrditve zahtevkov del Sporočil. Pri prenosu jih je treba omogočiti vodji tudi brez klepeta. Diagram omenja objavljanje obvestil, opis projekta pa novice in potisna obvestila uvršča med nadgradnje. Pred vključitvijo uskladita obseg. Vreme, klepet, objave, prijava Google, preklapljanje vlog in podrobno upravljanje izmen niso del prve faze.

## Preizkus tlorisa

1. Zaženi `npx expo start` in v združljivem Expo Go odpri projekt. Izberi »Ogled brez vnosa podatkov«.
2. Na Domov je za primer izbrana sreda, 14. maj, ob 16.30. Datum je del fiksnega petdnevnega vzorca. Velika maneža ima napoved 8/8, mala 0/5, sprehajalec ima izključni termin, izpust B presega kapaciteto s 5/4.
3. Izberi veliko manežo in stolpec ob 17.00. Preveri izključno jahalno šolo. Ob 18.30 se termin konča. Zapri podrobnosti z gumbom, dotikom ozadja ali sistemsko tipko nazaj.
4. Izberi četrtek, 15. maj, ob 16.30. V mali maneži se udeleženci neizključnega treninga prištejejo napovedim.
5. Preveri premik na vrh z Domov, izhod iz dema ter zavrnitev neujemajočih se gesel na registraciji. Uporabi samo izmišljene podatke.

## Pred povezavo s Supabase

Potrdita položaje in zmogljivosti objektov ter enote štetja. Hleva sta orientacijski oznaki. Primer v src/data/demo.ts vsebuje že seštete napovedi članov. src/data/club.ts za izbrani dan sestavi intervale in prišteje termine. src/logic/occupancy.ts določi stanje. Ob enaki kapaciteti je objekt zaseden, nad njo sproži opozorilo. Izključni termin ima prednost. Napoved ni rezervacija ali evidenca dejanske prisotnosti.

Naslednji koraki so Supabase Auth, profil in RLS, branje dejanskih napovedi in terminov ter avtomatizirani testi mej intervalov, pravic in konfliktov. Razvojni vstop ne sme omogočiti dostopa do zaščitenih podatkov.

Izvoz prototip/figma-make ni odvisnost aplikacije. Pred javno objavo ločeno preverita vzorčne osebne in kontaktne podatke, vnaprej vpisano geslo, pravice za zunanji fotografiji in potrebo po skriptah .figma/make. Za mobilno gradnjo ne potrebujeta spletnega okolja Vite ali pnpm.
