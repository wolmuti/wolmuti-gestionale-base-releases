import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ErrorBox, useLoad } from "../components/ui";
import { STATI_DOCUMENTO, STATI_SDI, TIPI_DOCUMENTO, type TipoDocumento } from "../lib/codes";
import { toCsv } from "../lib/csv";
import { dataIt, euro } from "../lib/format";
import { saveTextFile } from "../lib/native";
import { listDocuments } from "../lib/repo";

export default function Documents() {
  const tipo = useParams().tipo as TipoDocumento;
  const nav = useNavigate();
  const [anno, setAnno] = useState(new Date().getFullYear());
  const [search, setSearch] = useState("");
  const [list, , error] = useLoad(() => listDocuments(tipo, anno, search), [tipo, anno, search]);
  const info = TIPI_DOCUMENTO[tipo];
  const isFattura = tipo === "fattura" || tipo === "nota_credito";
  const totale = (list ?? []).reduce((s, d) => s + d.totale, 0);

  const exportCsv = async () => {
    if (!list) return;
    const rows = list.map((d) => ({ ...d, data: dataIt(d.data) }));
    await saveTextFile(`${info.plurale.toLowerCase().replace(/ /g, "-")}-${anno}.csv`, toCsv(rows as never, [
      { key: "numero", label: "Numero" }, { key: "data", label: "Data" }, { key: "party_nome", label: "Cliente" },
      { key: "imponibile", label: "Imponibile" }, { key: "iva", label: "IVA" }, { key: "totale", label: "Totale" },
    ]), { name: "CSV", extensions: ["csv"] });
  };

  return (
    <>
      <h1>{info.plurale}</h1>
      <ErrorBox error={error} />
      <div className="toolbar">
        <select style={{ width: 100 }} value={anno} onChange={(e) => setAnno(Number(e.target.value))}>
          {Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i).map((a) => <option key={a}>{a}</option>)}
        </select>
        <input style={{ maxWidth: 280 }} placeholder="Cerca cliente o numero…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="spacer" />
        <button onClick={exportCsv}>Esporta CSV</button>
        <button className="primary" onClick={() => nav(`/documento/${tipo}/nuovo`)}>+ {tipo === "nota_credito" || tipo === "fattura" ? "Nuova" : "Nuovo"} {info.label.toLowerCase()}</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Numero</th><th>Data</th><th>Cliente</th><th>Stato</th>{isFattura && <th>Fattura elettronica</th>}<th className="num">Totale</th></tr>
          </thead>
          <tbody>
            {list?.map((d) => (
              <tr key={d.id} className="clickable" onClick={() => nav(`/documento/${tipo}/${d.id}`)}>
                <td><strong>{d.numero}/{d.anno}</strong></td>
                <td>{dataIt(d.data)}</td>
                <td>{d.party_nome}</td>
                <td><span className={`badge ${STATI_DOCUMENTO[d.stato]?.[1] ?? ""}`}>{STATI_DOCUMENTO[d.stato]?.[0] ?? d.stato}</span></td>
                {isFattura && (
                  <td><span className={`badge ${d.sdi_stato === "consegnata" ? "ok" : d.sdi_stato === "scartata" ? "danger" : d.sdi_stato ? "warn" : ""}`}>{STATI_SDI[d.sdi_stato] ?? d.sdi_stato}</span></td>
                )}
                <td className="num">{euro(d.totale)}</td>
              </tr>
            ))}
          </tbody>
          {!!list?.length && (
            <tfoot><tr><td colSpan={isFattura ? 5 : 4}><strong>Totale {anno}</strong></td><td className="num"><strong>{euro(totale)}</strong></td></tr></tfoot>
          )}
        </table>
        {list?.length === 0 && <div className="empty">Nessun documento nel {anno}.</div>}
      </div>
    </>
  );
}
