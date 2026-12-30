// Lingue dell'interfaccia: le stesse del sito wolmuti.com. I testi stanno in src/locales/<lingua>.json, mai nel codice.
// Si parte nella lingua del computer, in inglese se manca; la scelta si cambia in basso nella finestra o in Impostazioni.
// tests/i18n.test.ts blocca la pubblicazione se manca una traduzione.
import it from "./locales/it.json";
import en from "./locales/en.json";
import fr from "./locales/fr.json";
import pt from "./locales/pt.json";
import es from "./locales/es.json";

export type Key = keyof typeof it;
export type Lang = "it" | "en" | "fr" | "pt" | "es";
type Params = Record<string, string | number | null | undefined>;

export const TESTI: Record<Lang, Record<Key, string>> = { it, en, fr, pt, es };
export const LINGUE: Record<Lang, string> = { it: "Italiano", en: "English", fr: "Français", pt: "Português", es: "Español" };
const LOCALE: Record<Lang, string> = { it: "it-IT", en: "en-GB", fr: "fr-FR", pt: "pt-PT", es: "es-ES" };
const PAGINA: Record<Lang, string> = {
  it: "https://wolmuti.com/it/gestionale-base/",
  en: "https://wolmuti.com/en/basic-business-manager/",
  fr: "https://wolmuti.com/fr/basic-business-manager-fr/",
  pt: "https://wolmuti.com/pt/basic-business-manager-pt/",
  es: "https://wolmuti.com/es/basic-business-manager-es/",
};

const PRIVACY: Record<Lang, string> = {
  it: "https://wolmuti.com/it/privacy-policy/",
  en: "https://wolmuti.com/en/privacy-policy-en/",
  fr: "https://wolmuti.com/fr/politique-de-confidentialite/",
  pt: "https://wolmuti.com/pt/politica-de-privacidade/",
  es: "https://wolmuti.com/es/politica-de-privacidad/",
};

const KEY = "lingua";
export const isLang = (s: unknown): s is Lang => typeof s === "string" && Object.keys(LINGUE).includes(s);

export function systemLang(): Lang {
  const langs = typeof navigator !== "undefined" ? [...(navigator.languages ?? []), navigator.language] : [];
  const first = (langs.find(Boolean) ?? "").toLowerCase().slice(0, 2);
  return isLang(first) ? first : "en";
}

function stored(): Lang | null {
  try {
    const s = localStorage.getItem(KEY);
    return isLang(s) ? s : null;
  } catch {
    return null; // localStorage non disponibile
  }
}

function initial(): Lang {
  // Nei test si forza la lingua con globalThis.__LINGUA__.
  const forced = (globalThis as { __LINGUA__?: string }).__LINGUA__;
  return isLang(forced) ? forced : (stored() ?? systemLang());
}

let current: Lang = initial();
export const lang = () => current;

const fill = (s: string, p?: Params) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (k in p ? String(p[k] ?? "") : m)) : s);

/** Testo nella lingua attiva: t("salva"), t("backup_salvato_in", { p }). */
export const t = (key: Key, params?: Params) => fill(TESTI[current][key], params);

/** Testo sempre in italiano: documenti fiscali stampati e dati salvati che vi compaiono. */
export const tIt = (key: Key, params?: Params) => fill(TESTI.it[key], params);

/** Nome del programma, uguale in tutte le lingue. */
export const appName = () => "Wolmuti Gestionale Base";
export const appTitle = () => `${appName()} BETA`;

/** Pagina del programma su wolmuti.com nella lingua attiva. */
export const paginaProgramma = () => PAGINA[current];
export const paginaPrivacy = () => PRIVACY[current];

if (typeof document !== "undefined") {
  document.documentElement.lang = current;
  document.title = appTitle();
}

/** Imposta la lingua (null = segui il sistema) e ricarica l'interfaccia. */
export function setLang(l: Lang | null) {
  if (l) localStorage.setItem(KEY, l);
  else localStorage.removeItem(KEY);
  current = l ?? systemLang();
  location.reload();
}

export const savedLang = stored;

/** Locale per numeri e date. */
export const locale = () => LOCALE[current];
