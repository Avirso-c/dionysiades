-- Les Dionysiades : schéma de la base. Une seule boutique. Deux rôles : admin (Cyrille) et operatrice.
create table if not exists public.membres (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','operatrice')),
  cree_le timestamptz not null default now());

create or replace function public.est_membre() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.membres where user_id = auth.uid()) $$;
create or replace function public.est_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.membres where user_id = auth.uid() and role = 'admin') $$;

create table if not exists public.apports (
  id bigint generated always as identity primary key,
  montant numeric(10,2) not null check (montant > 0),
  date date not null, cree_par uuid default auth.uid(), cree_le timestamptz not null default now());

create table if not exists public.depenses (
  id bigint generated always as identity primary key,
  type text not null check (type in ('transport','materiel','autre')),
  montant numeric(10,2) not null check (montant > 0),
  date date not null, note text not null default '', cree_par uuid default auth.uid(), cree_le timestamptz not null default now());

create table if not exists public.articles (
  id bigint generated always as identity primary key,
  nom text not null check (length(trim(nom)) > 0),
  statut text not null default 'acheté' check (statut in ('acheté','récupéré','photographié','en ligne','vendu','expédié','livré','payé')),
  date_statut date not null,
  achat_prix numeric(10,2) not null check (achat_prix > 0),
  achat_date date not null,
  achat_origine text not null check (length(trim(achat_origine)) > 0),
  vente_estimee numeric(10,2) not null default 0 check (vente_estimee >= 0),
  achat_force boolean not null default false,
  vente_prix numeric(10,2) check (vente_prix > 0),
  vente_date date,
  cree_par uuid default auth.uid(), cree_le timestamptz not null default now(),
  -- un article vendu, expédié, livré ou payé a forcément un prix et une date de vente ; avant, il n'en a pas
  constraint vente_coherente check ((statut in ('vendu','expédié','livré','payé')) = (vente_prix is not null and vente_date is not null)));

create table if not exists public.plan_etapes (
  etape_id text primary key, faite_le timestamptz not null default now(), cree_par uuid default auth.uid());

create table if not exists public.releves (
  id bigint generated always as identity primary key,
  date date not null, nom text not null,
  offre text not null check (offre in ('peu','moyen','beaucoup')),
  interet text not null check (interet in ('peu','moyen','beaucoup')),
  prix numeric(10,2) not null check (prix > 0),
  cree_par uuid default auth.uid(), cree_le timestamptz not null default now(),
  unique (date, nom));

create table if not exists public.tendances (
  id bigint generated always as identity primary key,
  date date not null, nom text not null, recherche text,
  score int not null check (score between 0 and 100),
  raison text not null, confiance text not null check (confiance in ('faible','moyenne','forte')),
  source text not null, cree_le timestamptz not null default now(),
  unique (date, nom));

create table if not exists public.reglages (
  domaine text not null, cle text not null, valeur numeric not null,
  source text, date_source date, hypothese boolean not null default false, note text,
  maj_le timestamptz not null default now(),
  primary key (domaine, cle),
  -- aucun chiffre sans origine : soit une source datée, soit marqué hypothèse
  constraint origine_obligatoire check (hypothese or (source is not null and date_source is not null)));

alter table public.membres enable row level security;
alter table public.apports enable row level security;
alter table public.depenses enable row level security;
alter table public.articles enable row level security;
alter table public.plan_etapes enable row level security;
alter table public.releves enable row level security;
alter table public.tendances enable row level security;
alter table public.reglages enable row level security;

-- membres : chacun voit sa ligne, l'admin voit et gère tout
create policy membres_lecture on public.membres for select to authenticated using (user_id = auth.uid() or public.est_admin());
create policy membres_admin on public.membres for all to authenticated using (public.est_admin()) with check (public.est_admin());

