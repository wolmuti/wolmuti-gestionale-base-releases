import { useCallback, useEffect, useState, type ReactNode } from "react";
import { t } from "../i18n";
import { logError } from "../lib/logger";

export function Field(props: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  className?: string;
  invalid?: boolean;
  placeholder?: string;
  step?: string;
  maxLength?: number;
}) {
  return (
    <label className={`field ${props.className ?? ""} ${props.invalid ? "invalid" : ""}`}>
      {props.label}
      <input
        type={props.type ?? "text"}
        value={props.value ?? ""}
        step={props.step}
        maxLength={props.maxLength}
        placeholder={props.placeholder}
        aria-invalid={props.invalid || undefined}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {props.invalid && <span className="hint">× {t("valore_non_valido")}</span>}
    </label>
  );
}

export function Select(props: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  options: Record<string, string> | [string | number, string][];
  className?: string;
}) {
  const opts = Array.isArray(props.options) ? props.options : Object.entries(props.options);
  return (
    <label className={`field ${props.className ?? ""}`}>
      {props.label}
      <select value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        {opts.map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Carica dati asincroni e permette di ricaricarli. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]): [T | undefined, () => void, string] {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  useEffect(() => {
    let alive = true;
    run()
      .then((d) => alive && (setData(d), setError("")))
      .catch((e) => alive && setError(errMsg(e)));
    return () => {
      alive = false;
    };
  }, [run, tick]);
  return [data, () => setTick((t) => t + 1), error];
}

export const ErrorBox = ({ error }: { error: string }) => (error ? <div className="error" role="alert">{error}</div> : null);
export const Notice = ({ children }: { children: ReactNode }) => (children ? <div className="notice" role="status">{children}</div> : null);

export const errMsg = (e: unknown) => {
  logError("Operazione non riuscita", e);
  return String((e as Error)?.message ?? e);
};

/** Richiesta di conferma con la finestra nativa del sistema operativo. */
export async function confirmAsk(message: string): Promise<boolean> {
  if ("__TAURI_INTERNALS__" in window) {
    const { ask } = await import("@tauri-apps/plugin-dialog");
    return ask(message, { title: t("conferma"), kind: "warning", okLabel: t("si"), cancelLabel: t("no") });
  }
  return window.confirm(message);
}
