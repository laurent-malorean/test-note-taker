import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeCreateNote } from "../../src/application/create-note.ts";
import { makeShowNotebook } from "../../src/application/show-notebook.ts";
import type { FsOps } from "../../src/infrastructure/file-system-note-store.ts";
import { FileSystemNoteStore } from "../../src/infrastructure/file-system-note-store.ts";
import { cleanSandboxes, errno, file, isRoot, link, makeSandbox, names, realOps, withFaults } from "./disk.ts";

afterEach(cleanSandboxes);

function open(notebook: string, fs: FsOps = realOps, log: (message: string) => void = () => undefined) {
  const store = new FileSystemNoteStore(notebook, fs, log);
  return { store, create: makeCreateNote(store), show: makeShowNotebook(store) };
}

const bytesOf = (text: string) => new TextEncoder().encode(text);
const read = (path: string) => readFileSync(path, "utf8");

describe("lecture du carnet", () => {
  // @spec notes.afficher-carnet.arborescence
  it("lit les dossiers, les sous-dossiers et les notes avec leurs chemins relatifs", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail/Projets/Lancement.md"), "Lancement");
    file(join(notebook, "Travail/Courses.md"), "Courses");
    file(join(notebook, "a.md"), "Courses\nPain");
    const result = await open(notebook).show();
    expect(result).toEqual({
      ok: true,
      value: {
        path: "",
        name: "",
        folders: [
          {
            path: "Travail",
            name: "Travail",
            folders: [{ path: "Travail/Projets", name: "Projets", folders: [], notes: [{ kind: "note", fileName: "Lancement.md", title: "Lancement" }] }],
            notes: [{ kind: "note", fileName: "Courses.md", title: "Courses" }],
          },
        ],
        notes: [{ kind: "note", fileName: "a.md", title: "Courses" }],
      },
    });
  });

  // @spec notes.afficher-carnet.carnet-vide
  it("lit un carnet vide comme un carnet sans dossier ni note", async () => {
    const { notebook } = makeSandbox();
    expect(await open(notebook).show()).toEqual({ ok: true, value: { path: "", name: "", folders: [], notes: [] } });
  });

  it("échoue quand le carnet a disparu", async () => {
    const { root } = makeSandbox();
    expect(await open(join(root, "absent")).show()).toEqual({ ok: false, error: "read-failed" });
  });

  // @spec notes.afficher-carnet.carnet-choisi-au-lancement
  it("n'affiche rien qui soit hors du carnet choisi", async () => {
    const { notebook, root } = makeSandbox();
    file(join(notebook, "Courses.md"), "Courses");
    file(join(root, "Voisine.md"), "Voisine");
    const result = await open(notebook).show();
    expect(result.ok && result.value.notes).toEqual([{ kind: "note", fileName: "Courses.md", title: "Courses" }]);
    expect(result.ok && result.value.folders).toEqual([]);
  });

  // @spec notes.afficher-carnet.autres-fichiers
  it("ignore les fichiers qui ne sont pas des notes", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "liste.txt"), "x");
    file(join(notebook, "photo.png"), "x");
    file(join(notebook, "Courses.md"), "Courses");
    const result = await open(notebook).show();
    expect(result.ok && result.value.notes).toEqual([{ kind: "note", fileName: "Courses.md", title: "Courses" }]);
  });

  // @spec notes.afficher-carnet.elements-caches
  // @rule carnet.elements-caches-ignores
  it("ignore les fichiers et dossiers cachés, sans les parcourir", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Courses.md"), "Courses");
    file(join(notebook, ".brouillon.md"), "x");
    file(join(notebook, ".obsidian/Réglages.md"), "x");
    const opened: string[] = [];
    const spy = withFaults({
      readdir: ((path: string, ...rest: unknown[]) => {
        opened.push(String(path));
        return (realOps.readdir as (...args: unknown[]) => unknown)(path, ...rest);
      }) as FsOps["readdir"],
    });
    const result = await open(notebook, spy).show();
    expect(result.ok && result.value.notes.map((n) => n.fileName)).toEqual(["Courses.md"]);
    expect(result.ok && result.value.folders).toEqual([]);
    expect(opened.some((p) => p.includes(".obsidian"))).toBe(false);
  });

  // @spec notes.afficher-carnet.extension-casse
  it("reconnaît l'extension sans tenir compte de la casse", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "LISTE.MD"), "Liste");
    file(join(notebook, "Idées.Md"), "Idées");
    const result = await open(notebook).show();
    const titles = result.ok ? result.value.notes.map((n) => n.kind === "note" && n.title).sort() : [];
    expect(titles).toEqual(["Idées", "Liste"]);
  });

  // @spec notes.afficher-carnet.titre-unicode
  it("lit un titre avec accents et emojis", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "u.md"), "Été 🌞 à Kraków\nsuite");
    const result = await open(notebook).show();
    expect(result.ok && result.value.notes).toEqual([{ kind: "note", fileName: "u.md", title: "Été 🌞 à Kraków" }]);
  });

  // @spec notes.afficher-carnet.fins-de-ligne-windows
  it("lit un titre sans caractère invisible quand le fichier a des fins de ligne Windows, sans le modifier", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "w.md"), "Courses\r\nPain\r\n");
    const result = await open(notebook).show();
    expect(result.ok && result.value.notes).toEqual([{ kind: "note", fileName: "w.md", title: "Courses" }]);
    expect(read(join(notebook, "w.md"))).toBe("Courses\r\nPain\r\n");
  });

  // @spec notes.afficher-carnet.titre-marques-markdown
  it("affiche les titres sans marques et laisse le texte des fichiers inchangé", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "1.md"), "# Courses");
    file(join(notebook, "2.md"), "- Liste");
    file(join(notebook, "3.md"), "> Citation");
    const result = await open(notebook).show();
    const titles = result.ok ? result.value.notes.map((n) => n.kind === "note" && n.title) : [];
    expect(titles).toEqual(["Courses", "Liste", "Citation"]);
    expect([read(join(notebook, "1.md")), read(join(notebook, "2.md")), read(join(notebook, "3.md"))]).toEqual(["# Courses", "- Liste", "> Citation"]);
  });

  // @spec notes.afficher-carnet.note-vide
  it("lit un fichier vide ou à première ligne vide", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "vide.md"), "");
    file(join(notebook, "ligne.md"), "\nCourses");
    const result = await open(notebook).show();
    const titles = result.ok ? result.value.notes.map((n) => n.kind === "note" && n.title) : [];
    expect(titles).toEqual(["Sans titre", "Sans titre"]);
  });

  it("coupe la lecture à 4 Kio sans abîmer un caractère coupé en deux", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "long.md"), "é".repeat(5000));
    const result = await open(notebook).show();
    const note = result.ok ? result.value.notes[0] : undefined;
    expect(note?.kind).toBe("note");
    expect(note?.kind === "note" && note.title.startsWith("éé")).toBe(true);
    expect(note?.kind === "note" && note.title.length).toBe(2048);
  });

  // @spec notes.afficher-carnet.note-illisible
  it("affiche une note non UTF-8 comme illisible, sans bloquer les autres ni la modifier", async () => {
    const { notebook } = makeSandbox();
    const latin1 = Uint8Array.from([0x43, 0x61, 0x66, 0xe9]);
    file(join(notebook, "ancien.md"), latin1);
    file(join(notebook, "bonne.md"), "Bonne");
    mkdirSync(join(notebook, "Dossier"));
    const result = await open(notebook).show();
    expect(result.ok && result.value.notes).toEqual([
      { kind: "unreadable", fileName: "ancien.md" },
      { kind: "note", fileName: "bonne.md", title: "Bonne" },
    ]);
    expect(result.ok && result.value.folders.map((f) => f.name)).toEqual(["Dossier"]);
    expect(Array.from(readFileSync(join(notebook, "ancien.md")))).toEqual(Array.from(latin1));
  });

  // @spec notes.afficher-carnet.note-illisible
  it.skipIf(isRoot())("affiche une note sans droit de lecture comme illisible", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "secret.md"), "Secret");
    file(join(notebook, "bonne.md"), "Bonne");
    chmodSync(join(notebook, "secret.md"), 0o000);
    const result = await open(notebook).show();
    expect(result.ok && result.value.notes).toEqual([
      { kind: "note", fileName: "bonne.md", title: "Bonne" },
      { kind: "unreadable", fileName: "secret.md" },
    ].sort((a, b) => a.fileName.localeCompare(b.fileName)));
    chmodSync(join(notebook, "secret.md"), 0o644);
    expect(read(join(notebook, "secret.md"))).toBe("Secret");
  });

  // @spec notes.afficher-carnet.dossier-illisible
  it.skipIf(isRoot())("affiche un dossier sans droit de lecture comme illisible et vide, sans bloquer les autres", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Archives/Vieux.md"), "Vieux");
    file(join(notebook, "Travail/Courses.md"), "Courses");
    chmodSync(join(notebook, "Archives"), 0o000);
    const result = await open(notebook).show();
    expect(result.ok && result.value.folders).toEqual([
      { path: "Archives", name: "Archives", unreadable: true, folders: [], notes: [] },
      { path: "Travail", name: "Travail", folders: [], notes: [{ kind: "note", fileName: "Courses.md", title: "Courses" }] },
    ]);
    chmodSync(join(notebook, "Archives"), 0o755);
    expect(names(join(notebook, "Archives"))).toEqual(["Vieux.md"]);
  });

  // @spec notes.afficher-carnet.lien-symbolique-exterieur
  // @rule carnet.confinement
  it("ne suit pas un lien symbolique vers un dossier extérieur et ne lit rien hors du carnet", async () => {
    const { notebook, outside } = makeSandbox();
    file(join(outside, "Secret.md"), "Secret");
    link(outside, join(notebook, "Lien"));
    file(join(notebook, "Courses.md"), "Courses");
    const touched: string[] = [];
    const record = <K extends keyof FsOps>(name: K): FsOps[K] =>
      ((path: string, ...rest: unknown[]) => {
        touched.push(String(path));
        return (realOps[name] as (...args: unknown[]) => unknown)(path, ...rest);
      }) as FsOps[K];
    const spy = withFaults({ readdir: record("readdir"), open: record("open"), lstat: record("lstat") });
    const result = await open(notebook, spy).show();
    expect(result.ok && result.value.folders).toEqual([]);
    expect(result.ok && result.value.notes.map((n) => n.fileName)).toEqual(["Courses.md"]);
    expect(touched.some((p) => p.startsWith(outside))).toBe(false);
  });

  // @spec notes.afficher-carnet.lien-symbolique-interieur
  // @rule carnet.liens-non-suivis
  it("n'affiche ni le lien vers un dossier du carnet, ni le lien vers une note du carnet", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail/Courses.md"), "Courses");
    symlinkSync("Travail", join(notebook, "Raccourci"));
    symlinkSync("Travail/Courses.md", join(notebook, "Copie.md"));
    const result = await open(notebook).show();
    expect(result.ok && result.value.folders.map((f) => f.name)).toEqual(["Travail"]);
    expect(result.ok && result.value.notes).toEqual([]);
    expect(result.ok && result.value.folders[0]?.notes).toEqual([{ kind: "note", fileName: "Courses.md", title: "Courses" }]);
  });

  it("n'ouvre jamais plus de 32 fichiers à la fois", async () => {
    const { notebook } = makeSandbox();
    for (let i = 0; i < 100; i++) file(join(notebook, `n${i}.md`), `Note ${i}`);
    let current = 0;
    let max = 0;
    const spy = withFaults({
      open: (async (...args: Parameters<FsOps["open"]>) => {
        current += 1;
        max = Math.max(max, current);
        const handle = await realOps.open(...args);
        const close = handle.close.bind(handle);
        handle.close = async () => {
          current -= 1;
          return close();
        };
        return handle;
      }) as FsOps["open"],
    });
    const result = await open(notebook, spy).show();
    expect(result.ok && result.value.notes).toHaveLength(100);
    expect(max).toBeLessThanOrEqual(32);
    expect(max).toBeGreaterThan(1);
  });
});

