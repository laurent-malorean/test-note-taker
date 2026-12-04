# Architecture

Une page. Les règles métier restent dans l'ontologie (`doc/ontology/ontology.md`).

## Responsabilités

- `src/domain/` — métier : notes, dossiers, titre d'une note, règles de nommage. Code pur : ni disque, ni réseau, ni horloge.
- `src/application/` — cas d'usage (créer, modifier, déplacer, supprimer, rechercher). Ils reçoivent le stockage et l'horloge par injection, sous forme d'interfaces qu'ils définissent.
- `src/infrastructure/` — adaptateurs : lecture et écriture des fichiers Markdown sur le disque, horloge.
- `src/server/` — serveur HTTP local : il traduit les requêtes en cas d'usage et sert la page. Il écoute sur la machine seule. `src/server/main.ts` est le seul endroit qui assemble les couches (adaptateurs, cas d'usage, serveur).
- `src/web/` — page du navigateur : affichage et saisie. Elle ne parle au serveur que par HTTP.
- `src/contract/` (validé le 2026-12-04, `creer-une-note`) — types seuls des échanges HTTP entre la page et le serveur. N'importe rien ; la page ne l'importe qu'en `import type`.

## Sens des dépendances autorisé

- `server` → `application` → `domain` ; `infrastructure` → `application` et `domain` (il implémente leurs interfaces).
- Le métier n'importe rien en dehors de lui-même, pas même un module de Node.
- Les cas d'usage n'importent que le métier.
- Les adaptateurs n'importent ni le serveur ni la page.
- La page n'importe rien en dehors d'elle-même, sauf des types du contrat (`import type` seulement ; le navigateur ne charge jamais le contrat).
- Le contrat (`src/contract/`) n'importe rien.
- Aucun cycle.

Contrôle : `npm run deps` (dependency-cruiser, règles dans `.dependency-cruiser.cjs`). Il échoue aussi si l'analyse ne lit aucun fichier TypeScript. Éprouvé le 2026-12-04 sur une violation volontaire (métier qui importe le disque et un adaptateur) : 3 erreurs, refus. Règles du contrat (`contrat-sans-dependance`, `page-isolee`, `page-contrat-types-seulement`) éprouvées le 2026-12-04 sur 6 violations volontaires, supprimées ensuite : 8 erreurs, refus (code de sortie 8) ; métier et cas d'usage qui importent le contrat, contrat qui importe le métier, page qui importe une valeur du métier ou d'un adaptateur, page qui importe une valeur du contrat, serveur qui importe la page. Un `import type` du contrat par la page est accepté.

## Contrats

- Entre la page et le serveur : l'API HTTP locale (`GET /api/notebook`, `POST /api/notes`), schéma dans `doc/changes/archive/2026-12-04-creer-une-note/technical-plan.md` puis, une fois livré, dans `src/contract/http-api.ts` (source unique, validée). Le serveur renvoie des codes d'erreur ; les messages affichés sont dans la page.
- Sur le disque : chaque note est un fichier `.md`, lisible par tout éditeur. Format exact (nom de fichier, encodage, fins de ligne) : décision humaine en attente (questions de `creer-une-note`). Création toujours exclusive et complète : fichier temporaire caché (`.<aléatoire>.creating`), vidé sur le disque, puis relié sous son nom final par un lien physique, qui échoue si le nom existe.
- Service de la page : les modules TypeScript de `src/web/` sont servis en JavaScript après effacement des types par Node (`stripTypeScriptTypes` de `node:module`), au démarrage, sans étape de construction ni dépendance. Liste fermée de fichiers, en-têtes de sécurité (CSP `default-src 'self'`, `nosniff`).

## Volumes visés et budgets

- Hypothèse à confirmer : jusqu'à 10 000 notes et 500 dossiers, notes de 1 Mo au plus. Écart : le critère `notes.creer-note.texte-tres-long` exige 5 Mo ; taille maximale proposée 10 Mio (à valider).
- Budgets proposés par `creer-une-note`, à valider : carnet affiché en moins de 1 s pour 10 000 notes et 500 dossiers sur SSD (4 Kio lus par note, 32 fichiers ouverts à la fois au plus) ; note de 1 Mo créée en moins de 200 ms, réponse comprise.
- Budgets encore à fixer : affichage d'une note, recherche sur le volume visé.

## Commandes

- Types : `npm run typecheck`
- Sens des dépendances : `npm run deps`
- Tests et couverture : `npm run coverage`
- Tout le contrôle d'un commit : `npm run check`
