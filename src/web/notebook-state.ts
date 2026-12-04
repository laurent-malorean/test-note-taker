// État de la page en types explicites et ses transitions. Pur : testé sans navigateur.
import type { FolderView } from "../contract/http-api.ts";
import type { SaveError } from "./messages.ts";
import { findFolder, insertNote, sortTree } from "./tree-order.ts";
import { noteKey } from "./tree-rows.ts";

export type LoadState = { kind: "loading"; id: number } | { kind: "ready"; tree: FolderView } | { kind: "load-failed" };

export interface SavedNote {
  folder: string;
  fileName: string;
  title: string;
}

export type SaveState =
  | { kind: "idle" }
  | { kind: "saving"; id: number; folder: string; draft: string }
  | { kind: "saved"; folder: string; draft: string; note: SavedNote }
  | { kind: "failed"; folder: string; draft: string; error: SaveError };

export interface PageState {
  load: LoadState;
  loadCounter: number;
  chosenFolder: string;
  expanded: ReadonlySet<string>;
  /** Notes créées pendant la session (mention « nouvelle »). */
  fresh: ReadonlySet<string>;
  draft: string;
  save: SaveState;
  saveCounter: number;
}

export interface Send {
  id: number;
  folder: string;
  text: string;
}

export function initialState(): PageState {
  return { load: { kind: "loading", id: 1 }, loadCounter: 1, chosenFolder: "", expanded: new Set(), fresh: new Set(), draft: "", save: { kind: "idle" }, saveCounter: 0 };
}

export function startLoad(state: PageState): PageState {
  const id = state.loadCounter + 1;
  return { ...state, load: { kind: "loading", id }, loadCounter: id };
}

const isCurrentLoad = (state: PageState, id: number): boolean => state.load.kind === "loading" && state.load.id === id;

const withAncestors = (expanded: ReadonlySet<string>, path: string): Set<string> => {
  const next = new Set(expanded);
  let prefix = "";
  for (const segment of path === "" ? [] : path.split("/")) {
    prefix = prefix === "" ? segment : `${prefix}/${segment}`;
    next.add(prefix);
  }
  return next;
};

export function loaded(state: PageState, id: number, tree: FolderView): PageState {
  if (!isCurrentLoad(state, id)) return state;
  const sorted = sortTree(tree);
  const chosen = findFolder(sorted, state.chosenFolder);
  const chosenFolder = chosen === undefined || chosen.unreadable === true ? "" : state.chosenFolder;
  return { ...state, load: { kind: "ready", tree: sorted }, chosenFolder };
}

export function loadFailed(state: PageState, id: number): PageState {
  return isCurrentLoad(state, id) ? { ...state, load: { kind: "load-failed" } } : state;
}

export function isEmptyNotebook(state: PageState): boolean {
  return state.load.kind === "ready" && state.load.tree.folders.length === 0 && state.load.tree.notes.length === 0;
}

export function chooseFolder(state: PageState, path: string): PageState {
  if (state.load.kind !== "ready") return state;
  const folder = findFolder(state.load.tree, path);
  if (folder === undefined || folder.unreadable === true) return state;
  return { ...state, chosenFolder: path, expanded: withAncestors(state.expanded, path) };
}

export function toggle(state: PageState, path: string): PageState {
  const expanded = new Set(state.expanded);
  if (expanded.has(path)) expanded.delete(path);
  else expanded.add(path);
  return { ...state, expanded };
}

export const isSaving = (state: PageState): boolean => state.save.kind === "saving";
export const isReadOnly = (state: PageState): boolean => state.save.kind === "saving" || state.save.kind === "saved";

export function edit(state: PageState, text: string): PageState {
  return isReadOnly(state) ? state : { ...state, draft: text };
}

/** Un envoi n'est accepté que dans `ready` et hors de `saving` : c'est la protection du double envoi. */
export function submit(state: PageState): { state: PageState; send?: Send } {
  if (state.load.kind !== "ready" || (state.save.kind !== "idle" && state.save.kind !== "failed")) return { state };
  const id = state.saveCounter + 1;
  const send = { id, folder: state.chosenFolder, text: state.draft };
  return { state: { ...state, saveCounter: id, save: { kind: "saving", id, folder: send.folder, draft: send.text } }, send };
}

export function saveSucceeded(state: PageState, id: number, note: SavedNote): PageState {
  if (state.save.kind !== "saving" || state.save.id !== id) return state;
  const tree = state.load.kind === "ready" ? insertNote(state.load.tree, note.folder, { kind: "note", fileName: note.fileName, title: note.title }) : undefined;
  return {
    ...state,
    load: tree === undefined ? state.load : { kind: "ready", tree },
    expanded: withAncestors(state.expanded, note.folder),
    fresh: new Set(state.fresh).add(noteKey(note.folder, note.fileName)),
    save: { kind: "saved", folder: state.save.folder, draft: state.save.draft, note },
  };
}

export function saveFailed(state: PageState, id: number, error: SaveError): PageState {
  if (state.save.kind !== "saving" || state.save.id !== id) return state;
  return { ...state, save: { kind: "failed", folder: state.save.folder, draft: state.save.draft, error } };
}

export function newNote(state: PageState): PageState {
  return state.save.kind === "saved" ? { ...state, save: { kind: "idle" }, draft: "" } : state;
}

export const hasUnsavedText = (state: PageState): boolean => state.draft !== "" && state.save.kind !== "saved";
