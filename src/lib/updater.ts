// Aggiornamento automatico: scarica da wolmuti.com il pacchetto firmato della nuova versione,
// lo installa e riavvia il programma. Funziona con l'installer Windows, l'app macOS e l'AppImage Linux;
// per i pacchetti .deb/.rpm si apre la pagina di download.
import { check } from "@tauri-apps/plugin-updater";
import { invoke } from "@tauri-apps/api/core";
import { relaunch } from "@tauri-apps/plugin-process";

export type UpdateProgress = (percent: number | null) => void;

/** true se l'aggiornamento è stato installato (il programma poi si riavvia), false se non ce ne sono. */
export async function installUpdate(onProgress?: UpdateProgress): Promise<boolean> {
  const update = await check();
  if (!update) return false;
  // Copia dei dati prima di cambiare versione: se qualcosa va storto si può tornare indietro.
  await invoke("backup_before_update");
  let total = 0;
  let done = 0;
  await update.downloadAndInstall((ev) => {
    if (ev.event === "Started") {
      total = ev.data.contentLength ?? 0;
      onProgress?.(total ? 0 : null);
    } else if (ev.event === "Progress") {
      done += ev.data.chunkLength;
      onProgress?.(total ? Math.min(100, Math.round((done / total) * 100)) : null);
    } else if (ev.event === "Finished") {
      onProgress?.(100);
    }
  });
  await relaunch();
  return true;
}
