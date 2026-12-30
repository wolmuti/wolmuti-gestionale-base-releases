import { useState } from "react";
import { ErrorBox, Notice, errMsg } from "../components/ui";
import { paginaPrivacy, t } from "../i18n";
import { isTauri, saveTextFile } from "../lib/native";
import { feedbackReport, feedbackSend, type Feedback } from "../lib/session";
import { useSession } from "../session";

const SUPPORT = "support@wolmuti.com";

/** Assistenza: feedback, segnalazione problemi e idee a support@wolmuti.com, con il log degli errori se l'utente vuole. */
export default function Support() {
  const { user } = useSession();
  const [f, setF] = useState<Feedback>({ tipo: "problema", messaggio: "", email: "", nome: user.nome || "", includi_log: false });
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const tipi: [Feedback["tipo"], string][] = [
    ["problema", t("problema_o_errore")],
    ["feedback", t("opinione")],
    ["idea", t("idea_o_richiesta")],
  ];

  // L'anteprima deve mostrare sempre ciò che parte davvero: a ogni modifica si chiude.
  const edit = (v: Feedback) => (setF(v), setPreview(null));

  const send = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await feedbackSend(f);
      setNotice(t("grazie_la_segnalazione_e_arrivata_a"));
      setF({ ...f, messaggio: "" });
      setPreview(null);
    } catch (e) {
      setError(errMsg(e));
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
      const p = await saveTextFile("segnalazione-gestionale.txt", `${r.oggetto}\n\n${r.testo}`, { name: t("testo"), extensions: ["txt"] });
      if (p) setNotice(t("salvata_in_allegala_a_un_email", { p, SUPPORT }));
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const showPreview = async () => {
    try {
      const r = await feedbackReport(f);
      setPreview(`${r.oggetto}\n\n${r.testo}`);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <>
      <h1>{t("assistenza")}</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        {t("il_gestionale_e_in_versione_beta")}{" "}
        <strong>{SUPPORT}</strong>.
      </p>
      <ErrorBox error={error} />
      <Notice>{notice}</Notice>

      <div className="panel">
        <div className="toolbar">
          <span className="seg">
            {tipi.map(([k, label]) => (
              <button key={k} aria-pressed={f.tipo === k} onClick={() => edit({ ...f, tipo: k })}>{label}</button>
            ))}
          </span>
        </div>
        <div className="grid">
          <label className="field span2">{t("il_tuo_nome_facoltativo")}
            <input value={f.nome} onChange={(e) => edit({ ...f, nome: e.target.value })} />
          </label>
          <label className="field span2">{t("email_per_la_risposta_facoltativa")}
            <input type="email" value={f.email} onChange={(e) => edit({ ...f, email: e.target.value })} placeholder={t("esempio_email")} />
          </label>
          <label className="field span4">
            {f.tipo === "problema"
              ? t("cosa_e_successo_cosa_stavi_facendo")
              : t("il_tuo_messaggio")}
            <textarea rows={7} value={f.messaggio} onChange={(e) => edit({ ...f, messaggio: e.target.value })} />
          </label>
          <label className="check span4">
            <input type="checkbox" checked={f.includi_log} onChange={(e) => edit({ ...f, includi_log: e.target.checked })} />
            {t("allega_il_registro_degli_errori_log")}
          </label>
        </div>
        <p className="muted" style={{ fontSize: 13 }}>
          {t("insieme_al_messaggio_inviamo_versione_sistema")}{" "}
          <a href={paginaPrivacy()} target="_blank" rel="noreferrer">{t("informativa_privacy")}</a>
        </p>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <button className="primary" disabled={busy || f.messaggio.trim().length < 5} onClick={send}>
            {busy ? t("invio") : t("invia_a_wolmuti")}
          </button>
          <button disabled={f.messaggio.trim().length < 5} onClick={viaEmail}>
            {t("invia_con_il_mio_programma_di")}
          </button>
          <button disabled={!isTauri()} onClick={saveFile}>{t("salva_su_file")}</button>
          <button disabled={!isTauri()} onClick={preview === null ? showPreview : () => setPreview(null)} aria-expanded={preview !== null}>{t("vedi_che_cosa_invio")}</button>
        </div>
        {preview !== null && <pre className="log" tabIndex={0}>{preview}</pre>}
      </div>
    </>
  );
}
