import type { TipoDocumento } from "./codes";

export interface Company {
  denominazione: string;
  nome: string;
  cognome: string;
  piva: string;
  cf: string;
  indirizzo: string;
  cap: string;
  comune: string;
  provincia: string;
  nazione: string;
  regime_fiscale: string;
  /** Solo RF19: dal 2027 chi è tra 85.000 e 100.000 € resta forfettario per le imposte sui redditi, ma applica l'IVA. */
  forfettario_con_iva: boolean;
  rea_ufficio: string;
  rea_numero: string;
  telefono: string;
  email: string;
  pec: string;
  iban: string;
  banca: string;
  logo: string; // data URL
  colore: string;
  note_piede: string;
  progressivo_invio: number;
}

export const EMPTY_COMPANY: Company = {
  denominazione: "", nome: "", cognome: "", piva: "", cf: "", indirizzo: "", cap: "", comune: "",
  provincia: "", nazione: "IT", regime_fiscale: "RF01", forfettario_con_iva: false, rea_ufficio: "", rea_numero: "", telefono: "",
  email: "", pec: "", iban: "", banca: "", logo: "", colore: "#1c74bd", note_piede: "", progressivo_invio: 0,
};

export type PartyTipo = "cliente" | "fornitore" | "entrambi";

export interface Party {
  id?: number;
  tipo: PartyTipo;
  denominazione: string;
  nome: string;
  cognome: string;
  piva: string;
  cf: string;
  indirizzo: string;
  cap: string;
  comune: string;
  provincia: string;
  nazione: string;
  codice_destinatario: string;
  pec: string;
  email: string;
  telefono: string;
  iban: string;
  modalita_pagamento: string;
  giorni_pagamento: number;
  note: string;
}

export const emptyParty = (tipo: PartyTipo): Party => ({
  tipo, denominazione: "", nome: "", cognome: "", piva: "", cf: "", indirizzo: "", cap: "", comune: "",
  provincia: "", nazione: "IT", codice_destinatario: "", pec: "", email: "", telefono: "", iban: "",
  modalita_pagamento: "MP05", giorni_pagamento: 30, note: "",
});

export const partyName = (p: Pick<Party, "denominazione" | "nome" | "cognome">) =>
  p.denominazione || `${p.nome} ${p.cognome}`.trim();

export interface Item {
  id?: number;
  codice: string;
  descrizione: string;
  um: string;
  prezzo: number;
  costo: number;
  aliquota_iva: number;
  natura: string;
  gestione_magazzino: number;
  scorta_minima: number;
  fornitore_id: number | null;
  note: string;
  giacenza?: number;
}

export const emptyItem = (): Item => ({
  codice: "", descrizione: "", um: "PZ", prezzo: 0, costo: 0, aliquota_iva: 22, natura: "",
  gestione_magazzino: 1, scorta_minima: 0, fornitore_id: null, note: "",
});

export interface DocLine {
  id?: number;
  riga?: number;
  item_id: number | null;
  codice: string;
  descrizione: string;
  quantita: number;
  um: string;
  prezzo: number;
  sconto: number;
  aliquota_iva: number;
  natura: string;
}

export interface Doc {
  id?: number;
  tipo: TipoDocumento;
  numero: number;
  anno: number;
  data: string;
  party_id: number;
  stato: string;
  origine_id: number | null;
  causale: string;
  note: string;
  modalita_pagamento: string;
  scadenza: string;
  bollo_virtuale: number;
  fattura_collegata: string;
  trasporto_causale: string;
  trasporto_colli: number;
  trasporto_aspetto: string;
  trasporto_porto: string;
  imponibile: number;
  iva: number;
  totale: number;
  sdi_stato: string;
  sdi_file: string;
  lines: DocLine[];
  party_nome?: string;
}

export interface StockMove {
  id?: number;
  item_id: number;
  data: string;
  quantita: number;
  causale: string;
  document_id: number | null;
  note: string;
  item_codice?: string;
  item_descrizione?: string;
}

export interface Payment {
  id?: number;
  tipo: "incasso" | "pagamento";
  party_id: number | null;
  document_id: number | null;
  descrizione: string;
  scadenza: string;
  importo: number;
  pagato: number;
  data_pagamento: string;
  party_nome?: string;
}
