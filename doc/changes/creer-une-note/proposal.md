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
- Classement : évolution voulue. Plusieurs points relèvent de décisions réservées à l'humain (format des fichiers, emplacement) : voir « À clarifier ».

## À clarifier

Questions pour l'humain, avec la proposition par défaut :

1. **Mot pour le dossier qui contient toutes les notes.** Proposition : « Carnet ». (Mots refusés proposés : « Répertoire » au profit de « Dossier » ; « Bibliothèque » et « Coffre » au profit de « Carnet ».)
2. **Nom de fichier déduit du titre.** Proposition : le titre, sans les marques Markdown de début de ligne (`#`, `-`, `>`), les caractères interdits par Windows et macOS (`/ \ : * ? " < > |`) remplacés par un tiret, espaces en trop retirés, coupé à 100 caractères, extension `.md`. Titre vide : `Sans titre.md`. Doublon : suffixe « 2 », « 3 »… (`Courses 2.md`).
3. **Le titre change-t-il le nom de fichier plus tard ?** Proposition : non, le nom de fichier est fixé à la création ; le renommage sera une fonction à part. (Hors de ce changement, mais la réponse oriente l'ontologie.)
4. **Choix du carnet.** Proposition : chemin donné au lancement (`npm start -- <chemin du carnet>`) ; pas de choix dans l'interface pour l'instant.
5. **Format du fichier.** Proposition : UTF-8 sans marque d'ordre des octets, fins de ligne `\n`, texte écrit exactement comme saisi.

## Décision
Première fonction volontairement étroite, mais qui traverse toutes les frontières : la page, le serveur local, les cas d'usage, le métier et le disque ; une règle critique (`note.jamais-ecrasee`) refusée par un test ; une erreur (panne d'écriture) ; un refus de droits (hors du carnet, autre site).
- Conséquences : les fondations de l'interface (constantes de design, premiers composants, écran de référence) naissent avec ce changement.
- Remplace : aucune

## Impacts
- Ontologie : premiers concepts, identité, règles, mots à ne pas confondre, mots refusés.
- Spécification : nouvelle fiche `doc/specs/notes.md`, 7 exigences.
- Autres endroits qui supposaient l'ancienne règle : aucun.
- Dépendances ajoutées : aucune prévue (serveur sur les modules de Node, page sans framework). Si l'architecte en propose une, elle est vérifiée et ajoutée ici.

## Hors périmètre
- Modifier, déplacer, renommer, supprimer une note ; créer, renommer, supprimer un dossier.
- La recherche.
