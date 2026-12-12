import { useState } from "react";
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
    if (!form.item_id || !q) return setError("Scegli un articolo e una quantità.");
    const item = prodotti.find((i) => i.id === Number(form.item_id))!;
    // Rettifica: la quantità indicata è la nuova giacenza reale (inventario).
    const delta = form.tipo === "carico" ? Math.abs(q) : form.tipo === "scarico" ? -Math.abs(q) : q - (item.giacenza ?? 0);
    const causale = form.causale || { carico: "Carico", scarico: "Scarico", rettifica: "Rettifica inventario" }[form.tipo]!;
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
      <h1>Movimenti di magazzino</h1>
      <ErrorBox error={error || loadErr} />
      <div className="panel">
        <div className="grid">
          <Select className="span2" label="Articolo" value={form.item_id} onChange={(v) => setForm({ ...form, item_id: v })}
            options={[["", "— seleziona —"], ...prodotti.map((i) => [i.id!, `${i.codice} - ${i.descrizione} (giacenza ${qty(i.giacenza ?? 0)})`] as [number, string])]} />
          <Select label="Operazione" value={form.tipo} onChange={(v) => setForm({ ...form, tipo: v })}
            options={{ carico: "Carico (acquisto, reso)", scarico: "Scarico (uso interno, perdita)", rettifica: "Rettifica inventario" }} />
          <Field label={form.tipo === "rettifica" ? "Giacenza reale contata" : "Quantità"} type="number" value={form.quantita} onChange={(v) => setForm({ ...form, quantita: v })} />
          <Field label="Data" type="date" value={form.data} onChange={(v) => setForm({ ...form, data: v })} />
          <Field label="Causale" value={form.causale} onChange={(v) => setForm({ ...form, causale: v })} placeholder="es. Fattura fornitore n. 12" />
          <Field label="Note" value={form.note} onChange={(v) => setForm({ ...form, note: v })} />
          <div style={{ display: "flex", alignItems: "flex-end" }}><button className="primary" onClick={registra}>Registra movimento</button></div>
        </div>
      </div>
      <div className="toolbar">
        <Select label="Filtra per articolo" value={filtro} onChange={setFiltro} options={[["", "Tutti gli articoli"], ...prodotti.map((i) => [i.id!, `${i.codice} - ${i.descrizione}`] as [number, string])]} />
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Data</th><th>Articolo</th><th>Causale</th><th className="num">Quantità</th><th /></tr></thead>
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
                      if (await confirmAsk("Eliminare questo movimento?")) { await deleteStockMove(m.id!); reload(); }
                    }}>Elimina</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {moves?.length === 0 && <div className="empty">Nessun movimento registrato.</div>}
      </div>
    </>
  );
}
