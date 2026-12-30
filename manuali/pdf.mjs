// Crea il manuale PDF di una lingua da manuali/testi/<lingua>.md. I nomi dei pulsanti {chiave} arrivano da src/locales, così coincidono col programma.
// Uso: node manuali/pdf.mjs it|en|fr|pt|es   (dopo manuali/schermate.mjs)
import { createRequire } from "node:module";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");

const LINGUA = process.argv[2] ?? "it";
const VERSIONE = JSON.parse(readFileSync("package.json", "utf8")).version;
const UI = JSON.parse(readFileSync(`src/locales/${LINGUA}.json`, "utf8"));
const [, testa, corpo] = readFileSync(`manuali/testi/${LINGUA}.md`, "utf8").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
const M = Object.fromEntries(testa.split("\n").map((r) => [r.slice(0, r.indexOf(":")), r.slice(r.indexOf(":") + 1).trim()]));
const errori = [];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) => esc(s)
  .replace(/\{versione\}/g, VERSIONE)
  .replace(/\{(\w+)\}/g, (_, k) => (UI[k] ? `<span class="ui">${esc(UI[k])}</span>` : (errori.push(`testo sconosciuto: ${k}`), k)))
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`(.+?)`/g, "<code>$1</code>")
  .replace(/https?:\/\/[^\s)<]+|(?<![\w@/.])wolmuti\.com(?![\w/])/g, (u) => `<a href="${u.startsWith("http") ? u : "https://" + u}">${u.replace("https://", "")}</a>`);

