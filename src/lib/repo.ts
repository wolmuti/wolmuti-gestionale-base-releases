import { getDb } from "./db";
import { TIPI_DOCUMENTO, type TipoDocumento } from "./codes";
import { t, tDoc } from "../i18n";
import { addDays, round2, today } from "./format";
import { computeTotals } from "./totals";
import {
  EMPTY_COMPANY, type Company, type Doc, type DocLine, type Item, type Party, type Payment, type StockMove,
} from "./types";

// ---------- Impostazioni ----------
export async function getCompany(): Promise<Company> {
  const db = await getDb();
  const rows = await db.select<{ value: string }>("SELECT value FROM settings WHERE key = 'company'");
  return rows.length ? { ...EMPTY_COMPANY, ...JSON.parse(rows[0].value) } : { ...EMPTY_COMPANY };
}

export async function saveCompany(c: Company) {
  const db = await getDb();
  await db.execute(
    "INSERT INTO settings (key, value) VALUES ('company', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [JSON.stringify(c)],
  );
}

/** Restituisce e incrementa il progressivo di invio SDI (usato nel nome file XML). */
export async function nextProgressivoInvio(): Promise<number> {
  const c = await getCompany();
  c.progressivo_invio = (c.progressivo_invio || 0) + 1;
  await saveCompany(c);
  return c.progressivo_invio;
}

// ---------- Anagrafiche ----------
const PARTY_FIELDS = [
  "tipo", "denominazione", "nome", "cognome", "piva", "cf", "indirizzo", "cap", "comune", "provincia", "nazione",
  "codice_destinatario", "pec", "email", "telefono", "iban", "modalita_pagamento", "giorni_pagamento", "note",
] as const;

export async function listParties(tipo?: "cliente" | "fornitore", search = ""): Promise<Party[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: unknown[] = [];
  if (tipo) {
    where.push("(tipo = ? OR tipo = 'entrambi')");
    params.push(tipo);
  }
  if (search) {
    where.push("(denominazione LIKE ? OR nome LIKE ? OR cognome LIKE ? OR piva LIKE ? OR cf LIKE ? OR comune LIKE ?)");
    params.push(...Array(6).fill(`%${search}%`));
  }
  return db.select<Party>(
    `SELECT * FROM parties ${where.length ? "WHERE " + where.join(" AND ") : ""}
     ORDER BY COALESCE(NULLIF(denominazione,''), cognome || ' ' || nome) COLLATE NOCASE`,
    params,
  );
}

export async function getParty(id: number): Promise<Party | undefined> {
  const db = await getDb();
  return (await db.select<Party>("SELECT * FROM parties WHERE id = ?", [id]))[0];
}

export async function saveParty(p: Party): Promise<number> {
  const db = await getDb();
  const values = PARTY_FIELDS.map((f) => p[f]);
  if (p.id) {
    await db.execute(`UPDATE parties SET ${PARTY_FIELDS.map((f) => `${f} = ?`).join(", ")} WHERE id = ?`, [...values, p.id]);
    return p.id;
  }
  const r = await db.execute(
    `INSERT INTO parties (${PARTY_FIELDS.join(", ")}) VALUES (${PARTY_FIELDS.map(() => "?").join(", ")})`,
    values,
  );
  return r.lastInsertId;
}

export async function deleteParty(id: number) {
  const db = await getDb();
  const [{ n }] = await db.select<{ n: number }>("SELECT COUNT(*) AS n FROM documents WHERE party_id = ?", [id]);
  if (n > 0) throw new Error(t("Impossibile eliminare: ci sono documenti collegati a questa anagrafica.", "Cannot delete: there are documents linked to this contact."));
  await db.execute("DELETE FROM parties WHERE id = ?", [id]);
}

// ---------- Articoli e magazzino ----------
const ITEM_FIELDS = [
  "codice", "descrizione", "um", "prezzo", "costo", "aliquota_iva", "natura", "gestione_magazzino", "scorta_minima",
  "fornitore_id", "note",
] as const;

