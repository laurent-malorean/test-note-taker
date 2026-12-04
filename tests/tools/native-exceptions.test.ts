import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { check, findDirectives, hasReason, isChecked, main } from "../../tools/native-exceptions.ts";

// Les directives et les lignes « exception: » sont assemblées ici pour que ce fichier
// ne contienne lui-même aucune directive ni aucune exception.
const TS_IGNORE = "// @ts-" + "ignore";
const V8_IGNORE = "/* v8 " + "ignore next */";
const REASON = "// excep" + "tion: typage.module-sans-types — bibliothèque sans types";

const tree = (entries: Record<string, string>) => new Map(Object.entries(entries));

describe("findDirectives", () => {
  it("trouve chaque famille avec sa ligne", () => {
    const text = ["const a = 1;", TS_IGNORE, V8_IGNORE, "// Stryker " + "disable all", "// eslint-" + "disable-next-line"].join("\n");
    expect(findDirectives("src/a.ts", text)).toEqual([
      { file: "src/a.ts", line: 2, family: "typescript" },
      { file: "src/a.ts", line: 3, family: "couverture" },
      { file: "src/a.ts", line: 4, family: "mutation" },
      { file: "src/a.ts", line: 5, family: "lint" },
    ]);
  });

  it("ignore un texte ordinaire qui ressemble à une directive", () => {
    expect(findDirectives("src/a.ts", "// on ignore les espaces\nconst ts = 'ignore';")).toEqual([]);
  });
});

describe("hasReason", () => {
  it("accepte une raison sur la même ligne ou la ligne au-dessus", () => {
    expect(hasReason(`${REASON}\n${TS_IGNORE}`, 2)).toBe(true);
    expect(hasReason(`${TS_IGNORE} ${REASON}`, 1)).toBe(true);
  });

  it("refuse une raison deux lignes au-dessus", () => {
    expect(hasReason(`${REASON}\n\n${TS_IGNORE}`, 3)).toBe(false);
  });
});

describe("check", () => {
  it("refuse une directive sans raison, avec fichier et ligne", () => {
    const { errors, count } = check(tree({ "src/a.ts": `x;\n${TS_IGNORE}` }), null);
    expect(errors).toEqual(["src/a.ts:2 : directive « typescript » sans ligne « exception: <règle> — <motif> »"]);
    expect(count).toEqual({ typescript: 1, couverture: 0, mutation: 0, lint: 0 });
  });

  it("refuse une famille qui augmente depuis le point de départ", () => {
    const now = tree({ "src/a.ts": `${REASON}\n${TS_IGNORE}`, "src/b.ts": `${REASON}\n${TS_IGNORE}` });
    const base = tree({ "src/a.ts": `${REASON}\n${TS_IGNORE}` });
    expect(check(now, base).errors).toEqual([
      "famille « typescript » : 2 directives, 1 au point de départ de la branche (décision écrite requise)",
    ]);
  });

  it("accepte un compte égal ou inférieur au point de départ", () => {
    const base = tree({ "src/a.ts": `${REASON}\n${TS_IGNORE}`, "src/b.ts": `${REASON}\n${V8_IGNORE}` });
    expect(check(tree({ "src/a.ts": `${REASON}\n${TS_IGNORE}` }), base).errors).toEqual([]);
  });
});

describe("isChecked", () => {
  it("lit le code et les tests, pas les copies de la boîte à outils ni la documentation", () => {
    expect(isChecked("src/domain/note.ts")).toBe(true);
    expect(isChecked("tests/a.test.ts")).toBe(true);
    expect(isChecked("tools/native-exceptions.ts")).toBe(true);
    expect(isChecked("tools/toolbox-checks/x.js")).toBe(false);
    expect(isChecked("doc/a.ts")).toBe(false);
    expect(isChecked("src/notes.md")).toBe(false);
  });
});

describe("main, sur un vrai dépôt git", () => {
  let root: string;
  let lines: string[];
  const git = (...args: string[]) =>
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: root, stdio: "ignore" });
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const run = () => main(root, (line) => lines.push(line));

  beforeEach(() => {
    // Lancés depuis un hook git, les tests héritent de GIT_INDEX_FILE, GIT_DIR… :
    // le dépôt temporaire écrirait alors dans l'index du vrai dépôt.
    for (const name of Object.keys(process.env)) if (name.startsWith("GIT_")) delete process.env[name];
    root = mkdtempSync(join(tmpdir(), "native-exceptions-"));
    lines = [];
    git("init", "-q", "-b", "main");
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("passe sans directive, même sans branche de départ", () => {
    write("src/a.ts", "export const a = 1;\n");
    expect(run()).toBe(0);
    expect(lines).toEqual(["[Directives natives] OK — typescript 0, couverture 0, mutation 0, lint 0"]);
  });

  it("compare au point de départ de la branche, fichiers non commités compris", () => {
    write("src/a.ts", `${REASON}\n${TS_IGNORE}\n`);
    git("add", "-A");
    git("commit", "-q", "-m", "départ");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    write("src/b.ts", `${REASON}\n${TS_IGNORE}\n`);
    expect(run()).toBe(1);
    expect(lines[0]).toContain("famille « typescript » : 2 directives, 1 au point de départ");
  });

  it("ne compte plus un fichier supprimé de l'arbre de travail", () => {
    write("src/a.ts", `${TS_IGNORE}\n`);
    git("add", "-A");
    unlinkSync(join(root, "src/a.ts"));
    expect(run()).toBe(0);
  });
});
