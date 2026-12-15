-- En rezultat tudi pri izvajanju prek Management API.
with cilji as (
 select c.oid, c.relname, c.relrowsecurity from pg_class c
 where c.relnamespace='public'::regnamespace and c.relname in
 ('dnevni_nacrti','napovedi_uporabe','objekti','organizirani_termini','uporabniki','tloris_signal')
)
select relname::text as predmet,jsonb_build_object(
 'rls',relrowsecurity,
 'stolpci',(select jsonb_object_agg(attname,format_type(atttypid,atttypmod))
 from pg_attribute where attrelid=c.oid and attnum>0 and not attisdropped),
 'politike',(select jsonb_agg(jsonb_build_array(policyname,cmd,roles,qual,with_check))
 from pg_policies where schemaname='public' and tablename=c.relname),
 'omejitve',(select jsonb_agg(pg_get_constraintdef(oid)) from pg_constraint where conrelid=c.oid),
 'sprozilci',(select jsonb_agg(pg_get_triggerdef(oid)) from pg_trigger where tgrelid=c.oid and not tgisinternal)
) as stanje from cilji c
union all select proname::text,to_jsonb(pg_get_functiondef(oid))
from pg_proc where pronamespace='public'::regnamespace and proname in
('pregled_zasedenosti','pregled_zasedenosti_v2','preveri_povezavo_a01','osvezi_tloris')
union all select 'objekti skupaj',to_jsonb(count(*)) from public.objekti
union all select 'supabase_realtime',to_jsonb(exists(select from pg_publication where pubname='supabase_realtime'));