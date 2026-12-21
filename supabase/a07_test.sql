-- Samo v izolirani bazi po a01_objekti.sql.
begin;
insert into auth.users(id) select ('77000000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,6) i;
update public.uporabniki set vloga=(array['trener_instruktor','trener_instruktor','vodja_lastnik','konjar','clan','clan'])[right(id::text,1)::int]
 where id::text like '77000000-%';
insert into public.konji(ime) values('A07'),('A07b');
insert into public.konji(ime,lastnik_id) values('A07z','77000000-0000-0000-0000-000000000005');
-- Pretekli termin za preizkus časovne omejitve.
alter table public.organizirani_termini disable trigger a04_cas;
insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_udelezencev)
 select id,current_date-2,'77000000-0000-0000-0000-000000000001','jahalna_sola','06:00','07:00',true,1 from public.objekti where oznaka='mala';
alter table public.organizirani_termini enable trigger a04_cas;
set local role authenticated;
do $$
declare
 prefix text:='77000000-0000-0000-0000-00000000000';
 d date:=(now() at time zone 'Europe/Ljubljana')::date + 2;
 t bigint; h bigint; p bigint; o bigint; old_id bigint; before_slots jsonb;
begin
 perform set_config('request.jwt.claim.sub',prefix||1,true);
 select id into o from public.objekti where oznaka='mala';
 select id into old_id from public.organizirani_termini where datum=current_date-2;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
 values(o,d,auth.uid(),'jahalna_sola','10:00','11:00',3,1) returning id into t;
 perform set_config('request.jwt.claim.sub',prefix||5,true);
 select intervali into before_slots from public.pregled_zasedenosti_v2(d) where id=o;
 select id into strict h from public.sola_konji() where ime='A07';
 assert not exists(select from public.sola_konji() where ime='A07z');
 begin perform public.sola_vpis(old_id,'prijava',null,null,null,false); assert false; exception when sqlstate 'P0703' then null; end;
 begin perform public.sola_vpis(t,'prijava',null,h,h,false); assert false; exception when sqlstate 'P0705' then null; end;
 begin perform public.sola_vpis(t,'prijava',null,(select id from public.konji where ime='A07z'),null,false); assert false; exception when sqlstate 'P0705' then null; end;
 perform public.sola_vpis(t,'prijava',null,h,null,false);
 select moja into strict p from public.sola_termini() where id=t;
 assert p is not null;
 perform public.sola_vpis(t,'zelje',p,null,h,false);
 assert before_slots->20->>0='0';
 assert (select intervali->20->>0='1' from public.pregled_zasedenosti_v2(d) where id=o);
 begin perform public.sola_vpis(t,'prijava',null,null,null,false); assert false; exception when sqlstate 'P0706' then null; end;
 perform set_config('request.jwt.claim.sub',prefix||6,true);
 assert not exists(select from public.prijave_sole);
 assert not exists(select from public.sola_seznam(d));
 assert (select moja is null and druga is null and prijavljeni=1 from public.sola_termini() where id=t);
 begin perform public.sola_vpis(t,'odjava',p,null,null,true); assert false; exception when sqlstate 'P0708' then null; end;
 begin perform public.sola_vpis(t,'prijava',null,null,null,false); assert false; exception when sqlstate 'P0707' then null; end;
 perform set_config('request.jwt.claim.sub',prefix||2,true);
 assert not exists(select from public.sola_seznam(d));
 assert not exists(select from public.prijave_sole);
 perform set_config('request.jwt.claim.sub',prefix||4,true);
 begin perform public.sola_vpis(t,'prijava',null,null,null,false); assert false; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',prefix||3,true);
 assert (select druga='A07' from public.sola_seznam(d) where termin=t);
 update public.organizirani_termini set stevilo_udelezencev=2 where id=t;
 perform set_config('request.jwt.claim.sub',prefix||6,true);
 perform public.sola_vpis(t,'prijava',null,h,null,false);
 perform set_config('request.jwt.claim.sub',prefix||1,true);
 assert (select count(*)=2 from public.sola_seznam(d));
 begin update public.organizirani_termini set stevilo_udelezencev=1 where id=t; assert false; exception when sqlstate 'P0702' then null; end;
 perform set_config('request.jwt.claim.sub',prefix||5,true);
 perform public.sola_vpis(t,'odjava',p,null,null,false);
 assert (select odjava is not null from public.prijave_sole where id=p);
 perform public.sola_vpis(t,'prijava',null,null,null,false);
 select moja into p from public.sola_termini() where id=t;
 perform set_config('request.jwt.claim.sub',prefix||1,true);
 update public.organizirani_termini set datum=case when (now() at time zone 'Europe/Ljubljana')::time < '18:00' then d-2 else d-1 end,
 zacetek=case when (now() at time zone 'Europe/Ljubljana')::time < '18:00' then time '19:00' else time '06:00' end,konec='20:00' where id=t;
 perform set_config('request.jwt.claim.sub',prefix||5,true);
 begin perform public.sola_vpis(t,'odjava',p,null,null,false); assert false; exception when sqlstate 'P0704' then null; end;
 perform public.sola_vpis(t,'odjava',p,null,null,true);
 assert (select prijavljeni=1 from public.sola_termini() where id=t);
end $$;
rollback;
