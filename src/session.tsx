import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ErrorBox, errMsg } from "./components/ui";
import { LINGUE, appName, lang, paginaPrivacy, setLang, t, type Lang } from "./i18n";
import logoChiaro from "./assets/logo.png";
import logoScuro from "./assets/logo-scuro.png";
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

  if (!status) return <Centered><ErrorBox error={error} />{!error && <p className="muted">{t("avvio")}</p>}</Centered>;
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

export function LangSelect() {
  const choose = async (l: Lang) => {
    await api.setLanguage(l).catch(() => {});
    setLang(l);
  };
  return (
    <select aria-label={t("lingua")} value={lang()} onChange={(e) => choose(e.target.value as Lang)}>
      {Object.entries(LINGUE).map(([k, v]) => <option key={k} value={k} lang={k}>{v}</option>)}
    </select>
  );
}

/** Logo Wolmuti, nella versione adatta al tema. */
export function Logo() {
  return (
    <picture>
      <img className="logo-chiaro" src={logoChiaro} alt="Wolmuti" />
      <img className="logo-scuro" src={logoScuro} alt="Wolmuti" />
    </picture>
  );
}

function Centered({ children, title, wide }: { children: ReactNode; title?: string; wide?: boolean }) {
  return (
    <div className="auth-wrap">
      <div className={`auth-box ${wide ? "wide-box" : ""}`}>
        <div className="auth-logo">
          <Logo /> {appName()} <span className="beta">BETA</span>
          <LangSelect />
        </div>
        {title && <h1>{title}</h1>}
        {children}
      </div>
    </div>
  );
}

export const TELEMETRY_INFO = () =>
  t("le_statistiche_d_uso_contengono_solo");

export const INSTALL_STATS_INFO = () =>
  t("a_ogni_installazione_o_aggiornamento_il");

const LICENZE: Record<Lang, string> = { it: licenzaIt, en: licenzaEn, fr: licenzaFr, pt: licenzaPt, es: licenzaEs };
export const licenseText = () => LICENZE[lang()].trim();

/** Primo avvio (e ogni nuova versione delle condizioni): licenza, condizioni beta, informativa statistiche. */
function Eula({ status, onDone }: { status: api.AppStatus; onDone: () => void }) {
  const [accept, setAccept] = useState(false);
  const [accept1341, setAccept1341] = useState(false);
  const [daily, setDaily] = useState(false);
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
    <Centered wide title={t("benvenuto_nella_beta_di_gestionale_base")}>
      <ErrorBox error={error} />
      <p style={{ marginTop: 0 }}>
        {t("questa_e_una_versione_beta_gratuita")}
      </p>
      <div className="eula" tabIndex={0}>{licenseText()}</div>
      <div className="info" style={{ marginTop: 10, fontSize: 13 }}>
        {t("il_programma_non_e_ancora_firmato")}
        <br />
        {INSTALL_STATS_INFO()}{" "}
        <a href={paginaPrivacy()} target="_blank" rel="noreferrer">{t("informativa_privacy")}</a>
      </div>
      <label className="check" style={{ marginTop: 6 }}>
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        {t("ho_letto_e_accetto_la_licenza")}
      </label>
      <label className="check" style={{ marginTop: 6 }}>
        <input type="checkbox" checked={accept1341} onChange={(e) => setAccept1341(e.target.checked)} />
        {t("approvo_specificamente_ai_sensi_degli_artt")}
      </label>
      {/* Chi ha già scelto non deve scegliere di nuovo: la scelta resta in Impostazioni › Statistiche. */}
      {status.telemetry === null && (
      <label className="check" style={{ marginTop: 6 }}>
        <input type="checkbox" checked={daily} onChange={(e) => setDaily(e.target.checked)} />
        <span>
          {t("facoltativo_invia_anche_statistiche_d_uso")}{" "}
          <span className="muted" style={{ fontSize: 12 }}>{TELEMETRY_INFO()}</span>
        </span>
      </label>
      )}
      <button className="primary wide" disabled={!accept || !accept1341} onClick={submit}>{t("accetto_e_continuo")}</button>
      <button className="wide" onClick={() => api.closeApp()}>{t("non_accetto_chiudi")}</button>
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
    ["locale", t("uso_su_un_solo_computer"), t("i_dati_restano_su_questo_pc")],
    ["server", t("server_per_piu_postazioni"), t("questo_pc_conserva_i_dati_e")],
    ["client", t("postazione_collegata_a_un_server"), t("i_dati_sono_su_un_altro")],
  ];

  return (
    <Centered title={t("come_vuoi_usare_il_gestionale")}>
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
            {t("porta_di_rete_lascia_8765_se")}
            <input type="number" value={port} onChange={(e) => setPort(Number(e.target.value))} />
          </label>
        )}
        {mode !== "client" && (
          <label className="field" style={{ marginTop: 10 }}>
            {t("cartella_dei_dati_database_e_backup_2")}
            <div style={{ display: "flex", gap: 6 }}>
              <input value={dataDir} onChange={(e) => setDataDir(e.target.value)} />
              <button type="button" onClick={async () => { const d = await pickFolder(dataDir); if (d) setDataDir(d); }}>{t("sfoglia")}</button>
            </div>
            <span className="muted" style={{ fontSize: 12 }}>{t("va_bene_quella_proposta_puoi_sceglierne")}</span>
          </label>
        )}
        {mode === "client" && (
          <label className="field" style={{ marginTop: 10 }}>
            {t("indirizzo_del_server_lo_trovi_nel")}
            <input autoFocus placeholder={t("es_192_168_1_10")} value={url} onChange={(e) => setUrl(e.target.value)} />
          </label>
        )}
        <button className="primary wide" disabled={busy || (mode === "client" && !url.trim())}>{busy ? t("attendere") : t("continua")}</button>
      </form>
    </Centered>
  );
}

