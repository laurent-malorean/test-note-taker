<!-- Généré par toolbox-checks à partir de doc/specs/ et doc/ontology/ — ne pas modifier.
     Régénérer : python3 tools/toolbox-checks/toolbox_checks.py extract -->

# Extrait de spécification — creer-une-note

## Exigences

### notes.afficher-carnet
Règle appliquée : ontologie › note.titre-premiere-ligne
Règle appliquée : ontologie › carnet.elements-caches-ignores
Règle appliquée : ontologie › carnet.liens-non-suivis

Le système doit afficher les dossiers et les notes du carnet choisi au lancement de l'application, chaque note désignée par son titre.

#### Critères d'acceptation

##### notes.afficher-carnet.arborescence
- Étant donné un carnet qui contient le dossier « Travail », lui-même contenant le dossier « Projets », et une note à la racine du carnet
- Quand l'utilisateur ouvre l'application
- Alors il voit « Travail », « Projets » rangé dans « Travail », et la note à la racine
- Test : ✅ tests/application/show-notebook.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts, tests/web/api-client.test.ts, tests/web/page.test.ts

##### notes.afficher-carnet.carnet-introuvable
- Étant donné l'application lancée avec un chemin qui n'existe pas, ou qui n'est pas un dossier, ou sans aucun chemin
- Quand le serveur démarre
- Alors il refuse de démarrer, affiche « Carnet introuvable : indiquez le chemin d'un dossier existant » et ne crée aucun dossier
- Test : ✅ tests/server/main.test.ts

##### notes.afficher-carnet.carnet-choisi-au-lancement
- Étant donné l'application lancée avec le chemin du dossier « Mes notes », qui contient la note `Courses.md`
- Quand l'utilisateur ouvre l'application
- Alors il voit « Courses » à la racine du carnet, et aucun fichier hors de « Mes notes » n'est affiché
- Et la page ne propose aucun choix d'un autre carnet
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts, tests/server/main.test.ts, tests/web/page.test.ts

##### notes.afficher-carnet.titre
- Étant donné une note dont le fichier s'appelle `a.md` et dont la première ligne est « Courses »
- Quand l'utilisateur ouvre l'application
- Alors la note est affichée sous le titre « Courses »
- Test : ✅ tests/domain/title.test.ts

##### notes.afficher-carnet.carnet-vide
- Étant donné un carnet sans dossier ni note
- Quand l'utilisateur ouvre l'application
- Alors il voit que le carnet est vide et comment créer sa première note
- Test : ✅ tests/application/show-notebook.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/web/notebook-state.test.ts, tests/web/page.test.ts

##### notes.afficher-carnet.autres-fichiers
- Étant donné un carnet qui contient `liste.txt`, `photo.png` et la note `Courses.md`
- Quand l'utilisateur ouvre l'application
- Alors seule « Courses » est affichée comme note
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts

##### notes.afficher-carnet.titre-unicode
- Étant donné une note dont la première ligne est « Été 🌞 à Kraków »
- Quand l'utilisateur ouvre l'application
- Alors la note est affichée sous le titre « Été 🌞 à Kraków », sans caractère abîmé
- Test : ✅ tests/domain/title.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/web/page.test.ts

##### notes.afficher-carnet.fins-de-ligne-windows
- Étant donné une note écrite par un autre éditeur avec des fins de ligne Windows, dont la première ligne est « Courses »
- Quand l'utilisateur ouvre l'application
- Alors la note est affichée sous le titre « Courses », sans caractère invisible à la fin
- Test : ✅ tests/domain/title.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.afficher-carnet.titre-marques-markdown
- Étant donné trois notes dont les premières lignes sont « # Courses », « - Liste » et « > Citation »
- Quand l'utilisateur ouvre l'application
- Alors elles sont affichées sous les titres « Courses », « Liste » et « Citation »
- Et le texte de chaque fichier est inchangé
- Test : ✅ tests/domain/title.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.afficher-carnet.note-vide
- Étant donné une note dont le fichier est vide, et une autre dont la première ligne est vide et la deuxième « Courses »
- Quand l'utilisateur ouvre l'application
- Alors les deux notes sont affichées sous le titre « Sans titre »
- Test : ✅ tests/application/show-notebook.test.ts, tests/domain/title.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.afficher-carnet.note-illisible
- Étant donné une note qui n'est pas encodée en UTF-8, ou que le système n'a pas le droit de lire
- Et d'autres notes lisibles dans le même dossier
- Quand l'utilisateur ouvre l'application
- Alors les autres notes et les dossiers sont affichés normalement
- Et la note illisible est affichée grisée, sous son nom de fichier, avec la mention « illisible »
- Et le fichier illisible n'est ni modifié ni supprimé
- Test : ✅ tests/application/show-notebook.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/web/page.test.ts

