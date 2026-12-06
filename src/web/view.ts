// Construction du DOM avec `createElement` et `textContent` uniquement : jamais `innerHTML`, jamais de style
// écrit dans un élément (la politique de sécurité du contenu l'interdit ; tout vient de `styles.css`).
import { messages, saveErrorMessage } from "./messages.ts";
import type { PageState } from "./notebook-state.ts";
import { isEmptyNotebook, isReadOnly } from "./notebook-state.ts";
import type { Row, TreeAction } from "./tree-rows.ts";
import { folderKey, navigate, visibleRows } from "./tree-rows.ts";

export interface ViewActions {
  choose(path: string): void;
  toggle(path: string): void;
  edit(text: string): void;
  submit(): void;
  newNote(): void;
  retryLoad(): void;
}

export interface View {
  update(state: PageState): void;
  focusText(): void;
  focusNewNote(): void;
}

type Variant = "info" | "success" | "error";

const SVG = "http://www.w3.org/2000/svg";
const MAX_LEVEL = 8;
const ROOT_KEY = folderKey("");

const ICONS = {
  folder: "M1.5 3.5h5l1.5 1.5h6.5v8h-13z",
  note: "M3.5 1.5h6l3 3v10h-9z",
  warning: "M8 1.5l7 12.5H1zM8 6v4M8 11.5v.5",
  info: "M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM8 7v4M8 4.5v.5",
  success: "M2 8.5l4 4 8-9",
  error: "M3 3l10 10M13 3L3 13",
  chevron: "M5 3l6 5-6 5",
  spinner: "M8 2a6 6 0 1 0 6 6",
} as const;

type IconName = keyof typeof ICONS;

