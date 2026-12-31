import { isTauri } from "../lib/native";
import { UpdateButton } from "../components/UpdateButton";
import { useState } from "react";
import { ErrorBox, Notice, confirmAsk, errMsg, useLoad } from "../components/ui";
import { configure, changePassword, deleteUser, listUsers, saveUser, setInstallStats, setLanguage, setTelemetry, type User } from "../lib/session";
import { INSTALL_STATS_INFO, TELEMETRY_INFO, licenseText, useSession } from "../session";
import { LINGUE, appName, lang, paginaPrivacy, savedLang, setLang, systemLang, t, type Lang } from "../i18n";
import { savedTema, setTema, type Tema } from "../tema";
import novita from "../../novita.json";

export function PasswordPanel() {
  const [f, setF] = useState({ old: "", nuova: "", conferma: "" });
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const submit = async () => {
    setOk("");
    if (f.nuova !== f.conferma) return setError(t("le_due_password_non_coincidono"));
    try {
      await changePassword(f.old, f.nuova);
      setF({ old: "", nuova: "", conferma: "" });
      setError("");
      setOk(t("password_cambiata"));
    } catch (e) {
      setError(errMsg(e));
    }
  };
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>{t("cambia_la_tua_password")}</h2>
      <ErrorBox error={error} />
      <Notice>{ok}</Notice>
      <div className="grid">
        <label className="field">{t("password_attuale")}<input type="password" value={f.old} onChange={(e) => setF({ ...f, old: e.target.value })} /></label>
        <label className="field">{t("nuova_password_min_8")}<input type="password" value={f.nuova} onChange={(e) => setF({ ...f, nuova: e.target.value })} /></label>
        <label className="field">{t("ripeti_nuova_password")}<input type="password" value={f.conferma} onChange={(e) => setF({ ...f, conferma: e.target.value })} /></label>
        <div style={{ display: "flex", alignItems: "flex-end" }}><button onClick={submit} disabled={!f.old || !f.nuova}>{t("cambia_password")}</button></div>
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
        <h2 style={{ margin: 0 }}>{t("utenti")}</h2>
        <div className="spacer" />
        <button onClick={() => setEdit({ username: "", nome: "", ruolo: "operatore", attivo: true, password: "" })}>{t("nuovo_utente")}</button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        {t("gli_amministratori_gestiscono_impostazioni_utenti_e")}
      </p>
      <ErrorBox error={error || loadErr} />
      {edit && (
        <div className="panel" >
          <div className="grid">
            <label className="field">{t("nome_utente")}<input value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} /></label>
            <label className="field">{t("nome_e_cognome")}<input value={edit.nome} onChange={(e) => setEdit({ ...edit, nome: e.target.value })} /></label>
            <label className="field">{t("ruolo")}
              <select value={edit.ruolo} onChange={(e) => setEdit({ ...edit, ruolo: e.target.value as User["ruolo"] })}>
                <option value="operatore">{t("operatore_2")}</option>
                <option value="amministratore">{t("amministratore_2")}</option>
              </select>
            </label>
            <label className="field">{edit.id ? t("nuova_password_vuoto_invariata") : t("password_min_8")}
              <input type="password" value={edit.password ?? ""} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
            </label>
            <label className="check"><input type="checkbox" checked={!!edit.attivo} onChange={(e) => setEdit({ ...edit, attivo: e.target.checked })} /> {t("attivo")}</label>
          </div>
          <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
            <button className="primary" onClick={save}>{t("salva_utente")}</button>
            <button onClick={() => setEdit(null)}>{t("annulla")}</button>
          </div>
        </div>
      )}
      <table>
        <thead><tr><th>{t("utente")}</th><th>{t("nome")}</th><th>{t("ruolo")}</th><th>{t("ultimo_accesso")}</th><th /></tr></thead>
        <tbody>
          {users?.map((u) => (
            <tr key={u.id}>
              <td><strong>{u.username}</strong> {!u.attivo && <span className="badge danger">{t("disattivato")}</span>}</td>
              <td>{u.nome}</td>
              <td>{u.ruolo === "amministratore" ? t("amministratore") : t("operatore")}</td>
              <td className="muted">{u.ultimo_accesso}</td>
              <td className="num">
                <button className="small" onClick={() => setEdit({ ...u, password: "" })}>{t("modifica")}</button>{" "}
                {u.id !== me.id && (
                  <button className="small danger" onClick={async () => {
                    if (!(await confirmAsk(t("eliminare_l_utente", { username: u.username })))) return;
                    try { await deleteUser(u.id); reload(); } catch (e) { setError(errMsg(e)); }
                  }}>{t("elimina")}</button>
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
  const labels = { locale: t("uso_su_un_solo_computer"), server: t("server_per_piu_postazioni"), client: t("postazione_collegata_a_un_server") };

  const change = async (mode: "locale" | "server" | "client") => {
    const url = mode === "client" ? newUrl : "";
    if (!(await confirmAsk(t("confermi_l_app_verra_riavviata")))) return;
    try {
      await configure(mode, url, status.port);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>{t("rete")}</h2>
      <ErrorBox error={error || status.server_error || ""} />
      <p>{t("modalita_attuale")}: <strong>{status.mode ? labels[status.mode] : "-"}</strong></p>
      {status.mode === "server" && (
        <div className="info">
          {t("sugli_altri_computer_installa_il_gestionale")}{" "}
          <strong>{status.lan_addresses.length ? status.lan_addresses.map((ip) => `${ip}:${status.port}`).join(` ${t("oppure")} `) : t("indirizzo_di_questo_pc_porta", { port: status.port })}</strong>.
          <br />
          {t("al_primo_avvio_windows_puo_chiedere")}
        </div>
      )}
      {status.mode === "client" && <p>{t("server")}: <strong>{status.server_url}</strong></p>}
      <div className="toolbar">
        {status.mode !== "locale" && <button onClick={() => change("locale")}>{t("passa_a_uso_su_un_solo")}</button>}
        {status.mode === "locale" && <button onClick={() => change("server")}>{t("trasforma_questo_pc_in_server")}</button>}
        {status.mode === "locale" && (
          <>
            <input aria-label={t("indirizzo_del_server")} style={{ maxWidth: 260 }} value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder={t("indirizzo_del_server_es_192_168")} />
            <button onClick={() => change("client")} disabled={!newUrl.trim()}>{t("collega_questo_pc_a_un_server")}</button>
          </>
        )}
        {status.mode === "client" && (
          <>
            <input aria-label={t("indirizzo_del_server")} style={{ maxWidth: 260 }} value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder={t("es_192_168_1_10")} />
            <button onClick={() => change("client")} disabled={!newUrl.trim()}>{t("cambia_indirizzo_del_server")}</button>
          </>
        )}
      </div>
      {status.mode === "locale" && <p className="muted">{t("collegandoti_a_un_server_lavorerai_sui")}</p>}
      {status.mode === "client" && <p className="muted">{t("il_passaggio_da_postazione_a_server")}</p>}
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
      <h2 style={{ marginTop: 0 }}>{t("statistiche")}</h2>
      <ErrorBox error={error} />
      <p style={{ marginTop: 0 }}>
        <strong>{t("installazioni_e_aggiornamenti")}:</strong>{" "}
        {status.install_stats ? t("attive") : t("disattivate")}.
      </p>
      <p className="muted" style={{ fontSize: 13 }}>{INSTALL_STATS_INFO()}</p>
      <div className="toolbar">
        <button onClick={run(() => setInstallStats(!status.install_stats))}>
          {status.install_stats ? t("disattiva") : t("attiva")}
        </button>
      </div>
      <p>
        <strong>{t("statistiche_d_uso_giornaliere")}:</strong>{" "}
        {status.telemetry ? t("attive_grazie") : t("disattivate_non_viene_inviato_nulla")}
      </p>
      <p className="muted" style={{ fontSize: 13 }}>
        {TELEMETRY_INFO()}{" "}
        {t("disattivandole_chiediamo_anche_la_cancellazione_dei")}
      </p>
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <button onClick={run(() => setTelemetry(!status.telemetry))}>
          {status.telemetry ? t("disattiva_statistiche_d_uso") : t("attiva_statistiche_d_uso")}
        </button>
      </div>
    </div>
  );
}

/** Aspetto e lingua: valgono solo per questo computer. */
export function LanguagePanel() {
  const [tema, setT] = useState<Tema>(savedTema());
  const current = savedLang() ?? "auto";
  const choose = async (v: string) => {
    const l = v === "auto" ? null : (v as Lang);
    await setLanguage(l ?? "").catch(() => {});
    setLang(l);
  };
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>{t("aspetto_e_lingua")}</h2>
      <div className="grid">
        <label className="field span2">
          {t("tema")}
          <select value={tema} onChange={(e) => (setT(e.target.value as Tema), setTema(e.target.value as Tema))}>
            <option value="auto">{t("tema_come_il_computer")}</option>
            <option value="chiaro">{t("tema_chiaro")}</option>
            <option value="scuro">{t("tema_scuro")}</option>
          </select>
        </label>
        <label className="field span2">
          {t("lingua_del_programma")}
          <select value={current} onChange={(e) => choose(e.target.value)}>
            <option value="auto">{t("automatica")} ({LINGUE[systemLang()]})</option>
            {Object.entries(LINGUE).map(([k, v]) => <option key={k} value={k} lang={k}>{v}</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}

const testoNovita = () =>
  Object.entries<Record<Lang, string[]>>(novita).map(([v, n]) => `${v}\n${n[lang()].map((r) => `• ${r}`).join("\n")}`).join("\n\n");

/** Informazioni: versione, aggiornamenti, titolare, licenza e componenti di altri. */
export function AboutPanel() {
  const { status } = useSession();
  type Voce = "licenza" | "componenti" | "novita";
  const [show, setShow] = useState<"" | Voce>("");
  const [testo, setTesto] = useState("");
  const apri = async (v: Voce) => {
    if (show === v) return setShow("");
    // L'elenco dei componenti è lungo: si carica solo quando serve.
    setTesto(v === "licenza" ? licenseText() : v === "novita" ? testoNovita() : (await import("../../legal/THIRD-PARTY.txt?raw")).default);
    setShow(v);
  };
  return (
    <div className="panel" id="informazioni">
      <h2 style={{ marginTop: 0 }}>{t("informazioni")}</h2>
      <p style={{ marginTop: 0 }}>
        <strong>{appName()}</strong> <span className="beta">BETA</span> {t("versione")} {status.version}
        <br />© 2026 Fly System di Toto Alex – wolmuti
        <br />
        <a href="https://wolmuti.com" target="_blank" rel="noreferrer">wolmuti.com</a> · {status.support_email} ·{" "}
        <a href={paginaPrivacy()} target="_blank" rel="noreferrer">{t("informativa_privacy")}</a>
      </p>
      <p className="muted">{t("versione_beta_gratuita_fornita_senza_garanzie")}</p>
      <p className="muted">{t("nota_marchi")}</p>
      {isTauri() && <p><UpdateButton label={t("cerca_e_installa_aggiornamenti")} /></p>}
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <button aria-expanded={show === "novita"} onClick={() => apri("novita")}>{t("novita")}</button>
        <button aria-expanded={show === "licenza"} onClick={() => apri("licenza")}>{t("leggi_licenza_e_condizioni_beta")}</button>
        <button aria-expanded={show === "componenti"} onClick={() => apri("componenti")}>{t("componenti_di_altri")}</button>
      </div>
      {show && <div className="eula" tabIndex={0} style={{ marginTop: 10, maxHeight: 400 }}>{testo}</div>}
    </div>
  );
}
