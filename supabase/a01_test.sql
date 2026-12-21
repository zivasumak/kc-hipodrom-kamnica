-- Samo izolirano testno okolje, po vnosu objektov. ROLLBACK odstrani le
-- spremembe tega preizkusa. Potrebujemo člana in trenerja brez konfliktov.
begin;
do $$
declare
 d date := (now() at time zone 'Europe/Ljubljana')::date + 1;
 u uuid; tr uuid; o bigint; p bigint; t bigint; j jsonb; v bigint; pokus record; drug bigint; drug_dan bigint; eks bigint;
begin
 select id into strict u from public.uporabniki where vloga='clan' order by id limit 1;
 select id into strict tr from public.uporabniki where vloga='trener_instruktor' order by id limit 1;
 select id into strict o from public.objekti where oznaka='velika';
 select verzija into v from public.tloris_signal;
 insert into public.dnevni_nacrti(uporabnik_id,datum,predvideni_prihod,predvideni_odhod)
 values(u,d,'04:30','24:00') returning id into p;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
 values(o,d,tr,'trening','11:00','11:30',3,3) returning id into t;
 insert into public.napovedi_uporabe(dnevni_nacrt_id,objekt_id,zacetek,konec,stevilo_konj,termin_id)
 values(p,o,'04:45','05:00',4,null),(p,o,'10:00','10:05',3,null),
 (p,o,'10:05','10:15',2,null),(p,o,'10:15','10:35',5,null),
 (p,o,'10:29','10:31',3,null),(p,o,'10:30','10:31',2,null),
 (p,o,'10:59','11:00',2,null),(p,o,'11:00','11:10',2,t),(p,o,'11:02','11:06',1,null),
 (p,o,'23:59','24:00',1,null);
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_udelezencev)
 values(o,d,tr,'trening','12:00','12:10',true,4),
 (o,d,tr,'jahalna_sola','12:15','13:00',true,4),
 (o,d+1,tr,'trening','05:00','05:10',true,4);
 select id into strict drug from public.objekti where oznaka='mala';
 select id into strict eks from public.organizirani_termini where datum=d and zacetek='12:00' and objekt_id=o;
 insert into public.dnevni_nacrti(uporabnik_id,datum,predvideni_prihod,predvideni_odhod)
 values(tr,d+1,'05:00','13:00') returning id into drug_dan;
 for pokus in select * from (values
 (p,drug,'11:00','11:10',1,t),
 (drug_dan,o,'11:00','11:10',1,t),
 (p,o,'10:59','11:10',1,t),
 (p,o,'11:10','11:31',1,t),
 (p,o,'11:30','11:35',1,t),
 (p,o,'11:00','11:10',2,t),
 (p,o,'12:00','12:05',1,eks),
 (p,o,'11:00','11:10',1,-1)
 ) as primer(nacrt,objekt,a,b,k,termin) loop
   begin
     insert into public.napovedi_uporabe(dnevni_nacrt_id,objekt_id,zacetek,konec,stevilo_konj,termin_id)
     values(pokus.nacrt,pokus.objekt,pokus.a::time,pokus.b::time,pokus.k,pokus.termin);
     raise exception 'Sprejeta neveljavna povezava %',pokus;
   exception when check_violation then null; end;
 end loop;
 -- Natančno do števila konj skupine je dovoljeno.
 insert into public.napovedi_uporabe(dnevni_nacrt_id,objekt_id,zacetek,konec,termin_id)
 values(p,o,'11:00','11:10',t);
 begin
   update public.organizirani_termini set stevilo_konj=1 where id=t;
   raise exception 'Nedovoljeno zmanjšanje termina';
 exception when check_violation then null; end;
 begin
   update public.dnevni_nacrti set datum=d+3 where id=p;
   raise exception 'Nedovoljen premik načrta';
 exception when check_violation then null; end;
 perform set_config('request.jwt.claim.sub',u::text,true);
 set local role authenticated;
 begin
   update public.napovedi_uporabe set termin_id=t where dnevni_nacrt_id=p and zacetek='11:02';
   raise exception 'Član sme povezati lastno napoved';
 exception when insufficient_privilege then null; end;
 begin
   insert into public.napovedi_uporabe(dnevni_nacrt_id,objekt_id,zacetek,konec,termin_id)
   values(p,o,'11:00','11:10',t);
   raise exception 'Član sme ustvariti povezavo';
 exception when insufficient_privilege then null; end;
 begin
   update public.napovedi_uporabe set stevilo_konj=8 where termin_id=t;
   raise exception 'Član lahko spremeni potrjeno napoved';
 exception when insufficient_privilege then null; end;
 reset role;
 select intervali into strict j from public.pregled_zasedenosti_v2(d) where id=o;
 if jsonb_array_length(j)<>76 or
 (select jsonb_agg(j->i->0) from unnest(array[0,20,21,22,23,24,25,75]) i)
 is distinct from '[0,3,8,10,2,1,0,1]'::jsonb
 or j->28->2 is distinct from '["trening"]'::jsonb
 or j->29->2 is distinct from '["jahalna_sola"]'::jsonb
 or j->24 is distinct from '[1,["trening"],[]]'::jsonb
 or (select intervali->0->2 from public.pregled_zasedenosti_v2(d+1) where id=o)
 is distinct from '["trening"]'::jsonb
 or exists(select from public.pregled_zasedenosti_v2(d+8))
 or (select verzija from public.tloris_signal)<=v then
 raise exception 'Nepravilen pregled %',j;
 end if;
