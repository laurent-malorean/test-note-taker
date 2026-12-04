import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_PORT, NOTEBOOK_NOT_FOUND, startApplication } from "../../src/server/main.ts";
import { cleanSandboxes, file, makeSandbox, names } from "../infrastructure/disk.ts";
import { call, post, sameOrigin } from "./app.ts";

const opened: Array<{ close(): Promise<void> }> = [];
afterEach(async () => {
  await Promise.all(opened.splice(0).map((app) => app.close()));
  cleanSandboxes();
});

async function launch(args: string[], env: Record<string, string | undefined> = { NOTES_PORT: "0" }) {
  const result = await startApplication(args, env, () => undefined);
  if (result.ok) opened.push(result.value);
  return result;
}

describe("lancement", () => {
  // @spec notes.afficher-carnet.carnet-introuvable
  it("refuse de démarrer sans chemin, avec un chemin absent ou qui n'est pas un dossier, et ne crée aucun dossier", async () => {
    const { root } = makeSandbox();
    file(join(root, "fichier.txt"), "x");
    const absent = join(root, "absent");
    for (const args of [[], [""], [absent], [join(root, "fichier.txt")], [join(absent, "profond")]]) {
      const result = await launch(args);
      expect([args, result]).toEqual([args, { ok: false, error: NOTEBOOK_NOT_FOUND }]);
    }
    expect(NOTEBOOK_NOT_FOUND).toBe("Carnet introuvable : indiquez le chemin d'un dossier existant");
    expect(existsSync(absent)).toBe(false);
    expect(names(root)).toEqual(["ailleurs", "fichier.txt", "Mes notes"].sort());
  });

  // @spec notes.afficher-carnet.carnet-choisi-au-lancement
  it("n'affiche que le carnet choisi et n'offre aucun moyen d'en changer", async () => {
    const { notebook, root } = makeSandbox();
    file(join(notebook, "Courses.md"), "Courses");
    file(join(root, "Voisine.md"), "Voisine");
    const result = await launch([notebook]);
    if (!result.ok) throw new Error(result.error);
    const app = { port: result.value.port, address: "127.0.0.1", close: result.value.close };
    const shown = await call(app, { path: "/api/notebook" });
    expect(shown.json).toEqual({ root: { path: "", name: "", folders: [], notes: [{ kind: "note", fileName: "Courses.md", title: "Courses" }] } });
    expect((await call(app, { method: "POST", path: "/api/notebook", headers: sameOrigin(app), body: JSON.stringify({ path: root }) })).status).toBe(405);
    const page = await call(app, { path: "/" });
    expect(page.status).toBe(200);
    expect(page.text).not.toMatch(/type="file"|webkitdirectory|<select/);
  });

  it("assemble les couches : une note créée par l'API est lue par l'API", async () => {
    const { notebook } = makeSandbox();
    const result = await launch([notebook]);
    if (!result.ok) throw new Error(result.error);
    const app = { port: result.value.port, address: "127.0.0.1", close: result.value.close };
    expect((await post(app, { folder: "", text: "Réunion\nOrdre du jour" })).status).toBe(201);
    expect(readFileSync(join(notebook, "Réunion.md"), "utf8")).toBe("Réunion\nOrdre du jour");
    const shown = await call(app, { path: "/api/notebook" });
    expect(shown.json).toMatchObject({ root: { notes: [{ kind: "note", fileName: "Réunion.md", title: "Réunion" }] } });
  });

  it("utilise le port fixe 4319 par défaut et refuse un port invalide ou déjà pris", async () => {
    const { notebook } = makeSandbox();
    expect(DEFAULT_PORT).toBe(4319);
    for (const NOTES_PORT of ["abc", "-1", "70000", "12.5", ""]) {
      const result = await launch([notebook], { NOTES_PORT });
      expect(result.ok ? "démarré" : result.error).toBe("Port invalide : indiquez un nombre entre 0 et 65535 dans NOTES_PORT");
    }
    const first = await launch([notebook], { NOTES_PORT: "0" });
    if (!first.ok) throw new Error(first.error);
    const taken = await launch([notebook], { NOTES_PORT: String(first.value.port) });
    expect(taken.ok ? "démarré" : taken.error).toBe(`Port ${first.value.port} déjà utilisé : fermez l'autre instance ou changez NOTES_PORT`);
  });

  it("démarre vraiment par la commande du script start, et refuse sans chemin avec le message attendu", async () => {
    const { notebook } = makeSandbox();
    const run = (args: string[], env: Record<string, string>) =>
      new Promise<{ code: number | null; out: string; err: string; stop(): void }>((resolve) => {
        const child = spawn("node", ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", "src/server/main.ts", ...args], { env: { ...process.env, ...env } });
        let out = "";
        let err = "";
        const answer = () => resolve({ code: child.exitCode, out, err, stop: () => child.kill() });
        child.stdout.on("data", (d: Buffer) => {
          out += d.toString();
          if (out.includes("http://127.0.0.1:")) answer();
        });
        child.stderr.on("data", (d: Buffer) => (err += d.toString()));
        child.on("close", answer);
      });
    const refused = await run([], { NOTES_PORT: "0" });
    expect(refused.code).toBe(1);
    expect(refused.err.trim()).toBe(NOTEBOOK_NOT_FOUND);
    const started = await run([notebook], { NOTES_PORT: "0" });
    try {
      expect(started.out).toMatch(/http:\/\/127\.0\.0\.1:\d+/);
    } finally {
      started.stop();
    }
  });
});
