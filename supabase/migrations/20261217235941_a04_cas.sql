-- Zgodovina ostane nedotaknjena. Preverimo dejanski čas ob zapisu,
-- tudi če se je transakcija začela pred začetkom termina.
create function public.preveri_zacetek_termina() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.datum + new.zacetek < (clock_timestamp() at time zone 'Europe/Ljubljana') then
   raise exception 'Začetek termina je že minil.' using errcode='P0401';
 end if;
 return new;
end $$;
revoke all on function public.preveri_zacetek_termina() from public,anon,authenticated,service_role;

-- Obstoječi omejitvi a04_ure in konec > zacetek ter tip time
-- še naprej zagotavljajo minutne intervale med 05:00 in 24:00.
create trigger a04_cas before insert or update on public.organizirani_termini
 for each row execute function public.preveri_zacetek_termina();
