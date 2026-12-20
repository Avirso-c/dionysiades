// Carte : où acheter en vrai. Données ouvertes (OpenStreetMap, « Que faire à Paris »), mises en forme ici.
export const GENRES = { friperie: 'Friperie', solidaire: 'Boutique solidaire', bebe: 'Bébé et enfant', evenement: 'Vide-grenier, braderie' };
export const REQUETE_OSM = '[out:json][timeout:25];(nwr["shop"~"second_hand|charity"](48.80,2.22,48.91,2.47);nwr["shop"="clothes"]["second_hand"="only"](48.80,2.22,48.91,2.47););out center tags 500;';
const BEBE = /b[ée]b[ée]|enfant|kid|baby|pu[ée]ricult|junior|petit/i;
export function lieuxDepuisOSM(elements) {
  const vus = new Set(), out = [];
  for (const e of elements || []) { const t = e.tags || {}, lat = e.lat ?? (e.center && e.center.lat), lon = e.lon ?? (e.center && e.center.lon), nom = (t.name || '').trim();
    if (!nom || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const cle = nom.toLowerCase() + '|' + lat.toFixed(4) + '|' + lon.toFixed(4); if (vus.has(cle)) continue; vus.add(cle);
    const adresse = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ') + (t['addr:postcode'] ? (t['addr:street'] ? ', ' : '') + t['addr:postcode'] : '');
    out.push({ id: 'osm/' + e.type + '/' + e.id, nom, genre: BEBE.test(nom + ' ' + (t.clothes || '') + ' ' + (t.description || '')) ? 'bebe' : t.shop === 'charity' ? 'solidaire' : 'friperie', adresse: adresse.trim(), lat, lon }); }
  return out.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}
const EVT = /vide[- ]?grenier|brocante|braderie|puces|vide[- ]?dressing|troc/i;
export function evenementsDepuisParis(resultats, aujourdhui) {
  const out = [];
  for (const r of resultats || []) { const ll = r.lat_lon || {}, fin = (r.date_end || r.date_start || '').slice(0, 10), deb = (r.date_start || '').slice(0, 10);
    if (!r.title || !EVT.test(r.title) || !Number.isFinite(ll.lat) || !Number.isFinite(ll.lon) || !fin || fin < aujourdhui) continue;
    const fr = (d) => d.split('-').reverse().slice(0, 2).join('/');
    out.push({ id: 'evt/' + r.id, nom: r.title.trim(), genre: 'evenement', adresse: [r.address_name, r.address_street, r.address_zipcode].filter(Boolean).join(', '), lat: ll.lat, lon: ll.lon, debut: deb, fin, quand: deb && deb !== fin ? 'Du ' + fr(deb) + ' au ' + fr(fin) : 'Le ' + fr(fin), url: /^https:\/\/[^\s"'<>]+$/.test(r.url || '') ? r.url : null }); }
  return out.sort((a, b) => (a.debut < b.debut ? -1 : 1));
}
export const filtrerLieux = (lieux, filtre) => (filtre === 'tout' ? lieux : lieux.filter((l) => l.genre === filtre));
// Combien emporter pour une sortie : une part de l'argent disponible selon le type de lieu, jamais l'argent de secours.
export function budgetVisite(disponible, maxParArticle, c, genre = 'friperie') {
  const pct = (c.carte['budget_' + genre + '_pct'] || c.carte.budget_friperie_pct).valeur, dispo = Math.max(0, disponible), emporter = Math.floor(dispo * Math.max(0,Math.min(pct,100)) / 100);
  return { emporter, ideal: Math.round(maxParArticle * 100) / 100, articles: maxParArticle > 0 ? Math.floor(emporter / maxParArticle) : 0 };
}
const rad = (d) => d * Math.PI / 180;
export function distanceKm(a, b) { const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon), h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10; }
