-- Utenti e ruoli (le password sono salvate come hash Argon2)
CREATE TABLE IF NOT EXISTS utenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nome TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  ruolo TEXT NOT NULL DEFAULT 'operatore' CHECK (ruolo IN ('amministratore','operatore')),
  attivo INTEGER NOT NULL DEFAULT 1,
  ultimo_accesso TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
