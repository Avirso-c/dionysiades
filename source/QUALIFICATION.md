# Rapport de qualification Nacre 06

La [première exécution complète réussie](https://github.com/Avirso-c/dionysiades/actions/runs/50663786317) concerne 2890034. Les exécutions suivantes sont visibles sous Checks dans la PR. Le workflow conserve les journaux, les empreintes des fichiers et une capture. Les tests ne demandent aucun identifiant distant.

| Contrôle | Résultat observé sur 2890034 |
|---|---|
| Comparaison entre compilation et dépôt | HTML, manifeste, service worker et deux icônes identiques |
| Node | 120 tests réussis, dont le double cycle de vente avec débits partiels répétés, CSV et frais |
| Intégration du JavaScript compilé | 54 contrôles réussis avec DOM et stockage simulés |
| PGlite | 29 contrôles réussis |
| PostgreSQL 16, Supabase Auth et PostgREST locaux | Sauvegarde, restauration sur copie synthétique, migrations, tests des rôles et achat concurrent réussis |
| Persistance | Quatre corrections relues depuis un autre compte, reprise après écriture sans débit en double, refus hors ligne |
| Chromium tactile | Quatre dimensions, vérification du focus des titres et réduction des animations, photo relue après rechargement, cache hors connexion local |
| Guide | 60 destinations, import puis comparaison et transfert sans débit automatique |

Les scénarios de coupure et de schéma incomplet sont provoqués par le routeur de test. L'authentification locale utilise des mots de passe temporaires et la confirmation locale automatique. Elle ne prouve ni la bonne livraison d'un courriel ni le fonctionnement OAuth hébergé. La copie de restauration contient des données de test et ne contient aucune donnée utilisateur.

Les contrôles d'accessibilité automatisés et l'essai sans BarcodeDetector ni LanguageModel sont ajoutés après 2890034. Les dégradés nécessitent une appréciation manuelle du contraste. Les appareils physiques, la conformité métier et l'autorisation des sources restent à vérifier. Les 60 fiches sont une organisation proposée des parcours. La correspondance avec toutes les maquettes n'est pas établie.

**Maintenir la PR en brouillon.** Qualification sur la véritable préproduction, revue finale et autorisation expresse restent nécessaires avant fusion.

## Extension de la qualification pour 008

La suite actuelle utilise PostgreSQL 17 et compare les empreintes des colonnes, contraintes, politiques, fonctions et du déclencheur d’inscription avant migration. La restauration synthétique est suivie des migrations 006 à 008 et du diagnostic db/verification.sql. Les 33 scénarios PGlite incluent des droits hérités à retirer et le contrôle de l’auteur des visites.

La revue indépendante a identifié deux cas à couvrir dans le journal local. Un onglet périmé doit masquer les offres jusqu’au rechargement. Une sauvegarde contenant un montant non numérique doit être préservée sans écrasement. Le contrôle tactile à 390 px exerce ces cas et le refus d’écriture faute de place. Les résultats pour la révision courante sont dans l’artefact qualification-nacre du workflow. Ces essais ne modifient aucune base distante.
