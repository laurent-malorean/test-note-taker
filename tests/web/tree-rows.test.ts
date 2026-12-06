import { describe, expect, it } from "vitest";
import type { FolderView } from "../../src/contract/http-api.ts";
import type { Row } from "../../src/web/tree-rows.ts";
import { folderKey, navigate, noteKey, visibleRows } from "../../src/web/tree-rows.ts";

const tree: FolderView = {
  path: "",
  name: "",
  folders: [
    { path: "Archives", name: "Archives", unreadable: true, folders: [], notes: [] },
    {
      path: "Travail",
      name: "Travail",
      folders: [{ path: "Travail/Projets", name: "Projets", folders: [], notes: [{ kind: "note", fileName: "Lancement.md", title: "Lancement" }] }],
      notes: [{ kind: "note", fileName: "Courses.md", title: "Courses" }, { kind: "unreadable", fileName: "ancien.md" }],
    },
    { path: "Vide", name: "Vide", folders: [], notes: [] },
  ],
  notes: [{ kind: "note", fileName: "a.md", title: "A" }],
};

describe("visibleRows", () => {
  it("ne montre que la racine dépliée et ses enfants quand rien n'est déplié", () => {
    const rows = visibleRows(tree, new Set());
    expect(rows.map((r) => r.key)).toEqual([folderKey(""), folderKey("Archives"), folderKey("Travail"), folderKey("Vide"), noteKey("", "a.md")]);
    expect(rows.map((r) => r.level)).toEqual([0, 1, 1, 1, 1]);
  });

  it("construit les lignes d'un dossier seulement quand il est déplié", () => {
    const rows = visibleRows(tree, new Set(["Travail"]));
    expect(rows.map((r) => r.key)).toContain(noteKey("Travail", "Courses.md"));
    expect(rows.map((r) => r.key)).not.toContain(noteKey("Travail/Projets", "Lancement.md"));
    const deeper = visibleRows(tree, new Set(["Travail", "Travail/Projets"]));
    expect(deeper.find((r) => r.key === noteKey("Travail/Projets", "Lancement.md"))?.level).toBe(3);
  });

  it("décrit chaque sorte de ligne", () => {
    const rows = visibleRows(tree, new Set(["Travail"]));
    const by = (key: string) => rows.find((r) => r.key === key);
    expect(by(folderKey(""))).toMatchObject({ kind: "folder", expandable: true, expanded: true, choosable: true, parent: undefined, label: "" });
    expect(by(folderKey("Archives"))).toMatchObject({ kind: "unreadable-folder", expandable: false, expanded: false, choosable: false });
    expect(by(folderKey("Travail"))).toMatchObject({ kind: "folder", expandable: true, expanded: true, choosable: true, parent: folderKey("") });
    expect(by(folderKey("Vide"))).toMatchObject({ expandable: false, choosable: true });
    expect(by(noteKey("Travail", "Courses.md"))).toMatchObject({ kind: "note", label: "Courses", choosable: false, path: "Travail", parent: folderKey("Travail"), fileName: "Courses.md", expandable: false, expanded: false });
    expect(by(noteKey("Travail", "ancien.md"))).toMatchObject({ kind: "unreadable-note", label: "ancien.md", choosable: false, expandable: false, expanded: false });
  });

  it("ne parcourt pas un dossier illisible, même déplié, et montre dossiers avant notes", () => {
    const rows = visibleRows(tree, new Set(["Travail", "Archives"]));
    expect(rows.map((r) => r.key).slice(0, 4)).toEqual([folderKey(""), folderKey("Archives"), folderKey("Travail"), folderKey("Travail/Projets")]);
    expect(rows.filter((r) => r.parent === folderKey("Archives"))).toEqual([]);
  });

  it("dit dépliable un dossier qui ne contient que des dossiers, ou que des notes, et pas un dossier vide", () => {
    const only = (extra: Partial<FolderView>): Row | undefined =>
      visibleRows({ path: "", name: "", folders: [{ path: "X", name: "X", folders: [], notes: [], ...extra }], notes: [] }, new Set()).find((r) => r.key === folderKey("X"));
    expect(only({ folders: [{ path: "X/Y", name: "Y", folders: [], notes: [] }] })?.expandable).toBe(true);
    expect(only({ notes: [{ kind: "note", fileName: "n.md", title: "n" }] })?.expandable).toBe(true);
    expect(only({})?.expandable).toBe(false);
  });

  it("garde la racine dépliée même vide, sans la dire dépliable", () => {
    const rows = visibleRows({ path: "", name: "", folders: [], notes: [] }, new Set());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ expandable: false, expanded: true });
  });
});

