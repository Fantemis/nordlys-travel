---
name: qa-validation
description: "Audit de couverture, scénarios E2E Playwright, test fonctionnel, mobile, régressions visuelles et a11y."
---

# qa-validation

- Inventorier risques et parcours, relier chaque critère à un test existant, un scénario à ajouter ou une vérification manuelle motivée. Prioriser données, auth, navigation, budget, checklist et galerie.
- Baseline : `npm ci --ignore-scripts`, `npm run check`, `npx playwright install chromium` si nécessaire, `npm run test:e2e`. Utiliser le package verrouillé et `playwright.config.mjs` pour desktop et mobile ; `npm run serve` expose seulement 127.0.0.1:4173/nordlys/.
- Tester des états déterministes, locators par rôle/label, assertions observable utilisateur, pas de sleeps arbitraires. Pas de dépendance à des comptes ni de réseau tiers pour E2E.
- Pour chaque modification UI, vérifier les rendus 320/390/768/1440 px, clavier, focus, reduced-motion, overflow, contenu lisible. Capture/trace locale avec données fictives ; pas de stockage d'état authentifié.
- Rendre le nombre de tests lancés/réussis/échoués/ignorés, commandes, versions/navigateurs, artefacts et limites. Pas de faux résultat vert ni de retrait d'assertions.
