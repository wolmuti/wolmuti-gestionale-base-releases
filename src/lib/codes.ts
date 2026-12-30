import { t, tDoc } from "../i18n";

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
  RF21: t("Regime forfettario terzo settore (dal 2027)", "Flat-rate scheme for third sector (from 2027)"),
};

export const NATURE: Record<string, string> = {
  N1: t("Escluse ex art. 15", "Excluded (art. 15)"),
  "N2.1": t("Non soggette - artt. da 7 a 7-septies", "Not subject - arts. 7 to 7-septies"),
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

/** Le stesse voci per i documenti stampati. */
export const NATURE_STAMPA: Record<string, string> = {
  N1: tDoc("Escluse ex art. 15", "Excluded (art. 15)"),
  "N2.1": tDoc("Non soggette - artt. da 7 a 7-septies", "Not subject - arts. 7 to 7-septies"),
  "N2.2": tDoc("Non soggette - altri casi (es. forfettari)", "Not subject - other cases (e.g. flat-rate)"),
  "N3.1": tDoc("Non imponibili - esportazioni", "Non-taxable - exports"),
  "N3.2": tDoc("Non imponibili - cessioni intracomunitarie", "Non-taxable - intra-EU supplies"),
  "N3.3": tDoc("Non imponibili - cessioni verso San Marino", "Non-taxable - supplies to San Marino"),
  "N3.4": tDoc("Non imponibili - operazioni assimilate alle esportazioni", "Non-taxable - transactions treated as exports"),
  "N3.5": tDoc("Non imponibili - a seguito di dichiarazioni d'intento", "Non-taxable - declarations of intent"),
  "N3.6": tDoc("Non imponibili - altre operazioni", "Non-taxable - other transactions"),
  N4: tDoc("Esenti", "Exempt"),
  N5: tDoc("Regime del margine / IVA non esposta", "Margin scheme / VAT not shown"),
  "N6.1": tDoc("Reverse charge - rottami", "Reverse charge - scrap"),
  "N6.2": tDoc("Reverse charge - oro e argento", "Reverse charge - gold and silver"),
  "N6.3": tDoc("Reverse charge - subappalto edilizia", "Reverse charge - construction subcontracting"),
  "N6.4": tDoc("Reverse charge - cessione fabbricati", "Reverse charge - sale of buildings"),
  "N6.5": tDoc("Reverse charge - telefoni cellulari", "Reverse charge - mobile phones"),
  "N6.6": tDoc("Reverse charge - prodotti elettronici", "Reverse charge - electronic products"),
  "N6.7": tDoc("Reverse charge - comparto edile e settori connessi", "Reverse charge - construction and related sectors"),
  "N6.8": tDoc("Reverse charge - settore energetico", "Reverse charge - energy sector"),
  "N6.9": tDoc("Reverse charge - altri casi", "Reverse charge - other cases"),
  N7: tDoc("IVA assolta in altro stato UE", "VAT paid in another EU state"),
};

/** Descrizioni ufficiali in italiano, usate nell'XML FatturaPA. */
export const NATURE_IT: Record<string, string> = {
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

/** Le stesse voci per i documenti stampati. */
export const MODALITA_PAGAMENTO_STAMPA: Record<string, string> = {
  MP01: tDoc("Contanti", "Cash"),
  MP02: tDoc("Assegno", "Cheque"),
  MP03: tDoc("Assegno circolare", "Banker's draft"),
  MP05: tDoc("Bonifico", "Bank transfer"),
  MP08: tDoc("Carta di pagamento", "Payment card"),
  MP12: tDoc("RIBA", "RIBA"),
  MP19: tDoc("SEPA Direct Debit", "SEPA Direct Debit"),
  MP23: tDoc("PagoPA", "PagoPA"),
};

export const ALIQUOTE_IVA = [22, 10, 5, 4, 0];

export const TIPI_DOCUMENTO: Record<TipoDocumento, { label: string; stampa: string; plurale: string; nuovo: string }> = {
  preventivo: { label: t("Preventivo", "Quote"), stampa: tDoc("Preventivo", "Quote"), plurale: t("Preventivi", "Quotes"), nuovo: t("Nuovo preventivo", "New quote") },
  ddt: { label: t("DDT", "Delivery note"), stampa: tDoc("DDT", "Delivery note"), plurale: t("DDT", "Delivery notes"), nuovo: t("Nuovo DDT", "New delivery note") },
  fattura: { label: t("Fattura", "Invoice"), stampa: tDoc("Fattura", "Invoice"), plurale: t("Fatture", "Invoices"), nuovo: t("Nuova fattura", "New invoice") },
  nota_credito: { label: t("Nota di credito", "Credit note"), stampa: tDoc("Nota di credito", "Credit note"), plurale: t("Note di credito", "Credit notes"), nuovo: t("Nuova nota di credito", "New credit note") },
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
