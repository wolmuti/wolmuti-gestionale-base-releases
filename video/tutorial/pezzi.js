// Pezzi comuni delle scene con Wolmuti in grande: apertura, chiusura, chip, riquadri, icone.
// Ogni funzione restituisce HTML da mettere in window.SCENE_HTML; i testi passano da L('italiano', 'english').
// Il segno di Gestionale Base è disegnato qui (quadrato verde acqua, foglio bianco, accento giallo): il programma per
// ora usa l'icona predefinita di Tauri, che non è un logo.
(function () {
  const MARK = (id, left, top, size) => `<svg class="fx mark" id="${id}" viewBox="0 0 64 64" style="left:${left}px;top:${top}px;width:${size}px;height:${size}px">
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22A193"/><stop offset="1" stop-color="#0F5F57"/></linearGradient></defs>
    <rect width="64" height="64" rx="16" fill="url(#g${id})"/><rect x=".5" y=".5" width="63" height="63" rx="15.5" fill="none" stroke="rgba(255,255,255,.25)"/>
    <path d="M19 12h19l9 9v31a2 2 0 0 1-2 2H19a2 2 0 0 1-2-2V14a2 2 0 0 1 2-2z" fill="#fff"/>
    <path d="M38 12v7a2 2 0 0 0 2 2h7" fill="#D7EEEA"/>
    <path d="M23 30h18M23 37h18M23 44h10" stroke="#0F5F57" stroke-width="3" stroke-linecap="round"/>
    <circle cx="44" cy="46" r="7" fill="#FFD166"/><path d="M40.8 46.2l2.2 2.2 4.2-4.6" fill="none" stroke="#0B2A3A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const WM = `<svg class="wm" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="#fff" stroke-width="2.6"/>
    <ellipse cx="20" cy="20" rx="7" ry="17" fill="none" stroke="#A8C9C4" stroke-width="1.6"/><path d="M4 20H36" stroke="#A8C9C4" stroke-width="1.6"/>
    <path d="M11 12L15.5 28L20 17L24.5 28L29 12" fill="none" stroke="#FFD166" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const BY = (id, left, top) => `<div class="fx by" id="${id}" style="left:${left}px;top:${top}px">by ${WM}<b>Wolmuti</b></div>`;
  const AI = (id) => `<div class="fx ai" id="${id}" style="right:44px;bottom:30px">${L('* Presentatore animato e voce generati con l’intelligenza artificiale', '* Animated presenter and voice generated with artificial intelligence')}</div>`;
  const chip = (id, left, top, icon, text) => `<div class="fx chip" id="${id}" style="left:${left}px;top:${top}px"><i>${icon}</i> ${text}</div>`;
  const kick = (id, left, top, text) => `<div class="fx kick2" id="${id}" style="left:${left}px;top:${top}px">${text}</div>`;
  const h2 = (id, left, top, text, w = 960) => `<div class="fx h2" id="${id}" style="left:${left}px;top:${top}px;width:${w}px">${text}</div>`;
  const ICONE = {
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h7"/>',
    camion: '<path d="M2 6h11v10H2zM13 9h4l3 3v4h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    fattura: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    codice: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/>',
    bollo: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="2.5 2"/><path d="M9 12h6M12 9v6"/>',
    euro: '<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10.5h9M4 13.5h9"/>',
    mondo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    portale: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01M8 14l3 3 5-5"/>',
    persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  };
  const tile = (id, left, top, icona, titolo, sotto) => `<div class="tile fx" id="${id}" style="left:${left}px;top:${top}px"><svg viewBox="0 0 24 24" fill="none" stroke="#FFD166" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONE[icona] || icona}</svg><b>${titolo}</b><span>${sotto || ''}</span></div>`;

  window.PEZZI = {
    MARK, BY, AI, chip, kick, h2, tile, ICONE,
    // apertura: segno, nome, «by Wolmuti», titolo del video e gli argomenti
    apertura(titolo, argomenti) {
      return `<div class="tsc" id="sc1">${MARK('s1logo', 900, 230, 132)}${AI('s1ai')}
        <div class="fx big" id="s1name" style="left:1056px;top:232px;font-size:80px">Gestionale Base</div>${BY('s1by', 1060, 330)}
        ${kick('s1k', 902, 440, L('Tutorial · ', 'Tutorial · ') + titolo)}
        ${argomenti.map((a, i) => chip('s1' + 'abcd'[i], 900, 500 + 88 * i, a[0], a[1])).join('')}</div>`;
    },
    aperturaAzioni(titolo, argomenti) {
      return [[0.3, 'show', 's1logo'], ['+0.25', 'show', 's1name'], ['+0.25', 'show', 's1by'], ['+0.25', 'show', 's1ai'],
        [titolo, 'show', 's1k'], ...argomenti.map((q, i) => [q, 'show', 's1' + 'abcd'[i]])];
    },
    // chiusura: qualche chip, poi il segno, il nome e l'indirizzo (ogni video sta in piedi da solo)
    chiusura(n, voci = []) {
      const p = 's' + n, y = 330 + 88 * voci.length + 40;
      return `<div class="tsc" id="sc${n}">
        ${voci.map((v, i) => chip(p + 'abcd'[i], 900, 330 + 88 * i, v[0], v[1])).join('')}
        ${MARK(p + 'logo', 900, y, 96)}<div class="fx" id="${p}name" style="left:1018px;top:${y + 4}px;font-size:58px;font-weight:800;letter-spacing:-.03em;color:#fff">Gestionale Base</div>
        ${BY(p + 'by', 1022, y + 74)}<div class="fx pill" id="${p}url" style="left:900px;top:${y + 150}px">wolmuti.com</div>${AI(p + 'ai')}</div>`;
    },
    chiusuraAzioni(n, cue) {
      const p = 's' + n;
      return [...cue.map((q, i) => [q, 'show', p + 'abcd'[i]]),
        [cue.length ? '+0.5' : 0.4, 'show', p + 'logo'], ['+0.2', 'show', p + 'name'], ['+0.2', 'show', p + 'by'],
        ['+0.3', 'show', p + 'url'], ['+0.2', 'show', p + 'ai']];
    },
  };
})();
