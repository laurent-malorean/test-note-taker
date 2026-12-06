// Point de lancement et seul endroit qui assemble les couches : `npm start -- <chemin du carnet>`.
import { statSync } from "node:fs";
import * as fs from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { makeCreateNote } from "../application/create-note.ts";
import { makeShowNotebook } from "../application/show-notebook.ts";
import type { Result } from "../domain/result.ts";
import { fail, ok } from "../domain/result.ts";
import { FileSystemNoteStore } from "../infrastructure/file-system-note-store.ts";
import { startHttpServer } from "./http-server.ts";
import { loadPageAssets } from "./page-assets.ts";

export const DEFAULT_PORT = 4319;
export const NOTEBOOK_NOT_FOUND = "Carnet introuvable : indiquez le chemin d'un dossier existant";
const INVALID_PORT = "Port invalide : indiquez un nombre entre 0 et 65535 dans NOTES_PORT";

export interface Application {
  port: number;
  url: string;
  close(): Promise<void>;
}

function parsePort(raw: string | undefined): number | undefined {
  if (raw === undefined) return DEFAULT_PORT;
  const port = Number(raw);
  return /^\d+$/.test(raw) && port <= 65535 ? port : undefined;
}

function isFolder(path: string): boolean {
  return statSync(path, { throwIfNoEntry: false })?.isDirectory() === true;
}

/** Vérifie le carnet (un dossier existant, jamais créé) et le port, puis assemble et démarre. */
export async function startApplication(args: readonly string[], env: Readonly<Record<string, string | undefined>>, log: (message: string) => void): Promise<Result<Application, string>> {
  const chosen = args[0];
  if (!chosen || !isFolder(resolve(chosen))) return fail(NOTEBOOK_NOT_FOUND);
  const port = parsePort(env.NOTES_PORT);
  if (port === undefined) return fail(INVALID_PORT);
  const store = new FileSystemNoteStore(resolve(chosen), fs, log);
  try {
    const running = await startHttpServer({
      showNotebook: makeShowNotebook(store),
      createNote: makeCreateNote(store),
      assets: loadPageAssets(new URL("../web/", import.meta.url)),
      port,
      log,
    });
    const actual = (running.server.address() as AddressInfo).port;
    return ok({ port: actual, url: `http://127.0.0.1:${actual}/`, close: running.close });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EADDRINUSE") return fail(`Port ${port} déjà utilisé : fermez l'autre instance ou changez NOTES_PORT`);
    throw error;
  }
}

/** Vrai quand le fichier est lancé directement (`node main.ts`), faux quand un test l'importe. */
export function isEntryPoint(entry: string | undefined, moduleUrl: string): boolean {
  return entry !== undefined && moduleUrl === pathToFileURL(entry).href;
}

/** Lancement en ligne de commande : code de sortie 1 pour un refus, rien quand le serveur tourne (il se referme par `close`). */
export async function runCommandLine(
  args: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
  io: { out: (message: string) => void; err: (message: string) => void },
): Promise<{ exitCode?: number; close?: () => Promise<void> }> {
  const started = await startApplication(args, env, io.err);
  if (!started.ok) {
    io.err(started.error);
    return { exitCode: 1 };
  }
  io.out(`Carnet : ${resolve(args[0] as string)}\nOuvrez ${started.value.url}`);
  return { close: started.value.close };
}

/** Démarre en ligne de commande seulement si ce fichier est lancé directement ; un import (les tests) ne démarre rien. */
export async function launchIfEntryPoint(
  proc: Pick<NodeJS.Process, "argv" | "env" | "exitCode">,
  moduleUrl: string,
  io: Pick<Console, "log" | "error">,
): Promise<{ close?: () => Promise<void> } | undefined> {
  if (!isEntryPoint(proc.argv[1], moduleUrl)) return undefined;
  const result = await runCommandLine(proc.argv.slice(2), proc.env, { out: io.log, err: io.error });
  proc.exitCode = result.exitCode;
  return result;
}

await launchIfEntryPoint(process, import.meta.url, console);
