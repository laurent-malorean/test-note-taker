---
type: bonne_pratique
sujet: flux_de_developpement
date: 2026-12-04
voir_aussi:
  - ontology-driven-development.md
  - spec-driven-development.md
  - ../security/dependencies.md
  - ../security/code-security.md
  - ../archi/architecture.md
  - ../testing/test-quality.md
  - bug-fixing.md
  - check-exceptions.md
  - drift-review.md
  - audits.md
  - ../archi/performance.md
  - project-bootstrap.md
  - ../ai-agent/agent-team.md
  - ../../tools/commands/change.md
---

# Flux de développement

Ce fichier est **le seul** à décrire l'ordre de travail, le traitement des écarts, la couverture de tests et la liste des contrôles. Les méthodes par l'ontologie et par la spécification y renvoient ; elles ne le recopient pas.

## Les quatre références

| Référence | Ce qu'elle dit | Où |
|---|---|---|
| **Ontologie** | Ce que **sont** les choses : concepts, mots, règles toujours vraies | `doc/ontology/` |
| **Spécification** | Ce que le système **doit faire** : exigences et critères d'acceptation | `doc/specs/` |
| **Code** | Ce que le système **fait réellement** | le code et ses tests |
| **Proposition** | **Pourquoi** on change : l'intention et la décision | `doc/changes/` |

Une information, un seul endroit : la règle dans l'ontologie, le comportement dans la spécification, la raison dans la proposition, l'historique des modifications dans git.

## Choisir la taille du changement

