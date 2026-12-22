// « Regarde cette annonce » : combien offrir, jusqu'où aller, et le message à envoyer. Règles simples, toutes dans la config.
const bas50 = (n) => Math.floor(n * 2 + 1e-9) / 2;
const arr2 = (n) => Math.round(n * 100) / 100;
export const ANCIENNETES = ['aujourdhui', 'jours', 'mois'];
// Ce que l'article coûte vraiment : sur Vinted l'acheteur paie des frais en plus du prix, plus le port.
export function coutReel(prix, plateforme, port, c) {
  return arr2(plateforme === 'vinted' ? prix * (1 + c.vinted.frais_acheteur_pct.valeur / 100) + c.vinted.frais_acheteur_fixe_eur.valeur + port : prix + port);
}
export function analyserAnnonce({ prix, port = 0, plateforme = 'vinted', anciennete = 'jours', revente, maxParArticle = null, disponible = null }, c, gainArticle) {
  for (const [n, v] of [['Prix', prix], ['Prix de revente', revente]]) if (!Number.isFinite(v) || v <= 0) throw new Error(n + ' : écris un nombre');
  if (!Number.isFinite(port) || port < 0) throw new Error('Frais de port : écris un nombre');
  if (!ANCIENNETES.includes(anciennete)) throw new Error('Choisis depuis quand l\'annonce est en ligne');
  const g = (p) => gainArticle({ achat: coutReel(p, plateforme, port, c), vente: revente }, c);
  // Budget idéal = conseil. On peut le dépasser pour une pépite (mise au moins quadruplée), jamais au-delà de l'argent disponible.
  const pepite = (p) => { const k = coutReel(p, plateforme, port, c); return maxParArticle !== null && k > maxParArticle && g(p).roiPct >= c.nego.pepite_roi_min_pct.valeur && (disponible === null || k <= disponible); };
  const vert = (p) => { const x = g(p); return (disponible === null || coutReel(p, plateforme, port, c) <= disponible) && x.gain >= c.feux.vert_gain_min_eur.valeur && x.roiPct >= c.feux.vert_roi_min_pct.valeur && (maxParArticle === null || coutReel(p, plateforme, port, c) <= maxParArticle || pepite(p)); };
  if(prix>99999999.99 || revente>99999999.99 || port>99999999.99) throw Error('Montant hors format.');
  let bas=0,haut=Math.floor(prix*2);
  while(bas<haut){ const milieu=Math.ceil((bas+haut)/2); if(vert(milieu/2)) bas=milieu; else haut=milieu-1; }
  let prixMax=bas/2;
  const remise = c.nego['remise_' + anciennete + '_pct'].valeur, plancher = prix * (1 - c.nego.remise_max_pct.valeur / 100);
  const souhait = Math.min(prix, Math.max(0.5, bas50(prix * (1 - remise / 100))));
  let verdict, offre = null; const raisons = [];
  if (vert(prix)) { prixMax = prix; verdict = 'acheter'; offre = souhait; raisons.push('Même au prix affiché, tu gagnes assez.'); raisons.push('Demande quand même un petit geste.'); }
  else if (prixMax > 0 && prixMax >= plancher - 1e-9) { verdict = 'negocier'; offre = Math.min(souhait, prixMax); raisons.push('Au prix affiché, tu ne gagnes pas assez.'); if (maxParArticle !== null && coutReel(prix, plateforme, port, c) > maxParArticle) raisons.push('Il dépasse ton maximum par article.'); }
  else { verdict = 'passer'; raisons.push(prixMax > 0 ? 'Il faudrait une trop grosse remise.' : 'Même très négocié, tu ne gagnes pas assez.'); }
  if (plateforme === 'vinted') raisons.push('Vinted ajoute ses frais au prix : je les ai comptés.');
  const estPepite = offre !== null && (pepite(offre) || (verdict === 'acheter' && pepite(prix))); if (estPepite) raisons.push('C\'est une pépite : même au-dessus de ton budget idéal, ça vaut le coup.');
  const fin = offre === null ? null : g(offre);
  return { verdict, offre, prixMax, coutAffiche: coutReel(prix, plateforme, port, c), coutOffre: offre === null ? null : coutReel(offre, plateforme, port, c), gainOffre: fin ? fin.gain : null, gainAffiche: g(prix).gain, pepite: estPepite, raisons };
}
const eurTxt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + ' €';
// Message poli, court, honnête : pas de fausse raison, pas de pression.
export function messageOffre({ nom, offre, anciennete, verdict }) {
  const article = (nom || 'article').trim();
  if (verdict === 'acheter') return 'Bonjour, votre annonce « ' + article + ' » m\'intéresse. Accepteriez-vous ' + eurTxt(offre) + ' ? Merci et bonne journée !';
  const debut = anciennete === 'mois' ? 'Bonjour, je vois que votre annonce « ' + article + ' » est en ligne depuis un moment. ' : 'Bonjour, votre annonce « ' + article + ' » m\'intéresse. ';
  return debut + 'Seriez-vous d\'accord pour ' + eurTxt(offre) + ' ? Merci et bonne journée !';
}
// Un lien n'est accepté que s'il est en https : jamais de lien fabriqué qui exécuterait du code.
export const lienSur = (s) => (/^https:\/\/[^\s"'<>]+$/.test((s || '').trim()) ? s.trim() : null);
