// Seul endroit qui trie l'arborescence reçue et place une note insérée (règle de présentation).
import type { FolderView, NoteView } from "../contract/http-api.ts";

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

const strict = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const noteKey = (note: NoteView): string => (note.kind === "note" ? note.title : note.fileName);

export const compareFolders = (a: FolderView, b: FolderView): number => collator.compare(a.name, b.name) || strict(a.name, b.name);
export const compareNotes = (a: NoteView, b: NoteView): number => collator.compare(noteKey(a), noteKey(b)) || strict(a.fileName, b.fileName);

export function sortTree(folder: FolderView): FolderView {
  return { ...folder, folders: folder.folders.map(sortTree).sort(compareFolders), notes: [...folder.notes].sort(compareNotes) };
}

function descend(folder: FolderView, [head, ...rest]: readonly string[]): FolderView | undefined {
  const child = folder.folders.find((candidate) => candidate.name === head);
  return child === undefined || rest.length === 0 ? child : descend(child, rest);
}

export function findFolder(root: FolderView, path: string): FolderView | undefined {
  return path === "" ? root : descend(root, path.split("/"));
}

/** Insère la note renvoyée par le serveur dans son dossier, une seule fois (clé : dossier et nom de fichier). */
export function insertNote(root: FolderView, folderPath: string, note: NoteView): FolderView {
  const place = (folder: FolderView, segments: string[]): FolderView => {
    const [next, ...rest] = segments;
    if (next === undefined) {
      return folder.notes.some((n) => n.fileName === note.fileName) ? folder : { ...folder, notes: [...folder.notes, note].sort(compareNotes) };
    }
    return { ...folder, folders: folder.folders.map((child) => (child.name === next ? place(child, rest) : child)) };
  };
  return place(root, folderPath === "" ? [] : folderPath.split("/"));
}
