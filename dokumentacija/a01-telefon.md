# Preizkus A01 na telefonu

Zaženi `npm start` in v Expo Go skeniraj aktualno QR-kodo. Če lokalno omrežje blokira povezave med napravami, uporabi `npx expo start --tunnel`. Po prijavi izberi Domov → Napovedana zasedenost → jutri → 10.00 → Velika maneža. Povečaj z dvema prstoma in preveri številke boksov. Gumb Celoten klub ponastavi pogled.

## Vidni preizkus na testnem projektu

Naslednji ukazi ustvarijo vidne zapise. Uporabi testni projekt z A01, enakimi objekti in testnim trenerjem ali posebej dogovorjen test v skupnem projektu. Telefon in SQL Editor morata uporabljati isti projekt. V skupnem projektu ne dodajaj navideznih terminov brez dogovora. Obrazec A02 zapisuje dejanske napovedi v Supabase.

Preveri, da je jutri med 10.00 in 11.45 velika maneža prazna. Na telefonu pusti odprt dnevni pregled. V SQL Editorju najprej izvedi samo ta blok. Shrani vrnjene ID-je.

```sql
with trener as (
  select id from public.uporabniki where vloga='trener_instruktor' order by id limit 1
), primeri(ura,mesta,vrsta) as (
  values ('10:00'::time,2,'trening'), ('10:15',6,'trening'),
         ('10:30',8,'trening'), ('10:45',9,'trening'),
         ('11:00',null,'trening'), ('11:15',null,'jahalna_sola')
)
insert into public.organizirani_termini
(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_udelezencev,ekskluzivno)
select o.id,(now() at time zone 'Europe/Ljubljana')::date+1,t.id,p.vrsta,
       p.ura,p.ura+interval '15 minutes',coalesce(p.mesta,1),p.mesta is null
from public.objekti o cross join trener t cross join primeri p
where o.oznaka='velika'
returning id,zacetek,vrsta;
```

Pred prijavami preveri 0/8 za prve štiri termine in oznaki rezervacij za trening in jahalno šolo. Ob 11.30 mora ostati 0/8.

Na drugi napravi se s testnimi člani prijavljaj prek **Termini → Razpisani termini**. Če so vsa mesta zasedena, pričakuj 2/8, 6/8, 8/8 in 9/8 z opozorilom. Spreminjanje želja in dodelitev ne spremeni teh vrednosti. Za preverjanje ponovne povezave na prvi napravi izklopi Wi-Fi in mobilne podatke, na drugi pa odjavi enega člana s polnega termina ob 10.00. Po ponovnem priklopu pričakuj 1/8.

Najprej odjavi vse testne člane. Za čiščenje zamenjaj 0 s seznamom šestih vrnjenih ID-jev, ločenih z vejico. Preveri vrnjenih šest vrstic in samodejno vrnitev na 0/8.

```sql
delete from public.organizirani_termini
where id in (0) and objekt_id=(select id from public.objekti where oznaka='velika')
returning id,zacetek;
```
