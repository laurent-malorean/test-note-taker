import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PORT, NOTEBOOK_NOT_FOUND, isEntryPoint, launchIfEntryPoint, runCommandLine, startApplication } from "../../src/server/main.ts";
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

  it("annonce l'adresse réelle du serveur démarré", async () => {
    const { notebook } = makeSandbox();
    const result = await launch([notebook]);
    if (!result.ok) throw new Error(result.error);
    expect(result.value.url).toBe(`http://127.0.0.1:${result.value.port}/`);
  });

  it("sans NOTES_PORT, vise le port 4319 ; avec 65535, accepte la borne haute", async () => {
    const { notebook } = makeSandbox();
    // Le port peut être pris par une autre instance : le message « déjà utilisé » prouve aussi que le port a été compris.
    for (const [env, port] of [[{}, 4319], [{ NOTES_PORT: "65535" }, 65535]] as const) {
      const result = await launch([notebook], env);
      expect(result.ok ? result.value.port : result.error).toBe(result.ok ? port : `Port ${port} déjà utilisé : fermez l'autre instance ou changez NOTES_PORT`);
    }
  });

  it("relance telle quelle une erreur de démarrage qui n'est pas un port pris", async (ctx) => {
    const { notebook } = makeSandbox();
    if (process.platform === "win32" || (typeof process.getuid === "function" && process.getuid() === 0)) ctx.skip();
    // Port 1 : réservé, refusé aux utilisateurs ordinaires (EACCES) ; si la machine l'autorise, le test n'a pas d'objet.
    const attempt = await launch([notebook], { NOTES_PORT: "1" }).then(
      (result) => (result.ok ? "démarré" : `refus : ${result.error}`),
      (error: NodeJS.ErrnoException) => error.code,
    );
    if (attempt === "démarré") ctx.skip();
    expect(attempt).toBe("EACCES");
  });
});

describe("ligne de commande", () => {
  it("reconnaît un lancement direct et seulement lui", () => {
    const file = join(process.cwd(), "src/server/main.ts");
    const url = pathToFileURL(file).href;
    expect(isEntryPoint(file, url)).toBe(true);
    expect(isEntryPoint(join(process.cwd(), "autre.ts"), url)).toBe(false);
    expect(isEntryPoint(undefined, url)).toBe(false);
  });

  it("annonce le carnet et l'adresse, et ne fixe aucun code de sortie, quand le démarrage réussit", async () => {
    const { notebook } = makeSandbox();
    const out = vi.fn();
    const err = vi.fn();
    const { exitCode, close } = await runCommandLine([notebook], { NOTES_PORT: "0" }, { out, err });
    if (close) opened.push({ close });
    expect(exitCode).toBeUndefined();
    expect(close).toBeTypeOf("function");
    expect(err).not.toHaveBeenCalled();
    const message = String(out.mock.calls[0]?.[0]);
    expect(message).toMatch(new RegExp(`^Carnet : ${notebook.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\nOuvrez http://127\\.0\\.0\\.1:\\d+/$`));
    const port = Number(/:(\d+)\/$/.exec(message)?.[1]);
    const shown = await call({ port, address: "127.0.0.1", close: async () => undefined }, { path: "/api/notebook" });
    expect(shown.status).toBe(200);
    // Arrêt du serveur lancé : on le referme par une seconde application sur le même port, qui doit être refusée tant qu'il tourne.
    expect((await launch([notebook], { NOTES_PORT: String(port) })).ok).toBe(false);
  });

  it("écrit le refus sur la sortie d'erreur et rend le code 1", async () => {
    const out = vi.fn();
    const err = vi.fn();
    expect(await runCommandLine([], {}, { out, err })).toEqual({ exitCode: 1 });
    expect(err).toHaveBeenCalledWith(NOTEBOOK_NOT_FOUND);
    expect(out).not.toHaveBeenCalled();
  });
});

describe("lancement direct du fichier", () => {
  const file = join(process.cwd(), "src/server/main.ts");
  const url = pathToFileURL(file).href;
  const proc = (argv: string[], env: Record<string, string>) => ({ argv, env, exitCode: 7 as number | string | null | undefined });

  it("ne démarre rien et ne touche pas au code de sortie quand le fichier est seulement importé", async () => {
    const { notebook } = makeSandbox();
    const log = vi.fn();
    const error = vi.fn();
    const fake = proc(["node", join(process.cwd(), "autre.ts"), notebook], { NOTES_PORT: "0" });
    expect(await launchIfEntryPoint(fake, url, { log, error })).toBeUndefined();
    expect(fake.exitCode).toBe(7);
    expect(log).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it("démarre avec les arguments qui suivent le fichier et l'environnement du processus, et annonce l'adresse", async () => {
    const { notebook } = makeSandbox();
    const log = vi.fn();
    const error = vi.fn();
    const fake = proc(["node", file, notebook], { NOTES_PORT: "0" });
    const result = await launchIfEntryPoint(fake, url, { log, error });
    if (result?.close) opened.push({ close: result.close });
    expect(result?.close).toBeTypeOf("function");
    expect(fake.exitCode).toBeUndefined();
    expect(String(log.mock.calls[0]?.[0])).toContain(`Carnet : ${notebook}`);
    expect(error).not.toHaveBeenCalled();
  });

  it("écrit le refus sur la sortie d'erreur et fixe le code de sortie 1", async () => {
    const log = vi.fn();
    const error = vi.fn();
    const fake = proc(["node", file], {});
    await launchIfEntryPoint(fake, url, { log, error });
    expect(fake.exitCode).toBe(1);
    expect(error).toHaveBeenCalledWith(NOTEBOOK_NOT_FOUND);
    expect(log).not.toHaveBeenCalled();
  });
});