describe("création d'une note sur le disque", () => {
  // @spec notes.creer-note.dans-un-dossier
  it("écrit le fichier dans le dossier avec exactement le texte, et rien d'autre ne reste", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    const { create, show } = open(notebook);
    const result = await create({ folder: "Travail", text: "Réunion\nOrdre du jour" });
    expect(result).toEqual({ ok: true, value: { folder: "Travail", fileName: "Réunion.md", title: "Réunion" } });
    expect(names(join(notebook, "Travail"))).toEqual(["Réunion.md"]);
    expect(read(join(notebook, "Travail/Réunion.md"))).toBe("Réunion\nOrdre du jour");
    const tree = await show();
    expect(tree.ok && tree.value.folders[0]?.notes).toEqual([{ kind: "note", fileName: "Réunion.md", title: "Réunion" }]);
  });

  // @spec notes.creer-note.a-la-racine
  it("crée à la racine du carnet", async () => {
    const { notebook } = makeSandbox();
    expect((await open(notebook).create({ folder: "", text: "Courses" })).ok).toBe(true);
    expect(names(notebook)).toEqual(["Courses.md"]);
  });

  // @spec notes.creer-note.sous-dossier
  it("crée dans le sous-dossier et nulle part ailleurs", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail/Projets"), { recursive: true });
    await open(notebook).create({ folder: "Travail/Projets", text: "Lancement" });
    expect(names(join(notebook, "Travail/Projets"))).toEqual(["Lancement.md"]);
    expect(names(join(notebook, "Travail"))).toEqual(["Projets"]);
    expect(names(notebook)).toEqual(["Travail"]);
  });

  // @spec notes.creer-note.texte-exact
  // @spec notes.creer-note.fins-de-ligne
  // @rule note.fichier-markdown
  it("écrit exactement le texte en UTF-8 sans marque d'ordre des octets ni conversion de fin de ligne", async () => {
    const { notebook } = makeSandbox();
    const text = "Été 🌞 à Kraków  \r\n\r\n\tretrait\nfin  ";
    await open(notebook).create({ folder: "", text });
    const content = readFileSync(join(notebook, "Été 🌞 à Kraków.md"));
    expect(Array.from(content)).toEqual(Array.from(bytesOf(text)));
    expect(Array.from(content.subarray(0, 3))).not.toEqual([0xef, 0xbb, 0xbf]);
  });

  // @spec notes.creer-note.texte-tres-long
  it("écrit un texte de 5 Mo exactement", async () => {
    const { notebook } = makeSandbox();
    const text = `Gros\n${"x".repeat(5_000_000)}`;
    await open(notebook).create({ folder: "", text });
    expect(read(join(notebook, "Gros.md"))).toBe(text);
  });

  // @spec notes.creer-note.taille-maximale
  it("écrit un texte de 10 Mio exactement", async () => {
    const { notebook } = makeSandbox();
    const text = `Max\n${"y".repeat(10_485_760 - 4)}`;
    const result = await open(notebook).create({ folder: "", text });
    expect(result.ok).toBe(true);
    expect(statSync(join(notebook, "Max.md")).size).toBe(10_485_760);
  });

  // @spec notes.creer-note.dossier-disparu
  it("refuse quand le dossier n'existe plus et ne le recrée pas", async () => {
    const { notebook } = makeSandbox();
    expect(await open(notebook).create({ folder: "Travail", text: "a" })).toEqual({ ok: false, error: "folder-missing" });
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.creer-note.dossier-devenu-fichier
  it("refuse quand le dossier est devenu un fichier, qui reste inchangé", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail"), "je suis un fichier");
    expect(await open(notebook).create({ folder: "Travail", text: "a" })).toEqual({ ok: false, error: "folder-missing" });
    expect(read(join(notebook, "Travail"))).toBe("je suis un fichier");
    expect(names(notebook)).toEqual(["Travail"]);
  });

  it("refuse un dossier de chemin sous un fichier", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail"), "fichier");
    expect(await open(notebook).create({ folder: "Travail/Projets", text: "a" })).toEqual({ ok: false, error: "folder-missing" });
  });

  it("échoue en write-failed quand le carnet a disparu", async () => {
    const { root } = makeSandbox();
    expect(await open(join(root, "absent")).create({ folder: "", text: "a" })).toEqual({ ok: false, error: "write-failed" });
  });

  // @spec notes.eviter-doublon.meme-titre
  it("choisit un autre nom quand le nom est pris, sans toucher au fichier existant", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail/Courses.md"), "ancien");
    const result = await open(notebook).create({ folder: "Travail", text: "Courses\nPain" });
    expect(result.ok && result.value.fileName).toBe("Courses 2.md");
    expect(read(join(notebook, "Travail/Courses.md"))).toBe("ancien");
    expect(read(join(notebook, "Travail/Courses 2.md"))).toBe("Courses\nPain");
  });

  // @spec notes.eviter-doublon.dossier-de-meme-nom
  // @rule dossier.noms-uniques
  it("ne passe pas par un dossier de même nom que le fichier voulu", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail/Courses.md"), { recursive: true });
    const result = await open(notebook).create({ folder: "Travail", text: "Courses" });
    expect(result.ok && result.value.fileName).toBe("Courses 2.md");
    expect(names(join(notebook, "Travail/Courses.md"))).toEqual([]);
  });

  // @spec notes.eviter-doublon.equivalents-existants
  it("crée un nom équivalent à aucun des deux fichiers existants (disque qui distingue la forme Unicode)", async (ctx) => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Café.md"), "composé");
    file(join(notebook, "Café.md"), "décomposé");
    if (names(notebook).length < 2) ctx.skip("ce disque ne distingue pas les formes Unicode : couvert par le cas d'usage créer une note");
    const result = await open(notebook).create({ folder: "", text: "Café" });
    expect(result.ok && result.value.fileName).toBe("Café 2.md");
    expect(read(join(notebook, "Café.md"))).toBe("composé");
    expect(read(join(notebook, "Café.md"))).toBe("décomposé");
  });

  // @spec notes.nommer-fichier.titre-unicode
  it("écrit sur le disque le nom en forme composée", async () => {
    const { notebook } = makeSandbox();
    await open(notebook).create({ folder: "", text: "Café ☕" });
    expect(names(notebook).map((n) => n.normalize("NFC"))).toEqual(["Café ☕.md"]);
    expect(names(notebook)[0]).toBe("Café ☕.md".normalize("NFC"));
  });

  // @spec notes.nommer-fichier.titre-long-emoji
  it("crée la note quand le titre fait 150 emojis, sous un nom accepté par le disque", async () => {
    const { notebook } = makeSandbox();
    const result = await open(notebook).create({ folder: "", text: "🌞".repeat(150) });
    expect(result.ok).toBe(true);
    const [only] = names(notebook);
    expect(only?.endsWith(".md")).toBe(true);
    expect(Array.from(only?.slice(0, -3) ?? "").every((c) => c === "🌞")).toBe(true);
  });

  // @spec notes.nommer-fichier.que-des-caracteres-interdits
  // @spec notes.nommer-fichier.titre-en-points
  it("crée Sans titre.md dans le dossier choisi pour « /// », « .. » et « . »", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    const { create } = open(notebook);
    await create({ folder: "Travail", text: "///" });
    await create({ folder: "Travail", text: ".." });
    await create({ folder: "Travail", text: "." });
    expect(names(join(notebook, "Travail"))).toEqual(["Sans titre 2.md", "Sans titre 3.md", "Sans titre.md"]);
    expect(names(notebook)).toEqual(["Travail"]);
  });

  // @spec notes.nommer-fichier.titre-point-initial
  it("crée config.md pour « .config »", async () => {
    const { notebook } = makeSandbox();
    await open(notebook).create({ folder: "", text: ".config" });
    expect(names(notebook)).toEqual(["config.md"]);
  });
});

