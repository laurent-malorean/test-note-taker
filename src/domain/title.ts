export type Title = string;

export const UNTITLED: Title = "Sans titre";

// Une marque Markdown de début de ligne : `#`, `-` ou `>` (répétés), suivis d'une espace ou de la fin de la ligne.
const LEADING_MARKS = /^(?:[#>-]+(?:[ \t]|$))+/;

/** Seul endroit qui dit ce qu'est un titre : règle `note.titre-premiere-ligne`. */
export function titleOf(text: string): Title {
  const newline = text.indexOf("\n");
  const line = newline === -1 ? text : text.slice(0, newline);
  // `trim` retire aussi le retour chariot final des fins de ligne Windows.
  const title = line.trim().replace(LEADING_MARKS, "").trim();
  return title === "" ? UNTITLED : title;
}
