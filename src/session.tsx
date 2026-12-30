import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ErrorBox, errMsg } from "./components/ui";
import { appName, lang, LINGUE, setLang, t, type Lang } from "./i18n";
import licenzaIt from "../legal/LICENZA-IT.txt?raw";
import licenzaEn from "../legal/LICENZA-EN.txt?raw";
import licenzaFr from "../legal/LICENZA-FR.txt?raw";
import licenzaPt from "../legal/LICENZA-PT.txt?raw";
import licenzaEs from "../legal/LICENZA-ES.txt?raw";
import * as api from "./lib/session";
import { pickFolder } from "./lib/native";
import type { AppStatus, Mode, User } from "./lib/session";

const Ctx = createContext<{ status: AppStatus; user: User; logout: () => void; refresh: () => void } | null>(null);

export const useSession = () => useContext(Ctx)!;

/** Mostra configurazione iniziale, creazione amministratore o accesso, poi l'app. */
export function SessionGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [error, setError] = useState("");
  const refresh = () => api.appStatus().then(setStatus).catch((e) => setError(errMsg(e)));
  useEffect(() => {
    // Allinea la lingua dei messaggi del programma a quella dell'interfaccia.
    api.setLanguage(lang()).catch(() => {}).finally(refresh);
  }, []);

  if (!status) return <Centered><ErrorBox error={error} />{!error && <p className="muted">{t("Avvio…", "Starting…")}</p>}</Centered>;
  if (!status.eula_accepted) return <Eula status={status} onDone={refresh} />;
  if (!status.mode) return <Setup status={status} onDone={refresh} />;
  if (status.needs_admin) return <CreateAdmin onDone={refresh} />;
  if (!status.user) return <Login status={status} onDone={refresh} />;
  const logout = async () => {
    await api.logout();
    refresh();
  };
  return <Ctx.Provider value={{ status, user: status.user, logout, refresh }}>{children}</Ctx.Provider>;
}

export function LangSwitch() {
  const choose = (l: Lang) => () => l !== lang() && setLang(l);
  return (
    <span className="lang-switch">
      {(Object.keys(LINGUE) as Lang[]).map((l) => (
        <button key={l} type="button" title={LINGUE[l]} className={lang() === l ? "active" : ""} onClick={choose(l)}>{l.toUpperCase()}</button>
      ))}
    </span>
  );
}

function Centered({ children, title, wide }: { children: ReactNode; title?: string; wide?: boolean }) {
  return (
    <div className="auth-wrap">
      <div className={`auth-box ${wide ? "wide-box" : ""}`}>
        <div className="auth-logo">
          {appName()} <span className="beta">BETA</span>
          <LangSwitch />
        </div>
        {title && <h1>{title}</h1>}
        {children}
      </div>
    </div>
  );
}

export const TELEMETRY_INFO = () =>
  t(
    "Le statistiche d'uso contengono solo: un codice casuale dell'installazione, versione del programma, sistema operativo e modalità d'uso. Il paese è quello impostato sul computer: l'indirizzo IP non viene registrato. I dati del gestionale (clienti, fatture, articoli…) non escono mai dal tuo computer.",
    "Usage statistics contain only: a random installation code, program version, operating system and usage mode. The country is the one set on the computer: the IP address is not recorded. Your business data (customers, invoices, items…) never leaves your computer.",
  );

export const INSTALL_STATS_INFO = () =>
  t(
    "A ogni installazione o aggiornamento il programma invia a wolmuti un messaggio anonimo per le statistiche interne: versione, sistema operativo, architettura, lingua e paese impostato sul computer (l'indirizzo IP non viene registrato). Nessun codice identificativo e nessun dato aziendale.",
    "On every installation or update the program sends wolmuti an anonymous message for internal statistics: version, operating system, architecture, language and the country set on the computer (the IP address is not recorded). No identifiers and no business data.",
  );

export const licenseText = () => ({ it: licenzaIt, en: licenzaEn, fr: licenzaFr, pt: licenzaPt, es: licenzaEs })[lang()].trim();

