# Plan de test — creer-une-note

## Jeux de données
- Carnet de test créé dans un dossier temporaire par chaque test, jamais le carnet réel de l'utilisateur.
- Carnet vide : aucun dossier, aucune note.
- Carnet de référence :
  - racine : `Courses.md` (« Courses\nPain\nLait »), `liste.txt`, `photo.png` ;
  - `Travail/` : `Réunion.md` (« # Réunion\nOrdre du jour »), `Courses.md`, `Courses 2.md` ;
  - `Travail/Projets/` : `Lancement.md` ;
  - `Perso/` : vide.
- Notes imparfaites, ajoutées au besoin :
  - note vide (fichier de 0 octet) ;
  - note dont la première ligne ne contient que des espaces ;
  - note avec fins de ligne Windows ;
  - note encodée en Latin-1 (non UTF-8) ;
  - note sans droit de lecture ;
  - `Café.md` en forme Unicode décomposée, et sur un disque qui le permet, un second `Café.md` en forme composée.
- Titres de création : « Réunion du lundi », « Budget 2027/2028 : version 2 », « # Courses », « ␠␠Courses␠␠du␠␠lundi␠␠ », « Café ☕ » (forme décomposée), « Été 🌞 à Kraków », « /// », « .. », « . », « .config », un titre de 300 caractères, une première ligne vide.
- Textes de création : texte avec accents, emoji, tabulation, espaces en fin de ligne et lignes vides ; texte vide ; texte de 5 Mo.
- Pièges hors du carnet : un dossier temporaire voisin du carnet ; un lien symbolique de dossier vers lui ; un lien symbolique `Courses.md` vers un fichier de ce dossier, existant ou non.
- Pannes simulées : écriture qui échoue au milieu, disque plein, dossier protégé en écriture, arrêt brutal du serveur pendant l'écriture, réponse du serveur retardée ou perdue, fichier créé par un autre logiciel entre le choix du nom et l'écriture.
- Demandes au serveur : champs manquants ; champs de mauvais type (nombre, liste, objet, valeur nulle) ; dossier `../ailleurs`, `Travail/../../ailleurs`, `..` encodé, chemin absolu ; demande venant d'un autre site, d'un autre nom de machine, d'une autre machine du réseau.

## Fonctions transversales
Concepts touchés : Carnet, Dossier, Note, Titre, Nom de fichier.
- Créer : `notes.creer-note.*`, `notes.nommer-fichier.*`, `notes.eviter-doublon.*`, `notes.refuser-ecrasement.*`, `notes.ecrire-completement.*`.
- Lire (afficher le carnet) : `notes.afficher-carnet.*`.
- Modifier : non applicable, hors périmètre de ce changement.
- Supprimer : non applicable, hors périmètre de ce changement.
- Restaurer : non applicable, aucune corbeille ni restauration dans le produit pour l'instant.
- Rechercher : non applicable, hors périmètre de ce changement.
- Ouvrir depuis une autre vue : non applicable, une seule vue (le carnet) pour l'instant.
- Référencer : non applicable, aucun lien entre notes dans ce changement.
- Exporter : non applicable directement ; la note est un fichier lisible par tout autre éditeur, vérifié par `notes.creer-note.dans-un-dossier` et `notes.creer-note.texte-exact`.
- Importer : non applicable, aucune importation ; les notes posées par un autre logiciel sont lues par `notes.afficher-carnet.*` (fins de ligne Windows, encodage, note vide).
- Droits : `notes.refuser-hors-carnet.*` (confinement au carnet, autre site, autre machine), `notes.ecrire-completement.dossier-protege` et `notes.afficher-carnet.note-illisible` (droits du disque).
- Modification externe : pendant une création, `notes.creer-note.dossier-disparu`, `notes.creer-note.dossier-devenu-fichier`, `notes.refuser-ecrasement.fichier-apparu`, `notes.refuser-ecrasement.fichier-apparu-casse`. Non couvert : quand une note ou un dossier ajouté par un autre logiciel apparaît dans la liste déjà affichée (à décider avec l'humain).

## Vérifications manuelles
- [x] Parcours réel : lancer l'application sur un carnet de test, choisir « Travail », écrire une note de plusieurs lignes, l'enregistrer ; la note apparaît sous son titre dans « Travail ».
  - Passe finale du 2026-12-04, Chrome piloté par le protocole de débogage, carnet temporaire. Vu : « Travail » choisi, note de 5 lignes enregistrée, elle apparaît sous son titre dans « Travail » (capture vue).
- [x] La note créée s'ouvre dans un autre éditeur de texte (TextEdit, VS Code) avec exactement le texte saisi, accents et emoji compris.
  - Vu avec `file`, `xxd`, `textutil` et `cat` (TextEdit et VS Code non pilotables ici) : UTF-8 sans marque, octets identiques au texte saisi (accents, emoji, tabulation, espaces en fin de ligne, ligne vide).
- [x] La note créée est visible dans le Finder, dans le bon dossier, sous un nom de fichier lisible ; aucun fichier temporaire ne reste à côté.
  - Vu avec `ls -laR` (le Finder lui-même n'a pas été regardé) : fichier `Réunion du lundi ☕🌞.md` dans `Travail/`, nom lisible, aucun fichier temporaire ni caché dans le carnet.
- [x] Carnet vide : le message affiché dit clairement comment créer la première note.
  - Vu : « Votre carnet est vide. Écrivez votre première note à droite, puis enregistrez-la. », focus dans la zone de texte (capture vue).
- [x] Échec d'enregistrement (dossier protégé en écriture depuis le Finder) : le message « La note n'a pas pu être enregistrée » est lisible, le texte saisi reste à l'écran et peut être enregistré de nouveau après correction.
  - Vu avec un dossier en lecture seule (`chmod 555`) : message « La note n'a pas pu être enregistrée », texte conservé et modifiable, aucun fichier créé ; après `chmod 755`, nouvel enregistrement réussi avec le même texte.
- [x] Dossier supprimé depuis le Finder pendant que l'application est ouverte : le message « Ce dossier n'existe plus » s'affiche, et le dossier n'est pas recréé.
  - Vu : dossier supprimé sur le disque après sa sélection, message « Ce dossier n'existe plus. Choisissez un autre dossier dans le carnet. », texte conservé, le dossier n'a pas été recréé (carnet vide).
- [x] Enregistrement lent (serveur ralenti) : l'état « en cours » est visible, un second clic ne crée pas de seconde note.
  - Vu avec un relais local qui retarde les créations de 4 s (code du projet inchangé) : après 0,5 s, « Enregistrement dans Travail… », bouton désactivé « Enregistrement… », zone en lecture seule ; deux clics et un Cmd + Entrée pendant l'attente : une seule note créée, pas de doublon « 2 ».
- [x] Après un enregistrement réussi : où se trouvent le texte, le curseur et le focus ; le geste suivant naturel (écrire une autre note) est possible sans souris.
  - Vu : le texte reste affiché en lecture seule, le focus est sur « Nouvelle note » ; Entrée vide la zone, la rend modifiable et y met le focus ; une seconde note s'écrit et s'enregistre (Cmd + Entrée) sans souris.
- [x] Clavier seul : choisir un dossier, écrire et enregistrer une note sans souris ; l'ordre de passage du focus est logique.
  - Vu : Maj + Tab de la zone vers l'arbre, flèches haut/bas, Entrée sur « Travail », Tab vers la zone, saisie, Cmd + Entrée. Ordre de passage : arbre (un seul arrêt), zone de texte, « Enregistrer la note », puis « Nouvelle note » après enregistrement. Note créée dans le bon dossier. À savoir : au chargement, le focus est déjà dans la zone de texte.
- [x] Lecteur d'écran (VoiceOver) : les dossiers, les notes, la zone de texte, le bouton d'enregistrement et les messages d'erreur sont annoncés.
  - ACCEPTÉ SANS ÊTRE VÉRIFIÉ : l'humain a demandé la fusion dans `main` le 2026-12-04 sans avoir écouté la page avec VoiceOver. Case cochée sur sa décision, pas sur une observation ; à vérifier plus tard.
  - Pourquoi un agent ne l'a pas fait : VoiceOver ne peut pas être piloté ni écouté par un agent. À l'humain : avec VoiceOver, vérifier l'annonce des dossiers (niveau, déplié/replié), des notes, de la zone « Texte de la note », du bouton « Enregistrer la note », et des messages de succès, d'information et d'erreur (régions `status` et `alert`).
- [x] Rendu aux largeurs supportées : arborescence profonde et titres longs (300 caractères) ne cassent pas la mise en page.
  - Re-vérifié après le correctif du message (Chrome headless piloté par le protocole de débogage, profil, serveur et carnet temporaires supprimés ; chemin de 8 dossiers de 45 caractères ; titres : court, 300 caractères avec espaces, 300 lettres sans espace). Corrigé et vu en capture : à 720 x 900 le message grandit avec son contenu (de 627 à 852 px pour un message court, de 448 à 853 px avec espaces, de 403 à 853 px sans espace) et les boutons restent juste dessous (852-884 px, 853-885 px) : plus aucun chevauchement. À 1280 x 800 et 2560 x 1400 : largeur de page égale à la fenêtre (1280 et 2560 px), message de 617 à 752 px (court) et de 467 à 760 px (sans espace) au-dessus des boutons (752-792 px), titres coupés par « … » dans l'arbre, rien de débordant. Reste vrai des écarts classés pour l'humain : à 720 px, colonne du carnet de 240 px, noms de dossiers des niveaux 6, 7 et 8 de 44, 28 et 12 px de large (une ou deux lettres lisibles) ; la zone de l'arbre défile horizontalement de 14 px (221 px de contenu pour 207 px visibles). Case NON cochée : un autre défaut, voir « Écarts » de `tasks.md` (défilement horizontal de 15 px de la page à 720 px quand la page défile verticalement).
  - ACCEPTÉ AVEC DEUX ÉCARTS CONNUS : l'humain a demandé la fusion dans `main` le 2026-12-04. Restent vrais à 720 px, dans des cas extrêmes : (1) avec une barre de défilement classique, la page défile aussi de 15 px sur le côté ; (2) dans un chemin de 8 dossiers, les noms des niveaux 6 à 8 sont réduits à une ou deux lettres dans la colonne du carnet. Ils sont dans « Écarts » de `tasks.md`.
- [x] Depuis un autre ordinateur du réseau local : l'adresse du serveur ne répond pas.
  - Vu : le serveur n'écoute que `127.0.0.1:4410` (`lsof`) ; une connexion à l'adresse du réseau local de la machine (192.168.1.201:4410) est refusée (code curl 000). Aucun second ordinateur n'a été utilisé.
- [x] Depuis une page d'un autre site ouverte dans le navigateur : une demande de création vers le serveur local est refusée (console du navigateur), rien n'apparaît dans le carnet.
  - Vu depuis une page servie sur un autre port : requête JSON bloquée par le navigateur (CORS, « Failed to fetch »), requête simple en texte brut reçue puis refusée (403 dans la console), lecture depuis un autre nom de machine bloquée ; aucune note créée dans le carnet.
