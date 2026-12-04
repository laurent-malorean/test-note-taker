import type { CreateNoteRequest } from "../contract/http-api.ts";

/** Forme exacte de la demande de création : un objet avec `folder` et `text`, deux chaînes. Champs en trop ignorés. */
export function parseCreateNoteRequest(raw: unknown): CreateNoteRequest | undefined {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return undefined;
  const { folder, text } = raw as Record<string, unknown>;
  if (typeof folder !== "string" || typeof text !== "string") return undefined;
  return { folder, text };
}
