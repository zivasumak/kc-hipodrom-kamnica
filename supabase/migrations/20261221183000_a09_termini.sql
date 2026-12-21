-- Član določa individualni trening. Stare povezave s konjem ohranimo.
alter table public.organizirani_termini drop constraint a09_par,
 add constraint a09_udelezenec check (
 (clan_id is null and konj_id is null) or (vrsta='trening' and clan_id is not null));

create or replace function public.a09_izbira()
returns table(clan uuid, ime text, konj bigint, naziv text)
language sql stable security definer set search_path='' as $$
 select u.id,u.ime,null::bigint,null::text from public.uporabniki u
 where u.vloga='clan' and exists(select from public.uporabniki where id=auth.uid()
 and vloga in ('vodja_lastnik','trener_instruktor')) order by u.ime,u.id
$$;

create or replace function public.a09_urnik() returns table(termin bigint, rev uuid, objekt bigint,
 opis text, zacetek timestamp,konec timestamp, lahko boolean)
language sql stable security definer set search_path='' as $$
 select t.id,t.revizija,t.objekt_id,
 concat_ws(' · ',o.ime,c.ime,k.ime,'Trener '||r.ime),t.datum+t.zacetek,t.datum+t.konec,
 public.a09_pravocasno(t.datum+t.zacetek,now())
 from public.organizirani_termini t join public.objekti o on o.id=t.objekt_id
 left join public.konji k on k.id=t.konj_id join public.uporabniki c on c.id=t.clan_id
 join public.uporabniki r on r.id=t.trener_id join public.uporabniki u on u.id=auth.uid()
 where t.vrsta='trening' and t.datum+t.zacetek>now() at time zone 'Europe/Ljubljana'
 and (u.vloga='vodja_lastnik' or (u.vloga='clan' and u.id=t.clan_id)
 or (u.vloga='trener_instruktor' and u.id=t.trener_id)) order by 5
$$;

create or replace function public.a09_preveri(t public.organizirani_termini, a timestamp)
returns void language plpgsql set search_path='' as $$
declare b timestamp:=a+(t.konec-t.zacetek);
begin
 if a is null or not isfinite(a) or a<>date_trunc('minute',a) or a::time<'05:00'
 or b>date_trunc('day',a)+interval '1 day' or a<=clock_timestamp() at time zone 'Europe/Ljubljana'
 then raise exception 'Neveljaven čas' using errcode='P0901'; end if;
 if not exists(select from public.uporabniki where id=t.clan_id and vloga='clan')
 or not exists(select from public.uporabniki where id=t.trener_id and vloga='trener_instruktor')
 or (t.konj_id is not null and not exists(select from public.konji where id=t.konj_id and (lastnik_id is null or lastnik_id=t.clan_id)))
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

-- Tudi lastnega konja varuje ista izključitvena omejitev a08_konj.
alter table public.prijave_sole add column lastni boolean not null default false,
 add constraint a09_lastni check (not lastni or
 (prva is null and druga is null and (odjava is not null or dodeljen is not null)));

create function public.razpisani_termini()
returns table(id bigint, zacetek timestamptz, konec timestamptz, trener text, objekt text,
 mesta int, prijavljeni int, moja bigint, prva bigint, druga bigint, zelja1 text, zelja2 text, dodeljen bigint, konj text, fotografija text, vrsta text, lastni boolean)
