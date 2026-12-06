import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { FolderView } from "../../src/contract/http-api.ts";
import type { PageState } from "../../src/web/notebook-state.ts";
import { initialState, loaded, loadFailed, startLoad } from "../../src/web/notebook-state.ts";
import { noteKey } from "../../src/web/tree-rows.ts";
import { mountView } from "../../src/web/view.ts";
import { FakeDocument, FakeElement } from "./fake-dom.ts";

const css = readFileSync(new URL("../../src/web/styles.css", import.meta.url), "utf8");
const SVG = "http://www.w3.org/2000/svg";

const folder = (name: string, path: string, extra: Partial<FolderView> = {}): FolderView => ({ path, name, folders: [], notes: [], ...extra });
const tree: FolderView = folder("", "", {
  folders: [
    folder("Archives", "Archives", { unreadable: true }),
    folder("Travail", "Travail", {
      folders: [folder("Projets", "Travail/Projets", { notes: [{ kind: "note", fileName: "p.md", title: "Plan" }] })],
      notes: [{ kind: "note", fileName: "Courses.md", title: "Courses" }, { kind: "unreadable", fileName: "ancien.md" }],
    }),
    folder("Vide", "Vide"),
  ],
  notes: [{ kind: "note", fileName: "a.md", title: "Alpha" }],
});

const ready = (patch: Partial<PageState> = {}, t: FolderView = tree): PageState => ({ ...loaded(initialState(), 1, t), ...patch });
const saved = (base: PageState): PageState => ({ ...base, save: { kind: "saved", folder: "", draft: "x", note: { folder: "", fileName: "x.md", title: "x" } } });
const failed = (base: PageState): PageState => ({ ...base, save: { kind: "failed", folder: "", draft: "x", error: "empty-note" } });
const saving = (base: PageState): PageState => ({ ...base, save: { kind: "saving", id: 1, folder: "Travail", draft: "x" } });

function mount(mac = false) {
  const doc = new FakeDocument();
  const host = doc.createElement("div");
  const calls: string[] = [];
  const view = mountView(
    doc as never,
    host as never,
    {
      choose: (p) => calls.push(`choose:${p}`),
      toggle: (p) => calls.push(`toggle:${p}`),
      edit: (t) => calls.push(`edit:${t}`),
      submit: () => calls.push("submit"),
      newNote: () => calls.push("newNote"),
      retryLoad: () => calls.push("retryLoad"),
    },
    mac,
  );
  const byId = (id: string): FakeElement => {
    const found = host.find((e) => e.id === id);
    if (!found) throw new Error(`élément absent : ${id}`);
    return found;
  };
  const rows = (): FakeElement[] => host.all((e) => e.getAttribute("role") === "treeitem");
  const row = (label: string): FakeElement => {
    const found = rows().find((e) => e.getAttribute("aria-label") === label);
    if (!found) throw new Error(`ligne absente : ${label}`);
    return found;
  };
  const treeEl = host.find((e) => e.getAttribute("role") === "tree") as FakeElement;
  return { doc, host, view, calls, byId, rows, row, treeEl };
}

