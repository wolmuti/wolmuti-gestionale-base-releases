import { useState } from "react";
import { ErrorBox, Field, Select, confirmAsk, errMsg, useLoad } from "../components/ui";
import { dataIt, euro, today } from "../lib/format";
import { deletePayment, listParties, listPayments, markPaid, savePayment } from "../lib/repo";
import { partyName, type Payment } from "../lib/types";

const empty = (): Payment => ({ tipo: "pagamento", party_id: null, document_id: null, descrizione: "", scadenza: today(), importo: 0, pagato: 0, data_pagamento: "" });

export default function Payments() {
  const [filtro, setFiltro] = useState<"aperti" | "tutti">("aperti");
  const [list, reload, loadErr] = useLoad(() => listPayments(filtro), [filtro]);
  const [parties] = useLoad(() => listParties(), []);
  const [form, setForm] = useState<Payment>(empty());
  const [error, setError] = useState("");
  const oggi = today();
  const totIn = (list ?? []).filter((p) => p.tipo === "incasso" && !p.pagato).reduce((s, p) => s + p.importo, 0);
  const totOut = (list ?? []).filter((p) => p.tipo === "pagamento" && !p.pagato).reduce((s, p) => s + p.importo, 0);

  const add = async () => {
    if (!form.descrizione || !form.importo) return setError("Inserisci descrizione e importo.");
    try {
      await savePayment(form);
      setForm(empty());
      setError("");
      reload();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <>
      <h1>Scadenzario</h1>
      <ErrorBox error={error || loadErr} />
      <div className="cards">
        <div className="card"><div className="label">Da incassare</div><div className="value" style={{ color: "var(--ok)" }}>{euro(totIn)}</div></div>
        <div className="card"><div className="label">Da pagare</div><div className="value" style={{ color: "var(--danger)" }}>{euro(totOut)}</div></div>
        <div className="card"><div className="label">Saldo previsto</div><div className="value">{euro(totIn - totOut)}</div></div>
      </div>
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Nuova scadenza</h2>
        <p className="muted" style={{ marginTop: 0 }}>Le scadenze delle fatture emesse vengono create automaticamente. Qui puoi aggiungere pagamenti a fornitori, F24, affitti e altri incassi.</p>
        <div className="grid">
          <Select label="Tipo" value={form.tipo} onChange={(v) => setForm({ ...form, tipo: v as Payment["tipo"] })} options={{ pagamento: "Pagamento (uscita)", incasso: "Incasso (entrata)" }} />
          <Select label="Cliente / fornitore" value={form.party_id ?? ""} onChange={(v) => setForm({ ...form, party_id: v ? Number(v) : null })}
            options={[["", "—"], ...(parties ?? []).map((p) => [p.id!, partyName(p)] as [number, string])]} />
          <Field className="span2" label="Descrizione" value={form.descrizione} onChange={(v) => setForm({ ...form, descrizione: v })} placeholder="es. Fattura fornitore 45/2026" />
          <Field label="Scadenza" type="date" value={form.scadenza} onChange={(v) => setForm({ ...form, scadenza: v })} />
          <Field label="Importo (€)" type="number" step="0.01" value={form.importo} onChange={(v) => setForm({ ...form, importo: Number(v) })} />
          <div style={{ display: "flex", alignItems: "flex-end" }}><button className="primary" onClick={add}>Aggiungi</button></div>
        </div>
      </div>
      <div className="toolbar">
        <select style={{ width: 200 }} value={filtro} onChange={(e) => setFiltro(e.target.value as never)}>
          <option value="aperti">Solo da saldare</option>
          <option value="tutti">Tutte le scadenze</option>
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Scadenza</th><th>Tipo</th><th>Descrizione</th><th>Cliente / fornitore</th><th className="num">Importo</th><th>Stato</th><th /></tr></thead>
          <tbody>
            {list?.map((p) => {
              const scaduto = !p.pagato && p.scadenza < oggi;
              return (
                <tr key={p.id}>
                  <td>{dataIt(p.scadenza)}</td>
                  <td><span className={`badge ${p.tipo === "incasso" ? "ok" : "warn"}`}>{p.tipo}</span></td>
                  <td>{p.descrizione}</td>
                  <td>{p.party_nome}</td>
                  <td className="num">{euro(p.importo)}</td>
                  <td>{p.pagato ? <span className="badge ok">saldato il {dataIt(p.data_pagamento)}</span> : scaduto ? <span className="badge danger">scaduto</span> : <span className="badge">aperto</span>}</td>
                  <td className="num">
                    <button className="small" onClick={async () => { await markPaid(p.id!, !p.pagato); reload(); }}>{p.pagato ? "Riapri" : "Segna saldato"}</button>{" "}
                    {!p.document_id && <button className="small danger" onClick={async () => { if (await confirmAsk("Eliminare la scadenza?")) { await deletePayment(p.id!); reload(); } }}>Elimina</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {list?.length === 0 && <div className="empty">Nessuna scadenza.</div>}
      </div>
    </>
  );
}
