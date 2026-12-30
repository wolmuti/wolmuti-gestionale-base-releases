# Wolmuti Gestionale Base (BETA)

Il nome è lo stesso in tutte le lingue. Cartelle dei dati, chiavi di registro e codici interni restano «Gestionale Base»: cambiarli farebbe perdere i dati a chi aggiorna.

Gestionale desktop per micro imprese italiane, in versione **BETA** gratuita. Funziona su **Windows, macOS e Linux**, salva i dati in locale (SQLite) e non richiede abbonamenti.

## Funzioni

- **Anagrafiche** clienti e fornitori con controllo di partita IVA e codice fiscale, codice destinatario SDI e PEC.
- **Articoli e magazzino**: prodotti e servizi, listino, aliquote IVA e nature, giacenze, scorta minima, carichi, scarichi e rettifiche d'inventario.
- **Documenti**: preventivi, DDT, fatture e note di credito. Conversione preventivo → DDT → fattura e fattura → nota di credito; il magazzino viene aggiornato automaticamente (una sola volta).
- **Fattura elettronica**: generazione dell'XML FatturaPA (formato FPR12) con controlli dei dati obbligatori, nome file conforme allo SDI, bollo virtuale, regime forfettario, clienti esteri, PEC. Stato dell'invio tracciato su ogni fattura.
- **Stampa / PDF** dei documenti con logo, colori e dati aziendali (copia di cortesia).
- **Scadenzario** incassi e pagamenti (le fatture creano la scadenza da sole), con evidenza degli scaduti.
- **Dashboard**: fatturato annuo e mensile, crediti, scaduti, debiti verso fornitori, articoli sotto scorta.
- **Backup** automatico giornaliero (ultimi 15), backup manuale e ripristino.
- **Utenti e accesso**: login con password (salvate con hash Argon2), ruoli amministratore e operatore.
- **Uso in rete (server/client)**: un PC fa da server e conserva i dati, le altre postazioni si collegano in rete locale (porta 8765). Si sceglie al primo avvio.
- **Cinque lingue** (italiano, inglese, francese, portoghese, spagnolo): lingua del sistema, oppure inglese; si cambia in Impostazioni › Lingua. Testi in `t("italiano", "english", { valori })`; francese, portoghese e spagnolo in `src/traduzioni.json` e `src-tauri/src/traduzioni.json`, con il testo italiano come chiave. `tests/i18n.test.ts` blocca se manca una traduzione. I documenti stampati usano `tDoc`: italiano, o inglese con il programma in inglese.
- **Manuali e demo** in cinque lingue: `manuali/` (testi, schermate, PDF, immagini per il sito).
- **Licenza e condizioni beta** (`legal/`): mostrate nell'installer Windows e accettate al primo avvio su tutti i sistemi (con approvazione specifica artt. 1341-1342 c.c.). Se cambiano, aumentare `EULA_VERSION` in `src-tauri/src/lib.rs`.
- **Statistiche**: a ogni installazione o aggiornamento un evento anonimo (versione, sistema, architettura, lingua, paese impostato sul PC; nessun identificativo), disattivabile in Impostazioni › Statistiche. Statistiche d'uso giornaliere solo con consenso (opt-in). Codice in `src-tauri/src/telemetry.rs`.
- **Assistenza e feedback**: menu dedicato per inviare problemi, opinioni e idee a support@wolmuti.com, con il registro degli errori (log) se l'utente lo sceglie. In alternativa email o file. Codice in `src-tauri/src/support.rs` e `src/pages/Support.tsx`.
- **Avviso nuove versioni** dal sito wolmuti.com.
- **Esportazione CSV** (compatibile con Excel) di anagrafiche, articoli e documenti.

## Invio allo SDI

L'app genera il file XML. Per inviarlo:
1. gratis, caricandolo sul portale **Fatture e Corrispettivi** dell'Agenzia delle Entrate;
2. oppure tramite un intermediario accreditato (integrazione diretta prevista in una versione successiva).

## Sviluppo

Requisiti: Node.js 20+, Rust stable, e le [dipendenze di sistema di Tauri](https://tauri.app/start/prerequisites/).

```bash
npm install
npm run tauri dev     # avvia l'app in sviluppo
npm test              # test automatici (richiede xmllint)
cd src-tauri && cargo test   # test della parte nativa
npm run tauri build   # crea l'installer per il sistema corrente
```

## Installer (GitHub Actions)

Il workflow **Installer** (`.github/workflows/release.yml`) crea gli installer per tutti i sistemi, ciascuno anche in formato **zip** con le istruzioni:

| Sistema | File |
|---|---|
| Windows x64 | `_x64-setup.exe` (cinque lingue, automatico), `_Windows.zip` |
| Linux | `_amd64.deb`, `_x86_64.rpm`, `_amd64.AppImage`, `_Linux.zip` |
| macOS (Apple Silicon e Intel) | `_universal.dmg`, `_macOS.zip` |

- **Avvio manuale**: tab *Actions* › *Installer* › *Run workflow*; i file sono in fondo alla pagina dell'esecuzione, sezione *Artifacts*.
- **Nuova versione**: aggiorna la versione in `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` e `package.json`, poi crea un tag `vX.Y.Z` (beta: `vX.Y.Z-beta.N`): i file vengono allegati a una release in bozza. I file pubblici vanno nel repository `wolmuti/wolmuti-gestionale-base-releases` e si scaricano da wolmuti.com.

Durante la beta gli installer non sono firmati: Windows SmartScreen e macOS mostrano un avviso al primo avvio. La firma arriverà con la versione ufficiale.

## Struttura

- `src/lib/` logica: database e migrazioni, calcolo totali, XML FatturaPA, validatori.
- `src/pages/` schermate dell'app.
- `src-tauri/` parte nativa (Rust): database e migrazioni (`migrations/`), utenti, server HTTP per la rete locale, file, stampa, backup.
- `tests/` test automatici.
- `legal/` licenza e condizioni beta (una per lingua, più il file unico per l'installer).
- `sito-wordpress/wolmuti-software.php` modulo per wolmuti.com (WordPress, installato con Code Snippets): API per statistiche, segnalazioni e versione, download `/scarica/<file>` con i file presi da GitHub Releases, pannello *Bacheca › Software wolmuti* (statistiche, segnalazioni, CSV, impostazioni).

I dati sono nel file `gestionale.db` nella cartella di configurazione dell'app; i backup automatici nella cartella dati dell'app, sottocartella `backup`.
