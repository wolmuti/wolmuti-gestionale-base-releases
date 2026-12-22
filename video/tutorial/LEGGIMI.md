# Video tutorial di Gestionale Base

Brevi tutorial presentati da **Wolmuti** (voce CoachD di ElevenLabs), nei colori di Gestionale Base: verde acqua e giallo.
Le schermate sono quelle vere del programma, aperto nel browser con un database di fantasia («Bottega Verdi S.n.c.»).

```
sh video/tutorial/tutorial.sh 01 it     → video/tutorial/out/it/01/gestionale-base-<titolo>.mp4
```

| File | Cosa fa |
|---|---|
| `copioni/<lingua>/NN-*.md` | il parlato, scena per scena (`/` = pausa, `*parola*` = enfasi) |
| `schermate.cjs` | apre il gestionale (vite) e segue un lavoro vero: preventivo → DDT → fattura → XML; salva le schermate e i riquadri dei pulsanti |
| `ponte.cjs` | sostituisce la parte nativa (Tauri) con un database SQLite d'esempio |
| `regia-NN.js` | cosa succede mentre Wolmuti parla: cursore, clic, zoom, evidenziazioni, scene disegnate |
| `pezzi.js` | apertura, chiusura, chip, il segno di Gestionale Base |
| `tutorial.html` | l'animazione; sceglie da sola le pose di Wolmuti frase per frase |
| `tempi.py`, `sottofondo.py`, `render.cjs` | tempi delle parole, musica, fotogrammi |

**La voce**: `out/<lingua>/NN/voce/scena-01.mp3` con accanto `scena-01.json` (tempi delle parole, `[{"w","t0","t1"}]`).
Per la pronuncia, alla sintesi si danno le sigle scritte come si leggono («di-di-tì», «sdì», «ics emme elle», «Fattura pi a»);
nel json restano scritte giuste, perché diventano i sottotitoli.

**Le pose di Wolmuti** (in `tutorial.html`, «il regista delle pose»): cambiano solo all'inizio di una frase e mai
prima di 2,4 secondi dall'ultimo cambio. Saluta al primo «Ciao» e all'ultima frase; alza il dito sulle domande; pollice
quando la frase conferma qualcosa di buono («da soli», «gratis», «nome giusto»…); altrimenti indica quello che si vede.

Per l'inglese: `?lang=en` usa i testi `L('italiano', 'english')`; servono il copione in `copioni/en/` e la sua voce.
