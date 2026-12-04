import { readFileSync, readdirSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

export interface Asset {
  type: string;
  body: string;
}

/** Adresse (`/app.ts`, `/styles.css`…) → contenu. Liste fermée, fixée au démarrage. */
export type PageAssets = ReadonlyMap<string, Asset>;

const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".ts": "text/javascript; charset=utf-8",
};

const extensionOf = (name: string): string => name.slice(name.lastIndexOf("."));

/**
 * Prépare une fois la page depuis un dossier : les modules TypeScript sont servis en JavaScript, types effacés
 * par Node lui-même (`stripTypeScriptTypes`, expérimentale : seul endroit qui l'appelle). Ce qui n'est pas dans
 * la liste (fichier caché, autre extension, sous-dossier) n'est jamais servi.
 */
export function loadPageAssets(dir: URL): PageAssets {
  const assets = new Map<string, Asset>();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const type = TYPES[extensionOf(entry.name)];
    if (!entry.isFile() || entry.name.startsWith(".") || type === undefined) continue;
    const source = readFileSync(new URL(entry.name, dir), "utf8");
    assets.set(`/${entry.name}`, { type, body: entry.name.endsWith(".ts") ? stripTypeScriptTypes(source) : source });
  }
  return assets;
}
