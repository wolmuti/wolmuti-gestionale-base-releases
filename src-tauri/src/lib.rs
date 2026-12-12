mod auth;
mod config;
mod db;
mod server;
mod telemetry;

use auth::{User, UserInput};
use base64::Engine;
use config::{normalize_url, AppConfig, Mode};
use serde::Serialize;
use serde_json::{json, Value};
use sqlx::SqlitePool;
use std::fs;
use std::path::PathBuf;
use std::time::Duration;
use tauri::{AppHandle, Manager, State, WebviewWindow};
use tokio::sync::Mutex;

const MAX_AUTO_BACKUPS: usize = 15;

/// Dove sono i dati: database su questo PC oppure server remoto.
enum Backend {
    None,
    Local(SqlitePool),
    Remote { url: String, token: Option<String>, client: reqwest::Client },
}

struct AppState {
    config: Mutex<AppConfig>,
    backend: Mutex<Backend>,
    user: Mutex<Option<User>>,
    server_error: Mutex<Option<String>>,
}

type CmdResult<T> = Result<T, String>;

fn config_dir(app: &AppHandle) -> CmdResult<PathBuf> {
    app.path().app_config_dir().map_err(|e| e.to_string())
}

fn db_path(app: &AppHandle) -> CmdResult<PathBuf> {
    Ok(config_dir(app)?.join(db::DB_FILE))
}

fn http_client() -> reqwest::Client {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(30))
        .no_proxy()
        .build()
        .expect("client http")
}

async fn remote_call(client: &reqwest::Client, url: &str, token: Option<&str>, method: reqwest::Method, path: &str, body: Option<Value>) -> CmdResult<Value> {
    let mut req = client.request(method, format!("{url}{path}"));
    if let Some(t) = token {
        req = req.bearer_auth(t);
    }
    if let Some(b) = body {
        req = req.json(&b);
    }
    let res = req
        .send()
        .await
        .map_err(|_| format!("Server non raggiungibile ({url}). Controlla che il PC server sia acceso e collegato alla rete."))?;
    let status = res.status();
    let v: Value = res.json().await.unwrap_or(Value::Null);
    if status.is_success() {
        Ok(v)
    } else {
        Err(v.get("error").and_then(|e| e.as_str()).unwrap_or("Errore del server").to_string())
    }
}

async fn open_backend(app: &AppHandle, cfg: &AppConfig) -> CmdResult<(Backend, Option<String>)> {
    match cfg.mode {
        None => Ok((Backend::None, None)),
        Some(Mode::Client) => Ok((Backend::Remote { url: cfg.server_url.clone(), token: None, client: http_client() }, None)),
        Some(ref m) => {
            let pool = db::open(&db_path(app)?).await?;
            let mut server_error = None;
            if *m == Mode::Server {
                if let Err(e) = server::serve(pool.clone(), cfg.port).await {
                    server_error = Some(e);
                }
            }
            Ok((Backend::Local(pool), server_error))
        }
    }
}

fn require_user(u: &Option<User>) -> CmdResult<User> {
    u.clone().ok_or_else(|| "Accesso richiesto.".to_string())
}

fn require_admin(u: &Option<User>) -> CmdResult<User> {
    let u = require_user(u)?;
    if !u.is_admin() {
        return Err("Operazione riservata agli amministratori.".into());
    }
    Ok(u)
}

// ---------- Stato e configurazione ----------

#[derive(Serialize)]
struct AppStatus {
    mode: Option<Mode>,
    server_url: String,
    port: u16,
    needs_admin: bool,
    user: Option<User>,
    lan_addresses: Vec<String>,
    server_error: Option<String>,
    version: String,
    telemetry: Option<bool>,
}

fn lan_addresses() -> Vec<String> {
    local_ip_address::list_afinet_netifas()
        .map(|l| {
            l.into_iter()
                .filter_map(|(_, ip)| match ip {
                    std::net::IpAddr::V4(v4) if !v4.is_loopback() && !v4.is_link_local() => Some(v4.to_string()),
                    _ => None,
                })
                .collect()
        })
        .unwrap_or_default()
}

