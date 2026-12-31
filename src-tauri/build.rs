fn main() {
    // Su Windows il nome del prodotto resta "Gestionale Base" (cartelle e registro delle versioni già installate),
    // ma le proprietà del file .exe, Gestione attività compresa, mostrano il nome completo.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        let mut c: serde_json::Value = std::env::var("TAURI_CONFIG")
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_else(|| serde_json::json!({}));
        c["productName"] = "Wolmuti Gestionale Base".into();
        // Un solo thread nello script di compilazione: la modifica è sicura.
        unsafe { std::env::set_var("TAURI_CONFIG", c.to_string()) };
    }
    tauri_build::build()
}
