import { useEffect, useMemo, useState } from "react";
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
      setNotice("Documento salvato.");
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
        setNotice(`XML salvato in ${path}. Caricalo sul portale "Fatture e Corrispettivi" dell'Agenzia delle Entrate o inviarlo tramite il tuo intermediario.`);
        setDoc((await getDocument(sid))!);
      }
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const remove = async () => {
    if (!doc.id || !(await confirmAsk(`Eliminare ${info.label.toLowerCase()} ${doc.numero}/${doc.anno}?`))) return;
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
        <h1 style={{ margin: 0 }}>{info.label} {doc.numero ? `${doc.numero}/${doc.anno}` : "(nuovo)"}</h1>
        <div className="spacer" />
        <button onClick={() => nav(`/documenti/${tipo}`)}>← Elenco</button>
        {doc.id && <button onClick={() => nav(`/stampa/${doc.id}`)}>Stampa / PDF</button>}
        {doc.id && tipo === "preventivo" && <button onClick={() => convert("ddt")}>Crea DDT</button>}
        {doc.id && (tipo === "preventivo" || tipo === "ddt") && <button onClick={() => convert("fattura")}>Crea fattura</button>}
        {doc.id && tipo === "fattura" && <button onClick={() => convert("nota_credito")}>Crea nota di credito</button>}
        {doc.id && isFattura && <button onClick={xml}>Genera XML FatturaPA</button>}
        {doc.id && <button className="danger" onClick={remove}>Elimina</button>}
        <button className="primary" onClick={save}>Salva</button>
      </div>
      <ErrorBox error={error} />
      <Notice>{notice}</Notice>

      <div className="panel">
        <div className="grid">
          <Select className="span2" label="Cliente" value={doc.party_id || ""} onChange={pickParty}
            options={[["", "— seleziona cliente —"], ...(parties ?? []).map((p) => [p.id!, partyName(p)] as [number, string])]} />
          <Field label="Data" type="date" value={doc.data} onChange={(v) => update({ data: v })} />
          <Field label="Numero (vuoto = automatico)" type="number" value={doc.numero || ""} onChange={(v) => update({ numero: Number(v) })} />
          {tipo === "preventivo" && (
            <Select label="Stato" value={doc.stato} onChange={(v) => update({ stato: v })} options={{ bozza: "Aperto", inviato: "Inviato", accettato: "Accettato", rifiutato: "Rifiutato", evaso: "Evaso" }} />
          )}
          {tipo === "fattura" && (
            <>
              <Select label="Pagamento" value={doc.modalita_pagamento} onChange={(v) => update({ modalita_pagamento: v })} options={MODALITA_PAGAMENTO} />
              <Field label="Scadenza pagamento" type="date" value={doc.scadenza} onChange={(v) => update({ scadenza: v })} />
            </>
          )}
          {isFattura && doc.id && (
            <Select label="Stato invio SDI" value={doc.sdi_stato} onChange={async (v) => { await setSdiStato(doc.id!, v); update({ sdi_stato: v }); }} options={STATI_SDI} />
          )}
          {tipo === "nota_credito" && (
            <>
              <Field label="Fattura di riferimento (n./anno)" value={ncNumero ?? ""} onChange={(v) => update({ fattura_collegata: `${v}|${ncData ?? ""}` })} />
              <Field label="Data fattura di riferimento" type="date" value={ncData ?? ""} onChange={(v) => update({ fattura_collegata: `${ncNumero ?? ""}|${v}` })} />
            </>
          )}
          {tipo === "ddt" && (
            <>
              <Field label="Causale trasporto" value={doc.trasporto_causale} onChange={(v) => update({ trasporto_causale: v })} />
              <Field label="Numero colli" type="number" value={doc.trasporto_colli} onChange={(v) => update({ trasporto_colli: Number(v) })} />
              <Field label="Aspetto dei beni" value={doc.trasporto_aspetto} onChange={(v) => update({ trasporto_aspetto: v })} placeholder="es. scatole" />
              <Select label="Porto" value={doc.trasporto_porto} onChange={(v) => update({ trasporto_porto: v })} options={{ "": "—", Franco: "Franco", Assegnato: "Assegnato" }} />
            </>
          )}
          <Field className="span4" label={isFattura ? "Causale (compare nella fattura elettronica)" : "Oggetto / causale"} value={doc.causale} onChange={(v) => update({ causale: v })} />
        </div>
      </div>

      <div className="panel">
        <table className="lines">
          <thead>
            <tr><th style={{ width: 170 }}>Articolo</th><th>Descrizione</th><th style={{ width: 80 }}>Q.tà</th><th style={{ width: 60 }}>UM</th><th style={{ width: 100 }}>Prezzo</th><th style={{ width: 70 }}>Sc. %</th><th style={{ width: 150 }}>IVA</th><th className="num" style={{ width: 100 }}>Totale</th><th style={{ width: 30 }} /></tr>
          </thead>
          <tbody>
            {doc.lines.map((l, i) => (
              <tr key={i}>
                <td>
                  <select value={l.item_id ?? ""} onChange={(e) => pickItem(i, e.target.value)}>
                    <option value="">— libero —</option>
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
                    {!l.aliquota_iva && !l.natura && <option value="0|">0% (scegli natura)</option>}
                  </select>
                </td>
                <td className="num">{euro(lineTotal(l))}</td>
                <td><button className="small danger" title="Rimuovi riga" onClick={() => update({ lines: doc.lines.filter((_, j) => j !== i) })}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="toolbar" style={{ marginTop: 10 }}>
          <button onClick={() => update({ lines: [...doc.lines, emptyLine(...defaultIva)] })}>+ Aggiungi riga</button>
        </div>
        <table className="totals">
          <tbody>
            {totals.groups.map((g) => (
              <tr key={`${g.aliquota}${g.natura}`}><td className="muted">Imponibile {g.aliquota ? `${g.aliquota}%` : g.natura}</td><td className="num">{euro(g.imponibile)}</td></tr>
            ))}
            <tr><td>Imponibile</td><td className="num">{euro(totals.imponibile)}</td></tr>
            <tr><td>IVA</td><td className="num">{euro(totals.iva)}</td></tr>
            <tr className="grand"><td>Totale</td><td className="num">{euro(totals.totale)}</td></tr>
          </tbody>
        </table>
        {isFattura && (
          <label className="check" style={{ marginTop: 10 }}>
            <input type="checkbox" checked={!!doc.bollo_virtuale} onChange={(e) => update({ bollo_virtuale: e.target.checked ? 1 : 0 })} />
            Imposta di bollo virtuale (2 €)
            {needsBollo(totals) && !doc.bollo_virtuale && <span className="badge warn">consigliato: operazioni senza IVA oltre 77,47 €</span>}
          </label>
        )}
      </div>
      <div className="panel">
        <label className="field">Note (stampate sul documento)<textarea rows={3} value={doc.note} onChange={(e) => update({ note: e.target.value })} /></label>
      </div>
    </>
  );
}