##### notes.afficher-carnet.dossier-illisible
- Étant donné le dossier « Archives » que le système n'a pas le droit de lire
- Et le dossier « Travail », lisible
- Quand l'utilisateur ouvre l'application
- Alors « Travail » et son contenu sont affichés normalement
- Et « Archives » est affiché grisé, sous son nom, avec la mention « illisible »
- Et « Archives » n'est ni modifié ni supprimé
- Test : ✅ tests/application/show-notebook.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/web/page.test.ts

##### notes.afficher-carnet.elements-caches
- Étant donné un carnet qui contient la note `Courses.md`, le fichier caché `.brouillon.md` et le dossier caché `.obsidian` contenant `Réglages.md`
- Quand l'utilisateur ouvre l'application
- Alors seule « Courses » est affichée
- Et ni `.brouillon.md`, ni `.obsidian`, ni `Réglages.md` n'apparaissent
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts

##### notes.afficher-carnet.extension-casse
- Étant donné un carnet qui contient les fichiers `LISTE.MD` (première ligne « Liste ») et `Idées.Md` (première ligne « Idées »)
- Quand l'utilisateur ouvre l'application
- Alors « Liste » et « Idées » sont affichées comme notes
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts

##### notes.afficher-carnet.lien-symbolique-exterieur
- Étant donné un dossier du carnet qui est un lien symbolique vers un dossier hors du carnet, contenant la note `Secret.md`
- Quand l'utilisateur ouvre l'application
- Alors « Secret » n'est pas affichée, et aucun fichier hors du carnet n'est lu
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts

##### notes.afficher-carnet.lien-symbolique-interieur
- Étant donné le dossier « Travail » contenant la note `Courses.md`
- Et à la racine du carnet, le lien symbolique « Raccourci » vers « Travail » et le lien symbolique `Copie.md` vers `Travail/Courses.md`
- Quand l'utilisateur ouvre l'application
- Alors ni « Raccourci » ni `Copie.md` ne sont affichés
- Et « Courses » n'est affichée qu'une fois, dans « Travail »
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts

### notes.creer-note
Règle appliquée : ontologie › note.fichier-markdown
Règle appliquée : ontologie › note.texte-non-vide
Règle appliquée : ontologie › note.taille-maximale

Quand l'utilisateur crée une note dans un dossier, le système doit enregistrer son texte dans un nouveau fichier Markdown de ce dossier.

#### Critères d'acceptation

##### notes.creer-note.dans-un-dossier
- Étant donné le dossier « Travail » du carnet
- Quand l'utilisateur crée dans « Travail » une note dont le texte est « Réunion\nOrdre du jour »
- Alors un fichier `.md` existe dans « Travail », encodé en UTF-8, avec exactement ce texte
- Et la note apparaît dans « Travail » sous le titre « Réunion »
- Test : ✅ tests/application/create-note.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts, tests/web/api-client.test.ts

##### notes.creer-note.a-la-racine
- Étant donné un carnet
- Quand l'utilisateur crée une note à la racine du carnet
- Alors le fichier est créé à la racine du carnet
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts

##### notes.creer-note.dossier-disparu
- Étant donné le dossier « Travail », supprimé par un autre logiciel après l'ouverture de l'application
- Quand l'utilisateur crée une note dans « Travail »
- Alors la création est refusée avec le message « Ce dossier n'existe plus »
- Et aucun dossier n'est recréé
- Test : ✅ tests/application/create-note.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts, tests/web/messages.test.ts, tests/web/page.test.ts

