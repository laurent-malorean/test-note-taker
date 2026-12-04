# Définitions d'agents

Les cinq rôles de l'équipe d'agents, au format des sous-agents de Claude Code, indépendants de la stack. Pipeline, ordre et allègement : [agent-team.md](../../developer/ai-agent/agent-team.md).

- `qa.md` : critères manquants et plan de test en préparation (premier agent) ; vérifications manuelles en passe finale.
- `architect.md` : plan technique, puis passe légère de cohérence avec le plan d'interface.
- `designer.md` : plan d'interface.
- `developer.md` : seul à écrire le code, en TDD.
- `judge.md` : verdict sur le code, avec un regard neuf.

Ces définitions sont copiées telles quelles dans les projets, qui n'ont pas accès à la boîte à outils : elles contiennent donc tout ce dont l'agent a besoin. C'est la seule exception assumée à la règle « une information, un seul endroit ».

La session principale lance ces agents en suivant la commande `/change` (`tools/commands/change.md`), seul endroit qui décrit l'ordre du pipeline.

## Installer dans un projet

1. Installer la boîte à outils avec le script `tools/install/toolbox_install.py` (voir `tools/install/README.md`) : il copie ces fichiers (sauf ce README) dans `.claude/agents/`, avec la commande `/change`, les modèles, les contrôles communs et les fiches, et crée le `CLAUDE.md` du projet à partir de son modèle.
2. Activer le hook des contrôles communs.
3. Dans le `CLAUDE.md` du projet, indiquer :
   - les commandes de tests, de couverture et de mutation ;
   - les seuils (ceux du flux de développement, ou plus hauts) ;
   - l'emplacement des lois UI et des constantes de design ;
   - les décisions réservées à l'humain (voir [agent-context.md](../../developer/ai-agent/agent-context.md)).
4. Éprouver le juge sur une PR avec des défauts connus et une PR saine (voir [agent-team.md](../../developer/ai-agent/agent-team.md), « Éprouver le juge »).
