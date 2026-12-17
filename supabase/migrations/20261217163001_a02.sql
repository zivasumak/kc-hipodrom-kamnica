-- Ena vrstica na konja. Stare skupinske napovedi A01 ostanejo veljavne.
alter table public.napovedi_uporabe add column konj_id bigint references public.konji(id),
 add constraint en_konj check(konj_id is null or stevilo_konj=1);

-- Obstoječi RLS omejuje branje. Vse spremembe potekajo prek ene transakcije.
revoke insert, update, delete on public.dnevni_nacrti,public.napovedi_uporabe from authenticated;
revoke insert(dnevni_nacrt_id,objekt_id,zacetek,konec,stevilo_konj),
 update(dnevni_nacrt_id,objekt_id,zacetek,konec,stevilo_konj)
 on public.napovedi_uporabe from authenticated;

create function public.shrani_obisk(p_datum date,p_obisk jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
 jaz uuid := auth.uid();
 nacrt bigint;
 prihod time;
 odhod time;
 r record;
begin
 if p_datum is null or p_datum-(now() at time zone 'Europe/Ljubljana')::date not between 0 and 7
 or not exists(select from public.uporabniki where id=jaz and vloga in ('clan','trener_instruktor'))
 then raise exception 'Nedovoljen datum ali vloga.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(jaz::text||p_datum::text,0));
 select id into nacrt from public.dnevni_nacrti where uporabnik_id=jaz and datum=p_datum for update;
 if exists(select from public.napovedi_uporabe where dnevni_nacrt_id=nacrt and termin_id is not null)
 then raise exception 'Najprej razveži potrjeno napoved.'; end if;
 if p_obisk='false'::jsonb then
   delete from public.dnevni_nacrti where id=nacrt;
   return;
 end if;
 prihod := (p_obisk->>'arrival')::time;
 odhod := (p_obisk->>'departure')::time;
 if prihod < time '05:00' or prihod>=odhod or extract(second from prihod)<>0
 or extract(second from odhod)<>0 or jsonb_typeof(p_obisk->'uses') is distinct from 'array'
 then raise exception 'Neveljaven čas obiska.'; end if;
 insert into public.dnevni_nacrti(uporabnik_id,datum,predvideni_prihod,predvideni_odhod)
 values(jaz,p_datum,prihod,odhod)
 on conflict(uporabnik_id,datum) do update set predvideni_prihod=prihod,predvideni_odhod=odhod
 returning id into nacrt;
 delete from public.napovedi_uporabe where dnevni_nacrt_id=nacrt;
 for r in select * from jsonb_to_recordset(p_obisk->'uses')
 as x(place bigint,a time,b time,horses bigint[]) loop
   if r.a<prihod or r.b>odhod or r.a>=r.b or extract(second from r.a)<>0 or extract(second from r.b)<>0
   or not exists(select from public.objekti where id=r.place and casovni)
   or (select count(*) from public.konji where lastnik_id=jaz and id=any(r.horses))
      <>coalesce(cardinality(r.horses),-1) or cardinality(r.horses)=0
   then raise exception 'Preveri objekt, konje in čas uporabe.'; end if;
   if exists(select from public.napovedi_uporabe where dnevni_nacrt_id=nacrt
     and konj_id=any(r.horses) and zacetek<r.b and konec>r.a)
   then raise exception 'Časi uporabe istega konja se prekrivajo.'; end if;
   insert into public.napovedi_uporabe(dnevni_nacrt_id,objekt_id,zacetek,konec,konj_id)
   select nacrt,r.place,r.a,r.b,unnest(r.horses);
 end loop;
end $$;
revoke all on function public.shrani_obisk(date,jsonb) from public,anon,service_role;
grant execute on function public.shrani_obisk(date,jsonb) to authenticated;

-- Isti izračun A01 za tloris in predogled. Osnutek nadomesti samo lastne napovedi.
drop function public.pregled_zasedenosti_v2(date);

create function public.pregled_zasedenosti_v2(p_datum date,p_osnutek jsonb default null)
returns table(id bigint, ime text, vrsta text, kapaciteta integer,
  pozicija_x numeric, pozicija_y numeric, geometrija jsonb, intervali jsonb)
language sql stable security definer set search_path = '' as $$
with dovoljeno as (
 select 1 where exists(select from public.uporabniki where id=auth.uid())
 and p_datum - (now() at time zone 'Europe/Ljubljana')::date between 0 and 7
), termini as (
 select t.* from public.organizirani_termini t, dovoljeno where t.datum=p_datum
), napovedi as (
 select n.* from public.napovedi_uporabe n
 join public.dnevni_nacrti d on d.id=n.dnevni_nacrt_id, dovoljeno
 where d.datum=p_datum and (p_osnutek is null or d.uporabnik_id<>auth.uid())
), dogodki as (
 -- Izpustimo le preverjene povezave. Če je skupina nekonsistentna,
 -- vse napovedi ostanejo vidne. Negativnih prispevkov povezav ni.
 select n.objekt_id,n.zacetek a,n.konec b,n.stevilo_konj k
 from napovedi n where not exists (
   select from termini t where t.id=n.termin_id and t.objekt_id=n.objekt_id
   and not t.ekskluzivno and n.zacetek>=t.zacetek and n.konec<=t.konec
   and t.stevilo_konj >= (select sum(p.stevilo_konj) from napovedi p where p.termin_id=t.id)
 )
 union all
 select objekt_id,zacetek,konec,coalesce(stevilo_konj,0) from termini where not ekskluzivno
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
 array_agg(distinct vrsta order by vrsta) filter(where ekskluzivno) rezervacije,
 bool_or(not ekskluzivno and stevilo_konj is null) neznano
 from termini join casi on zacetek<b and konec>a group by objekt_id,n
), dnevi as (
 select o.id, jsonb_agg(jsonb_build_array(
 case when not coalesce(t.neznano,false) then coalesce(v.vrh,0) end,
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
revoke all on function public.pregled_zasedenosti_v2(date,jsonb) from public,anon,service_role;
grant execute on function public.pregled_zasedenosti_v2(date,jsonb) to authenticated;