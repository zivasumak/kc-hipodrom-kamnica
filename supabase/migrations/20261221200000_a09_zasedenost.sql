-- Stare ocene ostanejo za zgodovino. Novi razpisi jih ne potrebujejo.
alter table public.organizirani_termini
 drop constraint znani_konji,
 drop constraint a04_konji;

create or replace function public.preveri_povezavo_a01() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 t public.organizirani_termini%rowtype;
 dan date;
 skupaj bigint;
begin
 if tg_table_name='dnevni_nacrti' then
   if new.datum<>old.datum and exists(
     select from public.napovedi_uporabe where dnevni_nacrt_id=old.id and termin_id is not null
   ) then raise exception 'Načrt ima potrjeno povezavo.' using errcode='23514'; end if;
 elsif tg_table_name='organizirani_termini' then
   if (new.datum,new.objekt_id,new.zacetek,new.konec,new.ekskluzivno,new.stevilo_konj,new.trener_id)
      is distinct from
      (old.datum,old.objekt_id,old.zacetek,old.konec,old.ekskluzivno,old.stevilo_konj,old.trener_id)
      and exists(select from public.napovedi_uporabe where termin_id=old.id)
   then raise exception 'Termin ima potrjene povezave.' using errcode='23514'; end if;
 elsif new.termin_id is not null then
   if tg_op='UPDATE' and old.termin_id is not null and new is distinct from old then
     raise exception 'Najprej razveži potrjeno napoved.' using errcode='23514';
   end if;
   select datum into strict dan from public.dnevni_nacrti where id=new.dnevni_nacrt_id for update;
   select * into t from public.organizirani_termini where id=new.termin_id for update;
   if not found or t.ekskluzivno or t.datum<>dan
     or t.objekt_id<>new.objekt_id or new.zacetek<t.zacetek or new.konec>t.konec then
     raise exception 'Neveljavna povezava s terminom.' using errcode='23514';
   end if;
   select coalesce(sum(stevilo_konj),0) into skupaj from public.napovedi_uporabe
     where termin_id=t.id and id<>new.id;
   -- Omejitev povezav ni prispevek k zasedenosti.
   if skupaj+new.stevilo_konj > (case when t.clan_id is not null then 1
     else coalesce(t.stevilo_udelezencev,t.stevilo_konj,0) end) then
     raise exception 'Preveč povezanih konj.' using errcode='23514';
   end if;
 end if;
 return new;
end $$;

-- Pregled in predogled uporabljata isti izračun. a07_signal že osvežuje tloris.
create or replace function public.pregled_zasedenosti_v2(p_datum date,p_osnutek jsonb default null)
returns table(id bigint, ime text, vrsta text, kapaciteta integer,
  pozicija_x numeric, pozicija_y numeric, geometrija jsonb, intervali jsonb)
language sql stable security definer set search_path = '' as $$
with dovoljeno as (
 select 1 where exists(select from public.uporabniki where id=auth.uid())
 and p_datum - (now() at time zone 'Europe/Ljubljana')::date between 0 and 7
), termini as (
 -- Vsak termin prispeva en interval, ne glede na število dodelitev.
 select t.id,t.objekt_id,t.vrsta,t.zacetek,t.konec,t.ekskluzivno,
   case when t.ekskluzivno then 0 when t.clan_id is not null then 1
        else (select count(*)::int from public.prijave_sole p
              where p.termin_id=t.id and p.odjava is null) end as aktivni
 from public.organizirani_termini t, dovoljeno where t.datum=p_datum
), napovedi as (
 select n.* from public.napovedi_uporabe n
 join public.dnevni_nacrti d on d.id=n.dnevni_nacrt_id, dovoljeno
 where d.datum=p_datum and (p_osnutek is null or d.uporabnik_id<>auth.uid())
), dogodki as (
 -- Povezane uporabe so del termina. Odjava jih ne sme vrniti v seštevek.
 select n.objekt_id,n.zacetek a,n.konec b,n.stevilo_konj k
 from napovedi n where not exists (
   select from termini t where t.id=n.termin_id and t.objekt_id=n.objekt_id
   and not t.ekskluzivno and n.zacetek>=t.zacetek and n.konec<=t.konec
 )
 union all
 select objekt_id,zacetek,konec,aktivni from termini where not ekskluzivno
 union all
 select x.place,x.a,x.b,cardinality(x.horses)
 from jsonb_to_recordset(p_osnutek) as x(place bigint,a time,b time,horses bigint[])
), spremembe as (
 select objekt_id,a cas,k from dogodki union all select objekt_id,b,-k from dogodki
), odseki as (
 -- Enaki trenutki se seštejejo pred tekočo vsoto. Velja [začetek,konec).
 select objekt_id,cas,lead(cas) over w do_casa,sum(sum(k)) over w st
 from spremembe group by objekt_id,cas window w as (partition by objekt_id order by cas)
), casi as (
 select n,time '05:00'+n*interval '15 min' a,
 case when n=75 then time '24:00' else time '05:15'+n*interval '15 min' end b
 from generate_series(0,75) n
), vrhovi as (
 select objekt_id,n,max(st) vrh from odseki join casi on cas<b and do_casa>a
 group by objekt_id,n
), oznake as (
 select objekt_id,n,array_agg(distinct vrsta order by vrsta) vrste,
 array_agg(distinct vrsta order by vrsta) filter(where ekskluzivno) rezervacije
 from termini join casi on zacetek<b and konec>a group by objekt_id,n
), dnevi as (
 select o.id, jsonb_agg(jsonb_build_array(
 coalesce(v.vrh,0),
 coalesce(t.vrste,'{}'),coalesce(t.rezervacije,'{}')) order by c.n) podatki
 from public.objekti o cross join casi c
 left join vrhovi v on v.objekt_id=o.id and v.n=c.n
 left join oznake t on t.objekt_id=o.id and t.n=c.n
 where o.casovni group by o.id
)
select o.id,o.ime,o.vrsta,o.kapaciteta,o.pozicija_x,o.pozicija_y,o.geometrija,
 coalesce(d.podatki,'[]')
from public.objekti o left join dnevi d on d.id=o.id cross join dovoljeno
where o.geometrija is not null order by o.id;
$$;
