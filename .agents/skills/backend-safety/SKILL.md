---
name: backend-safety
description: "Implémentation et vérification des routes serveur, stockage, session et authentification propriétaire de Nordlys."
---

# backend-safety

- Lire `api/owner.mjs`, `server/owner-auth.mjs`, `server/owner-handler.mjs`, `vercel.json` et les tests propriétaire.
- Conserver les checks Auth.js et l'identité GitHub immutable autorisée, la séparation demo/owner, les sessions de durée limitée et le refus par défaut. Ne pas substituer un contrôle d'interface au contrôle serveur.
- Les assets privés restent sous contrôle serveur ; config incomplète doit rester fail-closed. Prendre en compte accès direct, entrée malformée, expiration, session inexistante et CSRF.
- Aucun secret dans les fichiers, journaux, captures, commits ou artefacts ; ne pas lire les valeurs secrètes réelles. Fixtures fictives et mock des services externes.
- Tests ciblés `node --test tests/owner.test.mjs` puis `npm run check` et E2E si impact utilisateur ; signaler toute limitation de validation réelle.
