# Revue — creer-une-note

<!-- Le juge ajoute un passage à la fin à chaque évaluation. Le dernier verdict compte.
     La ligne « Verdict » contient exactement « Accepté » ou « À reprendre ».
     La ligne « Révision » cite le commit jugé (git rev-parse HEAD) : aucun fichier hors
     de doc/ ne doit changer après lui, sinon un nouveau passage est requis. -->

## Passage 1
Verdict : À reprendre
Révision : a60b8119e4cbff8f79f8d2057c777cff382525fc

Vérifié par le juge : HEAD = a60b811, `git status --short` vide, branche à jour avec origin/main. Relancé : `npm run check` (types, sens des dépendances, directives natives, 256 tests passent, 1 ignoré avec motif ; couverture lignes 98,6 %, branches 94,85 %), `npm run deps` (aucune violation), traçabilité (OK), `npm run mutation` (domaine et cas d'usage : 100 %, 192 tués, 12 délais, 0 survivant). Aucune exception ajoutée, aucune dépendance ajoutée.

Attaques faites sur un serveur réel (carnet temporaire, supprimé ensuite, serveur arrêté) : chemin remontant `../dehors` (400 outside-notebook), chemin absolu (400), `Travail/../../dehors` (400), dossier qui est un lien symbolique vers l'extérieur (400), lien symbolique vers l'intérieur (400), note nommée comme un lien symbolique existant `Piege.md` vers un fichier extérieur (créée sous `Piege 2.md`, le fichier extérieur est resté `secret`), doublon (`Existant 2.md`, original intact), `Origin` d'un autre site (403), POST sans `Origin` (403), `Host: evil.com` en GET et en POST (403), `text/plain` (415), corps de 21 Mo (413), note de 10 Mio + 1 octet (413), traversée `/../package.json` et `/%2e%2e/` sur les fichiers de la page (404). Résultat : rien écrit ni lu hors du carnet, aucun écrasement.

### Points
- [bloquant] stryker.config.json:3 et src/infrastructure/file-system-note-store.ts — la mutation ne porte que sur `src/domain` et `src/application`, alors que les trois règles critiques (`note.jamais-ecrasee`, `note.ecriture-complete`, `carnet.confinement`) sont appliquées dans le stockage disque et le serveur. Mutation lancée par le juge sur `file-system-note-store.ts` et `http-server.ts` (sans reprise incrémentale) : 81,0 % au total, dont 55 survivants et 12 sans couverture. Survivants sur les chemins des règles critiques : ligne 152 (`if (!dir.ok) return dir` de `createExclusive` remplacé par `if (false)` : aucun test ne prouve, au niveau du stockage, que le refus de confinement de la création empêche toute écriture) ; ligne 178 (`writeTemporary` renvoie `true` après une écriture échouée : le test « ne laisse aucun fichier » ne le détecte pas) ; ligne 129 (`ENOTDIR` retiré ou remplacé) ; lignes 118, 135-136, 145-146 (échecs `io-failed` de `realpath` et `lstat` sans couverture) ; ligne 201 (comparaison `dev` du fichier à retirer : un mutant la neutralise sans échec) ; lignes 202-203 sans couverture. Attendu : étendre la mutation au stockage disque et au serveur, ajouter les tests qui tuent chaque survivant sur ces chemins (ou prouver chaque mutant équivalent au bilan), puis fournir le bilan mesuré. Un mutant survivant sur une règle critique est bloquant.
- [important] src/infrastructure/file-system-note-store.ts:103 — une note dont seuls les 4 premiers Kio sont lus : un fichier non UTF-8 après 4 Kio est affiché comme note lisible ; le critère `notes.afficher-carnet.note-illisible` dit « n'est pas encodée en UTF-8 ». Le bilan l'annonce comme choix prudent, mais c'est un écart au critère sans décision humaine, et les mutants ligne 103 (`stream`) survivent. Attendu : décision humaine écrite, ou lecture complète bornée, avec test.
- [important] tests/web, src/web/view.ts, tree-order.ts, tree-rows.ts, messages.ts — ces modules ont été écrits avant leurs tests (déclaré au bilan) et leur mutation n'est pas mesurée. Attendu : mesure de mutation de ces modules et survivants listés au bilan.
- [important] src/server/http-server.ts:78 et :93 — survivants sécurité : l'ancre `^` de la vérification de `Content-Type` et le cas `HEAD` de `reads` ne sont pas prouvés par un test ; `fatal: true` du décodage JSON non plus (ligne 70). Aucun contournement trouvé en pratique (la garde d'origine et d'hôte reste en place), mais la vérification n'est pas protégée par un test. Attendu : un test par mutant, ou mutant déclaré équivalent.
- [mineur] src/infrastructure/file-system-note-store.ts:120-150 — fenêtre entre `lstat` des segments et `link` : un dossier remplacé par un lien symbolique dans cet intervalle n'est pas revu. Risque local très étroit ; à documenter dans `doc/security.md`.
- [mineur] src/infrastructure/file-system-note-store.ts:164 — le dossier parent n'est pas vidé sur le disque (`fsync`) après le lien : après une panne de courant, le nom peut manquer, le contenu reste complet (aucun risque pour `note.ecriture-complete`).
- [mineur] doc/changes/creer-une-note/tasks.md — à signaler à l'humain, sans bloquer : deux choix par défaut pris sans lui (lancement sans carnet valide : refus de démarrer ; dossier illisible non choisissable), déjà notés dans la proposition ; le bilan ne mesure pas la mutation du stockage, du serveur et de la page.
- [mineur] doc/changes/creer-une-note/test-plan.md — cases à cocher par l'humain (lecteur d'écran, largeurs 720 et 2560 px, titres de 300 caractères, enregistrement lent) restent non vues dans un navigateur.