describe("structure de la page", () => {
  it("assemble une page principale à deux panneaux titrés : le carnet puis la nouvelle note", () => {
    const m = mount();
    m.view.update(ready());
    const main = m.host.children[0] as FakeElement;
    expect(main.tagName).toBe("main");
    const panels = main.children as FakeElement[];
    expect(panels.map((p) => p.tagName)).toEqual(["section", "section"]);
    expect(panels.map((p) => (p.children[0] as FakeElement).tagName)).toEqual(["h2", "h2"]);
    expect(panels.map((p) => (p.children[0] as FakeElement).textContent)).toEqual(["Carnet", "Nouvelle note"]);
    expect(panels[0]?.contains(m.treeEl)).toBe(true);
    expect(panels[1]?.contains(m.byId("note-text"))).toBe(true);
  });

  it("donne à chaque élément interactif ou d'état le bon type d'élément et le bon rôle accessible", () => {
    const m = mount();
    m.view.update(ready());
    expect(m.treeEl.tagName).toBe("ul");
    expect(m.treeEl.getAttribute("aria-label")).toBe("Dossiers et notes du carnet");
    expect(m.byId("tree-status").tagName).toBe("div");
    expect(m.byId("tree-status").getAttribute("role")).toBe("status");
    expect(m.byId("message-status").getAttribute("role")).toBe("status");
    expect(m.byId("message-alert").getAttribute("role")).toBe("alert");
    expect(m.byId("message-status").tagName).toBe("div");
    expect(m.byId("message-alert").tagName).toBe("div");
    expect(m.byId("note-text").tagName).toBe("textarea");
    expect(m.byId("note-target").tagName).toBe("p");
    expect(m.byId("note-help").tagName).toBe("p");
    for (const id of ["retry-button", "save-button", "new-note-button"]) {
      expect(m.byId(id).tagName).toBe("button");
      expect(m.byId(id).getAttribute("type")).toBe("button");
    }
    expect(m.byId("note-text").getAttribute("wrap")).toBe("soft");
  });

  it("n'emploie que des classes définies dans la feuille de style, sans jamais écrire une classe vide", () => {
    const defined = new Set([...css.matchAll(/\.([a-z][a-z0-9-]*)/g)].map((match) => match[1]));
    const used = new Set<string>();
    const states = [initialState(), ready(), ready({ expanded: new Set(["Travail", "Travail/Projets"]), chosenFolder: "Travail", fresh: new Set([noteKey("Travail", "Courses.md")]) }), saving(ready()), saved(ready()), failed(ready()), loadFailed(initialState(), 1)];
    for (const state of states) {
      const m = mount();
      m.view.update(state);
      for (const element of (m.host.children[0] as FakeElement).all(() => true)) {
        const attr = element.getAttribute("class");
        if (attr === null) {
          expect(["path", "span"], `élément sans classe : ${element.tagName}`).toContain(element.tagName);
          continue;
        }
        expect(attr).toMatch(/^\S+( \S+)*$/);
        for (const token of element.classes) used.add(token);
      }
    }
    const hooks = (token: string): boolean => token === "row-note" || token === "is-new" || token.startsWith("icon-");
    expect([...used].filter((token) => !defined.has(token) && !hooks(token))).toEqual([]);
  });

  it("range les conteneurs dans des div et les lignes dans des li, avec leur libellé en span", () => {
    const m = mount();
    m.view.update(ready({ expanded: new Set(["Travail"]) }));
    for (const cls of ["tree-area", "message-box", "actions", "note-column", "layout"]) {
      const found = m.host.all((e) => e.classes.includes(cls));
      expect(found, cls).toHaveLength(1);
      expect(found[0]?.tagName, cls).toBe(cls === "layout" ? "main" : "div");
    }
    expect(m.rows().every((r) => r.tagName === "li")).toBe(true);
    for (const r of m.rows()) {
      expect(r.find((e) => e.classes.includes("row-label"))?.tagName).toBe("span");
    }
    expect(m.row("Dossier Carnet").find((e) => e.classes.includes("row-label"))?.textContent).toBe("Carnet");
    expect(m.row("Dossier Travail").find((e) => e.classes.includes("row-label"))?.textContent).toBe("Travail");
    expect(m.row("Note Courses").find((e) => e.classes.includes("row-label"))?.textContent).toBe("Courses");
    expect(m.row("Dossier Travail").find((e) => e.classes.includes("row-toggle"))?.tagName).toBe("span");
  });

  it("n'étiquette pas les libellés du bouton d'enregistrement avec une classe", () => {
    const m = mount();
    m.view.update(ready());
    const label = m.byId("save-button").children[0] as FakeElement;
    expect(label.tagName).toBe("span");
    expect(label.getAttribute("class")).toBeNull();
  });
});

