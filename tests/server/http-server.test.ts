import { chmodSync, mkdirSync, readFileSync, symlinkSync } from "node:fs";
import { createConnection } from "node:net";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanSandboxes, errno, file, link, makeSandbox, names, realOps, withFaults } from "../infrastructure/disk.ts";
import type { FsOps } from "../../src/infrastructure/file-system-note-store.ts";
import { call, post, sameOrigin, startApp, stopApps } from "./app.ts";

afterEach(async () => {
  await stopApps();
  cleanSandboxes();
});

const read = (path: string) => readFileSync(path, "utf8");

describe("GET /api/notebook", () => {
  // @spec notes.afficher-carnet.arborescence
  it("renvoie l'arborescence du carnet par une vraie requête", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail/Projets/Lancement.md"), "Lancement");
    file(join(notebook, "a.md"), "Courses");
    const app = await startApp(notebook);
    const reply = await call(app, { path: "/api/notebook", headers: { host: `localhost:${app.port}` } });
    expect(reply.status).toBe(200);
    expect(reply.json).toEqual({
      root: {
        path: "",
        name: "",
        folders: [
          {
            path: "Travail",
            name: "Travail",
            folders: [{ path: "Travail/Projets", name: "Projets", folders: [], notes: [{ kind: "note", fileName: "Lancement.md", title: "Lancement" }] }],
            notes: [],
          },
        ],
        notes: [{ kind: "note", fileName: "a.md", title: "Courses" }],
      },
    });
  });

  it("répond 500 read-failed quand le carnet est illisible", async () => {
    const { root } = makeSandbox();
    const app = await startApp(join(root, "absent"));
    const reply = await call(app, { path: "/api/notebook" });
    expect(reply.status).toBe(500);
    expect(reply.json).toEqual({ error: "read-failed" });
  });

  it("n'envoie jamais d'en-tête CORS et pose les en-têtes de sécurité sur chaque réponse", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    for (const reply of [await call(app, { path: "/api/notebook" }), await call(app, { path: "/inconnu" }), await call(app, { path: "/api/notebook", headers: { host: "evil.test" } })]) {
      expect(reply.headers["access-control-allow-origin"]).toBeUndefined();
      expect(reply.headers["x-content-type-options"]).toBe("nosniff");
      expect(reply.headers["cache-control"]).toBe("no-store");
      expect(reply.headers["referrer-policy"]).toBe("no-referrer");
      expect(reply.headers["content-security-policy"]).toBe(
        "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'",
      );
    }
  });
});

