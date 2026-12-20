begin;
alter table public.articles add column corrections jsonb not null default '[]' check(jsonb_typeof(corrections)='array'),
 add column revision integer not null default 0,
 drop constraint articles_vente_prix_check,
 add constraint prix_net check(vente_prix>0 or (vente_prix=0 and statut='payé' and jsonb_array_length(corrections)>0)),
 add constraint paire_vente check((vente_prix is null)=(vente_date is null));
revoke update on public.apports,public.depenses,public.articles from authenticated;
grant update(statut,date_statut,vente_prix,vente_date,corrections) on public.articles to authenticated;
create function public.controle_article() returns trigger language plpgsql set search_path='' as $$
declare x jsonb; d numeric;
begin
 if new.date_statut<old.date_statut then raise exception 'chronologie'; end if;
 if new.corrections=old.corrections and new.statut<>old.statut and
  array_position(array['acheté','récupéré','photographié','en ligne','vendu','expédié','livré','payé'],new.statut)
  <>1+array_position(array['acheté','récupéré','photographié','en ligne','vendu','expédié','livré','payé'],old.statut)
 then raise exception 'étape manquante'; end if;
 if new.corrections<>old.corrections then
  x:=new.corrections->-1;
  if jsonb_typeof(x->'debit') is distinct from 'number'
    or jsonb_typeof(x#>'{vente,prix}') is distinct from 'number'
    or (x#>>'{vente,date}') is distinct from to_char(old.vente_date,'YYYY-MM-DD')
    or (x->>'date') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    or (x->>'date')::date < (old.corrections->-1->>'date')::date
    or (old.statut='payé' and (x->>'paiement') is distinct from to_char(old.date_statut,'YYYY-MM-DD'))
    or (old.statut<>'payé' and x ? 'paiement') then raise exception 'preuve de correction invalide'; end if;
  d:=(x->>'debit')::numeric;
  if (new.corrections - -1)<>old.corrections or old.vente_prix is null
   or (x#>>'{vente,prix}')::numeric is distinct from old.vente_prix
   or (x#>>'{vente,date}')::date is distinct from old.vente_date
   or (x->>'date') is null or (x->>'date')::date<old.date_statut
   or d is null or d<>round(d,2) then raise exception 'historique'; end if;
  if new.statut='payé' and new.date_statut<>old.date_statut then raise exception 'date de paiement immuable'; end if;
  if old.statut='payé' then
   if d<0 or (d=0 and (old.vente_prix<>0 or new.statut<>'récupéré')) or d>old.vente_prix or (old.vente_prix-d)<>coalesce(new.vente_prix,0)
    or not coalesce(((new.statut='payé' and x->>'type'='remboursement' and new.vente_date=old.vente_date)
    or (new.statut='récupéré' and x->>'type'='retour')),false) then raise exception 'débit'; end if;
  elsif d<>0 or new.statut<>'en ligne' or x->>'type' is distinct from 'annulation' then raise exception 'annulation'; end if;
 elsif old.statut='payé' and new.date_statut<>old.date_statut then raise exception 'date de paiement immuable';
 elsif old.vente_prix is not null and (old.vente_prix is distinct from new.vente_prix or old.vente_date is distinct from new.vente_date or (old.statut='payé' and new.statut<>'payé')) then raise exception 'correction requise';
 end if;
 new.revision:=old.revision+1;
 return new;
end $$;
create trigger controle before update on public.articles for each row execute function public.controle_article();
create policy conservation on public.articles as restrictive for delete to authenticated using(statut<>'payé' and corrections='[]');
create policy origine on public.articles as restrictive for insert to authenticated with check(statut='acheté' and corrections='[]' and revision=0 and cree_par=auth.uid() and cree_le=now());
create policy auteur_apports on public.apports as restrictive for insert to authenticated with check(cree_par=auth.uid() and cree_le=now());
create policy auteur_depenses on public.depenses as restrictive for insert to authenticated with check(cree_par=auth.uid() and cree_le=now());
commit;
