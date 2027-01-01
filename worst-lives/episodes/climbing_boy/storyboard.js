// THE CLIMBING BOY (climbing_boy) — storyboard.
// London "climbing boys": children (often 4-6 years old) sold or apprenticed by parents / parishes to master
// sweeps for a few pounds, sent up flues as narrow as 9 inches. Knees and elbows were hardened by scrubbing with
// strong brine by the fire; masters lit straw below a slow boy. They slept on soot bags. Percivall Pott (London,
// 1775) linked sweeps' soot to cancer: the first occupational cancer. Brush machines existed from 1803 but boys
// were cheaper. Acts of 1788/1834/1840/1864 were ignored. In 1875 George Brewster (12) got stuck in a flue at
// Fulbourn Hospital; the wall was broken down, he died. Lord Shaftesbury pushed the Chimney Sweepers Act 1875
// (licensing by police), which ended it. Today sweeps are hired at weddings for luck.
// All episode-only art lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART (Georgian / Victorian London)
// =====================================================================
const CB = {
  brick: '#9c4a34', brickD: '#5a2618', brickL: '#c06a4e',
  soot: '#2b2624', sootD: '#151110', sootL: '#4a423d',
  stone: '#d8ccb4', stoneD: '#8a806e', slate: '#4a5260', slateD: '#2e343e',
  wood: '#7a4a2a', woodD: '#4a2a16', woodL: '#a8703e',
  pot: '#c0673a', potD: '#7a3a1a',
};
const CBTXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
let _cbId = 0;
function mixC(a, b, k) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); }