describe("vue montée avant tout état", () => {
  it("n'a ni bouton de relecture ni bouton « Nouvelle note » visibles, et des zones de message prêtes", () => {
    const m = mount();
    expect(m.byId("retry-button").hidden).toBe(true);
    expect(m.byId("new-note-button").hidden).toBe(true);
    for (const id of ["tree-status", "message-status", "message-alert"]) {
      expect(m.byId(id).getAttribute("class")).toBe("message");
      expect(m.byId(id).tagName).toBe("div");
    }
    expect(m.byId("retry-button").textContent).toBe("Réessayer de lire le carnet");
    expect(m.byId("retry-button").getAttribute("class")).toBe("button button-secondary");
    expect(m.byId("new-note-button").getAttribute("class")).toBe("button button-secondary");
    expect(m.byId("save-button").getAttribute("class")).toBe("button button-primary");
  });
});

describe("icônes", () => {
  it("dessine chaque icône en SVG décoratif de 16 px avec son propre tracé, jamais vide ni partagé", () => {
    const seen = new Map<string, string>();
    const states = [
      ready({ expanded: new Set(["Travail"]) }),
      initialState(),
      saved(ready()),
      failed(ready()),
      saving(ready()),
    ];
    for (const state of states) {
      const m = mount();
      m.view.update(state);
      for (const svg of m.host.all((e) => e.tagName === "svg")) {
        expect(svg.namespace).toBe(SVG);
        expect(svg.getAttribute("width")).toBe("16");
        expect(svg.getAttribute("height")).toBe("16");
        expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
        expect(svg.getAttribute("aria-hidden")).toBe("true");
        expect(svg.getAttribute("focusable")).toBe("false");
        expect(svg.classes).toContain("icon");
        const name = svg.classes.find((c) => c.startsWith("icon-")) as string;
        const path = svg.children[0] as FakeElement;
        expect(path.tagName).toBe("path");
        expect(path.namespace).toBe(SVG);
        expect(path.getAttribute("d")).toMatch(/^M\S+/);
        seen.set(name, path.getAttribute("d") as string);
      }
    }
    expect([...seen.keys()].sort()).toEqual(["icon-chevron", "icon-error", "icon-folder", "icon-info", "icon-note", "icon-spinner", "icon-success", "icon-warning"]);
    expect(new Set(seen.values()).size).toBe(seen.size);
  });
});

describe("états visuels cachés ou montrés", () => {
  it("montre l'arborescence seule quand le carnet est prêt, le bouton de relecture seul en cas d'échec, ni l'un ni l'autre pendant le chargement", () => {
    const hidden = (state: PageState) => {
      const m = mount();
      m.view.update(state);
      return { tree: m.treeEl.hidden, retry: m.byId("retry-button").hidden };
    };
    expect(hidden(ready())).toEqual({ tree: false, retry: true });
    expect(hidden(initialState())).toEqual({ tree: true, retry: true });
    expect(hidden(loadFailed(initialState(), 1))).toEqual({ tree: true, retry: false });
  });

  it("ne montre « Nouvelle note » qu'une fois la note enregistrée, et le cache de nouveau ensuite", () => {
    const m = mount();
    m.view.update(ready());
    expect(m.byId("new-note-button").hidden).toBe(true);
    m.view.update(saved(ready()));
    expect(m.byId("new-note-button").hidden).toBe(false);
    m.view.update(ready());
    expect(m.byId("new-note-button").hidden).toBe(true);
  });

  it("n'annonce aucun message d'état quand le carnet a du contenu, et dit qu'il est vide sinon", () => {
    const m = mount();
    m.view.update(ready());
    expect(m.byId("tree-status").textContent).toBe("");
    expect(m.byId("tree-status").getAttribute("class")).toBe("message");
    m.view.update(ready({}, folder("", "", { notes: [{ kind: "note", fileName: "a.md", title: "A" }] })));
    expect(m.byId("tree-status").textContent).toBe("");
    m.view.update(ready({}, folder("", "", { folders: [folder("D", "D")] })));
    expect(m.byId("tree-status").textContent).toBe("");
    m.view.update(ready({}, folder("", "")));
    expect(m.byId("tree-status").textContent).toContain("Votre carnet est vide");
    expect(m.byId("tree-status").getAttribute("class")).toBe("message message-info");
    expect(m.byId("tree-status").find((e) => e.tagName === "svg")?.classes).toContain("icon-info");
    expect(m.byId("tree-status").textContent).toContain("Information : ");
  });

  it("efface l'annonce de chargement ou d'échec de lecture une fois le carnet lu, et l'alerte d'échec dès qu'une note est enregistrée", () => {
    const m = mount();
    m.view.update(initialState());
    m.view.update(ready());
    expect(m.byId("tree-status").textContent).toBe("");
    expect(m.byId("tree-status").getAttribute("class")).toBe("message");
    m.view.update(failed(ready()));
    m.view.update(saved(ready()));
    expect(m.byId("message-alert").textContent).toBe("");
    expect(m.byId("message-alert").getAttribute("class")).toBe("message");
  });

  it("revient à la classe neutre d'une zone de message quand son message disparaît", () => {
    const m = mount();
    m.view.update(saving(ready()));
    expect(m.byId("message-status").getAttribute("class")).toBe("message message-info");
    m.view.update(failed(ready()));
    expect(m.byId("message-status").getAttribute("class")).toBe("message");
    expect(m.byId("message-alert").getAttribute("class")).toBe("message message-error");
    m.view.update(ready());
    expect(m.byId("message-alert").getAttribute("class")).toBe("message");
    expect(m.byId("message-alert").children).toEqual([]);
  });
});

