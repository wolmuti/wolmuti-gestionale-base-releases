import { Link } from "react-router-dom";
import { useCompany } from "../company";
import { ErrorBox, useLoad } from "../components/ui";
import { euro, qty } from "../lib/format";
import { dashboardStats } from "../lib/repo";

const MESI = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];

export default function Dashboard() {
  const { company } = useCompany();
  const anno = new Date().getFullYear();
  const [s, , error] = useLoad(() => dashboardStats(anno), [anno]);
  const perMese = MESI.map((m, i) => ({ m, v: s?.mesi.find((x) => Number(x.mese) === i + 1)?.totale ?? 0 }));
  const max = Math.max(1, ...perMese.map((x) => x.v));

  return (
    <>
      <h1>Dashboard</h1>
      <ErrorBox error={error} />
      {!company.piva && (
        <div className="notice">
          Benvenuto! Inizia inserendo i dati della tua azienda e il logo in <Link to="/impostazioni">Impostazioni</Link>.
        </div>
      )}
      {s && (
        <>
          <div className="cards">
            <div className="card"><div className="label">Fatturato {anno} (imponibile)</div><div className="value">{euro(s.fatturatoAnno)}</div></div>
            <div className="card"><div className="label">Fatturato del mese</div><div className="value">{euro(s.fatturatoMese)}</div></div>
            <div className="card"><div className="label">Da incassare</div><div className="value">{euro(s.daIncassare)}</div></div>
            <div className="card"><div className="label">Incassi scaduti</div><div className="value" style={{ color: s.scaduti ? "var(--danger)" : undefined }}>{euro(s.scaduti)}</div></div>
            <div className="card"><div className="label">Da pagare ai fornitori</div><div className="value">{euro(s.daPagare)}</div></div>
            <div className="card"><div className="label">Preventivi aperti</div><div className="value">{s.preventiviAperti}</div></div>
          </div>
          <div className="panel">
            <h2 style={{ marginTop: 0 }}>Fatturato mensile {anno}</h2>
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
            <h2 style={{ marginTop: 0 }}>Articoli sotto scorta</h2>
            {s.sottoscorta.length === 0 ? (
              <div className="muted">Nessun articolo sotto la scorta minima.</div>
            ) : (
              <table>
                <thead><tr><th>Codice</th><th>Descrizione</th><th className="num">Giacenza</th><th className="num">Scorta minima</th></tr></thead>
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
