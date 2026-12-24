import { t } from "../i18n";

// Tabelle dei codici FatturaPA (specifiche tecniche AdE, schema FPR12).
export const REGIMI_FISCALI: Record<string, string> = {
  RF01: t("Ordinario", "Ordinary"),
  RF02: t("Contribuenti minimi", "Minimum taxpayers"),
  RF04: t("Agricoltura e attività connesse e pesca", "Agriculture and fishing"),
  RF05: t("Vendita sali e tabacchi", "Sale of salt and tobacco"),
  RF06: t("Commercio fiammiferi", "Match trade"),
  RF07: t("Editoria", "Publishing"),
  RF08: t("Gestione servizi telefonia pubblica", "Public telephony services"),
  RF09: t("Rivendita documenti di trasporto pubblico e di sosta", "Resale of public transport and parking documents"),
  RF10: t("Intrattenimenti, giochi e altre attività", "Entertainment, gaming and other activities"),
  RF11: t("Agenzie viaggi e turismo", "Travel and tourism agencies"),
  RF12: t("Agriturismo", "Farm holidays"),
  RF13: t("Vendite a domicilio", "Door-to-door sales"),
  RF14: t("Rivendita beni usati, oggetti d'arte, antiquariato", "Resale of used goods, art, antiques"),
  RF15: t("Agenzie di vendite all'asta di oggetti d'arte", "Art auction agencies"),
  RF16: t("IVA per cassa P.A.", "Cash accounting VAT (public administration)"),
  RF17: t("IVA per cassa", "Cash accounting VAT"),
  RF18: t("Altro", "Other"),
  RF19: t("Regime forfettario", "Flat-rate scheme (forfettario)"),
  RF20: t("Regime transfrontaliero di franchigia IVA", "Cross-border VAT exemption scheme"),
  RF21: t("Regime forfettario ODV e APS, art. 86 D.Lgs. 117/2017 (dall'11/01/2027)", "Flat-rate scheme for ODV/APS non-profits (from 11/01/2027)"),
};

/** Regimi senza IVA in fattura: le righe nuove partono con natura N2.2. */
export const REGIMI_FORFETTARI = ["RF02", "RF19", "RF21"];

/** Dal 1° gennaio 2027 il Testo unico IVA (D.Lgs. 10/2026) sostituisce il D.P.R. 633/1972. */
export const DATA_TESTO_UNICO_IVA = "2027-01-01";
/** Primo giorno in cui lo SDI accetta le specifiche tecniche 1.10 (e quindi il codice RF21). */
export const DATA_SPECIFICHE_1_10 = "2027-01-11";

export const NATURE: Record<string, string> = {
  N1: t("Escluse (art. 29 T.U. IVA, già art. 15)", "Excluded (art. 29 VAT code, formerly art. 15)"),
  "N2.1": t("Non soggette - fuori campo per territorialità (già artt. da 7 a 7-septies)", "Not subject - outside Italian territory (formerly arts. 7 to 7-septies)"),
  "N2.2": t("Non soggette - altri casi (es. forfettari)", "Not subject - other cases (e.g. flat-rate)"),
  "N3.1": t("Non imponibili - esportazioni", "Non-taxable - exports"),
  "N3.2": t("Non imponibili - cessioni intracomunitarie", "Non-taxable - intra-EU supplies"),
  "N3.3": t("Non imponibili - cessioni verso San Marino", "Non-taxable - supplies to San Marino"),
  "N3.4": t("Non imponibili - operazioni assimilate alle esportazioni", "Non-taxable - transactions treated as exports"),
  "N3.5": t("Non imponibili - a seguito di dichiarazioni d'intento", "Non-taxable - declarations of intent"),
  "N3.6": t("Non imponibili - altre operazioni", "Non-taxable - other transactions"),
  N4: t("Esenti", "Exempt"),
  N5: t("Regime del margine / IVA non esposta", "Margin scheme / VAT not shown"),
  "N6.1": t("Reverse charge - rottami", "Reverse charge - scrap"),
  "N6.2": t("Reverse charge - oro e argento", "Reverse charge - gold and silver"),
  "N6.3": t("Reverse charge - subappalto edilizia", "Reverse charge - construction subcontracting"),
  "N6.4": t("Reverse charge - cessione fabbricati", "Reverse charge - sale of buildings"),
  "N6.5": t("Reverse charge - telefoni cellulari", "Reverse charge - mobile phones"),
  "N6.6": t("Reverse charge - prodotti elettronici", "Reverse charge - electronic products"),
  "N6.7": t("Reverse charge - comparto edile e settori connessi", "Reverse charge - construction and related sectors"),
  "N6.8": t("Reverse charge - settore energetico", "Reverse charge - energy sector"),
  "N6.9": t("Reverse charge - altri casi", "Reverse charge - other cases"),
  N7: t("IVA assolta in altro stato UE", "VAT paid in another EU state"),
};