function CreateAdmin({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ username: "admin", nome: "", password: "", conferma: "" });
  const [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.password !== f.conferma) return setError(t("le_due_password_non_coincidono"));
    try {
      await api.createFirstAdmin(f.username, f.nome, f.password);
      onDone();
    } catch (err) {
      setError(errMsg(err));
    }
  };
  return (
    <Centered title={t("crea_l_amministratore")}>
      <p className="muted">{t("l_amministratore_puo_gestire_utenti_impostazioni")}</p>
      <form onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <label className="field">{t("nome_utente")}<input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></label>
        <label className="field">{t("nome_e_cognome")}<input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></label>
        <label className="field">{t("password_almeno_8_caratteri")}<input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label className="field">{t("ripeti_password")}<input type="password" value={f.conferma} onChange={(e) => setF({ ...f, conferma: e.target.value })} /></label>
        <button className="primary wide">{t("crea_e_accedi")}</button>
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
    <Centered title={t("accedi")}>
      <form onSubmit={submit} className="stack">
        <ErrorBox error={error || status.server_error || ""} />
        <label className="field">{t("nome_utente")}<input autoFocus={!username} value={username} onChange={(e) => setUsername(e.target.value)} /></label>
        <label className="field">{t("password")}<input autoFocus={!!username} type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="primary wide" disabled={busy || !username || !password}>{busy ? t("accesso") : t("accedi")}</button>
      </form>
      {status.mode === "client" && (
        <div className="muted" style={{ marginTop: 14, fontSize: 12 }}>
          {t("collegato_a")} {status.server_url}.{" "}
          {!changeServer ? (
            <button className="link" onClick={() => setChangeServer(true)}>{t("cambia_server")}</button>
          ) : (
            <span style={{ display: "flex", gap: 6, marginTop: 6 }}>
              <input aria-label={t("cambia_server")} value={url} onChange={(e) => setUrl(e.target.value)} />
              <button type="button" onClick={async () => { try { await api.configure("client", url); } catch (err) { setError(errMsg(err)); } }}>{t("salva")}</button>
            </span>
          )}
        </div>
      )}
      <div className="muted" style={{ marginTop: 8, fontSize: 12 }}>{t("versione")} {status.version} · BETA · © 2026 Fly System di Toto Alex – wolmuti</div>
    </Centered>
  );
}
