import type { FileName } from "./file-name.ts";
import { sameFileName, withSuffix } from "./file-name.ts";

/** Premier nom de la suite `wanted`, `wanted 2`, `wanted 3`… équivalent à aucun nom pris (`dossier.noms-uniques`). */
export function chooseFileName(wanted: FileName, takenNames: readonly string[]): FileName {
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? wanted : withSuffix(wanted, n);
    if (!takenNames.some((taken) => sameFileName(taken, candidate))) return candidate;
  }
}