-- journal, plan, relevés : les deux membres lisent, ajoutent et modifient ; seul l'admin supprime
do $$ declare t text; begin
  foreach t in array array['apports','depenses','articles','plan_etapes','releves'] loop
    execute format('create policy %I on public.%I for select to authenticated using (public.est_membre())', t||'_lecture', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.est_membre())', t||'_ajout', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.est_membre()) with check (public.est_membre())', t||'_modif', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.est_admin())', t||'_suppr', t);
  end loop; end $$;

-- tendances et réglages : tout membre lit, seul l'admin écrit
do $$ declare t text; begin
  foreach t in array array['tendances','reglages'] loop
    execute format('create policy %I on public.%I for select to authenticated using (public.est_membre())', t||'_lecture', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.est_admin()) with check (public.est_admin())', t||'_admin', t);
  end loop; end $$;

-- Invitations : l'admin autorise une adresse mail ; à la première connexion de cette adresse, le rôle est attribué tout seul.
create table if not exists public.invitations (
  email text primary key check (email = lower(email)),
  role text not null check (role in ('admin','operatrice')),
  cree_le timestamptz not null default now());
alter table public.invitations enable row level security;
create policy invitations_admin on public.invitations for all to authenticated using (public.est_admin()) with check (public.est_admin());
create or replace function public.accueillir_membre() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.membres(user_id, role) select new.id, i.role from public.invitations i where i.email = lower(new.email) on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists apres_inscription on auth.users;
create trigger apres_inscription after insert on auth.users for each row execute function public.accueillir_membre();

-- Droits d'accès par l'API : seulement pour les personnes connectées. Les règles ci-dessus filtrent ensuite ligne par ligne.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.membres, public.apports, public.depenses, public.articles, public.plan_etapes, public.releves, public.tendances, public.reglages, public.invitations to authenticated;
grant execute on function public.est_membre(), public.est_admin() to authenticated;

-- Correction d'une erreur de saisie : l'admin supprime tout ; un membre peut supprimer SA saisie pendant 10 minutes
-- (pour un article : seulement s'il est encore au statut « acheté »).
drop policy if exists apports_suppr on public.apports;
drop policy if exists depenses_suppr on public.depenses;
drop policy if exists articles_suppr on public.articles;
create policy apports_suppr on public.apports for delete to authenticated using (public.est_admin() or (public.est_membre() and cree_par = auth.uid() and cree_le > now() - interval '10 minutes'));
create policy depenses_suppr on public.depenses for delete to authenticated using (public.est_admin() or (public.est_membre() and cree_par = auth.uid() and cree_le > now() - interval '10 minutes'));
create policy articles_suppr on public.articles for delete to authenticated using (public.est_admin() or (public.est_membre() and cree_par = auth.uid() and statut = 'acheté' and cree_le > now() - interval '10 minutes'));

-- Visites : les lieux où l'on est allé (carte). Chaque membre peut en ajouter ; correction par soi-même pendant 10 minutes, sinon par l'Admin.
create table if not exists visites (
  id bigint generated always as identity primary key,
  lieu_id text not null, lieu_nom text not null, genre text not null,
  date date not null default current_date,
  cree_par uuid not null default auth.uid(), cree_le timestamptz not null default now());
alter table visites enable row level security;
create policy visites_lire on visites for select to authenticated using (est_membre());
create policy visites_ajouter on visites for insert to authenticated with check (est_membre() and cree_par = auth.uid());
create policy visites_supprimer on visites for delete to authenticated using (est_admin() or (cree_par = auth.uid() and cree_le > now() - interval '10 minutes'));
grant select, insert, delete on visites to authenticated;

-- Copie de la liste des boutiques (OpenStreetMap) : une seule ligne, écrite par l'Admin, lue par les membres.
create table if not exists lieux_cache (id int primary key default 1 check (id = 1), date date not null, donnees jsonb not null);
alter table lieux_cache enable row level security;
create policy lieux_cache_lire on lieux_cache for select to authenticated using (est_membre());
create policy lieux_cache_ecrire on lieux_cache for insert to authenticated with check (est_admin());
create policy lieux_cache_maj on lieux_cache for update to authenticated using (est_admin()) with check (est_admin());
grant select, insert, update on lieux_cache to authenticated;