describe("messages d'état", () => {
  const message = (state: PageState, id: "message-status" | "message-alert" | "tree-status") => {
    const m = mount();
    m.view.update(state);
    const box = m.byId(id);
    const spans = box.all((e) => e.tagName === "span");
    return {
      cls: box.getAttribute("class"),
      icon: box.find((e) => e.tagName === "svg")?.classes.find((c) => c.startsWith("icon-")),
      hidden: spans.find((s) => s.classes.includes("visually-hidden"))?.textContent,
      text: spans.find((s) => s.classes.includes("message-text"))?.textContent,
      text2: box.textContent,
    };
  };

  it("préfixe l'information, le succès et l'erreur pour les lecteurs d'écran, avec leur classe et leur icône", () => {
    expect(message(saving(ready()), "message-status")).toMatchObject({ cls: "message message-info", icon: "icon-info", hidden: "Information : ", text: "Enregistrement dans Travail…" });
    expect(message(saved(ready()), "message-status")).toMatchObject({ cls: "message message-success", icon: "icon-success", hidden: "Succès : " });
    expect(message(saved(ready()), "message-status").text).toBe("Note « x » enregistrée dans Carnet sous le nom de fichier x.md.");
    expect(message(failed(ready()), "message-alert")).toMatchObject({ cls: "message message-error", icon: "icon-error", hidden: "Erreur : ", text: "La note est vide" });
    expect(message(initialState(), "tree-status")).toMatchObject({ cls: "message message-info", icon: "icon-info", hidden: "Information : ", text: "Chargement du carnet…" });
    expect(message(loadFailed(initialState(), 1), "tree-status")).toMatchObject({ cls: "message message-error", icon: "icon-error", hidden: "Erreur : ", text: "Le carnet n'a pas pu être lu." });
  });

  it("vide la zone de message dès qu'il n'y a plus rien à annoncer", () => {
    for (const state of [ready(), saving(ready()), saved(ready()), failed(ready())]) {
      const quiet = state.save.kind === "failed" ? "message-status" : "message-alert";
      expect(message(state, quiet)).toMatchObject({ cls: "message", text2: "" });
    }
    expect(message(ready(), "message-status")).toMatchObject({ cls: "message", text2: "" });
  });
});

