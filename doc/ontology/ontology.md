# Ontologie — test-note-taker

Ce que sont les choses du gestionnaire de notes. Méthode : `doc/toolbox/developer/driven-development/ontology-driven-development.md`.

## Concepts

### Notes

| Mot | Code | Définition |
|---|---|---|
| Carnet | `Notebook` | Le dossier du disque choisi par l'utilisateur, qui contient toutes ses notes et tous ses dossiers. N'est pas un dossier quelconque du disque : rien n'est lu ni écrit en dehors. Règles : `carnet.confinement`. |
| Dossier | `Folder` | Un dossier du disque à l'intérieur du carnet, qui range des notes et d'autres dossiers. Le carnet lui-même joue le rôle du dossier de plus haut niveau. N'est pas une étiquette : une note est dans un seul dossier. |
| Note | `Note` | Un fichier Markdown dans un dossier du carnet. Son contenu est le texte du fichier, tel quel. N'est pas une fiche avec des champs : tout est dans le texte. Règles : `note.fichier-markdown`, `note.jamais-ecrasee`, `note.ecriture-complete`. |
| Titre | `Title` | Ce qui désigne une note pour l'utilisateur : sa première ligne. N'est pas le nom du fichier. Règles : `note.titre-premiere-ligne`. |
| Nom de fichier | `FileName` | Le nom du fichier d'une note sur le disque, avec son extension. Déduit du titre à la création. Règles : `note.nom-depuis-titre`, `dossier.noms-uniques`. |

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
| `carnet.confinement` | Aucune note ni aucun dossier n'est lu ou écrit en dehors du carnet, liens symboliques compris. | Oui | API locale → stockage des notes (résolution du chemin réel avant tout accès) |
| `note.fichier-markdown` | Une note est un fichier d'extension `.md`, encodé en UTF-8. | Oui | — |
| `note.titre-premiere-ligne` | Le titre d'une note est sa première ligne. | Oui | — |
| `note.nom-depuis-titre` | À la création, le nom de fichier d'une note est déduit de son titre. | Oui | — |
| `dossier.noms-uniques` | Deux notes d'un même dossier n'ont jamais des noms de fichier équivalents (casse et forme Unicode ignorées). | Oui | — |
| `note.jamais-ecrasee` | Créer une note n'écrase jamais un fichier existant. | Oui | API locale → stockage des notes (écriture exclusive) |
| `note.ecriture-complete` | Un fichier de note sur le disque est toujours complet : jamais à moitié écrit, même après une panne. | Oui | API locale → stockage des notes |

## États et transitions

| Concept | États | Transitions autorisées |
|---|---|---|
| Note | Existe | Sans objet pour la création. |

## Comportements par concept

| Concept | Modifications simultanées | Données anciennes ou abîmées | Valeurs par défaut |
|---|---|---|---|
| Note | Deux créations simultanées de même titre : deux notes distinctes, aucun fichier écrasé. | Sans objet pour la création. | Aucune. |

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
