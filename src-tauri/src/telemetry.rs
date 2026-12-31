//! Statistiche interne di wolmuti.
//! - Evento di installazione/aggiornamento: inviato una volta per ogni nuova installazione o versione,
//!   come indicato nella licenza accettata al primo avvio. È anonimo: nessun codice identificativo,
//!   solo versione, sistema operativo, architettura e lingua. Si può disattivare dalle Impostazioni.
//! - Ping giornaliero di utilizzo: solo con consenso esplicito (opt-in), con id casuale dell'installazione.
//! Nessun dato aziendale esce mai dal computer.

use crate::config::{AppConfig, Mode};
use serde_json::json;
use std::time::Duration;

pub const APP_ID: &str = "gestionale-base";

/// Servizio del sito wolmuti (WordPress, API REST "wolmuti/v1") che riceve statistiche e segnalazioni
/// e informa sugli aggiornamenti. Si può cambiare in compilazione con la variabile d'ambiente WOLMUTI_API.
pub const API: &str = match option_env!("WOLMUTI_API") {
    Some(u) => u,
    None => "https://wolmuti.com/wp-json/wolmuti/v1",
};

pub fn endpoint(path: &str) -> String {
    format!("{}{path}", API.trim_end_matches('/'))
}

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

pub fn client() -> Option<reqwest::Client> {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(20))
        .user_agent(concat!("GestionaleBase/", env!("CARGO_PKG_VERSION")))
        .build()
        .ok()
}

/// Dati dell'evento di installazione: nessun identificativo.
pub fn install_payload(evento: &str, previous: &str) -> serde_json::Value {
    json!({
        "app": APP_ID,
        "evento": evento,
        "versione": env!("CARGO_PKG_VERSION"),
        "versione_precedente": previous,
        "os": os_name(),
        "arch": std::env::consts::ARCH,
        "lingua": crate::i18n::current(),
        "paese": crate::i18n::system_region(),
    })
}

/// Invia l'evento "installazione" o "aggiornamento"; true se ricevuto.
pub async fn install_event(evento: &str, previous: &str) -> bool {
    let Some(c) = client() else { return false };
    matches!(c.post(endpoint("/installazione")).json(&install_payload(evento, previous)).send().await, Ok(r) if r.status().is_success())
}

pub fn payload(cfg: &AppConfig) -> serde_json::Value {
    json!({
        "app": APP_ID,
        "id": cfg.install_id,
        "versione": env!("CARGO_PKG_VERSION"),
        "os": os_name(),
        "arch": std::env::consts::ARCH,
        "paese": crate::i18n::system_region(),
        "modalita": match cfg.mode { Some(Mode::Locale) => "locale", Some(Mode::Server) => "server", Some(Mode::Client) => "client", None => "" },
    })
}

/// Invia il ping; restituisce true se il server l'ha ricevuto. Gli errori sono ignorati.
pub async fn ping(cfg: &AppConfig) -> bool {
    if cfg.telemetry != Some(true) || cfg.install_id.is_empty() {
        return false;
    }
    let Some(c) = client() else { return false };
    matches!(c.post(endpoint("/ping")).json(&payload(cfg)).send().await, Ok(r) if r.status().is_success())
}

/// Chiede al server di cancellare i dati di questa installazione.
pub async fn forget(install_id: &str) {
    if install_id.is_empty() {
        return;
    }
    if let Some(c) = client() {
        let _ = c.delete(endpoint("/ping")).query(&[("id", install_id)]).send().await;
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
    /// Prova reale: WOLMUTI_API=http://127.0.0.1:8080/wp-json/wolmuti/v1 cargo test live_ping -- --ignored
    #[test]
    #[ignore]
    fn live_ping() {
        let cfg = AppConfig { telemetry: Some(true), install_id: new_install_id(), mode: Some(Mode::Locale), ..Default::default() };
        let rt = tokio::runtime::Builder::new_current_thread().enable_all().build().unwrap();
        assert!(rt.block_on(ping(&cfg)));
        rt.block_on(forget(&cfg.install_id));
    }
    #[test]
    fn install_payload_is_anonymous() {
        let p = install_payload("installazione", "");
        let mut keys: Vec<_> = p.as_object().unwrap().keys().cloned().collect();
        keys.sort();
        assert_eq!(keys, ["app", "arch", "evento", "lingua", "os", "paese", "versione", "versione_precedente"]);
    }
    #[test]
    fn payload_has_no_extra_fields() {
        let cfg = AppConfig { telemetry: Some(true), install_id: "x".into(), ..Default::default() };
        let p = payload(&cfg);
        let mut keys: Vec<_> = p.as_object().unwrap().keys().cloned().collect();
        keys.sort();
        assert_eq!(keys, ["app", "arch", "id", "modalita", "os", "paese", "versione"]);
    }
}