describe("zone de texte et bouton d'enregistrement", () => {
  it("marque la zone invalide, par attribut et par classe, seulement après un échec", () => {
    const m = mount();
    m.view.update(ready());
    expect(m.byId("note-text").getAttribute("class")).toBe("note-text");
    expect(m.byId("note-text").getAttribute("aria-invalid")).toBeNull();
    m.view.update(failed(ready()));
    expect(m.byId("note-text").classes.sort()).toEqual(["is-invalid", "note-text"]);
    expect(m.byId("note-text").getAttribute("aria-invalid")).toBe("true");
    m.view.update(ready());
    expect(m.byId("note-text").getAttribute("class")).toBe("note-text");
  });

  it("indique le bouton en cours d'envoi par une icône d'attente et « Enregistrement… », désactivé", () => {
    const m = mount();
    m.view.update(saving(ready()));
    expect(m.byId("save-button").textContent).toBe("Enregistrement…");
    expect(m.byId("save-button").find((e) => e.classes.includes("icon-spinner"))).toBeDefined();
    expect(m.byId("save-button").disabled).toBe(true);
    m.view.update(ready());
    expect(m.byId("save-button").textContent).toBe("Enregistrer la note");
    expect(m.byId("save-button").find((e) => e.tagName === "svg")).toBeUndefined();
    expect(m.byId("save-button").disabled).toBe(false);
    m.view.update(saved(ready()));
    expect(m.byId("save-button").disabled).toBe(true);
  });
});

