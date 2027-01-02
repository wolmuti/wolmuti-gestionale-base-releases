import { useEffect, useMemo, useState } from "react";
import { t } from "../i18n";
import { useNavigate, useParams } from "react-router-dom";
import { useCompany } from "../company";
import { ErrorBox, Field, Notice, Select, confirmAsk, errMsg, useLoad } from "../components/ui";
import { ALIQUOTE_IVA, MODALITA_PAGAMENTO, NATURE, STATI_SDI, TIPI_DOCUMENTO, fatturaSenzaIva, forfettarioConIva, type TipoDocumento } from "../lib/codes";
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
  const forfettario = fatturaSenzaIva(company);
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
      setNotice(t("documento_salvato"));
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
        setNotice(t("xml_salvato_in_caricalo_sul_portale", { path }));
        setDoc((await getDocument(sid))!);
      }
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const remove = async () => {
    if (!doc.id || !(await confirmAsk(t("eliminare", { tipo: info.label.toLowerCase(), numero: doc.numero, anno: doc.anno })))) return;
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
        <h1 style={{ margin: 0 }}>{info.label} {doc.numero ? `${doc.numero}/${doc.anno}` : t("nuovo")}</h1>
        <div className="spacer" />
        <button onClick={() => nav(`/documenti/${tipo}`)}>{t("elenco")}</button>
        {doc.id && <button onClick={() => nav(`/stampa/${doc.id}`)}>{t("stampa_pdf")}</button>}
        {doc.id && tipo === "preventivo" && <button onClick={() => convert("ddt")}>{t("crea_ddt")}</button>}
        {doc.id && (tipo === "preventivo" || tipo === "ddt") && <button onClick={() => convert("fattura")}>{t("crea_fattura")}</button>}
        {doc.id && tipo === "fattura" && <button onClick={() => convert("nota_credito")}>{t("crea_nota_di_credito")}</button>}
        {doc.id && isFattura && <button onClick={xml}>{t("genera_xml_fatturapa")}</button>}
        {doc.id && <button className="danger" onClick={remove}>{t("elimina")}</button>}
        <button className="primary" onClick={save}>{t("salva")}</button>
      </div>
      <ErrorBox error={error} />
      <Notice>{notice}</Notice>

      <div className="panel">
        <div className="grid">
          <Select className="span2" label={t("cliente")} value={doc.party_id || ""} onChange={pickParty}
            options={[["", t("seleziona_cliente")], ...(parties ?? []).map((p) => [p.id!, partyName(p)] as [number, string])]} />
          <Field label={t("data")} type="date" value={doc.data} onChange={(v) => update({ data: v })} />
          <Field label={t("numero_vuoto_automatico")} type="number" value={doc.numero || ""} onChange={(v) => update({ numero: Number(v) })} />
          {tipo === "preventivo" && (
            <Select label={t("stato")} value={doc.stato} onChange={(v) => update({ stato: v })} options={{ bozza: t("aperto_2"), inviato: t("inviato_2"), accettato: t("accettato_2"), rifiutato: t("rifiutato_2"), evaso: t("evaso_2") }} />
          )}
          {tipo === "fattura" && (
            <>
              <Select label={t("pagamento")} value={doc.modalita_pagamento} onChange={(v) => update({ modalita_pagamento: v })} options={MODALITA_PAGAMENTO} />
              <Field label={t("scadenza_pagamento")} type="date" value={doc.scadenza} onChange={(v) => update({ scadenza: v })} />
            </>
          )}
          {isFattura && doc.id && (
            <Select label={t("stato_invio_sdi")} value={doc.sdi_stato} onChange={async (v) => { await setSdiStato(doc.id!, v); update({ sdi_stato: v }); }} options={STATI_SDI} />
          )}
          {tipo === "nota_credito" && (
            <>
              <Field label={t("fattura_di_riferimento_n_anno")} value={ncNumero ?? ""} onChange={(v) => update({ fattura_collegata: `${v}|${ncData ?? ""}` })} />
              <Field label={t("data_fattura_di_riferimento")} type="date" value={ncData ?? ""} onChange={(v) => update({ fattura_collegata: `${ncNumero ?? ""}|${v}` })} />
            </>
          )}
          {tipo === "ddt" && (
            <>
              <Field label={t("causale_trasporto")} value={doc.trasporto_causale} onChange={(v) => update({ trasporto_causale: v })} />
              <Field label={t("numero_colli")} type="number" value={doc.trasporto_colli} onChange={(v) => update({ trasporto_colli: Number(v) })} />
              <Field label={t("aspetto_dei_beni")} value={doc.trasporto_aspetto} onChange={(v) => update({ trasporto_aspetto: v })} placeholder={t("es_scatole")} />
              <Select label={t("porto")} value={doc.trasporto_porto} onChange={(v) => update({ trasporto_porto: v })} options={{ "": "—", Franco: t("franco"), Assegnato: t("assegnato") }} />
            </>
          )}
          <Field className="span4" label={isFattura ? t("causale_compare_nella_fattura_elettronica") : t("oggetto_causale")} value={doc.causale} onChange={(v) => update({ causale: v })} />
        </div>
      </div>

      <div className="panel">
        <table className="lines">
          <thead>
            <tr><th style={{ width: 170 }}>{t("articolo")}</th><th>{t("descrizione")}</th><th style={{ width: 80 }}>{t("q_ta")}</th><th style={{ width: 60 }}>{t("um")}</th><th style={{ width: 100 }}>{t("prezzo")}</th><th style={{ width: 70 }}>{t("sc")}</th><th style={{ width: 150 }}>{t("iva")}</th><th className="num" style={{ width: 100 }}>{t("totale")}</th><th style={{ width: 30 }} /></tr>
          </thead>
          <tbody>
            {doc.lines.map((l, i) => (
              <tr key={i}>
                <td>
                  <select aria-label={t("articolo")} value={l.item_id ?? ""} onChange={(e) => pickItem(i, e.target.value)}>
                    <option value="">{t("libero")}</option>
                    {items?.map((it) => <option key={it.id} value={it.id}>{it.codice} - {it.descrizione}</option>)}
                  </select>
                </td>
                <td><input aria-label={t("descrizione")} value={l.descrizione} onChange={(e) => setLine(i, { descrizione: e.target.value })} /></td>
                <td><input aria-label={t("quantita")} type="number" value={l.quantita} onChange={(e) => setLine(i, { quantita: Number(e.target.value) })} /></td>
                <td><input aria-label={t("um")} value={l.um} onChange={(e) => setLine(i, { um: e.target.value })} /></td>
                <td><input aria-label={t("prezzo")} type="number" step="0.01" value={l.prezzo} onChange={(e) => setLine(i, { prezzo: Number(e.target.value) })} /></td>
                <td><input aria-label={t("sc")} type="number" value={l.sconto} onChange={(e) => setLine(i, { sconto: Number(e.target.value) })} /></td>
                <td>
                  <select aria-label={t("iva")} value={l.aliquota_iva ? String(l.aliquota_iva) : `0|${l.natura}`} onChange={(e) => {
                    const [a, n = ""] = e.target.value.split("|");
                    setLine(i, { aliquota_iva: Number(a), natura: n });
                  }}>
                    {ALIQUOTE_IVA.filter((a) => a > 0).map((a) => <option key={a} value={a}>{a}%</option>)}
                    {Object.keys(NATURE).map((n) => <option key={n} value={`0|${n}`} title={NATURE[n]}>0% {n}</option>)}
                    {!l.aliquota_iva && !l.natura && <option value="0|">{t("0_scegli_natura")}</option>}
                  </select>
                </td>
                <td className="num">{euro(lineTotal(l))}</td>
                <td><button className="small danger" title={t("rimuovi_riga")} aria-label={t("rimuovi_riga")} onClick={() => update({ lines: doc.lines.filter((_, j) => j !== i) })}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="toolbar" style={{ marginTop: 10 }}>
          <button onClick={() => update({ lines: [...doc.lines, emptyLine(...defaultIva)] })}>{t("aggiungi_riga")}</button>
        </div>
        {forfettarioConIva(company) && totals.groups.some((g) => g.natura === "N2.2") && <p className="badge warn">{t("righe_senza_iva_da_controllare")}</p>}
        <table className="totals">
          <tbody>
            {totals.groups.map((g) => (
              <tr key={`${g.aliquota}${g.natura}`}><td className="muted">{t("imponibile")} {g.aliquota ? `${g.aliquota}%` : g.natura}</td><td className="num">{euro(g.imponibile)}</td></tr>
            ))}
            <tr><td>{t("imponibile")}</td><td className="num">{euro(totals.imponibile)}</td></tr>
            <tr><td>{t("iva")}</td><td className="num">{euro(totals.iva)}</td></tr>
            <tr className="grand"><td>{t("totale")}</td><td className="num">{euro(totals.totale)}</td></tr>
          </tbody>
        </table>
        {isFattura && (
          <label className="check" style={{ marginTop: 10 }}>
            <input type="checkbox" checked={!!doc.bollo_virtuale} onChange={(e) => update({ bollo_virtuale: e.target.checked ? 1 : 0 })} />
            {t("imposta_di_bollo_virtuale_2")}
            {needsBollo(totals) && !doc.bollo_virtuale && <span className="badge warn">{t("consigliato_operazioni_senza_iva_oltre_77")}</span>}
          </label>
        )}
      </div>
      <div className="panel">
        <label className="field">{t("note_stampate_sul_documento")}<textarea rows={3} value={doc.note} onChange={(e) => update({ note: e.target.value })} /></label>
      </div>
    </>
  );
}
