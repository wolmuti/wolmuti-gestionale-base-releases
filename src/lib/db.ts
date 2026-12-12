// Accesso ai dati: le query passano dalla parte nativa, che le esegue sul database
// di questo PC oppure le inoltra al server (modalità client). Nei test si usa better-sqlite3.
export interface ExecResult {
  lastInsertId: number;
  rowsAffected: number;
}

export interface Db {
  select<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<ExecResult>;
}

let current: Db | null = null;

export function setDb(db: Db | null) {
  current = db;
}

export async function getDb(): Promise<Db> {
  if (current) return current;
  const { invoke } = await import("@tauri-apps/api/core");
  current = {
    select: (sql, params) => invoke("db_select", { sql, params: params ?? [] }),
    execute: (sql, params) => invoke<ExecResult>("db_execute", { sql, params: params ?? [] }),
  };
  return current;
}
