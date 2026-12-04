// Durcissement du serveur : chaque test prouve un comportement de sécurité ou de réponse que la mutation a montré non protégé.
import { createConnection } from "node:net";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NOTE_MAX_BYTES } from "../../src/domain/note-policy.ts";
import { startHttpServer } from "../../src/server/http-server.ts";
import { cleanSandboxes, makeSandbox, names } from "../infrastructure/disk.ts";
import { call, post, sameOrigin, startApp, stopApps } from "./app.ts";

afterEach(async () => {
  await stopApps();
  cleanSandboxes();
});

const BODY_LIMIT = 2 * NOTE_MAX_BYTES + 1024;
const WAIT_MS = 2000;

/** Parle au serveur par une prise brute ; rend ce qui est reçu, ou « timeout » après une durée maximale. */
function raw(port: number, send: string): Promise<string> {
  return new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    let received = "";
    const timer = setTimeout(() => {
      socket.destroy();
      resolve("timeout");
    }, WAIT_MS);
    socket.on("data", (chunk) => {
      received += chunk.toString();
      if (received.includes("\r\n\r\n")) {
        clearTimeout(timer);
        socket.destroy();
        resolve(received);
      }
    });
    socket.on("close", () => {
      clearTimeout(timer);
      resolve(received);
    });
    socket.on("error", () => undefined);
    socket.write(send);
  });
}

describe("POST /api/notes : en-têtes et corps", () => {
  // @spec notes.creer-note.demande-mal-formee
  it("accepte application/json avec une espace avant le point-virgule, et refuse un type qui ne commence pas par application/json", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const spaced = await post(app, { folder: "", text: "Courses" }, { ...sameOrigin(app), "content-type": "application/json ; charset=utf-8" });
    expect(spaced.status).toBe(201);
    const embedded = await post(app, { folder: "", text: "Autre" }, { ...sameOrigin(app), "content-type": "multipart/application/json" });
    expect([embedded.status, embedded.json]).toEqual([415, { error: "unsupported-media-type" }]);
    expect(names(notebook)).toEqual(["Courses.md"]);
  });

  // @spec notes.creer-note.demande-mal-formee
  it("refuse 400 un corps dont l'UTF-8 est invalide, sans rien créer", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const body = Uint8Array.from([...new TextEncoder().encode('{"folder":"","text":"a'), 0xff, ...new TextEncoder().encode('"}')]);
    const reply = await call(app, { method: "POST", path: "/api/notes", headers: sameOrigin(app), body });
    expect([reply.status, reply.json]).toEqual([400, { error: "invalid-request" }]);
    expect(names(notebook)).toEqual([]);
  });

  it("répond en JSON déclaré avec le jeu de caractères", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    expect((await post(app, { folder: "", text: "a" })).headers["content-type"]).toBe("application/json; charset=utf-8");
  });

  // @spec notes.creer-note.texte-trop-long
  it("lit un corps de la taille exacte de la limite (400 corps mal formé) et refuse un octet de plus (413), annoncé ou non", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    for (const extra of [{}, { "content-length": String(BODY_LIMIT) }]) {
      const exact = await call(app, { method: "POST", path: "/api/notes", headers: { ...sameOrigin(app), ...extra }, body: "x".repeat(BODY_LIMIT) });
      expect([extra, exact.status, exact.json]).toEqual([extra, 400, { error: "invalid-request" }]);
    }
    const over = await call(app, { method: "POST", path: "/api/notes", headers: { ...sameOrigin(app), "content-length": String(BODY_LIMIT + 1) }, body: "x".repeat(BODY_LIMIT + 1) });
    expect([over.status, over.json]).toEqual([413, { error: "too-large" }]);
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.creer-note.texte-trop-long
  it("refuse 413 dès l'annonce d'un corps trop gros, sans attendre son envoi", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const request = `POST /api/notes HTTP/1.1\r\nhost: 127.0.0.1:${app.port}\r\norigin: http://127.0.0.1:${app.port}\r\ncontent-type: application/json\r\ncontent-length: ${BODY_LIMIT + 1}\r\n\r\n`;
    expect((await raw(app.port, request)).split("\r\n")[0]).toBe("HTTP/1.1 413 Payload Too Large");
  });
});

