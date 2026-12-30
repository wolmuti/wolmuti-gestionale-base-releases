import { Link } from "react-router-dom";
import { t } from "../i18n";
import { VIDEO, VideoBox } from "../components/Video";
import { useCompany } from "../company";
import { ErrorBox, useLoad } from "../components/ui";
import { euro, qty } from "../lib/format";
import { dashboardStats } from "../lib/repo";

const MESI = t("gen_feb_mar_apr_mag_giu").split(" ");

export default function Dashboard() {
  const { company } = useCompany();
  const anno = new Date().getFullYear();
  const [s, , error] = useLoad(() => dashboardStats(anno), [anno]);
  const perMese = MESI.map((m, i) => ({ m, v: s?.mesi.find((x) => Number(x.mese) === i + 1)?.totale ?? 0 }));
  const max = Math.max(1, ...perMese.map((x) => x.v));

  return (
    <>
      <h1>{t("inizio")}</h1>
      <ErrorBox error={error} />
      {!company.piva && (
        <div className="info">
          {t("benvenuto_inizia_inserendo_i_dati_della")}{" "}
          <Link to="/impostazioni">{t("impostazioni")}</Link>.
          <div style={{ maxWidth: 420, marginTop: 12 }}><VideoBox video={VIDEO[0]} /></div>
          <Link to="/guida">{t("apri_la_guida")}</Link>
        </div>
      )}
      {s && (
        <>
          <div className="cards">
            <div className="card"><div className="label">{t("fatturato_imponibile", { anno })}</div><div className="value">{euro(s.fatturatoAnno)}</div></div>
            <div className="card"><div className="label">{t("fatturato_del_mese")}</div><div className="value">{euro(s.fatturatoMese)}</div></div>
            <div className="card"><div className="label">{t("da_incassare")}</div><div className="value">{euro(s.daIncassare)}</div></div>
            <div className="card"><div className="label">{t("incassi_scaduti")}</div><div className="value" style={{ color: s.scaduti ? "var(--danger)" : undefined }}>{euro(s.scaduti)}</div></div>
            <div className="card"><div className="label">{t("da_pagare_ai_fornitori")}</div><div className="value">{euro(s.daPagare)}</div></div>
            <div className="card"><div className="label">{t("preventivi_aperti")}</div><div className="value">{s.preventiviAperti}</div></div>
          </div>
          <div className="panel">
            <h2 style={{ marginTop: 0 }}>{t("fatturato_mensile")} {anno}</h2>
            <div className="bars">
              {perMese.map((x) => (
                <div className="bar" key={x.m} title={euro(x.v)}>
                  <div style={{ height: `${(Math.max(0, x.v) / max) * 100}%` }} />
                  {x.m}
                </div>
              ))}
            </div>
          </div>
          <div className="panel">
            <h2 style={{ marginTop: 0 }}>{t("articoli_sotto_scorta")}</h2>
            {s.sottoscorta.length === 0 ? (
              <div className="muted">{t("nessun_articolo_sotto_la_scorta_minima")}</div>
            ) : (
              <table>
                <thead><tr><th>{t("codice")}</th><th>{t("descrizione")}</th><th className="num">{t("giacenza")}</th><th className="num">{t("scorta_minima")}</th></tr></thead>
                <tbody>
                  {s.sottoscorta.map((i) => (
                    <tr key={i.id}><td>{i.codice}</td><td>{i.descrizione}</td><td className="num">{qty(i.giacenza ?? 0)}</td><td className="num">{qty(i.scorta_minima)}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
