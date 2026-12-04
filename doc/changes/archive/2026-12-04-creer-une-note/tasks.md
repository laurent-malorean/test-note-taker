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
- Mutation (`npm run mutation`, maintenant étendue à `src/infrastructure/**` et `src/server/**`, seuil bloquant 80 % inchangé), mesurée en fin de deuxième passage : ensemble 98,78 % (634 tués, 14 délais, 5 survivants, 3 sans couverture). Par dossier : application 100,00 % ; domaine 100,00 % ; infrastructure 99,47 % (1 survivant) ; serveur 97,36 % (4 survivants, 3 sans couverture). Par fichier : `file-system-note-store.ts` 99,47 % ; `http-server.ts` 98,68 % ; `main.ts` 92,54 % ; `page-assets.ts` 100 % ; `request-validation.ts` 100 %. Première mesure avant travail (même périmètre) : ensemble 86,57 % ; infrastructure 83,42 % (25 survivants, 7 sans couverture) ; serveur 78,75 % (42 survivants, 16 sans couverture).
- Couverture : le seuil 90/90 de `vitest.config.ts` porte maintenant aussi sur `src/infrastructure/**` et `src/server/**` (la branche du serveur était à 84,78 %, relevée par les tests). Mesure finale : ensemble lignes 99,84 %, branches 97,75 %, fonctions 98,83 % ; 302 tests passent, 1 ignoré avec motif.
- Aucun survivant sur les chemins des règles critiques `note.jamais-ecrasee`, `note.ecriture-complete`, `carnet.confinement` (refus de confinement de `createExclusive`, retour de `writeTemporary`, `ENOTDIR`, échecs `realpath` et `lstat`, comparaison `ino` et `dev` du retrait du lien final : un test chacun, dans `tests/infrastructure/file-system-note-store.faults.test.ts`).
- Les 8 survivants et sans-couverture restants, ligne par ligne :
  - `file-system-note-store.ts`, comparaison `<` devenue `<=` dans le tri par nom : équivalent. Les noms d'un même dossier sont uniques (le système de fichiers l'impose), donc le tri ne compare jamais deux noms égaux ; `<` et `<=` donnent le même résultat. Le reste du tri est tué.
  - `http-server.ts`, bloc `catch` vidé dans la lecture JSON : équivalent. Un bloc vide laisse la fonction rendre `undefined`, valeur déjà rendue par `return undefined`. Le décodage strict (`fatal`) est, lui, tué par le test d'octet invalide.
  - `http-server.ts`, valeur par défaut de l'en-tête `Content-Type` remplacée par une autre chaîne : équivalent. L'absence d'en-tête et toute chaîne qui n'est pas `application/json…` donnent le même refus 415.
  - `main.ts`, 5 mutants sur le garde de lancement direct (`if (isEntryPoint(...))` et son corps) : non tués par Stryker, qui ne voit pas un processus enfant. Le test qui lance vraiment `node src/server/main.ts` les tue : vérifié à la main, le garde remplacé par `false` fait échouer ce test. `isEntryPoint` et `runCommandLine` sont testés en direct.
  - Mutants jugés équivalents et supprimés du code plutôt que justifiés : valeurs par défaut `?? ""` du serveur (méthode, adresse, hôte, port, chemin), `args[0] ?? ""`, état initial du dossier lu (toujours réécrit).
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

