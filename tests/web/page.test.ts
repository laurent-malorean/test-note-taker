import { describe, expect, it } from "vitest";
import type { FolderView } from "../../src/contract/http-api.ts";
import { startPage } from "../../src/web/app.ts";
import { FakeDocument, FakeElement, FakeWindow } from "./fake-dom.ts";

const tree = (): FolderView => ({
  path: "",
  name: "",
  folders: [
    { path: "Archives", name: "Archives", unreadable: true, folders: [], notes: [] },
    { path: "Travail", name: "Travail", folders: [{ path: "Travail/Projets", name: "Projets", folders: [], notes: [] }], notes: [{ kind: "note", fileName: "Courses.md", title: "Courses" }, { kind: "unreadable", fileName: "ancien.md" }] },
  ],
  notes: [{ kind: "note", fileName: "a.md", title: "Été 🌞 à Kraków" }],
});
const emptyTree: FolderView = { path: "", name: "", folders: [], notes: [] };

interface Post {
  folder: string;
  text: string;
  release(status: number, body: unknown): void;
}

async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setImmediate(resolve));
}

async function open(options: { tree?: FolderView; loadFails?: boolean; platform?: string } = {}) {
  const doc = new FakeDocument();
  const win = new FakeWindow(options.platform ?? "Linux x86_64");
  const root = doc.createElement("div");
  const posts: Post[] = [];
  let reads = 0;
  let loadFails = options.loadFails ?? false;
  const fetchFn = (async (url: string, init?: RequestInit) => {
    if (url === "/api/notebook") {
      reads += 1;
      if (loadFails) return new Response("{}", { status: 500 });
      return new Response(JSON.stringify({ root: options.tree ?? tree() }), { status: 200 });
    }
    return new Promise<Response>((resolve) => {
      const body = JSON.parse(String(init?.body)) as { folder: string; text: string };
      posts.push({ ...body, release: (status, payload) => resolve(new Response(JSON.stringify(payload), { status })) });
    });
  }) as unknown as typeof fetch;
  const page = startPage({ win: win as never, doc: doc as never, root: root as never, fetch: fetchFn });
  await settle();
  const byId = (id: string): FakeElement => {
    const found = root.find((e) => e.id === id);
    if (!found) throw new Error(`élément absent : ${id}`);
    return found;
  };
  const rows = () => root.all((e) => e.getAttribute("role") === "treeitem");
  const row = (label: string): FakeElement => {
    const found = rows().find((e) => e.getAttribute("aria-label") === label);
    if (!found) throw new Error(`ligne absente : ${label} (lignes : ${rows().map((r) => r.getAttribute("aria-label")).join(" | ")})`);
    return found;
  };
  return {
    doc,
    win,
    root,
    page,
    posts,
    reads: () => reads,
    failLoad: (value: boolean) => (loadFails = value),
    byId,
    rows,
    row,
    text: () => byId("note-text"),
    save: () => byId("save-button"),
    type: (value: string) => {
      byId("note-text").value = value;
      byId("note-text").dispatch("input");
    },
    labels: () => rows().map((r) => r.getAttribute("aria-label")),
  };
}

const MAC = "MacIntel";