##### notes.creer-note.sous-dossier
- Étant donné le dossier « Projets » rangé dans « Travail »
- Quand l'utilisateur crée dans « Projets » une note de titre « Lancement »
- Alors le fichier est créé dans « Projets », et rien n'est créé dans « Travail » ni à la racine
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts

##### notes.creer-note.texte-exact
- Étant donné un texte qui contient des accents, un emoji, des espaces en fin de ligne, des lignes vides et une tabulation
- Quand l'utilisateur crée une note avec ce texte
- Alors le fichier contient exactement ce texte, encodé en UTF-8, sans caractère ajouté ni retiré
- Et le fichier ne commence pas par une marque d'ordre des octets
- Test : ✅ tests/domain/note-policy.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.creer-note.fins-de-ligne
- Étant donné un texte dont certaines lignes finissent par une fin de ligne Windows (retour chariot puis saut de ligne) et d'autres par un saut de ligne seul
- Quand l'utilisateur crée une note avec ce texte
- Alors chaque fin de ligne est écrite dans le fichier telle qu'elle a été saisie, sans conversion
- Test : ✅ tests/domain/note-policy.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.creer-note.texte-vide
- Étant donné une zone de texte entièrement vide
- Quand l'utilisateur enregistre la note
- Alors la création est refusée avec le message « La note est vide »
- Et aucun fichier n'est créé ni modifié dans le carnet
- Test : ✅ tests/application/create-note.test.ts, tests/domain/note-policy.test.ts, tests/server/http-server.test.ts, tests/web/messages.test.ts, tests/web/page.test.ts

##### notes.creer-note.texte-que-des-espaces
- Étant donné une zone de texte qui ne contient que des espaces, des tabulations et des sauts de ligne
- Quand l'utilisateur enregistre la note
- Alors la création est refusée avec le message « La note est vide »
- Et aucun fichier n'est créé ni modifié dans le carnet
- Et le texte saisi reste à l'écran
- Test : ✅ tests/domain/note-policy.test.ts, tests/server/http-server.test.ts, tests/web/page.test.ts

##### notes.creer-note.texte-tres-long
- Étant donné un texte de 5 Mo
- Quand l'utilisateur crée une note avec ce texte
- Alors le fichier contient exactement ce texte
- Test : ✅ tests/domain/note-policy.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.creer-note.taille-maximale
- Étant donné un texte de 10 Mio exactement (10 485 760 octets en UTF-8)
- Quand l'utilisateur crée une note avec ce texte
- Alors la note est créée, et le fichier contient exactement ce texte
- Test : ✅ tests/domain/note-policy.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.creer-note.texte-trop-long
- Étant donné un texte de 10 485 761 octets en UTF-8 (un octet de plus que 10 Mio)
- Quand l'utilisateur enregistre la note
- Alors la création est refusée avec le message « La note est trop longue »
- Et aucun fichier n'est créé ni modifié dans le carnet
- Et le texte saisi reste à l'écran
- Test : ✅ tests/application/create-note.test.ts, tests/domain/note-policy.test.ts, tests/server/http-server.hardening.test.ts, tests/server/http-server.test.ts, tests/web/messages.test.ts, tests/web/page.test.ts

##### notes.creer-note.double-envoi
- Étant donné une note prête à être enregistrée
- Quand l'utilisateur déclenche l'enregistrement deux fois de suite, avant la réponse du serveur
- Alors une seule note est créée
- Test : ✅ tests/web/notebook-state.test.ts, tests/web/page.test.ts

##### notes.creer-note.reponse-lente
- Étant donné un serveur qui met plusieurs secondes à répondre
- Quand l'utilisateur enregistre une note
- Alors la page montre que l'enregistrement est en cours, et le texte saisi reste à l'écran
- Et quand la réponse arrive, la note apparaît une seule fois dans son dossier
- Test : ✅ tests/web/api-client.test.ts, tests/web/notebook-state.test.ts, tests/web/page.test.ts

