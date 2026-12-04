# Catalogue des composants

Tous les composants sont dans `src/web/view.ts` (construction du DOM : `createElement`, `createElementNS` pour les pictogrammes, `textContent` seulement), stylés dans `src/web/styles.css` avec les constantes de `doc/design/design-constants.md`. Tous les textes sont dans `src/web/messages.ts`, en modèles à variables.

## Patron « liste et détail » — écran de référence « Carnet »

Liste à gauche (arborescence du carnet), contenu à droite (création d'une note ; plus tard, ouverture et modification). La zone Carnet choisit où ; la zone de droite dit quoi. Tout sur une seule page, aucune fenêtre. Le dossier choisi et le texte saisi survivent à tout échec, à toute réponse lente et à la relecture de l'arborescence. Une seule action principale à l'écran.

## Panneau

Cadre d'une zone : titre de zone (`panel-title`) puis contenu. Deux panneaux : Carnet (`panel-notebook`), Nouvelle note (`panel-note`).

## Arborescence du carnet

- Rôles `tree` et `treeitem` ; nom accessible « Dossiers et notes du carnet » ; niveau par `aria-level` ; un seul arrêt de tabulation (la ligne active).
- Trois sortes de lignes : dossier (pictogramme, triangle, nom), note (pictogramme, titre ; non activable), illisible (grisée `--texte-secondaire`, pictogramme d'avertissement, nom du fichier ou du dossier, mention « illisible » écrite ; jamais choisie comme dossier de la note).
- Dossier choisi : fond `--surface-selection`, trait `--accent` de 3 px à gauche, `aria-selected` : trois indices, pas la couleur seule. Note créée pendant la session : mention « nouvelle ».
- Dossiers repliés par défaut (lignes construites au premier dépliement) ; « Carnet » déplié ; le chemin vers le dossier choisi est déplié.
- Clavier (modèle WAI-ARIA) : flèches haut et bas, droite (déplier puis premier enfant), gauche (replier puis parent), Début, Fin, Entrée ou Espace (choisir).
- États : chargement (zone marquée occupée, « Chargement du carnet… »), vide (message d'information), erreur (message et bouton « Réessayer de lire le carnet »), rempli. Titre long : 2 lignes puis points de suspension, titre entier dans l'info-bulle et le nom accessible.
- Ordre : une seule fonction de tri, `src/web/tree-order.ts` (collation française, chiffres dans l'ordre naturel).

## Zone de texte de note

Nom accessible « Texte de la note », décrite par l'en-tête et l'aide ; police à chasse fixe ; contour `--bordure-champ` ; aucune transformation du texte (saisie automatique et majuscule automatique coupées). États : vide, rempli, envoi en cours (lecture seule, texte visible), erreur (modifiable, `aria-invalid`, contour `--danger` en plus du message), après succès (lecture seule). Tab quitte la zone.

## Bouton

- Principal (`button-primary`, `--accent`, texte `--surface`) : « Enregistrer la note ». Survol et pressé : `--accent-survol`. Envoi en cours : « Enregistrement… » avec indicateur animé, largeur inchangée, désactivé. Désactivé aussi après un succès et tant que le carnet n'est pas lu.
- Secondaire (`button-secondary`, bordure `--bordure-champ`) : « Nouvelle note » (après un succès seulement) et « Réessayer de lire le carnet ».
- Raccourci : Cmd + Entrée (macOS) ou Ctrl + Entrée, dans la zone de texte, même commande que le bouton ; rappelé dans l'info-bulle.

## Message d'état

Hauteur réservée de 40 px. Trois variantes, toujours pictogramme + texte (mention cachée « Information », « Succès » ou « Erreur » pour les lecteurs d'écran) : information (`--texte-secondaire`), succès (`--succes` sur `--succes-fond`), erreur (`--danger` sur `--danger-fond`). Information et succès dans une région `status` ; erreur dans une région `alert`. Textes d'erreur par code du serveur : voir `src/web/messages.ts`.
