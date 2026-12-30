// I cinque manuali devono avere la stessa struttura e citare solo pulsanti che esistono nel programma.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
// @ts-expect-error modulo JavaScript senza tipi
import { testiProgramma } from "../manuali/testi.mjs";

const LINGUE = ["it", "en", "fr", "pt", "es"];
const testo = (l: string) => readFileSync(`manuali/testi/${l}.md`, "utf8").replace(/^---[\s\S]*?\n---\n/, "");
const struttura = (l: string) =>
  testo(l).trim().split(/\n\n+/).map((b) => {
    const segno = b.match(/^(#+|- |\d+\. |\| |> |! |\[\[[\w-]+(?:\|piccola)?\]\])/)?.[1] ?? "testo";
    const chiavi = [...b.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
    return `${segno.startsWith("1") ? "1." : segno.trim()} ${/^(- |\d|\| )/.test(b) ? b.split("\n").length : ""} ${chiavi}`;
  });

it.each(LINGUE.slice(1))("il manuale %s ha gli stessi punti di quello italiano", (l) => {
  expect(struttura(l)).toEqual(struttura("it"));
});

it.each(LINGUE)("il manuale %s cita solo testi del programma", (l) => {
  const ui = testiProgramma(l);
  expect([...testo(l).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => !ui[k])).toEqual([]);
});
