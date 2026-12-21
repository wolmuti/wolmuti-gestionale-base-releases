import { useNavigate, useParams } from "react-router-dom";
import { t } from "../i18n";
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
    if (!d) throw new Error(t("Documento non trovato", "Document not found"));
    return { d, p: (await getParty(d.party_id))! };
  }, [id]);
  if (!data) return <ErrorBox error={error} />;
  const { d, p } = data;
  const tot = computeTotals(d.lines);
  const isDdt = d.tipo === "ddt";
  const forfettario = c.regime_fiscale === "RF19";
  const nomeAzienda = c.denominazione || `${c.nome} ${c.cognome}`;

  return (
    <>
      <div className="toolbar no-print">
        <button onClick={() => nav(-1)}>{t("← Indietro", "← Back")}</button>
        <button className="primary" onClick={printWindow}>{t("Stampa o salva PDF", "Print or save PDF")}</button>
        <span className="muted">{t('Per creare un PDF scegli "Salva come PDF" nella finestra di stampa.', 'To create a PDF choose "Save as PDF" in the print window.')}</span>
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

        <div className="print-title">{TIPI_DOCUMENTO[d.tipo].label} {t("n.", "no.")} {d.numero}/{d.anno} {t("del", "of")} {dataIt(d.data)}</div>
        {d.tipo === "fattura" && <div style={{ fontSize: 9, color: "#666" }}>{t("Copia di cortesia. L'originale è la fattura elettronica trasmessa tramite SDI.", "Courtesy copy. The original is the e-invoice sent through SDI.")}</div>}

        <div className="print-boxes">
          <div>
            <div className="lbl">{isDdt ? t("Destinatario", "Recipient") : t("Spett.le", "To")}</div>
            <strong>{partyName(p)}</strong><br />
            {p.indirizzo}<br />
            {p.cap} {p.comune} {p.provincia && `(${p.provincia})`} {p.nazione !== "IT" && p.nazione}<br />
            {p.piva && <>P.IVA {p.piva} </>}{p.cf && <>C.F. {p.cf}</>}
            {(p.codice_destinatario || p.pec) && <><br />SDI: {p.codice_destinatario || p.pec}</>}
          </div>
          {isDdt ? (
            <div>
              <div className="lbl">{t("Trasporto", "Transport")}</div>
              {t("Causale", "Reason")}: {d.trasporto_causale}<br />
              {t("Colli", "Packages")}: {d.trasporto_colli || "-"} · {t("Aspetto", "Appearance")}: {d.trasporto_aspetto || "-"}<br />
              {t("Porto", "Carriage")}: {d.trasporto_porto || "-"} · {t("Trasporto a cura del mittente", "Transport by sender")}
            </div>
          ) : d.tipo === "fattura" ? (
            <div>
              <div className="lbl">{t("Pagamento", "Payment")}</div>
              {MODALITA_PAGAMENTO[d.modalita_pagamento]} · {t("scadenza", "due")} {dataIt(d.scadenza)}<br />
              {c.iban && <>IBAN {c.iban}{c.banca && ` (${c.banca})`}</>}
            </div>
          ) : null}
        </div>
        {d.causale && <p><strong>{t("Oggetto", "Subject")}:</strong> {d.causale}</p>}

        <table>
          <thead>
            <tr>
              <th>{t("Codice", "Code")}</th><th>{t("Descrizione", "Description")}</th><th className="num">{t("Q.tà", "Qty")}</th><th>{t("UM", "Unit")}</th>
              {!isDdt && <><th className="num">{t("Prezzo", "Price")}</th><th className="num">{t("Sc.%", "Disc.%")}</th><th className="num">{t("IVA", "VAT")}</th><th className="num">{t("Importo", "Amount")}</th></>}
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
              {tot.groups.map((g) => (
                <tr key={`${g.aliquota}${g.natura}`}>
                  <td>{g.aliquota ? t(`Imponibile IVA ${g.aliquota}%`, `Net amount VAT ${g.aliquota}%`) : `${g.natura} ${NATURE[g.natura] ?? ""}`}</td>
                  <td className="num">{euro(g.imponibile)}</td>
                </tr>
              ))}
              <tr><td>{t("IVA", "VAT")}</td><td className="num">{euro(tot.iva)}</td></tr>
              {!!d.bollo_virtuale && <tr><td>{t("Imposta di bollo assolta in modo virtuale", "Stamp duty paid virtually")}</td><td className="num">{euro(2)}</td></tr>}
              <tr className="grand"><td>{t("Totale documento", "Document total")}</td><td className="num">{euro(tot.totale)}</td></tr>
            </tbody>
          </table>
        )}

        {isDdt && (
          <div className="print-boxes" style={{ marginTop: 40 }}>
            <div style={{ height: 50 }}><div className="lbl">{t("Firma conducente", "Driver signature")}</div></div>
            <div style={{ height: 50 }}><div className="lbl">{t("Firma destinatario", "Recipient signature")}</div></div>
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
