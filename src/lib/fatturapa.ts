// Generazione XML FatturaPA (fattura ordinaria tra privati, formato FPR12).
// Riferimento: specifiche tecniche Agenzia delle Entrate (Allegato A), schema "Schema_VFPR12".
import { computeTotals, lineTotal } from "./totals";
import { DATA_SPECIFICHE_1_10, riferimentoNatura } from "./codes";
import { today } from "./format";
import { t } from "../i18n";
import type { Company, Doc, Party } from "./types";
import { isValidCodiceFiscale, isValidPartitaIva } from "./validators";

const NS = "http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** Rimuove caratteri non ammessi dallo schema (fuori dal Latin-1 di base) e tronca alla lunghezza massima. */
const clean = (s: string, max: number) =>
  s.normalize("NFC").replace(/[^ -~ -ÿ\n]/g, "").replace(/\s+/g, " ").trim().slice(0, max);

const amt = (n: number) => n.toFixed(2);
/** Decimale con almeno 2 e al massimo 8 cifre dopo il punto (Quantita, PrezzoUnitario). */
const dec = (n: number) => {
  const [i, f = ""] = n.toFixed(8).replace(/0+$/, "").split(".");
  return `${i}.${f.padEnd(2, "0")}`;
};
const qtyFmt = dec;
const priceFmt = dec;

class X {
  private out: string[] = [];
  open(tag: string, attrs = "") {
    this.out.push(`<${tag}${attrs}>`);
    return this;
  }
  close(tag: string) {
    this.out.push(`</${tag}>`);
    return this;
  }
  el(tag: string, value: string | number | undefined | null, max = 1000) {
    if (value === undefined || value === null || value === "") return this;
    this.out.push(`<${tag}>${esc(typeof value === "number" ? String(value) : clean(value, max))}</${tag}>`);
    return this;
  }
  toString() {
    return this.out.join("");
  }
}

export const tipoDocumentoSdi = (d: Doc) => (d.tipo === "nota_credito" ? "TD04" : "TD01");

/** Nome file richiesto dallo SDI: IT + identificativo trasmittente + "_" + progressivo alfanumerico di 5 caratteri. */
export function xmlFileName(company: Company, progressivo: number): string {
  const id = company.piva || company.cf;
  return `IT${id}_${progressivo.toString(36).toUpperCase().padStart(5, "0").slice(-5)}.xml`;
}

/** Controlli bloccanti prima di generare l'XML. Restituisce l'elenco degli errori nella lingua dell'interfaccia. */
export function checkInvoice(d: Doc, company: Company, party: Party, oggi = today()): string[] {
  const e: string[] = [];
  if (d.tipo !== "fattura" && d.tipo !== "nota_credito") e.push(t("Solo fatture e note di credito generano XML.", "Only invoices and credit notes generate XML."));
  if (!company.piva || !isValidPartitaIva(company.piva)) e.push(t("Partita IVA dell'azienda mancante o non valida (Impostazioni).", "Company VAT number missing or invalid (Settings)."));
  if (!company.denominazione && !(company.nome && company.cognome)) e.push(t("Ragione sociale (o nome e cognome) dell'azienda mancante.", "Company name (or first and last name) missing."));
  if (!company.indirizzo || !company.cap || !company.comune) e.push(t("Indirizzo, CAP o comune dell'azienda mancanti.", "Company address, postcode or town missing."));
  if (!company.regime_fiscale) e.push(t("Regime fiscale dell'azienda mancante.", "Company tax regime missing."));
  if (company.regime_fiscale === "RF21" && oggi < DATA_SPECIFICHE_1_10)
    e.push(t("Il regime RF21 è accettato dallo SDI solo dall'11/01/2027.", "SDI accepts tax regime RF21 only from 11/01/2027."));
  if (!party.denominazione && !(party.nome && party.cognome)) e.push(t("Il cliente deve avere ragione sociale oppure nome e cognome.", "The customer needs a company name or first and last name."));
  const estero = party.nazione && party.nazione !== "IT";
  if (!estero) {
    if (!party.piva && !party.cf) e.push(t("Il cliente deve avere partita IVA o codice fiscale.", "The customer needs a VAT number or tax code."));
    if (party.piva && !isValidPartitaIva(party.piva)) e.push(t("Partita IVA del cliente non valida.", "Customer VAT number is invalid."));
    if (party.cf && !isValidCodiceFiscale(party.cf)) e.push(t("Codice fiscale del cliente non valido.", "Customer tax code is invalid."));
    if (!/^\d{5}$/.test(party.cap)) e.push(t("CAP del cliente non valido.", "Customer postcode is invalid."));
  }
  if (!party.indirizzo || !party.comune) e.push(t("Indirizzo o comune del cliente mancanti.", "Customer address or town missing."));
  if (party.codice_destinatario && !/^[A-Z0-9]{7}$/i.test(party.codice_destinatario)) e.push(t("Codice destinatario del cliente non valido (7 caratteri).", "Customer SDI recipient code is invalid (7 characters)."));
  for (const [i, l] of d.lines.entries()) {
    if (!l.descrizione.trim()) e.push(t(`Riga ${i + 1}: descrizione mancante.`, `Line ${i + 1}: description missing.`));
    if (l.aliquota_iva === 0 && !l.natura) e.push(t(`Riga ${i + 1}: con IVA 0% va indicata la natura (es. N2.2).`, `Line ${i + 1}: with 0% VAT you must choose the nature code (e.g. N2.2).`));
  }
  if (d.tipo === "nota_credito" && !d.fattura_collegata) e.push(t("Indica la fattura a cui si riferisce la nota di credito.", "Enter the invoice this credit note refers to."));
  return e;
}

