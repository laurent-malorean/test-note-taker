# Changement — creer-une-note

## Demande
Première fonction de bout en bout : créer une note dans un dossier. L'utilisateur voit les dossiers et les notes de son carnet, choisit un dossier, écrit sa note et l'enregistre ; la note devient un fichier Markdown dans ce dossier.

## Exigences touchées
- `notes.afficher-carnet`
- `notes.creer-note`
- `notes.nommer-fichier`
- `notes.eviter-doublon`
- `notes.refuser-ecrasement`
- `notes.ecrire-completement`
- `notes.refuser-hors-carnet`

(Identifiants d'exigences, jamais de critères. Sert à générer `spec-extract.md`.)

## Confrontation
- Concepts et règles touchés : premiers concepts de l'ontologie (Carnet, Dossier, Note, Titre, Nom de fichier) et leurs règles `carnet.confinement`, `note.fichier-markdown`, `note.titre-premiere-ligne`, `note.nom-depuis-titre`, `dossier.noms-uniques`, `note.jamais-ecrasee`, `note.ecriture-complete`.
- Contradictions : aucune, l'ontologie était vide.
- Classement : évolution voulue. Plusieurs points relèvent de décisions réservées à l'humain (format des fichiers, emplacement), tranchées par l'humain le 2026-12-04 : voir « À clarifier ».

## À clarifier

Aucun point ouvert. Réponses de l'humain :

1. **Mot pour le dossier qui contient toutes les notes.** Décidé le 2026-12-04 : « Carnet ». Mots refusés : « Répertoire » au profit de « Dossier » ; « Bibliothèque » et « Coffre » au profit de « Carnet ».
2. **Nom de fichier déduit du titre.** Décidé le 2026-12-04 : marques Markdown de début de ligne retirées (`#`, `-`, `>`), caractères `/ \ : * ? " < > |` remplacés par un tiret, espaces en trop retirés, coupé à 100 caractères, extension `.md`. Titre vide, fait seulement de caractères interdits ou réduit à des points (« . », « .. ») : `Sans titre.md`. Doublon : suffixe « 2 », « 3 »… (`Courses 2.md`).
3. **Titre affiché.** Décidé le 2026-12-04 : sans les marques Markdown de début de ligne (« # Courses » donne « Courses ») ; une note dont la première ligne est vide s'affiche « Sans titre ».
4. **Le titre change-t-il le nom de fichier plus tard ?** Décidé le 2026-12-04 : non, le nom de fichier est fixé à la création ; le renommage sera une autre fonction.
5. **Choix du carnet.** Décidé le 2026-12-04 : chemin donné au lancement ; aucun choix dans l'interface.
6. **Format du fichier.** Décidé le 2026-12-04 : texte écrit exactement comme saisi, UTF-8 sans marque d'ordre des octets, fins de ligne non modifiées ; nom de fichier écrit en forme Unicode composée (NFC).
7. **Note vide.** Décidé le 2026-12-04 : texte vide ou fait seulement d'espaces : création refusée avec le message « La note est vide ».
8. **Taille maximale d'une note.** Décidé le 2026-12-04 : 10 Mio ; au-delà, refus avec le message « La note est trop longue ».
9. **Confirmation perdue puis nouvel enregistrement.** Décidé le 2026-12-04 : une deuxième note est créée (`Courses 2.md`), rien n'est écrasé.
10. **Note ou dossier illisible.** Décidé le 2026-12-04 : affiché grisé, avec son nom de fichier et la mention « illisible » ; jamais modifié.
11. **Éléments cachés, liens symboliques, casse de l'extension.** Décidé le 2026-12-04 : fichiers et dossiers cachés ignorés ; liens symboliques jamais suivis, même vers l'intérieur du carnet ; extension `.md` reconnue sans tenir compte de la casse.
12. **Après un enregistrement réussi.** Décidé le 2026-12-04 : le texte reste affiché en lecture seule ; « Nouvelle note » permet d'en écrire une autre dans le même dossier. Raccourci Cmd + Entrée (Ctrl + Entrée hors macOS) pour enregistrer. Avertissement du navigateur à la fermeture si du texte n'est pas enregistré.
13. **Dossier de contrat partagé entre la page et le serveur.** Décidé le 2026-12-04 : accepté, avec la modification correspondante du contrôle du sens des dépendances (la page n'en importe que des types).
14. **Budgets et port.** Décidé le 2026-12-04 : carnet affiché en moins de 1 s pour 10 000 notes et 500 dossiers ; note de 1 Mo enregistrée en moins de 200 ms. Port 4319 par défaut, modifiable au lancement.
15. **Limites acceptées.** Décidé le 2026-12-04 : création impossible sur un disque FAT ou exFAT (jamais d'écrasement) ; fichiers temporaires cachés laissés par un arrêt brutal jamais supprimés automatiquement ; types de la page effacés par la fonction expérimentale de Node, repli sur le compilateur TypeScript.
16. **Thème.** Décidé le 2026-12-04 : foncé (traité dans le plan d'interface).

## Décision
Première fonction volontairement étroite, mais qui traverse toutes les frontières : la page, le serveur local, les cas d'usage, le métier et le disque ; une règle critique (`note.jamais-ecrasee`) refusée par un test ; une erreur (panne d'écriture) ; un refus de droits (hors du carnet, autre site).
- Conséquences : les fondations de l'interface (constantes de design, premiers composants, écran de référence) naissent avec ce changement.
- Remplace : aucune

## Impacts
- Ontologie : premiers concepts, identité, règles, mots à ne pas confondre, mots refusés. Règles précisées par les décisions : `note.fichier-markdown` (casse de l'extension, encodage, fins de ligne), `note.titre-premiere-ligne` (marques Markdown, « Sans titre »), `note.nom-depuis-titre` (déduction complète, forme NFC, nom fixé à la création), `dossier.noms-uniques` (suffixe), `note.jamais-ecrasee` (disques FAT et exFAT). Règles ajoutées : `carnet.elements-caches-ignores`, `carnet.liens-non-suivis`, `note.texte-non-vide`, `note.taille-maximale`. Comportements de la note et du dossier illisibles écrits.
- Spécification : nouvelle fiche `doc/specs/notes.md`, 7 exigences ; critères ajoutés pour les décisions (carnet choisi au lancement, dossier illisible, éléments cachés, casse de l'extension, lien symbolique vers l'intérieur, fins de ligne, note vide ou faite d'espaces, taille maximale, note trop longue, « Nouvelle note », raccourci clavier, avertissement à la fermeture, nommage complet, disque FAT ou exFAT) ; budgets de performance dans les critères de succès.
- Contrôle du sens des dépendances : modifié pour le dossier de contrat partagé (la page n'en importe que des types). Modification décidée par l'humain le 2026-12-04, faite par le développeur.
- Lancement : chemin du carnet donné au démarrage ; port 4319 par défaut, modifiable au lancement.
- Autres endroits qui supposaient l'ancienne règle : aucun.
- Dépendances ajoutées : aucune (serveur sur les modules de Node, page sans framework, types effacés par Node). Repli décidé si la fonction expérimentale de Node change : compilateur TypeScript en dépendance de développement, à vérifier avant ajout.

## Hors périmètre
- Modifier, déplacer, renommer, supprimer une note ; créer, renommer, supprimer un dossier.
- La recherche.

## Choix par défaut en l'absence de l'humain (2026-12-04)
- Lancement sans chemin de carnet valide : le serveur refuse de démarrer, sans rien créer (`notes.afficher-carnet.carnet-introuvable`). À confirmer à la relecture humaine.
- Un dossier illisible ne peut pas être choisi comme dossier de la nouvelle note. À confirmer à la relecture humaine.

## Points confirmés par la fusion (2026-12-04)
L'humain a demandé la fusion dans `main` : il accepte les choix par défaut ci-dessus, les risques de `doc/security.md`, le relèvement des seuils de couverture et de mutation au stockage et au serveur, et les deux écarts d'affichage à 720 px. Restent ouverts : la validation du fichier entier d'une note (seuls les 4 premiers Kio sont vérifiés, mesures dans `tasks.md`), la page hors du seuil de mutation permanent, et la vérification avec un lecteur d'écran.
