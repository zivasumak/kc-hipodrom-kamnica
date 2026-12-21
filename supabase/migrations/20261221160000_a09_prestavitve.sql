-- Stare termine lahko odgovorni naknadno poveže v A04.
alter table public.organizirani_termini
 add clan_id uuid references public.uporabniki(id),
 add konj_id bigint references public.konji(id),
 add revizija uuid not null default gen_random_uuid(),
 add constraint a09_par check ((clan_id is null and konj_id is null) or
 (vrsta='trening' and clan_id is not null and konj_id is not null));

create table public.prestavitve (
 id bigint generated always as identity primary key,
 termin bigint not null, -- zgodovina preživi brisanje
 izvirnik jsonb not null,
 clan uuid not null, trener uuid not null, avtor uuid not null,
 ime text not null, opis text not null,
 zacetek timestamp not null, konec timestamp not null,
 moznosti timestamp[] not null, razlog text,
 izbira_clana timestamp, izbira_trenerja timestamp,
 stanje text not null default 'čaka',
 ustvarjeno timestamptz not null default clock_timestamp()
);
create unique index a09_ena on public.prestavitve(termin) where stanje='čaka';
alter table public.prestavitve enable row level security;
revoke all on public.prestavitve from public,anon,authenticated,service_role;
grant select on public.prestavitve to authenticated;
create policy "Udeleženci prestavitve" on public.prestavitve for select to authenticated using (
 exists(select from public.uporabniki u where u.id=auth.uid() and
 (u.vloga='vodja_lastnik' or (u.vloga='clan' and u.id=clan)
 or (u.vloga='trener_instruktor' and u.id=trener))));
-- Potek je odvisen od ure, zato ne potrebuje periodičnega opravila.
create view public.pregled_prestavitev with (security_invoker=true) as
 select id,termin,clan,trener,avtor,ime,opis,zacetek,konec,moznosti,razlog,
 izbira_clana,izbira_trenerja,ustvarjeno,
 case when stanje='čaka' and zacetek<=clock_timestamp() at time zone 'Europe/Ljubljana'
 then 'potekel' else stanje end as stanje from public.prestavitve;
revoke all on public.pregled_prestavitev from public,anon,authenticated,service_role;
grant select on public.pregled_prestavitev to authenticated;
create trigger a09_signal after insert or update on public.prestavitve
 for each statement execute function public.osvezi_tloris();

create function public.a09_izbira() returns table(clan uuid, ime text, konj bigint, naziv text)
language sql stable security definer set search_path='' as $$
 with osebje as (select 1 from public.uporabniki where id=auth.uid()
 and vloga in ('vodja_lastnik','trener_instruktor'))
 select u.id,u.ime,null::bigint,null::text from public.uporabniki u,osebje where u.vloga='clan'
 union all
 select k.lastnik_id,null::text,k.id,k.ime from public.konji k,osebje
 where k.lastnik_id is null or exists(select from public.uporabniki u where u.id=k.lastnik_id and u.vloga='clan')
 order by 2,4
$$;

-- Enak rok za prikaz in za zapis po pridobitvi zaklepa.
create function public.a09_pravocasno(zacetek timestamp, zdaj timestamptz)
returns boolean language sql immutable set search_path='' as $$
 select zacetek at time zone 'Europe/Ljubljana' >= zdaj+interval '2 hours'
$$;

create function public.a09_urnik() returns table(termin bigint, rev uuid, objekt bigint,
 opis text, zacetek timestamp,konec timestamp, lahko boolean)
language sql stable security definer set search_path='' as $$
 select t.id,t.revizija,t.objekt_id,
 concat_ws(' · ',o.ime,c.ime,k.ime,'Trener '||r.ime),t.datum+t.zacetek,t.datum+t.konec,
 public.a09_pravocasno(t.datum+t.zacetek,now())
 from public.organizirani_termini t join public.objekti o on o.id=t.objekt_id
 join public.konji k on k.id=t.konj_id join public.uporabniki c on c.id=t.clan_id
 join public.uporabniki r on r.id=t.trener_id join public.uporabniki u on u.id=auth.uid()
 where t.vrsta='trening' and t.datum+t.zacetek>now() at time zone 'Europe/Ljubljana'
 and (u.vloga='vodja_lastnik' or (u.vloga='clan' and u.id=t.clan_id)
 or (u.vloga='trener_instruktor' and u.id=t.trener_id)) order by 5
$$;