export async function listItems(search = ""): Promise<Item[]> {
  const db = await getDb();
  return db.select<Item>(
    `SELECT i.*, COALESCE((SELECT SUM(quantita) FROM stock_moves m WHERE m.item_id = i.id), 0) AS giacenza
     FROM items i WHERE i.codice LIKE ? OR i.descrizione LIKE ? ORDER BY i.codice COLLATE NOCASE`,
    [`%${search}%`, `%${search}%`],
  );
}

export async function saveItem(i: Item): Promise<number> {
  const db = await getDb();
  const values = ITEM_FIELDS.map((f) => i[f]);
  if (i.id) {
    await db.execute(`UPDATE items SET ${ITEM_FIELDS.map((f) => `${f} = ?`).join(", ")} WHERE id = ?`, [...values, i.id]);
    return i.id;
  }
  const r = await db.execute(
    `INSERT INTO items (${ITEM_FIELDS.join(", ")}) VALUES (${ITEM_FIELDS.map(() => "?").join(", ")})`,
    values,
  );
  return r.lastInsertId;
}

export async function deleteItem(id: number) {
  const db = await getDb();
  await db.execute("DELETE FROM items WHERE id = ?", [id]);
}

export async function addStockMove(m: StockMove) {
  const db = await getDb();
  await db.execute(
    "INSERT INTO stock_moves (item_id, data, quantita, causale, document_id, note) VALUES (?, ?, ?, ?, ?, ?)",
    [m.item_id, m.data, m.quantita, m.causale, m.document_id, m.note],
  );
}

export async function listStockMoves(itemId?: number, limit = 200): Promise<StockMove[]> {
  const db = await getDb();
  return db.select<StockMove>(
    `SELECT m.*, i.codice AS item_codice, i.descrizione AS item_descrizione FROM stock_moves m
     JOIN items i ON i.id = m.item_id ${itemId ? "WHERE m.item_id = ?" : ""}
     ORDER BY m.data DESC, m.id DESC LIMIT ${limit}`,
    itemId ? [itemId] : [],
  );
}

export async function deleteStockMove(id: number) {
  const db = await getDb();
  await db.execute("DELETE FROM stock_moves WHERE id = ? AND document_id IS NULL", [id]);
}

// ---------- Documenti ----------
/** Fatture e note di credito condividono la stessa numerazione (registro IVA vendite). */
const numberingGroup = (tipo: TipoDocumento) => (tipo === "fattura" || tipo === "nota_credito" ? ["fattura", "nota_credito"] : [tipo]);

export async function nextNumero(tipo: TipoDocumento, anno: number): Promise<number> {
  const db = await getDb();
  const tipi = numberingGroup(tipo);
  const [r] = await db.select<{ n: number | null }>(
    `SELECT MAX(numero) AS n FROM documents WHERE anno = ? AND tipo IN (${tipi.map(() => "?").join(",")})`,
    [anno, ...tipi],
  );
  return (r?.n ?? 0) + 1;
}

export async function listDocuments(tipo: TipoDocumento, anno?: number, search = ""): Promise<Doc[]> {
  const db = await getDb();
  const params: unknown[] = [tipo];
  let where = "d.tipo = ?";
  if (anno) {
    where += " AND d.anno = ?";
    params.push(anno);
  }
  if (search) {
    where += " AND (p.denominazione LIKE ? OR p.nome LIKE ? OR p.cognome LIKE ? OR CAST(d.numero AS TEXT) = ?)";
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, search);
  }
  return db.select<Doc>(
    `SELECT d.*, COALESCE(NULLIF(p.denominazione,''), p.nome || ' ' || p.cognome) AS party_nome
     FROM documents d JOIN parties p ON p.id = d.party_id WHERE ${where}
     ORDER BY d.anno DESC, d.numero DESC`,
    params,
  );
}

export async function getDocument(id: number): Promise<Doc | undefined> {
  const db = await getDb();
  const [d] = await db.select<Doc>(
    `SELECT d.*, COALESCE(NULLIF(p.denominazione,''), p.nome || ' ' || p.cognome) AS party_nome
     FROM documents d JOIN parties p ON p.id = d.party_id WHERE d.id = ?`,
    [id],
  );
  if (!d) return undefined;
  d.lines = await db.select<DocLine>("SELECT * FROM document_lines WHERE document_id = ? ORDER BY riga", [id]);
  return d;
}