/** Descrizioni in italiano usate nell'XML FatturaPA, con i riferimenti in vigore fino al 31/12/2026. */
const NATURE_IT: Record<string, string> = {
  N1: "Escluse ex art. 15",
  "N2.1": "Non soggette - artt. da 7 a 7-septies",
  "N2.2": "Non soggette - altri casi (es. forfettari)",
  "N3.1": "Non imponibili - esportazioni",
  "N3.2": "Non imponibili - cessioni intracomunitarie",
  "N3.3": "Non imponibili - cessioni verso San Marino",
  "N3.4": "Non imponibili - operazioni assimilate alle esportazioni",
  "N3.5": "Non imponibili - a seguito di dichiarazioni d'intento",
  "N3.6": "Non imponibili - altre operazioni",
  N4: "Esenti",
  N5: "Regime del margine / IVA non esposta",
  "N6.1": "Reverse charge - rottami",
  "N6.2": "Reverse charge - oro e argento",
  "N6.3": "Reverse charge - subappalto edilizia",
  "N6.4": "Reverse charge - cessione fabbricati",
  "N6.5": "Reverse charge - telefoni cellulari",
  "N6.6": "Reverse charge - prodotti elettronici",
  "N6.7": "Reverse charge - comparto edile e settori connessi",
  "N6.8": "Reverse charge - settore energetico",
  "N6.9": "Reverse charge - altri casi",
  N7: "IVA assolta in altro stato UE",
};

/** Descrizioni che citano articoli di legge, aggiornate al Testo unico IVA. I codici natura non cambiano. */
const NATURE_IT_2027: Record<string, string> = {
  N1: "Escluse ex art. 29 D.Lgs. 10/2026",
  "N2.1": "Non soggette - artt. 2 c. 1, 15, da 17 a 20 e 22 D.Lgs. 10/2026",
};

/** Riferimento normativo della natura, secondo la legge in vigore alla data del documento (AAAA-MM-GG). */
export const riferimentoNatura = (natura: string, data: string): string =>
  (data >= DATA_TESTO_UNICO_IVA ? NATURE_IT_2027[natura] : undefined) ?? NATURE_IT[natura] ?? natura;

/** Dicitura di legge stampata sui documenti dei regimi forfettari ("" se non prevista). */
export function notaForfettario(regime: string, data: string): string {
  if (regime === "RF21")
    return "Operazione effettuata in regime forfetario ai sensi dell'art. 86 del D.Lgs. n. 117/2017, senza applicazione dell'IVA.";
  if (regime !== "RF19") return "";
  return data >= DATA_TESTO_UNICO_IVA
    ? "Operazione effettuata in regime forfetario ai sensi degli artt. da 232 a 243 del D.Lgs. n. 117/2026. " +
        "Operazione senza applicazione dell'IVA (art. 234) e non soggetta a ritenuta d'acconto (art. 235, comma 4)."
    : "Operazione effettuata ai sensi dell'art. 1, commi da 54 a 89, della Legge n. 190/2014 (regime forfettario). " +
        "Operazione senza applicazione dell'IVA e non soggetta a ritenuta d'acconto.";
}

export const MODALITA_PAGAMENTO: Record<string, string> = {
  MP01: t("Contanti", "Cash"),
  MP02: t("Assegno", "Cheque"),
  MP03: t("Assegno circolare", "Banker's draft"),
  MP05: t("Bonifico", "Bank transfer"),
  MP08: t("Carta di pagamento", "Payment card"),
  MP12: t("RIBA", "RIBA"),
  MP19: t("SEPA Direct Debit", "SEPA Direct Debit"),
  MP23: t("PagoPA", "PagoPA"),
};

export const ALIQUOTE_IVA = [22, 10, 5, 4, 0];

export const TIPI_DOCUMENTO: Record<TipoDocumento, { label: string; plurale: string; nuovo: string }> = {
  preventivo: { label: t("Preventivo", "Quote"), plurale: t("Preventivi", "Quotes"), nuovo: t("Nuovo preventivo", "New quote") },
  ddt: { label: t("DDT", "Delivery note"), plurale: t("DDT", "Delivery notes"), nuovo: t("Nuovo DDT", "New delivery note") },
  fattura: { label: t("Fattura", "Invoice"), plurale: t("Fatture", "Invoices"), nuovo: t("Nuova fattura", "New invoice") },
  nota_credito: { label: t("Nota di credito", "Credit note"), plurale: t("Note di credito", "Credit notes"), nuovo: t("Nuova nota di credito", "New credit note") },
};

export type TipoDocumento = "preventivo" | "ddt" | "fattura" | "nota_credito";

export const STATI_SDI: Record<string, string> = {
  "": t("Non generata", "Not generated"),
  generata: t("XML generato", "XML generated"),
  inviata: t("Inviata", "Sent"),
  consegnata: t("Consegnata", "Delivered"),
  scartata: t("Scartata", "Rejected"),
};

/** Etichetta e colore dello stato di un documento. */
export const STATI_DOCUMENTO: Record<string, [string, "" | "ok" | "warn" | "danger"]> = {
  bozza: [t("aperto", "open"), ""],
  inviato: [t("inviato", "sent"), "warn"],
  accettato: [t("accettato", "accepted"), "ok"],
  rifiutato: [t("rifiutato", "rejected"), "danger"],
  evaso: [t("evaso", "fulfilled"), "ok"],
  emesso: [t("emesso", "issued"), ""],
  emessa: [t("emessa", "issued"), "warn"],
  pagata: [t("pagata", "paid"), "ok"],
};
