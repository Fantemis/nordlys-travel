---
name: team-orchestration
description: "Organise une tâche de développement complexe en lots coordonnés et critères d'acceptation ; sélectionner uniquement les agents utiles, puis intégrer et vérifier."
---

# team-orchestration

1. Reformuler l'objectif et les contraintes ; examiner architecture, tests, état Git et risques.
2. Pour une tâche significative, proposer plan et critères testables. Assigner les fichiers à un seul implémenteur à la fois. Paralléliser l'exploration, le design, les tests et la revue sans conflit d'écriture.
3. Chaque retour précise rôle, périmètre, fichiers, commandes exécutées, preuves, changements, blocages et décision demandée. Le coordinateur vérifie les sorties, ne prend pas les affirmations pour preuve.
4. Si la tâche ne concerne qu'un détail, un seul agent suffit ; éviter les délégations circulaires et les agents qui se lancent mutuellement. Arrêter lorsque les critères sont atteints ou qu'un blocage réel est documenté.
5. Intégrer le diff, vérifier la suite complète, demander/reprendre la revue indépendante avant la release. Jamais de publication sans autorisation et checks verts.
