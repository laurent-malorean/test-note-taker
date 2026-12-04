// Pannes injectées au stockage disque : chaque test tue un mutant sur les chemins des règles critiques
// `note.jamais-ecrasee`, `note.ecriture-complete` et `carnet.confinement`.
import { mkdirSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FsOps } from "../../src/infrastructure/file-system-note-store.ts";
import { FileSystemNoteStore } from "../../src/infrastructure/file-system-note-store.ts";
import { cleanSandboxes, errno, file, link, makeSandbox, names, realOps, withFaults } from "./disk.ts";

afterEach(cleanSandboxes);

const bytesOf = (text: string) => new TextEncoder().encode(text);
const storeOf = (notebook: string, fs: FsOps = realOps, log: (message: string) => void = () => undefined) => new FileSystemNoteStore(notebook, fs, log);

describe("résolution du dossier : refus et pannes", () => {
  // @rule carnet.confinement
  it.each([
    ["ENOENT", "folder-missing"],
    ["ENOTDIR", "folder-missing"],
    ["EACCES", "io-failed"],
  ])("lstat en panne %s : %s, rien n'est écrit", async (code, expected) => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    const open = vi.fn(realOps.open);
    const fs = withFaults({ open: open as FsOps["open"], lstat: async () => { throw errno(code); } });
    expect(await storeOf(notebook, fs).createExclusive("Travail", "a.md", bytesOf("x"))).toEqual({ ok: false, error: expected });
    expect(open).not.toHaveBeenCalled();
    expect(names(join(notebook, "Travail"))).toEqual([]);
  });

  // @rule carnet.confinement
  it("realpath du carnet en panne : io-failed, rien n'est écrit", async () => {
    const { notebook } = makeSandbox();
    const open = vi.fn(realOps.open);
    const fs = withFaults({ open: open as FsOps["open"], realpath: (async () => { throw errno("EIO"); }) as FsOps["realpath"] });
    expect(await storeOf(notebook, fs).createExclusive("", "a.md", bytesOf("x"))).toEqual({ ok: false, error: "io-failed" });
    expect(await storeOf(notebook, fs).listNames("")).toEqual({ ok: false, error: "io-failed" });
    expect(open).not.toHaveBeenCalled();
    expect(names(notebook)).toEqual([]);
  });

  // @rule carnet.confinement
  it("realpath du carnet en panne une seule fois, dossier demandé : io-failed, jamais d'exception", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    let calls = 0;
    const fs = withFaults({
      realpath: (async (path: string) => {
        calls += 1;
        if (calls === 1) throw errno("EIO");
        return realOps.realpath(path);
      }) as FsOps["realpath"],
    });
    expect(await storeOf(notebook, fs).createExclusive("Travail", "a.md", bytesOf("x"))).toEqual({ ok: false, error: "io-failed" });
    expect(names(join(notebook, "Travail"))).toEqual([]);
  });

  // @rule carnet.confinement
  it("realpath du dossier en panne (second appel) : io-failed, rien n'est écrit", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    let calls = 0;
    const open = vi.fn(realOps.open);
    const fs = withFaults({
      open: open as FsOps["open"],
      realpath: (async (path: string) => {
        calls += 1;
        if (calls === 2) throw errno("EIO");
        return realOps.realpath(path);
      }) as FsOps["realpath"],
    });
    expect(await storeOf(notebook, fs).createExclusive("Travail", "a.md", bytesOf("x"))).toEqual({ ok: false, error: "io-failed" });
    expect(open).not.toHaveBeenCalled();
    expect(names(join(notebook, "Travail"))).toEqual([]);
  });

  // @rule carnet.confinement
  it("refuse la création dans un lien symbolique : rien n'est ouvert, ni écrit, ni relié", async () => {
    const { notebook, outside } = makeSandbox();
    link(outside, join(notebook, "Lien"));
    const open = vi.fn(realOps.open);
    const linkSpy = vi.fn(realOps.link);
    const fs = withFaults({ open: open as FsOps["open"], link: linkSpy as FsOps["link"] });
    expect(await storeOf(notebook, fs).createExclusive("Lien", "a.md", bytesOf("x"))).toEqual({ ok: false, error: "outside-notebook" });
    expect(await storeOf(notebook, fs).createExclusive("Absent", "a.md", bytesOf("x"))).toEqual({ ok: false, error: "folder-missing" });
    expect(open).not.toHaveBeenCalled();
    expect(linkSpy).not.toHaveBeenCalled();
    expect(names(outside)).toEqual([]);
  });

  // @rule carnet.confinement
  it("refuse un lien symbolique vers l'intérieur placé au milieu du chemin, même si la cible finale existe", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail/Sous"), { recursive: true });
    symlinkSync("Travail", join(notebook, "Raccourci"));
    expect(await storeOf(notebook).createExclusive("Raccourci/Sous", "a.md", bytesOf("x"))).toEqual({ ok: false, error: "outside-notebook" });
    expect(names(join(notebook, "Travail/Sous"))).toEqual([]);
  });

  // @rule carnet.confinement
  it("accepte un carnet donné par un lien symbolique : le dossier de départ n'est pas un segment", async () => {
    const { root, notebook } = makeSandbox();
    symlinkSync(notebook, join(root, "Raccourci-carnet"));
    expect(await storeOf(join(root, "Raccourci-carnet")).createExclusive("", "a.md", bytesOf("x"))).toEqual({ ok: true, value: "created" });
    expect(names(notebook)).toEqual(["a.md"]);
  });

  it("listNames : renvoie les noms d'un dossier existant, io-failed si la lecture échoue", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail/a.md"), "x");
    expect(await storeOf(notebook).listNames("Travail")).toEqual({ ok: true, value: ["a.md"] });
    expect(await storeOf(notebook).listNames("Absent")).toEqual({ ok: false, error: "folder-missing" });
    const fs = withFaults({ readdir: (async () => { throw errno("EIO"); }) as FsOps["readdir"] });
    expect(await storeOf(notebook, fs).listNames("Travail")).toEqual({ ok: false, error: "io-failed" });
  });
});

