# Journal des versions

Chaque version liste ce qui change et les **actions à faire dans les projets** qui la copient. Mise à jour d'un projet : `tools/install/README.md`.

- **Majeure** : un projet doit agir pour que ses contrôles passent encore.
- **Mineure** : règle, fiche ou contrôle ajouté, sans action obligatoire.
- **Correctif** : précision sans effet sur les projets.

## v1.0.0 — 2026-12-04

Première version numérotée.

### Ce qui change

- **Installation et mise à jour outillées** (`tools/install/`) : un script copie agents, commande, modèles, contrôles et fiches dans le projet, note la révision et l'empreinte de chaque fichier (`doc/toolbox/VERSION.json`), refuse de mettre à jour une copie modifiée dans le projet, et compare la copie à la boîte à outils (`check`).
- **Commande `/change`** (`tools/commands/change.md`) : la session principale y trouve tout le pipeline de l'équipe d'agents (taille du changement, ordre, brief, allers-retours, prêt et terminé). La fiche de l'équipe d'agents y renvoie.
- **Fiches copiées dans le projet** (`doc/toolbox/`), et **modèle du manifeste** du projet (`tools/templates/project/CLAUDE.md`) qui y renvoie, lois UI comprises.
- **Contrôles communs** :
  - `test_paths` devient obligatoire dès qu'il y a une spécification ou une règle ; seules les annotations des fichiers de test comptent (une annotation dans le code de production ne prouve plus un critère). Les motifs (`src/*.test.ts`) sont acceptés.
  - le verdict du juge est lié à sa révision : `Révision : <commit>` dans le dernier passage, et aucun fichier hors de `doc/` modifié depuis ;
  - nouvelle commande `exceptions` (règle, motif, date de réexamen à 90 jours au plus), lancée à chaque commit ;
  - `doc/toolbox/` est exclu du contrôle du vocabulaire.
- **Cohérence** : cibles d'au moins 24 × 24 px partout et 44 × 44 px sur écran tactile ; un audit à chaque revue de dérive ; liste complète des exemptions du vocabulaire ; mention d'un produit retirée des lois UI.

### Actions dans les projets

Pour un projet qui avait copié la boîte à outils à la main :

1. Lancer `python3 tools/install/toolbox_install.py install <projet>` depuis la boîte à outils, puis relire le diff : les copies sont remplacées, `CLAUDE.md` et `toolbox-checks.json` ne sont créés que s'ils n'existent pas.
2. Dans `toolbox-checks.json`, renseigner `test_paths` (dossiers ou motifs des fichiers de test).
3. Dans le `CLAUDE.md` du projet, renvoyer vers les fiches de `doc/toolbox/` et vers la commande `/change`.
4. Pour un changement en cours déjà jugé « Accepté » : faire repasser le juge, qui ajoute la ligne `Révision : <commit>`.
5. Ajouter un motif à chaque ligne `exception:` qui n'en a pas ; ramener à 90 jours au plus les dates de réexamen plus lointaines.
