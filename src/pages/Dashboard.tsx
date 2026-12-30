import { Link } from "react-router-dom";
import { t } from "../i18n";
import { useCompany } from "../company";
import { ErrorBox, useLoad } from "../components/ui";
import { euro, qty } from "../lib/format";
import { dashboardStats } from "../lib/repo";

const MESI = t("Gen Feb Mar Apr Mag Giu Lug Ago Set Ott Nov Dic", "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec").split(" ");

export default function Dashboard() {
  const { company } = useCompany();
  const anno = new Date().getFullYear();
  const [s, , error] = useLoad(() => dashboardStats(anno), [anno]);
  const perMese = MESI.map((m, i) => ({ m, v: s?.mesi.find((x) => Number(x.mese) === i + 1)?.totale ?? 0 }));
  const max = Math.max(1, ...perMese.map((x) => x.v));

  return (
    <>
      <h1>{t("Dashboard", "Dashboard")}</h1>
      <ErrorBox error={error} />
      {!company.piva && (
        <div className="notice">
          {t("Benvenuto! Inizia inserendo i dati della tua azienda e il logo in", "Welcome! Start by entering your company details and logo in")}{" "}
          <Link to="/impostazioni">{t("Impostazioni", "Settings")}</Link>.
        </div>
      )}
      {s && (
        <>
          <div className="cards">
            <div className="card"><div className="label">{t("Fatturato {anno} (imponibile)", "Turnover {anno} (net)", { anno })}</div><div className="value">{euro(s.fatturatoAnno)}</div></div>
            <div className="card"><div className="label">{t("Fatturato del mese", "Turnover this month")}</div><div className="value">{euro(s.fatturatoMese)}</div></div>
            <div className="card"><div className="label">{t("Da incassare", "To collect")}</div><div className="value">{euro(s.daIncassare)}</div></div>
            <div className="card"><div className="label">{t("Incassi scaduti", "Overdue receivables")}</div><div className="value" style={{ color: s.scaduti ? "var(--danger)" : undefined }}>{euro(s.scaduti)}</div></div>
            <div className="card"><div className="label">{t("Da pagare ai fornitori", "To pay suppliers")}</div><div className="value">{euro(s.daPagare)}</div></div>
            <div className="card"><div className="label">{t("Preventivi aperti", "Open quotes")}</div><div className="value">{s.preventiviAperti}</div></div>
          </div>
          <div className="panel">
            <h2 style={{ marginTop: 0 }}>{t("Fatturato mensile", "Monthly turnover")} {anno}</h2>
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
            <h2 style={{ marginTop: 0 }}>{t("Articoli sotto scorta", "Items below minimum stock")}</h2>
            {s.sottoscorta.length === 0 ? (
              <div className="muted">{t("Nessun articolo sotto la scorta minima.", "No items below minimum stock.")}</div>
            ) : (
              <table>
                <thead><tr><th>{t("Codice", "Code")}</th><th>{t("Descrizione", "Description")}</th><th className="num">{t("Giacenza", "Stock")}</th><th className="num">{t("Scorta minima", "Minimum stock")}</th></tr></thead>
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
