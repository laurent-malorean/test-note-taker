# Spécification — Notes

## Objet
Créer, afficher, modifier, ranger, supprimer et rechercher les notes du carnet.

## Concepts utilisés
Carnet, Dossier, Note, Titre, Nom de fichier.

## Couverture
57 critères, 0 testés, 57 sans test.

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

##### notes.afficher-carnet.autres-fichiers
- Étant donné un carnet qui contient `liste.txt`, `photo.png` et la note `Courses.md`
- Quand l'utilisateur ouvre l'application
- Alors seule « Courses » est affichée comme note
- Test : ❌ aucun

##### notes.afficher-carnet.titre-unicode
- Étant donné une note dont la première ligne est « Été 🌞 à Kraków »
- Quand l'utilisateur ouvre l'application
- Alors la note est affichée sous le titre « Été 🌞 à Kraków », sans caractère abîmé
- Test : ❌ aucun

##### notes.afficher-carnet.fins-de-ligne-windows
- Étant donné une note écrite par un autre éditeur avec des fins de ligne Windows, dont la première ligne est « Courses »
- Quand l'utilisateur ouvre l'application
- Alors la note est affichée sous le titre « Courses », sans caractère invisible à la fin
- Test : ❌ aucun

##### notes.afficher-carnet.titre-marques-markdown
- Étant donné une note dont la première ligne est « # Courses »
- Quand l'utilisateur ouvre l'application
- Alors la note est affichée sous le titre « Courses »
- ⚠ À clarifier : le titre affiché retire-t-il les marques Markdown de début de ligne (hypothèse de la spécification, question sur le nom de fichier) ?
- Test : ❌ aucun

##### notes.afficher-carnet.note-vide
- Étant donné une note dont le fichier est vide
- Quand l'utilisateur ouvre l'application
- Alors la note est affichée et peut être désignée
- ⚠ À clarifier : titre affiché pour une note vide (« Sans titre » ou nom de fichier) ?
- Test : ❌ aucun

##### notes.afficher-carnet.note-illisible
- Étant donné une note qui n'est pas encodée en UTF-8, ou que le système n'a pas le droit de lire
- Et d'autres notes lisibles dans le même dossier
- Quand l'utilisateur ouvre l'application
- Alors les autres notes et les dossiers sont affichés normalement
- Et le fichier illisible n'est ni modifié ni supprimé
- ⚠ À clarifier : comment la note illisible est présentée (cachée, signalée) ?
- Test : ❌ aucun

##### notes.afficher-carnet.lien-symbolique-exterieur
- Étant donné un dossier du carnet qui est un lien symbolique vers un dossier hors du carnet, contenant la note `Secret.md`
- Quand l'utilisateur ouvre l'application
- Alors « Secret » n'est pas affichée, et aucun fichier hors du carnet n'est lu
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

##### notes.creer-note.sous-dossier
- Étant donné le dossier « Projets » rangé dans « Travail »
- Quand l'utilisateur crée dans « Projets » une note de titre « Lancement »
- Alors le fichier est créé dans « Projets », et rien n'est créé dans « Travail » ni à la racine
- Test : ❌ aucun

##### notes.creer-note.texte-exact
- Étant donné un texte qui contient des accents, un emoji, des espaces en fin de ligne, des lignes vides et une tabulation
- Quand l'utilisateur crée une note avec ce texte
- Alors le fichier contient exactement ce texte, encodé en UTF-8, sans caractère ajouté ni retiré
- ⚠ À clarifier : marque d'ordre des octets et fins de ligne écrites (question sur le format du fichier)
- Test : ❌ aucun

##### notes.creer-note.texte-vide
- Étant donné une zone de texte entièrement vide
- Quand l'utilisateur enregistre la note
- Alors aucun fichier existant n'est modifié
- ⚠ À clarifier : une note vide est-elle créée (`Sans titre.md` vide) ou la création est-elle refusée ?
- Test : ❌ aucun

##### notes.creer-note.texte-tres-long
- Étant donné un texte de 5 Mo
- Quand l'utilisateur crée une note avec ce texte
- Alors le fichier contient exactement ce texte
- ⚠ À clarifier : taille maximale d'une note, et message au-delà
- Test : ❌ aucun

##### notes.creer-note.double-envoi
- Étant donné une note prête à être enregistrée
- Quand l'utilisateur déclenche l'enregistrement deux fois de suite, avant la réponse du serveur
- Alors une seule note est créée
- Test : ❌ aucun

##### notes.creer-note.reponse-lente
- Étant donné un serveur qui met plusieurs secondes à répondre
- Quand l'utilisateur enregistre une note
- Alors la page montre que l'enregistrement est en cours, et le texte saisi reste à l'écran
- Et quand la réponse arrive, la note apparaît une seule fois dans son dossier
- Test : ❌ aucun

