import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import type { Dirent } from "node:fs";
import type * as fsPromises from "node:fs/promises";
import { join, sep } from "node:path";
import type { NoteStore, RawFolder, RawNote, StoreFailure } from "../application/note-store.ts";
import type { FileName } from "../domain/file-name.ts";
import { isNoteFileName, sameFileName } from "../domain/file-name.ts";
import type { FolderPath } from "../domain/folder-path.ts";
import type { Result } from "../domain/result.ts";
import { fail, ok } from "../domain/result.ts";

/** Sous-ensemble de `node:fs/promises` utilisé : les tests y injectent des pannes. */
export type FsOps = Pick<typeof fsPromises, "lstat" | "readdir" | "open" | "link" | "unlink" | "realpath">;

const HEAD_BYTES = 4096;
const MAX_OPEN_FILES = 32;

// Noms uniques dans un dossier : on les trie sans comparateur (ordre des unités UTF-16) puis on retrouve les entrées.
function sortedByName<T extends { name: string }>(entries: readonly T[]): T[] {
  const byName = new Map(entries.map((entry) => [entry.name, entry] as const));
  return [...byName.keys()].sort().map((name) => byName.get(name) as T);
}
const codeOf = (error: unknown): string | undefined => (error as NodeJS.ErrnoException).code;

function limiter(max: number): <T>(task: () => Promise<T>) => Promise<T> {
  let running = 0;
  const waiting: Array<() => void> = [];
  return async (task) => {
    if (running >= max) await new Promise<void>((resume) => waiting.push(resume));
    running += 1;
    try {
      return await task();
    } finally {
      running -= 1;
      waiting.shift()?.();
    }
  };
}

/**
 * Adaptateur disque. `carnet.confinement` : aucun lien symbolique n'est jamais suivi.
 * `note.jamais-ecrasee` et `note.ecriture-complete` : fichier temporaire caché complet, vidé sur le disque,
 * puis relié sous son nom final par un lien physique, qui échoue si le nom existe.
 */
export class FileSystemNoteStore implements NoteStore {
  private readonly notebook: string;
  private readonly fs: FsOps;
  private readonly log: (message: string) => void;

  constructor(notebook: string, fs: FsOps, log: (message: string) => void) {
    this.notebook = notebook;
    this.fs = fs;
    this.log = log;
  }

  async readNotebook(): Promise<Result<RawFolder, "read-failed">> {
    const limit = limiter(MAX_OPEN_FILES);
    try {
      const entries = await this.fs.readdir(this.notebook, { withFileTypes: true });
      return ok(await this.readFolder(this.notebook, "", "", entries, limit));
    } catch {
      return fail("read-failed");
    }
  }

  private async readFolder(
    dir: string,
    path: FolderPath,
    name: string,
    entries: Dirent[],
    limit: ReturnType<typeof limiter>,
  ): Promise<RawFolder> {
    const visible = sortedByName(entries.filter((entry) => !entry.name.startsWith(".")));
    const notes: Array<Promise<RawNote>> = [];
    const subfolders: Array<Promise<RawFolder>> = [];
    for (const entry of visible) {
      // Un lien symbolique n'est ni dossier ni fichier pour `Dirent` : il est ignoré, jamais suivi.
      if (entry.isDirectory()) {
        subfolders.push(this.readSubfolder(join(dir, entry.name), path === "" ? entry.name : `${path}/${entry.name}`, entry.name, limit));
      } else if (entry.isFile() && isNoteFileName(entry.name)) {
        notes.push(limit(() => this.readNote(join(dir, entry.name), entry.name)));
      }
    }
    return { path, name, folders: await Promise.all(subfolders), notes: await Promise.all(notes) };
  }

  private async readSubfolder(dir: string, path: FolderPath, name: string, limit: ReturnType<typeof limiter>): Promise<RawFolder> {
    try {
      const entries = await this.fs.readdir(dir, { withFileTypes: true });
      return await this.readFolder(dir, path, name, entries, limit);
    } catch {
      return { path, name, unreadable: true, folders: [], notes: [] };
    }
  }

