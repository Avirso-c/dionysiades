// Relevé du jour : ce qu'elle voit vraiment sur Vinted corrige les scores de l'agent.
export const NIVEAUX = ['peu', 'moyen', 'beaucoup'];
const jourN = (d) => Math.floor(Date.parse(d) / 864e5);
const mediane = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) * 50) / 100; };

// Quelle recherche faire aujourd'hui ? On tourne dans la liste pour tout couvrir, une par jour.
export function aRelever(tendances, releves, date) {
  if (!tendances.length) return null;
  const tri = [...tendances].sort((a, b) => b.score - a.score), k = jourN(date) % tri.length;
  const ordre = [...tri.slice(k), ...tri.slice(0, k)];
  return ordre.find((t) => !releves.some((r) => r.date === date && r.nom === t.nom)) || null;
}
export const faitAujourdhui = (releves, date) => releves.some((r) => r.date === date);

export function ajouterReleve(releves, { date, nom, offre, interet, prix }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error('Date invalide');
  if (!nom) throw new Error('Il manque l\'article');
  if (!NIVEAUX.includes(offre) || !NIVEAUX.includes(interet)) throw new Error('Choisis une réponse');
  if (!Number.isFinite(prix) || prix <= 0) throw new Error('Écris un prix');
  if (releves.some((r) => r.date === date && r.nom === nom)) throw new Error('Déjà relevé aujourd\'hui');
  return [...releves, { date, nom, offre, interet, prix: Math.round(prix * 100) / 100 }];
}

// Score corrigé par le réel. Beaucoup de cœurs et peu d'annonces = ça monte. Un seul relevé ne change rien.
export function synthese(tendance, releves, date, c) {
  const fen = c.releve.jours_fenetre.valeur, min = c.releve.min_releves.valeur, pts = c.releve.points_par_cran.valeur;
  const rs = releves.filter((r) => r.nom === tendance.nom && jourN(date) - jourN(r.date) >= 0 && jourN(date) - jourN(r.date) < fen);
  const confirme = rs.length >= min;
  const ecart = rs.length ? rs.reduce((s, r) => s + NIVEAUX.indexOf(r.interet) - NIVEAUX.indexOf(r.offre), 0) / rs.length : 0;
  const ajustement = confirme ? Math.round(ecart * pts) : 0;
  return { nom: tendance.nom, scoreAgent: tendance.score, nbReleves: rs.length, confirme, ajustement,
    score: Math.max(0, Math.min(100, tendance.score + ajustement)), prixCourant: rs.length ? mediane(rs.map((r) => r.prix)) : null };
}
export const classement = (tendances, releves, date, c) => tendances.map((t) => ({ ...t, ...synthese(t, releves, date, c) })).sort((a, b) => b.score - a.score);
