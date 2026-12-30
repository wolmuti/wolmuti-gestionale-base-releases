// Nomi dei pulsanti per manuali e schermate, presi dai testi del programma: chiavi.json dà la coppia italiano/inglese, src/traduzioni.json le altre lingue.
import { readFileSync } from "node:fs";
const leggi = (f) => JSON.parse(readFileSync(f, "utf8"));
export function testiProgramma(lingua) {
  const altre = leggi("src/traduzioni.json");
  return Object.fromEntries(Object.entries(leggi("manuali/testi/chiavi.json")).map(([k, [it, en]]) =>
    [k, lingua === "it" ? it : lingua === "en" ? en : (altre[`${it}|${en}`] ?? altre[it])?.[lingua]]));
}
