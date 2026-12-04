import { defineConfig } from "vitest/config";

// Seuils du flux de développement : code métier 90/90 (domaine, cas d'usage, et aussi stockage disque et serveur, qui appliquent les règles critiques), reste du code 80/80.
const metier = { lines: 90, branches: 90, functions: 90, statements: 90 };

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "tools/*.ts"],
      reporter: ["text-summary", "json-summary"],
      thresholds: {
        lines: 80,
        branches: 80,
        functions: 80,
        statements: 80,
        "src/domain/**": metier,
        "src/application/**": metier,
        "src/infrastructure/**": metier,
        "src/server/**": metier,
      },
    },
  },
});
