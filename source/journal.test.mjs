import test from 'node:test'; import assert from 'node:assert/strict';
import { config as c } from './calc.mjs'; import { repartitionCapital } from './calc.mjs';
import { etatVide, bilan, ajouterApport, ajouterDepense, ajouterAchat, avancer, vendre, annulerVente, exportCSV, STATUTS } from './journal.mjs';
const D = '2026-12-01';
const depart = () => ajouterApport(etatVide(), { montant: 100, date: D });
const achat = (e, prix = 4, extra = {}) => ajouterAchat(e, { nom: 'Pull', prix, date: D, origine: 'Vide-grenier Paris 14', ...extra }, c);
function jusquaEnLigne(e, id) { for (let i = 0; i < 3; i++) e = avancer(e, id, D); return e; }
function jusquaPaye(e, id, prix) { e = vendre(jusquaEnLigne(e, id), id, { prix, date: D }); for (let i = 0; i < 3; i++) e = avancer(e, id, D); return e; }

test('journal vide : tout à zéro', () => { const b = bilan(etatVide(), c); assert.equal(b.tresorerie, 0); assert.equal(b.maxParArticle, 0); });
test('100 € apportés : même répartition que l\'écran Ton argent', () => { const b = bilan(depart(), c), r = repartitionCapital(c);
  assert.equal(b.disponible, r.stock); assert.equal(b.maxParArticle, r.maxParArticle); assert.equal(b.reserve, 20); });
test('achat : la trésorerie baisse, le stock monte', () => { const b = bilan(achat(depart()), c);
  assert.equal(b.tresorerie, 96); assert.equal(b.stockImmobilise, 4); assert.equal(b.disponible, 45.6); assert.equal(b.maxParArticle, 4.96); });
test('achat au-dessus du budget idéal refusé si ce n\'est pas une pépite', () => { assert.throws(() => achat(depart(), 5), /budget idéal/); assert.throws(() => achat(depart(), 5, { venteEstimee: 12 }), /budget idéal/); });
test('pépite : au-dessus du budget idéal, acceptée si la revente prévue quadruple la mise', () => assert.equal(achat(depart(), 5, { venteEstimee: 30 }).articles[0].achat.force, true));
test('pépite refusée si elle coûte plus que l\'argent disponible', () => assert.throws(() => achat(depart(), 60, { venteEstimee: 600 }), /pas assez/));
test('achat trop cher accepté si l\'Admin force', () => assert.equal(achat(depart(), 5, { force: true }).articles[0].achat.force, true));
test('achat sans argent refusé, même forcé', () => assert.throws(() => achat(depart(), 60, { force: true }), /pas assez/));
test('achat sans origine refusé (registre)', () => assert.throws(() => ajouterAchat(depart(), { nom: 'Pull', prix: 4, date: D, origine: ' ' }, c)));
test('montant nul ou négatif refusé', () => { assert.throws(() => achat(depart(), 0)); assert.throws(() => ajouterApport(etatVide(), { montant: -5, date: D })); });
test('date invalide refusée', () => assert.throws(() => ajouterApport(etatVide(), { montant: 5, date: '01/12/2026' })));
test('un ticket dépensé ne change pas le disponible (déjà mis de côté)', () => { const e = ajouterDepense(depart(), { type: 'transport', montant: 2.55, date: D });
  assert.equal(bilan(e, c).disponible, 49.6); assert.equal(bilan(e, c).resteTransport, 17.85); });
test('transport au-delà du prévu : le disponible baisse', () => { const e = ajouterDepense(depart(), { type: 'transport', montant: 30, date: D });
  assert.equal(bilan(e, c).disponible, 40); });
test('ordre des étapes respecté', () => { let e = achat(depart()); assert.throws(() => vendre(e, 1, { prix: 12, date: D }), /en ligne/);
  e = jusquaEnLigne(e, 1); assert.equal(e.articles[0].statut, 'en ligne'); assert.throws(() => avancer(e, 1, D), /prix de vente/); });
test('vendu mais pas payé : argent à recevoir, pas en caisse', () => { const e = vendre(jusquaEnLigne(achat(depart()), 1), 1, { prix: 12, date: D }), b = bilan(e, c);
  assert.equal(b.aRecevoir, 12); assert.equal(b.encaisse, 0); assert.equal(b.tresorerie, 96); });
test('payé : caisse, cotisations et bénéfice', () => { const b = bilan(jusquaPaye(achat(depart()), 1, 12), c);
  assert.equal(b.encaisse, 12); assert.equal(b.cotisations, 1.48); assert.equal(b.tresorerie, 108); assert.equal(b.benefice, 6.52); assert.equal(b.stockImmobilise, 0); assert.equal(b.aRecevoir, 0); });
test('article payé : plus d\'étape suivante', () => assert.throws(() => avancer(jusquaPaye(achat(depart()), 1, 12), 1, D), /déjà payé/));
test('vente annulée : retour en ligne', () => { let e = vendre(jusquaEnLigne(achat(depart()), 1), 1, { prix: 12, date: D }); e = annulerVente(e, 1, D);
  assert.equal(e.articles[0].statut, 'en ligne'); assert.equal(bilan(e, c).aRecevoir, 0); });
test('erreur moyenne des estimations', () => { const e = jusquaPaye(achat(depart(), 4, { venteEstimee: 15 }), 1, 12); assert.equal(bilan(e, c).erreurMoyennePct, 20); });
test('article qui dort depuis 14 jours', () => { const e = jusquaEnLigne(achat(depart()), 1);
  assert.equal(bilan(e, c, '2026-12-14').dorment.length, 0); assert.equal(bilan(e, c, '2026-12-15').dorment.length, 1); });