export function newDocument(tipo: TipoDocumento, party: Party | null): Doc {
  const data = today();
  return {
    tipo, numero: 0, anno: Number(data.slice(0, 4)), data, party_id: party?.id ?? 0, stato: "bozza", origine_id: null,
    causale: "", note: "", modalita_pagamento: party?.modalita_pagamento ?? "MP05",
    scadenza: party ? addDays(data, party.giorni_pagamento) : data, bollo_virtuale: 0, fattura_collegata: "",
    trasporto_causale: tipo === "ddt" ? tDoc("Vendita", "Sale") : "", trasporto_colli: 0, trasporto_aspetto: "",
    trasporto_porto: "", imponibile: 0, iva: 0, totale: 0, sdi_stato: "", sdi_file: "", lines: [],
  };
}

const DOC_FIELDS = [
  "tipo", "numero", "anno", "data", "party_id", "stato", "origine_id", "causale", "note", "modalita_pagamento",
  "scadenza", "bollo_virtuale", "fattura_collegata", "trasporto_causale", "trasporto_colli", "trasporto_aspetto",
  "trasporto_porto", "imponibile", "iva", "totale", "sdi_stato", "sdi_file",
] as const;

/** Un documento muove il magazzino se è un DDT, o una fattura/nota non generata da un DDT. */
async function movesStock(d: Doc): Promise<boolean> {
  if (d.tipo === "preventivo") return false;
  if (d.tipo === "ddt") return true;
  if (!d.origine_id) return true;
  const db = await getDb();
  const [o] = await db.select<{ tipo: string }>("SELECT tipo FROM documents WHERE id = ?", [d.origine_id]);
  return o?.tipo !== "ddt";
}

