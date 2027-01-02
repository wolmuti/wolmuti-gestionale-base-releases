// Lettura delle fatture elettroniche ricevute (FatturaPA, .xml o .xml.p7m).
// I file arrivano da altri: non ci si fida di dimensioni, struttura, numeri né lunghezza dei testi.
import { t } from "../i18n";
import { togliFirma } from "./p7m";
import { emptyParty, type Party } from "./types";

/** Lo SDI accetta file fino a 5 MB; in Base64 e con la firma possono crescere. */
export const MAX_BYTE = 12 * 1024 * 1024;
export const MAX_FILE = 300;

export interface RigaRicevuta {
  codice: string;
  descrizione: string;
  /** null se la fattura non indica una quantità (di solito servizi e spese). */
  quantita: number | null;
  um: string;
  /** Totale della riga senza IVA, già al netto degli sconti di riga. */
  totale: number;
  aliquota: number;
  /** Sconto, premio, abbuono o spesa accessoria. */
  accessoria: boolean;
}

export interface FatturaRicevuta {
  file: string;
  tipo: string;
  numero: string;
  data: string;
  divisa: string;
  fornitore: Party;
  /** Partita IVA e codice fiscale del destinatario. */
  destinatario: string[];
  scontoGenerale: boolean;
  righe: RigaRicevuta[];
}

/** Codici che non indicano il singolo prodotto: nomenclature doganali, appalti, carburanti. */
const TIPI_CODICE_GENERICI = /^(TARIC|NC|CPV|CARB|AIC|INTRASTAT)/i;

const figli = (e: Element, nome: string): Element[] =>
  Array.from(e.childNodes).filter((n): n is Element => n.nodeType === 1 && (n as Element).localName === nome);
function trova(e: Element, percorso: string): Element | undefined {
  let c: Element | undefined = e;
  for (const p of percorso.split("/")) c = c && figli(c, p)[0];
  return c;
}
const testo = (e: Element, percorso: string, max = 1000) =>
  // eslint-disable-next-line no-control-regex
  (trova(e, percorso)?.textContent ?? "").replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim().slice(0, max);

const nonValida = () => new Error(t("fattura_non_leggibile"));

function numero(s: string): number {
  if (!/^[+-]?\d{1,15}(\.\d{1,10})?$/.test(s)) throw nonValida();
  return Number(s);
}

/** Partita IVA o codice fiscale senza spazi né sigla della nazione, per i confronti. */
export function normId(s: string, nazione = "IT"): string {
  const x = s.replace(/[\s.-]/g, "").toUpperCase();
  return nazione && x.startsWith(nazione.toUpperCase()) && /^[A-Z]{2}\d/.test(x) ? x.slice(2) : x;
}

