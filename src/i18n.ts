// Lingua dell'interfaccia: quella del computer se è fra le cinque disponibili, altrimenti inglese.
// La scelta si può cambiare in Impostazioni (salvata in localStorage); al cambio l'app si ricarica.
// Italiano e inglese stanno nel codice; francese, portoghese e spagnolo in traduzioni.json, con il testo italiano come chiave
// (oppure "italiano|inglese" quando lo stesso testo italiano ha più significati).
import traduzioni from "./traduzioni.json";

export type Lang = "it" | "en" | "fr" | "pt" | "es";

/** Nome di ogni lingua, scritto nella lingua stessa. */
export const LINGUE: Record<Lang, string> = { it: "Italiano", en: "English", fr: "Français", pt: "Português", es: "Español" };

const KEY = "lingua";
const isLang = (s: unknown): s is Lang => typeof s === "string" && s in LINGUE;

export function systemLang(): Lang {
  const langs = typeof navigator !== "undefined" ? [...(navigator.languages ?? []), navigator.language] : [];
  const first = (langs.find(Boolean) ?? "").toLowerCase().slice(0, 2);
  return isLang(first) ? first : "en";
}

function initial(): Lang {
  // Nei test si forza la lingua con globalThis.__LINGUA__.
  const forced = (globalThis as { __LINGUA__?: string }).__LINGUA__;
  if (isLang(forced)) return forced;
  try {
    const saved = localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
  } catch {
    /* localStorage non disponibile */
  }
  return systemLang();
}

let current: Lang = initial();
if (typeof document !== "undefined") document.documentElement.lang = current;

export const lang = () => current;

type Valori = Record<string, string | number>;
const riempi = (s: string, v?: Valori) => (v ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m)) : s);

/** Testo in una lingua precisa. Se manca la traduzione resta l'inglese. */
export function testo(l: Lang, it: string, en: string, valori?: Valori): string {
  if (l === "it") return riempi(it, valori);
  if (l === "en") return riempi(en, valori);
  const voci = traduzioni as Record<string, Record<"fr" | "pt" | "es", string>>;
  return riempi((voci[`${it}|${en}`] ?? voci[it])?.[l] ?? en, valori);
}

/** Testo nella lingua attiva: t("Salva", "Save"), t("Riga {n}", "Line {n}", { n: 3 }). */
export const t = (it: string, en: string, valori?: Valori) => testo(current, it, en, valori);

/** Testo dei documenti stampati e dei dati salvati: in italiano, o in inglese con il programma in inglese. */
export const tDoc = (it: string, en: string, valori?: Valori) => testo(current === "en" ? "en" : "it", it, en, valori);

/** Nome del programma, uguale in tutte le lingue. */
export const appName = () => "Wolmuti Gestionale Base";

/** Pagina del programma sul sito, nella lingua attiva. */
export const paginaSito = () =>
  current === "it" ? "https://wolmuti.com/it/gestionale-base/"
  : current === "en" ? "https://wolmuti.com/en/basic-business-manager/"
  : `https://wolmuti.com/${current}/basic-business-manager-${current}/`;

if (typeof document !== "undefined") document.title = `${appName()} BETA`;

/** Imposta la lingua (null = segui il sistema) e ricarica l'interfaccia. */
export function setLang(l: Lang | null) {
  if (l) localStorage.setItem(KEY, l);
  else localStorage.removeItem(KEY);
  current = l ?? systemLang();
  location.reload();
}

export const savedLang = (): Lang | null => {
  const s = localStorage.getItem(KEY);
  return isLang(s) ? s : null;
};

/** Locale per i numeri dei documenti stampati. */
export const localeDoc = () => (current === "en" ? "en-GB" : "it-IT");

/** Locale per numeri e date. */
export const locale = () => ({ it: "it-IT", en: "en-GB", fr: "fr-FR", pt: "pt-PT", es: "es-ES" })[current];
