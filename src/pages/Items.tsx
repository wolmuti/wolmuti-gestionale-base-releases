import { useState } from "react";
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
    await saveTextFile("articoli.csv", toCsv(list as never, [
      { key: "codice", label: "Codice" }, { key: "descrizione", label: "Descrizione" }, { key: "um", label: "UM" },
      { key: "prezzo", label: "Prezzo" }, { key: "costo", label: "Costo" }, { key: "aliquota_iva", label: "IVA %" },
      { key: "giacenza", label: "Giacenza" }, { key: "scorta_minima", label: "Scorta minima" },
    ]), { name: "CSV", extensions: ["csv"] });
  };

  if (edit) return <ItemForm item={edit} onClose={() => (setEdit(null), reload())} />;

  return (
    <>
      <h1>Articoli e servizi</h1>
      <ErrorBox error={error || loadErr} />
      <div className="toolbar">
        <input style={{ maxWidth: 320 }} placeholder="Cerca per codice o descrizione…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="spacer" />
        <button onClick={exportCsv}>Esporta CSV</button>
        <button className="primary" onClick={() => setEdit(emptyItem())}>+ Nuovo articolo</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Codice</th><th>Descrizione</th><th className="num">Prezzo</th><th className="num">IVA</th><th className="num">Giacenza</th><th /></tr></thead>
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
                    {i.gestione_magazzino ? <span className={`badge ${sotto ? "danger" : "ok"}`}>{qty(i.giacenza ?? 0)}</span> : <span className="muted">servizio</span>}
                  </td>
                  <td className="num">
                    <button className="small danger" onClick={async (e) => {
                      e.stopPropagation();
                      if (!(await confirmAsk(`Eliminare l'articolo ${i.codice} e i suoi movimenti?`))) return;
                      try { await deleteItem(i.id!); reload(); } catch (err) { setError(errMsg(err)); }
                    }}>Elimina</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {list?.length === 0 && <div className="empty">Nessun articolo. Aggiungi prodotti o servizi da usare nei documenti.</div>}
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
    if (!i.codice.trim() || !i.descrizione.trim()) return setError("Codice e descrizione sono obbligatori.");
    if (i.aliquota_iva === 0 && !i.natura) return setError("Con IVA 0% indica la natura dell'operazione.");
    try {
      const id = await saveItem({ ...i, natura: i.aliquota_iva === 0 ? i.natura : "" });
      const q = Number(iniziale.replace(",", "."));
      if (!item.id && q) await addStockMove({ item_id: id, data: today(), quantita: q, causale: "Giacenza iniziale", document_id: null, note: "" });
      onClose();
    } catch (e) {
      const m = errMsg(e);
      setError(m.includes("UNIQUE") ? "Esiste già un articolo con questo codice." : m);
    }
  };

  return (
    <>
      <h1>{i.id ? `${i.codice} - ${i.descrizione}` : "Nuovo articolo"}</h1>
      <ErrorBox error={error} />
      <div className="panel">
        <div className="grid">
          <Field label="Codice" value={i.codice} onChange={set("codice")} />
          <Field className="span2" label="Descrizione" value={i.descrizione} onChange={set("descrizione")} />
          <Field label="Unità di misura" value={i.um} onChange={set("um")} placeholder="PZ, KG, H…" />
          <Field label="Prezzo di vendita (€, IVA esclusa)" type="number" step="0.01" value={i.prezzo} onChange={set("prezzo")} />
          <Field label="Costo d'acquisto (€)" type="number" step="0.01" value={i.costo} onChange={set("costo")} />
          <Select label="Aliquota IVA" value={i.aliquota_iva} onChange={set("aliquota_iva")} options={ALIQUOTE_IVA.map((a) => [a, `${a}%`] as [number, string])} />
          {i.aliquota_iva === 0 ? (
            <Select label="Natura (IVA 0%)" value={i.natura} onChange={set("natura")} options={{ "": "— seleziona —", ...Object.fromEntries(Object.entries(NATURE).map(([k, v]) => [k, `${k} ${v}`])) }} />
          ) : <div />}
          <Select label="Tipo" value={i.gestione_magazzino} onChange={set("gestione_magazzino")} options={[[1, "Prodotto (gestito a magazzino)"], [0, "Servizio (senza magazzino)"]]} />
          {i.gestione_magazzino ? <Field label="Scorta minima" type="number" value={i.scorta_minima} onChange={set("scorta_minima")} /> : <div />}
          {!item.id && i.gestione_magazzino ? <Field label="Giacenza iniziale" type="number" value={iniziale} onChange={setIniziale} /> : <div />}
          <Select label="Fornitore abituale" value={i.fornitore_id ?? ""} onChange={(v) => setI({ ...i, fornitore_id: v ? Number(v) : null })} options={[["", "—"], ...(fornitori ?? []).map((f) => [f.id!, partyName(f)] as [number, string])]} />
          <label className="field span4">Note<textarea rows={2} value={i.note} onChange={(e) => set("note")(e.target.value)} /></label>
        </div>
      </div>
      <div className="toolbar">
        <button className="primary" onClick={save}>Salva</button>
        <button onClick={onClose}>Annulla</button>
      </div>
    </>
  );
}
