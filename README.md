# Nordlys — Carnet de voyage en Norvège

Application web interactive pour préparer un circuit de huit jours en Norvège : itinéraires journaliers, transports, hébergements, estimation des dépenses, checklist et album multimédia.

## Fonctionnalités

- Tableau de bord du départ : dates, budget et avancement des réservations et préparatifs, avec accès directs.
- Programme jour par jour, étapes, variantes et parcours visuel ; lien entre chaque journée et son plan météo.
- Liens vers les informations officielles des transports et hébergements.
- Objectif budgétaire ajustable par voyageur, répartition visuelle des dépenses, sous-totaux par catégorie, scénarios de devis et conversion NOK/EUR.
- Suivi manuel des réservations et calendrier d'échéances exportable au format `.ics`.
- Checklist, notes privées par défaut à l'impression et mise en page imprimable.
- Galerie interactive de 25 photographies et une vidéo, ainsi que 7 liens médias complémentaires, avec filtres, favoris et provenance des médias.
- Mise en page responsive, commandes natives, prise en compte de la préférence de réduction des animations.

## Démarrage local

Aucun paquet ni serveur applicatif à installer. L'application utilise HTML5, CSS et JavaScript natif.

```bash
python3 -m http.server 8000 --directory dist
```

Ouvrir <http://localhost:8000/>. Sous Windows, utiliser `py` si `python3` n'est pas disponible. Pour héberger le site sur un serveur statique, servir le dossier `dist/`.

## Organisation

```text
dist/
  index.html       # Structure de la page
  app.js           # Itinéraire, budget, réservations, préparatifs
  media.js         # Galerie et visionneuse
  media-data.js    # Catalogue, crédits et licences des médias
  base.css         # Styles de base
  enhancements.css # Composants interactifs
  immersive.css    # Présentation et galeries
  photos/          # Photos WebP optimisées
  videos/          # Vidéos MP4 et affiches WebP
```

## Vérification

Les tests de fumée du JavaScript, exécutables avec Node.js 20 ou ultérieur, vérifient la navigation, le budget, le stockage local, le calendrier dynamique et l’existence des médias :

```bash
node --test tests/smoke.test.cjs
```

## Données et limites

L'état (objectif budgétaire et estimations modifiés, réservations, notes, liste de tâches et favoris) est enregistré dans le stockage local du navigateur (`localStorage`, comprenant la date si l’utilisateur en définit une). Il n'est ni inclus dans le dépôt, ni synchronisé avec un serveur. Lors d'un changement de navigateur ou de domaine, l'état ne suit pas automatiquement.

Le circuit, les catégories de logements et les tarifs affichés sont des exemples de démonstration fictifs. L'utilisateur peut choisir sa date de départ et exporter des rappels calendaires calculés à titre indicatif. Aucun devis ni réservation personnelle ni date de voyage réelle ne figure dans cette version publique. L'application ne réserve, n'achète ni ne vérifie de billets en temps réel ; toujours confirmer les conditions auprès des opérateurs.

## Crédits

Les fichiers distribués proviennent de Wikimedia Commons. Les médias Pexels sont proposés uniquement sous forme de liens externes, sans redistribution des fichiers dans le dépôt. Les auteurs, sources, licences et modifications sont indiqués dans [CREDITS.md](CREDITS.md), dans `dist/media-data.js` et dans l'interface. Les médias ne sont pas couverts par une éventuelle licence du code. Leur réutilisation est soumise à leurs licences respectives ; les médias sous CC BY-SA adaptés sont partagés selon la licence indiquée. Respecter les [conditions de Pexels](https://www.pexels.com/terms-of-service/) lors de l’utilisation de ces liens.

Cette copie ne contient pas les métadonnées de déploiement, les historiques Git du service d'origine, ni des identifiants d'accès.

## Développement, intégration et déploiement continus

Le site lui-même reste statique et sans dépendance d’exécution. Les outils de développement (Node.js 24, ESLint, Playwright) sont verrouillés via `package-lock.json` :

```bash
npm ci --ignore-scripts
npm run check
npx playwright install chromium
npm run test:e2e
```

Sur Linux, utiliser `npx playwright install --with-deps chromium` si les bibliothèques système du navigateur manquent. `npm run serve` lance le serveur de développement à <http://127.0.0.1:4173/nordlys/>. Les tests E2E utilisent un navigateur neuf par test et vérifient les interactions réelles sur Chromium desktop et mobile émulé, y compris les routes relatives, le budget, le téléchargement ICS, la galerie et les notes. Les diagnostics sont consultables via le rapport Playwright et ne contiennent que des données fictives de test.

Chaque pull request ciblant `main` et chaque push sur `main` déclenche le workflow `.github/workflows/ci-cd.yml` : analyse, tests JavaScript, parcours E2E, rapport. Les actions GitHub officielles sont épinglées à leurs SHA ; Dependabot propose des mises à jour régulières. Le déploiement n’est jamais déclenché depuis une pull request et aucun secret utilisateur n’est requis.

### Activer GitHub Pages (facultatif)

1. Dans **Settings → Pages**, sélectionner **GitHub Actions** comme source.
2. Dans **Settings → Secrets and variables → Actions → Variables**, créer `PAGES_ENABLED` avec la valeur `true`.
3. Dans **Actions**, lancer le workflow **CI / CD Nordlys** sur `main` (ou pousser une modification sur `main`). Une fois les contrôles réussis, `dist/` est publié sur l’adresse GitHub Pages indiquée par le job de déploiement.
4. Ne jamais copier les données, réservations, identifiants ou dates de voyage d'un carnet privé vers cette démonstration publique. Il est recommandé de protéger `main` en exigeant le contrôle « Lint, unit and end-to-end » avant la fusion, et l’environnement `github-pages` pour n'autoriser que la branche `main`.

Le dépôt peut fonctionner sans Pages : le pipeline de vérification reste actif lorsque `PAGES_ENABLED` n’est pas défini.
