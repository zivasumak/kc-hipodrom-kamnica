create table public.prisotnosti (
 id uuid primary key default gen_random_uuid(),
 uporabnik_id uuid not null references public.uporabniki(id) on delete cascade,
 prihod timestamptz not null default clock_timestamp(),
 odhod timestamptz check (odhod >= prihod)
);
create unique index ena_aktivna on public.prisotnosti(uporabnik_id) where odhod is null;
create index moji_obiski on public.prisotnosti(uporabnik_id,prihod desc);
alter table public.prisotnosti enable row level security;
revoke all on public.prisotnosti from public,anon,authenticated,service_role;
grant select on public.prisotnosti to authenticated;
create policy moja_zgodovina on public.prisotnosti for select to authenticated
 using (uporabnik_id=(select auth.uid()));

-- Zasebni signal je tudi različica za zaščito pred zastarelim klikom z druge naprave.
create table public.prisotnost_signal (
 id uuid primary key default gen_random_uuid(),
 kanal text unique not null,
 verzija uuid not null default gen_random_uuid()
);
alter table public.prisotnost_signal enable row level security;
revoke all on public.prisotnost_signal from public,anon,authenticated,service_role;
grant select on public.prisotnost_signal to authenticated;
create policy moj_signal on public.prisotnost_signal for select to authenticated
 using (kanal=(select auth.uid())::text or
 (kanal='klub' and exists(select from public.uporabniki where id=(select auth.uid()))));
insert into public.prisotnost_signal(kanal) values ('klub');
alter publication supabase_realtime add table public.prisotnost_signal;

create function public.signal_prisotnosti() returns trigger
language plpgsql security definer set search_path='' as $$
declare javno boolean;
begin
 if tg_op='DELETE' then
   delete from public.prisotnost_signal where kanal=old.id::text;
   javno:=old.vidna_prisotnost;
 else
   insert into public.prisotnost_signal(kanal) values(new.id::text)
   on conflict(kanal) do update set verzija=gen_random_uuid();
   javno:=(old.vidna_prisotnost or new.vidna_prisotnost) and exists(
     select from public.prisotnosti where uporabnik_id=new.id and odhod is null);
 end if;
 if javno then update public.prisotnost_signal set verzija=gen_random_uuid() where kanal='klub'; end if;
 return null;
end $$;
revoke all on function public.signal_prisotnosti() from public,anon,authenticated,service_role;
create trigger sprememba_vidnosti after update of vidna_prisotnost,ime or delete on public.uporabniki
 for each row execute function public.signal_prisotnosti();

create function public.oznaci_prisotnost(p_prihod boolean,p_verzija text) returns void
language plpgsql security definer set search_path='' as $$
declare jaz uuid:=auth.uid(); vidno boolean;
begin
 select vidna_prisotnost into strict vidno from public.uporabniki where id=jaz for update;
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
 if vidno then update public.prisotnost_signal set verzija=gen_random_uuid() where kanal='klub'; end if;
end $$;

create function public.pregled_prisotnosti()
returns table(id uuid,ime text,aktiven boolean,vidno boolean,verzija text)
language sql stable security definer set search_path='' as $$
 select u.id,u.ime,p.id is not null,u.vidna_prisotnost,coalesce(s.verzija::text,'')
 from public.uporabniki u
 left join public.prisotnosti p on p.uporabnik_id=u.id and p.odhod is null
 left join public.prisotnost_signal s on s.kanal=u.id::text and u.id=auth.uid()
 where exists(select from public.uporabniki where id=auth.uid())
 and (u.id=auth.uid() or (u.vidna_prisotnost and p.id is not null))
 order by u.ime,u.id;
$$;
revoke all on function public.oznaci_prisotnost(boolean,text),public.pregled_prisotnosti() from public,anon,service_role;
grant execute on function public.oznaci_prisotnost(boolean,text),public.pregled_prisotnosti() to authenticated;
