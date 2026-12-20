-- Diagnostic en lecture seule après 008. Chaque colonne doit être vraie.
with cible(nom) as (select unnest(array['membres','invitations','apports','depenses','articles','releves','plan_etapes','tendances','reglages','visites','lieux_cache'])),
tables as (select c.oid,c.relrowsecurity from cible join pg_class c on c.relname=nom and c.relnamespace='public'::regnamespace and c.relkind='r')
select public.nacre_version()=8 as version_ok,
 count(*)=11 and bool_and(relrowsecurity) as rls_ok,
 bool_and(not has_table_privilege('anon',oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) as anonyme_ok,
 bool_and(not has_table_privilege('authenticated',oid,'TRUNCATE,REFERENCES,TRIGGER')) as structure_ok,
 not has_schema_privilege('anon','nacre_prive','USAGE') and
 not has_function_privilege('authenticated','nacre_prive.accueillir_membre()','EXECUTE') and
 to_regprocedure('public.est_admin()') is null and to_regprocedure('public.est_membre()') is null and
 to_regprocedure('public.accueillir_membre()') is null as fonctions_ok
from tables;
