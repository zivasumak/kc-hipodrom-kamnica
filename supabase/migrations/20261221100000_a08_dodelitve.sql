-- En interval na aktivno dodelitev. Enotočkovni int8range omogoči
-- izključitveno omejitev GiST brez dodatnih razširitev.
alter table public.prijave_sole
 add column dodeljen bigint references public.konji(id),
 add column obdobje tsrange,
 add constraint a08_aktivna check (
   (dodeljen is null and obdobje is null) or
   (dodeljen is not null and obdobje is not null and odjava is null and termin_id is not null)
 ),
 add constraint a08_konj exclude using gist (
   int8range(dodeljen,dodeljen,'[]') with &&, obdobje with &&
 ) where (dodeljen is not null);

create function public.a08_odjava() returns trigger language plpgsql set search_path='' as $$
begin
 new.dodeljen:=null;
 new.obdobje:=null;
 return new;
end $$;
create trigger a08_odjava before update of odjava on public.prijave_sole
 for each row when (new.odjava is not null) execute function public.a08_odjava();

create function public.a08_premik() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.prijave_sole set obdobje=tsrange(new.datum+new.zacetek,new.datum+new.konec,'[)')
 where termin_id=new.id and dodeljen is not null;
 return new;
end $$;
create trigger a08_premik after update of datum,zacetek,konec on public.organizirani_termini
 for each row when ((old.datum,old.zacetek,old.konec) is distinct from (new.datum,new.zacetek,new.konec))
 execute function public.a08_premik();

create function public.sola_dodeli(vpis bigint, konj bigint, prejsnji bigint)
returns void language plpgsql security definer set search_path='' as $$
declare t public.organizirani_termini;
begin
 -- Isti vrstni red zaklepanja kot pri odjavi in premiku termina.
 select * into t from public.organizirani_termini
 where id=(select termin_id from public.prijave_sole where id=vpis and odjava is null)
 and vrsta='jahalna_sola' for update;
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
 where id=vpis and termin_id=t.id and odjava is null and dodeljen is not distinct from prejsnji;
 if not found then raise exception 'Prijava se je spremenila.' using errcode='P0708'; end if;
end $$;

drop function public.sola_termini();
drop function public.sola_seznam(date);
create function public.sola_termini()
returns table(id bigint, zacetek timestamptz, konec timestamptz, trener text, objekt text,
 mesta int, prijavljeni int, moja bigint, prva bigint, druga bigint, zelja1 text, zelja2 text, dodeljen bigint, konj text, fotografija text)
language sql stable security definer set search_path='' as $$
 select t.id,(t.datum+t.zacetek) at time zone 'Europe/Ljubljana',
 (t.datum+t.konec) at time zone 'Europe/Ljubljana',u.ime,o.ime,t.stevilo_udelezencev,
 (select count(*)::int from public.prijave_sole p where p.termin_id=t.id and p.odjava is null),
 m.id,m.prva,m.druga,a.ime,b.ime,m.dodeljen,k.ime,k.fotografija
 from public.organizirani_termini t join public.objekti o on o.id=t.objekt_id
 join public.uporabniki u on u.id=t.trener_id
 left join public.prijave_sole m on m.termin_id=t.id and m.clan_id=auth.uid() and m.odjava is null
 left join public.konji a on a.id=m.prva left join public.konji b on b.id=m.druga
 left join public.konji k on k.id=m.dodeljen
 where t.vrsta='jahalna_sola' and t.stevilo_udelezencev is not null
 and t.datum+t.zacetek > (now() at time zone 'Europe/Ljubljana')
 and exists(select from public.uporabniki where id=auth.uid() and vloga='clan')
 order by t.datum,t.zacetek,t.id
$$;

create function public.sola_seznam(d date)
returns table(termin bigint, clan text, prva text, druga text, vpis bigint, prva_id bigint, druga_id bigint, dodeljen bigint, konj text, fotografija text, zasedeni bigint[], zacetek timestamptz)
language sql stable security definer set search_path='' as $$
 select t.id,c.ime,a.ime,b.ime,p.id,p.prva,p.druga,p.dodeljen,k.ime,k.fotografija,
 array(select q.dodeljen from public.prijave_sole q where q.dodeljen is not null and q.id<>p.id
 and q.obdobje && tsrange(t.datum+t.zacetek,t.datum+t.konec,'[)')),
 (t.datum+t.zacetek) at time zone 'Europe/Ljubljana'
 from public.prijave_sole p
 join public.organizirani_termini t on t.id=p.termin_id
 join public.uporabniki c on c.id=p.clan_id
 left join public.konji a on a.id=p.prva left join public.konji b on b.id=p.druga
 left join public.konji k on k.id=p.dodeljen
 where t.datum=d and p.odjava is null and exists(select from public.uporabniki u
 where u.id=auth.uid() and (u.vloga='vodja_lastnik' or (u.vloga='trener_instruktor' and u.id=t.trener_id)))
 order by p.prijava,p.id
$$;

create or replace function public.sola_konji() returns table(id bigint,ime text,fotografija text)
language sql stable security definer set search_path='' as $$
 select k.id,k.ime,k.fotografija from public.konji k where k.lastnik_id is null
 and exists(select from public.uporabniki where id=auth.uid() and vloga in ('clan','trener_instruktor','vodja_lastnik')) order by k.ime,k.id
$$;
revoke all on function public.a08_odjava(), public.a08_premik(), public.sola_dodeli(bigint,bigint,bigint),
 public.sola_termini(), public.sola_seznam(date) from public,anon,authenticated,service_role;
grant execute on function public.sola_dodeli(bigint,bigint,bigint), public.sola_termini(), public.sola_seznam(date) to authenticated;
