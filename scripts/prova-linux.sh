#!/usr/bin/env bash
# Prova reale del pacchetto Linux: dalle versioni precedenti con un archivio dentro, aggiornamento, dati conservati, avvio, disinstallazione.
# Uso: bash scripts/prova-linux.sh   (il pacchetto nuovo è in out/). Usa una cartella utente temporanea: i dati veri non si toccano.
set -euo pipefail
NUOVA=$(node -p "require('./package.json').version")
# Punto fisso della storia: contiene ancora la 0.4.0-beta.4, tolta da main.
R=https://raw.githubusercontent.com/wolmuti/wolmuti-gestionale-base-releases/31d04ccb477c6d4367c412a026d14784cc68df3d
SUDO=$(command -v sudo || true)
casa() { export HOME=$(mktemp -d); D="$HOME/.local/share/it.gestionale.base"; C="$HOME/.config/it.gestionale.base"; export XDG_CONFIG_HOME="$HOME/.config" XDG_DATA_HOME="$HOME/.local/share"; mkdir -p "$C"; }
avvia() { HTTPS_PROXY=http://127.0.0.1:9 timeout "${1:-15}" xvfb-run -a dbus-run-session -- gestionale-base >/dev/null 2>&1 || test $? -eq 124; }
sql() { python3 -c 'import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); print(*[r[0] for r in c.execute(sys.argv[2])]); c.commit()' "$DB" "$1"; }
prova() { # versione precedente, percorso del pacchetto
  casa
  curl -fsSL -o /tmp/vecchio.deb "$R/$2"
  $SUDO apt-get install -y /tmp/vecchio.deb >/dev/null
  echo "{\"mode\":\"locale\",\"port\":8765,\"telemetry\":false,\"eula_version\":1,\"last_version\":\"$1\",\"install_stats\":false,\"lang\":\"en\"}" > "$C/config.json"
  avvia
  DB=$(find "$C" "$D" -name gestionale.db | head -1)
  [ -n "$DB" ] || { echo "la $1 non ha creato l'archivio"; exit 1; }
  sql "INSERT INTO parties(tipo, denominazione) VALUES('cliente','Cliente di prova')"
  $SUDO apt-get install -y ./out/*.deb >/dev/null
  grep -q '^Name=Wolmuti Gestionale Base$' "/usr/share/applications/Gestionale Base.desktop"
  avvia
  grep "Avvio Wolmuti Gestionale Base $NUOVA" "$D/logs/gestionale.log"
  [ "$(sql "SELECT count(*) FROM parties WHERE denominazione='Cliente di prova'")" = 1 ]
  [ "$(sql 'PRAGMA integrity_check')" = ok ]
  grep -q '"mode": *"locale"' "$C/config.json"
  grep -q '"lang": *"en"' "$C/config.json"
  echo "ok: dati della $1 conservati dopo l'aggiornamento (struttura $(sql 'PRAGMA user_version'))"
  $SUDO apt-get remove -y gestionale-base >/dev/null
  [ -f "$DB" ]
  echo "ok: dati conservati dopo la disinstallazione"
}
if [ "$(dpkg --print-architecture)" = amd64 ]; then
  prova 0.4.0-beta.4 v0.4.0-beta.4/GestionaleBase_0.4.0-beta.4_amd64.deb
  prova 0.4.0-beta.5 v0.4.0-beta.5/WolmutiGestionaleBase_0.4.0-beta.5_linux_x64.deb
  prova 0.5.0-beta.1 v0.5.0-beta.1/WolmutiGestionaleBase_0.5.0-beta.1_linux_x64.deb
else
  # Per ARM64 non ci sono versioni precedenti: installazione, avvio, disinstallazione.
  casa
  $SUDO apt-get install -y ./out/*.deb >/dev/null
  avvia 20
  grep "Avvio Wolmuti Gestionale Base $NUOVA" "$D/logs/gestionale.log"
  $SUDO apt-get remove -y gestionale-base >/dev/null
fi
