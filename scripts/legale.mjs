// Genera i file legali derivati. Uso: node scripts/legale.mjs (dopo npm ci e cargo fetch).
// - legal/LICENZA-LICENSE.txt: le cinque lingue in un file solo, per gli installer.
// - legal/THIRD-PARTY.txt: componenti di altri con versione, autori, licenza e testi delle licenze.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const legal = path.join(root, "legal");
const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trim();
const riga = "\n\n" + "=".repeat(78) + "\n\n";

const lingue = ["IT", "EN", "FR", "PT", "ES"];
const intro = "ITALIANO · ENGLISH · FRANÇAIS · PORTUGUÊS · ESPAÑOL\nIn caso di differenze vale il testo italiano. The Italian text prevails.";
fs.writeFileSync(path.join(legal, "LICENZA-LICENSE.txt"), "\uFEFF" + [intro, ...lingue.map((l) => read(path.join(legal, `LICENZA-${l}.txt`)))].join(riga) + "\n");

const FILE = /^(licen[cs]e|copying|notice|copyright|unlicense|ofl)/i;
const testi = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isFile() && FILE.test(f.name) && !/\.(rs|js|ts|json|toml|spdx)$/i.test(f.name))
    .map((f) => read(path.join(dir, f.name)))
    .filter((t) => t.length > 40);

const componenti = [];
// Librerie Rust incluse nel programma (dipendenze normali, su tutti i sistemi).
const src = path.join(root, "src-tauri");
const cargo = (...a) => execFileSync("cargo", a, { cwd: src, encoding: "utf8", maxBuffer: 1 << 28 });
const meta = new Map(JSON.parse(cargo("metadata", "--format-version", "1", "--locked")).packages.map((p) => [`${p.name} ${p.version}`, p]));
const visti = new Set();
for (const l of cargo("tree", "--locked", "-e", "normal", "--target", "all", "--prefix", "none", "-f", "{p}").split("\n")) {
  const [nome, v] = l.split(" ");
  const id = `${nome} ${v?.slice(1)}`;
  const p = meta.get(id);
  if (!p?.source || visti.has(id)) continue;
  visti.add(id);
  componenti.push({ id, autori: p.authors.join(", "), licenza: p.license ?? "vedi testo", da: p.repository ?? "", testi: testi(path.dirname(p.manifest_path)) });
}
// Librerie dell'interfaccia e caratteri, inclusi nel programma.
const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8")).packages;
for (const [dir, info] of Object.entries(lock)) {
  if (!dir || (info.dev && !dir.includes("@fontsource/"))) continue;
  const p = JSON.parse(fs.readFileSync(path.join(root, dir, "package.json"), "utf8"));
  const autore = typeof p.author === "string" ? p.author : (p.author?.name ?? "");
  componenti.push({ id: `${p.name} ${p.version}`, autori: autore, licenza: p.license, da: (p.repository?.url ?? p.repository ?? "").replace(/^git\+/, ""), testi: testi(path.join(root, dir)) });
}
componenti.sort((a, b) => a.id.localeCompare(b.id, "en"));

// Ogni testo compare una volta sola, con i componenti a cui si applica.
const perTesto = new Map();
for (const c of componenti) for (const t of c.testi) {
  const k = t.replace(/\s+/g, " ");
  if (!perTesto.has(k)) perTesto.set(k, { t, chi: new Set() });
  perTesto.get(k).chi.add(c.id);
}
const elenco = componenti.map((c) => `${c.id} | ${c.licenza}${c.autori ? ` | ${c.autori}` : ""}${c.da ? ` | ${c.da}` : ""}`).join("\n");
const blocchi = [...perTesto.values()].map(({ t, chi }) => `[${[...chi].join(", ")}]\n\n${t}`);
const testa = "WOLMUTI GESTIONALE BASE - COMPONENTI DI ALTRI / THIRD-PARTY COMPONENTS\nOgni componente resta dei suoi autori, con la sua licenza. Each component belongs to its authors, under its own licence.\nSQLite (https://sqlite.org) è di pubblico dominio / is in the public domain.\n\nDove il pacchetto non contiene il testo, vale il testo della stessa licenza riportato più sotto.\nWhere a package has no licence text, the text of the same licence shown below applies.\n\nNome e versione | licenza | autori | provenienza";
fs.writeFileSync(path.join(legal, "THIRD-PARTY.txt"), [`${testa}\n\n${elenco}`, ...blocchi].join(riga) + "\n");

const senza = componenti.filter((c) => !c.testi.length);
console.log(`${componenti.length} componenti, ${perTesto.size} testi di licenza, ${senza.length} senza testo nel pacchetto.`);
const licenze = {};
for (const c of componenti) licenze[c.licenza] = (licenze[c.licenza] ?? 0) + 1;
console.log(licenze);
if (process.argv.includes("-v")) console.log(senza.map((c) => `${c.id} (${c.licenza})`).join("\n"));