##### notes.creer-note.apres-enregistrement
- Étant donné une note enregistrée avec succès dans « Travail »
- Quand la réponse du serveur arrive
- Alors la note apparaît dans « Travail » sous son titre
- Et le texte enregistré n'est pas perdu de l'écran
- Test : ❌ aucun

##### notes.creer-note.demande-mal-formee
- Étant donné une demande de création envoyée au serveur local dont le dossier ou le texte manque, ou n'est pas du texte (nombre, liste, objet, valeur nulle)
- Quand le serveur la reçoit
- Alors il refuse la demande, et aucun fichier ni dossier n'est créé ou modifié dans le carnet
- Test : ❌ aucun

##### notes.creer-note.dossier-devenu-fichier
- Étant donné le dossier « Travail », remplacé par un fichier du même nom par un autre logiciel après l'ouverture de l'application
- Quand l'utilisateur crée une note dans « Travail »
- Alors la création est refusée avec le message « Ce dossier n'existe plus »
- Et le fichier « Travail » est inchangé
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

##### notes.nommer-fichier.marques-markdown
- Étant donné une note dont la première ligne est « # Courses »
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Courses.md`, et la première ligne du fichier reste « # Courses »
- ⚠ À clarifier : règle exacte de déduction (question sur le nom de fichier)
- Test : ❌ aucun

##### notes.nommer-fichier.espaces-en-trop
- Étant donné une note dont la première ligne est « ␠␠Courses␠␠du␠␠lundi␠␠ » (␠ : une espace)
- Quand l'utilisateur la crée
- Alors son nom de fichier ne commence ni ne finit par une espace : `Courses du lundi.md`
- ⚠ À clarifier : règle exacte de déduction (question sur le nom de fichier)
- Test : ❌ aucun

##### notes.nommer-fichier.titre-long
- Étant donné une note dont le titre fait 300 caractères
- Quand l'utilisateur la crée
- Alors la note est créée, son nom de fichier est accepté par le disque et le texte du fichier garde le titre entier
- ⚠ À clarifier : longueur maximale du nom de fichier (proposition : 100 caractères)
- Test : ❌ aucun

##### notes.nommer-fichier.titre-unicode
- Étant donné une note dont le titre est « Café ☕ », saisi en forme Unicode décomposée
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Café ☕.md`
- ⚠ À clarifier : forme Unicode du nom de fichier écrit sur le disque (format des fichiers)
- Test : ❌ aucun

##### notes.nommer-fichier.que-des-caracteres-interdits
- Étant donné une note dont le titre est « /// »
- Quand l'utilisateur la crée
- Alors la note est créée dans le dossier choisi, sous un nom de fichier non vide d'extension `.md`
- ⚠ À clarifier : nom exact (`---.md` ou `Sans titre.md`)
- Test : ❌ aucun

##### notes.nommer-fichier.titre-en-points
- Étant donné une note dont le titre est « .. », « . » ou « .config »
- Quand l'utilisateur la crée dans « Travail »
- Alors le fichier est créé dans « Travail », sous un nom qui ne commence pas par un point (fichier non caché)
- ⚠ À clarifier : nom exact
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

##### notes.eviter-doublon.forme-unicode
- Étant donné une note `Café.md` dans « Travail », dont le nom est en forme Unicode décomposée
- Quand l'utilisateur crée dans « Travail » une note de titre « Café » saisi en forme composée
- Alors la nouvelle note est enregistrée sous `Café 2.md`, et `Café.md` est inchangé
- Test : ❌ aucun

##### notes.eviter-doublon.suffixe-deja-pris
- Étant donné les notes `Courses.md` et `Courses 2.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une note de titre « Courses »
- Alors la nouvelle note est enregistrée sous `Courses 3.md`, et les deux autres sont inchangées
- Test : ❌ aucun

##### notes.eviter-doublon.texte-inchange
- Étant donné une note `Courses.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une note dont le texte est « Courses\nPain »
- Alors le fichier de la nouvelle note contient exactement « Courses\nPain »
- Et elle est affichée sous le titre « Courses »
- Test : ❌ aucun

##### notes.eviter-doublon.autre-dossier
- Étant donné une note `Courses.md` dans « Travail » et le dossier « Perso » sans note
- Quand l'utilisateur crée dans « Perso » une note de titre « Courses »
- Alors la nouvelle note est enregistrée sous `Courses.md` dans « Perso »
- Test : ❌ aucun