##### notes.creer-note.apres-enregistrement
- Étant donné une note enregistrée avec succès dans « Travail »
- Quand la réponse du serveur arrive
- Alors la note apparaît dans « Travail » sous son titre
- Et le texte enregistré reste affiché, en lecture seule
- Et l'action « Nouvelle note » est proposée
- Test : ✅ tests/web/notebook-state.test.ts, tests/web/page.test.ts, tests/web/styles.test.ts

##### notes.creer-note.nouvelle-note
- Étant donné une note enregistrée avec succès dans « Travail », son texte affiché en lecture seule
- Quand l'utilisateur choisit « Nouvelle note »
- Alors la zone de texte est vide et modifiable
- Et la prochaine note sera créée dans « Travail »
- Et la note enregistrée reste dans « Travail », inchangée
- Test : ✅ tests/web/notebook-state.test.ts, tests/web/page.test.ts

##### notes.creer-note.raccourci-clavier
- Étant donné une note prête à être enregistrée, le curseur dans la zone de texte
- Quand l'utilisateur appuie sur Cmd + Entrée sous macOS, ou sur Ctrl + Entrée sur les autres systèmes
- Alors la note est enregistrée, comme avec le bouton d'enregistrement
- Et un second appui avant la réponse du serveur ne crée pas de seconde note
- Test : ✅ tests/web/page.test.ts

##### notes.creer-note.fermeture-texte-non-enregistre
- Étant donné du texte saisi et pas encore enregistré
- Quand l'utilisateur ferme la page ou la recharge
- Alors le navigateur l'avertit que du texte n'est pas enregistré avant de fermer
- Et aucun avertissement n'apparaît quand la zone de texte est vide ou que son texte vient d'être enregistré
- Test : ✅ tests/web/notebook-state.test.ts, tests/web/page.test.ts

##### notes.creer-note.demande-mal-formee
- Étant donné une demande de création envoyée au serveur local dont le dossier ou le texte manque, ou n'est pas du texte (nombre, liste, objet, valeur nulle)
- Quand le serveur la reçoit
- Alors il refuse la demande, et aucun fichier ni dossier n'est créé ou modifié dans le carnet
- Test : ✅ tests/server/http-server.hardening.test.ts, tests/server/http-server.test.ts

##### notes.creer-note.dossier-devenu-fichier
- Étant donné le dossier « Travail », remplacé par un fichier du même nom par un autre logiciel après l'ouverture de l'application
- Quand l'utilisateur crée une note dans « Travail »
- Alors la création est refusée avec le message « Ce dossier n'existe plus »
- Et le fichier « Travail » est inchangé
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts, tests/web/messages.test.ts, tests/web/page.test.ts

### notes.nommer-fichier
Règle appliquée : ontologie › note.nom-depuis-titre

Quand l'utilisateur crée une note, le système doit déduire le nom de fichier de son titre : marques Markdown de début de ligne (`#`, `-`, `>`) retirées, caractères `/ \ : * ? " < > |` remplacés par un tiret, espaces en trop retirés, coupé à 100 caractères, écrit en forme Unicode composée (NFC), extension `.md` ; `Sans titre.md` si rien d'utilisable ne reste. Le nom de fichier est fixé à la création : modifier le titre plus tard ne le change pas.

#### Critères d'acceptation

##### notes.nommer-fichier.titre-simple
- Étant donné une note dont le titre est « Réunion du lundi »
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Réunion du lundi.md`
- Test : ✅ tests/domain/file-name.test.ts

##### notes.nommer-fichier.caracteres-interdits
- Étant donné une note dont le titre est « Budget 2027/2028 : version 2 »
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Budget 2027-2028 - version 2.md`
- Test : ✅ tests/domain/file-name.test.ts

##### notes.nommer-fichier.tous-caracteres-interdits
- Étant donné une note dont le titre est « a/b\c:d*e?f"g<h>i|j »
- Quand l'utilisateur la crée
- Alors son nom de fichier est `a-b-c-d-e-f-g-h-i-j.md`
- Test : ✅ tests/domain/file-name.test.ts

