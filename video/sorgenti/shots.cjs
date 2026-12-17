const { chromium } = require('playwright');
const Database = require('/home/user/Gestionale-Base/node_modules/better-sqlite3');
const db = new Database(__dirname + '/demo.db');
const fix = (p=[]) => p.map(x => typeof x === 'boolean' ? Number(x) : x);
const user = { id: 1, username: 'admin', nome: 'Giulia Verdi', ruolo: 'amministratore', attivo: true, ultimo_accesso: '' };
const status = { mode: 'locale', server_url: '', port: 8765, needs_admin: false, user, lan_addresses: [], server_error: null, version: '0.3.0', telemetry: false };
function handle(cmd, a) {
  if (cmd === 'app_status') return status;
  if (cmd === 'db_select') return db.prepare(a.sql).all(...fix(a.params));
  if (cmd === 'db_execute') { const r = db.prepare(a.sql).run(...fix(a.params)); return { lastInsertId: Number(r.lastInsertRowid), rowsAffected: r.changes }; }
  return null;
}
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1.5 });
  await page.exposeFunction('__bridge', (cmd, args) => handle(cmd, args || {}));
  await page.addInitScript(() => {
    let n = 1;
    window.__TAURI_INTERNALS__ = { invoke: (c, a) => window.__bridge(c, a), transformCallback: () => n++, metadata: {} };
    window.__FROZEN = true;
  });
  page.on('pageerror', e => console.log('ERR', e.message));
  const go = async (hash, name, after) => {
    await page.goto('http://localhost:5173/#' + hash); await page.waitForTimeout(1200);
    if (after) await after();
    await page.screenshot({ path: `shots/${name}.png` }); console.log('ok', name);
  };
  await go('/', 'dashboard');
  await go('/clienti', 'clienti');
  await go('/articoli', 'articoli');
  await go('/documenti/fattura', 'fatture');
  const prev = db.prepare("select id from documents where tipo='preventivo' and stato='bozza'").get().id;
  await go(`/documento/preventivo/${prev}`, 'preventivo');
  const f = db.prepare("select id from documents where tipo='fattura' order by id desc").get().id;
  await go(`/documento/fattura/${f}`, 'fattura');
  await go(`/stampa/${f}`, 'stampa');
  await go('/scadenzario', 'scadenzario');
  await b.close();
})();
