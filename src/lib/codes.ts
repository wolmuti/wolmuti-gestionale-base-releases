// Tabelle dei codici FatturaPA (specifiche tecniche AdE, schema FPR12).
export const REGIMI_FISCALI: Record<string, string> = {
  RF01: "Ordinario",
  RF02: "Contribuenti minimi",
  RF04: "Agricoltura e attività connesse e pesca",
  RF05: "Vendita sali e tabacchi",
  RF06: "Commercio fiammiferi",
  RF07: "Editoria",
  RF08: "Gestione servizi telefonia pubblica",
  RF09: "Rivendita documenti di trasporto pubblico e di sosta",
  RF10: "Intrattenimenti, giochi e altre attività",
  RF11: "Agenzie viaggi e turismo",
  RF12: "Agriturismo",
  RF13: "Vendite a domicilio",
  RF14: "Rivendita beni usati, oggetti d'arte, antiquariato",
  RF15: "Agenzie di vendite all'asta di oggetti d'arte",
  RF16: "IVA per cassa P.A.",
  RF17: "IVA per cassa",
  RF18: "Altro",
  RF19: "Regime forfettario",
  RF20: "Regime transfrontaliero di franchigia IVA",
  RF21: "Regime forfettario terzo settore (dal 2027)",
};

export const NATURE: Record<string, string> = {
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
  MP01: "Contanti",
  MP02: "Assegno",
  MP03: "Assegno circolare",
  MP05: "Bonifico",
  MP08: "Carta di pagamento",
  MP12: "RIBA",
  MP19: "SEPA Direct Debit",
  MP23: "PagoPA",
};

export const ALIQUOTE_IVA = [22, 10, 5, 4, 0];

export const TIPI_DOCUMENTO = {
  preventivo: { label: "Preventivo", plurale: "Preventivi" },
  ddt: { label: "DDT", plurale: "DDT" },
  fattura: { label: "Fattura", plurale: "Fatture" },
  nota_credito: { label: "Nota di credito", plurale: "Note di credito" },
} as const;

export type TipoDocumento = keyof typeof TIPI_DOCUMENTO;

export const STATI_SDI: Record<string, string> = {
  "": "Non generata",
  generata: "XML generato",
  inviata: "Inviata",
  consegnata: "Consegnata",
  scartata: "Scartata",
};

/** Etichetta e colore dello stato di un documento. */
export const STATI_DOCUMENTO: Record<string, [string, "" | "ok" | "warn" | "danger"]> = {
  bozza: ["aperto", ""],
  inviato: ["inviato", "warn"],
  accettato: ["accettato", "ok"],
  rifiutato: ["rifiutato", "danger"],
  evaso: ["evaso", "ok"],
  emesso: ["emesso", ""],
  emessa: ["emessa", "warn"],
  pagata: ["pagata", "ok"],
};
