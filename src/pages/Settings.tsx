import { useEffect, useState } from "react";
import { useCompany } from "../company";
import { ErrorBox, Field, Notice, Select, confirmAsk, errMsg } from "../components/ui";
import { REGIMI_FISCALI } from "../lib/codes";
import { backupManual, isTauri, moveData, openBackupDir, pickFolder, pickImageDataUrl, restoreFromFile } from "../lib/native";
import { saveCompany } from "../lib/repo";
import type { Company } from "../lib/types";
import { useSession } from "../session";
import { AboutPanel, LanguagePanel, NetworkPanel, PasswordPanel, TelemetryPanel, UsersPanel } from "./Account";
import { t } from "../i18n";
import { isValidCodiceFiscale, isValidPartitaIva } from "../lib/validators";

const COLORI = ["#0f766e", "#1f6feb", "#7c3aed", "#c2410c", "#be123c", "#334155", "#15803d", "#a16207"];

export default function Settings() {
  const { company, reload } = useCompany();
  const { user, status } = useSession();
  const [c, setC] = useState<Company>(company);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => setC(company), [company]);
  const set = (k: keyof Company) => (v: string) => setC({ ...c, [k]: v });

  const save = async () => {
    const errs = [];
    if (c.piva && !isValidPartitaIva(c.piva)) errs.push(t("Partita IVA non valida.", "Invalid VAT number."));
    if (c.cf && !isValidCodiceFiscale(c.cf)) errs.push(t("Codice fiscale non valido.", "Invalid tax code."));
    if (errs.length) return setError(errs.join("\n"));
    try {
      await saveCompany({ ...c, cf: c.cf.toUpperCase(), provincia: c.provincia.toUpperCase() });
      reload();
      setError("");
      setNotice(t("Impostazioni salvate.", "Settings saved."));
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const run = (fn: () => Promise<unknown>) => async () => {
    try {
      setError("");
      await fn();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  if (user.ruolo !== "amministratore")
    return (
      <>
        <h1>{t("Il mio account", "My account")}</h1>
        <p className="muted">{t("Utente", "User")} <strong>{user.username}</strong>. {t("Le impostazioni dell'azienda le modifica un amministratore.", "Company settings are changed by an administrator.")}</p>
        <PasswordPanel />
        <LanguagePanel />
        <AboutPanel />
      </>
    );

  return (
    <>
      <h1>{t("Impostazioni", "Settings")}</h1>
      <ErrorBox error={error} />
      <Notice>{notice}</Notice>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("Dati aziendali", "Company details")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{t("Questi dati compaiono su documenti stampati e nella fattura elettronica.", "These details appear on printed documents and in the e-invoice.")}</p>
        <div className="grid">
          <Field className="span2" label={t("Ragione sociale", "Company name")} value={c.denominazione} onChange={set("denominazione")} />
          <Field label={t("Nome (ditta individuale senza ragione sociale)", "First name (sole trader without company name)")} value={c.nome} onChange={set("nome")} />
          <Field label={t("Cognome", "Last name")} value={c.cognome} onChange={set("cognome")} />
          <Field label={t("Partita IVA", "VAT number")} value={c.piva} onChange={set("piva")} invalid={!!c.piva && !isValidPartitaIva(c.piva)} />
          <Field label={t("Codice fiscale", "Tax code")} value={c.cf} onChange={set("cf")} invalid={!!c.cf && !isValidCodiceFiscale(c.cf)} />
          <Select className="span2" label={t("Regime fiscale", "Tax regime")} value={c.regime_fiscale} onChange={set("regime_fiscale")}
            options={Object.fromEntries(Object.entries(REGIMI_FISCALI).map(([k, v]) => [k, `${k} - ${v}`]))} />
          <Field className="span2" label={t("Indirizzo", "Address")} value={c.indirizzo} onChange={set("indirizzo")} />
          <Field label={t("CAP", "Postcode")} value={c.cap} onChange={set("cap")} maxLength={5} />
          <Field label={t("Comune", "Town")} value={c.comune} onChange={set("comune")} />
          <Field label={t("Provincia (sigla)", "Province (code)")} value={c.provincia} onChange={set("provincia")} maxLength={2} />
          <Field label={t("REA: ufficio (sigla provincia)", "REA: office (province code)")} value={c.rea_ufficio} onChange={set("rea_ufficio")} maxLength={2} />
          <Field label={t("REA: numero", "REA: number")} value={c.rea_numero} onChange={set("rea_numero")} />
          <Field label={t("Telefono", "Phone")} value={c.telefono} onChange={set("telefono")} />
          <Field label="Email" value={c.email} onChange={set("email")} />
          <Field label="PEC" value={c.pec} onChange={set("pec")} />
          <Field className="span2" label="IBAN" value={c.iban} onChange={set("iban")} />
          <Field label={t("Banca", "Bank")} value={c.banca} onChange={set("banca")} />
          <label className="field span4">{t("Note a piè di pagina (es. condizioni di vendita)", "Footer notes (e.g. terms of sale)")}<textarea rows={3} value={c.note_piede} onChange={(e) => set("note_piede")(e.target.value)} /></label>
        </div>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("Logo e colori", "Logo and colours")}</h2>
        <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            {c.logo ? <img className="logo-preview" src={c.logo} alt="logo" /> : <div className="logo-preview muted">{t("Nessun logo", "No logo")}</div>}
            <div className="toolbar" style={{ marginTop: 8 }}>
              <button disabled={!isTauri()} onClick={run(async () => { const l = await pickImageDataUrl(); if (l) setC({ ...c, logo: l }); })}>{t("Scegli logo…", "Choose logo…")}</button>
              {c.logo && <button className="danger" onClick={() => setC({ ...c, logo: "" })}>{t("Rimuovi", "Remove")}</button>}
            </div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>{t("Colore principale", "Main colour")}</div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              {COLORI.map((col) => (
                <button key={col} title={col} onClick={() => setC({ ...c, colore: col })}
                  style={{ width: 28, height: 28, padding: 0, background: col, borderRadius: "50%", outline: c.colore === col ? "3px solid #0003" : "none" }} />
              ))}
              <input type="color" value={c.colore} onChange={(e) => setC({ ...c, colore: e.target.value })} style={{ width: 40, height: 30, padding: 2 }} />
            </div>
          </div>
        </div>
      </div>
      <div className="toolbar"><button className="primary" onClick={save}>{t("Salva impostazioni", "Save settings")}</button></div>

      <UsersPanel />
      <NetworkPanel />
      <PasswordPanel />
      <LanguagePanel />
      <TelemetryPanel />

      {status.mode !== "client" && <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("Backup", "Backup")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          {t(
            "Ogni giorno, all'apertura, viene fatto un backup automatico (si conservano gli ultimi 15). Ti consigliamo di copiare periodicamente un backup anche su una chiavetta o un servizio cloud.",
            "Every day, on startup, an automatic backup is made (the last 15 are kept). We recommend regularly copying a backup to a USB stick or cloud service too.",
          )}
        </p>
        <p>{t("Cartella dei dati (database e backup automatici)", "Data folder (database and automatic backups)")}: <code>{status.data_dir}</code></p>
        <div className="toolbar">
          <button disabled={!isTauri()} onClick={run(async () => {
            const d = await pickFolder(status.data_dir);
            if (!d) return;
            if (await confirmAsk(t("Spostare database e backup in {d}? Il programma si riavvierà. I file nella cartella attuale restano come copia di sicurezza.", "Move database and backups to {d}? The program will restart. The files in the current folder are kept as a safety copy.", { d }))) await moveData(d);
          })}>{t("Sposta i dati in un'altra cartella…", "Move data to another folder…")}</button>
        </div>
        <div className="toolbar">
          <button onClick={run(async () => { const p = await backupManual(); if (p) setNotice(t("Backup salvato in {p}", "Backup saved to {p}", { p })); })} disabled={!isTauri()}>{t("Crea backup ora…", "Back up now…")}</button>
          <button onClick={run(openBackupDir)} disabled={!isTauri()}>{t("Apri cartella backup automatici", "Open automatic backups folder")}</button>
          <button className="danger" disabled={!isTauri()} onClick={run(async () => {
            if (await confirmAsk(t("Il ripristino sostituisce TUTTI i dati attuali con quelli del backup. Continuare?", "Restoring replaces ALL current data with the backup. Continue?"))) await restoreFromFile();
          })}>{t("Ripristina da backup…", "Restore from backup…")}</button>
        </div>
      </div>}
      <AboutPanel />
    </>
  );
}
