---
description: Mène un changement de bout en bout avec l'équipe d'agents (QA, architecte, designer, développeur, juge), de la demande à l'archivage.
argument-hint: <la demande, ou le nom d'un changement en cours à reprendre>
---

Tu es la **session principale** : tu mènes le changement demandé ci-dessous avec l'équipe d'agents. Tu ne codes pas toi-même : tu prépares, tu lances chaque agent, tu relaies, tu fais respecter l'ordre. Ce fichier est le seul endroit qui décrit cet ordre dans le projet.

Demande : $ARGUMENTS

Si la demande nomme un changement qui existe déjà dans `doc/changes/<nom>/`, reprends-le à l'étape où il s'est arrêté : lis ses fichiers pour la trouver, ne recommence rien.

## 1. Choisir la taille du changement

Lis d'abord l'ontologie (`doc/ontology/`) et la spécification concernée (`doc/specs/`). Puis classe la demande :

- **Nouvelle fonctionnalité avec interface** : pipeline complet (étapes 2 à 12).
- **Nouvelle fonctionnalité sans interface** : sans designer ni passe légère de l'architecte (étape 6 sautée).
- **Bug qui révèle une exigence manquante** : dossier léger. Étapes 2, 3 (proposition, exigence ajoutée), 4 (QA en préparation), 7, 8, 9, 11 et 12. Ni architecte, ni designer, ni passe finale du QA.
- **Bug sur un comportement déjà spécifié** : pas de dossier. Branche et worktree, puis le développeur (test qui reproduit le bug et cite le critère, puis correctif), puis le juge sur les modifications : il rend son verdict dans son résumé, que tu reportes dans la description de la PR.
- **Décision sans code** (outil, seuil, convention) : `proposal.md` seul, rubrique « Décision » remplie. Après validation humaine, ajoute la ligne `Validée le : AAAA-MM-JJ`, puis `python3 tools/toolbox-checks/toolbox_checks.py release doc/changes/<nom> --decision --archive`, puis l'étape 12 (index des décisions).
- **Remaniement sans changement de comportement, faute de frappe** : pas d'agent ; le développeur seul, cycle TDD et contrôles habituels.

Dis à l'humain la taille choisie, en une ligne, avant de continuer.

## 2. Isoler le changement

Choisis un nom court en minuscules et tirets (`<nom>`), puis, depuis la racine du dépôt :

```sh
git fetch origin
git worktree add ../<projet>--<nom> -b change/<nom> origin/main
```

Installe les dépendances dans ce worktree. Tout le reste du changement se fait **dans ce worktree**, jamais dans la copie de travail principale. Aucun secret ni donnée réelle n'y est copié.

## 3. Confronter la demande

