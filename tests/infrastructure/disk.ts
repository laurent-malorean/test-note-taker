// Outils de test : carnets dans un dossier temporaire, jamais le carnet réel de l'utilisateur.
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import * as realFs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FsOps } from "../../src/infrastructure/file-system-note-store.ts";

const sandboxes: string[] = [];

/** Crée un dossier temporaire : `root` voisin du carnet, `notebook` le carnet, `outside` un dossier hors du carnet. */
export function makeSandbox(): { root: string; notebook: string; outside: string } {
  const root = mkdtempSync(join(tmpdir(), "note-taker-test-"));
  sandboxes.push(root);
  const notebook = join(root, "Mes notes");
  const outside = join(root, "ailleurs");
  mkdirSync(notebook);
  mkdirSync(outside);
  return { root, notebook, outside };
}

export function cleanSandboxes(): void {
  for (const root of sandboxes.splice(0)) {
    try {
      chmodRecursive(root);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
}

function chmodRecursive(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) chmodRecursive(join(dir, entry.name));
  }
}

export function file(path: string, content: string | Uint8Array): void {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, content);
}

export const link = (target: string, path: string): void => symlinkSync(target, path);

export const names = (dir: string): string[] => readdirSync(dir).sort();

export const realOps: FsOps = realFs;

/** Le vrai sous-ensemble de `fs/promises`, avec des surcharges qui injectent des pannes. */
export function withFaults(overrides: Partial<FsOps>): FsOps {
  return { ...realOps, ...overrides };
}

export function errno(code: string, message = code): NodeJS.ErrnoException {
  return Object.assign(new Error(message), { code });
}

export const isRoot = (): boolean => typeof process.getuid === "function" && process.getuid() === 0;
