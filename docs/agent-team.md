# Équipe multi-agents Nordlys (Codex)

**Démarrage.** Cloner le dépôt dans IntelliJ, puis ouvrir le terminal à sa racine. Installer une version récente de Codex et se connecter avec son compte ChatGPT (`codex login`), sans clé API. Faire confiance au projet uniquement après revue de sa configuration. Utiliser `codex` ; vérifier agents et outils disponibles avec `/subagents` et `/mcp`. Les agents personnalisés et les skills sont dans `.codex/agents/` et `.agents/skills/` ; voir [AGENTS.md](../AGENTS.md). L'intégration native de l'IDE peut dépendre de sa version ; la CLI dans le terminal est la référence.

Les agents héritent du modèle et du raisonnement choisis dans la session parent (voir `/model`), sans forcer une version qui pourrait manquer. Pour une tâche complexe, choisir Astra si disponible ; Sol pour les modifications simples. Les sous-agents consomment ton quota ChatGPT/Codex : la limite locale est de quatre fils simultanés, pas de sept processus permanents.

## Prompts prêts à l'emploi

- « Analyse Nordlys comme Tech Lead. Lance les spécialistes pertinents, propose des critères d'acceptation, puis fais une revue indépendante et rapporte les preuves. Ne modifie pas encore le code. »
- « Améliore le rendu de la section choisie, esprit éditorial aéré et mobile-first. Fais réaliser deux directions UX, compare-les, implémente la plus convaincante, exécute QA et fais relire par un agent indépendant. Livrer le diff et les captures, sans publier. »
- « Lance une campagne de rattrapage des tests E2E uniquement : inventorie les parcours et cas manquants, déduplique, priorise les risques, écris les tests, exécute toutes les suites, indique les cas non couvertibles. Ne change pas le comportement de l'application. »

## Outillage libre, sans abonnement Figma

| Outil | Rôle | Prérequis |
| --- | --- | --- |
| OpenAI Developer Docs MCP | Documentation officielle Codex/API | Connexion Internet |
| Penpot | Maquettes, design system, composants et tokens | Compte Penpot choisi par l'utilisateur, OAuth (ou instance auto-hébergée) |
| OpenPencil | Maquettes éditables locales et automation | Application ouverte et document autorisé |
| Playwright | Captures, interactions, E2E en navigateur | Chromium / dépendances locales |

Les trois MCP de design/navigateur sont **configurés mais désactivés** pour qu'un simple lancement Codex ne télécharge rien ni ne demande de connexion. Les paquets sont épinglés ; revoir les versions avant mise à jour. Pour le pilote, les tests Playwright sont déjà disponibles via le lockfile sans MCP supplémentaire.

### Penpot

[Mode d'emploi officiel](https://help.penpot.app/mcp/). Le serveur distant utilise OAuth :

1. Activer localement `mcp_servers.penpot.enabled` dans le fichier de configuration, ou passer `-c mcp_servers.penpot.enabled=true` à Codex.
2. `codex mcp login penpot`, puis autoriser dans le compte prévu.
3. Ouvrir un fichier de maquette fictive dans Penpot, bouton MCP → Connect ; demander d'abord une inspection en lecture seule. Les agents de design peuvent ensuite éditer la copie autorisée.
4. Pour une instance auto-hébergée, remplacer l'URL par celle de ton instance HTTPS /mcp/stream. Pas de clé dans le dépôt ou l'URL stockée.

### OpenPencil

[Documentation MCP](https://openpencil.dev/developers/mcp-server). Installer l'application open source depuis son site officiel, ouvrir un document de test, vérifier sa connexion MCP et la portée des dossiers autorisés. Utiliser un répertoire de maquettes **uniquement** (pas le dossier personnel, pas de coffre secret). Si nécessaire configurer `OPENPENCIL_MCP_ROOT` localement à un chemin absolu dédié, vérifier la portée dans l'application, conserver les tokens générés dans son stockage privé. Ne jamais contourner les demandes d'accès du serveur. L'activation `codex -c mcp_servers.openpencil.enabled=true` démarre le package épinglé, mais ne configure ni l'application ni ses autorisations.

### Playwright

D'abord utiliser le moteur existant :
```bash
npm ci --ignore-scripts
npx playwright install chromium
npm run check
npm run test:e2e
```

Pour inspection interactive MCP facultative, lancer `npm run serve` dans un terminal et `codex -c mcp_servers.playwright.enabled=true` dans l'autre. La configuration démarre Chromium isolé, sans profil personnel, sur la démo locale : http://127.0.0.1:4173/nordlys/. La liste d'origines limite les erreurs accidentelles, ce n'est pas un sandbox. Ne pas connecter le profil du navigateur personnel ni l'espace propriétaire. Ne pas enregistrer de secrets dans les traces ou captures. Les tests de CI restent la référence.

### En cas de MCP non connecté

L'agent UX peut concevoir et examiner un prototype HTML/CSS autonome dans un répertoire temporaire, hors `dist/`, puis utiliser les captures Playwright. Aucune publication, connexion ni dépense n'est requise. Les outils MCP sont partagés/hérités depuis le parent Codex, et les consignes limitent l'usage attendu mais ne constituent pas une barrière d'autorisation. Le parent contrôle les outils effectivement activés et les approvals.

## Validation

```bash
python3 scripts/validate-agent-team.py
npm run check
npm run test:e2e
```

Seul le code validé peut être proposé à la fusion. Le pilote installe les rôles et les règles, il ne change pas l'interface ni les portails actuels. Garder les maquettes, environnements, traces, captures authentifiées et clés hors du dépôt public.

Sources : [Sous-agents Codex](https://learn.chatgpt.com/docs/agent-configuration/subagents), [Configuration Codex](https://learn.chatgpt.com/docs/config-file/config-reference), [Skills](https://learn.chatgpt.com/docs/customization/overview), [Playwright MCP](https://github.com/microsoft/playwright-mcp), [Penpot](https://github.com/penpot/penpot), [OpenPencil](https://github.com/open-pencil/open-pencil).
