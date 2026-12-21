#!/bin/sh
# Video tutorial di Gestionale Base con Wolmuti (1920×1080, 30 fps).
# Uso: sh video/tutorial/tutorial.sh [video] [lingua]   → video/tutorial/out/<lingua>/<video>/gestionale-base-<titolo>.mp4
# Prima: la voce in out/<lingua>/<video>/voce/scena-01.mp3 (+ .json con i tempi delle parole), vedi copioni/<lingua>/.
# Serve: Node con Playwright (Chromium), better-sqlite3 (npm ci), Python con numpy, scipy e mido, fluidsynth con il
# SoundFont MuseScore_General, ffmpeg. Avvia da sé il gestionale nel browser (vite) se non è già acceso.
set -e
cd "$(dirname "$0")"
VIDEO="${1:-01}"; LINGUA="${2:-it}"
COPIONE=$(ls copioni/"$LINGUA"/"$VIDEO"-*.md | head -1)
NOME="gestionale-base-$(basename "$COPIONE" .md | cut -c4-)"
OUT="$PWD/out/$LINGUA/$VIDEO"; mkdir -p "$OUT"
if ! curl -s -o /dev/null http://localhost:5173/; then
  (cd ../.. && npx vite --port 5173 --strictPort > "$OUT/vite.log" 2>&1 &)
  for i in $(seq 40); do curl -s -o /dev/null http://localhost:5173/ && break; sleep 1; done
fi
echo "Schermate…"
node schermate.cjs http://localhost:5173 "$OUT/shots" "$VIDEO"
echo "Tempi, voce e musica…"
python3 tempi.py "$COPIONE" "$OUT/voce" "$OUT/tempi.json" "$OUT/voce.wav"
DUR=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['duration'])" "$OUT/tempi.json")
python3 sottofondo.py "$OUT/sottofondo.wav" "$DUR"
echo "Video…"
PAGINA=tutorial.html QUERY="&video=$VIDEO&lang=$LINGUA" DATI="tempi=$OUT/tempi.json,riquadri=$OUT/shots/riquadri.json" \
  node render.cjs "$OUT/shots" "$OUT/muto.mp4" 30
# voce a -16 LUFS; musica molto più bassa, e si abbassa ancora quando si parla
ffmpeg -y -hide_banner -loglevel error -i "$OUT/muto.mp4" -i "$OUT/voce.wav" -i "$OUT/sottofondo.wav" -filter_complex \
  "[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0,loudnorm=I=-16:TP=-1.5:LRA=11,asplit=2[v1][v2];\
[2:a]aresample=48000,loudnorm=I=-29:TP=-6:LRA=11[m];\
[m][v1]sidechaincompress=threshold=0.02:ratio=4:attack=30:release=600[md];\
[md][v2]amix=inputs=2:normalize=0,alimiter=limit=0.9[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT/$NOME.mp4"
rm -f "$OUT/muto.mp4"
echo "Fatto: $OUT/$NOME.mp4"
