-- Samo v prazni testni bazi po migracijah in a01_objekti.sql.
begin;
insert into auth.users(id) values ('11000000-0000-0000-0000-000000000001'),('11000000-0000-0000-0000-000000000002');
insert into public.konji(ime,lastnik_id) select x,id from public.uporabniki cross join unnest(array['A','B']) x;
set local role authenticated;
set local request.jwt.claim.sub='11000000-0000-0000-0000-000000000001';
do $$
declare
 d date := (now() at time zone 'Europe/Ljubljana')::date;
 h bigint[] := array(select id from public.konji order by id);
 p bigint := (select id from public.objekti where oznaka='lonza');
 q bigint := (select id from public.objekti where oznaka='velika');
 v bigint := (select verzija from public.tloris_signal);
 u jsonb := jsonb_build_array(jsonb_build_object('place',p,'a','10:01','b','10:03','horses',h),
 jsonb_build_object('place',q,'a','10:03','b','10:10','horses',h));
 plan jsonb := jsonb_build_object('arrival','10:00','departure','11:00','uses',u);
begin
 assert cardinality(h)=2;
 perform public.shrani_obisk(d,plan);
 assert (select intervali->20->>0='2' from public.pregled_zasedenosti_v2(d) where id=p);
 assert (select intervali->20->>0='2' from public.pregled_zasedenosti_v2(d,u) where id=p);
 assert (select verzija>v from public.tloris_signal);
 begin
   perform public.shrani_obisk(d,jsonb_set(plan,'{uses,1,a}','"10:02"'));
   assert false;
 exception when raise_exception then null; end;
 assert (select count(*)=4 from public.napovedi_uporabe);
 perform public.shrani_obisk(d,plan #- '{uses,0}');
 assert (select intervali->20->>0='0' from public.pregled_zasedenosti_v2(d) where id=p);
 perform set_config('request.jwt.claim.sub','11000000-0000-0000-0000-000000000002',true);
 assert not exists(select from public.dnevni_nacrti);
 assert not exists(select from public.napovedi_uporabe);
 begin
   perform public.shrani_obisk(d,plan);
   assert false;
 exception when raise_exception then null; end;
 perform set_config('request.jwt.claim.sub','11000000-0000-0000-0000-000000000001',true);
 perform public.shrani_obisk(d,'false');
 assert not exists(select from public.napovedi_uporabe);
 assert (select intervali->20->>0='0' from public.pregled_zasedenosti_v2(d) where id=q);
end $$;
rollback;