#[tauri::command]
async fn app_status(state: State<'_, AppState>) -> CmdResult<AppStatus> {
    let cfg = state.config.lock().await.clone();
    let needs_admin = match &*state.backend.lock().await {
        Backend::Local(pool) => auth::count_users(pool).await? == 0,
        _ => false,
    };
    Ok(AppStatus {
        mode: cfg.mode.clone(),
        server_url: cfg.server_url.clone(),
        port: cfg.port,
        needs_admin,
        user: state.user.lock().await.clone(),
        lan_addresses: if cfg.mode == Some(Mode::Server) { lan_addresses() } else { vec![] },
        server_error: state.server_error.lock().await.clone(),
        version: env!("CARGO_PKG_VERSION").into(),
        telemetry: cfg.telemetry,
    })
}

#[tauri::command]
async fn test_server(url: String) -> CmdResult<String> {
    let url = normalize_url(&url);
    let v = remote_call(&http_client(), &url, None, reqwest::Method::GET, "/api/ping", None).await?;
    if v.get("app").and_then(|a| a.as_str()) != Some("gestionale-base") {
        return Err("All'indirizzo indicato non risponde un server Gestionale Base.".into());
    }
    Ok(url)
}

/// Imposta la modalità (locale, server, client). Il cambio di modalità richiede il riavvio.
#[tauri::command]
async fn configure(app: AppHandle, state: State<'_, AppState>, mode: Mode, server_url: String, port: u16) -> CmdResult<()> {
    let first_time = state.config.lock().await.mode.is_none();
    if !first_time {
        require_admin(&*state.user.lock().await).or_else(|e| {
            // Un client che non riesce più a raggiungere il server deve poter cambiare indirizzo.
            if state.config.try_lock().map(|c| c.mode == Some(Mode::Client)).unwrap_or(false) { Ok(User { id: 0, username: String::new(), nome: String::new(), ruolo: String::new(), attivo: true, ultimo_accesso: String::new() }) } else { Err(e) }
        })?;
    }
    let server_url = if mode == Mode::Client { test_server(server_url).await? } else { String::new() };
    let mut cfg = state.config.lock().await.clone();
    cfg.mode = Some(mode);
    cfg.server_url = server_url;
    cfg.port = if port == 0 { config::DEFAULT_PORT } else { port };
    cfg.save(&config_dir(&app)?)?;
    if first_time {
        let (backend, server_error) = open_backend(&app, &cfg).await?;
        *state.backend.lock().await = backend;
        *state.server_error.lock().await = server_error;
        *state.config.lock().await = cfg;
        tauri::async_runtime::spawn(daily_ping(app.clone()));
    } else {
        app.restart();
    }
    Ok(())
}

// ---------- Statistiche anonime ----------

/// Invia il ping giornaliero se c'è il consenso e oggi non è ancora stato inviato.
async fn daily_ping(app: AppHandle) {
    let state = app.state::<AppState>();
    let cfg = state.config.lock().await.clone();
    let today = chrono_like_today();
    if cfg.telemetry != Some(true) || cfg.last_ping == today || cfg.mode.is_none() {
        return;
    }
    if telemetry::ping(&cfg).await {
        let mut c = state.config.lock().await;
        c.last_ping = today;
        if let Ok(dir) = config_dir(&app) {
            let _ = c.save(&dir);
        }
    }
}

/// Registra la scelta dell'utente sulle statistiche anonime. Al primo avvio la può dare chiunque,
/// poi solo un amministratore. Disattivando, si chiede al server di cancellare i dati.
#[tauri::command]
async fn set_telemetry(app: AppHandle, state: State<'_, AppState>, enabled: bool) -> CmdResult<()> {
    let first_time = state.config.lock().await.telemetry.is_none();
    if !first_time {
        require_admin(&*state.user.lock().await)?;
    }
    let old_id = {
        let mut c = state.config.lock().await;
        let old_id = c.install_id.clone();
        c.telemetry = Some(enabled);
        if enabled {
            if c.install_id.is_empty() {
                c.install_id = telemetry::new_install_id();
            }
        } else {
            c.install_id.clear();
            c.last_ping.clear();
        }
        c.save(&config_dir(&app)?)?;
        old_id
    };
    if enabled {
        tauri::async_runtime::spawn(daily_ping(app.clone()));
    } else {
        tauri::async_runtime::spawn(async move { telemetry::forget(&old_id).await });
    }
    Ok(())
}

