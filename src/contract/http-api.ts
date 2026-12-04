// Types seuls des échanges entre la page et le serveur : aucun code exécuté, aucun import.
// Source unique, importée avec `import type` par le serveur et par la page.

export type ErrorCode =
  | "invalid-request"
  | "outside-notebook"
  | "empty-note"
  | "forbidden"
  | "folder-missing"
  | "too-large"
  | "unsupported-media-type"
  | "write-failed"
  | "read-failed";

export interface ErrorBody {
  error: ErrorCode;
}

export type NoteView = { kind: "note"; fileName: string; title: string } | { kind: "unreadable"; fileName: string };

export interface FolderView {
  /** Chemin relatif au carnet, séparé par `/`, tel que lu sur le disque ; `""` pour la racine. */
  path: string;
  name: string;
  /** Présent (et vrai) seulement quand le dossier n'a pas pu être lu. */
  unreadable?: true;
  folders: FolderView[];
  notes: NoteView[];
}

/** `GET /api/notebook` : 200. Aucun ordre garanti ; le tri est fait par la page. Échec : 500 `read-failed`. */
export interface NotebookResponse {
  root: FolderView;
}

/** `POST /api/notes` : demande. `folder` : `""` pour la racine. */
export interface CreateNoteRequest {
  folder: string;
  text: string;
}

/** `POST /api/notes` : 201. Le nom de fichier est celui réellement créé sur le disque. */
export interface CreateNoteResponse {
  note: { folder: string; fileName: string; title: string };
}