describe("garde d'origine et réponses sans corps", () => {
  // @rule carnet.confinement
  it("laisse HEAD passer la garde d'origine comme une lecture (405 : la méthode n'est pas servie, pas 403)", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    for (const path of ["/api/notebook", "/api/notes"]) {
      const reply = await call(app, { method: "HEAD", path });
      expect([path, reply.status]).toEqual([path, 405]);
    }
  });

  it("répond sans corps, en texte, aux 404 et 405", async () => {
    const { notebook } = makeSandbox();
    const assets = new Map([["/page.css", { type: "text/css", body: "a{}" }]]);
    const app = await startApp(notebook, { assets });
    const replies = [
      await call(app, { path: "/api/notes" }),
      await call(app, { method: "POST", path: "/api/notebook", headers: sameOrigin(app), body: "{}" }),
      await call(app, { path: "/inconnu" }),
      await call(app, { method: "POST", path: "/page.css", headers: sameOrigin(app), body: "{}" }),
    ];
    expect(replies.map((r) => [r.status, r.text, r.headers["content-type"]])).toEqual([
      [405, "", "text/plain; charset=utf-8"],
      [405, "", "text/plain; charset=utf-8"],
      [404, "", "text/plain; charset=utf-8"],
      [405, "", "text/plain; charset=utf-8"],
    ]);
  });
});

describe("erreurs imprévues et arrêt", () => {
  const start = (overrides: Partial<Parameters<typeof startHttpServer>[0]> = {}) =>
    startHttpServer({
      showNotebook: async () => ({ ok: false, error: "read-failed" }),
      createNote: async () => ({ ok: false, error: "write-failed" }),
      assets: new Map(),
      port: 0,
      log: () => undefined,
      ...overrides,
    });
  const portOf = (app: Awaited<ReturnType<typeof start>>) => (app.server.address() as AddressInfo).port;

  it("journalise l'erreur imprévue et répond read-failed pour la lecture, write-failed ailleurs", async () => {
    const log = vi.fn();
    const app = await start({
      log,
      showNotebook: async () => {
        throw new Error("panne de lecture");
      },
      createNote: async () => {
        throw new Error("panne d'écriture");
      },
    });
    const port = portOf(app);
    try {
      const target = { port, address: "127.0.0.1", close: app.close };
      const read = await call(target, { path: "/api/notebook?x=1" });
      expect([read.status, read.json]).toEqual([500, { error: "read-failed" }]);
      const write = await post(target, { folder: "", text: "a" });
      expect([write.status, write.json]).toEqual([500, { error: "write-failed" }]);
      expect(log).toHaveBeenCalledWith("erreur imprévue : Error: panne de lecture");
      expect(log).toHaveBeenCalledWith("erreur imprévue : Error: panne d'écriture");
    } finally {
      await app.close();
    }
  });

  it("coupe la connexion, sans seconde réponse, quand l'erreur survient après l'envoi des en-têtes", async () => {
    const log = vi.fn();
    // Un corps qui n'est pas du texte fait échouer `res.end` après `writeHead`.
    const assets = new Map([["/cassee", { type: "text/plain", body: 5 as unknown as string }]]);
    const app = await start({ assets, log });
    try {
      const received = await raw(portOf(app), `GET /cassee HTTP/1.1\r\nhost: 127.0.0.1:${portOf(app)}\r\n\r\n`);
      expect(received).toBe("");
      expect(log).toHaveBeenCalledTimes(1);
    } finally {
      await app.close();
    }
  });

  it("s'arrête même avec une requête en cours de traitement, et refuse ensuite toute connexion", async () => {
    let started: () => void = () => undefined;
    const handling = new Promise<void>((resolve) => (started = resolve));
    // Le cas d'usage ne répond jamais : la requête reste en cours tant que le serveur ne coupe pas la connexion.
    const app = await start({ createNote: () => new Promise(() => started()) });
    const port = portOf(app);
    const open = createConnection({ host: "127.0.0.1", port });
    open.on("error", () => undefined);
    const body = '{"folder":"","text":"a"}';
    open.write(`POST /api/notes HTTP/1.1\r\nhost: 127.0.0.1:${port}\r\norigin: http://127.0.0.1:${port}\r\ncontent-type: application/json\r\ncontent-length: ${body.length}\r\n\r\n${body}`);
    await handling;
    const outcome = await Promise.race([app.close().then(() => "arrêté"), new Promise<string>((resolve) => setTimeout(() => resolve("timeout"), WAIT_MS))]);
    expect(outcome).toBe("arrêté");
    expect(await raw(port, "GET / HTTP/1.1\r\n\r\n")).toBe("");
    open.destroy();
  });
});
