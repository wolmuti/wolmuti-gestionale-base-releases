// Registro degli errori: gli errori dell'interfaccia finiscono nel log del programma,
// che l'utente può allegare a una segnalazione dalla sezione Assistenza.
import { logWrite } from "./session";

const inTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
let last = "";

export function logError(context: string, err: unknown) {
  const msg = `${context}: ${String((err as Error)?.stack ?? (err as Error)?.message ?? err)}`;
  if (msg === last) return; // evita ripetizioni identiche consecutive
  last = msg;
  if (inTauri()) logWrite("error", msg).catch(() => {});
}

export function installGlobalLogging() {
  window.addEventListener("error", (e) => logError("Errore", e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => logError("Promessa non gestita", e.reason));
  const orig = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    orig(...args);
    logError("console", args.map((a) => (a instanceof Error ? a.stack ?? a.message : typeof a === "string" ? a : JSON.stringify(a))).join(" "));
  };
}
