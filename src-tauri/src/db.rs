use crate::i18n::tr;
use base64::Engine;
use serde::Serialize;
use serde_json::{Map, Value};
use sqlx::sqlite::{SqliteArguments, SqliteConnectOptions, SqliteJournalMode, SqlitePool, SqlitePoolOptions, SqliteRow};
use sqlx::{Arguments, Column, Row, TypeInfo, ValueRef};
use crate::support;
use std::path::Path;
use std::str::FromStr;
use std::time::Duration;

pub const DB_FILE: &str = "gestionale.db";

const MIGRATIONS: &[&str] = &[
    include_str!("../migrations/001_init.sql"),
    include_str!("../migrations/002_utenti.sql"),
    include_str!("../migrations/003_stati.sql"),
    include_str!("../migrations/004_fatture_acquisto.sql"),
];

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ExecResult {
    pub last_insert_id: i64,
    pub rows_affected: u64,
}

pub async fn open(path: &Path) -> Result<SqlitePool, String> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    let opts = SqliteConnectOptions::from_str(&format!("sqlite://{}", path.to_string_lossy()))
        .map_err(|e| e.to_string())?
        .create_if_missing(true)
        .journal_mode(SqliteJournalMode::Wal)
        .foreign_keys(true)
        .busy_timeout(Duration::from_secs(10));
    let pool = SqlitePoolOptions::new()
        .max_connections(1) // una sola connessione: scritture serializzate e niente conflitti tra utenti
        .connect_with(opts)
        .await
        .map_err(|e| {
            support::log("ERROR", &format!("Apertura database: {e}"));
            tr("database_non_apribile")
        })?;
    migrate(&pool, path.parent()).await?;
    Ok(pool)
}

/// Errore interno: il dettaglio va nel registro, all'utente un messaggio generico. "UNIQUE" resta riconoscibile
/// perché l'interfaccia lo traduce in "esiste già".
pub fn internal(e: impl std::fmt::Display) -> String {
    let e = e.to_string();
    support::log("ERROR", &format!("Database: {e}"));
    if e.contains("UNIQUE constraint") { "UNIQUE".into() } else { tr("errore_dati") }
}

/// Porta il database all'ultima struttura. Prima copia i dati in `backup` (se non è un archivio nuovo);
/// ogni passo è una transazione: se fallisce, il database resta com'era.
pub async fn migrate(pool: &SqlitePool, dir: Option<&Path>) -> Result<(), String> {
    let version: i64 = sqlx::query_scalar("PRAGMA user_version").fetch_one(pool).await.map_err(internal)?;
    let version = version.max(0) as usize;
    if version == 0 || version >= MIGRATIONS.len() {
        return apply(pool, version, MIGRATIONS).await;
    }
    if let Some(dir) = dir {
        let backup = dir.join("backup");
        std::fs::create_dir_all(&backup).map_err(internal)?;
        copy_to(pool, &backup.join(format!("prima-della-struttura-{}.db", MIGRATIONS.len()))).await?;
    }
    apply(pool, version, MIGRATIONS).await
}

async fn apply(pool: &SqlitePool, version: usize, migrations: &[&str]) -> Result<(), String> {
    for (i, sql) in migrations.iter().enumerate().skip(version) {
        let step = format!("BEGIN IMMEDIATE;\n{sql}\n;PRAGMA user_version = {};\nCOMMIT;", i + 1);
        if let Err(e) = sqlx::raw_sql(sqlx::AssertSqlSafe(step)).execute(pool).await {
            let _ = sqlx::raw_sql("ROLLBACK").execute(pool).await;
            support::log("ERROR", &format!("Migrazione {} fallita: {e}", i + 1));
            return Err(tr("database_non_apribile"));
        }
    }
    Ok(())
}

/// Copia completa e coerente del database in un nuovo file (sostituisce quello con lo stesso nome).
pub async fn copy_to(pool: &SqlitePool, path: &Path) -> Result<(), String> {
    let _ = std::fs::remove_file(path);
    execute(pool, "VACUUM INTO ?", &[Value::from(path.to_string_lossy().into_owned())]).await.map(|_| ())
}

fn bind_args(params: &[Value]) -> Result<SqliteArguments, String> {
    let mut args = SqliteArguments::default();
    for p in params {
        let r = match p {
            Value::Null => args.add(None::<String>),
            Value::Bool(b) => args.add(*b as i64),
            Value::Number(n) => {
                if let Some(i) = n.as_i64() {
                    args.add(i)
                } else {
                    args.add(n.as_f64().unwrap_or(0.0))
                }
            }
            Value::String(s) => args.add(s.clone()),
            other => args.add(other.to_string()),
        };
        r.map_err(|e| e.to_string())?;
    }
    Ok(args)
}

