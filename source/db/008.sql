-- Réduction des droits de la boutique. Exécuter après 006 et 007, sur copie d'abord.
begin;
set local lock_timeout='5s';
create schema nacre_prive;
revoke all on schema nacre_prive from public,anon,authenticated;
grant usage on schema nacre_prive to authenticated;

-- Le changement de schéma garde les dépendances des politiques et du trigger Auth.
alter function public.est_admin() set schema nacre_prive;
alter function public.est_membre() set schema nacre_prive;
alter function public.accueillir_membre() set schema nacre_prive;
alter function nacre_prive.est_admin() set search_path='';
alter function nacre_prive.est_membre() set search_path='';
alter function nacre_prive.accueillir_membre() set search_path='';
revoke all on all functions in schema nacre_prive from public,anon,authenticated;
grant execute on function nacre_prive.est_admin(),nacre_prive.est_membre() to authenticated;
revoke execute on function public.verrou_journal(),public.controle_article(),public.plafond_achat() from public,anon,authenticated;
revoke execute on function public.nacre_version() from anon,public;

-- Ne toucher qu'aux onze tables connues. Les droits DML nécessaires sont déjà accordés.
do $$ declare t text; begin
 foreach t in array array['membres','invitations','apports','depenses','articles','releves','plan_etapes','tendances','reglages','visites','lieux_cache'] loop
  execute format('revoke all privileges on public.%I from public,anon',t);
  execute format('revoke truncate,references,trigger on public.%I from authenticated',t);
 end loop;
end $$;
revoke update on public.plan_etapes,public.releves from authenticated;
drop policy plan_etapes_modif on public.plan_etapes;
drop policy releves_modif on public.releves;
drop policy apports_modif on public.apports;
drop policy depenses_modif on public.depenses;

-- Une seule règle permissive pour chaque opération.
alter policy membres_lecture on public.membres using (user_id=(select auth.uid()) or (select nacre_prive.est_admin()));
do $$ declare t text; begin
 foreach t in array array['membres','tendances','reglages'] loop
  execute format('drop policy %I on public.%I',t||'_admin',t);
  execute format('create policy %I on public.%I for insert to authenticated with check ((select nacre_prive.est_admin()))',t||'_admin_insert',t);
  execute format('create policy %I on public.%I for update to authenticated using ((select nacre_prive.est_admin())) with check ((select nacre_prive.est_admin()))',t||'_admin_update',t);
  execute format('create policy %I on public.%I for delete to authenticated using ((select nacre_prive.est_admin()))',t||'_admin_delete',t);
 end loop;
end $$;
alter policy apports_suppr on public.apports using ((select nacre_prive.est_admin()) or ((select nacre_prive.est_membre()) and cree_par=(select auth.uid()) and cree_le>now()-interval '10 minutes'));
alter policy depenses_suppr on public.depenses using ((select nacre_prive.est_admin()) or ((select nacre_prive.est_membre()) and cree_par=(select auth.uid()) and cree_le>now()-interval '10 minutes'));
alter policy articles_suppr on public.articles using ((select nacre_prive.est_admin()) or ((select nacre_prive.est_membre()) and cree_par=(select auth.uid()) and statut='acheté' and cree_le>now()-interval '10 minutes'));
alter policy visites_ajouter on public.visites with check ((select nacre_prive.est_membre()) and cree_par=(select auth.uid()) and cree_le=now());
alter policy visites_supprimer on public.visites using ((select nacre_prive.est_admin()) or ((select nacre_prive.est_membre()) and cree_par=(select auth.uid()) and cree_le>now()-interval '10 minutes'));
alter policy origine on public.articles with check (statut='acheté' and corrections='[]' and revision=0 and cree_par=(select auth.uid()) and cree_le=now());
alter policy auteur_apports on public.apports with check (cree_par=(select auth.uid()) and cree_le=now());
alter policy auteur_depenses on public.depenses with check (cree_par=(select auth.uid()) and cree_le=now());
create or replace function public.nacre_version() returns integer language sql stable set search_path='' as $$ select 8 $$;
grant execute on function public.nacre_version() to authenticated;
commit;
