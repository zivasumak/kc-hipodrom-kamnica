-- Izolirana gruča iz a07_race.cjs. Preveri tudi minute, predogled in signal.
begin;
do $$
declare
 p text:='77000000-0000-0000-0000-00000000000';
 d date:=(now() at time zone 'Europe/Ljubljana')::date+5;
 o bigint; t bigint; s bigint; i bigint; e bigint; v bigint; w bigint;
 h bigint; a bigint; b bigint; signal bigint; j jsonb;
begin
 select id into strict o from public.objekti where oznaka='velika';
 select id into strict h from public.konji where ime='A07z';
 select id into strict a from public.konji where ime='A07';
 select id into strict b from public.konji where ime='A07b';
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',p||1,true);
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_udelezencev)
 values(o,d,auth.uid(),'trening','10:02','10:46',12) returning id into t;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_udelezencev,stevilo_konj)
 values(o,d,auth.uid(),'jahalna_sola','10:46','11:00',8,7) returning id into s;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,clan_id)
 values(o,d,auth.uid(),'trening','11:00','12:00',(p||6)::uuid) returning id into i;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_udelezencev,ekskluzivno)
 values(o,d,auth.uid(),'trening','12:00','13:00',6,true) returning id into e;

 perform set_config('request.jwt.claim.sub',p||5,true);
 select intervali into strict j from public.pregled_zasedenosti_v2(d) where id=o;
 assert j->20->>0='0' and j->23->>0='0' and j->24->>0='1';
 assert j->28->2='["trening"]' and j->28->>0='0';
 select verzija into signal from public.tloris_signal;
 perform public.sola_vpis(t,'prijava',null,null,null,false,'lastni',h);
 assert (select verzija>signal from public.tloris_signal);
 select moja into strict v from public.razpisani_termini() where id=t;
 perform public.sola_vpis(s,'prijava',null,null,null,false);
 perform public.sola_vpis(e,'prijava',null,null,null,false,'klubski');
 select intervali into strict j from public.pregled_zasedenosti_v2(d) where id=o;
 -- Sosednja termina v isti četrtini se ne seštejeta.
 assert j->19->>0='0' and j->20->>0='1' and j->23->>0='1';
 assert j->28->2='["trening"]' and j->28->>0='0';
 perform set_config('request.jwt.claim.sub',p||6,true);
 perform public.sola_vpis(t,'prijava',null,a,b,false,'klubski');
 select moja into strict w from public.razpisani_termini() where id=t;
 select intervali into strict j from public.pregled_zasedenosti_v2(d) where id=o;
 assert j->20->>0='2' and j->23->>0='2';
 perform set_config('request.jwt.claim.sub',p||1,true);
 update public.organizirani_termini set stevilo_udelezencev=20 where id=t;
 perform public.sola_dodeli(w,a,null);
 assert (select intervali=j from public.pregled_zasedenosti_v2(d) where id=o);
 perform public.sola_dodeli(w,b,a);
 assert (select intervali=j from public.pregled_zasedenosti_v2(d,'[]') where id=o);

 perform set_config('request.jwt.claim.sub',p||5,true);
 select verzija into signal from public.tloris_signal;
 perform public.sola_vpis(t,'odjava',v,null,null,false);
 assert (select verzija>signal from public.tloris_signal);
 assert (select intervali->20->>0='1' from public.pregled_zasedenosti_v2(d) where id=o);
 perform set_config('request.jwt.claim.sub',p||6,true);
 perform public.sola_vpis(t,'odjava',w,null,null,false);
 assert (select intervali->20->>0='0' and intervali->23->>0='1' from public.pregled_zasedenosti_v2(d) where id=o);
end $$;
rollback;