/** Primo avvio (e ogni nuova versione delle condizioni): licenza, condizioni beta, informativa statistiche. */
function Eula({ status, onDone }: { status: api.AppStatus; onDone: () => void }) {
  const [accept, setAccept] = useState(false);
  const [accept1341, setAccept1341] = useState(false);
  const [daily, setDaily] = useState(status.telemetry ?? false);
  const [error, setError] = useState("");
  const submit = async () => {
    try {
      await api.acceptEula(daily);
      onDone();
    } catch (err) {
      setError(errMsg(err));
    }
  };
  return (
    <Centered wide title={t("Benvenuto nella beta di Wolmuti Gestionale Base", "Welcome to the Wolmuti Gestionale Base beta")}>
      <ErrorBox error={error} />
      <p style={{ marginTop: 0 }}>
        {t(
          "Questa è una versione BETA gratuita: può contenere errori. Leggi e accetta le condizioni d'uso per continuare.",
          "This is a free BETA version: it may contain bugs. Read and accept the terms of use to continue.",
        )}
      </p>
      <div className="eula" tabIndex={0}>{licenseText()}</div>
      <div className="notice" style={{ marginTop: 10, fontSize: 13 }}>
        {t(
          "Il programma non è ancora firmato digitalmente: Windows o macOS possono mostrare un avviso. Verrà firmato con la versione ufficiale.",
          "The program is not digitally signed yet: Windows or macOS may show a warning. It will be signed with the official release.",
        )}
        <br />
        {INSTALL_STATS_INFO()}
      </div>
      <label className="check" style={{ marginTop: 6 }}>
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        {t("Ho letto e accetto la licenza d'uso e le condizioni della versione beta.", "I have read and accept the license and the beta terms.")}
      </label>
      <label className="check" style={{ marginTop: 6 }}>
        <input type="checkbox" checked={accept1341} onChange={(e) => setAccept1341(e.target.checked)} />
        {t(
          "Approvo specificamente, ai sensi degli artt. 1341 e 1342 c.c., le clausole 3, 4, 5, 6, 8, 11, 12 e 13.",
          "I specifically approve, under articles 1341 and 1342 of the Italian Civil Code, clauses 3, 4, 5, 6, 8, 11, 12 and 13.",
        )}
      </label>
      <label className="check" style={{ marginTop: 6 }}>
        <input type="checkbox" checked={daily} onChange={(e) => setDaily(e.target.checked)} />
        <span>
          {t("Facoltativo: invia anche statistiche d'uso anonime giornaliere.", "Optional: also send daily anonymous usage statistics.")}{" "}
          <span className="muted" style={{ fontSize: 12 }}>{TELEMETRY_INFO()}</span>
        </span>
      </label>
      <button className="primary wide" disabled={!accept || !accept1341} onClick={submit}>{t("Accetto e continuo", "Accept and continue")}</button>
    </Centered>
  );
}

