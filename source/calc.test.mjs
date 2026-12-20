import test from 'node:test'; import assert from 'node:assert/strict';
import { gainArticle, feu, prixAchatMax, repartitionCapital, bilanCycle, ventesPourObjectif, config } from './calc.mjs';
test('gain : achat 5, vente 15', () => { const g = gainArticle({ achat: 5, vente: 15 });
  assert.equal(g.cotisations, 1.85); assert.equal(g.gain, 7.86); assert.equal(g.roiPct, 148); });
test('cotisations sur le prix de vente, pas sur le gain', () => assert.equal(gainArticle({ achat: 0, vente: 100 }).cotisations, 12.3));
test('montant négatif refusé', () => assert.throws(() => gainArticle({ achat: -1, vente: 10 })));
test('montant non numérique refusé', () => assert.throws(() => gainArticle({ achat: NaN, vente: 10 })));
test('feu vert', () => assert.equal(feu({ achat: 5, vente: 15, stockTotal: 200 }).couleur, 'vert'));
test('feu orange', () => assert.equal(feu({ achat: 8, vente: 15, stockTotal: 200 }).couleur, 'orange'));
test('feu rouge : gain trop faible', () => assert.equal(feu({ achat: 12, vente: 15, stockTotal: 200 }).couleur, 'rouge'));
test('feu rouge : dépasse le maximum par article même si rentable', () => assert.equal(feu({ achat: 25, vente: 100, stockTotal: 200 }).couleur, 'rouge'));
test('vente à perte = rouge', () => assert.equal(feu({ achat: 10, vente: 5, stockTotal: 200 }).couleur, 'rouge'));
test('prix achat max reste au vert', () => { const a = prixAchatMax({ vente: 15 }); assert.equal(a, 6);
  assert.equal(feu({ achat: a, vente: 15, stockTotal: 200 }).couleur, 'vert'); assert.notEqual(feu({ achat: a + 0.5, vente: 15, stockTotal: 200 }).couleur, 'vert'); });
test('répartition des 100 €', () => { const r = repartitionCapital();
  assert.deepEqual([r.transport, r.materiel, r.reserve, r.stock, r.maxParArticle], [20.4, 10, 20, 49.6, 4.96]);
  assert.equal(r.transport + r.materiel + r.reserve + r.creation + r.stock, r.total); });
test('capital trop petit refusé', () => { const c = structuredClone(config); c.depart.capital_total_eur.valeur = 30; assert.throws(() => repartitionCapital(c)); });
test('cycle : tout vendu', () => assert.deepEqual(bilanCycle({ achat: 4, vente: 12 }), { nb: 12, vendus: 12, depense: 72, encaisse: 126.24, resultat: 54.24 }));
test('cycle : 70 % vendu', () => assert.equal(bilanCycle({ achat: 4, vente: 12, partVendue: 0.7 }).resultat, 12.16));
test('cycle : 40 % vendu = perte', () => assert.equal(bilanCycle({ achat: 4, vente: 12, partVendue: 0.4 }).resultat, -29.92));
test('article à 5 € refusé avec 100 € de capital', () => assert.equal(feu({ achat: 5, vente: 15, stockTotal: repartitionCapital().stock }).couleur, 'rouge'));
test('ventes pour 1000 € par mois', () => assert.equal(ventesPourObjectif({ objectifMensuel: 1000, achat: 5, vente: 15 }), 128));
test('objectif impossible si gain nul', () => assert.equal(ventesPourObjectif({ objectifMensuel: 1000, achat: 15, vente: 15 }), Infinity));
test('chaque chiffre de la config a une source datée ou est marqué hypothèse', () => {
  for (const [s, bloc] of Object.entries(config)) if (typeof bloc === 'object') for (const [k, x] of Object.entries(bloc))
    assert.ok((x.source && x.date) || x.hypothese === true, `${s}.${k}`); });
