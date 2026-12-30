#!/usr/bin/env bash
# Prova reale del pacchetto Linux: 0.4.0-beta.4 con un archivio dentro, aggiornamento, dati conservati, avvio, disinstallazione.
# Uso: bash scripts/prova-linux.sh [vecchio.deb]   (il pacchetto nuovo è in out/)
set -euo pipefail
V=0.4.0-beta.4
VECCHIO="${1:-/tmp/vecchio.deb}"
[ -f "$VECCHIO" ] || curl -fsSL -o "$VECCHIO" "https://raw.githubusercontent.com/wolmuti/wolmuti-gestionale-base-releases/main/v$V/GestionaleBase_${V}_amd64.deb"
SUDO=$(command -v sudo || true)
D="$HOME/.local/share/it.gestionale.base"
C="$HOME/.config/it.gestionale.base"
avvia() { HTTPS_PROXY=http://127.0.0.1:9 timeout "${1:-15}" xvfb-run -a dbus-run-session -- gestionale-base >/dev/null 2>&1 || test $? -eq 124; }
rm -rf "$D" "$C"
$SUDO apt-get install -y "$VECCHIO" >/dev/null
# La beta.4 crea il suo archivio; ci si mettono un cliente e la lingua scelta.
mkdir -p "$C"
echo '{"mode":"locale","port":8765,"telemetry":false,"eula_version":1,"last_version":"0.4.0-beta.4","install_stats":false,"lang":"en"}' > "$C/config.json"
avvia
DB=$(find "$C" "$D" -name gestionale.db | head -1)
sql() { python3 -c 'import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); print(*[r[0] for r in c.execute(sys.argv[2])]); c.commit()' "$DB" "$1"; }
sql "INSERT INTO parties(tipo, denominazione) VALUES('cliente','Cliente di prova')"
echo "ok: archivio creato dalla $V in $DB"
$SUDO apt-get install -y ./out/*.deb >/dev/null
grep -q '^Name=Wolmuti Gestionale Base$' "/usr/share/applications/Gestionale Base.desktop"
avvia
grep "Avvio Wolmuti Gestionale Base 0.4.0-beta.5" "$D/logs/gestionale.log"
[ "$(sql "SELECT count(*) FROM parties WHERE denominazione='Cliente di prova'")" = 1 ]
[ "$(sql 'PRAGMA integrity_check')" = ok ]
grep -q '"mode": "locale"' "$C/config.json"
grep -q '"lang": "en"' "$C/config.json"
echo "ok: dati conservati dopo l'aggiornamento"
$SUDO apt-get remove -y gestionale-base >/dev/null
[ -f "$DB" ]
echo "ok: dati conservati dopo la disinstallazione"
