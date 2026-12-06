import { describe, expect, it } from "vitest";
import type { FolderView } from "../../src/contract/http-api.ts";
import * as s from "../../src/web/notebook-state.ts";
import { noteKey } from "../../src/web/tree-rows.ts";

const tree = (): FolderView => ({
  path: "",
  name: "",
  folders: [
    { path: "Travail", name: "Travail", folders: [{ path: "Travail/Projets", name: "Projets", folders: [], notes: [] }], notes: [{ kind: "note", fileName: "Courses.md", title: "Courses" }] },
    { path: "Archives", name: "Archives", unreadable: true, folders: [], notes: [] },
  ],
  notes: [],
});

function ready(): s.PageState {
  const started = s.startLoad(s.initialState());
  return s.loaded(started, started.loadCounter, tree());
}

const note = (folder: string, fileName: string, title: string) => ({ folder, fileName, title });

describe("chargement du carnet", () => {
  it("démarre en chargement, avec la racine choisie et le brouillon vide", () => {
    const state = s.initialState();
    expect(state.load.kind).toBe("loading");
    expect(state.chosenFolder).toBe("");
    expect(state.draft).toBe("");
    expect(state.save).toEqual({ kind: "idle" });
  });

  // @spec notes.afficher-carnet.carnet-vide
  it("distingue un carnet vide (prêt) d'un échec", () => {
    const loading = s.startLoad(s.initialState());
    const id = loading.loadCounter;
    const empty = s.loaded(loading, id, { path: "", name: "", folders: [], notes: [] });
    expect(empty.load).toEqual({ kind: "ready", tree: { path: "", name: "", folders: [], notes: [] } });
    expect(s.isEmptyNotebook(empty)).toBe(true);
    expect(s.isEmptyNotebook(ready())).toBe(false);
    expect(s.isEmptyNotebook(s.loadFailed(loading, id))).toBe(false);
    expect(s.loadFailed(loading, id).load).toEqual({ kind: "load-failed" });
  });

  it("trie l'arborescence reçue", () => {
    const loading = s.startLoad(s.initialState());
    const id = loading.loadCounter;
    const unsorted: FolderView = { path: "", name: "", folders: [{ path: "b", name: "b", folders: [], notes: [] }, { path: "a", name: "a", folders: [], notes: [] }], notes: [] };
    const state = s.loaded(loading, id, unsorted);
    expect(state.load.kind === "ready" && state.load.tree.folders.map((f) => f.name)).toEqual(["a", "b"]);
  });

  it("ignore la réponse d'une lecture remplacée par une plus récente", () => {
    const first = s.startLoad(s.initialState());
    const firstId = first.loadCounter;
    const second = s.startLoad(first);
    const secondId = second.loadCounter;
    expect(secondId).not.toBe(firstId);
    expect(s.loaded(second, firstId, tree())).toBe(second);
    expect(s.loadFailed(second, firstId)).toBe(second);
    expect(s.loaded(second, secondId, tree()).load.kind).toBe("ready");
  });

  it("garde le dossier choisi, les dossiers dépliés et le brouillon à la relecture, ou revient à la racine si le dossier a disparu", () => {
    let state = s.chooseFolder(ready(), "Travail/Projets");
    state = s.edit(state, "brouillon");
    const reloading = s.startLoad(state);
    expect(reloading.chosenFolder).toBe("Travail/Projets");
    expect(reloading.draft).toBe("brouillon");
    const id = reloading.loadCounter;
    const again = s.loaded(reloading, id, tree());
    expect(again.chosenFolder).toBe("Travail/Projets");
    expect(again.expanded.has("Travail")).toBe(true);
    expect(again.draft).toBe("brouillon");
    const gone = s.loaded(reloading, id, { path: "", name: "", folders: [], notes: [] });
    expect(gone.chosenFolder).toBe("");
    expect(gone.draft).toBe("brouillon");
  });
});

