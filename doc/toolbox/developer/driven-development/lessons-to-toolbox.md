---
type: bonne_pratique
sujet: capitalisation_vers_la_boite_a_outils
date: 2026-12-04
voir_aussi:
  - bug-fixing.md
  - drift-review.md
---

# Remonter une leçon vers la boîte à outils

## L'idée

Une erreur trouvée dans un projet peut éviter la même erreur dans tous les autres. Mais tout ne doit pas remonter : une préférence de produit, un seuil propre au projet ou un incident isolé n'ont rien à faire dans les règles communes. Cette fiche dit quoi remonter, où, et comment, sans créer de doublon.

## Quand remonter

Une leçon remonte si les trois conditions sont vraies :

- **la cause est indépendante du projet** (pas liée à son métier, sa stack ou ses choix de produit) ;
- **elle est prouvée** : un bug reproduit, une mesure, un contrôle qui a échoué. Une hypothèse reste dans le projet ;
- **elle aurait évité un problème réel** dans au moins un projet.

## Où la mettre

Chaque information a un seul endroit. Dans l'ordre :

1. **Une règle existante couvre déjà le sujet** → l'enrichir là, plutôt qu'en ajouter une.
2. **Format, seuil, rôle ou étape du flux** → la fiche qui en est responsable (flux de développement, spécification, ontologie, équipe d'agents…).
3. **Comportement d'un agent** → sa définition dans `tools/agents/` (liste « Vérifie »).
4. **Contrôle vrai ou faux, sans interprétation, indépendant de la stack** → `tools/toolbox-checks/`, avec ses tests. Un contrôle qui demande d'interpréter va dans la liste de contrôle d'un agent, jamais dans le code.
5. **Ordre de démarrage d'un projet** → `project-bootstrap.md`.
6. Sinon, nouvelle fiche, un seul sujet.

## Comment

- Citer l'incident en une ou deux phrases, sans nom de client, sans données, sans secret, sans lien privé : la boîte à outils est publique.
- Écrire la règle pour qu'un projet l'applique sans autre contexte : règle explicite, seuil chiffré, exemple.
- Ne jamais copier les données, les choix de produit ou les seuils particuliers d'un projet.
- Ajouter une entrée au `CHANGELOG.md` de la boîte à outils, avec les actions à faire dans les projets, puis étiqueter la version (`vX.Y.Z`).
- Les projets existants ne sont pas modifiés en silence : chaque projet note la révision qu'il applique (`doc/toolbox/VERSION.json`) et décide quand il l'adopte, avec `tools/install/` (voir son README).

## Erreurs à éviter

- Ajouter une règle générale après un seul incident sans cause prouvée.
- Recopier une règle existante dans une nouvelle fiche.
- Mettre dans le code des contrôles une vérification qui demande du jugement.
