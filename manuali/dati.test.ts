// Crea i database di esempio per le schermate di manuali e demo: azienda, clienti e importi inventati.
// Uso: npx vitest run --config manuali/vitest.config.ts
import { it } from "vitest";
import Database from "better-sqlite3";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { setDb } from "../src/lib/db";
import * as repo from "../src/lib/repo";
import { emptyItem, emptyParty, EMPTY_COMPANY } from "../src/lib/types";
import { MIGRATION_FILES } from "../tests/schema";

const OUT = "manuali/out";

function piva(base: string) { // 10 cifre -> 11 con cifra di controllo
  let s = 0;
  for (let i = 0; i < 10; i++) { let d = +base[i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } s += d; }
  return base + ((10 - (s % 10)) % 10);
}

function open(path: string) {
  rmSync(path, { force: true });
  const sq = new Database(path);
  sq.pragma("foreign_keys = ON");
  for (const f of MIGRATION_FILES) sq.exec(readFileSync(`src-tauri/migrations/${f}`, "utf8"));
  setDb({
    select: async (sql, p = []) => sq.prepare(sql).all(...(p as never[])),
    execute: async (sql, p = []) => { const r = sq.prepare(sql).run(...(p as never[])); return { lastInsertId: Number(r.lastInsertRowid), rowsAffected: r.changes }; },
  });
  return sq;
}