Ordre du travail à signaler : pour la page, les modules `tree-order`, `tree-rows`, `messages` et `view` ont été écrits avant leurs tests (le test de la page entière, du client HTTP et de l'état a bien été écrit et vu échouer avant le code) ; les tests ont ensuite été écrits et la mutation du domaine tient. Mutation de ces modules (mesurée au deuxième passage, hors configuration permanente) : voir « Deuxième passage ».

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
  - Aucune. Points à connaître : le faux document de test de la vue a suffi, `happy-dom` n'est pas nécessaire ; la mutation de `src/server` et `src/infrastructure` est maintenant dans la configuration (deuxième passage) ; celle de `src/web` ne l'est pas : à décider.
- Critères non vus dans un navigateur : voir « Essai sur l'application réelle ».

## Deuxième passage (après le premier « À reprendre » du juge)

Points traités :
- Mutation étendue au stockage disque et au serveur, seuil de couverture 90/90 étendu aux mêmes dossiers, tous les survivants tués ou prouvés équivalents : voir « Bilan ». Commit `test: extend mutation and 90% coverage to storage and server…`.
- Survivants de sécurité du serveur : ancre `^` du `Content-Type` (test avec `multipart/application/json`, et `application/json ; charset` accepté), cas `HEAD` (405 et non 403), décodage UTF-8 strict du JSON (octet 0xff : 400, rien créé). Ajoutés : limite exacte de lecture du corps (annoncé ou non), refus dès l'annonce, journal et code de l'erreur imprévue, coupure de connexion après envoi des en-têtes, arrêt avec requête en cours.
- Note dont l'UTF-8 invalide suit les 4 premiers Kio : mesure faite, comportement laissé, voir « Écarts » ci-dessous. Le test de caractère coupé par la limite de 4 Kio (`€` répété) a été ajouté.
- Mutation de la page (`src/web/**`), configuration temporaire supprimée ensuite : première mesure 75,47 % (717 tués, 232 survivants, 1 sans couverture) ; après tests ajoutés 76,42 % (726 tués, 223 survivants, 1 sans couverture). Par fichier après tests : `view.ts` 57,21 % (186 survivants), `notebook-state.ts` 96,72 % (6), `tree-rows.ts` 92,50 % (9), `tree-order.ts` 89,71 % (7), `api-client.ts` 94,12 % (4), `app.ts` 80,00 % (11), `messages.ts` 100 %, `main.ts` 100 %.
  - Survivants de `view.ts` : surtout des noms de balises, classes, rôles et attributs (le faux document de test ne les distingue pas), états visuels (`hidden`, icônes) et rappels de focus. Aucun ne touche l'injection du texte de l'utilisateur : le document n'est construit que par `createElement`, `append` de texte et `textContent`, et un test prouve que nom de dossier, titre reçu, titre enregistré et messages restent du texte (aucun `img` ni `script` créé).
  - Texte effacé : mutant « réécrire toujours la zone de texte » tué (test qui compte les écritures de la valeur : zéro pendant la saisie). Réponses d'enregistrement tardives ou d'un autre envoi, choix de dossier avant lecture, dossier devenu illisible, numérotation des lectures : tués.
  - Double envoi : aucun survivant sur la garde d'envoi (`submit`) ni sur le bouton désactivé ; 3 survivants restent sur `saveSucceeded`/`saveFailed` (`state.save.kind !== "saving"` remplacé par `false`) et sur `isCurrentLoad` : équivalents, car seuls les états « saving » et « loading » portent un champ `id` ; pour tout autre état `id` vaut `undefined`, donc la seconde moitié de la condition refuse déjà.
  - Survivants non tués, par prudence de périmètre : ordre de focus après enregistrement (`app.ts`), détails de navigation au clavier (`tree-rows.ts`), tri strict (`tree-order.ts`). `isSaving` n'est plus utilisé que par un test (code mort à retirer par une prochaine passe).
- Fenêtre entre `lstat` et `link`, et absence de `fsync` du dossier parent : documentés dans `doc/security.md` comme risques acceptés à valider par l'humain ; rien d'implémenté.

## Écarts

- Critère `notes.afficher-carnet.note-illisible` (« n'est pas encodée en UTF-8 ») : une note dont le premier octet invalide se trouve après les 4 premiers Kio reste affichée comme lisible. Mesure faite avant de décider (valider le fichier entier à l'affichage, carnet de 500 dossiers et 10 000 notes, disque local en cache, 3 lancements chacun) : lecture actuelle (4 Kio par note) environ 125 à 170 ms ; fichier entier avec notes de 5 Kio : 227 à 239 ms ; de 20 Kio : 347 à 373 ms ; de 100 Kio : 915 à 927 ms ; avec 2 000 notes de 1 Mo et 8 000 de 5 Kio : 1 640 à 1 924 ms. Le budget de 1 s tient jusqu'à environ 100 Kio par note en moyenne, pas pour l'hypothèse « notes de 1 Mo au plus » de `doc/architecture.md`. Comportement laissé tel quel, aucun code changé. Décision humaine (compromis de performance) : valider le fichier entier au prix d'un temps d'affichage proportionnel au volume, ou garder la lecture de 4 Kio et accepter l'écart au critère.
- Les mesures ci-dessus sont à cache chaud (fichiers fraîchement écrits) ; aucune mesure à froid n'a été faite.
- Le pilote ne mesure pas le budget de 10 000 notes à froid sur le disque réel de l'utilisateur.
- Passe finale du QA (Chrome piloté par le protocole de débogage, carnet temporaire) : rendu à 720 px avec un chemin de 8 dossiers aux noms de 45 caractères et un titre de 300 caractères. Preuve : capture à 720 x 900 ; le message de succès (environ 20 lignes) déborde de sa boîte et passe sous les boutons « Nouvelle note » et « Enregistrer la note » (la boîte du message garde sa hauteur minimale de 40 px au lieu de grandir). Dans l'arbre à 720 px (colonne de 192 px), les noms de dossiers des niveaux 6, 7 et 8 sont réduits à une ou deux lettres (« Niv ea… », « N i… »), et la ligne du titre de 300 lettres sans espace est coupée. À 2560 px et à 720 px avec un message court : rendu correct, aucun défilement horizontal de la page. Case « Rendu aux largeurs supportées » non cochée. Décision à prendre pour les niveaux 6 à 8 : cas extrême accepté, ou colonne du carnet élargie (changement de mise en page, donc décision d'interface). Le défaut du message est corrigé, voir l'entrée suivante.
- Défaut du message de succès corrigé (troisième passage) : cause, la boîte du message était un élément de la colonne en `flex` (`min-height: 0`) qui pouvait rétrécir jusqu'à sa hauteur minimale de 40 px ; le contenu débordait donc vers le bas, sous les boutons. Deuxième cause trouvée à la reproduction : un titre de 300 caractères sans espace ne se coupait pas dans le message (page de 3 074 px de large, défilement horizontal). Correction dans `src/web/styles.css` seulement : `.message-box` ne rétrécit plus (`flex: 0 0 auto`, hauteur minimale de 40 px conservée) et `.message-text` se coupe n'importe où (`min-width: 0`, `overflow-wrap: anywhere`). Preuve de rendu (Chrome headless piloté par le protocole de débogage, profil et carnet temporaires supprimés, 720 x 900, 8 dossiers de 45 caractères, titre de 300 caractères) : avant, message à 580-985 px de haut pour des boutons à 837 px (chevauchement de 148 px) ; après, message à 448-853 px, boutons à 853-885 px (aucun chevauchement), largeur de la page 720 px. Avec un titre de 300 lettres sans espace : avant, largeur de page 3 074 px ; après, 720 px, boutons à 853 px sous un message de 405 à 473 px. Le contenu dépasse alors 900 px de haut et la page défile verticalement (accepté : rien n'est superposé). Test automatisé : `tests/web/styles.test.ts` (règles présentes, hauteur jamais fixée) ; le faux document ne calcule pas de mise en page, la preuve de rendu est donc cette mesure manuelle. La case « Rendu aux largeurs supportées » du plan de test reste à re-vérifier par le QA ; restent en « Écarts » : noms de dossiers des niveaux 6 à 8 réduits dans la colonne du carnet à 720 px, et ligne du titre de 300 lettres sans espace coupée dans l'arbre.
- Nouveau défaut de rendu trouvé par le QA à la re-vérification (après le correctif du message) : à 720 px de large, quand le contenu dépasse la hauteur de la fenêtre et que la page défile verticalement avec une barre de défilement classique de 15 px, la page défile aussi horizontalement de 15 px (largeur visible 705 px, contenu 720 px, défilement horizontal de 15 px, barre horizontale visible en bas des captures). Cause probable : `body` a `min-width: 720px` alors que la barre verticale réduit la zone visible. Preuve : 720 x 900, chemin de 8 dossiers de 45 caractères et titre de 300 caractères avec espaces ou sans espace ; 720 x 480 et 720 x 600 avec ce même chemin. Même largeur avec un chemin court (un dossier) et un message court, à 720 x 480, 720 x 600 : aucun défilement (largeur visible 720 px). À 1280 px : aucun défilement horizontal, y compris avec barre verticale (largeur visible 1265 px, contenu 1265 px). Limité au cas extrême où la page défile verticalement avec une barre classique (les barres à recouvrement de macOS n'occupent pas de place) ; la case « Rendu aux largeurs supportées » reste non cochée jusqu'à décision : corriger (le développeur) ou accepter.
- Case « Lecteur d'écran (VoiceOver) » laissée à l'humain : impossible à piloter par un agent.
