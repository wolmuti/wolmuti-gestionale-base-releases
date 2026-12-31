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
    if (!form.descrizione || !form.importo) return setError(t("inserisci_descrizione_e_importo"));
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
      <h1>{t("scadenzario")}</h1>
      <ErrorBox error={error || loadErr} />
      <div className="cards">
        <div className="card"><div className="label">{t("da_incassare")}</div><div className="value good">{euro(totIn)}</div></div>
        <div className="card"><div className="label">{t("da_pagare")}</div><div className="value bad">{euro(totOut)}</div></div>
        <div className="card"><div className="label">{t("saldo_previsto")}</div><div className="value">{euro(totIn - totOut)}</div></div>
      </div>
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("nuova_scadenza")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{t("le_scadenze_delle_fatture_emesse_vengono")}</p>
        <div className="grid">
          <Select label={t("tipo")} value={form.tipo} onChange={(v) => setForm({ ...form, tipo: v as Payment["tipo"] })} options={{ pagamento: t("pagamento_uscita"), incasso: t("incasso_entrata") }} />
          <Select label={t("cliente_fornitore")} value={form.party_id ?? ""} onChange={(v) => setForm({ ...form, party_id: v ? Number(v) : null })}
            options={[["", "—"], ...(parties ?? []).map((p) => [p.id!, partyName(p)] as [number, string])]} />
          <Field className="span2" label={t("descrizione")} value={form.descrizione} onChange={(v) => setForm({ ...form, descrizione: v })} placeholder={t("es_fattura_fornitore_45_2026")} />
          <Field label={t("scadenza")} type="date" value={form.scadenza} onChange={(v) => setForm({ ...form, scadenza: v })} />
          <Field label={t("importo")} type="number" step="0.01" value={form.importo} onChange={(v) => setForm({ ...form, importo: Number(v) })} />
          <div style={{ display: "flex", alignItems: "flex-end" }}><button className="primary" onClick={add}>{t("aggiungi")}</button></div>
        </div>
      </div>
      <div className="toolbar">
        <select aria-label={t("mostra")} style={{ width: 220 }} value={filtro} onChange={(e) => setFiltro(e.target.value as never)}>
          <option value="aperti">{t("solo_da_saldare")}</option>
          <option value="tutti">{t("tutte_le_scadenze")}</option>
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t("scadenza")}</th><th>{t("tipo")}</th><th>{t("descrizione")}</th><th>{t("cliente_fornitore")}</th><th className="num">{t("importo_2")}</th><th>{t("stato")}</th><th /></tr></thead>
          <tbody>
            {list?.map((p) => {
              const scaduto = !p.pagato && p.scadenza < oggi;
              return (
                <tr key={p.id}>
                  <td>{dataIt(p.scadenza)}</td>
                  <td><span className={`badge ${p.tipo === "incasso" ? "ok" : "warn"}`}>{p.tipo === "incasso" ? t("incasso") : t("pagamento_2")}</span></td>
                  <td>{p.descrizione}</td>
                  <td>{p.party_nome}</td>
                  <td className="num">{euro(p.importo)}</td>
                  <td>{p.pagato ? <span className="badge ok">{t("saldato_il")} {dataIt(p.data_pagamento)}</span> : scaduto ? <span className="badge danger">{t("scaduto")}</span> : <span className="badge">{t("aperto")}</span>}</td>
                  <td className="num">
                    <button className="small" onClick={async () => { await markPaid(p.id!, !p.pagato); reload(); }}>{p.pagato ? t("riapri") : t("segna_saldato")}</button>{" "}
                    {!p.document_id && <button className="small danger" onClick={async () => { if (await confirmAsk(t("eliminare_la_scadenza"))) { await deletePayment(p.id!); reload(); } }}>{t("elimina")}</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {list?.length === 0 && <div className="empty">{t("nessuna_scadenza")}</div>}
      </div>
    </>
  );
}
