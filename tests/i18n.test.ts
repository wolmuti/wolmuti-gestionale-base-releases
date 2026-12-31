import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LINGUE, TESTI, type Key, type Lang } from "../src/i18n";

const root = path.join(__dirname, "..");
const json = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8")) as Record<string, string>;
const lingue = Object.keys(LINGUE) as Lang[];
const segnaposto = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

function sorgenti(dir: string, est: RegExp): string[] {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((f) => {
    const p = path.join(dir, f.name);
    return f.isDirectory() ? sorgenti(p, est) : est.test(f.name) ? [p] : [];
  });
}
const testo = (files: string[]) => files.map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n");

function controlla(per: Record<string, Record<string, string>>) {
  for (const l of lingue) {
    expect(Object.keys(per[l]).sort(), l).toEqual(Object.keys(per.it).sort());
    for (const [k, v] of Object.entries(per[l])) {
      expect(v.trim(), `${l}: ${k}`).not.toBe("");
      expect(segnaposto(v), `${l}: ${k}`).toBe(segnaposto(per.it[k]));
    }
  }
}

describe("traduzioni", () => {
  it("interfaccia: ogni testo c'è in tutte le lingue, con gli stessi segnaposto", () => controlla(TESTI as never));

  it("messaggi in Rust: ogni testo c'è in tutte le lingue, con gli stessi segnaposto", () =>
    controlla(Object.fromEntries(lingue.map((l) => [l, json(`src-tauri/locales/${l}.json`)]))));

  it("nessun testo inutilizzato", () => {
    const ts = testo(sorgenti("src", /\.tsx?$/));
    expect((Object.keys(TESTI.it) as Key[]).filter((k) => !ts.includes(`"${k}"`))).toEqual([]);
    const rs = testo(sorgenti("src-tauri/src", /\.rs$/));
    expect(Object.keys(json("src-tauri/locales/it.json")).filter((k) => !rs.includes(`"${k}"`))).toEqual([]);
  });

  it("i testi usati in Rust esistono", () => {
    const it = json("src-tauri/locales/it.json");
    const usati = [...testo(sorgenti("src-tauri/src", /\.rs$/)).matchAll(/\btrf?\(\s*"(\w+)"/g)].map((m) => m[1]);
    expect(usati.length).toBeGreaterThan(20);
    expect(usati.filter((k) => !(k in it))).toEqual([]);
  });

  it("nessun testo scritto direttamente nelle pagine", () => {
    // Testo fra due tag con almeno una parola di 4 lettere: deve passare da t("...").
    const ammessi = /^(BETA|Fly System di Toto Alex|wolmuti)/;
    const trovati = sorgenti("src", /\.tsx$/).flatMap((f) =>
      [...fs.readFileSync(path.join(root, f), "utf8").matchAll(/<(?:strong|span|p|h1|h2|th|td|button|label|div|option|small)(?: [^<>{}]*)?>([^<>{}=;()]*[a-zàèéìòù]{4,}[^<>{}=;()]*)</g)]
        .map((m) => m[1].trim())
        .filter((s) => !ammessi.test(s))
        .map((s) => `${f}: ${s}`),
    );
    expect(trovati).toEqual([]);
  });

  it("licenza, novità e condizioni ci sono in tutte le lingue, con la stessa versione", () => {
    const rust = fs.readFileSync(path.join(root, "src-tauri/src/lib.rs"), "utf8");
    const versione = rust.match(/EULA_VERSION: u32 = (\d+)/)![1];
    const unico = fs.readFileSync(path.join(root, "legal/LICENZA-LICENSE.txt"), "utf8");
    for (const l of lingue) {
      const lic = fs.readFileSync(path.join(root, `legal/LICENZA-${l.toUpperCase()}.txt`), "utf8");
      expect(lic.split("\n")[2], l).toMatch(new RegExp(`: ${versione} - `));
      expect(lic).toContain("Fly System di Toto Alex, Via Sant'Antonio 26");
      expect(lic.match(/^\d+\. /gm)?.length, l).toBe(14);
      expect(unico, l).toContain(lic.trim());
    }
    const novita = JSON.parse(fs.readFileSync(path.join(root, "novita.json"), "utf8")) as Record<string, Record<string, string[]>>;
    const corrente = novita[JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version];
    for (const l of lingue) expect(corrente?.[l]?.length, l).toBe(corrente.it.length);
  });

  it("la versione è la stessa nei tre file", () => {
    const v = json("package.json").version;
    expect(json("src-tauri/tauri.conf.json").version).toBe(v);
    expect(fs.readFileSync(path.join(root, "src-tauri/Cargo.toml"), "utf8")).toContain(`version = "${v}"`);
  });
});