| Situation | Ce qu'on fait |
|---|---|
| Nouvelle fonctionnalité, nouvelle règle métier, renommage d'un concept | Dossier de changement complet |
| Bug qui révèle une exigence manquante | Dossier léger : proposition, exigence ajoutée à la spécification, tâches, revue du juge |
| Bug sur un comportement déjà spécifié | Pas de dossier : un test qui cite le critère concerné, puis le correctif |
| Décision sans code (choix d'outil, politique de contrôle, seuil, convention) | Dossier de décision : la proposition seule, sans exigence touchée, rubrique « Décision » remplie avec ses conséquences, ligne « Validée le : AAAA-MM-JJ » après la validation humaine ; archivée par `release --decision --archive` et indexée |
| Remaniement sans changement de comportement, faute de frappe | Rien de plus que le cycle TDD habituel |

**Doser selon la valeur et le risque.** Un usage standard (écran classique assemblé avec les patrons existants) n'a pas besoin d'une spécification écran par écran : ses critères tiennent en quelques lignes. Un usage qui différencie le produit reçoit une conception approfondie. Un risque élevé (argent, droits, intégrité des données, action irréversible) reçoit des critères complets et des contrôles renforcés, quelle que soit la taille du changement. Les règles et les invariants, eux, sont toujours écrits.

Dans tous les cas, le cycle TDD s'applique. Pour un bug : étapes et niveau de capitalisation dans `bug-fixing.md`. Pour démarrer ou reprendre un projet : `project-bootstrap.md`.

## Isoler chaque changement : branche et worktree

Toute modification du code se fait dans **sa branche et son propre worktree** (une copie de travail séparée du même dépôt). Deux changements ne partagent jamais une copie de travail : leurs fichiers, caches et résultats de tests ne se mélangent pas.

Cycle de vie :

1. **Créer**, depuis la branche principale à jour, à côté du dépôt (jamais dedans) :
   ```sh
   git fetch origin
   git worktree add ../<projet>--<nom> -b change/<nom> origin/main
   ```
   Puis installer les dépendances dans ce worktree. Aucun secret ni donnée réelle n'y est copié automatiquement.
2. **Travailler** : tous les agents du changement travaillent dans ce worktree, l'un après l'autre. Seuls des changements **indépendants** avancent en parallèle, chacun dans son worktree.
3. **Se resynchroniser** avec la branche principale au moins avant chaque passage du juge, et après tout conflit : relire les comportements touchés des deux côtés, pas seulement le texte en conflit.
4. **Supprimer** dès l'intégration, ou dès l'abandon décidé :
   ```sh
   git worktree remove ../<projet>--<nom>
   git branch -d change/<nom>      # -D seulement pour un abandon décidé
   git worktree prune
   ```
5. **Faire l'inventaire** à chaque revue de dérive (`git worktree list`) : un worktree sans commit depuis **14 jours** est repris ou supprimé.

## L'ordre de travail

Toute évolution suit cet ordre, sans sauter d'étape. Quand le travail est mené par des agents, qui mène chaque étape et quel fichier il produit est décrit dans `../ai-agent/agent-team.md` ; l'enchaînement exact, que suit la session principale, est dans la commande `/change` (`../../tools/commands/change.md`).

### 1. Confronter la demande

Avant tout code, lire l'ontologie et la spécification de référence. Identifier les concepts, règles, exigences et états touchés (seulement ceux utiles) ; relever les contradictions. Trancher :

- **Évolution voulue du métier** → on continue, et on cherche tous les autres endroits qui supposent encore l'ancienne règle.
- **Erreur de conception dans la demande** → on corrige la demande, pas l'ontologie.
- **Demande ambiguë** → on pose la question. Si on avance malgré tout, le point est marqué « À clarifier » ; on n'invente jamais de règle.

### 2. Ouvrir le changement

Créer `doc/changes/<nom-du-changement>/` à partir des modèles (`doc/changes/_templates/`) : la proposition avec ses « Exigences touchées ». Les autres fichiers (plan de test, plan technique, plan d'interface, tâches, revue) sont écrits par les agents, selon la taille du changement (voir `../ai-agent/agent-team.md`).

### 3. Mettre à jour les références

Directement dans les références, sur la branche du changement :

1. **L'ontologie d'abord** : concept nouveau, renommé ou précisé ; règle ajoutée, modifiée ou retirée ; mots refusés.
2. **Puis la spécification** : exigences et critères d'acceptation, avec les mots de l'ontologie.
3. **Valider la préparation** (humain) : spécification, plans et plan de test relus avant tout code.

### 4. Développer en TDD, critère par critère

Les critères d'acceptation et les règles de l'ontologie forment la liste des tests à écrire. Pour chacun :

1. **Rouge** : écrire le test, qui porte l'identifiant du critère ou de la règle. Le lancer et le voir échouer, **pour la bonne raison**.
2. **Vert** : écrire le code **minimal** qui le fait passer, avec les noms de la colonne « Code » de l'ontologie.
3. **Nettoyage** : remanier sans changer le comportement, relancer **toute** la suite.

On ne passe au critère suivant qu'une fois le cycle bouclé. Aucun code de production n'est écrit sans un test rouge qui le réclame.

Niveau de test :
- règle de l'ontologie → test unitaire du domaine ;
- critère d'acceptation → test du cas d'usage (ou d'intégration) ;
- parcours critique → test de bout en bout, en nombre limité.

### 5. Vérifier

- Toute la suite passe, sur la branche resynchronisée avec la branche principale.
- Couverture et test de mutation au-dessus des seuils (voir plus bas).
- Cohérence avec l'ontologie : pas de dérive (voir « Les écarts »).

### 6. Faire le bilan

Dans `tasks.md` du changement, exigence par exigence : faite et prouvée par tel test, non faite et pourquoi, bloquée par tel point « À clarifier ». Le bilan contient aussi le rapport de cohérence : concepts et règles touchés, écarts trouvés et leur classement, décisions à valider.

### 7. Relecture humaine

Le développeur relit le bilan, les modifications d'ontologie et de spécification, puis le code. Ce que l'outil ne peut pas trancher (un mot juste dans un autre sens) se décide ici.

### 8. Archiver et intégrer

- Déplacer le dossier vers `doc/changes/archive/AAAA-MM-JJ-<nom>/`.
- Ajouter la ligne correspondante dans l'index des décisions de l'ontologie, avec le statut « En vigueur ». Si le changement remplace une décision, passer le statut de l'ancienne à « Remplacée par » ce changement.
- Intégrer la branche, seulement si la CI a validé **la version fusionnée** (branche à jour ou file de fusion), pas seulement la branche isolée. Un verdict, de la CI ou du juge, vaut pour la révision examinée : il n'est jamais réutilisé pour une autre.
- Supprimer le worktree et la branche.

Les commits intermédiaires sont permis pendant le changement, à condition que chacun passe les contrôles « à chaque commit ». Un renommage de concept, lui, se fait dans un seul commit (voir la méthode par l'ontologie).

## Les écarts entre code et références

Un écart entre le code, l'ontologie et la spécification n'est pas toujours un bug : il peut signaler une évolution voulue du métier. On le classe :

- **Évolution voulue** (la proposition l'explique) → l'ontologie ou la spécification évolue, et la proposition le dit.
- **Dérive** (rien dans la proposition ne l'explique : concept qui change de sens, vocabulaire qui diverge, notion abandonnée réintroduite, comportement non spécifié) → on corrige le code.
- **Doute** → décision humaine, point marqué « À clarifier ».

Le code n'a pas automatiquement raison. On ne modifie jamais l'ontologie ou la spécification pour rendre acceptable une erreur du code.

## La couverture de tests

### Deux couvertures, qui se contrôlent l'une l'autre

1. **Couverture des exigences** : chaque critère d'acceptation et chaque règle testable de l'ontologie a au moins un test qui porte son identifiant.
2. **Couverture du code** : lignes **et** branches exécutées par les tests.

Du code non couvert par un test de critère ou de règle signale, au choix :
- un comportement non spécifié → il manque une exigence (dérive à traiter) ;
- un test manquant pour un critère existant → l'écrire ;
- un chemin propre à une plateforme, une option ou un contrat externe → le tester dans la configuration concernée ;
- une erreur de mesure → corriger la configuration de l'outil ;
- du code mort → à supprimer, seulement après avoir prouvé qu'il n'a aucun usage (voir `../archi/architecture.md`).

Un test qui cite un critère prouve que le critère est **cité**, pas qu'il est **vérifié** : la pertinence des assertions se contrôle en revue et par mutation (voir `../testing/test-quality.md`).

### Le test de mutation

Un fort taux de couverture peut cacher des tests qui exécutent le code sans rien vérifier. Le test de mutation modifie volontairement le code (un `<` devient `<=`, une condition est inversée…) et vérifie qu'au moins un test échoue. Il est lent : il suit les niveaux de contrôle (voir « Les niveaux de contrôle et leur durée »).

Un résultat de mutation n'est compté que s'il est sûr :

- **Un passage qui ne teste rien est un échec.** Si aucun mutant ne compile, ou si la part de mutants non compilables dépasse la moitié, le passage échoue au lieu de s'afficher vert. Les copies mutées sont compilées avec les mêmes options que les tests, sans les règles d'analyse qui les rendraient non compilables.
- **Le verdict se lit dans le fichier de résultats** de l'outil, pas dans son seul code de sortie.
- **Un délai dépassé n'est pas une détection.** Le mutant est rejoué une fois, seul, avec un délai multiplié par 4 (plafonné à 10 minutes). S'il survit, c'est un survivant ; s'il dépasse encore, c'est un avertissement chiffré, jamais un mutant détecté.
- **Un lot sans résultat n'est jamais compté réussi** : il est noté « coupé », « échec avant la fin » ou « sans bilan ».
- **Les caches et le parallélisme de l'outil sont éprouvés** : une exécution incrémentale qui garde un ancien verdict, ou deux exécutions parallèles qui partagent un dossier de compilation, donnent de faux résultats. Chaque exécution parallèle a son propre dossier ; un test qui tue un mutant connu doit changer le verdict au passage suivant.

- **Le périmètre de la mutation couvre tous les endroits où une règle critique est appliquée.** Chaque chemin de la colonne « Appliquée où » de l'ontologie est dans le périmètre muté : le métier, mais aussi l'infrastructure (stockage, accès au disque ou à la base) et la frontière (serveur, API) quand c'est là que la règle est vérifiée. Un périmètre limité au domaine laisse passer des défauts réels avec un score vert (mesuré sur un projet : 83 % puis 99 % en élargissant à l'infrastructure et au serveur). Sans zone mutée pour une règle critique, le juge bloque.
- **Une commande lancée depuis un hook est isolée de git.** Les variables `GIT_*` posées par git dans un hook (index, dépôt) ne doivent pas atteindre les tests : sinon un test qui crée ses propres dépôts agit sur l'index du commit en cours. `toolbox_checks.py commit` les retire pour les `commit_commands` ; un hook propre au projet fait de même.

### Les seuils

| Mesure | Code métier (domaine, cas d'usage) | Reste du code |
|---|---|---|
| Couverture des lignes | ≥ 90 % | ≥ 80 % |
| Couverture des branches | ≥ 90 % | ≥ 80 % |
| Mutants détectés | ≥ 80 % | — |
| Couverture des exigences | 100 % des critères et des règles testables | — |

**Sans recul** : un changement qui fait baisser une de ces mesures est refusé, même au-dessus du seuil. Les seuils sont un point de départ ; chaque projet peut les relever, jamais les baisser sans décision écrite.

Code exclu de la mesure : uniquement le code généré et la configuration, listés explicitement dans la configuration de l'outil de couverture.

## Les contrôles

| Contrôle | Quand | Bloque | Défini dans |
|---|---|---|---|
| Mots refusés absents (sauf archives, propositions, extraits générés, mentions « Autrefois … » de l'ontologie) | Chaque commit | Oui | Méthode par l'ontologie |
| Mots refusés absents de l'interface (test) | Chaque commit | Oui | Méthode par l'ontologie |
| Toute la suite de tests passe | Chaque commit | Oui | Ce fichier |
| Couverture lignes et branches : seuils et sans recul | Chaque commit | Oui | Ce fichier |
| Aucun test ne cite un identifiant inconnu | Chaque commit | Oui | Méthode par la spécification |
| Chaque exigence a au moins un critère d'acceptation | Chaque commit | Oui | Méthode par la spécification |
| Chaque critère touché et chaque règle citée testable a un test | Avant archivage | Oui | Ce fichier |
| Aucun « À clarifier » dans les exigences touchées ni le dossier, aucune hypothèse non validée dans leurs fiches | Avant archivage | Oui | Méthode par la spécification |
| Toutes les tâches cochées, bilan rempli | Avant archivage | Oui | Méthode par la spécification |
| Lignes « Test » et extrait de spécification de chaque PR à jour | Chaque commit | Oui | Méthode par la spécification |
| Dernier verdict du juge « Accepté », avec sa révision ; aucun fichier hors de `doc/` modifié depuis | Avant archivage | Oui | `../ai-agent/agent-team.md` |
| Chaque critère touché figure au bilan ; vérifications manuelles du plan de test cochées | Avant archivage | Oui | `../ai-agent/agent-team.md` |
| Test de mutation des fichiers modifiés : survivants listés | Fin de fonction | Non, survivants à corriger à la tâche suivante | Ce fichier |
| Test de mutation : seuil et sans recul, aucun survivant non traité | Livraison | Oui | Ce fichier |
| Index des décisions : chaque changement cité existe, une seule fois | Chaque commit | Oui | Méthode par l'ontologie |
| Même règle appliquée à deux endroits : test de concordance sur un jeu de cas commun | Chaque commit | Oui | `../archi/architecture.md` |
| Essai sur l'application réelle (parcours critiques) | Livraison, et après chaque refonte d'interface | Oui | `../../design/ux-ui/ui-architecture.md` |
| Sens des dépendances respecté, aucun cycle | Chaque commit | Oui | `../archi/architecture.md` |
| Aucun secret dans le dépôt ni les artefacts | Chaque commit | Oui | `../security/code-security.md` |
| Chaque exception à un contrôle porte sa règle et son motif ; date de réexamen ni dépassée, ni à plus de 90 jours | Chaque commit | Oui | `check-exceptions.md` |
| Aucune directive d'exception native (`# noqa`, `@ts-ignore`…) sans motif ; nombre d'exceptions par famille sans hausse | Chaque commit | Oui | `check-exceptions.md` |
| CI verte sur la version fusionnée | Avant intégration | Oui | Ce fichier |
| Revue de dérive | Tous les 20 changements ou chaque mois | Non, décisions écrites | `drift-review.md` |
| Cohérence métier (rapport par l'IA) | Avant archivage | Non, décision humaine | Ce fichier |
| Relecture humaine | Avant intégration | Oui | Ce fichier |
| Dépendances : failles connues, maintenance | Voir la fiche | Voir la fiche | `../security/dependencies.md` |

### Les niveaux de contrôle et leur durée

Chaque niveau a une **durée maximale**. Un contrôle qui ne tient pas dans son niveau descend au niveau suivant ; il n'allonge jamais le niveau du dessus. Une CI qui dure des heures n'est plus lancée, ou plus attendue : elle ne protège plus rien.

| Niveau | Quand | Contenu | Durée maximale |
|---|---|---|---|
| **Commit** | Chaque commit (hook) | Contrôles communs, mise en forme, analyse du code, tests de la partie touchée | 3 minutes |
| **Fin de fonction** | Avant le passage du juge | Toute la suite, couverture, mutation des fichiers modifiés (en arrière-plan) | 10 minutes |
| **Livraison** | Avant intégration, sur la version fusionnée | Tout, y compris la mutation du code métier touché et l'essai sur l'application réelle | 25 minutes |
| **Nuit** | Chaque nuit, sur la branche principale | Mutation complète, découpée en lots de 150 minutes au plus | 150 minutes par lot |

- La **mutation** ne bloque qu'à la livraison. En fin de fonction, ses survivants vont dans une liste de suivi du changement (le bilan de `tasks.md`) et se traitent à la tâche suivante. Exception : un survivant sur une **règle critique** est bloquant dès le passage du juge.
- La durée réelle de chaque niveau est **mesurée** et notée à chaque revue de dérive. Un niveau qui dépasse sa durée est corrigé (découpage, parallélisme, ciblage) avant d'ajouter un contrôle.
- Le résumé de la nuit liste les lots coupés, les survivants et les dépassements de délai ; il est lu au début de la journée suivante.

### Prouver que le code intégré est celui qui a été contrôlé

- Une CI lancée sur une copie de travail qui continue à changer ne prouve rien. On contrôle une **copie figée** (révision ou copie dédiée), et on ne modifie ni le code ni les scripts de contrôle pendant qu'elle tourne.
- Le verdict est attaché à une **empreinte** de ce qui a été contrôlé (identifiant de révision, ou empreinte de l'arbre des fichiers). Avant d'intégrer, on vérifie que l'empreinte de ce qu'on intègre est la même.
- La copie de CI n'emporte jamais les fichiers privés (secrets, configuration locale, données réelles) : elle part de ce que suit git.
- Après une fusion, **toute** la batterie de contrôles est relancée : une fusion peut perdre du code sans conflit visible.

### Lancer les bons contrôles au bon moment

Les contrôles lancés dépendent de ce qu'on a touché. Un échec qui se voit en quelques secondes ne doit jamais coûter le temps d'une CI complète.

| Ce qu'on a touché | Ce qu'on lance, en local | Durée |
|---|---|---|
| Spécification ou ontologie seulement | Vocabulaire et traçabilité (`toolbox_checks.py commit`, déjà lancé par le hook) | Quelques secondes |
| Du code, y compris par un remplacement de texte | Mise en forme, analyse du code, tests de la partie touchée | Rapide |
| Prêt à intégrer | La CI complète, une seule fois | Longue |

- **Rapide avant long** : on ne lance la CI complète qu'une fois les contrôles rapides de la partie touchée au vert.
- **Un remplacement mécanique est une modification comme une autre.** Un renommage ou un remplacement de texte dans du code — même dans un libellé — peut casser la mise en forme, la longueur des lignes ou un test : il passe par les contrôles du code. Dans la documentation, il ne passe que par ceux de la documentation. Cas typique : un renommage dans l'ontologie, qui se propage dans tout le projet.
- **La CI échoue vite** : les contrôles les moins chers d'abord (mise en forme, analyse, tests unitaires), les plus longs ensuite ; arrêt au premier échec.
- **Un journal par exécution** : chaque exécution de la CI écrit son propre journal, horodaté, sans écraser le précédent ; sinon on ne peut plus dire après coup quand et pourquoi elle a échoué.

### Qui implémente quoi

- **Fourni par la boîte à outils**, identique pour tous les projets : [`tools/toolbox-checks/`](../../tools/toolbox-checks/README.md) — vocabulaire, traçabilité, format des exceptions (règle, motif, date de réexamen), index des décisions, génération des lignes « Test », contrôles avant archivage (dont la révision jugée), hook git. Installé par `tools/install/` ; le projet l'active, il ne le réécrit pas.
- **Implémenté par chaque projet**, car dépendant de sa stack : la commande de tests, la mesure de couverture (lignes, branches) avec les seuils ci-dessus et la règle sans recul, le test de mutation, le contrôle du sens des dépendances, le détecteur de secrets, la détection des directives d'exception natives de ses outils sans motif et le plafond des exceptions par famille. Branchés dans `commit_commands` de `toolbox-checks.json` et dans la CI.

| Contrôle | Commande |
|---|---|
| Chaque commit | `toolbox_checks.py commit` (via le hook git) |
| Index des décisions seul | `toolbox_checks.py decisions` |
| Exceptions seules | `toolbox_checks.py exceptions` |
| Mise à jour des lignes « Test » | `toolbox_checks.py traceability --write` |
| Mise à jour des extraits de spécification | `toolbox_checks.py extract` |
| Avant archivage | `toolbox_checks.py release doc/changes/<nom> --archive` |
| Archiver une décision sans code | `toolbox_checks.py release doc/changes/<nom> --decision --archive` |
