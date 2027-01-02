import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildFatturaXml, checkInvoice, xmlFileName } from "../src/lib/fatturapa";
import { fatturaSenzaIva, notaForfettario } from "../src/lib/codes";
import { EMPTY_COMPANY, emptyParty, type Company, type Doc } from "../src/lib/types";
import { newDocument } from "../src/lib/repo";

const company: Company = {
  ...EMPTY_COMPANY, denominazione: "Bottega & Figli S.n.c.", piva: "01234567897", cf: "01234567897", indirizzo: "Via Roma 1",
  cap: "20100", comune: "Milano", provincia: "MI", regime_fiscale: "RF01", iban: "IT60X0542811101000000123456",
  rea_ufficio: "MI", rea_numero: "123456", email: "info@bottega.it",
};
const party = { ...emptyParty("cliente"), id: 1, denominazione: "Rossi Srl", piva: "12345678903", indirizzo: "Via Po 2", cap: "10100", comune: "Torino", provincia: "TO", codice_destinatario: "ABC1234" };

function invoice(): Doc {
  const d = newDocument("fattura", party);
  return {
    ...d, id: 1, numero: 7, data: "2026-12-10", scadenza: "2027-01-09", causale: "Fornitura <urgente>",
    lines: [
      { item_id: null, codice: "A1", descrizione: "Consulenza è più", quantita: 2.5, um: "H", prezzo: 40, sconto: 10, aliquota_iva: 22, natura: "" },
      { item_id: null, codice: "", descrizione: "Spese anticipate", quantita: 1, um: "", prezzo: 12.3456, sconto: 0, aliquota_iva: 0, natura: "N1" },
    ],
  };
}

const xpath = (xml: string, expr: string) => {
  const dir = mkdtempSync(join(tmpdir(), "fpa-"));
  const f = join(dir, "f.xml");
  writeFileSync(f, xml);
  return execFileSync("xmllint", ["--xpath", expr, f]).toString().trim();
};

