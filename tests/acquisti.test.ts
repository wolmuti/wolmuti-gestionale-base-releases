import { DOMParser } from "@xmldom/xmldom";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  annullaImportazione, avvisiRiga, importaFattura, listFattureImportate, preparaImportazione, type Creati, type FatturaProposta, type Opzioni,
} from "../src/lib/acquisti";
import { toCsv } from "../src/lib/csv";
import { getDb } from "../src/lib/db";
import { leggiFatture } from "../src/lib/fatturaRicevuta";
import { addStockMove, listItems, listParties, listStockMoves, saveCompany, saveItem, saveParty } from "../src/lib/repo";
import { EMPTY_COMPANY, emptyItem, emptyParty } from "../src/lib/types";
import { memoryDb } from "./helpers";

beforeAll(() => {
  (globalThis as unknown as { DOMParser: unknown }).DOMParser = DOMParser;
});

const riga = (x: { cod?: string; tipoCod?: string; desc: string; q?: string; um?: string; pu?: string; tot: string; iva?: string; extra?: string }) =>
  `<DettaglioLinee><NumeroLinea>1</NumeroLinea>${x.extra ?? ""}${x.cod ? `<CodiceArticolo><CodiceTipo>TARIC</CodiceTipo><CodiceValore>7318</CodiceValore></CodiceArticolo><CodiceArticolo><CodiceTipo>${x.tipoCod ?? "INTERNO"}</CodiceTipo><CodiceValore>${x.cod}</CodiceValore></CodiceArticolo>` : ""}` +
  `<Descrizione>${x.desc}</Descrizione>${x.q ? `<Quantita>${x.q}</Quantita>` : ""}${x.um ? `<UnitaMisura>${x.um}</UnitaMisura>` : ""}<PrezzoUnitario>${x.pu ?? x.tot}</PrezzoUnitario><PrezzoTotale>${x.tot}</PrezzoTotale><AliquotaIVA>${x.iva ?? "22.00"}</AliquotaIVA></DettaglioLinee>`;

const corpo = (numero: string, data: string, righe: string, tipo = "TD01", extra = "") =>
  `<FatturaElettronicaBody><DatiGenerali><DatiGeneraliDocumento><TipoDocumento>${tipo}</TipoDocumento><Divisa>EUR</Divisa><Data>${data}</Data><Numero>${numero}</Numero>${extra}</DatiGeneraliDocumento></DatiGenerali><DatiBeniServizi>${righe}</DatiBeniServizi></FatturaElettronicaBody>`;

const fattura = (corpi: string, o: { piva?: string; nome?: string; cliente?: string } = {}) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<p:FatturaElettronica versione="FPR12" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2"><FatturaElettronicaHeader>` +
  `<CedentePrestatore><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>${o.piva ?? "12345678903"}</IdCodice></IdFiscaleIVA><Anagrafica><Denominazione>${o.nome ?? "Ferramenta Qualità S.r.l."}</Denominazione></Anagrafica><RegimeFiscale>RF01</RegimeFiscale></DatiAnagrafici><Sede><Indirizzo>Via Po</Indirizzo><NumeroCivico>2</NumeroCivico><CAP>10100</CAP><Comune>Torino</Comune><Provincia>TO</Provincia><Nazione>IT</Nazione></Sede></CedentePrestatore>` +
  `<CessionarioCommittente><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>${o.cliente ?? "01234567897"}</IdCodice></IdFiscaleIVA><Anagrafica><Denominazione>Bottega</Denominazione></Anagrafica></DatiAnagrafici></CessionarioCommittente></FatturaElettronicaHeader>${corpi}</p:FatturaElettronica>`;

const byte = (s: string) => new TextEncoder().encode(s);
const leggi = (xml: string, file = "f.xml") => leggiFatture(file, byte(xml));
const VITI = riga({ cod: "V6", desc: "Vite M6", q: "200.00", um: "NR", pu: "0.06", tot: "10.00", extra: "" });
const opz: Opzioni = { caricaMagazzino: true, aggiornaCosti: true, ricarico: null };
const importa = async (ps: FatturaProposta[], o = opz, creati: Creati = new Map()) => {
  let n = 0;
  for (const p of ps) if (await importaFattura(p, o, creati)) n++;
  return n;
};
const articolo = async (codice: string) => (await listItems()).find((i) => i.codice === codice);

