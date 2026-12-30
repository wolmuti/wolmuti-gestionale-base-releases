//! Server HTTP per l'uso in rete locale: i client inviano le query e il server le esegue sul suo database.
use crate::auth::{self, User, UserInput};
use crate::db::{self, Access};
use crate::i18n::{tr, trf};
use crate::support;
use axum::extract::{ConnectInfo, DefaultBodyLimit, Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::routing::{delete, get, post};
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::SqlitePool;
use std::collections::HashMap;
use std::net::SocketAddr;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tokio::sync::Mutex;

const SESSION_IDLE: Duration = Duration::from_secs(12 * 3600);

pub struct ServerState {
    pool: SqlitePool,
    sessions: Mutex<HashMap<String, (i64, Instant)>>,
    limiter: auth::Limiter,
}

type ApiError = (StatusCode, Json<Value>);
type ApiResult<T> = Result<Json<T>, ApiError>;

fn err(code: StatusCode, msg: impl Into<String>) -> ApiError {
    (code, Json(json!({ "error": msg.into() })))
}
fn bad(msg: String) -> ApiError {
    err(StatusCode::BAD_REQUEST, msg)
}

fn bearer(headers: &HeaderMap) -> Option<&str> {
    headers.get("authorization")?.to_str().ok()?.strip_prefix("Bearer ")
}

/// Chiude le sessioni di un utente (password cambiata, utente modificato o eliminato), tranne quella di chi lo ha chiesto.
async fn close_sessions(st: &ServerState, user_id: i64, headers: &HeaderMap) {
    let keep = bearer(headers);
    st.sessions.lock().await.retain(|t, (id, _)| *id != user_id || Some(t.as_str()) == keep);
}

async fn current_user(st: &ServerState, headers: &HeaderMap) -> Result<User, ApiError> {
    let unauthorized = || err(StatusCode::UNAUTHORIZED, tr("sessione_scaduta"));
    let token = bearer(headers).ok_or_else(unauthorized)?;
    let mut sessions = st.sessions.lock().await;
    sessions.retain(|_, (_, t)| t.elapsed() < SESSION_IDLE);
    let (id, last) = sessions.get_mut(token).ok_or_else(unauthorized)?;
    *last = Instant::now();
    let id = *id;
    drop(sessions);
    // Ricarica l'utente: se è stato disattivato o ha cambiato ruolo vale subito.
    match auth::get_user(&st.pool, id).await.map_err(bad)? {
        Some(u) if u.attivo => Ok(u),
        _ => Err(unauthorized()),
    }
}

async fn require_admin(st: &ServerState, headers: &HeaderMap) -> Result<User, ApiError> {
    let u = current_user(st, headers).await?;
    if !u.is_admin() {
        return Err(err(StatusCode::FORBIDDEN, tr("solo_amministratori")));
    }
    Ok(u)
}

#[derive(Deserialize)]
struct LoginReq {
    username: String,
    password: String,
}

#[derive(Deserialize)]
struct QueryReq {
    sql: String,
    #[serde(default)]
    params: Vec<Value>,
}

#[derive(Deserialize)]
struct PasswordReq {
    old: String,
    new: String,
}

async fn ping() -> Json<Value> {
    Json(json!({ "app": "gestionale-base", "version": env!("CARGO_PKG_VERSION") }))
}

async fn login(State(st): State<Arc<ServerState>>, ConnectInfo(addr): ConnectInfo<SocketAddr>, Json(req): Json<LoginReq>) -> ApiResult<Value> {
    let ip = addr.ip().to_string();
    st.limiter.attempt(&ip, &req.username).map_err(|e| err(StatusCode::TOO_MANY_REQUESTS, e))?;
    let user = auth::login(&st.pool, &req.username, &req.password)
        .await
        .map_err(|e| err(StatusCode::UNAUTHORIZED, e))?;
    st.limiter.success(&ip, &req.username);
    let token = auth::new_token();
    st.sessions.lock().await.insert(token.clone(), (user.id, Instant::now()));
    Ok(Json(json!({ "token": token, "user": user })))
}

async fn logout(State(st): State<Arc<ServerState>>, headers: HeaderMap) -> Json<Value> {
    if let Some(t) = bearer(&headers) {
        st.sessions.lock().await.remove(t);
    }
    Json(json!({}))
}

async fn select(State(st): State<Arc<ServerState>>, headers: HeaderMap, Json(q): Json<QueryReq>) -> ApiResult<Value> {
    let u = current_user(&st, &headers).await?;
    db::guard_sql(&q.sql, Access::Read, u.is_admin()).map_err(|e| err(StatusCode::FORBIDDEN, e))?;
    let rows = db::select(&st.pool, &q.sql, &q.params).await.map_err(bad)?;
    Ok(Json(json!(rows)))
}

async fn execute(State(st): State<Arc<ServerState>>, headers: HeaderMap, Json(q): Json<QueryReq>) -> ApiResult<Value> {
    let u = current_user(&st, &headers).await?;
    db::guard_sql(&q.sql, Access::Write, u.is_admin()).map_err(|e| err(StatusCode::FORBIDDEN, e))?;
    let r = db::execute(&st.pool, &q.sql, &q.params).await.map_err(bad)?;
    Ok(Json(json!(r)))
}

async fn users_list(State(st): State<Arc<ServerState>>, headers: HeaderMap) -> ApiResult<Value> {
    require_admin(&st, &headers).await?;
    Ok(Json(json!(auth::list_users(&st.pool).await.map_err(bad)?)))
}

async fn users_save(State(st): State<Arc<ServerState>>, headers: HeaderMap, Json(u): Json<UserInput>) -> ApiResult<Value> {
    require_admin(&st, &headers).await?;
    let edited = u.id;
    let id = auth::save_user(&st.pool, u).await.map_err(bad)?;
    if edited.is_some() {
        close_sessions(&st, id, &headers).await;
    }
    Ok(Json(json!(id)))
}

async fn users_delete(State(st): State<Arc<ServerState>>, headers: HeaderMap, Path(id): Path<i64>) -> ApiResult<Value> {
    let me = require_admin(&st, &headers).await?;
    auth::delete_user(&st.pool, id, &me).await.map_err(bad)?;
    close_sessions(&st, id, &headers).await;
    Ok(Json(json!({})))
}

async fn password(State(st): State<Arc<ServerState>>, headers: HeaderMap, Json(p): Json<PasswordReq>) -> ApiResult<Value> {
    let me = current_user(&st, &headers).await?;
    let key = format!("password-{}", me.id);
    st.limiter.attempt(&key, "").map_err(|e| err(StatusCode::TOO_MANY_REQUESTS, e))?;
    auth::change_own_password(&st.pool, me.id, &p.old, &p.new).await.map_err(bad)?;
    st.limiter.success(&key, "");
    close_sessions(&st, me.id, &headers).await;
    Ok(Json(json!({})))
}

async fn me(State(st): State<Arc<ServerState>>, headers: HeaderMap) -> ApiResult<User> {
    Ok(Json(current_user(&st, &headers).await?))
}

pub fn router(pool: SqlitePool) -> Router {
    let st = Arc::new(ServerState { pool, sessions: Mutex::new(HashMap::new()), limiter: auth::Limiter::default() });
    Router::new()
        .route("/api/ping", get(ping))
        .route("/api/login", post(login))
        .route("/api/logout", post(logout))
        .route("/api/me", get(me))
        .route("/api/select", post(select))
        .route("/api/execute", post(execute))
        .route("/api/users", get(users_list).post(users_save))
        .route("/api/users/{id}", delete(users_delete))
        .route("/api/password", post(password))
        .layer(DefaultBodyLimit::max(16 * 1024 * 1024))
        .with_state(st)
}

/// Avvia il server su tutte le interfacce di rete alla porta indicata.
pub async fn serve(pool: SqlitePool, port: u16) -> Result<(), String> {
    let listener = tokio::net::TcpListener::bind(("0.0.0.0", port))
        .await
        .map_err(|e| {
            support::log("ERROR", &format!("Server sulla porta {port}: {e}"));
            trf("porta_non_disponibile", "porta", &port.to_string())
        })?;
    tokio::spawn(async move {
        if let Err(e) = axum::serve(listener, router(pool).into_make_service_with_connect_info::<SocketAddr>()).await {
            support::log("ERROR", &format!("Server interrotto: {e}"));
        }
    });
    Ok(())
}
