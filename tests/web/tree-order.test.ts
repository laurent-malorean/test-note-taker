import { describe, expect, it } from "vitest";
import type { FolderView, NoteView } from "../../src/contract/http-api.ts";
import { compareFolders, compareNotes, findFolder, insertNote, sortTree } from "../../src/web/tree-order.ts";

const folder = (name: string, path = name, extra: Partial<FolderView> = {}): FolderView => ({ path, name, folders: [], notes: [], ...extra });
const note = (title: string, fileName = `${title}.md`): NoteView => ({ kind: "note", fileName, title });

describe("sortTree", () => {
  it("trie en français, chiffres dans l'ordre naturel, accents et casse ignorés", () => {
    const root = folder("", "", {
      folders: [folder("Zèbre"), folder("note 10"), folder("Note 2"), folder("école"), folder("Ecole2")],
      notes: [note("Note 10"), note("Note 2"), note("éclair"), note("Eclat")],
    });
    const sorted = sortTree(root);
    expect(sorted.folders.map((f) => f.name)).toEqual(["école", "Ecole2", "Note 2", "note 10", "Zèbre"]);
    expect(sorted.notes.map((n) => (n.kind === "note" ? n.title : ""))).toEqual(["éclair", "Eclat", "Note 2", "Note 10"]);
  });

  it("trie les notes illisibles par nom de fichier, avec les autres notes", () => {
    const sorted = sortTree(folder("", "", { notes: [note("Zed"), { kind: "unreadable", fileName: "ancien.md" }, note("Beta")] }));
    expect(sorted.notes.map((n) => n.fileName)).toEqual(["ancien.md", "Beta.md", "Zed.md"]);
  });

  it("départage deux titres équivalents par le nom de fichier, de façon stable", () => {
    const a = note("Courses", "b.md");
    const b = note("courses", "a.md");
    expect(sortTree(folder("", "", { notes: [a, b] })).notes.map((n) => n.fileName)).toEqual(["a.md", "b.md"]);
    expect(sortTree(folder("", "", { notes: [b, a] })).notes.map((n) => n.fileName)).toEqual(["a.md", "b.md"]);
    expect(sortTree(folder("", "", { folders: [folder("x", "2"), folder("X", "1")] })).folders.map((f) => f.name)).toEqual(["X", "x"]);
  });

  it("trie récursivement sans modifier l'original", () => {
    const original = folder("", "", { folders: [folder("b", "b", { folders: [folder("z", "b/z"), folder("y", "b/y")] }), folder("a")] });
    const sorted = sortTree(original);
    expect(sorted.folders.map((f) => f.name)).toEqual(["a", "b"]);
    expect(sorted.folders[1]?.folders.map((f) => f.name)).toEqual(["y", "z"]);
    expect(original.folders.map((f) => f.name)).toEqual(["b", "a"]);
  });
});

describe("findFolder", () => {
  const root = folder("", "", { folders: [folder("Travail", "Travail", { folders: [folder("Projets", "Travail/Projets")] })] });
  it("trouve la racine, un dossier et un sous-dossier, ou rien", () => {
    expect(findFolder(root, "")).toBe(root);
    expect(findFolder(root, "Travail/Projets")?.name).toBe("Projets");
    expect(findFolder(root, "Travail/Autre")).toBeUndefined();
    expect(findFolder(root, "Autre/Projets")).toBeUndefined();
    expect(findFolder(root, "Travail/")).toBeUndefined();
    expect(findFolder(root, "Travail//Projets")).toBeUndefined();
    expect(findFolder(root, "Travail")?.name).toBe("Travail");
  });
});

describe("insertNote", () => {
  const root = folder("", "", { folders: [folder("Travail", "Travail", { notes: [note("Alpha"), note("Zed")] })], notes: [note("Racine")] });

  it("insère à sa place dans son dossier, sans toucher au reste", () => {
    const next = insertNote(root, "Travail", note("Milieu"));
    expect(next.folders[0]?.notes.map((n) => n.fileName)).toEqual(["Alpha.md", "Milieu.md", "Zed.md"]);
    expect(next.notes).toBe(root.notes);
    expect(root.folders[0]?.notes).toHaveLength(2);
  });

  it("insère à la racine", () => {
    expect(insertNote(root, "", note("Autre")).notes.map((n) => n.fileName)).toEqual(["Autre.md", "Racine.md"]);
  });

  it("n'insère qu'une fois (clé : dossier et nom de fichier)", () => {
    const once = insertNote(root, "Travail", note("Alpha"));
    expect(once.folders[0]?.notes).toHaveLength(2);
    expect(once.folders[0]).toBe(root.folders[0]);
  });

  it("ignore un dossier absent", () => {
    expect(insertNote(root, "Absent", note("X")).folders).toEqual(root.folders);
    expect(insertNote(root, "Travail/Absent", note("X")).folders[0]?.notes).toHaveLength(2);
  });
});

describe("ordre strict de départage", () => {
  it("place la majuscule avant la minuscule quand deux noms ne diffèrent que par la casse, dans les deux sens", () => {
    expect(compareFolders(folder("Ab"), folder("ab"))).toBeLessThan(0);
    expect(compareFolders(folder("ab"), folder("Ab"))).toBeGreaterThan(0);
    expect(compareNotes(note("x", "A.md"), note("x", "a.md"))).toBeLessThan(0);
    expect(compareNotes(note("x", "a.md"), note("x", "A.md"))).toBeGreaterThan(0);
  });

  it("tient deux éléments identiques pour égaux", () => {
    expect(compareFolders(folder("Ab"), folder("Ab"))).toBe(0);
    expect(compareNotes(note("x", "a.md"), note("x", "a.md"))).toBe(0);
  });

  it("trie une note lisible par son titre et non par son nom de fichier", () => {
    const sorted = sortTree(folder("", "", { notes: [note("Zèbre", "a.md"), note("Alpha", "z.md")] }));
    expect(sorted.notes.map((n) => n.fileName)).toEqual(["z.md", "a.md"]);
  });

  it("classe une note illisible, par son nom de fichier, entre deux notes lisibles triées par titre", () => {
    const sorted = sortTree(folder("", "", { notes: [note("Yacht", "a.md"), { kind: "unreadable", fileName: "m.md" }, note("Bravo", "z.md")] }));
    expect(sorted.notes.map((n) => n.fileName)).toEqual(["z.md", "m.md", "a.md"]);
  });
});
