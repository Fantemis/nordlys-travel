# Nordlys — Carnet de voyage en Norvège

Application web interactive pour préparer un circuit de huit jours en Norvège : itinéraires journaliers, transports, hébergements, estimation des dépenses, checklist et album multimédia.

## Essayer la démo publique

**[Ouvrir Nordlys en mode démonstration](https://fantemis.github.io/nordlys-travel/)**

La démo est interactive, sans compte, avec des données fictives et des modifications temporaires dans cet onglet. Elle ne contient pas le carnet personnel du propriétaire. Ne saisissez pas de données personnelles dans cette démo.

## Fonctionnalités

- Voyage éditorial en cinq chapitres à dérouler, avec photographies authentiques grand format, crédits, progression de lecture, vidéo et raccourcis vers les huit journées.
- Carnet de préparation séparé du récit, accessible à tout moment par le bouton « Le carnet ».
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

L’état de la démo est enregistré dans le stockage de session de l’onglet (`sessionStorage`), et n’est ni inclus dans le dépôt ni synchronisé avec un serveur. L’espace propriétaire distinct, authentifié côté serveur, utilise un stockage local indépendant sur son propre domaine ; il ne charge aucune donnée de voyage personnelle depuis le dépôt.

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

## Espace propriétaire (serveur séparé)

Le déploiement Vercel réservé au propriétaire utilise Auth.js, GitHub OAuth et l’identifiant numérique GitHub du compte autorisé. Aucune inscription et aucun autre compte ne sont acceptés par le serveur. Les pages, scripts et styles du carnet privé sont servis uniquement après vérification de la session ; les médias publics et sous licence restent accessibles depuis la démonstration.

Les paramètres sont définis uniquement dans les variables d’environnement Production du projet Vercel :

- `NORDLYS_ORIGIN` : origine HTTPS exacte et stable du projet Vercel.
- `NORDLYS_GITHUB_ID`, `NORDLYS_GITHUB_SECRET` : identifiants d’une application OAuth GitHub dédiée, avec URL de rappel `<origine>/api/auth/callback/github`. Ne pas activer Device Flow.
- `NORDLYS_AUTH_SECRET` : secret de session distinct (32 octets aléatoires encodés en base64url, au minimum 43 caractères).

Sans configuration complète, aucune page privée et aucune connexion ne sont disponibles. La session chiffrée Auth.js est limitée à huit heures, avec cookie Secure, HttpOnly et SameSite=Lax ; la connexion utilise state et PKCE, et la déconnexion protégée par CSRF. Aucun jeton GitHub ni donnée privée réelle n’est stocké dans le dépôt. La version propriétaire comporte des valeurs illustratives initiales à personnaliser, et ses modifications restent sur son domaine dans le navigateur, sans synchronisation.

Les fichiers statiques publiés sur GitHub Pages restent ceux du dossier `dist/`. Le projet Vercel doit utiliser `vercel.json` à la racine : son répertoire statique `owner-public/` ne contient aucune page du carnet.

## Équipe de développement Codex

Le dépôt inclut sept rôles spécialisés et leurs skills (architecture, UX, frontend, backend, QA, revue et DevOps), prêts à être utilisés dans la CLI Codex. Le coordinateur choisit les rôles pertinents, organise les modifications sans conflit et vérifie les tests et la revue avant publication.

Voir [le guide de l'équipe multi-agents](docs/agent-team.md) et [AGENTS.md](AGENTS.md) pour le démarrage, les prompts et les outils MCP optionnels Penpot, OpenPencil et Playwright. Les serveurs supplémentaires sont désactivés tant qu'ils ne sont pas explicitement activés.

```bash
python3 scripts/validate-agent-team.py
```
