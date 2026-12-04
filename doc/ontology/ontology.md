# Ontologie — test-note-taker

Ce que sont les choses du gestionnaire de notes. Méthode : `doc/toolbox/developer/driven-development/ontology-driven-development.md`.

## Concepts

### Notes

| Mot | Code | Définition |
|---|---|---|
| Carnet | `Notebook` | Le dossier du disque choisi par l'utilisateur au lancement de l'application, qui contient toutes ses notes et tous ses dossiers. N'est pas un dossier quelconque du disque : rien n'est lu ni écrit en dehors. Règles : `carnet.confinement`, `carnet.elements-caches-ignores`, `carnet.liens-non-suivis`. |
| Dossier | `Folder` | Un dossier du disque à l'intérieur du carnet, qui range des notes et d'autres dossiers. Le carnet lui-même joue le rôle du dossier de plus haut niveau. N'est pas une étiquette : une note est dans un seul dossier. |
| Note | `Note` | Un fichier Markdown dans un dossier du carnet. Son contenu est le texte du fichier, tel quel. N'est pas une fiche avec des champs : tout est dans le texte. Règles : `note.fichier-markdown`, `note.jamais-ecrasee`, `note.ecriture-complete`, `note.texte-non-vide`, `note.taille-maximale`. |
| Titre | `Title` | Ce qui désigne une note pour l'utilisateur : sa première ligne, sans les marques Markdown de début de ligne. N'est pas le nom du fichier. Règles : `note.titre-premiere-ligne`. |
| Nom de fichier | `FileName` | Le nom du fichier d'une note sur le disque, avec son extension. Déduit du titre à la création, puis fixe. Règles : `note.nom-depuis-titre`, `dossier.noms-uniques`. |

## Relations

| Relation | À la suppression, au déplacement, à la restauration |
|---|---|
| Une note est dans un seul dossier | À écrire avec la suppression et le déplacement. |
| Un dossier est dans un seul dossier parent, ou à la racine du carnet | À écrire avec la suppression et le déplacement. |

## Identité

| Concept | Ce qui le rend unique | Comparaison des noms | En cas de doublon |
|---|---|---|---|
| Note | Son nom de fichier dans son dossier | Casse ignorée, forme Unicode normalisée (NFC), comme le disque de macOS | Création : un autre nom est choisi (`dossier.noms-uniques`). Deux fichiers existants de noms équivalents : ambiguïté signalée, aucun n'est choisi ni modifié. |
| Dossier | Son nom dans son dossier parent | Idem | Idem |

## Ce qui peut entrer dans un conteneur

| Conteneur | Chemin d'entrée | Règle |
|---|---|---|
| Carnet | Créer une note dans un dossier du carnet | `carnet.confinement` |

## Règles