describe("affichage du carnet", () => {
  // @spec notes.afficher-carnet.arborescence
  it("montre « Carnet », ses dossiers repliés puis ses notes, dans l'ordre", async () => {
    const app = await open();
    expect(app.labels()).toEqual(["Dossier Carnet", "Dossier illisible Archives", "Dossier Travail", "Note Été 🌞 à Kraków"]);
    expect(app.row("Dossier Travail").getAttribute("aria-expanded")).toBe("false");
    expect(app.row("Dossier Travail").getAttribute("aria-level")).toBe("2");
    expect(app.root.find((e) => e.getAttribute("role") === "tree")?.getAttribute("aria-label")).toBe("Dossiers et notes du carnet");
    app.row("Dossier Travail").find((e) => e.classes.includes("row-toggle"))?.click();
    expect(app.labels()).toContain("Dossier Projets");
    expect(app.labels()).toContain("Note Courses");
    expect(app.row("Note Courses").getAttribute("aria-level")).toBe("3");
  });

  // @spec notes.afficher-carnet.carnet-vide
  it("dit que le carnet est vide et comment créer la première note", async () => {
    const app = await open({ tree: emptyTree });
    expect(app.root.textContent).toContain("Votre carnet est vide. Écrivez votre première note à droite, puis enregistrez-la.");
    expect(app.labels()).toEqual(["Dossier Carnet"]);
    expect(app.row("Dossier Carnet").getAttribute("aria-selected")).toBe("true");
  });

  it("affiche l'état de chargement avec la zone occupée, puis le carnet", async () => {
    const doc = new FakeDocument();
    const root = doc.createElement("div");
    startPage({ win: new FakeWindow() as never, doc: doc as never, root: root as never, fetch: (() => new Promise<Response>(() => undefined)) as unknown as typeof fetch });
    expect(root.textContent).toContain("Chargement du carnet…");
    expect(root.find((e) => e.id === "tree-area")?.getAttribute("aria-busy")).toBe("true");
    expect(root.find((e) => e.id === "save-button")?.disabled).toBe(true);
  });

  it("affiche l'erreur de lecture et relance la lecture par « Réessayer de lire le carnet »", async () => {
    const app = await open({ loadFails: true });
    expect(app.root.textContent).toContain("Le carnet n'a pas pu être lu.");
    expect(app.save().disabled).toBe(true);
    expect(app.rows()).toEqual([]);
    expect(app.byId("retry-button").textContent).toBe("Réessayer de lire le carnet");
    app.failLoad(false);
    app.byId("retry-button").click();
    expect(app.byId("retry-button").hidden).toBe(true);
    expect(app.root.textContent).toContain("Chargement du carnet…");
    await settle();
    expect(app.reads()).toBe(2);
    expect(app.labels()).toContain("Dossier Travail");
    expect(app.root.textContent).not.toContain("Le carnet n'a pas pu être lu.");
    expect(app.save().disabled).toBe(false);
  });

  // @spec notes.afficher-carnet.titre-unicode
  it("affiche le titre reçu du serveur tel quel, accents et emoji compris", async () => {
    const app = await open();
    expect(app.row("Note Été 🌞 à Kraków").textContent).toContain("Été 🌞 à Kraków");
  });

  it("n'interprète jamais le texte reçu comme du HTML", async () => {
    const hostile: FolderView = { ...emptyTree, notes: [{ kind: "note", fileName: "x.md", title: '<img src=x onerror="alert(1)">' }] };
    const app = await open({ tree: hostile });
    expect(app.row('Note <img src=x onerror="alert(1)">').textContent).toContain('<img src=x onerror="alert(1)">');
    expect(app.root.all((e) => e.tagName === "img")).toEqual([]);
  });

  it("n'interprète jamais un nom de dossier, un titre enregistré ni un message du serveur comme du HTML", async () => {
    const hostile = '<img src=x onerror="alert(1)"><script>alert(2)<script>'; // sans « / » : un chemin de dossier ne peut pas en contenir
    const tree: FolderView = { ...emptyTree, folders: [{ path: hostile, name: hostile, folders: [], notes: [] }] };
    const app = await open({ tree });
    expect(app.row(`Dossier ${hostile}`).textContent).toContain(hostile);
    app.row(`Dossier ${hostile}`).click();
    expect(app.byId("note-target").textContent).toBe(`Nouvelle note dans : ${hostile}`);
    app.type(hostile);
    app.save().click();
    expect(app.byId("message-status").textContent).toContain(`Enregistrement dans ${hostile}`);
    app.posts[0]?.release(201, { note: { folder: hostile, fileName: "x.md", title: hostile } });
    await settle();
    expect(app.byId("message-status").textContent).toContain(hostile);
    expect(app.text().value).toBe(hostile);
    expect(app.root.all((e) => ["img", "script"].includes(e.tagName))).toEqual([]);
  });

  it("ne réécrit pas la zone de texte pendant la saisie : le texte et le curseur de l'utilisateur ne sont jamais remplacés", async () => {
    const app = await open();
    const field = app.text();
    let writes = 0;
    let stored = "";
    Object.defineProperty(field, "value", { get: () => stored, set: (v: string) => ((stored = v), (writes += 1)) });
    stored = "Courses";
    writes = 0;
    field.dispatch("input");
    expect(writes).toBe(0);
    expect(stored).toBe("Courses");
  });

  // @spec notes.afficher-carnet.note-illisible
  it("affiche une note illisible grisée, sous son nom de fichier, avec la mention « illisible »", async () => {
    const app = await open();
    app.row("Dossier Travail").find((e) => e.classes.includes("row-toggle"))?.click();
    const unreadable = app.row("Note illisible ancien.md");
    expect(unreadable.classes).toContain("row-unreadable");
    expect(unreadable.textContent).toContain("ancien.md");
    expect(unreadable.textContent).toContain("illisible");
  });

  // @spec notes.afficher-carnet.dossier-illisible
  it("affiche un dossier illisible grisé, avec son nom, sans triangle, et ne le laisse pas choisir", async () => {
    const app = await open();
    const archives = app.row("Dossier illisible Archives");
    expect(archives.classes).toContain("row-unreadable");
    expect(archives.textContent).toContain("Archives");
    expect(archives.textContent).toContain("illisible");
    expect(archives.getAttribute("aria-expanded")).toBeNull();
    expect(archives.find((e) => e.classes.includes("row-toggle"))).toBeUndefined();
    archives.click();
    expect(app.byId("note-target").textContent).toBe("Nouvelle note dans : Carnet");
    expect(app.row("Dossier Carnet").getAttribute("aria-selected")).toBe("true");
  });

  it("choisit un dossier au clic : mention « sélectionné », en-tête de la zone de droite, dossier déplié", async () => {
    const app = await open();
    app.row("Dossier Travail").click();
    expect(app.row("Dossier Travail").getAttribute("aria-selected")).toBe("true");
    expect(app.row("Dossier Travail").classes).toContain("is-selected");
    expect(app.row("Dossier Carnet").getAttribute("aria-selected")).toBe("false");
    expect(app.byId("note-target").textContent).toBe("Nouvelle note dans : Travail");
    expect(app.labels()).toContain("Note Courses");
    app.row("Dossier Projets").click();
    expect(app.byId("note-target").textContent).toBe("Nouvelle note dans : Travail › Projets");
  });

  it("se parcourt au clavier (flèches, Entrée), un seul arrêt de tabulation", async () => {
    const app = await open();
    const tree = app.root.find((e) => e.getAttribute("role") === "tree");
    expect(app.rows().filter((r) => r.getAttribute("tabindex") === "0")).toHaveLength(1);
    app.row("Dossier Carnet").focus();
    tree?.dispatch("keydown", { key: "ArrowDown" });
    tree?.dispatch("keydown", { key: "ArrowDown" });
    expect(app.row("Dossier Travail").getAttribute("tabindex")).toBe("0");
    expect(app.rows().filter((r) => r.getAttribute("tabindex") === "0")).toHaveLength(1);
    expect(app.doc.activeElement).toBe(app.row("Dossier Travail"));
    const right = tree?.dispatch("keydown", { key: "ArrowRight" });
    expect(right?.defaultPrevented).toBe(true);
    expect(app.row("Dossier Travail").getAttribute("aria-expanded")).toBe("true");
    tree?.dispatch("keydown", { key: "Enter" });
    expect(app.byId("note-target").textContent).toBe("Nouvelle note dans : Travail");
    expect(app.doc.activeElement).toBe(app.row("Dossier Travail"));
    tree?.dispatch("keydown", { key: "ArrowLeft" });
    expect(app.row("Dossier Travail").getAttribute("aria-expanded")).toBe("false");
    expect(tree?.dispatch("keydown", { key: "Tab" }).defaultPrevented).toBe(false);
  });
});

