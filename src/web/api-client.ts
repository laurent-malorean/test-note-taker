// Appels HTTP vers le serveur local. `fetch` est injecté pour les tests.
import type { CreateNoteResponse, ErrorCode, FolderView, NotebookResponse } from "../contract/http-api.ts";
import type { SaveError } from "./messages.ts";
import type { SavedNote } from "./notebook-state.ts";

export type LoadResult = { ok: true; tree: FolderView } | { ok: false };
export type CreateResult = { ok: true; note: SavedNote } | { ok: false; error: SaveError };

export interface ApiClient {
  loadNotebook(): Promise<LoadResult>;
  createNote(folder: string, text: string): Promise<CreateResult>;
}

/** Délai maximal d'une création (texte jusqu'à 10 Mio). Le serveur n'annule pas une écriture commencée. */
const CREATE_TIMEOUT_MS = 30_000;

const CODES: readonly ErrorCode[] = ["invalid-request", "outside-notebook", "empty-note", "forbidden", "folder-missing", "too-large", "unsupported-media-type", "write-failed", "read-failed"];

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

function errorOf(body: unknown): SaveError {
  const code = isObject(body) ? body.error : undefined;
  return CODES.find((known) => known === code) ?? "write-failed";
}

export function createApiClient(fetchFn: typeof fetch, options: { timeoutMs?: number } = {}): ApiClient {
  const timeoutMs = options.timeoutMs ?? CREATE_TIMEOUT_MS;
  return {
    async loadNotebook() {
      try {
        const response = await fetchFn("/api/notebook");
        const body = (await readJson(response)) as Partial<NotebookResponse> | undefined;
        return response.ok && isObject(body?.root) ? { ok: true, tree: body.root } : { ok: false };
      } catch {
        return { ok: false };
      }
    },
    async createNote(folder, text) {
      try {
        const response = await fetchFn("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ folder, text }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        const body = await readJson(response);
        if (!response.ok) return { ok: false, error: errorOf(body) };
        const note = isObject(body) ? (body as Partial<CreateNoteResponse>).note : undefined;
        return isObject(note) ? { ok: true, note: note as unknown as SavedNote } : { ok: false, error: "write-failed" };
      } catch {
        return { ok: false, error: "network" };
      }
    },
  };
}
