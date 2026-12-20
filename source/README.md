# Nacre 06 · qualification de la PWA

La racine contient la PWA compilée. Ce répertoire contient les sources modulaires, les migrations et les tests. Aucun déploiement dans la procédure ci-dessous. La fusion dans main déclenche GitHub Pages et reste soumise à autorisation.

## Reproduire les tests

Depuis source/, utiliser Python 3.12, Node 24, un moteur Docker actif et Chromium. Le script crée des conteneurs temporaires sur un réseau de test, lie les ports HTTP à la boucle locale et les supprime à la sortie. Les données commerciales sont des fixtures de test. Les ports 8765 et les ports Docker dynamiques doivent être libres.

```sh
npm ci --ignore-scripts
python3 -m pip install Pillow==11.3.0 playwright==1.55.0
python3 -m playwright install chromium
export CHROMIUM="$(python3 -c 'from playwright.sync_api import sync_playwright; print(sync_playwright().start().chromium.executable_path)')"
bash audits/ci.sh
```

Le script reconstruit les cinq fichiers en reprenant les deux paramètres publics déjà dans index.html. Il compare les octets, teste le JavaScript embarqué et exerce la compilation cloud avec le client Supabase installé par npm. Playwright redirige les requêtes vers Supabase Auth et PostgREST locaux. Aucune requête au projet hébergé. Le scénario mobile hors connexion utilise une compilation locale du même code sans configuration cloud. Les journaux sont écrits dans audits/. Pour un essai local seul, exécuter python3 build.py sans variables SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY puis python3 -m http.server 8765 -b 127.0.0.1 -d pwa.

## Base de qualification

Sur une base Supabase neuve de test, exécuter db/schema.sql et db/seed.sql une fois. Sur une copie de la base historique, contrôler les écarts de schéma et sauvegarder avant intervention. Appliquer db/006.sql, db/007.sql puis db/008.sql une seule fois. La fonction nacre_version() doit retourner 8 avec le rôle authenticated. Si la base de test a déjà reçu une version intermédiaire de 007 sans cette fonction, repartir de la sauvegarde initiale. Vérifier les invitations, OAuth et le lien magique avec des comptes de test autorisés. En cas d'échec, restaurer la sauvegarde dans une instance isolée et contrôler les soldes avant toute reprise.

## Périmètre

Le Veilleur et le Chasseur consomment des imports JSON validés par l’utilisateur. Le message standard se calcule localement. Le code-barres et le modèle de langue dépendent du navigateur. Sans ces API, le contrôle de luminosité et la saisie manuelle restent disponibles. Les rappels sont évalués à l’ouverture de l’accueil. Les tarifs et sources historiques doivent être vérifiés. Aucune validation Google OAuth, Samsung physique ou base hébergée ne découle des tests locaux.

## Vérification de la version 8

Avant migration, audits/schema-reference.sql permet de contrôler les métadonnées sur une copie de la base historique. Le test audits/stack.py compare les empreintes des définitions avec audits/reference.json. Un écart nécessite une analyse avant migration. La migration 008 crée nacre_prive, qui doit rester hors des schémas exposés par la Data API. Après migration, exécuter db/verification.sql comme propriétaire. Les cinq résultats doivent être vrais. En cas d’écart, suspendre la bascule et vérifier la restauration. Relancer les conseillers Supabase puis tester les connexions et les droits des membres sur la copie. Ne jamais intégrer de clé de service à la PWA.

En mode local, le journal vérifie sa dernière version avant chaque écriture. Les navigateurs prenant en charge Web Locks sérialisent aussi les écritures simultanées. Sur les autres navigateurs, utiliser un seul onglet. En cas de conflit, recharger puis vérifier le solde avant de ressaisir.
