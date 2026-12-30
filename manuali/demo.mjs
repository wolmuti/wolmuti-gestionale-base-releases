// Prepara la demo per il sito nelle cinque lingue: immagini .webp, dati per window.wmDemo e una pagina di prova.
// demo/demo.js e demo/demo.css sono la copia di quelli già usati su wolmuti.com: qui cambiano solo immagini e testi.
// Uso: node manuali/demo.mjs   (dopo manuali/schermate.mjs in tutte le lingue; serve ffmpeg con libwebp)
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const NOMI = { it: "Italiano", en: "English", fr: "Français", pt: "Português", es: "Español" };
const testi = JSON.parse(readFileSync("manuali/testi/demo.json", "utf8"));
const OUT = "manuali/out/demo";
mkdirSync(OUT, { recursive: true });
const dati = {};
for (const g of Object.keys(NOMI)) {
  const schermate = JSON.parse(readFileSync(`manuali/out/${g}/demo.json`, "utf8"));
  dati[g] = {
    u: "demo-gb-0.4.5-", g, l: testi[g].l,
    s: schermate.map(({ k, file, w, h, s }) => {
      if (!testi[g].s[k]) throw new Error(`manca il testo ${g}/${k}`);
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `manuali/out/${g}/${file}.png`, "-vf", `scale=${w}:${h}:flags=lanczos`, "-c:v", "libwebp", "-quality", "82", `${OUT}/demo-gb-0.4.5-${k}-${g}.webp`]);
      return { k, t: testi[g].s[k][0], c: testi[g].s[k][1], w, h, s };
    }),
  };
  writeFileSync(`${OUT}/demo-${g}.json`, JSON.stringify(dati[g]));
}
copyFileSync("manuali/demo/demo.css", `${OUT}/demo.css`);
copyFileSync("manuali/demo/demo.js", `${OUT}/demo.js`);
writeFileSync(`${OUT}/index.html`, `<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prova demo Gestionale Base 0.4.0-beta.5</title>
<link rel="stylesheet" href="demo.css"><style>body{margin:0;font:16px/1.5 Inter,system-ui,sans-serif;color:#0B1F3A;background:#F4F7FB}main{max-width:760px;margin:auto;padding:40px 20px}h1{font-size:26px;line-height:1.25}nav a{display:inline-block;padding:10px 16px;margin:0 8px 8px 0;border:1px solid #8A94A6;border-radius:8px;background:#fff;color:#155C96;text-decoration:none}nav a[aria-current]{background:#0B1F3A;color:#fff}</style></head>
<body><main><h1>Prova della demo di Wolmuti Gestionale Base 0.4.0-beta.5</h1><p>Anteprima, non ancora sul sito. Scegli la lingua e apri la demo.</p><nav>${Object.entries(NOMI).map(([g, n]) => `<a href="?l=${g}" data-l="${g}" lang="${g}">${n}</a>`).join("")}</nav>
<div class="wm-demo"><button type="button" class="wm-demo-btn" aria-haspopup="dialog"></button><span></span></div></main>
<script>(function(){var D=${JSON.stringify(dati).replace(/</g, "\\u003c")};var l=new URLSearchParams(location.search).get("l");if(!D[l])l="it";window.wmDemo=D[l];document.documentElement.lang=l;document.querySelector('[data-l="'+l+'"]').setAttribute("aria-current","true");document.querySelector(".wm-demo-btn").textContent=D[l].l.btn;document.querySelector(".wm-demo span").textContent=D[l].l.sub})()</script><script src="demo.js"></script></body></html>
`);
console.log("demo pronta in", OUT);
