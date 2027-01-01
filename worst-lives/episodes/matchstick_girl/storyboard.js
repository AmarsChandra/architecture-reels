// THE MATCH GIRL (matchstick_girl) — storyboard.
// Bryant & May match factory, Fairfield Works, Bow, East London, 1888. Girls and women (many 13-15) stood all day
// packing and cutting down matches made with white phosphorus; pay of ~4-8 shillings a week was cut by fines
// (talking, dirty/bare feet, dropping matches, lateness = locked out for half a day). No separate eating room, so
// food picked up phosphorus. "Phossy jaw": phosphorus necrosis of the jaw: toothache, swelling, stinking abscesses,
// the bone glowing greenish in the dark; workers were told to have teeth pulled or be dismissed. In 1882 a Gladstone
// statue was put up in Bow; popular account: a shilling was docked from the girls' wages and at the unveiling
// girls cut their arms and let blood drip on the plinth. June 1888: Annie Besant, "White Slavery in London"
// (The Link). Bosses tried to make workers sign a denial; a worker was dismissed; ~1,400 walked out (July 1888).
// About two weeks later the firm gave in (fines abolished, eating room). White phosphorus banned in the UK from 1910.
// The statue still stands at Bow Church; its hands are regularly painted red.
// All episode-only art lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART (Victorian East London)
// =====================================================================
const MG = {
  brick: '#9c4a34', brickD: '#5a2618', brickY: '#b8875a', stone: '#d8ccb4', stoneD: '#8a806e',
  slate: '#4a5260', slateD: '#2e343e', wood: '#7a4a2a', woodD: '#4a2a16', woodL: '#a8703e',
  glow: '#b6ff6a', glowD: '#5fd43a', fume: '#d8e68a', statue: '#9a978e', statueD: '#6a675f',
};
const MGTXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
let _mgId = 0;