  private async readNote(path: string, fileName: FileName): Promise<RawNote> {
    try {
      const handle = await this.fs.open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
      try {
        const buffer = new Uint8Array(HEAD_BYTES);
        const { bytesRead } = await handle.read(buffer, 0, HEAD_BYTES, 0);
        // Fenêtre pleine : un caractère coupé par la limite de 4 Kio n'est pas une erreur d'encodage (`stream`).
        const head = new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, bytesRead), { stream: bytesRead === HEAD_BYTES });
        return { kind: "note", fileName, head };
      } finally {
        await handle.close();
      }
    } catch {
      return { kind: "unreadable", fileName };
    }
  }

  /** Descend segment par segment avec `lstat` : un lien symbolique donne « hors du carnet », un segment absent « dossier disparu ». */
  private async resolveFolder(folder: FolderPath): Promise<Result<string, StoreFailure>> {
    let root: string;
    try {
      root = await this.fs.realpath(this.notebook);
    } catch {
      return fail("io-failed");
    }
    let current = root;
    for (const segment of folder === "" ? [] : folder.split("/")) {
      current = join(current, segment);
      try {
        const stats = await this.fs.lstat(current);
        if (stats.isSymbolicLink()) return fail("outside-notebook");
        if (!stats.isDirectory()) return fail("folder-missing");
      } catch (error) {
        return fail(codeOf(error) === "ENOENT" || codeOf(error) === "ENOTDIR" ? "folder-missing" : "io-failed");
      }
    }
    try {
      const real = await this.fs.realpath(current);
      return real === root || real.startsWith(root + sep) ? ok(current) : fail("outside-notebook");
    } catch {
      return fail("io-failed");
    }
  }

  async listNames(folder: FolderPath): Promise<Result<string[], StoreFailure>> {
    const dir = await this.resolveFolder(folder);
    if (!dir.ok) return dir;
    try {
      return ok(await this.fs.readdir(dir.value));
    } catch {
      return fail("io-failed");
    }
  }

  async createExclusive(folder: FolderPath, fileName: FileName, content: Uint8Array): Promise<Result<"created" | "name-taken", StoreFailure>> {
    const dir = await this.resolveFolder(folder);
    if (!dir.ok) return dir;
    const temporary = join(dir.value, `.${randomUUID()}.creating`);
    const final = join(dir.value, fileName);
    if (!(await this.writeTemporary(temporary, content))) return fail("io-failed");
    try {
      await this.fs.link(temporary, final);
    } catch (error) {
      await this.removeTemporary(temporary);
      return codeOf(error) === "EEXIST" ? ok("name-taken") : fail("io-failed");
    }
    const outcome = await this.checkAfterCreation(dir.value, fileName, final, temporary);
    await this.removeTemporary(temporary);
    return outcome;
  }

  private async writeTemporary(temporary: string, content: Uint8Array): Promise<boolean> {
    let handle: Awaited<ReturnType<FsOps["open"]>> | undefined;
    try {
      handle = await this.fs.open(temporary, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o644);
      await handle.writeFile(content);
      await handle.sync();
      await handle.close();
      return true;
    } catch {
      await handle?.close().catch(() => undefined);
      await this.removeTemporary(temporary);
      return false;
    }
  }

  /**
   * Utile sur un disque qui distingue la casse ou la forme Unicode : si un autre nom équivalent est apparu,
   * le lien final est retiré (seulement s'il désigne bien notre fichier) et le nom est déclaré pris.
   */
  private async checkAfterCreation(dir: string, fileName: FileName, final: string, temporary: string): Promise<Result<"created" | "name-taken", StoreFailure>> {
    try {
      const names = await this.fs.readdir(dir);
      if (!names.some((other) => other !== fileName && sameFileName(other, fileName))) return ok("created");
      await this.removeIfOurs(final, temporary);
      return ok("name-taken");
    } catch {
      await this.removeIfOurs(final, temporary);
      return fail("io-failed");
    }
  }

  private async removeIfOurs(final: string, temporary: string): Promise<void> {
    try {
      const [theirs, ours] = await Promise.all([this.fs.lstat(final), this.fs.lstat(temporary)]);
      if (theirs.ino === ours.ino && theirs.dev === ours.dev) await this.fs.unlink(final);
    } catch (error) {
      this.log(`création : lien final non retiré (${String(error)})`);
    }
  }

  private async removeTemporary(temporary: string): Promise<void> {
    try {
      await this.fs.unlink(temporary);
    } catch (error) {
      if (codeOf(error) !== "ENOENT") this.log(`fichier temporaire laissé : ${temporary} (${String(error)})`);
    }
  }
}