describe("POST /api/notes : création", () => {
  // @spec notes.creer-note.dans-un-dossier
  it("crée la note, renvoie 201 avec le nom réellement créé, et le fichier existe sur le disque", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    const app = await startApp(notebook);
    const reply = await post(app, { folder: "Travail", text: "Réunion\nOrdre du jour" });
    expect(reply.status).toBe(201);
    expect(reply.json).toEqual({ note: { folder: "Travail", fileName: "Réunion.md", title: "Réunion" } });
    expect(read(join(notebook, "Travail/Réunion.md"))).toBe("Réunion\nOrdre du jour");
    expect(names(join(notebook, "Travail"))).toEqual(["Réunion.md"]);
  });

  it("accepte l'origine localhost et ignore les champs en trop", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const headers = { host: `localhost:${app.port}`, origin: `http://localhost:${app.port}`, "content-type": "application/json; charset=utf-8" };
    const reply = await post(app, { folder: "", text: "Courses", extra: 1 }, headers);
    expect(reply.status).toBe(201);
    expect(names(notebook)).toEqual(["Courses.md"]);
  });

  // @spec notes.creer-note.demande-mal-formee
  it("refuse 400 une demande dont le dossier ou le texte manque ou n'est pas du texte, sans rien créer", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const bad: unknown[] = [
      {},
      { folder: "" },
      { text: "a" },
      { folder: 1, text: "a" },
      { folder: "", text: 1 },
      { folder: null, text: "a" },
      { folder: "", text: null },
      { folder: [""], text: "a" },
      { folder: "", text: ["a"] },
      { folder: {}, text: "a" },
      { folder: "", text: {} },
      [],
      null,
      7,
      "texte seul",
      "{pas du json",
      "",
    ];
    for (const payload of bad) {
      const reply = await post(app, typeof payload === "string" ? payload : JSON.stringify(payload));
      expect([payload, reply.status, reply.json]).toEqual([payload, 400, { error: "invalid-request" }]);
    }
    const notUtf8 = await post(app, Uint8Array.from([0x7b, 0x22, 0xff, 0x22, 0x7d]) as unknown as string);
    expect(notUtf8.status).toBe(400);
    expect(names(notebook)).toEqual([]);
  });

  it("refuse 415 un corps qui n'est pas déclaré en JSON", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    for (const type of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data"]) {
      const reply = await post(app, { folder: "", text: "a" }, { ...sameOrigin(app), "content-type": type });
      expect([type, reply.status, reply.json]).toEqual([type, 415, { error: "unsupported-media-type" }]);
    }
    const none = await call(app, { method: "POST", path: "/api/notes", headers: { host: `127.0.0.1:${app.port}`, origin: `http://127.0.0.1:${app.port}` }, body: "{}" });
    expect(none.status).toBe(415);
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.creer-note.texte-vide
  // @spec notes.creer-note.texte-que-des-espaces
  it("refuse 400 empty-note un texte vide ou fait d'espaces", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    for (const text of ["", " \t\n "]) {
      const reply = await post(app, { folder: "", text });
      expect([reply.status, reply.json]).toEqual([400, { error: "empty-note" }]);
    }
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.creer-note.texte-trop-long
  it("refuse 413 too-large un octet au-delà de 10 Mio, et accepte 10 Mio exactement", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const tooLarge = await post(app, { folder: "", text: "a".repeat(10_485_761) });
    expect([tooLarge.status, tooLarge.json]).toEqual([413, { error: "too-large" }]);
    expect(names(notebook)).toEqual([]);
    const max = await post(app, { folder: "", text: "b".repeat(10_485_760) });
    expect(max.status).toBe(201);
    expect(readFileSync(join(notebook, names(notebook)[0] ?? "")).length).toBe(10_485_760);
  });

  // @spec notes.creer-note.texte-trop-long
  it("refuse 413 un corps qui dépasse la limite de lecture, sans rien créer", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const reply = await post(app, "x".repeat(21_000_000));
    expect([reply.status, reply.json]).toEqual([413, { error: "too-large" }]);
    expect(names(notebook)).toEqual([]);
  });

  it("refuse 413 un corps sans taille annoncée qui dépasse la limite de lecture", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const reply = await call(app, { method: "POST", path: "/api/notes", headers: { ...sameOrigin(app), "transfer-encoding": "chunked" }, body: "y".repeat(21_000_000) });
    expect([reply.status, reply.json]).toEqual([413, { error: "too-large" }]);
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.creer-note.dossier-disparu
  // @spec notes.creer-note.dossier-devenu-fichier
  it("refuse 404 folder-missing pour un dossier disparu ou devenu fichier", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail"), "fichier");
    const app = await startApp(notebook);
    for (const folder of ["Supprime", "Travail"]) {
      const reply = await post(app, { folder, text: "a" });
      expect([folder, reply.status, reply.json]).toEqual([folder, 404, { error: "folder-missing" }]);
    }
    expect(names(notebook)).toEqual(["Travail"]);
    expect(read(join(notebook, "Travail"))).toBe("fichier");
  });

  it("répond 405 à une méthode inconnue sur une route connue et 404 à une route inconnue, sans rien créer", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    expect((await call(app, { method: "PUT", path: "/api/notes", headers: sameOrigin(app), body: "{}" })).status).toBe(405);
    expect((await call(app, { method: "POST", path: "/api/notebook", headers: sameOrigin(app), body: "{}" })).status).toBe(405);
    expect((await call(app, { path: "/api/notes" })).status).toBe(405);
    expect((await call(app, { path: "/api/autre" })).status).toBe(404);
    expect(names(notebook)).toEqual([]);
  });

  it("répond 500 quand un cas d'usage lève une exception imprévue", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook, {
      createNote: async () => {
        throw new Error("panne imprévue");
      },
    });
    const reply = await post(app, { folder: "", text: "a" });
    expect([reply.status, reply.json]).toEqual([500, { error: "write-failed" }]);
    const again = await call(app, { path: "/api/notebook" });
    expect(again.status).toBe(200);
  });
});

