import { buildFatturaXml, checkInvoice, xmlFileName } from "./fatturapa";
import { t } from "../i18n";
import { getCompany, getDocument, getParty, nextProgressivoInvio, setSdiStato } from "./repo";

export class InvoiceCheckError extends Error {
  constructor(public errors: string[]) {
    super(t("La fattura non può essere generata:", "The invoice cannot be generated:") + "\n• " + errors.join("\n• "));
  }
}

/** Prepara l'XML FatturaPA di un documento. Lancia InvoiceCheckError se mancano dati. */
export async function prepareXml(docId: number): Promise<{ fileName: string; xml: string }> {
  const d = await getDocument(docId);
  if (!d) throw new Error(t("Documento non trovato", "Document not found"));
  const [company, party] = await Promise.all([getCompany(), getParty(d.party_id)]);
  if (!party) throw new Error(t("Cliente non trovato", "Customer not found"));
  const errors = checkInvoice(d, company, party);
  if (errors.length) throw new InvoiceCheckError(errors);
  const ddt = [];
  if (d.origine_id) {
    const o = await getDocument(d.origine_id);
    if (o?.tipo === "ddt") ddt.push({ numero: o.numero, data: o.data });
  }
  // Se l'XML era già stato generato si riusa lo stesso nome file (stesso progressivo).
  let progressivo: number;
  const m = d.sdi_file.match(/_([0-9A-Z]{5})\.xml$/);
  if (m) progressivo = parseInt(m[1], 36);
  else progressivo = await nextProgressivoInvio();
  const xml = buildFatturaXml(d, company, party, { progressivo, ddt });
  const fileName = xmlFileName(company, progressivo);
  return { fileName, xml };
}

export async function exportXml(docId: number, save: (name: string, xml: string) => Promise<string | null>) {
  const { fileName, xml } = await prepareXml(docId);
  const path = await save(fileName, xml);
  if (!path) return null;
  const d = await getDocument(docId);
  await setSdiStato(docId, d?.sdi_stato && d.sdi_stato !== "generata" ? d.sdi_stato : "generata", fileName);
  return path;
}
