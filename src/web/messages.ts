// Tous les textes affichés par la page. Modèles à variables, jamais de concaténation ailleurs.
import type { ErrorCode } from "../contract/http-api.ts";

export type SaveError = ErrorCode | "network";

export const messages = {
  notebook: "Carnet",
  pathSeparator: " › ",
  loading: "Chargement du carnet…",
  empty: "Votre carnet est vide. Écrivez votre première note à droite, puis enregistrez-la.",
  loadFailed: "Le carnet n'a pas pu être lu.",
  retryLoad: "Réessayer de lire le carnet",
  unreadable: "illisible",
  fresh: "nouvelle",
  treeLabel: "Dossiers et notes du carnet",
  folderRow: (name: string) => `Dossier ${name}`,
  noteRow: (title: string) => `Note ${title}`,
  unreadableNoteRow: (fileName: string) => `Note illisible ${fileName}`,
  unreadableFolderRow: (name: string) => `Dossier illisible ${name}`,
  newNoteTitle: "Nouvelle note",
  newNoteIn: (folder: string) => `Nouvelle note dans : ${folder}`,
  textLabel: "Texte de la note",
  help: "La première ligne devient le titre de la note.",
  save: "Enregistrer la note",
  saving: "Enregistrement…",
  newNote: "Nouvelle note",
  shortcut: (mac: boolean) => (mac ? "Cmd + Entrée" : "Ctrl + Entrée"),
  saveTooltip: (shortcut: string) => `Enregistrer la note (${shortcut})`,
  savingIn: (folder: string) => `Enregistrement dans ${folder}…`,
  saved: (title: string, folder: string, fileName: string) => `Note « ${title} » enregistrée dans ${folder} sous le nom de fichier ${fileName}.`,
  errorPrefix: "Erreur",
  successPrefix: "Succès",
  infoPrefix: "Information",
} as const;

const SAVE_FAILED = "La note n'a pas pu être enregistrée";

export function saveErrorMessage(error: SaveError): string {
  switch (error) {
    case "folder-missing":
      return "Ce dossier n'existe plus. Choisissez un autre dossier dans le carnet.";
    case "too-large":
      return "La note est trop longue";
    case "empty-note":
      return "La note est vide";
    default:
      return SAVE_FAILED;
  }
}
