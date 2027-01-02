import { useEffect, useState } from "react";
import { HashRouter, Link, NavLink, Route, Routes } from "react-router-dom";
import { CompanyProvider, useCompany } from "./company";
import { appName, t, type Key } from "./i18n";
import { autoBackup, isTauri } from "./lib/native";
import { checkUpdate, type UpdateInfo } from "./lib/session";
import { UpdateButton } from "./components/UpdateButton";
import { isNewer } from "./lib/version";
import { LangSelect, Logo, SessionGate, useSession } from "./session";
import Dashboard from "./pages/Dashboard";
import Parties from "./pages/Parties";
import Items from "./pages/Items";
import ImportInvoices from "./pages/ImportInvoices";
import Stock from "./pages/Stock";
import Documents from "./pages/Documents";
import DocumentEditor from "./pages/DocumentEditor";
import PrintDocument from "./pages/PrintDocument";
import Payments from "./pages/Payments";
import Settings from "./pages/Settings";
import Support from "./pages/Support";
import Log from "./pages/Log";
import Guide from "./pages/Guide";

type Voce = [to: string, label: Key, icona: string];
/** Menu comune ai programmi Wolmuti: Inizio, funzioni, poi Registro, Guida e video, Impostazioni, Assistenza. Icone disegnate da noi. */
const FUNZIONI: Voce[] = [
  ["/", "inizio", "M3 11 12 4l9 7v9h-6v-6H9v6H3z"],
  ["/clienti", "clienti", "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6"],
  ["/fornitori", "fornitori", "M2 6h12v11H2zM14 10h4l4 4v3h-8zM6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"],
  ["/articoli", "articoli", "M12 3 3 7.5v9L12 21l9-4.5v-9zM3 7.5l9 4.5 9-4.5M12 12v9"],
  ["/movimenti", "movimenti", "M7 4v14m-4-4 4 4 4-4M17 20V6m-4 4 4-4 4 4"],
  ["/documenti/preventivo", "preventivi", "M6 3h9l4 4v14H6zM9 12h7M9 16h4"],
  ["/documenti/ddt", "ddt", "M5 4h14v16H5zM9 4v5h6V4M9 14h6"],
  ["/documenti/fattura", "fatture", "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"],
  ["/documenti/nota_credito", "note_di_credito", "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 10h6"],
  ["/scadenzario", "scadenzario", "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"],
];
const SERVIZIO: Voce[] = [
  ["/registro", "registro", "M4 6h16M4 12h16M4 18h10"],
  ["/guida", "guida_e_video", "M3 5h18v14H3zM10 9l5 3-5 3z"],
  ["/impostazioni", "impostazioni", "M4 7h10m4 0h2M4 17h2m4 0h10M16 5v4M8 15v4"],
  ["/assistenza", "assistenza", "M4 5h16v11H10l-5 4v-4H4z"],
];

function Sidebar() {
  const { company } = useCompany();
  const { user, logout, status } = useSession();
  const voce = ([to, label, d]: Voce) => (
    <NavLink key={to} to={to} end={to === "/"}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
      {to === "/impostazioni" && user.ruolo !== "amministratore" ? t("il_mio_account") : t(label)}
    </NavLink>
  );
  return (
    <aside className="sidebar">
      <div className="brand">
        {company.logo ? <img src={company.logo} alt="" /> : <Logo />}
        <span>{company.denominazione || appName()}</span>
      </div>
      <nav aria-label={t("menu")}>
        {FUNZIONI.map(voce)}
        <hr />
        {SERVIZIO.map(voce)}
      </nav>
      <div className="user-box">
        <span title={status.mode === "client" ? status.server_url : undefined}>
          <strong>{user.nome || user.username}</strong>
          <br />
          <span className="muted">
            {user.ruolo === "amministratore" ? t("amministratore") : t("operatore")}
            {status.mode === "client" ? ` · ${t("in_rete")}` : status.mode === "server" ? ` · ${t("e_server")}` : ""}
          </span>
        </span>
        <button className="small" onClick={logout}>{t("esci")}</button>
      </div>
    </aside>
  );
}

function UpdateBanner() {
  const { status } = useSession();
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  useEffect(() => {
    if (!isTauri()) return;
    checkUpdate()
      .then((u) => u && isNewer(u.versione, status.version) && setUpdate(u))
      .catch(() => {});
  }, [status.version]);
  if (!update) return null;
  return (
    <div className="update-banner no-print" role="status">
      {t("e_disponibile_la_versione", { versione: update.versione })}
      <UpdateButton />
      <button className="small" style={{ marginLeft: "auto" }} onClick={() => setUpdate(null)}>{t("piu_tardi")}</button>
    </div>
  );
}

/** Barra in basso: versione, beta, aggiornamenti e lingua. */
function StatusBar() {
  const { status } = useSession();
  return (
    <footer className="statusbar no-print">
      <span>{appName()} {status.version}</span>
      <span className="beta">BETA</span>
      <span>{t("versione_di_prova_gratuita_puo_contenere")} <Link to="/assistenza">{t("segnala_un_problema")}</Link></span>
      <span className="spacer" />
      <Link to="/impostazioni?aggiornamenti">{t("aggiornamenti")}</Link>
      <LangSelect />
    </footer>
  );
}

export default function App() {
  return (
    <SessionGate>
      <Main />
    </SessionGate>
  );
}

function Main() {
  useEffect(() => {
    if (isTauri()) autoBackup().catch((e) => console.error("Backup automatico non riuscito", e));
  }, []);
  return (
    <CompanyProvider>
      <HashRouter>
        <div className="window">
        <div className="app">
          <Sidebar />
          <div className="app-col">
            <UpdateBanner />
            <main>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/clienti" element={<Parties tipo="cliente" />} />
                <Route path="/fornitori" element={<Parties tipo="fornitore" />} />
                <Route path="/articoli" element={<Items />} />
                <Route path="/articoli/importa" element={<ImportInvoices />} />
                <Route path="/movimenti" element={<Stock />} />
                <Route path="/documenti/:tipo" element={<Documents />} />
                <Route path="/documento/:tipo/:id" element={<DocumentEditor />} />
                <Route path="/stampa/:id" element={<PrintDocument />} />
                <Route path="/scadenzario" element={<Payments />} />
                <Route path="/impostazioni" element={<Settings />} />
                <Route path="/registro" element={<Log />} />
                <Route path="/guida" element={<Guide />} />
                <Route path="/assistenza" element={<Support />} />
              </Routes>
            </main>
          </div>
        </div>
        <StatusBar />
        </div>
      </HashRouter>
    </CompanyProvider>
  );
}
