// Entrée de la page dans le navigateur : trouve le point d'ancrage et démarre.
import { startPage } from "./app.ts";

const root = document.getElementById("app");
if (root === null) throw new Error("Point d'ancrage #app absent de la page");
startPage({ win: window, doc: document, root, fetch: (input, init) => fetch(input, init) });