describe("créer une note", () => {
  it("fixe les attributs de la zone de texte : nom accessible, aide, pas de transformation du texte", async () => {
    const app = await open();
    expect(app.text().getAttribute("aria-label")).toBe("Texte de la note");
    expect(app.text().getAttribute("aria-describedby")).toBe("note-target note-help");
    expect(app.byId("note-help").textContent).toBe("La première ligne devient le titre de la note.");
    expect(app.text().getAttribute("autocapitalize")).toBe("off");
    expect(app.text().getAttribute("autocomplete")).toBe("off");
    expect(app.doc.activeElement).toBe(app.text());
    expect(app.save().textContent).toBe("Enregistrer la note");
    expect(app.save().getAttribute("title")).toBe("Enregistrer la note (Ctrl + Entrée)");
    expect((await open({ platform: MAC })).save().getAttribute("title")).toBe("Enregistrer la note (Cmd + Entrée)");
  });

  it("n'écrit aucun style dans les éléments et n'utilise jamais innerHTML", async () => {
    const app = await open();
    app.row("Dossier Travail").click();
    app.type("a");
    app.save().click();
    expect(app.root.all((e) => e.getAttribute("style") !== null)).toEqual([]);
  });

  // @spec notes.creer-note.reponse-lente
  // @spec notes.creer-note.double-envoi
  it("montre l'enregistrement en cours, garde le texte, et un second déclenchement (bouton ou raccourci) ne crée rien de plus", async () => {
    const app = await open();
    app.row("Dossier Travail").click();
    app.type("Réunion\nOrdre du jour");
    app.save().click();
    expect(app.posts).toHaveLength(1);
    expect(app.posts[0]).toMatchObject({ folder: "Travail", text: "Réunion\nOrdre du jour" });
    expect(app.save().disabled).toBe(true);
    expect(app.save().textContent).toBe("Enregistrement…");
    expect(app.text().readOnly).toBe(true);
    expect(app.text().value).toBe("Réunion\nOrdre du jour");
    expect(app.byId("message-status").textContent).toContain("Enregistrement dans Travail…");
    app.save().click();
    app.text().dispatch("keydown", { key: "Enter", ctrlKey: true });
    expect(app.posts).toHaveLength(1);
    // La sélection peut changer pendant l'envoi : l'en-tête garde le dossier de l'envoi.
    app.row("Dossier Projets").click();
    expect(app.byId("note-target").textContent).toBe("Nouvelle note dans : Travail");
    app.posts[0]?.release(201, { note: { folder: "Travail", fileName: "Réunion.md", title: "Réunion" } });
    await settle();
    expect(app.posts).toHaveLength(1);
    expect(app.labels().filter((l) => l === "Note Réunion")).toHaveLength(1);
  });

  // @spec notes.creer-note.apres-enregistrement
  it("insère la note sous son titre avec la mention « nouvelle », garde le texte en lecture seule et propose « Nouvelle note »", async () => {
    const app = await open();
    app.row("Dossier Travail").click();
    app.type("Courses\nPain");
    app.save().click();
    app.posts[0]?.release(201, { note: { folder: "Travail", fileName: "Courses 2.md", title: "Courses" } });
    await settle();
    const inserted = app.rows().filter((r) => r.getAttribute("aria-label") === "Note Courses");
    expect(inserted).toHaveLength(2);
    expect(inserted.filter((r) => r.textContent.includes("nouvelle"))).toHaveLength(1);
    expect(app.text().readOnly).toBe(true);
    expect(app.text().value).toBe("Courses\nPain");
    expect(app.byId("message-status").textContent).toContain("Note « Courses » enregistrée dans Travail sous le nom de fichier Courses 2.md.");
    expect(app.byId("new-note-button").hidden).toBe(false);
    expect(app.doc.activeElement).toBe(app.byId("new-note-button"));
    expect(app.save().disabled).toBe(true);
  });

  // @spec notes.creer-note.nouvelle-note
  it("« Nouvelle note » vide la zone, la rend modifiable, garde le dossier et la note enregistrée", async () => {
    const app = await open();
    app.row("Dossier Travail").click();
    app.type("Alpha");
    app.save().click();
    app.posts[0]?.release(201, { note: { folder: "Travail", fileName: "Alpha.md", title: "Alpha" } });
    await settle();
    app.byId("new-note-button").click();
    expect(app.text().value).toBe("");
    expect(app.text().readOnly).toBe(false);
    expect(app.byId("new-note-button").hidden).toBe(true);
    expect(app.byId("message-status").textContent).toBe("");
    expect(app.byId("note-target").textContent).toBe("Nouvelle note dans : Travail");
    expect(app.labels()).toContain("Note Alpha");
    expect(app.doc.activeElement).toBe(app.text());
    expect(app.save().disabled).toBe(false);
    app.type("Beta");
    app.save().click();
    expect(app.posts[1]).toMatchObject({ folder: "Travail", text: "Beta" });
  });

  // @spec notes.creer-note.raccourci-clavier
  it("enregistre par Cmd + Entrée sous macOS, Ctrl + Entrée ailleurs, et pas par Entrée seule ni par l'autre combinaison", async () => {
    const linux = await open();
    linux.type("a");
    linux.text().dispatch("keydown", { key: "Enter" });
    linux.text().dispatch("keydown", { key: "Enter", metaKey: true });
    expect(linux.posts).toHaveLength(0);
    const ctrl = linux.text().dispatch("keydown", { key: "Enter", ctrlKey: true });
    expect(ctrl.defaultPrevented).toBe(true);
    expect(linux.posts).toHaveLength(1);

    const mac = await open({ platform: MAC });
    mac.type("a");
    mac.text().dispatch("keydown", { key: "Enter", ctrlKey: true });
    mac.text().dispatch("keydown", { key: "a", metaKey: true });
    expect(mac.posts).toHaveLength(0);
    mac.text().dispatch("keydown", { key: "Enter", metaKey: true });
    expect(mac.posts).toHaveLength(1);
    mac.text().dispatch("keydown", { key: "Enter", metaKey: true });
    expect(mac.posts).toHaveLength(1);
  });

  // @spec notes.ecrire-completement.panne
  // @spec notes.ecrire-completement.disque-plein
  // @spec notes.ecrire-completement.dossier-protege
  it("annonce « La note n'a pas pu être enregistrée », garde le texte modifiable et le focus dans la zone", async () => {
    const app = await open();
    app.type("Texte\nrestant");
    app.save().click();
    app.posts[0]?.release(500, { error: "write-failed" });
    await settle();
    expect(app.byId("message-alert").textContent).toContain("La note n'a pas pu être enregistrée");
    expect(app.byId("message-alert").getAttribute("role")).toBe("alert");
    expect(app.byId("message-status").getAttribute("role")).toBe("status");
    expect(app.byId("message-status").textContent).toBe("");
    expect(app.text().value).toBe("Texte\nrestant");
    expect(app.text().readOnly).toBe(false);
    expect(app.text().getAttribute("aria-invalid")).toBe("true");
    expect(app.text().getAttribute("aria-describedby")).toBe("note-target note-help message-alert");
    expect(app.doc.activeElement).toBe(app.text());
    expect(app.save().disabled).toBe(false);
    expect(app.labels().filter((l) => l?.startsWith("Note Texte"))).toEqual([]);
  });

  // @spec notes.ecrire-completement.nouvel-essai
  it("renvoie le texte resté à l'écran au nouvel essai, et la note n'apparaît qu'une fois", async () => {
    const app = await open();
    app.type("Texte\nrestant");
    app.save().click();
    app.posts[0]?.release(500, { error: "write-failed" });
    await settle();
    app.save().click();
    expect(app.posts[1]).toMatchObject({ folder: "", text: "Texte\nrestant" });
    expect(app.byId("message-alert").textContent).toBe("");
    expect(app.text().getAttribute("aria-invalid")).toBeNull();
    app.posts[1]?.release(201, { note: { folder: "", fileName: "Texte.md", title: "Texte" } });
    await settle();
    expect(app.labels().filter((l) => l === "Note Texte")).toHaveLength(1);
  });

  // @spec notes.creer-note.dossier-disparu
  // @spec notes.creer-note.dossier-devenu-fichier
  it("affiche « Ce dossier n'existe plus » sans relire l'arborescence", async () => {
    const app = await open();
    app.row("Dossier Travail").click();
    app.type("a");
    app.save().click();
    app.posts[0]?.release(404, { error: "folder-missing" });
    await settle();
    expect(app.byId("message-alert").textContent).toContain("Ce dossier n'existe plus");
    expect(app.byId("message-alert").textContent).toContain("Choisissez un autre dossier dans le carnet.");
    expect(app.reads()).toBe(1);
    expect(app.text().value).toBe("a");
  });

  // @spec notes.creer-note.texte-vide
  // @spec notes.creer-note.texte-que-des-espaces
  it("affiche « La note est vide » quand le serveur refuse, et garde le texte à l'écran", async () => {
    const app = await open();
    app.save().click();
    expect(app.posts[0]).toMatchObject({ text: "" });
    app.posts[0]?.release(400, { error: "empty-note" });
    await settle();
    expect(app.byId("message-alert").textContent).toContain("La note est vide");
    expect(app.doc.activeElement).toBe(app.text());
    app.type(" \n\t");
    app.save().click();
    app.posts[1]?.release(400, { error: "empty-note" });
    await settle();
    expect(app.text().value).toBe(" \n\t");
  });

  // @spec notes.creer-note.texte-trop-long
  it("affiche « La note est trop longue » et garde le texte à l'écran", async () => {
    const app = await open();
    app.type("long");
    app.save().click();
    app.posts[0]?.release(413, { error: "too-large" });
    await settle();
    expect(app.byId("message-alert").textContent).toContain("La note est trop longue");
    expect(app.text().value).toBe("long");
  });

  it("traite une réponse perdue (serveur injoignable) comme un échec d'enregistrement", async () => {
    const doc = new FakeDocument();
    const root = doc.createElement("div");
    const fetchFn = (async (url: string) => {
      if (url === "/api/notebook") return new Response(JSON.stringify({ root: emptyTree }), { status: 200 });
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    startPage({ win: new FakeWindow() as never, doc: doc as never, root: root as never, fetch: fetchFn });
    await settle();
    const text = root.find((e) => e.id === "note-text");
    if (!text) throw new Error("zone absente");
    text.value = "a";
    text.dispatch("input");
    root.find((e) => e.id === "save-button")?.click();
    await settle();
    expect(root.find((e) => e.id === "message-alert")?.textContent).toContain("La note n'a pas pu être enregistrée");
    expect(text.value).toBe("a");
  });

  // @spec notes.creer-note.fermeture-texte-non-enregistre
  it("fait avertir le navigateur avant la fermeture quand du texte n'est pas enregistré, pas autrement", async () => {
    const app = await open();
    expect(app.win.dispatch("beforeunload").defaultPrevented).toBe(false);
    app.type("texte");
    const warned = app.win.dispatch("beforeunload");
    expect(warned.defaultPrevented).toBe(true);
    expect(warned.returnValue).toBe("");
    app.save().click();
    expect(app.win.dispatch("beforeunload").defaultPrevented).toBe(true);
    app.posts[0]?.release(201, { note: { folder: "", fileName: "texte.md", title: "texte" } });
    await settle();
    expect(app.win.dispatch("beforeunload").defaultPrevented).toBe(false);
    app.byId("new-note-button").click();
    expect(app.win.dispatch("beforeunload").defaultPrevented).toBe(false);
    app.type("autre");
    app.type("");
    expect(app.win.dispatch("beforeunload").defaultPrevented).toBe(false);
  });

  // @spec notes.afficher-carnet.carnet-choisi-au-lancement
  it("ne propose aucun choix d'un autre carnet", async () => {
    const app = await open();
    expect(app.root.all((e) => ["input", "select"].includes(e.tagName))).toEqual([]);
    expect(app.root.all((e) => e.tagName === "button" && !e.hidden).map((b) => b.textContent)).toEqual(["Enregistrer la note"]);
  });
});
