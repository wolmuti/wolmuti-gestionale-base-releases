import { useState } from "react";
import { t } from "../i18n";
import { ErrorBox, Field, Select, confirmAsk, errMsg, useLoad } from "../components/ui";
import { dataIt, qty, today } from "../lib/format";
import { addStockMove, deleteStockMove, listItems, listStockMoves } from "../lib/repo";

export default function Stock() {
  const [items] = useLoad(() => listItems(), []);
  const [filtro, setFiltro] = useState("");
  const [moves, reload, loadErr] = useLoad(() => listStockMoves(filtro ? Number(filtro) : undefined), [filtro]);
  const [form, setForm] = useState({ item_id: "", tipo: "carico", quantita: "", data: today(), causale: "", note: "" });
  const [error, setError] = useState("");
  const prodotti = (items ?? []).filter((i) => i.gestione_magazzino);

  const registra = async () => {
    const q = Number(form.quantita.replace(",", "."));
    if (!form.item_id || !q) return setError(t("Scegli un articolo e una quantità.", "Choose an item and a quantity."));
    const item = prodotti.find((i) => i.id === Number(form.item_id))!;
    // Rettifica: la quantità indicata è la nuova giacenza reale (inventario).
    const delta = form.tipo === "carico" ? Math.abs(q) : form.tipo === "scarico" ? -Math.abs(q) : q - (item.giacenza ?? 0);
    const causale = form.causale || { carico: t("Carico", "Stock in"), scarico: t("Scarico", "Stock out"), rettifica: t("Rettifica inventario", "Inventory adjustment") }[form.tipo]!;
    try {
      await addStockMove({ item_id: item.id!, data: form.data, quantita: delta, causale, document_id: null, note: form.note });
      setForm({ ...form, quantita: "", causale: "", note: "" });
      setError("");
      reload();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <>
      <h1>{t("Movimenti di magazzino", "Stock movements")}</h1>
      <ErrorBox error={error || loadErr} />
      <div className="panel">
        <div className="grid">
          <Select className="span2" label={t("Articolo", "Item")} value={form.item_id} onChange={(v) => setForm({ ...form, item_id: v })}
            options={[["", t("— seleziona —", "— select —")], ...prodotti.map((i) => [i.id!, `${i.codice} - ${i.descrizione} (${t("giacenza", "stock")} ${qty(i.giacenza ?? 0)})`] as [number, string])]} />
          <Select label={t("Operazione", "Operation")} value={form.tipo} onChange={(v) => setForm({ ...form, tipo: v })}
            options={{ carico: t("Carico (acquisto, reso)", "Stock in (purchase, return)"), scarico: t("Scarico (uso interno, perdita)", "Stock out (internal use, loss)"), rettifica: t("Rettifica inventario", "Inventory adjustment") }} />
          <Field label={form.tipo === "rettifica" ? t("Giacenza reale contata", "Actual counted stock") : t("Quantità", "Quantity")} type="number" value={form.quantita} onChange={(v) => setForm({ ...form, quantita: v })} />
          <Field label={t("Data", "Date")} type="date" value={form.data} onChange={(v) => setForm({ ...form, data: v })} />
          <Field label={t("Causale", "Reason")} value={form.causale} onChange={(v) => setForm({ ...form, causale: v })} placeholder={t("es. Fattura fornitore n. 12", "e.g. Supplier invoice no. 12")} />
          <Field label={t("Note", "Notes")} value={form.note} onChange={(v) => setForm({ ...form, note: v })} />
          <div style={{ display: "flex", alignItems: "flex-end" }}><button className="primary" onClick={registra}>{t("Registra movimento", "Record movement")}</button></div>
        </div>
      </div>
      <div className="toolbar">
        <Select label={t("Filtra per articolo", "Filter by item")} value={filtro} onChange={setFiltro} options={[["", t("Tutti gli articoli", "All items")], ...prodotti.map((i) => [i.id!, `${i.codice} - ${i.descrizione}`] as [number, string])]} />
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t("Data", "Date")}</th><th>{t("Articolo", "Item")}</th><th>{t("Causale", "Reason")}</th><th className="num">{t("Quantità", "Quantity")}</th><th /></tr></thead>
          <tbody>
            {moves?.map((m) => (
              <tr key={m.id}>
                <td>{dataIt(m.data)}</td>
                <td>{m.item_codice} - {m.item_descrizione}</td>
                <td>{m.causale}{m.note && <span className="muted"> · {m.note}</span>}</td>
                <td className="num" style={{ color: m.quantita < 0 ? "var(--danger)" : "var(--ok)" }}>{m.quantita > 0 ? "+" : ""}{qty(m.quantita)}</td>
                <td className="num">
                  {!m.document_id && (
                    <button className="small danger" onClick={async () => {
                      if (await confirmAsk(t("Eliminare questo movimento?", "Delete this movement?"))) { await deleteStockMove(m.id!); reload(); }
                    }}>{t("Elimina", "Delete")}</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {moves?.length === 0 && <div className="empty">{t("Nessun movimento registrato.", "No movements recorded.")}</div>}
      </div>
    </>
  );
}
