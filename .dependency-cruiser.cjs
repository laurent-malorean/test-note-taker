// Sens des dépendances autorisé : voir doc/architecture.md.
const LOCAL = "^src/";
module.exports = {
  forbidden: [
    {
      name: "metier-pur",
      comment: "Le métier n'importe ni cas d'usage, ni adaptateur, ni présentation, ni module système.",
      severity: "error",
      from: { path: "^src/domain/" },
      to: { pathNot: "^src/domain/" },
    },
    {
      name: "cas-d-usage-sans-adaptateur",
      comment: "Les cas d'usage n'importent que le métier ; stockage et horloge leur sont injectés.",
      severity: "error",
      from: { path: "^src/application/" },
      to: { pathNot: "^src/(domain|application)/" },
    },
    {
      name: "adaptateurs-sans-presentation",
      comment: "Les adaptateurs n'importent ni le serveur ni la page.",
      severity: "error",
      from: { path: "^src/infrastructure/" },
      to: { path: "^src/(server|web)/" },
    },
    {
      name: "page-isolee",
      comment: "La page du navigateur ne parle au serveur que par HTTP : elle n'importe que ses propres fichiers et le contrat.",
      severity: "error",
      from: { path: "^src/web/" },
      to: { pathNot: "^src/(web|contract)/" },
    },
    {
      name: "page-contrat-types-seulement",
      comment: "La page n'importe du contrat que des types (`import type`) : le navigateur ne charge jamais le contrat.",
      severity: "error",
      from: { path: "^src/web/" },
      to: { path: "^src/contract/", dependencyTypesNot: ["type-only"] },
    },
    {
      name: "contrat-sans-dependance",
      comment: "Le contrat (types des échanges HTTP) n'importe rien, pas même le métier.",
      severity: "error",
      from: { path: "^src/contract/" },
      to: { pathNot: "^src/contract/" },
    },
    {
      name: "serveur-sans-page",
      comment: "Le serveur n'importe pas le code de la page.",
      severity: "error",
      from: { path: "^src/server/" },
      to: { path: "^src/web/" },
    },
    { name: "pas-de-cycle", severity: "error", from: { path: LOCAL }, to: { circular: true } },
    { name: "import-introuvable", severity: "error", from: {}, to: { couldNotResolve: true } },
  ],
  options: {
    includeOnly: "^(src/|tests/|tools/[^/]+\\.ts$)",
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
  },
};
