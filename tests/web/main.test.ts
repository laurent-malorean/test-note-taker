import { afterEach, describe, expect, it, vi } from "vitest";
import { FakeDocument, FakeWindow } from "./fake-dom.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("entrée de la page dans le navigateur", () => {
  it("démarre la page dans le point d'ancrage #app et lit le carnet", async () => {
    const doc = new FakeDocument();
    const app = doc.createElement("div");
    app.id = "app";
    doc.root = app;
    const urls: string[] = [];
    vi.stubGlobal("window", new FakeWindow());
    vi.stubGlobal("document", doc);
    vi.stubGlobal("fetch", async (url: string) => {
      urls.push(url);
      return new Response(JSON.stringify({ root: { path: "", name: "", folders: [], notes: [] } }), { status: 200 });
    });
    await import("../../src/web/main.ts");
    expect(urls).toEqual(["/api/notebook"]);
    expect(app.textContent).toContain("Nouvelle note");
  });

  it("échoue clairement quand le point d'ancrage est absent", async () => {
    const doc = new FakeDocument();
    vi.stubGlobal("window", new FakeWindow());
    vi.stubGlobal("document", doc);
    await expect(import("../../src/web/main.ts")).rejects.toThrow("Point d'ancrage #app absent de la page");
  });
});
