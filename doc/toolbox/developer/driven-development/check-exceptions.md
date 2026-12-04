---
type: bonne_pratique
sujet: exceptions_aux_controles
date: 2026-12-04
origine: audits de contrôles contournés dans des projets développés par agents (2026)
voir_aussi:
  - development-workflow.md
  - ../testing/test-quality.md
---

# Exceptions aux contrôles

## L'idée

Désactiver une règle d'analyse, ignorer un test, exclure un fichier de la couverture : c'est parfois légitime. Mais une exception sans raison est un contrôle qui ne protège plus rien — et un agent qui veut un résultat vert la trouve vite. Une exception est donc une **décision écrite**, visible, et réexaminée.

## Ce qui compte comme exception

Désactivation d'une règle d'analyse statique ou de typage, test ignoré ou marqué « à passer », exclusion de couverture ou de mutation, règle d'architecture suspendue, alerte de dépendance écartée, contrôle de mise en forme ou de sécurité neutralisé, seuil abaissé.

Aussi : un **test qui se termine en silence** quand une ressource manque (modèle, service, fichier, variable d'environnement). Il passe sans rien vérifier et n'apparaît dans aucun inventaire. Il porte le même motif, et il est signalé comme « non exécuté » dans le résultat de la suite, jamais compté comme réussi.

## Les règles

### 1. Chaque exception porte son motif, à l'endroit exact

- Utiliser le mécanisme natif de l'outil quand il accepte une justification ; sinon un commentaire sur la ligne même.
- Le motif dit : quelle règle, sur quel périmètre, pourquoi concrètement, quel risque est accepté.
- Une exception temporaire dit aussi : condition de retrait et date de réexamen, au plus **90 jours**.
- Format du commentaire, à reprendre tel quel :
  ```
  exception: <règle> — <motif concret> — revoir: AAAA-MM-JJ
  ```
  `revoir:` est omis seulement pour une exception permanente justifiée.

### 2. Un contrôle refuse les exceptions sans motif

Dans le projet, à chaque commit et en CI :

- une exception sans motif, ou avec un motif vide, bloque ;
- une date de réexamen dépassée bloque ;
- le nombre d'exceptions par famille est affiché, et il ne dépasse jamais celui du point de départ de la branche sans décision écrite ;
- dans une liste d'exceptions propre à un contrôle (fichiers exclus, entrées tolérées), une ligne qui n'excepte plus rien **bloque** : elle doit être retirée.

Le contrôle distingue une vraie directive d'une simple mention dans un commentaire ou une documentation. Il est éprouvé : une exception sans motif échoue, une exception motivée passe, une mention ne déclenche rien.

Qui l'implémente :
- **Fourni par la boîte à outils** (`toolbox_checks.py exceptions`, lancé à chaque commit) : chaque ligne `exception:` placée juste après un marqueur de commentaire (`#`, `//`, `/*`, `*`, `--`, `;`, `<!--`) a une règle et un motif ; sa date de réexamen, si elle en a une, n'est pas dépassée et ne tombe pas à plus de 90 jours. Le nombre d'exceptions par règle est affiché. Les fichiers Markdown et `doc/` ne sont pas analysés : on y parle des exceptions, on n'y en déclare pas.
- **Écrit par le projet**, car propre aux outils de sa stack : chaque directive native (`# noqa`, `@ts-ignore`, `@Disabled`, exclusion de couverture…) porte une ligne `exception:` ; le nombre par famille ne dépasse pas celui du point de départ de la branche ; une ligne d'une liste d'exceptions qui n'excepte plus rien bloque.

### 3. Un plafond ne fait que descendre

Quand un défaut existe en nombre (textes écrits en dur, erreurs ignorées, avertissements), on ne l'interdit pas d'un coup : on fixe un **plafond égal au compte exact**, par module.

- Le contrôle bloque si le compte dépasse le plafond.
- Il bloque aussi si le compte est **inférieur** au plafond : celui qui fait baisser le compte abaisse le plafond dans le même changement. Le plafond ne remonte jamais sans décision écrite.
- Exemple réel : un plafond de 1 039 textes écrits en dur, ramené à 0 changement après changement.

### 4. Prouver qu'une exception sert encore

Le contrôle vérifie qu'un motif existe, pas que l'exception est encore nécessaire. À chaque revue de dérive, sur un échantillon (toutes les exceptions d'une famille, à tour de rôle) :

1. retirer l'exception dans une copie jetable ;
2. relancer le contrôle qu'elle neutralise ;
3. s'il passe encore, l'exception est supprimée ; sinon, le motif est confirmé ou précisé.

Un motif écrit par un agent sans confirmation (déduit du code, pas d'une décision) est marqué « à relire » jusqu'à ce qu'un humain ou le juge le confirme.

Exemple réel : 186 exceptions examinées, 12 supprimées car inutiles, 4 réduites.

### 5. Qui décide

- L'agent qui ajoute une exception ne la valide pas lui-même : le juge la vérifie dans la revue.
- Une exception touchant la **sécurité, l'intégrité des données, un contrat ou la livraison**, ou un seuil abaissé, exige une validation humaine, notée dans la proposition.
- Le contrôle vérifie la **présence** d'un motif, pas sa **pertinence** : la pertinence se juge en revue.

### 6. Retirer l'exception avec sa cause

Quand la cause disparaît, l'exception est retirée dans le même changement. Préférer corriger la cause à renouveler une exception.

## Erreurs à éviter

- `# noqa`, `@ts-ignore`, `@Disabled` sans explication.
- Un motif comme « faux positif » ou « temporaire » sans détail.
- Exclure un fichier de la couverture pour atteindre le seuil.
- Imposer zéro exception partout : on obtient des contournements cachés.
- Garder une exception « au cas où » après la disparition de sa cause.
- Un test qui fait `return` quand une ressource manque, sans être compté comme non exécuté.
