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
- [x] Étape 10 — Page, fondations de design (`doc/design/`), section « Interface » du `CLAUDE.md`
- [x] Étape 11 — Lancement (`npm start -- <carnet>`), essai sur l'application réelle (serveur, curl, Chrome piloté) — Lancement (`npm start -- <carnet>`), essai sur l'application réelle
- [x] Suite complète, couverture, mutation au-dessus des seuils

## Rattachements des critères absents du découpage du plan technique
- Étape 2 : `notes.nommer-fichier.titre-long-emoji`, `notes.nommer-fichier.titre-point-initial`, `notes.nommer-fichier.tous-caracteres-interdits`.
- Étape 4 : `notes.creer-note.fins-de-ligne`, `notes.creer-note.texte-que-des-espaces`, `notes.creer-note.taille-maximale`, `notes.creer-note.texte-trop-long` (partie métier).
- Étape 6 : `notes.afficher-carnet.elements-caches`, `notes.afficher-carnet.extension-casse` (cas d'usage et reconnaissance d'un fichier de note), `notes.afficher-carnet.dossier-illisible` (données).
- Étape 7 : `notes.afficher-carnet.elements-caches`, `notes.afficher-carnet.extension-casse`, `notes.afficher-carnet.dossier-illisible`, `notes.afficher-carnet.lien-symbolique-interieur`, `notes.refuser-hors-carnet.lien-symbolique-interieur`, `notes.ecrire-completement.disque-sans-creation-exclusive`, `notes.creer-note.fins-de-ligne`, `notes.creer-note.taille-maximale`.
- Étape 8 : `notes.creer-note.texte-trop-long`, `notes.creer-note.texte-vide`, `notes.creer-note.texte-que-des-espaces` (refus par l'API), `notes.refuser-hors-carnet.lien-symbolique-interieur` (par l'API).
- Étape 10 : `notes.afficher-carnet.dossier-illisible` (affichage), `notes.creer-note.texte-vide`, `notes.creer-note.texte-que-des-espaces`, `notes.creer-note.texte-trop-long` (messages, texte gardé), `notes.creer-note.nouvelle-note`, `notes.creer-note.raccourci-clavier`, `notes.creer-note.fermeture-texte-non-enregistre`.
- Étape 11 : `notes.afficher-carnet.carnet-introuvable`, `notes.afficher-carnet.carnet-choisi-au-lancement`.

## Bilan

