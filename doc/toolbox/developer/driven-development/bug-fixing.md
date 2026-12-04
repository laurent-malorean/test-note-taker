---
type: bonne_pratique
sujet: correction_de_bug
date: 2026-12-04
origine: audits de récidive des erreurs de projets développés par agents (2026)
voir_aussi:
  - development-workflow.md
  - ../ai-agent/agent-team.md
  - lessons-to-toolbox.md
---

# Corriger un bug

## L'idée

Corriger le symptôme ne suffit pas quand la même cause peut frapper ailleurs. Mais chaque bug ne mérite pas une nouvelle règle générale. Cette fiche dit comment prouver la cause, empêcher le retour du bug, et choisir **jusqu'où** capitaliser. La taille du dossier de changement (aucun, léger) est décidée par le flux de développement.

## Deux statuts seulement

Un signalement est **un défaut** (le logiciel ne fait pas ce qui est voulu : on le corrige) ou **un non-défaut** (le comportement est assumé : la décision est écrite, et l'ontologie ou la spécification le dit). Pas de troisième pile « bug connu, plus tard » : un défaut qu'on décide de ne pas corriger maintenant est un risque accepté, noté avec sa raison et sa date de réexamen, comme dans la revue de dérive.

Pour résorber des défauts déjà en stock : chaque semaine, les **3 défauts les plus fréquents** chez les utilisateurs sont traités en premier, puis les 3 suivants.

## Les étapes

1. **Reproduire.** Écrire un test qui reproduit le bug et le voir **échouer** : c'est le rouge du TDD. Il porte l'identifiant du critère ou de la règle concernée. Un bug non reproductible reste une hypothèse : on ajoute de quoi l'observer (journal, mesure), on ne corrige pas à l'aveugle.
2. **Trouver la cause.** Pas le symptôme : quelle règle, quel contrat, quel contrôle manquait ?
3. **Classer.** Défaut fonctionnel, régression, défaut d'intégration, erreur de conception, test défectueux, ou en fait demande d'évolution. Une évolution n'est pas un bug : elle suit le flux normal.
4. **Chercher les autres endroits.** Les autres points d'entrée, écrans ou modules qui ont la même cause.
5. **Corriger** au plus petit endroit responsable ; le test passe au vert, toute la suite aussi.
6. **Choisir le niveau de capitalisation** (ci-dessous) et le noter dans le bilan de la PR, ou dans sa description s'il n'y a pas de dossier.

## Les niveaux de capitalisation

- **Niveau 0** : correctif local seul. Jamais suffisant pour un bug reproductible.
- **Niveau 1** : cause et règle écrites (règle de l'ontologie, critère de la spécification).
- **Niveau 2** : test de régression qui aurait détecté le bug. **Minimum pour tout bug reproductible.**
- **Niveau 3** : la correction est faite dans le composant ou la règle commune, dont le contrat est testé ; tous les usages en profitent.
- **Niveau 4** : un contrôle transversal empêche toute la famille de défauts (type, contrôle d'architecture, analyse statique), éprouvé sur une violation volontaire.

Choisir :

- bug isolé, sans autre endroit touché → niveau 2 ;
- même cause trouvée à au moins un autre endroit → niveau 3 ;
- même famille de défauts vue **deux fois** après un correctif de niveau 3, ou défaut touchant la sécurité, l'intégrité des données ou les droits → niveau 4.

Un contrôle écrit dans un document n'est pas un contrôle appliqué : le niveau 4 n'est atteint que si le contrôle tourne dans la CI et qu'on l'a vu échouer sur une violation.

## Ce qui est noté

Dans le bilan ou la description de la PR, en quelques lignes : symptôme, reproduction, cause (prouvée ou hypothèse), autres endroits vérifiés, test rouge puis vert, niveau atteint et pourquoi.

## Quand la leçon sert à d'autres projets

Si la cause est générale (indépendante du projet), elle remonte à la boîte à outils : voir `lessons-to-toolbox.md`.

## Erreurs à éviter

- Corriger sans avoir vu le test échouer d'abord.
- Créer une règle générale pour un incident isolé.
- Compter les commits « fix » au lieu de suivre la récidive par cause.
- Corriger un bug d'interface sans rejouer le parcours de bout en bout qui le touche.
- Modifier la spécification pour qu'elle décrive le bug.
