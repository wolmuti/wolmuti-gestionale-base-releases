import { useState } from "react";
import { t } from "../i18n";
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
    if (!form.descrizione || !form.importo) return setError(t("Inserisci descrizione e importo.", "Enter description and amount."));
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
      <h1>{t("Scadenzario", "Due dates")}</h1>
      <ErrorBox error={error || loadErr} />
      <div className="cards">
        <div className="card"><div className="label">{t("Da incassare", "To collect")}</div><div className="value" style={{ color: "var(--ok)" }}>{euro(totIn)}</div></div>
        <div className="card"><div className="label">{t("Da pagare", "To pay")}</div><div className="value" style={{ color: "var(--danger)" }}>{euro(totOut)}</div></div>
        <div className="card"><div className="label">{t("Saldo previsto", "Expected balance")}</div><div className="value">{euro(totIn - totOut)}</div></div>
      </div>
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("Nuova scadenza", "New due date")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{t("Le scadenze delle fatture emesse vengono create automaticamente. Qui puoi aggiungere pagamenti a fornitori, F24, affitti e altri incassi.", "Due dates of issued invoices are created automatically. Here you can add supplier payments, taxes, rent and other receipts.")}</p>
        <div className="grid">
          <Select label={t("Tipo", "Type")} value={form.tipo} onChange={(v) => setForm({ ...form, tipo: v as Payment["tipo"] })} options={{ pagamento: t("Pagamento (uscita)", "Payment (outgoing)"), incasso: t("Incasso (entrata)", "Receipt (incoming)") }} />
          <Select label={t("Cliente / fornitore", "Customer / supplier")} value={form.party_id ?? ""} onChange={(v) => setForm({ ...form, party_id: v ? Number(v) : null })}
            options={[["", "—"], ...(parties ?? []).map((p) => [p.id!, partyName(p)] as [number, string])]} />
          <Field className="span2" label={t("Descrizione", "Description")} value={form.descrizione} onChange={(v) => setForm({ ...form, descrizione: v })} placeholder={t("es. Fattura fornitore 45/2026", "e.g. Supplier invoice 45/2026")} />
          <Field label={t("Scadenza", "Due date")} type="date" value={form.scadenza} onChange={(v) => setForm({ ...form, scadenza: v })} />
          <Field label={t("Importo (€)", "Amount (€)")} type="number" step="0.01" value={form.importo} onChange={(v) => setForm({ ...form, importo: Number(v) })} />
          <div style={{ display: "flex", alignItems: "flex-end" }}><button className="primary" onClick={add}>{t("Aggiungi", "Add")}</button></div>
        </div>
      </div>
      <div className="toolbar">
        <select style={{ width: 200 }} value={filtro} onChange={(e) => setFiltro(e.target.value as never)}>
          <option value="aperti">{t("Solo da saldare", "Only unpaid")}</option>
          <option value="tutti">{t("Tutte le scadenze", "All due dates")}</option>
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t("Scadenza", "Due date")}</th><th>{t("Tipo", "Type")}</th><th>{t("Descrizione", "Description")}</th><th>{t("Cliente / fornitore", "Customer / supplier")}</th><th className="num">{t("Importo", "Amount")}</th><th>{t("Stato", "Status")}</th><th /></tr></thead>
          <tbody>
            {list?.map((p) => {
              const scaduto = !p.pagato && p.scadenza < oggi;
              return (
                <tr key={p.id}>
                  <td>{dataIt(p.scadenza)}</td>
                  <td><span className={`badge ${p.tipo === "incasso" ? "ok" : "warn"}`}>{p.tipo === "incasso" ? t("incasso", "receipt") : t("pagamento", "payment")}</span></td>
                  <td>{p.descrizione}</td>
                  <td>{p.party_nome}</td>
                  <td className="num">{euro(p.importo)}</td>
                  <td>{p.pagato ? <span className="badge ok">{t("saldato il", "paid on")} {dataIt(p.data_pagamento)}</span> : scaduto ? <span className="badge danger">{t("scaduto", "overdue")}</span> : <span className="badge">{t("aperto", "open")}</span>}</td>
                  <td className="num">
                    <button className="small" onClick={async () => { await markPaid(p.id!, !p.pagato); reload(); }}>{p.pagato ? t("Riapri", "Reopen") : t("Segna saldato", "Mark as paid")}</button>{" "}
                    {!p.document_id && <button className="small danger" onClick={async () => { if (await confirmAsk(t("Eliminare la scadenza?", "Delete the due date?"))) { await deletePayment(p.id!); reload(); } }}>{t("Elimina", "Delete")}</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {list?.length === 0 && <div className="empty">{t("Nessuna scadenza.", "No due dates.")}</div>}
      </div>
    </>
  );
}
