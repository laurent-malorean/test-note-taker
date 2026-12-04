// Point d'entrée de la page : assemble l'état, le client HTTP et la vue.
import { createApiClient } from "./api-client.ts";
import * as state from "./notebook-state.ts";
import { mountView } from "./view.ts";

export interface PageEnvironment {
  win: Window;
  doc: Document;
  root: HTMLElement;
  fetch: typeof fetch;
}

export function startPage(env: PageEnvironment): { state(): state.PageState } {
  const mac = /mac/i.test(env.win.navigator.platform);
  const client = createApiClient(env.fetch);
  let current = state.initialState();

  function set(next: state.PageState): void {
    const previous = current;
    current = next;
    view.update(next);
    if (previous.save.kind === next.save.kind) return;
    if (next.save.kind === "saved") view.focusNewNote();
    else if (next.save.kind === "failed" || (previous.save.kind === "saved" && next.save.kind === "idle")) view.focusText();
  }

  function load(): void {
    const loading = state.startLoad(current);
    set(loading);
    const id = loading.load.kind === "loading" ? loading.load.id : 0;
    void client.loadNotebook().then((result) => set(result.ok ? state.loaded(current, id, result.tree) : state.loadFailed(current, id)));
  }

  /** Une seule commande « enregistrer la note » : appelée par le bouton et par le raccourci. */
  function submit(): void {
    const sent = state.submit(current);
    if (sent.send === undefined) return;
    const { id, folder, text } = sent.send;
    set(sent.state);
    void client.createNote(folder, text).then((result) => set(result.ok ? state.saveSucceeded(current, id, result.note) : state.saveFailed(current, id, result.error)));
  }

  const view = mountView(
    env.doc,
    env.root,
    {
      choose: (path) => set(state.chooseFolder(current, path)),
      toggle: (path) => set(state.toggle(current, path)),
      edit: (text) => set(state.edit(current, text)),
      submit,
      newNote: () => set(state.newNote(current)),
      retryLoad: load,
    },
    mac,
  );
  env.win.addEventListener("beforeunload", (event) => {
    if (!state.hasUnsavedText(current)) return;
    event.preventDefault();
    event.returnValue = "";
  });
  view.update(current);
  void client.loadNotebook().then((result) => set(result.ok ? state.loaded(current, 1, result.tree) : state.loadFailed(current, 1)));
  return { state: () => current };
}