describe("règle critique : une note n'est jamais écrasée", () => {
  // @spec notes.refuser-ecrasement.fichier-apparu
  // @rule note.jamais-ecrasee
  it("refuse de remplacer un fichier apparu après le choix du nom : nom-pris, fichier intact, rien ne reste", async () => {
    const { notebook } = makeSandbox();
    const fs = withFaults({
      link: async (existing, target) => {
        file(String(target), "texte de l'autre logiciel");
        return realOps.link(existing, target);
      },
    });
    const { store } = open(notebook, fs);
    const outcome = await store.createExclusive("", "Courses.md", bytesOf("Courses\nmoi"));
    expect(outcome).toEqual({ ok: true, value: "name-taken" });
    expect(read(join(notebook, "Courses.md"))).toBe("texte de l'autre logiciel");
    expect(names(notebook)).toEqual(["Courses.md"]);
  });

  // @spec notes.refuser-ecrasement.fichier-apparu
  it("par le cas d'usage : la note est enregistrée sous un autre nom", async () => {
    const { notebook } = makeSandbox();
    let first = true;
    const fs = withFaults({
      link: async (existing, target) => {
        if (first) {
          first = false;
          file(String(target), "texte de l'autre logiciel");
        }
        return realOps.link(existing, target);
      },
    });
    const result = await open(notebook, fs).create({ folder: "", text: "Courses\nmoi" });
    expect(result.ok && result.value.fileName).toBe("Courses 2.md");
    expect(read(join(notebook, "Courses.md"))).toBe("texte de l'autre logiciel");
    expect(read(join(notebook, "Courses 2.md"))).toBe("Courses\nmoi");
    expect(names(notebook)).toEqual(["Courses 2.md", "Courses.md"]);
  });

  // @spec notes.refuser-ecrasement.fichier-apparu-casse
  it("retire sa note quand un nom équivalent (casse) est apparu en même temps, sans toucher à l'autre", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "courses.md"), "autre logiciel");
    // Disque qui distingue la casse : le lien réussit, puis le contrôle voit le nom équivalent. Simulé pour tout disque.
    const fs = withFaults({
      readdir: (async (path: string, ...rest: unknown[]) => {
        const found = await (realOps.readdir as (...args: unknown[]) => Promise<string[]>)(path, ...rest);
        return rest.length === 0 ? [...new Set([...found, "courses.md"])] : found;
      }) as FsOps["readdir"],
    });
    const { store } = open(notebook, fs);
    const outcome = await store.createExclusive("", "Courses.md", bytesOf("Courses\nmoi"));
    expect(outcome).toEqual({ ok: true, value: "name-taken" });
    expect(read(join(notebook, "courses.md"))).toBe("autre logiciel");
    expect(names(notebook).filter((n) => n.startsWith("."))).toEqual([]);
    expect(names(notebook).length).toBe(1);
  });

  it("ne retire pas un fichier qui n'est pas le sien quand le contrôle après création échoue sur un nom équivalent", async () => {
    const { notebook } = makeSandbox();
    const fs = withFaults({
      readdir: (async (path: string, ...rest: unknown[]) => {
        const found = await (realOps.readdir as (...args: unknown[]) => Promise<string[]>)(path, ...rest);
        if (rest.length === 0) {
          // Un autre logiciel remplace le fichier final par le sien juste avant le contrôle.
          await realOps.unlink(join(notebook, "Courses.md"));
          file(join(notebook, "Courses.md"), "remplacé par un autre logiciel");
          return [...found, "courses.md"];
        }
        return found;
      }) as FsOps["readdir"],
    });
    const outcome = await open(notebook, fs).store.createExclusive("", "Courses.md", bytesOf("moi"));
    expect(outcome).toEqual({ ok: true, value: "name-taken" });
    expect(read(join(notebook, "Courses.md"))).toBe("remplacé par un autre logiciel");
  });

  it("annule la création quand le contrôle après création ne peut pas lire le dossier", async () => {
    const { notebook } = makeSandbox();
    let reads = 0;
    const fs = withFaults({
      readdir: (async (...args: Parameters<FsOps["readdir"]>) => {
        reads += 1;
        if (reads === 1) throw errno("EIO");
        return (realOps.readdir as (...a: unknown[]) => Promise<unknown>)(...args);
      }) as FsOps["readdir"],
    });
    const outcome = await open(notebook, fs).store.createExclusive("", "Courses.md", bytesOf("moi"));
    expect(outcome).toEqual({ ok: false, error: "io-failed" });
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.refuser-hors-carnet.lien-symbolique-fichier
  // @rule note.jamais-ecrasee
  it("ne suit pas un lien symbolique de même nom, existant ou non, et enregistre sous un autre nom", async () => {
    const { notebook, outside } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    file(join(outside, "cible.md"), "texte hors carnet");
    link(join(outside, "cible.md"), join(notebook, "Travail/Courses.md"));
    link(join(outside, "absente.md"), join(notebook, "Travail/Notes.md"));
    const { create, store } = open(notebook);
    expect(await store.createExclusive("Travail", "Courses.md", bytesOf("x"))).toEqual({ ok: true, value: "name-taken" });
    expect(await store.createExclusive("Travail", "Notes.md", bytesOf("x"))).toEqual({ ok: true, value: "name-taken" });
    const result = await create({ folder: "Travail", text: "Courses" });
    expect(result.ok && result.value.fileName).toBe("Courses 2.md");
    expect(read(join(outside, "cible.md"))).toBe("texte hors carnet");
    expect(existsSync(join(outside, "absente.md"))).toBe(false);
    expect(names(outside)).toEqual(["cible.md"]);
  });
});