describe("lettura delle fatture ricevute", () => {
  it("legge fornitore, numero, righe e codice dell'articolo", () => {
    const [f] = leggi(fattura(corpo("12/A", "2026-12-01", VITI)));
    expect(f).toMatchObject({ numero: "12/A", data: "2026-12-01", tipo: "TD01", destinatario: ["01234567897"] });
    expect(f.fornitore).toMatchObject({ tipo: "fornitore", denominazione: "Ferramenta Qualità S.r.l.", piva: "12345678903", indirizzo: "Via Po, 2", comune: "Torino" });
    expect(f.righe).toEqual([{ codice: "V6", descrizione: "Vite M6", quantita: 200, um: "NR", totale: 10, aliquota: 22, accessoria: false }]);
  });

  it("legge più fatture nello stesso file e le codifiche diverse da UTF-8", () => {
    expect(leggi(fattura(corpo("1", "2026-12-01", VITI) + corpo("2", "2026-12-02", VITI))).map((f) => f.numero)).toEqual(["1", "2"]);
    const latin = Uint8Array.from(Buffer.from(fattura(corpo("1", "2026-12-01", VITI)).replace("UTF-8", "ISO-8859-1"), "latin1"));
    expect(leggiFatture("l.xml", latin)[0].fornitore.denominazione).toBe("Ferramenta Qualità S.r.l.");
  });

  it("legge i file firmati .p7m: DER, BER a pezzi, Base64, PEM e con due firme", () => {
    const dir = mkdtempSync(join(tmpdir(), "p7m-"));
    const f = (n: string) => join(dir, n);
    const openssl = (...a: string[]) => execFileSync("openssl", a, { stdio: "pipe" });
    openssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", f("k.pem"), "-out", f("c.pem"), "-subj", "/CN=Prova", "-days", "1");
    writeFileSync(f("f.xml"), fattura(corpo("77", "2026-12-01", VITI.repeat(60))));
    const firma = (da: string, a: string, ...x: string[]) => openssl("cms", "-sign", "-binary", "-nodetach", "-cades", "-signer", f("c.pem"), "-inkey", f("k.pem"), "-in", f(da), "-out", f(a), ...x);
    firma("f.xml", "der.p7m", "-outform", "DER");
    firma("f.xml", "ber.p7m", "-outform", "DER", "-stream");
    firma("f.xml", "pem.p7m", "-outform", "PEM");
    firma("der.p7m", "due.p7m", "-outform", "DER");
    writeFileSync(f("b64.p7m"), readFileSync(f("der.p7m")).toString("base64"));
    expect(readFileSync(f("ber.p7m"))[1], "il file di prova deve avere lunghezze indefinite").toBe(0x80);
    for (const n of ["der", "ber", "pem", "due", "b64"]) {
      const [x] = leggiFatture(`${n}.p7m`, new Uint8Array(readFileSync(f(`${n}.p7m`))));
      expect([n, x.numero, x.righe.length]).toEqual([n, "77", 60]);
    }
    // File tagliati o alterati: sempre un errore chiaro, mai un blocco.
    const der = new Uint8Array(readFileSync(f("der.p7m")));
    for (const n of [1, 2, 5, 20, 60, 500]) expect(() => leggiFatture("x.p7m", der.slice(0, n))).toThrow(/rovinato/);
    expect(() => leggiFatture("x.p7m", new Uint8Array(5000).fill(0x30).fill(0x80, 1, 2))).toThrow(/rovinato/);
    expect(() => leggiFatture("x.p7m", Uint8Array.from({ length: 5000 }, (_, i) => (i % 2 ? 0x80 : 0x30)))).toThrow(/rovinato/);
  });

  it("rifiuta i file che non sono fatture o sono pericolosi", () => {
    expect(() => leggi("")).toThrow(/rovinato/);
    expect(() => leggi("ciao")).toThrow(/rovinato/);
    expect(() => leggi("<a><b></a>")).toThrow(/rovinato/);
    expect(() => leggi("<MetadatiInvioFile/>")).toThrow(/non è una fattura/);
    expect(() => leggi("<FatturaElettronicaSemplificata/>")).toThrow(/semplificata/);
    const bomba = fattura(corpo("1", "2026-12-01", VITI)).replace("?>\n", '?>\n<!DOCTYPE x [<!ENTITY a "aaaa"><!ENTITY f SYSTEM "file:///etc/passwd">]>');
    expect(() => leggi(bomba)).toThrow(/rovinato/);
    for (const q of ["1e9", "NaN", "-", "0x10", "9".repeat(40)]) expect(() => leggi(fattura(corpo("1", "2026-12-01", riga({ desc: "x", q, tot: "1.00" }))))).toThrow(/rovinato/);
    expect(() => leggi(fattura(corpo("1", "2026-13-41", VITI)))).toThrow(/rovinato/);
    expect(() => leggiFatture("x.xml", new Uint8Array(13 * 1024 * 1024))).toThrow(/troppo grande/);
  });
});