describe("navigate", () => {
  const rows = visibleRows(tree, new Set(["Travail"]));
  const keys = rows.map((r) => r.key);
  const go = (from: string, key: string) => navigate(rows, from, key);

  it("flèches haut et bas, sans sortir de la liste", () => {
    expect(go(keys[0] ?? "", "ArrowDown")).toEqual({ activeKey: keys[1] });
    expect(go(keys[1] ?? "", "ArrowUp")).toEqual({ activeKey: keys[0] });
    expect(go(keys[0] ?? "", "ArrowUp")).toEqual({ activeKey: keys[0] });
    expect(go(keys.at(-1) ?? "", "ArrowDown")).toEqual({ activeKey: keys.at(-1) });
  });

  it("flèche haut recule d'une seule ligne, y compris depuis le milieu de la liste", () => {
    expect(go(keys[3] ?? "", "ArrowUp")).toEqual({ activeKey: keys[2] });
    expect(go(keys[2] ?? "", "ArrowUp")).toEqual({ activeKey: keys[1] });
  });

  it("début et fin", () => {
    expect(go(keys[3] ?? "", "Home")).toEqual({ activeKey: keys[0] });
    expect(go(keys[0] ?? "", "End")).toEqual({ activeKey: keys.at(-1) });
    expect(go(keys.at(-1) ?? "", "End")).toEqual({ activeKey: keys.at(-1) });
  });

  it("flèche droite : déplie un dossier replié, sinon va au premier enfant, sinon ne fait rien", () => {
    const collapsed = visibleRows(tree, new Set());
    expect(navigate(collapsed, folderKey("Travail"), "ArrowRight")).toEqual({ activeKey: folderKey("Travail"), action: { type: "toggle", path: "Travail" } });
    expect(go(folderKey("Travail"), "ArrowRight")).toEqual({ activeKey: folderKey("Travail/Projets") });
    expect(go(folderKey("Vide"), "ArrowRight")).toEqual({ activeKey: folderKey("Vide") });
    expect(go(noteKey("Travail", "Courses.md"), "ArrowRight")).toEqual({ activeKey: noteKey("Travail", "Courses.md") });
  });

  it("un dossier vide, même déplié, n'est ni replié ni ouvert par les flèches : droite ne bouge pas, gauche va au parent", () => {
    const withEmptyOpen = visibleRows(tree, new Set(["Travail", "Vide"]));
    expect(navigate(withEmptyOpen, folderKey("Vide"), "ArrowRight")).toEqual({ activeKey: folderKey("Vide") });
    expect(navigate(withEmptyOpen, folderKey("Vide"), "ArrowLeft")).toEqual({ activeKey: folderKey("") });
  });

  it("flèche gauche : replie un dossier déplié, sinon va au parent, jamais au-delà de la racine", () => {
    expect(go(folderKey("Travail"), "ArrowLeft")).toEqual({ activeKey: folderKey("Travail"), action: { type: "toggle", path: "Travail" } });
    expect(go(folderKey("Vide"), "ArrowLeft")).toEqual({ activeKey: folderKey("") });
    expect(go(noteKey("Travail", "Courses.md"), "ArrowLeft")).toEqual({ activeKey: folderKey("Travail") });
    expect(go(folderKey(""), "ArrowLeft")).toEqual({ activeKey: folderKey("") });
  });

  it("Entrée et Espace choisissent un dossier, sans effet sur une note ou un dossier illisible", () => {
    for (const key of ["Enter", " "]) {
      expect(go(folderKey("Travail"), key)).toEqual({ activeKey: folderKey("Travail"), action: { type: "choose", path: "Travail" } });
      expect(go(folderKey("Archives"), key)).toEqual({ activeKey: folderKey("Archives") });
      expect(go(noteKey("Travail", "Courses.md"), key)).toEqual({ activeKey: noteKey("Travail", "Courses.md") });
    }
  });

  it("ignore les autres touches et une ligne inconnue", () => {
    expect(go(keys[0] ?? "", "a")).toBeUndefined();
    expect(go("d:inconnu", "ArrowDown")).toBeUndefined();
  });
});
