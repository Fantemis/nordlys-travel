---
name: frontend-quality
description: "Implémenter ou corriger des écrans, composants, interactions et responsive en HTML/CSS/JS natif dans Nordlys."
---

# frontend-quality

- Inspecter `dist/index.html`, `dist/app.js`, `dist/media.js`, CSS et tests existants. Préserver HTML sémantique, URLs relatives (GitHub Pages), données fictives et mode propriétaire.
- Intégrer par petits diffs cohérents ; réutiliser styles et composants, éviter les dépendances nouvelles sans justification. Les contenus dynamiques non fiables sont traités comme du texte.
- Focus visible, navigation clavier, aria seulement si nécessaire, reduced-motion, images optimisées et dimensions stables. Vérifier 320/390/768/1440 px, absence de débordement horizontal et boutons lisibles.
- Exécuter `npm run check` puis `npm run test:e2e` ; reproduire les parcours impactés et examiner des captures avant/après.
- Garder les références et crédits de médias réels ; ne jamais ajouter des données personnelles au dépôt.