describe("choix et dépliage des dossiers", () => {
  it("choisit un dossier lisible, déplie son chemin, ignore un dossier illisible ou inconnu", () => {
    const state = s.chooseFolder(ready(), "Travail/Projets");
    expect(state.chosenFolder).toBe("Travail/Projets");
    expect([...state.expanded].sort()).toEqual(["Travail", "Travail/Projets"].sort());
    expect(s.chooseFolder(state, "Archives")).toBe(state);
    expect(s.chooseFolder(state, "Inconnu")).toBe(state);
    expect(s.chooseFolder(state, "").chosenFolder).toBe("");
    expect(s.chooseFolder(s.initialState(), "Travail").chosenFolder).toBe("");
  });

  it("déplie et replie", () => {
    const opened = s.toggle(ready(), "Travail");
    expect(opened.expanded.has("Travail")).toBe(true);
    expect(s.toggle(opened, "Travail").expanded.has("Travail")).toBe(false);
  });

  it("garde le choix pendant l'enregistrement : il vaut pour la note suivante", () => {
    let state = s.edit(s.chooseFolder(ready(), "Travail"), "texte");
    state = s.submit(state).state;
    state = s.chooseFolder(state, "Travail/Projets");
    expect(state.chosenFolder).toBe("Travail/Projets");
    expect(state.save.kind === "saving" && state.save.folder).toBe("Travail");
  });
});

