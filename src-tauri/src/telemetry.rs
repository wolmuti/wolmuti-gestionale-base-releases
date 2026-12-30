//! Statistiche anonime di utilizzo (solo con consenso esplicito dell'utente).
//! Invia al massimo un ping al giorno con: id casuale dell'installazione, versione,
//! sistema operativo, architettura e modalità d'uso. Nessun dato aziendale.

use crate::config::{AppConfig, Mode};
use serde_json::json;
use std::time::Duration;

pub const APP_ID: &str = "gestionale-base";

/// Indirizzo del servizio statistiche; si può cambiare in compilazione con TELEMETRY_URL.
pub const ENDPOINT: &str = match option_env!("TELEMETRY_URL") {
    Some(u) => u,
    None => "https://software-gratuiti.pages.dev/api/ping",
};

pub fn new_install_id() -> String {
    let b: [u8; 16] = rand::random();
    let h: String = b.iter().map(|x| format!("{x:02x}")).collect();
    format!("{}-{}-{}-{}-{}", &h[0..8], &h[8..12], &h[12..16], &h[16..20], &h[20..32])
}

pub fn os_name() -> &'static str {
    match std::env::consts::OS {
        "macos" => "macos",
        "windows" => "windows",
        _ => "linux",
    }
}

fn client() -> Option<reqwest::Client> {
    reqwest::Client::builder().timeout(Duration::from_secs(10)).build().ok()
}

pub fn payload(cfg: &AppConfig) -> serde_json::Value {
    json!({
        "app": APP_ID,
        "id": cfg.install_id,
        "versione": env!("CARGO_PKG_VERSION"),
        "os": os_name(),
        "arch": std::env::consts::ARCH,
        "modalita": match cfg.mode { Some(Mode::Locale) => "locale", Some(Mode::Server) => "server", Some(Mode::Client) => "client", None => "" },
    })
}

/// Invia il ping; restituisce true se il server l'ha ricevuto. Gli errori sono ignorati.
pub async fn ping(cfg: &AppConfig) -> bool {
    if cfg.telemetry != Some(true) || cfg.install_id.is_empty() {
        return false;
    }
    let Some(c) = client() else { return false };
    matches!(c.post(ENDPOINT).json(&payload(cfg)).send().await, Ok(r) if r.status().is_success())
}

/// Chiede al server di cancellare i dati di questa installazione.
pub async fn forget(install_id: &str) {
    if install_id.is_empty() {
        return;
    }
    if let Some(c) = client() {
        let _ = c.delete(ENDPOINT).query(&[("id", install_id)]).send().await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn id_format() {
        let id = new_install_id();
        assert_eq!(id.len(), 36);
        assert_ne!(id, new_install_id());
    }
    #[test]
    fn no_ping_without_consent() {
        let cfg = AppConfig { install_id: new_install_id(), ..Default::default() };
        let rt = tokio::runtime::Builder::new_current_thread().enable_all().build().unwrap();
        assert!(!rt.block_on(ping(&cfg)));
    }
    /// Prova reale: TELEMETRY_URL=http://127.0.0.1:8788/api/ping cargo test live_ping -- --ignored
    #[test]
    #[ignore]
    fn live_ping() {
        let cfg = AppConfig { telemetry: Some(true), install_id: new_install_id(), mode: Some(Mode::Locale), ..Default::default() };
        let rt = tokio::runtime::Builder::new_current_thread().enable_all().build().unwrap();
        assert!(rt.block_on(ping(&cfg)));
        rt.block_on(forget(&cfg.install_id));
    }
    #[test]
    fn payload_has_no_extra_fields() {
        let cfg = AppConfig { telemetry: Some(true), install_id: "x".into(), ..Default::default() };
        let p = payload(&cfg);
        let mut keys: Vec<_> = p.as_object().unwrap().keys().cloned().collect();
        keys.sort();
        assert_eq!(keys, ["app", "arch", "id", "modalita", "os", "versione"]);
    }
}
