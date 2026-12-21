-- Izolirana baza po migracijah in a01_objekti.sql.
begin;
insert into auth.users(id) select ('55000000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,4) i;
update public.uporabniki set vloga=(array['clan','trener_instruktor','konjar','vodja_lastnik'])[right(id::text,1)::int]
 where id::text like '55000000-%';
insert into public.objekti(ime,vrsta,kapaciteta) values ('Test','drugo',1);
set local role authenticated;
do $$
declare
 o bigint;
 v bigint;
 d date:=(now() at time zone 'Europe/Ljubljana')::date + 1;
 g jsonb;
begin
 for i in 1..4 loop
   perform set_config('request.jwt.claim.sub','55000000-0000-0000-0000-00000000000'||i,true);
   select id,geometrija into strict o,g from public.objekti where oznaka='velika';
   assert exists(select from public.objekti where vrsta='boks');
   if i=1 then
     insert into public.konji(ime,lastnik_id) values('A05',auth.uid());
     perform public.shrani_obisk(d,jsonb_build_object('arrival','10:00','departure','11:00',
       'uses',jsonb_build_array(jsonb_build_object('place',o,'a','10:00','b','10:30',
       'horses',array[(select id from public.konji where ime='A05')]))));
   elsif i=2 then
     insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
      values(o,d,auth.uid(),'trening','10:00','11:00',3,3);
     insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_udelezencev)
      values(o,d,auth.uid(),'jahalna_sola','11:00','12:00',true,4);
   end if;
   if i<4 then
     update public.objekti set ime='Ni dovoljeno',kapaciteta=2 where id=o;
     assert not found;
   end if;
 end loop;
 assert not has_table_privilege('authenticated','public.objekti','INSERT,DELETE');
 assert not has_column_privilege('authenticated','public.objekti','geometrija','UPDATE');
 assert not has_column_privilege('authenticated','public.objekti','vrsta','UPDATE');
 update public.objekti set ime='Ne' where vrsta='boks';
 assert not found;
 begin
   update public.objekti set kapaciteta=2 where ime='Test';
   assert false;
 exception when check_violation then null; end;
 begin
   update public.objekti set ime='  ' where id=o;
   assert false;
 exception when check_violation then null; end;
 begin
   update public.objekti set kapaciteta=0 where id=o;
   assert false;
 exception when check_violation then null; end;
 begin
   update public.objekti set ime='Mala maneža' where id=o;
   assert false;
 exception when unique_violation then null; end;
 assert exists(select from pg_publication_tables where pubname='supabase_realtime' and tablename='tloris_signal');
 assert public.vrh_objekta(o)=1;
 perform set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000001',true);
 perform public.sola_vpis((select id from public.razpisani_termini() where vrsta='trening' limit 1),'prijava',null,null,null,false,'klubski');
 perform set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000004',true);
 assert public.vrh_objekta(o)=2;
 select verzija into v from public.tloris_signal;
 update public.objekti set ime='Nova maneža' where id=o;
 assert (select verzija>v from public.tloris_signal);
 assert (select ime='Nova maneža' from public.rezervacije_objektov(d) where objekt_id=o);
 select verzija into v from public.tloris_signal;
 update public.objekti set kapaciteta=2 where id=o;
 assert found;
 assert (select verzija>v from public.tloris_signal);
 assert (select ime='Nova maneža' and geometrija=g and kapaciteta=2
    and intervali->20->>0='2' and intervali->24->2='["jahalna_sola"]'
    from public.pregled_zasedenosti_v2(d) where id=o);
 perform set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000001',true);
 assert (select count(*)=1 from public.napovedi_uporabe);
 assert (select kapaciteta=2 and ime='Nova maneža' from public.pregled_zasedenosti_v2(d,'[]') where id=o);
end $$;
rollback;
