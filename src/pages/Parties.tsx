import { useState } from "react";
import { t } from "../i18n";
import { ErrorBox, Field, Select, confirmAsk, errMsg, useLoad } from "../components/ui";
import { MODALITA_PAGAMENTO } from "../lib/codes";
import { toCsv } from "../lib/csv";
import { saveTextFile } from "../lib/native";
import { deleteParty, listParties, saveParty } from "../lib/repo";
import { emptyParty, partyName, type Party } from "../lib/types";
import { isValidCodiceDestinatario, isValidCodiceFiscale, isValidEmail, isValidPartitaIva } from "../lib/validators";

export default function Parties({ tipo }: { tipo: "cliente" | "fornitore" }) {
  const [search, setSearch] = useState("");
  const [list, reload, loadErr] = useLoad(() => listParties(tipo, search), [tipo, search]);
  const [edit, setEdit] = useState<Party | null>(null);
  const [error, setError] = useState("");
  const titolo = tipo === "cliente" ? t("Clienti", "Customers") : t("Fornitori", "Suppliers");

  const exportCsv = async () => {
    if (!list) return;
    await saveTextFile(`${titolo.toLowerCase()}.csv`, toCsv(list as never, [
      { key: "denominazione", label: t("Ragione sociale", "Company name") }, { key: "nome", label: t("Nome", "First name") }, { key: "cognome", label: t("Cognome", "Last name") },
      { key: "piva", label: t("Partita IVA", "VAT number") }, { key: "cf", label: t("Codice fiscale", "Tax code") }, { key: "indirizzo", label: t("Indirizzo", "Address") },
      { key: "cap", label: t("CAP", "Postcode") }, { key: "comune", label: t("Comune", "Town") }, { key: "provincia", label: t("Provincia", "Province") },
      { key: "codice_destinatario", label: t("Codice SDI", "SDI code") }, { key: "pec", label: "PEC" }, { key: "email", label: "Email" },
      { key: "telefono", label: t("Telefono", "Phone") },
    ]), { name: "CSV", extensions: ["csv"] });
  };

  if (edit)
    return <PartyForm party={edit} titolo={titolo} onClose={() => (setEdit(null), reload())} />;

  return (
    <>
      <h1>{titolo}</h1>
      <ErrorBox error={error || loadErr} />
      <div className="toolbar">
        <input style={{ maxWidth: 320 }} placeholder={t("Cerca per nome, P.IVA, comune…", "Search by name, VAT no., town…")} value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="spacer" />
        <button onClick={exportCsv}>{t("Esporta CSV", "Export CSV")}</button>
        <button className="primary" onClick={() => setEdit(emptyParty(tipo))}>{tipo === "cliente" ? t("+ Nuovo cliente", "+ New customer") : t("+ Nuovo fornitore", "+ New supplier")}</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t("Nome", "Name")}</th><th>{t("P.IVA / CF", "VAT / Tax code")}</th><th>{t("Comune", "Town")}</th><th>{t("Contatti", "Contacts")}</th><th /></tr></thead>
          <tbody>
            {list?.map((p) => (
              <tr key={p.id} className="clickable" onClick={() => setEdit(p)}>
                <td><strong>{partyName(p)}</strong>{p.tipo === "entrambi" && <span className="badge" style={{ marginLeft: 6 }}>{t("cliente e fornitore", "customer and supplier")}</span>}</td>
                <td>{p.piva || p.cf}</td>
                <td>{p.comune}{p.provincia && ` (${p.provincia})`}</td>
                <td className="muted">{p.email || p.pec || p.telefono}</td>
                <td className="num">
                  <button className="small danger" onClick={async (e) => {
                    e.stopPropagation();
                    if (!(await confirmAsk(t("Eliminare {p}?", "Delete {p}?", { p: partyName(p) })))) return;
                    try { await deleteParty(p.id!); reload(); } catch (err) { setError(errMsg(err)); }
                  }}>{t("Elimina", "Delete")}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list?.length === 0 && <div className="empty">{tipo === "cliente" ? t("Nessun cliente trovato.", "No customers found.") : t("Nessun fornitore trovato.", "No suppliers found.")}</div>}
      </div>
    </>
  );
}

function PartyForm({ party, titolo, onClose }: { party: Party; titolo: string; onClose: () => void }) {
  const [p, setP] = useState(party);
  const [error, setError] = useState("");
  const set = (k: keyof Party) => (v: string) => setP({ ...p, [k]: k === "giorni_pagamento" ? Number(v) : v });
  const estero = p.nazione !== "IT";

  const save = async () => {
    const errs: string[] = [];
    if (!p.denominazione && !(p.nome && p.cognome)) errs.push(t("Inserisci la ragione sociale oppure nome e cognome.", "Enter a company name or first and last name."));
    if (!estero && p.piva && !isValidPartitaIva(p.piva)) errs.push(t("Partita IVA non valida.", "Invalid VAT number."));
    if (!estero && p.cf && !isValidCodiceFiscale(p.cf)) errs.push(t("Codice fiscale non valido.", "Invalid tax code."));
    if (p.codice_destinatario && !isValidCodiceDestinatario(p.codice_destinatario)) errs.push(t("Il codice destinatario SDI deve avere 7 caratteri.", "The SDI recipient code must be 7 characters."));
    if (p.email && !isValidEmail(p.email)) errs.push(t("Email non valida.", "Invalid email."));
    if (p.pec && !isValidEmail(p.pec)) errs.push(t("PEC non valida.", "Invalid PEC."));
    if (errs.length) return setError(errs.join("\n"));
    try {
      await saveParty({ ...p, codice_destinatario: p.codice_destinatario.toUpperCase(), cf: p.cf.toUpperCase(), provincia: p.provincia.toUpperCase() });
      onClose();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <>
      <h1>{p.id ? partyName(p) : t("Nuovo in {titolo}", "New in {titolo}", { titolo })}</h1>
      <ErrorBox error={error} />
      <div className="panel">
        <div className="grid">
          <Select label={t("Tipo", "Type")} value={p.tipo} onChange={set("tipo")} options={{ cliente: t("Cliente", "Customer"), fornitore: t("Fornitore", "Supplier"), entrambi: t("Cliente e fornitore", "Customer and supplier") }} />
          <Field className="span2" label={t("Ragione sociale (aziende)", "Company name (businesses)")} value={p.denominazione} onChange={set("denominazione")} />
          <Select label={t("Nazione", "Country")} value={p.nazione} onChange={set("nazione")} options={{ IT: t("Italia", "Italy"), SM: "San Marino", DE: t("Germania", "Germany"), FR: t("Francia", "France"), ES: t("Spagna", "Spain"), AT: "Austria", CH: t("Svizzera", "Switzerland"), GB: t("Regno Unito", "United Kingdom"), US: t("Stati Uniti", "United States"), ...(["IT", "SM", "DE", "FR", "ES", "AT", "CH", "GB", "US"].includes(p.nazione) ? {} : { [p.nazione]: p.nazione }) }} />
          <Field label={t("Nome (privati)", "First name (individuals)")} value={p.nome} onChange={set("nome")} />
          <Field label={t("Cognome (privati)", "Last name (individuals)")} value={p.cognome} onChange={set("cognome")} />
          <Field label={t("Partita IVA", "VAT number")} value={p.piva} onChange={set("piva")} invalid={!estero && !!p.piva && !isValidPartitaIva(p.piva)} />
          <Field label={t("Codice fiscale", "Tax code")} value={p.cf} onChange={set("cf")} invalid={!estero && !!p.cf && !isValidCodiceFiscale(p.cf)} />
          <Field className="span2" label={t("Indirizzo", "Address")} value={p.indirizzo} onChange={set("indirizzo")} />
          <Field label={t("CAP", "Postcode")} value={p.cap} onChange={set("cap")} maxLength={5} />
          <Field label={t("Comune", "Town")} value={p.comune} onChange={set("comune")} />
          <Field label={t("Provincia (sigla)", "Province (code)")} value={p.provincia} onChange={set("provincia")} maxLength={2} />
          <Field label={t("Codice destinatario SDI", "SDI recipient code")} value={p.codice_destinatario} onChange={set("codice_destinatario")} maxLength={7} placeholder="0000000" />
          <Field className="span2" label="PEC" value={p.pec} onChange={set("pec")} />
          <Field label="Email" value={p.email} onChange={set("email")} />
          <Field label={t("Telefono", "Phone")} value={p.telefono} onChange={set("telefono")} />
          <Field className="span2" label="IBAN" value={p.iban} onChange={set("iban")} />
          <Select label={t("Pagamento predefinito", "Default payment")} value={p.modalita_pagamento} onChange={set("modalita_pagamento")} options={MODALITA_PAGAMENTO} />
          <Field label={t("Giorni per il pagamento", "Payment days")} type="number" value={p.giorni_pagamento} onChange={set("giorni_pagamento")} />
          <label className="field span4">{t("Note", "Notes")}<textarea rows={3} value={p.note} onChange={(e) => set("note")(e.target.value)} /></label>
        </div>
      </div>
      <div className="toolbar">
        <button className="primary" onClick={save}>{t("Salva", "Save")}</button>
        <button onClick={onClose}>{t("Annulla", "Cancel")}</button>
      </div>
    </>
  );
}
