//! Lingua dei messaggi generati in Rust (errori). Italiano sui sistemi in italiano, inglese altrove;
//! l'interfaccia comunica la lingua scelta con il comando `set_language`.

use std::sync::atomic::{AtomicBool, Ordering};

static ENGLISH: AtomicBool = AtomicBool::new(false);

/// "it" o "en" in base alla lingua del sistema operativo.
pub fn system_lang() -> &'static str {
    match sys_locale::get_locale() {
        Some(l) if l.to_lowercase().starts_with("it") => "it",
        _ => "en",
    }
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
    ENGLISH.store(lang != "it", Ordering::Relaxed);
}

pub fn current() -> &'static str {
    if ENGLISH.load(Ordering::Relaxed) { "en" } else { "it" }
}

/// Testo nella lingua attiva.
pub fn tr(it: &str, en: &str) -> String {
    if ENGLISH.load(Ordering::Relaxed) { en.to_string() } else { it.to_string() }
}

#[cfg(test)]
mod tests {
    #[test]
    fn switch() {
        super::set("en");
        assert_eq!(super::tr("Sì", "Yes"), "Yes");
        super::set("it");
        assert_eq!(super::tr("Sì", "Yes"), "Sì");
    }
}
