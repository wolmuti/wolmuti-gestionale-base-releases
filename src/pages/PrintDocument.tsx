import { useNavigate, useParams } from "react-router-dom";
import { useCompany } from "../company";
import { ErrorBox, useLoad } from "../components/ui";
import { MODALITA_PAGAMENTO, NATURE, TIPI_DOCUMENTO } from "../lib/codes";
import { dataIt, euro, qty } from "../lib/format";
import { printWindow } from "../lib/native";
import { getDocument, getParty } from "../lib/repo";
import { computeTotals, lineTotal } from "../lib/totals";
import { partyName } from "../lib/types";

const FORFETTARIO_NOTE =
  "Operazione effettuata ai sensi dell'art. 1, commi da 54 a 89, della Legge n. 190/2014 (regime forfettario). " +
  "Operazione senza applicazione dell'IVA e non soggetta a ritenuta d'acconto.";

export default function PrintDocument() {
  const id = Number(useParams().id);
  const nav = useNavigate();
  const { company: c } = useCompany();
  const [data, , error] = useLoad(async () => {
    const d = await getDocument(id);
    if (!d) throw new Error("Documento non trovato");
    return { d, p: (await getParty(d.party_id))! };
  }, [id]);
  if (!data) return <ErrorBox error={error} />;
  const { d, p } = data;
  const t = computeTotals(d.lines);
  const isDdt = d.tipo === "ddt";
  const forfettario = c.regime_fiscale === "RF19";
  const nomeAzienda = c.denominazione || `${c.nome} ${c.cognome}`;

  return (
    <>
      <div className="toolbar no-print">
        <button onClick={() => nav(-1)}>← Indietro</button>
        <button className="primary" onClick={printWindow}>Stampa o salva PDF</button>
        <span className="muted">Per creare un PDF scegli "Salva come PDF" nella finestra di stampa.</span>
      </div>
      <div className="print-page">
        <div className="print-head">
          <div>
            {c.logo ? <img src={c.logo} alt="logo" /> : <div style={{ fontSize: 18, fontWeight: 700 }}>{nomeAzienda}</div>}
          </div>
          <div style={{ textAlign: "right" }}>
            <strong>{nomeAzienda}</strong><br />
            {c.indirizzo}<br />
            {c.cap} {c.comune} {c.provincia && `(${c.provincia})`}<br />
            {c.piva && <>P.IVA {c.piva}</>} {c.cf && c.cf !== c.piva && <>· C.F. {c.cf}</>}<br />
            {[c.telefono, c.email, c.pec].filter(Boolean).join(" · ")}
          </div>
        </div>

        <div className="print-title">{TIPI_DOCUMENTO[d.tipo].label} n. {d.numero}/{d.anno} del {dataIt(d.data)}</div>
        {d.tipo === "fattura" && <div style={{ fontSize: 9, color: "#666" }}>Copia di cortesia. L'originale è la fattura elettronica trasmessa tramite SDI.</div>}

        <div className="print-boxes">
          <div>
            <div className="lbl">{isDdt ? "Destinatario" : "Spett.le"}</div>
            <strong>{partyName(p)}</strong><br />
            {p.indirizzo}<br />
            {p.cap} {p.comune} {p.provincia && `(${p.provincia})`} {p.nazione !== "IT" && p.nazione}<br />
            {p.piva && <>P.IVA {p.piva} </>}{p.cf && <>C.F. {p.cf}</>}
            {(p.codice_destinatario || p.pec) && <><br />SDI: {p.codice_destinatario || p.pec}</>}
          </div>
          {isDdt ? (
            <div>
              <div className="lbl">Trasporto</div>
              Causale: {d.trasporto_causale}<br />
              Colli: {d.trasporto_colli || "-"} · Aspetto: {d.trasporto_aspetto || "-"}<br />
              Porto: {d.trasporto_porto || "-"} · Trasporto a cura del mittente
            </div>
          ) : d.tipo === "fattura" ? (
            <div>
              <div className="lbl">Pagamento</div>
              {MODALITA_PAGAMENTO[d.modalita_pagamento]} · scadenza {dataIt(d.scadenza)}<br />
              {c.iban && <>IBAN {c.iban}{c.banca && ` (${c.banca})`}</>}
            </div>
          ) : null}
        </div>
        {d.causale && <p><strong>Oggetto:</strong> {d.causale}</p>}

        <table>
          <thead>
            <tr>
              <th>Codice</th><th>Descrizione</th><th className="num">Q.tà</th><th>UM</th>
              {!isDdt && <><th className="num">Prezzo</th><th className="num">Sc.%</th><th className="num">IVA</th><th className="num">Importo</th></>}
            </tr>
          </thead>
          <tbody>
            {d.lines.map((l) => (
              <tr key={l.id}>
                <td>{l.codice}</td><td>{l.descrizione}</td><td className="num">{qty(l.quantita)}</td><td>{l.um}</td>
                {!isDdt && <><td className="num">{euro(l.prezzo)}</td><td className="num">{l.sconto || ""}</td><td className="num">{l.aliquota_iva ? `${l.aliquota_iva}%` : l.natura}</td><td className="num">{euro(lineTotal(l))}</td></>}
              </tr>
            ))}
          </tbody>
        </table>

        {!isDdt && (
          <table className="totals" style={{ marginTop: 12 }}>
            <tbody>
              {t.groups.map((g) => (
                <tr key={`${g.aliquota}${g.natura}`}>
                  <td>{g.aliquota ? `Imponibile IVA ${g.aliquota}%` : `${g.natura} ${NATURE[g.natura] ?? ""}`}</td>
                  <td className="num">{euro(g.imponibile)}</td>
                </tr>
              ))}
              <tr><td>IVA</td><td className="num">{euro(t.iva)}</td></tr>
              {!!d.bollo_virtuale && <tr><td>Imposta di bollo assolta in modo virtuale</td><td className="num">{euro(2)}</td></tr>}
              <tr className="grand"><td>Totale documento</td><td className="num">{euro(t.totale)}</td></tr>
            </tbody>
          </table>
        )}

        {isDdt && (
          <div className="print-boxes" style={{ marginTop: 40 }}>
            <div style={{ height: 50 }}><div className="lbl">Firma conducente</div></div>
            <div style={{ height: 50 }}><div className="lbl">Firma destinatario</div></div>
          </div>
        )}

        <div className="print-foot">
          {forfettario && d.tipo !== "ddt" && <p>{FORFETTARIO_NOTE}</p>}
          {d.note && <p style={{ whiteSpace: "pre-line" }}>{d.note}</p>}
          {c.note_piede && <p style={{ whiteSpace: "pre-line" }}>{c.note_piede}</p>}
          {c.rea_numero && <p>REA {c.rea_ufficio}-{c.rea_numero}</p>}
        </div>
      </div>
    </>
  );
}
