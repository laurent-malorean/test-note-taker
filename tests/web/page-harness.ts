// Page complète sur le faux document : lecture du carnet et enregistrements pilotés par les tests.
import type { FolderView } from "../../src/contract/http-api.ts";
import { startPage } from "../../src/web/app.ts";
import { FakeDocument, FakeElement, FakeWindow } from "./fake-dom.ts";

export const tree = (): FolderView => ({
  path: "",
  name: "",
  folders: [
    { path: "Archives", name: "Archives", unreadable: true, folders: [], notes: [] },
    { path: "Travail", name: "Travail", folders: [{ path: "Travail/Projets", name: "Projets", folders: [], notes: [] }], notes: [{ kind: "note", fileName: "Courses.md", title: "Courses" }, { kind: "unreadable", fileName: "ancien.md" }] },
  ],
  notes: [{ kind: "note", fileName: "a.md", title: "Été 🌞 à Kraków" }],
});
export const emptyTree: FolderView = { path: "", name: "", folders: [], notes: [] };

interface Post {
  folder: string;
  text: string;
  release(status: number, body: unknown): void;
}

export async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setImmediate(resolve));
}

export async function open(options: { tree?: FolderView; loadFails?: boolean; platform?: string } = {}) {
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
  startPage({ win: win as never, doc: doc as never, root: root as never, fetch: fetchFn });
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

export const MAC = "MacIntel";

