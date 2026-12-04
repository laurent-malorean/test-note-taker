import { describe, expect, it } from "vitest";
import { parseFolderPath } from "../../src/domain/folder-path.ts";

const refused = { ok: false, error: "outside-notebook" };

describe("parseFolderPath", () => {
  it("accepte la racine et les chemins relatifs", () => {
    expect(parseFolderPath("")).toEqual({ ok: true, value: "" });
    expect(parseFolderPath("Travail")).toEqual({ ok: true, value: "Travail" });
    expect(parseFolderPath("Travail/Projets")).toEqual({ ok: true, value: "Travail/Projets" });
    expect(parseFolderPath("Été 🌞/a..b/c.d")).toEqual({ ok: true, value: "Été 🌞/a..b/c.d" });
    expect(parseFolderPath("Notes/Re: x")).toEqual({ ok: true, value: "Notes/Re: x" });
  });

  // @spec notes.refuser-hors-carnet.chemin-remontant
  // @rule carnet.confinement
  it("refuse un chemin qui remonte", () => {
    expect(parseFolderPath("../ailleurs")).toEqual(refused);
    expect(parseFolderPath("..")).toEqual(refused);
  });

  // @spec notes.refuser-hors-carnet.chemin-absolu
  it("refuse un chemin absolu ou une lettre de disque", () => {
    expect(parseFolderPath("/tmp")).toEqual(refused);
    expect(parseFolderPath("/")).toEqual(refused);
    expect(parseFolderPath("C:/Users")).toEqual(refused);
    expect(parseFolderPath("d:")).toEqual(refused);
    expect(parseFolderPath("C:\\Users")).toEqual(refused);
  });

  // @spec notes.refuser-hors-carnet.chemin-remontant-masque
  it("refuse un chemin qui remonte au milieu, ou un segment ambigu", () => {
    expect(parseFolderPath("Travail/../../ailleurs")).toEqual(refused);
    expect(parseFolderPath("Travail/..")).toEqual(refused);
    expect(parseFolderPath("Travail/./Projets")).toEqual(refused);
    expect(parseFolderPath("./Travail")).toEqual(refused);
    expect(parseFolderPath("Travail//Projets")).toEqual(refused);
    expect(parseFolderPath("Travail/")).toEqual(refused);
    expect(parseFolderPath("Travail\\..\\x")).toEqual(refused);
    expect(parseFolderPath("Tra\u0000vail")).toEqual(refused);
  });

  it("refuse un dossier caché, jamais parcouru ni affiché", () => {
    expect(parseFolderPath(".obsidian")).toEqual(refused);
    expect(parseFolderPath("Travail/.git")).toEqual(refused);
  });
});