describe("enregistrement", () => {
  // @spec notes.creer-note.double-envoi
  it("n'accepte un envoi que hors de « saving » : un second envoi ne part pas", () => {
    const typed = s.edit(s.chooseFolder(ready(), "Travail"), "Courses\nPain");
    const first = s.submit(typed);
    expect(first.send).toEqual({ id: 1, folder: "Travail", text: "Courses\nPain" });
    expect(first.state.save).toEqual({ kind: "saving", folder: "Travail", draft: "Courses\nPain" });
    const second = s.submit(first.state);
    expect(second.send).toBeUndefined();
    expect(second.state).toBe(first.state);
  });

  it("n'envoie rien tant que le carnet n'est pas lu", () => {
    const loading = s.edit(s.initialState(), "texte");
    expect(s.submit(loading).send).toBeUndefined();
    const failed = s.edit(s.loadFailed(s.startLoad(s.initialState()), 1), "texte");
    expect(s.submit(failed).send).toBeUndefined();
  });

  it("n'envoie rien après un succès, tant que « Nouvelle note » n'a pas été choisi", () => {
    let state = s.edit(ready(), "a");
    const sent = s.submit(state);
    state = s.saveSucceeded(sent.state, 1, note("", "a.md", "a"));
    expect(s.submit(state).send).toBeUndefined();
  });

  // @spec notes.creer-note.reponse-lente
  it("garde le texte pendant l'attente, et insère la note une seule fois à l'arrivée de la réponse", () => {
    const sent = s.submit(s.edit(s.chooseFolder(ready(), "Travail"), "Réunion\nOrdre"));
    expect(sent.state.draft).toBe("Réunion\nOrdre");
    expect(sent.state.save.kind).toBe("saving");
    const done = s.saveSucceeded(sent.state, 1, note("Travail", "Réunion.md", "Réunion"));
    const again = s.saveSucceeded(done, 1, note("Travail", "Réunion.md", "Réunion"));
    expect(again).toBe(done);
    const folder = done.load.kind === "ready" ? done.load.tree.folders.find((f) => f.name === "Travail") : undefined;
    expect(folder?.notes.filter((n) => n.fileName === "Réunion.md")).toHaveLength(1);
  });

  // @spec notes.creer-note.apres-enregistrement
  it("après un succès : note insérée à sa place, dossier déplié, mention « nouvelle », texte gardé en lecture seule", () => {
    const sent = s.submit(s.edit(s.chooseFolder(ready(), "Travail"), "Alpha\ntexte"));
    const done = s.saveSucceeded(sent.state, 1, note("Travail", "Alpha.md", "Alpha"));
    expect(done.save).toEqual({ kind: "saved", folder: "Travail", draft: "Alpha\ntexte", note: note("Travail", "Alpha.md", "Alpha") });
    expect(done.draft).toBe("Alpha\ntexte");
    expect(done.expanded.has("Travail")).toBe(true);
    expect(done.fresh.has(noteKey("Travail", "Alpha.md"))).toBe(true);
    const folder = done.load.kind === "ready" ? done.load.tree.folders.find((f) => f.name === "Travail") : undefined;
    expect(folder?.notes.map((n) => n.fileName)).toEqual(["Alpha.md", "Courses.md"]);
    expect(s.isReadOnly(done)).toBe(true);
    expect(s.edit(done, "autre").draft).toBe("Alpha\ntexte");
  });

  it("insère une note créée dans un dossier qui n'est plus dans l'arborescence sans rien changer d'autre", () => {
    const sent = s.submit(s.edit(ready(), "x"));
    const reloading = s.startLoad(sent.state);
    const id = reloading.loadCounter;
    const withoutTree = s.loaded(reloading, id, { path: "", name: "", folders: [], notes: [] });
    const done = s.saveSucceeded(withoutTree, 1, note("Travail", "x.md", "x"));
    expect(done.save.kind).toBe("saved");
    expect(done.load.kind === "ready" && done.load.tree.folders).toEqual([]);
  });

  it("ne garde pas la note dans l'arborescence tant que la lecture du carnet n'est pas prête", () => {
    const sent = s.submit(s.edit(ready(), "x"));
    const reloading = s.startLoad(sent.state);
    const done = s.saveSucceeded(reloading, 1, note("", "x.md", "x"));
    expect(done.save.kind).toBe("saved");
    expect(done.load.kind).toBe("loading");
  });

  // @spec notes.ecrire-completement.panne
  // @spec notes.ecrire-completement.nouvel-essai
  it("garde le texte après un échec, redevient modifiable, et renvoie le même texte au nouvel essai", () => {
    const sent = s.submit(s.edit(s.chooseFolder(ready(), "Travail"), "Texte\nrestant"));
    const failed = s.saveFailed(sent.state, 1, "write-failed");
    expect(failed.save).toEqual({ kind: "failed", folder: "Travail", draft: "Texte\nrestant", error: "write-failed" });
    expect(failed.draft).toBe("Texte\nrestant");
    expect(s.isReadOnly(failed)).toBe(false);
    expect(s.edit(failed, "Texte\nrestant corrigé").draft).toBe("Texte\nrestant corrigé");
    const retry = s.submit(s.chooseFolder(failed, "Travail/Projets"));
    expect(retry.send).toEqual({ id: 2, folder: "Travail/Projets", text: "Texte\nrestant" });
  });

  it("ignore une réponse qui ne correspond pas à l'envoi en cours", () => {
    const sent = s.submit(s.edit(ready(), "a"));
    expect(s.saveSucceeded(sent.state, 99, note("", "a.md", "a"))).toBe(sent.state);
    expect(s.saveFailed(sent.state, 99, "write-failed")).toBe(sent.state);
    expect(s.saveSucceeded(s.initialState(), 1, note("", "a.md", "a")).save).toEqual({ kind: "idle" });
    const failed = s.saveFailed(sent.state, 1, "network");
    expect(s.saveSucceeded(failed, 1, note("", "a.md", "a"))).toBe(failed);
    expect(s.saveFailed(failed, 1, "write-failed")).toBe(failed);
  });

  // @spec notes.creer-note.nouvelle-note
  it("« Nouvelle note » vide le brouillon, garde le dossier choisi et la note enregistrée", () => {
    const sent = s.submit(s.edit(s.chooseFolder(ready(), "Travail"), "Alpha"));
    const done = s.saveSucceeded(sent.state, 1, note("Travail", "Alpha.md", "Alpha"));
    const next = s.newNote(done);
    expect(next.save).toEqual({ kind: "idle" });
    expect(next.draft).toBe("");
    expect(next.chosenFolder).toBe("Travail");
    expect(s.isReadOnly(next)).toBe(false);
    const folder = next.load.kind === "ready" ? next.load.tree.folders.find((f) => f.name === "Travail") : undefined;
    expect(folder?.notes.map((n) => n.fileName)).toContain("Alpha.md");
    const untouched = s.edit(ready(), "garde");
    expect(s.newNote(untouched)).toBe(untouched);
  });

  it("modifie le brouillon librement hors envoi et après échec", () => {
    expect(s.edit(s.initialState(), "a").draft).toBe("a");
    const sent = s.submit(s.edit(ready(), "a"));
    expect(s.edit(sent.state, "b")).toBe(sent.state);
  });
});

