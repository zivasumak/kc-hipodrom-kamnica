-- Zaposlenim nastavi javno vidnost tudi pri poznejši spremembi vloge.
create function public.vidnost_osebja() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.vloga in ('konjar','vodja_lastnik') then
   new.vidna_prisotnost:=true;
 end if;
 return new;
end $$;
revoke all on function public.vidnost_osebja() from public,anon,authenticated,service_role;
create trigger vidnost_osebja before insert or update of vloga on public.uporabniki
 for each row execute function public.vidnost_osebja();

update public.uporabniki set vidna_prisotnost=true
 where vloga in ('konjar','vodja_lastnik') and not vidna_prisotnost;
alter table public.uporabniki add constraint javna_prisotnost_osebja
 check (vloga not in ('konjar','vodja_lastnik') or vidna_prisotnost);

-- Sprememba vloge lahko spremeni tudi vrstice, ki jih vidi klub.
drop trigger sprememba_vidnosti on public.uporabniki;
create trigger sprememba_vidnosti after update of vidna_prisotnost,ime,vloga or delete on public.uporabniki
 for each row execute function public.signal_prisotnosti();

-- Isti posnetek za števec in seznam. Stari RPC vrne samo sebe in vidne osebe.
create function public.pregled_prisotnosti_v2()
returns table(id uuid,ime text,aktiven boolean,vidno boolean,verzija text,skupaj bigint)
language sql stable security definer set search_path='' as $$
 select p.*, (select count(*) from public.prisotnosti where odhod is null)
 from public.pregled_prisotnosti() p order by p.ime,p.id;
$$;
revoke all on function public.pregled_prisotnosti_v2() from public,anon,service_role;
grant execute on function public.pregled_prisotnosti_v2() to authenticated;

-- Skupni signal vsebuje samo naključno različico. Sproži se tudi ob skritem obisku.
create function public.signal_stevila_prisotnih() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update public.prisotnost_signal set verzija=gen_random_uuid() where kanal='klub';
 return null;
end $$;
revoke all on function public.signal_stevila_prisotnih() from public,anon,authenticated,service_role;
create trigger odstranitev_obiska after delete on public.prisotnosti
 for each row when (old.odhod is null) execute function public.signal_stevila_prisotnih();

create or replace function public.oznaci_prisotnost(p_prihod boolean,p_verzija text) returns void
language plpgsql security definer set search_path='' as $$
declare jaz uuid:=auth.uid();
begin
 perform 1 from public.uporabniki where id=jaz for update;
 if not found then raise exception 'Manjka profil.'; end if;
 if p_prihod is null or p_verzija is distinct from coalesce(
   (select verzija::text from public.prisotnost_signal where kanal=jaz::text),'')
 then raise exception 'Stanje se je spremenilo.'; end if;
 if p_prihod then
   insert into public.prisotnosti(uporabnik_id) values(jaz) on conflict do nothing;
 else
   update public.prisotnosti set odhod=clock_timestamp() where uporabnik_id=jaz and odhod is null;
 end if;
 if not found then return; end if;
 insert into public.prisotnost_signal(kanal) values(jaz::text)
 on conflict(kanal) do update set verzija=gen_random_uuid();
 update public.prisotnost_signal set verzija=gen_random_uuid() where kanal='klub';
end $$;
