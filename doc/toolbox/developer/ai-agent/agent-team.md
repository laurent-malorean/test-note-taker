---
type: bonne_pratique
sujet: equipe_d_agents
date: 2026-12-04
voir_aussi:
  - agent-practices.md
  - agent-context.md
  - ../driven-development/bug-fixing.md
  - ../driven-development/check-exceptions.md
  - ../driven-development/development-workflow.md
  - ../driven-development/spec-driven-development.md
  - ../../design/ux-ui/law-of-ui.md
  - ../../tools/agents/README.md
  - ../../tools/commands/change.md
sources:
  - https://www.anthropic.com/engineering/multi-agent-research-system
  - https://arxiv.org/html/2308.00352v7
  - https://arxiv.org/pdf/2510.14509
  - https://arxiv.org/html/2509.13942v1
  - https://arxiv.org/html/2404.04834v4
---

# Équipe d'agents

## L'idée

Le but de la boîte à outils est de **coder avec des agents** : c'est le mode de travail de tout projet. Un changement passe entre plusieurs agents spécialisés — QA, architecte, designer, développeur, juge — **l'un après l'autre**, jamais en même temps. Chacun démarre avec un **contexte neuf**, lit les fichiers de la PR, écrit son résultat dans **son** fichier, et s'arrête. Les agents ne se parlent pas : **les fichiers de la PR sont la seule mémoire commune**.

Pourquoi séquentiel, pas une équipe qui discute :

- Des agents qui échangent entre eux se coordonnent mal : mémoire limitée, vue partielle du projet, échanges inutiles (constat des évaluations de MetaGPT et ChatDev, et d'un banc d'essai indépendant où ces systèmes échouent sur des projets complets).
- Un système multi-agents consomme environ **15 fois** plus de jetons qu'une conversation, et convient mal aux tâches où tous doivent partager le même contexte — c'est le cas du code (Anthropic).
- Un seul agent écrit le code. Les autres préparent ou contrôlent, chacun avec un regard neuf.

Cette fiche dit **qui fait quoi et pourquoi**. L'ordre exact des étapes, la taille du changement, le brief de chaque agent et les conditions « prêt à coder » et « terminé » sont écrits **une seule fois**, dans la commande [`/change`](../../tools/commands/change.md), copiée dans chaque projet : c'est elle que suit la session principale. Le format des fichiers est dans `../driven-development/spec-driven-development.md` ; le TDD, les seuils et les contrôles dans `../driven-development/development-workflow.md`.

## Le pipeline en bref

- **Préparation** : la session principale isole le changement (branche et worktree), confronte la demande, écrit la proposition et met à jour l'ontologie et la spécification ; puis **QA** (critères manquants, plan de test), **architecte** (plan technique), **designer** si l'interface est touchée, **passe légère de l'architecte** ; puis **validation humaine**. Aucun code avant.
- **Développement** : le **développeur**, seul à écrire le code, en TDD, critère par critère ; il commite son travail avant de rendre la main.
- **Contrôle** : le **juge** rend « Accepté » ou « À reprendre » et note la révision jugée ; au plus deux allers-retours avec le développeur ; puis **QA en passe finale**, **relecture humaine**, archivage et intégration.

Le QA passe avant l'architecte pour que le plan technique s'appuie sur des critères complets. Un verdict « Accepté » vaut pour la révision jugée : tout commit de code ensuite demande un nouveau passage du juge, et le contrôle de livraison le refuse sinon. L'avis du juge ne remplace jamais un contrôle automatique.

## Les rôles

Le détail de chaque rôle — ce qu'il lit, écrit, vérifie, et ce qui lui est interdit — est dans sa définition d'agent, seul endroit où il est écrit (le projet la copie telle quelle) :

