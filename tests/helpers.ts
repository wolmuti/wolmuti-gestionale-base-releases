import Database from "better-sqlite3";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setDb, type Db } from "../src/lib/db";
import { MIGRATION_FILES } from "./schema";

/** Database SQLite in memoria con lo stesso schema e la stessa interfaccia usati dall'app. */
export async function memoryDb(): Promise<Db> {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  for (const f of MIGRATION_FILES) sqlite.exec(readFileSync(join(__dirname, "../src-tauri/migrations", f), "utf8"));
  const db: Db = {
    select: async (sql, params = []) => sqlite.prepare(sql).all(...(params as never[])) as never,
    execute: async (sql, params = []) => {
      const r = sqlite.prepare(sql).run(...(params as never[]));
      return { lastInsertId: Number(r.lastInsertRowid), rowsAffected: r.changes };
    },
  };
  setDb(db);
  return db;
}
