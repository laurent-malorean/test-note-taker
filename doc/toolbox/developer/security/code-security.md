---
type: bonne_pratique
sujet: securite_du_code
date: 2026-12-04
origine: audits de frontières, de droits des agents et d'installation de projets développés par agents (2026)
voir_aussi:
  - dependencies.md
  - ../archi/architecture.md
  - ../archi/robustness.md
  - ../operations/observability.md
---

# Sécurité du code

## L'idée

La sécurité se vérifie **dans le système**, pas dans une consigne. Une instruction donnée à un agent n'est pas une protection ; un contrôle dans l'interface non plus. Chaque règle ci-dessous est **obligatoire**, même sur un petit projet : seul le moyen de la réaliser s'adapte. Les bibliothèques ont leur propre fiche : `dependencies.md`.

## Les règles

### 1. Chaque accès passe par un contrôle sur la ressource réelle

- Toute lecture, écriture, suppression, déplacement ou export vérifie que l'utilisateur a le droit **sur cette ressource**, à chaque opération, côté serveur ou dans le cas d'usage — jamais seulement dans l'interface.
- Refus par défaut : ce qui n'est pas explicitement autorisé est refusé.
- Un seul mécanisme de résolution des droits, pas une copie par adaptateur.
- **Fichiers** : vérifier le chemin réel, pas le chemin écrit. Traiter liens symboliques, `..`, casse, fichiers temporaires, et le changement entre la vérification et l'usage ; créer en mode exclusif.
- **Objets distants** : vérifier l'appartenance à chaque opération, y compris pièces jointes, historique, import et export.
- **Tests** : un test de refus par voie d'accès. Il vérifie que rien n'a changé et que rien n'a fuité, pas seulement le code d'erreur.
- Une défaillance du contrôle de droits est un refus, jamais une autorisation.

### 2. Les droits des agents sont limités par le système

- Un agent, un outil ou un document importé peut provoquer une action imprévue. La politique s'applique **hors du modèle** : droits minimaux par identité et par périmètre, révocables.
- Les données externes (documents, pages web, réponses d'API) ne sont jamais des instructions.
- Les actions sensibles ou destructives demandent une confirmation, selon le risque.
- **Tests** : clé invalide ou révoquée, autre périmètre, sous-agent, nouvelle intégration. Taille, durée et nombre d'appels sont bornés.

### 3. Les entrées sont validées à la frontière

- Toute donnée qui entre (requête, fichier, message, variable d'environnement) est validée contre son contrat avant d'atteindre le métier : type, taille maximale, format, valeurs permises.
- Requêtes paramétrées, jamais de texte concaténé dans une requête, une commande système ou un chemin.
- Les erreurs renvoyées à l'extérieur sont des codes et messages prévus, jamais une trace brute.

### 4. Secrets et données sensibles

- Aucun secret dans le code, les tests, les journaux, les captures, les artefacts de build ni le contexte des agents. Ils viennent du stockage sécurisé de la plateforme ou de variables d'environnement.
- Les tests ordinaires tournent **sans aucun secret réel**.
- Inventaire des données sensibles : où elles sont stockées et copiées (caches, journaux, sauvegardes, fichiers temporaires), combien de temps, comment elles sont purgées. Ce que la suppression ne couvre pas (sauvegardes, services externes) est écrit.
- Aucune donnée personnelle dans les journaux (voir `../operations/observability.md`).
- **Contrôle** : un détecteur de secrets tourne à chaque commit et en CI. `.gitignore` n'est pas une protection : on vérifie aussi les artefacts produits.

### 5. Installation, mise à jour et exploitation

- Installer ou mettre à jour exige souvent plus de droits que le logiciel lui-même : ces étapes sont réduites au strict nécessaire et listées.
- Ne jamais exécuter le programme avec des droits élevés pour le tester ou lire sa version.
- Le service ne peut pas modifier son propre exécutable ni sa configuration de lancement.
- Les fichiers téléchargés (modèles, binaires, ressources) sont vérifiés : origine et empreinte.
- Derrière un proxy, les en-têtes transmis par le client ne prouvent rien : la frontière de confiance est écrite.
- Une exposition réseau, un contournement d'authentification ou un droit supplémentaire est une décision écrite dans la proposition, validée par un humain.
- **Tests** : installation et mise à jour dans un environnement isolé, avec permissions incorrectes et configuration invalide. Une option de durcissement configurée mais inactive ne compte pas.

### 6. Livraison traçable

- Versions des outils de build épinglées ; dépendances verrouillées (`dependencies.md`).
- Signature quand la plateforme le demande. Chaque livraison est reliée à sa révision.
- L'installation réelle est testée sur les cibles annoncées, pas seulement la construction de l'artefact.

## Ce qui reste une décision humaine

Le modèle de menace, l'exposition réseau, les politiques de droits, les formats de données persistants et l'acceptation d'un risque. Un agent les propose ; il ne les tranche pas.

## Où l'écrire dans un projet

`doc/security.md`, une page : les données sensibles et où elles vivent, les acteurs et leurs droits, les frontières de confiance, les actions irréversibles, les risques acceptés et par qui.

## Erreurs à éviter

- Masquer un bouton au lieu de refuser l'action côté serveur.
- Vérifier un chemin avant de résoudre les liens symboliques.
- Écrire « l'agent ne doit pas supprimer » dans une consigne au lieu de lui retirer le droit.
- Tester un refus sur le seul code d'erreur.
- Rendre une route publique pour faciliter un test.
