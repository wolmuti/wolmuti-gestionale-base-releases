export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

import { locale, localeDoc } from "../i18n";

const eur = new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR" });
export const euro = (n: number) => eur.format(n || 0);

// Documenti stampati: numeri all'italiana, tranne che con il programma in inglese (come i testi).
const eurDoc = new Intl.NumberFormat(localeDoc(), { style: "currency", currency: "EUR" });
export const euroDoc = (n: number) => eurDoc.format(n || 0);

const num = new Intl.NumberFormat(locale(), { maximumFractionDigits: 3 });
export const qty = (n: number) => num.format(n || 0);

const numDoc = new Intl.NumberFormat(localeDoc(), { maximumFractionDigits: 3 });
export const qtyDoc = (n: number) => numDoc.format(n || 0);

export const today = () => new Date().toISOString().slice(0, 10);

export function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Fine mese: utile per pagamenti "30 gg fine mese". */
export function endOfMonth(isoDate: string): string {
  const d = new Date(isoDate + "T12:00:00Z");
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12)).toISOString().slice(0, 10);
}

export const dataIt = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "");
