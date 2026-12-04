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
- Stack : TypeScript sur Node.js 22 ou plus, sans framework pour l'instant ; décision et outillage dans `doc/changes/archive/2026-12-04-choix-de-la-stack/proposal.md`.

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

Les règles de l'ontologie dont la violation coûte le plus (intégrité des notes, action irréversible), par leur identifiant. Elles restent écrites dans l'ontologie.
- `note.jamais-ecrasee` : créer une note n'écrase jamais un fichier existant.
- `note.ecriture-complete` : un fichier de note sur le disque est toujours complet.
- `carnet.confinement` : rien n'est lu ni écrit en dehors du carnet, liens symboliques compris.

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

- Installer depuis un clone propre : `npm ci` (scripts d'installation désactivés par `.npmrc`)
- Lancer l'application : `npm start -- <chemin du carnet>` (dossier existant, jamais créé ; sinon refus « Carnet introuvable : indiquez le chemin d'un dossier existant ») ; page à l'adresse affichée, `http://127.0.0.1:4319/` par défaut, port changeable par la variable `NOTES_PORT`
- Contrôles rapides (types et tests de la partie touchée) : `npm run typecheck` puis `npx vitest run <fichiers de test>`
- Suite complète, avec types, sens des dépendances et directives natives : `npm run check`
- Couverture lignes et branches, seuils compris : `npm run coverage`
- Mutation des fichiers modifiés : `npm run mutation -- --mutate <fichiers>`
- Mutation complète (nuit, en CI) : `npm run mutation`
- Secrets : `npm run secrets` (fichiers indexés) ; failles des dépendances : `npm run audit`
- Contrôles communs : `python3 tools/toolbox-checks/toolbox_checks.py commit` (lancé par le hook git)
- Livraison d'un changement : `python3 tools/toolbox-checks/toolbox_checks.py release doc/changes/<nom> --archive`

## Seuils

Ceux du flux de développement, ou plus hauts ; jamais plus bas sans décision écrite. Aucun recul accepté.
- Code métier (domaine, cas d'usage) et code qui applique les règles critiques (stockage disque, serveur) : lignes ≥ 90 %, branches ≥ 90 %, mutants détectés ≥ 80 %.
- Reste du code : lignes ≥ 80 %, branches ≥ 80 %.
- Exigences : 100 % des critères et des règles testables ont un test.
- Code exclu de la mesure : aucun ; la mesure porte sur `src/` et `tools/*.ts` (`vitest.config.ts`).

## Interface

- Lois UI : `doc/toolbox/design/ux-ui/law-of-ui.md` ; architecture de l'interface : `doc/toolbox/design/ux-ui/ui-architecture.md`.
- Constantes de design (couleurs, typographie, espacements, largeurs supportées) : `doc/design/design-constants.md`, écrites en propriétés CSS dans `src/web/styles.css` seulement.
- Catalogue des composants et patron « liste et détail » : `doc/design/components.md`. Textes affichés : `src/web/messages.ts`.
- Aucun style n'est écrit dans un élément (politique de sécurité du contenu) ; tout passe par des classes de `src/web/styles.css`.

## Environnements et données de test

- Machine locale uniquement.
- Données de test : carnets créés par les tests dans un dossier temporaire, jamais le carnet réel de l’utilisateur.

## Droits de l'agent et limites

- L'agent lance les tests et l'application en local. Il ne lit ni n'écrit jamais le carnet réel de l’utilisateur.
- Jamais de contournement d'un contrôle (`--no-verify`, test désactivé, seuil baissé).
