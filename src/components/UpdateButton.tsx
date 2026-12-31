import { useState } from "react";
import { paginaProgramma, t } from "../i18n";
import { installUpdate } from "../lib/updater";
import { errMsg } from "./ui";

/** Pulsante «Aggiorna ora»: scarica e installa la nuova versione, poi riavvia. Se non si può, rimanda al sito. */
export function UpdateButton({ label }: { label?: string }) {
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
      <button className="small" disabled={state === "busy"} onClick={run}>
        {state === "busy"
          ? percent === null ? t("aggiornamento") : t("download", { percent })
          : label ?? t("aggiorna_ora")}
      </button>
      {state === "none" && <span className="muted">{t("hai_gia_la_versione_piu_recente")}</span>}
      {state === "error" && (
        <span className="bad">
          {t("aggiornamento_automatico_non_riuscito")} ({error}).{" "}
          <a href={paginaProgramma()} target="_blank" rel="noreferrer">{t("scaricalo_da_wolmuti_com")}</a>
        </span>
      )}
    </span>
  );
}
