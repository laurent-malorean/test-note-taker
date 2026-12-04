import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../src/web/styles.css", import.meta.url), "utf8");

function declarations(selector: string): Map<string, string> {
  const rule = css.split("\n").find((line) => line.startsWith(`${selector} {`));
  if (rule === undefined) throw new Error(`règle absente : ${selector}`);
  const body = rule.slice(rule.indexOf("{") + 1, rule.lastIndexOf("}"));
  return new Map(body.split(";").map((part) => part.trim()).filter((part) => part !== "").map((part) => [part.slice(0, part.indexOf(":")).trim(), part.slice(part.indexOf(":") + 1).trim()]));
}

// Le faux document ne calcule pas de mise en page : la preuve de rendu (Chrome, 720 px) est au bilan de tasks.md ;
// ces tests gardent les règles qui la rendent vraie.
describe("mise en page du message d'état", () => {
  // @spec notes.creer-note.apres-enregistrement
  it("réserve une hauteur minimale sans jamais fixer la hauteur de la boîte ni de son message", () => {
    for (const selector of [".message-box", ".message-box .message"]) {
      const rule = declarations(selector);
      expect(rule.get("min-height")).toBe("var(--hauteur-message)");
      expect(rule.has("height")).toBe(false);
      expect(rule.has("max-height")).toBe(false);
    }
  });

  // @spec notes.creer-note.apres-enregistrement
  it("ne laisse pas la colonne rétrécir la boîte sous son contenu", () => {
    expect(declarations(".message-box").get("flex")).toBe("0 0 auto");
  });

  // @spec notes.creer-note.apres-enregistrement
  it("coupe un titre sans espace pour qu'il ne déborde pas de la page", () => {
    const rule = declarations(".message-text");
    expect(rule.get("min-width")).toBe("0");
    expect(rule.get("overflow-wrap")).toBe("anywhere");
  });
});