describe("règle critique : carnet.confinement par l'API", () => {
  // @spec notes.refuser-hors-carnet.chemin-remontant
  // @rule carnet.confinement
  it("refuse 400 un dossier qui remonte, et rien n'est écrit dehors", async () => {
    const { notebook, outside, root } = makeSandbox();
    const app = await startApp(notebook);
    const reply = await post(app, { folder: "../ailleurs", text: "Courses" });
    expect([reply.status, reply.json]).toEqual([400, { error: "outside-notebook" }]);
    expect(names(outside)).toEqual([]);
    expect(names(notebook)).toEqual([]);
    expect(names(root)).toEqual(["Mes notes", "ailleurs"]);
  });

  // @spec notes.refuser-hors-carnet.chemin-absolu
  // @rule carnet.confinement
  it("refuse 400 un chemin absolu ou une lettre de disque", async () => {
    const { notebook, outside } = makeSandbox();
    const app = await startApp(notebook);
    for (const folder of ["/tmp", outside, "C:/Users", "D:\\x"]) {
      const reply = await post(app, { folder, text: "Courses" });
      expect([folder, reply.status, reply.json]).toEqual([folder, 400, { error: "outside-notebook" }]);
    }
    expect(names(outside)).toEqual([]);
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.refuser-hors-carnet.chemin-remontant-masque
  // @rule carnet.confinement
  it("refuse un chemin remontant au milieu, et un « .. » encodé dans l'adresse", async () => {
    const { notebook, outside } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    const app = await startApp(notebook);
    const masked = await post(app, { folder: "Travail/../../ailleurs", text: "Courses" });
    expect([masked.status, masked.json]).toEqual([400, { error: "outside-notebook" }]);
    for (const path of ["/api/notes/%2e%2e/ailleurs", "/api/notes/..%2failleurs", "/api/%2e%2e%2fnotes", "//api/notes"]) {
      const reply = await call(app, { method: "POST", path, headers: sameOrigin(app), body: JSON.stringify({ folder: "", text: "Courses" }) });
      expect([path, reply.status]).toEqual([path, 404]);
    }
    expect(names(outside)).toEqual([]);
    expect(names(notebook)).toEqual(["Travail"]);
    expect(names(join(notebook, "Travail"))).toEqual([]);
  });

  // @spec notes.refuser-hors-carnet.lien-symbolique
  // @rule carnet.confinement
  it("refuse un dossier qui est un lien symbolique vers l'extérieur", async () => {
    const { notebook, outside } = makeSandbox();
    link(outside, join(notebook, "Lien"));
    const app = await startApp(notebook);
    const reply = await post(app, { folder: "Lien", text: "Courses" });
    expect([reply.status, reply.json]).toEqual([400, { error: "outside-notebook" }]);
    expect(names(outside)).toEqual([]);
  });

  // @spec notes.refuser-hors-carnet.lien-symbolique-interieur
  it("refuse un lien symbolique vers un dossier du carnet", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    symlinkSync("Travail", join(notebook, "Raccourci"));
    const app = await startApp(notebook);
    const reply = await post(app, { folder: "Raccourci", text: "Courses" });
    expect([reply.status, reply.json]).toEqual([400, { error: "outside-notebook" }]);
    expect(names(join(notebook, "Travail"))).toEqual([]);
  });

  // @spec notes.refuser-hors-carnet.autre-site
  // @rule carnet.confinement
  it("refuse 403 une demande qui vient d'une page d'un autre site, sans origine ou d'origine opaque", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const host = `127.0.0.1:${app.port}`;
    const origins: Array<string | undefined> = ["http://evil.example", "https://127.0.0.1:" + app.port, `http://127.0.0.1:${app.port + 1}`, `http://127.0.0.1.evil.example:${app.port}`, "null", "", undefined];
    for (const origin of origins) {
      const headers: Record<string, string> = { host, "content-type": "application/json" };
      if (origin !== undefined) headers.origin = origin;
      const reply = await post(app, { folder: "", text: "Courses" }, headers);
      expect([origin, reply.status, reply.json]).toEqual([origin, 403, { error: "forbidden" }]);
    }
    const preflight = await call(app, { method: "OPTIONS", path: "/api/notes", headers: { host, origin: "http://evil.example", "access-control-request-method": "POST" } });
    expect(preflight.status).toBe(403);
    expect(preflight.headers["access-control-allow-origin"]).toBeUndefined();
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.refuser-hors-carnet.autre-nom-de-machine
  // @rule carnet.confinement
  it("refuse 403 une demande sous un autre nom de machine, même avec une origine cohérente", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    const hosts = [`rebind.attacker.test:${app.port}`, "127.0.0.1", "localhost", `127.0.0.1:${app.port + 1}`, `[::1]:${app.port}`, `0.0.0.0:${app.port}`];
    for (const host of hosts) {
      const headers = { host, origin: `http://${host}`, "content-type": "application/json" };
      const reply = await post(app, { folder: "", text: "Courses" }, headers);
      expect([host, reply.status, reply.json]).toEqual([host, 403, { error: "forbidden" }]);
      const read = await call(app, { path: "/api/notebook", headers: { host } });
      expect([host, read.status]).toEqual([host, 403]);
    }
    // Requête HTTP/1.0 sans en-tête Host : le client de test en ajouterait un, on parle donc au serveur directement.
    const raw = await new Promise<string>((resolve) => {
      const socket = createConnection({ host: "127.0.0.1", port: app.port });
      let received = "";
      socket.on("data", (chunk) => (received += chunk.toString()));
      socket.on("close", () => resolve(received));
      socket.write("GET /api/notebook HTTP/1.0\r\n\r\n");
    });
    expect(raw.split("\r\n")[0]).toBe("HTTP/1.1 403 Forbidden");
    expect(names(notebook)).toEqual([]);
  });

  // @spec notes.refuser-hors-carnet.autre-machine
  // @rule carnet.confinement
  it("n'écoute que sur 127.0.0.1 : aucune autre adresse de la machine n'atteint le serveur", async (ctx) => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    expect(app.address).toBe("127.0.0.1");
    const others = Object.values(networkInterfaces())
      .flat()
      .filter((i) => i !== undefined && i.family === "IPv4" && !i.internal)
      .map((i) => i?.address ?? "");
    if (others.length === 0) ctx.skip("aucune adresse réseau hors boucle locale sur cette machine : seule l'adresse d'écoute est vérifiée");
    for (const address of others) {
      const outcome = await new Promise<string>((resolve) => {
        const socket = createConnection({ host: address, port: app.port, timeout: 1000 });
        socket.on("connect", () => {
          socket.destroy();
          resolve("connecté");
        });
        socket.on("error", (error: NodeJS.ErrnoException) => resolve(error.code ?? "erreur"));
        socket.on("timeout", () => {
          socket.destroy();
          resolve("délai");
        });
      });
      // Refusée, ou sans réponse (pare-feu, réseau privé virtuel) : dans les deux cas, la connexion n'aboutit pas.
      expect(["ECONNREFUSED", "délai"]).toContain(outcome);
    }
  });
});

