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
    if (!form.item_id || !q) return setError(t("scegli_un_articolo_e_una_quantita"));
    const item = prodotti.find((i) => i.id === Number(form.item_id))!;
    // Rettifica: la quantità indicata è la nuova giacenza reale (inventario).
    const delta = form.tipo === "carico" ? Math.abs(q) : form.tipo === "scarico" ? -Math.abs(q) : q - (item.giacenza ?? 0);
    const causale = form.causale || { carico: t("carico"), scarico: t("scarico"), rettifica: t("rettifica_inventario") }[form.tipo]!;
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
      <h1>{t("movimenti_di_magazzino")}</h1>
      <ErrorBox error={error || loadErr} />
      <div className="panel">
        <div className="grid">
          <Select className="span2" label={t("articolo")} value={form.item_id} onChange={(v) => setForm({ ...form, item_id: v })}
            options={[["", t("seleziona")], ...prodotti.map((i) => [i.id!, `${i.codice} - ${i.descrizione} (${t("giacenza_2")} ${qty(i.giacenza ?? 0)})`] as [number, string])]} />
          <Select label={t("operazione")} value={form.tipo} onChange={(v) => setForm({ ...form, tipo: v })}
            options={{ carico: t("carico_acquisto_reso"), scarico: t("scarico_uso_interno_perdita"), rettifica: t("rettifica_inventario") }} />
          <Field label={form.tipo === "rettifica" ? t("giacenza_reale_contata") : t("quantita")} type="number" value={form.quantita} onChange={(v) => setForm({ ...form, quantita: v })} />
          <Field label={t("data")} type="date" value={form.data} onChange={(v) => setForm({ ...form, data: v })} />
          <Field label={t("causale")} value={form.causale} onChange={(v) => setForm({ ...form, causale: v })} placeholder={t("es_fattura_fornitore_n_12")} />
          <Field label={t("note")} value={form.note} onChange={(v) => setForm({ ...form, note: v })} />
          <div style={{ display: "flex", alignItems: "flex-end" }}><button className="primary" onClick={registra}>{t("registra_movimento")}</button></div>
        </div>
      </div>
      <div className="toolbar">
        <Select label={t("filtra_per_articolo")} value={filtro} onChange={setFiltro} options={[["", t("tutti_gli_articoli")], ...prodotti.map((i) => [i.id!, `${i.codice} - ${i.descrizione}`] as [number, string])]} />
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t("data")}</th><th>{t("articolo")}</th><th>{t("causale")}</th><th className="num">{t("quantita")}</th><th /></tr></thead>
          <tbody>
            {moves?.map((m) => (
              <tr key={m.id}>
                <td>{dataIt(m.data)}</td>
                <td>{m.item_codice} - {m.item_descrizione}</td>
                <td>{m.causale}{m.note && <span className="muted"> · {m.note}</span>}</td>
                <td className={`num ${m.quantita < 0 ? "bad" : "good"}`}>{m.quantita > 0 ? "+" : ""}{qty(m.quantita)}</td>
                <td className="num">
                  {!m.document_id && (
                    <button className="small danger" onClick={async () => {
                      if (await confirmAsk(t("eliminare_questo_movimento"))) { await deleteStockMove(m.id!); reload(); }
                    }}>{t("elimina")}</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {moves?.length === 0 && <div className="empty">{t("nessun_movimento_registrato")}</div>}
      </div>
    </>
  );
}