- **Architecte** ([`architect.md`](../../tools/agents/architect.md)) : plan technique ; métier indépendant de l'infrastructure, réutilisation de l'existant, noms de l'ontologie. N'écrit pas de code.
- **QA** ([`qa.md`](../../tools/agents/qa.md)) : en préparation, ajoute les critères manquants **dans la spécification** et écrit le plan de test (données, vérifications manuelles) ; en passe finale, exécute ces vérifications. N'écrit pas les tests automatiques.
- **Designer** ([`designer.md`](../../tools/agents/designer.md)) : plan d'interface ; chaque zone dimensionnée pour le contenu attendu, états, clavier, accessibilité. N'écrit pas de code.
- **Développeur** ([`developer.md`](../../tools/agents/developer.md)) : seul à écrire le code, en TDD ; tient les tâches et le bilan. Ne modifie ni la spécification ni les plans.
- **Juge** ([`judge.md`](../../tools/agents/judge.md)) : regard neuf, sans le raisonnement du développeur ; vérifie conformité, plans, qualité, **sécurité**, **performance** et seuils ; verdict « Accepté » ou « À reprendre ». Ne modifie pas le code.

> Incident à l'origine du designer en préparation : dans une application de notes, la fenêtre « Ajouter au cahier » sert à saisir une ligne ou un paragraphe ; sa zone de saisie n'affiche que quatre lignes et la fenêtre occupe environ un quart de l'écran. Personne ne s'est posé la question de la taille du contenu attendu.

## Proportionner

La taille du changement décide des agents mobilisés : pipeline complet pour une fonctionnalité avec interface, sans designer sans interface, dossier léger pour un bug qui révèle une exigence manquante, développeur puis juge pour un bug déjà spécifié, développeur seul pour un remaniement. Le détail, étape par étape, est dans la commande `/change`.

## Les règles de conduite

- **Séquentiel** : un agent à la fois. Seules des tâches réellement indépendantes peuvent tourner en parallèle (par exemple deux lectures de code sans lien).
- **Contexte neuf** : chaque agent est lancé sans l'historique de la session ; il ne connaît que ce que lui donnent les fichiers de la PR et son brief.
- **Un fichier par rôle** : un agent n'écrit que dans son fichier (et, pour le QA, dans la spécification ; pour le développeur, dans le code et `tasks.md`).
- **Résumé structuré** : chaque agent termine par un résumé court — ce qu'il a écrit, les points ouverts — que la session principale relaie.
- **Rien n'est cru sur parole** : un agent vérifie dans les fichiers et le code ce qu'un autre affirme.
- **Droits minimaux** : chaque agent n'a que les outils dont son rôle a besoin. Les outils d'écriture ne se limitent pas à un fichier : l'interdiction d'écrire du code, pour l'architecte, le designer, le QA et le juge, tient à leur définition, et le juge la vérifie.
- **Pas d'auto-validation** : un agent ne valide jamais sa propre exception à un contrôle, ni sa propre modification d'un test d'acceptation ou d'un seuil (voir `../driven-development/check-exceptions.md`).
- **Décisions réservées** : ce qu'un agent ne tranche pas seul est listé dans `agent-context.md` ; ces points deviennent « À clarifier ».
- **Arrêt** : au plus deux allers-retours développeur ↔ juge ; un point qu'aucun agent ne peut trancher devient « À clarifier » et remonte à l'humain.

## Les définitions d'agents

Les définitions sont dans [`tools/agents/`](../../tools/agents/README.md) : une par rôle, indépendantes de la stack. Le script d'installation (`tools/install/`) les copie dans `.claude/agents/` du projet, avec la commande `/change`, les modèles, les contrôles communs et les fiches (`doc/toolbox/`). Le `CLAUDE.md` du projet donne aux agents les commandes de tests, de couverture et de mutation, les seuils et l'emplacement des lois UI et des constantes.

Les définitions d'agents et la commande `/change` sont autonomes : un agent lancé avec un contexte neuf ne lit pas les fiches. C'est l'exception assumée à la règle « une information, un seul endroit ».

## Éprouver le juge

Le juge est une hypothèse tant qu'on ne l'a pas vu trouver des défauts. À l'installation dans un projet, puis après chaque modification de sa définition, on lui soumet deux PR de test, dans une copie jetable :
- une PR avec des défauts connus : un droit non vérifié, un test sans vraie assertion, une règle recopiée dans un second point d'entrée, une exception sans motif ;
- une PR saine.

Il doit trouver chaque défaut de la première, sans inventer de point bloquant sur la seconde. Sinon, on corrige sa définition, puis on recommence.
