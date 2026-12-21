use argon2::password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString};
use argon2::Argon2;
use serde::{Deserialize, Serialize};
use sqlx::{Row, SqlitePool};

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct User {
    pub id: i64,
    pub username: String,
    pub nome: String,
    pub ruolo: String,
    #[serde(default = "yes")]
    pub attivo: bool,
    #[serde(default)]
    pub ultimo_accesso: String,
}

fn yes() -> bool {
    true
}

impl User {
    pub fn is_admin(&self) -> bool {
        self.ruolo == "amministratore"
    }
}

/// Dati per creare o modificare un utente. La password è facoltativa in modifica.
#[derive(Deserialize, Debug)]
pub struct UserInput {
    pub id: Option<i64>,
    pub username: String,
    pub nome: String,
    pub ruolo: String,
    pub attivo: bool,
    pub password: Option<String>,
}

pub fn hash_password(pw: &str) -> Result<String, String> {
    let bytes: [u8; 16] = rand::random();
    let salt = SaltString::encode_b64(&bytes).map_err(|e| e.to_string())?;
    Argon2::default()
        .hash_password(pw.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|e| e.to_string())
}

pub fn verify_password(pw: &str, hash: &str) -> bool {
    PasswordHash::new(hash)
        .map(|h| Argon2::default().verify_password(pw.as_bytes(), &h).is_ok())
        .unwrap_or(false)
}

fn check_password_strength(pw: &str) -> Result<(), String> {
    if pw.chars().count() < 8 {
        return Err(crate::i18n::tr("La password deve avere almeno 8 caratteri.", "The password must be at least 8 characters long."));
    }
    Ok(())
}

fn row_to_user(r: &sqlx::sqlite::SqliteRow) -> User {
    User {
        id: r.get("id"),
        username: r.get("username"),
        nome: r.get("nome"),
        ruolo: r.get("ruolo"),
        attivo: r.get::<i64, _>("attivo") != 0,
        ultimo_accesso: r.get("ultimo_accesso"),
    }
}

pub async fn count_users(pool: &SqlitePool) -> Result<i64, String> {
    sqlx::query_scalar("SELECT COUNT(*) FROM utenti").fetch_one(pool).await.map_err(|e| e.to_string())
}

pub async fn login(pool: &SqlitePool, username: &str, password: &str) -> Result<User, String> {
    let row = sqlx::query("SELECT * FROM utenti WHERE username = ?")
        .bind(username.trim())
        .fetch_optional(pool)
        .await
        .map_err(|e| e.to_string())?;
    let invalid = || crate::i18n::tr("Nome utente o password non corretti.", "Wrong username or password.");
    let Some(row) = row else {
        // Stesso tempo di risposta anche se l'utente non esiste.
        let _ = hash_password(password);
        return Err(invalid());
    };
    let hash: String = row.get("password_hash");
    if !verify_password(password, &hash) {
        tokio::time::sleep(std::time::Duration::from_millis(600)).await;
        return Err(invalid());
    }
    let user = row_to_user(&row);
    if !user.attivo {
        return Err(crate::i18n::tr("Questo utente è disattivato.", "This user is disabled."));
    }
    let _ = sqlx::query("UPDATE utenti SET ultimo_accesso = datetime('now','localtime') WHERE id = ?")
        .bind(user.id)
        .execute(pool)
        .await;
    Ok(user)
}

