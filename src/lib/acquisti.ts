// Importazione di articoli, costi e quantità dalle fatture ricevute dai fornitori.
import { tIt } from "../i18n";
import { ALIQUOTE_IVA } from "./codes";
import { getDb } from "./db";
import { normId, type FatturaRicevuta, type RigaRicevuta } from "./fatturaRicevuta";
import { round2 } from "./format";
import { getCompany, listItems, listParties, saveItem, saveParty } from "./repo";
import { emptyItem, partyName, type Item, type Party } from "./types";

/** Che cosa fare di una riga: creare un articolo, non importarla oppure usare un articolo che c'è già (il suo id). */
export type Scelta = "prodotto" | "servizio" | "salta" | number;

export type AvvisoRiga = "abbinamento" | "unita" | "iva";
export type AvvisoFattura = "destinatario" | "divisa" | "sconto";
/** Le fatture non "pronta" si mostrano ma non si importano. */
export type StatoFattura = "pronta" | "gia_importata" | "nota_credito" | "emessa";

export interface RigaProposta extends RigaRicevuta {
  scelta: Scelta;
  /** Quantità da caricare, modificabile (es. 1 confezione = 100 pezzi). */
  carico: number;
  /** Codice e descrizione del nuovo articolo. Codice vuoto: lo assegna il programma. */
  nuovoCodice: string;
  nuovaDescrizione: string;
  /** L'articolo è riconosciuto solo dal codice, con una descrizione diversa. */
  incerta: boolean;
}

export interface FatturaProposta {
  fattura: FatturaRicevuta;
  chiave: string;
  stato: StatoFattura;
  avvisi: AvvisoFattura[];
  righe: RigaProposta[];
}

export interface Opzioni {
  caricaMagazzino: boolean;
  aggiornaCosti: boolean;
  /** Ricarico % per il prezzo di vendita dei nuovi articoli; null = prezzo da compilare. */
  ricarico: number | null;
}

export interface FatturaImportata {
  id: number;
  fornitore: string;
  numero: string;
  data: string;
  movimenti: number;
}

const norm = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
const round4 = (n: number) => Math.round((n + Number.EPSILON) * 10000) / 10000;
const unita = (s: string) => {
  const u = s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return ["NR", "N", "NUM", "PEZZI", "PEZZO", "PCE", "PCS"].includes(u) ? "PZ" : u;
};

const idFornitore = (p: Party) => p.nazione.toUpperCase() + (normId(p.piva, p.nazione) || normId(p.cf));
export const chiaveFattura = (f: FatturaRicevuta) => [idFornitore(f.fornitore), f.numero.replace(/\s/g, "").toUpperCase(), f.data].join("|");

/** Costo di un'unità: il totale della riga (sconti compresi) diviso per la quantità caricata. */
export const costoUnitario = (r: Pick<RigaProposta, "totale" | "carico">) => (r.carico > 0 ? round4(r.totale / r.carico) : 0);

function trovaFornitore(parti: Party[], f: Party): Party | undefined {
  const piva = normId(f.piva, f.nazione);
  const cf = normId(f.cf);
  const stessa = parti.filter((p) => (p.nazione || "IT").toUpperCase() === f.nazione);
  return (piva && stessa.find((p) => normId(p.piva, f.nazione) === piva)) || (cf && stessa.find((p) => normId(p.cf) === cf)) || undefined;
}

interface Abbinamento {
  party_id: number;
  codice: string;
  descrizione: string;
  item_id: number;
}

/**
 * Cerca l'articolo di una riga, dal criterio più sicuro al meno sicuro. Un codice uguale al nostro non basta:
 * fornitori diversi usano gli stessi codici per cose diverse.
 */
function abbina(r: RigaRicevuta, fornitore: Party | undefined, noti: Abbinamento[], items: Item[]): { item: Item; incerta: boolean } | undefined {
  const codice = norm(r.codice);
  const desc = norm(r.descrizione);
  const item = (id: number) => items.find((i) => i.id === id);
  const miei = noti.filter((n) => n.party_id === fornitore?.id);
  const esatto = miei.find((n) => n.codice === codice && n.descrizione === desc);
  if (esatto && item(esatto.item_id)) return { item: item(esatto.item_id)!, incerta: false };
  if (codice) {
    const ids = new Set(miei.filter((n) => n.codice === codice).map((n) => n.item_id));
    const [id] = ids;
    if (ids.size === 1 && item(id)) return { item: item(id)!, incerta: true };
    const suo = items.find((i) => norm(i.codice) === codice && (norm(i.descrizione) === desc || (fornitore?.id && i.fornitore_id === fornitore.id)));
    if (suo) return { item: suo, incerta: norm(suo.descrizione) !== desc };
  }
  const uguali = items.filter((i) => norm(i.descrizione) === desc);
  return desc && uguali.length === 1 ? { item: uguali[0], incerta: false } : undefined;
}

