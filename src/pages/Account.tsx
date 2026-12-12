import { useState } from "react";
import { ErrorBox, Notice, confirmAsk, errMsg, useLoad } from "../components/ui";
import { configure, changePassword, deleteUser, listUsers, saveUser, setTelemetry, type User } from "../lib/session";
import { TELEMETRY_INFO, useSession } from "../session";

export function PasswordPanel() {
  const [f, setF] = useState({ old: "", nuova: "", conferma: "" });
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const submit = async () => {
    setOk("");
    if (f.nuova !== f.conferma) return setError("Le due password non coincidono.");
    try {
      await changePassword(f.old, f.nuova);
      setF({ old: "", nuova: "", conferma: "" });
      setError("");
      setOk("Password cambiata.");
    } catch (e) {
      setError(errMsg(e));
    }
  };
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>Cambia la tua password</h2>
      <ErrorBox error={error} />
      <Notice>{ok}</Notice>
      <div className="grid">
        <label className="field">Password attuale<input type="password" value={f.old} onChange={(e) => setF({ ...f, old: e.target.value })} /></label>
        <label className="field">Nuova password (min. 8)<input type="password" value={f.nuova} onChange={(e) => setF({ ...f, nuova: e.target.value })} /></label>
        <label className="field">Ripeti nuova password<input type="password" value={f.conferma} onChange={(e) => setF({ ...f, conferma: e.target.value })} /></label>
        <div style={{ display: "flex", alignItems: "flex-end" }}><button onClick={submit} disabled={!f.old || !f.nuova}>Cambia password</button></div>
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
        <h2 style={{ margin: 0 }}>Utenti</h2>
        <div className="spacer" />
        <button onClick={() => setEdit({ username: "", nome: "", ruolo: "operatore", attivo: true, password: "" })}>+ Nuovo utente</button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        Gli <strong>amministratori</strong> gestiscono impostazioni, utenti e backup. Gli <strong>operatori</strong> lavorano su anagrafiche, magazzino e documenti.
      </p>
      <ErrorBox error={error || loadErr} />
      {edit && (
        <div className="panel" style={{ background: "#fafbfc" }}>
          <div className="grid">
            <label className="field">Nome utente<input value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} /></label>
            <label className="field">Nome e cognome<input value={edit.nome} onChange={(e) => setEdit({ ...edit, nome: e.target.value })} /></label>
            <label className="field">Ruolo
              <select value={edit.ruolo} onChange={(e) => setEdit({ ...edit, ruolo: e.target.value as User["ruolo"] })}>
                <option value="operatore">Operatore</option>
                <option value="amministratore">Amministratore</option>
              </select>
            </label>
            <label className="field">{edit.id ? "Nuova password (vuoto = invariata)" : "Password (min. 8)"}
              <input type="password" value={edit.password ?? ""} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
            </label>
            <label className="check"><input type="checkbox" checked={!!edit.attivo} onChange={(e) => setEdit({ ...edit, attivo: e.target.checked })} /> Attivo</label>
          </div>
          <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
            <button className="primary" onClick={save}>Salva utente</button>
            <button onClick={() => setEdit(null)}>Annulla</button>
          </div>
        </div>
      )}
      <table>
        <thead><tr><th>Utente</th><th>Nome</th><th>Ruolo</th><th>Ultimo accesso</th><th /></tr></thead>
        <tbody>
          {users?.map((u) => (
            <tr key={u.id}>
              <td><strong>{u.username}</strong> {!u.attivo && <span className="badge danger">disattivato</span>}</td>
              <td>{u.nome}</td>
              <td>{u.ruolo}</td>
              <td className="muted">{u.ultimo_accesso}</td>
              <td className="num">
                <button className="small" onClick={() => setEdit({ ...u, password: "" })}>Modifica</button>{" "}
                {u.id !== me.id && (
                  <button className="small danger" onClick={async () => {
                    if (!(await confirmAsk(`Eliminare l'utente ${u.username}?`))) return;
                    try { await deleteUser(u.id); reload(); } catch (e) { setError(errMsg(e)); }
                  }}>Elimina</button>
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
  const labels = { locale: "Uso su un solo computer", server: "Server per più postazioni", client: "Postazione collegata a un server" };

  const change = async (mode: "locale" | "server" | "client") => {
    const url = mode === "client" ? newUrl : "";
    if (!(await confirmAsk(`Confermi? L'app verrà riavviata.`))) return;
    try {
      await configure(mode, url, status.port);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>Rete</h2>
      <ErrorBox error={error || status.server_error || ""} />
      <p>Modalità attuale: <strong>{status.mode ? labels[status.mode] : "-"}</strong></p>
      {status.mode === "server" && (
        <div className="notice">
          Sugli altri computer installa il gestionale, scegli <strong>Postazione collegata a un server</strong> e inserisci:{" "}
          <strong>{status.lan_addresses.length ? status.lan_addresses.map((ip) => `${ip}:${status.port}`).join("  oppure  ") : `indirizzo di questo PC, porta ${status.port}`}</strong>.
          <br />
          Al primo avvio Windows può chiedere di consentire l'accesso alla rete: rispondi <strong>Consenti</strong> (reti private).
        </div>
      )}
      {status.mode === "client" && <p>Server: <strong>{status.server_url}</strong></p>}
      <div className="toolbar">
        {status.mode !== "locale" && status.mode !== "client" && <button onClick={() => change("locale")}>Passa a uso su un solo computer</button>}
        {status.mode === "locale" && <button onClick={() => change("server")}>Trasforma questo PC in server</button>}
        {status.mode === "client" && (
          <>
            <input style={{ maxWidth: 240 }} value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="es. 192.168.1.10" />
            <button onClick={() => change("client")} disabled={!newUrl.trim()}>Cambia indirizzo del server</button>
          </>
        )}
      </div>
      {status.mode === "client" && <p className="muted">Il passaggio da postazione a server va fatto reinstallando, per non creare due archivi separati.</p>}
    </div>
  );
}

/** Attiva o disattiva le statistiche anonime (solo amministratori). */
export function TelemetryPanel() {
  const { status, refresh } = useSession();
  const [error, setError] = useState("");
  const toggle = async () => {
    try {
      await setTelemetry(!status.telemetry);
      refresh();
    } catch (e) {
      setError(errMsg(e));
    }
  };
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>Statistiche anonime</h2>
      <ErrorBox error={error} />
      <p>
        Stato: <strong>{status.telemetry ? "attive" : "disattivate"}</strong>.{" "}
        {status.telemetry ? "Grazie! Ci aiuti a capire su quanti computer viene usato il gestionale." : "Non viene inviato nulla."}
      </p>
      <p className="muted" style={{ fontSize: 13 }}>{TELEMETRY_INFO} Disattivandole chiediamo anche la cancellazione dei dati già inviati da questo computer.</p>
      <div className="toolbar">
        <button onClick={toggle}>{status.telemetry ? "Disattiva statistiche" : "Attiva statistiche anonime"}</button>
      </div>
    </div>
  );
}
