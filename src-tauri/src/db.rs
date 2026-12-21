use base64::Engine;
use serde::Serialize;
use serde_json::{Map, Value};
use sqlx::sqlite::{SqliteArguments, SqliteConnectOptions, SqliteJournalMode, SqlitePool, SqlitePoolOptions, SqliteRow};
use sqlx::{Arguments, Column, Row, TypeInfo, ValueRef};
use std::path::Path;
use std::str::FromStr;
use std::time::Duration;

pub const DB_FILE: &str = "gestionale.db";

const MIGRATIONS: &[&str] = &[
    include_str!("../migrations/001_init.sql"),
    include_str!("../migrations/002_utenti.sql"),
    include_str!("../migrations/003_stati.sql"),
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
        .map_err(|e| crate::i18n::tr(&format!("Impossibile aprire il database: {e}"), &format!("Cannot open the database: {e}")))?;
    migrate(&pool).await?;
    Ok(pool)
}

pub async fn migrate(pool: &SqlitePool) -> Result<(), String> {
    let version: i64 = sqlx::query_scalar("PRAGMA user_version")
        .fetch_one(pool)
        .await
        .map_err(|e| e.to_string())?;
    for (i, sql) in MIGRATIONS.iter().enumerate().skip(version as usize) {
        sqlx::raw_sql(sqlx::AssertSqlSafe(*sql))
            .execute(pool)
            .await
            .map_err(|e| format!("Migrazione {} fallita: {e}", i + 1))?;
        sqlx::raw_sql(sqlx::AssertSqlSafe(format!("PRAGMA user_version = {}", i + 1)))
            .execute(pool)
            .await
            .map_err(|e| e.to_string())?;
    }
    Ok(())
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
        .map_err(|e| e.to_string())?;
    Ok(rows.iter().map(row_to_json).collect())
}

pub async fn execute(pool: &SqlitePool, sql: &str, params: &[Value]) -> Result<ExecResult, String> {
    let r = sqlx::query_with(sqlx::AssertSqlSafe(sql.to_string()), bind_args(params)?)
        .execute(pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok(ExecResult { last_insert_id: r.last_insert_rowid(), rows_affected: r.rows_affected() })
}

/// Le query generiche non possono leggere o modificare la tabella utenti (si usano i comandi dedicati).
pub fn guard_sql(sql: &str) -> Result<(), String> {
    let lower = sql.to_lowercase();
    let forbidden = ["utenti", "attach", "detach", "load_extension", "sqlite_master", "sqlite_schema"];
    for w in forbidden {
        if lower
            .match_indices(w)
            .any(|(i, _)| {
                let before = lower[..i].chars().last().map_or(true, |c| !c.is_alphanumeric() && c != '_');
                let after = lower[i + w.len()..].chars().next().map_or(true, |c| !c.is_alphanumeric() && c != '_');
                before && after
            })
        {
            return Err(crate::i18n::tr("Operazione non consentita.", "Operation not allowed."));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn guard() {
        assert!(guard_sql("SELECT * FROM utenti").is_err());
        assert!(guard_sql("ATTACH DATABASE 'x' AS y").is_err());
        assert!(guard_sql("SELECT * FROM parties WHERE note LIKE ?").is_ok());
        assert!(guard_sql("SELECT ultimo_utenti_x FROM t").is_ok());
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
        assert_eq!(v[0]["user_version"], 3);
    }
}