it("dati di esempio", async () => {
  mkdirSync(OUT, { recursive: true });
  open(`${OUT}/vuoto.db`).close();
  const sq = open(`${OUT}/demo.db`);
  sq.prepare("INSERT INTO utenti (username, nome, password_hash, ruolo) VALUES ('admin','Giulia Ferri','x','amministratore'),('luca','Luca Neri','x','operatore')").run();
  await repo.saveCompany({ ...EMPTY_COMPANY, denominazione: "Arredi Esempio Srl", piva: piva("0412345678"), cf: piva("0412345678"),
    indirizzo: "Via dei Mestieri 12", cap: "40100", comune: "Bologna", provincia: "BO", rea_ufficio: "BO", rea_numero: "123456",
    telefono: "051 000 0000", email: "info@arredi-esempio.it", pec: "arredi@pec-esempio.it", iban: "IT60X0542811101000000123456",
    banca: "Banca di Esempio", colore: "#0f766e", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiB2aWV3Qm94PSIwIDAgMTIwIDEyMCI+PHJlY3Qgd2lkdGg9IjEyMCIgaGVpZ2h0PSIxMjAiIHJ4PSIyNCIgZmlsbD0iIzBmNzY2ZSIvPjxwYXRoIGQ9Ik0zMCA4NCBMNjAgMzAgTDkwIDg0IFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI4IiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+PHJlY3QgeD0iNTQiIHk9IjcwIiB3aWR0aD0iMTIiIGhlaWdodD0iMjAiIGZpbGw9IiNmZmYiLz48L3N2Zz4=", note_piede: "Merce viaggiante a rischio del committente salvo diversi accordi." });
  const P = (tipo: any, x: any) => repo.saveParty({ ...emptyParty(tipo), ...x });
  const c1 = await P("cliente", { denominazione: "Studio Bianchi Architetti", piva: piva("0198765432"), indirizzo: "Via Roma 5", cap: "20121", comune: "Milano", provincia: "MI", codice_destinatario: "M5UXCR1", email: "studio@bianchi-esempio.it", giorni_pagamento: 30 });
  const c2 = await P("cliente", { denominazione: "Hotel Panorama S.r.l.", piva: piva("0255544433"), indirizzo: "Lungomare 88", cap: "47921", comune: "Rimini", provincia: "RN", pec: "hotelpanorama@pec-esempio.it", giorni_pagamento: 60, modalita_pagamento: "MP05" });
  const c3 = await P("cliente", { nome: "Mario", cognome: "Verdi", cf: "VRDMRA80A01A944T", indirizzo: "Via Emilia 200", cap: "40026", comune: "Imola", provincia: "BO", telefono: "333 000 1111", giorni_pagamento: 0, modalita_pagamento: "MP01" });
  const c4 = await P("cliente", { denominazione: "Ristorante Il Portico", piva: piva("0377788899"), indirizzo: "Piazza Maggiore 3", cap: "40124", comune: "Bologna", provincia: "BO", codice_destinatario: "KRRH6B9", giorni_pagamento: 30 });
  const f1 = await P("fornitore", { denominazione: "Legnami del Nord S.p.A.", piva: piva("0511122233"), comune: "Trento", provincia: "TN", email: "ordini@legnami-esempio.it" });
  await P("fornitore", { denominazione: "Ferramenta Centrale", piva: piva("0622233344"), comune: "Bologna", provincia: "BO" });
  const I = async (x: any, giac = 0) => { const id = await repo.saveItem({ ...emptyItem(), ...x }); if (giac) await repo.addStockMove({ item_id: id, data: "2026-01-02", quantita: giac, causale: "Giacenza iniziale", document_id: null, note: "" }); return id; };
  const tav = await I({ codice: "TAV-ROV", descrizione: "Tavolo in rovere 180x90", prezzo: 950, costo: 520, scorta_minima: 2, fornitore_id: f1 }, 15);
  const sed = await I({ codice: "SED-ROV", descrizione: "Sedia in rovere imbottita", prezzo: 180, costo: 85, scorta_minima: 10, fornitore_id: f1 }, 60);
  const men = await I({ codice: "MEN-NOC", descrizione: "Mensola in noce 120 cm", prezzo: 75, costo: 30, scorta_minima: 15 }, 30);
  const ver = await I({ codice: "VER-NAT", descrizione: "Vernice naturale 1 L", um: "PZ", prezzo: 24, costo: 11, scorta_minima: 20 }, 25);
  const pos = await I({ codice: "POSA", descrizione: "Montaggio e posa in opera", um: "H", prezzo: 45, gestione_magazzino: 0 });
  const L = (item: number, q: number, pr: number, desc: string, um = "PZ") => ({ item_id: item, codice: "", descrizione: desc, quantita: q, um, prezzo: pr, sconto: 0, aliquota_iva: 22, natura: "" });
  const clienti = [c1, c2, c4, c1, c2, c3, c4, c1, c2, c4, c1, c2, c3, c4, c2, c1, c4, c2, c1, c4];
  const dates = ["2026-01-20","2026-02-11","2026-02-25","2026-03-14","2026-04-08","2026-04-29","2026-05-19","2026-06-10","2026-06-30","2026-07-15","2026-08-28","2026-09-12","2026-09-30","2026-10-09","2026-10-24","2026-11-06","2026-11-20","2026-11-28","2026-12-03","2026-12-10"];
  const ids: number[] = [];
  for (let k = 0; k < dates.length; k++) {
    const d = repo.newDocument("fattura", await repo.getParty(clienti[k]) ?? null);
    d.data = dates[k];
    const p = (await repo.getParty(clienti[k]))!;
    d.scadenza = new Date(new Date(dates[k]).getTime() + p.giorni_pagamento * 864e5).toISOString().slice(0, 10);
    d.causale = "Fornitura arredi";
    d.lines = [L(tav, 1 + (k % 3), 950, "Tavolo in rovere 180x90"), L(sed, 4 + (k % 5) * 2, 180, "Sedia in rovere imbottita"), L(pos, 3 + (k % 4), 45, "Montaggio e posa in opera", "H")];
    if (k % 4 === 1) d.lines.push(L(men, 3, 75, "Mensola in noce 120 cm"));
    d.sdi_stato = k < 18 ? "consegnata" : "";
    const id = await repo.saveDocument(d); ids.push(id);
  }
  // carichi da fornitore per mantenere giacenze credibili
  await repo.addStockMove({ item_id: tav, data: "2026-06-01", quantita: 30, causale: "Carico", document_id: null, note: "Fattura Legnami del Nord 88/2026" });
  await repo.addStockMove({ item_id: sed, data: "2026-06-01", quantita: 120, causale: "Carico", document_id: null, note: "Fattura Legnami del Nord 88/2026" });
  await repo.addStockMove({ item_id: men, data: "2026-11-02", quantita: -10, causale: "Scarico", document_id: null, note: "Uso interno" });
  // pagate quasi tutte, tranne le ultime e una scaduta
  const pays = await repo.listPayments("tutti");
  for (const p of pays) {
    const late = p.descrizione.endsWith("/2026") && ["Fattura 17/2026","Fattura 18/2026","Fattura 19/2026","Fattura 20/2026","Fattura 14/2026"].includes(p.descrizione);
    if (!late) { await repo.markPaid(p.id!, true); sq.prepare("UPDATE payments SET data_pagamento = scadenza WHERE id = ?").run(p.id); }
  }
  await repo.savePayment({ tipo: "pagamento", party_id: f1, document_id: null, descrizione: "Fattura Legnami del Nord 112/2026", scadenza: "2026-12-31", importo: 4270, pagato: 0, data_pagamento: "" });
  await repo.savePayment({ tipo: "pagamento", party_id: null, document_id: null, descrizione: "F24 IVA novembre", scadenza: "2026-12-16", importo: 1850.4, pagato: 0, data_pagamento: "" });
  await repo.savePayment({ tipo: "pagamento", party_id: null, document_id: null, descrizione: "Affitto laboratorio gennaio", scadenza: "2027-01-05", importo: 1200, pagato: 0, data_pagamento: "" });
  // preventivi
  for (const [cl, dt, st] of [[c4, "2026-12-01", "inviato"], [c3, "2026-12-12", "bozza"], [c1, "2026-11-15", "accettato"]] as const) {
    const d = repo.newDocument("preventivo", await repo.getParty(cl) ?? null); d.data = dt; d.stato = st; d.causale = "Arredo sala";
    d.lines = [L(tav, 2, 950, "Tavolo in rovere 180x90"), L(sed, 8, 180, "Sedia in rovere imbottita")];
    await repo.saveDocument(d);
  }
  sq.close();
});
