// Parallel frame renderer: node render.js <episode_dir> [--fps 30] [--workers 4] [--from s --to s] [--out file] [--still t1,t2,..]
// [--html page.html] renders with another engine page (e.g. chess/engine/index.html); episodes live in <page dir>/../episodes.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2); const ep = path.resolve(args[0]);
const opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : undefined; };
const FPS = +(opt('fps') || 30), WORKERS = +(opt('workers') || 4);
const build = path.join(ep, 'build'); fs.mkdirSync(build, { recursive: true });
fs.writeFileSync(path.join(build, 'words.js'), 'window.WORDS_DATA=' + fs.readFileSync(path.join(build, 'words.json'), 'utf8'));
const HTML = opt('html') ? path.resolve(opt('html')) : path.join(__dirname, 'index.html');
const url = 'file://' + HTML + '?ep=' + encodeURIComponent(path.relative(path.join(path.dirname(HTML), '..', 'episodes'), ep));

async function open(browser) {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); });
  p.on('console', m => { if (/WARN|Error/.test(m.text())) console.log('page:', m.text()); });
  await p.goto(url); await p.waitForFunction(() => window.READY === true); await p.evaluate(() => document.fonts.ready);
  return p;
}

(async () => {
  const browser = await chromium.launch({ args: ['--disable-gpu', '--font-render-hinting=none'] });
  const p0 = await open(browser);
  const cues = await p0.evaluate(() => window.cues());
  fs.writeFileSync(path.join(build, 'cues.json'), JSON.stringify(cues, null, 1));
  const stills = opt('still');
  if (stills) {
    const dir = path.join(build, 'stills'); fs.mkdirSync(dir, { recursive: true });
    for (const t of stills.split(',').map(Number)) { await p0.evaluate(t => renderAt(t), t); await p0.screenshot({ path: path.join(dir, `t${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 80 }); }
    console.log('stills ->', dir); await browser.close(); return;
  }
  const from = +(opt('from') || 0), to = +(opt('to') || cues.duration);
  const N = Math.round((to - from) * FPS);
  console.log(`Rendering ${N} frames @${FPS}fps with ${WORKERS} workers (${(to - from).toFixed(1)}s)`);
  const t0 = Date.now(); let done = 0;
  const per = Math.ceil(N / WORKERS);
  const parts = [];
  await Promise.all([...Array(WORKERS)].map(async (_, w) => {
    const a = w * per, b = Math.min(N, a + per); if (a >= b) return;
    const p = w === 0 ? p0 : await open(browser);
    const file = path.join(build, `part_${w}.mp4`); parts[w] = file;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), file]);
    for (let f = a; f < b; f++) {
      const t = from + f / FPS;
      await p.evaluate(t => renderAt(t), t);
      const buf = await p.screenshot({ type: 'jpeg', quality: 93 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      done++;
      if (done % 150 === 0) { const el = (Date.now() - t0) / 1000; console.log(`  ${done}/${N} frames, ${(done / el).toFixed(1)} fps, eta ${((N - done) / (done / el)).toFixed(0)}s`); }
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }));
  await browser.close();
  const list = path.join(build, 'parts.txt');
  fs.writeFileSync(list, parts.filter(Boolean).map(f => `file '${f}'`).join('\n'));
  const out = opt('out') || path.join(build, 'video_silent.mp4');
  await new Promise(r => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], { stdio: 'inherit' }).on('close', r));
  console.log('video ->', out, `in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})();
