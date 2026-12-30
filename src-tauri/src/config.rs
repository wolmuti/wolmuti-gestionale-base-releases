use serde::{Deserialize, Serialize};
use std::{fs, path::Path};

pub const DEFAULT_PORT: u16 = 8765;

/// Modalità di funzionamento dell'installazione.
/// - `locale`: un solo PC, dati sul PC.
/// - `server`: dati su questo PC, condivisi in rete con i client.
/// - `client`: i dati sono su un altro PC (server).
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Mode {
    Locale,
    Server,
    Client,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct AppConfig {
    pub mode: Option<Mode>,
    #[serde(default)]
    pub server_url: String,
    #[serde(default = "default_port")]
    pub port: u16,
    /// Consenso alle statistiche anonime: None = non ancora chiesto.
    #[serde(default)]
    pub telemetry: Option<bool>,
    /// Identificativo casuale dell'installazione (solo se telemetry = Some(true)).
    #[serde(default)]
    pub install_id: String,
    /// Giorno (AAAAMMGG) dell'ultimo ping inviato.
    #[serde(default)]
    pub last_ping: String,
    /// Lingua scelta ("it", "en", "fr", "pt", "es"); vuota = lingua del sistema.
    #[serde(default)]
    pub lang: String,
    /// Versione della licenza accettata (0 = non ancora accettata).
    #[serde(default)]
    pub eula_version: u32,
    /// Ultima versione del programma per cui è stato inviato l'evento di installazione/aggiornamento.
    #[serde(default)]
    pub last_version: String,
    /// Evento di installazione anonimo (attivo salvo disattivazione dalle Impostazioni).
    #[serde(default = "yes")]
    pub install_stats: bool,
    /// Cartella del database e dei backup; vuota = cartella predefinita (su Windows C:\\ProgramData\\Gestionale Base).
    #[serde(default)]
    pub data_dir: String,
}

fn yes() -> bool {
    true
}

fn default_port() -> u16 {
    DEFAULT_PORT
}

impl Default for AppConfig {
    fn default() -> Self {
        Self { mode: None, server_url: String::new(), port: DEFAULT_PORT, telemetry: None, install_id: String::new(), last_ping: String::new(), lang: String::new(), eula_version: 0, last_version: String::new(), install_stats: true, data_dir: String::new() }
    }
}

impl AppConfig {
    pub fn load(dir: &Path) -> Self {
        let file = dir.join("config.json");
        let mut cfg: AppConfig = fs::read_to_string(&file)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default();
        // Installazioni precedenti (senza config) avevano già un database locale.
        if cfg.mode.is_none() && dir.join(crate::db::DB_FILE).exists() {
            cfg.mode = Some(Mode::Locale);
        }
        cfg
    }

    pub fn save(&self, dir: &Path) -> Result<(), String> {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        let s = serde_json::to_string_pretty(self).map_err(|e| e.to_string())?;
        fs::write(dir.join("config.json"), s).map_err(|e| e.to_string())
    }
}

/// Normalizza l'indirizzo del server: "192.168.1.10" -> "http://192.168.1.10:8765".
pub fn normalize_url(input: &str) -> String {
    let mut s = input.trim().trim_end_matches('/').to_string();
    if !s.starts_with("http://") && !s.starts_with("https://") {
        s = format!("http://{s}");
    }
    let host_part = s.splitn(2, "://").nth(1).unwrap_or("");
    if !host_part.contains(':') {
        s = format!("{s}:{DEFAULT_PORT}");
    }
    s
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn url() {
        assert_eq!(normalize_url("192.168.1.10"), "http://192.168.1.10:8765");
        assert_eq!(normalize_url("http://srv:9000/"), "http://srv:9000");
    }
}
