import { useRef, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { locale, t, type Key } from "../i18n";
import { ErrorBox, Field, Notice, confirmAsk, errMsg, useLoad } from "../components/ui";
import {
  annullaImportazione, avvisiRiga, costoUnitario, importaFattura, listFattureImportate, preparaImportazione, righeScelte, righeValide,
  type AvvisoFattura, type AvvisoRiga, type Creati, type FatturaProposta, type RigaProposta, type Scelta, type StatoFattura,
} from "../lib/acquisti";
import { MAX_BYTE, MAX_FILE, leggiFatture, type FatturaRicevuta } from "../lib/fatturaRicevuta";
import { dataIt, euro, qty } from "../lib/format";
import { listItems } from "../lib/repo";
import { partyName, type Item } from "../lib/types";

const AVVISI: Record<AvvisoFattura, Key> = { destinatario: "avviso_destinatario", divisa: "avviso_divisa", sconto: "avviso_sconto" };
const AVVISI_RIGA: Record<AvvisoRiga, Key> = { abbinamento: "controlla_abbinamento", unita: "controlla_unita", iva: "controlla_iva" };
const STATI: Record<Exclude<StatoFattura, "pronta">, Key> = { gia_importata: "fattura_gia_importata", nota_credito: "nota_credito_non_importata", emessa: "fattura_emessa_da_te" };

const costo = (n: number) => (n && n < 1 ? n.toLocaleString(locale(), { style: "currency", currency: "EUR", maximumFractionDigits: 4 }) : euro(n));

export default function ImportInvoices() {
  const nav = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const creati = useRef<Creati>(new Map());
  const [items, ricaricaItems] = useLoad(() => listItems(), []);
  const [fatte, ricaricaFatte, erroreElenco] = useLoad(() => listFattureImportate(), []);
  const [lista, setLista] = useState<FatturaProposta[]>([]);
  const [aperta, setAperta] = useState("");
  const [scartati, setScartati] = useState<string[]>([]);
  const [opz, setOpz] = useState({ caricaMagazzino: true, aggiornaCosti: true });
  const [ricarico, setRicarico] = useState("");
  const [lavoro, setLavoro] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const id = (p: FatturaProposta) => `${p.chiave}|${p.fattura.file}`;
  const importabili = lista.filter((p) => p.stato === "pronta" && righeScelte(p).length);

  const scegli = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // permette di riscegliere gli stessi file
    if (!files.length) return;
    setError("");
    setNotice("");
    setLavoro(true);
    try {
      const lette: FatturaRicevuta[] = [];
      const no: string[] = [];
      for (const f of files.slice(0, MAX_FILE)) {
        try {
          if (f.size > MAX_BYTE) throw new Error(t("fattura_troppo_grande"));
          lette.push(...leggiFatture(f.name, new Uint8Array(await f.arrayBuffer())));
        } catch (err) {
          no.push(`${f.name}: ${(err as Error).message}`);
        }
      }
      if (files.length > MAX_FILE) no.push(t("troppi_file", { n: MAX_FILE }));
      const proposte = await preparaImportazione(lette);
      creati.current = new Map();
      setScartati(no);
      setLista(proposte);
      const prima = proposte.find((p) => p.stato === "pronta");
      setAperta(prima ? id(prima) : "");
      ricaricaItems();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLavoro(false);
    }
  };

  const cambia = (p: FatturaProposta, n: number, patch: Partial<RigaProposta>) =>
    setLista(lista.map((x) => (x === p ? { ...p, righe: p.righe.map((r, i) => (i === n ? { ...r, ...patch } : r)) } : x)));

  /** La scelta vale per tutte le righe uguali dello stesso fornitore, anche nelle altre fatture. */
  const cambiaScelta = (p: FatturaProposta, n: number, scelta: Scelta) => {
    const r = p.righe[n];
    const fornitore = p.chiave.split("|")[0];
    setLista(lista.map((x) => (x.stato !== "pronta" || x.chiave.split("|")[0] !== fornitore ? x : {
      ...x, righe: x.righe.map((y) => (y === r || (y.codice === r.codice && y.descrizione === r.descrizione) ? { ...y, scelta, incerta: false } : y)),
    })));
  };

  const importa = async () => {
    setError("");
    setNotice("");
    const perc = ricarico.trim() ? Number(ricarico.replace(",", ".")) : null;
    if (perc !== null && !(perc >= 0 && perc <= 10000)) return setError(t("ricarico_non_valido"));
    const sbagliata = importabili.find((p) => !righeValide(p));
    if (sbagliata) {
      setAperta(id(sbagliata));
      return setError(t("righe_da_completare", { numero: sbagliata.fattura.numero }));
    }
    setLavoro(true);
    const prima = creati.current.size;
    const finite = new Set<FatturaProposta>();
    let importate = 0;
    try {
      for (const p of importabili) {
        if (await importaFattura(p, { ...opz, ricarico: perc }, creati.current)) importate++;
        finite.add(p);
      }
    } catch (err) {
      setError(t("importazione_interrotta", { errore: errMsg(err) }));
    }
    // Restano in elenco solo le fatture non ancora importate.
    const resto = lista.filter((p) => !finite.has(p) && p.stato === "pronta");
    setLista(resto);
    setAperta(resto[0] ? id(resto[0]) : "");
    const nuovi = creati.current.size - prima;
    if (importate) setNotice([t("importazione_riuscita", { n: importate, nuovi }), nuovi && perc === null ? t("completa_i_prezzi") : ""].filter(Boolean).join(" "));
    ricaricaItems();
    ricaricaFatte();
    setLavoro(false);
  };

  const annulla = async (f: { id: number; numero: string; fornitore: string }) => {
    if (!(await confirmAsk(t("annullare_importazione", { numero: f.numero, fornitore: f.fornitore })))) return;
    try {
      await annullaImportazione(f.id);
      setNotice(t("importazione_annullata"));
      ricaricaFatte();
      ricaricaItems();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  return (
    <>
      <div className="toolbar">
        <h1 style={{ margin: 0 }}>{t("importa_dalle_fatture")}</h1>
        <div className="spacer" />
        <button onClick={() => nav("/articoli")}>{t("articoli")}</button>
      </div>
      <ErrorBox error={error || erroreElenco} />
      <Notice>{notice}</Notice>
      <div className="panel">
        <p style={{ marginTop: 0 }}>{t("importa_spiegazione")}</p>
        <input ref={input} type="file" multiple accept=".xml,.p7m" hidden onChange={scegli} data-prova="fatture" />
        <button className={lista.length ? "" : "primary"} disabled={lavoro} onClick={() => input.current?.click()}>{t("scegli_le_fatture")}</button>
      </div>
      {scartati.length > 0 && <div className="warning" role="alert">{t("file_non_importati")}<ul>{scartati.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}

      {lista.length > 0 && (
        <>
          {lista.map((p) => (
            <Fattura key={id(p)} p={p} items={items ?? []} aperta={aperta === id(p)} onApri={() => setAperta(aperta === id(p) ? "" : id(p))}
              onRiga={(n, patch) => cambia(p, n, patch)} onScelta={(n, s) => cambiaScelta(p, n, s)} />
          ))}
          <div className="panel">
            <div className="grid">
              <div className="span2 stack">
                <label className="check"><input type="checkbox" checked={opz.caricaMagazzino} onChange={(e) => setOpz({ ...opz, caricaMagazzino: e.target.checked })} />{t("carica_quantita")}</label>
                <label className="check"><input type="checkbox" checked={opz.aggiornaCosti} onChange={(e) => setOpz({ ...opz, aggiornaCosti: e.target.checked })} />{t("aggiorna_costi")}</label>
              </div>
              <Field className="span2" label={t("ricarico_nuovi_articoli")} value={ricarico} onChange={setRicarico} placeholder={t("ricarico_esempio")} />
            </div>
            <p className="muted">{t("prezzi_non_cambiano")}</p>
            <button className="primary" disabled={lavoro || !importabili.length} onClick={importa}>{t("importa_fatture", { n: importabili.length })}</button>
          </div>
        </>
      )}

      {!!fatte?.length && (
        <>
          <h2>{t("fatture_importate")}</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>{t("data")}</th><th>{t("numero")}</th><th>{t("fornitore")}</th><th className="num">{t("movimenti")}</th><th /></tr></thead>
              <tbody>
                {fatte.map((f) => (
                  <tr key={f.id}>
                    <td>{dataIt(f.data)}</td><td>{f.numero}</td><td>{f.fornitore}</td><td className="num">{f.movimenti}</td>
                    <td className="num"><button className="small danger" onClick={() => annulla(f)}>{t("annulla_importazione")}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function Fattura({ p, items, aperta, onApri, onRiga, onScelta }: {
  p: FatturaProposta; items: Item[]; aperta: boolean; onApri: () => void;
  onRiga: (n: number, patch: Partial<RigaProposta>) => void; onScelta: (n: number, s: Scelta) => void;
}) {
  const f = p.fattura;
  const pronta = p.stato === "pronta";
  const scelte = righeScelte(p);
  const controlli = pronta ? p.righe.filter((r) => avvisiRiga(p, r, items).length).length : 0;
  return (
    <div className="panel">
      <div className="toolbar" style={{ marginBottom: aperta ? 12 : 0 }}>
        <div>
          <strong>{partyName(f.fornitore)}</strong><br />
          <span className="muted">{t("fattura_n_del", { numero: f.numero, data: dataIt(f.data) })}</span>
        </div>
        <div className="spacer" />
        {p.stato !== "pronta" ? <span className="badge warn">{t(STATI[p.stato])}</span> : (
          <>
            <span className="badge">{t("righe_da_importare", { n: scelte.length, totale: p.righe.length })}</span>
            {controlli > 0 && <span className="badge warn">{t("righe_da_controllare", { n: controlli })}</span>}
            <button className="small" aria-expanded={aperta} onClick={onApri}>{aperta ? t("chiudi_righe") : t("vedi_righe")}</button>
          </>
        )}
      </div>
      {pronta && p.avvisi.map((a) => <div key={a} className="warning">{t(AVVISI[a])}</div>)}
      {pronta && aperta && (
        <div className="table-wrap">
          <table className="lines">
            <thead><tr><th>{t("riga_della_fattura")}</th><th style={{ width: "42%" }}>{t("che_cosa_fare")}</th><th className="num" style={{ width: 90 }}>{t("quantita")}</th><th className="num">{t("costo_unitario")}</th></tr></thead>
            <tbody>
              {p.righe.map((r, n) => {
                const nuovo = r.scelta === "prodotto" || r.scelta === "servizio";
                return (
                  <tr key={n}>
                    <td style={{ overflowWrap: "anywhere" }}>
                      {r.codice && <strong>{r.codice} </strong>}{r.descrizione}<br />
                      <span className="muted">{r.quantita !== null && `${qty(r.quantita)} ${r.um} · `}{euro(r.totale)} · {t("iva")} {r.aliquota}%</span>
                    </td>
                    <td>
                      <select aria-label={t("che_cosa_fare")} value={r.scelta} onChange={(e) => onScelta(n, Number(e.target.value) || (e.target.value as Scelta))}>
                        <option value="salta">{t("non_importare")}</option>
                        <option value="prodotto">{t("crea_prodotto")}</option>
                        <option value="servizio">{t("crea_servizio")}</option>
                        <optgroup label={t("usa_un_articolo_esistente")}>
                          {items.map((i) => <option key={i.id} value={i.id}>{i.codice} - {i.descrizione} ({i.um})</option>)}
                        </optgroup>
                      </select>
                      {nuovo && (
                        <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                          <input style={{ width: "35%" }} aria-label={t("codice")} placeholder={t("codice_automatico")} maxLength={35} value={r.nuovoCodice} onChange={(e) => onRiga(n, { nuovoCodice: e.target.value })} />
                          <input aria-label={t("descrizione")} value={r.nuovaDescrizione} onChange={(e) => onRiga(n, { nuovaDescrizione: e.target.value })} />
                        </div>
                      )}
                      {avvisiRiga(p, r, items).map((a) => <div key={a}><span className="badge warn" style={{ marginTop: 4 }}>{t(AVVISI_RIGA[a])}</span></div>)}
                    </td>
                    <td>{r.scelta !== "salta" && <input type="number" min="0" step="any" aria-label={t("quantita")} value={r.carico || ""} onChange={(e) => onRiga(n, { carico: Number(e.target.value) })} />}</td>
                    <td className="num">{r.scelta !== "salta" && costo(costoUnitario(r))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
