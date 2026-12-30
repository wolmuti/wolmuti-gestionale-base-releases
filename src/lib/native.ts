import { t } from "../i18n";
// Funzioni che usano il sistema operativo tramite Tauri (file, stampa, backup).
import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";

export async function saveTextFile(defaultName: string, contents: string, ext: { name: string; extensions: string[] }) {
  const path = await save({ defaultPath: defaultName, filters: [ext] });
  if (!path) return null;
  await invoke("write_text_file", { path, contents });
  return path;
}

export async function pickImageDataUrl(): Promise<string | null> {
  const path = await open({ multiple: false, filters: [{ name: t("Immagini", "Images"), extensions: ["png", "jpg", "jpeg", "svg", "webp"] }] });
  if (!path || Array.isArray(path)) return null;
  const b64 = await invoke<string>("read_file_base64", { path });
  const ext = path.split(".").pop()!.toLowerCase();
  const mime = ext === "svg" ? "image/svg+xml" : ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  return `data:${mime};base64,${b64}`;
}

export async function printWindow() {
  try {
    await invoke("print_window");
  } catch {
    window.print();
  }
}

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");

export async function backupManual(): Promise<string | null> {
  const path = await save({ defaultPath: `gestionale-backup-${stamp()}.db`, filters: [{ name: t("Backup", "Backup"), extensions: ["db"] }] });
  if (!path) return null;
  await invoke("backup_to", { path });
  return path;
}

/** Backup automatico (uno al giorno, sul PC che contiene i dati); vengono conservati gli ultimi 15. */
export const autoBackup = () => invoke<string | null>("auto_backup");

export const openBackupDir = async () => {
  const dir = await invoke<string>("backup_dir");
  const { openPath } = await import("@tauri-apps/plugin-opener");
  await openPath(dir);
};

export async function restoreFromFile(): Promise<boolean> {
  const path = await open({ multiple: false, filters: [{ name: t("Backup", "Backup"), extensions: ["db"] }] });
  if (!path || Array.isArray(path)) return false;
  await invoke("restore_db", { source: path });
  return true;
}

/** Scelta di una cartella (per i dati del gestionale). */
export async function pickFolder(defaultPath?: string): Promise<string | null> {
  const path = await open({ directory: true, multiple: false, defaultPath });
  return !path || Array.isArray(path) ? null : path;
}

/** Sposta database e backup nella cartella indicata; il programma si riavvia. */
export const moveData = (target: string) => invoke<void>("move_data", { target });

export const isTauri = () => "__TAURI_INTERNALS__" in window;
