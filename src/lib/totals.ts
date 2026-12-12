import { round2 } from "./format";
import type { DocLine } from "./types";

export const lineTotal = (l: Pick<DocLine, "quantita" | "prezzo" | "sconto">) =>
  round2(l.quantita * l.prezzo * (1 - (l.sconto || 0) / 100));

export interface VatGroup {
  aliquota: number;
  natura: string;
  imponibile: number;
  imposta: number;
}

export interface Totals {
  groups: VatGroup[];
  imponibile: number;
  iva: number;
  totale: number;
}

/** Raggruppa per aliquota/natura e calcola l'imposta sul totale di ciascun gruppo (come il riepilogo FatturaPA). */
export function computeTotals(lines: DocLine[]): Totals {
  const map = new Map<string, VatGroup>();
  for (const l of lines) {
    const natura = l.aliquota_iva === 0 ? l.natura : "";
    const key = `${l.aliquota_iva}|${natura}`;
    const g = map.get(key) ?? { aliquota: l.aliquota_iva, natura, imponibile: 0, imposta: 0 };
    g.imponibile = round2(g.imponibile + lineTotal(l));
    map.set(key, g);
  }
  const groups = [...map.values()].sort((a, b) => b.aliquota - a.aliquota || a.natura.localeCompare(b.natura));
  for (const g of groups) g.imposta = round2((g.imponibile * g.aliquota) / 100);
  const imponibile = round2(groups.reduce((s, g) => s + g.imponibile, 0));
  const iva = round2(groups.reduce((s, g) => s + g.imposta, 0));
  return { groups, imponibile, iva, totale: round2(imponibile + iva) };
}

/** Bollo virtuale da 2 € obbligatorio su operazioni senza IVA oltre 77,47 €. */
export function needsBollo(t: Totals): boolean {
  const esente = t.groups.filter((g) => g.aliquota === 0 && g.natura && !g.natura.startsWith("N6"));
  return esente.reduce((s, g) => s + g.imponibile, 0) > 77.47;
}
