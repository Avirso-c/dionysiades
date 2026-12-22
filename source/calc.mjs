// Calculs du Coach Vinted. Toutes les formules sont ici, lisibles, et testées.
import { readFileSync } from 'node:fs';
export const config = JSON.parse(readFileSync(new URL('./config.json', import.meta.url)));
const v = (x) => x.valeur;
const r2 = (n) => Math.round(n * 100) / 100;

// Ce qu'il reste sur UN article.
// gain = prix de vente - prix d'achat - cotisations (% du prix de VENTE) - frais vendeur Vinted - emballage - autres frais
export function gainArticle({ achat, vente, autresFrais = 0 }, c = config) {
  for (const n of [achat, vente, autresFrais]) if (!Number.isFinite(n) || n < 0) throw new Error('Montant invalide');
  const cotisations = vente * v(c.statut.cotisations_pct_du_prix_de_vente) / 100;
  const fraisVinted = vente * v(c.vinted.frais_vendeur_pct) / 100;
  const emballage = v(c.securite.emballage_par_article_eur);
  const gain = vente - achat - cotisations - fraisVinted - emballage - autresFrais;
  const mise = achat + emballage + autresFrais;
  return { cotisations: r2(cotisations), fraisVinted: r2(fraisVinted), emballage, gain: r2(gain), roiPct: mise > 0 ? Math.round(gain / mise * 100) : null };
}

// Feu tricolore. Le rouge gagne toujours si l'article dépasse le maximum autorisé.
export function feu({ achat, vente, autresFrais = 0, stockTotal }, c = config) {
  const g = gainArticle({ achat, vente, autresFrais }, c);
  const maxParArticle = stockTotal * v(c.securite.max_pct_du_stock_par_article) / 100;
  if (achat > maxParArticle) return { couleur: 'rouge', raison: 'Trop cher pour ton budget.', ...g };
  if (g.gain >= v(c.feux.vert_gain_min_eur) && g.roiPct >= v(c.feux.vert_roi_min_pct)) return { couleur: 'vert', raison: 'Bonne affaire.', ...g };
  if (g.gain >= v(c.feux.orange_gain_min_eur)) return { couleur: 'orange', raison: 'Négocie le prix.', ...g };
  return { couleur: 'rouge', raison: 'Tu ne gagnes pas assez.', ...g };
}

// Prix d'achat maximum pour rester au vert (gain mini ET rendement mini), à 0,50 € près vers le bas.
export function prixAchatMax({ vente, autresFrais = 0 }, c = config) {
  if(!Number.isFinite(vente)||vente<0||vente>99999999.99)return 0;
  let bas=0,haut=Math.floor(vente*2);
  while(bas<haut){
    const i=Math.ceil((bas+haut)/2);
    const g=gainArticle({achat:i/2,vente,autresFrais},c);
    if(g.gain>=v(c.feux.vert_gain_min_eur)&&g.roiPct>=v(c.feux.vert_roi_min_pct))bas=i;
    else haut=i-1;
  }
  const best=bas/2;
  return best;
}

// Répartition du capital de départ : transport + matériel + réserve + création, le reste va au stock.
export function repartitionCapital(c = config) {
  const total = v(c.depart.capital_total_eur);
  const transport = r2(v(c.depart.tickets_premier_cycle) * v(c.transport.ticket_metro_eur));
  const materiel = v(c.depart.materiel_eur), creation = v(c.depart.creation_entreprise_eur);
  const reserve = r2(total * v(c.depart.reserve_pct_du_capital) / 100);
  const stock = r2(total - transport - materiel - reserve - creation);
  if (stock <= 0) throw new Error('Capital insuffisant : il ne reste rien pour acheter des articles');
  return { total, transport, materiel, reserve, creation, stock, maxParArticle: r2(stock * v(c.securite.max_pct_du_stock_par_article) / 100) };
}

// Bilan d'un cycle : on dépense tout le stock en articles au même prix, on revend, on retire le transport.
export function bilanCycle({ achat, vente, partVendue = 1 }, c = config) {
  const rep = repartitionCapital(c);
  const nb = Math.floor(rep.stock / achat), vendus = Math.floor(nb * partVendue);
  const g = gainArticle({ achat, vente }, c);
  const encaisse = r2(vendus * (vente - g.cotisations - g.fraisVinted));
  const depense = r2(nb * (achat + g.emballage) + rep.transport);
  return { nb, vendus, depense, encaisse, resultat: r2(encaisse - depense) };
}

// Nombre de ventes par mois pour atteindre un objectif de gain.
export function ventesPourObjectif({ objectifMensuel, achat, vente }, c = config) {
  const g = gainArticle({ achat, vente }, c).gain;
  if (g <= 0) return Infinity;
  return Math.ceil(objectifMensuel / g);
}