describe("écriture du fichier temporaire", () => {
  // @rule note.ecriture-complete
  it.each(["open", "writeFile", "sync"])("une panne de %s donne io-failed sans tenter de lien, sans rien laisser", async (step) => {
    const { notebook } = makeSandbox();
    const linkSpy = vi.fn(realOps.link);
    const fs = withFaults({
      link: linkSpy as FsOps["link"],
      open: (async (...args: Parameters<FsOps["open"]>) => {
        if (step === "open") throw errno("EIO");
        const handle = await realOps.open(...args);
        if (step === "writeFile") handle.writeFile = async () => { throw errno("ENOSPC"); };
        else handle.sync = async () => { throw errno("EIO"); };
        return handle;
      }) as FsOps["open"],
    });
    expect(await storeOf(notebook, fs).createExclusive("", "a.md", bytesOf("x"))).toEqual({ ok: false, error: "io-failed" });
    expect(linkSpy).not.toHaveBeenCalled();
    expect(names(notebook)).toEqual([]);
  });
});

describe("retrait du lien final après un nom équivalent", () => {
  // Disque qui distingue la casse : le contrôle voit un nom équivalent, simulé pour tout disque.
  const equivalent = (extra: Partial<FsOps>): FsOps =>
    withFaults({
      readdir: (async (path: string, ...rest: unknown[]) => {
        const found = await (realOps.readdir as (...args: unknown[]) => Promise<string[]>)(path, ...rest);
        return rest.length === 0 ? [...found, "courses.md"] : found;
      }) as FsOps["readdir"],
      ...extra,
    });
  const stats = async (path: string, change: { ino?: number; dev?: number }) => {
    const real = await realOps.lstat(path);
    return Object.assign(Object.create(Object.getPrototypeOf(real)), real, change);
  };

  // @rule note.jamais-ecrasee
  it.each([
    ["inode différent", { ino: 1 }],
    ["disque différent", { dev: 1 }],
  ])("ne retire pas le lien final quand %s", async (_label, change) => {
    const { notebook } = makeSandbox();
    const unlinkSpy = vi.fn(realOps.unlink);
    const fs = equivalent({
      unlink: unlinkSpy as FsOps["unlink"],
      lstat: (async (path: string) => (String(path).endsWith("Courses.md") ? stats(String(path), change) : realOps.lstat(path))) as FsOps["lstat"],
    });
    expect(await storeOf(notebook, fs).createExclusive("", "Courses.md", bytesOf("moi"))).toEqual({ ok: true, value: "name-taken" });
    expect(unlinkSpy.mock.calls.map(([p]) => String(p)).filter((p) => p.endsWith("Courses.md"))).toEqual([]);
  });

  // @rule note.jamais-ecrasee
  it("retire le lien final quand il est bien le sien", async () => {
    const { notebook } = makeSandbox();
    expect(await storeOf(notebook, equivalent({})).createExclusive("", "Courses.md", bytesOf("moi"))).toEqual({ ok: true, value: "name-taken" });
    expect(names(notebook)).toEqual([]);
  });

  it("journalise l'échec du retrait, avec sa cause, sans lever d'erreur", async () => {
    const { notebook } = makeSandbox();
    const log = vi.fn();
    const fs = equivalent({ lstat: (async () => { throw errno("EIO", "disque en panne"); }) as FsOps["lstat"] });
    expect(await storeOf(notebook, fs, log).createExclusive("", "Courses.md", bytesOf("moi"))).toEqual({ ok: true, value: "name-taken" });
    expect(log).toHaveBeenCalledWith("création : lien final non retiré (Error: disque en panne)");
  });
});