describe("lignes de l'arborescence", () => {
  const open = ["Travail", "Travail/Projets"];
  const full = (patch: Partial<PageState> = {}) => ready({ expanded: new Set(open), ...patch });
  const classesOf = (e: FakeElement) => [...e.classes].sort();
  const iconOf = (e: FakeElement) => e.children.find((c) => c instanceof FakeElement && c.tagName === "svg") as FakeElement | undefined;

  it("distingue par leurs classes dossiers, notes, lignes illisibles, ligne choisie et note nouvelle", () => {
    const m = mount();
    m.view.update(full({ chosenFolder: "Travail", fresh: new Set([noteKey("Travail", "Courses.md")]) }));
    expect(classesOf(m.row("Dossier Carnet"))).toEqual(["level-0", "row", "row-folder"]);
    expect(classesOf(m.row("Dossier Travail"))).toEqual(["is-selected", "level-1", "row", "row-folder"]);
    expect(classesOf(m.row("Dossier illisible Archives"))).toEqual(["level-1", "row", "row-folder", "row-unreadable"]);
    expect(classesOf(m.row("Note Courses"))).toEqual(["is-new", "level-2", "row", "row-note"]);
    expect(classesOf(m.row("Note illisible ancien.md"))).toEqual(["level-2", "row", "row-note", "row-unreadable"]);
    expect(classesOf(m.row("Note Plan"))).toEqual(["level-3", "row", "row-note"]);
  });

  it("plafonne le retrait à huit niveaux", () => {
    let deep = folder("n10", "d1/d2/d3/d4/d5/d6/d7/d8/d9/d10");
    const paths: string[] = [];
    let path = "";
    const names = ["d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8", "d9", "d10"];
    for (const n of names) {
      path = path === "" ? n : `${path}/${n}`;
      paths.push(path);
    }
    for (let i = names.length - 1; i >= 0; i--) deep = folder(names[i] as string, paths[i] as string, { folders: i === names.length - 1 ? [] : [deep] });
    const m = mount();
    m.view.update(ready({ expanded: new Set(paths) }, folder("", "", { folders: [deep] })));
    const levels = m.rows().map((r) => r.classes.find((c) => c.startsWith("level-")));
    expect(levels).toEqual(["level-0", "level-1", "level-2", "level-3", "level-4", "level-5", "level-6", "level-7", "level-8", "level-8", "level-8"]);
  });

  it("donne à chaque ligne son titre, son niveau, son état déplié ou sélectionné et son icône", () => {
    const m = mount();
    m.view.update(full());
    expect(m.row("Dossier Carnet").getAttribute("title")).toBe("Carnet");
    expect(m.row("Dossier Travail").getAttribute("title")).toBe("Travail");
    expect(m.row("Note Courses").getAttribute("title")).toBe("Courses");
    expect(m.row("Note Courses").getAttribute("aria-selected")).toBeNull();
    expect(m.row("Note Courses").getAttribute("aria-expanded")).toBeNull();
    expect(m.row("Dossier Travail").getAttribute("aria-selected")).toBe("false");
    expect(m.row("Dossier Vide").getAttribute("aria-expanded")).toBeNull();
    expect(m.row("Dossier Carnet").getAttribute("aria-selected")).toBe("true");
    expect(iconOf(m.row("Dossier Travail"))?.classes).toContain("icon-folder");
    expect(iconOf(m.row("Note Courses"))?.classes).toContain("icon-note");
    expect(iconOf(m.row("Note illisible ancien.md"))?.classes).toContain("icon-warning");
    expect(iconOf(m.row("Dossier illisible Archives"))?.classes).toContain("icon-warning");
  });

  it("ne marque d'une mention que les lignes illisibles et les notes nouvelles", () => {
    const m = mount();
    m.view.update(full({ fresh: new Set([noteKey("Travail", "Courses.md"), noteKey("Travail", "ancien.md")]) }));
    const badges = (label: string) => m.row(label).all((e) => e.classes.includes("row-badge")).map((b) => `${b.textContent}|${classesOf(b).join(" ")}`);
    expect(m.row("Note Courses").all((e) => e.classes.includes("row-badge")).map((b) => b.tagName)).toEqual(["span"]);
    expect(m.row("Note illisible ancien.md").all((e) => e.classes.includes("row-badge")).map((b) => b.tagName)).toEqual(["span"]);
    expect(badges("Dossier Travail")).toEqual([]);
    expect(badges("Note Plan")).toEqual([]);
    expect(badges("Dossier illisible Archives")).toEqual(["illisible|row-badge"]);
    expect(badges("Note illisible ancien.md")).toEqual(["illisible|row-badge"]);
    expect(badges("Note Courses")).toEqual(["nouvelle|row-badge row-badge-new"]);
  });

  it("ne donne un triangle qu'aux dossiers dépliables autres que la racine, ouvert ou fermé selon l'état", () => {
    const m = mount();
    m.view.update(ready({ expanded: new Set(["Travail"]) }));
    const toggleOf = (label: string) => m.row(label).find((e) => e.classes.includes("row-toggle"));
    expect(toggleOf("Dossier Carnet")).toBeUndefined();
    expect(toggleOf("Dossier Vide")).toBeUndefined();
    expect(toggleOf("Note Courses")).toBeUndefined();
    expect(toggleOf("Dossier Travail")?.getAttribute("class")).toBe("row-toggle is-open");
    expect(toggleOf("Dossier Travail")?.find((e) => e.classes.includes("icon-chevron"))).toBeDefined();
    expect(toggleOf("Dossier Projets")?.getAttribute("class")).toBe("row-toggle");
  });

  it("déplie par le triangle sans choisir le dossier ni prendre le focus", () => {
    const m = mount();
    m.view.update(ready());
    m.byId("note-text").focus();
    const toggle = m.row("Dossier Travail").find((e) => e.classes.includes("row-toggle")) as FakeElement;
    toggle.click();
    expect(m.calls).toEqual(["toggle:Travail"]);
    expect(m.doc.activeElement).toBe(m.byId("note-text"));
    expect(m.row("Dossier Travail").getAttribute("tabindex")).toBe("0");
  });

  it("choisit un dossier au clic sans prendre le focus, et ne choisit ni une note ni un dossier illisible", () => {
    const m = mount();
    m.view.update(full());
    m.byId("note-text").focus();
    m.row("Dossier Travail").click();
    expect(m.calls).toEqual(["choose:Travail"]);
    expect(m.doc.activeElement).toBe(m.byId("note-text"));
    m.row("Note Courses").click();
    m.row("Dossier illisible Archives").click();
    expect(m.calls).toEqual(["choose:Travail"]);
    expect(m.row("Dossier illisible Archives").getAttribute("tabindex")).toBe("0");
  });

  it("traduit les touches en actions : droite et gauche replient ou déplient, Entrée choisit", () => {
    const m = mount();
    m.view.update(ready());
    m.row("Dossier Travail").click();
    m.calls.length = 0;
    m.treeEl.dispatch("keydown", { key: "ArrowRight" });
    m.treeEl.dispatch("keydown", { key: "Enter" });
    expect(m.calls).toEqual(["toggle:Travail", "choose:Travail"]);
    expect(m.treeEl.dispatch("keydown", { key: "x" }).defaultPrevented).toBe(false);
  });

  it("déplace le focus et l'unique arrêt de tabulation sur la ligne atteinte par une flèche", () => {
    const m = mount();
    m.view.update(ready());
    expect(m.treeEl.dispatch("keydown", { key: "ArrowDown" }).defaultPrevented).toBe(true);
    expect(m.doc.activeElement).toBe(m.row("Dossier illisible Archives"));
    expect(m.row("Dossier illisible Archives").getAttribute("tabindex")).toBe("0");
    expect(m.row("Dossier Carnet").getAttribute("tabindex")).toBe("-1");
  });
});