export interface BuildOptions {
  progressivo: number;
  ddt?: { numero: number; data: string }[];
}

export function buildFatturaXml(d: Doc, company: Company, party: Party, opts: BuildOptions): string {
  const tot = computeTotals(d.lines);
  const estero = !!party.nazione && party.nazione !== "IT";
  const cd = estero ? "XXXXXXX" : (party.codice_destinatario || "0000000").toUpperCase();
  const x = new X();

  x.open("FatturaElettronicaHeader");
  x.open("DatiTrasmissione")
    .open("IdTrasmittente").el("IdPaese", "IT").el("IdCodice", company.cf || company.piva).close("IdTrasmittente")
    .el("ProgressivoInvio", opts.progressivo.toString(36).toUpperCase().padStart(5, "0").slice(-10))
    .el("FormatoTrasmissione", "FPR12")
    .el("CodiceDestinatario", cd);
  if (cd === "0000000" && party.pec) x.el("PECDestinatario", party.pec, 256);
  x.close("DatiTrasmissione");

  // Cedente / prestatore
  x.open("CedentePrestatore").open("DatiAnagrafici")
    .open("IdFiscaleIVA").el("IdPaese", "IT").el("IdCodice", company.piva).close("IdFiscaleIVA")
    .el("CodiceFiscale", company.cf.toUpperCase());
  anagrafica(x, company);
  x.el("RegimeFiscale", company.regime_fiscale).close("DatiAnagrafici");
  sede(x, company.indirizzo, company.cap, company.comune, company.provincia, company.nazione || "IT");
  if (company.rea_ufficio && company.rea_numero)
    x.open("IscrizioneREA").el("Ufficio", company.rea_ufficio.toUpperCase(), 2).el("NumeroREA", company.rea_numero, 20)
      .el("StatoLiquidazione", "LN").close("IscrizioneREA");
  if (company.telefono || company.email)
    x.open("Contatti").el("Telefono", company.telefono, 12).el("Email", company.email, 256).close("Contatti");
  x.close("CedentePrestatore");

  // Cessionario / committente
  x.open("CessionarioCommittente").open("DatiAnagrafici");
  if (party.piva)
    x.open("IdFiscaleIVA").el("IdPaese", party.nazione || "IT").el("IdCodice", party.piva.replace(/\s/g, "")).close("IdFiscaleIVA");
  if (party.cf && !estero) x.el("CodiceFiscale", party.cf.toUpperCase().replace(/\s/g, ""));
  anagrafica(x, party);
  x.close("DatiAnagrafici");
  sede(x, party.indirizzo, estero ? "00000" : party.cap, party.comune, estero ? "" : party.provincia, party.nazione || "IT");
  x.close("CessionarioCommittente");
  x.close("FatturaElettronicaHeader");

  // Body
  x.open("FatturaElettronicaBody").open("DatiGenerali").open("DatiGeneraliDocumento")
    .el("TipoDocumento", tipoDocumentoSdi(d)).el("Divisa", "EUR").el("Data", d.data).el("Numero", String(d.numero), 20);
  if (d.bollo_virtuale) x.open("DatiBollo").el("BolloVirtuale", "SI").el("ImportoBollo", "2.00").close("DatiBollo");
  x.el("ImportoTotaleDocumento", amt(tot.totale));
  // Causale: blocchi da max 200 caratteri
  const causale = clean(d.causale, 2000);
  for (let i = 0; i < causale.length; i += 200) x.el("Causale", causale.slice(i, i + 200), 200);
  x.close("DatiGeneraliDocumento");
  if (d.tipo === "nota_credito" && d.fattura_collegata) {
    const [rif, data] = d.fattura_collegata.split("|");
    x.open("DatiFattureCollegate").el("IdDocumento", rif.split("/")[0], 20).el("Data", data).close("DatiFattureCollegate");
  }
  for (const ddt of opts.ddt ?? [])
    x.open("DatiDDT").el("NumeroDDT", String(ddt.numero), 20).el("DataDDT", ddt.data).close("DatiDDT");
  x.close("DatiGenerali");

  x.open("DatiBeniServizi");
  d.lines.forEach((l, i) => {
    x.open("DettaglioLinee").el("NumeroLinea", i + 1);
    if (l.codice) x.open("CodiceArticolo").el("CodiceTipo", "INTERNO", 35).el("CodiceValore", l.codice, 35).close("CodiceArticolo");
    x.el("Descrizione", l.descrizione || "-", 1000)
      .el("Quantita", qtyFmt(l.quantita))
      .el("UnitaMisura", l.um, 10)
      .el("PrezzoUnitario", priceFmt(l.prezzo));
    if (l.sconto) x.open("ScontoMaggiorazione").el("Tipo", "SC").el("Percentuale", amt(l.sconto)).close("ScontoMaggiorazione");
    x.el("PrezzoTotale", amt(lineTotal(l))).el("AliquotaIVA", amt(l.aliquota_iva));
    if (l.aliquota_iva === 0) x.el("Natura", l.natura);
    x.close("DettaglioLinee");
  });
  for (const g of tot.groups) {
    x.open("DatiRiepilogo").el("AliquotaIVA", amt(g.aliquota));
    if (g.aliquota === 0) x.el("Natura", g.natura);
    x.el("ImponibileImporto", amt(g.imponibile)).el("Imposta", amt(g.imposta));
    if (g.aliquota > 0) x.el("EsigibilitaIVA", "I");
    else x.el("RiferimentoNormativo", riferimentoNatura(g.natura, d.data), 100);
    x.close("DatiRiepilogo");
  }
  x.close("DatiBeniServizi");

  if (d.tipo === "fattura") {
    x.open("DatiPagamento").el("CondizioniPagamento", "TP02").open("DettaglioPagamento")
      .el("ModalitaPagamento", d.modalita_pagamento || "MP05")
      .el("DataScadenzaPagamento", d.scadenza)
      .el("ImportoPagamento", amt(tot.totale));
    if (company.banca) x.el("IstitutoFinanziario", company.banca, 80);
    if (company.iban && ["MP05", "MP19", "MP12"].includes(d.modalita_pagamento)) x.el("IBAN", company.iban.replace(/\s/g, "").toUpperCase(), 34);
    x.close("DettaglioPagamento").close("DatiPagamento");
  }
  x.close("FatturaElettronicaBody");

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<p:FatturaElettronica versione="FPR12" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:p="${NS}" ` +
    `xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
    x.toString() +
    `</p:FatturaElettronica>\n`
  );
}

function anagrafica(x: X, a: { denominazione: string; nome: string; cognome: string }) {
  x.open("Anagrafica");
  if (a.denominazione) x.el("Denominazione", a.denominazione, 80);
  else x.el("Nome", a.nome, 60).el("Cognome", a.cognome, 60);
  x.close("Anagrafica");
}

function sede(x: X, indirizzo: string, cap: string, comune: string, provincia: string, nazione: string) {
  x.open("Sede").el("Indirizzo", indirizzo, 60).el("CAP", cap).el("Comune", comune, 60);
  if (provincia) x.el("Provincia", provincia.toUpperCase(), 2);
  x.el("Nazione", nazione.toUpperCase()).close("Sede");
}