describe("importazione nel magazzino", () => {
  beforeEach(async () => {
    await memoryDb();
    await saveCompany({ ...EMPTY_COMPANY, denominazione: "Bottega", piva: "01234567897" });
  });

  it("crea fornitore e articolo con costo scontato e quantità, senza inventare il prezzo di vendita", async () => {
    const ps = await preparaImportazione(leggi(fattura(corpo("1", "2026-12-01", VITI))));
    expect(ps[0]).toMatchObject({ stato: "pronta", avvisi: [] });
    expect(await importa(ps)).toBe(1);
    const [p] = await listParties("fornitore");
    expect(await articolo("V6")).toMatchObject({ descrizione: "Vite M6", costo: 0.05, prezzo: 0, giacenza: 200, aliquota_iva: 22, fornitore_id: p.id, gestione_magazzino: 1 });
    expect((await listStockMoves())[0]).toMatchObject({ data: "2026-12-01", quantita: 200, causale: "Fattura 1 - Ferramenta Qualità S.r.l." });
  });

  it("la stessa fattura non carica due volte: nello stesso gruppo, dopo, o da un'altra postazione", async () => {
    const xml = fattura(corpo("1", "2026-12-01", VITI));
    const ps = await preparaImportazione([...leggi(xml), ...leggi(xml, "copia.xml.p7m")]);
    expect(ps.map((p) => p.stato)).toEqual(["pronta", "gia_importata"]);
    const altra = await preparaImportazione(leggi(xml));
    expect(await importa(ps)).toBe(1);
    expect(await importa(altra)).toBe(0);
    expect((await preparaImportazione(leggi(xml)))[0].stato).toBe("gia_importata");
    expect((await articolo("V6"))!.giacenza).toBe(200);
    // Stesso numero, ma di un altro fornitore o di un altro anno: è un'altra fattura.
    expect((await preparaImportazione(leggi(fattura(corpo("1", "2026-12-01", VITI), { piva: "00000010009" }))))[0].stato).toBe("pronta");
    expect((await preparaImportazione(leggi(fattura(corpo("1", "2025-12-01", VITI)))))[0].stato).toBe("pronta");
  });

  it("riconosce lo stesso articolo in più fatture e ricorda gli abbinamenti scelti a mano", async () => {
    const mio = await saveItem({ ...emptyItem(), codice: "VITE-6", descrizione: "Vite mia", um: "PZ", prezzo: 0.5, costo: 0.01 });
    const ps = await preparaImportazione([...leggi(fattura(corpo("2", "2026-12-02", VITI))), ...leggi(fattura(corpo("1", "2026-12-01", VITI + riga({ desc: "Colla", q: "3", tot: "9.00" }))))]);
    expect(ps.map((p) => p.fattura.numero)).toEqual(["1", "2"]);
    ps[0].righe[0].scelta = mio;
    ps[1].righe[0].scelta = mio;
    await importa(ps);
    expect(await articolo("VITE-6")).toMatchObject({ giacenza: 400, costo: 0.05, prezzo: 0.5, descrizione: "Vite mia" });
    expect(await articolo("ART-0001")).toMatchObject({ descrizione: "Colla", costo: 3, giacenza: 3 });
    const [p] = await preparaImportazione(leggi(fattura(corpo("3", "2026-12-03", VITI + riga({ cod: "V6", desc: "Vite M6 zincata", q: "1", tot: "1.00" })))));
    expect(p.righe.map((r) => [r.scelta, r.incerta])).toEqual([[mio, false], [mio, true]]);
    expect(avvisiRiga(p, p.righe[1], await listItems())).toContain("abbinamento");
  });

  it("nuovi articoli uguali in fatture diverse diventano un articolo solo", async () => {
    await importa(await preparaImportazione([...leggi(fattura(corpo("1", "2026-12-01", VITI))), ...leggi(fattura(corpo("2", "2026-12-02", VITI)))]));
    expect(await listItems()).toHaveLength(1);
    expect((await articolo("V6"))!.giacenza).toBe(400);
  });

  it("non confonde un codice uguale di un altro fornitore con un nostro articolo", async () => {
    await saveItem({ ...emptyItem(), codice: "V6", descrizione: "Vernice bianca" });
    const ps = await preparaImportazione(leggi(fattura(corpo("1", "2026-12-01", VITI))));
    expect(ps[0].righe[0].scelta).toBe("prodotto");
    await importa(ps);
    expect((await articolo("V6"))!.giacenza).toBe(0);
    expect(await articolo("V6-2")).toMatchObject({ descrizione: "Vite M6", giacenza: 200 });
  });

  it("una fattura più vecchia non sostituisce un costo più recente", async () => {
    const f = (n: string, data: string, tot: string) => fattura(corpo(n, data, riga({ cod: "V6", desc: "Vite M6", q: "10", tot })));
    await importa(await preparaImportazione(leggi(f("9", "2026-12-20", "30.00"))));
    await importa(await preparaImportazione(leggi(f("3", "2026-03-01", "10.00"))));
    expect(await articolo("V6")).toMatchObject({ costo: 3, giacenza: 20 });
    await importa(await preparaImportazione(leggi(f("10", "2026-12-21", "40.00"))), { ...opz, aggiornaCosti: false });
    expect((await articolo("V6"))!.costo).toBe(3);
  });

  it("propone di saltare spese, sconti e righe descrittive; i servizi non muovono il magazzino", async () => {
    const righe = riga({ desc: "Trasporto", q: "1", tot: "10.00", extra: "<TipoCessionePrestazione>AC</TipoCessionePrestazione>" }) + riga({ desc: "Rif. DDT 5", tot: "0.00" }) +
      riga({ desc: "Sconto", q: "1", tot: "-5.00" }) + riga({ cod: "MAN", desc: "Manodopera", q: "2", um: "H", tot: "80.00", iva: "0.00" });
    const ps = await preparaImportazione(leggi(fattura(corpo("1", "2026-12-01", righe))));
    expect(ps[0].righe.map((r) => r.scelta)).toEqual(["salta", "salta", "salta", "prodotto"]);
    expect(avvisiRiga(ps[0], ps[0].righe[3], [])).toEqual(["iva"]);
    ps[0].righe[3].scelta = "servizio";
    await importa(ps, { ...opz, ricarico: 50 });
    expect(await listItems()).toHaveLength(1);
    expect(await articolo("MAN")).toMatchObject({ gestione_magazzino: 0, costo: 40, prezzo: 60, aliquota_iva: 22, natura: "", giacenza: 0 });
  });

  it("quantità modificata (una confezione da 100): cambia il carico e il costo del pezzo", async () => {
    await saveItem({ ...emptyItem(), codice: "T", descrizione: "Tasselli", um: "PZ" });
    const ps = await preparaImportazione(leggi(fattura(corpo("1", "2026-12-01", riga({ desc: "Tasselli", q: "2", um: "CF", tot: "20.00" })))));
    expect(avvisiRiga(ps[0], ps[0].righe[0], await listItems())).toEqual(["unita"]);
    ps[0].righe[0].carico = 200;
    await importa(ps);
    expect(await articolo("T")).toMatchObject({ giacenza: 200, costo: 0.1 });
  });

  it("senza carico di magazzino importa solo articoli e costi, e il costo più recente resta", async () => {
    await importa(await preparaImportazione(leggi(fattura(corpo("1", "2026-12-01", VITI)))), { ...opz, caricaMagazzino: false });
    expect(await articolo("V6")).toMatchObject({ giacenza: 0, costo: 0.05 });
    await importa(await preparaImportazione(leggi(fattura(corpo("0", "2026-01-01", VITI.replace(">10.00<", ">90.00<"))))));
    expect((await articolo("V6"))!.costo).toBe(0.05);
  });

  it("note di credito, fatture emesse da noi e fatture di altri non passano inosservate", async () => {
    const ps = await preparaImportazione([
      ...leggi(fattura(corpo("1", "2026-12-01", VITI, "TD04"))), ...leggi(fattura(corpo("2", "2026-12-02", VITI), { piva: "01234567897" })),
      ...leggi(fattura(corpo("3", "2026-12-03", VITI, "TD24", "<ScontoMaggiorazione><Tipo>SC</Tipo><Percentuale>5.00</Percentuale></ScontoMaggiorazione>"), { cliente: "99999999990" })),
    ]);
    expect(ps.map((p) => p.stato)).toEqual(["nota_credito", "emessa", "pronta"]);
    expect(ps[2].avvisi).toEqual(["destinatario", "sconto"]);
    expect(await importa(ps.slice(0, 2))).toBe(0);
  });

  it("se il salvataggio si ferma il magazzino non cambia e si può riprovare senza doppioni", async () => {
    const db = await getDb();
    const esegui = db.execute;
    const ps = await preparaImportazione(leggi(fattura(corpo("1", "2026-12-01", VITI))));
    const creati: Creati = new Map();
    db.execute = async (sql, p) => {
      if (sql.includes("INTO fatture_acquisto")) throw new Error("rete caduta");
      return esegui(sql, p);
    };
    await expect(importa(ps, opz, creati)).rejects.toThrow("rete caduta");
    expect((await articolo("V6"))!.giacenza).toBe(0);
    db.execute = esegui;
    expect(await importa(ps, opz, creati)).toBe(1);
    expect((await listItems()).map((i) => [i.codice, i.giacenza])).toEqual([["V6", 200]]);
  });

  it("annullare toglie solo i carichi di quella fattura e permette di importarla di nuovo", async () => {
    const xml = fattura(corpo("1", "2026-12-01", VITI));
    await importa(await preparaImportazione(leggi(xml)));
    const v6 = (await articolo("V6"))!;
    await addStockMove({ item_id: v6.id!, data: "2026-12-05", quantita: -30, causale: "Scarico", document_id: null, note: "" });
    const [f] = await listFattureImportate();
    expect(f).toMatchObject({ numero: "1", movimenti: 1 });
    await annullaImportazione(f.id);
    expect((await articolo("V6"))!.giacenza).toBe(-30);
    await importa(await preparaImportazione(leggi(xml)));
    expect((await articolo("V6"))!.giacenza).toBe(170);
  });

  it("usa il fornitore che c'è già; un cliente diventa anche fornitore", async () => {
    await saveParty({ ...emptyParty("cliente"), denominazione: "Ferramenta Q.", piva: "IT 12345678903" });
    await importa(await preparaImportazione(leggi(fattura(corpo("1", "2026-12-01", VITI)))));
    expect((await listParties()).map((p) => [p.denominazione, p.tipo])).toEqual([["Ferramenta Q.", "entrambi"]]);
  });
});

it("il CSV non esegue formule scritte da altri nelle descrizioni", () => {
  const csv = toCsv([{ a: '=HYPERLINK("http://x")', b: "+39 051 000", c: "-1,5", d: "@SUM(1)", e: "+cmd|x", f: -2 }], "abcdef".split("").map((key) => ({ key, label: key })));
  expect(csv.split("\r\n")[1]).toBe(`"'=HYPERLINK(""http://x"")";+39 051 000;-1,5;'@SUM(1);'+cmd|x;-2`);
});
