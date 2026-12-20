import test from 'node:test'; import assert from 'node:assert/strict'; import { config as c } from './calc.mjs';
import { lieuxDepuisOSM, evenementsDepuisParis, filtrerLieux, budgetVisite, distanceKm } from './carte.mjs';
const OSM = [{ type: 'node', id: 1, lat: 48.85, lon: 2.37, tags: { name: 'Boutique Rebelles', shop: 'charity', 'addr:street': 'Rue du Chemin Vert', 'addr:housenumber': '12', 'addr:postcode': '75011' } },
  { type: 'way', id: 2, center: { lat: 48.86, lon: 2.27 }, tags: { name: 'Troc de la Muette', shop: 'clothes', second_hand: 'only' } },
  { type: 'node', id: 3, lat: 48.84, lon: 2.3, tags: { shop: 'second_hand' } }, { type: 'node', id: 4, tags: { name: 'Sans position', shop: 'second_hand' } },
  { type: 'node', id: 5, lat: 48.87, lon: 2.35, tags: { name: 'Bébé Troc', shop: 'second_hand' } }, { type: 'node', id: 6, lat: 48.87, lon: 2.35, tags: { name: 'Bébé Troc', shop: 'second_hand' } }];
test('lieux : sans nom ou sans position écartés, doublons retirés', () => assert.deepEqual(lieuxDepuisOSM(OSM).map((l) => l.nom), ['Bébé Troc', 'Boutique Rebelles', 'Troc de la Muette']));
test('lieux : genre et adresse', () => { const l = lieuxDepuisOSM(OSM); assert.equal(l[0].genre, 'bebe'); assert.equal(l[1].genre, 'solidaire'); assert.equal(l[1].adresse, '12 Rue du Chemin Vert, 75011'); assert.equal(l[2].genre, 'friperie'); assert.equal(l[2].lat, 48.86); });
test('lieux : données vides ou cassées acceptées', () => { assert.deepEqual(lieuxDepuisOSM(null), []); assert.deepEqual(lieuxDepuisOSM([{}]), []); });
const P = [{ id: 'a', title: 'Braderie MIAA le 6 décembre', date_start: '2026-12-06T10:00:00+00:00', date_end: '2026-12-06T18:00:00+00:00', address_name: "Centre Anim' Mercoeur", address_zipcode: '75011', lat_lon: { lat: 48.85, lon: 2.38 }, url: 'https://www.paris.fr/evenements/x' },
  { id: 'b', title: 'Films « Le Petit Monde de Léo »', date_start: '2026-12-22T10:15:00+00:00', date_end: '2026-12-22T11:00:00+00:00', lat_lon: { lat: 48.87, lon: 2.35 } },
  { id: 'c', title: 'Grand vide-grenier du quartier', date_start: '2026-11-01T08:00:00+00:00', date_end: '2026-11-01T18:00:00+00:00', lat_lon: { lat: 48.87, lon: 2.35 } },
  { id: 'd', title: 'Braderie de Noël', date_start: '2026-12-05T14:00:00+00:00', date_end: '2026-12-06T17:30:00+00:00', lat_lon: { lat: 48.88, lon: 2.34 }, url: 'javascript:alert(1)' }];
test('événements : seulement brocantes et braderies à venir, triés par date', () => { const e = evenementsDepuisParis(P, '2026-11-26'); assert.deepEqual(e.map((x) => x.id), ['evt/d', 'evt/a']); assert.equal(e[0].quand, 'Du 05/12 au 06/12'); assert.equal(e[1].quand, 'Le 06/12'); });
test('événements : lien dangereux retiré', () => { const e = evenementsDepuisParis(P, '2026-11-26'); assert.equal(e[0].url, null); assert.equal(e[1].url, 'https://www.paris.fr/evenements/x'); });
test('filtre par genre', () => { const l = lieuxDepuisOSM(OSM); assert.equal(filtrerLieux(l, 'tout').length, 3); assert.deepEqual(filtrerLieux(l, 'solidaire').map((x) => x.nom), ['Boutique Rebelles']); });
test('budget d\'une sortie : 30 % du disponible en boutique solidaire, arrondi vers le bas', () => assert.deepEqual(budgetVisite(49.6, 4.96, c, 'solidaire'), { emporter: 14, ideal: 4.96, articles: 2 }));
test('budget d\'une sortie : plus pour un vide-grenier, moins pour une friperie', () => { assert.equal(budgetVisite(49.6, 4.96, c, 'evenement').emporter, 19); assert.equal(budgetVisite(49.6, 4.96, c, 'friperie').emporter, 9); assert.equal(budgetVisite(49.6, 4.96, c, 'inconnu').emporter, 9); });
test('budget d\'une visite : rien à emporter si la caisse est vide', () => assert.deepEqual(budgetVisite(-5, 0, c), { emporter: 0, ideal: 0, articles: 0 }));
test('distance entre deux points de Paris', () => assert.equal(distanceKm({ lat: 48.8566, lon: 2.3522 }, { lat: 48.8738, lon: 2.295 }), 4.6));
