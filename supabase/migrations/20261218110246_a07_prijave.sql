-- Stare razpise brez omejitve je mogoče objaviti z urejanjem v A04.
create table public.prijave_sole (
 id bigint generated always as identity primary key,
 termin_id bigint references public.organizirani_termini(id) on delete set null,
 prvotni_termin bigint not null,
 clan_id uuid not null references public.uporabniki(id),
 prijava timestamptz not null default clock_timestamp(),
 odjava timestamptz,
 prva bigint references public.konji(id),
 druga bigint references public.konji(id),
 check (prva <> druga),
 check (termin_id is not null or odjava is not null)
);
create unique index a07_aktivna on public.prijave_sole(termin_id,clan_id) where odjava is null;
alter table public.prijave_sole enable row level security;
revoke all on public.prijave_sole from public,anon,authenticated,service_role;
grant select on public.prijave_sole to authenticated;
create policy "Lastne prijave in odgovorni" on public.prijave_sole for select to authenticated using (
 exists(select from public.uporabniki u where u.id=auth.uid() and
 (u.vloga='vodja_lastnik' or (u.vloga='clan' and clan_id=u.id) or
 (u.vloga='trener_instruktor' and exists(select from public.organizirani_termini t
 where t.id=termin_id and t.trener_id=u.id))))
);
create trigger a07_signal after insert or update or delete on public.prijave_sole
 for each statement execute function public.osvezi_tloris();

create function public.preveri_solo() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op <> 'DELETE' and new.vrsta='jahalna_sola' and new.stevilo_udelezencev is null then
   raise exception 'Določi število mest.' using errcode='P0701';
 end if;
 if tg_op <> 'INSERT' and (select count(*) from public.prijave_sole where termin_id=old.id and odjava is null)
 > (case when tg_op='DELETE' then 0 when new.vrsta='jahalna_sola' then new.stevilo_udelezencev else 0 end)
 then raise exception 'Termin ima potrjene prijave.' using errcode='P0702'; end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
revoke all on function public.preveri_solo() from public,anon,authenticated,service_role;
create trigger a07_mesta before insert or update or delete on public.organizirani_termini
 for each row execute function public.preveri_solo();

create function public.sola_termini()
returns table(id bigint, zacetek timestamptz, konec timestamptz, trener text, objekt text,
 mesta int, prijavljeni int, moja bigint, prva bigint, druga bigint)
language sql stable security definer set search_path='' as $$
 select t.id,(t.datum+t.zacetek) at time zone 'Europe/Ljubljana',
 (t.datum+t.konec) at time zone 'Europe/Ljubljana',u.ime,o.ime,t.stevilo_udelezencev,
 (select count(*)::int from public.prijave_sole p where p.termin_id=t.id and p.odjava is null),
 m.id,m.prva,m.druga
 from public.organizirani_termini t join public.objekti o on o.id=t.objekt_id
 join public.uporabniki u on u.id=t.trener_id
 left join public.prijave_sole m on m.termin_id=t.id and m.clan_id=auth.uid() and m.odjava is null
 where t.vrsta='jahalna_sola' and t.stevilo_udelezencev is not null
 and t.datum+t.zacetek > (now() at time zone 'Europe/Ljubljana')
 and exists(select from public.uporabniki where id=auth.uid() and vloga='clan')
 order by t.datum,t.zacetek,t.id
$$;

create function public.sola_seznam(d date)
returns table(termin bigint, clan text, prva text, druga text)
language sql stable security definer set search_path='' as $$
 select t.id,c.ime,a.ime,b.ime from public.prijave_sole p
 join public.organizirani_termini t on t.id=p.termin_id
 join public.uporabniki c on c.id=p.clan_id
 left join public.konji a on a.id=p.prva left join public.konji b on b.id=p.druga
 where t.datum=d and p.odjava is null and exists(select from public.uporabniki u
 where u.id=auth.uid() and (u.vloga='vodja_lastnik' or (u.vloga='trener_instruktor' and u.id=t.trener_id)))
 order by p.prijava,p.id
$$;

create function public.sola_konji() returns table(id bigint,ime text,fotografija text)
language sql stable security definer set search_path='' as $$
 select k.id,k.ime,k.fotografija from public.konji k where k.lastnik_id is null
 and exists(select from public.uporabniki where id=auth.uid() and vloga='clan') order by k.ime,k.id
$$;
create policy "Šola - fotografije klubskih konj" on storage.objects for select to authenticated
 using (bucket_id='fotografije-konj' and exists(select from public.sola_konji() k
 where name=k.id::text||'/fotografija' and k.fotografija=name));

create function public.sola_vpis(termin bigint, dejanje text, vpis bigint, a bigint, b bigint, potrdi boolean)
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
 select * into t from public.organizirani_termini where id=termin and vrsta='jahalna_sola' for update;
 zdaj:=clock_timestamp();
 z:=(t.datum+t.zacetek) at time zone 'Europe/Ljubljana';
 if t.stevilo_udelezencev is null or z<=zdaj then raise exception 'Termin ni več na voljo.' using errcode='P0703'; end if;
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
     insert into public.prijave_sole(termin_id,prvotni_termin,clan_id,prva,druga) values(termin,termin,jaz,a,b);
   elsif dejanje='zelje' then
     update public.prijave_sole set prva=a,druga=b where termin_id=termin and id=vpis and clan_id=jaz and odjava is null;
   else raise exception 'Neznano dejanje.'; end if;
 end if;
 if not found then raise exception 'Preveri prijavo.' using errcode='P0708'; end if;
end $$;
revoke all on function public.sola_vpis(bigint,text,bigint,bigint,bigint,boolean),public.sola_termini(),public.sola_seznam(date),public.sola_konji() from public,anon,authenticated,service_role;
grant execute on function public.sola_vpis(bigint,text,bigint,bigint,bigint,boolean),public.sola_termini(),public.sola_seznam(date),public.sola_konji() to authenticated;