// ---------- Accesso ----------

#[tauri::command]
async fn create_first_admin(state: State<'_, AppState>, username: String, nome: String, password: String) -> CmdResult<User> {
    let backend = state.backend.lock().await;
    let Backend::Local(pool) = &*backend else { return Err("Non disponibile in modalità client.".into()) };
    if auth::count_users(pool).await? > 0 {
        return Err("Esiste già un amministratore.".into());
    }
    let input = UserInput { id: None, username: username.clone(), nome, ruolo: "amministratore".into(), attivo: true, password: Some(password.clone()) };
    auth::save_user(pool, input).await?;
    let user = auth::login(pool, &username, &password).await?;
    *state.user.lock().await = Some(user.clone());
    Ok(user)
}

#[tauri::command]
async fn login(state: State<'_, AppState>, username: String, password: String) -> CmdResult<User> {
    let mut backend = state.backend.lock().await;
    let user = match &mut *backend {
        Backend::None => return Err("Configurazione non completata.".into()),
        Backend::Local(pool) => auth::login(pool, &username, &password).await?,
        Backend::Remote { url, token, client } => {
            let v = remote_call(client, url, None, reqwest::Method::POST, "/api/login", Some(json!({ "username": username, "password": password }))).await?;
            *token = v.get("token").and_then(|t| t.as_str()).map(String::from);
            serde_json::from_value(v["user"].clone()).map_err(|e| e.to_string())?
        }
    };
    *state.user.lock().await = Some(user.clone());
    Ok(user)
}

#[tauri::command]
async fn logout(state: State<'_, AppState>) -> CmdResult<()> {
    let mut backend = state.backend.lock().await;
    if let Backend::Remote { url, token, client } = &mut *backend {
        if let Some(t) = token.take() {
            let _ = remote_call(client, url, Some(&t), reqwest::Method::POST, "/api/logout", None).await;
        }
    }
    *state.user.lock().await = None;
    Ok(())
}

// ---------- Dati ----------