describe("règle critique : une note est toujours complète", () => {
  // @spec notes.ecrire-completement.panne
  // @rule note.ecriture-complete
  it("ne laisse aucun fichier, partiel ou complet, quand l'écriture échoue au milieu", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    const fs = withFaults({
      open: (async (...args: Parameters<FsOps["open"]>) => {
        const handle = await realOps.open(...args);
        handle.writeFile = (async (data: unknown) => {
          await handle.write(data as Uint8Array, 0, 3);
          throw errno("EIO", "panne au milieu de l'écriture");
        }) as typeof handle.writeFile;
        return handle;
      }) as FsOps["open"],
    });
    const result = await open(notebook, fs).create({ folder: "Travail", text: "Courses\nPain\nLait" });
    expect(result).toEqual({ ok: false, error: "write-failed" });
    expect(names(join(notebook, "Travail"))).toEqual([]);
  });

  // @spec notes.ecrire-completement.disque-plein
  it("ne laisse aucun fichier quand le disque est plein", async () => {
    const { notebook } = makeSandbox();
    const fs = withFaults({
      open: (async (...args: Parameters<FsOps["open"]>) => {
        const handle = await realOps.open(...args);
        handle.writeFile = (async () => {
          throw errno("ENOSPC", "no space left on device");
        }) as typeof handle.writeFile;
        return handle;
      }) as FsOps["open"],
    });
    expect(await open(notebook, fs).create({ folder: "", text: "Courses" })).toEqual({ ok: false, error: "write-failed" });
    expect(names(notebook)).toEqual([]);
  });

  it("ne laisse aucun fichier quand le vidage sur le disque échoue", async () => {
    const { notebook } = makeSandbox();
    const fs = withFaults({
      open: (async (...args: Parameters<FsOps["open"]>) => {
        const handle = await realOps.open(...args);
        handle.sync = (async () => {
          throw errno("EIO");
        }) as typeof handle.sync;
        return handle;
      }) as FsOps["open"],
    });
    expect(await open(notebook, fs).create({ folder: "", text: "Courses" })).toEqual({ ok: false, error: "write-failed" });
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.ecrire-completement.dossier-protege
  it.skipIf(isRoot())("refuse dans un dossier protégé en écriture, sans rien ajouter ni modifier", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail/Existante.md"), "Existante");
    chmodSync(join(notebook, "Travail"), 0o555);
    const result = await open(notebook).create({ folder: "Travail", text: "Courses" });
    expect(result).toEqual({ ok: false, error: "write-failed" });
    expect(names(join(notebook, "Travail"))).toEqual(["Existante.md"]);
    expect(read(join(notebook, "Travail/Existante.md"))).toBe("Existante");
  });

  // @spec notes.ecrire-completement.disque-sans-creation-exclusive
  // @rule note.jamais-ecrasee
  it("échoue sans rien écraser quand le disque ne permet pas le lien physique", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Existante.md"), "Existante");
    const fs = withFaults({
      link: async () => {
        throw errno("ENOTSUP", "operation not supported");
      },
    });
    expect(await open(notebook, fs).create({ folder: "", text: "Courses" })).toEqual({ ok: false, error: "write-failed" });
    expect(names(notebook)).toEqual(["Existante.md"]);
    expect(read(join(notebook, "Existante.md"))).toBe("Existante");
  });

  // @spec notes.ecrire-completement.arret-brutal
  it("après un arrêt brutal avant le lien : aucun fichier affiché comme note, le temporaire caché n'est pas supprimé", async () => {
    const { notebook } = makeSandbox();
    const crashed = withFaults({
      link: async () => {
        throw errno("EIO", "arrêt brutal");
      },
      unlink: async () => {
        throw errno("EIO", "arrêt brutal");
      },
    });
    const log = vi.fn();
    expect(await open(notebook, crashed, log).create({ folder: "", text: "Courses\nPain" })).toEqual({ ok: false, error: "write-failed" });
    const left = names(notebook);
    expect(left).toHaveLength(1);
    expect(left[0]).toMatch(/^\..+\.creating$/);
    expect(log).toHaveBeenCalled();
    const restarted = open(notebook);
    const shown = await restarted.show();
    expect(shown).toEqual({ ok: true, value: { path: "", name: "", folders: [], notes: [] } });
    expect(names(notebook)).toEqual(left);
    expect(read(join(notebook, left[0] ?? ""))).toBe("Courses\nPain");
  });

  it("réussit quand seule la suppression du temporaire échoue, et le signale au journal", async () => {
    const { notebook } = makeSandbox();
    const fs = withFaults({
      unlink: async () => {
        throw errno("EIO");
      },
    });
    const log = vi.fn();
    const result = await open(notebook, fs, log).create({ folder: "", text: "Courses" });
    expect(result.ok && result.value.fileName).toBe("Courses.md");
    expect(read(join(notebook, "Courses.md"))).toBe("Courses");
    expect(log).toHaveBeenCalledTimes(1);
  });

  it("ne laisse que la note finale après un succès", async () => {
    const { notebook } = makeSandbox();
    await open(notebook).create({ folder: "", text: "Courses" });
    expect(names(notebook)).toEqual(["Courses.md"]);
  });
});

