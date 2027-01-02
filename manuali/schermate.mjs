// Fotografa il programma in una lingua, con dati inventati e la parte nativa simulata: schermate per il manuale e per la demo.
// Uso: npx vite --port 1420 & ; node manuali/schermate.mjs it|en|fr|pt|es   (serve Playwright con Chromium)
import { createRequire } from "node:module";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const Database = require("better-sqlite3");
const { chromium } = require("playwright");

const LINGUA = process.argv[2] ?? "it";
const VERSIONE = JSON.parse(readFileSync("package.json", "utf8")).version;
const TESTI = JSON.parse(readFileSync(`src/locales/${LINGUA}.json`, "utf8"));
const t = (k) => TESTI[k] ?? (() => { throw new Error(`testo mancante: ${k}`); })();
const OUT = `manuali/out/${LINGUA}`;
mkdirSync(OUT, { recursive: true });
const URL = "http://localhost:1420/";
const LOCALE = { it: "it-IT", en: "en-GB", fr: "fr-FR", pt: "pt-PT", es: "es-ES" }[LINGUA];
const CARTELLA = "C:\\ProgramData\\Gestionale Base";

async function avvia(db, stato) {
  const file = `manuali/out/lavoro-${LINGUA}.db`;
  copyFileSync(`manuali/out/${db}.db`, file);
  const sq = new Database(file);
  const st = { mode: null, telemetry: null, user: null, eula: false, ...stato };
  const conv = (p) => (p ?? []).map((v) => (v === true ? 1 : v === false ? 0 : v ?? null));
  const utente = (u) => u && { ...u, password_hash: undefined, attivo: !!u.attivo };
  const comandi = {
    app_status: () => ({
      mode: st.mode, server_url: "", port: 8765, needs_admin: sq.prepare("SELECT COUNT(*) n FROM utenti").get().n === 0,
      user: st.user, lan_addresses: ["192.168.1.20"], server_error: null, version: VERSIONE, telemetry: st.telemetry,
      eula_accepted: st.eula, install_stats: true, os: "windows", support_email: "support@wolmuti.com",
      log_path: `${CARTELLA}\\logs\\gestionale.log`, data_dir: CARTELLA, default_data_dir: CARTELLA,
    }),
    accept_eula: () => void (st.eula = true),
    configure: ({ mode }) => void (st.mode = mode),
    login: ({ username }) => (st.user = utente(sq.prepare("SELECT * FROM utenti WHERE username=?").get(username))),
    users_list: () => sq.prepare("SELECT * FROM utenti ORDER BY username").all().map(utente),
    db_select: ({ sql, params }) => sq.prepare(sql).all(...conv(params)),
    db_execute: ({ sql, params }) => { const r = sq.prepare(sql).run(...conv(params)); return { lastInsertId: Number(r.lastInsertRowid), rowsAffected: r.changes }; },
    log_read: () => `2026-12-30 08:01:12Z [INFO] Avvio Wolmuti Gestionale Base ${VERSIONE} (windows x86_64)\n2026-12-30 08:01:14Z [INFO] Licenza e condizioni beta accettate`,
    feedback_report: ({ feedback }) => ({ oggetto: `[Wolmuti Gestionale Base ${VERSIONE}]`, testo: feedback.messaggio }),
  };
  const browser = await chromium.launch({ args: [`--lang=${LOCALE}`], env: { ...process.env, LANGUAGE: LOCALE.replace("-", "_") } });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 802 }, deviceScaleFactor: 1.5, locale: LOCALE, timezoneId: "Europe/Rome", colorScheme: "light" });
  await ctx.clock.setFixedTime(new Date("2026-12-30T09:00:00Z")); // i dati di esempio sono del 2026
  await ctx.exposeFunction("__ponte", async (cmd, json) => {
    try { return JSON.stringify({ ok: (await comandi[cmd]?.(JSON.parse(json))) ?? null }); } catch (e) { return JSON.stringify({ err: String(e) }); }
  });
  await ctx.addInitScript((l) => {
    let n = 0;
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: "main" }, currentWebview: { label: "main", windowLabel: "main" } },
      transformCallback: (fn) => (window[`_${++n}`] = fn, n), unregisterCallback: () => {}, convertFileSrc: (p) => p,
      invoke: async (cmd, args) => { const r = JSON.parse(await window.__ponte(cmd, JSON.stringify(args ?? {}))); if ("err" in r) throw r.err; return r.ok; },
    };
    localStorage.setItem("ultimo-utente", "admin");
    localStorage.setItem("lingua", l);
  }, LINGUA);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => { console.error("errore nella pagina:", e.message); process.exitCode = 1; });
  return { browser, page, sq };
}