describe("rendu incrémental de l'arborescence", () => {
  it("ne reconstruit pas les lignes quand l'état de l'arbre n'a pas changé", () => {
    const m = mount();
    const state = ready();
    m.view.update(state);
    const before = m.rows();
    m.view.update({ ...state, draft: "texte" });
    expect(m.rows()).toEqual(before);
    expect(m.rows().every((r, i) => r === before[i])).toBe(true);
  });

  it("reconstruit les lignes quand le carnet, les dossiers dépliés, le dossier choisi ou les notes nouvelles changent, un seul à la fois", () => {
    const base = ready();
    const changes: Array<[string, PageState, (m: ReturnType<typeof mount>) => void]> = [
      ["carnet", { ...base, load: { kind: "ready", tree: { ...tree } } }, () => undefined],
      ["dépliés", { ...base, expanded: new Set(["Travail"]) }, (m) => expect(m.rows().length).toBeGreaterThan(5)],
      ["choisi", { ...base, chosenFolder: "Vide" }, (m) => expect(m.row("Dossier Vide").getAttribute("aria-selected")).toBe("true")],
      ["nouvelles", { ...base, fresh: new Set([noteKey("", "a.md")]) }, (m) => expect(m.row("Note Alpha").classes).toContain("is-new")],
    ];
    for (const [, next, check] of changes) {
      const m = mount();
      m.view.update(base);
      const before = m.rows();
      m.view.update(next);
      expect(m.rows().some((r, i) => r === before[i]) && m.rows().length === before.length).toBe(false);
      check(m);
    }
  });

  it("garde un seul arrêt de tabulation et le ramène à la première ligne quand la ligne active disparaît", () => {
    const m = mount();
    m.view.update(ready({ expanded: new Set(["Travail"]) }));
    m.row("Note Courses").click();
    expect(m.row("Note Courses").getAttribute("tabindex")).toBe("0");
    m.view.update(ready({ expanded: new Set() }));
    expect(m.rows().filter((r) => r.getAttribute("tabindex") === "0")).toEqual([m.row("Dossier Carnet")]);
    expect(m.rows().filter((r) => r.getAttribute("tabindex") === "-1")).toHaveLength(m.rows().length - 1);
  });

  it("garde le focus sur la ligne active quand l'arbre est reconstruit alors qu'il l'avait, et ne le prend pas sinon", () => {
    const m = mount();
    m.view.update(ready());
    m.row("Dossier Travail").focus();
    m.view.update(ready({ expanded: new Set(["Travail"]) }));
    expect(m.doc.activeElement).toBe(m.row("Dossier Carnet"));
    m.byId("note-text").focus();
    m.view.update(ready({ expanded: new Set() }));
    expect(m.doc.activeElement).toBe(m.byId("note-text"));
  });

  it("supporte la perte de l'arbre avec le focus dedans (échec de relecture)", () => {
    const m = mount();
    m.view.update(ready());
    m.row("Dossier Travail").focus();
    expect(() => m.view.update(loadFailed(startLoad(ready()), 2))).not.toThrow();
    expect(m.rows()).toEqual([]);
  });
});
