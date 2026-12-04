import type { Result } from "./result.ts";
import { fail, ok } from "./result.ts";

/** Règle `note.taille-maximale` : 10 Mio en UTF-8. La limite de lecture du corps HTTP en est déduite. */
export const NOTE_MAX_BYTES = 10_485_760;

export type NoteText = string;
export type NewNoteError = "invalid-request" | "too-large" | "empty-note";

const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;
const ONLY_BLANKS = /^[ \t\r\n]*$/;

/** Règles `note.texte-non-vide` et `note.taille-maximale`, avant tout accès au disque. */
export function validateNewNote(text: string): Result<NoteText, NewNoteError> {
  if (LONE_SURROGATE.test(text)) return fail("invalid-request");
  if (new TextEncoder().encode(text).length > NOTE_MAX_BYTES) return fail("too-large");
  if (ONLY_BLANKS.test(text)) return fail("empty-note");
  return ok(text);
}

/** Règle `note.fichier-markdown` : seule fonction qui donne les octets écrits (UTF-8 sans marque, fins de ligne intactes). */
export function noteFileContent(text: NoteText): Uint8Array {
  return new TextEncoder().encode(text);
}