/** Confronta le fatture lette con i dati del programma e propone che cosa fare di ogni riga. Non modifica nulla. */
export async function preparaImportazione(fatture: FatturaRicevuta[]): Promise<FatturaProposta[]> {
  const db = await getDb();
  const [company, items, parti, noti, gia] = [
    await getCompany(), await listItems(), await listParties(),
    await db.select<Abbinamento>("SELECT party_id, codice, descrizione, item_id FROM articoli_fornitore"),
    await db.select<{ chiave: string }>("SELECT chiave FROM fatture_acquisto"),
  ];
  const viste = new Set(gia.map((g) => g.chiave));
  const nostri = [company.piva, company.cf].filter(Boolean).map((x) => normId(x));
  return [...fatture].sort((a, b) => a.data.localeCompare(b.data)).map((f) => {
    const chiave = chiaveFattura(f);
    const stato: StatoFattura = [f.fornitore.piva, f.fornitore.cf].some((x) => x && nostri.includes(normId(x))) ? "emessa"
      : f.tipo === "TD04" ? "nota_credito"
      : viste.has(chiave) ? "gia_importata" : "pronta";
    if (stato === "pronta") viste.add(chiave);
    const avvisi: AvvisoFattura[] = [];
    if (nostri.length && !f.destinatario.some((d) => nostri.includes(d))) avvisi.push("destinatario");
    if (f.divisa !== "EUR") avvisi.push("divisa");
    if (f.scontoGenerale) avvisi.push("sconto");
    const fornitore = trovaFornitore(parti, f.fornitore);
    const righe = f.righe.map((r): RigaProposta => {
      const a = abbina(r, fornitore, noti, items);
      // Spese, sconti, righe solo descrittive e righe senza quantità di norma non sono articoli.
      const merce = !r.accessoria && r.quantita !== null && r.quantita > 0 && r.totale > 0 && !!r.descrizione;
      return {
        ...r, scelta: merce ? (a?.item.id ?? "prodotto") : "salta", incerta: !!a?.incerta, carico: r.quantita && r.quantita > 0 ? r.quantita : 1,
        nuovoCodice: r.codice, nuovaDescrizione: r.descrizione,
      };
    });
    return { fattura: f, chiave, stato, avvisi, righe };
  });
}

/** Cose da ricontrollare in una riga, secondo la scelta fatta. */
export function avvisiRiga(p: FatturaProposta, r: RigaProposta, items: Item[]): AvvisoRiga[] {
  const out: AvvisoRiga[] = [];
  if (typeof r.scelta === "number") {
    if (r.incerta) out.push("abbinamento");
    const i = items.find((x) => x.id === r.scelta);
    if (i && r.um && i.um && unita(i.um) !== unita(r.um)) out.push("unita");
  } else if (r.scelta !== "salta") {
    const c = norm(r.nuovoCodice);
    if (c && p.righe.some((x) => x !== r && (x.scelta === "prodotto" || x.scelta === "servizio") && norm(x.nuovoCodice) === c && norm(x.nuovaDescrizione) !== norm(r.nuovaDescrizione)))
      out.push("abbinamento");
    if (!ivaDiVendita(r)) out.push("iva");
  }
  return out;
}

/** L'IVA 0 di chi vende (forfettario, reverse charge…) non vale per la nostra vendita: in quel caso si parte dal 22%. */
const ivaDiVendita = (r: RigaRicevuta) => (r.aliquota > 0 && ALIQUOTE_IVA.includes(r.aliquota) ? r.aliquota : 0);

export const righeScelte = (p: FatturaProposta) => p.righe.filter((r) => r.scelta !== "salta");
export const righeValide = (p: FatturaProposta) =>
  righeScelte(p).every((r) => Number.isFinite(r.carico) && r.carico > 0 && (typeof r.scelta === "number" || !!r.nuovaDescrizione.trim()));

/** Articoli creati durante questa importazione (fornitore e codice, o descrizione, → id): righe uguali usano lo stesso articolo. */
export type Creati = Map<string, number>;

async function codiceLibero(voluto: string): Promise<string> {
  const db = await getDb();
  const usati = new Set((await db.select<{ codice: string }>("SELECT codice FROM items")).map((x) => norm(x.codice)));
  const base = voluto.trim();
  if (base && !usati.has(norm(base))) return base;
  for (let n = base ? 2 : 1; ; n++) {
    const c = base ? `${base}-${n}` : `ART-${String(n).padStart(4, "0")}`;
    if (!usati.has(norm(c))) return c;
  }
}

