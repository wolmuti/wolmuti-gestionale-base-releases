// Schermate del gestionale per i video tutorial: un lavoro vero dall'inizio alla fine (preventivo → DDT → fattura →
// XML) su una copia del database d'esempio, fotografato passo per passo. Per ogni schermata salva anche i riquadri
// degli elementi (pulsanti, campi, righe) in riquadri.json: la regia li usa per cursore, zoom ed evidenziazioni.
// Uso: node video/tutorial/schermate.cjs <indirizzo del gestionale (vite)> <cartella> [video]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { collega } = require('./ponte.cjs');

const [BASE = 'http://localhost:5173', OUT = 'out/shots', VIDEO = '01'] = process.argv.slice(2);
const W = 1440, H = 900, SIDE = 220;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const dbPath = path.join(OUT, 'lavoro.db');
  fs.copyFileSync(path.join(__dirname, '..', 'sorgenti', 'demo.db'), dbPath);
  // date nei campi in formato italiano: Chromium le prende dalla lingua del sistema
  const browser = await chromium.launch({ args: ['--lang=it-IT'], env: { ...process.env, LANG: 'it_IT.UTF-8', LANGUAGE: 'it', LC_ALL: 'it_IT.UTF-8' } });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const db = await collega(page, dbPath);
  page.on('pageerror', e => console.log('errore nella pagina:', e.message));
  const riquadri = {};

  const vai = async (hash) => { await page.goto(BASE + '/#' + hash); await page.reload(); await page.waitForTimeout(900); };
  // riquadro di un elemento: {btn:'testo'} pulsante, {field:'etichetta'} campo, {css:'selettore', i}, {text:'testo'}
  const box = async (q) => page.evaluate((q) => {
    let el = null;
    const all = (s) => [...document.querySelectorAll(s)];
    if (q.btn) el = all('button').find(b => b.textContent.trim().startsWith(q.btn));
    else if (q.field) el = all('label').find(l => l.textContent.trim().startsWith(q.field));
    else if (q.css) el = all(q.css)[q.i || 0];
    else if (q.text) el = all('h1,h2,h3,td,th,a,span,div,p,li').filter(e => e.children.length === 0 || e.tagName === 'TD').find(e => e.textContent.trim().startsWith(q.text));
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)];
  }, q);
  const foto = async (nome, cosa = {}) => {
    await page.waitForTimeout(350);
    const h = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
    await page.screenshot({ path: path.join(OUT, nome + '.png'), fullPage: true });
    const r = { h: Math.max(h, H), boxes: {} };
    if (h > H) { r.side = SIDE; await page.screenshot({ path: path.join(OUT, nome + '-side.png'), clip: { x: 0, y: 0, width: SIDE, height: H } }); }
    for (const [k, q] of Object.entries(cosa)) {
      const b = await box(q);
      if (b) r.boxes[k] = b; else console.log(`  ${nome}: non trovo ${k}`);
    }
    riquadri[nome] = r;
    console.log(nome, r.h);
  };
  const clic = async (testo) => { await page.locator('button', { hasText: testo }).first().click(); await page.waitForTimeout(700); };
  const scegli = async (etichetta, valore) => { await page.locator('label', { hasText: new RegExp('^' + etichetta) }).first().locator('select').selectOption(valore); await page.waitForTimeout(250); };
  const riga = async (i, articolo, qta) => {
    const tr = page.locator('table.lines tbody tr').nth(i);
    await tr.locator('select').first().selectOption(String(articolo));
    await tr.locator('input').nth(1).fill(String(qta));
    await page.waitForTimeout(250);
  };
  const righe = { righe: { css: 'table.lines' }, totali: { css: 'table.totals' }, totale: { css: 'table.totals tr.grand' } };

  // 1. il preventivo
  await vai('/documenti/preventivo');
  await foto('preventivi', { nuovo: { btn: '+ Nuovo preventivo' }, menu: { text: 'Preventivi' } });
  await clic('+ Nuovo preventivo');
  await foto('prev-0', { cliente: { field: 'Cliente' }, ...righe });
  await scegli('Cliente', '3');
  await page.locator('label', { hasText: /^Oggetto/ }).locator('input').fill('Arredo sala riunioni');
  await foto('prev-1', { cliente: { field: 'Cliente' }, oggetto: { field: 'Oggetto' }, ...righe });
  await clic('+ Aggiungi riga');
  await riga(0, 1, 2);
  await foto('prev-2', { riga1: { css: 'table.lines tbody tr', i: 0 }, articolo: { css: 'table.lines tbody tr select', i: 0 }, ...righe });
  await clic('+ Aggiungi riga');
  await riga(1, 2, 8);
  await clic('+ Aggiungi riga');
  await riga(2, 4, 3);
  await clic('Salva');
  await foto('prev-3', { riga2: { css: 'table.lines tbody tr', i: 1 }, riga3: { css: 'table.lines tbody tr', i: 2 }, ...righe, salva: { btn: 'Salva' },
    ddt: { btn: 'Crea DDT' }, fattura: { btn: 'Crea fattura' }, titolo: { css: 'h1' } });

  // 2. il documento di trasporto
  await clic('Crea DDT');
  await foto('ddt-0', { titolo: { css: 'h1' }, ...righe, trasporto: { field: 'Causale trasporto' } });
  await page.locator('label', { hasText: /^Causale trasporto/ }).locator('input').fill('Vendita');
  await page.locator('label', { hasText: /^Numero colli/ }).locator('input').fill('6');
  await page.locator('label', { hasText: /^Aspetto dei beni/ }).locator('input').fill('Imballi in cartone');
  await scegli('Porto', 'Franco');
  await clic('Salva');
  await foto('ddt-1', { titolo: { css: 'h1' }, causale: { field: 'Causale trasporto' }, colli: { field: 'Numero colli' }, aspetto: { field: 'Aspetto dei beni' },
    porto: { field: 'Porto' }, fattura: { btn: 'Crea fattura' }, ...righe });
  const ddtUrl = page.url();
  await vai('/movimenti');
  await foto('movimenti', { primo: { css: 'table tbody tr', i: 0 }, secondo: { css: 'table tbody tr', i: 1 }, tabella: { css: 'table' } });

  // 3. la fattura
  await page.goto(ddtUrl); await page.reload(); await page.waitForTimeout(900);
  await clic('Crea fattura');
  await foto('fatt-0', { titolo: { css: 'h1' }, numero: { field: 'Numero' }, pagamento: { field: 'Pagamento' }, scadenza: { field: 'Scadenza pagamento' },
    xml: { btn: 'Genera XML' }, sdi: { field: 'Stato invio SDI' }, ...righe, bollo: { css: 'label.check' } });
  const fattUrl = page.url();
  await vai('/scadenzario');
  await foto('scadenzario', { prima: { text: 'Ferretti' }, tabella: { css: 'table' } });

  // 4. l'XML: prima con un dato mancante (il cliente senza indirizzo), poi giusto
  const parte = db.prepare('select indirizzo from parties where id = 3').get().indirizzo;
  db.prepare("update parties set indirizzo = '' where id = 3").run();
  await page.goto(fattUrl); await page.reload(); await page.waitForTimeout(900);
  await clic('Genera XML FatturaPA');
  await foto('xml-errore', { errore: { css: '.error, .errorbox, [role=alert]' }, xml: { btn: 'Genera XML' } });
  db.prepare('update parties set indirizzo = ? where id = 3').run(parte);
  await clic('Genera XML FatturaPA');
  await foto('xml-ok', { avviso: { css: '.notice, .ok, [role=status]' }, xml: { btn: 'Genera XML' }, sdi: { field: 'Stato invio SDI' } });
  const [nomeXml, contenuto] = Object.entries(db.salvati)[0] || ['', ''];
  fs.writeFileSync(path.join(OUT, 'fattura.xml'), contenuto);
  riquadri._xml = { nome: path.basename(nomeXml.replace(/\\/g, '/')) };

  // 5. lo stato dell'invio
  for (const [k, v] of [['inviata', 'inviata'], ['consegnata', 'consegnata']]) {
    await scegli('Stato invio SDI', v);
    await foto('sdi-' + k, { sdi: { field: 'Stato invio SDI' } });
  }
  await vai('/documenti/fattura');
  await foto('fatture', { prima: { css: 'table tbody tr', i: 0 }, tabella: { css: 'table' } });

  fs.writeFileSync(path.join(OUT, 'riquadri.json'), JSON.stringify(riquadri, null, 1));
  await browser.close();
})();