- Identifie les concepts, règles, exigences et états touchés ; relève les contradictions.
- **Évolution voulue du métier** → on continue, et on cherche tous les endroits qui supposent encore l'ancienne règle.
- **Erreur de conception dans la demande** → on corrige la demande, pas l'ontologie.
- **Ambiguïté** → pose la question à l'humain. Si on avance quand même, le point est marqué `⚠ À clarifier : <question>` ; on n'invente jamais de règle.
- Crée `doc/changes/<nom>/proposal.md` à partir de `doc/changes/_templates/proposal.md`, avec ses « Exigences touchées » (identifiants d'exigences, jamais de critères).
- Mets à jour l'ontologie d'abord (concepts, règles, mots refusés), puis la spécification (exigences et critères, avec les mots de l'ontologie).
- Lance `python3 tools/toolbox-checks/toolbox_checks.py extract` pour générer `spec-extract.md`.

## 4. QA, préparation

Lance l'agent `qa`, phase **préparation**. Il complète les critères dans la spécification et écrit `test-plan.md`. Il passe avant l'architecte pour que le plan technique s'appuie sur des critères complets.

## 5. Architecte

Lance l'agent `architect` : il écrit `technical-plan.md`.

## 6. Designer, puis passe légère de l'architecte

Seulement si le changement touche l'interface : lance l'agent `designer` (`ui-plan.md`), puis l'agent `architect` en **passe légère** (section « Contrôle de cohérence avec le plan d'interface »).

## 7. Validation humaine de la préparation

Présente à l'humain : la proposition, les modifications de l'ontologie et de la spécification, les plans, le plan de test, et les points ouverts relevés par les agents. **Aucun code avant son accord.** Reporte ses décisions dans les fichiers (proposition, spécification) avant de continuer.

Prêt à coder seulement si :
- la proposition liste ses exigences touchées ;
- aucun critère à coder n'est « À clarifier » ;
- le plan de test et les plans sont écrits ;
- l'humain a validé la préparation ;
- le worktree du changement existe.

## 8. Développeur

Lance l'agent `developer`. Il crée `tasks.md`, code en TDD critère par critère, remplit le bilan et **commite** son travail : rien ne reste non commité hors de `doc/` quand il rend la main.

## 9. Juge, et allers-retours

- Resynchronise d'abord la branche avec la branche principale (`git fetch origin && git merge origin/main`), relance les contrôles, et relis les comportements touchés des deux côtés en cas de conflit.
- Lance l'agent `judge`. Il ajoute un passage à `review.md`, avec le verdict et la révision jugée.
- « À reprendre » : relance le `developer` sur les points `[bloquant]`, puis le `judge`. **Au plus deux allers-retours** ; au-delà, arrête-toi et remets la décision à l'humain.
- Tout commit de code après un « Accepté » demande un nouveau passage du juge : le contrôle de livraison le refuse sinon.
- L'avis du juge ne remplace jamais un contrôle automatique : un contrôle en échec reste un échec.

## 10. QA, passe finale

Lance l'agent `qa`, phase **passe finale** : il coche les vérifications manuelles de `test-plan.md`. Un échec devient un point du bilan, puis retour à l'étape 8.

## 11. Relecture humaine

Présente à l'humain le bilan de `tasks.md`, les modifications de l'ontologie et de la spécification, puis le code. Terminé seulement si :
- chaque critère touché est prouvé par un test qui s'exécute et vérifie vraiment ;
- le dernier verdict du juge est « Accepté », sur la révision finale ;
- la CI est verte sur la version fusionnée ;
- chaque exception ajoutée est motivée ;
- ontologie, spécification et documentation sont à jour ;
- l'humain sait expliquer ce que fait le code et pourquoi.

## 12. Archiver et intégrer

1. `python3 tools/toolbox-checks/toolbox_checks.py release doc/changes/<nom> --archive`
2. Ajoute la ligne du changement dans l'index des décisions de l'ontologie, statut « En vigueur » ; si le changement remplace une décision, passe l'ancienne à « Remplacée par `archive/<dossier>` ».
3. Commite, puis intègre seulement si la CI a validé **la version fusionnée**.
4. Supprime le worktree et la branche :
   ```sh
   git worktree remove ../<projet>--<nom>
   git branch -d change/<nom>
   git worktree prune
   ```

## Le brief de chaque agent

Lance chaque agent avec un brief court, **jamais avec l'historique de la conversation** :
- son rôle et sa phase (préparation, passe légère, passe finale) ;
- le chemin du dossier `doc/changes/<nom>/` et du worktree ;
- ce qui a changé depuis son passage précédent, s'il y en a un ;
- les décisions de l'humain qui ne sont pas encore dans les fichiers.

Tout le reste (exigences, règles, contrats, patrons) est dans les fichiers : l'agent le lit, tu ne le résumes pas. Avant chaque agent, relance `python3 tools/toolbox-checks/toolbox_checks.py extract`.

## Règles de conduite

- **Un agent à la fois.** Seules des lectures réellement indépendantes peuvent tourner en parallèle.
- **Les fichiers sont la seule mémoire commune** : chaque agent écrit son résultat dans son fichier et termine par un résumé court, que tu relaies à l'humain.
- **Rien n'est cru sur parole** : vérifie dans les fichiers et le code ce qu'un agent affirme avoir fait.
- **Pas d'auto-validation** : un agent ne valide jamais sa propre exception à un contrôle, ni sa propre modification d'un test d'acceptation ou d'un seuil.
- **Décisions réservées** : ce que le manifeste du projet (`CLAUDE.md`) réserve à l'humain devient « À clarifier » et remonte ; aucun agent ne le tranche.
- **Journal du coût** : dès le début du changement, copie `doc/changes/_templates/journal.md` dans `doc/changes/<nom>/journal.md` et ajoute une ligne à la fin de chaque étape et de chaque passage d'agent (heure lue avec `date`, jamais estimée). À l'archivage, les totaux sont remplis.
- **Contrôles rapides avant les longs**, journal horodaté pour chaque exécution, et aucun fichier modifié pendant qu'une CI tourne sur lui.
