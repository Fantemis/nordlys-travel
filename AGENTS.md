# Nordlys — équipe de développement Codex

Le parent Codex est le coordinateur : il porte l'intégration et la décision finale. Cette équipe est configurable, pas un service qui tourne en permanence. Les sept spécialistes travaillent par mandat explicite, sans délégation en cascade.

## Invariants du produit

- Application statique HTML/CSS/JS : ne pas réécrire le stack sans besoin validé. Récit visuel immersif (grandes photos authentiques, espace, scroll et chapitres), carnet séparé et fonctions existantes préservées.
- `dist/` est la démonstration **publique et fictive** (GitHub Pages). Aucune donnée personnelle, vraie réservation, date de voyage personnelle, secret ou identité connectée ne doit y être copiée.
- `server/` et `api/owner.mjs` protègent l'espace propriétaire distinct sur Vercel. Ne jamais désactiver l'authentification, assouplir la whitelist ni transformer un refus serveur en simple contrôle visuel. Configuration manquante = accès refusé.
- Garder les crédits et licences des médias (`CREDITS.md`), utiliser uniquement des photos réelles vérifiables et autorisées.
- Conserver les changements de l'utilisateur ; ne pas effacer de données, écrire de secrets, ajouter de service payant ou activer une publication non demandée.

## Workflow des agents

Pour toute refonte, fonctionnalité transversale, audit ou bug complexe, lancer les spécialistes pertinents. Un correctif simple peut être traité directement. Lire le skill concerné, les sources et tests avant de donner un mandat.

| Agent Codex | Skill | Sortie attendue |
| --- | --- | --- |
| `tech_lead` | `team-orchestration` | plan, critères, fichiers et enjeux |
| `ux_designer` | `ux-design` | parcours, maquette/prototype et critères UI |
| `frontend_engineer` | `frontend-quality` | implémentation et preuves responsive |
| `backend_engineer` | `backend-safety` | contrats, tests et sécurité |
| `qa_engineer` | `qa-validation` | matrice de cas et tests exécutés |
| `code_reviewer` | `independent-review` | findings priorisés avec preuves |
| `devops_engineer` | `release-gate` | rapport CI/CD et préparation release |

1. Observer le code et définir les critères. Demander l'architecture et le design si nécessaires, et l'audit des tests en parallèle.
2. Le coordinateur attribue des ensembles de fichiers disjoints ou séquence les modifications. Une seule personne écrit un fichier donné à la fois. Les agents d'exploration, design et revue ne modifient pas le produit. Pas de commits/push/déploiements par les enfants.
3. Faire réaliser les modifications par les spécialistes utiles, puis exécuter les tests. QA et revue rendent des preuves indépendantes après intégration. Réparer les points bloquants et rejouer les contrôles.
4. Livrer un bilan avec critères vérifiés, diff, tests réels, captures de produit et risques résiduels. Publier seulement si demandé, revue et tests verts, et cible explicitement identifiée. En cas de blocage, exposer les faits et la prochaine action.
5. Chaque retour doit indiquer rôle, périmètre, fichiers touchés, résultats exacts, commandes, éventuels blocages. Ne pas lancer les sept rôles à chaque tâche : quatre fils concurrents maximum, en phases ; choisir un seul agent quand c'est suffisant.

## Contrôles de livraison

- `npm ci --ignore-scripts` puis `npm run check`.
- `npx playwright install chromium` si nécessaire puis `npm run test:e2e`.
- `npm run serve` : http://127.0.0.1:4173/nordlys/ (test fictif local).
- `python3 scripts/validate-agent-team.py` : vérifier la configuration Codex.
- UI : captures 390×844 et 1440×900, vérification à 320 et 768 px, clavier, focus, animations réduites, pas de débordement horizontal ; preuves sur rendu réel.
- Ne pas modifier des tests pour masquer un défaut. Ne pas fusionner si le contrôle CI échoue.

## Outils MCP

Préférer la documentation officielle, Playwright local avec données fictives, Penpot et OpenPencil si installés et autorisés. MCP et permissions sont ceux de la session parent ; les consignes par agent ne sont pas un sandbox. Seuls les outils nécessaires doivent être activés. Les services de design restent désactivés tant que l'utilisateur n'a pas choisi de les connecter. Aucun token ni navigateur authentifié dans le dépôt. Voir [le guide de l'équipe](docs/agent-team.md).
