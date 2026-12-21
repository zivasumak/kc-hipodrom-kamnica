-- Nadaljevanje izoliranega preizkusa a07_race.cjs po tekmi za zadnje mesto.
begin;
do $$
declare
 prefix text:='77000000-0000-0000-0000-00000000000';
 d date:=current_date+3;
 t bigint; t2 bigint; p bigint; q bigint; r bigint; o bigint;
 h bigint; b bigint; zasebni bigint; prej jsonb;
begin
 select id,termin_id into strict p,t from public.prijave_sole where odjava is null;
 select objekt_id into o from public.organizirani_termini where id=t;
 update public.organizirani_termini set stevilo_udelezencev=2 where id=t;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_udelezencev)
 select id,d,(prefix||2)::uuid,'jahalna_sola','07:00','08:00',true,1 from public.objekti where oznaka='velika' returning id into t2;
 select id into strict zasebni from public.konji where ime='A07z';
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',prefix||6,true);
 perform public.sola_vpis(t,'prijava',null,null,null,false);
 perform public.sola_vpis(t2,'prijava',null,null,null,false);
 select moja into q from public.sola_termini() where id=t;
 select moja into r from public.sola_termini() where id=t2;
 select id into strict h from public.sola_konji() where ime='A07';
 select id into strict b from public.sola_konji() where ime='A07b';
 select intervali into strict prej from public.pregled_zasedenosti_v2(d) where id=o;
 begin perform public.sola_dodeli(q,h,null); assert false; exception when insufficient_privilege then null; end;
 begin update public.prijave_sole set dodeljen=h where id=q; assert false; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',prefix||2,true);
 begin perform public.sola_dodeli(q,h,null); assert false; exception when insufficient_privilege then null; end;
 perform public.sola_dodeli(r,h,null);
 perform set_config('request.jwt.claim.sub',prefix||1,true);
 begin perform public.sola_dodeli(p,zasebni,null); assert false; exception when sqlstate 'P0801' then null; end;
 perform public.sola_dodeli(p,h,null);
 assert (select h=any(zasedeni) from public.sola_seznam(d) where vpis=q);
 begin perform public.sola_dodeli(q,h,null); assert false; exception when exclusion_violation then null; end;
 perform set_config('request.jwt.claim.sub',prefix||3,true);
 begin update public.organizirani_termini set zacetek='06:30' where id=t2; assert false; exception when exclusion_violation then null; end;
 perform public.sola_dodeli(p,b,h);
 perform public.sola_dodeli(p,null,b);
 update public.organizirani_termini set zacetek='06:30' where id=t2;
 begin perform public.sola_dodeli(q,h,null); assert false; exception when exclusion_violation then null; end;
 perform public.sola_dodeli(q,b,null);
 perform set_config('request.jwt.claim.sub',prefix||6,true);
 assert not exists(select from public.prijave_sole where id=p);
 perform public.sola_vpis(t,'zelje',q,h,null,false);
 assert (select dodeljen=b and zelja1='A07' and konj='A07b' from public.sola_termini() where id=t);
 assert (select intervali=prej from public.pregled_zasedenosti_v2(d) where id=o);
 perform public.sola_vpis(t,'odjava',q,null,null,false);
 assert (select dodeljen is null from public.prijave_sole where id=q);
 perform set_config('request.jwt.claim.sub',prefix||3,true);
 begin perform public.sola_dodeli(q,b,null); assert false; exception when sqlstate 'P0708' then null; end;
 perform public.sola_dodeli(p,b,null);
 perform public.sola_dodeli(p,null,b);
 perform public.sola_dodeli(r,null,h);
end $$;
commit;

-- Simuliraj potek časa samo v lokalni transakciji.
begin;
alter table public.organizirani_termini disable trigger a04_cas;
update public.organizirani_termini set datum=current_date-2;
do $$
declare p bigint; h bigint;
begin
 perform set_config('request.jwt.claim.sub','77000000-0000-0000-0000-000000000003',true);
 select id into strict h from public.sola_konji() where ime='A07';
 select id into p from public.prijave_sole where odjava is null limit 1;
 begin perform public.sola_dodeli(p,h,null); assert false; exception when sqlstate 'P0703' then null; end;
end $$;
rollback;
