---
type: bonne_pratique
sujet: architecture_de_l_interface
date: 2026-12-04
origine: audits de design system et de cohérence UX/UI de projets développés par agents (2026)
voir_aussi:
  - law-of-ui.md
  - ../../developer/archi/robustness.md
  - ../../tools/agents/designer.md
---

# Architecture de l'interface

## L'idée

Sans référence commune, chaque agent fabrique un bouton, une fenêtre, un espacement qui marche localement mais diffère de l'écran voisin. Harmoniser après coup demande une refonte. Les lois UI (`law-of-ui.md`) disent ce qui est bon pour l'œil ; cette fiche dit **comment organiser l'interface** pour que les agents assemblent des écrans cohérents sans qu'on valide chaque marge.

S'applique à tout projet qui a une interface. Le projet range ses valeurs (couleurs, typographies, espacements) dans ses constantes de design.

## Les règles

### 1. Quatre niveaux, définis avant les écrans

1. **Fondations** : tokens de couleur **sémantiques** (`danger`, `surface`, `texte-secondaire`…), typographie, espacements. Les composants utilisent les tokens sémantiques, jamais une couleur brute.
2. **Composants** : bouton, champ, fenêtre, menu… avec un nombre de variantes limité.
3. **Patrons d'écran** : liste et détail, création et modification, recherche et filtre, confirmation d'une action destructive, réglages, historique.
4. **Parcours** : navigation, hiérarchie des actions, retour.

On ne crée que ce que la prochaine fonction utilise : pas de galerie exhaustive sans usage.

### 2. Chaque composant a un contrat

Pour chaque composant : rôle, variantes, tailles, états (normal, survol, focus, pressé, désactivé, chargement, erreur), clavier, nom accessible, règles de placement. Un catalogue vivant montre tous les états. Les composants sont aussi testés dans les écrans, pas seulement isolés.

### 3. Chaque patron d'écran a un écran de référence

Pour chaque patron : rôle des zones, ordre des actions, mode d'ouverture (page, panneau, fenêtre), conservation du contexte, fermeture et retour, états vide, chargement et erreur. Un nouvel écran du même type reprend le patron. Un écart est justifié dans le plan d'interface.

### 4. La mise en page tient à toutes les tailles

- Définir les largeurs minimale, normale et maximale supportées, panneaux ouverts et fermés.
- Chaque zone est dimensionnée pour le **contenu attendu** (une ligne, un paragraphe, une liste longue), pas pour le minimum.
- Aucun contrôle essentiel recouvert, tronqué ou hors d'atteinte à une taille supportée, même avec des textes longs.
- Pas de positions absolues ni de seuils locaux de largeur.
- **Une fenêtre à onglets a une taille fixe**, calculée sur l'onglet le plus haut dans la langue la plus longue : elle ne change pas de taille en changeant d'onglet. Exemple réel : quatre correctifs successifs pour la taille d'une même fenêtre de réglages.
- **Une zone qui charge a une hauteur réservée** : l'arrivée du contenu ne déplace pas le reste.
- Un pictogramme a toujours une taille explicite.
- **Tests** : largeur minimale avec panneaux latéraux ouverts, fenêtre très grande, langue la plus longue, état de chargement, onglet le plus haut ; on mesure le dessin réel.

### 5. Accessibilité et traduction dès le premier écran

- Cible : **WCAG 2.2 niveau AA** pour le web ; l'équivalent de la plateforme sinon.
- Nom accessible pour chaque contrôle, focus visible, ordre de tabulation logique, cibles d'au moins **24 × 24 px** (**44 × 44 px** sur écran tactile), contraste d'au moins **4,5:1** pour le texte courant. L'information n'est jamais portée par la couleur seule.
- Tous les textes dans un catalogue de traduction ; dates et nombres par des formateurs communs ; pas de phrase construite par concaténation.
- **Noms accessibles uniques** sur un même écran : deux boutons « Fermer » se distinguent (« Fermer la recherche »). Ils servent aussi aux tests pour trouver les éléments.
- Chaque contrôle est atteignable à la touche Tab, sur chaque moteur de rendu supporté (certains sautent des contrôles par défaut).
- **Contrôles** : analyse automatique des noms accessibles (présents et uniques par écran) et des textes écrits en dur ; test au clavier ; pseudo-traduction (textes allongés de 30 %) pour vérifier la mise en page.