| Identifiant | Règle | Testable | Appliquée où |
|---|---|---|---|
| `carnet.confinement` | Aucune note ni aucun dossier n'est lu ou écrit en dehors du carnet, liens symboliques compris. | Oui | API locale → stockage des notes (résolution du chemin réel avant tout accès) — `src/server/http-server.ts`, `src/infrastructure/file-system-note-store.ts` |
| `carnet.elements-caches-ignores` | Les fichiers et dossiers dont le nom commence par un point sont ignorés : ni affichés, ni lus comme notes, ni parcourus. | Oui | API locale → stockage des notes (parcours du carnet) ; métier (reconnaissance d'un fichier de note) — `src/server/http-server.ts`, `src/infrastructure/file-system-note-store.ts`, `src/domain/` |
| `carnet.liens-non-suivis` | Un lien symbolique du carnet n'est jamais suivi, même s'il pointe vers l'intérieur du carnet : il n'est ni affiché, ni lu, ni utilisé comme dossier d'une note. | Oui | API locale → stockage des notes (parcours du carnet, résolution du dossier segment par segment, ouverture des fichiers sans suivre de lien) — `src/server/http-server.ts`, `src/infrastructure/file-system-note-store.ts` |
| `note.fichier-markdown` | Une note est un fichier d'extension `.md`, reconnue sans tenir compte de la casse (`NOTE.MD` est une note) ; une note créée reçoit l'extension `.md` en minuscules. Son texte est écrit exactement comme saisi, encodé en UTF-8 sans marque d'ordre des octets, fins de ligne non modifiées. | Oui | Métier (reconnaissance d'un fichier de note, contenu écrit), appelé par les cas d'usage afficher le carnet et créer une note — `src/application/create-note.ts`, `src/application/show-notebook.ts`, `src/domain/` |
| `note.titre-premiere-ligne` | Le titre d'une note est sa première ligne, sans retour chariot final, sans les marques Markdown de début de ligne (`#`, `-`, `>`) et sans espaces aux bords (« # Courses » donne « Courses »). Première ligne vide, ou faite seulement d'espaces : titre « Sans titre ». Le texte du fichier garde la première ligne telle quelle. | Oui | Métier (calcul du titre), appelé par les cas d'usage afficher le carnet et créer une note — `src/application/create-note.ts`, `src/application/show-notebook.ts`, `src/domain/` |
| `note.nom-depuis-titre` | À la création, et seulement à la création, le nom de fichier d'une note est déduit de son titre : caractères `/`, `\`, `:`, `*`, `?`, `"`, `<`, `>` et barre verticale remplacés par un tiret, espaces en trop retirés, points de tête retirés, coupé à 100 caractères sans couper un caractère, extension `.md`, écrit en forme Unicode composée (NFC). Titre vide, fait seulement de caractères interdits ou de points : `Sans titre.md`. Modifier le titre plus tard ne change pas le nom de fichier. | Oui | Métier (déduction du nom de fichier), appelé par le cas d'usage créer une note — `src/application/create-note.ts`, `src/domain/` |
| `dossier.noms-uniques` | Deux notes d'un même dossier n'ont jamais des noms de fichier équivalents (casse et forme Unicode ignorées). Un nom déjà pris reçoit le suffixe « 2 », puis « 3 »… (`Courses 2.md`). | Oui | API locale → cas d'usage créer une note (choix du nom, une création à la fois) ; stockage des notes (création exclusive) — `src/server/http-server.ts`, `src/infrastructure/file-system-note-store.ts`, `src/application/create-note.ts` |
| `note.jamais-ecrasee` | Créer une note n'écrase jamais un fichier existant. Sur un disque qui ne permet pas de création exclusive (FAT, exFAT), la création échoue plutôt que de risquer un écrasement. | Oui | API locale → stockage des notes (écriture exclusive) — `src/server/http-server.ts`, `src/infrastructure/file-system-note-store.ts` |
| `note.ecriture-complete` | Un fichier de note sur le disque est toujours complet : jamais à moitié écrit, même après une panne. | Oui | API locale → cas d'usage créer une note → stockage des notes (fichier temporaire complet, puis lien vers le nom final) — `src/server/http-server.ts`, `src/infrastructure/file-system-note-store.ts`, `src/application/create-note.ts` |
| `note.texte-non-vide` | Une note créée contient au moins un caractère autre qu'une espace, une tabulation ou un saut de ligne ; sinon la création est refusée avec le message « La note est vide ». | Oui | API locale → cas d'usage créer une note (validation du texte, avant tout accès au disque) — `src/server/http-server.ts`, `src/application/create-note.ts` |
| `note.taille-maximale` | Le texte d'une note créée fait au plus 10 Mio (10 485 760 octets en UTF-8) ; au-delà, la création est refusée avec le message « La note est trop longue ». | Oui | API locale (lecture bornée de la demande) → cas d'usage créer une note (validation du texte, avant tout accès au disque) — `src/server/http-server.ts`, `src/application/create-note.ts` |

## États et transitions

| Concept | États | Transitions autorisées |
|---|---|---|
| Note | Existe | Sans objet pour la création. |

## Comportements par concept

| Concept | Modifications simultanées | Données anciennes ou abîmées | Valeurs par défaut |
|---|---|---|---|
| Note | Deux créations simultanées de même titre : deux notes distinctes, aucun fichier écrasé. Une création relancée après une confirmation perdue crée une deuxième note (`Courses 2.md`). | Note illisible (encodage autre que UTF-8, lecture interdite) : affichée grisée, sous son nom de fichier, avec la mention « illisible » ; jamais modifiée ni supprimée. Fins de ligne Windows : lues sans le retour chariot dans le titre, jamais converties. Fichier vide ou première ligne vide : titre « Sans titre ». Fichier temporaire caché laissé par un arrêt brutal : ignoré comme tout fichier caché, jamais supprimé automatiquement. | Titre « Sans titre » quand la première ligne est vide ; nom de fichier `Sans titre.md` quand rien d'utilisable ne reste du titre. |
| Dossier | Sans objet pour la création (aucun dossier créé). | Dossier illisible : affiché grisé, sous son nom, avec la mention « illisible » ; jamais modifié ni supprimé. | Aucune. |

## Mots à ne pas confondre

| Mot | Sens A | Sens B | Comment distinguer |
|---|---|---|---|
| Nom | Titre (ce que voit l'utilisateur) | Nom de fichier (sur le disque) | On dit « titre » ou « nom de fichier », jamais « nom » seul pour une note. |

## Mots refusés

| Mot refusé | Mot retenu |
|---|---|
| Répertoire | Dossier |
| Bibliothèque | Carnet |
| Coffre | Carnet |

## Index des décisions

| Date | Décision | Changement | Statut |
|---|---|---|---|
| 2026-12-04 | TypeScript sur Node.js, sans framework ; outillage de contrôle | `archive/2026-12-04-choix-de-la-stack` | En vigueur |
| 2026-12-04 | Première fonction : créer une note dans un dossier du carnet (nom de fichier déduit du titre, jamais d'écrasement, confinement au carnet) | `archive/2026-12-04-creer-une-note` | En vigueur |
