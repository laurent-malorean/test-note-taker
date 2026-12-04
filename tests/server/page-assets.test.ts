import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { loadPageAssets } from "../../src/server/page-assets.ts";
import { cleanSandboxes, makeSandbox } from "../infrastructure/disk.ts";
import { call, sameOrigin, startApp, stopApps } from "./app.ts";

afterEach(async () => {
  await stopApps();
  cleanSandboxes();
});

function pageFolder(): { dir: URL; notebook: string } {
  const { root, notebook } = makeSandbox();
  const web = join(root, "web");
  mkdirSync(join(web, "sous-dossier"), { recursive: true });
  writeFileSync(join(web, "index.html"), "<!doctype html><title>x</title>");
  writeFileSync(join(web, "styles.css"), "body { margin: 0 }");
  writeFileSync(join(web, "app.ts"), 'import type { A } from "./types.ts";\nimport { b } from "./b.ts";\nexport const a: number = b;\nexport type T = A;\n');
  writeFileSync(join(web, "b.ts"), "export const b: number = 1;\n");
  writeFileSync(join(web, ".cache.ts"), "export const secret = 1;\n");
  writeFileSync(join(web, "notes.txt"), "pas servi");
  writeFileSync(join(web, "sous-dossier", "c.ts"), "export const c = 1;\n");
  return { dir: pathToFileURL(web + "/"), notebook };
}

describe("loadPageAssets", () => {
  it("prépare la liste fermée des fichiers de la page, types effacés", () => {
    const { dir } = pageFolder();
    const assets = loadPageAssets(dir);
    expect([...assets.keys()].sort()).toEqual(["/app.ts", "/b.ts", "/index.html", "/styles.css"]);
    expect(assets.get("/app.ts")?.type).toBe("text/javascript; charset=utf-8");
    expect(assets.get("/index.html")?.type).toBe("text/html; charset=utf-8");
    expect(assets.get("/styles.css")?.type).toBe("text/css; charset=utf-8");
    const code = assets.get("/app.ts")?.body ?? "";
    expect(code).toContain("export const a");
    expect(code).not.toContain(": number");
    expect(code).not.toContain("import type");
    expect(code).not.toContain("./types.ts");
    expect(code).toContain('import { b } from "./b.ts"');
    expect(assets.get("/styles.css")?.body).toBe("body { margin: 0 }");
  });
});

describe("service de la page", () => {
  it("sert la page, les modules en JavaScript et la feuille de style, avec les en-têtes de sécurité", async () => {
    const { dir, notebook } = pageFolder();
    const app = await startApp(notebook, { assets: loadPageAssets(dir) });
    const index = await call(app, { path: "/" });
    expect([index.status, index.headers["content-type"], index.text]).toEqual([200, "text/html; charset=utf-8", "<!doctype html><title>x</title>"]);
    const module = await call(app, { path: "/app.ts" });
    expect([module.status, module.headers["content-type"]]).toEqual([200, "text/javascript; charset=utf-8"]);
    expect(module.text).not.toContain(": number");
    expect((await call(app, { path: "/styles.css?v=1" })).headers["content-type"]).toBe("text/css; charset=utf-8");
    for (const reply of [index, module]) {
      expect(reply.headers["x-content-type-options"]).toBe("nosniff");
      expect(reply.headers["content-security-policy"]).toContain("default-src 'self'");
      expect(reply.headers["cache-control"]).toBe("no-store");
      expect(reply.headers["access-control-allow-origin"]).toBeUndefined();
    }
  });

  it("ne sert que les fichiers de la liste : 404 pour tout le reste, aucun chemin remontant", async () => {
    const { dir, notebook } = pageFolder();
    const app = await startApp(notebook, { assets: loadPageAssets(dir) });
    for (const path of ["/.cache.ts", "/notes.txt", "/sous-dossier/c.ts", "/../index.html", "/%2e%2e/index.html", "/..%2fapp.ts", "/app.ts/../../x", "/etc/passwd", "/index.html/", "/types.ts"]) {
      const reply = await call(app, { path });
      expect([path, reply.status]).toEqual([path, 404]);
    }
  });

  it("refuse 405 une méthode qui modifie sur un fichier de la page", async () => {
    const { dir, notebook } = pageFolder();
    const app = await startApp(notebook, { assets: loadPageAssets(dir) });
    expect((await call(app, { method: "DELETE", path: "/", headers: sameOrigin(app) })).status).toBe(405);
    expect((await call(app, { method: "POST", path: "/app.ts", headers: sameOrigin(app), body: "x" })).status).toBe(405);
  });
});
