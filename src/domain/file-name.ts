import type { Title } from "./title.ts";
import { UNTITLED } from "./title.ts";

export type FileName = string;

const EXTENSION = ".md";
const MAX_CHARACTERS = 100;
// Limite des disques : 255 octets. Marge pour « 2 »… « 101 » et l'extension : 200 octets suffixe compris.
const MAX_BYTES = 200;
const RESERVED_BYTES = " 101".length + EXTENSION.length;

const FORBIDDEN = /[/\\:*?"<>|\u0000-\u001f\u007f]/g;

const segmenter = new Intl.Segmenter("fr", { granularity: "grapheme" });
const byteLength = (text: string): number => new TextEncoder().encode(text).length;

function cut(text: string): string {
  let kept = "";
  let count = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (count === MAX_CHARACTERS || byteLength(kept + segment) > MAX_BYTES - RESERVED_BYTES) break;
    kept += segment;
    count += 1;
  }
  return kept;
}

/** Règle `note.nom-depuis-titre` : seul endroit qui déduit un nom de fichier d'un titre. */
export function fileNameFromTitle(title: Title): FileName {
  const spaced = title.normalize("NFC").replace(/\s+/g, " ");
  if (spaced.replace(FORBIDDEN, "").replace(/[\s.]/g, "") === "") return `${UNTITLED}${EXTENSION}`;
  const stem = cut(spaced.replace(FORBIDDEN, "-").trim().replace(/^\.+/, "").trim()).trim();
  return `${stem}${EXTENSION}`;
}

export function withSuffix(fileName: FileName, n: number): FileName {
  return `${fileName.slice(0, -EXTENSION.length)} ${n}${EXTENSION}`;
}

const canonical = (name: string): string => name.normalize("NFC").toLowerCase().normalize("NFC");

/** Seule fonction d'égalité des noms : forme Unicode composée, casse ignorée (`dossier.noms-uniques`). */
export function sameFileName(a: string, b: string): boolean {
  return canonical(a) === canonical(b);
}

/** Règle `note.fichier-markdown` (lecture) et `carnet.elements-caches-ignores`. */
export function isNoteFileName(name: string): boolean {
  return !name.startsWith(".") && name.toLowerCase().endsWith(EXTENSION);
}