const capitoli = [];
const html = corpo.trim().split(/\n\n+/).map((b) => {
  const righe = b.split("\n");
  const [r] = righe;
  if (r.startsWith("# ")) {
    const n = capitoli.push(r.slice(2));
    return `<h1 id="c${n}"><span>${n}</span>${inline(r.slice(2))}</h1>`;
  }
  if (r.startsWith("## ")) return `<h2>${inline(r.slice(3))}</h2>`;
  if (r.startsWith("### ")) return `<h3>${inline(r.slice(4))}</h3>${righe[1] ? `<p>${inline(righe.slice(1).join(" "))}</p>` : ""}`;
  if (r.startsWith("- ")) return `<ul>${righe.map((x) => `<li>${inline(x.slice(2))}</li>`).join("")}</ul>`;
  if (/^\d+\. /.test(r)) return `<ol>${righe.map((x) => `<li>${inline(x.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`;
  if (r.startsWith("| ")) {
    const celle = righe.map((x) => x.slice(2).split(" | "));
    if (new Set(celle.map((c) => c.length)).size > 1) errori.push(`tabella irregolare: ${r}`);
    return `<table><thead><tr>${celle[0].map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${celle.slice(1).map((c) => `<tr>${c.map((x) => `<td>${inline(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  if (/^[>!] /.test(r)) {
    const [titolo, ...testo] = b.slice(2).split(" | ");
    return `<div class="${r[0] === ">" ? "nota" : "avviso"}"><strong>${inline(titolo)}</strong>${inline(testo.join(" | "))}</div>`;
  }
  const f = r.match(/^\[\[(\w[\w-]*)(\|piccola)?\]\] (.+)$/);
  if (f) {
    const file = resolve(`manuali/out/${LINGUA}/${f[1]}.png`);
    if (!existsSync(file)) errori.push(`schermata mancante: ${f[1]}`);
    return `<figure class="${f[2] ? "piccola" : ""}"><img src="file://${file}" alt="${esc(f[3])}"><figcaption>${inline(f[3])}</figcaption></figure>`;
  }
  return `<p>${inline(righe.join(" "))}</p>`;
}).join("\n");
if (errori.length) throw new Error(errori.join("\n"));

const logo = `file://${resolve("src/assets/logo-scuro.png")}`;
const pagina = `<!doctype html><html lang="${M.lang}"><head><meta charset="utf-8"><title>${M.titolo} - ${M.sottotitolo}</title>${["inter/400","inter/600","inter/700","montserrat/700","montserrat/800"].map((f) => `<link rel="stylesheet" href="file://${resolve("node_modules/@fontsource/" + f + ".css")}">`).join("")}<style>
@page{size:A4;margin:18mm 18mm 20mm}@page:first{margin:0}
*{box-sizing:border-box}body{margin:0;font:10.5pt/1.5 Inter,sans-serif;color:#0B1F3A}
h1,h2,h3,.copertina b{font-family:Montserrat,Inter,sans-serif}a{color:#155C96}
.copertina{height:297mm;width:210mm;background:#0B1F3A;color:#fff;padding:0 24mm;display:flex;flex-direction:column;justify-content:center;break-after:page}
.copertina img{width:30mm;margin-bottom:14mm}.copertina small{font-size:13pt;color:#5BB8FF;font-weight:600}.copertina b{font-size:36pt;line-height:1.15;font-weight:800;margin:4mm 0 6mm}
.copertina p{font-size:14pt;max-width:145mm}.copertina div{margin-top:26mm;font-size:10pt;color:#DCE3EC}.copertina a{color:#fff}
.beta{background:#5BB8FF;color:#0B1F3A;border-radius:2mm;padding:1mm 3mm;font-size:15pt;vertical-align:middle}
.indice{break-after:page}.indice h1{break-before:auto}.indice a{display:flex;color:#0B1F3A;text-decoration:none;padding:1.7mm 0;border-bottom:1px solid #DCE3EC;font-size:11pt}.indice a span{width:10mm;color:#4F5B70}
h1{font-size:20pt;font-weight:800;line-height:1.25;margin:0 0 5mm;padding-bottom:2.5mm;border-bottom:2px solid #1C74BD;break-before:page}h1 span{color:#1C74BD;margin-right:3mm}
h2{font-size:13pt;margin:6mm 0 2mm;break-after:avoid}h3{font-size:11pt;margin:4mm 0 1mm;break-after:avoid}p{margin:0 0 2.5mm;orphans:3;widows:3}
ul,ol{margin:0 0 3mm;padding-left:6mm}li{margin-bottom:1.2mm;break-inside:avoid}
figure{margin:4mm 0 5mm;break-inside:avoid;text-align:center}figure img{max-width:100%;max-height:90mm;border:1px solid #DCE3EC;border-radius:2mm}figure.piccola img{max-height:92mm;max-width:100mm}figcaption{font-size:9pt;color:#4F5B70;margin-top:1.5mm}
.nota,.avviso{border-radius:2mm;padding:3mm 4mm;margin:3mm 0 4mm;break-inside:avoid;background:#E6F2FC;border-left:1.2mm solid #1C74BD}.avviso{background:#FFF4E0;border-color:#B45309}.nota>strong:first-child,.avviso>strong:first-child{display:block;margin-bottom:1mm}
table{width:100%;border-collapse:collapse;margin:2mm 0 4mm;font-size:9.5pt}th,td{text-align:left;vertical-align:top;padding:1.8mm 2mm;border-bottom:1px solid #DCE3EC}th{background:#F4F7FB}tr{break-inside:avoid}
.ui{font-weight:600;background:#F4F7FB;border:1px solid #C5CFDC;border-radius:1mm;padding:0 1.2mm;font-size:9.5pt}code{font-size:9.5pt;overflow-wrap:anywhere}
</style></head><body>
<section class="copertina"><img src="${logo}" alt="Wolmuti"><small>${M.sottotitolo}</small><b>${M.titolo} <span class="beta">BETA</span></b><p>${M.descrizione}</p><div>${M.versione} ${VERSIONE} · ${M.data}<br>Windows · macOS · Linux<br><br><a href="https://wolmuti.com">wolmuti.com</a> · support@wolmuti.com<br>© 2026 Fly System di Toto Alex</div></section>
<section class="indice"><h1>${M.indice}</h1>${capitoli.map((c, i) => `<a href="#c${i + 1}"><span>${i + 1}</span>${esc(c)}</a>`).join("")}</section>
${html}</body></html>`;
const file = resolve(`manuali/out/${LINGUA}/manuale.html`);
writeFileSync(file, pagina);
const browser = await chromium.launch();
const p = await browser.newPage();
await p.goto(`file://${file}`, { waitUntil: "networkidle" });
const out = `manuali/out/${M.file}-${VERSIONE}-${LINGUA.toUpperCase()}.pdf`;
await p.pdf({ path: out, printBackground: true, preferCSSPageSize: true, outline: true, tagged: true, displayHeaderFooter: true, headerTemplate: "<span></span>",
  footerTemplate: `<div style="font:8px Inter,sans-serif;color:#4F5B70;width:100%;padding:0 18mm;display:flex;justify-content:space-between"><span>${M.titolo} ${VERSIONE} · ${M.sottotitolo}</span><span class="pageNumber"></span></div>` });
await browser.close();
console.log(out, capitoli.length, "capitoli");
