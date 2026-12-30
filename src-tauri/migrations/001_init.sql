-- Schema iniziale
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS parties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL CHECK (tipo IN ('cliente','fornitore','entrambi')),
      denominazione TEXT NOT NULL DEFAULT '',
      nome TEXT NOT NULL DEFAULT '',
      cognome TEXT NOT NULL DEFAULT '',
      piva TEXT NOT NULL DEFAULT '',
      cf TEXT NOT NULL DEFAULT '',
      indirizzo TEXT NOT NULL DEFAULT '',
      cap TEXT NOT NULL DEFAULT '',
      comune TEXT NOT NULL DEFAULT '',
      provincia TEXT NOT NULL DEFAULT '',
      nazione TEXT NOT NULL DEFAULT 'IT',
      codice_destinatario TEXT NOT NULL DEFAULT '',
      pec TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      telefono TEXT NOT NULL DEFAULT '',
      iban TEXT NOT NULL DEFAULT '',
      modalita_pagamento TEXT NOT NULL DEFAULT 'MP05',
      giorni_pagamento INTEGER NOT NULL DEFAULT 30,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codice TEXT NOT NULL UNIQUE,
      descrizione TEXT NOT NULL,
      um TEXT NOT NULL DEFAULT 'PZ',
      prezzo REAL NOT NULL DEFAULT 0,
      costo REAL NOT NULL DEFAULT 0,
      aliquota_iva REAL NOT NULL DEFAULT 22,
      natura TEXT NOT NULL DEFAULT '',
      gestione_magazzino INTEGER NOT NULL DEFAULT 1,
      scorta_minima REAL NOT NULL DEFAULT 0,
      fornitore_id INTEGER REFERENCES parties(id) ON DELETE SET NULL,
      note TEXT NOT NULL DEFAULT ''
    );

CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL CHECK (tipo IN ('preventivo','ddt','fattura','nota_credito')),
      numero INTEGER NOT NULL,
      anno INTEGER NOT NULL,
      data TEXT NOT NULL,
      party_id INTEGER NOT NULL REFERENCES parties(id),
      stato TEXT NOT NULL DEFAULT 'bozza',
      origine_id INTEGER REFERENCES documents(id) ON DELETE SET NULL,
      causale TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      modalita_pagamento TEXT NOT NULL DEFAULT 'MP05',
      scadenza TEXT NOT NULL DEFAULT '',
      bollo_virtuale INTEGER NOT NULL DEFAULT 0,
      fattura_collegata TEXT NOT NULL DEFAULT '',
      trasporto_causale TEXT NOT NULL DEFAULT '',
      trasporto_colli INTEGER NOT NULL DEFAULT 0,
      trasporto_aspetto TEXT NOT NULL DEFAULT '',
      trasporto_porto TEXT NOT NULL DEFAULT '',
      imponibile REAL NOT NULL DEFAULT 0,
      iva REAL NOT NULL DEFAULT 0,
      totale REAL NOT NULL DEFAULT 0,
      sdi_stato TEXT NOT NULL DEFAULT '',
      sdi_file TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (tipo, anno, numero)
    );

CREATE TABLE IF NOT EXISTS document_lines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      riga INTEGER NOT NULL,
      item_id INTEGER REFERENCES items(id) ON DELETE SET NULL,
      codice TEXT NOT NULL DEFAULT '',
      descrizione TEXT NOT NULL,
      quantita REAL NOT NULL DEFAULT 1,
      um TEXT NOT NULL DEFAULT '',
      prezzo REAL NOT NULL DEFAULT 0,
      sconto REAL NOT NULL DEFAULT 0,
      aliquota_iva REAL NOT NULL DEFAULT 22,
      natura TEXT NOT NULL DEFAULT ''
    );

CREATE TABLE IF NOT EXISTS stock_moves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      data TEXT NOT NULL,
      quantita REAL NOT NULL,
      causale TEXT NOT NULL DEFAULT '',
      document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
      note TEXT NOT NULL DEFAULT ''
    );

CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL CHECK (tipo IN ('incasso','pagamento')),
      party_id INTEGER REFERENCES parties(id) ON DELETE SET NULL,
      document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
      descrizione TEXT NOT NULL DEFAULT '',
      scadenza TEXT NOT NULL,
      importo REAL NOT NULL,
      pagato INTEGER NOT NULL DEFAULT 0,
      data_pagamento TEXT NOT NULL DEFAULT ''
    );

CREATE INDEX IF NOT EXISTS idx_lines_doc ON document_lines(document_id);

CREATE INDEX IF NOT EXISTS idx_moves_item ON stock_moves(item_id);

CREATE INDEX IF NOT EXISTS idx_payments_due ON payments(pagato, scadenza);