function Setup({ status, onDone }: { status: AppStatus; onDone: () => void }) {
  const [mode, setMode] = useState<Mode>("locale");
  const [dataDir, setDataDir] = useState(status.default_data_dir);
  const [url, setUrl] = useState("");
  const [port, setPort] = useState(8765);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.configure(mode, url, port, mode === "client" ? "" : dataDir);
      onDone();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const options: [Mode, string, string][] = [
    ["locale", t("Uso su un solo computer", "Single computer"), t("I dati restano su questo PC. È la scelta giusta se il gestionale lo usi da una sola postazione.", "Data stays on this PC. The right choice if you use the program from one workstation only.")],
    ["server", t("Server per più postazioni", "Server for several workstations"), t("Questo PC conserva i dati e li condivide in rete locale con gli altri computer dell'ufficio. Deve restare acceso mentre gli altri lavorano.", "This PC keeps the data and shares it on the local network with the other office computers. It must stay on while the others work.")],
    ["client", t("Postazione collegata a un server", "Workstation connected to a server"), t("I dati sono su un altro PC dell'ufficio, già installato come server.", "Data is on another office PC, already installed as a server.")],
  ];

  return (
    <Centered title={t("Come vuoi usare il gestionale?", "How do you want to use the program?")}>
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
            {t("Porta di rete (lascia 8765 se non sai cosa sia)", "Network port (leave 8765 if unsure)")}
            <input type="number" value={port} onChange={(e) => setPort(Number(e.target.value))} />
          </label>
        )}
        {mode !== "client" && (
          <label className="field" style={{ marginTop: 10 }}>
            {t("Cartella dei dati (database e backup)", "Data folder (database and backups)")}
            <div style={{ display: "flex", gap: 6 }}>
              <input value={dataDir} onChange={(e) => setDataDir(e.target.value)} />
              <button type="button" onClick={async () => { const d = await pickFolder(dataDir); if (d) setDataDir(d); }}>{t("Sfoglia…", "Browse…")}</button>
            </div>
            <span className="muted" style={{ fontSize: 12 }}>{t("Va bene quella proposta; puoi sceglierne un'altra, per esempio su un secondo disco. Si può cambiare anche dopo, da Impostazioni › Backup.", "The suggested one is fine; you can choose another, for example on a second disk. It can also be changed later in Settings › Backup.")}</span>
          </label>
        )}
        {mode === "client" && (
          <label className="field" style={{ marginTop: 10 }}>
            {t("Indirizzo del server (lo trovi nel PC server, in Impostazioni › Rete)", "Server address (shown on the server PC in Settings › Network)")}
            <input autoFocus placeholder={t("es. 192.168.1.10", "e.g. 192.168.1.10")} value={url} onChange={(e) => setUrl(e.target.value)} />
          </label>
        )}
        <button className="primary wide" disabled={busy || (mode === "client" && !url.trim())}>{busy ? t("Attendere…", "Please wait…") : t("Continua", "Continue")}</button>
      </form>
    </Centered>
  );
}

function CreateAdmin({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ username: "admin", nome: "", password: "", conferma: "" });
  const [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.password !== f.conferma) return setError(t("Le due password non coincidono.", "The two passwords do not match."));
    try {
      await api.createFirstAdmin(f.username, f.nome, f.password);
      onDone();
    } catch (err) {
      setError(errMsg(err));
    }
  };
  return (
    <Centered title={t("Crea l'amministratore", "Create the administrator")}>
      <p className="muted">{t("L'amministratore può gestire utenti, impostazioni e backup. Conserva la password in un posto sicuro.", "The administrator manages users, settings and backups. Keep the password in a safe place.")}</p>
      <form onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <label className="field">{t("Nome utente", "Username")}<input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></label>
        <label className="field">{t("Nome e cognome", "Full name")}<input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></label>
        <label className="field">{t("Password (almeno 8 caratteri)", "Password (at least 8 characters)")}<input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label className="field">{t("Ripeti password", "Repeat password")}<input type="password" value={f.conferma} onChange={(e) => setF({ ...f, conferma: e.target.value })} /></label>
        <button className="primary wide">{t("Crea e accedi", "Create and log in")}</button>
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
    <Centered title={t("Accedi", "Log in")}>
      <form onSubmit={submit} className="stack">
        <ErrorBox error={error || status.server_error || ""} />
        <label className="field">{t("Nome utente", "Username")}<input autoFocus={!username} value={username} onChange={(e) => setUsername(e.target.value)} /></label>
        <label className="field">{t("Password", "Password")}<input autoFocus={!!username} type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="primary wide" disabled={busy || !username || !password}>{busy ? t("Accesso…", "Logging in…") : t("Accedi", "Log in")}</button>
      </form>
      {status.mode === "client" && (
        <div className="muted" style={{ marginTop: 14, fontSize: 12 }}>
          {t("Collegato a", "Connected to")} {status.server_url}.{" "}
          {!changeServer ? (
            <a href="#" onClick={(e) => (e.preventDefault(), setChangeServer(true))}>{t("Cambia server", "Change server")}</a>
          ) : (
            <span style={{ display: "flex", gap: 6, marginTop: 6 }}>
              <input value={url} onChange={(e) => setUrl(e.target.value)} />
              <button type="button" onClick={async () => { try { await api.configure("client", url); } catch (err) { setError(errMsg(err)); } }}>{t("Salva", "Save")}</button>
            </span>
          )}
        </div>
      )}
      <div className="muted" style={{ marginTop: 8, fontSize: 11 }}>{t("Versione", "Version")} {status.version} · BETA · © 2026 wolmuti</div>
    </Centered>
  );
}