async function fornitorePer(f: Party): Promise<number> {
  const p = trovaFornitore(await listParties(), f);
  if (!p) return saveParty(f);
  if (p.tipo === "cliente") await saveParty({ ...p, tipo: "entrambi" });
  return p.id!;
}

/**
 * Importa una fattura. Prima articoli e costi, per ultima la fattura con i suoi carichi (un'istruzione sola, vedi
 * 004_fatture_acquisto.sql): se qualcosa si ferma a metà il magazzino non cambia e si può riprovare con lo stesso `creati`.
 * Restituisce false se intanto la fattura è stata importata da un'altra postazione.
 */
export async function importaFattura(p: FatturaProposta, o: Opzioni, creati: Creati): Promise<boolean> {
  const db = await getDb();
  if (p.stato !== "pronta" || !righeScelte(p).length || !righeValide(p)) return false;
  if ((await db.select("SELECT id FROM fatture_acquisto WHERE chiave = ?", [p.chiave])).length) return false;
  const { fattura: f } = p;
  const party = await fornitorePer(f.fornitore);
  const esistenti = new Map((await listItems()).map((i) => [i.id!, i]));
  const righe: { item_id: number; quantita: number; costo: number; carica: 0 | 1 }[] = [];
  const nuovi = new Set<number>();

  for (const r of righeScelte(p)) {
    let id: number;
    let magazzino: boolean;
    if (typeof r.scelta === "number") {
      id = r.scelta;
      magazzino = !!esistenti.get(id)?.gestione_magazzino;
    } else {
      const k = `${party}|${norm(r.nuovoCodice) || "=" + norm(r.nuovaDescrizione)}`;
      const costo = costoUnitario(r);
      const vendita = o.ricarico === null ? 0 : costo * (1 + o.ricarico / 100);
      const trovato = creati.get(k);
      if (trovato) id = trovato;
      else {
        id = await saveItem({
          ...emptyItem(), codice: await codiceLibero(r.nuovoCodice), descrizione: r.nuovaDescrizione.trim(), um: r.um || "PZ", costo,
          prezzo: vendita < 1 ? round4(vendita) : round2(vendita), aliquota_iva: ivaDiVendita(r) || 22,
          gestione_magazzino: r.scelta === "prodotto" ? 1 : 0, fornitore_id: party,
        });
        creati.set(k, id);
        nuovi.add(id);
      }
      magazzino = r.scelta === "prodotto";
    }
    righe.push({ item_id: id, quantita: r.carico, costo: costoUnitario(r), carica: magazzino && o.caricaMagazzino ? 1 : 0 });
    await db.execute(
      `INSERT INTO articoli_fornitore (party_id, codice, descrizione, item_id) VALUES (?, ?, ?, ?)
       ON CONFLICT(party_id, codice, descrizione) DO UPDATE SET item_id = excluded.item_id`,
      [party, norm(r.codice), norm(r.descrizione), id],
    );
  }

  for (const id of new Set(righe.map((r) => r.item_id))) {
    if (!o.aggiornaCosti && !nuovi.has(id)) continue;
    // Costo medio delle righe di questa fattura; una fattura più vecchia non sostituisce un costo più recente.
    const sue = righe.filter((r) => r.item_id === id && r.costo > 0);
    const q = sue.reduce((s, r) => s + r.quantita, 0);
    if (!q) continue;
    await db.execute(
      `UPDATE items SET costo = ? WHERE id = ? AND NOT EXISTS (
         SELECT 1 FROM fatture_acquisto f, json_each(f.righe) r WHERE f.data > ? AND json_extract(r.value, '$.item_id') = items.id)`,
      [round4(sue.reduce((s, r) => s + r.costo * r.quantita, 0) / q), id, f.data],
    );
  }

  const nome = partyName(f.fornitore);
  const r = await db.execute(
    `INSERT INTO fatture_acquisto (chiave, party_id, fornitore, numero, data, causale, righe) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(chiave) DO NOTHING`,
    [p.chiave, party, nome, f.numero, f.data, tIt("fattura_fornitore_causale", { numero: f.numero, fornitore: nome }), JSON.stringify(righe)],
  );
  return r.rowsAffected > 0;
}

export async function listFattureImportate(limit = 200): Promise<FatturaImportata[]> {
  const db = await getDb();
  return db.select<FatturaImportata>(
    `SELECT f.id, f.fornitore, f.numero, f.data, (SELECT COUNT(*) FROM stock_moves m WHERE m.fattura_acquisto_id = f.id) AS movimenti
     FROM fatture_acquisto f ORDER BY f.id DESC LIMIT ${limit}`,
  );
}

/** Toglie la fattura e i suoi carichi di magazzino; articoli e costi restano. */
export async function annullaImportazione(id: number) {
  const db = await getDb();
  await db.execute("DELETE FROM fatture_acquisto WHERE id = ?", [id]);
}
