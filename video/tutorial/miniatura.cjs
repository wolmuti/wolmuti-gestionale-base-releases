const { chromium } = require('playwright');
const D = '/home/user/gestionale-base/video/tutorial';
const [t, s, out] = ['Dal preventivo<br>alla fattura<br>elettronica', 'Preventivo → DDT → Fattura → XML', 'gb-01'];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  require('fs').writeFileSync(require('os').tmpdir() + '/gbpagina.html', `<html><head><style>
    @font-face{font-family:Inter;src:url(${D}/fonti/inter-latin.woff2) format("woff2");font-weight:100 900}
    body{margin:0;width:1920px;height:1080px;overflow:hidden;font-family:Inter,sans-serif;position:relative;
      background: radial-gradient(1300px 900px at 30% 22%, #1D8C80 0%, #0F5F57 42%, #0B2A3A 100%);}
    .dots{position:absolute;inset:0;background-image: radial-gradient(rgba(255,255,255,.07) 2px, transparent 2px); background-size: 36px 36px;}
    .w{position:absolute;left:-20px;top:170px;width:910px;height:910px;filter:drop-shadow(0 25px 30px rgba(0,0,0,.35))}
    .fx{position:absolute}.mark{width:110px;height:110px}
    .by{font-size:21px;color:#A8C9C4;font-weight:500;letter-spacing:.04em;display:flex;align-items:center;gap:9px}
    .by b{color:#E7EEF0;font-weight:650;letter-spacing:.08em;text-transform:uppercase;font-size:20px}
    .wm{width:24px;height:24px}
    .k{position:absolute;left:862px;top:300px;color:#FFD166;font-size:34px;font-weight:750;letter-spacing:.16em}
    h1{position:absolute;left:856px;top:350px;margin:0;color:#fff;font-size:118px;line-height:1.0;font-weight:820;letter-spacing:-.035em}
    .s{position:absolute;left:862px;color:#E7EEF0;font-size:42px;font-weight:600;background:rgba(5,20,28,.45);padding:10px 22px;border-radius:14px}
    .bar{position:absolute;left:862px;width:120px;height:10px;border-radius:5px;background:#FFD166}
  </style></head><body><div class="dots"></div><div id="brand"></div>
  <script>window.L=(a)=>a</script><script src="${D}/pezzi.js"></script>
  <script>const P=window.PEZZI;document.getElementById("brand").innerHTML=P.MARK("l",860,120,110)+'<div class="fx" style="left:992px;top:124px;font-size:60px;font-weight:800;letter-spacing:-.03em;color:#fff">Gestionale Base</div>'+P.BY("b",996,198)</script>
  <img class="w" src="${D}/../sorgenti/avatar/pollice.png"><div class="k">TUTORIAL</div><h1>${t}</h1><div class="bar"></div><div class="s">${s}</div></body></html>`);
  await p.goto('file://' + require('os').tmpdir() + '/gbpagina.html', { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => { const h = document.querySelector('h1').getBoundingClientRect();
    document.querySelector('.bar').style.top = (h.bottom + 30) + 'px'; document.querySelector('.s').style.top = (h.bottom + 66) + 'px'; });
  await p.screenshot({ path: require('os').tmpdir() + '/miniatura.png' });
  await b.close();
})();
