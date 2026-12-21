-- Izolirana baza iz a07_race.cjs, po sočasnih dodelitvah A08.
begin;
do $$
declare
 p text:='77000000-0000-0000-0000-00000000000';
 d date:=current_date+3; t public.organizirani_termini; z bigint; o bigint; n bigint;
 a timestamp:=d+time '12:00'; b timestamp:=(d+1)+time '13:00'; prej jsonb;
begin
 assert public.a09_pravocasno('2027-03-28 05:00','2027-03-28 01:00+00');
 assert not public.a09_pravocasno('2027-03-28 05:00','2027-03-28 01:00:01+00');
 assert not public.a09_pravocasno('2027-12-01 10:00','2027-12-01 07:01+00');
 -- A08 blokira tudi drug objekt z drugim trenerjem in članom.
 begin
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_konj,clan_id,konj_id)
 select obj.id,s.datum,(p||case when s.trener_id=(p||1)::uuid then 2 else 1 end)::uuid,
 'trening',s.zacetek,s.konec,false,1,(p||case when x.clan_id=(p||5)::uuid then 6 else 5 end)::uuid,x.dodeljen
 from public.prijave_sole x join public.organizirani_termini s on s.id=x.termin_id
 join public.objekti obj on obj.oznaka='lonza' where x.dodeljen is not null limit 1;
 assert false;
 exception when sqlstate 'P0903' then null;
 end;
 select id into o from public.objekti where oznaka='mala';
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_konj,stevilo_udelezencev)
 values(o,d,(p||1)::uuid,'trening','09:00','10:00',false,1,1) returning * into t;
 update public.organizirani_termini set zacetek='10:00',konec='11:00',clan_id=(p||5)::uuid,
 konj_id=(select id from public.konji where ime='A07') where id=t.id returning * into t;
 insert into public.dnevni_nacrti(uporabnik_id,datum,predvideni_prihod,predvideni_odhod)
 values(t.clan_id,d,'10:00','11:00') returning id into n;
 insert into public.napovedi_uporabe(dnevni_nacrt_id,objekt_id,zacetek,konec,stevilo_konj,termin_id,konj_id)
 values(n,o,'10:10','10:50',1,t.id,t.konj_id);
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',p||6,true);
 begin perform public.a09_predlagaj(t.id,t.revizija,array[a],''); assert false; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',p||5,true);
 select intervali into strict prej from public.pregled_zasedenosti_v2(d) where id=o;
 begin perform public.a09_predlagaj(t.id,t.revizija,array[d+time '05:45'],''); assert false; exception when sqlstate 'P0903' then null; end;
 begin perform public.a09_predlagaj(t.id,t.revizija,array[a,a],''); assert false; exception when sqlstate 'P0901' then null; end;
 perform public.a09_predlagaj(t.id,t.revizija,array[a,b],'razlog');
 select id into strict z from public.prestavitve where termin=t.id;
 begin perform public.a09_predlagaj(t.id,t.revizija,array[b],''); assert false; exception when unique_violation then null; end;
 begin perform public.a09_odgovor(z,'potrdi',a); assert false; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',p||6,true);
 assert not exists(select from public.prestavitve where id=z);
 perform set_config('request.jwt.claim.sub',p||1,true);
 perform public.a09_odgovor(z,'zavrni');
 assert (select stanje='zavrnjen' from public.prestavitve where id=z);
 perform public.a09_predlagaj(t.id,t.revizija,array[b],'');
 perform public.a09_odgovor((select max(id) from public.prestavitve),'umik');
 assert exists(select from public.prestavitve where stanje='umaknjen');
 perform set_config('request.jwt.claim.sub',p||3,true);
 perform public.a09_predlagaj(t.id,t.revizija,array[a,b],'');
 select max(id) into z from public.prestavitve;
 perform set_config('request.jwt.claim.sub',p||1,true);
 perform public.a09_odgovor(z,'potrdi',a);
 perform set_config('request.jwt.claim.sub',p||5,true);
 perform public.a09_odgovor(z,'potrdi',b);
 assert (select zacetek=t.datum+t.zacetek from public.a09_urnik() where termin=t.id);
 assert (select intervali=prej from public.pregled_zasedenosti_v2(d) where id=o);
 perform set_config('request.jwt.claim.sub',p||1,true);
 -- Med glasovanjem je objekt zasedel drug trener šele v zadnjih petih minutah.
 reset role;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_udelezencev)
 values(o,d+1,(p||2)::uuid,'trening','13:55','14:15',true,1);
 set local role authenticated;
 begin perform public.a09_odgovor(z,'potrdi',b); assert false; exception when sqlstate 'P0903' then null; end;
 assert (select stanje='čaka' and izbira_trenerja=a from public.prestavitve where id=z);
 reset role;
 delete from public.organizirani_termini where datum=d+1 and zacetek='13:55';
 set local role authenticated;
 perform public.a09_odgovor(z,'potrdi',b);
 assert (select stanje='potrjen' from public.prestavitve where id=z);
 assert (select intervali<>prej from public.pregled_zasedenosti_v2(d) where id=o);
 reset role;
 assert (select datum=d+1 and zacetek='13:00' and konec='14:00' from public.organizirani_termini where id=t.id);
 assert (select datum=d+1 and zacetek='13:10' and konec='13:50' from public.napovedi_uporabe x
 join public.dnevni_nacrti y on y.id=x.dnevni_nacrt_id where x.termin_id=t.id);
 select * into t from public.organizirani_termini where id=t.id;
 set local role authenticated;
 perform public.a09_predlagaj(t.id,t.revizija,array[a],'');
 select max(id) into z from public.prestavitve;
 reset role;
 update public.prestavitve set zacetek=localtimestamp-interval '2 days' where id=z;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',p||5,true);
 assert (select stanje='potekel' from public.pregled_prestavitev where id=z);
 begin perform public.a09_odgovor(z,'potrdi',a); assert false; exception when sqlstate 'P0905' then null; end;
 reset role;
 delete from public.organizirani_termini where id=t.id;
 assert (select stanje='potekel' from public.prestavitve where id=z);
end $$;
rollback;