language sql stable security definer set search_path='' as $$
 select t.id,(t.datum+t.zacetek) at time zone 'Europe/Ljubljana',
 (t.datum+t.konec) at time zone 'Europe/Ljubljana',u.ime,o.ime,t.stevilo_udelezencev,
 (select count(*)::int from public.prijave_sole p where p.termin_id=t.id and p.odjava is null),
 m.id,m.prva,m.druga,a.ime,b.ime,m.dodeljen,k.ime,k.fotografija,t.vrsta,coalesce(m.lastni,false)
 from public.organizirani_termini t join public.objekti o on o.id=t.objekt_id
 join public.uporabniki u on u.id=t.trener_id
 left join public.prijave_sole m on m.termin_id=t.id and m.clan_id=auth.uid() and m.odjava is null
 left join public.konji a on a.id=m.prva left join public.konji b on b.id=m.druga
 left join public.konji k on k.id=m.dodeljen
 where t.clan_id is null and (t.vrsta='trening' or t.stevilo_udelezencev is not null)
 and t.datum+t.zacetek > (now() at time zone 'Europe/Ljubljana')
 and exists(select from public.uporabniki where id=auth.uid() and vloga='clan')
 order by t.datum,t.zacetek,t.id
$$;

drop function public.sola_seznam(date);
create function public.sola_seznam(d date)
returns table(termin bigint, clan text, prva text, druga text, vpis bigint, prva_id bigint, druga_id bigint, dodeljen bigint, konj text, fotografija text, zasedeni bigint[], zacetek timestamptz,lastni boolean)
language sql stable security definer set search_path='' as $$
 select t.id,c.ime,a.ime,b.ime,p.id,p.prva,p.druga,p.dodeljen,k.ime,k.fotografija,
 array(select q.dodeljen from public.prijave_sole q where not q.lastni and q.dodeljen is not null and q.id<>p.id
 and q.obdobje && tsrange(t.datum+t.zacetek,t.datum+t.konec,'[)')),
 (t.datum+t.zacetek) at time zone 'Europe/Ljubljana',p.lastni
 from public.prijave_sole p
 join public.organizirani_termini t on t.id=p.termin_id
 join public.uporabniki c on c.id=p.clan_id
 left join public.konji a on a.id=p.prva left join public.konji b on b.id=p.druga
 left join public.konji k on k.id=p.dodeljen
 where t.datum=d and p.odjava is null and exists(select from public.uporabniki u
 where u.id=auth.uid() and (u.vloga='vodja_lastnik' or (u.vloga='trener_instruktor' and u.id=t.trener_id)))
 order by p.prijava,p.id
$$;

create or replace function public.sola_dodeli(vpis bigint, konj bigint, prejsnji bigint)
returns void language plpgsql security definer set search_path='' as $$
declare t public.organizirani_termini;
begin
 -- Isti vrstni red zaklepanja kot pri odjavi in premiku termina.
 select * into t from public.organizirani_termini
 where id=(select termin_id from public.prijave_sole where id=vpis and odjava is null and not lastni)
 and clan_id is null for update;
 if not exists(select from public.uporabniki where id=auth.uid() and
  (vloga='vodja_lastnik' or (vloga='trener_instruktor' and id=t.trener_id)))
 then raise exception 'Ni pravic.' using errcode='42501'; end if;
 if konj is not null then
   perform from public.konji where id=konj and lastnik_id is null for share;
   if not found then raise exception 'Izberi klubskega konja.' using errcode='P0801'; end if;
 end if;
 if t.datum+t.zacetek <= clock_timestamp() at time zone 'Europe/Ljubljana'
 then raise exception 'Termin se je začel.' using errcode='P0703'; end if;
 update public.prijave_sole set dodeljen=konj,
   obdobje=case when konj is not null then tsrange(t.datum+t.zacetek,t.datum+t.konec,'[)') end
 where id=vpis and termin_id=t.id and odjava is null and not lastni and dodeljen is not distinct from prejsnji;
 if not found then raise exception 'Prijava se je spremenila.' using errcode='P0708'; end if;
end $$;

create or replace function public.preveri_solo() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op <> 'DELETE' and new.clan_id is null and new.stevilo_udelezencev is null then
   raise exception 'Določi število mest.' using errcode='P0701';
 end if;
 if tg_op <> 'INSERT' and (select count(*) from public.prijave_sole where termin_id=old.id and odjava is null)
 > (case when tg_op='DELETE' then 0 when new.clan_id is not null or new.vrsta<>old.vrsta then 0 else new.stevilo_udelezencev end)
 then raise exception 'Termin ima potrjene prijave.' using errcode='P0702'; end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;

