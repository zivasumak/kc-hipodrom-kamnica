-- Omejitev velja samo za organizirane termine.
create or replace function public.preveri_termin_a04() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 -- Pred preverjanjem tujih ID-jev prepusti nepooblaščene zapise RLS.
 if auth.uid() is not null and not exists(
   select from public.uporabniki where id=auth.uid() and
   (vloga='vodja_lastnik' or (vloga='trener_instruktor' and id=new.trener_id))
 ) then return new; end if;
 if not exists(select from public.objekti where id=new.objekt_id and casovni and oznaka in ('mala','velika','lonza'))
 or not exists(select from public.uporabniki where id=new.trener_id and vloga='trener_instruktor')
 then raise exception 'Preveri objekt in odgovornega trenerja.' using errcode='23514'; end if;
 return new;
end $$;

-- A01 ohrani agregacijo po četrtinah ure. Za opozorilo vrnemo
-- natančne meje rezervacij brez identitete trenerja ali udeležencev.
create function public.rezervacije_objektov(p_datum date)
returns table(objekt_id bigint,ime text,vrsta text,zacetek time,konec time)
language sql stable security definer set search_path='' as $$
 select t.objekt_id,o.ime,t.vrsta,t.zacetek,t.konec
 from public.organizirani_termini t join public.objekti o on o.id=t.objekt_id
 where t.datum=p_datum and t.ekskluzivno
 and p_datum-(now() at time zone 'Europe/Ljubljana')::date between 0 and 7
 and exists(select from public.uporabniki where id=auth.uid())
 order by t.zacetek,t.objekt_id;
$$;
revoke all on function public.rezervacije_objektov(date) from public,anon,service_role;
grant execute on function public.rezervacije_objektov(date) to authenticated;
