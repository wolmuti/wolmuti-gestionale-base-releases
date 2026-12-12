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
}

export const appStatus = () => invoke<AppStatus>("app_status");
export const configure = (mode: Mode, serverUrl = "", port = 8765) => invoke<void>("configure", { mode, serverUrl, port });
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
