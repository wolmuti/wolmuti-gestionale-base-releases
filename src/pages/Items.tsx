import { useState } from "react";
import { t } from "../i18n";
import { ErrorBox, Field, Select, confirmAsk, errMsg, useLoad } from "../components/ui";
import { ALIQUOTE_IVA, NATURE } from "../lib/codes";
import { toCsv } from "../lib/csv";
import { euro, qty, today } from "../lib/format";
import { saveTextFile } from "../lib/native";
import { addStockMove, deleteItem, listItems, listParties, saveItem } from "../lib/repo";
import { emptyItem, partyName, type Item } from "../lib/types";

export default function Items() {
  const [search, setSearch] = useState("");
  const [list, reload, loadErr] = useLoad(() => listItems(search), [search]);
  const [edit, setEdit] = useState<Item | null>(null);
  const [error, setError] = useState("");

  const exportCsv = async () => {
    if (!list) return;
    await saveTextFile(t("articoli.csv", "items.csv"), toCsv(list as never, [
      { key: "codice", label: t("Codice", "Code") }, { key: "descrizione", label: t("Descrizione", "Description") }, { key: "um", label: t("UM", "Unit") },
      { key: "prezzo", label: t("Prezzo", "Price") }, { key: "costo", label: t("Costo", "Cost") }, { key: "aliquota_iva", label: t("IVA %", "VAT %") },
      { key: "giacenza", label: t("Giacenza", "Stock") }, { key: "scorta_minima", label: t("Scorta minima", "Minimum stock") },
    ]), { name: "CSV", extensions: ["csv"] });
  };

  if (edit) return <ItemForm item={edit} onClose={() => (setEdit(null), reload())} />;

  return (
    <>
      <h1>{t("Articoli e servizi", "Items and services")}</h1>
      <ErrorBox error={error || loadErr} />
      <div className="toolbar">
        <input style={{ maxWidth: 320 }} placeholder={t("Cerca per codice o descrizione…", "Search by code or description…")} value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="spacer" />
        <button onClick={exportCsv}>{t("Esporta CSV", "Export CSV")}</button>
        <button className="primary" onClick={() => setEdit(emptyItem())}>{t("+ Nuovo articolo", "+ New item")}</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t("Codice", "Code")}</th><th>{t("Descrizione", "Description")}</th><th className="num">{t("Prezzo", "Price")}</th><th className="num">{t("IVA", "VAT")}</th><th className="num">{t("Giacenza", "Stock")}</th><th /></tr></thead>
          <tbody>
            {list?.map((i) => {
              const sotto = i.gestione_magazzino && (i.giacenza ?? 0) <= i.scorta_minima;
              return (
                <tr key={i.id} className="clickable" onClick={() => setEdit(i)}>
                  <td><strong>{i.codice}</strong></td>
                  <td>{i.descrizione}</td>
                  <td className="num">{euro(i.prezzo)} / {i.um}</td>
                  <td className="num">{i.aliquota_iva ? `${i.aliquota_iva}%` : i.natura}</td>
                  <td className="num">
                    {i.gestione_magazzino ? <span className={`badge ${sotto ? "danger" : "ok"}`}>{qty(i.giacenza ?? 0)}</span> : <span className="muted">{t("servizio", "service")}</span>}
                  </td>
                  <td className="num">
                    <button className="small danger" onClick={async (e) => {
                      e.stopPropagation();
                      if (!(await confirmAsk(t("Eliminare l'articolo {codice} e i suoi movimenti?", "Delete item {codice} and its movements?", { codice: i.codice })))) return;
                      try { await deleteItem(i.id!); reload(); } catch (err) { setError(errMsg(err)); }
                    }}>{t("Elimina", "Delete")}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {list?.length === 0 && <div className="empty">{t("Nessun articolo. Aggiungi prodotti o servizi da usare nei documenti.", "No items. Add products or services to use in documents.")}</div>}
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
    if (!i.codice.trim() || !i.descrizione.trim()) return setError(t("Codice e descrizione sono obbligatori.", "Code and description are required."));
    if (i.aliquota_iva === 0 && !i.natura) return setError(t("Con IVA 0% indica la natura dell'operazione.", "With 0% VAT choose the nature code."));
    try {
      const id = await saveItem({ ...i, natura: i.aliquota_iva === 0 ? i.natura : "" });
      const q = Number(iniziale.replace(",", "."));
      if (!item.id && q) await addStockMove({ item_id: id, data: today(), quantita: q, causale: t("Giacenza iniziale", "Opening stock"), document_id: null, note: "" });
      onClose();
    } catch (e) {
      const m = errMsg(e);
      setError(m.includes("UNIQUE") ? t("Esiste già un articolo con questo codice.", "An item with this code already exists.") : m);
    }
  };

  return (
    <>
      <h1>{i.id ? `${i.codice} - ${i.descrizione}` : t("Nuovo articolo", "New item")}</h1>
      <ErrorBox error={error} />
      <div className="panel">
        <div className="grid">
          <Field label={t("Codice", "Code")} value={i.codice} onChange={set("codice")} />
          <Field className="span2" label={t("Descrizione", "Description")} value={i.descrizione} onChange={set("descrizione")} />
          <Field label={t("Unità di misura", "Unit of measure")} value={i.um} onChange={set("um")} placeholder={t("PZ, KG, H…", "PCS, KG, H…")} />
          <Field label={t("Prezzo di vendita (€, IVA esclusa)", "Selling price (€, excl. VAT)")} type="number" step="0.01" value={i.prezzo} onChange={set("prezzo")} />
          <Field label={t("Costo d'acquisto (€)", "Purchase cost (€)")} type="number" step="0.01" value={i.costo} onChange={set("costo")} />
          <Select label={t("Aliquota IVA", "VAT rate")} value={i.aliquota_iva} onChange={set("aliquota_iva")} options={ALIQUOTE_IVA.map((a) => [a, `${a}%`] as [number, string])} />
          {i.aliquota_iva === 0 ? (
            <Select label={t("Natura (IVA 0%)", "Nature (0% VAT)")} value={i.natura} onChange={set("natura")} options={{ "": t("— seleziona —", "— select —"), ...Object.fromEntries(Object.entries(NATURE).map(([k, v]) => [k, `${k} ${v}`])) }} />
          ) : <div />}
          <Select label={t("Tipo", "Type")} value={i.gestione_magazzino} onChange={set("gestione_magazzino")} options={[[1, t("Prodotto (gestito a magazzino)", "Product (stock managed)")], [0, t("Servizio (senza magazzino)", "Service (no stock)")]]} />
          {i.gestione_magazzino ? <Field label={t("Scorta minima", "Minimum stock")} type="number" value={i.scorta_minima} onChange={set("scorta_minima")} /> : <div />}
          {!item.id && i.gestione_magazzino ? <Field label={t("Giacenza iniziale", "Opening stock")} type="number" value={iniziale} onChange={setIniziale} /> : <div />}
          <Select label={t("Fornitore abituale", "Usual supplier")} value={i.fornitore_id ?? ""} onChange={(v) => setI({ ...i, fornitore_id: v ? Number(v) : null })} options={[["", "—"], ...(fornitori ?? []).map((f) => [f.id!, partyName(f)] as [number, string])]} />
          <label className="field span4">{t("Note", "Notes")}<textarea rows={2} value={i.note} onChange={(e) => set("note")(e.target.value)} /></label>
        </div>
      </div>
      <div className="toolbar">
        <button className="primary" onClick={save}>{t("Salva", "Save")}</button>
        <button onClick={onClose}>{t("Annulla", "Cancel")}</button>
      </div>
    </>
  );
}
