---
type: bonne_pratique
sujet: audits_reguliers
date: 2026-12-04
origine: audits menés sur un projet développé par agents (2026)
voir_aussi:
  - drift-review.md
  - check-exceptions.md
  - bug-fixing.md
  - ../archi/architecture.md
  - ../archi/robustness.md
---

# Audits réguliers

## L'idée

La revue de dérive prend des échantillons et regarde la tendance. Un audit, lui, passe **tout le projet** au crible sur un seul sujet, avec une méthode mécanique pour ne rien oublier, puis corrige ce qu'il trouve. Quatre audits ont prouvé leur valeur et reviennent régulièrement. Tous suivent le même format, pour qu'un agent neuf puisse les refaire et comparer.

## Quand

- **Un audit à chaque revue de dérive**, à tour de rôle. La revue ayant lieu au moins chaque mois, chacun des quatre audits revient au plus tard tous les **4 mois**.
- En plus, après un bug dont la cause relève d'un audit (une erreur ignorée → audit des erreurs ignorées).
- Un audit se fait **dans son propre changement**, sur sa propre branche, séparé de toute évolution fonctionnelle.

## Le format du rapport

Un fichier par audit : `doc/audits/AAAA-MM-JJ-<sujet>.md`, avec, dans cet ordre :

1. **Révision de départ** : l'identifiant exact du code audité.
2. **Objectif** : la question posée, en une phrase.
3. **Méthode et outils** : les commandes d'inventaire, relançables telles quelles. Les outils lancés pour l'audit sont installés hors du dépôt ; ils ne deviennent pas des dépendances du projet.
4. **Chiffres avant et après**, mesurés, jamais estimés.
5. **Classement** de chaque élément trouvé.
6. **Corrections** : chacune avec un test qui échouait avant elle.
7. **À décider** : chaque point qui demande un humain, avec une recommandation et un exemple concret.
8. **Faux positifs** : ce que l'inventaire signalait à tort, et pourquoi.
9. **Non examiné** : ce que l'audit n'a pas couvert.
10. **Limites** de la méthode.

**Un rapport vaut pour sa révision.** Quand le code a changé, on refait l'audit au lieu de croire l'ancien rapport. Le rapport suivant compare ses chiffres au précédent.

## Les quatre audits

### Exceptions aux contrôles

- **Inventaire** : toutes les exceptions, par famille (analyse, tests ignorés, couverture, mutation, architecture, listes d'exceptions propres à un contrôle), plus les tests qui se terminent en silence.
- **Méthode** : pour chacune, retirer l'exception dans une copie jetable et rejouer le contrôle. S'il passe, l'exception est supprimée ; sinon, le motif est vérifié et précisé (voir `check-exceptions.md`).
- **Exemple réel** : 186 exceptions au départ, 174 après ; 12 supprimées avec preuve, 4 réduites ; 2 tests passaient sans rien vérifier.

### Erreurs ignorées

- **Inventaire** : un relevé mécanique, par famille de motifs : erreur convertie en « absent », valeur de repli, capture d'exception, résultat d'appel non lu. Chaque occurrence est classée : justifiée (commentaire qui dit pourquoi), à corriger, ou à décider.
- **Méthode** : on dresse aussi la **liste de toutes les opérations qui modifient des données**. Pour chacune, on vérifie son contrat d'erreur (voir `../archi/robustness.md`).
- **Exemple réel** : plusieurs centaines d'occurrences relevées ; 4 défauts corrigés :
  - une note déplacée sans ses pièces jointes ;
  - une restauration réussie annoncée comme un échec ;
  - un retour en arrière raté passé sous silence ;
  - une lecture refusée prise pour une absence.

### Code mort

- **Inventaire** : noms exportés que rien n'importe, fonctions sans appelant, fichiers, dépendances, styles et ressources (images) inutilisés.
- **Méthode** :
  - on compte les appelants **hors tests** ;
  - le code appelé seulement par des tests est classé à part, comme « à décider » (voir `../archi/architecture.md`) ;
  - rien n'est supprimé sans preuve d'absence d'usage.
- **Exemple réel** : 7 éléments supprimés, 53 noms qui ne sont plus exportés, 127 éléments appelés seulement par des tests et mis à décider.

### Règles à plusieurs autorités

- **Inventaire** : les règles de l'ontologie appliquées à plus d'un endroit. On les choisit **dans l'historique des corrections de bugs**, pas au hasard : une règle déjà corrigée deux fois est le meilleur candidat.
- **Méthode** :
  - suivre chaque chemin qui applique la règle et comparer les résultats ;
  - classer comme dans l'examen « règles en double » de la revue de dérive ;
  - deux autorités concurrentes sont fusionnées en une seule ;
  - une copie volontaire reçoit un test de concordance.
- **Exemple réel** : 5 règles examinées. La création de dossiers existait en 5 copies, dont 2 échappaient à un refus. 2 tests de concordance ont été ajoutés.

## Erreurs à éviter

- Corriger pendant l'inventaire, avant d'avoir le compte complet.
- Supprimer ce que l'inventaire signale sans vérifier les faux positifs.
- Citer un ancien rapport comme preuve de l'état actuel.
- Mélanger un audit et une évolution fonctionnelle dans le même changement.