drop function public.sola_vpis(bigint,text,bigint,bigint,bigint,boolean);
create function public.sola_vpis(termin bigint, dejanje text, vpis bigint, a bigint, b bigint, potrdi boolean, nacin text default null, lasten bigint default null)
returns void language plpgsql security definer set search_path='' as $$
declare
 t public.organizirani_termini;
 z timestamptz;
 zdaj timestamptz;
 jaz uuid:=auth.uid();
begin
 if not exists(select from public.uporabniki where id=jaz and vloga='clan')
 then raise exception 'Samo člani.' using errcode='42501'; end if;
 -- Vsi vpisi in urejanje omejitve se zaporedno zaklenejo na isti vrstici.
 select * into t from public.organizirani_termini where id=termin and clan_id is null for update;
 zdaj:=clock_timestamp();
 z:=(t.datum+t.zacetek) at time zone 'Europe/Ljubljana';
 if t.stevilo_udelezencev is null or z<=zdaj then raise exception 'Termin ni več na voljo.' using errcode='P0703'; end if;
 if dejanje='prijava' and t.vrsta='trening' then
   if nacin is null or nacin not in ('lastni','klubski') or (nacin='lastni')<>(lasten is not null)
   then raise exception 'Izberi način' using errcode='P0907'; end if;
   if nacin='lastni' then
     perform from public.konji where id=lasten and lastnik_id=jaz for share;
     if not found or a is not null or b is not null then raise exception 'Preveri lastništvo' using errcode='P0907'; end if;
   end if;
 elsif nacin is not null or lasten is not null then
   raise exception 'Neveljavna izbira' using errcode='P0907';
 end if;
 if dejanje='odjava' then
   if z-zdaj < interval '24 hours' and potrdi is not true then
     raise exception 'Potrdi pozno odjavo.' using errcode='P0704'; end if;
   update public.prijave_sole set odjava=zdaj where termin_id=termin and id=vpis and clan_id=jaz and odjava is null;
 else
   if a=b or exists(select from unnest(array[a,b]) h where h is not null and
     not exists(select from public.konji k where k.id=h and k.lastnik_id is null))
   then raise exception 'Preveri izbiro konj.' using errcode='P0705'; end if;
   if dejanje='prijava' then
     if exists(select from public.prijave_sole where termin_id=termin and clan_id=jaz and odjava is null)
       then raise exception 'Prijava že obstaja.' using errcode='P0706'; end if;
     if (select count(*) from public.prijave_sole where termin_id=termin and odjava is null)>=t.stevilo_udelezencev
       then raise exception 'Ni prostih mest.' using errcode='P0707'; end if;
     insert into public.prijave_sole(termin_id,prvotni_termin,clan_id,prva,druga,lastni,dodeljen,obdobje)
     values(termin,termin,jaz,a,b,lasten is not null,lasten,
       case when lasten is not null then tsrange(t.datum+t.zacetek,t.datum+t.konec,'[)') end);
   elsif dejanje='zelje' then
     update public.prijave_sole set prva=a,druga=b where not lastni and termin_id=termin and id=vpis and clan_id=jaz and odjava is null;
   else raise exception 'Neznano dejanje.'; end if;
 end if;
 if not found then raise exception 'Preveri prijavo.' using errcode='P0708'; end if;
end $$;
revoke all on function public.sola_vpis(bigint,text,bigint,bigint,bigint,boolean,text,bigint),
 public.sola_seznam(date),public.razpisani_termini() from public,anon,authenticated,service_role;
grant execute on function public.sola_vpis(bigint,text,bigint,bigint,bigint,boolean,text,bigint),
 public.sola_seznam(date),public.razpisani_termini() to authenticated;
