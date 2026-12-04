import { describe, expect, it } from "vitest";
import { chooseFileName } from "../../src/domain/choose-file-name.ts";

describe("chooseFileName", () => {
  // @spec notes.eviter-doublon.autre-dossier
  it("garde le nom voulu quand rien n'est pris", () => {
    expect(chooseFileName("Courses.md", [])).toBe("Courses.md");
    expect(chooseFileName("Courses.md", ["Autre.md"])).toBe("Courses.md");
  });

  // @spec notes.eviter-doublon.meme-titre
  it("ajoute le suffixe 2 quand le nom est pris", () => {
    expect(chooseFileName("Courses.md", ["Courses.md"])).toBe("Courses 2.md");
  });

  // @spec notes.eviter-doublon.casse
  it("ignore la casse", () => {
    expect(chooseFileName("Courses.md", ["courses.md"])).toBe("Courses 2.md");
  });

  // @spec notes.eviter-doublon.forme-unicode
  it("ignore la forme Unicode", () => {
    expect(chooseFileName("Café.md", ["Café.md"])).toBe("Café 2.md");
  });

  // @spec notes.eviter-doublon.suffixe-deja-pris
  it("saute les suffixes déjà pris", () => {
    expect(chooseFileName("Courses.md", ["Courses.md", "Courses 2.md"])).toBe("Courses 3.md");
    expect(chooseFileName("Courses.md", ["Courses 2.md", "Courses.md", "COURSES 3.MD"])).toBe("Courses 4.md");
  });

  // @spec notes.eviter-doublon.dossier-de-meme-nom
  // @spec notes.eviter-doublon.equivalents-existants
  // @rule dossier.noms-uniques
  it("traite tous les noms pris de la même façon, dossier ou fichier, équivalents entre eux compris", () => {
    expect(chooseFileName("Courses.md", ["Courses.md"])).toBe("Courses 2.md");
    expect(chooseFileName("Café.md", ["Café.md", "Café.md"])).toBe("Café 2.md");
  });
});
