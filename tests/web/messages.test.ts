import { describe, expect, it } from "vitest";
import { messages, saveErrorMessage } from "../../src/web/messages.ts";

describe("messages", () => {
  // @spec notes.creer-note.dossier-disparu
  // @spec notes.creer-note.dossier-devenu-fichier
  it("dit « Ce dossier n'existe plus » quand le dossier a disparu", () => {
    expect(saveErrorMessage("folder-missing")).toBe("Ce dossier n'existe plus. Choisissez un autre dossier dans le carnet.");
    expect(saveErrorMessage("folder-missing").startsWith("Ce dossier n'existe plus")).toBe(true);
  });

  // @spec notes.ecrire-completement.panne
  it("dit « La note n'a pas pu être enregistrée » pour les échecs d'écriture, de réseau et les refus qui ne viennent pas de la saisie", () => {
    for (const code of ["write-failed", "network", "outside-notebook", "invalid-request", "forbidden", "unsupported-media-type", "read-failed"] as const) {
      expect(saveErrorMessage(code)).toBe("La note n'a pas pu être enregistrée");
    }
  });

  // @spec notes.creer-note.texte-vide
  // @spec notes.creer-note.texte-trop-long
  it("dit « La note est vide » et « La note est trop longue »", () => {
    expect(saveErrorMessage("empty-note")).toBe("La note est vide");
    expect(saveErrorMessage("too-large")).toBe("La note est trop longue");
  });

  it("remplit les modèles à variables", () => {
    expect(messages.saved("Réunion", "Travail", "Réunion 2.md")).toBe("Note « Réunion » enregistrée dans Travail sous le nom de fichier Réunion 2.md.");
    expect(messages.newNoteIn("Travail › Projets")).toBe("Nouvelle note dans : Travail › Projets");
    expect(messages.savingIn("Travail")).toBe("Enregistrement dans Travail…");
    expect(messages.folderRow("Travail")).toBe("Dossier Travail");
    expect(messages.noteRow("Courses")).toBe("Note Courses");
    expect(messages.unreadableNoteRow("ancien.md")).toBe("Note illisible ancien.md");
    expect(messages.unreadableFolderRow("Archives")).toBe("Dossier illisible Archives");
    expect(messages.shortcut(true)).toBe("Cmd + Entrée");
    expect(messages.shortcut(false)).toBe("Ctrl + Entrée");
    expect(messages.saveTooltip("Ctrl + Entrée")).toBe("Enregistrer la note (Ctrl + Entrée)");
    expect(messages.empty).toBe("Votre carnet est vide. Écrivez votre première note à droite, puis enregistrez-la.");
  });
});
