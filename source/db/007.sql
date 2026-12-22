begin;
-- Une seule boutique. Sous READ COMMITTED, relire les soldes après
-- acquisition du verrou commun à toutes les écritures financières.
create function public.verrou_journal() returns trigger language plpgsql set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(270606);
 return null;
end $$;
do $$ declare t text; begin
 foreach t in array array['apports','depenses','articles','reglages'] loop
 execute format('create trigger verrou before insert or update or delete on public.%I for each statement execute function public.verrou_journal()',t);
 end loop;
end $$;
create function public.plafond_achat() returns trigger language plpgsql set search_path='' as $$
declare
 reg jsonb; capital numeric; achats numeric; net numeric; debit numeric; frais numeric; transport numeric; materiel numeric; solde numeric;
begin
 select jsonb_object_agg(domaine||'.'||cle,valeur) into reg from public.reglages;
 select coalesce(sum(montant),0) into capital from public.apports;
 select coalesce(sum(achat_prix),0),coalesce(sum(vente_prix) filter(where statut='payé'),0) into achats,net from public.articles;
 select coalesce(sum((x->>'debit')::numeric),0) into debit from public.articles a cross join lateral jsonb_array_elements(a.corrections) x;
 select coalesce(sum(montant),0),coalesce(sum(montant) filter(where type='transport'),0),coalesce(sum(montant) filter(where type='materiel'),0) into frais,transport,materiel from public.depenses;
 solde:=capital-achats-frais+net
 -round((net+debit)*(reg->>'vinted.frais_vendeur_pct')::numeric/100,2)
 -round(net*(reg->>'statut.cotisations_pct_du_prix_de_vente')::numeric/100,2)
 -round(capital*(reg->>'depart.reserve_pct_du_capital')::numeric/100,2)
 -greatest(0,round((reg->>'depart.tickets_premier_cycle')::numeric*(reg->>'transport.ticket_metro_eur')::numeric-transport,2))
 -greatest(0,round((reg->>'depart.materiel_eur')::numeric-materiel,2));
 if solde is null or not (reg ?& array['depart.tickets_premier_cycle','transport.ticket_metro_eur','depart.materiel_eur']) or new.achat_prix>solde then raise exception 'Budget insuffisant ou incomplet'; end if;
 return new;
end $$;
create trigger budget before insert on public.articles for each row execute function public.plafond_achat();
alter table public.reglages add constraint valeur_positive check (valeur>=0 and valeur<'Infinity'::numeric);
-- Marqueur de compatibilité pour le client. N'expose aucune donnée.
create function public.nacre_version() returns integer language sql stable
 set search_path='' as $$ select 7 $$;
revoke all on function public.nacre_version() from public;
grant execute on function public.nacre_version() to authenticated;
commit;