function icon(doc: Document, name: IconName): Element {
  const svg = doc.createElementNS(SVG, "svg");
  for (const [key, value] of [["width", "16"], ["height", "16"], ["viewBox", "0 0 16 16"], ["aria-hidden", "true"], ["focusable", "false"], ["class", `icon icon-${name}`]] as const) svg.setAttribute(key, value);
  const path = doc.createElementNS(SVG, "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

function el(doc: Document, tag: string, className: string, ...children: Array<Node | string>): HTMLElement {
  const element = doc.createElement(tag);
  if (className !== "") element.setAttribute("class", className);
  element.append(...children);
  return element;
}

const folderLabel = (path: string): string => (path === "" ? messages.notebook : path.split("/").join(messages.pathSeparator));

function rowLabel(row: Row): string {
  switch (row.kind) {
    case "folder":
      return messages.folderRow(row.path === "" ? messages.notebook : row.label);
    case "note":
      return messages.noteRow(row.label);
    case "unreadable-note":
      return messages.unreadableNoteRow(row.label);
    case "unreadable-folder":
      return messages.unreadableFolderRow(row.label);
  }
}

export function mountView(doc: Document, host: HTMLElement, actions: ViewActions, mac: boolean): View {
  // Zone Carnet
  const treeStatus = el(doc, "div", "message");
  treeStatus.id = "tree-status";
  treeStatus.setAttribute("role", "status");
  const retry = el(doc, "button", "button button-secondary", messages.retryLoad);
  retry.id = "retry-button";
  retry.setAttribute("type", "button");
  retry.hidden = true;
  retry.addEventListener("click", () => actions.retryLoad());
  const tree = el(doc, "ul", "tree");
  tree.setAttribute("role", "tree");
  tree.setAttribute("aria-label", messages.treeLabel);
  const treeArea = el(doc, "div", "tree-area", treeStatus, retry, tree);
  treeArea.id = "tree-area";
  const notebookPanel = el(doc, "section", "panel panel-notebook", el(doc, "h2", "panel-title", messages.notebook), treeArea);

  // Zone Nouvelle note
  const target = el(doc, "p", "target");
  target.id = "note-target";
  const help = el(doc, "p", "help", messages.help);
  help.id = "note-help";
  const text = doc.createElement("textarea");
  text.id = "note-text";
  for (const [key, value] of [["class", "note-text"], ["aria-label", messages.textLabel], ["autocomplete", "off"], ["autocapitalize", "off"], ["wrap", "soft"]] as const) text.setAttribute(key, value);
  text.addEventListener("input", () => actions.edit(text.value));
  const shortcut = messages.shortcut(mac);
  text.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (mac ? event.metaKey : event.ctrlKey)) {
      event.preventDefault();
      actions.submit();
    }
  });
  const status = el(doc, "div", "message");
  status.id = "message-status";
  status.setAttribute("role", "status");
  const alert = el(doc, "div", "message");
  alert.id = "message-alert";
  alert.setAttribute("role", "alert");
  const messageBox = el(doc, "div", "message-box", status, alert);
  const save = el(doc, "button", "button button-primary") as HTMLButtonElement;
  save.id = "save-button";
  save.setAttribute("type", "button");
  save.setAttribute("title", messages.saveTooltip(shortcut));
  save.addEventListener("click", () => actions.submit());
  const fresh = el(doc, "button", "button button-secondary", messages.newNote);
  fresh.id = "new-note-button";
  fresh.setAttribute("type", "button");
  fresh.hidden = true;
  fresh.addEventListener("click", () => actions.newNote());
  const bar = el(doc, "div", "actions", save, fresh);
  const column = el(doc, "div", "note-column", text, messageBox, bar);
  const notePanel = el(doc, "section", "panel panel-note", el(doc, "h2", "panel-title", messages.newNoteTitle), target, help, column);

  host.replaceChildren(el(doc, "main", "layout", notebookPanel, notePanel));
  text.focus();

  // État propre à la vue : ligne active de l'arborescence (un seul arrêt de tabulation).
  let activeKey = ROOT_KEY;
  let rows = Array.of<Row>();
  let elements = new Map<string, HTMLElement>();
  let shown: { load: unknown; expanded: unknown; chosen: unknown; fresh: unknown } | undefined;

  const applyAction = (action: TreeAction): void => (action.type === "toggle" ? actions.toggle(action.path) : actions.choose(action.path));

  function setActive(key: string, focus: boolean): void {
    activeKey = key;
    for (const [rowKey, element] of elements) element.setAttribute("tabindex", rowKey === key ? "0" : "-1");
    if (focus) (elements.get(key) as HTMLElement).focus();
  }

  tree.addEventListener("keydown", (event) => {
    const step = navigate(rows, activeKey, event.key);
    if (step === undefined) return;
    event.preventDefault();
    setActive(step.activeKey, true);
    if (step.action) applyAction(step.action);
  });

  function buildRow(doc2: Document, row: Row, state: PageState): HTMLElement {
    const unreadable = row.kind === "unreadable-note" || row.kind === "unreadable-folder";
    const isNote = row.kind === "note" || row.kind === "unreadable-note";
    const isNew = row.kind === "note" && state.fresh.has(row.key);
    const selected = row.choosable && row.path === state.chosenFolder;
    const classes = ["row", isNote ? "row-note" : "row-folder", `level-${Math.min(row.level, MAX_LEVEL)}`, unreadable ? "row-unreadable" : "", selected ? "is-selected" : "", isNew ? "is-new" : ""];
    const item = el(doc2, "li", classes.filter((c) => c !== "").join(" "));
    item.setAttribute("role", "treeitem");
    item.setAttribute("aria-level", String(row.level + 1));
    item.setAttribute("aria-label", rowLabel(row));
    item.setAttribute("title", row.label === "" ? messages.notebook : row.label);
    item.setAttribute("tabindex", row.key === activeKey ? "0" : "-1");
    if (row.expandable) item.setAttribute("aria-expanded", String(row.expanded));
    if (row.choosable) item.setAttribute("aria-selected", String(selected));
    if (row.expandable && row.path !== "") {
      const toggle = el(doc2, "span", `row-toggle${row.expanded ? " is-open" : ""}`, icon(doc2, "chevron"));
      toggle.addEventListener("click", (event) => {
        event.stopPropagation();
        setActive(row.key, false);
        actions.toggle(row.path);
      });
      item.append(toggle);
    }
    item.append(icon(doc2, unreadable ? "warning" : isNote ? "note" : "folder"), el(doc2, "span", "row-label", row.path === "" && row.kind === "folder" ? messages.notebook : row.label));
    if (unreadable) item.append(el(doc2, "span", "row-badge", messages.unreadable));
    if (isNew) item.append(el(doc2, "span", "row-badge row-badge-new", messages.fresh));
    item.addEventListener("click", () => {
      setActive(row.key, false);
      if (row.choosable) actions.choose(row.path);
    });
    return item;
  }

  function clearMessage(box: HTMLElement): void {
    box.setAttribute("class", "message");
    box.replaceChildren();
  }

  function showMessage(box: HTMLElement, variant: Variant, content: string): void {
    const prefix = variant === "error" ? messages.errorPrefix : variant === "success" ? messages.successPrefix : messages.infoPrefix;
    box.setAttribute("class", `message message-${variant}`);
    box.replaceChildren(icon(doc, variant), el(doc, "span", "visually-hidden", `${prefix} : `), el(doc, "span", "message-text", content));
  }

  function renderTree(state: PageState): void {
    const key = { load: state.load, expanded: state.expanded, chosen: state.chosenFolder, fresh: state.fresh };
    if (shown && shown.load === key.load && shown.expanded === key.expanded && shown.chosen === key.chosen && shown.fresh === key.fresh) return;
    shown = key;
    const hadFocus = tree.contains(doc.activeElement);
    rows = state.load.kind === "ready" ? visibleRows(state.load.tree, state.expanded) : [];
    // La première ligne est toujours la racine : c'est elle qui reprend l'arrêt de tabulation quand la ligne active disparaît.
    if (!rows.some((row) => row.key === activeKey)) activeKey = ROOT_KEY;
    const items = rows.map((row) => [row.key, buildRow(doc, row, state)] as const);
    elements = new Map(items);
    tree.replaceChildren(...items.map(([, item]) => item));
    if (hadFocus) elements.get(activeKey)?.focus();
  }

  return {
    update(state) {
      const loading = state.load.kind === "loading";
      treeArea.setAttribute("aria-busy", String(loading));
      tree.hidden = state.load.kind !== "ready";
      retry.hidden = state.load.kind !== "load-failed";
      if (loading) showMessage(treeStatus, "info", messages.loading);
      else if (state.load.kind === "load-failed") showMessage(treeStatus, "error", messages.loadFailed);
      else if (isEmptyNotebook(state)) showMessage(treeStatus, "info", messages.empty);
      else clearMessage(treeStatus);
      renderTree(state);

      const sending = state.save.kind === "saving";
      target.textContent = messages.newNoteIn(folderLabel(state.save.kind === "saving" ? state.save.folder : state.chosenFolder));
      if (text.value !== state.draft) text.value = state.draft;
      text.readOnly = isReadOnly(state);
      const failed = state.save.kind === "failed";
      if (failed) text.setAttribute("aria-invalid", "true");
      else text.removeAttribute("aria-invalid");
      text.setAttribute("aria-describedby", failed ? "note-target note-help message-alert" : "note-target note-help");
      text.setAttribute("class", failed ? "note-text is-invalid" : "note-text");

      switch (state.save.kind) {
        case "saving":
          showMessage(status, "info", messages.savingIn(folderLabel(state.save.folder)));
          clearMessage(alert);
          break;
        case "saved":
          showMessage(status, "success", messages.saved(state.save.note.title, folderLabel(state.save.note.folder), state.save.note.fileName));
          clearMessage(alert);
          break;
        case "failed":
          clearMessage(status);
          showMessage(alert, "error", saveErrorMessage(state.save.error));
          break;
        case "idle":
          clearMessage(status);
          clearMessage(alert);
          break;
      }

      save.disabled = state.load.kind !== "ready" || sending || state.save.kind === "saved";
      save.replaceChildren(...(sending ? [icon(doc, "spinner"), el(doc, "span", "", messages.saving)] : [el(doc, "span", "", messages.save)]));
      fresh.hidden = state.save.kind !== "saved";
    },
    focusText: () => text.focus(),
    focusNewNote: () => fresh.focus(),
  };
}
