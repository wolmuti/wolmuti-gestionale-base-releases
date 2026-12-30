import { useState } from "react";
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
  const titolo = tipo === "cliente" ? "Clienti" : "Fornitori";

  const exportCsv = async () => {
    if (!list) return;
    await saveTextFile(`${titolo.toLowerCase()}.csv`, toCsv(list as never, [
      { key: "denominazione", label: "Ragione sociale" }, { key: "nome", label: "Nome" }, { key: "cognome", label: "Cognome" },
      { key: "piva", label: "Partita IVA" }, { key: "cf", label: "Codice fiscale" }, { key: "indirizzo", label: "Indirizzo" },
      { key: "cap", label: "CAP" }, { key: "comune", label: "Comune" }, { key: "provincia", label: "Provincia" },
      { key: "codice_destinatario", label: "Codice SDI" }, { key: "pec", label: "PEC" }, { key: "email", label: "Email" },
      { key: "telefono", label: "Telefono" },
    ]), { name: "CSV", extensions: ["csv"] });
  };

  if (edit)
    return <PartyForm party={edit} titolo={titolo} onClose={() => (setEdit(null), reload())} />;

  return (
    <>
      <h1>{titolo}</h1>
      <ErrorBox error={error || loadErr} />
      <div className="toolbar">
        <input style={{ maxWidth: 320 }} placeholder="Cerca per nome, P.IVA, comune…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="spacer" />
        <button onClick={exportCsv}>Esporta CSV</button>
        <button className="primary" onClick={() => setEdit(emptyParty(tipo))}>+ Nuovo {tipo}</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Nome</th><th>P.IVA / CF</th><th>Comune</th><th>Contatti</th><th /></tr></thead>
          <tbody>
            {list?.map((p) => (
              <tr key={p.id} className="clickable" onClick={() => setEdit(p)}>
                <td><strong>{partyName(p)}</strong>{p.tipo === "entrambi" && <span className="badge" style={{ marginLeft: 6 }}>cliente e fornitore</span>}</td>
                <td>{p.piva || p.cf}</td>
                <td>{p.comune}{p.provincia && ` (${p.provincia})`}</td>
                <td className="muted">{p.email || p.pec || p.telefono}</td>
                <td className="num">
                  <button className="small danger" onClick={async (e) => {
                    e.stopPropagation();
                    if (!(await confirmAsk(`Eliminare ${partyName(p)}?`))) return;
                    try { await deleteParty(p.id!); reload(); } catch (err) { setError(errMsg(err)); }
                  }}>Elimina</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list?.length === 0 && <div className="empty">Nessun {tipo} trovato.</div>}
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
    if (!p.denominazione && !(p.nome && p.cognome)) errs.push("Inserisci la ragione sociale oppure nome e cognome.");
    if (!estero && p.piva && !isValidPartitaIva(p.piva)) errs.push("Partita IVA non valida.");
    if (!estero && p.cf && !isValidCodiceFiscale(p.cf)) errs.push("Codice fiscale non valido.");
    if (p.codice_destinatario && !isValidCodiceDestinatario(p.codice_destinatario)) errs.push("Il codice destinatario SDI deve avere 7 caratteri.");
    if (p.email && !isValidEmail(p.email)) errs.push("Email non valida.");
    if (p.pec && !isValidEmail(p.pec)) errs.push("PEC non valida.");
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
      <h1>{p.id ? partyName(p) : `Nuovo in ${titolo}`}</h1>
      <ErrorBox error={error} />
      <div className="panel">
        <div className="grid">
          <Select label="Tipo" value={p.tipo} onChange={set("tipo")} options={{ cliente: "Cliente", fornitore: "Fornitore", entrambi: "Cliente e fornitore" }} />
          <Field className="span2" label="Ragione sociale (aziende)" value={p.denominazione} onChange={set("denominazione")} />
          <Select label="Nazione" value={p.nazione} onChange={set("nazione")} options={{ IT: "Italia", SM: "San Marino", DE: "Germania", FR: "Francia", ES: "Spagna", AT: "Austria", CH: "Svizzera", GB: "Regno Unito", US: "Stati Uniti", ...(["IT", "SM", "DE", "FR", "ES", "AT", "CH", "GB", "US"].includes(p.nazione) ? {} : { [p.nazione]: p.nazione }) }} />
          <Field label="Nome (privati)" value={p.nome} onChange={set("nome")} />
          <Field label="Cognome (privati)" value={p.cognome} onChange={set("cognome")} />
          <Field label="Partita IVA" value={p.piva} onChange={set("piva")} invalid={!estero && !!p.piva && !isValidPartitaIva(p.piva)} />
          <Field label="Codice fiscale" value={p.cf} onChange={set("cf")} invalid={!estero && !!p.cf && !isValidCodiceFiscale(p.cf)} />
          <Field className="span2" label="Indirizzo" value={p.indirizzo} onChange={set("indirizzo")} />
          <Field label="CAP" value={p.cap} onChange={set("cap")} maxLength={5} />
          <Field label="Comune" value={p.comune} onChange={set("comune")} />
          <Field label="Provincia (sigla)" value={p.provincia} onChange={set("provincia")} maxLength={2} />
          <Field label="Codice destinatario SDI" value={p.codice_destinatario} onChange={set("codice_destinatario")} maxLength={7} placeholder="0000000" />
          <Field className="span2" label="PEC" value={p.pec} onChange={set("pec")} />
          <Field label="Email" value={p.email} onChange={set("email")} />
          <Field label="Telefono" value={p.telefono} onChange={set("telefono")} />
          <Field className="span2" label="IBAN" value={p.iban} onChange={set("iban")} />
          <Select label="Pagamento predefinito" value={p.modalita_pagamento} onChange={set("modalita_pagamento")} options={MODALITA_PAGAMENTO} />
          <Field label="Giorni per il pagamento" type="number" value={p.giorni_pagamento} onChange={set("giorni_pagamento")} />
          <label className="field span4">Note<textarea rows={3} value={p.note} onChange={(e) => set("note")(e.target.value)} /></label>
        </div>
      </div>
      <div className="toolbar">
        <button className="primary" onClick={save}>Salva</button>
        <button onClick={onClose}>Annulla</button>
      </div>
    </>
  );
}