describe("règle critique : confinement au carnet", () => {
  // @spec notes.refuser-hors-carnet.lien-symbolique
  // @rule carnet.confinement
  it("refuse un dossier qui est un lien symbolique vers l'extérieur, sans rien écrire dehors", async () => {
    const { notebook, outside } = makeSandbox();
    link(outside, join(notebook, "Lien"));
    expect(await open(notebook).create({ folder: "Lien", text: "Courses" })).toEqual({ ok: false, error: "outside-notebook" });
    expect(names(outside)).toEqual([]);
  });

  // @spec notes.refuser-hors-carnet.lien-symbolique
  it("refuse un lien symbolique placé plus bas dans le chemin", async () => {
    const { notebook, outside } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    link(outside, join(notebook, "Travail/Lien"));
    expect(await open(notebook).create({ folder: "Travail/Lien", text: "Courses" })).toEqual({ ok: false, error: "outside-notebook" });
    expect(names(outside)).toEqual([]);
  });

  // @spec notes.refuser-hors-carnet.lien-symbolique-interieur
  it("refuse un lien symbolique vers un dossier du carnet, sans rien écrire dans ce dossier", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    symlinkSync("Travail", join(notebook, "Raccourci"));
    expect(await open(notebook).create({ folder: "Raccourci", text: "Courses" })).toEqual({ ok: false, error: "outside-notebook" });
    expect(names(join(notebook, "Travail"))).toEqual([]);
  });

  it("refuse quand le chemin réel d'un dossier sort du carnet malgré des segments ordinaires", async () => {
    const { notebook, outside } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    const fs = withFaults({ realpath: (async (path: string) => (String(path).endsWith("Travail") ? outside : realOps.realpath(path))) as FsOps["realpath"] });
    expect(await open(notebook, fs).create({ folder: "Travail", text: "Courses" })).toEqual({ ok: false, error: "outside-notebook" });
    expect(names(outside)).toEqual([]);
  });

  it("refuse un chemin remontant, sans toucher au disque", async () => {
    const { notebook, outside } = makeSandbox();
    expect(await open(notebook).create({ folder: "../ailleurs", text: "Courses" })).toEqual({ ok: false, error: "outside-notebook" });
    expect(names(outside)).toEqual([]);
    expect(names(notebook)).toEqual([]);
  });

  it("signale io-failed pour une erreur du disque autre que l'absence", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    const fs = withFaults({
      lstat: async () => {
        throw errno("EIO");
      },
    });
    expect(await open(notebook, fs).create({ folder: "Travail", text: "Courses" })).toEqual({ ok: false, error: "write-failed" });
  });
});
