// Render a project frame-by-frame in headless Chromium and pipe to ffmpeg.
// Frames are 9:16: --size is the width, height defaults to size*16/9 (1080 -> 1920).
// node factory/tools/render.js <slug> [--size 1080] [--fps 30] [--from 0] [--to end] [--out file.mp4]
// node factory/tools/render.js <slug> --stills 1.2,5,9.5 --size 540   -> buildings/<slug>/stills/*.jpg
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
// URL paths the page uses -> folders on disk
const MAP = { '/engine/': 'factory/engine/', '/assets/': 'factory/assets/', '/node_modules/': 'factory/node_modules/', '/projects/': 'buildings/' };
const args = process.argv.slice(2), slug = args[0];
const opt = (k, d) => { const i = args.indexOf('--' + k); return i > 0 ? args[i + 1] : d; };
const size = +opt('size', 1080), fps = +opt('fps', 30);
const height = +opt('height', Math.round(size * 16 / 9 / 2) * 2); // 9:16 portrait by default
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]); for (const [k, v] of Object.entries(MAP)) if (u.startsWith(k)) { u = '/' + v + u.slice(k.length); break; }
  const p = path.join(ROOT, u);
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size, height } });
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.goto(`http://localhost:${port}/engine/index.html?project=${slug}&size=${size}&height=${height}`);
  await page.waitForFunction('window.ready || window.loadError', null, { timeout: 120000 });
  const err = await page.evaluate('window.loadError'); if (err) { console.error(err); process.exit(1); }
  const meta = await page.evaluate('window.meta');
  fs.writeFileSync(path.join(ROOT, 'buildings', slug, 'meta.json'), JSON.stringify(meta, null, 1));
  const frame = async t => Buffer.from((await page.evaluate(t => renderAt(t), t)).split(',')[1], 'base64');
  const stills = opt('stills');
  if (stills) {
    const dir = path.join(ROOT, 'buildings', slug, 'stills'); fs.mkdirSync(dir, { recursive: true });
    for (const t of stills.split(',').map(Number)) fs.writeFileSync(path.join(dir, `t${t.toFixed(2).padStart(6, '0')}.jpg`), await frame(t));
  } else {
    const t0 = +opt('from', 0), t1 = +opt('to', meta.duration), out = opt('out', path.join(ROOT, 'buildings', slug, 'video.mp4'));
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round((t1 - t0) * fps), start = Date.now();
    for (let i = 0; i < n; i++) {
      const buf = await frame(t0 + i / fps);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 150 === 0) process.stdout.write(`frame ${i}/${n} ${((Date.now() - start) / (i + 1)).toFixed(0)}ms/f\n`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
    console.log('wrote', out, ((Date.now() - start) / 1000).toFixed(0) + 's');
  }
  const clipped = [...new Set(await page.evaluate('window.clipped || []'))].sort((a, b) => a - b);
  fs.writeFileSync(path.join(ROOT, 'buildings', slug, 'clipped.json'), JSON.stringify(clipped));
  if (clipped.length) {
    const secs = [...new Set(clipped.map(Math.floor))];
    console.log(`WARN labels/bubbles clipped at frame edge during ${secs.length}s: ${secs.join(',')}`);
  }
  await browser.close(); server.close();
})();
