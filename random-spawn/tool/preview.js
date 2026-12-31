const { chromium } = require('playwright');
(async () => {
  const [dir, outDir, frac = '0.6'] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await p.goto('file://' + dir + '/index.html'); await p.waitForTimeout(500);
  const shots = await p.evaluate(() => SHOTS);
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i]; const t = s.start + (s.end - s.start) * parseFloat(frac);
    try { await p.evaluate(t => renderFrame(t), t); } catch (e) { console.log('ERR', s.name, e.message.split('\n')[0]); }
    await p.screenshot({ path: `${outDir}/${String(i).padStart(2, '0')}_${s.name}.jpg`, type: 'jpeg', quality: 70 });
  }
  console.log(shots.length, 'shots'); await b.close();
})();
