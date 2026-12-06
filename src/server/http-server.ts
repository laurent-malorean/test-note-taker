import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { CreateNoteInput, CreateNoteError } from "../application/create-note.ts";
import type { CreateNoteRequest, CreateNoteResponse, ErrorBody, ErrorCode, NotebookResponse } from "../contract/http-api.ts";
import type { FolderTree, Note } from "../domain/note.ts";
import { NOTE_MAX_BYTES } from "../domain/note-policy.ts";
import type { Result } from "../domain/result.ts";
import type { PageAssets } from "./page-assets.ts";
import { parseCreateNoteRequest } from "./request-validation.ts";

export interface HttpDeps {
  showNotebook: () => Promise<Result<FolderTree, "read-failed">>;
  createNote: (input: CreateNoteInput) => Promise<Result<Note, CreateNoteError>>;
  assets: PageAssets;
  port: number;
  log: (message: string) => void;
}

export interface RunningServer {
  server: Server;
  close(): Promise<void>;
}

const STATUS: Readonly<Record<ErrorCode, number>> = {
  "invalid-request": 400,
  "outside-notebook": 400,
  "empty-note": 400,
  forbidden: 403,
  "folder-missing": 404,
  "too-large": 413,
  "unsupported-media-type": 415,
  "write-failed": 500,
  "read-failed": 500,
};

const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
};

/** Limite de lecture du corps : deux fois la taille d'une note (échappements JSON), plus 1 Kio. Jamais de CORS. */
const BODY_LIMIT = 2 * NOTE_MAX_BYTES + 1024;

function send(res: ServerResponse, status: number, type: string, body: string): void {
  res.writeHead(status, { ...SECURITY_HEADERS, "Content-Type": type });
  res.end(body);
}

const sendJson = (res: ServerResponse, status: number, body: unknown): void => send(res, status, "application/json; charset=utf-8", JSON.stringify(body));
const sendError = (res: ServerResponse, error: ErrorCode): void => sendJson(res, STATUS[error], { error } satisfies ErrorBody);

async function readBody(req: IncomingMessage): Promise<Buffer | "too-large"> {
  const announced = Number(req.headers["content-length"]);
  if (announced > BODY_LIMIT) return "too-large";
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > BODY_LIMIT) return "too-large";
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** La demande lue dans le corps, ou le code d'erreur à renvoyer (UTF-8 invalide, JSON invalide ou forme inattendue). */
function parseBody(body: Buffer): CreateNoteRequest | "invalid-request" {
  try {
    return parseCreateNoteRequest(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body))) ?? "invalid-request";
  } catch {
    return "invalid-request";
  }
}

async function createNoteRoute(req: IncomingMessage, res: ServerResponse, deps: HttpDeps): Promise<void> {
  // Un en-tête absent devient la chaîne « undefined », qui ne correspond pas non plus.
  if (!/^application\/json\s*(;|$)/i.test(String(req.headers["content-type"]))) return sendError(res, "unsupported-media-type");
  const body = await readBody(req);
  if (body === "too-large") return sendError(res, "too-large");
  const request = parseBody(body);
  if (typeof request === "string") return sendError(res, request);
  const result = await deps.createNote(request);
  if (!result.ok) return sendError(res, result.error);
  sendJson(res, 201, { note: result.value } satisfies CreateNoteResponse);
}

async function route(req: IncomingMessage, res: ServerResponse, deps: HttpDeps, allowedHosts: ReadonlySet<string>): Promise<void> {
  // Une seule garde pour toutes les routes : hôte pour toute requête, origine en plus pour toute requête qui modifie.
  const host = req.headers.host as string; // absent : `has(undefined)` est faux, refusé comme tout autre hôte
  if (!allowedHosts.has(host)) return sendError(res, "forbidden");
  const method = req.method as string; // toujours présent côté serveur
  const reads = method === "GET" || method === "HEAD";
  if (!reads && req.headers.origin !== `http://${host}`) return sendError(res, "forbidden");

  const path = (req.url as string).split("?")[0] as string; // `split` renvoie au moins un élément
  if (path === "/api/notes") {
    if (method !== "POST") return send(res, 405, "text/plain; charset=utf-8", "");
    return createNoteRoute(req, res, deps);
  }
  if (path === "/api/notebook") {
    if (method !== "GET") return send(res, 405, "text/plain; charset=utf-8", "");
    const tree = await deps.showNotebook();
    if (!tree.ok) return sendError(res, tree.error);
    return sendJson(res, 200, { root: tree.value } satisfies NotebookResponse);
  }
  const asset = deps.assets.get(path === "/" ? "/index.html" : path);
  if (asset === undefined) return send(res, 404, "text/plain; charset=utf-8", "");
  if (method !== "GET") return send(res, 405, "text/plain; charset=utf-8", "");
  send(res, 200, asset.type, asset.body);
}

/** Serveur local : écoute `127.0.0.1` seulement (`notes.refuser-hors-carnet.autre-machine`). Port 0 : un port libre. */
export async function startHttpServer(deps: HttpDeps): Promise<RunningServer> {
  let allowedHosts: ReadonlySet<string> = new Set();
  const server = createServer((req, res) => {
    route(req, res, deps, allowedHosts).catch((error: unknown) => {
      deps.log(`erreur imprévue : ${String(error)}`);
      if (res.headersSent) return res.destroy();
      sendError(res, (req.url as string).startsWith("/api/notebook") ? "read-failed" : "write-failed");
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(deps.port, "127.0.0.1", () => resolve());
  });
  const { port } = server.address() as AddressInfo;
  allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  return {
    server,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  };
}
