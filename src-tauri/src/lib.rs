mod auth;
mod config;
mod db;
mod i18n;
mod server;
mod support;
mod telemetry;

use auth::{User, UserInput};
use base64::Engine;
use config::{normalize_url, AppConfig, Mode};
use serde::Serialize;
use serde_json::{json, Value};
use sqlx::SqlitePool;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::{AppHandle, Manager, State, WebviewWindow};
use tokio::sync::Mutex;

const MAX_AUTO_BACKUPS: usize = 15;
/// Versione del testo di licenza/condizioni beta: se cambia, va accettato di nuovo.
const EULA_VERSION: u32 = 1;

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

/// Cartella predefinita dei dati: su Windows C:\\ProgramData\\Gestionale Base (comune a tutti gli utenti, fuori dalla cartella utente),
/// sugli altri sistemi la cartella di configurazione dell'app.
fn default_data_dir(app: &AppHandle) -> CmdResult<PathBuf> {
    if cfg!(windows) {
        let base = std::env::var_os("PROGRAMDATA").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("C:\\ProgramData"));
        return Ok(base.join("Gestionale Base"));
    }
    config_dir(app)
}

/// Cartella del database e dei backup per questa configurazione.
fn data_dir(app: &AppHandle, cfg: &AppConfig) -> CmdResult<PathBuf> {
    if cfg.data_dir.trim().is_empty() {
        default_data_dir(app)
    } else {
        Ok(PathBuf::from(cfg.data_dir.trim()))
    }
}

fn db_path(app: &AppHandle, cfg: &AppConfig) -> CmdResult<PathBuf> {
    Ok(data_dir(app, cfg)?.join(db::DB_FILE))
}

/// Crea la cartella e controlla che si possa scrivere.
fn ensure_writable(dir: &Path) -> CmdResult<()> {
    let err = |e: std::io::Error| crate::i18n::tr(&format!("Non posso usare la cartella {}: {e}", dir.display()), &format!("Cannot use the folder {}: {e}", dir.display()));
    fs::create_dir_all(dir).map_err(err)?;
    let probe = dir.join(".prova-scrittura");
    fs::write(&probe, b"ok").map_err(err)?;
    let _ = fs::remove_file(probe);
    Ok(())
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
        .map_err(|_| crate::i18n::tr(&format!("Server non raggiungibile ({url}). Controlla che il PC server sia acceso e collegato alla rete."), &format!("Server unreachable ({url}). Check that the server PC is on and connected to the network.")))?;
    let status = res.status();
    let v: Value = res.json().await.unwrap_or(Value::Null);
    if status.is_success() {
        Ok(v)
    } else {
        Err(v.get("error").and_then(|e| e.as_str()).unwrap_or(&crate::i18n::tr("Errore del server", "Server error")).to_string())
    }
}

