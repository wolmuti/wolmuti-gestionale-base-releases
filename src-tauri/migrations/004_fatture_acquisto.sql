-- Fatture ricevute dai fornitori da cui sono stati importati articoli e quantità.
-- "chiave" (fornitore, numero, data) è unica: la stessa fattura non può caricare il magazzino due volte.
CREATE TABLE fatture_acquisto (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chiave TEXT NOT NULL UNIQUE,
  party_id INTEGER REFERENCES parties(id) ON DELETE SET NULL,
  fornitore TEXT NOT NULL DEFAULT '',
  numero TEXT NOT NULL,
  data TEXT NOT NULL,
  causale TEXT NOT NULL DEFAULT '',
  -- [{ "item_id", "quantita", "costo", "carica": 1 se muove il magazzino }]
  righe TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Codici e descrizioni usati da ogni fornitore, per riconoscere gli articoli la volta dopo.
CREATE TABLE articoli_fornitore (
  party_id INTEGER NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
  codice TEXT NOT NULL DEFAULT '',
  descrizione TEXT NOT NULL DEFAULT '',
  item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  PRIMARY KEY (party_id, codice, descrizione)
);

ALTER TABLE stock_moves ADD COLUMN fattura_acquisto_id INTEGER REFERENCES fatture_acquisto(id) ON DELETE CASCADE;
CREATE INDEX idx_moves_acquisto ON stock_moves(fattura_acquisto_id);

-- Fattura e movimenti nascono con una sola istruzione: o ci sono tutti o non c'è niente.
CREATE TRIGGER fatture_acquisto_carico AFTER INSERT ON fatture_acquisto
BEGIN
  INSERT INTO stock_moves (item_id, data, quantita, causale, fattura_acquisto_id)
  SELECT json_extract(r.value, '$.item_id'), NEW.data, json_extract(r.value, '$.quantita'), NEW.causale, NEW.id
  FROM json_each(NEW.righe) AS r WHERE json_extract(r.value, '$.carica') = 1;
END;
