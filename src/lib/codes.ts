import { t, tIt } from "../i18n";

// Tabelle dei codici FatturaPA (specifiche tecniche AdE, schema FPR12).
export const REGIMI_FISCALI: Record<string, string> = {
  RF01: t("ordinario"),
  RF02: t("contribuenti_minimi"),
  RF04: t("agricoltura_e_attivita_connesse_e_pesca"),
  RF05: t("vendita_sali_e_tabacchi"),
  RF06: t("commercio_fiammiferi"),
  RF07: t("editoria"),
  RF08: t("gestione_servizi_telefonia_pubblica"),
  RF09: t("rivendita_documenti_di_trasporto_pubblico_e"),
  RF10: t("intrattenimenti_giochi_e_altre_attivita"),
  RF11: t("agenzie_viaggi_e_turismo"),
  RF12: t("agriturismo"),
  RF13: t("vendite_a_domicilio"),
  RF14: t("rivendita_beni_usati_oggetti_d_arte"),
  RF15: t("agenzie_di_vendite_all_asta_di"),
  RF16: t("iva_per_cassa_p_a"),
  RF17: t("iva_per_cassa"),
  RF18: t("altro"),
  RF19: t("regime_forfettario"),
  RF20: t("regime_transfrontaliero_di_franchigia_iva"),
  RF21: t("regime_forfettario_odv_e_aps_art"),
};

/** Regimi che di norma fatturano senza IVA. */
const REGIMI_FORFETTARI = ["RF02", "RF19", "RF21"];

/** Forfettario oltre il limite IVA di 85.000 € (L. 242/2026, art. 1, comma 30): fattura con IVA, senza ritenuta. */
export const forfettarioConIva = (c: { regime_fiscale: string; forfettario_con_iva: boolean }) =>
  c.regime_fiscale === "RF19" && c.forfettario_con_iva;

/** Vero se le righe nuove partono senza IVA, con natura N2.2. */
export const fatturaSenzaIva = (c: { regime_fiscale: string; forfettario_con_iva: boolean }) =>
  REGIMI_FORFETTARI.includes(c.regime_fiscale) && !forfettarioConIva(c);

/** Dal 1° gennaio 2027 il Testo unico IVA (D.Lgs. 10/2026) sostituisce il D.P.R. 633/1972. */
export const DATA_TESTO_UNICO_IVA = "2027-01-01";
/** Primo giorno in cui lo SDI accetta le specifiche tecniche 1.10 (e quindi il codice RF21). */
export const DATA_SPECIFICHE_1_10 = "2027-01-11";

export const NATURE: Record<string, string> = {
  N1: t("escluse_art_29_t_u_iva"),
  "N2.1": t("non_soggette_fuori_campo_per_territorialita"),
  "N2.2": t("non_soggette_altri_casi_es_forfettari"),
  "N3.1": t("non_imponibili_esportazioni"),
  "N3.2": t("non_imponibili_cessioni_intracomunitarie"),
  "N3.3": t("non_imponibili_cessioni_verso_san_marino"),
  "N3.4": t("non_imponibili_operazioni_assimilate_alle_esportazioni"),
  "N3.5": t("non_imponibili_a_seguito_di_dichiarazioni"),
  "N3.6": t("non_imponibili_altre_operazioni"),
  N4: t("esenti"),
  N5: t("regime_del_margine_iva_non_esposta"),
  "N6.1": t("reverse_charge_rottami"),
  "N6.2": t("reverse_charge_oro_e_argento"),
  "N6.3": t("reverse_charge_subappalto_edilizia"),
  "N6.4": t("reverse_charge_cessione_fabbricati"),
  "N6.5": t("reverse_charge_telefoni_cellulari"),
  "N6.6": t("reverse_charge_prodotti_elettronici"),
  "N6.7": t("reverse_charge_comparto_edile_e_settori"),
  "N6.8": t("reverse_charge_settore_energetico"),
  "N6.9": t("reverse_charge_altri_casi"),
  N7: t("iva_assolta_in_altro_stato_ue"),
};

/** Descrizioni in italiano usate nell'XML FatturaPA, con i riferimenti in vigore fino al 31/12/2026. */
const NATURE_IT: Record<string, string> = {
  N1: "Escluse ex art. 15",
  "N2.1": "Non soggette - artt. da 7 a 7-septies",
  "N2.2": "Non soggette - altri casi (es. forfettari)",
  "N3.1": "Non imponibili - esportazioni",
  "N3.2": "Non imponibili - cessioni intracomunitarie",
  "N3.3": "Non imponibili - cessioni verso San Marino",
  "N3.4": "Non imponibili - operazioni assimilate alle esportazioni",
  "N3.5": "Non imponibili - a seguito di dichiarazioni d'intento",
  "N3.6": "Non imponibili - altre operazioni",
  N4: "Esenti",
  N5: "Regime del margine / IVA non esposta",
  "N6.1": "Reverse charge - rottami",
  "N6.2": "Reverse charge - oro e argento",
  "N6.3": "Reverse charge - subappalto edilizia",
  "N6.4": "Reverse charge - cessione fabbricati",
  "N6.5": "Reverse charge - telefoni cellulari",
  "N6.6": "Reverse charge - prodotti elettronici",
  "N6.7": "Reverse charge - comparto edile e settori connessi",
  "N6.8": "Reverse charge - settore energetico",
  "N6.9": "Reverse charge - altri casi",
  N7: "IVA assolta in altro stato UE",
};

