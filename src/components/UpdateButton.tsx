import { useState } from "react";
import { t } from "../i18n";
import { installUpdate } from "../lib/updater";
import { errMsg } from "./ui";

/** Pulsante «Aggiorna ora»: scarica e installa la nuova versione, poi riavvia. Se non si può, rimanda al sito. */
export function UpdateButton({ pagina, label }: { pagina?: string; label?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "none" | "error">("idle");
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState("");

  const run = async () => {
    setState("busy");
    setError("");
    try {
      const installed = await installUpdate(setPercent);
      if (!installed) setState("none");
    } catch (e) {
      setError(errMsg(e));
      setState("error");
    }
  };

  return (
    <span style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <button className="primary small" disabled={state === "busy"} onClick={run}>
        {state === "busy"
          ? percent === null ? t("Aggiornamento…", "Updating…") : t("Download {percent}%…", "Downloading {percent}%…", { percent })
          : label ?? t("Aggiorna ora", "Update now")}
      </button>
      {state === "none" && <span className="muted">{t("Hai già la versione più recente.", "You already have the latest version.")}</span>}
      {state === "error" && (
        <span className="muted">
          {t("Aggiornamento automatico non riuscito", "Automatic update failed")} ({error}).{" "}
          {pagina && <a href={pagina} target="_blank" rel="noreferrer">{t("Scaricalo da wolmuti.com", "Download it from wolmuti.com")}</a>}
        </span>
      )}
    </span>
  );
}
