# Wolmuti Gestionale Base (BETA): note di sviluppo

Questa repository è pubblica e contiene i sorgenti e, nelle cartelle `v*`, gli installer pubblicati. Le cartelle `v*` servono ai download di wolmuti.com e agli aggiornamenti automatici: non vanno spostate. Mai chiavi, password o dati di clienti nei commit.

Fino alla 0.4 si chiamava «Gestionale Base», in inglese «Basic Business Manager». Cartelle dei dati e codici interni non sono cambiati.

Gestionale desktop per micro imprese italiane, in versione **BETA** gratuita. Funziona su **Windows, macOS e Linux**, salva i dati in locale (SQLite) e non richiede abbonamenti.

## Funzioni

- **Anagrafiche** clienti e fornitori con controllo di partita IVA e codice fiscale, codice destinatario SDI e PEC.
- **Articoli e magazzino**: prodotti e servizi, listino, aliquote IVA e nature, giacenze, scorta minima, carichi, scarichi e rettifiche d'inventario.
- **Importazione dalle fatture ricevute** (`.xml` e `.xml.p7m`): articoli, costi e carichi di magazzino, con revisione prima di importare. Lettura in `src/lib/fatturaRicevuta.ts` e `src/lib/p7m.ts` (la firma non viene verificata), abbinamento e salvataggio in `src/lib/acquisti.ts`. La stessa fattura non entra due volte.
- **Documenti**: preventivi, DDT, fatture e note di credito. Conversione preventivo → DDT → fattura e fattura → nota di credito; il magazzino viene aggiornato automaticamente (una sola volta).
- **Fattura elettronica**: generazione dell'XML FatturaPA (formato FPR12) con controlli dei dati obbligatori, nome file conforme allo SDI, bollo virtuale, regime forfettario, clienti esteri, PEC. Stato dell'invio tracciato su ogni fattura.
- **Stampa / PDF** dei documenti con logo, colori e dati aziendali (copia di cortesia).
- **Scadenzario** incassi e pagamenti (le fatture creano la scadenza da sole), con evidenza degli scaduti.
- **Dashboard**: fatturato annuo e mensile, crediti, scaduti, debiti verso fornitori, articoli sotto scorta.
- **Backup** automatico giornaliero (ultimi 15), backup manuale e ripristino, copia prima di ogni aggiornamento.
- **Esportazione completa** dei dati in un file JSON.
- **Utenti e accesso**: login con password (salvate con hash Argon2), ruoli amministratore e operatore.
- **Uso in rete (server/client)**: un PC fa da server e conserva i dati, le altre postazioni si collegano in rete locale (porta 8765). Si sceglie al primo avvio.
- **Cinque lingue**: italiano, inglese, francese, portoghese e spagnolo. Si parte nella lingua del computer, in inglese se manca. Testi in `src/locales/` e `src-tauri/locales/`; un test blocca se ne manca uno. I documenti fiscali restano in italiano.
- **Tema chiaro e scuro**, registro delle operazioni, guida rapida nel programma.
- **Licenza e condizioni beta** (`legal/`): mostrate nell'installer Windows e accettate al primo avvio su tutti i sistemi (con approvazione specifica artt. 1341-1342 c.c.). Se cambiano, aumentare `EULA_VERSION` in `src-tauri/src/lib.rs`.
- **Statistiche**: a ogni installazione o aggiornamento un evento anonimo (versione, sistema, architettura, lingua, paese impostato sul PC; nessun identificativo), disattivabile in Impostazioni › Statistiche. Statistiche d'uso giornaliere solo con consenso (opt-in). Codice in `src-tauri/src/telemetry.rs`.
- **Assistenza**: menu dedicato per inviare problemi, opinioni e idee a support@wolmuti.com, con il registro degli errori (log) se l'utente lo sceglie. In alternativa email o file. Codice in `src-tauri/src/support.rs` e `src/pages/Support.tsx`.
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

| Sistema | File `WolmutiGestionaleBase_<versione>_…` |
|---|---|
| Windows | `windows_x64-setup.exe`, `windows_arm64-setup.exe` |
| Linux | `linux_x64` e `linux_arm64`, ognuno `.deb`, `.rpm`, `.AppImage` |
| macOS (Apple Silicon e Intel) | `macos_universal.dmg` |

Ogni sistema ha anche lo `.zip` con istruzioni e licenze. Accanto ai file ci sono licenza, componenti di altri e `SHA256SUMS.txt`. Il workflow prova installazione e avvio su Windows e Linux, e su Windows x64 anche l'aggiornamento dalla versione precedente.

- **Avvio manuale**: tab *Actions* › *Installer* › *Run workflow*; i file vanno in una release in bozza.
- **Nuova versione**: aggiorna la versione in `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` e `package.json`, poi crea un tag `vX.Y.Z` (beta: `vX.Y.Z-beta.N`): i file vengono allegati a una release in bozza. I file definitivi vanno poi nella cartella `<tag>/` di questa repository e si scaricano da wolmuti.com.

Durante la beta gli installer non sono firmati: Windows SmartScreen e macOS mostrano un avviso al primo avvio. La firma arriverà con la versione ufficiale.

## Struttura

- `src/lib/` logica: database e migrazioni, calcolo totali, XML FatturaPA, validatori.
- `src/pages/` schermate dell'app.
- `src-tauri/` parte nativa (Rust): database e migrazioni (`migrations/`), utenti, server HTTP per la rete locale, file, stampa, backup.
- `tests/` test automatici.
- `legal/` licenza e condizioni beta in cinque lingue, file unico, componenti di altri (`THIRD-PARTY.txt`), istruzioni. `node scripts/legale.mjs` rigenera i file derivati.
- `manuali/` manuali PDF e demo nelle cinque lingue: testi in `manuali/testi`, schermate e file creati dagli script (istruzioni in cima a ogni script).
- `scripts/` preparazione dei pacchetti, prova dell'installer, ricerca di segreti.
- `SECURITY.md` come segnalare un problema di sicurezza.
- `sito-wordpress/wolmuti-software.php` modulo per wolmuti.com (WordPress, installato con Code Snippets): API per statistiche, segnalazioni e versione, download `/scarica/<file>` con i file presi da GitHub Releases, pannello *Bacheca › Software wolmuti* (statistiche, segnalazioni, CSV, impostazioni).

I dati sono nel file `gestionale.db`: su Windows in `C:\ProgramData\Gestionale Base`, sugli altri sistemi nella cartella di configurazione del programma. Le copie automatiche sono nella sottocartella `backup`.
