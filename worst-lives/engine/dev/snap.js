// usage: node snap.js page.html out.png [t] [scale]
const { chromium } = require('playwright');
(async () => {
  const [,, page, out, t = '0', sc = '0.5'] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: +sc });
  p.on('console', m => console.log('console:', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + require('path').resolve(page)); await p.evaluate(async () => { await document.fonts.ready; });
  if (await p.evaluate(() => typeof window.renderAt === 'function')) await p.evaluate(t => window.renderAt(+t), t);
  await p.screenshot({ path: out }); await b.close();
})();
