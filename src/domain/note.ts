import type { FileName } from "./file-name.ts";
import type { FolderPath } from "./folder-path.ts";
import type { Title } from "./title.ts";

export interface Note {
  folder: FolderPath;
  fileName: FileName;
  title: Title;
}

export type NoteEntry = { kind: "note"; fileName: FileName; title: Title } | { kind: "unreadable"; fileName: FileName };

export interface FolderTree {
  path: FolderPath;
  name: string;
  unreadable?: true;
  folders: FolderTree[];
  notes: NoteEntry[];
}