pub async fn list_users(pool: &SqlitePool) -> Result<Vec<User>, String> {
    let rows = sqlx::query("SELECT * FROM utenti ORDER BY username")
        .fetch_all(pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok(rows.iter().map(row_to_user).collect())
}

pub async fn get_user(pool: &SqlitePool, id: i64) -> Result<Option<User>, String> {
    let row = sqlx::query("SELECT * FROM utenti WHERE id = ?").bind(id).fetch_optional(pool).await.map_err(|e| e.to_string())?;
    Ok(row.as_ref().map(row_to_user))
}

async fn active_admins_except(pool: &SqlitePool, id: i64) -> Result<i64, String> {
    sqlx::query_scalar("SELECT COUNT(*) FROM utenti WHERE ruolo = 'amministratore' AND attivo = 1 AND id <> ?")
        .bind(id)
        .fetch_one(pool)
        .await
        .map_err(|e| e.to_string())
}

pub async fn save_user(pool: &SqlitePool, u: UserInput) -> Result<i64, String> {
    let username = u.username.trim().to_string();
    if username.len() < 3 || username.contains(char::is_whitespace) {
        return Err(crate::i18n::tr("Il nome utente deve avere almeno 3 caratteri e nessuno spazio.", "The username must be at least 3 characters with no spaces."));
    }
    if u.ruolo != "amministratore" && u.ruolo != "operatore" {
        return Err(crate::i18n::tr("Ruolo non valido.", "Invalid role."));
    }
    let map_unique = |e: sqlx::Error| {
        let m = e.to_string();
        if m.contains("UNIQUE") { crate::i18n::tr("Esiste già un utente con questo nome.", "A user with this name already exists.") } else { m }
    };
    match u.id {
        None => {
            let pw = u.password.as_deref().unwrap_or("");
            check_password_strength(pw)?;
            let r = sqlx::query("INSERT INTO utenti (username, nome, password_hash, ruolo, attivo) VALUES (?, ?, ?, ?, ?)")
                .bind(&username)
                .bind(u.nome.trim())
                .bind(hash_password(pw)?)
                .bind(&u.ruolo)
                .bind(u.attivo as i64)
                .execute(pool)
                .await
                .map_err(map_unique)?;
            Ok(r.last_insert_rowid())
        }
        Some(id) => {
            if (u.ruolo != "amministratore" || !u.attivo) && active_admins_except(pool, id).await? == 0 {
                let current = get_user(pool, id).await?;
                if current.is_some_and(|c| c.is_admin() && c.attivo) {
                    return Err(crate::i18n::tr("Deve restare almeno un amministratore attivo.", "At least one active administrator must remain."));
                }
            }
            sqlx::query("UPDATE utenti SET username = ?, nome = ?, ruolo = ?, attivo = ? WHERE id = ?")
                .bind(&username)
                .bind(u.nome.trim())
                .bind(&u.ruolo)
                .bind(u.attivo as i64)
                .bind(id)
                .execute(pool)
                .await
                .map_err(map_unique)?;
            if let Some(pw) = u.password.as_deref().filter(|p| !p.is_empty()) {
                set_password(pool, id, pw).await?;
            }
            Ok(id)
        }
    }
}

pub async fn set_password(pool: &SqlitePool, id: i64, pw: &str) -> Result<(), String> {
    check_password_strength(pw)?;
    sqlx::query("UPDATE utenti SET password_hash = ? WHERE id = ?")
        .bind(hash_password(pw)?)
        .bind(id)
        .execute(pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

pub async fn change_own_password(pool: &SqlitePool, id: i64, old: &str, new: &str) -> Result<(), String> {
    let hash: String = sqlx::query_scalar("SELECT password_hash FROM utenti WHERE id = ?")
        .bind(id)
        .fetch_one(pool)
        .await
        .map_err(|e| e.to_string())?;
    if !verify_password(old, &hash) {
        return Err(crate::i18n::tr("La password attuale non è corretta.", "The current password is wrong."));
    }
    set_password(pool, id, new).await
}

pub async fn delete_user(pool: &SqlitePool, id: i64, current: &User) -> Result<(), String> {
    if id == current.id {
        return Err(crate::i18n::tr("Non puoi eliminare l'utente con cui sei collegato.", "You cannot delete the user you are logged in with."));
    }
    if active_admins_except(pool, id).await? == 0 {
        return Err(crate::i18n::tr("Deve restare almeno un amministratore attivo.", "At least one active administrator must remain."));
    }
    sqlx::query("DELETE FROM utenti WHERE id = ?").bind(id).execute(pool).await.map_err(|e| e.to_string())?;
    Ok(())
}

pub fn new_token() -> String {
    let bytes: [u8; 32] = rand::random();
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hashing() {
        let h = hash_password("segreta123").unwrap();
        assert!(verify_password("segreta123", &h));
        assert!(!verify_password("sbagliata", &h));
        assert_eq!(new_token().len(), 64);
    }

    #[tokio::test]
    async fn users_flow() {
        let dir = std::env::temp_dir().join(format!("gb-auth-{}", rand::random::<u32>()));
        let pool = crate::db::open(&dir.join("t.db")).await.unwrap();
        let input = |id, user: &str, ruolo: &str, pw: Option<&str>| UserInput {
            id, username: user.into(), nome: "".into(), ruolo: ruolo.into(), attivo: true, password: pw.map(Into::into),
        };
        assert!(save_user(&pool, input(None, "admin", "amministratore", Some("corta"))).await.is_err());
        let admin = save_user(&pool, input(None, "admin", "amministratore", Some("password1"))).await.unwrap();
        let op = save_user(&pool, input(None, "mario", "operatore", Some("password2"))).await.unwrap();
        assert!(save_user(&pool, input(None, "Mario", "operatore", Some("password2"))).await.is_err());
        let u = login(&pool, "admin", "password1").await.unwrap();
        assert!(u.is_admin());
        assert!(login(&pool, "admin", "nope").await.is_err());
        // non si può togliere l'ultimo amministratore
        assert!(save_user(&pool, input(Some(admin), "admin", "operatore", None)).await.is_err());
        assert!(delete_user(&pool, admin, &login(&pool, "mario", "password2").await.unwrap()).await.is_err());
        delete_user(&pool, op, &u).await.unwrap();
        change_own_password(&pool, admin, "password1", "nuovapass").await.unwrap();
        assert!(login(&pool, "admin", "nuovapass").await.is_ok());
    }
}
