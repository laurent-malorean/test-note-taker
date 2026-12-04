import { describe, expect, it } from "vitest";
import { fileNameFromTitle, isNoteFileName, sameFileName, withSuffix } from "../../src/domain/file-name.ts";
import { titleOf } from "../../src/domain/title.ts";

const nameOf = (text: string) => fileNameFromTitle(titleOf(text));

describe("fileNameFromTitle", () => {
  // @spec notes.nommer-fichier.titre-simple
  it("ajoute l'extension .md au titre", () => {
    expect(fileNameFromTitle("Réunion du lundi")).toBe("Réunion du lundi.md");
  });

  // @spec notes.nommer-fichier.caracteres-interdits
  it("remplace les caractères interdits par un tiret", () => {
    expect(fileNameFromTitle("Budget 2027/2028 : version 2")).toBe("Budget 2027-2028 - version 2.md");
  });

  // @spec notes.nommer-fichier.tous-caracteres-interdits
  it("remplace chacun des neuf caractères interdits", () => {
    expect(fileNameFromTitle('a/b\\c:d*e?f"g<h>i|j')).toBe("a-b-c-d-e-f-g-h-i-j.md");
  });

  it("remplace les caractères de contrôle", () => {
    expect(fileNameFromTitle("a\u0001b\u007fc\u0000d")).toBe("a-b-c-d.md");
  });

  // @spec notes.nommer-fichier.titre-vide
  it("donne Sans titre.md pour une première ligne vide ou d'espaces", () => {
    expect(nameOf("")).toBe("Sans titre.md");
    expect(nameOf("   \nCourses")).toBe("Sans titre.md");
  });

  // @spec notes.nommer-fichier.marques-markdown
  it("retire les marques Markdown du titre", () => {
    expect(nameOf("# Courses")).toBe("Courses.md");
    expect(nameOf("- Liste")).toBe("Liste.md");
    expect(nameOf("> Citation")).toBe("Citation.md");
  });

  // @spec notes.nommer-fichier.espaces-en-trop
  it("retire les espaces au bord et répétées", () => {
    expect(nameOf("  Courses  du  lundi  ")).toBe("Courses du lundi.md");
    expect(fileNameFromTitle("a\t\tb")).toBe("a b.md");
  });

  // @spec notes.nommer-fichier.titre-long
  it("coupe à 100 caractères", () => {
    const title = "x".repeat(300);
    expect(fileNameFromTitle(title)).toBe(`${"x".repeat(100)}.md`);
  });

  it("garde exactement 100 caractères et retire l'espace laissée au bout par la coupe", () => {
    expect(fileNameFromTitle("y".repeat(100))).toBe(`${"y".repeat(100)}.md`);
    expect(fileNameFromTitle(`${"z".repeat(99)} suite`)).toBe(`${"z".repeat(99)}.md`);
  });

  it("coupe à la limite d'octets du disque, au caractère près", () => {
    const name = fileNameFromTitle(`${"é".repeat(96)}ab`);
    expect(name).toBe(`${"é".repeat(96)}a.md`);
    expect(new TextEncoder().encode(withSuffix(name, 101)).length).toBeLessThanOrEqual(200);
  });

  // @spec notes.nommer-fichier.titre-long-emoji
  it("ne coupe aucun emoji et reste sous 200 octets", () => {
    const name = fileNameFromTitle("🌞".repeat(150));
    const stem = name.slice(0, -3);
    expect(name.endsWith(".md")).toBe(true);
    expect(Array.from(stem).every((c) => c === "🌞")).toBe(true);
    expect(Array.from(stem).length).toBeGreaterThan(0);
    expect(Array.from(stem).length).toBeLessThanOrEqual(100);
    expect(new TextEncoder().encode(withSuffix(name, 100)).length).toBeLessThanOrEqual(200);
  });

  it("garde ensemble un emoji composé de plusieurs caractères", () => {
    const family = "👨‍👩‍👧";
    const stem = fileNameFromTitle(family.repeat(50)).slice(0, -3);
    expect(stem.length % family.length).toBe(0);
    expect(stem.length).toBeGreaterThan(0);
  });

  // @spec notes.nommer-fichier.titre-unicode
  it("écrit le nom en forme composée (NFC)", () => {
    const decomposed = "Café ☕";
    const name = fileNameFromTitle(decomposed);
    expect(name).toBe("Café ☕.md");
    expect(name).toBe(name.normalize("NFC"));
    expect(name.includes("́")).toBe(false);
  });

  // @spec notes.nommer-fichier.que-des-caracteres-interdits
  it("donne Sans titre.md quand il ne reste que des caractères interdits", () => {
    expect(fileNameFromTitle("///")).toBe("Sans titre.md");
    expect(fileNameFromTitle(' / \\ : ')).toBe("Sans titre.md");
  });

  // @spec notes.nommer-fichier.titre-en-points
  it("donne Sans titre.md pour des points seuls", () => {
    expect(fileNameFromTitle("..")).toBe("Sans titre.md");
    expect(fileNameFromTitle(".")).toBe("Sans titre.md");
    expect(fileNameFromTitle(". . ")).toBe("Sans titre.md");
  });

  // @spec notes.nommer-fichier.titre-point-initial
  it("ne retire que les points de tête, pas ceux du milieu", () => {
    expect(fileNameFromTitle("Version 1.2")).toBe("Version 1.2.md");
    expect(fileNameFromTitle(" .config")).toBe("config.md");
    expect(fileNameFromTitle(". a")).toBe("a.md");
  });

  it("retire les points de tête pour ne pas cacher le fichier", () => {
    expect(fileNameFromTitle(".config")).toBe("config.md");
    expect(fileNameFromTitle("..a")).toBe("a.md");
    expect(isNoteFileName(fileNameFromTitle(".config"))).toBe(true);
  });

  // @rule note.nom-depuis-titre
  it("ne dépend que du titre : même titre, même nom", () => {
    expect(nameOf("Courses\nPain")).toBe(nameOf("Courses\nLait"));
  });
});

describe("withSuffix", () => {
  it("ajoute le numéro avant l'extension", () => {
    expect(withSuffix("Courses.md", 2)).toBe("Courses 2.md");
    expect(withSuffix("Courses 2.md", 3)).toBe("Courses 2 3.md");
  });
});

describe("sameFileName", () => {
  // @rule dossier.noms-uniques
  it("ignore la casse et la forme Unicode", () => {
    expect(sameFileName("Courses.md", "courses.md")).toBe(true);
    expect(sameFileName("Café.md", "Café.md")).toBe(true);
    expect(sameFileName("CAFÉ.MD", "café.md")).toBe(true);
    expect(sameFileName("Courses.md", "Courses 2.md")).toBe(false);
    expect(sameFileName("straße.md", "strasse.md")).toBe(false);
  });
});

describe("isNoteFileName", () => {
  // @rule note.fichier-markdown
  it("reconnaît .md sans tenir compte de la casse, ignore le reste et les noms cachés", () => {
    expect(isNoteFileName("Courses.md")).toBe(true);
    expect(isNoteFileName("LISTE.MD")).toBe(true);
    expect(isNoteFileName("Idées.Md")).toBe(true);
    expect(isNoteFileName("liste.txt")).toBe(false);
    expect(isNoteFileName("photo.png")).toBe(false);
    expect(isNoteFileName("md")).toBe(false);
    expect(isNoteFileName("notes.md.txt")).toBe(false);
    expect(isNoteFileName(".brouillon.md")).toBe(false);
    expect(isNoteFileName(".md")).toBe(false);
  });
});
