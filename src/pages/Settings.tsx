import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useCompany } from "../company";
import { ErrorBox, Field, Notice, Select, confirmAsk, errMsg } from "../components/ui";
import { REGIMI_FISCALI } from "../lib/codes";
import { backupManual, isTauri, moveData, openBackupDir, pickFolder, pickImageDataUrl, restoreFromFile } from "../lib/native";
import { exportAll } from "../lib/export";
import { saveCompany } from "../lib/repo";
import type { Company } from "../lib/types";
import { useSession } from "../session";
import { AboutPanel, LanguagePanel, NetworkPanel, PasswordPanel, TelemetryPanel, UsersPanel } from "./Account";
import { t } from "../i18n";
import { isValidCodiceFiscale, isValidPartitaIva } from "../lib/validators";

const COLORI = ["#1c74bd", "#0f766e", "#7c3aed", "#c2410c", "#be123c", "#334155", "#15803d", "#a16207"];

export default function Settings() {
  const { company, reload } = useCompany();
  const { user, status } = useSession();
  const [c, setC] = useState<Company>(company);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => setC(company), [company]);
  const { search } = useLocation();
  useEffect(() => {
    if (search === "?aggiornamenti") document.getElementById("informazioni")?.scrollIntoView();
  }, [search]);
  const set = (k: keyof Company) => (v: string) => setC({ ...c, [k]: v });

  const save = async () => {
    const errs = [];
    if (c.piva && !isValidPartitaIva(c.piva)) errs.push(t("partita_iva_non_valida"));
    if (c.cf && !isValidCodiceFiscale(c.cf)) errs.push(t("codice_fiscale_non_valido"));
    if (errs.length) return setError(errs.join("\n"));
    try {
      await saveCompany({ ...c, cf: c.cf.toUpperCase(), provincia: c.provincia.toUpperCase() });
      reload();
      setError("");
      setNotice(t("impostazioni_salvate"));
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
        <h1>{t("il_mio_account")}</h1>
        <p className="muted">{t("utente")} <strong>{user.username}</strong>. {t("le_impostazioni_dell_azienda_le_modifica")}</p>
        <PasswordPanel />
        <LanguagePanel />
        <AboutPanel />
      </>
    );

  return (
    <>
      <h1>{t("impostazioni")}</h1>
      <ErrorBox error={error} />
      <Notice>{notice}</Notice>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("dati_aziendali")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{t("questi_dati_compaiono_su_documenti_stampati")}</p>
        <div className="grid">
          <Field className="span2" label={t("ragione_sociale")} value={c.denominazione} onChange={set("denominazione")} />
          <Field label={t("nome_ditta_individuale_senza_ragione_sociale")} value={c.nome} onChange={set("nome")} />
          <Field label={t("cognome")} value={c.cognome} onChange={set("cognome")} />
          <Field label={t("partita_iva")} value={c.piva} onChange={set("piva")} invalid={!!c.piva && !isValidPartitaIva(c.piva)} />
          <Field label={t("codice_fiscale")} value={c.cf} onChange={set("cf")} invalid={!!c.cf && !isValidCodiceFiscale(c.cf)} />
          <Select className="span2" label={t("regime_fiscale")} value={c.regime_fiscale} onChange={set("regime_fiscale")}
            options={Object.fromEntries(Object.entries(REGIMI_FISCALI).map(([k, v]) => [k, `${k} - ${v}`]))} />
          {c.regime_fiscale === "RF19" && (
            <div className="span4">
              <label className="check">
                <input type="checkbox" checked={c.forfettario_con_iva} onChange={(e) => setC({ ...c, forfettario_con_iva: e.target.checked })} />
                {t("forfettario_con_iva")}
              </label>
              <p className="muted" style={{ margin: "4px 0 0", fontSize: 12 }}>{t("forfettario_con_iva_aiuto")}</p>
            </div>
          )}
          <Field className="span2" label={t("indirizzo")} value={c.indirizzo} onChange={set("indirizzo")} />
          <Field label={t("cap")} value={c.cap} onChange={set("cap")} maxLength={5} />
          <Field label={t("comune")} value={c.comune} onChange={set("comune")} />
          <Field label={t("provincia_sigla")} value={c.provincia} onChange={set("provincia")} maxLength={2} />
          <Field label={t("rea_ufficio_sigla_provincia")} value={c.rea_ufficio} onChange={set("rea_ufficio")} maxLength={2} />
          <Field label={t("rea_numero")} value={c.rea_numero} onChange={set("rea_numero")} />
          <Field label={t("telefono")} value={c.telefono} onChange={set("telefono")} />
          <Field label={t("email")} value={c.email} onChange={set("email")} />
          <Field label="PEC" value={c.pec} onChange={set("pec")} />
          <Field className="span2" label="IBAN" value={c.iban} onChange={set("iban")} />
          <Field label={t("banca")} value={c.banca} onChange={set("banca")} />
          <label className="field span4">{t("note_a_pie_di_pagina_es")}<textarea rows={3} value={c.note_piede} onChange={(e) => set("note_piede")(e.target.value)} /></label>
        </div>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("logo_e_colori")}</h2>
        <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            {c.logo ? <img className="logo-preview" src={c.logo} alt={t("logo")} /> : <div className="logo-preview muted">{t("nessun_logo")}</div>}
            <div className="toolbar" style={{ marginTop: 8 }}>
              <button disabled={!isTauri()} onClick={run(async () => { const l = await pickImageDataUrl(); if (l) setC({ ...c, logo: l }); })}>{t("scegli_logo")}</button>
              {c.logo && <button onClick={() => setC({ ...c, logo: "" })}>{t("rimuovi")}</button>}
            </div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>{t("colore_dei_documenti")}</div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              {COLORI.map((col) => (
                <button key={col} className="swatch" title={col} aria-label={col} aria-pressed={c.colore === col} onClick={() => setC({ ...c, colore: col })} style={{ background: col }} />
              ))}
              <input type="color" aria-label={t("colore_dei_documenti")} value={c.colore} onChange={(e) => setC({ ...c, colore: e.target.value })} style={{ width: 40, height: 30, padding: 2 }} />
            </div>
          </div>
        </div>
      </div>
      <div className="toolbar"><button className="primary" onClick={save}>{t("salva_impostazioni")}</button></div>

      <UsersPanel />
      <NetworkPanel />
      <PasswordPanel />
      <LanguagePanel />
      <TelemetryPanel />

      {status.mode !== "client" && <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("backup")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          {t("ogni_giorno_all_apertura_viene_fatto")}
        </p>
        <p>{t("cartella_dei_dati_database_e_backup")}: <code>{status.data_dir}</code></p>
        <div className="toolbar">
          <button disabled={!isTauri()} onClick={run(async () => {
            const d = await pickFolder(status.data_dir);
            if (!d) return;
            if (await confirmAsk(t("spostare_database_e_backup_in_il", { d }))) await moveData(d);
          })}>{t("sposta_i_dati_in_un_altra")}</button>
        </div>
        <div className="toolbar">
          <button onClick={run(async () => { const p = await backupManual(); if (p) setNotice(t("backup_salvato_in", { p })); })} disabled={!isTauri()}>{t("crea_backup_ora")}</button>
          <button onClick={run(async () => { const p = await exportAll(); if (p) setNotice(t("dati_esportati_in", { p })); })} disabled={!isTauri()}>{t("esporta_tutti_i_dati")}</button>
          <button onClick={run(openBackupDir)} disabled={!isTauri()}>{t("apri_cartella_backup_automatici")}</button>
          <button className="danger" disabled={!isTauri()} onClick={run(async () => {
            if (await confirmAsk(t("il_ripristino_sostituisce_tutti_i_dati"))) await restoreFromFile();
          })}>{t("ripristina_da_backup")}</button>
        </div>
      </div>}
      <AboutPanel />
    </>
  );
}
