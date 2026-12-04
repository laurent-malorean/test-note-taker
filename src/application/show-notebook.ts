import type { FolderTree, NoteEntry } from "../domain/note.ts";
import type { Result } from "../domain/result.ts";
import { fail, ok } from "../domain/result.ts";
import { titleOf } from "../domain/title.ts";
import type { NoteStore, RawFolder, RawNote } from "./note-store.ts";

function toEntry(raw: RawNote): NoteEntry {
  return raw.kind === "note" ? { kind: "note", fileName: raw.fileName, title: titleOf(raw.head) } : raw;
}

function toTree(raw: RawFolder): FolderTree {
  const tree: FolderTree = { path: raw.path, name: raw.name, folders: raw.folders.map(toTree), notes: raw.notes.map(toEntry) };
  if (raw.unreadable) tree.unreadable = true;
  return tree;
}

/** Cas d'usage « afficher le carnet » : lecture seule, le titre vient du métier (`note.titre-premiere-ligne`). */
export function makeShowNotebook(store: NoteStore): () => Promise<Result<FolderTree, "read-failed">> {
  return async () => {
    const raw = await store.readNotebook();
    return raw.ok ? ok(toTree(raw.value)) : fail(raw.error);
  };
}