const attesa = (p, ms = 700) => p.waitForTimeout(ms);
const riquadro = (p, n) => p.locator(".auth-box").screenshot({ path: `${OUT}/${n}.png` });
const spunta = (p, chiave) => p.locator("label.check", { hasText: t(chiave).slice(0, 25) }).locator("input").check();

{ // Primo avvio
  const { browser, page: p } = await avvia("vuoto", {});
  await p.goto(URL); await attesa(p, 1200);
  await spunta(p, "ho_letto_e_accetto_la_licenza");
  await spunta(p, "approvo_specificamente_ai_sensi_degli_artt");
  await riquadro(p, "licenza");
  await p.getByRole("button", { name: t("accetto_e_continuo"), exact: true }).click(); await attesa(p);
  await riquadro(p, "modalita");
  await p.getByRole("button", { name: t("continua"), exact: true }).click(); await attesa(p);
  await riquadro(p, "amministratore");
  await browser.close();
}

const { browser, page: p, sq } = await avvia("demo", { mode: "locale", telemetry: false, eula: true });
await p.goto(URL); await attesa(p, 1200);
await riquadro(p, "accesso");
await p.locator("input[type=password]").fill("x");
await p.getByRole("button", { name: t("accedi"), exact: true }).click(); await attesa(p, 1200);

// Zone cliccabili della demo: posizione in percentuale e schermata a cui portano.
const MENU = { "#/": "dash", "#/clienti": "cust", "#/articoli": "items", "#/movimenti": "stock", "#/documenti/preventivo": "quote", "#/documenti/fattura": "inv", "#/scadenzario": "due", "#/registro": "log", "#/guida": "guide", "#/impostazioni": "set", "#/assistenza": "help" };
const demo = [];
const percento = (b, w, h) => [b.x / w, b.y / h, b.width / w, b.height / h].map((v) => Math.round(v * 1000) / 10);
async function scatta(nome, k, zone = {}) {
  await p.mouse.move(1, 1);
  await p.screenshot({ path: `${OUT}/${nome}.png` });
  if (!k) return;
  const s = [];
  for (const [sel, dove] of Object.entries(zone)) s.push([...percento(await p.locator(sel).first().boundingBox(), 1280, 802), dove]);
  for (const [href, dove] of Object.entries(MENU)) if (dove !== k) s.push([...percento(await p.locator(`nav a[href="${href}"]`).boundingBox(), 1280, 802), dove]);
  demo.push({ k, file: nome, w: 1600, h: 1003, s });
}
const vai = async (h) => { await p.goto(`${URL}#${h}`); await attesa(p, 900); };
const titolo = (k) => p.locator("h2", { hasText: t(k) }).first().evaluate((e) => e.scrollIntoView({ block: "start" }));
const riga = (testo) => `tbody tr:has-text("${testo}")`;
const bottone = (k) => `main button:has-text("${t(k)}")`;

await scatta("inizio", "dash");
await vai("/clienti"); await scatta("clienti", "cust", { [riga("Studio Bianchi")]: "card" });
await p.locator(riga("Studio Bianchi")).click(); await attesa(p); await scatta("cliente", "card", { [bottone("salva")]: "cust" });
await vai("/articoli"); await scatta("articoli", "items", { [riga("Tavolo in rovere")]: "item", [bottone("importa_da_fatture")]: "imp" });
await p.locator(riga("Tavolo in rovere")).click(); await attesa(p); await scatta("articolo", "item", { [bottone("salva")]: "items" });
await vai("/movimenti"); await scatta("movimenti", "stock");
// Importazione: due fatture inventate dei fornitori di esempio.
const ricevuta = (piva, nome, numero, data, righe) => ({ name: `IT${piva}_${numero.replace(/\W/g, "")}.xml`, mimeType: "text/xml", buffer: Buffer.from(
  `<?xml version="1.0" encoding="UTF-8"?><p:FatturaElettronica versione="FPR12" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2"><FatturaElettronicaHeader><CedentePrestatore><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>${piva}</IdCodice></IdFiscaleIVA><Anagrafica><Denominazione>${nome}</Denominazione></Anagrafica></DatiAnagrafici><Sede><Comune>Trento</Comune><Nazione>IT</Nazione></Sede></CedentePrestatore><CessionarioCommittente><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>${JSON.parse(sq.prepare("SELECT value FROM settings WHERE key='company'").get().value).piva}</IdCodice></IdFiscaleIVA></DatiAnagrafici></CessionarioCommittente></FatturaElettronicaHeader><FatturaElettronicaBody><DatiGenerali><DatiGeneraliDocumento><TipoDocumento>TD01</TipoDocumento><Divisa>EUR</Divisa><Data>${data}</Data><Numero>${numero}</Numero></DatiGeneraliDocumento></DatiGenerali><DatiBeniServizi>${righe.map(([c, d, q, um, tot]) => `<DettaglioLinee>${c && `<CodiceArticolo><CodiceTipo>INTERNO</CodiceTipo><CodiceValore>${c}</CodiceValore></CodiceArticolo>`}<Descrizione>${d}</Descrizione>${q && `<Quantita>${q}</Quantita><UnitaMisura>${um}</UnitaMisura>`}<PrezzoUnitario>${tot}</PrezzoUnitario><PrezzoTotale>${tot}</PrezzoTotale><AliquotaIVA>22.00</AliquotaIVA></DettaglioLinee>`).join("")}</DatiBeniServizi></FatturaElettronicaBody></p:FatturaElettronica>`) });
