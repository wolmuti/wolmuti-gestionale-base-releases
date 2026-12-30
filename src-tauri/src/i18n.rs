//! Lingua dei messaggi generati in Rust (errori): quella del sistema se è fra le cinque disponibili, altrimenti inglese;
//! l'interfaccia comunica la lingua scelta con il comando `set_language`.
//! Italiano e inglese stanno nel codice; francese, portoghese e spagnolo in traduzioni.json, con il testo italiano come chiave.

use std::collections::HashMap;
use std::sync::OnceLock;
use std::sync::atomic::{AtomicUsize, Ordering};

pub const LANGS: [&str; 5] = ["it", "en", "fr", "pt", "es"];
static CURRENT: AtomicUsize = AtomicUsize::new(0);
static TEXTS: OnceLock<HashMap<String, HashMap<String, String>>> = OnceLock::new();

fn texts() -> &'static HashMap<String, HashMap<String, String>> {
    TEXTS.get_or_init(|| serde_json::from_str(include_str!("traduzioni.json")).unwrap_or_default())
}

/// Codice della lingua ("it", "en", "fr", "pt", "es") per un'impostazione di sistema come "pt-BR"; inglese se non c'è.
fn known(locale: &str) -> &'static str {
    let code = locale.split(['-', '_']).next().unwrap_or("").to_lowercase();
    LANGS.into_iter().find(|l| *l == code).unwrap_or("en")
}

/// Lingua del sistema operativo.
pub fn system_lang() -> &'static str {
    sys_locale::get_locale().map_or("en", |l| known(&l))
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

fn text(lang: &str, it: &str, en: &str) -> String {
    match lang {
        "it" => it.to_string(),
        "en" => en.to_string(),
        l => texts().get(it).and_then(|v| v.get(l)).cloned().unwrap_or_else(|| en.to_string()),
    }
}

/// Testo nella lingua attiva.
pub fn tr(it: &str, en: &str) -> String {
    text(current(), it, en)
}

/// Testo nella lingua attiva con segnaposto: trf("Impossibile leggere {p}", "Cannot read {p}", &[("p", &path)]).
pub fn trf(it: &str, en: &str, values: &[(&str, &dyn std::fmt::Display)]) -> String {
    values.iter().fold(tr(it, en), |s, (k, v)| s.replace(&format!("{{{k}}}"), &v.to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn languages() {
        assert_eq!(known("pt-BR"), "pt");
        assert_eq!(known("fr_FR"), "fr");
        assert_eq!(known("de-DE"), "en");
        assert_eq!(text("it", "Accesso richiesto.", "Login required."), "Accesso richiesto.");
        assert_eq!(text("en", "Accesso richiesto.", "Login required."), "Login required.");
        assert_eq!(text("es", "Accesso richiesto.", "Login required."), "Es necesario acceder.");
        assert_eq!(text("fr", "manca", "missing"), "missing");
    }
}
