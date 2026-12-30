import { useEffect, useState } from "react";
import { useCompany } from "../company";
import { ErrorBox, Field, Notice, Select, confirmAsk, errMsg } from "../components/ui";
import { REGIMI_FISCALI } from "../lib/codes";
import { backupManual, isTauri, openBackupDir, pickImageDataUrl, restoreFromFile } from "../lib/native";
import { saveCompany } from "../lib/repo";
import type { Company } from "../lib/types";
import { useSession } from "../session";
import { NetworkPanel, PasswordPanel, TelemetryPanel, UsersPanel } from "./Account";
import { isValidCodiceFiscale, isValidPartitaIva } from "../lib/validators";

const COLORI = ["#1f6feb", "#0f766e", "#7c3aed", "#c2410c", "#be123c", "#334155", "#15803d", "#a16207"];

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
    if (c.piva && !isValidPartitaIva(c.piva)) errs.push("Partita IVA non valida.");
    if (c.cf && !isValidCodiceFiscale(c.cf)) errs.push("Codice fiscale non valido.");
    if (errs.length) return setError(errs.join("\n"));
    try {
      await saveCompany({ ...c, cf: c.cf.toUpperCase(), provincia: c.provincia.toUpperCase() });
      reload();
      setError("");
      setNotice("Impostazioni salvate.");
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
        <h1>Il mio account</h1>
        <p className="muted">Utente <strong>{user.username}</strong> ({user.ruolo}). Le impostazioni dell'azienda le modifica un amministratore.</p>
        <PasswordPanel />
      </>
    );

  return (
    <>
      <h1>Impostazioni</h1>
      <ErrorBox error={error} />
      <Notice>{notice}</Notice>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Dati aziendali</h2>
        <p className="muted" style={{ marginTop: 0 }}>Questi dati compaiono su documenti stampati e nella fattura elettronica.</p>
        <div className="grid">
          <Field className="span2" label="Ragione sociale" value={c.denominazione} onChange={set("denominazione")} />
          <Field label="Nome (ditta individuale senza ragione sociale)" value={c.nome} onChange={set("nome")} />
          <Field label="Cognome" value={c.cognome} onChange={set("cognome")} />
          <Field label="Partita IVA" value={c.piva} onChange={set("piva")} invalid={!!c.piva && !isValidPartitaIva(c.piva)} />
          <Field label="Codice fiscale" value={c.cf} onChange={set("cf")} invalid={!!c.cf && !isValidCodiceFiscale(c.cf)} />
          <Select className="span2" label="Regime fiscale" value={c.regime_fiscale} onChange={set("regime_fiscale")}
            options={Object.fromEntries(Object.entries(REGIMI_FISCALI).map(([k, v]) => [k, `${k} - ${v}`]))} />
          <Field className="span2" label="Indirizzo" value={c.indirizzo} onChange={set("indirizzo")} />
          <Field label="CAP" value={c.cap} onChange={set("cap")} maxLength={5} />
          <Field label="Comune" value={c.comune} onChange={set("comune")} />
          <Field label="Provincia (sigla)" value={c.provincia} onChange={set("provincia")} maxLength={2} />
          <Field label="REA: ufficio (sigla provincia)" value={c.rea_ufficio} onChange={set("rea_ufficio")} maxLength={2} />
          <Field label="REA: numero" value={c.rea_numero} onChange={set("rea_numero")} />
          <Field label="Telefono" value={c.telefono} onChange={set("telefono")} />
          <Field label="Email" value={c.email} onChange={set("email")} />
          <Field label="PEC" value={c.pec} onChange={set("pec")} />
          <Field className="span2" label="IBAN" value={c.iban} onChange={set("iban")} />
          <Field label="Banca" value={c.banca} onChange={set("banca")} />
          <label className="field span4">Note a piè di pagina (es. condizioni di vendita)<textarea rows={3} value={c.note_piede} onChange={(e) => set("note_piede")(e.target.value)} /></label>
        </div>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Logo e colori</h2>
        <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            {c.logo ? <img className="logo-preview" src={c.logo} alt="logo" /> : <div className="logo-preview muted">Nessun logo</div>}
            <div className="toolbar" style={{ marginTop: 8 }}>
              <button disabled={!isTauri()} onClick={run(async () => { const l = await pickImageDataUrl(); if (l) setC({ ...c, logo: l }); })}>Scegli logo…</button>
              {c.logo && <button className="danger" onClick={() => setC({ ...c, logo: "" })}>Rimuovi</button>}
            </div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Colore principale</div>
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
      <div className="toolbar"><button className="primary" onClick={save}>Salva impostazioni</button></div>

      <UsersPanel />
      <NetworkPanel />
      <PasswordPanel />
      <TelemetryPanel />

      {status.mode !== "client" && <div className="panel">
        <h2 style={{ marginTop: 0 }}>Backup</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Ogni giorno, all'apertura, viene fatto un backup automatico (si conservano gli ultimi 15). Ti consigliamo di copiare
          periodicamente un backup anche su una chiavetta o un servizio cloud.
        </p>
        <div className="toolbar">
          <button onClick={run(async () => { const p = await backupManual(); if (p) setNotice(`Backup salvato in ${p}`); })} disabled={!isTauri()}>Crea backup ora…</button>
          <button onClick={run(openBackupDir)} disabled={!isTauri()}>Apri cartella backup automatici</button>
          <button className="danger" disabled={!isTauri()} onClick={run(async () => {
            if (await confirmAsk("Il ripristino sostituisce TUTTI i dati attuali con quelli del backup. Continuare?")) await restoreFromFile();
          })}>Ripristina da backup…</button>
        </div>
      </div>}
    </>
  );
}
