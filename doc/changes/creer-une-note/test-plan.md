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
- [ ] Parcours réel : lancer l'application sur un carnet de test, choisir « Travail », écrire une note de plusieurs lignes, l'enregistrer ; la note apparaît sous son titre dans « Travail ».
- [ ] La note créée s'ouvre dans un autre éditeur de texte (TextEdit, VS Code) avec exactement le texte saisi, accents et emoji compris.
- [ ] La note créée est visible dans le Finder, dans le bon dossier, sous un nom de fichier lisible ; aucun fichier temporaire ne reste à côté.
- [ ] Carnet vide : le message affiché dit clairement comment créer la première note.
- [ ] Échec d'enregistrement (dossier protégé en écriture depuis le Finder) : le message « La note n'a pas pu être enregistrée » est lisible, le texte saisi reste à l'écran et peut être enregistré de nouveau après correction.
- [ ] Dossier supprimé depuis le Finder pendant que l'application est ouverte : le message « Ce dossier n'existe plus » s'affiche, et le dossier n'est pas recréé.
- [ ] Enregistrement lent (serveur ralenti) : l'état « en cours » est visible, un second clic ne crée pas de seconde note.
- [ ] Après un enregistrement réussi : où se trouvent le texte, le curseur et le focus ; le geste suivant naturel (écrire une autre note) est possible sans souris.
- [ ] Clavier seul : choisir un dossier, écrire et enregistrer une note sans souris ; l'ordre de passage du focus est logique.
- [ ] Lecteur d'écran (VoiceOver) : les dossiers, les notes, la zone de texte, le bouton d'enregistrement et les messages d'erreur sont annoncés.
- [ ] Rendu aux largeurs supportées : arborescence profonde et titres longs (300 caractères) ne cassent pas la mise en page.
- [ ] Depuis un autre ordinateur du réseau local : l'adresse du serveur ne répond pas.
- [ ] Depuis une page d'un autre site ouverte dans le navigateur : une demande de création vers le serveur local est refusée (console du navigateur), rien n'apparaît dans le carnet.
