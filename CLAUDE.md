# Wolmuti Gestionale Base

Gestionale desktop per micro imprese italiane (Tauri 2, React/TypeScript, Rust, SQLite). Con Alex si parla in italiano.

## Regole
- La repository è pubblica: niente chiavi, dati personali o di clienti nei commit. Note di sviluppo in `SVILUPPO.md`; `README.md` è per chi scarica. Le cartelle `v*` contengono i file già pubblicati.
- Valgono le policy Wolmuti: https://claude.ai/artifact/8S5HisVaovg9Sp9y5Gu7rC, scheda «Regole per i progetti». Si modificano solo nel progetto POLICY WOLMUTI.
- Pubblicare o cambiare qualcosa sul sito solo dopo il sì di Alex. Le versioni pubblicate non si modificano: si pubblica un numero nuovo.
- Chiavi e password mai nel codice o in chat (`scripts/segreti.sh` controlla).
- Il nome mostrato è «Wolmuti Gestionale Base» in tutte le lingue. Cartelle dei dati, `productName`, `identifier` e chiavi di registro restano «Gestionale Base» / `it.gestionale.base`: cambiarli farebbe perdere i dati a chi aggiorna.

## Testi
- Cinque lingue: it, en, fr, pt (Portogallo), es. Interfaccia in `src/locales/`, messaggi Rust in `src-tauri/locales/`, licenza in `legal/LICENZA-<LINGUA>.txt`, installer in `src-tauri/nsis/installer.nsi`, novità in `novita.json`.
- Nel codice `t("chiave", { segnaposto })`. Documenti fiscali stampati e dati salvati usano `tIt`, sempre in italiano.
- `tests/i18n.test.ts` blocca se manca una traduzione, una chiave non è usata o un testo è scritto nel codice.

- Manuali e demo: `manuali/testi`, stessa struttura in ogni lingua (`tests/manuali.test.ts`); i pulsanti si citano con `{chiave}` dei testi del programma.

## Quando cambia…
- la licenza: tutte le lingue, il numero di versione alla terza riga, `EULA_VERSION` in `src-tauri/src/lib.rs`, poi `node scripts/legale.mjs`.
- una libreria: `node scripts/legale.mjs` rigenera `legal/THIRD-PARTY.txt`.
- la versione: `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `novita.json`.
- il database: nuova migrazione in `src-tauri/migrations/`, aggiunta a `MIGRATIONS` in `db.rs` e a `tests/schema.ts`. Prima dell'aggiornamento il programma copia i dati.
- le query: `guard_sql` in `db.rs` accetta una sola istruzione per volta e vieta tabelle e comandi riservati.

## Comandi
`npm run typecheck`, `npm test` (richiede xmllint), `cargo test --lib` in `src-tauri`, `npm audit`, `cargo audit`, `npm run tauri build`.