describe("règle critique : note.jamais-ecrasee par l'API", () => {
  // @spec notes.eviter-doublon.meme-titre
  // @spec notes.eviter-doublon.suffixe-deja-pris
  // @rule note.jamais-ecrasee
  it("deux demandes de même titre donnent deux notes, la note existante est inchangée", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail/Courses.md"), "ancien texte");
    const app = await startApp(notebook);
    const first = await post(app, { folder: "Travail", text: "Courses\nA" });
    const second = await post(app, { folder: "Travail", text: "Courses\nB" });
    expect(first.json).toEqual({ note: { folder: "Travail", fileName: "Courses 2.md", title: "Courses" } });
    expect(second.json).toEqual({ note: { folder: "Travail", fileName: "Courses 3.md", title: "Courses" } });
    expect(read(join(notebook, "Travail/Courses.md"))).toBe("ancien texte");
    expect(read(join(notebook, "Travail/Courses 2.md"))).toBe("Courses\nA");
    expect(read(join(notebook, "Travail/Courses 3.md"))).toBe("Courses\nB");
  });

  // @spec notes.eviter-doublon.simultane
  // @spec notes.eviter-doublon.simultane-casse
  // @rule note.jamais-ecrasee
  it("deux demandes simultanées donnent deux fichiers distincts, chacun avec son texte complet", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    const app = await startApp(notebook);
    const replies = await Promise.all([post(app, { folder: "Travail", text: "Courses\nA" }), post(app, { folder: "Travail", text: "courses\nB" })]);
    expect(replies.map((r) => r.status)).toEqual([201, 201]);
    expect(names(join(notebook, "Travail")).length).toBe(2);
    const texts = names(join(notebook, "Travail")).map((n) => read(join(notebook, "Travail", n))).sort();
    expect(texts).toEqual(["Courses\nA", "courses\nB"]);
  });

  // @spec notes.refuser-ecrasement.fichier-apparu
  // @spec notes.refuser-ecrasement.fichier-apparu-casse
  // @rule note.jamais-ecrasee
  it("un fichier apparu après le choix du nom garde son texte ; la note prend un autre nom", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    let appeared = false;
    const fs: FsOps = withFaults({
      link: async (existing, target) => {
        if (!appeared) {
          appeared = true;
          file(String(target), "texte de l'autre logiciel");
        }
        return realOps.link(existing, target);
      },
    });
    const app = await startApp(notebook, { fs });
    const reply = await post(app, { folder: "Travail", text: "Courses\nmoi" });
    expect(reply.json).toEqual({ note: { folder: "Travail", fileName: "Courses 2.md", title: "Courses" } });
    expect(read(join(notebook, "Travail/Courses.md"))).toBe("texte de l'autre logiciel");
    expect(read(join(notebook, "Travail/Courses 2.md"))).toBe("Courses\nmoi");
  });

  // @spec notes.refuser-ecrasement.panne-apres-ecriture
  it("une demande rejouée après une confirmation perdue crée une seconde note, sans rien écraser", async () => {
    const { notebook } = makeSandbox();
    const app = await startApp(notebook);
    await post(app, { folder: "", text: "Courses" });
    const retry = await post(app, { folder: "", text: "Courses" });
    expect(retry.json).toEqual({ note: { folder: "", fileName: "Courses 2.md", title: "Courses" } });
    expect(names(notebook)).toEqual(["Courses 2.md", "Courses.md"]);
  });

  // @spec notes.refuser-hors-carnet.lien-symbolique-fichier
  it("un lien symbolique de même nom, vers un fichier extérieur, n'est ni suivi ni modifié", async () => {
    const { notebook, outside } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    link(join(outside, "absente.md"), join(notebook, "Travail/Courses.md"));
    const app = await startApp(notebook);
    const reply = await post(app, { folder: "Travail", text: "Courses" });
    expect(reply.json).toEqual({ note: { folder: "Travail", fileName: "Courses 2.md", title: "Courses" } });
    expect(names(outside)).toEqual([]);
  });
});

