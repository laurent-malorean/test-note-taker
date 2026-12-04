import { describe, expect, it } from "vitest";
import { NOTE_MAX_BYTES, noteFileContent, validateNewNote } from "../../src/domain/note-policy.ts";

const bytes = (n: number) => "a".repeat(n);

describe("validateNewNote", () => {
  // @spec notes.creer-note.texte-vide
  // @rule note.texte-non-vide
  it("refuse un texte vide", () => {
    expect(validateNewNote("")).toEqual({ ok: false, error: "empty-note" });
  });

  // @spec notes.creer-note.texte-que-des-espaces
  it("refuse un texte d'espaces, de tabulations et de sauts de ligne", () => {
    expect(validateNewNote(" \t\n\r\n  ")).toEqual({ ok: false, error: "empty-note" });
  });

  it("accepte un texte avec un seul caractère visible", () => {
    expect(validateNewNote("  a\n")).toEqual({ ok: true, value: "  a\n" });
    expect(validateNewNote("\u00a0")).toEqual({ ok: true, value: "\u00a0" });
  });

  // @spec notes.creer-note.taille-maximale
  // @rule note.taille-maximale
  it("accepte exactement 10 Mio", () => {
    expect(NOTE_MAX_BYTES).toBe(10_485_760);
    expect(validateNewNote(bytes(10_485_760)).ok).toBe(true);
  });

  // @spec notes.creer-note.texte-trop-long
  it("refuse un octet de plus que 10 Mio", () => {
    expect(validateNewNote(bytes(10_485_761))).toEqual({ ok: false, error: "too-large" });
  });

  it("compte les octets UTF-8 et non les caractères", () => {
    expect(validateNewNote("é".repeat(5_242_880)).ok).toBe(true);
    expect(validateNewNote("é".repeat(5_242_881))).toEqual({ ok: false, error: "too-large" });
  });

  // @spec notes.creer-note.texte-tres-long
  it("accepte 5 Mo", () => {
    expect(validateNewNote(bytes(5_000_000)).ok).toBe(true);
  });

  it("refuse un texte Unicode mal formé, qui ne pourrait pas être écrit exactement", () => {
    expect(validateNewNote("a\ud800")).toEqual({ ok: false, error: "invalid-request" });
    expect(validateNewNote("\udc00a")).toEqual({ ok: false, error: "invalid-request" });
    expect(validateNewNote("🌞").ok).toBe(true);
  });
});

describe("noteFileContent", () => {
  // @spec notes.creer-note.texte-exact
  // @rule note.fichier-markdown
  it("encode en UTF-8 sans marque d'ordre des octets", () => {
    const text = "Été 🌞\t \n\nfin  ";
    const content = noteFileContent(text);
    expect(new TextDecoder().decode(content)).toBe(text);
    expect(Array.from(content.slice(0, 3))).not.toEqual([0xef, 0xbb, 0xbf]);
    expect(content.length).toBe(new TextEncoder().encode(text).length);
  });

  // @spec notes.creer-note.fins-de-ligne
  it("ne convertit aucune fin de ligne", () => {
    expect(Array.from(noteFileContent("a\r\nb\nc\r\n"))).toEqual([97, 13, 10, 98, 10, 99, 13, 10]);
  });
});