-- Skupni pregled celotnega polodprtega intervala. Napovedana gneča ni rezervacija.
create function public.a09_preveri(t public.organizirani_termini, a timestamp)
returns void language plpgsql set search_path='' as $$
declare b timestamp:=a+(t.konec-t.zacetek);
begin
 if a is null or not isfinite(a) or a<>date_trunc('minute',a) or a::time<'05:00'
 or b>date_trunc('day',a)+interval '1 day' or a<=clock_timestamp() at time zone 'Europe/Ljubljana'
 then raise exception 'Neveljaven čas' using errcode='P0901'; end if;
 if not exists(select from public.uporabniki where id=t.clan_id and vloga='clan')
 or not exists(select from public.uporabniki where id=t.trener_id and vloga='trener_instruktor')
 or not exists(select from public.konji where id=t.konj_id and (lastnik_id is null or lastnik_id=t.clan_id))
 then raise exception 'Preveri udeležence' using errcode='P0902'; end if;
 if exists(select from public.organizirani_termini x where x.id<>t.id and x.datum=a::date
 and x.datum+x.zacetek<b and x.datum+x.konec>a and
 (x.trener_id=t.trener_id or x.clan_id=t.clan_id or x.konj_id=t.konj_id
 or (x.objekt_id=t.objekt_id and (x.ekskluzivno or t.ekskluzivno))))
 or exists(select from public.prijave_sole p join public.organizirani_termini s on s.id=p.termin_id
 where p.odjava is null and (p.dodeljen=t.konj_id or p.clan_id=t.clan_id)
 and s.datum+s.zacetek<b and s.datum+s.konec>a)
 or exists(select from public.napovedi_uporabe n join public.dnevni_nacrti d on d.id=n.dnevni_nacrt_id
 where n.konj_id=t.konj_id and n.termin_id is distinct from t.id and d.datum+n.zacetek<b and d.datum+n.konec>a)
 then raise exception 'Konflikt' using errcode='P0903'; end if;
end $$;

-- A04, A07 in A08 uporabljajo isti transakcijski zaklep tudi v obratni smeri.
create function public.a09_varuj() returns trigger language plpgsql security definer set search_path='' as $$
declare s public.organizirani_termini;
begin
 perform pg_advisory_xact_lock(909,1);
 if tg_table_name='prijave_sole' then
   if new.odjava is not null then return new; end if;
   select * into s from public.organizirani_termini where id=new.termin_id;
   if exists(select from public.organizirani_termini x where x.datum=s.datum
    and x.zacetek<s.konec and x.konec>s.zacetek and (x.clan_id=new.clan_id or x.konj_id=new.dodeljen))
   then raise exception 'a08_konj ali član' using errcode='23P01'; end if;
   return new;
 end if;
 -- Pri neposrednih zapisih naj nepooblaščene uporabnike obravnava RLS.
 if auth.uid() is not null and not exists(select from public.uporabniki where id=auth.uid()
 and (vloga='vodja_lastnik' or (vloga='trener_instruktor' and id=new.trener_id)
 or (vloga='clan' and id=new.clan_id))) then return new; end if;
 if tg_op='UPDATE' and old.clan_id is not null and (old.datum,old.zacetek)<>(new.datum,new.zacetek)
 and not exists(select from public.prestavitve p where p.termin=old.id and p.stanje='potrjen'
 and p.izvirnik=to_jsonb(old) and coalesce(p.izbira_clana,p.izbira_trenerja)=new.datum+new.zacetek)
 then raise exception 'Uporabi zahtevek' using errcode='P0906'; end if;
 new.revizija:=gen_random_uuid();
 if new.clan_id is not null then
   perform public.a09_preveri(new,new.datum+new.zacetek);
 elsif exists(select from public.organizirani_termini x where x.clan_id is not null and x.id<>new.id
   and x.datum=new.datum and x.zacetek<new.konec and x.konec>new.zacetek
   and (x.trener_id=new.trener_id or exists(select from public.prijave_sole p where p.termin_id=new.id
   and p.odjava is null and (p.clan_id=x.clan_id or p.dodeljen=x.konj_id))))
 then raise exception 'Konflikt' using errcode='P0903'; end if;
 return new;
end $$;
create trigger a09_varuj before insert or update on public.organizirani_termini for each row execute function public.a09_varuj();
create trigger a09_varuj before insert or update on public.prijave_sole for each row execute function public.a09_varuj();

create function public.a09_zastara() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.prestavitve set stanje='potekel' where termin=old.id and stanje='čaka';
 return null;
end $$;
create trigger a09_zastara after update or delete on public.organizirani_termini for each row execute function public.a09_zastara();

