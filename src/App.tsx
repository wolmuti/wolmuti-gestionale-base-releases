import { useEffect } from "react";
import { HashRouter, NavLink, Route, Routes } from "react-router-dom";
import { CompanyProvider, useCompany } from "./company";
import { autoBackup, isTauri } from "./lib/native";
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
        <div className="section">Anagrafiche</div>
        <NavLink to="/clienti">Clienti</NavLink>
        <NavLink to="/fornitori">Fornitori</NavLink>
        <div className="section">Magazzino</div>
        <NavLink to="/articoli">Articoli</NavLink>
        <NavLink to="/movimenti">Movimenti</NavLink>
        <div className="section">Vendite</div>
        <NavLink to="/documenti/preventivo">Preventivi</NavLink>
        <NavLink to="/documenti/ddt">DDT</NavLink>
        <NavLink to="/documenti/fattura">Fatture</NavLink>
        <NavLink to="/documenti/nota_credito">Note di credito</NavLink>
        <div className="section">Amministrazione</div>
        <NavLink to="/scadenzario">Scadenzario</NavLink>
        <NavLink to="/impostazioni">{user.ruolo === "amministratore" ? "Impostazioni" : "Il mio account"}</NavLink>
      </nav>
      <div className="user-box">
        <span title={status.mode === "client" ? `Server: ${status.server_url}` : undefined}>
          {user.nome || user.username}
          <br />
          <span style={{ color: "#6b7280" }}>{user.ruolo}{status.mode === "client" ? " · in rete" : status.mode === "server" ? " · server" : ""}</span>
        </span>
        <button onClick={logout}>Esci</button>
      </div>
    </aside>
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
            </Routes>
          </main>
        </div>
      </HashRouter>
    </CompanyProvider>
  );
}
