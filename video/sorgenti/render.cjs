const { chromium } = require('playwright');
const fs = require('fs');
const dir = __dirname;
let html = fs.readFileSync(dir + '/comp.html', 'utf8')
  .replace('__WORDS__', fs.readFileSync(dir + '/words.json', 'utf8'))
  .replace('__XML__', JSON.stringify(fs.readFileSync(dir + '/xml.html', 'utf8')));
fs.writeFileSync(dir + '/comp.built.html', html);
const mode = process.argv[2] || 'test';
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.goto('file://' + dir + '/comp.built.html'); await p.waitForTimeout(800);
  if (mode === 'test') {
    const ts = (process.argv[3] || '2,10,16,20,23.5,25.5,30,33.5,36.5,39,45,49').split(',').map(Number);
    for (const t of ts) { await p.evaluate(t => window.render(t), t); await p.screenshot({ path: `${dir}/test_${t}.png` }); }
  } else {
    fs.mkdirSync(dir + '/frames', { recursive: true });
    const fps = 30, dur = Number(process.argv[3] || 52.5);
    for (let f = 0; f < Math.ceil(dur * fps); f++) {
      await p.evaluate(t => window.render(t), f / fps);
      await p.screenshot({ path: `${dir}/frames/f${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
    }
  }
  await b.close();
})();
