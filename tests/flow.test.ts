import { beforeEach, describe, expect, it } from "vitest";
import { memoryDb } from "./helpers";
import {
  addStockMove, convertDocument, dashboardStats, deleteDocument, deleteParty, getDocument, listItems, listPayments, markPaid,
  newDocument, saveDocument, saveItem, saveParty,
} from "../src/lib/repo";
import { emptyItem, emptyParty } from "../src/lib/types";

async function setup() {
  await memoryDb();
  const clienteId = await saveParty({ ...emptyParty("cliente"), denominazione: "Rossi Srl", piva: "01234567897", giorni_pagamento: 30 });
  const itemId = await saveItem({ ...emptyItem(), codice: "VITE", descrizione: "Vite M6", prezzo: 0.5, scorta_minima: 20 });
  await addStockMove({ item_id: itemId, data: "2026-01-01", quantita: 100, causale: "Giacenza iniziale", document_id: null, note: "" });
  return { clienteId, itemId };
}

const line = (itemId: number | null, q: number, prezzo: number) => ({
  item_id: itemId, codice: "", descrizione: "Riga", quantita: q, um: "PZ", prezzo, sconto: 0, aliquota_iva: 22, natura: "",
});

describe("flusso documenti", () => {
  let ids: { clienteId: number; itemId: number };
  beforeEach(async () => {
    ids = await setup();
  });

  it("preventivo -> DDT -> fattura: magazzino scaricato una sola volta e scadenza creata", async () => {
    const prev = newDocument("preventivo", null);
    prev.party_id = ids.clienteId;
    prev.data = "2026-03-10";
    prev.lines = [line(ids.itemId, 30, 0.5)];
    const prevId = await saveDocument(prev);
    expect((await listItems())[0].giacenza).toBe(100);

    const ddtId = await convertDocument(prevId, "ddt");
    expect((await listItems())[0].giacenza).toBe(70);
    expect((await getDocument(prevId))!.stato).toBe("evaso");

    const fattId = await convertDocument(ddtId, "fattura");
    const fatt = (await getDocument(fattId))!;
    expect(fatt.numero).toBe(1);
    expect(fatt.totale).toBe(18.3);
    expect((await listItems())[0].giacenza).toBe(70);

    const pay = await listPayments();
    expect(pay).toHaveLength(1);
    expect(pay[0].importo).toBe(18.3);
    expect(fatt.stato).toBe("emessa");
    expect((await getDocument(ddtId))!.stato).toBe("evaso");
    await markPaid(pay[0].id!, true);
    expect((await getDocument(fattId))!.stato).toBe("pagata");
    await markPaid(pay[0].id!, false);
    expect((await getDocument(fattId))!.stato).toBe("emessa");

    const s = await dashboardStats(fatt.anno);
    expect(s.fatturatoAnno).toBe(15);
  });

  it("numerazione condivisa fatture e note di credito, nota di credito ricarica il magazzino", async () => {
    const f = newDocument("fattura", null);
    f.party_id = ids.clienteId;
    f.lines = [line(ids.itemId, 10, 2)];
    const fid = await saveDocument(f);
    expect((await listItems())[0].giacenza).toBe(90);
    const ncId = await convertDocument(fid, "nota_credito");
    const nc = (await getDocument(ncId))!;
    expect(nc.numero).toBe(2);
    expect(nc.fattura_collegata).toMatch(/^1\/\d{4}\|/);
    expect((await listItems())[0].giacenza).toBe(100);
  });

  it("rifiuta numeri duplicati e protegge le anagrafiche usate", async () => {
    const f = newDocument("fattura", null);
    f.party_id = ids.clienteId;
    f.lines = [line(null, 1, 100)];
    await saveDocument(f);
    const g = { ...newDocument("fattura", null), party_id: ids.clienteId, numero: 1, lines: [line(null, 1, 5)] };
    await expect(saveDocument(g)).rejects.toThrow(/già usato/);
    await expect(deleteParty(ids.clienteId)).rejects.toThrow(/documenti collegati/);
  });

  it("modifica ed eliminazione aggiornano magazzino e scadenze", async () => {
    const f = newDocument("fattura", null);
    f.party_id = ids.clienteId;
    f.lines = [line(ids.itemId, 10, 1)];
    const id = await saveDocument(f);
    const d = (await getDocument(id))!;
    d.lines[0].quantita = 4;
    await saveDocument(d);
    expect((await listItems())[0].giacenza).toBe(96);
    expect((await listPayments())[0].importo).toBe(4.88);
    await deleteDocument(id);
    expect((await listItems())[0].giacenza).toBe(100);
    expect(await listPayments()).toHaveLength(0);
  });
});
