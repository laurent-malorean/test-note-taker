---
type: bonne_pratique
sujet: observabilite
date: 2026-12-04
origine: audits d'observabilité et de diagnostic de services développés par agents (2026)
voir_aussi:
  - ../archi/robustness.md
  - ../security/code-security.md
---

# Observabilité et diagnostic

## L'idée

Un processus qui tourne, une page qui répond ne prouvent pas que le logiciel fonctionne : la collecte peut être arrêtée depuis trois jours sans que personne ne le voie. Un logiciel doit **dire lui-même** ce qui marche, ce qui est dégradé et ce qui n'a pas été vérifié — sans exposer les données de ses utilisateurs.

S'applique à tout service permanent ou exposé, et à toute application qui fait des traitements en arrière-plan. Un outil local simple n'a besoin que des règles 2 et 3.

## Les règles

### 1. Un état de santé par fonction essentielle

- Lister les fonctions dont une panne demande une intervention : collecte, traitements de fond, stockage, services externes, index…
- Chacune a un état parmi **opérationnel**, **dégradé**, **indisponible**, **inconnu**, avec une raison stable.
- « Opérationnel » exige une observation réussie récente, dans un délai écrit. Sans observation, ou observation trop ancienne : **inconnu**, jamais opérationnel.
- Conserver la date du dernier succès, du dernier échec et la raison.
- Les tâches de fond sont surveillées : un arrêt, un retard ou un échec d'écriture est visible.
- Les sondes sont en lecture seule, bornées en durée, et n'aggravent pas une panne.
- Une alerte ne disparaît pas parce qu'on l'a lue : seulement quand la cause a disparu.

### 2. Des événements structurés et reliés

- Chaque événement contient au minimum : horodatage, niveau, composant, opération, résultat, code de raison, version du logiciel, durée.
- Une opération qui traverse plusieurs couches porte un **identifiant de corrélation** créé à son entrée et transmis partout, y compris aux traitements asynchrones. Cet identifiant n'est ni un secret ni une donnée personnelle.
- Les durées utilisent une horloge monotone. Une mesure absente n'est jamais affichée comme une durée nulle.
- Un événement normal n'est pas journalisé à chaque fois sur un système contraint : niveaux, agrégats et rétention adaptés.

### 3. Rien de sensible dans les journaux ni les diagnostics

- **Liste fermée** des champs autorisés dans un journal : codes, valeurs énumérées, nombres, messages fixes. Interdits : contenus utilisateur, chemins personnels, secrets, requêtes, erreurs brutes non nécessaires.
- Le masquage par motif est une seconde défense, pas une garantie : un secret inconnu peut avoir une forme banale.
- Journaux avec droits restreints, taille et durée de conservation bornées, rotation.
- Un diagnostic partageable est construit à partir des seuls champs autorisés (version, état des composants, événements récents, raisons). Sur un logiciel local, l'utilisateur le voit avant de l'envoyer ; rien n'est envoyé sans son accord.
- **Tests** : jeux piégés synthétiques (chemins, adresses, faux secrets, valeurs malformées) ; vérifier que rien d'interdit ne sort et que l'utile reste présent. Jamais de vrai secret dans un test.

### 4. Le diagnostic est éprouvé sur des pannes

- Pour chaque fonction essentielle, au moins **une panne simulée** : dépendance inaccessible, données périmées, disque plein, tâche arrêtée, réseau coupé, échec après un effet partiel.
- Le test vérifie : l'état affiché, la raison, l'absence de corruption et de fuite, le retour à la normale.
- Vérifier aussi le comportement quand l'écriture du journal elle-même échoue.
- Sur un matériel contraint ou un service permanent, mesurer sur la cible réelle : processeur, mémoire, écritures disque, latence. Une estimation ou une mesure de laboratoire ne remplace pas la mesure sur cible ; si la cible n'est pas disponible, la mesure est notée « non faite ».

## Où l'écrire dans un projet

`doc/observability.md`, une page : les fonctions essentielles et leurs états, le délai de fraîcheur de chacune, le schéma des événements, les champs autorisés, la durée de conservation.

## Erreurs à éviter

- Une route de santé qui renvoie « OK » dès que le processus répond.
- Afficher « opérationnel » faute d'information.
- Journaliser l'objet complet « pour déboguer ».
- Rendre publique une route de santé qui détaille l'infrastructure.
- Ajouter une plateforme de supervision avant d'avoir utilisé les mécanismes natifs.