##### notes.eviter-doublon.dossier-de-meme-nom
- Étant donné un dossier nommé `Courses.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une note de titre « Courses »
- Alors la note est enregistrée sous un autre nom de fichier, et rien n'est écrit dans le dossier `Courses.md`
- Test : ❌ aucun

##### notes.eviter-doublon.equivalents-existants
- Étant donné deux fichiers `Café.md` dans « Travail », l'un en forme Unicode composée, l'autre décomposée (créés par un autre logiciel)
- Quand l'utilisateur crée dans « Travail » une note de titre « Café »
- Alors la nouvelle note est enregistrée sous un nom de fichier équivalent à aucun des deux
- Et les deux fichiers existants sont inchangés
- Test : ❌ aucun

##### notes.eviter-doublon.simultane-casse
- Étant donné le dossier « Travail » sans note
- Quand une note de titre « Courses » et une note de titre « courses » y sont créées en même temps
- Alors deux fichiers existent, de noms non équivalents, chacun avec son texte complet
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

##### notes.refuser-ecrasement.fichier-apparu-casse
- Étant donné un autre logiciel qui crée `courses.md` dans « Travail » juste après que le système a choisi le nom `Courses.md`
- Quand la note est écrite
- Alors `courses.md` garde le texte de l'autre logiciel
- Et la note est enregistrée sous un nom de fichier non équivalent
- Test : ❌ aucun

##### notes.refuser-ecrasement.panne-apres-ecriture
- Étant donné une note dont le fichier est écrit, mais dont la confirmation n'arrive pas à la page
- Quand l'utilisateur relance l'enregistrement
- Alors aucun fichier existant n'est écrasé
- ⚠ À clarifier : la seconde demande crée-t-elle une deuxième note (`Courses 2.md`) ou est-elle reconnue comme la même ?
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

##### notes.ecrire-completement.disque-plein
- Étant donné un disque plein
- Quand l'utilisateur crée une note
- Alors le système affiche « La note n'a pas pu être enregistrée »
- Et aucun fichier, complet ou partiel, n'est ajouté au carnet
- Et le texte saisi reste à l'écran
- Test : ❌ aucun

##### notes.ecrire-completement.dossier-protege
- Étant donné le dossier « Travail », protégé en écriture par le système
- Quand l'utilisateur crée une note dans « Travail »
- Alors le système affiche « La note n'a pas pu être enregistrée »
- Et rien n'est ajouté ni modifié dans « Travail »
- Et le texte saisi reste à l'écran
- Test : ❌ aucun

##### notes.ecrire-completement.arret-brutal
- Étant donné un arrêt brutal du serveur pendant l'écriture d'une note
- Quand l'utilisateur relance l'application
- Alors le dossier contient soit la note complète, soit rien
- Et aucun fichier partiel ou temporaire n'est affiché comme note
- Test : ❌ aucun

##### notes.ecrire-completement.nouvel-essai
- Étant donné une création qui a échoué avec « La note n'a pas pu être enregistrée »
- Et la cause de l'échec disparue
- Quand l'utilisateur enregistre de nouveau le texte resté à l'écran
- Alors la note est créée une seule fois, avec exactement ce texte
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

##### notes.refuser-hors-carnet.chemin-absolu
- Étant donné une demande de création dans le dossier `/tmp`, ou dans un dossier d'une autre lettre de disque
- Quand le serveur la reçoit
- Alors il refuse, et rien n'est écrit en dehors du carnet ni dans le carnet
- Test : ❌ aucun

##### notes.refuser-hors-carnet.chemin-remontant-masque
- Étant donné une demande de création dans `Travail/../../ailleurs`, ou avec `..` encodé dans l'adresse
- Quand le serveur la reçoit
- Alors il refuse, et rien n'est écrit en dehors du carnet
- Test : ❌ aucun

##### notes.refuser-hors-carnet.lien-symbolique-fichier
- Étant donné dans « Travail », un lien symbolique `Courses.md` qui pointe vers un fichier hors du carnet, existant ou non
- Quand l'utilisateur crée dans « Travail » une note de titre « Courses »
- Alors le fichier pointé n'est ni créé ni modifié
- Et le lien est inchangé, et la note est enregistrée sous un autre nom de fichier
- Test : ❌ aucun

##### notes.refuser-hors-carnet.autre-nom-de-machine
- Étant donné une page d'un autre site qui joint le serveur local sous un nom de machine qui pointe vers l'ordinateur de l'utilisateur
- Quand elle envoie une demande de création
- Alors le serveur refuse, et rien n'est écrit
- Test : ❌ aucun

##### notes.refuser-hors-carnet.autre-machine
- Étant donné une autre machine du réseau local
- Quand elle envoie une demande de création au serveur
- Alors la demande n'atteint pas le serveur, et rien n'est écrit
- Test : ❌ aucun
## Critères de succès
- Une note créée s'ouvre dans un autre éditeur de texte avec exactement le texte saisi.
- Aucune note n'est jamais écrasée ni perdue lors d'une création, quel que soit l'enchaînement.

## Hypothèses
- Le carnet est choisi au lancement de l'application (chemin donné au démarrage du serveur). (À valider avant archivage.)
- La première ligne garde ses marques Markdown dans le texte, mais le titre affiché et le nom de fichier les retirent (« # Courses » donne le titre « Courses »). (À valider avant archivage.)

## Hors périmètre
- Modifier, déplacer, renommer, supprimer une note ; créer, renommer, supprimer un dossier.
- La recherche.
- Les images et pièces jointes.