##### notes.nommer-fichier.titre-vide
- Étant donné une note dont la première ligne est vide ou ne contient que des espaces
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Sans titre.md`
- Test : ✅ tests/domain/file-name.test.ts

##### notes.nommer-fichier.marques-markdown
- Étant donné une note dont la première ligne est « # Courses »
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Courses.md`, et la première ligne du fichier reste « # Courses »
- Et une note dont la première ligne est « - Liste » est nommée `Liste.md`, une note dont la première ligne est « > Citation » est nommée `Citation.md`
- Test : ✅ tests/domain/file-name.test.ts

##### notes.nommer-fichier.espaces-en-trop
- Étant donné une note dont la première ligne est « ␠␠Courses␠␠du␠␠lundi␠␠ » (␠ : une espace)
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Courses du lundi.md` : ni espace au début ou à la fin, ni espaces répétées
- Test : ✅ tests/domain/file-name.test.ts

##### notes.nommer-fichier.titre-long
- Étant donné une note dont le titre fait 300 lettres sans accent ni espace
- Quand l'utilisateur la crée
- Alors son nom de fichier est fait des 100 premiers caractères du titre, suivis de `.md`
- Et le texte du fichier garde le titre entier
- Test : ✅ tests/domain/file-name.test.ts

##### notes.nommer-fichier.titre-long-emoji
- Étant donné une note dont le titre fait 150 emojis
- Quand l'utilisateur la crée
- Alors la note est créée, sous un nom de fichier d'au plus 100 caractères avant `.md`, accepté par le disque
- Et aucun emoji n'est coupé en deux dans le nom de fichier
- Test : ✅ tests/domain/file-name.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.nommer-fichier.titre-unicode
- Étant donné une note dont le titre est « Café ☕ », saisi en forme Unicode décomposée
- Quand l'utilisateur la crée
- Alors son nom de fichier est `Café ☕.md`, écrit sur le disque en forme Unicode composée (NFC)
- Test : ✅ tests/domain/file-name.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.nommer-fichier.que-des-caracteres-interdits
- Étant donné une note dont le titre est « /// »
- Quand l'utilisateur la crée
- Alors la note est créée dans le dossier choisi, sous le nom de fichier `Sans titre.md`
- Test : ✅ tests/application/create-note.test.ts, tests/domain/file-name.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.nommer-fichier.titre-en-points
- Étant donné une note dont le titre est « .. » ou « . »
- Quand l'utilisateur la crée dans « Travail »
- Alors le fichier est créé dans « Travail », sous le nom `Sans titre.md`
- Test : ✅ tests/domain/file-name.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.nommer-fichier.titre-point-initial
- Étant donné une note dont le titre est « .config »
- Quand l'utilisateur la crée dans « Travail »
- Alors le fichier est créé dans « Travail », sous le nom `config.md` (fichier non caché)
- Test : ✅ tests/domain/file-name.test.ts, tests/infrastructure/file-system-note-store.test.ts

### notes.eviter-doublon
Règle appliquée : ontologie › dossier.noms-uniques

Si le nom de fichier déduit du titre est déjà pris dans le dossier, alors le système doit choisir un autre nom de fichier, sans modifier le texte de la note.

#### Critères d'acceptation

##### notes.eviter-doublon.meme-titre
- Étant donné une note `Courses.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une autre note de titre « Courses »
- Alors la nouvelle note est enregistrée sous `Courses 2.md`, et `Courses.md` est inchangé
- Test : ✅ tests/domain/choose-file-name.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts

##### notes.eviter-doublon.casse
- Étant donné une note `courses.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une note de titre « Courses »
- Alors la nouvelle note est enregistrée sous `Courses 2.md`, et `courses.md` est inchangé
- Test : ✅ tests/domain/choose-file-name.test.ts

##### notes.eviter-doublon.simultane
- Étant donné le dossier « Travail » sans note
- Quand deux notes de titre « Courses » y sont créées en même temps
- Alors deux fichiers distincts existent, chacun avec son texte complet
- Test : ✅ tests/application/create-note.test.ts, tests/server/http-server.test.ts

##### notes.eviter-doublon.forme-unicode
- Étant donné une note `Café.md` dans « Travail », dont le nom est en forme Unicode décomposée
- Quand l'utilisateur crée dans « Travail » une note de titre « Café » saisi en forme composée
- Alors la nouvelle note est enregistrée sous `Café 2.md`, et `Café.md` est inchangé
- Test : ✅ tests/domain/choose-file-name.test.ts

##### notes.eviter-doublon.suffixe-deja-pris
- Étant donné les notes `Courses.md` et `Courses 2.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une note de titre « Courses »
- Alors la nouvelle note est enregistrée sous `Courses 3.md`, et les deux autres sont inchangées
- Test : ✅ tests/domain/choose-file-name.test.ts, tests/server/http-server.test.ts

