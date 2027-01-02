// Esportazione completa in un formato aperto (JSON): i dati sono dell'utente e si possono sempre portare altrove.
import { t } from "../i18n";
import { getDb } from "./db";
import { today } from "./format";
import { saveTextFile } from "./native";

export const TABELLE = ["settings", "parties", "items", "documents", "document_lines", "stock_moves", "payments", "fatture_acquisto", "articoli_fornitore"] as const;

export async function collectAll(): Promise<Record<string, unknown[]>> {
  const db = await getDb();
  const out: Record<string, unknown[]> = {};
  for (const tab of TABELLE) out[tab] = await db.select(`SELECT * FROM ${tab}`);
  return out;
}

export const exportAll = async () =>
  saveTextFile(`gestionale-${today()}.json`, JSON.stringify(await collectAll(), null, 2), { name: t("dati_json"), extensions: ["json"] });
