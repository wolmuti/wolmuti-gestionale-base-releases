import { describe, expect, it } from "vitest";
import { computeTotals, lineTotal, needsBollo } from "../src/lib/totals";
import type { DocLine } from "../src/lib/types";

const l = (quantita: number, prezzo: number, aliquota_iva = 22, sconto = 0, natura = ""): DocLine => ({
  item_id: null, codice: "", descrizione: "x", quantita, um: "", prezzo, sconto, aliquota_iva, natura,
});

describe("totali", () => {
  it("sconto e arrotondamento di riga", () => {
    expect(lineTotal(l(3, 9.99, 22, 10))).toBe(26.97);
  });
  it("raggruppa per aliquota e calcola IVA sul gruppo", () => {
    const t = computeTotals([l(1, 100), l(2, 0.335), l(1, 50, 10), l(1, 20, 0, 0, "N2.2")]);
    expect(t.groups.map((g) => [g.aliquota, g.natura, g.imponibile, g.imposta])).toEqual([
      [22, "", 100.67, 22.15],
      [10, "", 50, 5],
      [0, "N2.2", 20, 0],
    ]);
    expect(t.imponibile).toBe(170.67);
    expect(t.iva).toBe(27.15);
    expect(t.totale).toBe(197.82);
  });
  it("bollo oltre 77,47 € senza IVA", () => {
    expect(needsBollo(computeTotals([l(1, 77.47, 0, 0, "N2.2")]))).toBe(false);
    expect(needsBollo(computeTotals([l(1, 77.48, 0, 0, "N2.2")]))).toBe(true);
    expect(needsBollo(computeTotals([l(1, 500)]))).toBe(false);
  });
});
