import { useEffect, useMemo, useState } from "react";
import { t } from "../i18n";
import { useNavigate, useParams } from "react-router-dom";
import { useCompany } from "../company";
import { ErrorBox, Field, Notice, Select, confirmAsk, errMsg, useLoad } from "../components/ui";
import { ALIQUOTE_IVA, MODALITA_PAGAMENTO, NATURE, STATI_SDI, TIPI_DOCUMENTO, type TipoDocumento } from "../lib/codes";
import { exportXml } from "../lib/einvoice";
import { addDays, euro } from "../lib/format";
import { saveTextFile } from "../lib/native";
import {
  convertDocument, deleteDocument, getDocument, listItems, listParties, newDocument, saveDocument, setSdiStato,
} from "../lib/repo";
import { computeTotals, lineTotal, needsBollo } from "../lib/totals";
import { partyName, type Doc, type DocLine } from "../lib/types";

const emptyLine = (aliquota = 22, natura = ""): DocLine => ({
  item_id: null, codice: "", descrizione: "", quantita: 1, um: "", prezzo: 0, sconto: 0, aliquota_iva: aliquota, natura,
});

export default function DocumentEditor() {
  const { tipo, id } = useParams() as { tipo: TipoDocumento; id: string };
  const nav = useNavigate();
  const { company } = useCompany();
  const forfettario = company.regime_fiscale === "RF19" || company.regime_fiscale === "RF02";
  const [doc, setDoc] = useState<Doc | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [parties] = useLoad(() => listParties("cliente"), []);
  const [items] = useLoad(() => listItems(), []);
  const info = TIPI_DOCUMENTO[tipo];

  useEffect(() => {
    setError("");
    setNotice("");
    if (id === "nuovo") setDoc(newDocument(tipo, null));
    else getDocument(Number(id)).then((d) => setDoc(d ?? null)).catch((e) => setError(errMsg(e)));
  }, [tipo, id]);

  const totals = useMemo(() => computeTotals(doc?.lines ?? []), [doc?.lines]);
  if (!doc) return <ErrorBox error={error} />;

  const update = (patch: Partial<Doc>) => setDoc({ ...doc, ...patch });
  const setLine = (i: number, patch: Partial<DocLine>) => update({ lines: doc.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  const defaultIva: [number, string] = forfettario ? [0, "N2.2"] : [22, ""];

  const pickParty = (v: string) => {
    const p = parties?.find((x) => x.id === Number(v));
    update({ party_id: Number(v), modalita_pagamento: p?.modalita_pagamento ?? doc.modalita_pagamento, scadenza: p ? addDays(doc.data, p.giorni_pagamento) : doc.scadenza });
  };

  const pickItem = (i: number, v: string) => {
    const it = items?.find((x) => x.id === Number(v));
    if (!it) return setLine(i, { item_id: null });
    setLine(i, {
      item_id: it.id!, codice: it.codice, descrizione: it.descrizione, um: it.um, prezzo: it.prezzo,
      aliquota_iva: forfettario ? 0 : it.aliquota_iva, natura: forfettario ? "N2.2" : it.natura,
    });
  };

  const save = async (): Promise<number | null> => {
    setError("");
    try {
      const copy = { ...doc, lines: doc.lines.filter((l) => l.descrizione.trim() || l.prezzo) };
      const newId = await saveDocument(copy);
      setNotice(t("Documento salvato.", "Document saved."));
      if (id === "nuovo") nav(`/documento/${tipo}/${newId}`, { replace: true });
      else setDoc((await getDocument(newId))!);
      return newId;
    } catch (e) {
      setError(errMsg(e));
      return null;
    }
  };

  const convert = async (to: TipoDocumento) => {
    const sid = await save();
    if (!sid) return;
    try {
      const nid = await convertDocument(sid, to);
      nav(`/documento/${to}/${nid}`);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const xml = async () => {
    const sid = await save();
    if (!sid) return;
    try {
      const path = await exportXml(sid, (name, content) => saveTextFile(name, content, { name: "FatturaPA XML", extensions: ["xml"] }));
      if (path) {
        setNotice(t('XML salvato in {path}. Caricalo sul portale "Fatture e Corrispettivi" dell\'Agenzia delle Entrate o invialo tramite il tuo intermediario.', 'XML saved to {path}. Upload it to the Revenue Agency "Fatture e Corrispettivi" portal or send it through your intermediary.', { path }));
        setDoc((await getDocument(sid))!);
      }
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const remove = async () => {
    if (!doc.id || !(await confirmAsk(t("Eliminare {tipo} {numero}/{anno}?", "Delete {tipo} {numero}/{anno}?", { tipo: info.label.toLowerCase(), numero: doc.numero, anno: doc.anno })))) return;
    try {
      await deleteDocument(doc.id);
      nav(`/documenti/${tipo}`);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const isFattura = tipo === "fattura" || tipo === "nota_credito";
  const [ncNumero, ncData] = doc.fattura_collegata.split("|");

  return (
    <>
      <div className="toolbar no-print">
        <h1 style={{ margin: 0 }}>{info.label} {doc.numero ? `${doc.numero}/${doc.anno}` : t("(nuovo)", "(new)")}</h1>
        <div className="spacer" />
        <button onClick={() => nav(`/documenti/${tipo}`)}>{t("← Elenco", "← List")}</button>
        {doc.id && <button onClick={() => nav(`/stampa/${doc.id}`)}>{t("Stampa / PDF", "Print / PDF")}</button>}
        {doc.id && tipo === "preventivo" && <button onClick={() => convert("ddt")}>{t("Crea DDT", "Create delivery note")}</button>}
        {doc.id && (tipo === "preventivo" || tipo === "ddt") && <button onClick={() => convert("fattura")}>{t("Crea fattura", "Create invoice")}</button>}
        {doc.id && tipo === "fattura" && <button onClick={() => convert("nota_credito")}>{t("Crea nota di credito", "Create credit note")}</button>}
        {doc.id && isFattura && <button onClick={xml}>{t("Genera XML FatturaPA", "Generate FatturaPA XML")}</button>}
        {doc.id && <button className="danger" onClick={remove}>{t("Elimina", "Delete")}</button>}
        <button className="primary" onClick={save}>{t("Salva", "Save")}</button>
      </div>
      <ErrorBox error={error} />
      <Notice>{notice}</Notice>

      <div className="panel">
        <div className="grid">
          <Select className="span2" label={t("Cliente", "Customer")} value={doc.party_id || ""} onChange={pickParty}
            options={[["", t("— seleziona cliente —", "— select customer —")], ...(parties ?? []).map((p) => [p.id!, partyName(p)] as [number, string])]} />
          <Field label={t("Data", "Date")} type="date" value={doc.data} onChange={(v) => update({ data: v })} />
          <Field label={t("Numero (vuoto = automatico)", "Number (empty = automatic)")} type="number" value={doc.numero || ""} onChange={(v) => update({ numero: Number(v) })} />
          {tipo === "preventivo" && (
            <Select label={t("Stato", "Status")} value={doc.stato} onChange={(v) => update({ stato: v })} options={{ bozza: t("Aperto", "Open"), inviato: t("Inviato", "Sent"), accettato: t("Accettato", "Accepted"), rifiutato: t("Rifiutato", "Rejected"), evaso: t("Evaso", "Fulfilled") }} />
          )}
          {tipo === "fattura" && (
            <>
              <Select label={t("Pagamento", "Payment")} value={doc.modalita_pagamento} onChange={(v) => update({ modalita_pagamento: v })} options={MODALITA_PAGAMENTO} />
              <Field label={t("Scadenza pagamento", "Payment due date")} type="date" value={doc.scadenza} onChange={(v) => update({ scadenza: v })} />
            </>
          )}
          {isFattura && doc.id && (
            <Select label={t("Stato invio SDI", "SDI status")} value={doc.sdi_stato} onChange={async (v) => { await setSdiStato(doc.id!, v); update({ sdi_stato: v }); }} options={STATI_SDI} />
          )}
          {tipo === "nota_credito" && (
            <>
              <Field label={t("Fattura di riferimento (n./anno)", "Referenced invoice (no./year)")} value={ncNumero ?? ""} onChange={(v) => update({ fattura_collegata: `${v}|${ncData ?? ""}` })} />
              <Field label={t("Data fattura di riferimento", "Referenced invoice date")} type="date" value={ncData ?? ""} onChange={(v) => update({ fattura_collegata: `${ncNumero ?? ""}|${v}` })} />
            </>
          )}
          {tipo === "ddt" && (
            <>
              <Field label={t("Causale trasporto", "Transport reason")} value={doc.trasporto_causale} onChange={(v) => update({ trasporto_causale: v })} />
              <Field label={t("Numero colli", "Number of packages")} type="number" value={doc.trasporto_colli} onChange={(v) => update({ trasporto_colli: Number(v) })} />
              <Field label={t("Aspetto dei beni", "Appearance of goods")} value={doc.trasporto_aspetto} onChange={(v) => update({ trasporto_aspetto: v })} placeholder={t("es. scatole", "e.g. boxes")} />
              <Select label={t("Porto", "Carriage")} value={doc.trasporto_porto} onChange={(v) => update({ trasporto_porto: v })} options={{ "": "—", Franco: t("Franco", "Paid"), Assegnato: t("Assegnato", "Forward") }} />
            </>
          )}
          <Field className="span4" label={isFattura ? t("Causale (compare nella fattura elettronica)", "Description (shown in the e-invoice)") : t("Oggetto / causale", "Subject / description")} value={doc.causale} onChange={(v) => update({ causale: v })} />
        </div>
      </div>

      <div className="panel">
        <table className="lines">
          <thead>
            <tr><th style={{ width: 170 }}>{t("Articolo", "Item")}</th><th>{t("Descrizione", "Description")}</th><th style={{ width: 80 }}>{t("Q.tà", "Qty")}</th><th style={{ width: 60 }}>{t("UM", "Unit")}</th><th style={{ width: 100 }}>{t("Prezzo", "Price")}</th><th style={{ width: 70 }}>{t("Sc. %", "Disc. %")}</th><th style={{ width: 150 }}>{t("IVA", "VAT")}</th><th className="num" style={{ width: 100 }}>{t("Totale", "Total")}</th><th style={{ width: 30 }} /></tr>
          </thead>
          <tbody>
            {doc.lines.map((l, i) => (
              <tr key={i}>
                <td>
                  <select value={l.item_id ?? ""} onChange={(e) => pickItem(i, e.target.value)}>
                    <option value="">{t("— libero —", "— free text —")}</option>
                    {items?.map((it) => <option key={it.id} value={it.id}>{it.codice} - {it.descrizione}</option>)}
                  </select>
                </td>
                <td><input value={l.descrizione} onChange={(e) => setLine(i, { descrizione: e.target.value })} /></td>
                <td><input type="number" value={l.quantita} onChange={(e) => setLine(i, { quantita: Number(e.target.value) })} /></td>
                <td><input value={l.um} onChange={(e) => setLine(i, { um: e.target.value })} /></td>
                <td><input type="number" step="0.01" value={l.prezzo} onChange={(e) => setLine(i, { prezzo: Number(e.target.value) })} /></td>
                <td><input type="number" value={l.sconto} onChange={(e) => setLine(i, { sconto: Number(e.target.value) })} /></td>
                <td>
                  <select value={l.aliquota_iva ? String(l.aliquota_iva) : `0|${l.natura}`} onChange={(e) => {
                    const [a, n = ""] = e.target.value.split("|");
                    setLine(i, { aliquota_iva: Number(a), natura: n });
                  }}>
                    {ALIQUOTE_IVA.filter((a) => a > 0).map((a) => <option key={a} value={a}>{a}%</option>)}
                    {Object.keys(NATURE).map((n) => <option key={n} value={`0|${n}`} title={NATURE[n]}>0% {n}</option>)}
                    {!l.aliquota_iva && !l.natura && <option value="0|">{t("0% (scegli natura)", "0% (choose nature)")}</option>}
                  </select>
                </td>
                <td className="num">{euro(lineTotal(l))}</td>
                <td><button className="small danger" title={t("Rimuovi riga", "Remove line")} onClick={() => update({ lines: doc.lines.filter((_, j) => j !== i) })}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="toolbar" style={{ marginTop: 10 }}>
          <button onClick={() => update({ lines: [...doc.lines, emptyLine(...defaultIva)] })}>{t("+ Aggiungi riga", "+ Add line")}</button>
        </div>
        <table className="totals">
          <tbody>
            {totals.groups.map((g) => (
              <tr key={`${g.aliquota}${g.natura}`}><td className="muted">{t("Imponibile", "Net amount")} {g.aliquota ? `${g.aliquota}%` : g.natura}</td><td className="num">{euro(g.imponibile)}</td></tr>
            ))}
            <tr><td>{t("Imponibile", "Net amount")}</td><td className="num">{euro(totals.imponibile)}</td></tr>
            <tr><td>{t("IVA", "VAT")}</td><td className="num">{euro(totals.iva)}</td></tr>
            <tr className="grand"><td>{t("Totale", "Total")}</td><td className="num">{euro(totals.totale)}</td></tr>
          </tbody>
        </table>
        {isFattura && (
          <label className="check" style={{ marginTop: 10 }}>
            <input type="checkbox" checked={!!doc.bollo_virtuale} onChange={(e) => update({ bollo_virtuale: e.target.checked ? 1 : 0 })} />
            {t("Imposta di bollo virtuale (2 €)", "Virtual stamp duty (€2)")}
            {needsBollo(totals) && !doc.bollo_virtuale && <span className="badge warn">{t("consigliato: operazioni senza IVA oltre 77,47 €", "recommended: VAT-free transactions over €77.47")}</span>}
          </label>
        )}
      </div>
      <div className="panel">
        <label className="field">{t("Note (stampate sul documento)", "Notes (printed on the document)")}<textarea rows={3} value={doc.note} onChange={(e) => update({ note: e.target.value })} /></label>
      </div>
    </>
  );
}
