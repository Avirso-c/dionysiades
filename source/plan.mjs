// Plan de démarrage sur 30 jours. Une étape = une seule chose à faire.
// cout : clé de la config (montant sourcé ou hypothèse) ou null = gratuit ou inconnu, dit dans coutTexte.
export const ETAPES = [
  { id: 'entreprise', semaine: 1, titre: 'Crée ton entreprise.', pourquoi: 'Sans entreprise, tu n\'as pas le droit d\'acheter pour revendre.', coutTexte: 'Prix à vérifier.', minutes: 45, lien: 'https://formalites.entreprises.gouv.fr', source: 'https://www.economie.gouv.fr/entreprises/comment-creer-une-micro-entreprise' },
  { id: 'siret', semaine: 1, titre: 'Note ton numéro SIRET.', pourquoi: 'Vinted et la préfecture te le demandent.', coutTexte: 'Gratuit.', minutes: 5, source: 'https://www.vinted.fr/pro' },
  { id: 'declaration', semaine: 1, titre: 'Déclare ton activité de revente.', pourquoi: 'C\'est obligatoire avant ton premier achat.', coutTexte: 'Prix à vérifier.', minutes: 20, lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/F39552', source: 'https://entreprendre.service-public.gouv.fr/vosdroits/F39552' },
  { id: 'vintedpro', semaine: 1, titre: 'Crée ton compte Vinted Pro.', pourquoi: 'Vinted peut bloquer un vendeur pro non déclaré.', coutTexte: 'Gratuit.', minutes: 15, lien: 'https://www.vinted.fr/pro', source: 'https://www.vinted.fr/pro' },
  { id: 'materiel', semaine: 1, titre: 'Achète ton matériel.', pourquoi: 'Il te faut du ruban adhésif et un mètre.', cout: ['depart', 'materiel_eur'], minutes: 30 },
  { id: 'tri', semaine: 1, titre: 'Choisis 10 affaires à toi à vendre.', pourquoi: 'Tu apprends à vendre sans dépenser d\'argent.', coutTexte: 'Gratuit.', minutes: 60 },
  { id: 'photos', semaine: 1, titre: 'Publie tes 3 premiers articles.', pourquoi: 'Tu t\'entraînes aux photos et aux annonces.', coutTexte: 'Gratuit.', minutes: 60 },
  { id: 'reste', semaine: 2, titre: 'Publie tes 7 autres articles.', pourquoi: 'Plus d\'articles en ligne, plus de chances de vendre.', coutTexte: 'Gratuit.', minutes: 120 },
  { id: 'messages', semaine: 2, titre: 'Réponds aux acheteurs chaque jour.', pourquoi: 'Une réponse rapide aide à vendre.', coutTexte: 'Gratuit.', minutes: 15 },
  { id: 'colis', semaine: 2, titre: 'Envoie ton premier colis.', pourquoi: 'Tu apprends à emballer et à déposer.', coutTexte: 'L\'acheteur paie l\'envoi.', minutes: 30, source: 'https://www.vinted.fr/help/342' },
  { id: 'achat1', semaine: 3, titre: 'Fais ton premier achat test.', pourquoi: 'Un seul article, pour vérifier que les feux marchent.', coutTexte: 'Jamais plus que le maximum par article.', minutes: 90 },
  { id: 'achats', semaine: 3, titre: 'Achète plusieurs articles en un seul trajet.', pourquoi: 'Un trajet pour un seul article coûte trop cher.', cout: ['transport', 'ticket_metro_eur'], coutTexte: 'par ticket, plus les articles.', minutes: 180 },
  { id: 'prix', semaine: 4, titre: 'Baisse le prix de ce qui dort.', pourquoi: 'Un article invendu bloque ton argent.', coutTexte: 'Gratuit.', minutes: 20 },
  { id: 'urssaf', semaine: 4, titre: 'Déclare tes ventes à l\'Urssaf.', pourquoi: 'C\'est obligatoire, même pour une petite somme.', coutTexte: 'Les cotisations déjà mises de côté.', minutes: 15, lien: 'https://www.autoentrepreneur.urssaf.fr', source: 'https://entreprendre.service-public.gouv.fr/vosdroits/F37353' },
  { id: 'bilan', semaine: 4, titre: 'Fais le bilan avec Cyrille.', pourquoi: 'On décide : continuer, changer, ou arrêter.', coutTexte: 'Gratuit.', minutes: 30 },
];
export const AVANT_ACHAT = ['entreprise', 'siret', 'declaration', 'vintedpro'];
export const prochaineEtape = (faites) => ETAPES.find((e) => !faites.includes(e.id)) || null;
export const achatsAutorises = (faites) => AVANT_ACHAT.every((id) => faites.includes(id));
export const avancement = (faites) => { const n = ETAPES.filter((e) => faites.includes(e.id)).length; return { faites: n, total: ETAPES.length, pct: Math.round(n / ETAPES.length * 100) }; };
// On ne peut valider que l'étape en cours : pas de saut.
export function valider(faites, id) { const p = prochaineEtape(faites); if (!p || p.id !== id) throw new Error('Fais d\'abord l\'étape en cours'); return [...faites, id]; }
