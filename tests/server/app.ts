// Outils de test : un vrai serveur sur un port libre, avec de vraies requêtes HTTP.
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { makeCreateNote } from "../../src/application/create-note.ts";
import { makeShowNotebook } from "../../src/application/show-notebook.ts";
import { FileSystemNoteStore } from "../../src/infrastructure/file-system-note-store.ts";
import type { FsOps } from "../../src/infrastructure/file-system-note-store.ts";
import { startHttpServer } from "../../src/server/http-server.ts";
import type { PageAssets } from "../../src/server/page-assets.ts";
import { realOps } from "../infrastructure/disk.ts";

export interface RunningApp {
  port: number;
  address: string;
  close(): Promise<void>;
}

const running: RunningApp[] = [];

export async function startApp(notebook: string, options: { fs?: FsOps; assets?: PageAssets; createNote?: ReturnType<typeof makeCreateNote> } = {}): Promise<RunningApp> {
  const store = new FileSystemNoteStore(notebook, options.fs ?? realOps, () => undefined);
  const app = await startHttpServer({
    showNotebook: makeShowNotebook(store),
    createNote: options.createNote ?? makeCreateNote(store),
    assets: options.assets ?? new Map(),
    port: 0,
    log: () => undefined,
  });
  const info = app.server.address() as AddressInfo;
  const handle: RunningApp = { port: info.port, address: info.address, close: app.close };
  running.push(handle);
  return handle;
}

export async function stopApps(): Promise<void> {
  await Promise.all(running.splice(0).map((app) => app.close()));
}

export interface Reply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  text: string;
  json: unknown;
}

export interface Call {
  method?: string;
  path: string;
  headers?: Record<string, string>;
  body?: string | Uint8Array;
}

const ignoreSocketError = (): void => undefined;

/** Envoie une vraie requête ; `Host` et `Origin` sont ceux que l'appelant fixe. */
export function call(app: RunningApp, { method = "GET", path, headers = {}, body }: Call): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const req = request({ host: "127.0.0.1", port: app.port, method, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        let json: unknown = undefined;
        try {
          json = JSON.parse(text);
        } catch {
          json = undefined;
        }
        resolve({ status: res.statusCode ?? 0, headers: res.headers, text, json });
      });
    });
    // Le serveur peut répondre avant d'avoir lu tout le corps : l'écriture interrompue n'est pas l'échec du test.
    req.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code !== "EPIPE" && error.code !== "ECONNRESET") reject(error);
    });
    req.on("socket", (socket) => socket.listeners("error").includes(ignoreSocketError) || socket.on("error", ignoreSocketError)); // même cas : le serveur ferme avant la fin de l'envoi
    if (body !== undefined) req.write(body);
    req.end();
  });
}

export const sameOrigin = (app: RunningApp): Record<string, string> => ({
  host: `127.0.0.1:${app.port}`,
  origin: `http://127.0.0.1:${app.port}`,
  "content-type": "application/json",
});

export const post = (app: RunningApp, payload: unknown, headers: Record<string, string> = sameOrigin(app)): Promise<Reply> =>
  call(app, { method: "POST", path: "/api/notes", headers, body: typeof payload === "string" ? payload : JSON.stringify(payload) });