Bilan : 1 bloquant, 3 importants, 4 mineurs.

## Passage 2
Verdict : Accepté
Révision : 508701d7ae57e4e3ab36011ef84e380f21abb540

Vérifié par le juge : `git status --short` vide, branche à jour avec origin/main. Relancé : `npm run check` (types, sens des dépendances, directives natives 0 exception, 302 tests passent, 1 ignoré avec motif ; couverture lignes 99,84 %, branches 97,75 %, avec seuil 90/90 désormais appliqué à `src/infrastructure/**` et `src/server/**`), `npm run deps` (aucune violation), traçabilité (OK), `npm run mutation` (périmètre étendu : 98,78 % au total ; application 100 %, domaine 100 %, infrastructure 99,47 %, serveur 97,36 % ; 5 survivants, 3 sans couverture, identiques au bilan). Seuils du manifeste : aucun recul (couverture métier étendue vers le haut ; mutation 80 % inchangée). Aucune exception ni dépendance ajoutée.

État des points du passage 1 :
- Bloquant (mutation limitée au domaine) : corrigé. Configuration étendue ; les survivants cités (ligne de confinement de `createExclusive`, retour de `writeTemporary`, `ENOTDIR`, `realpath`/`lstat`, comparaison `ino`/`dev`) sont tués par des tests qui vérifient l'absence d'écriture (`open` et `link` jamais appelés, dossier vide) et pas seulement l'exécution. Survivants restants relus un par un : tri `<` contre `<=` (noms uniques dans un dossier : équivalent) ; bloc `catch` vidé de la lecture JSON (équivalent) ; valeur par défaut du `Content-Type` (équivalent, même refus 415) ; 5 mutants du garde de lancement direct de `main.ts` (hors portée de Stryker, le test qui lance un vrai processus les tue : justification crédible).
- Important (UTF-8 après 4 Kio) : non corrigé mais devenu décision humaine documentée, avec mesures (voir ci-dessous). Test du caractère coupé par la limite ajouté.
- Important (mutation de la page) : mesurée (76,42 %, 223 survivants, dont 186 dans `view.ts`), listée au bilan ; aucun survivant sur l'injection de texte ni sur le double envoi ; tests ajoutés (HTML hostile jamais interprété, zone de texte non réécrite, réponses tardives). Hors configuration permanente : le seuil de mutation du manifeste ne vise pas la page, donc pas de recul.
- Important (survivants sécurité du serveur) : corrigé. Tests pour l'ancre du `Content-Type` (`multipart/application/json` refusé), `HEAD` (405, pas 403), UTF-8 invalide du corps (400, rien créé), limite exacte du corps, refus dès l'annonce, erreur imprévue journalisée, arrêt avec requête en cours.
- Mineur (fenêtre `lstat`/`link`, absence de `fsync`) : documentés dans `doc/security.md` comme risques à valider par l'humain.
- Mineur (choix par défaut sans l'humain) : reste à signaler, voir ci-dessous.
- Mineur (cases du plan de test à cocher par l'humain) : reste à faire par l'humain.

Régression : `git diff a60b811 HEAD -- src` relu. Les valeurs par défaut `?? ""` retirées au profit d'assertions de type (`host`, `method`, `url`) sont sûres : un hôte absent est refusé par `has(undefined)` ; méthode et URL sont toujours présentes côté serveur. `main.ts` découpé en `isEntryPoint` et `runCommandLine`, comportement inchangé et testé. Tri et construction du dossier simplifiés sans changement de résultat.

### Points
- [mineur] CLAUDE.md « Seuils » — la couverture 90/90 et la mutation 80 % sont étendues au stockage et au serveur : c'est un relèvement, jamais un recul, mais « modification d'un seuil » est réservée à l'humain. À faire confirmer.
- [mineur] src/web/view.ts — 186 survivants de mutation (57,21 %), surtout noms de balises, classes et rôles que le faux document ne distingue pas ; `isSaving` n'est plus utilisé que par un test (code mort à retirer au prochain passage). Décision à prendre : inclure ou non la page dans le seuil permanent.
- [mineur] doc/changes/creer-une-note/tasks.md — à signaler à l'humain, sans bloquer : (1) validation UTF-8 du fichier entier d'une note laissée sur 4 Kio, budget de 1 s non tenu à 1 Mo par note (1 640 à 1 924 ms mesurés, cache chaud, aucune mesure à froid) ; décision de compromis de performance ; (2) refus de démarrer sans carnet valide, choix par défaut pris sans l'humain ; (3) dossier illisible non choisissable, idem.
- [mineur] doc/changes/creer-une-note/test-plan.md — cases à cocher par l'humain (lecteur d'écran, largeurs 720 et 2560 px, titres de 300 caractères, enregistrement lent) toujours non vues dans un navigateur.

Bilan : 0 bloquant, 4 mineurs.

## Passage 3
Verdict : Accepté
Révision : 11be887db6ec20e7fc998b5e9a351a748b5ab25d

Passage limité au delta `508701d..11be887`. Vérifié par le juge : `git status --short` vide, branche à jour avec la branche principale. Relancé : `npm run check` (305 tests passent, 1 ignoré avec motif ; couverture lignes 99,84 %, branches 97,75 %, sans recul), `npm run deps` (aucune violation), traçabilité (OK), `npm run mutation` (98,78 %, mêmes 5 survivants et 3 sans couverture qu'au passage 2). Aucune exception ni dépendance ajoutée.

Delta relu : seuls `src/web/styles.css` (3 lignes : `.message-box { flex: 0 0 auto; … }` et `.message-text { min-width: 0; overflow-wrap: anywhere; }`) et `tests/web/styles.test.ts` (nouveau) changent côté code ; aucun autre fichier de `src` n'a bougé. La CSS n'ajoute aucune valeur en dur (`0`, `anywhere`, `0 0 auto`, `var(--hauteur-message)` conservé) et aucun style n'est écrit dans un élément (le plan de sécurité reste respecté ; la page interdit d'ailleurs un style injecté, vu en essayant).

Vu par le juge dans Chrome headless (profil et carnet temporaires, serveurs arrêtés, temporaires supprimés), 720 x 900, chemin de 8 dossiers de 45 caractères :
- ancienne révision `508701d` : message de 70 mots, boîte de 580 à 837 px alors que le message mesure 383 px de haut (il déborde sous les boutons à 837 px) ; titre de 300 caractères sans espace, largeur de page 3 074 px.
- révision jugée : même message, boîte de 471 à 853 px, boutons à 853 px (aucun chevauchement) ; titre de 300 caractères, largeur de page 720 px, boutons à 853 px. Concorde avec le bilan.

Le test ajouté échoue sur l'ancienne CSS : exécuté avec la CSS de `508701d` dans un dossier temporaire, 2 tests sur 3 échouent (`flex: 0 0 auto` absent, `overflow-wrap` absent) ; le troisième (hauteur jamais fixée) passe, il garde une propriété déjà vraie.

### Points
- [mineur] tests/web/styles.test.ts — le test lit le texte de la CSS ; il prouve la présence des règles, pas le rendu. Limite déclarée dans le fichier et compensée par la mesure de rendu au bilan, confirmée ci-dessus. Pas d'action.
- [mineur] test-plan.md — la case « Rendu aux largeurs supportées » reste non cochée, à re-vérifier par le QA, avec les écarts connus (noms de dossiers des niveaux 6 à 8 réduits à 720 px, titre de 300 lettres coupé dans l'arbre) : décision d'interface humaine. Les points du passage 2 restent valables, non rejugés.

Bilan : 0 bloquant, 2 mineurs.
