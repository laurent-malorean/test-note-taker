---
type: bonne_pratique
sujet: demarrage_de_projet
date: 2026-12-04
origine: protocole d'amorçage tiré d'audits de projets développés par agents (2026)
voir_aussi:
  - development-workflow.md
  - ../ai-agent/agent-team.md
  - ../ai-agent/agent-context.md
  - ../../tools/install/README.md
---

# Démarrer ou reprendre un projet

## L'idée

Installer les protections **avant** de multiplier les fonctions : un défaut de structure corrigé à la première fonction coûte peu, à la vingtième il coûte une refonte. Cette fiche donne l'ordre. Chaque étape renvoie vers sa fiche ; elle ne la recopie pas. Ensuite, le développement courant suit simplement le flux de développement et l'équipe d'agents.

## Projet existant : inventaire d'abord

Avant de proposer quoi que ce soit : lister l'architecture et les dépendances, les points d'entrée, le stockage et ses formats, les tests et contrôles **réellement exécutés**, la sécurité, le diagnostic, la documentation, les exceptions aux contrôles. Classer chaque protection de la boîte à outils : déjà prouvée, présente sans preuve, absente, non applicable (avec raison), décision requise. On garde les conventions qui marchent ; on ne repart pas d'un squelette neuf et on n'installe pas un mécanisme concurrent.

L'ontologie s'extrait du code existant, puis se confronte à l'intention : méthode dans `ontology-driven-development.md`, section « Écrire l'ontologie d'un projet existant ». Ce qui diverge va dans ses « Écarts », jamais dans le corps.

## Les étapes

1. **Cadrer** (humain) : mission, utilisateurs, résultats attendus, hors périmètre, données manipulées et leur sensibilité, exposition (locale, réseau, publique), actions irréversibles. Un élément inconnu est noté comme hypothèse ; on ne bloque que ce qui en dépend.
2. **Choisir le profil**, cumulable :
   - outil local simple ;
   - application interactive (interface et données utilisateur) → + `../../design/ux-ui/ui-architecture.md` ;
   - service exposé ou permanent → + `../operations/observability.md` ;
   - données sensibles ou effets irréversibles → + revue humaine renforcée de la sécurité.
   Un petit projet garde toutes les règles de sécurité et d'intégrité.
3. **Installer la boîte à outils** avec `tools/install/toolbox_install.py install <projet>` (`../../tools/install/README.md`) : agents, commande `/change`, modèles, contrôles communs, fiches dans `doc/toolbox/` ; la révision installée est notée dans `doc/toolbox/VERSION.json`. Activer le hook. Remplir le manifeste du projet, `CLAUDE.md`, créé à partir de son modèle (`../ai-agent/agent-context.md`), et `toolbox-checks.json` (`test_paths` obligatoire).
4. **Isoler le travail** : branche et worktree par changement (voir le flux de développement).
5. **Architecture** : `doc/architecture.md` et contrôle automatique du sens des dépendances, éprouvé sur une violation volontaire (`../archi/architecture.md`). Volumes visés et budgets de performance (`../archi/performance.md`).
6. **Sécurité** : `doc/security.md`, détecteur de secrets, contrôles de droits (`../security/code-security.md`, `../security/dependencies.md`).
7. **Chaîne de contrôle** : commandes de tests, couverture et mutation branchées avec les seuils du flux de développement, réparties dans les quatre niveaux de contrôle avec leur durée maximale ; contrôle des exceptions (`check-exceptions.md`) ; CI qui teste la version fusionnée ; mesure automatique de la dérive avec sa référence (`drift-review.md`). Vérifier depuis un clone propre qu'une commande verte a vraiment exécuté des tests, et que chaque contrôle d'analyse (sens des dépendances, secrets, vocabulaire) échoue s'il n'a lu aucun fichier : un outil dont la version casse en silence passe sinon vert sur une analyse vide (mesuré : dependency-cruiser avec TypeScript 7). Prouver chaque contrôle une fois sur une violation volontaire.
8. **Interface** (si applicable) : fondations, premiers composants, un écran de référence (`../../design/ux-ui/ui-architecture.md`).
9. **Observabilité** (si service) : états de santé, journal structuré, une panne simulée (`../operations/observability.md`).
10. **Première fonction de bout en bout**, avec l'équipe d'agents et le flux normal. Elle est petite mais traverse toutes les frontières : un vrai point d'entrée, une règle de l'ontologie, un effet enregistré, une erreur, un refus de droits si le projet en a, et le rendu réel s'il y a une interface. Au moins une violation de règle critique est vue refusée par un test.
11. **Revue avant d'élargir** : une revue de dérive complète (`drift-review.md`), menée par un agent neuf. Décision humaine : prêt, prêt avec limites acceptées et écrites, ou bloqué. Une protection non prouvée n'est jamais comptée comme faite.

## La sortie

Un court rapport dans `doc/bootstrap.md` : révision de la boîte à outils, profil, fichiers créés, état de chaque étape (prouvée, non applicable avec raison, partielle, bloquée), limites, prochaine étape autorisée.

## Après le démarrage

- Chaque évolution : `development-workflow.md` et `../ai-agent/agent-team.md`.
- Chaque bug : `bug-fixing.md`.
- Régulièrement : `drift-review.md` et `audits.md`.
- Leçon générale : `lessons-to-toolbox.md`.

## Erreurs à éviter

- Coder plusieurs fonctions avant d'avoir une première fonction de bout en bout prouvée.
- Créer des documents vides « pour plus tard ».
- Déclarer une protection installée parce que son fichier existe.