function mgBricks(x, y, w, h, col, o = {}) {
  const id = 'mgb' + (_mgId++), bw = o.bw || 64, bh = o.bh || 28, m = o.mortar || shade(col, -.38);
  return `<defs><pattern id="${id}" width="${bw}" height="${bh * 2}" patternUnits="userSpaceOnUse" x="${o.px ?? x}" y="${o.py ?? y}"><rect width="${bw}" height="${bh * 2}" fill="${col}"/>`
    + `<rect x="3" y="3" width="${bw / 2 - 6}" height="${bh - 8}" fill="${shade(col, .07)}" opacity=".5"/><rect x="${bw / 2 + 3}" y="${bh + 3}" width="${bw / 2 - 6}" height="${bh - 8}" fill="${shade(col, -.06)}" opacity=".5"/>`
    + `<path d="M0,${bh} L${bw},${bh} M0,${bh * 2} L${bw},${bh * 2} M${bw / 2},0 L${bw / 2},${bh} M0,${bh} L0,${bh * 2} M${bw},${bh} L${bw},${bh * 2}" stroke="${m}" stroke-width="${o.mw || 4}" opacity="${o.mo ?? .75}"/></pattern></defs>`
    + rect(x, y, w, h, `url(#${id})`, o.extra || '');
}
function mgSmoke(x, y, s = 1, t = 0, seed = 1, col = '#8a8478', op = .55) {
  const R = rng(seed); let o = '';
  for (let i = 0; i < 6; i++) { const q = ((t * .28 + R()) % 1); o += circ((R() - .5) * 50 + q * 120, -q * 380, 26 + q * 60, col, `opacity="${op * (1 - q)}"`); }
  return g(o, `translate(${x},${y}) scale(${s})`);
}
function mgSkyline(y, col, seed = 3, o = {}) {
  const R = rng(seed); let h = '', x = -220;
  while (x < W + 220) {
    const w = 120 + R() * 140, top = y - 80 - R() * 140;
    h += path(`M${x},${y} L${x},${top + 40} L${x + w / 2},${top} L${x + w},${top + 40} L${x + w},${y}Z`, col);
    const cx = x + 20 + R() * (w - 60); h += rect(cx, top - 30 - R() * 40, 34, 120, col) + rect(cx - 4, top - 40 - R() * 30, 42, 14, col);
    if (o.smoke) h += mgSmoke(cx + 17, top - 50, .5, o.t || 0, Math.floor(x), o.smokeCol || '#8e8676', .35);
    x += w - 4;
  }
  return h + rect(-200, y, W + 400, 600, col);
}
function mgSky(time) {
  if (time === 'night') return sky([[0, '#0c0e1e'], [.6, '#1a1c30'], [1, '#262436']]);
  if (time === 'dawn') return sky([[0, '#3a3c4e'], [.6, '#6e6a72'], [1, '#a89c90']]);   // cold, grey pre-dawn
  if (time === 'modern') return sky([[0, '#7ab8e8'], [1, '#d8ecf4']]);
  return sky([[0, '#8a8676'], [.6, '#b0a68c'], [1, '#cfc2a0']]); // smoggy day
}
function mgFog(t, y0 = 900, op = .5, seed = 4) { // drifting fog banks
  const R = rng(seed); let s = '';
  for (let i = 0; i < 9; i++) { const y = y0 + R() * 900, w = 500 + R() * 500, x = ((R() * 1600 + t * (18 + R() * 20)) % 1900) - 500; s += ell(x, y, w, 70 + R() * 50, '#d8d6cc', `opacity="${op * (.35 + R() * .4)}"`); }
  return s;
}
function mgFumes(t, op = .5, seed = 6, y0 = 500) { // sickly yellow-green phosphorus haze wisps
  const R = rng(seed); let s = '';
  for (let i = 0; i < 12; i++) {
    const x = ((R() * 1400 + t * (14 + R() * 18)) % 1600) - 250, y = y0 + R() * 1000 + Math.sin(t * .8 + i) * 30;
    s += path(`M${x - 200},${y} Q${x - 100},${y - 40} ${x},${y} T${x + 200},${y}`, 'none', `stroke="${MG.fume}" stroke-width="${30 + R() * 30}" stroke-linecap="round" opacity="${op * (.25 + R() * .3)}"`);
  }
  return s;
}
function mgArchWin(x, y, w, h, col = '#a8b0a8', frame = '#e8e0cc') {
  return path(`M${x},${y + h} L${x},${y + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w},${y + w / 2} L${x + w},${y + h}Z`, col, `stroke="${frame}" stroke-width="10"`)
    + stroke(`M${x + w / 2},${y} L${x + w / 2},${y + h} M${x},${y + h * .5} L${x + w},${y + h * .5}`, frame, 6);
}
function mgGasLamp(x, y, t, s = 1) {
  const f = 1 + .08 * Math.sin(t * 13 + x);
  return g(stroke('M0,-120 L0,-30', '#2a2420', 8) + path('M-26,-30 L26,-30 L18,20 L-18,20Z', '#f6d67a', 'stroke="#2a2420" stroke-width="6"') + ell(0, -4, 10 * f, 16 * f, '#fff3c4') + circ(0, -4, 110, '#ffd36b', 'opacity=".12"'), `translate(${x},${y}) scale(${s})`);
}
function mgMatchPile(x, y, s = 1, seed = 2, n = 26) { // loose matches heaped on a bench
  const R = rng(seed); let h = '';
  for (let i = 0; i < n; i++) { const mx = (R() - .5) * 220, my = -R() * 40, a = (R() - .5) * 50; h += g(rect(-44, -4, 88, 8, '#e8cf98', 'stroke="#a8884a" stroke-width="2"') + ell(46, 0, 11, 8, i % 4 ? '#d8d2b8' : '#c9302c', 'stroke="#6a5a3a" stroke-width="2"'), `translate(${mx},${my}) rotate(${a})`); }
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function mgBox(x, y, s = 1, rot = 0) { // a matchbox with a loud label
  return g(rect(-70, -40, 140, 80, '#e8c23a', 'rx="6" stroke="#6a4a12" stroke-width="5"') + rect(-56, -28, 112, 56, '#2a5aa0', 'rx="4"') + circ(0, 0, 20, '#c9302c', 'stroke="#f7f0e2" stroke-width="4"') + rect(-70, 26, 140, 14, '#7a4a2a'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function mgBench(y, t, o = {}) { // long workbench in the foreground (drawn in FRONT of the actors)
  let s = rect(-200, y, W + 400, 44, MG.woodL, `stroke="${MG.woodD}" stroke-width="7"`) + rect(-200, y + 44, W + 400, H - y, MG.wood, `stroke="${MG.woodD}" stroke-width="6"`);
  for (let i = 0; i < 6; i++) s += stroke(`M-200,${y + 90 + i * 60} L1300,${y + 90 + i * 60}`, MG.woodD, 4, 'opacity=".45"');
  if (o.matches !== false) s += mgMatchPile(o.mx ?? 250, y + 6, 1.1, 3) + mgMatchPile(o.mx2 ?? 850, y + 6, 1.0, 8);
  if (o.boxes !== false) for (let i = 0; i < (o.nb ?? 4); i++) s += mgBox(760 + (i % 2) * 150 + (o.bx || 0), y - 30 - Math.floor(i / 2) * 76, .9);
  if (o.fumes) s += mgFumes(t, o.fumes, 11, y - 400);
  return s;
}
function mgCoin(s = 1, txt = '1s') { return g(circ(0, 0, 34, '#d8dde2', 'stroke="#7a8088" stroke-width="5"') + circ(0, 0, 24, 'none', 'stroke="#f4f6f8" stroke-width="3"') + MGTXT(0, 12, 30, '#5a6068', txt), `scale(${s})`); }
function mgStamp(x, y, t, t0, rot = -12, txt = 'FINED', s = 1) { // red rubber stamp slammed onto the screen
  if (t < t0) return '';
  const k = clamp((t - t0) / .18), sc = lerp(2.2, 1, Ease.out(k));
  return g(rect(-210, -80, 420, 160, 'none', 'rx="18" stroke="#e8253a" stroke-width="14"') + MGTXT(0, 44, 130, '#e8253a', txt, 'letter-spacing="6"'), `translate(${x},${y}) rotate(${rot}) scale(${s * sc})`, `opacity="${.92 * clamp(k * 2)}"`);
}
function mgCount(t, t0, dur, from, to, x, y, s = 1, pre = '', post = '', col = '#fff') {
  if (t < t0) return '';
  const k = Ease.out(clamp((t - t0) / dur)), n = Math.round(lerp(from, to, k)), sc = s * Ease.back(clamp((t - t0) / .3));
  return g(MGTXT(0, 0, 170, col, pre + n.toLocaleString('en-US') + post, 'stroke="#2a1a10" stroke-width="22" paint-order="stroke"'), `translate(${x},${y}) scale(${sc})`);
}
function mgFlyCoin(t, t0, x0, y0, x1, y1, dur = .7, s = 1) {
  const q = (t - t0) / dur; if (q < 0 || q > 1) return '';
  const x = lerp(x0, x1, q), y = lerp(y0, y1, q) - Math.sin(q * Math.PI) * 260;
  return g(mgCoin(s), `translate(${x},${y}) rotate(${q * 540})`);
}
function mgPlinth(x, y, s = 1, o = {}) { // stone pedestal, origin = ground centre; top at local y -520
  let h = rect(-250, -60, 500, 60, MG.stone, `stroke="${MG.stoneD}" stroke-width="6"`) + rect(-200, -470, 400, 410, '#cfc3aa', `stroke="${MG.stoneD}" stroke-width="6"`)
    + rect(-230, -520, 460, 56, MG.stone, `stroke="${MG.stoneD}" stroke-width="6"`) + rect(-200, -470, 60, 410, '#000', 'opacity=".06"');
  h += MGTXT(0, -260, 78, '#6a604e', 'GLADSTONE', 'letter-spacing="4"');
  const b = clamp(o.blood || 0);
  if (b > 0) { const R = rng(9); for (let i = 0; i < 9; i++) { const px = -170 + R() * 340, len = (60 + R() * 220) * b; h += stroke(`M${px},-464 L${px},${-464 + len}`, '#b81c24', 14 + R() * 8) + circ(px, -464 + len, 10, '#b81c24'); } h += rect(-230, -520, 460, 14, '#b81c24', `opacity="${.8 * b}"`); }
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function mgChurch(x, y, s = 1, col = '#c8c0ac') { // Bow Church: squat stone tower + nave
  let h = rect(-380, -300, 480, 300, col, `stroke="${shade(col, -.3)}" stroke-width="6"`) + path('M-400,-300 L-140,-430 L120,-300Z', MG.slate, `stroke="${MG.slateD}" stroke-width="6"`);
  h += rect(80, -620, 240, 620, shade(col, -.05), `stroke="${shade(col, -.3)}" stroke-width="6"`);
  for (let i = 0; i < 6; i++) h += rect(80 + i * 42, -650, 26, 34, shade(col, -.05), `stroke="${shade(col, -.3)}" stroke-width="4"`);
  h += mgArchWin(160, -520, 80, 140, '#3e4a5c', shade(col, .2)) + mgArchWin(-320, -240, 70, 150, '#3e4a5c', shade(col, .2)) + mgArchWin(-160, -240, 70, 150, '#3e4a5c', shade(col, .2));
  h += path('M160,-130 L160,-60 A40,40 0 0 1 240,-60 L240,0 L160,0Z', '#4a2a16');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function mgGirl(seed) { // random matchgirl for crowds
  const R = rng(seed * 7 + 3);
  const hairs = ['bob', 'updo', 'bob', 'long'], cols = ['#5a3a22', '#2a1d17', '#8a5a2b', '#3b2a1e', '#a0522d'];
  const robes = ['#5a4a5a', '#4a5260', '#6a4a3a', '#5a5a4a', '#7a3a3a'], shawls = ['#7a5a3a', '#8a4a3a', '#4a6a5a', '#6a5a7a', '#8a7a4a'];
  return { outfit: 'shawl', hair: hairs[Math.floor(R() * 4)], hairColor: cols[Math.floor(R() * 5)], robe: robes[Math.floor(R() * 5)], shawlCol: shawls[Math.floor(R() * 5)], apron: '#cfc3aa', thin: .3, hat: R() > .55 ? 'bonnet' : null, barefoot: R() > .5, seed };
}

// ---------- hats / beards / eyes ----------
const _mgHat = hat;
hat = (o, r) => {
  if (o.hat === 'tophat') {
    const c = o.hatCol || '#1e1c1e', d = shade(c, .28);
    return ell(0, -r * .6, r * 1.15, r * .2, c, `stroke="${d}" stroke-width="5"`)
      + path(`M${-r * .68},${-r * .64} L${-r * .78},${-r * 1.78} Q0,${-r * 1.9} ${r * .78},${-r * 1.78} L${r * .68},${-r * .64}Z`, c, `stroke="${d}" stroke-width="5"`)
      + rect(-r * .7, -r * .9, r * 1.4, r * .16, o.band || shade(c, .18));
  }
  if (o.hat === 'flatcap') {
    const c = o.hatCol || '#3a3430', d = shade(c, -.35);
    return path(`M${-r * 1.0},${-r * .25} Q${-r * 1.05},${-r * 1.15} 0,${-r * 1.12} Q${r * 1.1},${-r * 1.08} ${r * 1.05},${-r * .3} Q${r * 1.5},${-r * .22} ${r * 1.35},${-r * .1} Q0,${-r * .2} ${-r * 1.0},${-r * .25}Z`, c, `stroke="${d}" stroke-width="5"`) + circ(0, -r * 1.08, r * .1, d);
  }
  if (o.hat === 'bonnet') { // cheap feathered straw hat the matchgirls loved
    const c = o.hatCol || '#5a4a5a', d = shade(c, -.35);
    return ell(0, -r * .72, r * 1.2, r * .22, c, `stroke="${d}" stroke-width="5"`) + path(`M${-r * .72},${-r * .75} Q${-r * .7},${-r * 1.35} 0,${-r * 1.35} Q${r * .7},${-r * 1.35} ${r * .72},${-r * .75}Z`, c, `stroke="${d}" stroke-width="5"`)
      + path(`M${r * .3},${-r * 1.2} Q${r * 1.2},${-r * 1.9} ${r * 1.35},${-r * 1.1} Q${r * .9},${-r * 1.4} ${r * .35},${-r * 1.05}Z`, '#f1ece1', 'stroke="#b8ae9a" stroke-width="4"');
  }
  return _mgHat(o, r);
};
const _mgBeard = beard;
beard = (o, r) => {
  if (o.beard === 'chops') { const c = o.hairColor || '#e8e4dc'; return path(`M${-r * .98},${-r * .3} Q${-r * 1.08},${r * .5} ${-r * .6},${r * .75} Q${-r * .5},${r * .3} ${-r * .72},${-r * .3}Z`, c, `stroke="${shade(c, -.2)}" stroke-width="4"`) + path(`M${r * .98},${-r * .3} Q${r * 1.08},${r * .5} ${r * .6},${r * .75} Q${r * .5},${r * .3} ${r * .72},${-r * .3}Z`, c, `stroke="${shade(c, -.2)}" stroke-width="4"`); }
  if (o.beard === 'stubble') { let s = ''; const R = rng(7); for (let i = 0; i < 26; i++) { const a = Math.PI * (.15 + R() * .7), rr = r * (.6 + R() * .3); s += circ(Math.cos(a) * rr, Math.sin(a) * rr * .9 + r * .05, 3.2, '#3a2a22', 'opacity=".6"'); } return s; }
  if (o.beard === 'mutton') { const c = o.hairColor || '#3b2a1e'; return path(`M${-r * .98},${-r * .3} Q${-r * 1.0},${r * .7} ${-r * .3},${r * .55} Q0,${r * .4} ${r * .3},${r * .55} Q${r * 1.0},${r * .7} ${r * .98},${-r * .3} Q${r * .7},${r * .25} ${r * .25},${r * .35} Q0,${r * .28} ${-r * .25},${r * .35} Q${-r * .7},${r * .25} ${-r * .98},${-r * .3}Z`, c); }
  return _mgBeard(o, r);
};
const _mgEyes = eyes;
eyes = (o, r) => {
  if (o.statue) { const ex = r * .38, ey = -r * .08; return [-ex, ex].map(x => circ(x, ey, r * .2, shade(MG.statue, .12), `stroke="${MG.statueD}" stroke-width="5"`)).join('') + stroke(`M${-ex - 22},${ey - 32} L${-ex + 20},${ey - 24} M${ex + 22},${ey - 32} L${ex - 20},${ey - 24}`, MG.statueD, 7); }
  return _mgEyes(o, r);
};
const _mgHairF = hairFront;
hairFront = (o, r) => (o.hair === 'bald' && o.beard === 'chops') ? stroke(`M${-r * .95},${-r * .1} Q${-r * .9},${-r * .55} ${-r * .6},${-r * .72} M${r * .95},${-r * .1} Q${r * .9},${-r * .55} ${r * .6},${-r * .72}`, o.hairColor || '#cfcac0', 14) : _mgHairF(o, r);

// phossy jaw: swelling, stink, tears and the green glow live on the head
const _mgHead = head;
head = o => {
  let s = _mgHead(o);
  const r = 100, sw = clamp(o.swell || 0), gl = clamp(o.glow || 0);
  if (sw > 0) {
    const sk = shade(o.skin || SKIN, -(o.thin || 0) * .35);
    s += ell(r * .5, r * .5, r * .42 * sw, r * .34 * sw, mixC(sk, '#d86a5a', .45), `stroke="${shade(sk, -.3)}" stroke-width="4"`) + ell(r * .42, r * .42, r * .12 * sw, r * .08 * sw, '#fff', 'opacity=".3"');
  }
  if (o.stink) { const t = o.t || 0; for (let i = 0; i < 3; i++) s += stroke(`M${-r * .4 + i * r * .35},${r * .9} q${-14},${-30} 0,${-60} q14,${-30} 0,${-60}`, '#8fb83a', 7, `opacity="${.7 * Math.abs(Math.sin(t * 2 + i))}" transform="translate(0,${-((t * 60 + i * 30) % 60)})"`); }
  if (o.tears) { const t = o.t || 0; for (const sd of [-1, 1]) { const q = ((t * 1.2 + (sd > 0 ? .5 : 0)) % 1); s += path('M0,-14 Q10,2 0,12 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${sd * r * .45},${r * .15 + q * r * .7})" opacity="${1 - q}"`); } }
  if (gl > 0) {
    const t = o.t || 0, p = 1 + .08 * Math.sin(t * 5);
    s += ell(0, r * .55, r * 1.25 * p, r * .75 * p, MG.glow, `opacity="${.13 * gl}"`) + ell(0, r * .55, r * .95 * p, r * .52 * p, MG.glow, `opacity="${.18 * gl}"`);
    const jaw = `M${-r * .9},${r * .05} L${-r * .78},${r * .62} Q${-r * .5},${r * 1.05} 0,${r * 1.08} Q${r * .5},${r * 1.05} ${r * .78},${r * .62} L${r * .9},${r * .05}`;
    s += stroke(jaw, MG.glow, 18, `opacity="${.9 * gl}"`) + stroke(jaw, '#f4ffd8', 6, `opacity="${gl}"`);
    s += ell(r * .55, r * .62, r * .3 * p, r * .26 * p, MG.glow, `opacity="${.55 * gl}"`) + ell(r * .55, r * .62, r * .14, r * .12, '#f4ffd8', `opacity="${.8 * gl}"`);
  }
  return s;
};
function mixC(a, b, k) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); }

// ---------- outfits ----------
OUTFITS.coat = { robe: '#2e2a28', belt: '#2e2a28' };
OUTFITS.frock = { robe: '#24242c', belt: '#24242c' };
OUTFITS.shawl = { robe: '#5a4a5a', belt: '#5a4a5a' };
OUTFITS.stone = { robe: MG.statue, belt: MG.statue };
OUTFITS.blackdress = { robe: '#2a2630', belt: '#2a2630' };
const MG_OUTS = ['coat', 'frock', 'shawl', 'stone', 'blackdress'];
const _mgBody = body;
body = o => {
  const out = o.outfit;
  let s;
  if (!MG_OUTS.includes(out)) s = _mgBody(o);
  else {
    const def = OUTFITS[out], robe = o.robe || def.robe, top = -300;
    const sw = 72 * (1 - (o.thin || 0) * .22), hw = 98 * (1 - (o.thin || 0) * .22);
    const skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
    s = _mgBody({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt, sleeve: o.sleeve || robe });
    const D = shade(robe, -.32), hideBelt = () => rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, robe);
    const arms = () => arm([-sw + 8, top + 34], handPositions(o)[0], o.sleeve || robe, skin) + arm([sw - 8, top + 34], handPositions(o)[1], o.sleeve || robe, skin);
    if (out === 'coat') {
      s += hideBelt() + path(`M${-sw + 4},${top + 6} L-16,${top + 20} L-30,${top + 150} L${-sw - 6},${top + 120}Z M${sw - 4},${top + 6} L16,${top + 20} L30,${top + 150} L${sw + 6},${top + 120}Z`, shade(robe, .14), `stroke="${D}" stroke-width="4"`);
      for (let i = 0; i < 4; i++) s += circ(-34, top + 170 + i * 30, 6, '#8a7a5a') + circ(34, top + 170 + i * 30, 6, '#8a7a5a');
      s += path(`M-30,${top} Q0,${top + 30} 30,${top} L14,${top + 50} L0,${top + 36} L-14,${top + 50}Z`, o.kerchief || '#a83a2a', `stroke="${shade(o.kerchief || '#a83a2a', -.3)}" stroke-width="3"`);
      s += arms();
    }
    if (out === 'frock' || out === 'stone') {
      const vest = o.vest || (out === 'stone' ? shade(MG.statue, .08) : '#8a6a3a'), cr = out === 'stone' ? shade(MG.statue, .18) : '#f7f4ec';
      s += hideBelt() + path(`M-30,${top + 4} L30,${top + 4} L24,${top + 200} L-24,${top + 200}Z`, vest, `stroke="${shade(vest, -.3)}" stroke-width="4"`);
      for (let i = 0; i < 4; i++) s += circ(0, top + 80 + i * 32, 5, out === 'stone' ? MG.statueD : '#e8d8a0');
      s += path(`M-28,${top} Q0,${top + 24} 28,${top} Q20,${top + 60} 0,${top + 70} Q-20,${top + 60} -28,${top}Z`, cr, `stroke="${shade(cr, -.2)}" stroke-width="3"`);
      if (o.watch) s += stroke(`M-24,${top + 120} Q0,${top + 150} 24,${top + 110}`, '#e8c23a', 5);
      s += arms();
    }
    if (out === 'shawl') {
      s += rect(-hw * .62, top + 150, hw * 1.24, 136, o.apron || '#cfc3aa', `rx="8" stroke="${shade(o.apron || '#cfc3aa', -.25)}" stroke-width="4"`);
      if (o.apronDirt !== false) { const R = rng(hash(String(o.seed || 1))); for (let i = 0; i < 4; i++) s += ell((R() - .5) * 90, top + 180 + R() * 90, 14, 9, '#6a5a3a', 'opacity=".35"'); }
      s += path(`M${-sw - 10},${top + 8} Q0,${top + 60} ${sw + 10},${top + 8} L0,${top + 170}Z`, o.shawlCol || '#7a5a3a', `stroke="${shade(o.shawlCol || '#7a5a3a', -.3)}" stroke-width="4"`);
      s += stroke(`M${-sw + 4},${top + 30} L-10,${top + 150} M${sw - 4},${top + 30} L10,${top + 150}`, shade(o.shawlCol || '#7a5a3a', -.2), 3, 'opacity=".6"');
      s += arms();
    }
    if (out === 'blackdress') {
      s += hideBelt() + path(`M-26,${top} Q0,${top + 20} 26,${top} L20,${top + 40} L-20,${top + 40}Z`, '#f1ece1') + circ(0, top + 46, 9, '#c9a043');
      s += arms();
    }
  }
  if (o.barefoot) { const sk = shade(o.skin || SKIN, -.08); s += ell(-30, -8, 28, 13, sk, `stroke="${shade(sk, -.3)}" stroke-width="3"`) + ell(30, -8, 28, 13, sk, `stroke="${shade(sk, -.3)}" stroke-width="3"`) + ell(-36, -4, 14, 6, '#4a3a2a', 'opacity=".55"') + ell(26, -4, 16, 6, '#4a3a2a', 'opacity=".55"'); }
  if (o.redHands) { const [a, b] = handPositions(o); s += circ(a[0], a[1], 24, '#c81e28', 'stroke="#7a0e14" stroke-width="4"') + circ(b[0], b[1], 24, '#c81e28', 'stroke="#7a0e14" stroke-width="4"') + stroke(`M${b[0] - 6},${b[1] + 20} L${b[0] - 8},${b[1] + 50} M${b[0] + 10},${b[1] + 18} L${b[0] + 10},${b[1] + 36}`, '#c81e28', 7); }
  return s;
};

// ---------- held props ----------
const _mgProps = propsSvg;
propsSvg = (o, front) => {
  let s = _mgProps(o, front);
  if (!front) return s;
  const P = o.props || [], [h0, h1] = handPositions(o), t = o.t || 0;
  const mid = [(h0[0] + h1[0]) / 2, Math.min(h0[1], h1[1])];
  if (P.includes('matchbox')) s += mgBox(mid[0], mid[1] - 10, 1, Math.sin(t * 9) * 4);
  if (P.includes('bread')) s += g(ell(0, 0, 66, 36, '#c99a5a', 'stroke="#7a5228" stroke-width="5"') + ell(-14, -12, 28, 9, '#e8c48a', 'opacity=".8"') + (o.poisonBread ? [[-30, -6], [10, 8], [30, -14], [-8, 14], [22, 14]].map(([x, y]) => circ(x, y, 7, MG.glow, 'stroke="#5fa02a" stroke-width="2"')).join('') : ''), `translate(${mid[0]},${mid[1] + (o.pose === 'chew' ? 60 : -10)})`);
  if (P.includes('pliers')) s += g(stroke('M0,0 L-14,120 M0,0 L14,120', '#5a6068', 14) + path('M-10,-8 L-4,-70 L4,-70 L10,-8Z', '#7a8088', 'stroke="#3a4048" stroke-width="4"') + circ(0, 0, 10, '#3a4048'), `translate(${h1[0]},${h1[1]}) rotate(${o.plierRot ?? 160})`);
  if (P.includes('paper')) s += g(rect(-120, -150, 240, 300, '#f1e6c8', 'stroke="#8a7a5a" stroke-width="5"') + MGTXT(0, -102, 36, '#2a2420', 'THE LINK') + stroke('M-100,-88 L100,-88', '#2a2420', 4) + MGTXT(0, -40, 42, '#c9302c', 'WHITE') + MGTXT(0, 6, 42, '#c9302c', 'SLAVERY') + MGTXT(0, 48, 30, '#2a2420', 'IN LONDON') + stroke('M-96,78 L96,78 M-96,100 L96,100 M-96,122 L60,122', '#a09070', 5), `translate(${mid[0] + (o.paperX || 0)},${mid[1] - 110 + (o.paperY || 0)}) rotate(${o.paperRot ?? -4}) scale(${o.paperS ?? 1})`);
  if (P.includes('lie')) s += g(rect(-120, -110, 240, 220, '#f7f0e2', 'stroke="#8a7a5a" stroke-width="5"') + MGTXT(0, -40, 44, '#2a2420', 'WE ARE') + MGTXT(0, 14, 44, '#2a2420', 'HAPPY') + stroke('M-80,70 L80,70', '#2a2420', 4) + MGTXT(0, 62, 26, '#8a7a5a', 'sign here'), `translate(${mid[0] + 30},${mid[1] - 90}) rotate(6)`);
  if (P.includes('pen')) s += g(stroke('M0,0 L40,-90', '#2a2420', 9) + path('M-4,4 L6,-2 L-6,20Z', '#2a2420'), `translate(${h1[0]},${h1[1]})`);
  if (P.includes('coin')) s += g(mgCoin(1), `translate(${h1[0]},${h1[1] - 34})`);
  if (P.includes('tooth')) s += g(path('M-16,-20 Q0,-30 16,-20 Q20,0 10,10 L8,28 L2,14 L-2,14 L-8,28 L-10,10 Q-20,0 -16,-20Z', '#f4f0e0', 'stroke="#8a806e" stroke-width="3"'), `translate(${h1[0]},${h1[1] - 40})`);
  if (P.includes('ledger')) s += g(rect(-100, -70, 200, 140, '#7a2a2a', 'stroke="#3a1010" stroke-width="5"') + rect(-90, -60, 180, 120, '#f1e6c8') + stroke('M0,-60 L0,60', '#8a7a5a', 4) + stroke('M-80,-30 L-10,-30 M-80,-6 L-14,-6 M10,-30 L80,-30 M10,-6 L70,-6 M10,18 L80,18', '#c9302c', 4), `translate(${mid[0]},${mid[1] - 20})`);
  return s;
};

// ---------- backgrounds ----------
function mgFactory(x, y, s = 1, o = {}) { // Fairfield Works: long brick block, twin towers, tall chimney, sign
  const t = o.t || 0, n = !!o.night;
  let h = rect(560, -1150, 110, 1000, MG.brickD, `stroke="#2a1008" stroke-width="6"`) + rect(546, -1170, 138, 34, MG.stoneD);
  if (!n) h += mgSmoke(615, -1180, 1.4, t, 7, '#5a564e', .6) + mgSmoke(615, -1180, 1.1, t + 1.7, 3, '#6a665e', .5);
  h += mgBricks(-600, -620, 1200, 620, MG.brick, { bw: 40, bh: 16, mw: 2, mo: .5 }) + rect(-600, -620, 1200, 620, 'none', `stroke="${MG.brickD}" stroke-width="7"`);
  h += path('M-620,-620 L-560,-700 L560,-700 L620,-620Z', MG.slate, `stroke="${MG.slateD}" stroke-width="6"`);
  for (const tx of [-420, 420]) {
    h += mgBricks(tx - 90, -980, 180, 380, MG.brick, { bw: 40, bh: 16, mw: 2, mo: .5 }) + rect(tx - 90, -980, 180, 380, 'none', `stroke="${MG.brickD}" stroke-width="6"`);
    h += path(`M${tx - 110},-980 L${tx},-1110 L${tx + 110},-980Z`, MG.slate, `stroke="${MG.slateD}" stroke-width="6"`) + mgArchWin(tx - 40, -930, 80, 130, n ? '#ffd36b' : '#3e4a5c', MG.stone);
  }
  const R = rng(3);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const wx = -560 + i * 125; if (r === 1 && (i === 4)) continue; h += mgArchWin(wx, -560 + r * 250, 70, 150, n || o.lit ? (R() > .3 ? '#ffd36b' : '#3e4a5c') : '#4a5462', MG.stone); }
  h += rect(-330, -680, 660, 90, '#1e1c22', 'stroke="#c9a043" stroke-width="6"') + MGTXT(0, -610, 66, '#f1e6c8', 'BRYANT &amp; MAY', 'letter-spacing="6"');
  h += path('M-90,0 L-90,-170 A90,90 0 0 1 90,-170 L90,0Z', '#1a1416', `stroke="${MG.stone}" stroke-width="10"`);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function mgGate(x, y, s = 1, k = 0) { // iron factory gate; k=0 open (swung aside), 1 shut
  let h = rect(-380, -520, 40, 520, '#1e1e22') + rect(340, -520, 40, 520, '#1e1e22') + circ(-360, -540, 30, '#1e1e22') + circ(360, -540, 30, '#1e1e22');
  const leaf = (sd) => { let l = ''; for (let i = 0; i < 8; i++) l += stroke(`M${i * 42 + 20},-460 L${i * 42 + 20},-20`, '#1e1e22', 10) + path(`M${i * 42 + 12},-460 L${i * 42 + 20},-490 L${i * 42 + 28},-460Z`, '#1e1e22'); l += stroke('M10,-420 L340,-420 M10,-60 L340,-60', '#1e1e22', 12); return g(l, `scale(${sd * lerp(.12, 1, k)},1)`); };
  h += g(leaf(1), 'translate(-340,0)') + g(leaf(-1), 'translate(340,0)');
  if (k > .95) h += rect(-40, -300, 80, 90, '#6a6a6e', 'rx="10" stroke="#1e1e22" stroke-width="6"') + path('M-24,-300 L-24,-336 A24,24 0 0 1 24,-336 L24,-300', 'none', 'stroke="#1e1e22" stroke-width="10"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function mgCobbles(y0, col = '#5e5a52') {
  let s = rect(-200, y0, W + 400, H - y0 + 300, col);
  const R = rng(9); for (let r = 0; r < 9; r++) for (let i = 0; i < 14; i++) s += ell(-60 + i * 90 + (r % 2) * 45 + (R() - .5) * 10, y0 + 30 + r * 46, 38, 16, shade(col, (R() - .5) * .2), `stroke="${shade(col, -.3)}" stroke-width="3"`);
  return s;
}
BG.bow_factory = (t, o = {}) => {
  const tm = o.time || 'day', n = tm === 'night';
  let s = mgSky(tm);
  s += mgSkyline(1000, tm === 'dawn' ? '#4e4c58' : n ? '#15162a' : '#7a7462', 5, { smoke: tm === 'day', t });
  s += mgFactory(540, 1420, o.fs ?? .82, { t, night: n, lit: tm === 'dawn' });
  s += mgCobbles(1420, tm === 'dawn' ? '#4a4a50' : '#5e5a52');
  if (o.gate !== undefined) s += mgGate(540, 1560, 1.15, o.gate);
  if (o.fog) s += mgFog(t, 700, o.fog);
  if (tm === 'dawn') s += rect(-200, -200, W + 400, H + 400, '#1a2040', 'opacity=".25"');
  if (o.crowd) s += o.crowd(t);
  return s;
};
BG.mg_street = (t, o = {}) => { // foggy, freezing Bow street before dawn
  let s = mgSky('dawn');
  s += mgSkyline(1000, '#4e4c58', 8) + mgSkyline(1200, '#3e3c48', 13);
  for (let i = 0; i < 5; i++) { const hx = -100 + i * 300; s += mgBricks(hx, 900, 280, 560, '#7a4434', { bw: 36, bh: 14, mw: 2, mo: .4 }) + rect(hx, 900, 280, 560, 'none', 'stroke="#3a1e14" stroke-width="5"') + rect(hx + 40, 1000, 80, 120, (i % 2) ? '#ffd36b' : '#2e3442', `stroke="${MG.stone}" stroke-width="6"`) + rect(hx + 160, 1260, 80, 200, '#2a2022'); }
  s += mgCobbles(1460, '#4a4a50');
  s += g(stroke('M0,0 L0,-420', '#1e1e22', 16) + path('M-34,-420 L34,-420 L24,-480 L-24,-480Z', '#ffd36b', 'stroke="#1e1e22" stroke-width="6"') + circ(0, -450, 90, '#ffd36b', 'opacity=".15"'), 'translate(960,1560)');
  s += mgFog(t, 800, o.fog ?? .7, 5);
  s += rect(-200, -200, W + 400, H + 400, '#1a2040', 'opacity=".28"');
  return s;
};
BG.mg_garret = (t, o = {}) => { // freezing one-room home, pre-dawn
  let s = rect(-200, -200, W + 400, H + 400, '#5a4a3a');
  for (let i = 0; i < 14; i++) s += stroke(`M${-200 + i * 110},-200 L${-200 + i * 110},1500`, '#463828', 5);
  s += path('M-200,-200 L1280,-200 L1280,300 L-200,700Z', '#3e3024') + stroke('M-200,700 L1280,300', '#2a2018', 14);
  s += rect(640, 640, 230, 230, '#2a3450', 'stroke="#2a2018" stroke-width="12"') + stroke('M755,640 L755,870 M640,755 L870,755', '#2a2018', 8) + circ(810, 700, 18, '#f7f1d0', 'opacity=".7"');
  s += rect(-200, 1500, W + 400, 700, '#3e3024'); for (let i = 0; i < 8; i++) s += stroke(`M-200,${1530 + i * 60} L1300,${1530 + i * 60}`, '#2a2018', 4, 'opacity=".6"');
  s += path('M60,1560 Q40,1470 120,1460 L1000,1460 Q1060,1480 1040,1560Z', '#8a7a4a', 'stroke="#5a4a2a" stroke-width="6"'); // straw mattress on the floor
  for (let i = 0; i < 20; i++) s += stroke(`M${100 + i * 46},1470 l${(i % 3 - 1) * 10},-22`, '#c9b27a', 4);
  s += rgrad('mgVig1', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.7)']]) + rect(-200, -200, W + 400, H + 400, 'url(#mgVig1)');
  s += rect(-200, -200, W + 400, H + 400, '#0a0c22', `opacity="${o.dark ?? .35}"`);
  return s;
};
BG.mg_floor = (t, o = {}) => { // the factory floor: brick walls, arched windows, gas lamps, rows of girls, fumes
  let s = mgBricks(-200, -200, W + 400, H + 400, '#8a4a36', { bw: 72, bh: 30 });
  s += rect(-200, -200, W + 400, H + 400, '#2a1a10', 'opacity=".25"');
  for (let i = 0; i < 4; i++) s += mgArchWin(-60 + i * 300, 180, 160, 360, '#a8b0a8', '#d8ccb4');
  s += stroke('M-200,640 L1300,640', '#3a3430', 22) + stroke('M-200,680 L1300,680', '#4a4440', 10);
  for (let i = 0; i < 4; i++) s += mgGasLamp(90 + i * 300, 820, t, 1.1);
  // back row of workers at a far bench
  if (o.rows !== false) {
    for (let i = 0; i < 7; i++) s += CharSvg({ ...mgGirl(i + 20), x: -40 + i * 190, y: 1260, s: .55, t: t + i, expr: ['sad', 'worried', 'sick', 'neutral'][i % 4], pose: 'hold', props: ['matchbox'], shadow: false });
    s += rect(-200, 1130, W + 400, 30, MG.woodL, `stroke="${MG.woodD}" stroke-width="5"`) + rect(-200, 1160, W + 400, 300, MG.wood) + mgMatchPile(200, 1136, .7, 5) + mgMatchPile(760, 1136, .7, 9);
  }
  s += rect(-200, 1460, W + 400, 700, '#4a3e34');
  s += rect(-200, -200, W + 400, H + 400, MG.fume, `opacity="${o.haze ?? .12}"`);
  s += mgFumes(t, o.fumes ?? .45, 3, 300);
  s += rgrad('mgVig2', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.5)']]) + rect(-200, -200, W + 400, H + 400, 'url(#mgVig2)');
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#05060e', `opacity="${o.dark}"`);
  return s;
};
BG.mg_dark = (t, o = {}) => { // pitch-black room, one cold window
  let s = rect(-200, -200, W + 400, H + 400, '#07080f');
  s += rect(700, 360, 200, 240, '#141a30', 'stroke="#05060a" stroke-width="12"') + stroke('M800,360 L800,600 M700,480 L900,480', '#05060a', 8) + circ(860, 410, 14, '#f7f1d0', 'opacity=".5"');
  s += path('M700,600 L900,600 L1100,1500 L400,1500Z', '#8aa0d0', 'opacity=".04"');
  s += rect(-200, 1560, W + 400, 600, '#0b0c14');
  return s;
};
BG.mg_office = (t, o = {}) => { // pay office: panelling, fines board, gas lamp
  let s = rect(-200, -200, W + 400, H + 400, '#5a3a24');
  for (let i = 0; i < 9; i++) s += rect(-160 + i * 170, 760, 130, 540, '#6a4630', `stroke="#3a2414" stroke-width="5"`);
  s += rect(-200, 700, W + 400, 40, '#3a2414');
  s += rect(200, 150, 680, 470, '#2a2a2a', 'stroke="#8a6a3a" stroke-width="16"') + MGTXT(540, 250, 80, '#f1ece1', 'FINES', 'letter-spacing="8"');
  const rows = [['TALKING', '3d'], ['DIRTY FEET', '3d'], ['DROPPED MATCH', '3d'], ['LATE', '½ DAY']];
  rows.forEach(([a, b], i) => { s += `<text x="250" y="${340 + i * 72}" font-family="Anton" font-size="48" fill="#e8e0cc">${a}</text>` + `<text x="830" y="${340 + i * 72}" text-anchor="end" font-family="Anton" font-size="48" fill="#ff5a5a">${b}</text>`; });
  s += mgGasLamp(110, 520, t, 1.2) + mgGasLamp(970, 520, t, 1.2);
  s += rect(-200, 1500, W + 400, 700, '#3a2a1e');
  s += rgrad('mgVig3', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.5)']]) + rect(-200, -200, W + 400, H + 400, 'url(#mgVig3)');
  return s;
};
function mgDesk(y) { return rect(-200, y, W + 400, 40, MG.woodL, `stroke="${MG.woodD}" stroke-width="7"`) + rect(-200, y + 40, W + 400, H, '#5a3420', `stroke="${MG.woodD}" stroke-width="6"`) + rect(60, y + 90, 400, 200, 'none', `stroke="${MG.woodD}" stroke-width="6"`) + rect(620, y + 90, 400, 200, 'none', `stroke="${MG.woodD}" stroke-width="6"`); }
BG.mg_church = (t, o = {}) => { // Bow churchyard with the Gladstone statue's plinth
  const mod = o.modern;
  let s = mgSky(mod ? 'modern' : 'day');
  if (mod) s += cloud(200, 300, 1, '#fff') + cloud(880, 220, .8, '#fff');
  s += mgSkyline(1060, mod ? '#9aa8b8' : '#8a8270', 11, { smoke: !mod, t });
  if (mod) { s += rect(-100, 560, 160, 500, '#b8c4d0', 'stroke="#7a8898" stroke-width="5"') + rect(980, 480, 200, 580, '#a8b4c0', 'stroke="#7a8898" stroke-width="5"'); for (let i = 0; i < 8; i++) s += rect(-80 + (i % 2) * 70, 600 + Math.floor(i / 2) * 100, 40, 60, '#e8f0f8') + rect(1000 + (i % 2) * 90, 520 + Math.floor(i / 2) * 110, 50, 70, '#e8f0f8'); }
  s += mgChurch(o.cx ?? 620, 1300, .95, mod ? '#d8d0bc' : '#c8c0ac');
  s += rect(-200, 1300, W + 400, 700, mod ? '#8a8a8a' : '#6a7a4a');
  if (mod) { s += stroke('M-200,1700 L1300,1700', '#e8d23a', 10) + stroke('M-200,1724 L1300,1724', '#e8d23a', 10); s += g(rect(0, 0, 520, 220, '#d8262a', 'rx="24" stroke="#7a0e14" stroke-width="6"') + rect(20, 30, 480, 60, '#b8d8e8') + rect(20, 120, 480, 50, '#b8d8e8') + circ(100, 230, 40, '#222') + circ(420, 230, 40, '#222'), `translate(${((t * 260) % 2600) - 900},1500) scale(.8)`); }
  else s += mgCobbles(1660, '#6a665c');
  s += mgPlinth(o.px2 ?? 540, o.py ?? 1640, o.ps ?? 1, { blood: o.blood });
  return s;
};

// =====================================================================
// CAST
// =====================================================================
const GIRL = { outfit: 'shawl', hair: 'bob', hairColor: '#5a3a22', skin: '#e2b98c', robe: '#4a5260', shawlCol: '#8a4a3a', apron: '#cfc3aa', barefoot: true, thin: .2, seed: 1 };
const GIRL_DARK = { ...GIRL, skin: '#3a3a4a', robe: '#1c1c26', shawlCol: '#24242e', apron: '#2a2a34', hairColor: '#101016', glow: 1, barefoot: false, noBlush: true, apronDirt: false, shadow: false };
const BOSS = { outfit: 'frock', hair: 'short', hairColor: '#3a2a1e', beard: 'mutton', hat: 'tophat', robe: '#1e1e26', vest: '#6a2a2a', watch: true, expr: 'smug' };
const FOREMAN = { outfit: 'coat', robe: '#4a3e34', hair: 'short', hairColor: '#2a1d17', beard: 'stubble', hat: 'flatcap', hatCol: '#3a3430', kerchief: '#6a2a2a', expr: 'angry' };
const STATUE = { outfit: 'stone', hair: 'bald', beard: 'chops', hairColor: '#b8b4aa', skin: MG.statue, robe: '#8e8b82', statue: true, noBlush: true, pose: 'point', expr: 'neutral', shadow: false, noBob: true, blink: false };
const BESANT = { outfit: 'blackdress', hair: 'updo', hairColor: '#4a3a2e', skin: '#e8c49a', robe: '#2a2630', expr: 'angry' };

window.STORY = {
  title: 'The Match Girl',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: GIRL, dark: GIRL_DARK, boss: BOSS, foreman: FOREMAN, statue: STATUE, besant: BESANT,
    g1: mgGirl(1), g2: mgGirl(2), g3: mgGirl(3), g4: mgGirl(4), g5: mgGirl(5),
  },
  captions: {
    skip: ['The Match Girl'],
    red: ['you have to live one', 'so cooked', 'glowing in the dark', 'rotting', 'for a statue', 'Locked out', 'fourteen hours', 'No sitting', 'white phosphorus', 'Poison and all', 'Fined', 'Half your pay', 'something died', 'glows green', 'eating your bone', "you're fired", "doesn't help", 'a shilling', 'bleed on it', 'a prison', "it's a lie", 'fire a girl', 'walk out', 'No more fines', 'twenty more years', 'blood red', 'matchgirls strike'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Match Girl-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE MATCH GIRL', halo: true, bg: '#6e1a1a', char: { ...GIRL, pose: 'hold', props: ['matchbox'], expr: 'scared', swell: .6 } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE CLIMBING BOY', char: { outfit: 'rags', hair: 'shaggy', hairColor: '#2e2420', expr: 'scared', robe: '#4e4640' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE SIN EATER', char: { outfit: 'rags', hair: 'shaggy', hairColor: '#3b2a1e', expr: 'grimace', robe: '#5a5048' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Match Girl-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['matchbox'], expr: 'scared', swell: .5,
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE MATCH', 'GIRL'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're fourteen", bg: 'mg_dark', music: 'dark', capY: 1640,
      cam: { s0: 1.0, s1: 1.1, oy: 1000 },
      actors: [{ id: 'dark', x: 540, y: 1700, s: 1.5, expr: 'worried', glow: 0, swell: .4, keys: [{ at: 'glowing', glow: 1 }, { at: 'glowing', expr: 'scared' }] }],
      overlays: [{ type: 'label', at: 'fourteen', text: 'AGE 14', size: 140, y: 170 }],
      sfx: [{ at: 'glowing', name: 'sparkle', gain: -4 }],
    },
    { at: 'Your jaw is rotting', bg: 'mg_floor', bgo: { rows: false, fumes: .6, haze: .2 },
      cam: { s0: 1.3, s1: 1.42, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.6, expr: 'sick', swell: .9, stink: true, thin: .5, pose: 'cover', hands: [[-90, -125], [60, -250]] }],
      particles: [{ kind: 'flies', n: 5, cx: 600, cy: 1150, spread: 500, seed: 4 }],
      sfx: [{ at: 'rotting', name: 'squish', gain: -6 }],
    },
    { at: 'And your boss just took', bg: 'mg_church', bgo: { ps: .85, py: 1700 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'statue', x: 540, y: 1700 - 520 * .85, s: .85, z: 0 },
        { id: 'boss', x: 870, y: 1860, s: 1.3, expr: 'smug', pose: 'hold', props: ['coin'], z: 2, keys: [{ at: 'statue', fx: 'hop', dur: .35, amp: 30 }] },
        { id: 'hero', x: 200, y: 1880, s: 1.2, expr: 'shocked', z: 1, keys: [{ at: 'money', fx: 'shake', dur: .35 }] }],
      front: (t, lt, sh) => mgFlyCoin(t, sh.R('took'), 240, 1500, 820, 1560, .5),
      sfx: [{ at: 'took', name: 'pop_hi', gain: -4 }, { at: 'statue', name: 'ding', gain: -6 }],
    },
    { at: 'But why', bg: 'mg_dark',
      cam: { s0: 1.2, s1: 1.3, oy: 1000 },
      actors: [{ id: 'dark', x: 540, y: 1800, s: 1.6, expr: 'scared', swell: .5, look: -1, keys: [{ at: 'why', look: 1, dur: .2 }] }],
    },

    // ---------------- SETUP ----------------
    { at: 'London', bg: 'bow_factory', bgo: { time: 'day' }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      overlays: [{ type: 'location', title: 'LONDON', sub: '1888', y: 170 }],
      particles: [{ kind: 'dust', n: 30, seed: 4 }],
    },
    { at: 'You work at Bryant', bg: 'bow_factory', bgo: { time: 'day', gate: 0 },
      cam: { s0: 1.25, s1: 1.32, oy: 1250 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.0, expr: 'worried', lookY: -1, keys: [{ at: 'giant', fx: 'hop', dur: .3, amp: 20 }] }],
      sfx: [{ at: 'giant', name: 'gong', gain: -12 }],
    },
    { at: 'You wake up at five', bg: 'mg_garret', bgo: { dark: .4 }, music: 'dark',
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1600, s: 1.2, pose: 'seated', expr: 'sleep', shiver: 2, keys: [{ at: 'five', expr: 'sad' }, { at: 'five', fx: 'hop', dur: .3, amp: 20 }] }],
      overlays: [{ type: 'label', at: 'five', text: '5:00 AM', size: 130, y: 170 }],
      sfx: [{ at: 'five', name: 'little_bell', gain: -3 }],
    },
    { at: 'No shoes', bg: 'mg_street', bgo: { fog: .8 },
      cam: { s0: 1.0, s1: 1.08, x1: -40 },
      actors: [{ id: 'hero', x: 300, y: 1760, s: 1.35, expr: 'sad', shiver: 3, keys: [{ at: 'Freezing', x: 760, dur: 1.4, ease: 'linear' }, { at: 'Freezing', expr: 'grimace' }] }],
      particles: [{ kind: 'snow', n: 30, seed: 6 }],
      sfx: [{ at: 'Freezing', name: 'whoosh', gain: -8 }],
    },
    { at: 'One minute late', bg: 'bow_factory', bgo: { time: 'dawn', gate: 0, fog: .5 },
      cam: { s0: 1.15, s1: 1.2, oy: 1300 },
      actors: [
        { id: 'foreman', x: 540, y: 1450, s: .8, expr: 'smug', z: 0, pose: 'point' },
        { id: 'hero', x: 540, y: 1880, s: 1.3, expr: 'worried', z: 5, keys: [{ at: 'Locked', expr: 'shocked' }, { at: 'Half', expr: 'sad' }] }],
      back: (t, lt, sh) => mgGate(540, 1560, 1.15, prog(t, sh.R('Locked'), .25, Ease.out)),
      overlays: [{ type: 'label', at: 'Half', text: '-½ DAY PAY', size: 120, y: 170 }],
      shakes: [{ at: 'Locked', amp: 20, dur: .3 }],
      sfx: [{ at: 'Locked', name: 'thud' }, { at: 'Locked$', name: 'boom', gain: -8 }],
    },

    // ---------------- THE FLOOR ----------------
    { at: 'Inside, you stand', bg: 'mg_floor', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.4, expr: 'neutral', pose: 'hold', props: ['matchbox'], keys: [{ at: 'fourteen hours', expr: 'sad' }, { at: 'fourteen hours$', thin: .45, dur: 1 }] }],
      front: (t, lt, sh) => mgBench(1610, t) + mgCount(t, sh.R('fourteen'), 1.2, 1, 14, 540, 380, 1, 'HOUR ', '', '#FFD21F'),
      sfx: [{ at: 'fourteen', name: 'tick', gain: -4 }, { at: 'hours', name: 'tick', gain: -4 }, { at: 'hours$', name: 'ding', gain: -6 }],
    },
    { at: 'No sitting', bg: 'mg_floor', bgo: { rows: false },
      cam: { s0: 1.0, s1: 1.04, oy: 1700 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 2.3, expr: 'grimace', thin: .45, shiver: 2, keys: [{ at: 'Ever', fx: 'shake', dur: .4, amp: 10 }] }],
      overlays: [{ type: 'poster', at: 'No sitting', lines: [['NO', 'w'], ['SITTING', 'r']], y: 130 }],
      sfx: [{ at: 'Ever', name: 'thud', gain: -4 }],
      capY: 1050,
    },
    { at: 'You pack matches', bg: 'mg_floor', bgo: { fumes: .8, haze: .22 },
      cam: { s0: 1.2, s1: 1.3, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.45, expr: 'grimace', pose: 'hold', props: ['matchbox'], thin: .45, keys: [{ at: 'burn', tears: true, expr: 'sad' }] }],
      front: (t, lt, sh) => mgBench(1600, t, { fumes: .9 }),
      overlays: [{ type: 'poster', at: 'white phosphorus', lines: [['WHITE', 'w'], ['PHOSPHORUS', 'y']], sizes: [90, 110], y: 120 }],
      sfx: [{ at: 'fumes', name: 'whoosh', gain: -6 }],
    },
    { at: "There's no lunch room", bg: 'mg_floor', bgo: { fumes: .6 },
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.45, expr: 'sad', pose: 'chew', chew: true, props: ['bread'], thin: .45, keys: [{ at: 'Poison', poisonBread: true }, { at: 'Poison', expr: 'sick' }] }],
      front: (t, lt, sh) => mgBench(1600, t, { fumes: .6, nb: 2 }),
      sfx: [{ at: 'bread', name: 'squish', gain: -8 }, { at: 'Poison', name: 'uhoh', gain: -6 }],
    },

    // ---------------- PAY & FINES ----------------
    { at: 'Pay day', bg: 'mg_office', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'foreman', x: 760, y: 1760, s: 1.3, expr: 'smug', pose: 'hold', props: ['ledger'], z: 1 },
        { id: 'hero', x: 250, y: 1860, s: 1.3, expr: 'happy', pose: 'hold', thin: .45, z: 2, keys: [{ at: 'Then the fines', expr: 'worried' }] }],
      front: (t, lt, sh) => { let s = ''; const k = Ease.back(clamp((t - sh.R('Five')) / .3)); for (let i = 0; i < 5; i++) s += g(mgCoin(.9 * k), `translate(${130 + i * 62},${1460 - (i % 2) * 20})`); return s; },
      sfx: [{ at: 'Five', name: 'sparkle', gain: -4 }, { at: 'Then the fines', name: 'uhoh', gain: -6 }],
    },
    { at: 'Talking', bg: 'mg_office',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.45, expr: 'worried', pose: 'hold', thin: .45, barefoot: true,
        keys: [{ at: 'Talking', fx: 'shake', dur: .3 }, { at: 'Dirty', fx: 'shake', dur: .3 }, { at: 'Dirty', expr: 'sad' }, { at: 'Dropped', fx: 'shake', dur: .3 }, { at: 'Dropped', expr: 'grimace' }] }],
      front: (t, lt, sh) => mgStamp(540, 520, t, sh.R('Talking$+0.1'), -14) + mgStamp(420, 750, t, sh.R('feet$+0.1'), 10) + mgStamp(640, 970, t, sh.R('match$+0.1'), -6),
      sfx: [{ at: 'Talking$+0.1', name: 'thud', gain: -2 }, { at: 'feet$+0.1', name: 'thud', gain: -2 }, { at: 'match$+0.1', name: 'thud', gain: -2 }],
      capY: 1640,
    },
    { at: 'Half your pay is gone', bg: 'mg_office',
      cam: { s0: 1.15, s1: 1.22, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.5, expr: 'sad', pose: 'hold', thin: .5, tears: true }],
      front: (t, lt, sh) => { let s = ''; for (let i = 0; i < 5; i++) { const t0 = sh.R('gone') - .6 + i * .12; if (i >= 2) s += mgFlyCoin(t, t0, 380 + i * 80, 1500, 1300, 700, .6); if (i < 2 || t < t0) s += g(mgCoin(1), `translate(${380 + i * 80},1500)`); } return s; },
      sfx: [{ at: 'gone', name: 'sad', gain: -4 }],
    },

    // ---------------- PHOSSY JAW ----------------
    { at: 'Then your tooth', bg: 'mg_floor', bgo: { fumes: .5 }, music: 'dark',
      cam: { s0: 1.25, s1: 1.35, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.55, expr: 'worried', thin: .5, pose: 'cover', hands: [[-90, -125], [60, -250]], keys: [{ at: 'hurt', expr: 'grimace' }, { at: 'hurt', fx: 'shake', dur: .4, amp: 10 }] }],
      sfx: [{ at: 'hurt', name: 'thud', gain: -6 }],
    },
    { at: 'Your cheek swells', bg: 'mg_floor', bgo: { fumes: .5, rows: false },
      cam: { s0: 1.3, s1: 1.38, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.6, expr: 'sick', thin: .55, swell: .2, keys: [{ at: 'swells', swell: 1, dur: .6 }, { at: 'breath', stink: true }, { at: 'died', expr: 'grimace' }] }],
      particles: [{ kind: 'flies', n: 6, cx: 560, cy: 1100, spread: 500, seed: 7 }],
      sfx: [{ at: 'swells', name: 'squish', gain: -4 }, { at: 'died', name: 'uhoh', gain: -8 }],
    },
    { at: 'That night', bg: 'mg_dark', music: null,
      cam: { s0: 1.0, s1: 1.15, oy: 1100 },
      actors: [{ id: 'dark', x: 540, y: 1720, s: 1.5, expr: 'sleep', swell: .9, glow: 0, keys: [{ at: 'glows', glow: 1, dur: .5 }, { at: 'green', expr: 'shocked' }] }],
      sfx: [{ at: 'glows', name: 'riser', gain: -8 }, { at: 'green', name: 'reveal_hit', gain: -6 }],
    },
    { at: "It's called phossy jaw", bg: 'mg_dark', music: 'dark',
      cam: { s0: 1.35, s1: 1.45, oy: 900 },
      actors: [{ id: 'dark', x: 540, y: 1900, s: 1.6, expr: 'scared', swell: 1, glow: 1, tears: true }],
      overlays: [{ type: 'poster', at: 'phossy', lines: [['PHOSSY', 'y'], ['JAW', 'r']], y: 130 }],
      sfx: [{ at: 'bone', name: 'squish', gain: -6 }],
      capY: 1640,
    },
    { at: 'The foreman says', bg: 'mg_floor', bgo: { fumes: .4 },
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [
        { id: 'foreman', x: 640, y: 1880, s: 1.55, expr: 'angry', pose: 'swing', props: ['pliers'], talk: true, z: 2, keys: [{ at: 'fired$', talk: false }, { at: 'fired', fx: 'shake', dur: .3 }] },
        { id: 'hero', x: 110, y: 1900, s: 1.3, expr: 'scared', swell: 1, thin: .55, look: 1, z: 1 }],
      sfx: [{ at: 'pull', name: 'slash', gain: -8 }, { at: 'fired', name: 'boom', gain: -6 }],
    },
    { at: 'So you pull it', bg: 'mg_floor', bgo: { fumes: .4, rows: false },
      cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.5, expr: 'grimace', swell: 1, thin: .55, pose: 'cover', hands: [[-90, -125], [60, -250]],
        keys: [{ at: 'pull', fx: 'shake', dur: .4, amp: 18 }, { at: "It doesn't", pose: 'wave', props: ['tooth'], hands: null, expr: 'sad' }, { at: "doesn't", expr: 'sick', stink: true }] }],
      shakes: [{ at: 'pull', amp: 14, dur: .3 }],
      sfx: [{ at: 'pull', name: 'pop', gain: -2 }, { at: "doesn't", name: 'sad', gain: -4 }],
    },

    // ---------------- THE STATUE ----------------
    { at: 'Then the boss builds', bg: 'mg_church', music: 'mischief', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      actors: [
        { id: 'statue', x: 540, y: 1640 - 520, s: 1.0, opacity: 0, keys: [{ at: 'statue', opacity: 1, dur: .3 }, { at: 'statue', fx: 'squash', dur: .3 }] },
        { id: 'boss', x: 860, y: 1880, s: 1.25, expr: 'happy', pose: 'point', hands: [[-90, -125], [-170, -330]], flip: true, z: 5 }],
      sfx: [{ at: 'statue', name: 'reveal_hit', gain: -4 }, { at: 'Gladstone', name: 'fanfare', gain: -10 }],
    },
    { at: 'And every girl pays', bg: 'mg_church',
      cam: { s0: 1.0, s1: 1.05, oy: 1100 },
      actors: [
        { id: 'statue', x: 540, y: 1640 - 520, s: 1.0 },
        { id: 'g1', x: 120, y: 1900, s: 1.05, expr: 'sad', z: 3 },
        { id: 'hero', x: 360, y: 1920, s: 1.1, expr: 'angry', thin: .55, swell: .8, z: 4 },
        { id: 'g2', x: 940, y: 1900, s: 1.05, expr: 'worried', z: 3, flip: true }],
      front: (t, lt, sh) => { const t0 = sh.R('pays'); return mgFlyCoin(t, t0, 120, 1400, 540, 1000, .6) + mgFlyCoin(t, t0 + .25, 360, 1400, 540, 1000, .6) + mgFlyCoin(t, t0 + .5, 940, 1400, 540, 1000, .6) + mgFlyCoin(t, t0 + .75, 120, 1400, 540, 1000, .6); },
      overlays: [{ type: 'label', at: 'shilling', text: '-1 SHILLING', size: 120, y: 170 }],
      sfx: [{ at: 'pays', name: 'pop_hi', gain: -4 }, { at: 'shilling', name: 'pop_hi', gain: -4 }, { at: 'for it', name: 'pop_hi', gain: -4 }],
    },
    { at: 'At the unveiling', bg: 'mg_church', bgo: { blood: 0 }, music: 'dark',
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [
        { id: 'statue', x: 540, y: 1640 - 520, s: 1.0 },
        { id: 'g3', x: 170, y: 1920, s: 1.1, expr: 'angry', z: 3 },
        { id: 'hero', x: 540, y: 1960, s: 1.15, expr: 'angry', swell: .8, thin: .55, z: 4 },
        { id: 'g4', x: 910, y: 1920, s: 1.1, expr: 'angry', z: 3, flip: true }],
      back: (t, lt, sh) => mgPlinth(540, 1640, 1, { blood: prog(t, sh.R('bleed'), 1.0, Ease.out) }),
      sfx: [{ at: 'cut', name: 'slash', gain: -8 }, { at: 'bleed', name: 'boom', gain: -6 }],
    },

    // ---------------- THE STRIKE ----------------
    { at: 'Then a writer', bg: 'mg_office', music: 'wonder',
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [{ id: 'besant', x: 380, y: 1860, s: 1.45, pose: 'hold', hands: [[-60, -140], [150, -200]], props: ['paper'], paperX: 200, paperY: 40, paperRot: 8, paperS: .95, expr: 'angry', keys: [{ at: 'prison', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'prison', name: 'thud', gain: -4 }],
      capY: 880,
    },
    { at: 'The bosses say', bg: 'mg_office',
      cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      actors: [
        { id: 'boss', x: 720, y: 1880, s: 1.45, expr: 'smug', pose: 'hold', props: ['lie'], talk: true, z: 1, keys: [{ at: 'lie$', talk: false }] },
        { id: 'hero', x: 180, y: 1900, s: 1.25, expr: 'worried', swell: .8, thin: .55, look: 1, z: 2 }],
      sfx: [{ at: 'sign', name: 'typing', gain: -10 }],
    },
    { at: 'You refuse', bg: 'mg_office',
      cam: { s0: 1.25, s1: 1.3, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.6, expr: 'angry', pose: 'hips', swell: .8, thin: .55, keys: [{ at: 'refuse', fx: 'shake', dur: .3 }] }],
      sfx: [{ at: 'refuse', name: 'boom', gain: -6 }],
    },
    { at: 'So they fire a girl', bg: 'bow_factory', bgo: { time: 'day', gate: 0 },
      cam: { s0: 1.15, s1: 1.2, oy: 1300 },
      actors: [
        { id: 'foreman', x: 800, y: 1800, s: 1.3, expr: 'angry', pose: 'point', flip: true, z: 2 },
        { id: 'g5', x: 420, y: 1820, s: 1.25, expr: 'sad', tears: true, z: 1, keys: [{ at: 'girl', x: 150, dur: 1.0, ease: 'in' }] }],
      sfx: [{ at: 'fire', name: 'thud', gain: -4 }],
    },
    { at: 'And fourteen hundred', bg: 'bow_factory', bgo: { time: 'day', gate: 0 }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      front: (t, lt, sh) => {
        let s = ''; const t0 = sh.R('walk');
        for (let r = 2; r >= 0; r--) for (let i = 0; i < 7; i++) { const sd = r * 7 + i + 30, R = rng(sd); const x = -60 + i * 190 + (r % 2) * 90 + (R() - .5) * 40 + Math.max(0, t - t0) * 40 * (i % 2 ? 1 : -1) * .3, y = 1620 + r * 130; s += CharSvg({ ...mgGirl(sd), x, y: y - Math.abs(Math.sin((t + R()) * 6)) * 14, s: .6 + r * .2, t, expr: t < t0 ? 'worried' : ['angry', 'happy', 'angry', 'shocked'][i % 4], pose: t < t0 ? 'stand' : (i % 2 ? 'armsUp' : 'point'), flip: i % 3 === 0 }); }
        return s + mgCount(t, sh.R('fourteen'), 1.0, 1, 1400, 540, 380, 1, '', '', '#FFD21F');
      },
      shakes: [{ at: 'walk', amp: 16, dur: .4 }],
      sfx: [{ at: 'walk', name: 'whoosh_big', gain: -4 }, { at: 'out', name: 'boom', gain: -6 }],
    },
    { at: 'Two weeks later', bg: 'bow_factory', bgo: { time: 'day' }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'boss', x: 540, y: 1860, s: 1.5, expr: 'smug', keys: [{ at: 'cave', expr: 'shocked' }, { at: 'cave', fx: 'squash', dur: .35 }, { at: 'No more', expr: 'sad' }] }],
      overlays: [{ type: 'poster', at: 'No more', lines: [['NO MORE', 'w'], ['FINES', 'y']], y: 130 }],
      sfx: [{ at: 'cave', name: 'boom', gain: -6 }, { at: 'fines', name: 'fanfare', gain: -6 }],
    },
    { at: 'But the poison stays', bg: 'mg_floor', bgo: { fumes: 1, haze: .3, dark: .2 }, music: 'dark',
      cam: { s0: 1.15, s1: 1.25, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.5, expr: 'sick', swell: 1, thin: .7, pose: 'hold', props: ['matchbox'], stink: true, shiver: 1 }],
      front: (t, lt, sh) => mgBench(1640, t, { fumes: 1 }),
      overlays: [{ type: 'label', at: 'twenty', text: '+20 YEARS', size: 130, y: 170 }],
      sfx: [{ at: 'twenty', name: 'sad', gain: -4 }],
    },

    // ---------------- TODAY ----------------
    { at: 'And Gladstone is still standing', bg: 'mg_church', bgo: { modern: true }, trans: 'flash', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06, oy: 1000 },
      actors: [{ id: 'statue', x: 540, y: 1640 - 520, s: 1.0, keys: [{ at: 'painted', redHands: true }] }],
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1800, phones: true, s: 1.0, seed: 8 }),
      sfx: [{ at: 'painted', name: 'squish' }, { at: 'red', name: 'reveal_hit', gain: -6 }],
      capY: 1420,
    },
    { at: 'This is based on a true story', bg: 'mg_dark',
      cam: { s0: 1.0, s1: 1.2, oy: 1100 },
      actors: [{ id: 'dark', x: 540, y: 1500, s: .8, expr: 'sad', swell: .9, glow: 1 }],
    },
    { at: 'Just look up', bg: 'mg_church', bgo: { modern: true },
      cam: { s0: 1.35, s1: 1.5, oy: 800 },
      actors: [{ id: 'statue', x: 540, y: 1640 - 520, s: 1.0, redHands: true }],
      overlays: [{ type: 'search', at: 'Just look', text: 'MATCHGIRLS STRIKE', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'strike$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