/** Descrizioni che citano articoli di legge, aggiornate al Testo unico IVA. I codici natura non cambiano. */
const NATURE_IT_2027: Record<string, string> = {
  N1: "Escluse ex art. 29 D.Lgs. 10/2026",
  "N2.1": "Non soggette - artt. 2 c. 1, 15, da 17 a 20 e 22 D.Lgs. 10/2026",
};

/** Riferimento normativo della natura, secondo la legge in vigore alla data del documento (AAAA-MM-GG). */
export const riferimentoNatura = (natura: string, data: string): string =>
  (data >= DATA_TESTO_UNICO_IVA ? NATURE_IT_2027[natura] : undefined) ?? NATURE_IT[natura] ?? natura;

/**
 * Dicitura di legge stampata sui documenti dei regimi forfettari ("" se non prevista).
 * conIva: il documento applica l'IVA, quindi resta solo la parte sulle imposte sui redditi e sulla ritenuta.
 */
export function notaForfettario(regime: string, data: string, conIva = false): string {
  if (conIva)
    return regime === "RF19" && data >= DATA_TESTO_UNICO_IVA
      ? "Operazione effettuata in regime forfetario ai fini delle imposte sui redditi, ai sensi degli artt. da 232 a 243 del D.Lgs. n. 117/2026. " +
          "Reddito soggetto a imposta sostitutiva: importo non soggetto a ritenuta d'acconto (art. 235, comma 4)."
      : "";
  if (regime === "RF21")
    return "Operazione effettuata in regime forfetario ai sensi dell'art. 86 del D.Lgs. n. 117/2017, senza applicazione dell'IVA.";
  if (regime !== "RF19") return "";
  return data >= DATA_TESTO_UNICO_IVA
    ? "Operazione effettuata in regime forfetario ai sensi degli artt. da 232 a 243 del D.Lgs. n. 117/2026. " +
        "Operazione senza applicazione dell'IVA (art. 234) e non soggetta a ritenuta d'acconto (art. 235, comma 4)."
    : "Operazione effettuata ai sensi dell'art. 1, commi da 54 a 89, della Legge n. 190/2014 (regime forfettario). " +
        "Operazione senza applicazione dell'IVA e non soggetta a ritenuta d'acconto.";
}

const modalita = (t: typeof tIt): Record<string, string> => ({
  MP01: t("contanti"),
  MP02: t("assegno"),
  MP03: t("assegno_circolare"),
  MP05: t("bonifico"),
  MP08: t("carta_di_pagamento"),
  MP12: t("riba"),
  MP19: t("sepa_direct_debit"),
  MP23: t("pagopa"),
});
export const MODALITA_PAGAMENTO = modalita(t);
/** In italiano, per i documenti stampati. */
export const MODALITA_PAGAMENTO_IT = modalita(tIt);

export const ALIQUOTE_IVA = [22, 10, 5, 4, 0];

const tipi = (t: typeof tIt): Record<TipoDocumento, { label: string; plurale: string; nuovo: string }> => ({
  preventivo: { label: t("preventivo"), plurale: t("preventivi"), nuovo: t("nuovo_preventivo") },
  ddt: { label: t("ddt_2"), plurale: t("ddt"), nuovo: t("nuovo_ddt") },
  fattura: { label: t("fattura"), plurale: t("fatture"), nuovo: t("nuova_fattura") },
  nota_credito: { label: t("nota_di_credito"), plurale: t("note_di_credito"), nuovo: t("nuova_nota_di_credito") },
});
export const TIPI_DOCUMENTO = tipi(t);
/** In italiano, per i documenti stampati e i dati salvati. */
export const TIPI_DOCUMENTO_IT = tipi(tIt);

export type TipoDocumento = "preventivo" | "ddt" | "fattura" | "nota_credito";

export const STATI_SDI: Record<string, string> = {
  "": t("non_generata"),
  generata: t("xml_generato"),
  inviata: t("inviata"),
  consegnata: t("consegnata"),
  scartata: t("scartata"),
};

/** Etichetta e colore dello stato di un documento. */
export const STATI_DOCUMENTO: Record<string, [string, "" | "ok" | "warn" | "danger"]> = {
  bozza: [t("aperto"), ""],
  inviato: [t("inviato"), "warn"],
  accettato: [t("accettato"), "ok"],
  rifiutato: [t("rifiutato"), "danger"],
  evaso: [t("evaso"), "ok"],
  emesso: [t("emesso"), ""],
  emessa: [t("emessa"), "warn"],
  pagata: [t("pagata"), "ok"],
};