describe("suppression du fichier temporaire", () => {
  it("journalise un temporaire laissé avec son nom et sa cause", async () => {
    const { notebook } = makeSandbox();
    const log = vi.fn();
    const fs = withFaults({ unlink: (async () => { throw errno("EIO", "disque en panne"); }) as FsOps["unlink"] });
    await storeOf(notebook, fs, log).createExclusive("", "a.md", bytesOf("x"));
    expect(log).toHaveBeenCalledTimes(1);
    expect(String(log.mock.calls[0]?.[0])).toMatch(/^fichier temporaire laissé : .+\.creating \(Error: disque en panne\)$/);
  });

  it("ne journalise rien quand le temporaire a déjà disparu", async () => {
    const { notebook } = makeSandbox();
    const log = vi.fn();
    const fs = withFaults({ unlink: (async () => { throw errno("ENOENT"); }) as FsOps["unlink"] });
    await storeOf(notebook, fs, log).createExclusive("", "a.md", bytesOf("x"));
    expect(log).not.toHaveBeenCalled();
  });
});

describe("lecture du carnet : ordre et limite", () => {
  it("trie les entrées par nom quel que soit l'ordre du disque", async () => {
    const { notebook } = makeSandbox();
    for (const n of ["b", "c", "a"]) file(join(notebook, `${n}.md`), n);
    for (const n of ["z", "x", "y"]) mkdirSync(join(notebook, n));
    const fs = withFaults({
      readdir: (async (...args: Parameters<FsOps["readdir"]>) => ((await (realOps.readdir as (...a: unknown[]) => Promise<unknown[]>)(...args)) as unknown[]).reverse()) as FsOps["readdir"],
    });
    const result = await storeOf(notebook, fs).readNotebook();
    expect(result.ok && result.value.notes.map((n) => n.fileName)).toEqual(["a.md", "b.md", "c.md"]);
    expect(result.ok && result.value.folders.map((f) => f.name)).toEqual(["x", "y", "z"]);
  });

  it("ne bloque pas un dossier lu après la fin des 32 premières lectures", async () => {
    const { notebook } = makeSandbox();
    for (let i = 0; i < 40; i++) file(join(notebook, `n${i}.md`), `Note ${i}`);
    file(join(notebook, "z-sous/Dernier.md"), "Dernier");
    let closed = 0;
    let release: () => void = () => undefined;
    const allRead = new Promise<void>((resolve) => (release = resolve));
    const fs = withFaults({
      open: (async (...args: Parameters<FsOps["open"]>) => {
        const handle = await realOps.open(...args);
        const close = handle.close.bind(handle);
        handle.close = async () => {
          await close();
          closed += 1;
          if (closed === 40) release();
        };
        return handle;
      }) as FsOps["open"],
      readdir: (async (path: string, ...rest: unknown[]) => {
        if (String(path).endsWith("z-sous")) await allRead;
        return (realOps.readdir as (...a: unknown[]) => Promise<unknown>)(path, ...rest);
      }) as FsOps["readdir"],
    });
    const result = await storeOf(notebook, fs).readNotebook();
    expect(result.ok && result.value.folders[0]?.notes).toEqual([{ kind: "note", fileName: "Dernier.md", head: "Dernier" }]);
    expect(result.ok && result.value.notes).toHaveLength(40);
  });

  it("garde une note dont un caractère est coupé par la limite de 4 Kio", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "euros.md"), "€".repeat(2000));
    const result = await storeOf(notebook).readNotebook();
    const note = result.ok ? result.value.notes[0] : undefined;
    expect(note).toEqual({ kind: "note", fileName: "euros.md", head: "€".repeat(1365) });
  });
});
