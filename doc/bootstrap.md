# Démarrage du projet

Fiche suivie : `doc/toolbox/developer/driven-development/project-bootstrap.md`. Rapport du 2026-12-04.

- Boîte à outils : révision `v1.0.0-1-ge87c894` (`doc/toolbox/VERSION.json`).
- Profil : application interactive, locale (page dans le navigateur et serveur sur la machine seule).

## État des étapes

- **Cadrer** — fait : mission, utilisateurs, hors périmètre, données et actions irréversibles dans `CLAUDE.md` et `doc/security.md`. Hypothèse restante : volumes visés (`doc/architecture.md`).
- **Choisir le profil** — fait : application interactive locale ; lois UI et architecture de l'interface applicables ; observabilité de service sans objet (pas de service permanent).
- **Installer la boîte à outils** — fait. Hook : les contrôles communs sont appelés depuis le hook `pre-commit` existant, après la garde d'identité (`core.hooksPath` aurait désactivé cette garde). `test_paths` : `tests`.
- **Isoler le travail** — fait : branche par changement ; ce démarrage est sur la branche `demarrage`.
- **Architecture** — prouvée : `doc/architecture.md` ; sens des dépendances contrôlé et refusé sur une violation volontaire (3 erreurs). Partiel : budgets de performance à fixer avec la première fonction.
- **Sécurité** — prouvée : `doc/security.md` ; détecteur de secrets refusant un faux jeton indexé ; audit des failles. Partiel : risques acceptés à valider par l'humain.
- **Chaîne de contrôle** — prouvée en local :
  - commit (7,4 secondes mesurées) : types, sens des dépendances, directives natives sans motif et leur compte par famille, tests avec couverture et seuils, contrôles communs, secrets ;
  - seuil de couverture du métier refusé sur un test trop faible (branches 50 % pour 90 % exigés), seuil de mutation refusé (score 54,55 % pour 80 %), sur des fichiers temporaires retirés ensuite ;
  - CI (`.github/workflows/ci.yml`) : version fusionnée sur chaque pull request, mutation du métier, mutation complète chaque nuit ; lancée aussi à chaque branche poussée. Vue réussir sur GitHub le 2026-12-04 en 16 secondes.
  - Partiel : la règle « sans recul » de la couverture et de la mutation n'a pas encore de référence mesurée ; la mesure automatique de la dérive est à installer à la première revue de dérive.
- **Interface** — à faire : fondations, premiers composants et écran de référence, avec la première fonction.
- **Observabilité** — sans objet : pas de service exposé ni permanent.
- **Première fonction de bout en bout** — à faire, par la commande `/change` : créer une note dans un dossier.
- **Revue avant d'élargir** — à faire après la première fonction.

## Limites

- La décision de stack attend sa validation humaine (`doc/changes/choix-de-la-stack/proposal.md`) ; l'index des décisions sera créé avec l'ontologie, à la première fonction.
- Node 22.13.1 en local, plus ancien que ce que demandent certaines dépendances de Stryker (22.18).

## Prochaine étape autorisée

Après validation de la décision de stack : `/change créer une note dans un dossier`.
