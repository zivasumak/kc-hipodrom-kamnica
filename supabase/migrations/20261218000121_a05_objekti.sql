-- Vodja obdrži obstoječi RLS za urejanje. Dodatna politika izključi bokse.
revoke insert, update on public.objekti from authenticated;
grant update(ime,kapaciteta) on public.objekti to authenticated;
create policy a05_brez_boksov on public.objekti as restrictive
 for update to authenticated using (vrsta <> 'boks') with check (vrsta <> 'boks');
alter table public.objekti add constraint a05_ime check (ime ~ '[^[:space:]]');
-- A02 izbira po imenu, zato morajo biti imena časovnih objektov različna.
create unique index a05_razlicna_imena on public.objekti(lower(btrim(ime))) where casovni;

create function public.preveri_kapaciteto_a05() returns trigger
language plpgsql set search_path='' as $$
begin
 if not old.casovni and new.kapaciteta is distinct from old.kapaciteta then
   raise exception 'Kapaciteta ni spremenljiva.' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function public.preveri_kapaciteto_a05() from public,anon,authenticated,service_role;
create trigger a05_kapaciteta before update of kapaciteta on public.objekti
 for each row execute function public.preveri_kapaciteto_a05();

-- Uporabimo enake vrhove kot tloris. Brez dodatnega izračuna konj ali povezav.
create function public.vrh_objekta(p_objekt_id bigint) returns bigint
language sql stable security invoker set search_path='' as $$
 with danes as (
  select (now() at time zone 'Europe/Ljubljana')::date d
  where exists(select from public.uporabniki where id=auth.uid() and vloga='vodja_lastnik')
 )
 select coalesce(max((s.slot->>0)::bigint),0)
 from danes cross join generate_series(0,7) as g(i)
 cross join lateral public.pregled_zasedenosti_v2(d+i) a
 cross join lateral jsonb_array_elements(a.intervali) with ordinality as s(slot,n)
 where a.id=p_objekt_id and (i>0 or d+time '05:00'+n*interval '15 minutes'>now() at time zone 'Europe/Ljubljana');
$$;
revoke all on function public.vrh_objekta(bigint) from public,anon,service_role;
grant execute on function public.vrh_objekta(bigint) to authenticated;
