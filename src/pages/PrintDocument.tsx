import { useNavigate, useParams } from "react-router-dom";
import { t, tIt } from "../i18n";
import { useCompany } from "../company";
import { ErrorBox, useLoad } from "../components/ui";
import { MODALITA_PAGAMENTO_IT, TIPI_DOCUMENTO_IT, forfettarioConIva, notaForfettario, riferimentoNatura } from "../lib/codes";
import { dataIt, euroIt, qtyIt } from "../lib/format";
import { printWindow } from "../lib/native";
import { getDocument, getParty } from "../lib/repo";
import { computeTotals, lineTotal } from "../lib/totals";
import { partyName } from "../lib/types";

export default function PrintDocument() {
  const id = Number(useParams().id);
  const nav = useNavigate();
  const { company: c } = useCompany();
  const [data, , error] = useLoad(async () => {
    const d = await getDocument(id);
    if (!d) throw new Error(t("documento_non_trovato"));
    return { d, p: (await getParty(d.party_id))! };
  }, [id]);
  if (!data) return <ErrorBox error={error} />;
  const { d, p } = data;
  const tot = computeTotals(d.lines);
  const isDdt = d.tipo === "ddt";
  // Con l'IVA in fattura la frase "senza IVA" sarebbe falsa. Conta il documento: quelli già emessi senza IVA (N2.2) restano com'erano.
  const conIva = tot.groups.some((g) => g.aliquota > 0) || (forfettarioConIva(c) && !tot.groups.some((g) => g.natura === "N2.2"));
  const notaRegime = notaForfettario(c.regime_fiscale, d.data, conIva);
  const nomeAzienda = c.denominazione || `${c.nome} ${c.cognome}`;

  // Il documento stampato resta in italiano in tutte le lingue dell'interfaccia (documento fiscale italiano).
  return (
    <>
      <div className="toolbar no-print">
        <button onClick={() => nav(-1)}>{t("indietro")}</button>
        <button className="primary" onClick={printWindow}>{t("stampa_o_salva_pdf")}</button>
        <span className="muted">{t("per_creare_un_pdf_scegli_salva")}</span>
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

        <div className="print-title">{TIPI_DOCUMENTO_IT[d.tipo].label} {tIt("n")} {d.numero}/{d.anno} {tIt("del")} {dataIt(d.data)}</div>
        {d.tipo === "fattura" && <div style={{ fontSize: 9, color: "#666" }}>{tIt("copia_di_cortesia_l_originale_e")}</div>}

        <div className="print-boxes">
          <div>
            <div className="lbl">{isDdt ? tIt("destinatario") : tIt("spett_le")}</div>
            <strong>{partyName(p)}</strong><br />
            {p.indirizzo}<br />
            {p.cap} {p.comune} {p.provincia && `(${p.provincia})`} {p.nazione !== "IT" && p.nazione}<br />
            {p.piva && <>P.IVA {p.piva} </>}{p.cf && <>C.F. {p.cf}</>}
            {(p.codice_destinatario || p.pec) && <><br />SDI: {p.codice_destinatario || p.pec}</>}
          </div>
          {isDdt ? (
            <div>
              <div className="lbl">{tIt("trasporto")}</div>
              {tIt("causale")}: {d.trasporto_causale}<br />
              {tIt("colli")}: {d.trasporto_colli || "-"} · {tIt("aspetto")}: {d.trasporto_aspetto || "-"}<br />
              {tIt("porto")}: {d.trasporto_porto || "-"} · {tIt("trasporto_a_cura_del_mittente")}
            </div>
          ) : d.tipo === "fattura" ? (
            <div>
              <div className="lbl">{tIt("pagamento")}</div>
              {MODALITA_PAGAMENTO_IT[d.modalita_pagamento]} · {tIt("scadenza_2")} {dataIt(d.scadenza)}<br />
              {c.iban && <>IBAN {c.iban}{c.banca && ` (${c.banca})`}</>}
            </div>
          ) : null}
        </div>
        {d.causale && <p><strong>{tIt("oggetto")}:</strong> {d.causale}</p>}

        <table>
          <thead>
            <tr>
              <th>{tIt("codice")}</th><th>{tIt("descrizione")}</th><th className="num">{tIt("q_ta")}</th><th>{tIt("um")}</th>
              {!isDdt && <><th className="num">{tIt("prezzo")}</th><th className="num">{tIt("sc_2")}</th><th className="num">{tIt("iva")}</th><th className="num">{tIt("importo_2")}</th></>}
            </tr>
          </thead>
          <tbody>
            {d.lines.map((l) => (
              <tr key={l.id}>
                <td>{l.codice}</td><td>{l.descrizione}</td><td className="num">{qtyIt(l.quantita)}</td><td>{l.um}</td>
                {!isDdt && <><td className="num">{euroIt(l.prezzo)}</td><td className="num">{l.sconto || ""}</td><td className="num">{l.aliquota_iva ? `${l.aliquota_iva}%` : l.natura}</td><td className="num">{euroIt(lineTotal(l))}</td></>}
              </tr>
            ))}
          </tbody>
        </table>

        {!isDdt && (
          <table className="totals" style={{ marginTop: 12 }}>
            <tbody>
              {tot.groups.map((g) => (
                <tr key={`${g.aliquota}${g.natura}`}>
                  <td>{g.aliquota ? tIt("imponibile_iva", { aliquota: g.aliquota }) : `${g.natura} ${riferimentoNatura(g.natura, d.data)}`}</td>
                  <td className="num">{euroIt(g.imponibile)}</td>
                </tr>
              ))}
              <tr><td>{tIt("iva")}</td><td className="num">{euroIt(tot.iva)}</td></tr>
              {!!d.bollo_virtuale && <tr><td>{tIt("imposta_di_bollo_assolta_in_modo")}</td><td className="num">{euroIt(2)}</td></tr>}
              <tr className="grand"><td>{tIt("totale_documento")}</td><td className="num">{euroIt(tot.totale)}</td></tr>
            </tbody>
          </table>
        )}

        {isDdt && (
          <div className="print-boxes" style={{ marginTop: 40 }}>
            <div style={{ height: 50 }}><div className="lbl">{tIt("firma_conducente")}</div></div>
            <div style={{ height: 50 }}><div className="lbl">{tIt("firma_destinatario")}</div></div>
          </div>
        )}

        <div className="print-foot">
          {notaRegime && d.tipo !== "ddt" && <p>{notaRegime}</p>}
          {d.note && <p style={{ whiteSpace: "pre-line" }}>{d.note}</p>}
          {c.note_piede && <p style={{ whiteSpace: "pre-line" }}>{c.note_piede}</p>}
          {c.rea_numero && <p>REA {c.rea_ufficio}-{c.rea_numero}</p>}
        </div>
      </div>
    </>
  );
}