function decodifica(b: Uint8Array): string {
  const utf16 = b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : b[0] === 0xfe && b[1] === 0xff ? "utf-16be" : "";
  const inizio = new TextDecoder("windows-1252").decode(b.subarray(0, 200));
  const dichiarata = utf16 || (b[0] === 0xef ? "utf-8" : (inizio.match(/<\?xml[^>]*encoding\s*=\s*["']([\w.:-]+)["']/i)?.[1] ?? "utf-8"));
  try {
    return new TextDecoder(dichiarata).decode(b);
  } catch {
    return new TextDecoder().decode(b); // codifica sconosciuta
  }
}

function radice(xml: string): Element {
  // Le fatture non usano mai DTD o entità: rifiutarle evita file costruiti per bloccare il programma.
  if (/<!(DOCTYPE|ENTITY)/i.test(xml)) throw nonValida();
  let r: Element | null;
  try {
    r = new DOMParser().parseFromString(xml.trimStart(), "text/xml").documentElement;
  } catch {
    throw nonValida();
  }
  if (!r || r.getElementsByTagName("parsererror").length) throw nonValida();
  return r;
}

function anagrafica(e: Element): Party {
  const a = trova(e, "DatiAnagrafici");
  if (!a) throw nonValida();
  const nazione = (testo(a, "IdFiscaleIVA/IdPaese", 2) || testo(e, "Sede/Nazione", 2) || "IT").toUpperCase();
  const civico = testo(e, "Sede/NumeroCivico", 8);
  return {
    ...emptyParty("fornitore"),
    denominazione: testo(a, "Anagrafica/Denominazione", 80),
    nome: testo(a, "Anagrafica/Nome", 60),
    cognome: testo(a, "Anagrafica/Cognome", 60),
    piva: normId(testo(a, "IdFiscaleIVA/IdCodice", 28), nazione),
    cf: testo(a, "CodiceFiscale", 16).toUpperCase(),
    indirizzo: [testo(e, "Sede/Indirizzo", 60), civico].filter(Boolean).join(", "),
    cap: testo(e, "Sede/CAP", 5),
    comune: testo(e, "Sede/Comune", 60),
    provincia: testo(e, "Sede/Provincia", 2).toUpperCase(),
    nazione,
    telefono: testo(e, "Contatti/Telefono", 12),
    email: testo(e, "Contatti/Email", 256),
  };
}

function riga(e: Element): RigaRicevuta {
  const codici = figli(e, "CodiceArticolo").map((c) => ({ tipo: testo(c, "CodiceTipo", 35), valore: testo(c, "CodiceValore", 35) }))
    .filter((c) => c.valore && !TIPI_CODICE_GENERICI.test(c.tipo));
  const q = testo(e, "Quantita");
  const quantita = q ? numero(q) : null;
  const totale = testo(e, "PrezzoTotale");
  return {
    codice: (codici.find((c) => !/^(EAN|GTIN)/i.test(c.tipo)) ?? codici[0])?.valore ?? "",
    descrizione: testo(e, "Descrizione"),
    quantita,
    um: testo(e, "UnitaMisura", 10).toUpperCase(),
    totale: totale ? numero(totale) : numero(testo(e, "PrezzoUnitario")) * (quantita ?? 1),
    aliquota: numero(testo(e, "AliquotaIVA")),
    accessoria: !!testo(e, "TipoCessionePrestazione"),
  };
}

/** Legge un file: di solito una fattura, ma un file può contenerne più di una dello stesso fornitore. */
export function leggiFatture(file: string, byte: Uint8Array): FatturaRicevuta[] {
  if (byte.length > MAX_BYTE) throw new Error(t("fattura_troppo_grande"));
  let xml: Uint8Array;
  try {
    xml = togliFirma(byte);
  } catch {
    throw nonValida();
  }
  const r = radice(decodifica(xml));
  if (r.localName === "FatturaElettronicaSemplificata") throw new Error(t("fattura_semplificata_non_importabile"));
  if (r.localName !== "FatturaElettronica") throw new Error(t("file_non_e_una_fattura"));
  const cedente = trova(r, "FatturaElettronicaHeader/CedentePrestatore");
  const cessionario = trova(r, "FatturaElettronicaHeader/CessionarioCommittente/DatiAnagrafici");
  if (!cedente || !cessionario) throw nonValida();
  const fornitore = anagrafica(cedente);
  if (!fornitore.piva && !fornitore.cf) throw nonValida();
  const destinatario = [testo(cessionario, "IdFiscaleIVA/IdCodice", 28), testo(cessionario, "CodiceFiscale", 16)].filter(Boolean).map((x) => normId(x));
  const corpi = figli(r, "FatturaElettronicaBody");
  if (!corpi.length) throw nonValida();
  return corpi.map((b) => {
    const g = trova(b, "DatiGenerali/DatiGeneraliDocumento");
    const beni = trova(b, "DatiBeniServizi");
    if (!g || !beni) throw nonValida();
    const f: FatturaRicevuta = {
      file,
      tipo: testo(g, "TipoDocumento", 4),
      numero: testo(g, "Numero", 20),
      data: testo(g, "Data").slice(0, 10),
      divisa: testo(g, "Divisa", 3).toUpperCase() || "EUR",
      fornitore: { ...fornitore },
      destinatario,
      scontoGenerale: figli(g, "ScontoMaggiorazione").length > 0,
      righe: figli(beni, "DettaglioLinee").map(riga),
    };
    if (!f.numero || !/^\d{4}-\d\d-\d\d$/.test(f.data) || Number.isNaN(Date.parse(f.data))) throw nonValida();
    return f;
  });
}
