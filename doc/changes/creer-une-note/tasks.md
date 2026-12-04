# Tâches — creer-une-note

Les onze étapes du plan technique, dans l'ordre. Critères nouveaux (absents du découpage du plan technique), rattachés ici par le développeur : voir « Rattachements ».

## Tâches
- [x] Ontologie mise à jour (par la préparation, validée le 2026-12-04)
- [x] Spécification mise à jour (par la préparation, validée le 2026-12-04)
- [x] Étape 1 — Titre (`domain/title.ts`)
- [x] Étape 2 — Nom de fichier et égalité des noms (`domain/file-name.ts`)
- [x] Étape 3 — Choix d'un nom libre (`domain/choose-file-name.ts`)
- [x] Étape 4 — Chemin de dossier et texte de note (`domain/folder-path.ts`, `note-policy.ts`)
- [x] Étape 5 — Cas d'usage « créer une note »
- [x] Étape 6 — Cas d'usage « afficher le carnet »
- [x] Étape 7 — Stockage sur le disque
- [x] Étape « contrat partagé » — `src/contract/`, règles de dépendances, preuve du contrôle
- [x] Étape 8 — API HTTP locale
- [x] Étape 9 — Service de la page
- [ ] Étape 10 — Page, fondations de design (`doc/design/`), section « Interface » du `CLAUDE.md`
- [x] Étape 11 (code et tests ; essai réel à suivre) — Lancement (`npm start -- <carnet>`), essai sur l'application réelle
- [ ] Suite complète, couverture, mutation au-dessus des seuils

## Rattachements des critères absents du découpage du plan technique
- Étape 2 : `notes.nommer-fichier.titre-long-emoji`, `notes.nommer-fichier.titre-point-initial`, `notes.nommer-fichier.tous-caracteres-interdits`.
- Étape 4 : `notes.creer-note.fins-de-ligne`, `notes.creer-note.texte-que-des-espaces`, `notes.creer-note.taille-maximale`, `notes.creer-note.texte-trop-long` (partie métier).
- Étape 6 : `notes.afficher-carnet.elements-caches`, `notes.afficher-carnet.extension-casse` (cas d'usage et reconnaissance d'un fichier de note), `notes.afficher-carnet.dossier-illisible` (données).
- Étape 7 : `notes.afficher-carnet.elements-caches`, `notes.afficher-carnet.extension-casse`, `notes.afficher-carnet.dossier-illisible`, `notes.afficher-carnet.lien-symbolique-interieur`, `notes.refuser-hors-carnet.lien-symbolique-interieur`, `notes.ecrire-completement.disque-sans-creation-exclusive`, `notes.creer-note.fins-de-ligne`, `notes.creer-note.taille-maximale`.
- Étape 8 : `notes.creer-note.texte-trop-long`, `notes.creer-note.texte-vide`, `notes.creer-note.texte-que-des-espaces` (refus par l'API), `notes.refuser-hors-carnet.lien-symbolique-interieur` (par l'API).
- Étape 10 : `notes.afficher-carnet.dossier-illisible` (affichage), `notes.creer-note.texte-vide`, `notes.creer-note.texte-que-des-espaces`, `notes.creer-note.texte-trop-long` (messages, texte gardé), `notes.creer-note.nouvelle-note`, `notes.creer-note.raccourci-clavier`, `notes.creer-note.fermeture-texte-non-enregistre`.
- Étape 11 : `notes.afficher-carnet.carnet-introuvable`, `notes.afficher-carnet.carnet-choisi-au-lancement`.

## Bilan

À remplir en fin de travail.

## Rapport de cohérence
- Écarts trouvés : à remplir.
- Décisions à valider : à remplir.
