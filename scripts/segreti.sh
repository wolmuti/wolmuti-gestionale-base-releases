#!/usr/bin/env bash
# Cerca chiavi e password nel codice e in tutta la cronologia. Esce con errore se ne trova, senza mostrarle.
set -euo pipefail
MODELLO='-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|sk-[A-Za-z0-9_-]{32,}|dW50cnVzdGVkIGNvbW1lbnQ6IHJzaWduIGVuY3J5cHRlZCBzZWNyZXQga2V5'
trovati=$(git log --all --format=%H -G"$MODELLO" --extended-regexp -- . ':!scripts/segreti.sh' | sort -u)
file=$(git grep -lE -e "$MODELLO" -- . ':!scripts/segreti.sh' || true)
if [ -n "$trovati$file" ]; then
  echo "Possibili segreti nei commit:"; echo "$trovati"
  echo "e nei file:"; echo "$file"
  exit 1
fi
echo "Nessun segreto trovato."