### 6. Une action, une identité

Chaque action métier a une entrée unique dans un catalogue de commandes : identifiant, libellé, icône, raccourci, condition de disponibilité, confirmation. Bouton, menu, raccourci et agent appellent la même commande. Contrôle automatique : pas de raccourci en double, pas de commande sans libellé.

Un raccourci clavier se choisit au-delà de l'absence de doublon :

- pas de conflit avec le système ni avec les logiciels courants de la plateforme ;
- utilisable sur les dispositions de clavier visées (AZERTY compris) : on raisonne sur la touche physique, pas sur le caractère ;
- sans effet quand le focus est dans un autre champ texte que celui qu'il vise ;
- une seule action quand il arrive par deux chemins (menu de l'application et fenêtre).

Le choix d'un raccourci est une décision humaine. Exemple réel : un même raccourci changé deux fois, d'abord pris par un logiciel tiers, puis inutilisable sur un clavier AZERTY.

Chaque action irréversible ou destructive (mise à la corbeille, suppression, écrasement) a une confirmation ou une annulation possible ; c'est écrit dans son entrée du catalogue.

### 7. L'interface ne porte pas de règle métier

L'interface gère l'affichage et les interactions. Les règles restent dans le métier. Après une opération, l'interface met à jour ses vues (onglets, listes, sélection) d'après les **effets réels** renvoyés par l'opération, jamais d'après sa propre déduction de ce qui a dû changer ; un affichage anticipé est corrigé d'après ce résultat. Les comportements asynchrones (double clic, réponse tardive, fermeture pendant un chargement) suivent `../../developer/archi/robustness.md`.

### 8. Tester l'interface réelle

- Un élément présent dans le DOM n'est pas forcément visible ni cliquable. Les parcours critiques sont testés sur l'application réellement construite, avec des données réalistes et des textes longs.
- Cet essai est rejoué à la livraison **et après chaque refonte d'interface** : une semaine de refonte sans essai a laissé 5 scénarios en échec sur la branche principale.
- Chaque geste d'édition a son critère : état du texte, du curseur et du focus après le geste, y compris sur un contenu vide.
- Captures de référence approuvées par un humain. Une capture modifiée n'est jamais acceptée automatiquement pour faire passer la CI.

### 9. Ce que l'agent décide seul, et ce qu'il ne décide pas

- **Seul** : un écran classique assemblé avec les composants et patrons existants.
- **Décision humaine** : nouvelle palette, nouvelle navigation, nouveau patron, nouveau geste, modification d'une fondation commune. Une courte charte de direction visuelle (ambiance, densité, exemples approuvés et contre-exemples) guide le reste.

### 10. Corriger la cause commune

Une même correction demandée sur deux écrans signale un défaut du composant, du patron ou d'un contrôle. On corrige le composant ou le patron, on ajoute un test qui protège tous les écrans, et on met à jour la référence. Voir aussi `../../developer/driven-development/bug-fixing.md`.

## Où l'écrire dans un projet

À l'emplacement des constantes de design et des lois UI indiqué dans le `CLAUDE.md` du projet : tokens, catalogue des composants, patrons d'écran et charte de direction visuelle.

## Erreurs à éviter

- Une couleur de palette utilisée directement pour un bouton de suppression.
- Un bouton-icône sans nom accessible.
- Une fenêtre de saisie de paragraphe qui n'affiche que quatre lignes.
- Corriger le même défaut écran par écran.
