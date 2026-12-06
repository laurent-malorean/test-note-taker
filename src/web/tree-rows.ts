// Lignes visibles de l'arborescence et navigation au clavier (modèle WAI-ARIA « tree »).
import type { FolderView } from "../contract/http-api.ts";

export type RowKind = "folder" | "note" | "unreadable-note" | "unreadable-folder";

export interface Row {
  /** Clé stable : `d:<chemin>` pour un dossier, `n:<dossier>\u0000<fichier>` pour une note. */
  key: string;
  kind: RowKind;
  level: number;
  /** Dossier : son chemin ; note : le chemin de son dossier. */
  path: string;
  label: string;
  fileName?: string;
  expandable: boolean;
  expanded: boolean;
  parent: string | undefined;
  /** Ne peut pas être choisie comme dossier de la note. */
  choosable: boolean;
}

export const folderKey = (path: string): string => `d:${path}`;
export const noteKey = (folder: string, fileName: string): string => `n:${folder}\u0000${fileName}`;

export function visibleRows(root: FolderView, expanded: ReadonlySet<string>): Row[] {
  const rows: Row[] = [];
  const walk = (folder: FolderView, level: number, parent: string | undefined): void => {
    const isExpanded = folder.path === "" || expanded.has(folder.path);
    const key = folderKey(folder.path);
    const unreadable = folder.unreadable === true;
    rows.push({
      key,
      kind: unreadable ? "unreadable-folder" : "folder",
      level,
      path: folder.path,
      label: folder.name,
      expandable: !unreadable && (folder.folders.length > 0 || folder.notes.length > 0),
      expanded: !unreadable && isExpanded,
      parent,
      choosable: !unreadable,
    });
    if (unreadable || !isExpanded) return;
    for (const child of folder.folders) walk(child, level + 1, key);
    for (const note of folder.notes) {
      rows.push({
        key: noteKey(folder.path, note.fileName),
        kind: note.kind === "note" ? "note" : "unreadable-note",
        level: level + 1,
        path: folder.path,
        label: note.kind === "note" ? note.title : note.fileName,
        fileName: note.fileName,
        expandable: false,
        expanded: false,
        parent: key,
        choosable: false,
      });
    }
  };
  walk(root, 0, undefined);
  return rows;
}

export type TreeAction = { type: "toggle"; path: string } | { type: "choose"; path: string };

/** Touche → ligne active suivante et action éventuelle. Les touches inconnues ne changent rien (`undefined`). */
export function navigate(rows: readonly Row[], activeKey: string, key: string): { activeKey: string; action?: TreeAction } | undefined {
  const index = rows.findIndex((row) => row.key === activeKey);
  const row = rows[index];
  if (row === undefined) return undefined;
  const at = (i: number): string => (rows[Math.max(0, Math.min(rows.length - 1, i))] as Row).key;
  switch (key) {
    case "ArrowDown":
      return { activeKey: at(index + 1) };
    case "ArrowUp":
      return { activeKey: at(index - 1) };
    case "Home":
      return { activeKey: at(0) };
    case "End":
      return { activeKey: (rows[rows.length - 1] as Row).key };
    case "ArrowRight":
      if (row.expandable && !row.expanded) return { activeKey, action: { type: "toggle", path: row.path } };
      // Ici un dossier dépliable est forcément déplié (le cas replié est traité au-dessus).
      return { activeKey: row.expandable ? at(index + 1) : activeKey };
    case "ArrowLeft":
      if (row.expandable && row.expanded && row.path !== "") return { activeKey, action: { type: "toggle", path: row.path } };
      return { activeKey: row.parent ?? activeKey };
    case "Enter":
    case " ":
      return row.choosable ? { activeKey, action: { type: "choose", path: row.path } } : { activeKey };
  }
  return undefined;
}
