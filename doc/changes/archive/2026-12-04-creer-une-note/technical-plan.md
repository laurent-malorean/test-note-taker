# Plan technique — creer-une-note

Premier code du projet : `src/` est vide. Toutes les couches naissent ici, chacune avec le strict nécessaire pour afficher le carnet et créer une note. Aucune dépendance livrée n'est ajoutée.

## Couches et modules touchés

Noms tirés de la colonne « Code » de l'ontologie (`Notebook`, `Folder`, `Note`, `Title`, `FileName`).

- `src/domain/` (pur : aucun module de Node, seulement les objets globaux du langage comme `Intl` et `TextEncoder`)
  - `title.ts` — `titleOf(text): Title` : première ligne (coupée au premier `\n`, `\r` final retiré), puis marques Markdown de début de ligne retirées et espaces de bord retirés. Seul endroit qui dit ce qu'est un titre, pour l'affichage comme pour le nommage.
  - `file-name.ts` — `fileNameFromTitle(title): FileName` (règle de déduction), `withSuffix(fileName, n)` (« Courses 2.md »), `sameFileName(a, b)` (seule fonction d'égalité des noms : forme NFC puis casse ignorée), `isNoteFileName(name)` (extension `.md`, nom non caché).
  - `choose-file-name.ts` — `chooseFileName(wanted, takenNames): FileName` : premier nom de la suite `wanted`, `wanted 2`, `wanted 3`… qui n'est équivalent à aucun nom pris.
  - `folder-path.ts` — `parseFolderPath(raw): FolderPath | refus` : chemin relatif au carnet, segments séparés par `/`, `""` pour la racine. Refuse tout chemin absolu, lettre de disque, `\`, `..`, `.`, segment vide, caractère nul. Premier rempart du confinement, sans disque.
  - `note.ts` — types `Note` (dossier, nom de fichier, titre), `FolderTree` (dossier, sous-dossiers, notes), `NoteText` (texte validé : Unicode bien formé, taille maximale).
  - `note-policy.ts` — un seul fichier pour les règles métier tranchées par l'humain le 2026-12-04 (voir « Décisions de l'humain et endroit unique où elles se branchent »).
- `src/application/`
  - `note-store.ts` — interface `NoteStore`, définie ici, implémentée par l'adaptateur disque.
  - `show-notebook.ts` — cas d'usage « afficher le carnet ».
  - `create-note.ts` — cas d'usage « créer une note » ; contient la file qui fait passer les créations une par une.
- `src/infrastructure/`
  - `file-system-note-store.ts` — `FileSystemNoteStore` : lecture de l'arborescence, résolution sûre d'un dossier, création exclusive et complète d'un fichier. Reçoit en paramètre le sous-ensemble de `node:fs/promises` qu'il utilise, pour que les tests injectent une panne au milieu d'une écriture ou un disque plein.
- `src/contract/` (dossier nouveau, décidé par l'humain le 2026-12-04 : voir « Décisions validées par l'humain »)
  - `http-api.ts` — types seuls des échanges entre la page et le serveur. Aucun code exécuté, aucun import.
- `src/server/`
  - `main.ts` — point de lancement et seul endroit qui assemble les couches : lit le chemin du carnet, construit `FileSystemNoteStore`, les cas d'usage, le serveur.
  - `http-server.ts` — routes, gardes d'origine et d'hôte, lecture bornée du corps, traduction résultat → réponse HTTP.
  - `request-validation.ts` — vérification de la forme des demandes (types exacts, champs présents).
  - `page-assets.ts` — sert la page : liste fermée de fichiers de `src/web/`, types TypeScript effacés au démarrage.
- `src/web/`
  - `index.html`, `styles.css` — la page ; constantes de design et composants viennent du plan d'interface.
  - `app.ts` — point d'entrée de la page : assemble l'état, le client et la vue.
  - `notebook-state.ts` — état de la page en types explicites (voir « Erreurs et concurrence ») et ses transitions ; pur, testé sans navigateur.
  - `api-client.ts` — appels HTTP ; `fetch` injecté pour les tests.
  - `view.ts` — construction du DOM avec `createElement` et `textContent` uniquement (jamais `innerHTML` pour un texte de l'utilisateur) ; le `document` est injecté, les tests passent un faux document minimal.
  - `messages.ts` — textes affichés, dont « Ce dossier n'existe plus » et « La note n'a pas pu être enregistrée ».
- Hors `src/`
  - `package.json` — script `start` : `node --experimental-strip-types src/server/main.ts`.
  - `.dependency-cruiser.cjs` — deux règles pour `src/contract/` (modification du contrôle décidée par l'humain le 2026-12-04, faite par le développeur).
  - `doc/architecture.md` — contrats, assemblage, service de la page, budgets proposés (mis à jour avec ce plan).

## Découpage

Ordre de développement, en TDD. Chaque étape cite les critères qu'elle fait passer ; les critères qui dépendaient d'un point à clarifier suivent les décisions de l'humain du 2026-12-04, chacune branchée au seul endroit indiqué.

1. **Titre** (`domain/title.ts`) — `notes.afficher-carnet.titre`, `notes.afficher-carnet.titre-unicode`, `notes.afficher-carnet.fins-de-ligne-windows`, `notes.afficher-carnet.titre-marques-markdown`, `notes.afficher-carnet.note-vide` (partie titre).
2. **Nom de fichier et égalité des noms** (`domain/file-name.ts`) — `notes.nommer-fichier.titre-simple`, `notes.nommer-fichier.caracteres-interdits`, `notes.nommer-fichier.titre-vide`, `notes.nommer-fichier.marques-markdown`, `notes.nommer-fichier.espaces-en-trop`, `notes.nommer-fichier.titre-long`, `notes.nommer-fichier.titre-unicode`, `notes.nommer-fichier.que-des-caracteres-interdits`, `notes.nommer-fichier.titre-en-points`.
3. **Choix d'un nom libre** (`domain/choose-file-name.ts`) — `notes.eviter-doublon.meme-titre`, `notes.eviter-doublon.casse`, `notes.eviter-doublon.forme-unicode`, `notes.eviter-doublon.suffixe-deja-pris`, `notes.eviter-doublon.autre-dossier`, `notes.eviter-doublon.dossier-de-meme-nom`, `notes.eviter-doublon.equivalents-existants` (ces deux derniers aussi à l'étape 7).
4. **Chemin de dossier et texte de note** (`domain/folder-path.ts`, `domain/note.ts`) — `notes.refuser-hors-carnet.chemin-remontant`, `notes.refuser-hors-carnet.chemin-absolu`, `notes.refuser-hors-carnet.chemin-remontant-masque` (partie chemin), `notes.creer-note.texte-vide`, `notes.creer-note.texte-tres-long` (limite).
5. **Cas d'usage « créer une note »** avec un faux `NoteStore` (`application/create-note.ts`) — `notes.creer-note.dans-un-dossier` (logique), `notes.eviter-doublon.texte-inchange`, `notes.eviter-doublon.simultane`, `notes.eviter-doublon.simultane-casse`, `notes.refuser-ecrasement.fichier-apparu` (nom pris au moment de l'écriture → nouveau nom), `notes.ecrire-completement.nouvel-essai`, `notes.refuser-ecrasement.panne-apres-ecriture` (décidé le 2026-12-04 : seconde note, rien d'écrasé).
6. **Cas d'usage « afficher le carnet »** avec un faux `NoteStore` (`application/show-notebook.ts`) — `notes.afficher-carnet.arborescence`, `notes.afficher-carnet.autres-fichiers`, `notes.afficher-carnet.carnet-vide` (données), `notes.afficher-carnet.note-illisible` (politique).
7. **Stockage sur le disque** (`infrastructure/file-system-note-store.ts`), testé sur un carnet créé dans un dossier temporaire — `notes.creer-note.dans-un-dossier`, `notes.creer-note.a-la-racine`, `notes.creer-note.sous-dossier`, `notes.creer-note.texte-exact`, `notes.creer-note.texte-tres-long`, `notes.creer-note.dossier-disparu`, `notes.creer-note.dossier-devenu-fichier`, `notes.refuser-ecrasement.fichier-apparu`, `notes.refuser-ecrasement.fichier-apparu-casse`, `notes.ecrire-completement.panne`, `notes.ecrire-completement.disque-plein`, `notes.ecrire-completement.dossier-protege`, `notes.ecrire-completement.arret-brutal`, `notes.refuser-hors-carnet.lien-symbolique`, `notes.refuser-hors-carnet.lien-symbolique-fichier`, `notes.eviter-doublon.dossier-de-meme-nom`, `notes.afficher-carnet.arborescence`, `notes.afficher-carnet.autres-fichiers`, `notes.afficher-carnet.note-illisible`, `notes.afficher-carnet.lien-symbolique-exterieur`, `notes.afficher-carnet.fins-de-ligne-windows`. Les pannes (écriture au milieu, disque plein) sont injectées par le sous-ensemble de `fs` passé à l'adaptateur ; l'arrêt brutal est simulé en laissant un fichier temporaire non relié, puis en relisant le carnet. `notes.eviter-doublon.equivalents-existants` n'est testable sur le disque que s'il distingue la casse ou la forme Unicode : sinon le test du cas d'usage (étape 5) le couvre, et le test disque est ignoré avec sa raison.
8. **API HTTP locale** (`server/http-server.ts`, `server/request-validation.ts`), testée par de vraies requêtes sur un serveur lancé sur un port libre — `notes.creer-note.demande-mal-formee`, `notes.refuser-hors-carnet.autre-site`, `notes.refuser-hors-carnet.autre-nom-de-machine`, `notes.refuser-hors-carnet.autre-machine` (adresse d'écoute `127.0.0.1` vérifiée), `notes.refuser-hors-carnet.chemin-remontant-masque` (`..` encodé dans l'adresse), et un test par chemin d'accès pour chaque règle critique (voir « Points d'entrée et règles »).
9. **Service de la page** (`server/page-assets.ts`) — aucun critère propre ; tests : seuls les fichiers de la liste sont servis, type `text/javascript` pour les modules, en-têtes de sécurité présents, aucun chemin remontant.
10. **Page** (`web/notebook-state.ts`, `web/api-client.ts`, `web/view.ts`, `web/messages.ts`) — `notes.afficher-carnet.carnet-vide` (message), `notes.creer-note.double-envoi`, `notes.creer-note.reponse-lente`, `notes.creer-note.apres-enregistrement`, `notes.creer-note.dossier-disparu` (message), `notes.creer-note.dossier-devenu-fichier` (message), `notes.ecrire-completement.panne`, `notes.ecrire-completement.disque-plein`, `notes.ecrire-completement.dossier-protege` (message et texte gardé), `notes.ecrire-completement.nouvel-essai` (texte renvoyé tel quel).
11. **Lancement** (`server/main.ts`, script `start`) — test d'assemblage : serveur lancé sur un carnet temporaire, une note créée puis relue par l'API. Puis les vérifications manuelles du plan de test.

## Points d'entrée et règles

### Afficher le carnet
- Point d'entrée : `GET /api/notebook`, appelé par la page à l'ouverture.
- Cas d'usage unique : `showNotebook()`.
- `carnet.confinement` : l'adaptateur parcourt le carnet sans jamais suivre un lien symbolique (entrées lues avec leur type, `lstat`) ; un lien n'est ni listé ni ouvert. Les fichiers sont ouverts avec l'option qui refuse de suivre un lien (`O_NOFOLLOW`).
- `note.titre-premiere-ligne` : `titleOf` du métier, appliqué par le cas d'usage aux premiers octets lus.
- `note.fichier-markdown` (lecture) : `isNoteFileName` du métier ; les autres fichiers et les fichiers cachés sont ignorés.
- Droits : un seul acteur. Le serveur vérifie l'hôte de chaque requête (voir « Créer une note ») ; la lecture n'est pas protégée par l'origine, car une page d'un autre site ne peut pas lire la réponse sans en-tête CORS, et le serveur n'en envoie jamais.

### Créer une note
- Point d'entrée unique : `POST /api/notes`, appelé par le formulaire de la page. Aucun autre chemin pour l'instant (ni import, ni outil pour agent).
- Cas d'usage unique : `createNote({ folder, text })`.
- Droits et origine, vérifiés dans le serveur avant tout appel au cas d'usage (`http-server.ts`, une seule fonction de garde pour toutes les routes) :
  - écoute sur `127.0.0.1` seulement (`notes.refuser-hors-carnet.autre-machine`) ;
  - en-tête `Host` égal à `127.0.0.1:<port>` ou `localhost:<port>`, sinon 403 (`notes.refuser-hors-carnet.autre-nom-de-machine`, attaque par changement d'adresse DNS) ;
  - pour toute requête qui modifie : en-tête `Origin` présent et égal à l'origine du serveur, sinon 403 (`notes.refuser-hors-carnet.autre-site`) ; `Content-Type: application/json` exigé, sinon 415 ;
  - aucun en-tête CORS n'est jamais envoyé.
- `carnet.confinement`, en deux temps :
  - métier : `parseFolderPath` refuse tout chemin qui sort du carnet sans regarder le disque (`chemin-remontant`, `chemin-absolu`, `chemin-remontant-masque`) ;
  - adaptateur : `resolveFolder` descend segment par segment depuis le chemin réel du carnet avec `lstat` ; un segment absent ou qui n'est pas un dossier donne « dossier disparu », un lien symbolique donne « hors du carnet » ; puis le chemin réel du dossier est comparé au chemin réel du carnet (`lien-symbolique`).
- `note.fichier-markdown` (écriture) : `fileNameFromTitle` donne toujours l'extension `.md` ; le texte est écrit en UTF-8 par l'adaptateur, après refus par le métier d'un texte Unicode mal formé (moitié de caractère seule), qui ne pourrait pas être écrit exactement.
- `note.nom-depuis-titre` : `titleOf` puis `fileNameFromTitle`, appelés par le cas d'usage.
- `dossier.noms-uniques` : `chooseFileName` (métier) sur la liste de tous les noms du dossier, quel que soit leur type (fichier, dossier, lien) ; appelé par le cas d'usage seulement.
- `note.jamais-ecrasee` : l'adaptateur ne crée jamais un fichier par une écriture qui écrase. Le fichier final naît d'un lien physique (`link`) vers le fichier temporaire complet : l'opération échoue si le nom existe déjà, lien symbolique compris, sans jamais le suivre (`notes.refuser-hors-carnet.lien-symbolique-fichier`). C'est le dernier rempart, même si un fichier apparaît après le choix du nom.
- `note.ecriture-complete` : l'adaptateur écrit d'abord un fichier temporaire caché, le vide sur le disque (`fsync`), puis le relie sous son nom final. Le nom final n'existe donc jamais tant que le contenu n'est pas complet.

### Colonne « Appliquée où » de l'ontologie
Les deux règles critiques qui ont déjà la colonne remplie (`carnet.confinement`, `note.jamais-ecrasee`) correspondent au plan. Les valeurs que le plan donne aux autres sont à reporter dans l'ontologie par le QA ou l'humain (l'architecte ne la modifie pas) :
- `note.ecriture-complete` : « API locale → cas d'usage créer une note → stockage des notes (fichier temporaire complet, puis lien vers le nom final) ».
- `dossier.noms-uniques` : « API locale → cas d'usage créer une note (choix du nom, une création à la fois) ; stockage des notes (création exclusive) ».
- `note.nom-depuis-titre`, `note.titre-premiere-ligne`, `note.fichier-markdown` : métier (`fileNameFromTitle`, `titleOf`, `isNoteFileName`), appelés par les deux cas d'usage.

## Contrats

Source unique : `src/contract/http-api.ts` (types seuls), importé avec `import type` par le serveur et par la page. Les messages affichés ne passent pas dans l'API : le serveur renvoie un code, la page le traduit (`web/messages.ts`).

### `GET /api/notebook`
- 200 :
  ```json
  { "root": { "path": "", "name": "", "folders": [ /* FolderView */ ], "notes": [ /* NoteView */ ] } }
  ```
  - `FolderView` : `{ "path": "Travail/Projets", "name": "Projets", "folders": FolderView[], "notes": NoteView[] }` ; `path` est le chemin relatif au carnet, séparé par `/`, tel que lu sur le disque.
  - `NoteView` : `{ "kind": "note", "fileName": "Courses.md", "title": "Courses" }` ou `{ "kind": "unreadable", "fileName": "ancien.md" }` (décidé le 2026-12-04 : la note illisible est affichée par son nom de fichier).
  - Ordre : aucun ordre garanti par le serveur ; le tri est fait par la page (voir « Contrôle de cohérence avec le plan d'interface »).
- 500 `{ "error": "read-failed" }` : le carnet lui-même est illisible ou a disparu.

### `POST /api/notes`
- Demande : `{ "folder": "Travail", "text": "Réunion\nOrdre du jour" }`. `folder` : chaîne, `""` pour la racine. `text` : chaîne. Tout autre type, champ absent ou valeur nulle → 400. Champs en trop : ignorés.
- 201 : `{ "note": { "folder": "Travail", "fileName": "Réunion.md", "title": "Réunion" } }` — nom de fichier réellement créé sur le disque.
- Refus et échecs : `{ "error": <code> }`
  - 400 `invalid-request` — forme de la demande (`notes.creer-note.demande-mal-formee`).
  - 400 `outside-notebook` — chemin refusé par le métier, ou dossier qui est un lien symbolique.
  - 400 `empty-note` — texte vide ou fait seulement d'espaces (décidé le 2026-12-04) → « La note est vide ».
  - 403 `forbidden` — hôte ou origine refusés (corps facultatif).
  - 404 `folder-missing` — dossier absent ou devenu fichier → « Ce dossier n'existe plus ».
  - 413 `too-large` — texte au-delà de la taille maximale (10 Mio, décidée le 2026-12-04), ou corps de requête au-delà de la limite de lecture → « La note est trop longue ».
  - 415 `unsupported-media-type` — corps qui n'est pas du JSON déclaré.
  - 500 `write-failed` — panne, disque plein, dossier protégé → « La note n'a pas pu être enregistrée ».

### Sur le disque
- Fichier de note : texte tel que reçu, encodé en UTF-8, sans marque d'ordre des octets, fins de ligne non modifiées (décidé le 2026-12-04 ; branchement unique dans `note-policy.ts`). Nom de fichier écrit en forme NFC.
- Fichier temporaire : `.<identifiant aléatoire>.creating` dans le dossier de la note. Caché et sans extension `.md`, il n'est jamais affiché comme note.

### Service de la page
- `GET /` → `src/web/index.html` ; `GET /<fichier>.ts` → module de `src/web/`, types effacés par `stripTypeScriptTypes` de `node:module` (présent dans Node 22.13, sans dépendance), servi en `text/javascript`. Les imports de la page gardent l'extension `.ts` : le navigateur se fie au type déclaré, pas à l'extension.
- Liste des fichiers servis fixée au démarrage depuis `src/web/` ; toute autre adresse → 404. Contenus préparés une fois au démarrage, gardés en mémoire.
- En-têtes de chaque réponse : `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`.
- `stripTypeScriptTypes` est marquée expérimentale par Node : un seul module l'appelle (`page-assets.ts`) ; si elle change, le repli est `tsc` en dépendance de développement, avec une étape de construction.

## Erreurs et concurrence

### Créer une note — étapes, état après échec
Chaque étape est dans le cas d'usage, sauf mention de l'adaptateur. « Rien » signifie : aucun fichier ni dossier créé ou modifié dans le carnet.
1. Garde d'hôte et d'origine, lecture bornée du corps, forme de la demande (serveur) → refus 403, 413, 415 ou 400 ; rien.
2. `parseFolderPath`, validation du texte (métier) → 400 ou 413 ; rien. Toute l'entrée est validée avant le premier accès au disque.
3. Entrée dans la file des créations (une à la fois, dans le processus).
4. `resolveFolder` (adaptateur) → `folder-missing` ou `outside-notebook` ; rien. Aucun dossier n'est jamais créé.
5. `listNames(folder)` (adaptateur) → erreur de lecture : `write-failed` ; rien.
6. `chooseFileName` (métier).
7. `writeTemporary` (adaptateur) : ouverture exclusive du fichier temporaire, écriture, `fsync`, fermeture → en cas d'échec (panne, disque plein, droits) : suppression du temporaire, `write-failed`. Si la suppression échoue aussi : un fichier caché `.creating` reste, jamais affiché comme note ; ligne de journal.
8. `link(temporaire, nom final)` (adaptateur) :
   - le nom existe déjà → `name-taken` : le nom est ajouté aux noms pris, retour à l'étape 6 ; au plus 100 essais, puis `write-failed` ;
   - autre échec → suppression du temporaire, `write-failed` ; rien.
9. Contrôle après création (adaptateur), utile sur un disque qui distingue la casse ou la forme Unicode : relecture des noms du dossier ; si un autre nom équivalent est apparu, le lien final est retiré (après vérification qu'il désigne bien le fichier temporaire, même inode) et retour à l'étape 6.
10. Suppression du temporaire : effet accessoire. Son échec ne change pas le résultat (succès), il laisse un fichier caché et une ligne de journal.
11. Résultat renvoyé : le nom final réellement créé.

- Arrêt brutal : avant l'étape 8, seul un temporaire caché peut rester ; après, la note est complète (`notes.ecrire-completement.arret-brutal`). Les temporaires restants ne sont pas supprimés automatiquement : ils peuvent contenir le seul exemplaire d'un texte.
- Rejouable : non. Une seconde demande identique crée une seconde note (`Courses 2.md`), sans rien écraser : décidé par l'humain le 2026-12-04 (`notes.refuser-ecrasement.panne-apres-ecriture`). Aucun champ `requestId` n'est ajouté au contrat.
- Appels simultanés : file d'attente. Les créations passent une par une dans le cas d'usage ; la séquence « lister les noms, choisir, créer » est donc d'un seul tenant pour tout ce qui passe par le serveur (`notes.eviter-doublon.simultane`, `notes.eviter-doublon.simultane-casse`). Contre un autre logiciel, le dernier rempart est la création exclusive de l'étape 8, complétée par le contrôle de l'étape 9.
- Séquences « vérifier puis agir » :
  - nom libre puis création : protégée par la file et par la création exclusive ;
  - dossier dans le carnet puis écriture : non atomique ; un dossier remplacé par un lien symbolique entre l'étape 4 et l'étape 7 n'est pas détecté. Risque accepté par défaut (il faut déjà pouvoir écrire dans le carnet), voir « Risques ».

### Page — états explicites
- Enregistrement : `idle` → `saving { draft, folder }` → `saved { note }` ou `failed { draft, folder, error }`. Un nouvel envoi n'est accepté que hors de `saving` : c'est la protection de `notes.creer-note.double-envoi` ; le bouton désactivé n'en est que le reflet.
- Le texte saisi n'est jamais effacé par une transition (`reponse-lente`, `apres-enregistrement`, échecs). La suite après succès (vider ou garder la zone, focus) relève du plan d'interface.
- Réponse tardive : chaque envoi porte un numéro ; une réponse dont le numéro n'est pas celui de l'envoi en cours ne modifie rien.
- Après `saved`, la note renvoyée par le serveur est insérée dans son dossier à l'écran, une seule fois (clé : dossier et nom de fichier).
- Chargement du carnet : `loading` → `ready { tree }` ou `load-failed` ; un carnet vide est un `ready` sans dossier ni note, distinct d'un échec.
- Délai maximal d'une requête : 30 s pour la création (texte jusqu'à 10 Mo), puis `failed` avec « La note n'a pas pu être enregistrée ». Le serveur n'annule pas une écriture commencée : la note peut exister après un délai dépassé, comme pour une réponse perdue.

### Afficher le carnet
- Lecture seule. Un fichier illisible (droits, encodage non UTF-8 dans les octets lus) devient une entrée `unreadable`, sans bloquer le reste ; il n'est jamais modifié. Un dossier illisible est affiché vide et signalé de la même façon (décidé le 2026-12-04 : note ou dossier illisible affiché grisé, avec son nom et la mention « illisible »).
- Lecture des titres : 4 Kio au plus par fichier, coupés au premier saut de ligne ou au dernier caractère complet ; au plus 32 fichiers ouverts à la fois.
- Appels simultanés : indépendants, sans état partagé.

## Résultat de chaque opération
- `createNote` renvoie `{ folder, fileName, title }` : le nom réellement relié sur le disque à l'étape 8, pas le nom choisi à l'étape 6. Un refus ou un échec ne renvoie aucun nom. Consommateurs : le serveur (réponse 201) ; la page, qui insère la note dans l'arborescence affichée à partir de cette réponse seulement.
- `showNotebook` renvoie l'arborescence telle que lue, avec les entrées illisibles distinguées. Consommateur : la page.

## Décisions de l'humain et endroit unique où elles se branchent
Toutes tranchées par l'humain le 2026-12-04, selon les propositions de la demande de changement. Un test par point les fixe.
- Mot « Carnet » : nom de type `Notebook` et textes de la page (`web/messages.ts`) ; aucun effet sur la structure.
- Règle de déduction du nom de fichier, longueur maximale, nom pour « /// », pour « .. », « . », « .config », forme Unicode du nom écrit : `fileNameFromTitle` dans `domain/file-name.ts`. Décidé : marques Markdown retirées, `/ \ : * ? " < > |` et caractères de contrôle remplacés par un tiret, espaces repliés et retirés aux bords, points de tête retirés, coupe à 100 caractères affichés sans couper un emoji, et au plus 200 octets UTF-8 suffixe compris (limite des disques : 255 octets), forme NFC, `Sans titre` si rien ne reste.
- Le titre ne change pas le nom de fichier plus tard (décidé) : hors de ce changement ; rien n'en dépend ici.
- Choix du carnet : `server/main.ts` seulement (argument de lancement `npm start -- <chemin du carnet>`) ; aucun choix dans la page (décidé).
- Format du fichier : `noteFileContent(text)` dans `domain/note-policy.ts`, seule fonction qui donne les octets écrits. Décidé : texte inchangé, UTF-8 sans marque, fins de ligne non modifiées.
- Titre affiché d'une note dont la première ligne est vide : `titleOf` (`domain/title.ts`). Décidé : « Sans titre ».
- Marques Markdown retirées du titre affiché (décidé) : `titleOf`, partagé par l'affichage et le nommage.
- Présentation d'une note illisible : `showNotebook` garde les entrées `unreadable` ; la page les affiche grisées, avec le nom de fichier et la mention « illisible » (décidé), selon le plan d'interface.
- Note vide : `validateNewNote` dans `domain/note-policy.ts`. Décidé : texte vide ou fait seulement d'espaces refusé (`empty-note`, « La note est vide »).
- Taille maximale d'une note : constante `NOTE_MAX_BYTES` dans `domain/note-policy.ts` ; la limite de lecture du corps HTTP en est déduite (2 fois la taille, plus 1 Kio). Décidé : 10 Mio ; au-delà `too-large`, « La note est trop longue ».
- Seconde demande après une réponse perdue : voir « Erreurs et concurrence » ; décidé : seconde note.

## Données
- Aucune base, aucune migration, aucun ancien format : les notes sont des fichiers Markdown, lus tels quels.
- Modèles : `Note`, `FolderTree`, `FileName`, `Title`, `FolderPath`, `NoteText` dans `src/domain/`. Les noms lus sur le disque sont gardés tels quels (jamais normalisés) ; seul un nom écrit par l'application est normalisé.
- Volumes visés (`doc/architecture.md`) : 10 000 notes et 500 dossiers. L'affichage lit 4 Kio par note, soit 40 Mio au plus, et renvoie environ 1 Mo de JSON. Créer une note lit les noms d'un seul dossier.
- Budgets décidés par l'humain le 2026-12-04 (compromis de performance) : carnet affiché en moins de 1 s pour 10 000 notes et 500 dossiers sur un disque SSD ; note de 1 Mo créée en moins de 200 ms, réponse comprise. Mesure : test de performance hors suite rapide, sur un carnet généré.
- Incohérence à lever : `doc/architecture.md` vise des notes de 1 Mo au plus, le critère `notes.creer-note.texte-tres-long` exige 5 Mo. La taille maximale décidée (10 Mio) couvre le critère.

## Décisions validées par l'humain
Toutes acceptées le 2026-12-04.
- **Dossier `src/contract/` et deux règles du sens des dépendances** (modification d'un contrôle). Problème résolu : `doc/architecture.md` demande une source unique des types partagés, or la page ne peut rien importer hors d'elle-même et le serveur ne peut pas importer la page. Accepté, avec la modification du contrôle, faite par le développeur. Règles : `contrat-sans-dependance` (le contrat n'importe rien) ; `page-isolee` assouplie pour autoriser seulement les imports de types (`import type`) de `src/contract/` depuis `src/web/` (option `dependencyTypesNot: ["type-only"]`). Les types effacés, le navigateur ne charge jamais le contrat. Repli sans changement de règle : deux copies des types (page et serveur), et des exemples JSON communs dans `tests/contract/` contre lesquels les deux côtés sont testés.
- **Liens symboliques jamais suivis**, même vers l'intérieur du carnet (accepté) : plus strict que la règle `carnet.confinement`, et plus simple à garantir. Effet : un lien vers un dossier du carnet n'est pas affiché.
- **Fichiers et dossiers cachés ignorés** (nom commençant par un point, comme `.git` ou `.obsidian`), et extension `.md` reconnue sans tenir compte de la casse (`NOTE.MD` est une note) : acceptés, écrits dans l'ontologie.
- **Budgets** de performance et **taille maximale** d'une note : acceptés (ci-dessus).
- **Port d'écoute** : fixe par défaut (`4319`), changeable au lancement (accepté), pour que l'adresse de la page reste la même d'un lancement à l'autre. Décision technique, signalée parce que l'origine acceptée en dépend.
- Aucune dépendance nouvelle. Les types de la page sont effacés par Node lui-même ; les tests de la page utilisent un faux document minimal. Si ce faux document ne suffit pas à tester la vue, l'alternative est `happy-dom` en dépendance de développement, à vérifier avant ajout (maintenance, sécurité, licence, dépendances indirectes).

## Manques signalés dans l'ontologie
- Colonne « Appliquée où » de `note.ecriture-complete` et `dossier.noms-uniques` : remplie dans l'ontologie avec les valeurs de ce plan.
- « Ce qui peut entrer dans un conteneur » : seul le chemin « créer une note » existe ; le chemin de lecture (afficher le carnet) n'écrit rien, rien à ajouter. Le cas « deux fichiers existants de noms équivalents » est écrit dans « Identité » ; pour la création, le plan les traite comme deux noms pris, sans en choisir ni modifier aucun.
- Fichiers cachés, casse de l'extension, liens symboliques vers l'intérieur du carnet, fichiers temporaires de l'application : décidés et écrits dans l'ontologie (`carnet.elements-caches-ignores`, `carnet.liens-non-suivis`, `note.fichier-markdown`).
- « Comportements par concept » › Note › « Données anciennes ou abîmées » : complétée dans l'ontologie (illisible signalée, jamais modifiée ; fins de ligne ; note vide).

## Risques
- `stripTypeScriptTypes` est expérimentale dans Node 22 : avertissement au démarrage, comportement qui peut changer. Un seul module l'utilise ; repli décrit dans « Contrats » (accepté par l'humain le 2026-12-04).
- Lien physique indisponible sur certains disques (FAT, exFAT, certains partages réseau) : la création échouerait toujours (`write-failed`). Pas de repli automatique vers une écriture qui pourrait écraser (limite acceptée par l'humain le 2026-12-04) ; à signaler à l'utilisateur au lancement si le carnet est sur un tel disque (test au démarrage proposé, hors de ce changement).
- Dossier remplacé par un lien symbolique entre la vérification et l'écriture : non détecté (voir « Erreurs et concurrence »). Exige un logiciel local qui écrit déjà dans le carnet.
- Deux serveurs lancés sur le même carnet : la file ne protège qu'un processus ; la création exclusive empêche tout écrasement, et le contrôle après création écarte les noms équivalents.
- Fichiers temporaires laissés par un arrêt brutal : jamais supprimés automatiquement (limite acceptée par l'humain le 2026-12-04) ; ils s'accumulent en fichiers cachés. Nettoyage à traiter dans un autre changement.
- Couverture de la page : la vue dépend d'un faux document ; si les tests deviennent fragiles, la dépendance `happy-dom` devient nécessaire (décision humaine).
- Node 22.13.1 sur la machine de développement (déjà signalé par le choix de la stack).

## Contrôle de cohérence avec le plan d'interface
Plan d'interface relu : compatible pour l'essentiel (contrat, codes d'erreur, états d'enregistrement, délai de 30 s, double envoi, réponse tardive, dossier choisi au moment de l'envoi, note illisible affichée par son nom de fichier). Points à reprendre, chacun avec sa résolution ; ils complètent ou remplacent les passages cités plus haut dans ce plan.

### Incohérences
- **Ordre d'une note insérée après enregistrement.** Le plan d'interface veut que la page ne trie pas (ordre fourni par le serveur) et que la note créée soit insérée « à sa place » dans son dossier : la page devrait donc trier pour placer la note, ou relire tout le carnet (jusqu'à 1 s et environ 1 Mo pour 10 000 notes) à chaque création. Résolution : le tri est une règle de présentation (ni l'ontologie ni la spécification n'en parlent) ; il passe entièrement dans la page, dans une seule fonction de `src/web/` (tri de l'arborescence reçue et placement d'une note insérée). Le serveur renvoie l'arborescence sans ordre garanti. Remplace la ligne « Ordre » du contrat `GET /api/notebook`. Ordre retenu, celui du plan d'interface : `Intl.Collator("fr", { sensitivity: "base", numeric: true })`, dossiers par nom puis notes par titre, notes illisibles par nom de fichier ; à égalité (« Courses » et « courses »), départage par nom de fichier, comparaison stricte, pour un ordre stable. Note ajoutée dans le plan d'interface. Coût mesuré à faire au test de performance : tri de 10 000 notes dans la page, compris dans le budget d'affichage proposé.
- **Dossier illisible.** Ce plan prévoit un dossier illisible « affiché vide et signalé de la même façon » qu'une note illisible, mais le contrat `FolderView` n'a aucun champ pour le signaler et le plan d'interface n'a pas de ligne « dossier illisible ». Résolution technique : champ `"unreadable": true` facultatif dans `FolderView` (absent quand le dossier est lu). Présentation par le designer, selon la décision de l'humain du 2026-12-04 : même traitement que la note illisible (grisé, nom, mention « illisible » écrite), pas de choix possible comme dossier de la note.

### Points à compléter dans ce plan (sans effet sur le plan d'interface)
- **État de la page** (`notebook-state.ts`), en plus des états décrits dans « Page — états explicites » :
  - dossier choisi (racine `""` à l'ouverture), dossiers dépliés, notes marquées « nouvelle » pendant la session ;
  - après `saved`, la zone reste en lecture seule ; l'action « Nouvelle note » ramène à `idle` avec un brouillon vide et garde le dossier choisi ;
  - `load-failed` → `loading` par « Réessayer de lire le carnet » ; chaque lecture du carnet porte un numéro, une réponse de lecture remplacée est ignorée (comme pour l'enregistrement) ;
  - enregistrement permis seulement dans `ready` ; une relecture du carnet garde le dossier choisi, les dossiers dépliés et le brouillon ; si le dossier choisi n'existe plus dans l'arborescence relue, le choix revient à la racine.
- **Coût d'affichage.** Dossiers repliés par défaut : la vue ne construit les lignes d'un dossier qu'à son premier dépliement, jamais les 10 000 notes d'un coup. Le budget d'affichage (moins de 1 s) se mesure jusqu'à la première arborescence affichée, racine dépliée.
- **Politique de sécurité du contenu.** `style-src 'self'` interdit les attributs `style` écrits dans le HTML ou par `setAttribute("style", …)`. Le retrait par niveau (16 px, plafonné à 8 niveaux) passe par des classes ou par le niveau de la ligne dans `styles.css`, jamais par un style en ligne. Les pictogrammes SVG sont construits avec `createElementNS`, sans `innerHTML`. Polices du système seulement : compatible.
- **Titres longs.** Le titre renvoyé peut dépasser les 300 caractères prévus par le plan d'interface (première ligne lue jusqu'à 4 Kio). Le serveur ne le coupe pas ; la coupure sur 2 lignes est faite par l'affichage, le titre entier reste dans le nom accessible et l'info-bulle, comme prévu.
- **Chemin affiché** (« Travail › Projets ») : la page découpe `path` du contrat sur `/` ; la racine `""` s'affiche « Carnet » (texte du catalogue). Aucun champ de plus dans le contrat.

### Décisions humaines qui touchent les deux plans (tranchées le 2026-12-04)
- Présentation d'une note illisible, et d'un dossier illisible : grisé, avec son nom et la mention « illisible » ; jamais modifié.
- Raccourci Cmd + Entrée (Ctrl + Entrée hors macOS) : accepté ; sans effet sur ce plan (même commande, même protection contre le double envoi).
- Comportement après enregistrement (lecture seule, « Nouvelle note ») : accepté ; déjà couvert par l'état `saved` ci-dessus.
- Taille maximale d'une note (10 Mio) et texte du refus `too-large` (« La note est trop longue ») : la taille reste dans `note-policy.ts`, le texte dans `messages.ts`.
- Avertissement du navigateur avant fermeture de la page avec du texte non enregistré : accepté ; page seule, sans effet sur le serveur.
- Note vide refusée : code `empty-note` du contrat, texte affiché « La note est vide ».
