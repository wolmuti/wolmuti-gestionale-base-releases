# Sorgenti del video "Wolmuti presenta Gestionale Base"

- `demo.db` — database d'esempio (azienda fittizia "Bottega Verdi S.n.c.") usato per le schermate.
- `shots.cjs` — avvia l'app nel browser (con `npx vite` attivo su :5173) simulando la parte nativa e cattura le schermate in `shots/`.
- `comp.html` — composizione animata 1920×1080: `render(t)` disegna il fotogramma al secondo `t`.
- `words.json` — tempi parola per parola della voce (take 1, ElevenLabs), per sottotitoli e cambi di posa.
- `xml.html` — estratto dell'XML FatturaPA generato dall'app per la fattura d'esempio.
- `avatar/` — pose di Wolmuti scontornate (saluto, indica, domanda, pollice).

Rigenerare:
```bash
node render.cjs test            # fotogrammi di prova
node render.cjs full 52.6       # tutti i fotogrammi in frames/
ffmpeg -framerate 30 -i frames/f%05d.jpg -i ../voce-take1.mp3 -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -shortest ../wolmuti-gestionale-base.mp4
```