##### notes.eviter-doublon.texte-inchange
- Étant donné une note `Courses.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une note dont le texte est « Courses\nPain »
- Alors le fichier de la nouvelle note contient exactement « Courses\nPain »
- Et elle est affichée sous le titre « Courses »
- Test : ✅ tests/application/create-note.test.ts

##### notes.eviter-doublon.autre-dossier
- Étant donné une note `Courses.md` dans « Travail » et le dossier « Perso » sans note
- Quand l'utilisateur crée dans « Perso » une note de titre « Courses »
- Alors la nouvelle note est enregistrée sous `Courses.md` dans « Perso »
- Test : ✅ tests/application/create-note.test.ts, tests/domain/choose-file-name.test.ts

##### notes.eviter-doublon.dossier-de-meme-nom
- Étant donné un dossier nommé `Courses.md` dans « Travail »
- Quand l'utilisateur crée dans « Travail » une note de titre « Courses »
- Alors la note est enregistrée sous un autre nom de fichier, et rien n'est écrit dans le dossier `Courses.md`
- Test : ✅ tests/domain/choose-file-name.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.eviter-doublon.equivalents-existants
- Étant donné deux fichiers `Café.md` dans « Travail », l'un en forme Unicode composée, l'autre décomposée (créés par un autre logiciel)
- Quand l'utilisateur crée dans « Travail » une note de titre « Café »
- Alors la nouvelle note est enregistrée sous un nom de fichier équivalent à aucun des deux
- Et les deux fichiers existants sont inchangés
- Test : ✅ tests/domain/choose-file-name.test.ts, tests/infrastructure/file-system-note-store.test.ts

##### notes.eviter-doublon.simultane-casse
- Étant donné le dossier « Travail » sans note
- Quand une note de titre « Courses » et une note de titre « courses » y sont créées en même temps
- Alors deux fichiers existent, de noms non équivalents, chacun avec son texte complet
- Test : ✅ tests/application/create-note.test.ts, tests/server/http-server.test.ts

### notes.refuser-ecrasement
Règle appliquée : ontologie › note.jamais-ecrasee

Si un fichier apparaît sous le nom choisi entre le choix du nom et l'écriture, alors le système doit choisir un autre nom de fichier sans modifier le fichier apparu.

#### Critères d'acceptation

##### notes.refuser-ecrasement.fichier-apparu
- Étant donné un autre logiciel qui crée `Courses.md` dans « Travail » juste après que le système a choisi ce nom
- Quand la note est écrite
- Alors `Courses.md` garde le texte de l'autre logiciel
- Et la note est enregistrée sous un autre nom
- Test : ✅ tests/application/create-note.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts

##### notes.refuser-ecrasement.fichier-apparu-casse
- Étant donné un autre logiciel qui crée `courses.md` dans « Travail » juste après que le système a choisi le nom `Courses.md`
- Quand la note est écrite
- Alors `courses.md` garde le texte de l'autre logiciel
- Et la note est enregistrée sous un nom de fichier non équivalent
- Test : ✅ tests/application/create-note.test.ts, tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts

##### notes.refuser-ecrasement.panne-apres-ecriture
- Étant donné une note de titre « Courses » écrite dans `Courses.md` dans « Travail », dont la confirmation n'arrive pas à la page
- Quand l'utilisateur relance l'enregistrement
- Alors une deuxième note est créée sous `Courses 2.md`
- Et `Courses.md` est inchangé, et aucun fichier existant n'est écrasé
- Test : ✅ tests/application/create-note.test.ts, tests/server/http-server.test.ts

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
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts, tests/web/messages.test.ts, tests/web/notebook-state.test.ts, tests/web/page.test.ts

##### notes.ecrire-completement.disque-plein
- Étant donné un disque plein
- Quand l'utilisateur crée une note
- Alors le système affiche « La note n'a pas pu être enregistrée »
- Et aucun fichier, complet ou partiel, n'est ajouté au carnet
- Et le texte saisi reste à l'écran
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts, tests/web/page.test.ts

##### notes.ecrire-completement.dossier-protege
- Étant donné le dossier « Travail », protégé en écriture par le système
- Quand l'utilisateur crée une note dans « Travail »
- Alors le système affiche « La note n'a pas pu être enregistrée »
- Et rien n'est ajouté ni modifié dans « Travail »
- Et le texte saisi reste à l'écran
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts, tests/web/page.test.ts

##### notes.ecrire-completement.arret-brutal
- Étant donné un arrêt brutal du serveur pendant l'écriture d'une note
- Quand l'utilisateur relance l'application
- Alors le dossier contient soit la note complète, soit rien
- Et aucun fichier partiel ou temporaire n'est affiché comme note
- Et un fichier temporaire caché laissé par l'arrêt n'est pas supprimé automatiquement
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts

##### notes.ecrire-completement.disque-sans-creation-exclusive
- Étant donné un carnet sur un disque FAT ou exFAT, qui ne permet pas de créer une note sans risque d'écrasement
- Quand l'utilisateur crée une note
- Alors le système affiche « La note n'a pas pu être enregistrée »
- Et aucun fichier existant n'est écrasé, et aucune note partielle n'est ajoutée au carnet
- Et le texte saisi reste à l'écran
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts

##### notes.ecrire-completement.nouvel-essai
- Étant donné une création qui a échoué avec « La note n'a pas pu être enregistrée »
- Et la cause de l'échec disparue
- Quand l'utilisateur enregistre de nouveau le texte resté à l'écran
- Alors la note est créée une seule fois, avec exactement ce texte
- Test : ✅ tests/application/create-note.test.ts, tests/server/http-server.test.ts, tests/web/notebook-state.test.ts, tests/web/page.test.ts

### notes.refuser-hors-carnet
Règle appliquée : ontologie › carnet.confinement

Si une création de note vise un emplacement en dehors du carnet, alors le système doit refuser sans rien écrire.

#### Critères d'acceptation

##### notes.refuser-hors-carnet.chemin-remontant
- Étant donné une demande de création dans le dossier `../ailleurs`
- Quand le serveur la reçoit
- Alors il refuse, et rien n'est écrit en dehors du carnet
- Test : ✅ tests/domain/folder-path.test.ts, tests/server/http-server.test.ts

##### notes.refuser-hors-carnet.lien-symbolique
- Étant donné un dossier du carnet qui est un lien symbolique vers un dossier hors du carnet
- Quand l'utilisateur crée une note dans ce dossier
- Alors la création est refusée, et rien n'est écrit hors du carnet
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts

##### notes.refuser-hors-carnet.autre-site
- Étant donné une page d'un autre site ouverte dans le navigateur
- Quand elle envoie une demande de création au serveur local
- Alors le serveur refuse, et rien n'est écrit
- Test : ✅ tests/server/http-server.test.ts

##### notes.refuser-hors-carnet.chemin-absolu
- Étant donné une demande de création dans le dossier `/tmp`, ou dans un dossier d'une autre lettre de disque
- Quand le serveur la reçoit
- Alors il refuse, et rien n'est écrit en dehors du carnet ni dans le carnet
- Test : ✅ tests/domain/folder-path.test.ts, tests/server/http-server.test.ts

##### notes.refuser-hors-carnet.chemin-remontant-masque
- Étant donné une demande de création dans `Travail/../../ailleurs`, ou avec `..` encodé dans l'adresse
- Quand le serveur la reçoit
- Alors il refuse, et rien n'est écrit en dehors du carnet
- Test : ✅ tests/domain/folder-path.test.ts, tests/server/http-server.test.ts

##### notes.refuser-hors-carnet.lien-symbolique-interieur
- Étant donné à la racine du carnet, le lien symbolique « Raccourci » vers le dossier « Travail » du carnet
- Quand une demande de création dans « Raccourci » arrive au serveur
- Alors il refuse, et rien n'est écrit dans « Travail » ni ailleurs
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts

##### notes.refuser-hors-carnet.lien-symbolique-fichier
- Étant donné dans « Travail », un lien symbolique `Courses.md` qui pointe vers un fichier hors du carnet, existant ou non
- Quand l'utilisateur crée dans « Travail » une note de titre « Courses »
- Alors le fichier pointé n'est ni créé ni modifié
- Et le lien est inchangé, et la note est enregistrée sous un autre nom de fichier
- Test : ✅ tests/infrastructure/file-system-note-store.test.ts, tests/server/http-server.test.ts

##### notes.refuser-hors-carnet.autre-nom-de-machine
- Étant donné une page d'un autre site qui joint le serveur local sous un nom de machine qui pointe vers l'ordinateur de l'utilisateur
- Quand elle envoie une demande de création
- Alors le serveur refuse, et rien n'est écrit
- Test : ✅ tests/server/http-server.test.ts

##### notes.refuser-hors-carnet.autre-machine
- Étant donné une autre machine du réseau local
- Quand elle envoie une demande de création au serveur
- Alors la demande n'atteint pas le serveur, et rien n'est écrit
- Test : ✅ tests/server/http-server.test.ts

## Règles de l'ontologie appliquées

- `note.titre-premiere-ligne` : Le titre d'une note est sa première ligne, sans retour chariot final, sans les marques Markdown de début de ligne (`#`, `-`, `>`) et sans espaces aux bords (« # Courses » donne « Courses »). Première ligne vide, ou faite seulement d'espaces : titre « Sans titre ». Le texte du fichier garde la première ligne telle quelle.
- `carnet.elements-caches-ignores` : Les fichiers et dossiers dont le nom commence par un point sont ignorés : ni affichés, ni lus comme notes, ni parcourus.
- `carnet.liens-non-suivis` : Un lien symbolique du carnet n'est jamais suivi, même s'il pointe vers l'intérieur du carnet : il n'est ni affiché, ni lu, ni utilisé comme dossier d'une note.
- `note.fichier-markdown` : Une note est un fichier d'extension `.md`, reconnue sans tenir compte de la casse (`NOTE.MD` est une note) ; une note créée reçoit l'extension `.md` en minuscules. Son texte est écrit exactement comme saisi, encodé en UTF-8 sans marque d'ordre des octets, fins de ligne non modifiées.
- `note.texte-non-vide` : Une note créée contient au moins un caractère autre qu'une espace, une tabulation ou un saut de ligne ; sinon la création est refusée avec le message « La note est vide ».
- `note.taille-maximale` : Le texte d'une note créée fait au plus 10 Mio (10 485 760 octets en UTF-8) ; au-delà, la création est refusée avec le message « La note est trop longue ».
- `note.nom-depuis-titre` : À la création, et seulement à la création, le nom de fichier d'une note est déduit de son titre : caractères `/`, `\`, `:`, `*`, `?`, `"`, `<`, `>` et barre verticale remplacés par un tiret, espaces en trop retirés, points de tête retirés, coupé à 100 caractères sans couper un caractère, extension `.md`, écrit en forme Unicode composée (NFC). Titre vide, fait seulement de caractères interdits ou de points : `Sans titre.md`. Modifier le titre plus tard ne change pas le nom de fichier.
- `dossier.noms-uniques` : Deux notes d'un même dossier n'ont jamais des noms de fichier équivalents (casse et forme Unicode ignorées). Un nom déjà pris reçoit le suffixe « 2 », puis « 3 »… (`Courses 2.md`).
- `note.jamais-ecrasee` : Créer une note n'écrase jamais un fichier existant. Sur un disque qui ne permet pas de création exclusive (FAT, exFAT), la création échoue plutôt que de risquer un écrasement.
- `note.ecriture-complete` : Un fichier de note sur le disque est toujours complet : jamais à moitié écrit, même après une panne.
- `carnet.confinement` : Aucune note ni aucun dossier n'est lu ou écrit en dehors du carnet, liens symboliques compris.
