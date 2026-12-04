<!-- Généré par toolbox-checks à partir de doc/specs/ et doc/ontology/ — ne pas modifier.
     Régénérer : python3 tools/toolbox-checks/toolbox_checks.py extract -->

# Extrait de spécification — creer-une-note

## Exigences

### notes.afficher-carnet
Le système doit afficher les dossiers et les notes du carnet, chaque note désignée par son titre.

#### Critères d'acceptation

##### notes.afficher-carnet.arborescence
- Étant donné un carnet qui contient le dossier « Travail », lui-même contenant le dossier « Projets », et une note à la racine du carnet
- Quand l'utilisateur ouvre l'application
- Alors il voit « Travail », « Projets » rangé dans « Travail », et la note à la racine
- Test : ❌ aucun

##### notes.afficher-carnet.titre
- Étant donné une note dont le fichier s'appelle `a.md` et dont la première ligne est « Courses »
- Quand l'utilisateur ouvre l'application
- Alors la note est affichée sous le titre « Courses »
- Test : ❌ aucun

##### notes.afficher-carnet.carnet-vide
- Étant donné un carnet sans dossier ni note
- Quand l'utilisateur ouvre l'application
- Alors il voit que le carnet est vide et comment créer sa première note
- Test : ❌ aucun

### notes.creer-note
Règle appliquée : ontologie › note.fichier-markdown

Quand l'utilisateur crée une note dans un dossier, le système doit enregistrer son texte dans un nouveau fichier Markdown de ce dossier.

#### Critères d'acceptation

##### notes.creer-note.dans-un-dossier
- Étant donné le dossier « Travail » du carnet
- Quand l'utilisateur crée dans « Travail » une note dont le texte est « Réunion\nOrdre du jour »
- Alors un fichier `.md` existe dans « Travail », encodé en UTF-8, avec exactement ce texte
- Et la note apparaît dans « Travail » sous le titre « Réunion »
- Test : ❌ aucun

##### notes.creer-note.a-la-racine
- Étant donné un carnet
- Quand l'utilisateur crée une note à la racine du carnet
- Alors le fichier est créé à la racine du carnet
- Test : ❌ aucun

##### notes.creer-note.dossier-disparu
- Étant donné le dossier « Travail », supprimé par un autre logiciel après l'ouverture de l'application
- Quand l'utilisateur crée une note dans « Travail »
- Alors la création est refusée avec le message « Ce dossier n'existe plus »
- Et aucun dossier n'est recréé
- Test : ❌ aucun

### notes.nommer-fichier
Règle appliquée : ontologie › note.nom-depuis-titre

Quand l'utilisateur crée une note, le système doit déduire le nom de fichier de son titre.
⚠ À clarifier : règle exacte de déduction (voir la proposition, question sur le nom de fichier).

#### Critères d'acceptation

##### notes.nommer-fichier.titre-simple
- Étant donné une note dont le titre est « Réunion du lundi »
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Réunion du lundi.md`
- Test : ❌ aucun

##### notes.nommer-fichier.caracteres-interdits
- Étant donné une note dont le titre est « Budget 2027/2028 : version 2 »
- Quand l'utilisateur la crée
- Alors son nom de fichier ne contient ni `/` ni `:` et reste lisible
- Test : ❌ aucun

##### notes.nommer-fichier.titre-vide
- Étant donné une note dont la première ligne est vide ou ne contient que des espaces
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Sans titre.md`
- Test : ❌ aucun

### notes.eviter-doublon
Règle appliquée : ontologie › dossier.noms-uniques

Si le nom de fichier déduit du titre est déjà pris dans le dossier, alors le système doit choisir un autre nom de fichier, sans modifier le texte de la note.

#### Critères d'acceptation

##### notes.eviter-doublon.meme-titre
- Étant donné une note `Courses.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une autre note de titre « Courses »
- Alors la nouvelle note est enregistrée sous `Courses 2.md`, et `Courses.md` est inchangé
- Test : ❌ aucun

##### notes.eviter-doublon.casse
- Étant donné une note `courses.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une note de titre « Courses »
- Alors la nouvelle note est enregistrée sous `Courses 2.md`, et `courses.md` est inchangé
- Test : ❌ aucun

##### notes.eviter-doublon.simultane
- Étant donné le dossier « Travail » sans note
- Quand deux notes de titre « Courses » y sont créées en même temps
- Alors deux fichiers distincts existent, chacun avec son texte complet
- Test : ❌ aucun

### notes.refuser-ecrasement
Règle appliquée : ontologie › note.jamais-ecrasee

Si un fichier apparaît sous le nom choisi entre le choix du nom et l'écriture, alors le système doit choisir un autre nom de fichier sans modifier le fichier apparu.

#### Critères d'acceptation

##### notes.refuser-ecrasement.fichier-apparu
- Étant donné un autre logiciel qui crée `Courses.md` dans « Travail » juste après que le système a choisi ce nom
- Quand la note est écrite
- Alors `Courses.md` garde le texte de l'autre logiciel
- Et la note est enregistrée sous un autre nom
- Test : ❌ aucun

### notes.ecrire-completement
Règle appliquée : ontologie › note.ecriture-complete

Si l'écriture d'une note échoue, alors le système doit annoncer l'échec et ne laisser aucun fichier incomplet dans le carnet.

#### Critères d'acceptation

##### notes.ecrire-completement.panne
- Étant donné une panne du disque pendant l'écriture d'une note
- Quand l'utilisateur crée la note
- Alors le système affiche « La note n'a pas pu être enregistrée »
- Et aucun fichier, complet ou partiel, n'est ajouté au carnet
- Et le texte saisi reste à l'écran
- Test : ❌ aucun

### notes.refuser-hors-carnet
Règle appliquée : ontologie › carnet.confinement

Si une création de note vise un emplacement en dehors du carnet, alors le système doit refuser sans rien écrire.

#### Critères d'acceptation

##### notes.refuser-hors-carnet.chemin-remontant
- Étant donné une demande de création dans le dossier `../ailleurs`
- Quand le serveur la reçoit
- Alors il refuse, et rien n'est écrit en dehors du carnet
- Test : ❌ aucun

##### notes.refuser-hors-carnet.lien-symbolique
- Étant donné un dossier du carnet qui est un lien symbolique vers un dossier hors du carnet
- Quand l'utilisateur crée une note dans ce dossier
- Alors la création est refusée, et rien n'est écrit hors du carnet
- Test : ❌ aucun

##### notes.refuser-hors-carnet.autre-site
- Étant donné une page d'un autre site ouverte dans le navigateur
- Quand elle envoie une demande de création au serveur local
- Alors le serveur refuse, et rien n'est écrit
- Test : ❌ aucun

## Règles de l'ontologie appliquées

- `note.fichier-markdown` : Une note est un fichier d'extension `.md`, encodé en UTF-8.
- `note.nom-depuis-titre` : À la création, le nom de fichier d'une note est déduit de son titre.
- `dossier.noms-uniques` : Deux notes d'un même dossier n'ont jamais des noms de fichier équivalents (casse et forme Unicode ignorées).
- `note.jamais-ecrasee` : Créer une note n'écrase jamais un fichier existant.
- `note.ecriture-complete` : Un fichier de note sur le disque est toujours complet : jamais à moitié écrit, même après une panne.
- `carnet.confinement` : Aucune note ni aucun dossier n'est lu ou écrit en dehors du carnet, liens symboliques compris.
