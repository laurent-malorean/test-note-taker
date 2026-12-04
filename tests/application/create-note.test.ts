import { beforeEach, describe, expect, it } from "vitest";
import { makeCreateNote } from "../../src/application/create-note.ts";
import { FakeNoteStore } from "./fake-note-store.ts";

let store: FakeNoteStore;
let createNote: ReturnType<typeof makeCreateNote>;

beforeEach(() => {
  store = new FakeNoteStore();
  store.addFolder("Travail");
  store.addFolder("Perso");
  createNote = makeCreateNote(store);
});

describe("createNote", () => {
  // @spec notes.creer-note.dans-un-dossier
  it("crée le fichier dans le dossier avec exactement le texte, et renvoie le nom réellement créé", async () => {
    const result = await createNote({ folder: "Travail", text: "Réunion\nOrdre du jour" });
    expect(result).toEqual({ ok: true, value: { folder: "Travail", fileName: "Réunion.md", title: "Réunion" } });
    expect(store.text("Travail", "Réunion.md")).toBe("Réunion\nOrdre du jour");
    expect(store.names("")).toEqual([]);
  });

  // @spec notes.eviter-doublon.texte-inchange
  it("garde le texte quand le nom change", async () => {
    store.addFile("Travail", "Courses.md", "ancien");
    const result = await createNote({ folder: "Travail", text: "Courses\nPain" });
    expect(result).toEqual({ ok: true, value: { folder: "Travail", fileName: "Courses 2.md", title: "Courses" } });
    expect(store.text("Travail", "Courses 2.md")).toBe("Courses\nPain");
    expect(store.text("Travail", "Courses.md")).toBe("ancien");
  });

  // @spec notes.eviter-doublon.autre-dossier
  it("ne tient compte que des noms du dossier choisi", async () => {
    store.addFile("Travail", "Courses.md", "x");
    const result = await createNote({ folder: "Perso", text: "Courses" });
    expect(result.ok && result.value.fileName).toBe("Courses.md");
  });

  // @spec notes.eviter-doublon.simultane
  // @rule dossier.noms-uniques
  it("fait passer deux créations simultanées l'une après l'autre : deux fichiers, aucun nom repris", async () => {
    const [a, b] = await Promise.all([
      createNote({ folder: "Travail", text: "Courses\nA" }),
      createNote({ folder: "Travail", text: "Courses\nB" }),
    ]);
    expect(a.ok && a.value.fileName).toBe("Courses.md");
    expect(b.ok && b.value.fileName).toBe("Courses 2.md");
    expect(store.text("Travail", "Courses.md")).toBe("Courses\nA");
    expect(store.text("Travail", "Courses 2.md")).toBe("Courses\nB");
    expect(store.createCalls.map((c) => c.fileName)).toEqual(["Courses.md", "Courses 2.md"]);
  });

  // @spec notes.eviter-doublon.simultane-casse
  it("distingue deux titres qui ne diffèrent que par la casse, créés en même temps", async () => {
    await Promise.all([createNote({ folder: "Travail", text: "Courses" }), createNote({ folder: "Travail", text: "courses" })]);
    expect(store.names("Travail").sort()).toEqual(["Courses.md", "courses 2.md"]);
    expect(store.createCalls).toHaveLength(2);
  });

  it("continue la file après un échec", async () => {
    store.failCreateWith = "io-failed";
    const first = createNote({ folder: "Travail", text: "a" });
    const second = createNote({ folder: "Travail", text: "b" });
    expect((await first).ok).toBe(false);
    store.failCreateWith = null;
    expect((await second).ok).toBe(true);
    expect(store.names("Travail")).toEqual(["b.md"]);
  });

  it("propage une exception du stockage et continue la file", async () => {
    const original = store.listNames.bind(store);
    store.listNames = async () => {
      throw new Error("panne imprévue");
    };
    const first = createNote({ folder: "Travail", text: "a" });
    await expect(first).rejects.toThrow("panne imprévue");
    store.listNames = original;
    expect((await createNote({ folder: "Travail", text: "c" })).ok).toBe(true);
  });

  // @spec notes.refuser-ecrasement.fichier-apparu
  // @spec notes.refuser-ecrasement.fichier-apparu-casse
  // @rule note.jamais-ecrasee
  it("choisit un autre nom quand un fichier apparaît après le choix du nom, sans toucher au fichier apparu", async () => {
    store.beforeCreate = (_f, _n, files) => files.set("courses.md", new TextEncoder().encode("autre logiciel"));
    const result = await createNote({ folder: "Travail", text: "Courses\nmoi" });
    expect(result.ok && result.value.fileName).toBe("Courses 2.md");
    expect(store.text("Travail", "courses.md")).toBe("autre logiciel");
    expect(store.text("Travail", "Courses 2.md")).toBe("Courses\nmoi");
    expect(store.createCalls.map((c) => c.fileName)).toEqual(["Courses.md", "Courses 2.md"]);
  });

  // @spec notes.refuser-ecrasement.panne-apres-ecriture
  it("crée une seconde note quand la demande est rejouée, sans rien écraser", async () => {
    await createNote({ folder: "Travail", text: "Courses" });
    const again = await createNote({ folder: "Travail", text: "Courses" });
    expect(again.ok && again.value.fileName).toBe("Courses 2.md");
    expect(store.names("Travail").sort()).toEqual(["Courses 2.md", "Courses.md"]);
  });

  // @spec notes.ecrire-completement.nouvel-essai
  it("crée la note une seule fois au nouvel essai, avec exactement le texte", async () => {
    store.failCreateWith = "io-failed";
    expect(await createNote({ folder: "Travail", text: "Texte\nrestant" })).toEqual({ ok: false, error: "write-failed" });
    expect(store.names("Travail")).toEqual([]);
    store.failCreateWith = null;
    const retry = await createNote({ folder: "Travail", text: "Texte\nrestant" });
    expect(retry.ok && retry.value.fileName).toBe("Texte.md");
    expect(store.names("Travail")).toEqual(["Texte.md"]);
    expect(store.text("Travail", "Texte.md")).toBe("Texte\nrestant");
  });

  it("abandonne après 100 essais", async () => {
    store.alwaysTaken = true;
    expect(await createNote({ folder: "Travail", text: "a" })).toEqual({ ok: false, error: "write-failed" });
    expect(store.createCalls).toHaveLength(100);
  });

  it("refuse avec write-failed quand la lecture des noms échoue, rien n'est créé", async () => {
    store.failListWith = "io-failed";
    expect(await createNote({ folder: "Travail", text: "a" })).toEqual({ ok: false, error: "write-failed" });
    expect(store.createCalls).toEqual([]);
  });

  // @spec notes.creer-note.dossier-disparu
  it("refuse quand le dossier n'existe plus, sans rien créer", async () => {
    expect(await createNote({ folder: "Supprime", text: "a" })).toEqual({ ok: false, error: "folder-missing" });
    expect(store.folders.has("Supprime")).toBe(false);
    expect(store.createCalls).toEqual([]);
  });

  it("transmet le refus de confinement du stockage", async () => {
    store.failListWith = "outside-notebook";
    expect(await createNote({ folder: "Lien", text: "a" })).toEqual({ ok: false, error: "outside-notebook" });
  });

  it("transmet un refus de confinement ou de dossier au moment de l'écriture", async () => {
    store.failCreateWith = "folder-missing";
    expect(await createNote({ folder: "Travail", text: "a" })).toEqual({ ok: false, error: "folder-missing" });
  });

  // @rule carnet.confinement
  it("refuse un chemin hors du carnet avant tout accès au disque", async () => {
    expect(await createNote({ folder: "../ailleurs", text: "a" })).toEqual({ ok: false, error: "outside-notebook" });
    expect(store.createCalls).toEqual([]);
  });

  // @spec notes.creer-note.texte-vide
  it("refuse un texte vide avant tout accès au disque", async () => {
    store.failListWith = "io-failed";
    expect(await createNote({ folder: "Travail", text: "  \n" })).toEqual({ ok: false, error: "empty-note" });
    expect(store.createCalls).toEqual([]);
  });

  // @spec notes.creer-note.texte-trop-long
  it("refuse un texte trop long", async () => {
    expect(await createNote({ folder: "Travail", text: "a".repeat(10_485_761) })).toEqual({ ok: false, error: "too-large" });
    expect(store.names("Travail")).toEqual([]);
  });

  // @spec notes.nommer-fichier.que-des-caracteres-interdits
  it("nomme la note Sans titre quand le titre n'est fait que de caractères interdits", async () => {
    const result = await createNote({ folder: "Travail", text: "///\nsuite" });
    expect(result.ok && result.value.fileName).toBe("Sans titre.md");
    expect(result.ok && result.value.title).toBe("///");
  });
});
