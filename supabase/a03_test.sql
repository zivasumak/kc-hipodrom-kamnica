-- Izolirana testna baza po migracijah. Brez sprememb v skupnem projektu.
begin;
insert into auth.users(id) select ('33000000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,4) i;
update public.uporabniki set vloga=(array['clan','trener_instruktor','konjar','vodja_lastnik'])[right(id::text,1)::int]
 where id::text like '33000000-%';
set local role authenticated;
do $$
declare
 jaz uuid;
 drug uuid;
 v text;
 signal uuid;
 tloris bigint;
begin
 assert not has_function_privilege('anon','public.pregled_prisotnosti_v2()','EXECUTE');
 assert not has_table_privilege('authenticated','public.prisotnosti','INSERT,UPDATE,DELETE');
 for i in 1..4 loop
   jaz:=('33000000-0000-0000-0000-00000000000'||i)::uuid;
   drug:=('33000000-0000-0000-0000-00000000000'||(i%4+1))::uuid;
   perform set_config('request.jwt.claim.sub',jaz::text,true);
   select verzija into signal from public.prisotnost_signal where kanal='klub';
   select verzija into tloris from public.tloris_signal;
   select verzija into strict v from public.pregled_prisotnosti_v2() where id=jaz;
   perform public.oznaci_prisotnost(true,v);
   assert (select aktiven and skupaj=1 and vidno=(i>=3) from public.pregled_prisotnosti_v2() where id=jaz);
   assert signal<>(select verzija from public.prisotnost_signal where kanal='klub');
   begin
     perform public.oznaci_prisotnost(true,v);
     assert false;
   exception when raise_exception then null; end;
   select verzija into strict v from public.pregled_prisotnosti_v2() where id=jaz;
   perform public.oznaci_prisotnost(true,v);
   assert (select count(*)=1 from public.prisotnosti where odhod is null);
   perform set_config('request.jwt.claim.sub',drug::text,true);
   assert (select skupaj=1 from public.pregled_prisotnosti_v2() where id=drug);
   assert (exists(select from public.pregled_prisotnosti_v2() where id=jaz))=(i>=3);
   assert not exists(select from public.prisotnost_signal where kanal=jaz::text);
   update public.uporabniki set vidna_prisotnost=true where id=jaz;
   assert not found;
   perform set_config('request.jwt.claim.sub',jaz::text,true);
   select verzija into signal from public.prisotnost_signal where kanal='klub';
   update public.uporabniki set vidna_prisotnost=true where id=jaz;
   perform set_config('request.jwt.claim.sub',drug::text,true);
   assert signal<>(select verzija from public.prisotnost_signal where kanal='klub');
   assert (select aktiven and skupaj=1 and verzija='' from public.pregled_prisotnosti_v2() where id=jaz);
   assert not exists(select from public.prisotnosti where uporabnik_id=jaz);
   perform set_config('request.jwt.claim.sub',jaz::text,true);
   begin
     update public.uporabniki set vidna_prisotnost=false where id=jaz;
     assert i<3;
   exception when check_violation then assert i>=3; end;
   perform set_config('request.jwt.claim.sub',drug::text,true);
   assert (select skupaj=1 from public.pregled_prisotnosti_v2() where id=drug);
   assert (exists(select from public.pregled_prisotnosti_v2() where id=jaz))=(i>=3);
   perform set_config('request.jwt.claim.sub',jaz::text,true);
   foreach v in array array['odhod','prihod','odhod'] loop
     perform public.oznaci_prisotnost(v='prihod',(select verzija from public.pregled_prisotnosti_v2() where id=jaz));
   end loop;
   assert (select count(*)=2 and bool_and(odhod is not null and odhod>=prihod) from public.prisotnosti);
   assert (select skupaj=0 from public.pregled_prisotnosti_v2() where id=jaz);
   assert not exists(select from public.dnevni_nacrti);
   assert tloris=(select verzija from public.tloris_signal);
 end loop;
 signal:=(select verzija from public.prisotnost_signal where kanal='klub');
 for i in 1..4 loop
   jaz:=('33000000-0000-0000-0000-00000000000'||i)::uuid;
   perform set_config('request.jwt.claim.sub',jaz::text,true);
   perform public.oznaci_prisotnost(true,(select verzija from public.pregled_prisotnosti_v2() where id=jaz));
 end loop;
 assert (select count(*)=2 and min(skupaj)=4 and max(skupaj)=4 from public.pregled_prisotnosti_v2());
 assert signal<>(select verzija from public.prisotnost_signal where kanal='klub');
end $$;
rollback;
