-- Installazioni che hanno dato il consenso (una riga per installazione).
-- Nessun indirizzo IP viene salvato: il paese arriva già calcolato da Cloudflare.
CREATE TABLE installazioni (
  id          TEXT PRIMARY KEY,      -- identificativo casuale generato dall'app
  app         TEXT NOT NULL,
  versione    TEXT NOT NULL,
  os          TEXT NOT NULL,         -- windows | linux | macos
  arch        TEXT NOT NULL,
  modalita    TEXT,                  -- locale | server | client
  paese       TEXT,                  -- codice ISO a 2 lettere
  prima_vista TEXT NOT NULL,         -- AAAA-MM-GG
  ultima_vista TEXT NOT NULL
);
CREATE INDEX installazioni_app ON installazioni(app, ultima_vista);

-- Download dal sito (una riga per download, senza dati personali).
CREATE TABLE download (
  giorno TEXT NOT NULL,
  app    TEXT NOT NULL,
  file   TEXT NOT NULL,
  os     TEXT NOT NULL,              -- sistema del visitatore, dallo user agent
  paese  TEXT
);
CREATE INDEX download_app ON download(app, giorno);
