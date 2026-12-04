// Directives d'exception natives des outils (TypeScript, couverture, mutation, lint).
// Chacune porte une ligne « exception: » sur la même ligne ou la ligne au-dessus,
// et le nombre par famille ne dépasse pas celui du point de départ de la branche.
// Voir doc/toolbox/developer/driven-development/check-exceptions.md.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Les motifs sont écrits pour ne pas se reconnaître eux-mêmes.
export const FAMILIES: Readonly<Record<string, RegExp>> = {
  typescript: /@ts-(?:ignor[e]|expect-erro[r]|nochec[k])\b/,
  couverture: /\b(?:istanbul|v8|c8) ignor[e]\b/,
  mutation: /\bStryker disabl[e]\b/,
  lint: /\b(?:eslint-disabl[e]|biome-ignor[e])\b/,
};

const REASON = /exceptio[n]:/;
const SOURCE = /\.(?:ts|tsx|js|mjs|cjs)$/;
const ROOTS = /^(?:src|tests|tools)\//;

export interface Directive {
  file: string;
  line: number;
  family: string;
}

export function findDirectives(file: string, text: string): Directive[] {
  const lines = text.split("\n");
  const found: Directive[] = [];
  lines.forEach((content, index) => {
    for (const [family, pattern] of Object.entries(FAMILIES)) {
      if (pattern.test(content)) found.push({ file, line: index + 1, family });
    }
  });
  return found;
}

export function hasReason(text: string, line: number): boolean {
  const lines = text.split("\n");
  const own = lines[line - 1] ?? "";
  const above = lines[line - 2] ?? "";
  return REASON.test(own) || REASON.test(above);
}

export type Count = Record<string, number>;

export function countByFamily(directives: readonly Directive[]): Count {
  const count: Count = {};
  for (const family of Object.keys(FAMILIES)) count[family] = 0;
  for (const d of directives) count[d.family] = (count[d.family] ?? 0) + 1;
  return count;
}

export interface Report {
  errors: string[];
  count: Count;
}

/** files : chemin → contenu de l'arbre de travail ; base : idem au point de départ, ou null. */
export function check(files: ReadonlyMap<string, string>, base: ReadonlyMap<string, string> | null): Report {
  const errors: string[] = [];
  const all: Directive[] = [];
  for (const [file, text] of files) {
    for (const d of findDirectives(file, text)) {
      all.push(d);
      if (!hasReason(text, d.line)) {
        errors.push(`${file}:${d.line} : directive « ${d.family} » sans ligne « exception: <règle> — <motif> »`);
      }
    }
  }
  const count = countByFamily(all);
  if (base) {
    const before = countByFamily([...base].flatMap(([file, text]) => findDirectives(file, text)));
    for (const family of Object.keys(FAMILIES)) {
      if ((count[family] ?? 0) > (before[family] ?? 0)) {
        errors.push(`famille « ${family} » : ${count[family]} directives, ${before[family]} au point de départ de la branche (décision écrite requise)`);
      }
    }
  }
  return { errors, count };
}

export function isChecked(path: string): boolean {
  return ROOTS.test(path) && SOURCE.test(path) && !path.startsWith("tools/toolbox-checks/");
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}

export function workingTree(cwd: string): Map<string, string> {
  const paths = git(cwd, "ls-files", "--cached", "--others", "--exclude-standard").split("\n").filter(isChecked);
  const files = new Map<string, string>();
  for (const path of paths) {
    try {
      files.set(path, readFileSync(join(cwd, path), "utf8"));
    } catch {
      // fichier supprimé de l'arbre de travail : il ne compte plus
    }
  }
  return files;
}

export function branchStart(cwd: string): Map<string, string> | null {
  let base: string;
  try {
    base = git(cwd, "merge-base", "HEAD", "origin/main").trim();
  } catch {
    return null;
  }
  const files = new Map<string, string>();
  for (const path of git(cwd, "ls-tree", "-r", "--name-only", base).split("\n").filter(isChecked)) {
    files.set(path, git(cwd, "show", `${base}:${path}`));
  }
  return files;
}

export function main(cwd: string = process.cwd(), log: (line: string) => void = console.log): number {
  const { errors, count } = check(workingTree(cwd), branchStart(cwd));
  const summary = Object.entries(count).map(([family, n]) => `${family} ${n}`).join(", ");
  for (const e of errors) log(`  ✗ ${e}`);
  log(`[Directives natives] ${errors.length ? `${errors.length} erreur(s)` : "OK"} — ${summary}`);
  return errors.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main());
