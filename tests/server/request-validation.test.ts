import { describe, expect, it } from "vitest";
import { parseCreateNoteRequest } from "../../src/server/request-validation.ts";

describe("parseCreateNoteRequest", () => {
  it("accepte un objet avec un dossier et un texte, et ignore les champs en trop", () => {
    expect(parseCreateNoteRequest({ folder: "A", text: "t", extra: 1 })).toEqual({ folder: "A", text: "t" });
  });

  it("refuse tout ce qui n'est pas un objet : absence de valeur, null, nombre, texte, tableau", () => {
    for (const raw of [undefined, null, 7, "texte", true, [], [{ folder: "", text: "" }]]) {
      expect([raw, parseCreateNoteRequest(raw)]).toEqual([raw, undefined]);
    }
  });

  it("refuse un objet dont le dossier ou le texte manque ou n'est pas une chaîne", () => {
    for (const raw of [{}, { folder: "" }, { text: "" }, { folder: 1, text: "" }, { folder: "", text: null }]) {
      expect([raw, parseCreateNoteRequest(raw)]).toEqual([raw, undefined]);
    }
  });
});
