// Journal des achats et des ventes. Fonctions pures : (état, action, config) -> nouvel état.
// L'argent ne vient QUE du journal : apports, achats, dépenses, ventes payées.
const val = (x) => x.valeur;
const r2 = (n) => Math.round(n * 100) / 100;
const somme = (xs) => r2(xs.reduce((a, b) => a + b, 0));
export const STATUTS = ['acheté', 'récupéré', 'photographié', 'en ligne', 'vendu', 'expédié', 'livré', 'payé'];
const rang = (s) => STATUTS.indexOf(s);
export const etatVide = () => ({ seq: 0, apports: [], depenses: [], articles: [] });
const copie = (e) => JSON.parse(JSON.stringify(e));
function montant(n, nom = 'Montant') { if (!Number.isFinite(n) || r2(n) <= 0) throw new Error(nom + ' invalide'); return r2(n); }
function jour(d) { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) throw new Error('Date invalide'); return d; }

export function bilan(etat, c, aujourdhui) {
  const apports = somme(etat.apports.map((a) => a.montant));
  const achats = somme(etat.articles.map((a) => a.achat.prix));
  const dep = (t) => somme(etat.depenses.filter((d) => d.type === t).map((d) => d.montant));
  const depenses = somme(etat.depenses.map((d) => d.montant));
  const payes = etat.articles.filter((a) => a.statut === 'payé');
  const encaisse = somme(payes.map((a) => a.vente.prix));
  const aRecevoir = somme(etat.articles.filter((a) => a.vente && a.statut !== 'payé').map((a) => a.vente.prix));
  const remboursements = somme(etat.articles.flatMap(a=>(a.corrections||[]).map(x=>x.debit)));
  const brut = r2(encaisse+remboursements);
  const fraisVinted = r2(brut * val(c.vinted.frais_vendeur_pct) / 100);
  const cotisations = r2(encaisse * val(c.statut.cotisations_pct_du_prix_de_vente) / 100);
  const tresorerie = r2(apports - achats - depenses + encaisse - fraisVinted);
  const reserve = r2(apports * val(c.depart.reserve_pct_du_capital) / 100);
  const resteTransport = Math.max(0, r2(val(c.depart.tickets_premier_cycle) * val(c.transport.ticket_metro_eur) - dep('transport')));
  const resteMateriel = Math.max(0, r2(val(c.depart.materiel_eur) - dep('materiel')));
  const disponible = r2(tresorerie - cotisations - reserve - resteTransport - resteMateriel);
  const enStock = etat.articles.filter((a) => rang(a.statut) < rang('vendu'));
  const stockImmobilise = somme(enStock.map((a) => a.achat.prix));
  const maxParArticle = Math.min(Math.max(0,disponible),r2(Math.max(0, disponible + stockImmobilise) * val(c.securite.max_pct_du_stock_par_article) / 100));
  const benefice = r2(encaisse - fraisVinted - cotisations - somme(payes.map((a) => a.achat.prix)) - depenses);
  const compares = etat.articles.filter((a) => a.vente && a.achat.venteEstimee > 0);
  const erreurMoyennePct = compares.length ? Math.round(compares.reduce((s, a) => s + Math.abs(a.vente.prix - a.achat.venteEstimee) / a.achat.venteEstimee, 0) / compares.length * 100) : null;
  const dorment = aujourdhui ? etat.articles.filter((a) => a.statut === 'en ligne' && (Date.parse(aujourdhui) - Date.parse(a.dateStatut)) / 864e5 >= val(c.securite.jours_avant_alerte_stock)) : [];
  return { brut, remboursements, apports, achats, depenses, encaisse, aRecevoir, fraisVinted, cotisations, tresorerie, reserve, resteTransport, resteMateriel, disponible,
    stockImmobilise, maxParArticle, benefice, nbEnStock: enStock.length, nbVendus: etat.articles.filter((a) => a.vente).length, erreurMoyennePct, dorment };
}

export function ajouterApport(etat, { montant: m, date }) { const e = copie(etat); e.apports.push({ montant: montant(m), date: jour(date) }); return e; }

export function ajouterDepense(etat, { type, montant: m, date, note = '' }) {
  if (!['transport', 'materiel', 'autre'].includes(type)) throw new Error('Type de dépense inconnu');
  const e = copie(etat); e.depenses.push({ type, montant: montant(m), date: jour(date), note }); return e;
}

