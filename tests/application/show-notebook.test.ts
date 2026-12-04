import { beforeEach, describe, expect, it } from "vitest";
import { makeShowNotebook } from "../../src/application/show-notebook.ts";
import { fail, ok } from "../../src/domain/result.ts";
import { FakeNoteStore } from "./fake-note-store.ts";

let store: FakeNoteStore;
beforeEach(() => {
  store = new FakeNoteStore();
});
const show = () => makeShowNotebook(store)();

describe("showNotebook", () => {
  // @spec notes.afficher-carnet.arborescence
  it("renvoie l'arborescence avec le titre de chaque note", async () => {
    store.tree = ok({
      path: "",
      name: "",
      folders: [
        {
          path: "Travail",
          name: "Travail",
          folders: [{ path: "Travail/Projets", name: "Projets", folders: [], notes: [] }],
          notes: [{ kind: "note", fileName: "Réunion.md", head: "# Réunion\nOrdre" }],
        },
      ],
      notes: [{ kind: "note", fileName: "a.md", head: "Courses\r\nPain" }],
    });
    expect(await show()).toEqual(
      ok({
        path: "",
        name: "",
        folders: [
          {
            path: "Travail",
            name: "Travail",
            folders: [{ path: "Travail/Projets", name: "Projets", folders: [], notes: [] }],
            notes: [{ kind: "note", fileName: "Réunion.md", title: "Réunion" }],
          },
        ],
        notes: [{ kind: "note", fileName: "a.md", title: "Courses" }],
      }),
    );
  });

  // @spec notes.afficher-carnet.note-vide
  it("donne « Sans titre » à une note vide ou à première ligne vide", async () => {
    store.tree = ok({
      path: "",
      name: "",
      folders: [],
      notes: [
        { kind: "note", fileName: "vide.md", head: "" },
        { kind: "note", fileName: "autre.md", head: "\nCourses" },
      ],
    });
    const result = await show();
    expect(result.ok && result.value.notes.map((n) => n.kind === "note" && n.title)).toEqual(["Sans titre", "Sans titre"]);
  });

  // @spec notes.afficher-carnet.note-illisible
  // @spec notes.afficher-carnet.dossier-illisible
  it("garde les entrées illisibles, sans bloquer le reste", async () => {
    store.tree = ok({
      path: "",
      name: "",
      folders: [{ path: "Archives", name: "Archives", unreadable: true, folders: [], notes: [] }],
      notes: [
        { kind: "unreadable", fileName: "ancien.md" },
        { kind: "note", fileName: "ok.md", head: "Bien" },
      ],
    });
    const result = await show();
    expect(result).toEqual(
      ok({
        path: "",
        name: "",
        folders: [{ path: "Archives", name: "Archives", unreadable: true, folders: [], notes: [] }],
        notes: [
          { kind: "unreadable", fileName: "ancien.md" },
          { kind: "note", fileName: "ok.md", title: "Bien" },
        ],
      }),
    );
  });

  // @spec notes.afficher-carnet.carnet-vide
  it("renvoie un carnet vide, distinct d'un échec", async () => {
    expect(await show()).toEqual(ok({ path: "", name: "", folders: [], notes: [] }));
  });

  it("transmet l'échec de lecture du carnet", async () => {
    store.tree = fail("read-failed");
    expect(await show()).toEqual(fail("read-failed"));
  });
});
