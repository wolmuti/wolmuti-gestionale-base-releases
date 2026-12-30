import { invoke } from "@tauri-apps/api/core";

export type Mode = "locale" | "server" | "client";

export interface User {
  id: number;
  username: string;
  nome: string;
  ruolo: "amministratore" | "operatore";
  attivo: boolean;
  ultimo_accesso: string;
}

export interface AppStatus {
  mode: Mode | null;
  server_url: string;
  port: number;
  needs_admin: boolean;
  user: User | null;
  lan_addresses: string[];
  server_error: string | null;
  version: string;
  /** Consenso alle statistiche anonime: null = non ancora chiesto. */
  telemetry: boolean | null;
  /** Licenza e condizioni beta accettate. */
  eula_accepted: boolean;
  /** Evento anonimo di installazione/aggiornamento attivo. */
  install_stats: boolean;
  os: "windows" | "macos" | "linux";
  support_email: string;
  log_path: string;
  /** Cartella del database e dei backup (vuota per le postazioni collegate a un server). */
  data_dir: string;
  default_data_dir: string;
}

export interface Feedback {
  tipo: "problema" | "feedback" | "idea";
  messaggio: string;
  email: string;
  nome: string;
  includi_log: boolean;
}

export interface UpdateInfo {
  versione: string;
  pagina: string;
  note: string;
}

export const appStatus = () => invoke<AppStatus>("app_status");
export const configure = (mode: Mode, serverUrl = "", port = 8765, dataDir = "") => invoke<void>("configure", { mode, serverUrl, port, dataDir: dataDir || null });
export const testServer = (url: string) => invoke<string>("test_server", { url });
export const createFirstAdmin = (username: string, nome: string, password: string) =>
  invoke<User>("create_first_admin", { username, nome, password });
export const login = (username: string, password: string) => invoke<User>("login", { username, password });
export const logout = () => invoke<void>("logout");
export const listUsers = () => invoke<User[]>("users_list");
export const saveUser = (user: Partial<User> & { password?: string }) => invoke<number>("user_save", { user });
export const deleteUser = (id: number) => invoke<void>("user_delete", { id });
export const changePassword = (oldPw: string, newPw: string) => invoke<void>("change_password", { old: oldPw, new: newPw });
export const setTelemetry = (enabled: boolean) => invoke<void>("set_telemetry", { enabled });
export const acceptEula = (telemetryDaily: boolean) => invoke<void>("accept_eula", { telemetryDaily });
export const setInstallStats = (enabled: boolean) => invoke<void>("set_install_stats", { enabled });
export const closeApp = async () => {
  const { exit } = await import("@tauri-apps/plugin-process");
  await exit(0);
};
export const setLanguage = (lang: string) => invoke<void>("set_language", { lang });
export const logWrite = (level: "error" | "warn" | "info", message: string) => invoke<void>("log_write", { level, message });
export const logRead = () => invoke<string>("log_read");
export const logDir = () => invoke<string>("log_dir");
export const feedbackSend = (feedback: Feedback) => invoke<void>("feedback_send", { feedback });
export const feedbackReport = (feedback: Feedback) => invoke<{ oggetto: string; testo: string }>("feedback_report", { feedback });
export const checkUpdate = () => invoke<UpdateInfo | null>("check_update");
