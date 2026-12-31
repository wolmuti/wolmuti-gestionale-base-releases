// Registro degli errori: gli errori dell'interfaccia finiscono nel log del programma,
// che l'utente può allegare a una segnalazione dalla sezione Assistenza.
import { locale } from "../i18n";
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

export interface RigaLog {
  quando: string;
  livello: string;
  testo: string;
}

/** Legge le righe del registro ("2026-12-30 10:00:00Z [INFO] testo") e porta l'ora in quella del computer. */
export function parseLog(log: string): RigaLog[] {
  return log.split("\n").flatMap((r) => {
    const m = r.match(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)Z \[(\w+)\] (.*)$/);
    return m ? [{ quando: new Date(`${m[1]}T${m[2]}Z`).toLocaleString(locale()), livello: m[3], testo: m[4] }] : [];
  });
}