test('les fonctions ne modifient pas l\'état reçu', () => { const e = depart(), avant = JSON.stringify(e); achat(e); assert.equal(JSON.stringify(e), avant); });
test('export CSV : guillemets et point-virgule protégés', () => { const e = ajouterAchat(depart(), { nom: 'Jean "501"; bleu', prix: 4, date: D, origine: 'Brocante' }, c);
  const l = exportCSV(e).split('\n'); assert.equal(l.length, 2); assert.ok(l[1].includes('"Jean ""501""; bleu"')); });
test('8 statuts dans l\'ordre', () => assert.equal(STATUTS.join(','), 'acheté,récupéré,photographié,en ligne,vendu,expédié,livré,payé'));
test('montant arrondi à zéro refusé', () => { assert.throws(() => ajouterApport(etatVide(), { montant: .001, date: D })); });
test('annulation après encaissement refusée', () => { let e = vendre(jusquaEnLigne(achat(depart()), 1), 1, { prix: 12, date: D }); for(let i=0;i<3;i++) e=avancer(e,1,D); assert.throws(() => annulerVente(e,1,D)); });
import {rembourser} from './journal.mjs';
import {ecritures,articleDepuisLigne,ligneDepuisArticle} from './sync.mjs';
const venduPaye=()=>jusquaPaye(achat(depart()),1,12);
test('débit partiel et solde net',()=>{
 const e=rembourser(venduPaye(),1,3,D), b=bilan(e,c);
 assert.equal(b.encaisse,9);assert.equal(b.brut,12);assert.equal(b.tresorerie,105);
 assert.equal(b.aRecevoir,0);assert.equal(b.remboursements,3);
 assert.throws(()=>rembourser(e,1,10,D));assert.throws(()=>rembourser(e,1,1,D,true));
});
test('retour après débit partiel et revente',()=>{
 let e=rembourser(rembourser(venduPaye(),1,3,D),1,9,D,true);
 const b=bilan(e,c);assert.equal(b.encaisse,0);assert.equal(b.nbEnStock,1);assert.equal(b.benefice,0);
 assert.throws(()=>rembourser(e,1,1,D));
 e=vendre(avancer(avancer(e,1,D),1,D),1,{prix:8,date:D});
 assert.equal(bilan(e,c).encaisse,0);assert.equal(bilan(e,c).aRecevoir,8);
 for(let i=0;i<3;i++)e=avancer(e,1,D);
 assert.equal(bilan(e,c).tresorerie,104);assert.equal(bilan(e,c).brut,20);
 assert.match(exportCSV(e),/retour/);
});
test('remboursement sans récupération, perte du coût',()=>{
 const e=rembourser(venduPaye(),1,12,D);
 assert.equal(bilan(e,c).benefice,-4); assert.equal(bilan(e,c).nbEnStock,0);
});
test('annulation impayée conservée et aucun flux',()=>{
 const e=annulerVente(vendre(jusquaEnLigne(achat(depart()),1),1,{prix:12,date:D}),1,D);
 assert.equal(bilan(e,c).aRecevoir,0);assert.equal(bilan(e,c).tresorerie,96);assert.match(exportCSV(e),/annulation/);
});
test('synchronisation du débit et contrôle de version',()=>{
 const e=venduPaye();e.articles[0].revision=4;
 const n=rembourser(e,1,3,D), a=n.articles[0], op=ecritures(e,n)[0];
 assert.equal(op.revision,4);assert.deepEqual(op.ligne.corrections,a.corrections);
 assert.deepEqual(articleDepuisLigne(ligneDepuisArticle(a)).corrections,a.corrections);
});
test('plafond limité au solde après achat forcé',()=>{
 const b=bilan(achat(depart(),49.59,{force:true}),c);
 assert.equal(b.maxParArticle,.01);
});
test('retour différé sans second débit, colonnes de flux CSV',()=>{
 const e=rembourser(rembourser(venduPaye(),1,12,D),1,0,D,true);
 assert.equal(bilan(e,c).nbEnStock,1);assert.equal(bilan(e,c).tresorerie,96);
 const lignes=exportCSV(e).split('\n').slice(1).map(l=>l.replaceAll('"','').split(';'));
 for(const i of [9,10])assert.equal(lignes.reduce((s,l)=>s+Number(l[i]),0),12);
});
test('débits répétés, frais sur le brut et double cycle avec relecture',()=>{
 const cfg=structuredClone(c);
 cfg.vinted.frais_vendeur_pct.valeur=5;
 let e=venduPaye();
 for(const x of [1.50,2.50,8]){
   e=rembourser(e,1,x,D);
   e.articles=[articleDepuisLigne({...ligneDepuisArticle(e.articles[0]),id:1})];
 }
 assert.equal(bilan(e,cfg).tresorerie,95.40);
 e=rembourser(e,1,0,D,true);
 e=vendre(avancer(avancer(e,1,D),1,D),1,{prix:20,date:D});
 assert.equal(bilan(e,cfg).tresorerie,95.40);
 for(let i=0;i<3;i++)e=avancer(e,1,D);
 e=rembourser(e,1,3,D);
 const b=bilan(e,cfg);
 assert.equal(b.brut,32);assert.equal(b.remboursements,15);assert.equal(b.encaisse,17);
 assert.equal(b.fraisVinted,1.60);assert.equal(b.tresorerie,111.40);
 const lignes=exportCSV(e).split('\n').slice(1).map(l=>l.replaceAll('"','').split(';'));
 assert.deepEqual(lignes.filter(l=>l[5]==='encaissement').map(l=>Number(l[9])),[12,20]);
 assert.equal(lignes.reduce((s,l)=>s+Number(l[10]),0),15);
});