export async function saveDocument(d: Doc): Promise<number> {
  const db = await getDb();
  if (!d.party_id) throw new Error(t("Seleziona un cliente.", "Select a customer."));
  if (!d.lines.length) throw new Error(t("Inserisci almeno una riga.", "Add at least one line."));
  d.anno = Number(d.data.slice(0, 4));
  const tot = computeTotals(d.lines);
  d.imponibile = tot.imponibile;
  d.iva = tot.iva;
  d.totale = tot.totale;
  if (!d.numero) d.numero = await nextNumero(d.tipo, d.anno);
  // Un documento salvato non è più una bozza (i preventivi restano "aperti").
  if (d.stato === "bozza" && (d.tipo === "fattura" || d.tipo === "nota_credito")) d.stato = "emessa";
  if (d.stato === "bozza" && d.tipo === "ddt") d.stato = "emesso";
  const tipi = numberingGroup(d.tipo);
  const dup = await db.select<{ id: number }>(
    `SELECT id FROM documents WHERE anno = ? AND numero = ? AND tipo IN (${tipi.map(() => "?").join(",")}) AND id <> ?`,
    [d.anno, d.numero, ...tipi, d.id ?? 0],
  );
  if (dup.length) throw new Error(t("Il numero {numero}/{anno} è già usato.", "Number {numero}/{anno} is already used.", { numero: d.numero, anno: d.anno }));

  const values = DOC_FIELDS.map((f) => d[f]);
  let id = d.id;
  if (id) {
    await db.execute(`UPDATE documents SET ${DOC_FIELDS.map((f) => `${f} = ?`).join(", ")} WHERE id = ?`, [...values, id]);
    await db.execute("DELETE FROM document_lines WHERE document_id = ?", [id]);
    await db.execute("DELETE FROM stock_moves WHERE document_id = ?", [id]);
  } else {
    id = (
      await db.execute(`INSERT INTO documents (${DOC_FIELDS.join(", ")}) VALUES (${DOC_FIELDS.map(() => "?").join(", ")})`, values)
    ).lastInsertId;
    d.id = id;
  }

  let riga = 1;
  for (const l of d.lines) {
    await db.execute(
      `INSERT INTO document_lines (document_id, riga, item_id, codice, descrizione, quantita, um, prezzo, sconto, aliquota_iva, natura)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, riga++, l.item_id, l.codice, l.descrizione, l.quantita, l.um, l.prezzo, l.sconto, l.aliquota_iva, l.aliquota_iva === 0 ? l.natura : ""],
    );
  }

  if (await movesStock(d)) {
    const sign = d.tipo === "nota_credito" ? 1 : -1;
    const label = `${TIPI_DOCUMENTO[d.tipo].label} ${d.numero}/${d.anno}`;
    for (const l of d.lines) {
      if (!l.item_id) continue;
      const [it] = await db.select<{ gestione_magazzino: number }>("SELECT gestione_magazzino FROM items WHERE id = ?", [l.item_id]);
      if (!it?.gestione_magazzino) continue;
      await addStockMove({ item_id: l.item_id, data: d.data, quantita: sign * l.quantita, causale: label, document_id: id, note: "" });
    }
  }

  // Scadenzario: una rata per fattura, mantenendo lo stato "pagato" se già registrato.
  if (d.tipo === "fattura") {
    const old = await db.select<{ pagato: number; data_pagamento: string }>("SELECT pagato, data_pagamento FROM payments WHERE document_id = ?", [id]);
    await db.execute("DELETE FROM payments WHERE document_id = ?", [id]);
    await db.execute(
      `INSERT INTO payments (tipo, party_id, document_id, descrizione, scadenza, importo, pagato, data_pagamento)
       VALUES ('incasso', ?, ?, ?, ?, ?, ?, ?)`,
      [d.party_id, id, `Fattura ${d.numero}/${d.anno}`, d.scadenza || d.data, d.totale, old[0]?.pagato ?? 0, old[0]?.data_pagamento ?? ""],
    );
  }
  return id;
}

export async function deleteDocument(id: number) {
  const db = await getDb();
  const d = await getDocument(id);
  if (!d) return;
  if (d.sdi_stato === "inviata" || d.sdi_stato === "consegnata")
    throw new Error(t("Una fattura già inviata allo SDI non può essere eliminata: emetti una nota di credito.", "An invoice already sent to SDI cannot be deleted: issue a credit note instead."));
  await db.execute("DELETE FROM stock_moves WHERE document_id = ?", [id]);
  await db.execute("DELETE FROM payments WHERE document_id = ?", [id]);
  await db.execute("DELETE FROM document_lines WHERE document_id = ?", [id]);
  await db.execute("UPDATE documents SET origine_id = NULL WHERE origine_id = ?", [id]);
  await db.execute("DELETE FROM documents WHERE id = ?", [id]);
}

/** Crea un nuovo documento (es. preventivo → DDT → fattura) copiando cliente e righe. */
export async function convertDocument(id: number, tipo: TipoDocumento): Promise<number> {
  const src = await getDocument(id);
  if (!src) throw new Error(t("Documento non trovato", "Document not found"));
  const party = (await getParty(src.party_id)) ?? null;
  const d = newDocument(tipo, party);
  d.origine_id = src.id!;
  d.lines = src.lines.map(({ id: _id, riga: _r, ...l }) => l);
  d.causale = src.causale;
  if (tipo === "nota_credito") d.fattura_collegata = `${src.numero}/${src.anno}|${src.data}`;
  const newId = await saveDocument(d);
  const db = await getDb();
  await db.execute("UPDATE documents SET stato = ? WHERE id = ?", [tipo === "nota_credito" ? src.stato : "evaso", id]);
  return newId;
}

export async function setSdiStato(id: number, sdi_stato: string, sdi_file?: string) {
  const db = await getDb();
  await db.execute("UPDATE documents SET sdi_stato = ?, sdi_file = COALESCE(?, sdi_file) WHERE id = ?", [sdi_stato, sdi_file ?? null, id]);
}

// ---------- Scadenzario ----------
export async function listPayments(filter: "aperti" | "tutti" = "aperti"): Promise<Payment[]> {
  const db = await getDb();
  return db.select<Payment>(
    `SELECT pm.*, COALESCE(NULLIF(p.denominazione,''), p.nome || ' ' || p.cognome) AS party_nome
     FROM payments pm LEFT JOIN parties p ON p.id = pm.party_id
     ${filter === "aperti" ? "WHERE pm.pagato = 0" : ""} ORDER BY pm.scadenza`,
  );
}

export async function savePayment(p: Payment) {
  const db = await getDb();
  const vals = [p.tipo, p.party_id, p.document_id, p.descrizione, p.scadenza, round2(p.importo), p.pagato, p.data_pagamento];
  if (p.id)
    await db.execute(
      "UPDATE payments SET tipo=?, party_id=?, document_id=?, descrizione=?, scadenza=?, importo=?, pagato=?, data_pagamento=? WHERE id=?",
      [...vals, p.id],
    );
  else
    await db.execute(
      "INSERT INTO payments (tipo, party_id, document_id, descrizione, scadenza, importo, pagato, data_pagamento) VALUES (?,?,?,?,?,?,?,?)",
      vals,
    );
}

export async function markPaid(id: number, paid: boolean) {
  const db = await getDb();
  await db.execute("UPDATE payments SET pagato = ?, data_pagamento = ? WHERE id = ?", [paid ? 1 : 0, paid ? today() : "", id]);
  // Aggiorna lo stato della fattura collegata: "pagata" quando tutte le sue scadenze sono saldate.
  const [p] = await db.select<{ document_id: number | null }>("SELECT document_id FROM payments WHERE id = ?", [id]);
  if (p?.document_id) {
    const [r] = await db.select<{ aperte: number }>("SELECT COUNT(*) AS aperte FROM payments WHERE document_id = ? AND pagato = 0", [p.document_id]);
    await db.execute("UPDATE documents SET stato = ? WHERE id = ? AND tipo = 'fattura'", [r.aperte ? "emessa" : "pagata", p.document_id]);
  }
}

export async function deletePayment(id: number) {
  const db = await getDb();
  await db.execute("DELETE FROM payments WHERE id = ? AND document_id IS NULL", [id]);
}

// ---------- Dashboard ----------
export interface DashboardStats {
  fatturatoAnno: number;
  fatturatoMese: number;
  daIncassare: number;
  scaduti: number;
  daPagare: number;
  sottoscorta: Item[];
  mesi: { mese: string; totale: number }[];
  preventiviAperti: number;
}

export async function dashboardStats(anno = new Date().getFullYear()): Promise<DashboardStats> {
  const db = await getDb();
  const oggi = today();
  const one = async (sql: string, p: unknown[] = []) => Number((await db.select<{ v: number }>(sql, p))[0]?.v ?? 0);
  const signed = "CASE tipo WHEN 'nota_credito' THEN -imponibile ELSE imponibile END";
  const mesi = await db.select<{ mese: string; totale: number }>(
    `SELECT substr(data, 6, 2) AS mese, SUM(${signed}) AS totale FROM documents
     WHERE tipo IN ('fattura','nota_credito') AND anno = ? GROUP BY mese ORDER BY mese`,
    [anno],
  );
  const items = await listItems();
  return {
    fatturatoAnno: await one(`SELECT SUM(${signed}) AS v FROM documents WHERE tipo IN ('fattura','nota_credito') AND anno = ?`, [anno]),
    fatturatoMese: await one(`SELECT SUM(${signed}) AS v FROM documents WHERE tipo IN ('fattura','nota_credito') AND substr(data,1,7) = ?`, [oggi.slice(0, 7)]),
    daIncassare: await one("SELECT SUM(importo) AS v FROM payments WHERE tipo='incasso' AND pagato=0"),
    scaduti: await one("SELECT SUM(importo) AS v FROM payments WHERE tipo='incasso' AND pagato=0 AND scadenza < ?", [oggi]),
    daPagare: await one("SELECT SUM(importo) AS v FROM payments WHERE tipo='pagamento' AND pagato=0"),
    preventiviAperti: await one("SELECT COUNT(*) AS v FROM documents WHERE tipo='preventivo' AND stato='bozza'"),
    sottoscorta: items.filter((i) => i.gestione_magazzino && (i.giacenza ?? 0) <= i.scorta_minima),
    mesi,
  };
}
