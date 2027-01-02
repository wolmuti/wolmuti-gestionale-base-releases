#!/usr/bin/env bash
# Prova reale dell'app Mac: archivio creato dalle versioni precedenti, sostituzione dell'app come fa l'aggiornamento, dati conservati.
# Usa una cartella utente temporanea: i dati veri non si toccano.
set -eu
NUOVA=$(node -p "require('./package.json').version")
# Punto fisso della storia: contiene ancora la 0.4.0-beta.4, tolta da main.
R=https://raw.githubusercontent.com/wolmuti/wolmuti-gestionale-base-releases/31d04ccb477c6d4367c412a026d14784cc68df3d
avvia() { HTTPS_PROXY=http://127.0.0.1:9 "$APP/Contents/MacOS/gestionale-base" >/dev/null 2>&1 & P=$!; sleep 20; kill -0 $P; echo "ok: si avvia $1"; kill $P; sleep 2; }
sql() { python3 -c 'import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); print(*[r[0] for r in c.execute(sys.argv[2])]); c.commit()' "$DB" "$1"; }
prova() { # versione precedente, percorso del pacchetto
  T=$(mktemp -d); export HOME=$(mktemp -d); export CFFIXED_USER_HOME="$HOME"
  D="$HOME/Library/Application Support/it.gestionale.base"; mkdir -p "$D"
  curl -fsSL "$R/$2" | tar -xz -C "$T"
  APP=$(ls -d "$T"/*.app)
  echo "{\"mode\":\"locale\",\"port\":8765,\"telemetry\":false,\"eula_version\":1,\"last_version\":\"$1\",\"install_stats\":false,\"lang\":\"en\"}" > "$D/config.json"
  avvia "$1"
  DB=$(find "$D" -name gestionale.db | head -1)
  sql "INSERT INTO parties(tipo, denominazione) VALUES('cliente','Cliente di prova')"
  # L'aggiornamento mette il contenuto della nuova app al posto della vecchia, senza cambiarne il nome.
  mv "$APP" "$T/vecchia"; mkdir "$APP"
  tar -xzf out/*_macos_universal.app.tar.gz -C "$APP" --strip-components 1
  [ "$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$APP/Contents/Info.plist")" = "$NUOVA" ]
  [ "$(/usr/libexec/PlistBuddy -c 'Print CFBundleName' "$APP/Contents/Info.plist")" = "Wolmuti Gestionale Base" ]
  lipo -archs "$APP/Contents/MacOS/gestionale-base"
  avvia "$NUOVA"
  [ "$(sql "SELECT count(*) FROM parties WHERE denominazione='Cliente di prova'")" = 1 ]
  [ "$(sql 'PRAGMA integrity_check')" = ok ]
  grep -q '"lang": *"en"' "$D/config.json"
  echo "ok: dati della $1 conservati dopo l'aggiornamento"
}
prova 0.4.0-beta.4 v0.4.0-beta.4/GestionaleBase_0.4.0-beta.4_universal.app.tar.gz
prova 0.4.0-beta.5 v0.4.0-beta.5/WolmutiGestionaleBase_0.4.0-beta.5_macos_universal.app.tar.gz
prova 0.5.0-beta.1 v0.5.0-beta.1/WolmutiGestionaleBase_0.5.0-beta.1_macos_universal.app.tar.gz
# Il .dmg mostra la licenza prima di aprirsi: qui si risponde sì.
yes | PAGER=cat hdiutil attach out/*.dmg -nobrowse -readonly -mountpoint "$T/dmg" >/dev/null
[ -d "$T/dmg/Wolmuti Gestionale Base.app" ]
hdiutil detach "$T/dmg" >/dev/null || true
echo "ok: il .dmg contiene Wolmuti Gestionale Base.app"
