# Architecture

Une page. Les règles métier restent dans l'ontologie (`doc/ontology/ontology.md`).

## Responsabilités

- `src/domain/` — métier : notes, dossiers, titre d'une note, règles de nommage. Code pur : ni disque, ni réseau, ni horloge.
- `src/application/` — cas d'usage (créer, modifier, déplacer, supprimer, rechercher). Ils reçoivent le stockage et l'horloge par injection, sous forme d'interfaces qu'ils définissent.
- `src/infrastructure/` — adaptateurs : lecture et écriture des fichiers Markdown sur le disque, horloge.
- `src/server/` — serveur HTTP local : il traduit les requêtes en cas d'usage et sert la page. Il écoute sur la machine seule.
- `src/web/` — page du navigateur : affichage et saisie. Elle ne parle au serveur que par HTTP.

## Sens des dépendances autorisé

- `server` → `application` → `domain` ; `infrastructure` → `application` et `domain` (il implémente leurs interfaces).
- Le métier n'importe rien en dehors de lui-même, pas même un module de Node.
- Les cas d'usage n'importent que le métier.
- Les adaptateurs n'importent ni le serveur ni la page.
- La page n'importe rien en dehors d'elle-même.
- Aucun cycle.

Contrôle : `npm run deps` (dependency-cruiser, règles dans `.dependency-cruiser.cjs`). Il échoue aussi si l'analyse ne lit aucun fichier TypeScript. Éprouvé le 2026-12-04 sur une violation volontaire (métier qui importe le disque et un adaptateur) : 3 erreurs, refus.

## Contrats

- Entre la page et le serveur : l'API HTTP locale, décrite dans la spécification de chaque fonction. Source unique des types partagés : à décider à la première fonction.
- Sur le disque : chaque note est un fichier `.md`, lisible par tout éditeur. Format exact (nom de fichier, encodage, fins de ligne) : décision humaine, à prendre à la première fonction.

## Volumes visés et budgets

- Hypothèse à confirmer : jusqu'à 10 000 notes et 500 dossiers, notes de 1 Mo au plus.
- Budgets à fixer avec la première fonction : ouverture de l'application, affichage d'une note, recherche sur le volume visé.

## Commandes

- Types : `npm run typecheck`
- Sens des dépendances : `npm run deps`
- Tests et couverture : `npm run coverage`
- Tout le contrôle d'un commit : `npm run check`
