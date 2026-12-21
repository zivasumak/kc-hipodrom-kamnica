-- Po migracijah in a01_objekti.sql v izolirani testni bazi.
begin;
insert into auth.users(id) select ('44000000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,5) i;
update public.uporabniki set vloga=(array['trener_instruktor','trener_instruktor','vodja_lastnik','konjar','clan'])[right(id::text,1)::int]
 where id::text like '44000000-%';
set local role authenticated;
do $$
declare
 a uuid:='44000000-0000-0000-0000-000000000001';
 b uuid:='44000000-0000-0000-0000-000000000002';
 vodja uuid:='44000000-0000-0000-0000-000000000003';
 d date:=(now() at time zone 'Europe/Ljubljana')::date + 1;
 o bigint;
 t bigint;
 s bigint;
 v bigint;
begin
 -- Napoved člana ni rezervacija, tudi če se začne pred terminom.
 perform set_config('request.jwt.claim.sub','44000000-0000-0000-0000-000000000005',true);
 select id into strict o from public.objekti where oznaka='velika';
 insert into public.konji(ime,lastnik_id) values('A04',auth.uid());
 -- Član še vedno sme napovedati uporabo sprehajalke.
 perform public.shrani_obisk(d,jsonb_build_object('arrival','10:00','departure','12:00',
   'uses',jsonb_build_array(jsonb_build_object('place',(select id from public.objekti where oznaka='sprehajalka'),
   'a','10:00','b','10:30','horses',array[(select id from public.konji where ime='A04')]))));
 perform public.shrani_obisk(d,jsonb_build_object('arrival','10:00','departure','12:00',
   'uses',jsonb_build_array(jsonb_build_object('place',o,'a','10:55','b','11:30',
   'horses',array[(select id from public.konji where ime='A04')]))));
 perform set_config('request.jwt.claim.sub',a::text,true);
 select verzija into v from public.tloris_signal;
 begin
   insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
   values(o,d-2,a,'trening','05:00','06:00',1,4);
   assert false;
 exception when sqlstate 'P0401' then null; end;
 if (clock_timestamp() at time zone 'Europe/Ljubljana')::time > '05:00' then
   begin
     insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
     values(o,d-1,a,'jahalna_sola','05:00','05:01',1,4);
     assert false;
   exception when sqlstate 'P0401' then null; end;
 end if;
 assert (select count(*)=1 from public.trenerji_terminov());
 begin
   insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_udelezencev)
   values((select id from public.objekti where oznaka='i1'),d,a,'trening','10:00','11:00',true,4);
   assert false;
 exception when check_violation then null; end;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
 values(o,d,a,'trening','10:00','11:00',6,4) returning id into t;
 begin
   update public.organizirani_termini set trener_id=b where id=t;
   assert false;
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',b::text,true);
 update public.organizirani_termini set stevilo_konj=1 where id=t;
 assert not found;
 delete from public.organizirani_termini where id=t;
 assert not found;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
 values(o,d,b,'jahalna_sola','10:01','10:02',4,4) returning id into s;
 assert (select intervali->20->>0='0' from public.pregled_zasedenosti_v2(d) where id=o);
 begin
   update public.organizirani_termini set ekskluzivno=true where id=s;
   assert false;
 exception when exclusion_violation then null; end;
 update public.organizirani_termini set ekskluzivno=true,stevilo_konj=null,zacetek='11:00',konec='12:00' where id=s;
 assert (select intervali->24->2='["jahalna_sola"]' from public.pregled_zasedenosti_v2(d) where id=o);
 assert (select intervali->23->>0='1' from public.pregled_zasedenosti_v2(d) where id=o);
 perform set_config('request.jwt.claim.sub',a::text,true);
 begin
   update public.organizirani_termini set konec='11:01' where id=t;
   assert false;
 exception when exclusion_violation then null; end;
 for i in 4..5 loop
   perform set_config('request.jwt.claim.sub','44000000-0000-0000-0000-00000000000'||i,true);
   assert (select count(*)=1 and bool_and(vrsta='jahalna_sola' and zacetek='11:00' and konec='12:00' and objekt_id=o) from public.rezervacije_objektov(d));
   assert not exists(select from public.rezervacije_objektov(d+8));
   assert (select intervali->20->>0='1' from public.pregled_zasedenosti_v2(d,
     jsonb_build_array(jsonb_build_object('place',o,'a','10:00','b','10:03','horses',array[1]))) where id=o);
   assert not exists(select from public.trenerji_terminov());
   assert not exists(select from public.organizirani_termini);
   begin
     insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
     values(o,d,a,'trening','15:00','16:00',2,4);
     assert false;
   exception when insufficient_privilege then null; end;
 end loop;
 perform set_config('request.jwt.claim.sub',vodja::text,true);
 assert (select count(*)=2 from public.trenerji_terminov());
 update public.organizirani_termini set trener_id=b where id=t;
 assert found;
 begin
   update public.organizirani_termini set datum=d-2 where id=t;
   assert false;
 exception when sqlstate 'P0401' then null; end;
 update public.organizirani_termini set zacetek='05:00' where id=t;
 assert found;
 begin
   update public.organizirani_termini set objekt_id=(select id from public.objekti where oznaka='sprehajalka') where id=t;
   assert false;
 exception when check_violation then null; end;
 update public.organizirani_termini set objekt_id=(select id from public.objekti where oznaka='mala') where id=t;
 update public.organizirani_termini set objekt_id=(select id from public.objekti where oznaka='lonza') where id=t;
 begin
   update public.organizirani_termini set trener_id=vodja where id=t;
   assert false;
 exception when check_violation then null; end;
 begin
   update public.organizirani_termini set zacetek='04:59' where id=t;
   assert false;
 exception when check_violation then null; end;
 delete from public.organizirani_termini where id in (t,s);
 assert (select intervali->20->>0='0' and intervali->24->2='[]' from public.pregled_zasedenosti_v2(d) where id=o);
 assert (select verzija>v from public.tloris_signal);
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_udelezencev)
 values(o,d,b,'trening','23:59','24:00',true,4) returning id into s;
 perform set_config('request.jwt.claim.sub',b::text,true);
 delete from public.organizirani_termini where id=s;
 assert found;
end $$;
rollback;
