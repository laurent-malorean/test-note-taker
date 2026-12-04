# Installer et mettre à jour la boîte à outils dans un projet

Un projet ne lit pas ce dépôt : il en reçoit une **copie**, installée et mise à jour par `toolbox_install.py`. La copie est complète et autonome ; le projet note la révision copiée et ne modifie jamais les fichiers copiés.

Prérequis : Python 3.9 ou plus, git, aucune dépendance. Le script se lance depuis la boîte à outils, avec le chemin du projet.

## Ce qui est copié

| Dans la boîte à outils | Dans le projet | Rôle |
|---|---|---|
| `tools/agents/*.md` (sauf le README) | `.claude/agents/` | Les cinq agents de l'équipe |
| `tools/commands/*.md` | `.claude/commands/` | La commande `/change`, qui mène l'équipe d'agents |
| `tools/templates/change/*.md` | `doc/changes/_templates/` | Modèles des fichiers d'un changement |
| `tools/toolbox-checks/` | `tools/toolbox-checks/` | Contrôles communs et leur hook |
| Fiches `*.md` de `developer/`, `design/`, `tools/`, `README.md`, `CHANGELOG.md` | `doc/toolbox/` | Référence lue par la session principale et les agents ; liens relatifs conservés |
| `tools/templates/project/CLAUDE.md` | `CLAUDE.md` | Manifeste du projet, à remplir — **créé seulement s'il n'existe pas** |
| `tools/templates/project/toolbox-checks.json` | `toolbox-checks.json` | Configuration des contrôles — **créée seulement si elle n'existe pas** |

Seuls les fichiers suivis par git sont copiés : jamais `CLAUDE.local.md`, `_SECRET/`, `tmp/` ni un fichier non commité. Aucun fichier nommé `CLAUDE.md` n'est copié dans `doc/toolbox/` : l'agent le chargerait comme instructions.

Le manifeste `doc/toolbox/VERSION.json` note la révision installée (étiquette de version, par exemple `v1.0.0`), la date, et l'empreinte de chaque fichier copié. Les contrôles communs n'analysent jamais `doc/toolbox/` : ses exemples citent des mots qu'un projet peut refuser.

## Installer

```sh
cd <boîte à outils>
git status                       # doit être propre : la révision notée doit exister
python3 tools/install/toolbox_install.py install <chemin du projet>
```

Puis, dans le projet :

1. Activer le hook une fois : `git config core.hooksPath tools/toolbox-checks`. Les hooks `pre-commit` et `pre-push` de la boîte à outils lancent d'abord ceux du projet placés dans `.git/hooks/` : ses gardes locales restent actives. Un projet qui garde ses hooks ailleurs appelle `tools/toolbox-checks/pre-commit` depuis le sien.
2. Remplir `CLAUDE.md` (chaque `<…>`) et `toolbox-checks.json` (`test_paths` désigne les fichiers de test ; un motif avec `*` couvre les tests placés à côté du code, par exemple `src/*.test.ts`).
3. Commiter le tout dans un seul commit : `chore: boîte à outils <révision>`.
4. Suivre la fiche de démarrage : `doc/toolbox/developer/driven-development/project-bootstrap.md`.

## Mettre à jour

1. Lire `CHANGELOG.md` de la boîte à outils, de la révision installée à la nouvelle : chaque version liste les **actions à faire dans les projets**.
2. Vérifier la copie :
   ```sh
   python3 tools/install/toolbox_install.py check <chemin du projet>
   ```
   - `✗ copie modifiée` ou `✗ copie supprimée` : quelqu'un a modifié une copie dans le projet. Si la modification est générale, la remonter dans la boîte à outils (voir `developer/driven-development/lessons-to-toolbox.md`) ; si elle est propre au projet, l'écrire dans son `CLAUDE.md`. Puis recommencer.
   - `! différent de la boîte à outils`, `! nouveau`, `! retiré` : ce que la mise à jour va changer.
3. Mettre à jour, sur une branche dédiée du projet :
   ```sh
   python3 tools/install/toolbox_install.py install <chemin du projet>
   ```
   La mise à jour refuse de tourner si une copie a été modifiée dans le projet. `--force` les écrase : à n'utiliser qu'une fois la modification remontée ou abandonnée.
4. Faire les actions listées dans le journal (par exemple compléter `toolbox-checks.json`), lancer `python3 tools/toolbox-checks/toolbox_checks.py commit` et la suite du projet.
5. Commiter seul : `chore: boîte à outils <ancienne révision> → <nouvelle révision>`. Une mise à jour ne se mélange jamais à une évolution fonctionnelle.

Un projet décide quand il adopte une version : rien n'est modifié en silence.

## Développer ce script

```sh
python3 -m unittest discover tools/install/tests
```