end $$;

-- Preverimo dejanski SELECT z RLS pod vsako prijavljeno vlogo.
do $$
declare profil record; n int:=0; d date:=(now() at time zone 'Europe/Ljubljana')::date + 1;
begin
 for profil in select distinct on (vloga) id,vloga from public.uporabniki order by vloga,id loop
  n:=n+1;
  perform set_config('request.jwt.claim.sub',profil.id::text,true);
  set local role authenticated;
  if not exists(select from public.pregled_zasedenosti_v2(d) where ime='Velika maneža' and intervali->22->>0='10')
  or (select count(*) from public.pregled_zasedenosti(d) where objekt_id=(select id from public.objekti where oznaka='velika'))<>48
  or exists(select from public.pregled_zasedenosti_v2(d) r where
     to_jsonb(r) - array['id','ime','vrsta','kapaciteta','pozicija_x','pozicija_y','geometrija','intervali'] <> '{}'::jsonb)
  or (profil.vloga<>'vodja_lastnik' and exists(select from public.organizirani_termini where trener_id<>auth.uid()))
  or has_column_privilege('authenticated','public.napovedi_uporabe','termin_id','UPDATE')
  or has_column_privilege('authenticated','public.napovedi_uporabe','termin_id','INSERT')
  or exists(select from public.dnevni_nacrti where uporabnik_id<>auth.uid())
  or (profil.vloga<>'clan' and exists(select from public.napovedi_uporabe))
  or exists(select from public.pregled_zasedenosti_v2(d) where vrsta='boks' and intervali<>'[]')
  or not exists(select from public.tloris_signal)
  or has_table_privilege('authenticated','public.tloris_signal','UPDATE')
  then raise exception 'Dostop %',profil.vloga; end if;
  reset role;
 end loop;
 if n<>4 or has_function_privilege('anon','public.pregled_zasedenosti_v2(date,jsonb)','EXECUTE')
 then raise exception 'Preveri račune in pravice'; end if;
end $$;
-- Posodobitve in brisanje preverimo na vrsticah, ustvarjenih znotraj
-- transakcije. ID-je shranimo z RETURNING, drugih vrstic se ne dotikamo.
do $$
declare
 o bigint; p bigint; n bigint; t bigint; v bigint; u uuid; tr uuid;
 d date:=(now() at time zone 'Europe/Ljubljana')::date + 2;
begin
 select id into strict u from public.uporabniki where vloga='clan' order by id limit 1;
 select id into strict tr from public.uporabniki where vloga='trener_instruktor' order by id limit 1;
 select verzija into v from public.tloris_signal;
 insert into public.objekti(ime,vrsta,kapaciteta,casovni,oznaka,pozicija_x,pozicija_y,geometrija)
 values('A01 test','izpust',1,true,'a01-test',1,1,'{"r":1}') returning id into o;
 insert into public.dnevni_nacrti(uporabnik_id,datum,predvideni_prihod,predvideni_odhod)
 values(u,d,'05:00','12:00') returning id into p;
 insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,stevilo_konj,stevilo_udelezencev)
 values((select id from public.objekti where oznaka='velika'),d,tr,'trening','11:00','11:30',3,3) returning id into t;
 insert into public.napovedi_uporabe(dnevni_nacrt_id,objekt_id,zacetek,konec)
 values(p,o,'10:00','10:05') returning id into n;
 update public.objekti set kapaciteta=2 where id=o;
 update public.dnevni_nacrti set predvideni_odhod='13:00' where id=p;
 update public.organizirani_termini set stevilo_konj=4 where id=t;
 update public.napovedi_uporabe set stevilo_konj=2 where id=n;
 delete from public.napovedi_uporabe where id=n;
 delete from public.organizirani_termini where id=t;
 delete from public.dnevni_nacrti where id=p;
 delete from public.objekti where id=o;
 if (select verzija from public.tloris_signal)<v+12 then raise exception 'Manjka signal'; end if;
end $$;
rollback;
