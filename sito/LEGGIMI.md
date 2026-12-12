# Sito "Software gratuiti" + statistiche installazioni

Sito statico con le pagine di download, più tre piccole funzioni server e un database, tutto sul piano **gratuito** di Cloudflare (Pages + Functions + D1).

| Cosa | Dove |
|---|---|
| Pagina dei programmi | `public/index.html` (legge l'elenco da `public/software.json`) |
| Informativa privacy | `public/privacy.html` (sostituisci `INSERIRE-EMAIL`) |
| Dashboard statistiche (protetta da chiave) | `public/statistiche.html` |
| File da scaricare | `public/files/<programma>/<file>` (max 25 MB per file) |
| Ping anonimo delle app | `functions/api/ping.js` → `POST /api/ping`, `DELETE /api/ping?id=` |
| Conteggio download | `functions/scarica/[[path]].js` → `/scarica/<programma>/<file>` |
| Dati per la dashboard | `functions/api/statistiche.js` → `GET /api/statistiche` |
| Database | `migrations/0001_init.sql` (tabelle `installazioni` e `download`) |

Nessun indirizzo IP viene salvato: il paese arriva già calcolato da Cloudflare.

## Prima pubblicazione (una volta sola, ~10 minuti)

Serve un account gratuito su <https://dash.cloudflare.com/sign-up> e Node.js 20+ (<https://nodejs.org>).
Da un terminale (su Windows: PowerShell) nella cartella del sito:

```bash
npm install
npx wrangler login                          # si apre il browser: autorizza
npx wrangler d1 create statistiche          # copia il "database_id" stampato dentro wrangler.toml
npx wrangler d1 migrations apply statistiche --remote
npx wrangler pages project create software-gratuiti --production-branch main
npx wrangler pages secret put STATS_KEY --project-name software-gratuiti   # scegli una chiave lunga: serve per vedere le statistiche
npx wrangler pages deploy
```

Il sito sarà su `https://software-gratuiti.pages.dev` (statistiche su `/statistiche.html`).
Se il nome `software-gratuiti` è già preso, scegline un altro: va cambiato in `wrangler.toml` e nel gestionale (`TELEMETRY_URL`, vedi sotto). Un dominio tuo si collega dopo da Cloudflare › Workers & Pages › progetto › Custom domains.

## Pubblicare una nuova versione o un nuovo programma

1. Copia i file in `public/files/<id-programma>/`.
2. Aggiorna `public/software.json` (nome, versione, data, file per sistema operativo).
3. `npx wrangler pages deploy`

## Aggiungere le statistiche a un altro programma

Il programma, **solo dopo il consenso dell'utente**, invia al massimo una volta al giorno:

```http
POST https://software-gratuiti.pages.dev/api/ping
Content-Type: application/json

{"app":"nome-programma","id":"<uuid casuale salvato in locale>","versione":"1.0.0","os":"windows|linux|macos","arch":"x86_64","modalita":""}
```

Se l'utente revoca il consenso: `DELETE /api/ping?id=<uuid>` e cancellare l'uuid locale.
Il Gestionale Base lo fa in `src-tauri/src/telemetry.rs`; l'indirizzo si cambia compilando con `TELEMETRY_URL=https://.../api/ping`.

## Prova in locale

```bash
npm install
echo STATS_KEY=prova > .dev.vars
npx wrangler d1 migrations apply statistiche --local
npx wrangler pages dev        # http://localhost:8788
```

## Limiti del piano gratuito

Il piano gratuito basta largamente per migliaia di installazioni (ogni installazione scrive al massimo una riga al giorno). Limiti aggiornati: [Pages](https://developers.cloudflare.com/pages/platform/limits), [D1](https://developers.cloudflare.com/d1/platform/limits). Se i file superassero il limite per file di Pages (25 MB), si spostano su Cloudflare R2.
