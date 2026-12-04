---
type: bonne_pratique
sujet: revue_de_derive
date: 2026-12-04
origine: audits de dérive architecturale, de dette et de duplications métier de projets développés par agents (2026)
voir_aussi:
  - development-workflow.md
  - ../archi/architecture.md
  - ../testing/test-quality.md
  - check-exceptions.md
  - audits.md
---

# Revue régulière de la dérive

## L'idée

Chaque changement peut passer tous ses contrôles et le projet se dégrader quand même : une règle recopiée ici, une dépendance de plus là, des tests qui vérifient de moins en moins. Les contrôles d'un commit voient le changement ; cette revue voit **la tendance**. Elle ne produit pas de note globale : elle produit des décisions (corriger, ou accepter avec une raison).

## Quand

- Tous les **20 changements intégrés** ou tous les **mois**, au premier des deux termes atteint.
- Avant d'élargir un projet après sa première fonction (voir `project-bootstrap.md`).
- Après un incident en production.

Elle est menée par un agent avec un contexte neuf, puis relue par un humain.

## 1. Les mesures, comparées à la revue précédente

Mesurer sur la révision intégrée, avec les mêmes outils et le même périmètre que la fois précédente. Sources, tests, code généré et données de test sont séparés.

- Violations d'architecture et cycles (doivent rester à zéro : une violation est corrigée, pas tolérée).
- Complexité par fonction : les extrêmes et leur évolution, pas la moyenne.
- Fichiers modifiés le plus souvent ensemble (indice d'une règle dispersée).
- Couverture des lignes et branches, taux de mutation, nombre de survivants sur le code métier.
- Nombre d'exceptions aux contrôles, par famille, et exceptions dont la date de réexamen approche.
- Dépendances ajoutées depuis la dernière revue.
- Bugs trouvés après livraison, par cause.
- Durée réelle de chaque niveau de contrôle (commit, fin de fonction, livraison, nuit), comparée à sa durée maximale.
- Dernières mesures de performance au volume cible (`../archi/performance.md`).

Les résultats sont gardés dans `doc/drift/AAAA-MM-JJ.md` : date, révision, outils, périmètre, exclusions, valeurs, comparaison. La référence n'est jamais réécrite automatiquement : un changement de périmètre est noté et expliqué. Une mesure non faite est notée « non faite », jamais estimée.

**Entre deux revues**, une mesure automatique suit les indicateurs qui se calculent sans jugement (taille, complexité maximale, nombre d'exceptions, dépendances, durée des contrôles) :

- un script ne lit que le dépôt et compare à une **référence versionnée** ;
- il tourne en fin de fonction et dans le résumé de la nuit ;
- il **avertit** quand un indicateur dépasse de plus de **15 %** sa référence, sans jamais bloquer ;
- la référence n'est réécrite que sur demande humaine, avec la raison notée.

L'avertissement n'est pas une décision : il dit seulement quoi regarder à la prochaine revue.

**Bloquant** : une propriété interdite (violation d'architecture, contrôle affaibli sans décision). **Alerte à examiner** : une tendance (taille, complexité, couplage). Une hausse de volume peut être légitime ; une baisse n'est pas forcément un progrès.

## 2. Les cinq examens

Chacun prend un échantillon, pas tout le projet.

1. **Règles en double.** Prendre **3 règles** de l'ontologie, de préférence dans l'historique des corrections de bugs (une règle déjà corrigée est le meilleur candidat). Suivre tous les chemins qui les appliquent ou les modifient (interface, API, import, traitements de fond, doubles de test). Comparer les résultats sur cas normaux, limites et erreurs. Classer chaque écart : variante légitime et nommée, validation anticipée non autoritaire, copie générée, doublon mort, ou deux autorités concurrentes. Deux autorités concurrentes deviennent une tâche de correction.
2. **Complexité.** Prendre **une tâche ordinaire récente**. Compter les modules, états et transitions qu'il faut comprendre pour la refaire. Chercher les couches qui n'apportent ni frontière ni garantie, et les états faits de booléens combinés.
3. **Tests qui ne prouvent rien.** Prendre **5 tests** de règles critiques. Pour chacun : introduire la violation dans une copie jetable (supprimer un contrôle de droits, un appel, une vérification de version) et vérifier que le test échoue pour la bonne raison. Voir `../testing/test-quality.md`.
4. **Lisibilité pour un agent neuf.** Donner à un agent sans historique **une question** : « où est appliquée la règle X, et quel test la prouve ? ». Ne pas lui donner la réponse. Noter s'il trouve, combien de fichiers il ouvre, où il hésite. Une hésitation de vocabulaire se tranche dans l'ontologie.
5. **Récidive.** Pour chaque famille de bugs revenue depuis la dernière revue : niveau de capitalisation atteint (voir `bug-fixing.md`), le contrôle couvrait-il le chemin du nouveau bug ?

À chaque revue, ajouter un des quatre audits réguliers, à tour de rôle (`audits.md`). L'examen « Exceptions » de chaque revue retire, dans une copie jetable, les exceptions d'une famille et rejoue leur contrôle (`check-exceptions.md`).

## 3. La dette

Une dette est un risque ou un coût de changement **identifié**, pas toute complexité. Chaque dette retenue est notée dans le fichier de la revue : constat ou hypothèse, preuve, impact, gravité, décision, test ou mesure qui prouvera qu'elle est résorbée.

Ordre de priorité : perte de données, droits, intégrité des contrôles et des verdicts, puis le reste. La résorption se prouve par une propriété, un résultat ou un coût amélioré, pas par moins de lignes. Un remaniement se fait dans son propre changement, séparé d'une évolution fonctionnelle.

## 4. La sortie

Une liste courte de décisions : tâches de correction (chacune devient un changement normal), risques acceptés (avec raison et date de réexamen), leçons générales (vers `lessons-to-toolbox.md`).

## Erreurs à éviter

- Transformer les mesures en objectif chiffré à optimiser.
- Comparer deux mesures faites sur des périmètres différents.
- Recalculer la référence pour faire disparaître une dégradation.
- Lancer un grand remaniement à partir d'une seule mesure.