fn row_to_json(row: &SqliteRow) -> Map<String, Value> {
    let mut m = Map::new();
    for (i, col) in row.columns().iter().enumerate() {
        let v = match row.try_get_raw(i) {
            Ok(raw) if raw.is_null() => Value::Null,
            Ok(raw) => match raw.type_info().name() {
                "INTEGER" => row.try_get::<i64, _>(i).map(Value::from).unwrap_or(Value::Null),
                "REAL" => row.try_get::<f64, _>(i).map(Value::from).unwrap_or(Value::Null),
                "BLOB" => row
                    .try_get::<Vec<u8>, _>(i)
                    .map(|b| Value::from(base64::engine::general_purpose::STANDARD.encode(b)))
                    .unwrap_or(Value::Null),
                _ => row
                    .try_get::<String, _>(i)
                    .map(Value::from)
                    .or_else(|_| row.try_get::<i64, _>(i).map(Value::from))
                    .or_else(|_| row.try_get::<f64, _>(i).map(Value::from))
                    .unwrap_or(Value::Null),
            },
            Err(_) => Value::Null,
        };
        m.insert(col.name().to_string(), v);
    }
    m
}

pub async fn select(pool: &SqlitePool, sql: &str, params: &[Value]) -> Result<Vec<Map<String, Value>>, String> {
    let rows = sqlx::query_with(sqlx::AssertSqlSafe(sql.to_string()), bind_args(params)?)
        .fetch_all(pool)
        .await
        .map_err(internal)?;
    Ok(rows.iter().map(row_to_json).collect())
}

pub async fn execute(pool: &SqlitePool, sql: &str, params: &[Value]) -> Result<ExecResult, String> {
    let r = sqlx::query_with(sqlx::AssertSqlSafe(sql.to_string()), bind_args(params)?)
        .execute(pool)
        .await
        .map_err(internal)?;
    Ok(ExecResult { last_insert_id: r.last_insert_rowid(), rows_affected: r.rows_affected() })
}

/// Unica modifica alle impostazioni permessa agli operatori: il progressivo di invio SDI.
/// Identica a PROGRESSIVO_SQL in src/lib/repo.ts (lo controlla tests/sicurezza.test.ts).
pub const PROGRESSIVO_SQL: &str = "UPDATE settings SET value = json_set(value, '$.progressivo_invio', COALESCE(json_extract(value, '$.progressivo_invio'), 0) + 1) WHERE key = 'company'";

#[derive(PartialEq, Clone, Copy, Debug)]
pub enum Access {
    Read,
    Write,
}

/// Parole di un'istruzione SQL, in minuscolo. Anche i nomi fra virgolette e i testi fra apici sono restituiti:
/// SQLite accetta entrambi come nomi di tabella. None se l'istruzione non è scritta bene o ce n'è più di una.
fn words(sql: &str) -> Option<Vec<String>> {
    let c: Vec<char> = sql.trim().trim_end_matches(';').chars().collect();
    let mut out = Vec::new();
    let mut i = 0;
    while i < c.len() {
        match c[i] {
            ';' | '\0' => return None,
            '-' if c.get(i + 1) == Some(&'-') => return None,
            '/' if c.get(i + 1) == Some(&'*') => return None,
            q @ ('\'' | '"' | '`' | '[') => {
                let end = if q == '[' { ']' } else { q };
                let mut w = String::new();
                i += 1;
                loop {
                    let ch = *c.get(i)?;
                    if ch == end {
                        if q != '[' && c.get(i + 1) == Some(&end) {
                            i += 1;
                        } else {
                            break;
                        }
                    }
                    w.push(ch);
                    i += 1;
                }
                i += 1;
                out.push(w.trim().to_lowercase());
            }
            ch if ch.is_alphanumeric() || ch == '_' => {
                let s = i;
                while i < c.len() && (c[i].is_alphanumeric() || c[i] == '_' || c[i] == '$') {
                    i += 1;
                }
                out.push(c[s..i].iter().collect::<String>().to_lowercase());
            }
            _ => i += 1,
        }
    }
    Some(out)
}

