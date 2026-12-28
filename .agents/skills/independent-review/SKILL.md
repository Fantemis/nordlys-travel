---
name: independent-review
description: "Relecture indépendante et factuelle d'une branche ou d'un diff pour correctness, sécurité, UX et tests."
---

# independent-review

- Examiner le diff et ses appelants. Confronter à l'objectif et à AGENTS.md. Rester indépendant du code qui t'est soumis.
- Chercher un bug concret : accès non authentifié, fuite de données, injection, régression d'état, navigation cassée, contrat modifié, régression mobile/clavier, licence ou test insuffisant.
- Classer P0 critique, P1 bloquant, P2 régression plausible, P3 amélioration. Associer fichier/ligne, impact, preuve/reproduction et correction conseillée ; éviter la revue cosmétique.
- Distinguer vérifié et non vérifié. S'il n'y a pas de finding bloquant, indiquer les risques résiduels et tests manquants plutôt que promettre zéro bug.
- Ne pas réécrire le code ni valider par complaisance ; le coordinateur arbitre et reteste chaque correction.
