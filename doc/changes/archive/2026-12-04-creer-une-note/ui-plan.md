# Plan d'interface — creer-une-note

Premier écran du projet : il n'existe ni constantes de design, ni composants, ni patron. Ce plan propose les fondations minimales dont cet écran a besoin, et rien de plus (aucune galerie pour plus tard). Les décisions humaines (palette, navigation, nouveau patron, geste, raccourci, comportements absents de la spécification) ont été prises le 2026-12-04 : chacune est marquée « Validé le 2026-12-04 ». Ce qui reste ouvert est marqué « ⚠ À valider ».

## Écrans et composants touchés
- Écran unique : **Carnet** (page servie à `GET /`). Deux zones côte à côte :
  - zone **Carnet** à gauche : l'arborescence des dossiers et des notes, et le choix du dossier où créer la note ;
  - zone **Nouvelle note** à droite : le dossier choisi, la zone de texte, le bouton d'enregistrement, le message d'état.
- Composants créés (tous nouveaux, voir « Patrons et composants réutilisés ») :
  - Arborescence du carnet, avec trois sortes de lignes : dossier, note, note illisible ;
  - Zone de texte de note ;
  - Bouton, deux variantes : principal et secondaire ;
  - Message d'état, trois variantes : information, succès, erreur ;
  - Panneau (cadre d'une zone, avec son en-tête).

## Patrons et composants réutilisés
Aucun composant ni patron n'existe : tout est créé ici, ce qui fait de cet écran l'écran de référence du projet.

- **Patron proposé : « liste et détail »**, liste à gauche (arborescence du carnet), contenu à droite (ici la création ; plus tard l'ouverture et la modification d'une note). C'est la convention habituelle des applications de notes et des gestionnaires de fichiers (loi de Jakob), sans reprendre l'apparence d'aucun produit existant. Validé le 2026-12-04 : patron et navigation de l'application.
  - Rôle des zones : la zone Carnet choisit **où** ; la zone de droite dit **quoi**. Le dossier choisi à gauche est rappelé en toutes lettres à droite.
  - Ordre des actions : une seule action principale à l'écran, « Enregistrer la note ».
  - Mode d'ouverture : tout sur une seule page, aucune fenêtre ni panneau qui s'ouvre.
  - Conservation du contexte : le dossier choisi et le texte saisi survivent à tout échec, à toute réponse lente et au rechargement de l'arborescence affichée.
  - États vide, chargement et erreur : décrits composant par composant ci-dessous.
- **Charte de direction visuelle** (validée le 2026-12-04, en thème foncé) : sobre et calme, le texte de l'utilisateur au premier plan ; densité moyenne (lignes de 32 px) pour voir beaucoup de dossiers sans fatigue ; une seule couleur d'accent, réservée à l'action principale, au focus et à la sélection ; aucun dégradé, aucune ombre portée forte, aucune illustration. Contre-exemples : couleur ou mise en page caractéristique d'un produit de notes connu ; couleur brute posée sur un bouton.
- **Emplacement proposé des fondations** (à reporter dans la section « Interface » du `CLAUDE.md` du projet une fois validées) :
  - `doc/design/design-constants.md` : tokens ci-dessous, valeurs exactes et contrastes mesurés ;
  - `doc/design/components.md` : catalogue des composants (contrat de chacun) et patron « liste et détail » avec son écran de référence ;
  - dans le code : propriétés CSS personnalisées dans `src/web/styles.css` (seul endroit où une valeur de couleur, de taille ou d'espacement est écrite), textes dans `src/web/messages.ts`.

### Fondations proposées

#### Couleurs (tokens sémantiques) — validées le 2026-12-04 : thème foncé
Décision humaine du 2026-12-04 : **thème foncé** seul, à la place du thème clair proposé au premier passage ; mêmes rôles de couleurs. Pas de thème clair dans ce changement. Chaque contraste est calculé avec la formule de luminance relative WCAG 2 (composantes sRGB linéarisées, L = 0,2126 R + 0,7152 G + 0,0722 B, rapport (L1 + 0,05) / (L2 + 0,05)), arrondi au centième. Seuils : 4,5:1 pour le texte, 3:1 pour les contours et éléments non textuels.

- `surface` : `#1b1e23` — fond de la zone Nouvelle note et de la zone de texte ; couleur du texte posé sur `accent` et `accent-survol`.
- `surface-secondaire` : `#14161a` — fond de la zone Carnet ; fond du bouton désactivé.
- `surface-selection` : `#263345` — fond de la ligne du dossier choisi.
- `texte` : `#e6e8eb` — 13,61:1 sur `surface`, 14,75:1 sur `surface-secondaire`, 10,42:1 sur `surface-selection`, 12,27:1 sur `danger-fond`, 11,09:1 sur `succes-fond`.
- `texte-secondaire` : `#a3aab4` — texte d'aide, nom de fichier, ligne illisible grisée, bouton désactivé : 7,14:1 sur `surface`, 7,73:1 sur `surface-secondaire`, 5,46:1 sur `surface-selection`.
- `bordure-champ` : `#79818c` — contour de la zone de texte et du bouton secondaire : 4,24:1 sur `surface`, 4,60:1 sur `surface-secondaire` (au moins 3:1 exigé pour un composant).
- `bordure-separation` : `#343a42` — séparations décoratives seulement (1,46:1 sur `surface`, 1,58:1 sur `surface-secondaire`), jamais seule pour identifier un contrôle.
- `accent` : `#78b0e8` — fond du bouton principal (texte `surface` dessus : 7,30:1) ; anneau de focus : 7,30:1 sur `surface`, 7,91:1 sur `surface-secondaire`, 5,59:1 sur `surface-selection` ; trait de la ligne choisie : 5,59:1 sur `surface-selection`.
- `accent-survol` : `#9cc6f0` — fond du bouton principal survolé ou pressé (en thème foncé, l'accent s'éclaircit au lieu de s'assombrir) : texte `surface` dessus 9,35:1 ; 9,35:1 sur `surface`, 10,13:1 sur `surface-secondaire`.
- `danger` : `#f28b82` — texte, icône et contour d'erreur : 7,00:1 sur `surface`, 6,30:1 sur `danger-fond`.
- `danger-fond` : `#3a1f1e` — fond du message d'erreur.
- `succes` : `#6fcf8e` — texte et icône de succès : 8,75:1 sur `surface`, 7,12:1 sur `succes-fond`.
- `succes-fond` : `#1a3324` — fond du message de succès.

#### Typographie
- Police de l'interface : police du système (`system-ui` puis polices sans empattement par défaut). Aucune police téléchargée (la page n'a droit qu'à ses propres fichiers).
- Police de la zone de texte : police à chasse fixe du système (`ui-monospace` puis `monospace`). Raison : la note est un fichier Markdown brut, écrit tel quel ; tabulations, espaces de fin de ligne et marques Markdown restent visibles et alignés. Validé le 2026-12-04.
- Tailles : `texte-petit` 13 px (nom de fichier, aide), `texte-courant` 15 px (interface et zone de texte), `titre-zone` 17 px gras (en-têtes de zone). Interligne 1,5 ; 1,6 dans la zone de texte.
- Tailles en `rem` pour suivre le réglage de taille du navigateur.

#### Espacements, tailles et formes
- Échelle d'espacement : 4, 8, 12, 16, 24, 32 px (`espace-1` à `espace-6`).
- Hauteur des contrôles : 32 px (lignes de l'arborescence, boutons) ; au-dessus des 24 × 24 px exigés. Écran tactile hors cible pour l'instant (application de bureau locale).
- Rayon des coins : 6 px (boutons, zone de texte, messages).
- Anneau de focus : 2 px `accent`, décalé de 2 px, sur tout élément atteignable au clavier ; jamais retiré.
- Pictogrammes : 16 × 16 px, taille toujours explicite, dessinés en SVG dans la page (aucune ressource externe), toujours accompagnés d'un texte ou d'un nom accessible.

#### Largeurs supportées
- Minimale : 720 px. Normale : 1280 px. Maximale : 2560 px. Hauteur minimale : 480 px.
- Zone Carnet : 280 px de large, entre 240 et 360 px (25 % de la largeur), défile seule en hauteur.
- Zone Nouvelle note : tout le reste. La zone de texte prend toute la hauteur disponible et toute la largeur jusqu'à 80 caractères de police à chasse fixe, centrée au-delà (longueur de ligne lisible sur un grand écran).
- À 720 px : 240 px pour le Carnet, 480 px pour la note ; aucun contrôle recouvert. Pas d'empilement vertical sous 720 px : largeur non supportée pour l'instant. Validé le 2026-12-04 : largeur minimale de 720 px.
- Aucune position absolue ; aucun seuil de largeur propre à un composant.

## Pour chaque composant

### Zone Carnet — arborescence du carnet
- Contenu attendu : une liste longue et profonde. Volumes visés : 10 000 notes, 500 dossiers. Typiquement 5 à 50 dossiers sur 2 à 4 niveaux. Titres d'une ligne de 10 à 40 caractères, jusqu'à 300 caractères ; emoji et lettres accentuées.
- Ordre : la ligne **Carnet** (racine) en tête, puis dans chaque dossier ses dossiers puis ses notes, chacun dans l'ordre alphabétique français, chiffres dans l'ordre naturel (« Note 2 » avant « Note 10 »). Ordre fourni par le serveur ; la page ne trie pas.
- Taille et place :
  - en-tête de zone « Carnet » (`titre-zone`), puis l'arborescence qui défile seule ; l'en-tête reste visible ;
  - ligne de 32 px de haut au moins ; retrait de 16 px par niveau, plafonné à 8 niveaux (au-delà, le retrait n'augmente plus, pour qu'un titre profond garde de la place) ;
  - titre long : retour à la ligne sur 2 lignes au plus, puis points de suspension ; le titre entier reste dans le nom accessible et dans l'info-bulle ;
  - ligne de dossier : pictogramme dossier, triangle d'ouverture, nom du dossier ;
  - ligne de note : pictogramme note, titre ; non activable dans ce changement (ouvrir une note est hors périmètre), donc sans effet de survol ni curseur de lien ;
  - ligne de note illisible : grisée (`texte-secondaire`), pictogramme d'avertissement, nom de fichier, mention « illisible » écrite (jamais la couleur seule). Validé le 2026-12-04 ;
  - ligne de dossier illisible : même présentation, grisée (`texte-secondaire`), pictogramme d'avertissement, nom du dossier sur le disque, mention « illisible » écrite ; sans triangle d'ouverture (le dossier est affiché vide). Validé le 2026-12-04 pour la présentation. Proposition : un dossier illisible ne peut pas être choisi comme dossier de la note (clic, Entrée et Espace sans effet ; ligne parcourue aux flèches). ⚠ À valider : comportement absent de la spécification.
- Choix du dossier : un clic sur une ligne de dossier ou sur « Carnet » le choisit comme dossier de la prochaine note. Le dossier choisi a le fond `surface-selection`, un trait `accent` de 3 px à gauche et l'état « sélectionné » annoncé : trois indices, pas la couleur seule. À l'ouverture : « Carnet » (racine) est choisi.
- Ouverture et fermeture des dossiers : chaque dossier se replie et se déplie. À l'ouverture de la page, « Carnet » est déplié, ses dossiers repliés ; le chemin vers le dossier choisi est toujours déplié. Raison : 500 dossiers et 10 000 notes dépliés font une liste illisible. Validé le 2026-12-04.
- États :
  - chargement : hauteur réservée à toute la zone ; texte « Chargement du carnet… » ; zone marquée occupée pour les lecteurs d'écran ; l'arrivée de l'arborescence ne déplace pas la zone Nouvelle note ;
  - vide (carnet sans dossier ni note) : seule la ligne « Carnet », choisie, et sous elle le message d'information « Votre carnet est vide. Écrivez votre première note à droite, puis enregistrez-la. » (`notes.afficher-carnet.carnet-vide`) ;
  - rempli : arborescence décrite ci-dessus ;
  - erreur (carnet illisible ou disparu, réponse `read-failed`, ou serveur injoignable) : message d'erreur « Le carnet n'a pas pu être lu. » et bouton secondaire « Réessayer de lire le carnet », qui relance la lecture ; la zone Nouvelle note reste utilisable seulement pour écrire, le bouton d'enregistrement est désactivé tant qu'aucun dossier n'est connu ;
  - désactivé : jamais ; pendant un enregistrement, on peut encore parcourir et choisir un autre dossier (le choix vaut pour la note suivante, voir « Actions asynchrones »).
- Après un enregistrement réussi : la note renvoyée par le serveur est insérée à sa place dans son dossier, une seule fois ; le dossier est déplié si besoin ; la ligne de la note porte pendant la session la mention « nouvelle » (texte, pas seulement couleur). La page n'insère que ce que le serveur a renvoyé (dossier, nom de fichier, titre), jamais un titre calculé par elle.
- Clavier et accessibilité :
  - arborescence au sens WAI-ARIA (`tree`, `treeitem`, `group`), nom accessible « Dossiers et notes du carnet » ; un seul arrêt de tabulation (la ligne active) ;
  - flèches haut et bas : ligne précédente et suivante ; droite : déplier, puis premier enfant ; gauche : replier, puis parent ; Début et Fin : première et dernière ligne ; Entrée ou Espace sur un dossier : le choisir. Ces touches suivent le modèle d'arborescence WAI-ARIA, ce ne sont pas des raccourcis propres à l'application ; validé le 2026-12-04 ;
  - les lignes de note et de dossier illisible sont parcourues aux flèches (lecture par lecteur d'écran) mais ne se choisissent pas ;
  - nom accessible de chaque ligne : « Dossier Travail », « Note Courses », « Note illisible ancien.md », « Dossier illisible Archives » ; état déplié et état sélectionné annoncés ; niveau et position annoncés par la structure.
- Textes : « Carnet », « Chargement du carnet… », « Votre carnet est vide. Écrivez votre première note à droite, puis enregistrez-la. », « Le carnet n'a pas pu être lu. », « Réessayer de lire le carnet », « illisible », « nouvelle », « Dossiers et notes du carnet », préfixes « Dossier », « Note », « Note illisible », « Dossier illisible » dans des modèles à variable (jamais par concaténation). Tous dans `src/web/messages.ts`. Mise en page vérifiée avec des textes allongés de 30 % et des titres de 300 caractères.

### Zone Nouvelle note — en-tête
- Contenu attendu : une ligne, « Nouvelle note dans : Travail » ; le chemin complet si le dossier est profond (« Travail › Projets ») ; « Carnet » pour la racine.
- Taille et place : en haut de la zone, `titre-zone` pour « Nouvelle note », chemin en `texte-courant` ; sur une ligne, retour à la ligne si le chemin est long, jamais coupé.
- États : rempli seulement ; pendant le chargement du carnet, « Nouvelle note dans : Carnet ».
- Clavier et accessibilité : texte simple, relié à la zone de texte comme description, pour que le lecteur d'écran annonce le dossier en entrant dans la zone.
- Textes : modèle « Nouvelle note dans : {dossier} » dans le catalogue ; séparateur de chemin dans le catalogue.

### Zone de texte de note
- Contenu attendu : le texte entier d'une note Markdown, la première ligne servant de titre. Typiquement 5 à 50 lignes, quelques paragraphes et listes ; jusqu'à 10 Mio (au-delà, refus avec le message « La note est trop longue »).
- Taille et place : toute la hauteur disponible de la zone, sous l'en-tête et au-dessus de la barre d'actions ; à 480 px de hauteur de fenêtre, au moins 12 lignes visibles ; à 900 px, environ 30 lignes. Largeur jusqu'à 80 caractères. Défilement propre au-delà. Pas de redimensionnement manuel (la zone a déjà toute la place). Contour `bordure-champ`, fond `surface`, police à chasse fixe.
- Texte d'aide permanent sous l'en-tête, en `texte-secondaire` : « La première ligne devient le titre de la note. » (et pas un texte fantôme dans la zone, qui disparaît dès la saisie).
- États :
  - vide : zone vide, curseur dedans à l'ouverture de la page ; le bouton d'enregistrement reste actif. Décision du 2026-12-04 : une note vide n'est pas créée ; « Enregistrer la note » sur une zone vide affiche l'erreur « La note est vide », la zone garde le focus ;
  - rempli : saisie libre ; aucune transformation du texte (ni correction, ni majuscule automatique, ni guillemets typographiques) : correcteur orthographique du navigateur laissé actif, saisie automatique et majuscule automatique coupées ;
  - chargement (enregistrement en cours) : texte visible, en lecture seule, fond inchangé ; le texte envoyé est exactement celui qui reste à l'écran ;
  - erreur : texte intact et de nouveau modifiable ; zone reliée au message d'erreur (annoncé avec elle) ; contour `danger` en plus du message, jamais à la place ;
  - après succès : texte enregistré laissé à l'écran en lecture seule, avec le message de succès (`notes.creer-note.apres-enregistrement` : le texte n'est pas perdu de l'écran). Raison : le laisser modifiable inviterait à un second enregistrement qui créerait une deuxième note (la modification d'une note est hors périmètre). Validé le 2026-12-04 ;
  - désactivé : jamais, hors lecture seule ci-dessus.
- Clavier et accessibilité :
  - nom accessible « Texte de la note » ; description : l'en-tête (dossier) et le texte d'aide ;
  - Tab quitte la zone (pas de piège au clavier) : on ne saisit pas de tabulation au clavier dans ce changement ; une tabulation collée est gardée telle quelle. Validé le 2026-12-04.
- Textes : « Texte de la note », « La première ligne devient le titre de la note. »

### Barre d'actions et boutons
- Contenu attendu : un bouton principal, et après un succès un bouton secondaire ; libellés de 1 à 3 mots.
- Taille et place : sous la zone de texte, alignée à droite de la colonne de texte ; boutons de 32 px de haut, largeur selon le libellé, au moins 96 px ; espacement `espace-2` entre deux boutons. Le bouton principal est le plus proche du bord de la zone de texte (loi de Fitts : action fréquente près du contenu).
- Bouton principal « Enregistrer la note » (`accent`, texte `surface`). États :
  - normal : actif dès que le carnet est lu ;
  - survol, pressé : fond `accent-survol` (texte `surface` dessus : 9,35:1) ;
  - focus : anneau de focus ;
  - chargement : libellé « Enregistrement… » et indicateur animé de 16 px à gauche du libellé, largeur du bouton inchangée (calculée sur le plus long des deux libellés) ; bouton désactivé (le refus d'un second envoi est dans l'état de la page, le bouton n'en est que le reflet) ;
  - désactivé : pendant l'enregistrement, après un succès (jusqu'à « Nouvelle note »), tant que le carnet n'est pas lu ; désactivé reste visible et lisible (`texte-secondaire` sur `surface-secondaire`) ;
  - erreur : redevient actif ; un nouvel essai renvoie le texte resté à l'écran (`notes.ecrire-completement.nouvel-essai`).
- Bouton secondaire « Nouvelle note » (bordure `bordure-champ`, texte `texte`) : n'apparaît qu'après un succès. Il vide la zone de texte, la rend modifiable, efface le message et met le curseur dans la zone. Le dossier choisi reste celui de la zone Carnet. Après un succès, le focus va sur ce bouton : Entrée ou Espace enchaîne une autre note sans souris (vérification manuelle « geste suivant naturel »).
- Clavier et accessibilité : ordre de tabulation zone de texte → « Enregistrer la note » → « Nouvelle note » ; noms accessibles uniques à l'écran.
- Raccourci proposé : **Ctrl + Entrée** (Cmd + Entrée sur macOS) pour « Enregistrer la note », actif seulement quand le focus est dans la zone de texte. Pourquoi celui-là : pas pris par le navigateur ni par le système sur macOS, Windows et Linux, contrairement à Ctrl/Cmd + S (enregistrer la page) ; touche Entrée identique en AZERTY et en QWERTY ; une seule commande « enregistrer la note » appelée par le bouton et par le raccourci, donc un seul envoi même par deux chemins. Validé le 2026-12-04 : Cmd + Entrée sur macOS, Ctrl + Entrée ailleurs. Le raccourci est rappelé dans l'info-bulle du bouton.
- Textes : « Enregistrer la note », « Enregistrement… », « Nouvelle note », rappel du raccourci (adapté à la plateforme, dans le catalogue). Largeur vérifiée avec +30 %.

### Message d'état
- Contenu attendu : une ou deux lignes.
- Taille et place : entre la zone de texte et la barre d'actions, pleine largeur de la colonne de texte ; **hauteur réservée** d'une ligne de message (40 px) même vide, pour que son apparition ne déplace pas les boutons ; s'étend à deux lignes si besoin.
- Variantes, toujours pictogramme + texte (jamais la couleur seule) :
  - information (`texte-secondaire`) : « Enregistrement dans Travail… » pendant l'envoi ;
  - succès (`succes` sur `succes-fond`) : « Note « Réunion » enregistrée dans Travail sous le nom de fichier Réunion 2.md. » Le nom de fichier affiché est celui renvoyé par le serveur ; il montre à l'utilisateur qu'un autre nom a été choisi pour éviter un doublon ;
  - erreur (`danger` sur `danger-fond`) : texte selon le code renvoyé.
- Textes d'erreur, un par code du contrat :
  - `folder-missing` : « Ce dossier n'existe plus » (texte exact de la spécification), suivi de « Choisissez un autre dossier dans le carnet. » ; l'arborescence n'est pas relue automatiquement (validé le 2026-12-04) ;
  - `write-failed`, délai de 30 s dépassé, serveur injoignable : « La note n'a pas pu être enregistrée » (texte exact de la spécification) ;
  - `too-large` (texte au-delà de 10 Mio) : « La note est trop longue » (décidé le 2026-12-04) ;
  - `outside-notebook`, `invalid-request`, `forbidden`, `unsupported-media-type` : ne se produisent pas depuis cette page en usage normal ; « La note n'a pas pu être enregistrée ».
  - `empty-note` (zone de texte vide, création refusée) : « La note est vide » (décidé le 2026-12-04).
- États : vide (hauteur réservée, rien d'annoncé), information, succès, erreur. Pas de chargement ni de désactivé.
- Clavier et accessibilité : information et succès dans une région annoncée poliment ; erreur annoncée immédiatement (alerte). Le focus reste dans la zone de texte après une erreur, pour corriger et réessayer sans détour.
- Textes : modèles à variables dans le catalogue (« Note « {titre} » enregistrée dans {dossier} sous le nom de fichier {nomDeFichier}. »), jamais assemblés par concaténation.

## Actions asynchrones

### Lire le carnet (ouverture de la page)
- Double déclenchement : « Réessayer de lire le carnet » est désactivé pendant la lecture.
- Chargement : hauteur réservée, texte de chargement, bouton d'enregistrement désactivé.
- Réponse tardive : une lecture remplacée par une plus récente est ignorée (numéro de lecture).
- Fermeture de la page pendant la lecture : sans effet, rien n'est écrit.

### Enregistrer la note
- Double clic, ou clic puis raccourci : un seul envoi (état `saving` de la page), bouton désactivé en reflet (`notes.creer-note.double-envoi`).
- Chargement : bouton « Enregistrement… », message « Enregistrement dans {dossier}… », texte en lecture seule mais visible (`notes.creer-note.reponse-lente`).
- Changement de sélection pendant l'envoi : permis ; la note part dans le dossier choisi **au moment de l'envoi**, rappelé dans le message ; le nouveau choix vaut pour la note suivante ; l'en-tête de la zone de droite garde le dossier de l'envoi jusqu'à la réponse.
- Réponse tardive : une réponse qui ne correspond pas à l'envoi en cours ne change rien ; après 30 s, état erreur « La note n'a pas pu être enregistrée » ; une réponse qui arrive ensuite est ignorée, la note peut alors exister sur le disque (limite connue du plan technique, réponse perdue).
- Fermeture de la page pendant l'envoi : l'écriture commencée va à son terme côté serveur.
- Avertissement avant fermeture : si du texte non enregistré est à l'écran (zone non vide, pas encore enregistrée, ou envoi en cours), la page demande l'avertissement standard du navigateur avant de se fermer ou de se recharger ; aucun avertissement quand la zone est vide ou après un succès. Validé le 2026-12-04.

## Règles appliquées
- Lois UI : hiérarchie typographique (titre de zone, texte, aide) ; proximité (dossier choisi, zone de texte et bouton groupés dans la même colonne) ; espace blanc (échelle d'espacement unique) ; contraste (une seule action principale, en `accent`) ; Fitts (cibles de 32 px, bouton près du texte) ; Hick (deux actions au plus dans la zone de droite) ; Jakob (liste et détail, arborescence à gauche) ; consistance (un composant, un comportement : un seul bouton principal, un seul composant de message).
- Architecture de l'interface : quatre niveaux créés au minimum (fondations, cinq composants, un patron et son écran de référence) ; tokens sémantiques seulement ; zone de chargement et message à hauteur réservée ; WCAG 2.2 AA (noms accessibles uniques, focus visible, ordre de tabulation logique, cibles ≥ 24 × 24 px, contrastes mesurés ≥ 4,5:1 pour le texte et ≥ 3:1 pour le contour de la zone de texte, information jamais portée par la couleur seule) ; textes dans `src/web/messages.ts`, aucune concaténation ; une action « enregistrer la note » appelée par le bouton et par le raccourci ; l'interface affiche ce que le serveur renvoie et ne calcule ni titre, ni nom de fichier, ni ordre de tri.
- Constantes : toutes celles de « Fondations proposées », en propriétés CSS personnalisées.

## Décisions humaines du 2026-12-04
- Palette en **thème foncé** (au lieu du thème clair proposé), mêmes rôles de couleurs ; charte visuelle validée.
- Police du système pour l'interface, police à chasse fixe pour le texte des notes.
- Patron « liste et détail » et navigation : arborescence à gauche, dossiers repliés par défaut, flèches du clavier dans l'arborescence, largeur minimale de 720 px sans empilement.
- Raccourci Cmd + Entrée (macOS) ou Ctrl + Entrée pour enregistrer.
- Tab quitte la zone de texte.
- Après un enregistrement réussi : texte gardé en lecture seule, bouton « Nouvelle note » qui vide la zone et garde le dossier choisi.
- Note ou dossier illisible : ligne grisée, avec son nom de fichier et la mention « illisible ».
- Avertissement du navigateur à la fermeture si du texte n'est pas enregistré.
- Après « Ce dossier n'existe plus » : pas de relecture automatique de l'arborescence.
- Messages : « La note est vide » (création refusée), « La note est trop longue » (au-delà de 10 Mio).

## Points ouverts pour l'humain
- Dossier illisible : peut-il être choisi comme dossier de la note ? Proposition : non.
- Note vide : un texte fait seulement d'espaces ou de lignes vides est-il une note vide (refusée) ? La spécification ne parle que d'une zone « entièrement vide » ; ce plan ne refuse que la zone sans aucun caractère.
- Emplacement des fondations (`doc/design/`) à reporter dans le `CLAUDE.md` du projet.

## Notes de l'architecte (passe de cohérence)
- Ordre de l'arborescence : la page trie, avec une seule fonction (l'ordre décrit plus haut est inchangé). Raison : insérer la note créée « à sa place » exige ce tri ; le serveur ne garantit plus d'ordre. Remplace « Ordre fourni par le serveur ; la page ne trie pas » et, dans « Règles appliquées », la mention « ni ordre de tri ». Détail dans `technical-plan.md`, section « Contrôle de cohérence avec le plan d'interface ».
- Dossier illisible : le contrat le signale désormais (`unreadable`), mais ce plan n'a pas de ligne « dossier illisible ». À compléter par le designer, avec la décision humaine sur la présentation d'une note illisible.
