import { chooseFileName } from "../domain/choose-file-name.ts";
import type { FolderPath } from "../domain/folder-path.ts";
import { parseFolderPath } from "../domain/folder-path.ts";
import { fileNameFromTitle } from "../domain/file-name.ts";
import type { Note } from "../domain/note.ts";
import { noteFileContent, validateNewNote } from "../domain/note-policy.ts";
import type { NewNoteError } from "../domain/note-policy.ts";
import type { Result } from "../domain/result.ts";
import { fail, ok } from "../domain/result.ts";
import { titleOf } from "../domain/title.ts";
import type { NoteStore } from "./note-store.ts";

export type CreateNoteError = NewNoteError | "outside-notebook" | "folder-missing" | "write-failed";

export interface CreateNoteInput {
  folder: string;
  text: string;
}

const MAX_ATTEMPTS = 100;

/**
 * Cas d'usage « créer une note ». Les créations passent une par une (file) : « lister les noms, choisir,
 * créer » est d'un seul tenant pour tout ce qui passe par ce processus. Contre un autre logiciel, le dernier
 * rempart est la création exclusive du stockage.
 */
export function makeCreateNote(store: NoteStore): (input: CreateNoteInput) => Promise<Result<Note, CreateNoteError>> {
  let queue: Promise<unknown> = Promise.resolve();

  async function create(folder: FolderPath, text: string): Promise<Result<Note, CreateNoteError>> {
    const names = await store.listNames(folder);
    if (!names.ok) return fail(names.error === "io-failed" ? "write-failed" : names.error);
    const taken = [...names.value];
    const title = titleOf(text);
    const wanted = fileNameFromTitle(title);
    const content = noteFileContent(text);
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const fileName = chooseFileName(wanted, taken);
      const created = await store.createExclusive(folder, fileName, content);
      if (!created.ok) return fail(created.error === "io-failed" ? "write-failed" : created.error);
      if (created.value === "created") return ok({ folder, fileName, title });
      taken.push(fileName);
    }
    return fail("write-failed");
  }

  return async ({ folder, text }) => {
    const path = parseFolderPath(folder);
    if (!path.ok) return fail(path.error);
    const valid = validateNewNote(text);
    if (!valid.ok) return fail(valid.error);
    const run = queue.then(() => create(path.value, valid.value));
    queue = run.catch(() => undefined);
    return run;
  };
}