// Achat : refusé si l'argent manque. Le maximum par article est un budget idéal, dépassable pour une pépite.
export function ajouterAchat(etat, { nom, prix, date, origine, venteEstimee = 0, force = false }, c) {
  if (!nom || !nom.trim()) throw new Error('Il manque le nom de l\'article');
  if (!origine || !origine.trim()) throw new Error('Il manque où tu l\'as acheté');
  const p = montant(prix, 'Prix'), b = bilan(etat, c);
  if (p > b.disponible) throw new Error('Tu n\'as pas assez d\'argent.');
  // Budget idéal = conseil. Au-dessus : seulement une pépite (revente prévue qui laisse au moins le gain demandé), ou l'accord de l'Admin.
  let pepite = false;
  if (p > b.maxParArticle && !force) { const v = r2(venteEstimee) || 0, gain = v - p - v * (val(c.statut.cotisations_pct_du_prix_de_vente) + val(c.vinted.frais_vendeur_pct)) / 100 - val(c.securite.emballage_par_article_eur);
    pepite = v > 0 && gain / p * 100 >= val(c.nego.pepite_roi_min_pct);
    if (!pepite) throw new Error('Au-dessus de ton budget idéal (' + b.maxParArticle.toFixed(2).replace('.', ',') + ' €). Prends-le seulement si c\'est une pépite : écris le prix de vente prévu.'); }
  const e = copie(etat); e.seq += 1;
  e.articles.push({ id: e.seq, nom: nom.trim(), statut: 'acheté', dateStatut: jour(date), achat: { prix: p, date, origine: origine.trim(), venteEstimee: r2(venteEstimee) || 0, force: force || pepite }, vente: null });
  return e;
}

// Étape suivante. Pour passer à « vendu », il faut le prix : utiliser vendre().
export function avancer(etat, id, date) {
  const e = copie(etat), a = e.articles.find((x) => x.id === id);
  if (!a) throw new Error('Article introuvable');
  const suivant = STATUTS[rang(a.statut) + 1];
  if (!suivant) throw new Error('Cet article est déjà payé');
  if (suivant === 'vendu') throw new Error('Indique le prix de vente');
  a.statut = suivant; a.dateStatut = jour(date); return e;
}

export function vendre(etat, id, { prix, date }) {
  const e = copie(etat), a = e.articles.find((x) => x.id === id);
  if (!a) throw new Error('Article introuvable');
  if (a.statut !== 'en ligne') throw new Error('L\'article doit être en ligne avant d\'être vendu');
  a.vente = { prix: montant(prix, 'Prix'), date: jour(date) }; a.statut = 'vendu'; a.dateStatut = date; return e;
}

// Vente annulée ou retour : l'article revient en ligne, l'argent n'est plus compté.
export function annulerVente(etat, id, date) {
  const e = copie(etat), a = e.articles.find((x) => x.id === id);
  if (!a || !a.vente) throw new Error('Aucune vente à annuler');
  if (a.statut === 'payé') throw new Error('Paiement déjà reçu : correction comptable nécessaire');
  if(jour(date)<a.dateStatut) throw Error('Date antérieure à la vente');
  (a.corrections??=[]).push({date,type:'annulation',debit:0,vente:{...a.vente}});
  a.vente = null; a.statut = 'en ligne'; a.dateStatut = jour(date); return e;
}

const csv = (x) => '"' + String(x ?? '').replace(/^([=+@-])/,"'$1").replace(/"/g, '""') + '"';
// Export pour le comptable et base du registre des objets : une ligne par article.
export function exportCSV(etat) {
  const lignes = [['N°','Article','Date achat','Origine','Prix achat','Statut ou mouvement','Date vente','Solde vente active','Date mouvement','Crédit reçu','Débit remboursé','Solde avant correction']];
  for(const a of etat.articles){
    lignes.push([a.id,a.nom,a.achat.date,a.achat.origine,a.achat.prix.toFixed(2),a.statut,a.vente?.date,a.vente?.prix.toFixed(2),'','','','']);
    let recu=false;
    const credit=(vente,date)=>lignes.push([a.id,a.nom,'','','','encaissement',vente.date,'',date,vente.prix.toFixed(2),'','']);
    for(const x of a.corrections||[]){
      if(x.paiement&&!recu){credit(x.vente,x.paiement);recu=true;}
      lignes.push([a.id,a.nom,'','','',x.type,x.vente.date,'',x.date,'',x.debit.toFixed(2),x.vente.prix.toFixed(2)]);
      if(x.type==='retour')recu=false;
    }
    if(a.statut==='payé'&&!recu)credit(a.vente,a.dateStatut);
  }
  return lignes.map((l) => l.map(csv).join(';')).join('\n');
}

// Le remboursement est saisi après débit effectif. Un retour physique
// confirmé clôture la vente et remet l'objet en préparation.
export function rembourser(etat,id,prix,date,retour=false) {
  const e=copie(etat), a=e.articles.find(x=>x.id===id);
  if(a?.statut!=='payé'||!a.vente) throw Error('Aucun encaissement à corriger.');
  const debit=retour && a.vente.prix===0 && prix===0 ? 0 : montant(prix), reste=r2(a.vente.prix-debit);
  if(jour(date)<(a.corrections?.at(-1)?.date||a.dateStatut) || date<a.dateStatut || reste<0 || (retour && reste!==0)) throw Error('Vérifie la date et le solde de la vente.');
  (a.corrections??=[]).push({date,type:retour?'retour':'remboursement',debit,vente:{...a.vente},paiement:a.dateStatut});
  if(retour){ a.vente=null; a.statut='récupéré'; a.dateStatut=date; }
  else a.vente.prix=reste;
  return e;
}
