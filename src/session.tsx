import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ErrorBox, errMsg } from "./components/ui";
import * as api from "./lib/session";
import type { AppStatus, Mode, User } from "./lib/session";

const Ctx = createContext<{ status: AppStatus; user: User; logout: () => void; refresh: () => void } | null>(null);

export const useSession = () => useContext(Ctx)!;

/** Mostra configurazione iniziale, creazione amministratore o accesso, poi l'app. */
export function SessionGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [error, setError] = useState("");
  const refresh = () => api.appStatus().then(setStatus).catch((e) => setError(errMsg(e)));
  useEffect(() => void refresh(), []);

  if (!status) return <Centered><ErrorBox error={error} />{!error && <p className="muted">Avvio…</p>}</Centered>;
  if (status.telemetry === null) return <TelemetryConsent onDone={refresh} />;
  if (!status.mode) return <Setup onDone={refresh} />;
  if (status.needs_admin) return <CreateAdmin onDone={refresh} />;
  if (!status.user) return <Login status={status} onDone={refresh} />;
  const logout = async () => {
    await api.logout();
    refresh();
  };
  return <Ctx.Provider value={{ status, user: status.user, logout, refresh }}>{children}</Ctx.Provider>;
}

function Centered({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="auth-wrap">
      <div className="auth-box">
        <div className="auth-logo">Gestionale Base</div>
        {title && <h1>{title}</h1>}
        {children}
      </div>
    </div>
  );
}

export const TELEMETRY_INFO =
  "Inviamo solo: un codice casuale dell'installazione, versione del programma, sistema operativo (Windows, Linux o macOS) e modalità d'uso. " +
  "Dal collegamento ricaviamo solo il paese, senza salvare l'indirizzo IP. I dati del gestionale (clienti, fatture, articoli…) non escono mai dal tuo computer.";

/** Al primo avvio chiede il consenso alle statistiche anonime (opt-in: senza "Sì" non si invia nulla). */
function TelemetryConsent({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState("");
  const choose = (enabled: boolean) => async () => {
    try {
      await api.setTelemetry(enabled);
      onDone();
    } catch (err) {
      setError(errMsg(err));
    }
  };
  return (
    <Centered title="Ci aiuti a migliorare il programma?">
      <ErrorBox error={error} />
      <p>Il gestionale è gratuito. Per capire quanti lo usano e su quali computer, puoi inviarci statistiche <strong>anonime</strong>, al massimo una volta al giorno.</p>
      <p className="muted" style={{ fontSize: 13 }}>{TELEMETRY_INFO} Puoi cambiare idea quando vuoi in Impostazioni.</p>
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button className="primary" style={{ flex: 1 }} onClick={choose(true)}>Sì, invia statistiche anonime</button>
        <button style={{ flex: 1 }} onClick={choose(false)}>No, grazie</button>
      </div>
    </Centered>
  );
}

function Setup({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<Mode>("locale");
  const [url, setUrl] = useState("");
  const [port, setPort] = useState(8765);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.configure(mode, url, port);
      onDone();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const options: [Mode, string, string][] = [
    ["locale", "Uso su un solo computer", "I dati restano su questo PC. È la scelta giusta se il gestionale lo usi da una sola postazione."],
    ["server", "Server per più postazioni", "Questo PC conserva i dati e li condivide in rete locale con gli altri computer dell'ufficio. Deve restare acceso mentre gli altri lavorano."],
    ["client", "Postazione collegata a un server", "I dati sono su un altro PC dell'ufficio, già installato come server."],
  ];

  return (
    <Centered title="Come vuoi usare il gestionale?">
      <form onSubmit={submit}>
        <ErrorBox error={error} />
        {options.map(([m, title, desc]) => (
          <label key={m} className={`mode-option ${mode === m ? "selected" : ""}`}>
            <input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} />
            <div><strong>{title}</strong><div className="muted">{desc}</div></div>
          </label>
        ))}
        {mode === "server" && (
          <label className="field" style={{ marginTop: 10 }}>
            Porta di rete (lascia 8765 se non sai cosa sia)
            <input type="number" value={port} onChange={(e) => setPort(Number(e.target.value))} />
          </label>
        )}
        {mode === "client" && (
          <label className="field" style={{ marginTop: 10 }}>
            Indirizzo del server (lo trovi nel PC server, in Impostazioni › Rete)
            <input autoFocus placeholder="es. 192.168.1.10" value={url} onChange={(e) => setUrl(e.target.value)} />
          </label>
        )}
        <button className="primary wide" disabled={busy || (mode === "client" && !url.trim())}>{busy ? "Attendere…" : "Continua"}</button>
      </form>
    </Centered>
  );
}

function CreateAdmin({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ username: "admin", nome: "", password: "", conferma: "" });
  const [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.password !== f.conferma) return setError("Le due password non coincidono.");
    try {
      await api.createFirstAdmin(f.username, f.nome, f.password);
      onDone();
    } catch (err) {
      setError(errMsg(err));
    }
  };
  return (
    <Centered title="Crea l'amministratore">
      <p className="muted">L'amministratore può gestire utenti, impostazioni e backup. Conserva la password in un posto sicuro.</p>
      <form onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <label className="field">Nome utente<input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></label>
        <label className="field">Nome e cognome<input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></label>
        <label className="field">Password (almeno 8 caratteri)<input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label className="field">Ripeti password<input type="password" value={f.conferma} onChange={(e) => setF({ ...f, conferma: e.target.value })} /></label>
        <button className="primary wide">Crea e accedi</button>
      </form>
    </Centered>
  );
}

function Login({ status, onDone }: { status: AppStatus; onDone: () => void }) {
  const [username, setUsername] = useState(localStorage.getItem("ultimo-utente") ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [changeServer, setChangeServer] = useState(false);
  const [url, setUrl] = useState(status.server_url);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.login(username, password);
      localStorage.setItem("ultimo-utente", username);
      onDone();
    } catch (err) {
      setError(errMsg(err));
      setPassword("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Centered title="Accedi">
      <form onSubmit={submit} className="stack">
        <ErrorBox error={error || status.server_error || ""} />
        <label className="field">Nome utente<input autoFocus={!username} value={username} onChange={(e) => setUsername(e.target.value)} /></label>
        <label className="field">Password<input autoFocus={!!username} type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="primary wide" disabled={busy || !username || !password}>{busy ? "Accesso…" : "Accedi"}</button>
      </form>
      {status.mode === "client" && (
        <div className="muted" style={{ marginTop: 14, fontSize: 12 }}>
          Collegato a {status.server_url}.{" "}
          {!changeServer ? (
            <a href="#" onClick={(e) => (e.preventDefault(), setChangeServer(true))}>Cambia server</a>
          ) : (
            <span style={{ display: "flex", gap: 6, marginTop: 6 }}>
              <input value={url} onChange={(e) => setUrl(e.target.value)} />
              <button type="button" onClick={async () => { try { await api.configure("client", url); } catch (err) { setError(errMsg(err)); } }}>Salva</button>
            </span>
          )}
        </div>
      )}
      <div className="muted" style={{ marginTop: 8, fontSize: 11 }}>Versione {status.version}</div>
    </Centered>
  );
}