async fn open_backend(app: &AppHandle, cfg: &AppConfig) -> CmdResult<(Backend, Option<String>)> {
    match cfg.mode {
        None => Ok((Backend::None, None)),
        Some(Mode::Client) => Ok((Backend::Remote { url: cfg.server_url.clone(), token: None, client: http_client() }, None)),
        Some(ref m) => {
            let dir = data_dir(app, cfg)?;
            ensure_writable(&dir)?;
            let pool = db::open(&dir.join(db::DB_FILE)).await?;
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
    u.clone().ok_or_else(|| crate::i18n::tr("Accesso richiesto.", "Login required."))
}

fn require_admin(u: &Option<User>) -> CmdResult<User> {
    let u = require_user(u)?;
    if !u.is_admin() {
        return Err(crate::i18n::tr("Operazione riservata agli amministratori.", "Administrators only."));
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
    eula_accepted: bool,
    install_stats: bool,
    os: &'static str,
    support_email: &'static str,
    log_path: String,
    data_dir: String,
    default_data_dir: String,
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
async fn app_status(app: AppHandle, state: State<'_, AppState>) -> CmdResult<AppStatus> {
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
        eula_accepted: cfg.eula_version >= EULA_VERSION,
        install_stats: cfg.install_stats,
        os: telemetry::os_name(),
        support_email: support::SUPPORT_EMAIL,
        log_path: support::log_path().map(|p| p.to_string_lossy().into_owned()).unwrap_or_default(),
        data_dir: if cfg.mode == Some(Mode::Client) { String::new() } else { data_dir(&app, &cfg)?.to_string_lossy().into_owned() },
        default_data_dir: default_data_dir(&app)?.to_string_lossy().into_owned(),
    })
}

#[tauri::command]
async fn test_server(url: String) -> CmdResult<String> {
    let url = normalize_url(&url);
    let v = remote_call(&http_client(), &url, None, reqwest::Method::GET, "/api/ping", None).await?;
    if v.get("app").and_then(|a| a.as_str()) != Some("gestionale-base") {
        return Err(crate::i18n::tr("All'indirizzo indicato non risponde un server Gestionale Base.", "No Basic Business Manager server answers at this address."));
    }
    Ok(url)
}

/// Imposta la modalità (locale, server, client). Il cambio di modalità richiede il riavvio.
#[tauri::command]
async fn configure(app: AppHandle, state: State<'_, AppState>, mode: Mode, server_url: String, port: u16, data_dir: Option<String>) -> CmdResult<()> {
    let first_time = state.config.lock().await.mode.is_none();
    if !first_time {
        require_admin(&*state.user.lock().await).or_else(|e| {
            // Un client che non riesce più a raggiungere il server deve poter cambiare indirizzo.
            if state.config.try_lock().map(|c| c.mode == Some(Mode::Client)).unwrap_or(false) { Ok(User { id: 0, username: String::new(), nome: String::new(), ruolo: String::new(), attivo: true, ultimo_accesso: String::new() }) } else { Err(e) }
        })?;
    }
    let server_url = if mode == Mode::Client { test_server(server_url).await? } else { String::new() };
    let mut cfg = state.config.lock().await.clone();
    cfg.mode = Some(mode.clone());
    cfg.server_url = server_url;
    cfg.port = if port == 0 { config::DEFAULT_PORT } else { port };
    if first_time {
        if let Some(d) = data_dir.map(|d| d.trim().to_string()).filter(|d| !d.is_empty()) {
            cfg.data_dir = d;
        }
    }
    if mode != Mode::Client {
        ensure_writable(&self::data_dir(&app, &cfg)?)?;
    }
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

/// Evento anonimo di installazione o aggiornamento (una volta per versione, dopo l'accettazione della licenza).
async fn install_event(app: AppHandle) {
    let state = app.state::<AppState>();
    let cfg = state.config.lock().await.clone();
    let current = env!("CARGO_PKG_VERSION");
    if cfg.eula_version < EULA_VERSION || cfg.last_version == current {
        return;
    }
    if cfg.install_stats {
        let evento = if cfg.last_version.is_empty() { "installazione" } else { "aggiornamento" };
        if !telemetry::install_event(evento, &cfg.last_version).await {
            return; // nuovo tentativo al prossimo avvio
        }
    }
    let mut c = state.config.lock().await;
    c.last_version = current.to_string();
    if let Ok(dir) = config_dir(&app) {
        let _ = c.save(&dir);
    }
}

/// Accettazione della licenza e delle condizioni della beta (al primo avvio, da chiunque).
#[tauri::command]
async fn accept_eula(app: AppHandle, state: State<'_, AppState>, telemetry_daily: bool) -> CmdResult<()> {
    {
        let mut c = state.config.lock().await;
        c.eula_version = EULA_VERSION;
        if c.telemetry.is_none() {
            c.telemetry = Some(telemetry_daily);
            if telemetry_daily && c.install_id.is_empty() {
                c.install_id = telemetry::new_install_id();
            }
        }
        c.save(&config_dir(&app)?)?;
    }
    support::log("INFO", "Licenza e condizioni beta accettate");
    tauri::async_runtime::spawn(install_event(app.clone()));
    tauri::async_runtime::spawn(daily_ping(app.clone()));
    Ok(())
}

/// Attiva o disattiva l'evento anonimo di installazione/aggiornamento (solo amministratori).
#[tauri::command]
async fn set_install_stats(app: AppHandle, state: State<'_, AppState>, enabled: bool) -> CmdResult<()> {
    require_admin(&*state.user.lock().await)?;
    let mut c = state.config.lock().await;
    c.install_stats = enabled;
    c.save(&config_dir(&app)?)
}

// ---------- Lingua, log, assistenza, aggiornamenti ----------

/// Titolo della finestra nella lingua attiva ("Basic Business Manager" è il nome inglese di Gestionale Base).
fn set_window_title(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.set_title(&i18n::tr("Gestionale Base BETA · by wolmuti", "Basic Business Manager BETA · by wolmuti"));
    }
}

#[tauri::command]
async fn set_language(app: AppHandle, state: State<'_, AppState>, lang: String) -> CmdResult<()> {
    let lang = if lang == "it" || lang == "en" { lang } else { String::new() };
    i18n::set(if lang.is_empty() { i18n::system_lang() } else { &lang });
    set_window_title(&app);
    let mut c = state.config.lock().await;
    if c.lang != lang {
        c.lang = lang;
        c.save(&config_dir(&app)?)?;
    }
    Ok(())
}

#[tauri::command]
fn log_write(level: String, message: String) {
    let level = match level.as_str() {
        "error" => "ERROR",
        "warn" => "WARN",
        _ => "INFO",
    };
    support::log(level, &message);
}

#[tauri::command]
fn log_read() -> String {
    support::log_path().map(|p| support::read_tail(&p, support::LOG_TAIL_BYTES)).unwrap_or_default()
}

#[tauri::command]
fn log_dir() -> CmdResult<String> {
    let p = support::log_path().ok_or("log")?;
    Ok(p.parent().map(|d| d.to_string_lossy().into_owned()).unwrap_or_default())
}

fn mode_name(m: &Option<Mode>) -> &'static str {
    match m {
        Some(Mode::Locale) => "locale",
        Some(Mode::Server) => "server",
        Some(Mode::Client) => "client",
        None => "-",
    }
}

#[tauri::command]
async fn feedback_send(state: State<'_, AppState>, feedback: support::Feedback) -> CmdResult<()> {
    let mode = mode_name(&state.config.lock().await.mode);
    support::send(&feedback, mode).await.map_err(|e| {
        support::log("WARN", &format!("Invio segnalazione non riuscito: {e}"));
        i18n::tr(
            "Invio non riuscito (sei collegato a Internet?). Puoi inviarla con il tuo programma di posta.",
            "Sending failed (are you online?). You can send it with your email program instead.",
        )
    })
}

/// Testo della segnalazione, per l'email o per salvarla su file.
#[tauri::command]
async fn feedback_report(state: State<'_, AppState>, feedback: support::Feedback) -> CmdResult<support::Report> {
    let mode = mode_name(&state.config.lock().await.mode);
    Ok(support::build_report(&feedback, mode))
}

#[tauri::command]
async fn check_update() -> Option<support::UpdateInfo> {
    support::latest_version().await
}

// ---------- Accesso ----------

#[tauri::command]
async fn create_first_admin(state: State<'_, AppState>, username: String, nome: String, password: String) -> CmdResult<User> {
    let backend = state.backend.lock().await;
    let Backend::Local(pool) = &*backend else { return Err(crate::i18n::tr("Non disponibile in modalità client.", "Not available in client mode.")) };
    if auth::count_users(pool).await? > 0 {
        return Err(crate::i18n::tr("Esiste già un amministratore.", "An administrator already exists."));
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
        Backend::None => return Err(crate::i18n::tr("Configurazione non completata.", "Setup not completed.")),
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
            Backend::None => return Err(crate::i18n::tr("Configurazione non completata.", "Setup not completed.")),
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
        Backend::None => Err(crate::i18n::tr("Configurazione non completata.", "Setup not completed.")),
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
    fs::write(&path, contents).map_err(|e| crate::i18n::tr(&format!("Impossibile scrivere {path}: {e}"), &format!("Cannot write {path}: {e}")))
}

#[tauri::command]
fn read_file_base64(path: String) -> CmdResult<String> {
    let bytes = fs::read(&path).map_err(|e| crate::i18n::tr(&format!("Impossibile leggere {path}: {e}"), &format!("Cannot read {path}: {e}")))?;
    if bytes.len() > 2 * 1024 * 1024 {
        return Err(crate::i18n::tr("Il file è troppo grande (massimo 2 MB).", "The file is too large (max 2 MB)."));
    }
    Ok(base64::engine::general_purpose::STANDARD.encode(bytes))
}

#[tauri::command]
fn print_window(window: WebviewWindow) -> CmdResult<()> {
    window.print().map_err(|e| e.to_string())
}

fn backup_folder(app: &AppHandle, cfg: &AppConfig) -> CmdResult<PathBuf> {
    let dir = data_dir(app, cfg)?.join("backup");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

async fn local_pool(state: &State<'_, AppState>) -> CmdResult<SqlitePool> {
    match &*state.backend.lock().await {
        Backend::Local(p) => Ok(p.clone()),
        _ => Err(crate::i18n::tr("Il backup si fa sul PC server.", "Backups are made on the server PC.")),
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
    let dir = backup_folder(&app, &*state.config.lock().await)?;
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

/// Data di oggi AAAA-MM-GG.
pub(crate) fn today_iso() -> String {
    let t = chrono_like_today();
    format!("{}-{}-{}", &t[0..4], &t[4..6], &t[6..8])
}

/// Data di oggi AAAAMMGG calcolata senza dipendenze in più.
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
async fn backup_dir(app: AppHandle, state: State<'_, AppState>) -> CmdResult<String> {
    Ok(backup_folder(&app, &*state.config.lock().await)?.to_string_lossy().into_owned())
}

/// Sposta database e backup in un'altra cartella (solo amministratori, PC locale o server), poi riavvia.
/// I file nella cartella vecchia restano dove sono, come copia di sicurezza.
#[tauri::command]
async fn move_data(app: AppHandle, state: State<'_, AppState>, target: String) -> CmdResult<()> {
    require_admin(&*state.user.lock().await)?;
    let pool = local_pool(&state).await?;
    let mut cfg = state.config.lock().await.clone();
    let old = data_dir(&app, &cfg)?;
    let new = PathBuf::from(target.trim());
    if target.trim().is_empty() || new == old {
        return Ok(());
    }
    ensure_writable(&new)?;
    let new_db = new.join(db::DB_FILE);
    if new_db.exists() {
        return Err(crate::i18n::tr("Nella cartella scelta c'è già un archivio del gestionale: scegli una cartella vuota.", "The selected folder already contains a program archive: choose an empty folder."));
    }
    vacuum_into(&pool, &new_db.to_string_lossy()).await?;
    let old_backup = old.join("backup");
    if let Ok(entries) = fs::read_dir(&old_backup) {
        let dest = new.join("backup");
        fs::create_dir_all(&dest).map_err(|e| e.to_string())?;
        for e in entries.flatten() {
            let _ = fs::copy(e.path(), dest.join(e.file_name()));
        }
    }
    cfg.data_dir = new.to_string_lossy().into_owned();
    cfg.save(&config_dir(&app)?)?;
    pool.close().await;
    app.restart();
}

#[tauri::command]
async fn restore_db(app: AppHandle, state: State<'_, AppState>, source: String) -> CmdResult<()> {
    require_admin(&*state.user.lock().await)?;
    let bytes = fs::read(&source).map_err(|e| e.to_string())?;
    if !bytes.starts_with(b"SQLite format 3\0") {
        return Err(crate::i18n::tr("Il file scelto non è un backup valido.", "The selected file is not a valid backup."));
    }
    let pool = local_pool(&state).await?;
    pool.close().await;
    *state.backend.lock().await = Backend::None;
    let target = db_path(&app, &*state.config.lock().await)?;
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
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            let handle = app.handle().clone();
            if let Ok(dir) = handle.path().app_log_dir() {
                support::init_log(dir);
            }
            let cfg_dir = config_dir(&handle)?;
            let mut cfg = AppConfig::load(&cfg_dir);
            // Installazioni precedenti: il database era nella cartella dell'utente. Si continua a usarlo lì
            // (si può spostare da Impostazioni › Backup); le nuove installazioni usano la cartella predefinita.
            if cfg.data_dir.is_empty() && cfg.mode.is_some() && cfg.mode != Some(Mode::Client) && cfg_dir.join(db::DB_FILE).exists() && default_data_dir(&handle)? != cfg_dir {
                cfg.data_dir = cfg_dir.to_string_lossy().into_owned();
                let _ = cfg.save(&cfg_dir);
            }
            i18n::set(if cfg.lang.is_empty() { i18n::system_lang() } else { &cfg.lang });
            set_window_title(&handle);
            let (backend, server_error) = tauri::async_runtime::block_on(open_backend(&handle, &cfg))
                .unwrap_or_else(|e| (Backend::None, Some(e)));
            app.manage(AppState {
                config: Mutex::new(cfg),
                backend: Mutex::new(backend),
                user: Mutex::new(None),
                server_error: Mutex::new(server_error),
            });
            tauri::async_runtime::spawn(daily_ping(handle.clone()));
            tauri::async_runtime::spawn(install_event(handle.clone()));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            app_status,
            test_server,
            configure,
            set_telemetry,
            accept_eula,
            set_install_stats,
            set_language,
            log_write,
            log_read,
            log_dir,
            feedback_send,
            feedback_report,
            check_update,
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
            move_data,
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
