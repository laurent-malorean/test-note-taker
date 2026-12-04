---
type: bonne_pratique
sujet: contexte_des_agents
date: 2026-12-04
origine: audits de documentation, d'autonomie des agents et d'amnésie architecturale de projets développés par agents (2026)
voir_aussi:
  - agent-team.md
  - agent-practices.md
  - ../driven-development/project-bootstrap.md
---

# Donner le bon contexte aux agents

## L'idée

Un agent ne sait que ce qu'on lui donne. Trop peu, il invente ; trop, il se perd dans des textes redondants ou périmés. Le contexte d'un projet est un **actif versionné**, pas un texte refait à chaque demande : on écrit une fois ce qui reste stable, on décide explicitement ce qui relève du métier, du goût et du risque, et on délègue le reste dans ces rails.

## Les règles

### 1. Un manifeste court, un seul

Le `CLAUDE.md` du projet (ou `AGENTS.md`) est **le seul point d'entrée**. Il fait au plus **150 lignes**. Il est créé à l'installation à partir du modèle `tools/templates/project/CLAUDE.md`, puis rempli et tenu par le projet. Il contient :

- mission du logiciel et profil (outil local, application interactive, service exposé, données sensibles) ;
- révision de la boîte à outils appliquée (`doc/toolbox/VERSION.json`) et renvois vers les fiches copiées dans `doc/toolbox/` ;
- liens vers l'ontologie, les spécifications, `doc/architecture.md`, `doc/security.md`, `doc/observability.md` s'ils existent ;
- règles critiques et décisions réservées à l'humain ;
- commandes : contrôles rapides, suite complète, couverture, mutation, avec les seuils ;
- emplacement des lois UI et des constantes de design ;
- environnements et données de test ; droits de l'agent et limites.

Il renvoie vers les références, il ne les recopie pas. Un autre fichier d'agent éventuel renvoie vers lui.

### 2. Charger par fonction, pas tout le projet

- Pour une tâche, l'agent lit : le manifeste, l'extrait de spécification de la PR, les concepts de l'ontologie concernés, le code concerné. Il élargit seulement si une dépendance l'exige.
- La documentation est rangée par fonction : une fiche de spécification par grande fonction, l'ontologie découpée par domaine quand elle grossit.
- Une décision remplacée est marquée comme telle (statut « Remplacée par » dans l'index des décisions, « Autrefois » pour un mot) : elle n'est jamais lue comme une règle en vigueur.
- Rien d'indispensable ne vit seulement dans une conversation, une mémoire privée d'agent ou un secret.

### 3. Ce que l'agent décide seul, ce qu'il ne décide pas

- **Seul** : écran classique assemblé avec les composants et patrons existants ; cas d'usage dont les règles sont écrites ; nouveau point d'entrée qui réutilise une action existante ; remaniement sans changement de comportement ; documentation de ses choix.
- **Décision humaine** : ambiguïté métier ; changement de format de données, de propriété ou de droits ; palette, navigation, nouveau patron d'interface ; compromis de performance ; nouvelle dépendance structurante ; modification d'un seuil, d'un contrôle ou d'une règle.

Le manifeste du projet reprend cette liste et l'adapte. Un point hors délégation devient « À clarifier » et remonte.

### 4. Un humain peut reprendre sans l'IA

Le projet décrit, sans secret : installation depuis un clone propre, lancement, données de test, commandes de test et de livraison, retour arrière. Vérification : un clone neuf, sans fichier personnel ni cache, passe la suite complète en suivant uniquement cette description.

### 5. Les procédures récurrentes deviennent des compétences

Quand une même procédure revient (ajouter un point d'entrée, migrer un format, analyser les mutants survivants…), on l'écrit une fois comme compétence d'agent : déclencheur, sources à lire, étapes, décisions réservées, preuve de fin, conditions d'arrêt. Elle renvoie vers les règles au lieu de les recopier. Une compétence non utilisée depuis la dernière revue de dérive est supprimée.

### 6. Éprouver le contexte avec un agent neuf

Le contexte est bon si un agent **sans historique** retrouve la bonne règle et sa preuve. C'est l'examen « lisibilité » de la revue de dérive (`../driven-development/drift-review.md`). Ce qu'il ne trouve pas, ou trouve en hésitant, se corrige dans la référence responsable, pas dans le manifeste.

## Erreurs à éviter

- Coller toutes les fiches dans le manifeste.
- Laisser deux fichiers d'instructions se contredire.
- Répéter dans chaque demande des conventions déjà écrites.
- Juger l'autonomie d'un agent sur son nombre de commits ou sur ce qu'il déclare avoir fait.
