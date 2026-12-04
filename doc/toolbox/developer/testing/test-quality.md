---
type: bonne_pratique
sujet: qualite_des_tests
date: 2026-12-04
origine: audits d'angles morts des tests et de mutation de projets développés par agents (2026)
voir_aussi:
  - ../driven-development/development-workflow.md
  - ../driven-development/check-exceptions.md
  - ../archi/robustness.md
---

# Qualité des tests

## L'idée

Le flux de développement fixe le TDD et les seuils de couverture et de mutation. Cette fiche dit **ce qu'un bon test doit prouver**, parce qu'un test vert, une couverture élevée et un identifiant `@spec` ne prouvent rien à eux seuls : un test peut exécuter le code sans rien vérifier, recopier l'implémentation, ou s'appuyer sur un double plus permissif que le vrai système. Avec des agents qui écrivent à la fois le code et les tests, ce risque est la règle, pas l'exception.

## Les règles

### 1. Chaque test a un oracle qui discrimine

- Le test vérifie un **effet observable** : résultat, refus, état enregistré, effets interdits absents, ordre des événements.
- L'attendu vient du critère d'acceptation ou d'un exemple approuvé, **jamais du code testé** (pas de calcul recopié dans le test).
- Question à se poser : ce test échouerait-il si la fonction renvoyait une valeur vide, ou ne faisait plus rien ? Si non, il ne prouve rien.
- Un refus se teste en vérifiant que **rien n'a changé** : données, index, journaux.
- Un test qui vérifie une constante non utilisée par le code, ou compare deux copies de la même valeur, est supprimé.

### 2. Le bon niveau pour chaque risque

- Règle de l'ontologie → test unitaire du métier.
- Critère d'acceptation → test du cas d'usage, par le vrai point d'entrée.
- Contrat entre deux parties → test avec l'adaptateur réel (voir `../archi/architecture.md`).
- Règle critique accessible par plusieurs points d'entrée → un test par point d'entrée.
- Format externe → tests générés par propriétés ; concurrence → horloge et ordonnancement contrôlés (voir `../archi/robustness.md`).
- Parcours critique → test de bout en bout, en nombre limité, sur l'application réellement construite.
- Résultat non binaire (recherche, classement, IA, temps de réponse) → corpus de référence versionné et mesure (pertinence, rappel, latence au 95ᵉ centile), comparée à la mesure précédente. Un seuil de pertinence est **calibré sur une mesure** : par exemple, juste au-dessus du meilleur score obtenu par des questions sans rapport (0,85 quand ce score vaut 0,842). L'écran distingue « rien de proche » de « liste coupée par la limite ».

### 3. Les doubles de test respectent le vrai contrat

Un faux stockage ou un faux service est vérifié contre le même contrat que l'adaptateur réel. Au moins un test d'intégration par adaptateur passe par le vrai.

Ce que les doubles cachent le plus souvent, d'après les bugs observés :

- **Les modes du transport réel.** Un contenu binaire, ou volumineux, est testé sur **chaque** mode de la plateforme réelle (par exemple un canal direct et son mode de repli). Exemple réel : un fichier binaire envoyé brut était perdu quand le transport basculait sur son second mode.
- **Les règles de la plateforme réelle** : politique de sécurité de la fenêtre, droits du système, sandbox. Un export qui sort vide sans erreur est un échec.
- **Les versions des outils externes.** Un outil externe est **sondé** sur ses capacités (option acceptée, version) au lieu d'être présumé ; un test couvre la version minimale et la plus récente supportées.
- **L'état global des bibliothèques** (cache, registre, journal global) qui fuit d'un test à l'autre : chaque test part d'un état connu.

### 4. Les fonctions transversales sont vérifiées

À chaque nouveau concept ou nouvelle fonction, passer en revue la liste : créer, lire, modifier, supprimer, restaurer, rechercher, ouvrir depuis une autre vue, référencer, exporter, importer, droits, modification externe. Chaque ligne est testée ou marquée « non applicable » avec sa raison, dans le plan de test.

### 5. Un verdict se lit sans ambiguïté

- Un test non exécuté n'est pas un test réussi. Le rapport montre le nombre de tests exécutés et les exclusions. Un test qui se termine en silence quand une ressource manque est une exception, déclarée comme telle (voir `../driven-development/check-exceptions.md`).
- Résultat de mutation : on rapporte séparément mutants détectés, survivants, non compilables et délais dépassés. Le pourcentage indique toujours son dénominateur.
- Un mutant survivant sur une règle critique bloque la livraison, sauf exception écrite (voir `../driven-development/check-exceptions.md`).
- Un test instable n'est ni relancé jusqu'au vert ni allongé : on cherche la cause. Un test qui passe au deuxième essai ne prouve pas que le premier échec était sans conséquence.
- Un verdict vaut pour une révision précise : il n'est pas réutilisé pour une autre.

### 6. Les contrôles eux-mêmes sont éprouvés

Un contrôle automatique (architecture, droits, vocabulaire, couverture) est une hypothèse tant qu'on ne l'a pas vu refuser une violation. À sa mise en place, puis à chaque modification : introduire une violation dans une copie jetable et vérifier qu'il échoue pour la bonne raison, et qu'un cas conforme passe.

L'outillage de test fait partie de ce qu'on éprouve : un cache incrémental qui garde un ancien verdict, deux exécutions parallèles qui partagent un dossier, un outil de mutation dont les mutants ne compilent pas donnent des résultats faux et verts. Règles de fiabilité de la mutation : voir « Le test de mutation » dans le flux de développement.

### 7. Tester ce que voit l'utilisateur

- Une interface se vérifie sur le **dessin réel** (taille, position, visibilité, possibilité de cliquer), pas sur la présence d'un élément dans la page.
- Un geste d'édition se vérifie par l'état du texte, du curseur et du focus **après** le geste, y compris sur un contenu vide.
- L'essai sur l'application réellement construite est rejoué après chaque refonte d'interface, pas seulement à la livraison. Exemple réel : non rejoué pendant une semaine de refonte, il échouait sur 5 scénarios de la branche principale.

## Ce que l'outil commun ne prouve pas

`toolbox_checks.py` vérifie que chaque critère a un test qui **cite** son identifiant. Il ne vérifie ni que ce test s'exécute, ni que son assertion est pertinente. C'est le rôle du juge (règles 1 à 3) et du test de mutation.

## Erreurs à éviter

- `assert result is not None` comme seule vérification d'un calcul.
- Recalculer l'attendu avec la même formule que le code.
- Un faux service qui accepte tout.
- Monter un seuil de couverture en ajoutant des tests sans assertion.
- Relancer la CI jusqu'à ce qu'un test instable passe.
