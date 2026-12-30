// Nessun testo senza traduzione: ogni t("italiano", "inglese") ha le voci in francese, portoghese e spagnolo, con gli stessi segnaposto.
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { testo } from "../src/i18n";
import app from "../src/traduzioni.json";
import nativo from "../src-tauri/src/traduzioni.json";

type Voci = Record<string, Record<string, string>>;
const files = (dir: string, ext: RegExp) => (readdirSync(dir, { recursive: true }) as string[]).filter((f) => ext.test(f)).map((f) => `${dir}/${f}`);
const segnaposto = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

const coppie = new Map<string, Set<string>>();
const nonLetterali: string[] = [];
for (const f of files("src", /\.tsx?$/)) {
  const s = ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visita = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ["t", "tDoc"].includes(n.expression.text) && !f.endsWith("i18n.ts")) {
      const [a, b] = n.arguments;
      if (!a || !b || !ts.isStringLiteralLike(a) || !ts.isStringLiteralLike(b)) nonLetterali.push(`${f}: ${n.getText()}`);
      else {
        expect(segnaposto(b.text), a.text).toBe(segnaposto(a.text));
        if (n.expression.text === "t") coppie.set(a.text, (coppie.get(a.text) ?? new Set()).add(b.text));
      }
    }
    ts.forEachChild(n, visita);
  };
  visita(s);
}

const controlla = (voci: Voci, attese: string[]) => {
  expect(Object.keys(voci).sort()).toEqual([...attese].sort());
  for (const [k, v] of Object.entries(voci)) {
    for (const l of ["fr", "pt", "es"]) {
      expect(v[l]?.trim(), `${l}: ${k}`).toBeTruthy();
      expect(segnaposto(v[l]), `${l}: ${k}`).toBe(segnaposto(k.split("|")[0]));
    }
  }
};

describe("lingue", () => {
  it("interfaccia: tutto tradotto, nessuna voce inutile", () => {
    expect(nonLetterali).toEqual([]);
    controlla(app, [...coppie].flatMap(([a, en]) => (en.size > 1 ? [...en].map((b) => `${a}|${b}`) : [a])));
  });
  it("messaggi in Rust: tutto tradotto, nessuna voce inutile", () => {
    const rust = files("src-tauri/src", /\.rs$/).filter((f) => !f.endsWith("i18n.rs")).map((f) => readFileSync(f, "utf8")).join("\n");
    const chiamate = [...rust.matchAll(/i18n::trf?\(/g)].length;
    const testi = [...rust.matchAll(/i18n::trf?\(\s*"([^"]*)",\s*"([^"]*)"/g)];
    expect(testi.length).toBe(chiamate);
    controlla(nativo, [...new Set(testi.map((m) => m[1]))]);
  });
  it("sceglie la lingua e riempie i segnaposto", () => {
    expect(testo("it", "Backup salvato in {p}", "Backup saved to {p}", { p: "x" })).toBe("Backup salvato in x");
    expect(testo("es", "Backup salvato in {p}", "Backup saved to {p}", { p: "x" })).toBe("Copia de seguridad guardada en x");
    expect(testo("fr", "Nome", "First name")).toBe("Prénom");
    expect(testo("fr", "Nome", "Name")).toBe("Nom");
    expect(testo("pt", "manca", "missing")).toBe("missing");
  });
  it("licenza: stesse sezioni e stessa versione in ogni lingua", () => {
    for (const l of ["IT", "EN", "FR", "PT", "ES"]) {
      const s = readFileSync(`legal/LICENZA-${l}.txt`, "utf8");
      expect(s.match(/^\d+\. /gm), l).toHaveLength(14);
      expect(s.split("\n")[2], l).toMatch(/: 1 - /);
      expect(readFileSync("legal/LICENZA-LICENSE.txt", "utf8")).toContain(s.replace(/^\uFEFF/, "").trim());
    }
  });
});