// brick-patterned rectangle
function bricks(x, y, w, h, col, o = {}) {
  const id = 'cbb' + (_cbId++), bw = o.bw || 64, bh = o.bh || 28, m = o.mortar || shade(col, -.38);
  return `<defs><pattern id="${id}" width="${bw}" height="${bh * 2}" patternUnits="userSpaceOnUse" x="${o.px ?? x}" y="${o.py ?? y}"><rect width="${bw}" height="${bh * 2}" fill="${col}"/>`
    + `<rect x="3" y="3" width="${bw / 2 - 6}" height="${bh - 8}" fill="${shade(col, .07)}" opacity=".5"/><rect x="${bw / 2 + 3}" y="${bh + 3}" width="${bw / 2 - 6}" height="${bh - 8}" fill="${shade(col, -.06)}" opacity=".5"/>`
    + `<path d="M0,${bh} L${bw},${bh} M0,${bh * 2} L${bw},${bh * 2} M${bw / 2},0 L${bw / 2},${bh} M0,${bh} L0,${bh * 2} M${bw},${bh} L${bw},${bh * 2}" stroke="${m}" stroke-width="${o.mw || 4}" opacity="${o.mo ?? .75}"/></pattern></defs>`
    + rect(x, y, w, h, `url(#${id})`, o.extra || '');
}
function sootFall(t, n = 30, seed = 3, o = {}) { // dark soot flakes drifting down
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const x0 = (o.x0 ?? 0) + R() * (o.w ?? W), sp = .5 + R() * .9, sz = 3 + R() * 6, ph = R() * 6.28;
    const y = (((R() * H) + t * 160 * sp) % (H + 60)) - 30;
    s += ell(x0 + Math.sin(t * 2 * sp + ph) * 20, y, sz, sz * .7, o.col || '#1a1614', `opacity="${o.op ?? .75}"`);
  }
  return s;
}
function smokePuffs(x, y, s = 1, t = 0, seed = 1, col = '#8a8478', op = .55) {
  const R = rng(seed); let o = '';
  for (let i = 0; i < 6; i++) { const q = ((t * .28 + R()) % 1); o += circ((R() - .5) * 50 + q * 120, -q * 380, 26 + q * 60, col, `opacity="${op * (1 - q)}"`); }
  return g(o, `translate(${x},${y}) scale(${s})`);
}
function flames(x, y, s = 1, t = 0, k = 1) { // cartoon fire, origin = base centre; k = size 0..1
  if (k <= 0) return '';
  let f = '';
  const L = [[150, 300, '#e0401c', '#8a2210'], [110, 230, '#ff8a1c', null], [64, 150, '#ffd23a', null]];
  L.forEach(([w, h, c, st], i) => {
    const fl = 1 + Math.sin(t * 11 + i * 2) * .1 + Math.sin(t * 7.3 + i) * .07, hh = h * fl * k, sw = Math.sin(t * 5 + i) * 18;
    f += path(`M${-w},0 Q${-w * 1.05},${-hh * .45} ${-w * .45},${-hh * .62} Q${-w * .55},${-hh * .85} ${sw * .5},${-hh} Q${w * .25},${-hh * .7} ${w * .45},${-hh * .72} Q${w * .9},${-hh * .5} ${w},0Z`, c, st ? `stroke="${st}" stroke-width="6"` : '');
  });
  for (let i = 0; i < 3; i++) { const q = ((t * 1.3 + i / 3) % 1); f += path('M0,-18 Q10,0 0,12 Q-10,0 0,-18Z', '#ffb020', `transform="translate(${(i - 1) * 60 + Math.sin(t * 4 + i) * 20},${-300 * k - q * 160}) scale(${1 - q})" opacity="${1 - q}"`); }
  return g(f, `translate(${x},${y}) scale(${s})`);
}
function strawPile(x, y, s = 1) {
  let h = ell(0, 0, 170, 40, '#c9a043', 'stroke="#8a6a22" stroke-width="5"');
  for (let i = -7; i <= 7; i++) h += stroke(`M${i * 20},${-6} L${i * 26 + (i % 2 ? 20 : -20)},${-40 - Math.abs(i % 3) * 8}`, '#e8c25a', 5);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function sweepHead(s = 1, t = 0, spin = 0) { // round chimney-sweep brush head
  let h = '';
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + spin; h += stroke(`M${Math.cos(a) * 18},${Math.sin(a) * 18} L${Math.cos(a) * 78},${Math.sin(a) * 78}`, '#231d1a', 9); }
  h += circ(0, 0, 24, '#6b4a2a', 'stroke="#2a1a10" stroke-width="5"');
  return g(h, `scale(${s})`);
}
function coinSvg(s = 1) { return g(circ(0, 0, 30, '#f2c230', 'stroke="#a8780e" stroke-width="5"') + circ(0, 0, 20, 'none', 'stroke="#ffe27a" stroke-width="3"') + CBTXT(0, 12, 34, '#a8780e', '£'), `scale(${s})`); }
function potSvg(s = 1, o = {}) { // terracotta chimney pot, origin = bottom centre
  return g(path('M-46,0 L-40,-120 L40,-120 L46,0Z', o.col || CB.pot, `stroke="${CB.potD}" stroke-width="5"`) + rect(-54, -136, 108, 22, shade(o.col || CB.pot, .08), `rx="6" stroke="${CB.potD}" stroke-width="5"`)
    + stroke('M-42,-40 L42,-40', CB.potD, 4, 'opacity=".45"') + rect(-24, -112, 12, 100, '#fff', 'opacity=".12"') + (o.soot ? ell(0, -136, 44, 8, CB.sootD) : ''), `scale(${s})`);
}
function chimneyStack(x, y, s = 1, o = {}) { // brick stack + pots, origin = roof line centre; pots at local y -400
  const n = o.pots ?? 3, w = 110 * n + 40;
  let h = bricks(-w / 2, -400, w, 420, CB.brick, { bw: 48, bh: 22 }) + rect(-w / 2, -400, w, 420, 'none', `stroke="${CB.brickD}" stroke-width="6"`);
  h += rect(-w / 2 - 14, -420, w + 28, 30, CB.stone, `stroke="${CB.stoneD}" stroke-width="5"`);
  h += rect(-w / 2, -390, w, 60, CB.sootD, 'opacity=".25"');
  for (let i = 0; i < n; i++) { const px = (i - (n - 1) / 2) * 110; if (o.skip !== i) h += g(potSvg(1, { soot: true }), `translate(${px},-418)`); if (o.smoke && o.smoke.includes(i)) h += smokePuffs(px, -560, .8, o.t || 0, i + 3, o.smokeCol || '#7a746a'); }
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function stPauls(x, y, s = 1, col = '#a89a80') {
  let h = rect(-280, -160, 560, 160, col) + rect(-210, -240, 420, 90, col) + rect(-160, -340, 320, 110, col);
  h += path('M-160,-330 Q-160,-570 0,-580 Q160,-570 160,-330Z', col) + rect(-32, -650, 64, 80, col) + circ(0, -668, 24, col) + stroke('M0,-690 L0,-740 M-18,-720 L18,-720', col, 9);
  h += rect(-270, -310, 64, 160, col) + path('M-270,-310 L-238,-380 L-206,-310Z', col) + rect(206, -310, 64, 160, col) + path('M206,-310 L238,-380 L270,-310Z', col);
  for (let i = -3; i <= 3; i++) h += rect(i * 42 - 8, -320, 16, 70, shade(col, -.12));
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function skyline(y, col, seed = 3, o = {}) { // distant roofs with lots of chimney stacks
  const R = rng(seed); let h = '', x = -220;
  while (x < W + 220) {
    const w = 120 + R() * 140, top = y - 80 - R() * 140;
    h += path(`M${x},${y} L${x},${top + 40} L${x + w / 2},${top} L${x + w},${top + 40} L${x + w},${y}Z`, col);
    const cx = x + 20 + R() * (w - 60); h += rect(cx, top - 30 - R() * 40, 34, 120, col) + rect(cx - 4, top - 40 - R() * 30, 42, 14, col);
    if (o.smoke) h += smokePuffs(cx + 17, top - 50, .5, o.t || 0, Math.floor(x), o.smokeCol || '#8e8676', .35);
    x += w - 4;
  }
  return h + rect(-200, y, W + 400, 600, col);
}
function sashWindow(x, y, w, h, lit) {
  const gl = lit ? '#ffd36b' : '#3e4a5c';
  return rect(x - 8, y - 8, w + 16, h + 16, '#f1ece1', `stroke="${CB.stoneD}" stroke-width="4"`) + rect(x, y, w, h, gl)
    + stroke(`M${x + w / 2},${y} L${x + w / 2},${y + h} M${x},${y + h / 2} L${x + w},${y + h / 2} M${x},${y + h / 4} L${x + w},${y + h / 4} M${x},${y + 3 * h / 4} L${x + w},${y + 3 * h / 4}`, '#f1ece1', 5)
    + (lit ? '' : path(`M${x + 6},${y + h / 2 - 6} L${x + w / 2 - 6},${y + 6} L${x + w / 2 - 6},${y + 26} L${x + 26},${y + h / 2 - 6}Z`, '#fff', 'opacity=".15"'))
    + rect(x - 14, y + h + 8, w + 28, 12, CB.stone);
}
function townhouse(x, y, s = 1, o = {}) { // Georgian terraced house, origin = ground centre
  const col = o.col || CB.brick, n = !!o.night;
  let h = chimneyStack(110, -690, .5, { pots: 3, smoke: o.smoke ? [0, 2] : null, t: o.t });
  h += path('M-185,-650 L-150,-730 L150,-730 L185,-650Z', CB.slate, `stroke="${CB.slateD}" stroke-width="5"`);
  h += bricks(-170, -650, 340, 650, col, { bw: 40, bh: 16, mw: 2, mo: .5 }) + rect(-170, -650, 340, 650, 'none', `stroke="${shade(col, -.4)}" stroke-width="6"`);
  h += rect(-180, -664, 360, 24, CB.stone, `stroke="${CB.stoneD}" stroke-width="4"`) + rect(-172, -250, 344, 14, CB.stone);
  const R = rng(o.seed || 2);
  for (const [wx, wy, ww, wh] of [[-130, -610, 90, 130], [40, -610, 90, 130], [-130, -440, 90, 160], [40, -440, 90, 160], [40, -210, 90, 150]]) h += sashWindow(wx, wy, ww, wh, n && R() > .4);
  h += rect(-140, -200, 110, 200, o.door || '#1e1c22', `stroke="#0e0c10" stroke-width="5"`) + path('M-140,-200 A55,55 0 0 1 -30,-200Z', n ? '#ffd36b' : '#8aa0b0', `stroke="${CB.stone}" stroke-width="8"`) + circ(-50, -100, 7, '#d9c08a');
  h += rect(-160, -8, 150, 16, CB.stone);
  for (let i = 0; i < 11; i++) h += stroke(`M${-170 + i * 34},0 L${-170 + i * 34},-90`, '#1a1a1e', 5) + path(`M${-176 + i * 34},-90 L${-170 + i * 34},-104 L${-164 + i * 34},-90Z`, '#1a1a1e');
  h += stroke('M-176,-78 L200,-78', '#1a1a1e', 5);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function lampPost(x, y, s = 1, lit = false) {
  return g(rect(-8, -420, 16, 420, '#1e1e22') + rect(-22, -20, 44, 20, '#1e1e22') + path('M-34,-420 L34,-420 L24,-480 L-24,-480Z', lit ? '#ffd36b' : '#c9c2a8', 'stroke="#1e1e22" stroke-width="6"') + path('M-30,-480 L0,-510 L30,-480Z', '#1e1e22')
    + (lit ? circ(0, -450, 90, '#ffd36b', 'opacity=".18"') : ''), `translate(${x},${y}) scale(${s})`);
}

// ---------- hats / hair / beards ----------
const _cbHat = hat;
hat = (o, r) => {
  if (o.hat === 'tophat') {
    const c = o.hatCol || '#1e1c1e', d = shade(c, .28);
    return ell(0, -r * .6, r * 1.15, r * .2, c, `stroke="${d}" stroke-width="5"`)
      + path(`M${-r * .68},${-r * .64} L${-r * .78},${-r * 1.78} Q0,${-r * 1.9} ${r * .78},${-r * 1.78} L${r * .68},${-r * .64}Z`, c, `stroke="${d}" stroke-width="5"`)
      + rect(-r * .7, -r * .9, r * 1.4, r * .16, o.band || shade(c, .18)) + (o.dent ? stroke(`M${r * .2},${-r * 1.8} L${r * .35},${-r * 1.45} L${r * .6},${-r * 1.5}`, d, 4) : '');
  }
  if (o.hat === 'flatcap') {
    const c = o.hatCol || '#3a3430', d = shade(c, -.35);
    return path(`M${-r * 1.0},${-r * .25} Q${-r * 1.05},${-r * 1.15} 0,${-r * 1.12} Q${r * 1.1},${-r * 1.08} ${r * 1.05},${-r * .3} Q${r * 1.5},${-r * .22} ${r * 1.35},${-r * .1} Q0,${-r * .2} ${-r * 1.0},${-r * .25}Z`, c, `stroke="${d}" stroke-width="5"`) + circ(0, -r * 1.08, r * .1, d);
  }
  if (o.hat === 'veil') {
    return path(`M${-r * .75},${-r * .7} Q${-r * 1.45},${r * .2} ${-r * 1.35},${r * 1.9} L${-r * 1.02},${r * 1.85} Q${-r * 1.12},${r * .1} ${-r * .6},${-r * .78}Z`, '#fffdf8', 'opacity=".9" stroke="#e6ddd0" stroke-width="3"')
      + path(`M${r * .75},${-r * .7} Q${r * 1.45},${r * .2} ${r * 1.35},${r * 1.9} L${r * 1.02},${r * 1.85} Q${r * 1.12},${r * .1} ${r * .6},${-r * .78}Z`, '#fffdf8', 'opacity=".9" stroke="#e6ddd0" stroke-width="3"')
      + [-.6, -.3, 0, .3, .6].map((k, i) => circ(k * r, -r * .86 - Math.cos(k * 2) * r * .12, r * .13, i % 2 ? '#f6b7c8' : '#fffdf8', 'stroke="#d8a0b0" stroke-width="3"')).join('');
  }
  return _cbHat(o, r);
};
const _cbHairB = hairBack, _cbHairF = hairFront, _cbBeard = beard;
hairBack = (o, r) => o.hair === 'wig' ? ell(0, r * .2, r * 1.25, r * 1.15, '#eeeae2', 'stroke="#cfc8ba" stroke-width="5"') + ell(0, r * 1.1, r * .3, r * .5, '#eeeae2', 'stroke="#cfc8ba" stroke-width="4"') : _cbHairB(o, r);
hairFront = (o, r) => {
  if (o.hair === 'wig') {
    let s = path(`M${-r * 1.02},${-r * .05} A${r * 1.02},${r * 1.02} 0 0 1 ${r * 1.02},${-r * .05} Q${r * .5},${-r * .55} 0,${-r * .58} Q${-r * .5},${-r * .55} ${-r * 1.02},${-r * .05}Z`, '#eeeae2', 'stroke="#cfc8ba" stroke-width="4"');
    for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) s += ell(sx * r * 1.02, r * (.05 + i * .32), r * .26, r * .16, '#eeeae2', 'stroke="#cfc8ba" stroke-width="4"');
    return s;
  }
  if (o.hair === 'bald') return o.chops ? '' : _cbHairF(o, r);
  return _cbHairF(o, r);
};
beard = (o, r) => {
  if (o.beard === 'chops') { const c = o.hairColor || '#e8e4dc'; return path(`M${-r * .98},${-r * .3} Q${-r * 1.08},${r * .5} ${-r * .6},${r * .75} Q${-r * .5},${r * .3} ${-r * .72},${-r * .3}Z`, c, `stroke="${shade(c, -.2)}" stroke-width="4"`) + path(`M${r * .98},${-r * .3} Q${r * 1.08},${r * .5} ${r * .6},${r * .75} Q${r * .5},${r * .3} ${r * .72},${-r * .3}Z`, c, `stroke="${shade(c, -.2)}" stroke-width="4"`); }
  if (o.beard === 'stubble') { let s = ''; const R = rng(7); for (let i = 0; i < 26; i++) { const a = Math.PI * (.15 + R() * .7), rr = r * (.6 + R() * .3); s += circ(Math.cos(a) * rr, Math.sin(a) * rr * .9 + r * .05, 3.2, '#3a2a22', 'opacity=".6"'); } return s; }
  return _cbBeard(o, r);
};
// soot smudges on faces
const _cbHead = head;
head = o => {
  let s = _cbHead(o);
  const k = o.soot || 0;
  if (k > 0) {
    const r = 100, c = '#2a2220';
    s += ell(-r * .62, r * .32, r * .24, r * .16, c, `opacity="${.45 * k}"`) + ell(r * .55, r * .05, r * .2, r * .26, c, `opacity="${.35 * k}"`)
      + ell(-r * .2, -r * .62, r * .34, r * .12, c, `opacity="${.35 * k}" transform="rotate(-12)"`) + ell(r * .15, r * .75, r * .2, r * .1, c, `opacity="${.35 * k}"`)
      + circ(-r * .45, -r * .35, r * .06, c, `opacity="${.5 * k}"`) + circ(r * .8, r * .45, r * .07, c, `opacity="${.5 * k}"`);
  }
  return s;
};

// ---------- outfits ----------
OUTFITS.sweepkid = { robe: '#5a524c', belt: '#8a7a5a' };
OUTFITS.coat = { robe: '#2e2a28', belt: '#2e2a28' };
OUTFITS.frock = { robe: '#24242c', belt: '#24242c' };
OUTFITS.shawl = { robe: '#6a5a4a', belt: '#6a5a4a' };
OUTFITS.gown = { robe: '#fbf8f2', belt: '#f2d0d8' };
const CB_OUTS = ['sweepkid', 'coat', 'frock', 'shawl', 'gown'];
const _cbBody = body;
body = o => {
  const out = o.outfit;
  if (!CB_OUTS.includes(out)) return _cbBody(o);
  const def = OUTFITS[out], robe = o.robe || def.robe, top = -300, bot = -14;
  const sw = 72 * (1 - (o.thin || 0) * .22), hw = 98 * (1 - (o.thin || 0) * .22);
  let s = _cbBody({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt, sleeve: o.sleeve || robe });
  const D = shade(robe, -.32), hideBelt = () => rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, robe);
  if (out === 'sweepkid') {
    const R = rng(hash(robe + (o.seed || 0)));
    for (let i = 0; i < 3; i++) { const x = (R() - .5) * 100, y = top + 50 + R() * 200; s += rect(x - 17, y - 15, 34, 30, shade(robe, i % 2 ? .2 : -.18), `stroke="${D}" stroke-width="3" transform="rotate(${(R() - .5) * 30},${x},${y})"`); }
    let d = `M${-hw - 2},${bot - 24}`; for (let i = 0; i <= 8; i++) d += ` L${-hw + i * hw / 4},${bot + (i % 2 ? 14 : -8)}`;
    s += stroke(d, robe, 10) + stroke(`M-40,${top + 4} L-30,${top + 150} M40,${top + 4} L30,${top + 150}`, '#3a3028', 7);
    if (o.soot) for (let i = 0; i < 5; i++) s += ell((R() - .5) * 120, top + 40 + R() * 230, 24, 14, '#1a1614', `opacity="${.35 * o.soot}"`);
    s += arm([-sw + 8, top + 34], handPositions(o)[0], o.sleeve || robe, shade(o.skin || SKIN, -(o.thin || 0) * .35), 30) + arm([sw - 8, top + 34], handPositions(o)[1], o.sleeve || robe, shade(o.skin || SKIN, -(o.thin || 0) * .35), 30);
  }
  if (out === 'coat') {
    s += hideBelt();
    s += path(`M${-sw + 4},${top + 6} L-16,${top + 20} L-30,${top + 150} L${-sw - 6},${top + 120}Z M${sw - 4},${top + 6} L16,${top + 20} L30,${top + 150} L${sw + 6},${top + 120}Z`, shade(robe, .14), `stroke="${D}" stroke-width="4"`);
    for (let i = 0; i < 4; i++) s += circ(-34, top + 170 + i * 30, 6, '#8a7a5a') + circ(34, top + 170 + i * 30, 6, '#8a7a5a');
    s += path(`M-30,${top} Q0,${top + 30} 30,${top} L14,${top + 50} L0,${top + 36} L-14,${top + 50}Z`, o.kerchief || '#a83a2a', `stroke="${shade(o.kerchief || '#a83a2a', -.3)}" stroke-width="3"`);
    s += arm([-sw + 8, top + 34], handPositions(o)[0], o.sleeve || robe, shade(o.skin || SKIN, 0)) + arm([sw - 8, top + 34], handPositions(o)[1], o.sleeve || robe, shade(o.skin || SKIN, 0));
  }
  if (out === 'frock') {
    s += hideBelt();
    s += path(`M-30,${top + 4} L30,${top + 4} L24,${top + 200} L-24,${top + 200}Z`, o.vest || '#8a6a3a', `stroke="${shade(o.vest || '#8a6a3a', -.3)}" stroke-width="4"`);
    for (let i = 0; i < 4; i++) s += circ(0, top + 80 + i * 32, 5, '#e8d8a0');
    s += path(`M-28,${top} Q0,${top + 24} 28,${top} Q20,${top + 60} 0,${top + 70} Q-20,${top + 60} -28,${top}Z`, '#f7f4ec', 'stroke="#cfc8ba" stroke-width="3"');
    s += arm([-sw + 8, top + 34], handPositions(o)[0], o.sleeve || robe, shade(o.skin || SKIN, 0)) + arm([sw - 8, top + 34], handPositions(o)[1], o.sleeve || robe, shade(o.skin || SKIN, 0));
  }
  if (out === 'shawl') {
    s += rect(-hw * .62, top + 150, hw * 1.24, 280 - 150 - 14 + 20, o.apron || '#d8ccb4', `rx="8" stroke="${shade(o.apron || '#d8ccb4', -.25)}" stroke-width="4"`);
    s += path(`M${-sw - 10},${top + 8} Q0,${top + 60} ${sw + 10},${top + 8} L0,${top + 170}Z`, o.shawlCol || '#8a4a3a', `stroke="${shade(o.shawlCol || '#8a4a3a', -.3)}" stroke-width="4"`);
    s += arm([-sw + 8, top + 34], handPositions(o)[0], o.sleeve || robe, shade(o.skin || SKIN, -(o.thin || 0) * .35)) + arm([sw - 8, top + 34], handPositions(o)[1], o.sleeve || robe, shade(o.skin || SKIN, -(o.thin || 0) * .35));
  }
  if (out === 'gown') {
    s += path(`M${-hw},${bot} L${-hw - 50},${bot + 8} Q0,${bot + 30} ${hw + 50},${bot + 8} L${hw},${bot - 120} L${-hw},${bot - 120}Z`, robe, `stroke="#d8d0c4" stroke-width="4"`);
    const R = rng(5); for (let i = 0; i < 14; i++) s += circ((R() - .5) * 160, top + 180 + R() * 130, 5, '#e6ddd0');
    s += arm([-sw + 8, top + 34], handPositions(o)[0], robe, shade(o.skin || SKIN, 0)) + arm([sw - 8, top + 34], handPositions(o)[1], robe, shade(o.skin || SKIN, 0));
  }
  return s;
};

// ---------- held props ----------
const _cbProps = propsSvg;
propsSvg = (o, front) => {
  let s = _cbProps(o, front);
  if (!front) return s;
  const P = o.props || [], [h0, h1] = handPositions(o), t = o.t || 0;
  if (P.includes('brush')) s += g(rect(-8, -520, 16, 560, CB.woodL, `stroke="${CB.woodD}" stroke-width="4"`) + g(sweepHead(1, t, o.spin ? t * 6 : 0), 'translate(0,-540)'), `translate(${h1[0]},${h1[1] + 20}) rotate(${o.brushRot || 0})`);
  if (P.includes('handbrush')) s += g(rect(-7, -60, 14, 80, CB.woodL, `stroke="${CB.woodD}" stroke-width="3"`) + rect(-44, -104, 88, 48, '#2a2420', 'rx="10" stroke="#120e0c" stroke-width="4"') + stroke('M-34,-104 L-38,-124 M-14,-104 L-16,-126 M6,-104 L6,-127 M26,-104 L30,-125', '#2a2420', 7), `translate(${h1[0]},${h1[1]}) rotate(${o.hbRot ?? -15})`);
  if (P.includes('sack')) s += g(path('M-70,60 Q-100,-40 -40,-90 L-20,-120 L20,-120 L40,-90 Q100,-40 70,60 Q0,90 -70,60Z', '#3a3430', 'stroke="#15110f" stroke-width="6"') + stroke('M-26,-104 L26,-104', '#8a7a5a', 8) + ell(-20, 10, 30, 18, '#5a524c', 'opacity=".5"'), `translate(${h0[0] - 30},${h0[1] - 110}) rotate(-20) scale(.9)`);
  if (P.includes('straw')) s += g(rect(-10, -30, 20, 110, '#c9a043', `stroke="#8a6a22" stroke-width="4"`) + stroke('M-20,-30 L-34,-80 M-8,-30 L-10,-90 M8,-30 L14,-88 M20,-30 L34,-76', '#e8c25a', 6) + flames(0, -60, .42, t, 1), `translate(${h1[0]},${h1[1]})`);
  if (P.includes('coins')) s += g(coinSvg(.9) + g(coinSvg(.9), 'translate(22,-18)') + g(coinSvg(.9), 'translate(-18,-30)'), `translate(${h1[0]},${h1[1] - 30})`);
  if (P.includes('scroll')) s += g(rect(-60, -80, 120, 150, '#f1e6c8', 'stroke="#a08a5a" stroke-width="5"') + rect(-70, -92, 140, 22, '#e0d0a8', 'rx="10" stroke="#a08a5a" stroke-width="4"') + rect(-70, 60, 140, 22, '#e0d0a8', 'rx="10" stroke="#a08a5a" stroke-width="4"') + CBTXT(0, -20, 42, '#6a4a2a', o.scrollText || 'LAW') + stroke('M-40,10 L40,10 M-40,34 L30,34', '#a08a5a', 4), `translate(${h1[0] + 20},${h1[1] - 60}) rotate(8)`);
  if (P.includes('bread')) s += g(ell(0, 0, 70, 38, '#2e2824', 'stroke="#120e0c" stroke-width="5"') + ell(-14, -10, 30, 10, '#4a423d', 'opacity=".7"'), `translate(${(h0[0] + h1[0]) / 2},${Math.min(h0[1], h1[1]) + (o.pose === 'chew' ? 70 : -10)})`);
  if (P.includes('glass')) s += g(stroke('M0,0 L0,90', CB.woodD, 14) + circ(0, -50, 52, '#cfe6f0', 'opacity=".55" stroke="#b8902a" stroke-width="12"'), `translate(${h1[0]},${h1[1]}) rotate(-20)`);
  if (P.includes('book')) s += g(rect(-90, -60, 180, 120, '#f1e6c8', 'stroke="#6a4a2a" stroke-width="5"') + rect(-96, -66, 12, 132, '#6a2a2a') + stroke('M-60,-30 L70,-30 M-60,-6 L60,-6 M-60,18 L70,18', '#8a7a5a', 4), `translate(${(h0[0] + h1[0]) / 2},${Math.min(h0[1], h1[1]) - 20})`);
  if (P.includes('pick')) s += g(rect(-9, -20, 18, 260, CB.woodL, `stroke="${CB.woodD}" stroke-width="4"`) + path('M-130,-14 Q0,-70 130,-14 L130,8 Q0,-40 -130,8Z', '#8a94a0', 'stroke="#4a525e" stroke-width="5"'), `translate(${h1[0]},${h1[1]}) rotate(${o.pickRot ?? -30})`);
  if (P.includes('bouquet')) s += g([[-24, -30], [0, -44], [24, -30], [-12, -12], [14, -12]].map(([x, y], i) => circ(x, y, 18, ['#f6b7c8', '#fff', '#e06a8a'][i % 3], 'stroke="#c06a80" stroke-width="3"')).join('') + path('M-16,0 L16,0 L6,60 L-6,60Z', '#6ac04f'), `translate(${(h0[0] + h1[0]) / 2},${Math.min(h0[1], h1[1]) - 10})`);
  if (P.includes('scrubber')) s += g(rect(-36, -20, 72, 30, CB.woodL, `rx="6" stroke="${CB.woodD}" stroke-width="4"`) + stroke('M-28,10 L-28,26 M-10,10 L-10,28 M10,10 L10,28 M28,10 L28,26', '#e8d8a0', 5), `translate(${h1[0]},${h1[1]}) rotate(${Math.sin(t * 18) * 20})`);
  if (o.scuff) { const k = clamp(o.scuff); for (const sd of [-1, 1]) { const hx = handPositions(o)[sd < 0 ? 0 : 1]; const ex = lerp(sd * 64, hx[0], .5), ey = lerp(-266, hx[1], .5); s += ell(ex, ey, 18, 12, '#c0392b', `opacity="${.8 * k}"`) + stroke(`M${ex - 12},${ey - 4} L${ex + 10},${ey - 8} M${ex - 10},${ey + 5} L${ex + 12},${ey + 2}`, '#f7e0d0', 3, `opacity="${k}"`); } }
  return s;
};

// ---------- scenery props ----------
PROPS.sootSack = (x, y, s = 1, seed = 1) => {
  const R = rng(seed), w = 1 + (R() - .5) * .3;
  return g(path(`M${-110 * w},0 Q${-130 * w},-90 ${-60 * w},-140 L${-30},-170 L30,-170 L${60 * w},-140 Q${130 * w},-90 ${110 * w},0 Q0,20 ${-110 * w},0Z`, '#3a3430', 'stroke="#15110f" stroke-width="6"') + stroke('M-36,-150 L36,-150', '#8a7a5a', 9) + path('M-30,-170 L-44,-200 L-10,-178 L10,-204 L30,-170Z', '#3a3430', 'stroke="#15110f" stroke-width="5"') + ell(-30, -70, 40, 24, '#5a524c', 'opacity=".45"'), `translate(${x},${y}) scale(${s})`);
};
PROPS.question = (x, y, s = 1, k = 1) => k <= 0 ? '' : g(CBTXT(0, 0, 220, '#FFD21F', '?', 'stroke="#2a1a10" stroke-width="16" paint-order="stroke"'), `translate(${x},${y}) scale(${s * Ease.back(clamp(k))})`);
PROPS.yearCount = (t, t0, dur, from, to, x, y, s = 1) => {
  if (t < t0) return '';
  const k = Ease.out(clamp((t - t0) / dur)), n = Math.round(lerp(from, to, k)), sc = s * Ease.back(clamp((t - t0) / .3));
  return g(CBTXT(0, 20, 190, '#fff', n, 'stroke="#2a1a10" stroke-width="22" paint-order="stroke"'), `translate(${x},${y}) scale(${sc})`);
};
PROPS.measure = (x0, x1, y, k = 1, txt = '') => { // red double arrow across a gap
  if (k <= 0) return '';
  const m = (x0 + x1) / 2, a = lerp(m, x0, Ease.out(clamp(k))), b = lerp(m, x1, Ease.out(clamp(k)));
  return stroke(`M${a},${y} L${b},${y} M${a + 26},${y - 22} L${a},${y} L${a + 26},${y + 22} M${b - 26},${y - 22} L${b},${y} L${b - 26},${y + 22}`, '#fff', 20) + stroke(`M${a},${y} L${b},${y} M${a + 26},${y - 22} L${a},${y} L${a + 26},${y + 22} M${b - 26},${y - 22} L${b},${y} L${b - 26},${y + 22}`, '#e8253a', 10);
};
PROPS.brickBurst = (x, y, t, t0, n = 10, seed = 2) => { // bricks flying out of a wall
  if (t < t0) return ''; const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const q = clamp((t - t0) / 1.0), vx = (R() - .5) * 900, vy = -300 - R() * 500; const px = x + vx * q, py = y + vy * q + 1300 * q * q; s += g(rect(-30, -14, 60, 28, CB.brick, `stroke="${CB.brickD}" stroke-width="4"`), `translate(${px},${py}) rotate(${(R() - .5) * 720 * q})`); }
  for (let i = 0; i < 5; i++) { const q = clamp((t - t0) / 1.4); s += circ(x + (R() - .5) * 300 * q, y - 60 * q, 60 + q * 120, '#c9bca8', `opacity="${.55 * (1 - q)}"`); }
  return s;
};
PROPS.sootCloud = (x, y, s = 1, t = 0, k = 1) => { // creeping dark cloud with no face: just menace
  if (k <= 0) return ''; let o = '';
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + t * .4; o += circ(Math.cos(a) * 120 * k, Math.sin(a) * 60 * k, (70 + 20 * Math.sin(t * 2 + i)) * k, '#1a1614', 'opacity=".55"'); }
  return g(o, `translate(${x},${y}) scale(${s})`);
};
function flueSides(t, o = {}) { // near walls of the flue (drawn in front of the climber)
  const cx = o.cx ?? 540, gap = o.gap ?? 215, col = o.col || '#5a3a2e';
  let s = bricks(-300, -200, cx - gap + 300, H + 400, col, { bw: 72, bh: 30 }) + bricks(cx + gap, -200, W + 300 - (cx + gap), H + 400, col, { bw: 72, bh: 30, px: cx + gap + 20 });
  s += rect(-300, -200, cx - gap + 300, H + 400, '#000', 'opacity=".25"') + rect(cx + gap, -200, W + 300, H + 400, '#000', 'opacity=".25"');
  s += rect(cx - gap - 26, -200, 26, H + 400, '#1a1210', 'opacity=".6"') + rect(cx + gap, -200, 26, H + 400, '#1a1210', 'opacity=".6"');
  s += stroke(`M${cx - gap},-200 L${cx - gap},${H + 200} M${cx + gap},-200 L${cx + gap},${H + 200}`, '#120c0a', 10);
  const R = rng(o.seed || 4); for (let i = 0; i < 14; i++) { const sd = i % 2 ? -1 : 1; s += ell(cx + sd * (gap + 30 + R() * 160), R() * H, 60 + R() * 40, 90, '#15100e', 'opacity=".35"'); }
  if (o.fire) s += rect(-300, H - 700, W + 600, 900, 'url(#cbFireGlow)', `opacity="${o.fire}"`);
  return s;
}

