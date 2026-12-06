import { describe, expect, it } from "vitest";
import { createApiClient } from "../../src/web/api-client.ts";

const json = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("createNote", () => {
  // @spec notes.creer-note.dans-un-dossier
  it("envoie le dossier et le texte tels quels en JSON, et renvoie la note créée", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const fetchFn = async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return json(201, { note: { folder: "Travail", fileName: "Réunion 2.md", title: "Réunion" } })();
    };
    const client = createApiClient(fetchFn as unknown as typeof fetch);
    const result = await client.createNote("Travail", "Réunion\n  Ordre du jour\t");
    expect(result).toEqual({ ok: true, note: { folder: "Travail", fileName: "Réunion 2.md", title: "Réunion" } });
    expect(calls[0]?.url).toBe("/api/notes");
    expect(calls[0]?.init.method).toBe("POST");
    expect(calls[0]?.init.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({ folder: "Travail", text: "Réunion\n  Ordre du jour\t" });
  });

  it("traduit chaque code d'erreur du serveur", async () => {
    const cases: Array<[number, string]> = [[400, "invalid-request"], [400, "outside-notebook"], [400, "empty-note"], [403, "forbidden"], [404, "folder-missing"], [413, "too-large"], [415, "unsupported-media-type"], [500, "write-failed"], [500, "read-failed"]];
    for (const [status, error] of cases) {
      const client = createApiClient(json(status, { error }) as unknown as typeof fetch);
      expect(await client.createNote("", "a")).toEqual({ ok: false, error });
    }
  });

  it("traite une réponse inattendue comme un échec d'écriture", async () => {
    for (const fn of [json(502, { error: "inconnu" }), json(500, null), json(201, { note: 5 }), json(201, {}), async () => new Response("pas du json", { status: 500 }), async () => new Response("pas du json", { status: 201 })]) {
      expect(await createApiClient(fn as unknown as typeof fetch).createNote("", "a")).toEqual({ ok: false, error: "write-failed" });
    }
  });

  it("signale network quand le serveur est injoignable", async () => {
    const client = createApiClient((async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch);
    expect(await client.createNote("", "a")).toEqual({ ok: false, error: "network" });
  });

  // @spec notes.creer-note.reponse-lente
  it("abandonne après le délai maximal et signale network, même si la réponse n'arrive jamais", async () => {
    let aborted = false;
    const never = (_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => {
          aborted = true;
          reject(init.signal?.reason);
        });
      });
    const client = createApiClient(never as unknown as typeof fetch, { timeoutMs: 5 });
    expect(await client.createNote("", "a")).toEqual({ ok: false, error: "network" });
    expect(aborted).toBe(true);
  });

  it("utilise 30 s par défaut", async () => {
    let signal: AbortSignal | null | undefined;
    const client = createApiClient((async (_url: string, init: RequestInit) => {
      signal = init.signal;
      return json(201, { note: { folder: "", fileName: "a.md", title: "a" } })();
    }) as unknown as typeof fetch);
    await client.createNote("", "a");
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal?.aborted).toBe(false);
  });
});

describe("loadNotebook", () => {
  // @spec notes.afficher-carnet.arborescence
  it("renvoie l'arborescence", async () => {
    const root = { path: "", name: "", folders: [], notes: [{ kind: "note", fileName: "a.md", title: "A" }] };
    const urls: string[] = [];
    const client = createApiClient((async (url: string) => {
      urls.push(url);
      return json(200, { root })();
    }) as unknown as typeof fetch);
    expect(await client.loadNotebook()).toEqual({ ok: true, tree: root });
    expect(urls).toEqual(["/api/notebook"]);
  });

  it("signale un échec : code d'erreur, réponse inattendue ou serveur injoignable", async () => {
    for (const fn of [json(500, { error: "read-failed" }), json(200, {}), json(200, { root: "x" }), async () => new Response("<html>", { status: 200 }), async () => {
      throw new TypeError("Failed to fetch");
    }]) {
      expect(await createApiClient(fn as unknown as typeof fetch).loadNotebook()).toEqual({ ok: false });
    }
  });
});
