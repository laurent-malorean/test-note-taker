import type { FileName } from "../domain/file-name.ts";
import type { FolderPath } from "../domain/folder-path.ts";
import type { Result } from "../domain/result.ts";

export type StoreFailure = "folder-missing" | "outside-notebook" | "io-failed";

/** Ce que le stockage a lu : les premiers octets de chaque note, décodés ; le titre est calculé par le cas d'usage. */
export type RawNote = { kind: "note"; fileName: FileName; head: string } | { kind: "unreadable"; fileName: FileName };

export interface RawFolder {
  path: FolderPath;
  name: string;
  unreadable?: true;
  folders: RawFolder[];
  notes: RawNote[];
}

/** Définie ici, implémentée par l'adaptateur disque. */
export interface NoteStore {
  /** Noms de tout ce que contient le dossier, quel que soit leur type. */
  listNames(folder: FolderPath): Promise<Result<string[], StoreFailure>>;
  /** Crée le fichier complet sous ce nom, ou ne fait rien : jamais d'écrasement, jamais de fichier partiel. */
  createExclusive(folder: FolderPath, fileName: FileName, content: Uint8Array): Promise<Result<"created" | "name-taken", StoreFailure>>;
  readNotebook(): Promise<Result<RawFolder, "read-failed">>;
}
