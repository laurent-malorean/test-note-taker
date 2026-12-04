import { describe, expect, it } from "vitest";
import { titleOf } from "../../src/domain/title.ts";

describe("titleOf", () => {
  // @spec notes.afficher-carnet.titre
  it("prend la première ligne", () => {
    expect(titleOf("Courses\nPain\nLait")).toBe("Courses");
  });

  // @spec notes.afficher-carnet.titre-unicode
  it("garde les accents et les emojis", () => {
    expect(titleOf("Été 🌞 à Kraków\nsuite")).toBe("Été 🌞 à Kraków");
  });

  // @spec notes.afficher-carnet.fins-de-ligne-windows
  it("retire le retour chariot final", () => {
    expect(titleOf("Courses\r\nPain\r\n")).toBe("Courses");
    expect(titleOf("Courses\r")).toBe("Courses");
  });

  // @spec notes.afficher-carnet.titre-marques-markdown
  // @rule note.titre-premiere-ligne
  it("retire les marques Markdown de début de ligne", () => {
    expect(titleOf("# Courses")).toBe("Courses");
    expect(titleOf("## Courses")).toBe("Courses");
    expect(titleOf("- Liste")).toBe("Liste");
    expect(titleOf("> Citation")).toBe("Citation");
    expect(titleOf("> # Citation")).toBe("Citation");
  });

  it("ne retire pas un tiret ou un dièse collé au mot", () => {
    expect(titleOf("-3 degrés")).toBe("-3 degrés");
    expect(titleOf("#hashtag")).toBe("#hashtag");
  });

  it("retire les marques précédées d'espaces, suivies de plusieurs espaces ou d'une espace insécable, mais pas au milieu de la ligne", () => {
    expect(titleOf("  # Courses")).toBe("Courses");
    expect(titleOf("-   Liste")).toBe("Liste");
    expect(titleOf("# \u00a0Courses")).toBe("Courses");
    expect(titleOf("Courses - Pain")).toBe("Courses - Pain");
    expect(titleOf("Liste # 2")).toBe("Liste # 2");
  });

  it("retire les espaces de bord", () => {
    expect(titleOf("   Courses  \nx")).toBe("Courses");
  });

  // @spec notes.afficher-carnet.note-vide
  it("donne « Sans titre » pour un texte vide ou une première ligne vide", () => {
    expect(titleOf("")).toBe("Sans titre");
    expect(titleOf("\nCourses")).toBe("Sans titre");
    expect(titleOf("   \nCourses")).toBe("Sans titre");
    expect(titleOf("#")).toBe("Sans titre");
    expect(titleOf("# ")).toBe("Sans titre");
  });
});
