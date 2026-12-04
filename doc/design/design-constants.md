# Constantes de design

Thème foncé seul (décision humaine du 2026-12-04). Seul endroit du code qui écrit ces valeurs : `src/web/styles.css`, en propriétés CSS personnalisées. Aucun style n'est écrit dans un élément (politique de sécurité du contenu `style-src 'self'`). Contrastes calculés avec la formule de luminance relative WCAG 2, arrondis au centième ; seuils 4,5:1 pour le texte, 3:1 pour les contours et éléments non textuels.

## Couleurs (tokens sémantiques)

- `--surface` `#1b1e23` : fond de la zone Nouvelle note et de la zone de texte ; texte posé sur `--accent` et `--accent-survol`.
- `--surface-secondaire` `#14161a` : fond de la zone Carnet ; fond du bouton désactivé.
- `--surface-selection` `#263345` : fond de la ligne du dossier choisi.
- `--texte` `#e6e8eb` : 13,61:1 sur `--surface`, 14,75:1 sur `--surface-secondaire`, 10,42:1 sur `--surface-selection`, 12,27:1 sur `--danger-fond`, 11,09:1 sur `--succes-fond`.
- `--texte-secondaire` `#a3aab4` : aide, nom de fichier, ligne illisible, bouton désactivé ; 7,14:1 sur `--surface`, 7,73:1 sur `--surface-secondaire`, 5,46:1 sur `--surface-selection`.
- `--bordure-champ` `#79818c` : contour de la zone de texte et du bouton secondaire ; 4,24:1 sur `--surface`, 4,60:1 sur `--surface-secondaire`.
- `--bordure-separation` `#343a42` : séparations décoratives seulement (1,46:1 sur `--surface`, 1,58:1 sur `--surface-secondaire`), jamais seule pour identifier un contrôle.
- `--accent` `#78b0e8` : fond du bouton principal (texte `--surface` dessus 7,30:1), anneau de focus (7,30:1 sur `--surface`, 7,91:1 sur `--surface-secondaire`, 5,59:1 sur `--surface-selection`), trait de la ligne choisie.
- `--accent-survol` `#9cc6f0` : bouton principal survolé ou pressé ; texte `--surface` dessus 9,35:1.
- `--danger` `#f28b82` : texte, icône et contour d'erreur ; 7,00:1 sur `--surface`, 6,30:1 sur `--danger-fond`.
- `--danger-fond` `#3a1f1e` : fond du message d'erreur.
- `--succes` `#6fcf8e` : texte et icône de succès ; 8,75:1 sur `--surface`, 7,12:1 sur `--succes-fond`.
- `--succes-fond` `#1a3324` : fond du message de succès.

## Typographie

- Interface : `--police-interface` (police du système). Zone de texte des notes : `--police-note` (chasse fixe du système) ; la note est un fichier Markdown brut. Aucune police téléchargée.
- Tailles en `rem` : `--texte-petit` 13 px, `--texte-courant` 15 px, `--titre-zone` 17 px gras. Interligne 1,5 ; 1,6 dans la zone de texte.

## Espacements, tailles, formes

- Échelle : `--espace-1` à `--espace-6` = 4, 8, 12, 16, 24, 32 px.
- Hauteur des contrôles et des lignes de l'arborescence : `--hauteur-controle` 32 px. Retrait par niveau : `--retrait-niveau` 16 px, plafonné à 8 niveaux (classes `level-0` à `level-8`). Hauteur réservée d'un message : `--hauteur-message` 40 px.
- Rayon : `--rayon` 6 px. Anneau de focus : `--focus` (2 px `--accent`), décalé de `--decalage-focus` 2 px, jamais retiré.
- Pictogrammes : 16 × 16 px, SVG construits par la page, toujours accompagnés d'un texte ou d'un nom accessible.

## Largeurs supportées

- Minimale 720 px, normale 1280 px, maximale 2560 px ; hauteur minimale 480 px. Pas d'empilement vertical sous 720 px.
- Zone Carnet : 25 % de la largeur, entre 240 et 360 px (280 px à 1120 px de large), défile seule. Zone Nouvelle note : le reste ; la zone de texte prend toute la hauteur et jusqu'à 80 caractères de large, centrée au-delà.