/// Controllo delle query che arrivano dall'interfaccia o dalle postazioni in rete: una sola istruzione,
/// di sola lettura o di modifica dei dati, mai sugli utenti né sulla struttura del database.
/// Le impostazioni dell'azienda le modifica solo un amministratore.
pub fn guard_sql(sql: &str, access: Access, admin: bool) -> Result<(), String> {
    let denied = || {
        support::log("WARN", &format!("Query rifiutata: {}", sql.chars().take(200).collect::<String>()));
        tr("operazione_non_consentita")
    };
    let w = words(sql).ok_or_else(denied)?;
    let has = |x: &str| w.iter().any(|y| y == x);
    let first = w.first().map(String::as_str).unwrap_or("");
    let ok = match access {
        Access::Read => ["select", "with"].contains(&first) && !["insert", "update", "delete"].into_iter().any(has),
        Access::Write => ["insert", "update", "delete"].contains(&first),
    };
    let forbidden = ["utenti", "attach", "detach", "vacuum", "pragma", "load_extension", "readfile", "writefile"];
    if !ok || forbidden.into_iter().any(has) || w.iter().any(|x| x.starts_with("sqlite_") || x.starts_with("pragma_")) {
        return Err(denied());
    }
    if access == Access::Write && has("settings") && !admin && sql != PROGRESSIVO_SQL {
        return Err(tr("solo_amministratori"));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn guard() {
        use Access::*;
        let read = |s: &str| guard_sql(s, Read, false).is_ok();
        let write = |s: &str| guard_sql(s, Write, false).is_ok();
        assert!(read("SELECT * FROM parties WHERE note LIKE ?"));
        assert!(read("SELECT ultimo_utenti_x FROM t WHERE a = 'l''utente; -- x'"));
        assert!(read(" WITH x AS (SELECT 1) SELECT * FROM x; "));
        assert!(write("DELETE FROM payments WHERE id = ?"));
        // utenti, anche con i nomi fra virgolette o apici
        for t in ["utenti", "\"utenti\"", "[Utenti]", "`UTENTI`", "'utenti'", "main.utenti", "main.\"utenti\""] {
            assert!(!read(&format!("SELECT * FROM {t}")), "{t}");
            assert!(!write(&format!("UPDATE {t} SET ruolo = 'amministratore'")), "{t}");
        }
        for s in [
            "ATTACH DATABASE 'x' AS y", "PRAGMA user_version = 0", "VACUUM INTO 'c:/x.db'", "DROP TABLE parties",
            "CREATE TRIGGER t AFTER INSERT ON parties BEGIN DELETE FROM items; END", "SELECT * FROM sqlite_master",
            "SELECT * FROM pragma_table_info('parties')", "SELECT 1; DELETE FROM parties", "SELECT 1 /* x */", "SELECT 'aperto", "",
        ] {
            assert!(!read(s) && !write(s), "{s}");
        }
        assert!(!read("DELETE FROM parties"));
        assert!(!read("WITH x AS (SELECT 1) DELETE FROM parties"));
        assert!(!write("SELECT * FROM parties"));
        // impostazioni: solo amministratori, tranne il progressivo di invio
        let set = "UPDATE settings SET value = ? WHERE key = 'company'";
        assert!(!write(set) && guard_sql(set, Write, true).is_ok());
        assert!(!write("UPDATE \"settings\" SET value = ''"));
        assert!(write(PROGRESSIVO_SQL) && read("SELECT value FROM settings WHERE key = 'company'"));
    }

    #[tokio::test]
    async fn migration_is_atomic_and_makes_a_copy() {
        let dir = std::env::temp_dir().join(format!("gb-mig-{}", rand::random::<u32>()));
        let pool = open(&dir.join(DB_FILE)).await.unwrap();
        assert!(!dir.join("backup").exists(), "un archivio nuovo non ha nulla da copiare");
        execute(&pool, "INSERT INTO items (codice, descrizione) VALUES ('A', 'Art')", &[]).await.unwrap();
        // Un passo che fallisce a metà non lascia tracce.
        let broken = "ALTER TABLE items ADD COLUMN prova TEXT; SELECT * FROM non_esiste;";
        let last = MIGRATIONS.len();
        let mut steps = MIGRATIONS.to_vec();
        steps.push(broken);
        assert!(apply(&pool, last, &steps).await.is_err());
        let v = select(&pool, "PRAGMA user_version", &[]).await.unwrap();
        assert_eq!(v[0]["user_version"], last);
        assert!(select(&pool, "SELECT prova FROM items", &[]).await.is_err());
    }

    /// Archivio della 0.5.0-beta.1 (struttura 3): prima la copia, poi la nuova struttura, con i dati al loro posto.
    #[tokio::test]
    async fn upgrade_from_previous_version() {
        let dir = std::env::temp_dir().join(format!("gb-agg-{}", rand::random::<u32>()));
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join(DB_FILE);
        let old = SqlitePoolOptions::new()
            .max_connections(1)
            .connect_with(SqliteConnectOptions::new().filename(&file).create_if_missing(true).foreign_keys(true))
            .await
            .unwrap();
        apply(&old, 0, &MIGRATIONS[..3]).await.unwrap();
        execute(&old, "INSERT INTO items (codice, descrizione) VALUES ('A', 'Art')", &[]).await.unwrap();
        execute(&old, "INSERT INTO stock_moves (item_id, data, quantita) VALUES (1, '2026-01-01', 5)", &[]).await.unwrap();
        old.close().await;
        let pool = open(&file).await.unwrap();
        let last = MIGRATIONS.len();
        let copy = SqlitePool::connect(&format!("sqlite://{}", dir.join(format!("backup/prima-della-struttura-{last}.db")).display())).await.unwrap();
        assert_eq!(select(&copy, "SELECT codice FROM items", &[]).await.unwrap()[0]["codice"], "A");
        assert_eq!(select(&copy, "PRAGMA user_version", &[]).await.unwrap()[0]["user_version"], 3);
        assert_eq!(select(&pool, "PRAGMA user_version", &[]).await.unwrap()[0]["user_version"], last);
        assert_eq!(select(&pool, "SELECT SUM(quantita) AS q FROM stock_moves", &[]).await.unwrap()[0]["q"], 5.0);

        // Fattura ricevuta: un'istruzione crea fattura e carichi; ripeterla non carica due volte; eliminarla li toglie.
        let add = "INSERT INTO fatture_acquisto (chiave, numero, data, causale, righe) VALUES (?, ?, ?, ?, ?) ON CONFLICT(chiave) DO NOTHING";
        guard_sql(add, Access::Write, false).unwrap();
        let righe = r#"[{"item_id":1,"quantita":10,"costo":2,"carica":1},{"item_id":1,"quantita":3,"costo":2,"carica":0}]"#;
        let args = ["IT1|7|2026-12-01", "7", "2026-12-01", "Fattura 7", righe].map(Value::from);
        assert_eq!(execute(&pool, add, &args).await.unwrap().rows_affected, 1);
        assert_eq!(execute(&pool, add, &args).await.unwrap().rows_affected, 0);
        let q = "SELECT SUM(quantita) AS q FROM stock_moves";
        assert_eq!(select(&pool, q, &[]).await.unwrap()[0]["q"], 15.0);
        // Una riga sbagliata annulla tutto: niente fattura senza carichi.
        let bad = ["IT1|8|2026-12-01", "8", "2026-12-01", "", r#"[{"item_id":1,"quantita":1,"carica":1},{"item_id":99,"quantita":1,"carica":1}]"#].map(Value::from);
        assert!(execute(&pool, add, &bad).await.is_err());
        assert_eq!(select(&pool, q, &[]).await.unwrap()[0]["q"], 15.0);
        execute(&pool, "DELETE FROM fatture_acquisto WHERE numero = '7'", &[]).await.unwrap();
        assert_eq!(select(&pool, q, &[]).await.unwrap()[0]["q"], 5.0);
    }

    #[tokio::test]
    async fn roundtrip() {
        let dir = std::env::temp_dir().join(format!("gb-test-{}", rand::random::<u32>()));
        let pool = open(&dir.join(DB_FILE)).await.unwrap();
        let r = execute(&pool, "INSERT INTO items (codice, descrizione, prezzo) VALUES (?, ?, ?)", &[
            Value::from("A"), Value::from("Art"), Value::from(1.5),
        ])
        .await
        .unwrap();
        assert_eq!(r.last_insert_id, 1);
        let rows = select(&pool, "SELECT codice, prezzo, fornitore_id, (SELECT COUNT(*) FROM items) AS n FROM items", &[]).await.unwrap();
        assert_eq!(rows[0]["codice"], "A");
        assert_eq!(rows[0]["prezzo"], 1.5);
        assert_eq!(rows[0]["fornitore_id"], Value::Null);
        assert_eq!(rows[0]["n"], 1);
        let v = select(&pool, "PRAGMA user_version", &[]).await.unwrap();
        assert_eq!(v[0]["user_version"], MIGRATIONS.len());
    }
}
