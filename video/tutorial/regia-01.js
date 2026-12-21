// Tutorial 1 «Dal preventivo alla fattura elettronica»: copioni/<lingua>/01-*.md, schermate da schermate.cjs.
// Un lavoro vero seguito dall'inizio alla fine: preventivo 3/2026 per Ferretti Costruzioni → DDT 2/2026 → fattura
// 25/2026 → XML. Le pose di Wolmuti non si scrivono qui: le sceglie tutorial.html frase per frase.
(function () {
  const P = window.PEZZI;
  const XML = `<DatiTrasmissione>
  <CodiceDestinatario>KRRH6B9</CodiceDestinatario>
</DatiTrasmissione>
<DatiGeneraliDocumento>
  <TipoDocumento>TD01</TipoDocumento>
  <Data>2026-12-21</Data>
  <Numero>25</Numero>
  <ImportoTotaleDocumento>1982.50</ImportoTotaleDocumento>
</DatiGeneraliDocumento>
<DatiDDT>
  <NumeroDDT>2</NumeroDDT>
</DatiDDT>`;

  window.SCENE_HTML = P.apertura(L('Dal preventivo alla fattura elettronica', 'From quote to electronic invoice'), [
    ['1', L('Preventivo', 'Quote')], ['2', L('Documento di trasporto', 'Delivery note')], ['3', L('Fattura elettronica', 'Electronic invoice')]]) +
    // 6 — il file XML
    `<div class="tsc" id="sc6">${P.kick('s6k', 900, 110, L('La fattura elettronica', 'The electronic invoice'))}
      <div class="code fx" id="s6code" style="left:900px;top:160px;width:960px;height:450px"><div class="tb">FatturaPA · XML</div><pre id="s6xml"></pre></div>
      ${P.chip('s6f', 900, 640, '⬇', 'IT01234567897_00001.xml')}
      <div class="fx badge" id="s6ok" style="left:1500px;top:640px">✓ ${L('Pronta per lo SDI', 'Ready for SDI')}</div>
      ${P.chip('s6a', 900, 750, '€', L('Bollo virtuale', 'Virtual stamp duty'))}
      ${P.chip('s6b', 1170, 750, '%', L('Regime forfettario', 'Flat-rate scheme'))}
      ${P.chip('s6c', 1490, 750, '⊕', L('Clienti esteri', 'Foreign customers'))}</div>` +
    P.chiusura(8, [['✓', L('Un clic per ogni passaggio', 'One click per step')], ['€', L('Niente abbonamenti', 'No subscriptions')]]);

  window.REGIA = {
    1: { tipo: 'prof', azioni: P.aperturaAzioni('oggi', ['preventivo', 'documento', 'fattura elettronica']) },
    2: { azioni: [
      [0, 'shot', 'preventivi'], ['preventivi', 'ring', 'menu'], ['premi', 'cur', 'nuovo'], ['+0.1', 'unring'], ['+0.1', 'ring', 'nuovo'],
      ['nuovo preventivo', 'click'], ['+0.35', 'unring'], ['+0', 'shot', 'prev-0', 0.3],
      ['scegli il cliente', 'cur', 'cliente'], ['+0.4', 'click'], ['+0.2', 'type', 'prev-1', 'cliente', 0.5], ['+0.2', 'ring', 'cliente'],
      ['aggiungi le righe', 'unring'], ['+0', 'cur', 'prev-2.articolo'], ['+0', 'shot', 'prev-1', 0],
      ["l'articolo", 'click'], ['+0.1', 'shot', 'prev-2', 0.3], ['+0.2', 'ring', 'riga1'],
      ['descrizione', 'cam', 1.2, ['prev-2.riga1', 'prev-2.totali']],
      ['i totali', 'unring'], ['+0', 'shot', 'prev-3', 0.45], ['+0.1', 'cam', 1.35, ['prev-3.righe', 'prev-3.totali']],
      ['mentre scrivi', 'ring', 'totale'], ['fine', 'hidecur'],
    ] },
    3: { azioni: [
      [0, 'shot', 'prev-3'], ['accetta', 'cur', 'ddt'], ['premi', 'ring', 'ddt'], ['crea ddt', 'click'], ['+0.3', 'unring'],
      ['+0', 'shot', 'ddt-0', 0.35], ['righe passano', 'ring', 'righe'], ['con causale', 'unring'],
      ['+0', 'shot', 'ddt-1', 0.35], ['+0', 'cam', 1.2, ['ddt-1.causale', 'ddt-1.porto']], ['+0.2', 'ring', 'causale'],
      ['colli', 'ring', 'colli'], ['porto', 'ring', 'porto'],
      ['magazzino', 'unring'], ['+0', 'cam', 1, 'top', 0.5], ['+0', 'shot', 'movimenti', 0.4], ['+0.3', 'ring', ['primo', 'secondo']],
      ['fine', 'hidecur'],
    ] },
    4: { azioni: [
      [0, 'shot', 'ddt-1'], ['dal ddt', 'cur', 'fattura'], ['+0.2', 'ring', 'fattura'], ['crea fattura', 'click'], ['+0.3', 'unring'],
      ['+0', 'shot', 'fatt-0', 0.35], ['numero', 'ring', 'numero'], ['scadenza', 'ring', ['pagamento', 'scadenza']],
      ['finisce', 'unring'], ['+0', 'shot', 'scadenzario', 0.4], ['scadenzario', 'ring', [[249, 624, 1162, 36]]],
      ['merce', 'note', '✓', L('Il magazzino l’ha già scaricato il DDT', 'The delivery note already took it out of stock')], ['fine', 'hidecur'],
    ] },
    5: { azioni: [
      [0, 'shot', 'fatt-0'], ['premi', 'cur', 'xml'], ['genera', 'ring', 'xml'], ['fatturapa', 'click'], ['+0.4', 'unring'],
      ['controlla', 'note', '✓', L('Partita IVA, indirizzi, codice destinatario, IVA', 'VAT number, addresses, recipient code, VAT')],
      ['se manca', 'unnote'], ['+0', 'shot', 'xml-errore', 0.3], ['+0.2', 'cam', 1.15, 'errore'], ['+0.3', 'ring', 'errore'], ['fine', 'hidecur'],
    ] },
    6: { tipo: 'prof', azioni: [
      [0.2, 'show', 's6k'], ['+0.1', 'show', 's6code'], ['+0.3', 'typetext', 's6xml', XML, 3.2],
      ['nome giusto', 'show', 's6f'], ['sdi', 'show', 's6ok'], ['bollo', 'show', 's6a'], ['forfettario', 'show', 's6b'], ['esteri', 'show', 's6c'],
    ] },
    7: { azioni: [
      [0, 'shot', 'xml-ok'], ['per inviarla', 'cam', 1.15, 'avviso'], ['+0.2', 'ring', 'avviso'],
      ['gratis', 'note', '1', L('Portale «Fatture e Corrispettivi»: gratis', '«Fatture e Corrispettivi» portal: free')],
      ['intermediario', 'note', '2', L('Oppure il tuo intermediario', 'Or your intermediary')],
      ['segna lo stato', 'unnote'], ['+0', 'unring'], ['+0', 'cam', 1.6, 'sdi'], ['+0.3', 'cur', 'sdi'], ['+0.2', 'ring', 'sdi'],
      ['inviata', 'click'], ['+0.1', 'shot', 'sdi-inviata', 0.25], ['consegnata', 'click'], ['+0.1', 'shot', 'sdi-consegnata', 0.25],
      ['scartata', 'note', '!', L('Scartata? Correggi e genera di nuovo', 'Rejected? Fix it and generate again')], ['fine', 'hidecur'],
    ] },
    8: { tipo: 'prof', azioni: P.chiusuraAzioni(8, ['un clic', 'niente abbonamenti']) },
  };
})();
