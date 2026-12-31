#!/usr/bin/env bash
# Prova reale dell'app Mac: archivio creato dalla 0.4.0-beta.4, sostituzione dell'app come fa l'aggiornamento, dati conservati.
set -eu
V=0.4.0-beta.4
D="$HOME/Library/Application Support/it.gestionale.base"
T=$(mktemp -d)
rm -rf "$D"; mkdir -p "$D"
curl -fsSL "https://raw.githubusercontent.com/wolmuti/wolmuti-gestionale-base-releases/main/v$V/GestionaleBase_${V}_universal.app.tar.gz" | tar -xz -C "$T"
APP="$T/Gestionale Base.app"
avvia() { HTTPS_PROXY=http://127.0.0.1:9 "$APP/Contents/MacOS/gestionale-base" >/dev/null 2>&1 & P=$!; sleep 20; kill -0 $P; echo "ok: si avvia $1"; kill $P; sleep 2; }
echo '{"mode":"locale","port":8765,"telemetry":false,"eula_version":1,"last_version":"0.4.0-beta.4","install_stats":false,"lang":"en"}' > "$D/config.json"
avvia "$V"
DB=$(find "$D" -name gestionale.db | head -1)
sql() { python3 -c 'import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); print(*[r[0] for r in c.execute(sys.argv[2])]); c.commit()' "$DB" "$1"; }
sql "INSERT INTO parties(tipo, denominazione) VALUES('cliente','Cliente di prova')"
# L'aggiornamento mette il contenuto della nuova app al posto della vecchia, senza cambiarne il nome.
rm -rf "$APP"; mkdir "$APP"
tar -xzf out/*_macos_universal.app.tar.gz -C "$APP" --strip-components 1
[ "$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$APP/Contents/Info.plist")" = 0.4.0-beta.5 ]
[ "$(/usr/libexec/PlistBuddy -c 'Print CFBundleName' "$APP/Contents/Info.plist")" = "Wolmuti Gestionale Base" ]
lipo -archs "$APP/Contents/MacOS/gestionale-base"
avvia 0.4.0-beta.5
[ "$(sql "SELECT count(*) FROM parties WHERE denominazione='Cliente di prova'")" = 1 ]
[ "$(sql 'PRAGMA integrity_check')" = ok ]
grep -q '"lang": "en"' "$D/config.json"
echo "ok: dati conservati dopo l'aggiornamento"
# Il .dmg mostra la licenza prima di aprirsi: qui si risponde sì.
yes | PAGER=cat hdiutil attach out/*.dmg -nobrowse -readonly -mountpoint "$T/dmg" >/dev/null
[ -d "$T/dmg/Wolmuti Gestionale Base.app" ]
hdiutil detach "$T/dmg" >/dev/null || true
echo "ok: il .dmg contiene Wolmuti Gestionale Base.app"
