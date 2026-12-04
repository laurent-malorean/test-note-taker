# test-note-taker

<!-- Manifeste du projet : seul point d'entrée des agents, 150 lignes au plus.
     Il renvoie vers les références, il ne les recopie pas. Remplacer chaque <…> ;
     supprimer une ligne sans objet plutôt que la laisser vide. -->

Projet pilote de la boîte à outils MALOREAN_DEVELOPER_TOOLBOX : il sert à vérifier que l'équipe d'agents mène un vrai projet de bout en bout.

## Mission et profil

- Mission : gestionnaire de notes pour une personne seule sur sa machine. Elle range ses notes dans des dossiers, les crée, les modifie, les supprime et les retrouve par une recherche. Chaque note est un fichier Markdown sur son disque, lisible et modifiable par tout autre éditeur.
- Le titre d'une note est sa première ligne.
- Profil : application interactive, locale. Une page dans le navigateur et un petit serveur local qui lit et écrit les fichiers ; aucune exposition au réseau (écoute sur la machine seule).
- Données : notes personnelles de l'utilisateur. Effets irréversibles : suppression d'une note ou d'un dossier, écrasement d'un fichier.
- Hors périmètre : images et pièces jointes, synchronisation entre appareils, partage, plusieurs utilisateurs. On reprend l'idée d'une application de notes, jamais l'apparence d'un produit existant.
- Stack : à décider avec l'architecte lors du démarrage (décision humaine) ; les commandes ci-dessous seront remplies alors.

## Boîte à outils

- Révision appliquée : voir `doc/toolbox/VERSION.json`.
- Copie des fiches de la boîte à outils : `doc/toolbox/`. On ne modifie jamais une copie (ni ces fiches, ni `.claude/agents/`, ni `.claude/commands/`, ni `doc/changes/_templates/`, ni `tools/toolbox-checks/`) : un besoin propre au projet s'écrit ici, une correction générale remonte dans la boîte à outils.
- Flux de développement (ordre de travail, TDD, seuils, contrôles) : `doc/toolbox/developer/driven-development/development-workflow.md`.
- Règles de conduite de l'agent : `doc/toolbox/developer/ai-agent/agent-practices.md`.

## Façon de travailler

- Toute évolution, tout bug, toute décision passe par la commande `/change <demande>`, qui mène l'équipe d'agents (QA, architecte, designer, développeur, juge).
- Bug : `doc/toolbox/developer/driven-development/bug-fixing.md`. Exception à un contrôle : `doc/toolbox/developer/driven-development/check-exceptions.md`.
- Revue de dérive tous les 20 changements ou chaque mois : `doc/toolbox/developer/driven-development/drift-review.md`, avec un audit à tour de rôle (`audits.md`, même dossier).

## Références du projet

- Ontologie : `doc/ontology/ontology.md`
- Spécifications : `doc/specs/`
- Changements : `doc/changes/` (en cours), `doc/changes/archive/` (livrés)
- Architecture, volumes et budgets : `doc/architecture.md`
- Sécurité : `doc/security.md`
- Démarrage : `doc/bootstrap.md`

## Règles critiques

Les règles de l'ontologie dont la violation coûte le plus (intégrité des notes, action irréversible), par leur identifiant. Elles restent écrites dans l'ontologie, à écrire au démarrage.

## Décisions réservées à l'humain

Un point de cette liste n'est jamais tranché par un agent : il devient « ⚠ À clarifier » et remonte.
- Ambiguïté métier.
- Changement de format de données, de propriété ou de droits.
- Palette, navigation, nouveau patron d'interface, nouveau geste, raccourci clavier.
- Compromis de performance.
- Nouvelle dépendance structurante.
- Modification d'un seuil, d'un contrôle ou d'une règle.
- Format des fichiers de notes sur le disque (nom, extension, encodage, emplacement).

L'agent décide seul : écran classique assemblé avec les composants et patrons existants ; cas d'usage dont les règles sont écrites ; nouveau point d'entrée qui réutilise une action existante ; remaniement sans changement de comportement ; documentation de ses choix.

## Commandes

- Installer depuis un clone propre : `<commande>`
- Lancer l'application : `<commande>`
- Contrôles rapides (mise en forme, analyse, tests de la partie touchée) : `<commande>`
- Suite complète : `<commande>`
- Couverture lignes et branches : `<commande>`
- Mutation des fichiers modifiés : `<commande>`
- Mutation complète (nuit) : `<commande>`
- Contrôles communs : `python3 tools/toolbox-checks/toolbox_checks.py commit` (lancé par le hook git)
- Livraison d'un changement : `python3 tools/toolbox-checks/toolbox_checks.py release doc/changes/<nom> --archive`

## Seuils

Ceux du flux de développement, ou plus hauts ; jamais plus bas sans décision écrite. Aucun recul accepté.
- Code métier (domaine, cas d'usage) : lignes ≥ 90 %, branches ≥ 90 %, mutants détectés ≥ 80 %.
- Reste du code : lignes ≥ 80 %, branches ≥ 80 %.
- Exigences : 100 % des critères et des règles testables ont un test.
- Code exclu de la mesure : <code généré, configuration — liste exacte dans la configuration de l'outil>.

## Interface

- Lois UI : `doc/toolbox/design/ux-ui/law-of-ui.md` ; architecture de l'interface : `doc/toolbox/design/ux-ui/ui-architecture.md`.
- Constantes de design (tokens, typographie, espacements) : `<chemin>`
- Catalogue des composants et patrons d'écran : `<chemin>`
- Largeurs supportées : minimale `<px>`, maximale `<px>`.

## Environnements et données de test

- Machine locale uniquement.
- Données de test : dossiers de notes créés par les tests dans un répertoire temporaire, jamais le dossier de notes réel de l'utilisateur.

## Droits de l'agent et limites

- L'agent lance les tests et l'application en local. Il ne lit ni n'écrit jamais le dossier de notes réel de l'utilisateur.
- Jamais de contournement d'un contrôle (`--no-verify`, test désactivé, seuil baissé).