describe("règle critique : note.ecriture-complete par l'API", () => {
  // @spec notes.ecrire-completement.panne
  // @spec notes.ecrire-completement.disque-plein
  // @rule note.ecriture-complete
  it("répond 500 write-failed et ne laisse aucun fichier quand l'écriture échoue au milieu, puis réussit une fois la cause disparue", async () => {
    const { notebook } = makeSandbox();
    mkdirSync(join(notebook, "Travail"));
    let broken = true;
    const fs: FsOps = withFaults({
      open: (async (...args: Parameters<FsOps["open"]>) => {
        const handle = await realOps.open(...args);
        if (broken) {
          handle.writeFile = (async (data: unknown) => {
            await handle.write(data as Uint8Array, 0, 3);
            throw errno("ENOSPC", "no space left on device");
          }) as typeof handle.writeFile;
        }
        return handle;
      }) as FsOps["open"],
    });
    const app = await startApp(notebook, { fs });
    const failed = await post(app, { folder: "Travail", text: "Courses\nPain\nLait" });
    expect([failed.status, failed.json]).toEqual([500, { error: "write-failed" }]);
    expect(names(join(notebook, "Travail"))).toEqual([]);
    broken = false;
    // @spec notes.ecrire-completement.nouvel-essai
    const retry = await post(app, { folder: "Travail", text: "Courses\nPain\nLait" });
    expect(retry.status).toBe(201);
    expect(names(join(notebook, "Travail"))).toEqual(["Courses.md"]);
    expect(read(join(notebook, "Travail/Courses.md"))).toBe("Courses\nPain\nLait");
  });

  // @spec notes.ecrire-completement.disque-sans-creation-exclusive
  it("répond 500 write-failed sans rien écraser quand le disque ne permet pas le lien physique", async () => {
    const { notebook } = makeSandbox();
    file(join(notebook, "Courses.md"), "ancien");
    const fs: FsOps = withFaults({
      link: async () => {
        throw errno("EPERM");
      },
    });
    const app = await startApp(notebook, { fs });
    const reply = await post(app, { folder: "", text: "Courses" });
    expect([reply.status, reply.json]).toEqual([500, { error: "write-failed" }]);
    expect(names(notebook)).toEqual(["Courses.md"]);
    expect(read(join(notebook, "Courses.md"))).toBe("ancien");
  });

  // @spec notes.ecrire-completement.dossier-protege
  it("répond 500 write-failed dans un dossier protégé en écriture, rien n'est ajouté", async (ctx) => {
    if (process.getuid?.() === 0) ctx.skip("exécution en administrateur : les droits d'écriture ne s'appliquent pas");
    const { notebook } = makeSandbox();
    file(join(notebook, "Travail/Existante.md"), "Existante");
    chmodSync(join(notebook, "Travail"), 0o555);
    const app = await startApp(notebook);
    const reply = await post(app, { folder: "Travail", text: "Courses" });
    expect([reply.status, reply.json]).toEqual([500, { error: "write-failed" }]);
    expect(names(join(notebook, "Travail"))).toEqual(["Existante.md"]);
  });
});