describe("avertissement avant fermeture", () => {
  // @spec notes.creer-note.fermeture-texte-non-enregistre
  it("avertit quand la zone n'est pas vide et pas enregistrée, ou pendant l'envoi ; jamais zone vide ni après un succès", () => {
    expect(s.hasUnsavedText(s.initialState())).toBe(false);
    const typed = s.edit(ready(), "texte");
    expect(s.hasUnsavedText(typed)).toBe(true);
    const sent = s.submit(typed);
    expect(s.hasUnsavedText(sent.state)).toBe(true);
    expect(s.hasUnsavedText(s.saveFailed(sent.state, 1, "write-failed"))).toBe(true);
    const done = s.saveSucceeded(sent.state, 1, note("", "texte.md", "texte"));
    expect(s.hasUnsavedText(done)).toBe(false);
    expect(s.hasUnsavedText(s.newNote(done))).toBe(false);
    expect(s.hasUnsavedText(s.edit(typed, ""))).toBe(false);
  });
});

describe("réponses tardives et choix du dossier", () => {
  it("numérote chaque lecture : la suivante porte le numéro suivant", () => {
    const first = s.startLoad(s.initialState());
    expect(first.load).toEqual({ kind: "loading" });
    expect(first.loadCounter).toBe(2);
    expect(s.startLoad(first).loadCounter).toBe(3);
    expect(s.startLoad(first).load).toEqual({ kind: "loading" });
  });

  it("ignore la réponse d'une lecture quand le carnet est déjà prêt ou en échec", () => {
    const state = ready();
    const other: FolderView = { path: "", name: "", folders: [], notes: [] };
    expect(s.loaded(state, 1, other)).toBe(state);
    expect(s.loadFailed(state, 1)).toBe(state);
    // Même la réponse portant le numéro de la dernière lecture est ignorée une fois cette lecture terminée.
    expect(s.loaded(state, state.loadCounter, other)).toBe(state);
    expect(s.loadFailed(state, state.loadCounter)).toBe(state);
    const failed = s.loadFailed(s.startLoad(state), state.loadCounter + 1);
    expect(failed.load).toEqual({ kind: "load-failed" });
    expect(s.loaded(failed, failed.loadCounter, other)).toBe(failed);
    expect(s.loadFailed(failed, failed.loadCounter)).toBe(failed);
  });

  it("revient à la racine quand le dossier choisi est devenu illisible", () => {
    const chosen = s.chooseFolder(ready(), "Travail");
    const started = s.startLoad(chosen);
    const unreadable: FolderView = { ...tree(), folders: [{ path: "Travail", name: "Travail", unreadable: true, folders: [], notes: [] }] };
    expect(s.loaded(started, started.loadCounter, unreadable).chosenFolder).toBe("");
  });

  it("n'accepte aucun choix de dossier avant que le carnet soit lu", () => {
    const loading = s.initialState();
    expect(s.chooseFolder(loading, "Travail")).toBe(loading);
    expect(s.chooseFolder(loading, "")).toBe(loading);
  });

  it("choisir la racine ne déplie rien", () => {
    expect([...s.chooseFolder(ready(), "").expanded]).toEqual([]);
    expect([...s.chooseFolder(ready(), "Travail/Projets").expanded].sort()).toEqual(["Travail", "Travail/Projets"]);
  });

  it("une réponse d'enregistrement hors d'un envoi, ou d'un autre envoi, ne change rien", () => {
    const idle = ready();
    expect(s.saveSucceeded(idle, 1, note("", "x.md", "x"))).toBe(idle);
    expect(s.saveFailed(idle, 1, "write-failed")).toBe(idle);
    const sending = s.submit(s.edit(idle, "Courses")).state;
    const id = sending.saveCounter;
    expect(s.saveSucceeded(sending, id + 1, note("", "x.md", "x"))).toBe(sending);
    expect(s.saveFailed(sending, id + 1, "write-failed")).toBe(sending);
  });
});

