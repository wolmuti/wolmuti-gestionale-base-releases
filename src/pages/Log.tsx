import { useState } from "react";
import { ErrorBox, errMsg, useLoad } from "../components/ui";
import { t } from "../i18n";
import { isTauri } from "../lib/native";
import { logDir, logRead } from "../lib/session";
import { useSession } from "../session";
import { parseLog } from "../lib/logger";

/** Registro: che cosa ha fatto il programma e quali errori ha incontrato. Resta su questo computer. */
export default function Log() {
  const { status } = useSession();
  const [filtro, setFiltro] = useState<"tutto" | "errori">("tutto");
  const [error, setError] = useState("");
  const [testo, reload, loadErr] = useLoad(() => (isTauri() ? logRead() : Promise.resolve("")), []);
  const righe = parseLog(testo ?? "").filter((r) => filtro === "tutto" || r.livello !== "INFO").reverse();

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
      <h1>{t("registro")}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{t("il_programma_annota_qui_gli_errori")} {status.log_path}</p>
      <ErrorBox error={error || loadErr} />
      <div className="toolbar">
        <select aria-label={t("mostra")} style={{ width: 220 }} value={filtro} onChange={(e) => setFiltro(e.target.value as never)}>
          <option value="tutto">{t("tutte_le_operazioni")}</option>
          <option value="errori">{t("solo_errori_e_avvisi")}</option>
        </select>
        <button onClick={reload}>{t("aggiorna_elenco")}</button>
        <button disabled={!isTauri()} onClick={openLogDir}>{t("apri_cartella_del_registro")}</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t("quando")}</th><th>{t("esito")}</th><th>{t("descrizione")}</th></tr></thead>
          <tbody>
            {righe.map((r, i) => (
              <tr key={i}>
                <td style={{ whiteSpace: "nowrap" }}>{r.quando}</td>
                <td>{r.livello === "INFO" ? <span className="badge ok">{t("riuscito")}</span> : r.livello === "WARN" ? <span className="badge warn">{t("avviso")}</span> : <span className="badge danger">{t("errore")}</span>}</td>
                <td style={{ overflowWrap: "anywhere" }}>{r.testo}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {righe.length === 0 && <div className="empty">{t("il_registro_e_vuoto_nessun_errore")}</div>}
      </div>
    </>
  );
}
