//! Registro degli errori (log), segnalazioni all'assistenza wolmuti e controllo aggiornamenti.

use crate::telemetry;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

pub const SUPPORT_EMAIL: &str = "support@wolmuti.com";
const LOG_FILE: &str = "gestionale.log";
const MAX_LOG_BYTES: u64 = 1024 * 1024;
/// Quanta parte finale del log allegare a una segnalazione.
pub const LOG_TAIL_BYTES: usize = 60 * 1024;

static LOG_DIR: OnceLock<PathBuf> = OnceLock::new();

pub fn init_log(dir: PathBuf) {
    let _ = fs::create_dir_all(&dir);
    let _ = LOG_DIR.set(dir);
    // Anche i crash finiscono nel log.
    let prev = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        log("PANIC", &info.to_string());
        prev(info);
    }));
    log("INFO", &format!("Avvio Wolmuti Gestionale Base {} ({} {})", env!("CARGO_PKG_VERSION"), std::env::consts::OS, std::env::consts::ARCH));
}

pub fn log_path() -> Option<PathBuf> {
    LOG_DIR.get().map(|d| d.join(LOG_FILE))
}

fn now_utc() -> String {
    let secs = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    let (h, m, s) = ((secs / 3600) % 24, (secs / 60) % 60, secs % 60);
    format!("{} {h:02}:{m:02}:{s:02}Z", crate::today_iso())
}

/// Aggiunge una riga al log; quando supera 1 MB il vecchio log diventa gestionale.log.1.
pub fn log(level: &str, msg: &str) {
    let Some(path) = log_path() else { return };
    if fs::metadata(&path).map(|m| m.len() > MAX_LOG_BYTES).unwrap_or(false) {
        let _ = fs::rename(&path, path.with_extension("log.1"));
    }
    if let Ok(mut f) = OpenOptions::new().create(true).append(true).open(&path) {
        let one_line = msg.replace('\n', " | ");
        let _ = writeln!(f, "{} [{level}] {}", now_utc(), one_line.chars().take(4000).collect::<String>());
    }
}

/// Parte finale del log (massimo `max` byte).
pub fn read_tail(path: &Path, max: usize) -> String {
    let Ok(bytes) = fs::read(path) else { return String::new() };
    let start = bytes.len().saturating_sub(max);
    let s = String::from_utf8_lossy(&bytes[start..]).into_owned();
    if start > 0 { s.split_once('\n').map(|(_, r)| r.to_string()).unwrap_or(s) } else { s }
}

#[derive(Deserialize)]
pub struct Feedback {
    /// "feedback" | "problema" | "idea"
    pub tipo: String,
    pub messaggio: String,
    #[serde(default)]
    pub email: String,
    #[serde(default)]
    pub nome: String,
    #[serde(default)]
    pub includi_log: bool,
}

#[derive(Serialize)]
pub struct Report {
    pub oggetto: String,
    pub testo: String,
}

/// Testo completo della segnalazione (usato per l'invio, per il file da allegare e per l'email).
pub fn build_report(f: &Feedback, mode: &str) -> Report {
    let log = if f.includi_log { log_path().map(|p| read_tail(&p, LOG_TAIL_BYTES)).unwrap_or_default() } else { String::new() };
    let oggetto = format!("[Wolmuti Gestionale Base {} BETA] {}", env!("CARGO_PKG_VERSION"), f.tipo);
    let testo = format!(
        "Tipo: {}\nNome: {}\nEmail di risposta: {}\nVersione: {} (beta)\nSistema: {} {}\nModalità: {mode}\nLingua: {}\n\n{}\n{}",
        f.tipo,
        f.nome,
        f.email,
        env!("CARGO_PKG_VERSION"),
        telemetry::os_name(),
        std::env::consts::ARCH,
        crate::i18n::current(),
        f.messaggio.trim(),
        if log.is_empty() { String::new() } else { format!("\n----- LOG -----\n{log}") }
    );
    Report { oggetto, testo }
}

/// Invia la segnalazione al servizio del sito wolmuti, che la inoltra a support@wolmuti.com.
pub async fn send(f: &Feedback, mode: &str) -> Result<(), String> {
    if f.messaggio.trim().len() < 5 {
        return Err(crate::i18n::tr("Scrivi almeno qualche parola.", "Please write a few words."));
    }
    let report = build_report(f, mode);
    let body = json!({
        "app": telemetry::APP_ID,
        "versione": env!("CARGO_PKG_VERSION"),
        "os": telemetry::os_name(),
        "arch": std::env::consts::ARCH,
        "lingua": crate::i18n::current(),
        "tipo": f.tipo,
        "nome": f.nome,
        "email": f.email,
        "messaggio": f.messaggio.trim(),
        "oggetto": report.oggetto,
        "testo": report.testo,
    });
    let client = telemetry::client().ok_or("client")?;
    let res = client.post(telemetry::endpoint("/feedback")).json(&body).send().await;
    match res {
        Ok(r) if r.status().is_success() => {
            log("INFO", &format!("Segnalazione inviata ({})", f.tipo));
            Ok(())
        }
        Ok(r) => Err(format!("HTTP {}", r.status())),
        Err(e) => Err(e.to_string()),
    }
}

#[derive(Serialize, Deserialize, Default)]
pub struct UpdateInfo {
    pub versione: String,
    #[serde(default)]
    pub pagina: String,
    #[serde(default)]
    pub note: String,
}

/// Chiede al sito qual è l'ultima versione pubblicata.
pub async fn latest_version() -> Option<UpdateInfo> {
    let c = telemetry::client()?;
    let r = c.get(telemetry::endpoint("/versione")).query(&[("app", telemetry::APP_ID)]).send().await.ok()?;
    if !r.status().is_success() {
        return None;
    }
    r.json().await.ok()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn tail_cuts_at_line() {
        let dir = std::env::temp_dir().join(format!("gb-log-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let p = dir.join("x.log");
        fs::write(&p, "riga1\nriga2\nriga3\n").unwrap();
        assert_eq!(read_tail(&p, 100), "riga1\nriga2\nriga3\n");
        assert_eq!(read_tail(&p, 8), "riga3\n");
        let _ = fs::remove_dir_all(dir);
    }
    #[test]
    fn report_without_log() {
        let f = Feedback { tipo: "problema".into(), messaggio: "Non stampa".into(), email: "a@b.it".into(), nome: String::new(), includi_log: false };
        let r = build_report(&f, "locale");
        assert!(r.oggetto.contains("BETA"));
        assert!(r.testo.contains("Non stampa"));
        assert!(!r.testo.contains("----- LOG -----"));
    }
}
