//! Lingua dei messaggi generati in Rust. I testi stanno in src-tauri/locales/<lingua>.json, mai nel codice;
//! l'interfaccia comunica la lingua scelta con il comando `set_language`. tests/i18n.test.ts controlla che non manchi nulla.

use std::collections::HashMap;
use std::sync::OnceLock;
use std::sync::atomic::{AtomicUsize, Ordering};

pub const LANGS: [&str; 5] = ["it", "en", "fr", "pt", "es"];
const FILES: [&str; 5] = [
    include_str!("../locales/it.json"),
    include_str!("../locales/en.json"),
    include_str!("../locales/fr.json"),
    include_str!("../locales/pt.json"),
    include_str!("../locales/es.json"),
];

static CURRENT: AtomicUsize = AtomicUsize::new(0);
static TEXTS: OnceLock<Vec<HashMap<String, String>>> = OnceLock::new();

fn texts() -> &'static [HashMap<String, String>] {
    TEXTS.get_or_init(|| FILES.iter().map(|f| serde_json::from_str(f).expect("testi")).collect())
}

/// Codice di due lettere se è una lingua del programma.
pub fn known(lang: &str) -> Option<&'static str> {
    let code = lang.split(['-', '_']).next().unwrap_or("").to_lowercase();
    LANGS.into_iter().find(|l| *l == code)
}

/// Lingua del sistema operativo, inglese se non è tra quelle del programma.
pub fn system_lang() -> &'static str {
    sys_locale::get_locale().and_then(|l| known(&l)).unwrap_or("en")
}

/// Paese dalle impostazioni internazionali del sistema (es. "it-IT" -> "IT"); vuoto se non indicato.
/// Usato nelle statistiche al posto dell'indirizzo IP.
pub fn system_region() -> String {
    sys_locale::get_locale()
        .and_then(|l| l.split(['-', '_']).nth(1).map(|r| r.to_uppercase()))
        .filter(|r| r.len() == 2 && r.chars().all(|c| c.is_ascii_alphabetic()))
        .unwrap_or_default()
}

pub fn set(lang: &str) {
    CURRENT.store(LANGS.iter().position(|l| *l == lang).unwrap_or(1), Ordering::Relaxed);
}

pub fn current() -> &'static str {
    LANGS[CURRENT.load(Ordering::Relaxed)]
}

/// Testo nella lingua attiva.
pub fn tr(key: &str) -> String {
    texts()[CURRENT.load(Ordering::Relaxed)].get(key).cloned().unwrap_or_else(|| key.to_string())
}

/// Testo nella lingua attiva con un segnaposto da riempire: trf("file_non_leggibile", "p", &path).
pub fn trf(key: &str, name: &str, value: &str) -> String {
    tr(key).replace(&format!("{{{name}}}"), value)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn languages() {
        assert_eq!(known("pt-BR"), Some("pt"));
        assert_eq!(known("fr_FR"), Some("fr"));
        assert_eq!(known("de-DE"), None);
        for t in texts() {
            assert_eq!(t.len(), texts()[0].len());
        }
        assert_eq!(texts()[4]["errore_del_server"], "Error del servidor.");
        assert!(trf("file_non_leggibile", "p", "x.png").contains("x.png"));
    }
}
