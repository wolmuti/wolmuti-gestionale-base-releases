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
  const titolo = tipo === "cliente" ? t("clienti") : t("fornitori");

  const exportCsv = async () => {
    if (!list) return;
    await saveTextFile(`${titolo.toLowerCase()}.csv`, toCsv(list as never, [
      { key: "denominazione", label: t("ragione_sociale") }, { key: "nome", label: t("nome_2") }, { key: "cognome", label: t("cognome") },
      { key: "piva", label: t("partita_iva") }, { key: "cf", label: t("codice_fiscale") }, { key: "indirizzo", label: t("indirizzo") },
      { key: "cap", label: t("cap") }, { key: "comune", label: t("comune") }, { key: "provincia", label: t("provincia") },
      { key: "codice_destinatario", label: t("codice_sdi") }, { key: "pec", label: "PEC" }, { key: "email", label: t("email") },
      { key: "telefono", label: t("telefono") },
    ]), { name: "CSV", extensions: ["csv"] });
  };

  if (edit)
    return <PartyForm party={edit} tipo={tipo} onClose={() => (setEdit(null), reload())} />;

  return (
    <>
      <h1>{titolo}</h1>
      <ErrorBox error={error || loadErr} />
      <div className="toolbar">
        <input style={{ maxWidth: 320 }} aria-label={t("cerca_per_nome_p_iva_comune")} placeholder={t("cerca_per_nome_p_iva_comune")} value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="spacer" />
        <button onClick={exportCsv}>{t("esporta_csv")}</button>
        <button className="primary" onClick={() => setEdit(emptyParty(tipo))}>{tipo === "cliente" ? t("nuovo_cliente") : t("nuovo_fornitore")}</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t("nome")}</th><th>{t("p_iva_cf")}</th><th>{t("comune")}</th><th>{t("contatti")}</th><th /></tr></thead>
          <tbody>
            {list?.map((p) => (
              <tr key={p.id} className="clickable" onClick={() => setEdit(p)}>
                <td><button className="link"><strong>{partyName(p)}</strong></button>{p.tipo === "entrambi" && <span className="badge" style={{ marginLeft: 6 }}>{t("cliente_e_fornitore")}</span>}</td>
                <td>{p.piva || p.cf}</td>
                <td>{p.comune}{p.provincia && ` (${p.provincia})`}</td>
                <td className="muted">{p.email || p.pec || p.telefono}</td>
                <td className="num">
                  <button className="small danger" onClick={async (e) => {
                    e.stopPropagation();
                    if (!(await confirmAsk(t("eliminare_2", { p: partyName(p) })))) return;
                    try { await deleteParty(p.id!); reload(); } catch (err) { setError(errMsg(err)); }
                  }}>{t("elimina")}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list?.length === 0 && <div className="empty">{tipo === "cliente" ? t("nessun_cliente_trovato") : t("nessun_fornitore_trovato")}</div>}
      </div>
    </>
  );
}

function PartyForm({ party, tipo, onClose }: { party: Party; tipo: "cliente" | "fornitore"; onClose: () => void }) {
  const [p, setP] = useState(party);
  const [error, setError] = useState("");
  const set = (k: keyof Party) => (v: string) => setP({ ...p, [k]: k === "giorni_pagamento" ? Number(v) : v });
  const estero = p.nazione !== "IT";

  const save = async () => {
    const errs: string[] = [];
    if (!p.denominazione && !(p.nome && p.cognome)) errs.push(t("inserisci_la_ragione_sociale_oppure_nome"));
    if (!estero && p.piva && !isValidPartitaIva(p.piva)) errs.push(t("partita_iva_non_valida"));
    if (!estero && p.cf && !isValidCodiceFiscale(p.cf)) errs.push(t("codice_fiscale_non_valido"));
    if (p.codice_destinatario && !isValidCodiceDestinatario(p.codice_destinatario)) errs.push(t("il_codice_destinatario_sdi_deve_avere"));
    if (p.email && !isValidEmail(p.email)) errs.push(t("email_non_valida"));
    if (p.pec && !isValidEmail(p.pec)) errs.push(t("pec_non_valida"));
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
      <h1>{p.id ? partyName(p) : tipo === "cliente" ? t("nuovo_cliente_2") : t("nuovo_fornitore_2")}</h1>
      <ErrorBox error={error} />
      <div className="panel">
        <div className="grid">
          <Select label={t("tipo")} value={p.tipo} onChange={set("tipo")} options={{ cliente: t("cliente"), fornitore: t("fornitore"), entrambi: t("cliente_e_fornitore_2") }} />
          <Field className="span2" label={t("ragione_sociale_aziende")} value={p.denominazione} onChange={set("denominazione")} />
          <Select label={t("nazione")} value={p.nazione} onChange={set("nazione")} options={{ IT: t("italia"), SM: "San Marino", DE: t("germania"), FR: t("francia"), ES: t("spagna"), AT: "Austria", CH: t("svizzera"), GB: t("regno_unito"), US: t("stati_uniti"), ...(["IT", "SM", "DE", "FR", "ES", "AT", "CH", "GB", "US"].includes(p.nazione) ? {} : { [p.nazione]: p.nazione }) }} />
          <Field label={t("nome_privati")} value={p.nome} onChange={set("nome")} />
          <Field label={t("cognome_privati")} value={p.cognome} onChange={set("cognome")} />
          <Field label={t("partita_iva")} value={p.piva} onChange={set("piva")} invalid={!estero && !!p.piva && !isValidPartitaIva(p.piva)} />
          <Field label={t("codice_fiscale")} value={p.cf} onChange={set("cf")} invalid={!estero && !!p.cf && !isValidCodiceFiscale(p.cf)} />
          <Field className="span2" label={t("indirizzo")} value={p.indirizzo} onChange={set("indirizzo")} />
          <Field label={t("cap")} value={p.cap} onChange={set("cap")} maxLength={5} />
          <Field label={t("comune")} value={p.comune} onChange={set("comune")} />
          <Field label={t("provincia_sigla")} value={p.provincia} onChange={set("provincia")} maxLength={2} />
          <Field label={t("codice_destinatario_sdi")} value={p.codice_destinatario} onChange={set("codice_destinatario")} maxLength={7} placeholder="0000000" />
          <Field className="span2" label="PEC" value={p.pec} onChange={set("pec")} />
          <Field label={t("email")} value={p.email} onChange={set("email")} />
          <Field label={t("telefono")} value={p.telefono} onChange={set("telefono")} />
          <Field className="span2" label="IBAN" value={p.iban} onChange={set("iban")} />
          <Select label={t("pagamento_predefinito")} value={p.modalita_pagamento} onChange={set("modalita_pagamento")} options={MODALITA_PAGAMENTO} />
          <Field label={t("giorni_per_il_pagamento")} type="number" value={p.giorni_pagamento} onChange={set("giorni_pagamento")} />
          <label className="field span4">{t("note")}<textarea rows={3} value={p.note} onChange={(e) => set("note")(e.target.value)} /></label>
        </div>
      </div>
      <div className="toolbar">
        <button className="primary" onClick={save}>{t("salva")}</button>
        <button onClick={onClose}>{t("annulla")}</button>
      </div>
    </>
  );
}
