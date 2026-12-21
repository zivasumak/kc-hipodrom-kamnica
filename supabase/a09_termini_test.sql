-- Po A07 in A08 v izolirani gruči. Preizkus od razpisa do odgovora na zahtevek.
begin;
do $$
declare
 p text:='77000000-0000-0000-0000-00000000000';
 h bigint; k bigint; q bigint; w bigint; prvotno jsonb; d date:=current_date+4; o bigint; t bigint; j bigint; i bigint; v bigint; z bigint;
 rev uuid; a timestamp:=d+time '16:00'; b timestamp:=d+time '17:00';
begin
 select id into strict o from public.objekti where oznaka='mala';
 -- Simuliraj star razpis brez omejitve, brez sprememb na skupni bazi.
 alter table public.organizirani_termini disable trigger a07_mesta;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj)
 values(o,d,(p||1)::uuid,'trening','08:00','09:00',1) returning id into t;
 alter table public.organizirani_termini enable trigger a07_mesta;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',p||5,true);
 assert (select mesta is null from public.razpisani_termini() where id=t);
 begin perform public.sola_vpis(t,'prijava',null,null,null,false,'klubski'); assert false; exception when sqlstate 'P0703' then null; end;
 perform set_config('request.jwt.claim.sub',p||1,true);
 update public.organizirani_termini set stevilo_udelezencev=2 where id=t;
 perform set_config('request.jwt.claim.sub',p||5,true);
 perform public.sola_vpis(t,'prijava',null,null,null,false,'klubski');
 reset role;
 select id into strict h from public.konji where ime='A07z';
 select id into strict k from public.konji where ime='A07';
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',p||1,true);
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
 values(o,d,auth.uid(),'trening','10:00','11:00',2,1) returning id into t;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
 values(o,d,auth.uid(),'jahalna_sola','11:00','12:00',2,2) returning id into j;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,clan_id)
 values(o,d,auth.uid(),'trening','13:00','14:00',1,(p||5)::uuid) returning id into i;
 begin
   insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj)
   values(o,d,auth.uid(),'trening','15:00','16:00',2);
   assert false;
 exception when sqlstate 'P0701' then null; end;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
 values(o,d,auth.uid(),'trening','10:45','11:30',1,2) returning id into q;
 assert not exists(select from public.razpisani_termini());
 perform set_config('request.jwt.claim.sub',p||5,true);
 assert (select count(*)=2 from public.razpisani_termini() where id in (t,j,i));
 assert not exists(select from public.razpisani_termini() where id=i);
 begin perform public.sola_vpis(i,'prijava',null,null,null,false); assert false; exception when sqlstate 'P0703' then null; end;
 begin perform public.sola_vpis(t,'prijava',null,null,null,false); assert false; exception when sqlstate 'P0907' then null; end;
 begin perform public.sola_vpis(t,'prijava',null,null,null,false,'lastni',k); assert false; exception when sqlstate 'P0907' then null; end;
 perform public.sola_vpis(t,'prijava',null,null,null,false,'lastni',h);
 select moja into strict v from public.razpisani_termini() where id=t and lastni and dodeljen=h;
 begin perform public.sola_vpis(q,'prijava',null,null,null,false,'lastni',h); assert false; exception when exclusion_violation then null; end;
 perform set_config('request.jwt.claim.sub',p||1,true);
 begin perform public.sola_dodeli(v,k,h); assert false; exception when insufficient_privilege then null; end;
 assert (select lastni and konj='A07z' from public.sola_seznam(d) where vpis=v);
 perform set_config('request.jwt.claim.sub',p||5,true);
 perform public.sola_vpis(t,'odjava',v,null,null,false);
 perform public.sola_vpis(q,'prijava',null,null,null,false,'lastni',h);
 perform public.sola_vpis(q,'odjava',(select moja from public.razpisani_termini() where id=q),null,null,false);
 perform public.sola_vpis(t,'prijava',null,null,null,false,'klubski');
 perform public.sola_vpis(t,'zelje',(select moja from public.razpisani_termini() where id=t),k,null,false);
 assert (select prva=k and dodeljen is null from public.razpisani_termini() where id=t);
 perform public.sola_vpis(j,'prijava',null,null,null,false);
 assert (select count(*)=2 from public.razpisani_termini() where moja is not null and id in(t,j));
 select moja into strict v from public.razpisani_termini() where id=t;
 perform set_config('request.jwt.claim.sub',p||1,true);
 select intervali into strict prvotno from public.pregled_zasedenosti_v2(d) where id=o;
 perform public.sola_dodeli(v,k,null);
 perform public.sola_dodeli((select vpis from public.sola_seznam(d) where termin=j),k,null);
 perform set_config('request.jwt.claim.sub',p||6,true);
 begin perform public.sola_vpis(q,'prijava',null,null,null,false,'lastni',h); assert false; exception when sqlstate 'P0907' then null; end;
 perform public.sola_vpis(q,'prijava',null,null,null,false,'klubski');
 select moja into strict w from public.razpisani_termini() where id=q;
 perform set_config('request.jwt.claim.sub',p||1,true);
 begin perform public.sola_dodeli(w,k,null); assert false; exception when exclusion_violation then null; end;
 assert (select intervali->20=prvotno->20 and intervali->23->>0='2' from public.pregled_zasedenosti_v2(d) where id=o);
 begin update public.organizirani_termini set clan_id=(p||6)::uuid where id=t; assert false; exception when sqlstate 'P0702' then null; end;
 perform set_config('request.jwt.claim.sub',p||6,true);
 assert not exists(select from public.a09_urnik() where termin=i);
 begin perform public.sola_vpis(t,'prijava',null,null,null,false,'klubski'); assert false; exception when sqlstate 'P0707' then null; end;
 perform set_config('request.jwt.claim.sub',p||5,true);
 perform public.sola_vpis(t,'odjava',v,null,null,false);
 assert (select moja is null from public.razpisani_termini() where id=t);
 select u.rev into strict rev from public.a09_urnik() u where termin=i and lahko;
 perform public.a09_predlagaj(i,rev,array[a],'',true);
 assert not exists(select from public.pregled_prestavitev where termin=i);
 perform public.a09_predlagaj(i,rev,array[a,b],'Preizkus');
 perform set_config('request.jwt.claim.sub',p||1,true);
 select id into strict z from public.pregled_prestavitev where termin=i and stanje='čaka';
 perform public.a09_odgovor(z,'potrdi',b);
 assert (select zacetek=b from public.a09_urnik() where termin=i);
 assert (select konj_id is null and clan_id=(p||5)::uuid from public.organizirani_termini where id=i);
end $$;
rollback;
