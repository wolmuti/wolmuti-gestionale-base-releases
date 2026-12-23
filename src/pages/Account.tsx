import { isTauri } from "../lib/native";
import { UpdateButton } from "../components/UpdateButton";
import { useState } from "react";
import { ErrorBox, Notice, confirmAsk, errMsg, useLoad } from "../components/ui";
import { configure, changePassword, deleteUser, listUsers, saveUser, setInstallStats, setLanguage, setTelemetry, type User } from "../lib/session";
import { INSTALL_STATS_INFO, TELEMETRY_INFO, licenseText, useSession } from "../session";
import { appName, savedLang, setLang, systemLang, t, type Lang } from "../i18n";

export function PasswordPanel() {
  const [f, setF] = useState({ old: "", nuova: "", conferma: "" });
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const submit = async () => {
    setOk("");
    if (f.nuova !== f.conferma) return setError(t("Le due password non coincidono.", "The two passwords do not match."));
    try {
      await changePassword(f.old, f.nuova);
      setF({ old: "", nuova: "", conferma: "" });
      setError("");
      setOk(t("Password cambiata.", "Password changed."));
    } catch (e) {
      setError(errMsg(e));
    }
  };
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>{t("Cambia la tua password", "Change your password")}</h2>
      <ErrorBox error={error} />
      <Notice>{ok}</Notice>
      <div className="grid">
        <label className="field">{t("Password attuale", "Current password")}<input type="password" value={f.old} onChange={(e) => setF({ ...f, old: e.target.value })} /></label>
        <label className="field">{t("Nuova password (min. 8)", "New password (min. 8)")}<input type="password" value={f.nuova} onChange={(e) => setF({ ...f, nuova: e.target.value })} /></label>
        <label className="field">{t("Ripeti nuova password", "Repeat new password")}<input type="password" value={f.conferma} onChange={(e) => setF({ ...f, conferma: e.target.value })} /></label>
        <div style={{ display: "flex", alignItems: "flex-end" }}><button onClick={submit} disabled={!f.old || !f.nuova}>{t("Cambia password", "Change password")}</button></div>
      </div>
    </div>
  );
}

type Edit = Partial<User> & { password?: string };