Mesures réelles (fin de travail) :
- Tests : 256 passent, 1 ignoré avec son motif (`notes.eviter-doublon.equivalents-existants` sur le disque : ce disque macOS ne distingue pas les formes Unicode ; couvert par le test du cas d'usage). Les tests sensibles aux droits (`chmod`) sont ignorés seulement pour un administrateur, avec leur motif.
- Couverture : métier (domaine et cas d'usage) lignes 100 % (75/75), branches 100 % (53/53) ; reste du code lignes 98,43 % (563/572), branches 94,25 % (426/452) ; ensemble lignes 98,6 %, branches 94,85 %, fonctions 98,23 %. Seuils (90/90 métier, 80/80 reste) tenus.
- Mutation (`npm run mutation`, domaine et cas d'usage) : 100 % (192 tués, 12 délais, 0 survivant). Première passe : 93,43 % avec 14 survivants, tous traités : 4 tests ajoutés (marques précédées d'espaces ou au milieu de la ligne, limite d'octets du nom, points au milieu du titre, `ß` contre `ss`, lettre de lecteur au milieu d'un chemin) et 3 mutants équivalents supprimés en simplifiant le code (retour chariot déjà retiré par `trim`, second `trim` redondant, option de segmentation par défaut).
- Mutation hors du périmètre configuré (serveur, stockage, page) : non mesurée.
- Exceptions (directives natives) : aucune ajoutée.
- Dépendances : aucune ajoutée.

Essai sur l'application réelle (serveur lancé par `npm start` sur un carnet temporaire) :
- Requêtes HTTP réelles (curl) : lecture du carnet, création d'une note avec accents, emoji et tabulation (fichier relu octet par octet : UTF-8 sans marque, texte exact), seconde création du même titre (`Réunion du lundi 2.md`), chemin `../x` refusé, aucun fichier temporaire restant.
- Autre origine (`Origin` d'un autre site) : 403, autre nom de machine (`Host`) : 403, rien écrit. Depuis une vraie page d'un autre site (autre port, Chrome) : la requête JSON est bloquée par le navigateur ; une requête « simple » en texte brut atteint le serveur, qui la refuse ; rien n'est écrit dans le carnet.
- Navigateur : Google Chrome piloté par le protocole de débogage. Vus : arborescence, choix d'un dossier par clic, saisie, enregistrement par Cmd + Entrée (macOS), message de succès avec le nom de fichier réel, note insérée avec « nouvelle », texte en lecture seule, focus sur « Nouvelle note », puis Entrée au clavier : zone vidée, modifiable, focus dans la zone ; aucun attribut `style` dans la page ; aucune violation de la politique de sécurité du contenu. Le rendu visuel a été vu (capture), mais ni lecteur d'écran, ni largeurs de 720 et 2560 px, ni titres de 300 caractères, ni état « enregistrement lent » n'ont été vus dans un navigateur (cases du plan de test à cocher par l'humain).
- Non fait : essai dans un navigateur de l'échec d'enregistrement, du dossier supprimé, du carnet vide ; couverts seulement par les tests avec faux document.

| Exigence / critère / règle | État | Prouvé par |
|---|---|---|
| `notes.afficher-carnet.arborescence` | ✅ fait | application/show-notebook, infrastructure/file-system-note-store, server/http-server, web/api-client, web/page |
| `notes.afficher-carnet.carnet-introuvable` | ✅ fait | server/main |
| `notes.afficher-carnet.carnet-choisi-au-lancement` | ✅ fait | infrastructure/file-system-note-store, server/main, web/page |
| `notes.afficher-carnet.titre` | ✅ fait | domain/title |
| `notes.afficher-carnet.carnet-vide` | ✅ fait | application/show-notebook, infrastructure/file-system-note-store, web/notebook-state, web/page |
| `notes.afficher-carnet.autres-fichiers` | ✅ fait | infrastructure/file-system-note-store |
| `notes.afficher-carnet.titre-unicode` | ✅ fait | domain/title, infrastructure/file-system-note-store, web/page |
| `notes.afficher-carnet.fins-de-ligne-windows` | ✅ fait | domain/title, infrastructure/file-system-note-store |
| `notes.afficher-carnet.titre-marques-markdown` | ✅ fait | domain/title, infrastructure/file-system-note-store |
| `notes.afficher-carnet.note-vide` | ✅ fait | application/show-notebook, domain/title, infrastructure/file-system-note-store |
| `notes.afficher-carnet.note-illisible` | ✅ fait | application/show-notebook, infrastructure/file-system-note-store, web/page |
| `notes.afficher-carnet.dossier-illisible` | ✅ fait | application/show-notebook, infrastructure/file-system-note-store, web/page |
| `notes.afficher-carnet.elements-caches` | ✅ fait | infrastructure/file-system-note-store |
| `notes.afficher-carnet.extension-casse` | ✅ fait | infrastructure/file-system-note-store |
| `notes.afficher-carnet.lien-symbolique-exterieur` | ✅ fait | infrastructure/file-system-note-store |
| `notes.afficher-carnet.lien-symbolique-interieur` | ✅ fait | infrastructure/file-system-note-store |
| `notes.creer-note.dans-un-dossier` | ✅ fait | application/create-note, infrastructure/file-system-note-store, server/http-server, web/api-client |
| `notes.creer-note.a-la-racine` | ✅ fait | infrastructure/file-system-note-store |
| `notes.creer-note.dossier-disparu` | ✅ fait | application/create-note, infrastructure/file-system-note-store, server/http-server, web/messages, web/page |
| `notes.creer-note.sous-dossier` | ✅ fait | infrastructure/file-system-note-store |
| `notes.creer-note.texte-exact` | ✅ fait | domain/note-policy, infrastructure/file-system-note-store |
| `notes.creer-note.fins-de-ligne` | ✅ fait | domain/note-policy, infrastructure/file-system-note-store |
| `notes.creer-note.texte-vide` | ✅ fait | application/create-note, domain/note-policy, server/http-server, web/messages, web/page |
| `notes.creer-note.texte-que-des-espaces` | ✅ fait | domain/note-policy, server/http-server, web/page |
| `notes.creer-note.texte-tres-long` | ✅ fait | domain/note-policy, infrastructure/file-system-note-store |
| `notes.creer-note.taille-maximale` | ✅ fait | domain/note-policy, infrastructure/file-system-note-store |
| `notes.creer-note.texte-trop-long` | ✅ fait | application/create-note, domain/note-policy, server/http-server, web/messages, web/page |
| `notes.creer-note.double-envoi` | ✅ fait | web/notebook-state, web/page |
| `notes.creer-note.reponse-lente` | ✅ fait | web/api-client, web/notebook-state, web/page |
| `notes.creer-note.apres-enregistrement` | ✅ fait | web/notebook-state, web/page |
| `notes.creer-note.nouvelle-note` | ✅ fait | web/notebook-state, web/page |
| `notes.creer-note.raccourci-clavier` | ✅ fait | web/page |
| `notes.creer-note.fermeture-texte-non-enregistre` | ✅ fait | web/notebook-state, web/page |
| `notes.creer-note.demande-mal-formee` | ✅ fait | server/http-server |
| `notes.creer-note.dossier-devenu-fichier` | ✅ fait | infrastructure/file-system-note-store, server/http-server, web/messages, web/page |
| `notes.nommer-fichier.titre-simple` | ✅ fait | domain/file-name |
| `notes.nommer-fichier.caracteres-interdits` | ✅ fait | domain/file-name |
| `notes.nommer-fichier.tous-caracteres-interdits` | ✅ fait | domain/file-name |
| `notes.nommer-fichier.titre-vide` | ✅ fait | domain/file-name |
| `notes.nommer-fichier.marques-markdown` | ✅ fait | domain/file-name |
| `notes.nommer-fichier.espaces-en-trop` | ✅ fait | domain/file-name |
| `notes.nommer-fichier.titre-long` | ✅ fait | domain/file-name |
| `notes.nommer-fichier.titre-long-emoji` | ✅ fait | domain/file-name, infrastructure/file-system-note-store |
| `notes.nommer-fichier.titre-unicode` | ✅ fait | domain/file-name, infrastructure/file-system-note-store |
| `notes.nommer-fichier.que-des-caracteres-interdits` | ✅ fait | application/create-note, domain/file-name, infrastructure/file-system-note-store |
| `notes.nommer-fichier.titre-en-points` | ✅ fait | domain/file-name, infrastructure/file-system-note-store |
| `notes.nommer-fichier.titre-point-initial` | ✅ fait | domain/file-name, infrastructure/file-system-note-store |
| `notes.eviter-doublon.meme-titre` | ✅ fait | domain/choose-file-name, infrastructure/file-system-note-store, server/http-server |
| `notes.eviter-doublon.casse` | ✅ fait | domain/choose-file-name |
| `notes.eviter-doublon.simultane` | ✅ fait | application/create-note, server/http-server |
| `notes.eviter-doublon.forme-unicode` | ✅ fait | domain/choose-file-name |
| `notes.eviter-doublon.suffixe-deja-pris` | ✅ fait | domain/choose-file-name, server/http-server |
| `notes.eviter-doublon.texte-inchange` | ✅ fait | application/create-note |
| `notes.eviter-doublon.autre-dossier` | ✅ fait | application/create-note, domain/choose-file-name |
| `notes.eviter-doublon.dossier-de-meme-nom` | ✅ fait | domain/choose-file-name, infrastructure/file-system-note-store |
| `notes.eviter-doublon.equivalents-existants` | ✅ fait | domain/choose-file-name, infrastructure/file-system-note-store |
| `notes.eviter-doublon.simultane-casse` | ✅ fait | application/create-note, server/http-server |
| `notes.refuser-ecrasement.fichier-apparu` | ✅ fait | application/create-note, infrastructure/file-system-note-store, server/http-server |
| `notes.refuser-ecrasement.fichier-apparu-casse` | ✅ fait | application/create-note, infrastructure/file-system-note-store, server/http-server |
| `notes.refuser-ecrasement.panne-apres-ecriture` | ✅ fait | application/create-note, server/http-server |
| `notes.ecrire-completement.panne` | ✅ fait | infrastructure/file-system-note-store, server/http-server, web/messages, web/notebook-state, web/page |
| `notes.ecrire-completement.disque-plein` | ✅ fait | infrastructure/file-system-note-store, server/http-server, web/page |
| `notes.ecrire-completement.dossier-protege` | ✅ fait | infrastructure/file-system-note-store, server/http-server, web/page |
| `notes.ecrire-completement.arret-brutal` | ✅ fait | infrastructure/file-system-note-store |
| `notes.ecrire-completement.disque-sans-creation-exclusive` | ✅ fait | infrastructure/file-system-note-store, server/http-server |
| `notes.ecrire-completement.nouvel-essai` | ✅ fait | application/create-note, server/http-server, web/notebook-state, web/page |
| `notes.refuser-hors-carnet.chemin-remontant` | ✅ fait | domain/folder-path, server/http-server |
| `notes.refuser-hors-carnet.lien-symbolique` | ✅ fait | infrastructure/file-system-note-store, server/http-server |
| `notes.refuser-hors-carnet.autre-site` | ✅ fait | server/http-server |
| `notes.refuser-hors-carnet.chemin-absolu` | ✅ fait | domain/folder-path, server/http-server |
| `notes.refuser-hors-carnet.chemin-remontant-masque` | ✅ fait | domain/folder-path, server/http-server |
| `notes.refuser-hors-carnet.lien-symbolique-interieur` | ✅ fait | infrastructure/file-system-note-store, server/http-server |
| `notes.refuser-hors-carnet.lien-symbolique-fichier` | ✅ fait | infrastructure/file-system-note-store, server/http-server |
| `notes.refuser-hors-carnet.autre-nom-de-machine` | ✅ fait | server/http-server |
| `notes.refuser-hors-carnet.autre-machine` | ✅ fait | server/http-server |
| `carnet.confinement` | ✅ fait | application/create-note, domain/folder-path, infrastructure/file-system-note-store, server/http-server |
| `carnet.elements-caches-ignores` | ✅ fait | infrastructure/file-system-note-store |
| `carnet.liens-non-suivis` | ✅ fait | infrastructure/file-system-note-store |
| `note.fichier-markdown` | ✅ fait | domain/file-name, domain/note-policy, infrastructure/file-system-note-store |
| `note.titre-premiere-ligne` | ✅ fait | domain/title |
| `note.nom-depuis-titre` | ✅ fait | domain/file-name |
| `dossier.noms-uniques` | ✅ fait | application/create-note, domain/choose-file-name, domain/file-name, infrastructure/file-system-note-store |
| `note.jamais-ecrasee` | ✅ fait | application/create-note, infrastructure/file-system-note-store, server/http-server |
| `note.ecriture-complete` | ✅ fait | infrastructure/file-system-note-store, server/http-server |
| `note.texte-non-vide` | ✅ fait | domain/note-policy |
| `note.taille-maximale` | ✅ fait | domain/note-policy |

Critères couverts à plusieurs niveaux : les trois règles critiques ont chacune des tests au niveau du stockage disque et au niveau de l'API HTTP, avec au moins une violation vue refusée (`note.jamais-ecrasee` : fichier apparu au moment du lien, lien symbolique de même nom, disque sans lien physique ; `note.ecriture-complete` : panne au milieu de l'écriture, disque plein, arrêt brutal ; `carnet.confinement` : chemin remontant, absolu, masqué, lien symbolique extérieur et intérieur, autre site, autre nom de machine, autre machine).

Ordre du travail à signaler : pour la page, les modules `tree-order`, `tree-rows`, `messages` et `view` ont été écrits avant leurs tests (le test de la page entière, du client HTTP et de l'état a bien été écrit et vu échouer avant le code) ; les tests ont ensuite été écrits et la mutation du domaine tient. Mutation de ces modules : non mesurée.

## Rapport de cohérence
- Écarts trouvés :
  - doute : le plan technique parle d'un point d'entrée `app.ts` seul ; un fichier `src/web/main.ts` (huit lignes, lit `#app` et démarre) a été ajouté, car `app.ts` doit rester testable sans navigateur ; la page lit `/main.ts` (liste fermée de fichiers servis, inchangée).
  - doute : le plan prévoyait une seule règle `page-isolee` assouplie par `dependencyTypesNot` ; deux règles ont été écrites (`page-isolee` : la page n'importe que ses fichiers et le contrat ; `page-contrat-types-seulement` : du contrat, seulement des types), même effet, plus lisibles et éprouvées sur violation volontaire (preuve dans `doc/architecture.md`).
  - doute : l'arborescence ARIA est plate (`treeitem` avec `aria-level`, sans `group`) ; valide, annoncée par niveau ; le plan d'interface citait `group`.
  - doute : le plan d'interface dit « Carnet est déplié, ses dossiers repliés » et un seul arrêt de tabulation ; appliqué tel quel ; la ligne « Carnet » (racine) n'a pas de triangle (elle ne se replie pas).
  - doute : le script `start` désactive l'avertissement expérimental de Node (`--disable-warning=ExperimentalWarning`) pour garder la sortie lisible ; les types sont effacés par `stripTypeScriptTypes` (expérimentale), comme décidé.
  - doute : `src/web/index.html` référence `/main.ts` et `/styles.css`, servis avec les en-têtes de sécurité ; le navigateur demande `/favicon.ico` : 404 sans effet.
  - évolution voulue : `doc/architecture.md` mis à jour (contrat validé, règles du sens des dépendances, preuve du contrôle).
- Choix prudents faits (cas non tranchés par les fichiers) :
  - Un chemin de dossier dont un segment est caché (commence par un point, par exemple `.obsidian`) est refusé comme `outside-notebook` : un dossier caché n'est jamais parcouru ni affiché, on n'y écrit donc pas.
  - Marques Markdown du titre : `#`, `-`, `>` (répétés) retirés seulement s'ils sont suivis d'une espace ou de la fin de ligne (`-3 degrés` et `#hashtag` gardent leur début) ; les marques sont aussi retirées en cascade (`> # Titre`).
  - Un texte Unicode mal formé (moitié de caractère seule) est refusé en `invalid-request`, car il ne pourrait pas être écrit exactement.
  - Une note dont les 4 premiers Kio ne sont pas du UTF-8 valide est affichée « illisible », même si la première ligne est valide ; un fichier plus long que 4 Kio coupé au milieu d'un caractère n'est pas illisible.
  - Mise en forme de l'ordre de lecture du disque : le stockage trie les entrées par nom (ordre stable) ; le tri d'affichage reste dans la page.
  - Le contrôle de nom équivalent après la création, quand il échoue (lecture du dossier impossible), annule la création (lien final retiré s'il est bien le nôtre) et répond `write-failed`, plutôt que de laisser une note dont l'unicité n'est pas vérifiée.
  - Port : `NOTES_PORT` absent donne 4319 ; valeur vide, non numérique ou hors de 0 à 65535 : refus de démarrer avec un message ; port déjà pris : refus avec un message (aucun texte de ces trois refus n'est dans la spécification).
  - Un en-tête `Host` absent (HTTP/1.0) est refusé (403).
  - Une méthode inconnue sur une route connue répond 405, une route inconnue 404, sans corps ; une exception imprévue répond 500 avec le code `write-failed` (création) ou `read-failed` (lecture).
  - Le délai maximal de 30 s de la page est appliqué par `AbortSignal.timeout` ; testé avec un délai court injecté (5 ms), sans pause pour faire passer un test.
- Décisions à valider (aucune nouvelle dépendance n'a été nécessaire) :
  - Aucune. Points à connaître : le faux document de test de la vue a suffi, `happy-dom` n'est pas nécessaire ; la mutation de `src/server`, `src/infrastructure` et `src/web` n'est pas dans la configuration actuelle (`stryker.config.json` ne cible que le métier et les cas d'usage) : à décider si le seuil de 80 % doit les couvrir aussi.
- Critères non vus dans un navigateur : voir « Essai sur l'application réelle ».
