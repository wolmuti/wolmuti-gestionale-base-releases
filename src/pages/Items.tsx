import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { t } from "../i18n";
import { ErrorBox, Field, Select, confirmAsk, errMsg, useLoad } from "../components/ui";
import { ALIQUOTE_IVA, NATURE } from "../lib/codes";
import { toCsv } from "../lib/csv";
import { euro, qty, today } from "../lib/format";
import { saveTextFile } from "../lib/native";
import { addStockMove, deleteItem, listItems, listParties, saveItem } from "../lib/repo";
import { emptyItem, partyName, type Item } from "../lib/types";

export default function Items() {
  const nav = useNavigate();
  const [search, setSearch] = useState("");
  const [list, reload, loadErr] = useLoad(() => listItems(search), [search]);
  const [edit, setEdit] = useState<Item | null>(null);
  const [error, setError] = useState("");

  const exportCsv = async () => {
    if (!list) return;
    await saveTextFile(t("articoli_csv"), toCsv(list as never, [
      { key: "codice", label: t("codice") }, { key: "descrizione", label: t("descrizione") }, { key: "um", label: t("um") },
      { key: "prezzo", label: t("prezzo") }, { key: "costo", label: t("costo") }, { key: "aliquota_iva", label: t("iva_2") },
      { key: "giacenza", label: t("giacenza") }, { key: "scorta_minima", label: t("scorta_minima") },
    ]), { name: "CSV", extensions: ["csv"] });
  };

  if (edit) return <ItemForm item={edit} onClose={() => (setEdit(null), reload())} />;

  return (
    <>
      <h1>{t("articoli_e_servizi")}</h1>
      <ErrorBox error={error || loadErr} />
      <div className="toolbar">
        <input style={{ maxWidth: 320 }} aria-label={t("cerca_per_codice_o_descrizione")} placeholder={t("cerca_per_codice_o_descrizione")} value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="spacer" />
        <button onClick={exportCsv}>{t("esporta_csv")}</button>
        <button onClick={() => nav("/articoli/importa")}>{t("importa_da_fatture")}</button>
        <button className="primary" onClick={() => setEdit(emptyItem())}>{t("nuovo_articolo")}</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t("codice")}</th><th>{t("descrizione")}</th><th className="num">{t("prezzo")}</th><th className="num">{t("iva")}</th><th className="num">{t("giacenza")}</th><th /></tr></thead>
          <tbody>
            {list?.map((i) => {
              const sotto = i.gestione_magazzino && (i.giacenza ?? 0) <= i.scorta_minima;
              return (
                <tr key={i.id} className="clickable" onClick={() => setEdit(i)}>
                  <td><button className="link"><strong>{i.codice}</strong></button></td>
                  <td>{i.descrizione}</td>
                  <td className="num">{euro(i.prezzo)} / {i.um}</td>
                  <td className="num">{i.aliquota_iva ? `${i.aliquota_iva}%` : i.natura}</td>
                  <td className="num">
                    {i.gestione_magazzino ? <span className={`badge ${sotto ? "danger" : "ok"}`}>{qty(i.giacenza ?? 0)}</span> : <span className="muted">{t("servizio")}</span>}
                  </td>
                  <td className="num">
                    <button className="small danger" onClick={async (e) => {
                      e.stopPropagation();
                      if (!(await confirmAsk(t("eliminare_l_articolo_e_i_suoi", { codice: i.codice })))) return;
                      try { await deleteItem(i.id!); reload(); } catch (err) { setError(errMsg(err)); }
                    }}>{t("elimina")}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {list?.length === 0 && <div className="empty">{t("nessun_articolo_aggiungi_prodotti_o_servizi")}</div>}
      </div>
    </>
  );
}

function ItemForm({ item, onClose }: { item: Item; onClose: () => void }) {
  const [i, setI] = useState(item);
  const [iniziale, setIniziale] = useState("");
  const [error, setError] = useState("");
  const [fornitori] = useLoad(() => listParties("fornitore"), []);
  const num = new Set(["prezzo", "costo", "aliquota_iva", "scorta_minima", "gestione_magazzino"]);
  const set = (k: keyof Item) => (v: string) => setI({ ...i, [k]: num.has(k) ? Number(v.replace(",", ".")) : v });

  const save = async () => {
    if (!i.codice.trim() || !i.descrizione.trim()) return setError(t("codice_e_descrizione_sono_obbligatori"));
    if (i.aliquota_iva === 0 && !i.natura) return setError(t("con_iva_0_indica_la_natura"));
    try {
      const id = await saveItem({ ...i, natura: i.aliquota_iva === 0 ? i.natura : "" });
      const q = Number(iniziale.replace(",", "."));
      if (!item.id && q) await addStockMove({ item_id: id, data: today(), quantita: q, causale: t("giacenza_iniziale"), document_id: null, note: "" });
      onClose();
    } catch (e) {
      const m = errMsg(e);
      setError(m.includes("UNIQUE") ? t("esiste_gia_un_articolo_con_questo") : m);
    }
  };

  return (
    <>
      <h1>{i.id ? `${i.codice} - ${i.descrizione}` : t("nuovo_articolo_2")}</h1>
      <ErrorBox error={error} />
      <div className="panel">
        <div className="grid">
          <Field label={t("codice")} value={i.codice} onChange={set("codice")} />
          <Field className="span2" label={t("descrizione")} value={i.descrizione} onChange={set("descrizione")} />
          <Field label={t("unita_di_misura")} value={i.um} onChange={set("um")} placeholder={t("pz_kg_h")} />
          <Field label={t("prezzo_di_vendita_iva_esclusa")} type="number" step="0.01" value={i.prezzo} onChange={set("prezzo")} />
          <Field label={t("costo_d_acquisto")} type="number" step="0.01" value={i.costo} onChange={set("costo")} />
          <Select label={t("aliquota_iva")} value={i.aliquota_iva} onChange={set("aliquota_iva")} options={ALIQUOTE_IVA.map((a) => [a, `${a}%`] as [number, string])} />
          {i.aliquota_iva === 0 ? (
            <Select label={t("natura_iva_0")} value={i.natura} onChange={set("natura")} options={{ "": t("seleziona"), ...Object.fromEntries(Object.entries(NATURE).map(([k, v]) => [k, `${k} ${v}`])) }} />
          ) : <div />}
          <Select label={t("tipo")} value={i.gestione_magazzino} onChange={set("gestione_magazzino")} options={[[1, t("prodotto_gestito_a_magazzino")], [0, t("servizio_senza_magazzino")]]} />
          {i.gestione_magazzino ? <Field label={t("scorta_minima")} type="number" value={i.scorta_minima} onChange={set("scorta_minima")} /> : <div />}
          {!item.id && i.gestione_magazzino ? <Field label={t("giacenza_iniziale")} type="number" value={iniziale} onChange={setIniziale} /> : <div />}
          <Select label={t("fornitore_abituale")} value={i.fornitore_id ?? ""} onChange={(v) => setI({ ...i, fornitore_id: v ? Number(v) : null })} options={[["", "—"], ...(fornitori ?? []).map((f) => [f.id!, partyName(f)] as [number, string])]} />
          <label className="field span4">{t("note")}<textarea rows={2} value={i.note} onChange={(e) => set("note")(e.target.value)} /></label>
        </div>
      </div>
      <div className="toolbar">
        <button className="primary" onClick={save}>{t("salva")}</button>
        <button onClick={onClose}>{t("annulla")}</button>
      </div>
    </>
  );
}
