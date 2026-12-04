# Changement — choix-de-la-stack

## Demande
Choisir le langage et l'outillage du projet : une application web locale, une page dans le navigateur et un petit serveur local qui lit et écrit les notes en Markdown sur le disque.

## Exigences touchées

(Aucune : décision sans code.)

## Confrontation
- Concepts et règles touchés : aucun
- Contradictions : aucune
- Classement : évolution voulue

## Décision
TypeScript pour la page et le serveur : un seul langage, des types partagés possibles entre les deux, de bons outils de test, de couverture et de mutation. Alternative écartée : serveur en Python et page en JavaScript (deux langages, deux chaînes d'outils).

Outillage, en dépendances de développement seulement (aucune dépendance livrée pour l'instant) :
- Node.js 22 ou plus ; le code TypeScript du serveur et des outils est lancé sans étape de compilation (types effaçables seulement).
- TypeScript 6.0.3 pour la vérification des types. La 7.0.2 a été écartée : dependency-cruiser ne sait pas la lire et réussit alors sans rien analyser.
- Vitest 5.1.2 et sa couverture v8 : tests, couverture des lignes et des branches avec les seuils du flux (90/90 sur le métier et les cas d'usage, 80/80 ailleurs).
- Stryker 10.1.1 et son lanceur Vitest : test de mutation du métier et des cas d'usage, seuil bloquant à 80 %.
- dependency-cruiser 18.9.0 : sens des dépendances.
- gitleaks 8.30.1 (outil installé sur la machine, téléchargé et vérifié par empreinte en CI) : détecteur de secrets.

Aucun framework pour le serveur ni pour la page à ce stade : la première fonction dira s'il en faut un, avec sa propre vérification.

- Conséquences : un seul langage à maîtriser ; le serveur s'appuie sur les modules de Node. À surveiller : Node 22.13.1 sur la machine de développement est plus ancien que ce que demandent certaines dépendances de Stryker (22.18) ; tout fonctionne le 2026-12-04, mais la mise à jour de Node est à prévoir.
- Remplace : aucune

Validée le : 2026-12-04

## Impacts
- Ontologie : aucun
- Spécification : aucune
- Autres endroits qui supposaient l'ancienne règle : aucun
- Dépendances ajoutées : 7 paquets directs, 294 paquets au total, vérifiés le 2026-12-04.
  - Maintenance : chaque paquet direct a une version publiée depuis moins d’un an (TypeScript 6.0.3 : avril 2026 ; les autres : octobre à novembre 2026) ; 2 à 7 mainteneurs (1 pour `@types/node`, publié par l'outillage de DefinitelyTyped).
  - Sécurité : aucune faille haute ni critique ; 5 failles modérées dans l'arbre de Stryker (`minimatch`, `qs`), sans correctif publié, dans des outils jamais exposés ; aucun script d'installation dans l'arbre, et les scripts sont désactivés.
  - Licences : MIT 245, Apache-2.0 18, ISC 11, MPL-2.0 12 (`lightningcss`, outil de Vitest, non livré), BSD-3-Clause 4, BlueOak-1.0.0 2, CC-BY-4.0 1 (`caniuse-lite`, données), 0BSD 1. Toutes compatibles avec un projet privé.

## Hors périmètre
- Le choix d'un framework pour le serveur ou la page.
- Le format des fichiers de notes sur le disque.