describe("FatturaPA", () => {
  it("genera XML ben formato con i valori attesi", () => {
    const xml = buildFatturaXml(invoice(), company, party, { progressivo: 42, ddt: [{ numero: 3, data: "2026-12-01" }] });
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xpath(xml, "string(//FormatoTrasmissione)")).toBe("FPR12");
    expect(xpath(xml, "string(//CodiceDestinatario)")).toBe("ABC1234");
    expect(xpath(xml, "string(//CedentePrestatore//Denominazione)")).toBe("Bottega & Figli S.n.c.");
    expect(xpath(xml, "string(//Causale)")).toBe("Fornitura <urgente>");
    expect(xpath(xml, "string(//DettaglioLinee[1]/PrezzoTotale)")).toBe("90.00");
    expect(xpath(xml, "string(//DettaglioLinee[1]/Quantita)")).toBe("2.50");
    expect(xpath(xml, "string(//DettaglioLinee[2]/PrezzoUnitario)")).toBe("12.3456");
    expect(xpath(xml, "string(//DettaglioLinee[2]/Natura)")).toBe("N1");
    expect(xpath(xml, "string(//DatiRiepilogo[1]/Imposta)")).toBe("19.80");
    expect(xpath(xml, "string(//ImportoTotaleDocumento)")).toBe("122.15");
    expect(xpath(xml, "string(//DatiDDT/NumeroDDT)")).toBe("3");
    expect(xpath(xml, "string(//DettaglioPagamento/IBAN)")).toBe(company.iban);
    expect(xpath(xml, "count(//DatiRiepilogo)")).toBe("2");
  });

  it("rispetta l'ordine degli elementi richiesto dallo schema", () => {
    const xml = buildFatturaXml(invoice(), company, party, { progressivo: 1 });
    const order = (parent: string, tags: string[]) => {
      const block = xml.slice(xml.indexOf(`<${parent}>`), xml.indexOf(`</${parent}>`));
      const pos = tags.map((t) => block.indexOf(`<${t}>`)).filter((p) => p >= 0);
      expect(pos).toEqual([...pos].sort((a, b) => a - b));
    };
    order("DatiGeneraliDocumento", ["TipoDocumento", "Divisa", "Data", "Numero", "DatiBollo", "ImportoTotaleDocumento", "Causale"]);
    order("DettaglioLinee", ["NumeroLinea", "CodiceArticolo", "Descrizione", "Quantita", "UnitaMisura", "PrezzoUnitario", "ScontoMaggiorazione", "PrezzoTotale", "AliquotaIVA", "Natura"]);
    order("DatiAnagrafici", ["IdFiscaleIVA", "CodiceFiscale", "Anagrafica", "RegimeFiscale"]);
    order("Sede", ["Indirizzo", "CAP", "Comune", "Provincia", "Nazione"]);
    order("CedentePrestatore", ["DatiAnagrafici", "Sede", "IscrizioneREA", "Contatti"]);
  });

  it("PEC e cliente estero", () => {
    const pecParty = { ...party, codice_destinatario: "", pec: "rossi@pec.it" };
    const x1 = buildFatturaXml(invoice(), company, pecParty, { progressivo: 1 });
    expect(xpath(x1, "string(//CodiceDestinatario)")).toBe("0000000");
    expect(xpath(x1, "string(//PECDestinatario)")).toBe("rossi@pec.it");
    const estero = { ...party, nazione: "DE", piva: "DE123456789", cap: "", provincia: "" };
    const x2 = buildFatturaXml(invoice(), company, estero, { progressivo: 1 });
    expect(xpath(x2, "string(//CodiceDestinatario)")).toBe("XXXXXXX");
    expect(xpath(x2, "string(//CessionarioCommittente//CAP)")).toBe("00000");
    expect(xpath(x2, "string(//CessionarioCommittente//IdPaese)")).toBe("DE");
  });

  it("nota di credito TD04 con fattura collegata", () => {
    const nc = { ...invoice(), tipo: "nota_credito" as const, fattura_collegata: "5/2026|2026-11-02" };
    const xml = buildFatturaXml(nc, company, party, { progressivo: 1 });
    expect(xpath(xml, "string(//TipoDocumento)")).toBe("TD04");
    expect(xpath(xml, "string(//DatiFattureCollegate/IdDocumento)")).toBe("5");
    expect(xml).not.toContain("DatiPagamento");
  });

  it("forfettario con bollo virtuale", () => {
    const d = { ...invoice(), bollo_virtuale: 1, lines: [{ ...invoice().lines[0], aliquota_iva: 0, natura: "N2.2" }] };
    const xml = buildFatturaXml(d, { ...company, regime_fiscale: "RF19" }, party, { progressivo: 1 });
    expect(xpath(xml, "string(//RegimeFiscale)")).toBe("RF19");
    expect(xpath(xml, "string(//DatiBollo/ImportoBollo)")).toBe("2.00");
    expect(xpath(xml, "string(//DatiRiepilogo/Natura)")).toBe("N2.2");
  });

  it("riferimenti normativi secondo la data del documento (Testo unico IVA dal 2027)", () => {
    const rif = (data: string, natura: string) => {
      const lines = [{ ...invoice().lines[0], aliquota_iva: 0, natura }];
      return xpath(buildFatturaXml({ ...invoice(), data, lines }, company, party, { progressivo: 1 }), "string(//RiferimentoNormativo)");
    };
    expect(rif("2026-12-31", "N1")).toBe("Escluse ex art. 15");
    expect(rif("2027-01-01", "N1")).toBe("Escluse ex art. 29 D.Lgs. 10/2026");
    expect(rif("2026-12-31", "N2.1")).toBe("Non soggette - artt. da 7 a 7-septies");
    expect(rif("2027-01-01", "N2.1")).toBe("Non soggette - artt. 2 c. 1, 15, da 17 a 20 e 22 D.Lgs. 10/2026");
    expect(rif("2027-01-01", "N4")).toBe("Esenti");
    expect(notaForfettario("RF19", "2026-12-31")).toContain("190/2014");
    expect(notaForfettario("RF19", "2027-01-01")).toContain("117/2026");
    expect(notaForfettario("RF01", "2027-01-01")).toBe("");
  });

  it("forfettario oltre il limite IVA: righe con IVA e sola dicitura sulla ritenuta", () => {
    const rf19 = { ...company, regime_fiscale: "RF19" };
    expect(fatturaSenzaIva(rf19)).toBe(true);
    expect(fatturaSenzaIva({ ...rf19, forfettario_con_iva: true })).toBe(false);
    expect(fatturaSenzaIva({ ...company, regime_fiscale: "RF21", forfettario_con_iva: true })).toBe(true);
    const nota = notaForfettario("RF19", "2027-01-02", true);
    expect(nota).toContain("art. 235, comma 4");
    expect(nota).not.toContain("senza applicazione dell'IVA");
    expect(notaForfettario("RF19", "2026-12-31", true)).toBe("");
    expect(notaForfettario("RF01", "2027-01-02", true)).toBe("");
  });

  it("RF21 bloccato fino all'11 gennaio 2027", () => {
    const ets = { ...company, regime_fiscale: "RF21" };
    expect(checkInvoice(invoice(), ets, party, "2027-01-10")).toHaveLength(1);
    expect(checkInvoice(invoice(), ets, party, "2027-01-11")).toEqual([]);
  });

  it("controlli e nome file", () => {
    expect(checkInvoice(invoice(), company, party)).toEqual([]);
    const errs = checkInvoice({ ...invoice(), lines: [{ ...invoice().lines[0], aliquota_iva: 0, natura: "" }] }, { ...company, piva: "123" }, { ...party, cap: "" });
    expect(errs.length).toBe(3);
    expect(xmlFileName(company, 42)).toBe("IT01234567897_00016.xml");
  });
});
