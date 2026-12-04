# Sécurité

Une page. Règles générales : `doc/toolbox/developer/security/code-security.md`.

## Données sensibles et où elles vivent

- Les notes de l'utilisateur : fichiers Markdown dans un dossier de notes choisi par lui, sur son disque. Elles peuvent contenir des informations personnelles. Rien n'est envoyé ailleurs.
- Aucun secret n'est nécessaire au fonctionnement.

## Acteurs et droits

- Un seul acteur : l'utilisateur de la machine. Il a tous les droits sur ses notes.
- Le serveur local ne lit et n'écrit que dans le dossier de notes : tout chemin est résolu (liens symboliques compris) puis vérifié comme étant dans ce dossier avant chaque lecture ou écriture.

## Frontières de confiance

- Entre la page et le serveur : toute requête est vérifiée par le serveur (chemin, nom, taille), même si la page l'a déjà vérifiée.
- Exposition : le serveur écoute sur `127.0.0.1` seulement. Une autre page web ouverte dans le navigateur ne doit pas pouvoir l'appeler : origine et hôte des requêtes vérifiés.
- Le contenu d'une note est du texte de l'utilisateur : il est affiché sans jamais être exécuté.

## Actions irréversibles

- Supprimer une note ou un dossier.
- Écraser un fichier : par une modification faite en même temps dans un autre éditeur, ou par un renommage vers un nom déjà pris.
- Protection attendue (à spécifier) : confirmation ou corbeille pour la suppression ; écriture sûre (fichier temporaire puis renommage) ; refus d'écraser un fichier modifié ailleurs depuis sa lecture.

## Contrôles

- Détecteur de secrets : `gitleaks`, sur les fichiers indexés à chaque commit (`npm run secrets`), sur tout l'historique en CI. Éprouvé le 2026-12-04 : un faux jeton indexé est refusé.
- Failles connues des dépendances : `npm run audit` en CI, échec sur faille haute ou critique.
- Scripts d'installation des paquets désactivés (`.npmrc`).

## Risques acceptés

- 5 failles modérées dans les outils de développement (test de mutation), sans correctif publié le 2026-12-04 : déni de service sur des motifs de fichiers et sur l'analyse de requêtes, dans des outils jamais exposés. Acceptées par l'humain le 2026-12-04, avec la décision `archive/2026-12-04-choix-de-la-stack`.
