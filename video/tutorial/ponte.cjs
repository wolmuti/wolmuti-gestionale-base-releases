// Il gestionale nel browser, senza la parte nativa: le chiamate a Tauri (db_select, db_execute, app_status…) vanno a
// un database SQLite d'esempio aperto con better-sqlite3. Lo usano schermate.cjs (video) e le prove.
const Database = require('better-sqlite3');

const UTENTE = { id: 1, username: 'giulia', nome: 'Giulia Verdi', ruolo: 'amministratore', attivo: true, ultimo_accesso: '' };

// stato: 'pronto' (dentro l'app), 'statistiche', 'modalita', 'amministratore', 'accesso' (le schermate del primo avvio)
async function collega(page, dbPath, stato = () => 'pronto') {
  const db = new Database(dbPath);
  const salvati = {};
  const fix = (p = []) => p.map(x => typeof x === 'boolean' ? Number(x) : x);
  const status = () => {
    const s = stato();
    return {
      mode: s === 'statistiche' || s === 'modalita' ? null : 'locale', server_url: '', port: 8765,
      needs_admin: s === 'amministratore', user: s === 'pronto' ? UTENTE : null, lan_addresses: ['192.168.1.30'],
      server_error: null, version: '0.3.0', telemetry: s === 'statistiche' ? null : false,
    };
  };
  const gestisci = (cmd, a) => {
    if (cmd === 'app_status') return status();
    if (cmd === 'db_select') return db.prepare(a.sql).all(...fix(a.params));
    if (cmd === 'db_execute') { const r = db.prepare(a.sql).run(...fix(a.params)); return { lastInsertId: Number(r.lastInsertRowid), rowsAffected: r.changes }; }
    // finestra «Salva con nome» e scrittura del file: niente dialoghi, il contenuto resta in salvati (per il video)
    if (cmd === 'plugin:dialog|save') return 'C:\\Users\\giulia\\Documents\\' + ((a.options && a.options.defaultPath) || 'file');
    if (cmd === 'write_text_file') { salvati[a.path] = a.contents; return null; }
    if (cmd === 'list_users') return [{ ...UTENTE, ultimo_accesso: '2026-12-21 09:12' }, { id: 2, username: 'marco', nome: 'Marco Rossi', ruolo: 'operatore', attivo: true, ultimo_accesso: '2026-12-20 17:40' }];
    return null;
  };
  await page.exposeFunction('__ponte', (cmd, args) => gestisci(cmd, args || {}));
  await page.addInitScript(() => {
    let n = 1;
    window.__TAURI_INTERNALS__ = { invoke: (c, a) => window.__ponte(c, a), transformCallback: () => n++, metadata: {} };
    window.__FROZEN = true;
  });
  db.salvati = salvati;
  return db;
}
module.exports = { collega, UTENTE };