async fn with_backend<F, Fut, T>(state: &State<'_, AppState>, local: F, remote_path: &str, body: Value) -> CmdResult<T>
where
    F: FnOnce(SqlitePool) -> Fut,
    Fut: std::future::Future<Output = CmdResult<T>>,
    T: serde::de::DeserializeOwned,
{
    let (pool, remote) = {
        let backend = state.backend.lock().await;
        match &*backend {
            Backend::None => return Err("Configurazione non completata.".into()),
            Backend::Local(p) => (Some(p.clone()), None),
            Backend::Remote { url, token, client } => (None, Some((url.clone(), token.clone(), client.clone()))),
        }
    };
    if let Some(p) = pool {
        return local(p).await;
    }
    let (url, token, client) = remote.unwrap();
    let v = remote_call(&client, &url, token.as_deref(), reqwest::Method::POST, remote_path, Some(body)).await?;
    serde_json::from_value(v).map_err(|e| e.to_string())
}

#[tauri::command]
async fn db_select(state: State<'_, AppState>, sql: String, params: Vec<Value>) -> CmdResult<Vec<serde_json::Map<String, Value>>> {
    require_user(&*state.user.lock().await)?;
    db::guard_sql(&sql)?;
    let body = json!({ "sql": sql, "params": params });
    with_backend(&state, |p| async move { db::select(&p, &sql, &params).await }, "/api/select", body).await
}

#[tauri::command]
async fn db_execute(state: State<'_, AppState>, sql: String, params: Vec<Value>) -> CmdResult<Value> {
    require_user(&*state.user.lock().await)?;
    db::guard_sql(&sql)?;
    let body = json!({ "sql": sql, "params": params });
    with_backend(&state, |p| async move { db::execute(&p, &sql, &params).await.map(|r| json!(r)) }, "/api/execute", body).await
}

// ---------- Utenti ----------

async fn remote_or_local_users<T, F, Fut>(state: &State<'_, AppState>, method: reqwest::Method, path: String, body: Option<Value>, local: F) -> CmdResult<T>
where
    F: FnOnce(SqlitePool) -> Fut,
    Fut: std::future::Future<Output = CmdResult<T>>,
    T: serde::de::DeserializeOwned,
{
    let backend = state.backend.lock().await;
    match &*backend {
        Backend::None => Err("Configurazione non completata.".into()),
        Backend::Local(p) => {
            let p = p.clone();
            drop(backend);
            local(p).await
        }
        Backend::Remote { url, token, client } => {
            let (url, token, client) = (url.clone(), token.clone(), client.clone());
            drop(backend);
            let v = remote_call(&client, &url, token.as_deref(), method, &path, body).await?;
            serde_json::from_value(v).map_err(|e| e.to_string())
        }
    }
}

#[tauri::command]
async fn users_list(state: State<'_, AppState>) -> CmdResult<Vec<User>> {
    require_admin(&*state.user.lock().await)?;
    remote_or_local_users(&state, reqwest::Method::GET, "/api/users".into(), None, |p| async move { auth::list_users(&p).await }).await
}

#[tauri::command]
async fn user_save(state: State<'_, AppState>, user: Value) -> CmdResult<i64> {
    require_admin(&*state.user.lock().await)?;
    let input: UserInput = serde_json::from_value(user.clone()).map_err(|e| e.to_string())?;
    remote_or_local_users(&state, reqwest::Method::POST, "/api/users".into(), Some(user), |p| async move { auth::save_user(&p, input).await }).await
}

#[tauri::command]
async fn user_delete(state: State<'_, AppState>, id: i64) -> CmdResult<()> {
    let me = require_admin(&*state.user.lock().await)?;
    let _: Value = remote_or_local_users(&state, reqwest::Method::DELETE, format!("/api/users/{id}"), None, |p| async move {
        auth::delete_user(&p, id, &me).await.map(|_| json!({}))
    })
    .await?;
    Ok(())
}

#[tauri::command]
async fn change_password(state: State<'_, AppState>, old: String, new: String) -> CmdResult<()> {
    let me = require_user(&*state.user.lock().await)?;
    let body = json!({ "old": old, "new": new });
    let _: Value = remote_or_local_users(&state, reqwest::Method::POST, "/api/password".into(), Some(body), |p| async move {
        auth::change_own_password(&p, me.id, &old, &new).await.map(|_| json!({}))
    })
    .await?;
    Ok(())
}

// ---------- File, stampa, backup ----------

#[tauri::command]
fn write_text_file(path: String, contents: String) -> CmdResult<()> {
    fs::write(&path, contents).map_err(|e| format!("Impossibile scrivere {path}: {e}"))
}

#[tauri::command]
fn read_file_base64(path: String) -> CmdResult<String> {
    let bytes = fs::read(&path).map_err(|e| format!("Impossibile leggere {path}: {e}"))?;
    if bytes.len() > 2 * 1024 * 1024 {
        return Err("Il file è troppo grande (massimo 2 MB).".into());
    }
    Ok(base64::engine::general_purpose::STANDARD.encode(bytes))
}

#[tauri::command]
fn print_window(window: WebviewWindow) -> CmdResult<()> {
    window.print().map_err(|e| e.to_string())
}

fn backup_folder(app: &AppHandle) -> CmdResult<PathBuf> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("backup");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

async fn local_pool(state: &State<'_, AppState>) -> CmdResult<SqlitePool> {
    match &*state.backend.lock().await {
        Backend::Local(p) => Ok(p.clone()),
        _ => Err("Il backup si fa sul PC server.".into()),
    }
}

async fn vacuum_into(pool: &SqlitePool, path: &str) -> CmdResult<()> {
    let _ = fs::remove_file(path);
    db::execute(pool, "VACUUM INTO ?", &[Value::from(path)]).await.map(|_| ())
}

#[tauri::command]
async fn backup_to(state: State<'_, AppState>, path: String) -> CmdResult<()> {
    require_admin(&*state.user.lock().await)?;
    vacuum_into(&local_pool(&state).await?, &path).await
}

/// Backup automatico giornaliero (solo PC locale o server); conserva gli ultimi 15.
#[tauri::command]
async fn auto_backup(app: AppHandle, state: State<'_, AppState>) -> CmdResult<Option<String>> {
    let Ok(pool) = local_pool(&state).await else { return Ok(None) };
    let dir = backup_folder(&app)?;
    let today = chrono_like_today();
    let mut files: Vec<PathBuf> = fs::read_dir(&dir)
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.extension().is_some_and(|x| x == "db"))
        .collect();
    if files.iter().any(|f| f.file_name().is_some_and(|n| n.to_string_lossy().contains(&today))) {
        return Ok(None);
    }
    files.sort();
    while files.len() >= MAX_AUTO_BACKUPS {
        let _ = fs::remove_file(files.remove(0));
    }
    let target = dir.join(format!("gestionale-{today}.db")).to_string_lossy().into_owned();
    vacuum_into(&pool, &target).await?;
    Ok(Some(target))
}

/// Data di oggi AAAAMMGG calcolata da SQLite per evitare dipendenze in più.
fn chrono_like_today() -> String {
    let secs = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0) as i64;
    let days = secs / 86400;
    // Conversione giorni -> data civile (algoritmo di Howard Hinnant).
    let z = days + 719468;
    let era = z.div_euclid(146097);
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + if m <= 2 { 1 } else { 0 };
    format!("{y:04}{m:02}{d:02}")
}

