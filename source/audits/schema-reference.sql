select jsonb_build_object(
'columns',(select jsonb_object_agg(t,attrs) from (select c.relname t,jsonb_agg(a.attname||':'||format_type(a.atttypid,a.atttypmod)||case when a.attnotnull then '!' else '' end order by a.attnum) attrs from pg_class c join pg_attribute a on a.attrelid=c.oid where c.relnamespace='public'::regnamespace and c.relkind='r' and a.attnum>0 and not a.attisdropped group by 1) x),
'policies',(select jsonb_object_agg(policyname,jsonb_build_array(tablename,cmd,roles,qual,with_check)) from pg_policies where schemaname='public'),
'constraints',(select jsonb_object_agg(conname,pg_get_constraintdef(oid)) from pg_constraint where connamespace='public'::regnamespace),
'functions',(select jsonb_object_agg(proname,prosrc) from pg_proc where pronamespace='public'::regnamespace and proname in ('est_admin','est_membre','accueillir_membre')),
'auth_trigger',(select count(*) from pg_trigger where tgrelid='auth.users'::regclass and tgname='apres_inscription' and tgenabled='O')
) as signature;