create function public.a09_predlagaj(tid bigint, rev uuid, termini timestamp[], razlog text, preveri boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare t public.organizirani_termini; a timestamp; opis text;
begin
 select * into t from public.organizirani_termini where id=tid for update;
 select u.opis into opis from public.a09_urnik() u where u.termin=tid and u.rev=a09_predlagaj.rev;
 if opis is null then raise exception 'Preveri termin' using errcode='42501'; end if;
 if cardinality(termini) is null or cardinality(termini)=0 or array_ndims(termini)<>1
 or cardinality(termini)<>(select count(distinct x) from unnest(termini) x)
 or t.datum+t.zacetek=any(termini)
 then raise exception 'Preveri možnosti' using errcode='P0901'; end if;
 foreach a in array termini loop perform public.a09_preveri(t,a); end loop;
 if not public.a09_pravocasno(t.datum+t.zacetek,clock_timestamp())
 then raise exception 'Prepozno' using errcode='P0904'; end if;
 if preveri then return; end if;
 insert into public.prestavitve(termin,izvirnik,clan,trener,avtor,ime,opis,zacetek,konec,moznosti,razlog)
 values(t.id,to_jsonb(t),t.clan_id,t.trener_id,auth.uid(),coalesce((select ime from public.uporabniki where id=auth.uid()),'–'),
 opis,t.datum+t.zacetek,t.datum+t.konec,termini,nullif(trim(razlog),''));
end $$;

-- A01 zahteva razvezavo pred premikom. Ohranimo ID-je in trajanje posameznih uporab.
create function public.a09_premakni(t public.organizirani_termini,a timestamp)
returns void language plpgsql set search_path='' as $$
declare ids bigint[]; r record; cilj bigint; zamik interval:=a-(t.datum+t.zacetek);
begin
 select array_agg(id) into ids from (select id from public.napovedi_uporabe where termin_id=t.id for update) n;
 if ids is not null then
   update public.napovedi_uporabe set termin_id=null where id=any(ids);
 end if;
 update public.organizirani_termini set datum=a::date,zacetek=a::time,
 konec=case when (a+(t.konec-t.zacetek))::date>a::date then time '24:00' else (a+(t.konec-t.zacetek))::time end
 where id=t.id;
 for r in select n.*,d.uporabnik_id, (t.datum+n.zacetek+zamik)::time od,
 case when (t.datum+n.konec+zamik)::date>a::date then time '24:00' else (t.datum+n.konec+zamik)::time end do_casa
 from public.napovedi_uporabe n join public.dnevni_nacrti d on d.id=n.dnevni_nacrt_id where n.id=any(ids)
 loop
   insert into public.dnevni_nacrti as d(uporabnik_id,datum,predvideni_prihod,predvideni_odhod)
   values(r.uporabnik_id,a::date,r.od,r.do_casa) on conflict(uporabnik_id,datum) do update
   set predvideni_prihod=least(d.predvideni_prihod,excluded.predvideni_prihod),
       predvideni_odhod=greatest(d.predvideni_odhod,excluded.predvideni_odhod) returning id into cilj;
   update public.napovedi_uporabe set dnevni_nacrt_id=cilj,zacetek=r.od,konec=r.do_casa,termin_id=t.id where id=r.id;
 end loop;
end $$;

create function public.a09_odgovor(zid bigint,dejanje text,izbira timestamp default null)
returns void language plpgsql security definer set search_path='' as $$
declare t public.organizirani_termini; z public.prestavitve; jaz uuid:=auth.uid(); v text;
begin
 select vloga into v from public.uporabniki where id=jaz;
 select * into t from public.organizirani_termini where id=(select termin from public.prestavitve where id=zid) for update;
 select * into z from public.prestavitve where id=zid for update;
 if v is null or z.id is null or not ((jaz=z.clan and v='clan') or (jaz=z.trener and v='trener_instruktor')
 or (jaz=z.avtor and v='vodja_lastnik')) then raise exception 'Dostop' using errcode='42501'; end if;
 if z.stanje<>'čaka' or to_jsonb(t) is distinct from z.izvirnik
 or z.zacetek<=clock_timestamp() at time zone 'Europe/Ljubljana'
 then raise exception 'Ni več aktiven' using errcode='P0905'; end if;
 if jaz=z.avtor and dejanje='umik' then
   update public.prestavitve set stanje='umaknjen' where id=zid;
 elsif jaz<>z.avtor and dejanje='zavrni' then
   update public.prestavitve set stanje='zavrnjen' where id=zid;
 elsif jaz<>z.avtor and dejanje='potrdi' and izbira=any(z.moznosti) then
   perform pg_advisory_xact_lock(909,1);
   perform public.a09_preveri(t,izbira);
   if jaz=z.clan then z.izbira_clana:=izbira; else z.izbira_trenerja:=izbira; end if;
   if z.avtor in (z.clan,z.trener) or z.izbira_clana=z.izbira_trenerja then z.stanje:='potrjen'; end if;
   if z.zacetek<=clock_timestamp() at time zone 'Europe/Ljubljana' then raise exception 'Potekel' using errcode='P0905'; end if;
   update public.prestavitve set stanje=z.stanje,izbira_clana=z.izbira_clana,izbira_trenerja=z.izbira_trenerja where id=zid;
   if z.stanje='potrjen' then perform public.a09_premakni(t,izbira); end if;
 else raise exception 'Nedovoljeno' using errcode='42501'; end if;
end $$;

revoke all on function public.a09_pravocasno(timestamp,timestamptz), public.a09_izbira(),public.a09_urnik(),public.a09_preveri(public.organizirani_termini,timestamp),
 public.a09_varuj(),public.a09_zastara(),public.a09_predlagaj(bigint,uuid,timestamp[],text,boolean),
 public.a09_premakni(public.organizirani_termini,timestamp),public.a09_odgovor(bigint,text,timestamp)
 from public,anon,authenticated,service_role;
grant execute on function public.a09_izbira(),public.a09_urnik(),public.a09_predlagaj(bigint,uuid,timestamp[],text,boolean),
 public.a09_odgovor(bigint,text,timestamp) to authenticated;