export function UsersPanel() {
  const { user: me } = useSession();
  const [users, reload, loadErr] = useLoad(listUsers, []);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [error, setError] = useState("");

  const save = async () => {
    if (!edit) return;
    try {
      await saveUser({ ...edit, password: edit.password || undefined });
      setEdit(null);
      setError("");
      reload();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <div className="panel">
      <div className="toolbar">
        <h2 style={{ margin: 0 }}>{t("Utenti", "Users")}</h2>
        <div className="spacer" />
        <button onClick={() => setEdit({ username: "", nome: "", ruolo: "operatore", attivo: true, password: "" })}>{t("+ Nuovo utente", "+ New user")}</button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        {t(
          "Gli amministratori gestiscono impostazioni, utenti e backup. Gli operatori lavorano su anagrafiche, magazzino e documenti.",
          "Administrators manage settings, users and backups. Operators work on contacts, warehouse and documents.",
        )}
      </p>
      <ErrorBox error={error || loadErr} />
      {edit && (
        <div className="panel" style={{ background: "#fafbfc" }}>
          <div className="grid">
            <label className="field">{t("Nome utente", "Username")}<input value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} /></label>
            <label className="field">{t("Nome e cognome", "Full name")}<input value={edit.nome} onChange={(e) => setEdit({ ...edit, nome: e.target.value })} /></label>
            <label className="field">{t("Ruolo", "Role")}
              <select value={edit.ruolo} onChange={(e) => setEdit({ ...edit, ruolo: e.target.value as User["ruolo"] })}>
                <option value="operatore">{t("Operatore", "Operator")}</option>
                <option value="amministratore">{t("Amministratore", "Administrator")}</option>
              </select>
            </label>
            <label className="field">{edit.id ? t("Nuova password (vuoto = invariata)", "New password (empty = unchanged)") : t("Password (min. 8)", "Password (min. 8)")}
              <input type="password" value={edit.password ?? ""} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
            </label>
            <label className="check"><input type="checkbox" checked={!!edit.attivo} onChange={(e) => setEdit({ ...edit, attivo: e.target.checked })} /> {t("Attivo", "Active")}</label>
          </div>
          <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
            <button className="primary" onClick={save}>{t("Salva utente", "Save user")}</button>
            <button onClick={() => setEdit(null)}>{t("Annulla", "Cancel")}</button>
          </div>
        </div>
      )}
      <table>
        <thead><tr><th>{t("Utente", "User")}</th><th>{t("Nome", "Name")}</th><th>{t("Ruolo", "Role")}</th><th>{t("Ultimo accesso", "Last login")}</th><th /></tr></thead>
        <tbody>
          {users?.map((u) => (
            <tr key={u.id}>
              <td><strong>{u.username}</strong> {!u.attivo && <span className="badge danger">{t("disattivato", "disabled")}</span>}</td>
              <td>{u.nome}</td>
              <td>{u.ruolo === "amministratore" ? t("amministratore", "administrator") : t("operatore", "operator")}</td>
              <td className="muted">{u.ultimo_accesso}</td>
              <td className="num">
                <button className="small" onClick={() => setEdit({ ...u, password: "" })}>{t("Modifica", "Edit")}</button>{" "}
                {u.id !== me.id && (
                  <button className="small danger" onClick={async () => {
                    if (!(await confirmAsk(t(`Eliminare l'utente ${u.username}?`, `Delete user ${u.username}?`)))) return;
                    try { await deleteUser(u.id); reload(); } catch (e) { setError(errMsg(e)); }
                  }}>{t("Elimina", "Delete")}</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function NetworkPanel() {
  const { status } = useSession();
  const [error, setError] = useState("");
  const [newUrl, setNewUrl] = useState(status.server_url);
  const labels = { locale: t("Uso su un solo computer", "Single computer"), server: t("Server per più postazioni", "Server for several workstations"), client: t("Postazione collegata a un server", "Workstation connected to a server") };

  const change = async (mode: "locale" | "server" | "client") => {
    const url = mode === "client" ? newUrl : "";
    if (!(await confirmAsk(t("Confermi? L'app verrà riavviata.", "Confirm? The app will restart.")))) return;
    try {
      await configure(mode, url, status.port);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>{t("Rete", "Network")}</h2>
      <ErrorBox error={error || status.server_error || ""} />
      <p>{t("Modalità attuale", "Current mode")}: <strong>{status.mode ? labels[status.mode] : "-"}</strong></p>
      {status.mode === "server" && (
        <div className="notice">
          {t("Sugli altri computer installa il gestionale, scegli «Postazione collegata a un server» e inserisci:", "On the other computers install the program, choose «Workstation connected to a server» and enter:")}{" "}
          <strong>{status.lan_addresses.length ? status.lan_addresses.map((ip) => `${ip}:${status.port}`).join(t("  oppure  ", "  or  ")) : t(`indirizzo di questo PC, porta ${status.port}`, `this PC's address, port ${status.port}`)}</strong>.
          <br />
          {t("Al primo avvio Windows può chiedere di consentire l'accesso alla rete: rispondi Consenti (reti private).", "On first start Windows may ask to allow network access: answer Allow (private networks).")}
        </div>
      )}
      {status.mode === "client" && <p>Server: <strong>{status.server_url}</strong></p>}
      <div className="toolbar">
        {status.mode !== "locale" && <button onClick={() => change("locale")}>{t("Passa a uso su un solo computer", "Switch to single computer")}</button>}
        {status.mode === "locale" && <button onClick={() => change("server")}>{t("Trasforma questo PC in server", "Turn this PC into a server")}</button>}
        {status.mode === "locale" && (
          <>
            <input style={{ maxWidth: 240 }} value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder={t("indirizzo del server, es. 192.168.1.10", "server address, e.g. 192.168.1.10")} />
            <button onClick={() => change("client")} disabled={!newUrl.trim()}>{t("Collega questo PC a un server", "Connect this PC to a server")}</button>
          </>
        )}
        {status.mode === "client" && (
          <>
            <input style={{ maxWidth: 240 }} value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder={t("es. 192.168.1.10", "e.g. 192.168.1.10")} />
            <button onClick={() => change("client")} disabled={!newUrl.trim()}>{t("Cambia indirizzo del server", "Change server address")}</button>
          </>
        )}
      </div>
      {status.mode === "locale" && <p className="muted">{t("Collegandoti a un server lavorerai sui dati del server; i dati salvati finora su questo PC non vengono cancellati, ma non saranno più visibili finché non torni all'uso su un solo computer.", "Once connected to a server you work on the server's data; the data saved so far on this PC is not deleted, but it is not shown until you switch back to single computer.")}</p>}
      {status.mode === "client" && <p className="muted">{t("Il passaggio da postazione a server va fatto reinstallando, per non creare due archivi separati.", "Switching from workstation to server requires reinstalling, to avoid two separate archives.")}</p>}
    </div>
  );
}

/** Statistiche: evento anonimo di installazione e, facoltative, statistiche d'uso giornaliere (solo amministratori). */
export function TelemetryPanel() {
  const { status, refresh } = useSession();
  const [error, setError] = useState("");
  const run = (fn: () => Promise<unknown>) => async () => {
    try {
      await fn();
      refresh();
    } catch (e) {
      setError(errMsg(e));
    }
  };
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>{t("Statistiche", "Statistics")}</h2>
      <ErrorBox error={error} />
      <p style={{ marginTop: 0 }}>
        <strong>{t("Installazioni e aggiornamenti", "Installations and updates")}:</strong>{" "}
        {status.install_stats ? t("attive", "on") : t("disattivate", "off")}.
      </p>
      <p className="muted" style={{ fontSize: 13 }}>{INSTALL_STATS_INFO()}</p>
      <div className="toolbar">
        <button onClick={run(() => setInstallStats(!status.install_stats))}>
          {status.install_stats ? t("Disattiva", "Turn off") : t("Attiva", "Turn on")}
        </button>
      </div>
      <p>
        <strong>{t("Statistiche d'uso giornaliere", "Daily usage statistics")}:</strong>{" "}
        {status.telemetry ? t("attive. Grazie!", "on. Thank you!") : t("disattivate (non viene inviato nulla).", "off (nothing is sent).")}
      </p>
      <p className="muted" style={{ fontSize: 13 }}>
        {TELEMETRY_INFO()}{" "}
        {t("Disattivandole chiediamo anche la cancellazione dei dati già inviati da questo computer.", "Turning them off also asks us to delete the data already sent from this computer.")}
      </p>
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <button onClick={run(() => setTelemetry(!status.telemetry))}>
          {status.telemetry ? t("Disattiva statistiche d'uso", "Turn off usage statistics") : t("Attiva statistiche d'uso", "Turn on usage statistics")}
        </button>
      </div>
    </div>
  );
}

/** Lingua dell'interfaccia: automatica (italiano sui PC in italiano, inglese altrove) o scelta. */
export function LanguagePanel() {
  const current = savedLang() ?? "auto";
  const choose = async (v: string) => {
    const l = v === "auto" ? null : (v as Lang);
    await setLanguage(l ?? "").catch(() => {});
    setLang(l);
  };
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>{t("Lingua", "Language")}</h2>
      <label className="field" style={{ maxWidth: 320 }}>
        {t("Lingua del programma", "Program language")}
        <select value={current} onChange={(e) => choose(e.target.value)}>
          <option value="auto">{t("Automatica", "Automatic")} ({systemLang() === "it" ? "Italiano" : "English"})</option>
          <option value="it">Italiano</option>
          <option value="en">English</option>
        </select>
      </label>
    </div>
  );
}

/** Informazioni sul programma, beta, firma, licenza. */
export function AboutPanel() {
  const { status } = useSession();
  const [show, setShow] = useState(false);
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>
        {t("Informazioni", "About")} · {appName()} <span className="beta">BETA</span>
      </h2>
      <p style={{ marginTop: 0 }}>
        {t("Versione", "Version")} <strong>{status.version}</strong> · by <strong>wolmuti</strong> · © 2026 wolmuti ·{" "}
        <a href="https://wolmuti.com" target="_blank" rel="noreferrer">wolmuti.com</a> · {status.support_email}
      </p>
      <p className="muted" style={{ fontSize: 13 }}>
        {t(
          "Versione BETA gratuita, fornita senza garanzie: wolmuti non è responsabile di problemi o danni al computer o ai dati, nei limiti previsti dalla legge. Il programma non è ancora firmato digitalmente: la firma arriverà con la versione ufficiale.",
          "Free BETA version provided without warranty: wolmuti is not liable for problems or damage to your computer or data, within the limits set by law. The program is not digitally signed yet: signing will come with the official release.",
        )}
      </p>
      {isTauri() && <p><UpdateButton label={t("Cerca e installa aggiornamenti", "Check for and install updates")} pagina={t("https://wolmuti.com/it/gestionale-base/", "https://wolmuti.com/en/basic-business-manager/")} /></p>}
      <button onClick={() => setShow(!show)}>{show ? t("Nascondi licenza", "Hide license") : t("Leggi licenza e condizioni beta", "Read license and beta terms")}</button>
      {show && <div className="eula" style={{ marginTop: 10, maxHeight: 400 }}>{licenseText()}</div>}
    </div>
  );
}
