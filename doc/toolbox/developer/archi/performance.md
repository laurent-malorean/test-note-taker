---
type: bonne_pratique
sujet: performance
date: 2026-12-04
origine: corrections de performance d'un projet développé par agents (2026)
voir_aussi:
  - architecture.md
  - robustness.md
  - ../testing/test-quality.md
  - ../operations/observability.md
---

# Performance

## L'idée

Un agent écrit d'abord un code qui marche sur les données de démonstration : vingt objets, un fichier, une machine rapide. Les lenteurs apparaissent au volume réel, quand il est coûteux de revenir sur la structure. Cette fiche dit **quel volume viser, comment mesurer, et comment prouver qu'une optimisation ne change rien d'autre**.

## Les règles

### 1. Le volume cible est écrit

- Pour chaque concept qui peut grandir, le projet écrit le volume visé (nombre d'objets, taille d'un objet, taille totale) et le volume maximal supporté.
- Exemple : « jusqu'à 10 000 notes de 50 Ko, et 100 000 en limite supportée ».
- Ces volumes vivent dans `doc/architecture.md`, section « Volumes et budgets ».
- Un jeu de données généré à ce volume est disponible pour les mesures. Il ne contient aucune donnée réelle.

### 2. Les structures tiennent le volume dès le départ

- Une liste qui peut grandir est **paginée ou bornée** dès sa première version. Charger tout un ensemble non borné est interdit.
- Pas de requête ni de lecture de fichier dans une boucle sur les objets : on lit en lot.
- Une recherche fréquente a son index.
- Un parcours de fichiers exclut explicitement les dossiers qui ne sont pas des données : dépendances, compilation, caches.
- Une **ressource lourde** (modèle, index, connexion, gros fichier de référence) est chargée une fois et gardée, avec une durée de vie écrite. Elle n'est jamais rechargée à chaque appel. Exemple réel : une recherche rechargeait 1,2 Go à chaque requête.

### 3. Des budgets pour ce que ressent l'utilisateur

Budgets de départ, ajustables par écrit par le projet :

- réponse visible à un geste (frappe, clic, sélection) : **moins de 100 ms** ;
- ouverture d'un objet ou changement de vue : **moins de 1 s** ;
- au-delà de 1 s : un état de chargement visible, et l'action peut être annulée ;
- au-delà de 10 s : une progression, et le travail continue en arrière-plan.

Un calcul long ne bloque jamais l'interface.

### 4. Mesurer dans des conditions comparables

- On mesure **au volume cible**, avec le jeu de données généré, sur la version construite comme en production (pas en mode de mise au point).
- On mesure sur une machine **calme**, à la demande : pas pendant une CI ou une mutation. Le temps d'exécution en CI varie trop pour servir de seuil bloquant.
- On rapporte la médiane et le 95ᵉ centile, sur plusieurs répétitions, avec la révision, la machine et le volume.
- Chaque mesure est comparée à la précédente, faite dans les mêmes conditions. Les résultats sont gardés avec la revue de dérive (`../driven-development/drift-review.md`).
- Ce qui peut être compté sans chronomètre (nombre de requêtes, de lectures, d'objets chargés pour une action) est vérifié par un test, lui bloquant.

### 5. Une optimisation se prouve deux fois

1. **Même résultat.** L'ancienne implémentation est gardée **dans les tests** comme référence : un test d'équivalence compare les deux sur des cas générés, y compris limites et erreurs. Elle est retirée des tests seulement quand la nouvelle est prouvée sur plusieurs livraisons.
2. **Plus rapide.** Une mesure avant et après, au volume cible, dans les mêmes conditions. Exemple réel : 664 ms pour 10 000 notes avant, 45 ms après.

Une optimisation sans ces deux preuves n'est pas intégrée. Une optimisation qui complique le code sans gain mesuré est retirée.

### 6. La lenteur se diagnostique, elle ne se devine pas

- Les opérations qui dépassent leur budget sont journalisées avec leur durée et leur identifiant de corrélation (voir `../operations/observability.md`).
- On cherche la cause sur une mesure (profil, compte d'opérations), jamais sur une intuition.

## Où l'écrire dans un projet

- `doc/architecture.md`, section « Volumes et budgets » : volumes, budgets, commande de mesure, emplacement du jeu de données généré.
- Le compromis entre performance et autre chose (lisibilité, mémoire, exactitude) est une décision humaine, écrite dans la proposition du changement.

## Erreurs à éviter

- Mesurer sur vingt objets et conclure que « c'est rapide ».
- Mettre un seuil de temps bloquant dans une CI partagée.
- Optimiser sans test d'équivalence avec l'ancienne version.
- Charger tout un ensemble « pour l'instant », puis ajouter la pagination après les premières plaintes.
