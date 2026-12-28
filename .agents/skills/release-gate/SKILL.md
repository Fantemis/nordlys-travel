---
name: release-gate
description: "Préparer une publication après validation CI, vérifier les URLs et conserver la possibilité de rollback sans toucher aux secrets."
---

# release-gate

- Lire `.github/workflows/ci-cd.yml` et `vercel.json`. GitHub Pages publie `dist/` public fictif seulement ; Vercel sert l'espace propriétaire distinct.
- Garder permissions minimales, actions épinglées, dépendances verrouillées, artefacts fictifs, CI sur PR + main. Ne pas activer de workflows payants, d'auto-fusion ou de déploiement non demandé.
- Avant publication : diff limité et revue indépendante, `npm run check`, E2E verts sur la SHA exacte, PR sans conflit. Ne jamais contourner un contrôle ni effectuer une modification risquée non autorisée.
- Coordinateur seulement : fusion si autorisée après checks, vérifier la CI main et l'URL publique ; confirmer le commit et les résultats. Vérifier séparément le portail propriétaire uniquement si la tâche l'exige, jamais le déverrouiller.
- Si échec : arrêter, documenter étape/erreur, proposer rollback vers le dernier commit vérifié. Aucun secret, paiement, changement DNS ou de configuration d'accès sans demande explicite.