#[tauri::command]
fn backup_dir(app: AppHandle) -> CmdResult<String> {
    Ok(backup_folder(&app)?.to_string_lossy().into_owned())
}

#[tauri::command]
async fn restore_db(app: AppHandle, state: State<'_, AppState>, source: String) -> CmdResult<()> {
    require_admin(&*state.user.lock().await)?;
    let bytes = fs::read(&source).map_err(|e| e.to_string())?;
    if !bytes.starts_with(b"SQLite format 3\0") {
        return Err("Il file scelto non è un backup valido.".into());
    }
    let pool = local_pool(&state).await?;
    pool.close().await;
    *state.backend.lock().await = Backend::None;
    let target = db_path(&app)?;
    if target.exists() {
        let _ = fs::copy(&target, target.with_extension("db.prima-del-ripristino"));
    }
    for ext in ["db-wal", "db-shm"] {
        let _ = fs::remove_file(target.with_extension(ext));
    }
    fs::write(&target, bytes).map_err(|e| e.to_string())?;
    app.restart();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let handle = app.handle().clone();
            let cfg = AppConfig::load(&config_dir(&handle)?);
            let (backend, server_error) = tauri::async_runtime::block_on(open_backend(&handle, &cfg))
                .unwrap_or_else(|e| (Backend::None, Some(e)));
            app.manage(AppState {
                config: Mutex::new(cfg),
                backend: Mutex::new(backend),
                user: Mutex::new(None),
                server_error: Mutex::new(server_error),
            });
            tauri::async_runtime::spawn(daily_ping(handle.clone()));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            app_status,
            test_server,
            configure,
            set_telemetry,
            create_first_admin,
            login,
            logout,
            db_select,
            db_execute,
            users_list,
            user_save,
            user_delete,
            change_password,
            write_text_file,
            read_file_base64,
            print_window,
            backup_to,
            auto_backup,
            backup_dir,
            restore_db
        ])
        .run(tauri::generate_context!())
        .expect("errore durante l'avvio dell'applicazione");
}

#[cfg(test)]
mod tests {
    #[test]
    fn today_format() {
        let t = super::chrono_like_today();
        assert_eq!(t.len(), 8);
        assert!(t.starts_with("20"));
    }
}
