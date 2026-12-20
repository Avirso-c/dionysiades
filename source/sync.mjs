// Passage entre la base (lignes Supabase) et l'état de l'application. Fonctions pures, testées.
const n = (x) => (x === null || x === undefined ? null : Number(x));
export function articleDepuisLigne(l) {
  return { ...(l.revision!=null?{revision:l.revision}:{}), ...(l.corrections?.length?{corrections:l.corrections}:{}), id: l.id, nom: l.nom, statut: l.statut, dateStatut: l.date_statut,
    achat: { prix: n(l.achat_prix), date: l.achat_date, origine: l.achat_origine, venteEstimee: n(l.vente_estimee) || 0, force: !!l.achat_force },
    vente: l.vente_prix === null || l.vente_prix === undefined ? null : { prix: n(l.vente_prix), date: l.vente_date } };
}
export function ligneDepuisArticle(a) {
  return { ...(a.corrections?{corrections:a.corrections}:{}), nom: a.nom, statut: a.statut, date_statut: a.dateStatut, achat_prix: a.achat.prix, achat_date: a.achat.date, achat_origine: a.achat.origine,
    vente_estimee: a.achat.venteEstimee || 0, achat_force: !!a.achat.force, vente_prix: a.vente ? a.vente.prix : null, vente_date: a.vente ? a.vente.date : null };
}
export function etatDepuisLignes({ apports = [], depenses = [], articles = [] }) {
  const parId = (a, b) => a.id - b.id;
  return { seq: articles.reduce((m, a) => Math.max(m, a.id), 0),
    apports: [...apports].sort(parId).map((a) => ({ montant: n(a.montant), date: a.date })),
    depenses: [...depenses].sort(parId).map((d) => ({ type: d.type, montant: n(d.montant), date: d.date, note: d.note || '' })),
    articles: [...articles].sort(parId).map(articleDepuisLigne) };
}
// Ce qui a changé entre deux états = les écritures à envoyer à la base.
export function ecritures(avant, apres) {
  const ops = [];
  for (const a of apres.apports.slice(avant.apports.length)) ops.push({ table: 'apports', type: 'insert', ligne: { montant: a.montant, date: a.date } });
  for (const d of apres.depenses.slice(avant.depenses.length)) ops.push({ table: 'depenses', type: 'insert', ligne: { type: d.type, montant: d.montant, date: d.date, note: d.note || '' } });
  const anciens = new Map(avant.articles.map((a) => [a.id, a]));
  for (const a of apres.articles) { const o = anciens.get(a.id);
    if (!o) ops.push({ table: 'articles', type: 'insert', ligne: ligneDepuisArticle(a) });
    else if (JSON.stringify(ligneDepuisArticle(o)) !== JSON.stringify(ligneDepuisArticle(a))) { const l = ligneDepuisArticle(a);
      ops.push({ table: 'articles', type: 'update', id: a.id, ...(o.revision!=null?{revision:o.revision}:{}), ligne: { ...(l.corrections?{corrections:l.corrections}:{}), statut: l.statut, date_statut: l.date_statut, vente_prix: l.vente_prix, vente_date: l.vente_date } }); } }
  return ops;
}
// Les réglages de la base remplacent ceux livrés avec l'application. Une clé inconnue de l'application est ignorée.
export function configAvecReglages(base, lignes) {
  const c = JSON.parse(JSON.stringify(base));
  for (const l of lignes) { if (!c[l.domaine] || typeof c[l.domaine] !== 'object' || !c[l.domaine][l.cle]) continue; const v = n(l.valeur); if (!Number.isFinite(v)) continue;
    const x = { valeur: v }; if (l.hypothese) x.hypothese = true; else { x.source = l.source; x.date = l.date_source; } if (l.note) x.note = l.note; c[l.domaine][l.cle] = x; }
  return c;
}
// Les tendances affichées = celles du jour le plus récent présent dans la base.
export function tendancesRecentes(lignes) {
  if (!lignes.length) return [];
  const d = lignes.reduce((m, l) => (l.date > m ? l.date : m), '');
  return lignes.filter((l) => l.date === d).map((l) => ({ nom: l.nom, recherche: l.recherche || l.nom, score: l.score, raison: l.raison, confiance: l.confiance, source: l.source, date: l.date })).sort((a, b) => b.score - a.score);
}
