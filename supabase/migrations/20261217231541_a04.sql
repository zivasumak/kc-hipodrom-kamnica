-- RLS "Upravljanje terminov" že omejuje vse štiri operacije na vodjo
-- oziroma trenerjeve lastne termine. Imen drugih trenerjev ne razkrivamo.
create function public.trenerji_terminov()
returns table(id uuid,ime text)
language sql stable security definer set search_path='' as $$
 select t.id,t.ime from public.uporabniki t
 join public.uporabniki jaz on jaz.id=auth.uid()
 where t.vloga='trener_instruktor' and (jaz.vloga='vodja_lastnik' or jaz.id=t.id)
 order by t.ime,t.id;
$$;
revoke all on function public.trenerji_terminov() from public,anon,service_role;
grant execute on function public.trenerji_terminov() to authenticated;

-- GiST zagotovi izključitev tudi med sočasnimi transakcijami.
-- Zadnja dimenzija je pri običajnem terminu samo njegov ID, pri
-- ekskluzivnem pa vsi ID-ji. Stik na koncu intervala je dovoljen.
alter table public.organizirani_termini
 add constraint a04_ure check(zacetek>=time '05:00' and extract(second from zacetek)=0
   and extract(second from konec)=0 and isfinite(datum)),
 add constraint a04_konji check(ekskluzivno or stevilo_konj is not null),
 add constraint a04_prekrivanje exclude using gist (
   int8range(objekt_id,objekt_id,'[]') with &&,
   tsrange(datum+zacetek,datum+konec,'[)') with &&,
   (case when ekskluzivno then int8range(null,null) else int8range(id,id,'[]') end) with &&
 );

-- Omejitev nadomesti prejšnje ročno zaklepanje celotnega objekta.
drop trigger preverjanje_konflikta_termina on public.organizirani_termini;
drop function public.preveri_konflikt_termina();

create function public.preveri_termin_a04() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 -- Pred preverjanjem tujih ID-jev prepusti nepooblaščene zapise RLS.
 if auth.uid() is not null and not exists(
   select from public.uporabniki where id=auth.uid() and
   (vloga='vodja_lastnik' or (vloga='trener_instruktor' and id=new.trener_id))
 ) then return new; end if;
 if not exists(select from public.objekti where id=new.objekt_id and casovni)
 or not exists(select from public.uporabniki where id=new.trener_id and vloga='trener_instruktor')
 then raise exception 'Preveri objekt in odgovornega trenerja.' using errcode='23514'; end if;
 return new;
end $$;
revoke all on function public.preveri_termin_a04() from public,anon,authenticated,service_role;
create trigger a04_termin before insert or update on public.organizirani_termini
 for each row execute function public.preveri_termin_a04();