// ---------- backgrounds ----------
function cbSky(time) {
  if (time === 'night') return sky([[0, '#11142a'], [.6, '#262a48'], [1, '#3e3a52']]);
  if (time === 'dusk') return sky([[0, '#3a2c4a'], [.55, '#a8604a'], [1, '#e0a060']]);
  if (time === 'dawn') return sky([[0, '#f0b87a'], [.5, '#f8d8a0'], [1, '#fff0c8']]);
  if (time === 'grey') return sky([[0, '#7a7a78'], [1, '#b8b2a2']]);
  if (time === 'modern') return sky([[0, '#7ab8e8'], [1, '#d8ecf4']]);
  return sky([[0, '#b8a478'], [.6, '#d8c898'], [1, '#ece0b8']]); // smoggy day
}
BG.london_street = (t, o = {}) => {
  const tm = o.time || 'day', n = tm === 'night', px = o.px || 0;
  let s = cbSky(tm);
  if (n) s += moon(820, 300, 70); else if (tm !== 'grey') s += circ(760 + px * .1, 330, 90, tm === 'dusk' ? '#f0a070' : '#f4e0a8', 'opacity=".8"');
  s += stPauls(300 + px * .15, 980, .9, n ? '#2a2a40' : tm === 'dusk' ? '#6a4a5a' : '#a89a80');
  s += skyline(1050, n ? '#1e2036' : tm === 'dusk' ? '#5a3e4a' : '#8a7e68', 7, { smoke: !n, t });
  s += townhouse(-10 + px * .3, 1470, 1.05, { seed: 1, night: n, smoke: true, t }) + townhouse(350 + px * .3, 1470, 1.05, { seed: 2, night: n, col: '#8a4434', door: '#2a3a2a', smoke: true, t }) + townhouse(710 + px * .3, 1470, 1.05, { seed: 3, night: n, col: '#a45a40' }) + townhouse(1070 + px * .3, 1470, 1.05, { seed: 4, night: n, col: '#8e4c36', door: '#3a2030' });
  s += rect(-200, 1470, W + 400, 80, '#9a9488') + stroke('M-200,1550 L1300,1550', '#6a6458', 10);
  s += rect(-200, 1550, W + 400, 500, '#6e665a');
  const R = rng(9); for (let r = 0; r < 8; r++) for (let i = 0; i < 14; i++) s += ell(-60 + i * 90 + (r % 2) * 45 + (R() - .5) * 10, 1590 + r * 46, 38, 16, shade('#6e665a', (R() - .5) * .2), 'stroke="#4e483e" stroke-width="3"');
  s += lampPost(980 + px * .3, 1560, 1, n || tm === 'dusk');
  if (n) s += rect(-200, -200, W + 400, H + 400, '#0a0c22', 'opacity=".25"');
  if (tm === 'grey') s += rect(-200, -200, W + 400, H + 400, '#4a4a48', 'opacity=".15"');
  return s;
};
BG.rooftops = (t, o = {}) => {
  const tm = o.time || 'day', n = tm === 'night', px = o.px || 0;
  let s = cbSky(tm);
  if (n) { const R = rng(3); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 900, 2 + R() * 3, '#fff8d8', `opacity="${.5 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); s += moon(820, 330, 80); }
  else if (tm === 'dawn') s += circ(300, 820, 200, '#fff3c4', 'opacity=".9"') + rays(300, 820, '#fff6c8', 16, .16, t);
  else s += circ(820, 320, 90, tm === 'dusk' ? '#f0a070' : '#f4e0a8', 'opacity=".8"');
  const far = n ? '#1a1c32' : tm === 'dusk' ? '#5a3e4a' : tm === 'dawn' ? '#c8907a' : '#9a8e74';
  s += stPauls(760 + px * .15, 1060, .7, shade(far, .1));
  s += skyline(1140, far, 5, { smoke: !n && tm !== 'dawn', t });
  s += skyline(1330, shade(far, -.2), 11, { smoke: false });
  if (!o.noStack) s += chimneyStack(o.stackX ?? 540, o.stackY ?? 1640, o.stackS ?? 1.0, { pots: 3, skip: o.skip, smoke: o.smoke, t, smokeCol: o.smokeCol });
  const rc = n ? '#2a303e' : CB.slate;
  s += path('M-200,1600 L1300,1560 L1300,2200 L-200,2200Z', rc, `stroke="${CB.slateD}" stroke-width="8"`);
  for (let i = 0; i < 9; i++) s += stroke(`M-200,${1660 + i * 60} L1300,${1622 + i * 60}`, shade(rc, -.25), 4, 'opacity=".6"');
  s += stroke('M-200,1600 L1300,1560', shade(rc, .25), 14);
  if (n) s += rect(-200, -200, W + 400, H + 400, '#0a0c22', 'opacity=".2"');
  return s;
};
BG.flue = (t, o = {}) => { // inside a chimney: sooty back wall, light at the top, optional fire glow below
  let s = grad('cbFireGlow', [[0, 'rgba(255,120,30,0)'], [.6, 'rgba(255,110,30,.55)'], [1, 'rgba(255,200,80,.9)']]);
  s += bricks(-200, -200, W + 400, H + 400, '#3a2c26', { bw: 80, bh: 34, mortar: '#1a1210' });
  s += grad('cbFlueShade', [[0, 'rgba(0,0,0,.2)'], [.5, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,.75)']]) + rect(-200, -200, W + 400, H + 400, 'url(#cbFlueShade)');
  if (o.light !== false) s += rect(540 - 170, -200, 340, 420, '#f4ead0', 'opacity=".85"') + rect(540 - 240, -200, 480, 700, '#f4ead0', 'opacity=".12"');
  const R = rng(o.seed || 2); for (let i = 0; i < 16; i++) s += ell(R() * W, R() * H, 90 + R() * 60, 40 + R() * 30, '#0e0a08', 'opacity=".4"');
  if (o.fire) s += rect(-200, H - 900, W + 400, 1100, 'url(#cbFireGlow)', `opacity="${o.fire}"`);
  return s;
};
BG.cellar = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#4a423a');
  const R = rng(8); for (let i = 0; i < 80; i++) s += ell(R() * W, 200 + R() * 1300, 40 + R() * 30, 22 + R() * 10, shade('#4a423a', (R() - .5) * .3), 'stroke="#2a241e" stroke-width="3"');
  s += path('M-200,-200 L1280,-200 L1280,420 Q540,160 -200,420Z', '#2a241e'); // low vault
  s += rect(700, 300, 240, 140, '#c8c0a0', 'stroke="#1e1a16" stroke-width="10"') + stroke('M740,300 L740,440 M780,300 L780,440 M820,300 L820,440 M860,300 L860,440 M900,300 L900,440', '#1e1a16', 10);
  s += path('M700,440 L940,440 L1200,1500 L300,1500Z', '#fff3d0', 'opacity=".08"');
  s += rect(-200, 1500, W + 400, 700, '#2e2824') + stroke('M-200,1500 L1300,1500', '#1a1612', 8);
  for (let i = 0; i < 7; i++) s += rect(40 + i * 24, 900 - i * 70, 160, 24, '#5a4a3a', 'stroke="#2a241e" stroke-width="4"'); // steps up to the street
  if (!o.noSacks) s += PROPS.sootSack(900, 1560, 1.1, 3) + PROPS.sootSack(1060, 1580, 1.0, 5) + PROPS.sootSack(980, 1420, .9, 7) + PROPS.sootSack(120, 1580, 1.0, 9);
  s += rgrad('cbVig', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.65)']]) + rect(-200, -200, W + 400, H + 400, 'url(#cbVig)');
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#000', `opacity="${o.dark}"`);
  return s;
};
function fireplace(x, y, s = 1, o = {}) { // marble fireplace, origin = floor centre; opening 300x300
  const t = o.t || 0;
  let h = bricks(-250, -1500, 500, 1000, '#6a8a82', { bw: 500, bh: 1000, mo: 0 }); // chimney breast
  h += rect(-250, -1500, 500, 1000, 'none', 'stroke="#3e5a52" stroke-width="6"');
  h += rect(-270, -520, 540, 520, '#efe6d6', 'stroke="#a89c86" stroke-width="7"') + rect(-300, -560, 600, 46, '#f7f0e2', 'stroke="#a89c86" stroke-width="7"');
  h += rect(-170, -340, 340, 340, '#140e0c', 'stroke="#a89c86" stroke-width="6"') + rect(-150, -320, 300, 60, '#2a1e18');
  h += rect(-230, -20, 460, 24, '#cfc4b0');
  if (o.fire) h += flames(0, -16, o.fire === 'straw' ? .9 : .6, t, o.fireK ?? 1) + (o.fire === 'straw' ? strawPile(0, -10, .8) : rect(-100, -40, 200, 34, '#1e1a18', 'rx="8"'));
  if (o.feet) h += g(ell(-24, 0, 24, 14, '#2a1d17') + ell(24, 0, 24, 14, '#2a1d17') + rect(-44, -60, 88, 60, '#5a524c'), `translate(0,${-300 + (o.feetY || 0)})`);
  h += rect(-160, -880, 320, 280, '#c9a043', 'stroke="#8a6a22" stroke-width="10"') + rect(-136, -856, 272, 232, '#8aa0a0'); // gilt mirror
  h += rect(-200, -620, 60, 60, '#c9a043') + circ(-170, -640, 34, '#f7f0e2', 'stroke="#8a6a22" stroke-width="5"') + rect(150, -640, 20, 80, '#f7f0e2') + ell(160, -656, 8, 14, '#ffcf4a');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
BG.parlour = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#5f8f86');
  for (let i = 0; i < 16; i++) s += rect(-200 + i * 100, -200, 40, 1600, '#6e9d94');
  s += rect(-200, 1180, W + 400, 30, '#f1ece1') + rect(-200, 1210, W + 400, 330, '#4e7a72');
  s += rect(-200, 1540, W + 400, 600, '#6a4026');
  for (let i = 0; i < 10; i++) s += stroke(`M-200,${1560 + i * 44} L1300,${1560 + i * 44}`, '#4a2a16', 3, 'opacity=".4"');
  s += path('M40,1640 L1040,1640 L1200,1920 L-120,1920Z', '#a83a3a') + path('M80,1660 L1000,1660 L1140,1900 L-60,1900Z', 'none', 'stroke="#e0b060" stroke-width="8"');
  s += fireplace(o.fx ?? 540, 1560, o.fs ?? 1, { ...o, t });
  s += rgrad('cbVig2', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.4)']]) + rect(-200, -200, W + 400, H + 400, 'url(#cbVig2)');
  return s;
};
BG.garret = (t, o = {}) => { // bare room of a starving family
  let s = rect(-200, -200, W + 400, H + 400, '#8a6e52');
  for (let i = 0; i < 14; i++) s += stroke(`M${-200 + i * 110},-200 L${-200 + i * 110},1500`, '#6a5238', 5);
  s += path('M-200,-200 L1280,-200 L1280,300 L-200,700Z', '#5a4634') + stroke('M-200,700 L1280,300', '#3a2a1e', 14);
  s += rect(640, 640, 230, 230, '#a8b4b8', 'stroke="#4a3626" stroke-width="12"') + stroke('M755,640 L755,870 M640,755 L870,755', '#4a3626', 8) + stroke('M670,660 L720,720 L700,760', '#e8eef0', 4);
  s += rect(-200, 1500, W + 400, 700, '#5e4a36'); for (let i = 0; i < 8; i++) s += stroke(`M-200,${1530 + i * 60} L1300,${1530 + i * 60}`, '#3e3020', 4, 'opacity=".6"');
  s += rect(60, 1380, 200, 130, '#7a5a3a', 'stroke="#4a3626" stroke-width="6"') + ell(160, 1372, 60, 16, '#e8e0d0', 'stroke="#8a7a6a" stroke-width="5"');
  s += path('M720,1520 Q700,1440 760,1430 L1080,1430 Q1120,1450 1100,1520Z', '#c9b27a', 'stroke="#8a7440" stroke-width="6"');
  s += rgrad('cbVig3', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]) + rect(-200, -200, W + 400, H + 400, 'url(#cbVig3)');
  return s;
};
BG.study = (t, o = {}) => { // 1770s doctor's study
  let s = rect(-200, -200, W + 400, H + 400, '#6a4a32');
  const cols = ['#8a2a2a', '#2a4a6a', '#3a5a2a', '#6a4a1a', '#4a2a4a', '#a0803a'];
  for (let sh = 0; sh < 4; sh++) { const y = 240 + sh * 280; s += rect(-200, y + 230, W + 400, 26, '#3e2a1a'); const R = rng(sh + 3); let x = -180; while (x < W + 180) { const w = 30 + R() * 26, h = 150 + R() * 70; s += rect(x, y + 230 - h, w, h, cols[Math.floor(R() * 6)], 'stroke="#2a1a10" stroke-width="3"'); x += w + 2; } }
  s += rect(-200, 1420, W + 400, 800, '#3e2a1a');
  s += rect(-200, 1500, W + 400, 60, '#5a3a22', 'stroke="#2a1a10" stroke-width="6"');
  s += candle(880, 1500, t) + candle(950, 1500, t);
  s += rgrad('cbVig4', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.5)']]) + rect(-200, -200, W + 400, H + 400, 'url(#cbVig4)');
  return s;
};
BG.hospital = (t, o = {}) => { // Fulbourn-style Victorian brick hospital
  let s = cbSky('grey');
  s += skyline(1150, '#8a8a84', 3);
  s += rect(880, 300, 110, 900, CB.brick, `stroke="${CB.brickD}" stroke-width="6"`) + rect(866, 290, 138, 30, CB.stone);
  s += smokePuffs(935, 280, 1, t, 4, '#6a6a66', .5);
  s += bricks(-200, 700, W + 400, 800, '#a85a40', { bw: 40, bh: 16, mw: 2, mo: .5 }) + rect(-200, 700, W + 400, 800, 'none', 'stroke="#5a2618" stroke-width="6"');
  s += path('M-220,700 L-100,560 L1180,560 L1300,700Z', CB.slate, `stroke="${CB.slateD}" stroke-width="6"`);
  s += path('M380,700 L540,470 L700,700Z', '#a85a40', 'stroke="#5a2618" stroke-width="6"') + circ(540, 620, 50, '#f1ece1', 'stroke="#8a806e" stroke-width="6"') + stroke('M540,620 L540,590 M540,620 L562,630', '#2a2a2a', 5);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) s += path(`M${-60 + i * 180},${1000 + r * 180 - 130} Q${-20 + i * 180},${1000 + r * 180 - 170} ${20 + i * 180},${1000 + r * 180 - 130} L${20 + i * 180},${1000 + r * 180} L${-60 + i * 180},${1000 + r * 180}Z`, '#3e4a5c', `stroke="${CB.stone}" stroke-width="8"`);
  s += rect(-200, 1500, W + 400, 700, '#7a9a5a') + path('M440,1500 L640,1500 L800,1920 L280,1920Z', '#b8aa88');
  for (let i = 0; i < 14; i++) s += stroke(`M${-180 + i * 100},1700 L${-180 + i * 100},1560`, '#2a2a2e', 8);
  s += stroke('M-200,1580 L1300,1580 M-200,1660 L1300,1660', '#2a2a2e', 7);
  s += rect(-200, -200, W + 400, H + 400, '#4a4a48', 'opacity=".12"');
  return s;
};
BG.hospital_wall = (t, o = {}) => { // close-up: brick chimney-breast wall inside the hospital, with a hole
  let s = bricks(-200, -200, W + 400, H + 400, '#a8644a', { bw: 90, bh: 36, mortar: '#5a2e20' });
  s += rect(-200, -200, W + 400, H + 400, '#000', 'opacity=".12"');
  s += rect(-200, 1520, W + 400, 700, '#8a8074') + stroke('M-200,1520 L1300,1520', '#4a443a', 10);
  const k = clamp(o.hole || 0);
  if (k > 0) {
    const r = 80 + 180 * k;
    s += path(`M${540 - r},1000 L${540 - r * .7},${1000 - r * .8} L${540 - r * .1},${1000 - r} L${540 + r * .6},${1000 - r * .85} L${540 + r},${1000 - r * .1} L${540 + r * .8},${1000 + r * .7} L${540 + r * .1},${1000 + r} L${540 - r * .8},${1000 + r * .75}Z`, '#140e0c', 'stroke="#5a2e20" stroke-width="12"');
    s += rect(540 - r * .5, 1000 - r, r, 2 * r, '#2a1e18', 'opacity=".6"');
  }
  if (o.rubble) { const R = rng(4); for (let i = 0; i < 18; i++) s += g(rect(-30, -14, 60, 28, '#a8644a', 'stroke="#5a2e20" stroke-width="4"'), `translate(${260 + R() * 560},${1500 + R() * 60}) rotate(${(R() - .5) * 80})`); s += ell(540, 1520, 340, 40, '#c9bca8', 'opacity=".6"'); }
  s += rgrad('cbVig5', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]) + rect(-200, -200, W + 400, H + 400, 'url(#cbVig5)');
  return s;
};
BG.commons = (t, o = {}) => { // House of Commons chamber
  let s = rect(-200, -200, W + 400, H + 400, '#5a3a22');
  for (let i = 0; i < 6; i++) { const x = -100 + i * 230; s += path(`M${x},760 L${x},360 Q${x + 80},240 ${x + 160},360 L${x + 160},760Z`, '#e8dcb0', 'stroke="#3a2414" stroke-width="12"') + stroke(`M${x + 80},300 L${x + 80},760 M${x},520 L${x + 160},520`, '#3a2414', 8); }
  s += rect(-200, 760, W + 400, 40, '#3a2414');
  s += path('M440,820 L640,820 L640,1000 L440,1000Z', '#4a2a14', 'stroke="#2a1608" stroke-width="6"') + path('M420,820 L540,700 L660,820Z', '#6a4222', 'stroke="#2a1608" stroke-width="6"') + circ(540, 760, 20, '#c9a043');
  s += path('M400,1000 L680,1000 L1000,1920 L80,1920Z', '#2f6b4a');
  s += stroke('M470,1000 L270,1920 M610,1000 L810,1920', '#b8302b', 8);
  for (let i = 0; i < 5; i++) {
    const y0 = 980 + i * 190;
    s += path(`M-200,${y0 + 120} L${400 - i * 70},${y0 - 10 + i * 6} L${400 - i * 70},${y0 + 50 + i * 6} L-200,${y0 + 200}Z`, '#3f8a5a', 'stroke="#1e4a30" stroke-width="6"');
    s += path(`M1280,${y0 + 120} L${680 + i * 70},${y0 - 10 + i * 6} L${680 + i * 70},${y0 + 50 + i * 6} L1280,${y0 + 200}Z`, '#3f8a5a', 'stroke="#1e4a30" stroke-width="6"');
  }
  return s;
};
BG.wedding = (t, o = {}) => { // modern church wedding
  let s = cbSky('modern') + cloud(200, 300, 1, '#fff') + cloud(860, 220, .8, '#fff');
  s += rect(-200, 500, W + 400, 1100, '#cfc4ae') + (() => { const R = rng(6); let q = ''; for (let i = 0; i < 60; i++) q += rect(-200 + (i % 10) * 160 + (Math.floor(i / 10) % 2) * 80, 520 + Math.floor(i / 10) * 170, 150, 160, shade('#cfc4ae', (R() - .5) * .12), 'stroke="#a89c86" stroke-width="4"'); return q; })();
  s += path('M300,1500 L300,900 Q540,620 780,900 L780,1500Z', '#6a4a2a', 'stroke="#8a806e" stroke-width="30"') + stroke('M540,760 L540,1500', '#4a2a16', 8);
  s += rect(-200, 1500, W + 400, 80, '#e6ddd0') + rect(-200, 1580, W + 400, 80, '#d8cfc0') + rect(-200, 1660, W + 400, 400, '#c8bfb0');
  s += ell(80, 1480, 140, 110, '#4a8a4a') + ell(1000, 1480, 140, 110, '#4a8a4a');
  return s;
};

// =====================================================================
// CAST
// =====================================================================
const BOY = { outfit: 'sweepkid', hair: 'shaggy', hairColor: '#2e2420', skin: '#d4a87e', soot: .7, robe: '#4e4640' };
const BOY_CLEAN = { ...BOY, soot: 0, hairColor: '#8a5a2b', robe: '#7a6a58' };
const MASTER = { outfit: 'coat', hair: 'short', hairColor: '#2a1d17', beard: 'stubble', hat: 'tophat', dent: true, hatCol: '#22201e', soot: .5, expr: 'smug' };
const DAD = { outfit: 'tunic', robe: '#6a5a44', belt: '#3e2c1c', hair: 'shaggy', hairColor: '#5a3a22', beard: 'full', thin: .5 };
const MOM = { outfit: 'shawl', hair: 'updo', hairColor: '#6a4022', thin: .5, robe: '#5a4a5a', shawlCol: '#7a5a3a' };
const SIB = { outfit: 'sweepkid', hair: 'bob', hairColor: '#8a5a2b', robe: '#8a6a6a', thin: .5 };
const POTT = { outfit: 'frock', hair: 'wig', robe: '#3a2a4a', vest: '#c9a043' };
const OLDSWEEP = { outfit: 'coat', hair: 'short', hairColor: '#9a968e', beard: 'stubble', soot: .8, robe: '#3a3430' };
const SHAFT = { outfit: 'frock', hair: 'bald', chops: true, beard: 'chops', hairColor: '#e8e4dc', hat: 'tophat', robe: '#1e1e26', vest: '#4a4a52' };
const GEORGE = { ...BOY, hat: 'flatcap', hatCol: '#3a3430', robe: '#4a4a44', skin: '#e0b48a' };
const WORKER = { outfit: 'coat', robe: '#5a4a3a', hair: 'short', hairColor: '#5a3a22', hat: 'flatcap', hatCol: '#6a5a44', kerchief: '#3a5a7a' };
const LADY = { outfit: 'dress', hair: 'updo', hairColor: '#c9a050', robe: '#d88aa0', pattern: 'none', belt: '#f7f0e2', collar: '#f7f0e2' };
const RICHKID = { outfit: 'frock', hair: 'curly', hairColor: '#c9a050', robe: '#3a5a8a', vest: '#f1ece1' };
const BRIDE = { outfit: 'gown', hair: 'updo', hairColor: '#6a4022', hat: 'veil' };
const MODSWEEP = { outfit: 'coat', hair: 'short', hairColor: '#4a3020', hat: 'tophat', robe: '#1e1c1e', kerchief: '#e8e4dc', soot: .25 };

const hiddenBoyPot = (x, y, s) => (t) => g(potSvg(1, { soot: true }), `translate(${x},${y}) scale(${s})`);

window.STORY = {
  title: 'The Climbing Boy',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: BOY, clean: BOY_CLEAN, master: MASTER, dad: DAD, mom: MOM, sib: SIB, pott: POTT, oldsweep: OLDSWEEP,
    shaft: SHAFT, george: GEORGE, w1: WORKER, w2: { ...WORKER, robe: '#4a4a3a', hat: null, hairColor: '#8a6a4a' }, lady: LADY, richkid: RICHKID,
    bride: BRIDE, modsweep: MODSWEEP,
  },
  captions: {
    skip: ['The Climbing Boy'],
    red: ['you have to live one', 'so cooked', 'pitch black', 'lit a fire under you', 'sell you', 'Three pounds', 'bags of soot', 'nine inches', 'whole job', 'scrapes right off', 'salt water', 'Climb faster', 'never come out', 'a cancer', 'coming for you', 'cheaper than a brush', 'Nobody follows them', 'George Brewster', 'dies anyway', 'Lord Shaftesbury', 'No more climbing boys', 'For luck'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Climbing Boy-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE CLIMBING BOY', halo: true, bg: '#6e1a1a', char: { ...BOY, pose: 'hold', props: ['handbrush'], expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE SIN EATER', char: { outfit: 'rags', hair: 'shaggy', hairColor: '#3b2a1e', expr: 'grimace', robe: '#5a5048' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Climbing Boy-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['handbrush'], expr: 'scared',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE CLIMBING', 'BOY'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're five", bg: 'flue', music: 'dark', capY: 1640,
      cam: { s0: 1.0, s1: 1.08, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: 1.35, pose: 'armsUp', expr: 'scared', lookY: -1 }],
      front: (t) => flueSides(t, { gap: 250 }) + sootFall(t, 26, 3),
      overlays: [{ type: 'label', at: 'five', text: 'AGE 5', size: 140, y: 170 }],
      sfx: [{ at: 'five', name: 'pop' }],
    },
    { at: "You're stuck inside", bg: 'flue',
      cam: { s0: 1.0, s1: 1.1, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1280, s: 1.0, pose: 'armsUp', expr: 'worried', lookY: -1, keys: [{ at: 'stuck', fx: 'shake', dur: .4, amp: 10 }, { at: 'stuck', expr: 'scared' }, { at: 'pitch', lookY: 0, look: -1, dur: .2 }] }],
      front: (t, lt, sh) => flueSides(t, { gap: 190 }) + sootFall(t, 30, 5) + rect(-200, -200, W + 400, H + 400, '#000', `opacity="${.6 * prog(t, sh.R('pitch'), .4)}"`),
      sfx: [{ at: 'stuck', name: 'thud', gain: -6 }, { at: 'black', name: 'boom', gain: -10 }],
    },
    { at: 'Your knees are bleeding', bg: 'flue',
      cam: { s0: 1.25, s1: 1.32, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1720, s: 1.45, pose: 'armsUp', expr: 'grimace', shiver: 2, scuff: 0, keys: [{ at: 'bleeding', scuff: 1, dur: .3 }] }],
      front: (t) => flueSides(t, { gap: 270 }) + sootFall(t, 22, 8),
      sfx: [{ at: 'bleeding', name: 'squish', gain: -10 }],
    },
    { at: 'And somebody just lit', bg: 'flue', bgo: { fire: .0 },
      cam: { s0: 1.0, s1: 1.04, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 820, s: .85, pose: 'armsUp', expr: 'worried', keys: [{ at: 'lit', lookY: 1, dur: .2 }, { at: 'fire', expr: 'shocked' }, { at: 'fire', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t, lt, sh) => flueSides(t, { gap: 165, fire: prog(t, sh.R('fire'), .5) }) + flames(540, 1960, 1.3, t, prog(t, sh.R('lit'), .6, Ease.out)) + smokePuffs(540, 1500, 1.2, t, 3, '#6a625a', .5 * prog(t, sh.R('fire'), .5)) + PROPS.question(840, 560, 1, (t - sh.R('why')) / .3),
      particles: [{ kind: 'embers', n: 24, seed: 5 }],
      sfx: [{ at: 'lit', name: 'whoosh_big', gain: -4 }, { at: 'why', name: 'uhoh', gain: -6 }],
    },

    // ---------------- LONDON ----------------
    { at: 'London', bg: 'london_street', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'master', x: 700, y: 1800, s: 1.3, pose: 'stand', props: ['brush'], expr: 'smug' },
        { id: 'hero', x: 370, y: 1830, s: .85, pose: 'stand', props: ['sack'], expr: 'worried', look: 1 }],
      overlays: [{ type: 'location', title: 'LONDON', sub: '1785', y: 170 }],
    },
    { at: 'Your family is starving', bg: 'garret',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'dad', x: 230, y: 1760, s: 1.3, expr: 'sad' },
        { id: 'mom', x: 850, y: 1760, s: 1.3, expr: 'sad', pose: 'hold' },
        { id: 'sib', x: 660, y: 1800, s: .7, expr: 'sad', look: -1 },
        { id: 'clean', x: 460, y: 1820, s: .85, expr: 'worried', thin: .5, keys: [{ at: 'starving', fx: 'shiver', dur: .5 }] }],
      sfx: [{ at: 'starving', name: 'sad', gain: -8 }],
    },
    { at: 'So they sell you', bg: 'garret',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'dad', x: 200, y: 1760, s: 1.3, expr: 'sad', keys: [{ at: 'pounds', pose: 'hold', props: ['coins'] }] },
        { id: 'clean', x: 500, y: 1820, s: .85, expr: 'worried', thin: .5, keys: [{ at: 'sell', expr: 'shocked' }, { at: 'sell', fx: 'hop', dur: .3, amp: 30 }, { at: 'pounds', look: 1, dur: .2 }] },
        { id: 'master', x: 1350, y: 1780, s: 1.35, flip: true, expr: 'smug', pose: 'stand', keys: [{ at: 'sell', x: 850, dur: .5, ease: 'out' }, { at: 'Three', pose: 'point' }] }],
      front: (t, lt, sh) => { let s = ''; const t0 = sh.R('Three'); for (let i = 0; i < 3; i++) { const q = clamp((t - t0 - i * .15) / .45); if (q <= 0 || q >= 1) continue; s += g(coinSvg(1.3), `translate(${lerp(760, 280, q)},${lerp(1250, 1380, q) - Math.sin(q * Math.PI) * 220})`); } return s; },
      overlays: [{ type: 'label', at: 'Three', text: '3 POUNDS', size: 130, y: 190 }],
      sfx: [{ at: 'sell', name: 'boom', gain: -6 }, { at: 'Three', name: 'pop_hi', gain: -6 }, { at: 'pounds', name: 'ding', gain: -6 }],
    },
    { at: 'A master sweep takes you home', bg: 'london_street', bgo: { time: 'dusk' }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05, oy: 1200, x1: -30 },
      actors: [
        { id: 'master', x: 240, y: 1800, s: 1.3, expr: 'smug', props: ['brush'], keys: [{ at: 0, x: 760, dur: 2.2, ease: 'linear' }, ...[0, .4, .8, 1.2, 1.6, 2.0].map(a => ({ at: a, fx: 'hop', dur: .35, amp: 14 }))] },
        { id: 'clean', x: 20, y: 1830, s: .85, expr: 'sad', props: ['sack'], keys: [{ at: 0, x: 470, dur: 2.2, ease: 'linear' }, ...[.2, .6, 1.0, 1.4, 1.8].map(a => ({ at: a, fx: 'hop', dur: .3, amp: 14 }))] }],
    },
    { at: 'Home is a cellar', bg: 'cellar', music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [{ id: 'hero', x: 480, y: 1720, s: 1.05, expr: 'worried', soot: .3, look: -1, keys: [{ at: 'cellar', look: 1, dur: .4 }] }],
      particles: [{ kind: 'dust', n: 20, seed: 4 }],
      sfx: [{ at: 'cellar', name: 'thud', gain: -8 }],
    },
    { at: 'You sleep on bags of soot', bg: 'cellar', bgo: { noSacks: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1300 },
      back: (t) => PROPS.sootSack(300, 1700, 1.5, 2) + PROPS.sootSack(760, 1710, 1.5, 4) + PROPS.sootSack(540, 1760, 1.6, 6),
      actors: [{ id: 'hero', x: 540, y: 1620, s: .95, pose: 'seated', expr: 'sleep', soot: .5, headRot: 14 }],
      front: (t) => sootFall(t, 24, 9, { op: .5 }),
      sfx: [{ at: 'soot', name: 'squish', gain: -10 }],
    },

    // ---------------- DAY ONE ----------------
    { at: 'Day one', bg: 'parlour', trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [
        { id: 'hero', x: 220, y: 1800, s: .9, expr: 'worried', soot: .4, props: ['handbrush'], look: 1 },
        { id: 'master', x: 880, y: 1820, s: 1.3, flip: true, expr: 'smug', keys: [{ at: 'points', pose: 'point' }, { at: 'points', fx: 'nod', dur: .3 }] }],
      overlays: [{ type: 'day', at: 'Day', from: 1, to: 1, countDur: .2, y: 140 }],
      sfx: [{ at: 'points', name: 'pop', gain: -6 }],
    },
    { at: "It's nine inches wide", bg: 'flue',
      cam: { s0: 1.0, s1: 1.1, oy: 900 },
      front: (t, lt, sh) => flueSides(t, { gap: 130 }) + PROPS.measure(410, 670, 1000, prog(t, sh.R('nine'), .4)),
      overlays: [{ type: 'label', at: 'inches', text: '9 INCHES', size: 150, y: 330 }],
      sfx: [{ at: 'nine', name: 'whoosh', gain: -6 }, { at: 'wide', name: 'reveal_hit', gain: -6 }],
    },
    { at: "You're tiny", bg: 'parlour',
      cam: { s0: 1.15, s1: 1.2, oy: 1350 },
      actors: [
        { id: 'master', x: 860, y: 1760, s: 1.3, flip: true, expr: 'smug', pose: 'hips', z: 0, keys: [{ at: 'whole job', fx: 'nod', dur: .5 }] },
        { id: 'hero', x: 540, y: 1545, s: .62, expr: 'worried', soot: .4, props: ['handbrush'], z: 2, keys: [{ at: 'tiny', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'tiny', name: 'pop_hi', gain: -6 }, { at: 'job', name: 'ding', gain: -6 }],
    },

    // ---------------- CLIMBING ----------------
    { at: 'You climb with your knees', bg: 'flue',
      cam: { s0: 1.05, s1: 1.08, oy: 1000, y0: -60, y1: 80 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.1, pose: 'armsUp', expr: 'grimace', lookY: -1, props: ['handbrush'],
        keys: [{ at: 0, y: 1380, dur: 2.2, ease: 'linear' }, ...[0, .5, 1.0, 1.5, 2.0].map(a => ({ at: a, fx: 'hop', dur: .4, amp: 26 }))] }],
      front: (t) => flueSides(t, { gap: 200 }) + sootFall(t, 34, 11),
      sfx: [{ at: 'knees', name: 'squish', gain: -12 }, { at: 'elbows', name: 'squish', gain: -12 }],
    },
    { at: 'The skin scrapes right off', bg: 'flue',
      cam: { s0: 1.35, s1: 1.42, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.45, pose: 'armsUp', expr: 'grimace', scuff: .3, shiver: 2, keys: [{ at: 'scrapes', scuff: 1, dur: .3 }, { at: 'scrapes', fx: 'shake', dur: .4, amp: 10 }] }],
      front: (t) => flueSides(t, { gap: 270 }) + sootFall(t, 20, 12),
      shakes: [{ at: 'scrapes', amp: 10, dur: .3 }],
      sfx: [{ at: 'scrapes', name: 'slash', gain: -8 }],
    },
    { at: 'So he scrubs them', bg: 'parlour', bgo: { fire: 'coal' },
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [
        { id: 'hero', x: 360, y: 1820, s: .95, expr: 'grimace', soot: .6, scuff: 1, pose: 'hold', hands: [[-100, -125], [170, -150]], shiver: 2 },
        { id: 'master', x: 760, y: 1820, s: 1.3, flip: true, expr: 'smug', pose: 'hold', props: ['scrubber'], hands: [[-90, -125], [150, -150]] }],
      front: (t) => g(path('M-60,-100 L60,-100 L50,0 L-50,0Z', '#a0703f', 'stroke="#6b4423" stroke-width="6"') + rect(-64, -80, 128, 12, '#6b4423') + ell(0, -100, 60, 14, '#d8eef4', 'stroke="#6b4423" stroke-width="5"') + CBTXT(0, -20, 48, '#fff', 'SALT', 'stroke="#2a1a10" stroke-width="8" paint-order="stroke"'), 'translate(560,1880)'),
      sfx: [{ at: 'scrubs', name: 'squish', gain: -8 }, { at: 'salt', name: 'slash', gain: -10 }],
    },
    { at: 'Until they go hard', bg: 'parlour', bgo: { fire: 'coal' },
      cam: { s0: 1.35, s1: 1.42, oy: 1250 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.3, expr: 'sad', soot: .6, pose: 'hold', hands: [[-90, -125], [40, -250]], lookY: .5, look: .5,
        keys: [{ at: 'hard', fx: 'nod', dur: .3 }] }],
      sfx: [{ at: 'hard', name: 'thud', gain: -6 }, { at: 'hard+0.2', name: 'thud', gain: -10 }],
    },
    { at: 'When you slow down', bg: 'flue',
      cam: { s0: 1.1, s1: 1.15, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1500, s: 1.1, pose: 'armsUp', expr: 'sick', soot: .8, headRot: -8 }],
      front: (t) => flueSides(t, { gap: 200 }) + sootFall(t, 18, 13),
    },
    { at: 'he lights straw below you', bg: 'parlour', bgo: { fire: 'straw', feet: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [{ id: 'master', x: 880, y: 1820, s: 1.3, flip: true, expr: 'angry', pose: 'hold', props: ['straw'], hands: [[-90, -125], [160, -160]], talk: false, keys: [{ at: 'Climb', talk: true }] }],
      overlays: [{ type: 'bubble', at: 'Climb', text: 'CLIMB<br>FASTER!', x: 800, y: 900 }],
      particles: [{ kind: 'embers', n: 20, seed: 6 }],
      sfx: [{ at: 'straw', name: 'whoosh_big', gain: -6 }, { at: 'Climb', name: 'pop' }],
    },
    { at: 'So you climb', bg: 'flue', bgo: { fire: .8 },
      cam: { s0: 1.0, s1: 1.05, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 2100, s: 1.0, pose: 'armsUp', expr: 'scared', soot: .8, lookY: -1,
        keys: [{ at: 0, y: 900, dur: 1.3, ease: 'in' }, ...[0, .25, .5, .75, 1.0].map(a => ({ at: a, fx: 'hop', dur: .22, amp: 30 }))] }],
      front: (t) => flueSides(t, { gap: 190, fire: .8 }) + flames(540, 2000, 1.2, t, 1),
      particles: [{ kind: 'embers', n: 30, seed: 7 }],
      sfx: [{ at: 'climb', name: 'whoosh_fast' }, { at: 'climb+0.4', name: 'whoosh_fast', gain: -4 }],
    },
    { at: 'At the top', bg: 'rooftops', bgo: { skip: 1 }, trans: 'flash', music: 'wonder',
      cam: { s0: 1.35, s1: 1.15, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1480, s: .62, pose: 'stand', expr: 'worried', soot: 1, opacity: 1,
        keys: [{ at: 'pop', y: 1235, dur: .25, ease: 'back' }, { at: 'pop', pose: 'armsUp', expr: 'happy', props: ['handbrush'] }, { at: 'shout', talk: true }, { at: 'know', talk: false }] }],
      front: (t, lt, sh) => g(potSvg(1, { soot: true }), 'translate(540,1222)') + smokePuffs(540, 1060, .8, t, 7, '#2a2624', .55 * prog(t, sh.R('pop'), .2)),
      overlays: [{ type: 'bubble', at: 'shout', until: 'know', text: 'SWEEP!', x: 760, y: 820 }],
      sfx: [{ at: 'pop', name: 'pop_hi' }, { at: 'shout', name: 'sparkle', gain: -8 }],
    },
    { at: 'Some boys never come out', bg: 'rooftops', bgo: { time: 'dusk', smoke: [0, 2] }, music: 'dark',
      cam: { s0: 1.2, s1: 1.3, oy: 1150 },
      front: (t) => g(rect(-10, -60, 20, 80, CB.woodL, `stroke="${CB.woodD}" stroke-width="4"`) + rect(-44, -104, 88, 48, '#2a2420', 'rx="10"'), 'translate(560,1236) rotate(72)'),
      particles: [{ kind: 'dust', n: 14, seed: 2 }],
      sfx: [{ at: 'never', name: 'sad', gain: -6 }],
    },

    // ---------------- SOOT ----------------
    { at: 'You eat soot', bg: 'cellar',
      cam: { s0: 1.15, s1: 1.22, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.3, expr: 'sad', pose: 'chew', chew: true, props: ['bread'], soot: .8, keys: [{ at: 'breathe', chew: false, pose: 'cover', expr: 'grimace', hands: [[-90, -125], [30, -350]] }, { at: 'breathe', fx: 'shake', dur: .5, amp: 10 }] }],
      front: (t) => sootFall(t, 40, 14, { op: .7 }),
      sfx: [{ at: 'eat', name: 'squish', gain: -8 }, { at: 'breathe+0.2', name: 'thud', gain: -12 }],
    },
    { at: 'Nobody gives you a bath', bg: 'london_street', bgo: { time: 'grey' },
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      actors: [
        { id: 'hero', x: 330, y: 1840, s: 1.0, expr: 'sad', soot: .8, props: ['sack'], keys: [{ at: 'bath', soot: 1.2, dur: .6 }] },
        { id: 'lady', x: 900, y: 1800, s: 1.25, flip: true, expr: 'neutral', keys: [{ at: 'bath', expr: 'disgust', look: 1 }] },
        { id: 'richkid', x: 700, y: 1830, s: .8, flip: true, expr: 'neutral', keys: [{ at: 'bath', pose: 'cover', expr: 'disgust', hands: [[-90, -125], [40, -370]] }] }],
      front: (t) => sootFall(t, 12, 15, { op: .5 }),
      sfx: [{ at: 'bath', name: 'whoosh', gain: -8 }],
    },

    // ---------------- DOCTOR ----------------
    { at: 'A London doctor', bg: 'study', trans: 'whip', music: 'mischief',
      cam: { s0: 1.05, s1: 1.12, oy: 1250 },
      actors: [
        { id: 'oldsweep', x: 280, y: 1820, s: 1.25, expr: 'sick' },
        { id: 'pott', x: 780, y: 1820, s: 1.35, flip: true, expr: 'neutral', pose: 'point', props: ['glass'], hands: [[-90, -125], [150, -330]], keys: [{ at: 'notices', expr: 'worried' }, { at: 'something', fx: 'tilt', dur: .4 }] }],
      sfx: [{ at: 'notices', name: 'tick', gain: -6 }],
    },
    { at: 'Sweeps get a cancer', bg: 'study',
      cam: { s0: 1.25, s1: 1.32, oy: 1050 },
      actors: [{ id: 'pott', x: 540, y: 1900, s: 1.5, expr: 'worried', keys: [{ at: 'cancer', expr: 'shocked' }, { at: 'cancer', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'poster', at: 'cancer', lines: [["SWEEPS'", 'w'], ['CANCER', 'r']], sizes: [120, 170], y: 110 }],
      sfx: [{ at: 'cancer', name: 'reveal_hit', gain: -4 }],
    },
    { at: "It's the first cancer", bg: 'study',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'pott', x: 540, y: 1820, s: 1.3, expr: 'worried', pose: 'hold', props: ['book'] }],
      overlays: [{ type: 'label', at: 'first', text: '1775', size: 150, y: 190 }, { type: 'poster', at: 'job', lines: [['FIRST EVER', 'w'], ['JOB CANCER', 'r']], sizes: [100, 130], y: 420 }],
      sfx: [{ at: 'first', name: 'gong', gain: -8 }],
    },
    { at: "And it's coming for you", bg: 'cellar', bgo: { dark: .25 }, music: 'dark',
      cam: { s0: 1.1, s1: 1.2, oy: 1300 },
      back: (t) => PROPS.sootSack(300, 1700, 1.5, 2) + PROPS.sootSack(760, 1710, 1.5, 4) + PROPS.sootSack(540, 1760, 1.6, 6),
      actors: [{ id: 'hero', x: 540, y: 1620, s: .95, pose: 'seated', expr: 'sleep', soot: .9, headRot: 14 }],
      front: (t, lt) => PROPS.sootCloud(lerp(-100, 250, clamp(lt / 2)), 1050, 1.2, t, 1) + PROPS.sootCloud(lerp(1200, 860, clamp(lt / 2)), 1150, 1.0, t, 1),
      sfx: [{ at: 'coming', name: 'boom', gain: -8 }],
    },

    // ---------------- THE BRUSH ----------------
    { at: 'Then someone invents a brush', bg: 'rooftops', bgo: { skip: 1 }, trans: 'flash', music: 'wonder',
      cam: { s0: 1.2, s1: 1.25, oy: 1150 },
      actors: [{ id: 'hero', x: 860, y: 1600, s: .8, expr: 'worried', soot: .9, keys: [{ at: 'works', expr: 'happy' }, { at: 'works', fx: 'hop', dur: .35, amp: 30 }] }],
      front: (t, lt, sh) => { const k = prog(t, sh.R('brush'), .5, Ease.back); return g(potSvg(1, { soot: true }), 'translate(540,1222)') + (k > 0 ? g(rect(-8, 0, 16, 260, CB.woodL, `stroke="${CB.woodD}" stroke-width="4"`) + stroke('M-10,80 L10,80 M-10,170 L10,170', CB.woodD, 6) + sweepHead(1.1, t, t * 8), `translate(540,${1150 - 240 * k})`) + g(potSvg(1, { soot: true }), 'translate(540,1222)') : ''); },
      particles: [{ kind: 'sparkles', n: 14, seed: 4 }],
      sfx: [{ at: 'brush', name: 'sparkle' }, { at: 'works', name: 'ding', gain: -6 }],
    },
    { at: "But you're cheaper", bg: 'parlour', music: 'mischief',
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      actors: [
        { id: 'master', x: 720, y: 1820, s: 1.35, expr: 'smug', pose: 'hold', props: ['brush'], brushRot: 0, keys: [{ at: 'cheaper', brushRot: 95, dur: .35, ease: 'out' }, { at: 'brush', props: [], pose: 'point', flip: true }] },
        { id: 'hero', x: 300, y: 1830, s: .9, expr: 'worried', soot: .9, keys: [{ at: 'brush', expr: 'sad' }] }],
      overlays: [{ type: 'poster', at: 'cheaper', lines: [['CHEAPER', 'w'], ['THAN A BRUSH', 'r']], sizes: [130, 120], y: 110 }],
      sfx: [{ at: 'cheaper', name: 'whoosh', gain: -6 }, { at: 'brush', name: 'thud' }],
    },
    { at: 'Years pass', bg: 'parlour', bgo: { fire: 'coal' },
      cam: { s0: 1.0, s1: 1.06, oy: 1250 },
      actors: [{ id: 'master', x: 820, y: 1820, s: 1.3, flip: true, expr: 'neutral', pose: 'stand', keys: [{ at: 'Laws', pose: 'hold', props: ['scroll'] }, { at: 'Nobody', expr: 'smug', props: [], pose: 'swing' }] }],
      front: (t, lt, sh) => { const t0 = sh.R('Nobody'); const q = clamp((t - t0) / .6); return PROPS.yearCount(t, sh.R('Years'), 1.6, 1788, 1864, 540, 480, 1) + (t >= t0 && q < 1 ? g(rect(-60, -80, 120, 150, '#f1e6c8', 'stroke="#a08a5a" stroke-width="5"') + CBTXT(0, -10, 42, '#6a4a2a', 'LAW'), `translate(${lerp(760, 560, q)},${lerp(1350, 1500, q) - Math.sin(q * Math.PI) * 200}) rotate(${q * 300}) scale(${1 - q * .5})`) : ''); },
      sfx: [{ at: 'Laws', name: 'pop' }, { at: 'Nobody', name: 'whoosh' }, { at: 'follows', name: 'whoosh_big', gain: -8 }],
    },

    // ---------------- GEORGE BREWSTER ----------------
    { at: 'Eighteen seventy-five', bg: 'hospital', trans: 'flash', music: 'dark',
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      overlays: [{ type: 'label', at: 'Eighteen', text: '1875', size: 150, y: 190 }],
      sfx: [{ at: 'Eighteen', name: 'gong', gain: -8 }],
    },
    { at: 'named George Brewster', bg: 'flue',
      cam: { s0: 1.1, s1: 1.2, oy: 1100 },
      actors: [{ id: 'george', x: 540, y: 1640, s: 1.3, pose: 'armsUp', expr: 'worried', lookY: -1, keys: [{ at: 'stuck', expr: 'scared', fx: 'shake', dur: .5, amp: 8 }] }],
      front: (t) => flueSides(t, { gap: 235, col: '#6a3a2e' }) + sootFall(t, 26, 16),
      overlays: [{ type: 'poster', at: 'George', until: 'hospital', lines: [['GEORGE', 'w'], ['BREWSTER', 'r']], sizes: [110, 140], y: 110 }, { type: 'label', at: 'hospital', text: 'AGE 12', size: 140, y: 170 }],
      sfx: [{ at: 'stuck', name: 'thud', gain: -6 }],
    },
    { at: 'They smash the wall', bg: 'hospital_wall', bgo: { hole: 0 },
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t, lt, sh) => BG.hospital_wall(t, { hole: prog(t, sh.R('smash'), .3) }),
      actors: [
        { id: 'w1', x: 200, y: 1800, s: 1.25, expr: 'angry', pose: 'swing', props: ['pick'], pickRot: -40, keys: [{ at: 'smash', pickRot: 40, dur: .2 }, { at: 'wall', pickRot: -40, dur: .3 }, { at: 'pull', pickRot: 40, dur: .2 }] },
        { id: 'w2', x: 880, y: 1800, s: 1.25, flip: true, expr: 'worried', pose: 'swing', props: ['pick'], pickRot: -40, keys: [{ at: 'wall', pickRot: 40, dur: .2 }, { at: 'pull', pickRot: -40, dur: .3 }] }],
      front: (t, lt, sh) => PROPS.brickBurst(540, 1000, t, sh.R('smash'), 12, 3) + PROPS.brickBurst(540, 1000, t, sh.R('wall'), 8, 5),
      shakes: [{ at: 'smash', amp: 22, dur: .4 }, { at: 'wall', amp: 14, dur: .3 }],
      sfx: [{ at: 'smash', name: 'boom' }, { at: 'wall', name: 'thud' }, { at: 'pull', name: 'dig', gain: -6 }],
    },
    { at: 'He dies anyway', bg: 'hospital_wall', bgo: { hole: 1, rubble: true }, music: null,
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [
        { id: 'w1', x: 200, y: 1820, s: 1.25, expr: 'sad', hat: null, pose: 'hold', headRot: 10 },
        { id: 'w2', x: 880, y: 1820, s: 1.25, flip: true, expr: 'sad', pose: 'hold', headRot: 10 }],
      front: (t) => g(path('M-70,0 Q-72,-60 0,-64 Q80,-60 76,-14 Q120,-10 110,6 Q0,16 -70,0Z', '#3a3430', 'stroke="#15110f" stroke-width="5"'), 'translate(540,1540)'),
      particles: [{ kind: 'dust', n: 24, seed: 8 }],
      sfx: [{ at: 'dies', name: 'sad', gain: -4 }],
    },

    // ---------------- SHAFTESBURY ----------------
    { at: 'Lord Shaftesbury', bg: 'london_street', trans: 'whip', music: 'wonder',
      cam: { s0: 1.1, s1: 1.16, oy: 1150 },
      actors: [{ id: 'shaft', x: 540, y: 1880, s: 1.5, expr: 'angry', pose: 'hold', props: ['scroll'], scrollText: 'ACT', keys: [{ at: 'fought', fx: 'nod', dur: .4 }, { at: 'thirty', pose: 'point', props: [] }] }],
      overlays: [{ type: 'poster', at: 'Lord', until: 'thirty', lines: [['LORD', 'w'], ['SHAFTESBURY', 'r']], sizes: [100, 130], y: 110 }, { type: 'label', at: 'thirty', text: '30 YEARS', size: 140, y: 150 }],
      sfx: [{ at: 'thirty', name: 'pop' }],
    },
    { at: 'This time, Parliament listens', bg: 'commons',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [{ id: 'shaft', x: 540, y: 1500, s: .95, hat: null, expr: 'angry', pose: 'point', talk: true, keys: [{ at: 'listens', expr: 'happy', talk: false }] }],
      front: (t, lt, sh) => { const k = t >= sh.R('listens') ? 1 : 0; let s = ''; const R = rng(4); for (let i = 0; i < 6; i++) { const x = 60 + i * 192, y = 1860 + (i % 2) * 30 - (k ? Math.abs(Math.sin(t * 7 + i)) * 40 : 0); s += g(path('M-120,160 Q-120,10 0,0 Q120,10 120,160Z', ['#1e1e26', '#2a2a34', '#3a2a2a'][i % 3]) + circ(0, -70, 78, ['#5a4030', '#8a8a8a', '#2a1d17'][i % 3]) + (i % 2 ? ell(0, -120, 110, 20, '#111') + rect(-64, -260, 128, 140, '#111') : '') + (k ? stroke(`M80,40 L${120 + Math.sin(t * 9 + i) * 10},-140`, '#1e1e26', 34) + circ(120 + Math.sin(t * 9 + i) * 10, -150, 24, SKIN) : ''), `translate(${x},${y}) scale(.95)`); } return s; },
      sfx: [{ at: 'listens', name: 'fanfare', gain: -6 }],
    },
    { at: 'No more climbing boys', bg: 'rooftops', bgo: { time: 'dawn' }, trans: 'flash',
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1600, s: 1.0, expr: 'happy', soot: .3, pose: 'armsUp', keys: [{ at: 'climbing', fx: 'hop', dur: .4, amp: 50 }] }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('climbing')) / 1.2); return q > 0 ? g(path('M-50,10 Q-52,-40 0,-44 Q56,-40 52,-8 Q90,-6 80,8 Q0,16 -50,10Z', '#3a3430', 'stroke="#15110f" stroke-width="5"'), `translate(${540 + q * 120},${1040 - Math.sin(q * Math.PI) * 420}) rotate(${q * 540})`) : ''; },
      overlays: [{ type: 'poster', at: 'No more', lines: [['NO MORE', 'w'], ['CLIMBING BOYS', 'r']], sizes: [120, 120], y: 110 }],
      particles: [{ kind: 'sparkles', n: 20, seed: 9 }],
      sfx: [{ at: 'No more', name: 'reveal_hit' }, { at: 'climbing', name: 'sparkle' }],
    },

    // ---------------- TODAY ----------------
    { at: 'And today', bg: 'wedding', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'bride', x: 360, y: 1760, s: 1.3, expr: 'happy', pose: 'hold', props: ['bouquet'], keys: [{ at: 'luck', fx: 'hop', dur: .35, amp: 40 }] },
        { id: 'modsweep', x: 740, y: 1760, s: 1.3, expr: 'smug', props: ['brush'], keys: [{ at: 'sweep', fx: 'nod', dur: .4 }, { at: 'luck', fx: 'hop', dur: .35, amp: 40 }] }],
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1880, phones: true, s: .9, seed: 8 }),
      overlays: [{ type: 'label', at: 'For luck', text: 'FOR LUCK', size: 150, y: 190 }],
      particles: [{ kind: 'petals', n: 36, seed: 12 }],
      sfx: [{ at: 'sweep', name: 'pop', gain: -6 }, { at: 'luck', name: 'fanfare', gain: -6 }],
    },

    // ---------------- OUTRO ----------------
    { at: 'This is based on a true story', bg: 'rooftops', bgo: { time: 'night', skip: 1, smoke: [0] }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.15, oy: 1250 },
      actors: [{ id: 'hero', x: 700, y: 1235, s: .45, pose: 'seated', expr: 'serene', soot: .8, shadow: false }],
    },
    { at: 'Just look up', bg: 'rooftops', bgo: { time: 'night', skip: 1 },
      cam: { s0: 1.35, s1: 1.45, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1235, s: .62, pose: 'stand', expr: 'serene', soot: .9, keys: [{ at: 'boys$+0.35', expr: 'scared' }] }],
      back: (t, lt, sh) => smokePuffs(430, 1080, 1.3, t, 9, '#1a1614', .8 * prog(t, sh.R('boys$+0.35'), .2)) + smokePuffs(650, 1080, 1.3, t, 4, '#1a1614', .8 * prog(t, sh.R('boys$+0.35'), .2)),
      front: (t, lt, sh) => g(potSvg(1, { soot: true }), 'translate(540,1222)'),
      overlays: [{ type: 'search', at: 'Just look', text: 'CLIMBING BOYS', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'boys$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
