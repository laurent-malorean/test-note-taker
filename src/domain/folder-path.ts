import type { Result } from "./result.ts";
import { fail, ok } from "./result.ts";

/** Chemin relatif au carnet, segments séparés par `/` ; `""` pour la racine. */
export type FolderPath = string;

/**
 * Premier rempart de `carnet.confinement`, sans regarder le disque : refuse tout chemin absolu, lettre de
 * disque, `\`, `..`, `.`, segment vide, caractère nul, et tout segment caché (jamais parcouru ni affiché).
 */
export function parseFolderPath(raw: string): Result<FolderPath, "outside-notebook"> {
  if (raw === "") return ok(raw);
  if (raw.includes("\\") || raw.includes("\u0000") || /^[A-Za-z]:/.test(raw)) return fail("outside-notebook");
  const hasBadSegment = raw.split("/").some((segment) => segment === "" || segment.startsWith("."));
  return hasBadSegment ? fail("outside-notebook") : ok(raw);
}