const fornitore = (nome) => sq.prepare("SELECT piva, denominazione FROM parties WHERE denominazione LIKE ?").get(`${nome}%`);
const [legnami, ferramenta] = [fornitore("Legnami"), fornitore("Ferramenta")];
await vai("/articoli/importa");
await p.locator('[data-prova="fatture"]').setInputFiles([
  ricevuta(legnami.piva, legnami.denominazione, "131/2026", "2026-12-14", [["", "Tavolo in rovere 180x90", "4.00", "PZ", "2120.00"], ["PAN-ROV", "Panca in rovere 160 cm", "6.00", "PZ", "1260.00"], ["", "Trasporto", "", "", "60.00"]]),
  ricevuta(ferramenta.piva, ferramenta.denominazione, "842", "2026-12-18", [["V6-100", "Viti M6 in scatola da 100", "10.00", "CF", "95.00"]]),
]);
await attesa(p); await scatta("importa", "imp", { [bottone("articoli")]: "items" });
await p.getByRole("button", { name: t("importa_fatture").replace("{n}", "2"), exact: true }).click(); await attesa(p);
if (sq.prepare("SELECT COUNT(*) n FROM stock_moves WHERE fattura_acquisto_id IS NOT NULL").get().n !== 3) throw new Error("importazione non riuscita");
if (process.env.PROVA) await p.screenshot({ path: `${OUT}/importa-fatto.png` });
sq.prepare("DELETE FROM fatture_acquisto").run(); // le altre schermate restano come prima
const documento = (tipo, extra) => sq.prepare(`SELECT id FROM documents WHERE tipo=? ${extra}`).get(tipo).id;
const fattura = documento("fattura", "AND numero=19");
await vai(`/documento/preventivo/${documento("preventivo", "ORDER BY id LIMIT 1")}`); await scatta("preventivo", "quote", { [bottone("crea_fattura")]: "invoice" });
await vai("/documenti/fattura"); await scatta("fatture", "inv", { [riga("19/2026")]: "invoice" });
await vai(`/documento/fattura/${fattura}`); await scatta("fattura", "invoice", { [bottone("elenco")]: "inv", [bottone("stampa_pdf")]: "pdf" });
await vai("/scadenzario"); await scatta("scadenzario", "due");
await vai("/registro"); await scatta("registro", "log");
await vai("/guida"); await scatta("guida", "guide");
await vai("/impostazioni"); await scatta("impostazioni", "set");
await vai("/"); await vai("/impostazioni"); await titolo("logo_e_colori"); await attesa(p); await scatta("logo-utenti");
await titolo("rete"); await attesa(p); await scatta("rete");
await titolo("aspetto_e_lingua"); await attesa(p); await scatta("lingua-statistiche");
await titolo("backup"); await attesa(p); await scatta("backup", "bak");
await vai("/assistenza"); await scatta("assistenza", "help");
await vai("/"); await p.evaluate(() => (document.documentElement.dataset.tema = "scuro")); await attesa(p); await scatta("tema-scuro");
await p.evaluate(() => (document.documentElement.dataset.tema = "chiaro"));
await p.setViewportSize({ width: 1280, height: 1900 });
await vai(`/stampa/${fattura}`);
await p.locator(".print-page").screenshot({ path: `${OUT}/stampa.png` });
const b = await p.locator(".print-page").boundingBox();
demo.splice(10, 0, { k: "pdf", file: "stampa", w: 1191, h: Math.round((1191 * b.height) / b.width), s: [[1.7, 1.2, 96.6, 97, "invoice"]] });
writeFileSync(`${OUT}/demo.json`, JSON.stringify(demo));
await browser.close();
console.log(LINGUA, "schermate pronte:", demo.length, "nella demo");
