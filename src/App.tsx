import { useEffect, useState } from "react";
import { HashRouter, Link, NavLink, Route, Routes } from "react-router-dom";
import { CompanyProvider, useCompany } from "./company";
import { t } from "./i18n";
import { autoBackup, isTauri } from "./lib/native";
import { checkUpdate, type UpdateInfo } from "./lib/session";
import { isNewer } from "./lib/version";
import { SessionGate, useSession } from "./session";
import Dashboard from "./pages/Dashboard";
import Parties from "./pages/Parties";
import Items from "./pages/Items";
import Stock from "./pages/Stock";
import Documents from "./pages/Documents";
import DocumentEditor from "./pages/DocumentEditor";
import PrintDocument from "./pages/PrintDocument";
import Payments from "./pages/Payments";
import Settings from "./pages/Settings";
import Support from "./pages/Support";

function Sidebar() {
  const { company } = useCompany();
  const { user, logout, status } = useSession();
  return (
    <aside className="sidebar">
      <div className="brand">
        {company.logo && <img src={company.logo} alt="" />}
        <span>{company.denominazione || "Gestionale Base"}</span>
      </div>
      <nav>
        <NavLink to="/" end>Dashboard</NavLink>
        <div className="section">{t("Anagrafiche", "Contacts")}</div>
        <NavLink to="/clienti">{t("Clienti", "Customers")}</NavLink>
        <NavLink to="/fornitori">{t("Fornitori", "Suppliers")}</NavLink>
        <div className="section">{t("Magazzino", "Warehouse")}</div>
        <NavLink to="/articoli">{t("Articoli", "Items")}</NavLink>
        <NavLink to="/movimenti">{t("Movimenti", "Stock movements")}</NavLink>
        <div className="section">{t("Vendite", "Sales")}</div>
        <NavLink to="/documenti/preventivo">{t("Preventivi", "Quotes")}</NavLink>
        <NavLink to="/documenti/ddt">{t("DDT", "Delivery notes")}</NavLink>
        <NavLink to="/documenti/fattura">{t("Fatture", "Invoices")}</NavLink>
        <NavLink to="/documenti/nota_credito">{t("Note di credito", "Credit notes")}</NavLink>
        <div className="section">{t("Amministrazione", "Administration")}</div>
        <NavLink to="/scadenzario">{t("Scadenzario", "Due dates")}</NavLink>
        <NavLink to="/impostazioni">{user.ruolo === "amministratore" ? t("Impostazioni", "Settings") : t("Il mio account", "My account")}</NavLink>
        <NavLink to="/assistenza">{t("Assistenza e feedback", "Support & feedback")}</NavLink>
      </nav>
      <div className="user-box">
        <span title={status.mode === "client" ? `Server: ${status.server_url}` : undefined}>
          {user.nome || user.username}
          <br />
          <span style={{ color: "#7f9aa1" }}>
            {user.ruolo === "amministratore" ? t("amministratore", "administrator") : t("operatore", "operator")}
            {status.mode === "client" ? t(" · in rete", " · networked") : status.mode === "server" ? " · server" : ""}
          </span>
        </span>
        <button onClick={logout}>{t("Esci", "Log out")}</button>
      </div>
      <div className="by-wolmuti">
        Gestionale Base <span className="beta">BETA</span>
        <br />
        v{status.version} · by <strong>wolmuti</strong>
      </div>
    </aside>
  );
}

/** Striscia sempre visibile: è una beta. Più l'avviso di nuova versione, se c'è. */
function TopBars() {
  const { status } = useSession();
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  useEffect(() => {
    if (!isTauri()) return;
    checkUpdate()
      .then((u) => u && isNewer(u.versione, status.version) && setUpdate(u))
      .catch(() => {});
  }, [status.version]);
  return (
    <>
      <div className="beta-bar no-print">
        <span className="beta" style={{ background: "#1c2330", color: "var(--accent)" }}>BETA</span>
        <span>
          {t(
            "Versione di prova gratuita: può contenere errori. Fai backup regolari.",
            "Free test version: it may contain bugs. Make regular backups.",
          )}
        </span>
        <Link to="/assistenza">{t("Segnala un problema", "Report a problem")}</Link>
      </div>
      {update && (
        <div className="update-banner no-print">
          {t("È disponibile la versione", "Version")} <strong>{update.versione}</strong>
          {t("", " is available")}.
          {update.pagina && (
            <a href={update.pagina} target="_blank" rel="noreferrer">{t("Scaricala da wolmuti.com", "Download it from wolmuti.com")}</a>
          )}
          <button className="small" style={{ marginLeft: "auto" }} onClick={() => setUpdate(null)}>✕</button>
        </div>
      )}
    </>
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
        <div className="app">
          <Sidebar />
          <div className="app-col">
            <TopBars />
            <main>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/clienti" element={<Parties tipo="cliente" />} />
                <Route path="/fornitori" element={<Parties tipo="fornitore" />} />
                <Route path="/articoli" element={<Items />} />
                <Route path="/movimenti" element={<Stock />} />
                <Route path="/documenti/:tipo" element={<Documents />} />
                <Route path="/documento/:tipo/:id" element={<DocumentEditor />} />
                <Route path="/stampa/:id" element={<PrintDocument />} />
                <Route path="/scadenzario" element={<Payments />} />
                <Route path="/impostazioni" element={<Settings />} />
                <Route path="/assistenza" element={<Support />} />
              </Routes>
            </main>
          </div>
        </div>
      </HashRouter>
    </CompanyProvider>
  );
}
