import { useState } from "react";
import { ErrorBox, Notice, errMsg } from "../components/ui";
import { t } from "../i18n";
import { isTauri, saveTextFile } from "../lib/native";
import { feedbackReport, feedbackSend, logDir, logRead, type Feedback } from "../lib/session";
import { useSession } from "../session";

const SUPPORT = "support@wolmuti.com";

/** Assistenza: feedback, segnalazione problemi e idee a support@wolmuti.com, con il log degli errori se l'utente vuole. */
export default function Support() {
  const { user, status } = useSession();
  const [f, setF] = useState<Feedback>({ tipo: "problema", messaggio: "", email: "", nome: user.nome || "", includi_log: true });
  const [log, setLog] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const tipi: [Feedback["tipo"], string][] = [
    ["problema", t("Problema o errore", "Problem or bug")],
    ["feedback", t("Opinione", "Feedback")],
    ["idea", t("Idea o richiesta", "Idea or request")],
  ];

  const send = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await feedbackSend(f);
      setNotice(t("Grazie! La segnalazione è arrivata a wolmuti. Se hai lasciato l'email ti risponderemo lì.", "Thank you! Your report reached wolmuti. If you left your email we will reply there."));
      setF({ ...f, messaggio: "" });
      setFailed(false);
    } catch (e) {
      setError(errMsg(e));
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const viaEmail = async () => {
    try {
      const r = await feedbackReport(f);
      // Il link mailto ha limiti di lunghezza: il log completo va allegato salvandolo su file.
      const body = r.testo.length > 1800 ? r.testo.slice(0, 1800) + "\n[…]" : r.testo;
      const url = `mailto:${SUPPORT}?subject=${encodeURIComponent(r.oggetto)}&body=${encodeURIComponent(body)}`;
      if (isTauri()) {
        const { openUrl } = await import("@tauri-apps/plugin-opener");
        await openUrl(url);
      } else window.location.href = url;
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const saveFile = async () => {
    try {
      const r = await feedbackReport(f);
      const p = await saveTextFile("segnalazione-gestionale.txt", `${r.oggetto}\n\n${r.testo}`, { name: t("Testo", "Text"), extensions: ["txt"] });
      if (p) setNotice(t("Salvata in {p}. Allegala a un'email per {SUPPORT}.", "Saved to {p}. Attach it to an email to {SUPPORT}.", { p, SUPPORT }));
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const showLog = async () => {
    try {
      setLog((await logRead()) || t("Il registro è vuoto: nessun errore registrato.", "The log is empty: no errors recorded."));
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const openLogDir = async () => {
    try {
      const { openPath } = await import("@tauri-apps/plugin-opener");
      await openPath(await logDir());
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <>
      <h1>{t("Assistenza e feedback", "Support & feedback")}</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        {t(
          "Il gestionale è in versione BETA: ogni segnalazione ci aiuta a migliorarlo. Scrivici problemi, errori, opinioni o idee: arrivano al team wolmuti all'indirizzo",
          "The program is in BETA: every report helps us improve it. Tell us about problems, bugs, opinions or ideas: they reach the wolmuti team at",
        )}{" "}
        <strong>{SUPPORT}</strong>.
      </p>
      <ErrorBox error={error} />
      <Notice>{notice}</Notice>

      <div className="panel">
        <div className="toolbar">
          <span className="seg">
            {tipi.map(([k, label]) => (
              <button key={k} className={f.tipo === k ? "active" : ""} onClick={() => setF({ ...f, tipo: k })}>{label}</button>
            ))}
          </span>
        </div>
        <div className="grid">
          <label className="field span2">{t("Il tuo nome (facoltativo)", "Your name (optional)")}
            <input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
          </label>
          <label className="field span2">{t("Email per la risposta (facoltativa)", "Email for our reply (optional)")}
            <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="nome@azienda.it" />
          </label>
          <label className="field span4">
            {f.tipo === "problema"
              ? t("Cosa è successo? Cosa stavi facendo e cosa ti aspettavi?", "What happened? What were you doing and what did you expect?")
              : t("Il tuo messaggio", "Your message")}
            <textarea rows={7} value={f.messaggio} onChange={(e) => setF({ ...f, messaggio: e.target.value })} />
          </label>
          <label className="check span4">
            <input type="checkbox" checked={f.includi_log} onChange={(e) => setF({ ...f, includi_log: e.target.checked })} />
            {t(
              "Allega il registro degli errori (log): contiene messaggi tecnici del programma, non i dati di clienti e fatture.",
              "Attach the error log: it contains technical messages from the program, not your customer or invoice data.",
            )}
          </label>
        </div>
        <p className="muted" style={{ fontSize: 12 }}>
          {t(
            "Insieme al messaggio inviamo versione, sistema operativo e lingua del programma. Usiamo questi dati solo per risponderti e correggere il programma.",
            "Together with your message we send the program version, operating system and language. We use this data only to reply and fix the program.",
          )}
        </p>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <button className="primary" disabled={busy || f.messaggio.trim().length < 5} onClick={send}>
            {busy ? t("Invio…", "Sending…") : t("Invia a wolmuti", "Send to wolmuti")}
          </button>
          <button disabled={f.messaggio.trim().length < 5} onClick={viaEmail} className={failed ? "primary" : ""}>
            {t("Invia con il mio programma di posta", "Send with my email program")}
          </button>
          <button disabled={!isTauri()} onClick={saveFile}>{t("Salva su file…", "Save to file…")}</button>
        </div>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("Registro degli errori", "Error log")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          {t("Il programma annota qui gli errori, per aiutarci a capire i problemi.", "The program records errors here, to help us understand problems.")}{" "}
          {status.log_path && <span style={{ fontSize: 12 }}>({status.log_path})</span>}
        </p>
        <div className="toolbar">
          <button disabled={!isTauri()} onClick={showLog}>{t("Mostra registro", "Show log")}</button>
          <button disabled={!isTauri()} onClick={openLogDir}>{t("Apri cartella del registro", "Open log folder")}</button>
        </div>
        {log !== null && <pre className="log">{log}</pre>}
      </div>
    </>
  );
}
