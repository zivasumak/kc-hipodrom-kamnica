-- Koordinate so v enotah SVG, položaj določa sidro napisa.
alter table public.objekti
  add column oznaka text unique,
  add column geometrija jsonb,
  add column casovni boolean not null default false,
  add constraint veljaven_tloris check (
    (not casovni and geometrija is null) or
    (geometrija is not null and oznaka is not null and pozicija_x is not null
     and pozicija_y is not null and jsonb_typeof(geometrija)='object'
     and (geometrija ? 'points' or geometrija ? 'r')));

alter table public.napovedi_uporabe
  add column stevilo_konj integer not null default 1 check (stevilo_konj > 0),
  add column termin_id bigint references public.organizirani_termini(id) on delete set null;
-- Število udeležencev ni zanesljiv podatek o številu konj.
alter table public.organizirani_termini
  add column stevilo_konj integer check (stevilo_konj > 0),
  add constraint znani_konji check (ekskluzivno or stevilo_konj is not null) not valid;
create index a01_dan on public.dnevni_nacrti(datum);
create index a01_nacrt on public.napovedi_uporabe(dnevni_nacrt_id);
create index a01_termin on public.organizirani_termini(datum,objekt_id);

-- Brez evidence udeležbe član ne more sam potrditi vključitve v skupino.
revoke insert, update on public.napovedi_uporabe from authenticated;
grant insert (dnevni_nacrt_id,objekt_id,zacetek,konec,stevilo_konj),
      update (dnevni_nacrt_id,objekt_id,zacetek,konec,stevilo_konj)
on public.napovedi_uporabe to authenticated;
create index a01_povezave on public.napovedi_uporabe(termin_id) where termin_id is not null;

-- Splošen vpogled poteka prek RPC. Politika Upravljanje terminov še vedno
-- omogoča trenerju dostop do lastnih terminov in vodji do vseh.
drop policy "Pregled terminov" on public.organizirani_termini;

-- Zaklenemo oba starša pred preverjanjem vsote. Obstoječa povezava je
-- potrjena za konkretno napoved, zato jo je treba pred spremembo razvezati.
create function public.preveri_povezavo_a01() returns trigger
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
   if not found or t.ekskluzivno or t.stevilo_konj is null or t.datum<>dan
     or t.objekt_id<>new.objekt_id or new.zacetek<t.zacetek or new.konec>t.konec then
     raise exception 'Neveljavna povezava s terminom.' using errcode='23514';
   end if;
   select coalesce(sum(stevilo_konj),0) into skupaj from public.napovedi_uporabe
     where termin_id=t.id and id<>new.id;
   if skupaj+new.stevilo_konj>t.stevilo_konj then
     raise exception 'Preveč povezanih konj.' using errcode='23514';
   end if;
 end if;
 return new;
end $$;
revoke all on function public.preveri_povezavo_a01() from public,anon,authenticated,service_role;
create trigger a01_napoved before insert or update on public.napovedi_uporabe
for each row execute function public.preveri_povezavo_a01();
create trigger a01_datum before update of datum on public.dnevni_nacrti
for each row execute function public.preveri_povezavo_a01();
create trigger a01_skupina before update on public.organizirani_termini
for each row execute function public.preveri_povezavo_a01();

-- Ena vrstica na objekt tudi pri več kot 1000 intervalih v enem dnevu.
create function public.pregled_zasedenosti_v2(p_datum date)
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
 where d.datum=p_datum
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
revoke all on function public.pregled_zasedenosti_v2(date) from public,anon,service_role;
grant execute on function public.pregled_zasedenosti_v2(date) to authenticated;

-- Realtime prejme samo spremembo števca. Zasebne tabele ostanejo pod RLS.
create table public.tloris_signal (id boolean primary key check(id), verzija bigint not null);
insert into public.tloris_signal values(true,0);
alter table public.tloris_signal enable row level security;
revoke all on public.tloris_signal from public,anon,authenticated,service_role;
grant select on public.tloris_signal to authenticated;
create policy "Profil vidi signal" on public.tloris_signal for select to authenticated
using (exists(select from public.uporabniki where id=(select auth.uid())));
alter publication supabase_realtime add table public.tloris_signal;
create function public.osvezi_tloris() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update public.tloris_signal set verzija=verzija+1 where id;
 return null;
end;
$$;
revoke all on function public.osvezi_tloris() from public,anon,authenticated,service_role;
do $$
declare tabela text;
begin
 foreach tabela in array array['objekti','dnevni_nacrti','napovedi_uporabe','organizirani_termini'] loop
 execute format('create trigger tloris after insert or update or delete on public.%I
 for each statement execute function public.osvezi_tloris()',tabela);
 end loop;
end $$;