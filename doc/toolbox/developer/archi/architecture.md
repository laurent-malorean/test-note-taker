---
type: bonne_pratique
sujet: architecture
date: 2026-12-04
origine: audits d'architecture de projets développés par agents (2026)
voir_aussi:
  - robustness.md
  - performance.md
  - ../security/code-security.md
  - ../security/dependencies.md
  - ../driven-development/development-workflow.md
  - ../../tools/agents/architect.md
---

# Architecture

## L'idée

L'architecture n'est pas le rangement des dossiers : c'est **qui a le droit de dépendre de qui**, **où vit chaque règle** et **ce que garantit chaque frontière**. Un agent qui ne connaît pas ces frontières crée une solution locale qui marche, puis une deuxième, différente, ailleurs. Les règles ci-dessous sont **obligatoires** ; la structure qui les réalise est choisie par le projet, la plus simple possible.

## Les règles

### 1. Le métier ne dépend de rien

- Quatre responsabilités, séparées dès qu'elles changent pour des raisons différentes : **métier** (règles, calculs, états), **cas d'usage** (orchestration d'une action), **adaptateurs** (stockage, réseau, fichiers, horloge, services externes), **présentation** (interface, API, ligne de commande).
- Sens des dépendances : présentation → cas d'usage → métier ; les adaptateurs implémentent des interfaces définies par le métier ou les cas d'usage. **Le métier n'importe jamais un adaptateur, un framework ou la présentation.**
- Horloge, stockage et réseau sont injectés : le métier se teste sans eux.
- Une abstraction n'est créée que si elle porte une frontière, une garantie ou une traduction de contrat. Pas d'interface « au cas où ».
- Un monolithe modulaire suffit tant qu'aucun besoin mesuré n'exige plus.

**Contrôle** (dépend de la stack, à brancher dans le projet) : un outil vérifie les imports interdits et les cycles à chaque commit. Il est éprouvé une fois : une dépendance interdite ajoutée volontairement dans une copie jetable doit le faire échouer.

### 2. Une règle métier, une seule implémentation

- Une action métier a **un seul cas d'usage**, quel que soit le point d'entrée : interface, API, import, traitement automatique, agent. Les points d'entrée ne font que traduire et appeler.
- Aucune règle métier n'est recopiée dans la présentation. Une validation anticipée côté interface est permise si elle est nommée comme telle et que le cas d'usage revalide.
- **Une règle appliquée à deux endroits a un test de concordance.** Quand une règle doit vivre deux fois sans pouvoir être générée d'une source unique (validation anticipée dans l'interface, deux langages, client et serveur), ses cas sont écrits **une fois**, dans un fichier de données commun (entrée, résultat attendu), et ce même fichier est joué par les tests des deux côtés. Un cas ajouté d'un côté s'applique à l'autre. Exemple réel : la règle des noms de dossier, appliquée dans l'écran et dans le cœur de l'application, avait divergé sans qu'aucun test ne le voie.
- Deux variantes légitimes portent deux noms distincts (exemple : « renommer » et « enregistrer automatiquement »).
- **Contrôle** : pour une règle critique, un test paramétré passe par **chaque point d'entrée** avec le même état initial et vérifie le même état final et les mêmes refus. Tout nouveau point d'entrée est ajouté à ce test.

### 3. Une règle existe seulement si elle est appliquée

Une fonction correcte et testée peut n'être jamais appelée. Pour chaque règle critique de l'ontologie :

- on sait **où** elle est appliquée (cas d'usage, transaction, type) ;
- un test d'intégration montre qu'une modification qui la viole est refusée sur l'état réellement enregistré ;
- supprimer l'appel au contrôle fait échouer au moins un test (à vérifier une fois, par mutation ciblée).

Préférer un type impossible à construire dans un état invalide à une vérification qu'on peut oublier.

### 4. Les frontières sont des contrats testés

- Chaque échange entre deux parties (API, messages, fichiers, base) a un **schéma de référence unique** : champs, types, erreurs, version.
- Distinguer champ absent, `null`, valeur vide et valeur inconnue.
- Les noms de stockage, de transport et du métier peuvent différer : la traduction est écrite à un seul endroit.
- **Contrôle** : un test envoie et relit le message exact par l'adaptateur réel, avec des caractères spéciaux et des tailles limites. Les doubles de test sont vérifiés contre le même contrat, pour ne pas accepter ce que le vrai système refuse.

### 5. Une source par information, et pas de code mort

- Chaque type, schéma, catalogue ou document normatif a **une seule source**. Une copie générée indique sa source et son générateur ; la régénérer ne produit aucun écart.
- Code non couvert par les tests ≠ code mort : voir « La couverture de tests » dans le flux de développement. Avant de supprimer, chercher les usages réels : imports, appels dynamiques, configuration, registres, scripts, consommateurs externes. Une recherche de texte seule ne suffit pas.
- À l'inverse, **du code appelé seulement par des tests** n'a aucun appelant de production : on compte les appelants hors tests. Une règle dans ce cas est une règle **non appliquée** (règle 3), à brancher ou à supprimer ; le reste est classé « à décider », jamais supprimé d'office. Exemple réel : une règle de nettoyage des références existait, testée, mais rien ne l'appelait.
- Un nom exporté que rien n'importe cesse d'être exporté.
- Supprimer un test n'est permis que si le comportement qu'il protège est supprimé aussi.

### 6. Découper par cohésion, pas par taille

- Un module regroupe ce qui change ensemble. Un fichier long n'est pas mauvais en soi ; un comportement dispersé dans dix petits fichiers l'est.
- Budgets de départ par fonction, que le projet peut ajuster par écrit : **complexité cognitive ≤ 15**, **paramètres ≤ 5**. Un dépassement est justifié dans le code, jamais contourné en fragmentant artificiellement.
- Signal d'alerte : une évolution ordinaire touche plus de **5 modules**. On cherche alors la règle dispersée.

### 7. Rendre les états explicites

- Les états d'un objet et leurs transitions sont un type explicite, pas une combinaison de booléens.
- Conflit, annulation, réponse périmée, réussite partielle : chacun est un état ou un résultat nommé.

### 8. Proportionner sans affaiblir

- Une nouvelle couche, base, file de messages ou plateforme n'est ajoutée qu'avec, dans la proposition : le problème observé, les solutions existantes, le coût de maintenance, la preuve attendue.
- Un projet petit garde toutes les garanties de sécurité et d'intégrité. Seuls les moyens changent.
- Le choix d'une bibliothèque suit `../security/dependencies.md`.

## Où l'écrire dans un projet

- `doc/architecture.md` : les responsabilités, le sens des dépendances autorisé, les contrats et leur source, les commandes de contrôle. **Une page.** Les règles métier restent dans l'ontologie.
- Un choix structurant est expliqué dans la rubrique « Décision » de la proposition du changement qui l'introduit ; l'index des décisions de l'ontologie permet de le retrouver.

## Erreurs à éviter

- Créer une interface pour chaque classe.
- Recopier une règle dans un deuxième point d'entrée « parce que c'est plus rapide ».
- Conclure qu'un code est mort parce qu'il n'est pas couvert.
- Croire qu'un schéma généré prouve que le message réel est correct.
- Découper un fichier pour passer un outil d'analyse.
