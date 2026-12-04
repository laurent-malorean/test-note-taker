import type { NoteStore, StoreFailure } from "../../src/application/note-store.ts";
import type { RawFolder } from "../../src/application/note-store.ts";
import type { Result } from "../../src/domain/result.ts";
import { fail, ok } from "../../src/domain/result.ts";
import { sameFileName } from "../../src/domain/file-name.ts";

/** Faux stockage en mémoire : dossiers connus, fichiers par dossier, pannes et événements injectés. */
export class FakeNoteStore implements NoteStore {
  folders = new Map<string, Map<string, Uint8Array>>([["", new Map()]]);
  createCalls: Array<{ folder: string; fileName: string }> = [];
  failListWith: StoreFailure | null = null;
  failCreateWith: StoreFailure | null = null;
  alwaysTaken = false;
  /** Appelé juste avant chaque création : simule un autre logiciel qui agit entre le choix du nom et l'écriture. */
  beforeCreate: ((folder: string, fileName: string, files: Map<string, Uint8Array>) => void) | null = null;
  tree: Result<RawFolder, "read-failed"> = ok({ path: "", name: "", folders: [], notes: [] });

  addFolder(path: string): void {
    this.folders.set(path, new Map());
  }

  addFile(folder: string, name: string, text: string): void {
    this.folders.get(folder)?.set(name, new TextEncoder().encode(text));
  }

  names(folder: string): string[] {
    return [...(this.folders.get(folder)?.keys() ?? [])];
  }

  text(folder: string, name: string): string {
    return new TextDecoder().decode(this.folders.get(folder)?.get(name));
  }

  private async tick(): Promise<void> {
    await Promise.resolve();
    await Promise.resolve();
  }

  async listNames(folder: string): Promise<Result<string[], StoreFailure>> {
    await this.tick();
    if (this.failListWith) return fail(this.failListWith);
    const files = this.folders.get(folder);
    return files ? ok([...files.keys()]) : fail("folder-missing");
  }

  async createExclusive(folder: string, fileName: string, content: Uint8Array): Promise<Result<"created" | "name-taken", StoreFailure>> {
    this.createCalls.push({ folder, fileName });
    await this.tick();
    const files = this.folders.get(folder);
    if (!files) return fail("folder-missing");
    this.beforeCreate?.(folder, fileName, files);
    this.beforeCreate = null;
    if (this.failCreateWith) return fail(this.failCreateWith);
    if (this.alwaysTaken || [...files.keys()].some((name) => sameFileName(name, fileName))) return ok("name-taken");
    files.set(fileName, content);
    await this.tick();
    return ok("created");
  }

  async readNotebook(): Promise<Result<RawFolder, "read-failed">> {
    await this.tick();
    return this.tree;
  }
}
