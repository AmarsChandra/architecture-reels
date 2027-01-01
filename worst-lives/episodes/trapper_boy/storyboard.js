// THE TRAPPER BOY (trapper_boy) — storyboard.
// Yorkshire coal mines, 1841-42. "Trappers" (often 5-8 years old) sat alone by wooden ventilation doors for ~12 hours,
// opening them for the coal tubs (corves) pushed by older "hurriers", and shutting them so the air current kept firedamp
// moving. Many had no candle. Children went down before dawn and came up after dark. Sarah Gooder (8), trapper at the
// Gawber pit near Barnsley, told the 1841 Children's Employment Commission: "I have to trap without a light and I'm
// scared ... Sometimes I sing when I've light, but not in the dark; I dare not sing then."
// 4 July 1838: a storm flooded the Huskar Pit drift at Silkstone; 26 children (aged 7-17) drowned. They are buried at
// All Saints, Silkstone, where an obelisk memorial stands today. The 1842 report and its drawings of children hauling
// tubs in chains led to the Mines and Collieries Act 1842: no women or girls, and no boys under 10, underground.
// One inspector (Tremenheere) covered the whole country and ages were routinely lied about.
// All episode-only art lives in this file (WORKFLOW Step 3b). The Georgian/Victorian kit below is copied from
// climbing_boy (same era) and extended with mine art.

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

// =====================================================================
// MINE ART
// =====================================================================
const MN = { rock: '#2e2620', rockL: '#4a3e34', rockD: '#1a1511', coal: '#161414', timber: '#8a5a32', timberD: '#4e2e16', timberL: '#a8743e' };
let _mnId = 0;

// darkness with candle holes. lights: [{x,y,r}]
function darkness(t, lights = [], op = .96, col = '#040303') {
  if (op <= 0) return '';
  const id = 'mnd' + (_mnId++);
  let m = `<defs><radialGradient id="${id}g"><stop offset="0" stop-color="#000" stop-opacity="1"/><stop offset=".45" stop-color="#000" stop-opacity=".85"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`
    + `<mask id="${id}" maskUnits="userSpaceOnUse" x="-400" y="-400" width="${W + 800}" height="${H + 800}"><rect x="-400" y="-400" width="${W + 800}" height="${H + 800}" fill="#fff"/>`;
  for (const l of lights) { const r = (l.r || 300) * (1 + .04 * Math.sin(t * 13 + l.x) + .03 * Math.sin(t * 29)); m += `<circle cx="${l.x}" cy="${l.y}" r="${r}" fill="url(#${id}g)"/>`; }
  m += '</mask></defs>';
  let glow = '';
  for (const l of lights) glow += circ(l.x, l.y, (l.r || 300) * .7, '#ffb347', `opacity="${.1 * op}"`);
  return m + rect(-400, -400, W + 800, H + 800, col, `mask="url(#${id})" opacity="${op}"`) + glow;
}
// just the eye-whites of a character in the dark (matches Char head geometry)
function darkEyes(a, t, o = {}) {
  const s = a.s ?? 1, seated = a.pose === 'seated', hy = (seated ? -380 : -390) - 9;
  const bob = Math.sin(t * 2.2 + (a.seed || 0)) * 3, sh = (o.shiver || 0) * Math.sin(t * 90);
  const blink = ((t + 1.3) % 3.1) < .13;
  const look = (o.look ?? 0) * 7 * s, lookY = (o.lookY ?? 0) * 7 * s, er = 30 * s;
  let e = '';
  for (const sx of [-1, 1]) {
    const x = a.x + sx * 42.6 * s + sh, y = a.y + (hy + bob) * s;
    e += blink ? stroke(`M${x - er},${y} Q${x},${y + er * .5} ${x + er},${y}`, '#f4efe4', 6 * s) : circ(x, y, er, '#f4efe4', `stroke="#000" stroke-width="${4 * s}"`) + circ(x + look, y + 2 * s + lookY, 7 * s, '#120c08');
  }
  return g(e, '', `opacity="${o.op ?? 1}"`);
}
function ratEyes(t, pts, k = 1) { // pairs of glowing eyes in the dark
  let s = '';
  pts.forEach(([x, y, sc], i) => {
    const q = clamp(k * pts.length - i); if (q <= 0) return;
    const bl = ((t * .9 + i * .37) % 2.3) < .1 ? .15 : 1;
    s += g(ell(-14, 0, 9, 7 * bl, '#ff3b2f') + ell(14, 0, 9, 7 * bl, '#ff3b2f') + circ(0, 0, 40, '#ff3b2f', 'opacity=".08"'), `translate(${x + Math.sin(t * 3 + i) * 6},${y}) scale(${(sc || 1) * Ease.back(q)})`);
  });
  return s;
}
function handW(a, i = 1) { // world position of an actor's hand (static actor config)
  const s = a.s ?? 1, f = a.flip ? -1 : 1;
  if (a.pose === 'seated') return [a.x + f * (i ? 26 : -26) * s, a.y - 112 * s];
  const hp = handPositions(a)[i]; return [a.x + hp[0] * s * f, a.y + hp[1] * s];
}
function smallCandle(x, y, s = 1, t = 0, lit = 1) {
  const f = 1 + .12 * Math.sin(t * 17 + x) + .08 * Math.sin(t * 29);
  return g(ell(0, 0, 34, 12, '#6a5a48', 'stroke="#2a2018" stroke-width="4"') + rect(-11, -60, 22, 60, '#efe2c0', 'rx="4" stroke="#8a7a5a" stroke-width="3"') + stroke('M0,-60 L0,-70', '#2a2018', 3)
    + (lit > 0 ? g(ell(0, -86, 12 * f, 22 * f, '#ffb347') + ell(0, -82, 6, 11 * f, '#fff3c4'), '', `opacity="${lit}"`) : g(stroke(`M0,-72 Q${10 + Math.sin(t * 3) * 6},-110 ${-4 + Math.sin(t * 2) * 10},-150`, '#9a9088', 5, 'opacity=".5"'), '')),
    `translate(${x},${y}) scale(${s})`);
}
// the ventilation trap door, filling the tunnel arch. open 0..1 swings it aside on its left hinge.
const DOOR = { x: 620, y: 1500, w: 400, h: 600 };
function trapDoor(open = 0, o = {}) {
  const { x, y, w, h } = { ...DOOR, ...o };
  const k = Math.cos(clamp(open) * 1.35), ww = w * k;
  let d = '';
  d += path(`M${x - w / 2},${y} L${x - w / 2},${y - h + 120} Q${x},${y - h - 60} ${x + w / 2},${y - h + 120} L${x + w / 2},${y}Z`, '#050403'); // tunnel beyond
  const L = x - w / 2;
  let door = '';
  for (let i = 0; i < 5; i++) door += rect(L + i * ww / 5, y - h + 100, ww / 5, h - 100, i % 2 ? '#6a4226' : '#73482a', `stroke="#2a1a0e" stroke-width="4"`);
  door += rect(L, y - h + 180, ww, 34, '#4e2e16') + rect(L, y - 150, ww, 34, '#4e2e16') + stroke(`M${L},${y - h + 180} L${L + ww},${y - 150}`, '#4e2e16', 22);
  door += circ(L + ww * .85, y - h / 2 + 40, 12, '#2a2a2a') + (open > .05 ? rect(L, y - h + 100, ww, h - 100, '#000', `opacity="${.35 * clamp(open)}"`) : '');
  d += door + stroke(`M${L},${y - h + 100} L${L + ww},${y - h + 100} L${L + ww},${y} L${L},${y}Z`, '#1a0f08', 6, 'fill="none"');
  // timber frame
  d += rect(x - w / 2 - 50, y - h + 40, 56, h - 40, MN.timber, `stroke="${MN.timberD}" stroke-width="6"`) + rect(x + w / 2 - 6, y - h + 40, 56, h - 40, MN.timber, `stroke="${MN.timberD}" stroke-width="6"`);
  d += rect(x - w / 2 - 90, y - h + 10, w + 180, 64, MN.timberL, `stroke="${MN.timberD}" stroke-width="6"`);
  d += stroke(`M${x - w / 2 - 40},${y - h + 90} L${x - w / 2 - 40},${y - 20} M${x + w / 2 + 40},${y - h + 90} L${x + w / 2 + 40},${y - 20}`, MN.timberD, 4, 'opacity=".5"');
  return d;
}
function stringLine(x1, y1, x2, y2, pull = 0) { // cord from the door to the boy's hand
  const sag = 60 * (1 - clamp(pull));
  return stroke(`M${x1},${y1} Q${(x1 + x2) / 2},${Math.max(y1, y2) + sag} ${x2},${y2}`, '#d8c8a0', 6) + stroke(`M${x1},${y1} Q${(x1 + x2) / 2},${Math.max(y1, y2) + sag} ${x2},${y2}`, '#2a2018', 2, 'opacity=".5"');
}
PROPS.tub = (x, y, s = 1, t = 0) => { // wooden coal tub (corf) on rails, origin = bottom centre
  let h = path('M-150,-40 L-170,-190 L170,-190 L150,-40Z', '#6a4226', 'stroke="#2a1a0e" stroke-width="7"');
  h += stroke('M-160,-120 L160,-120', '#4e2e16', 8) + rect(-176, -200, 352, 22, '#3a3a3e', 'rx="6" stroke="#1a1a1e" stroke-width="5"');
  const R = rng(4); for (let i = 0; i < 16; i++) h += path(`M${-150 + i * 20},-196 l${14 + R() * 10},${-30 - R() * 40} l${16},${28 + R() * 10}Z`, i % 2 ? '#1c1a1a' : '#2c2a2a', 'stroke="#0a0a0a" stroke-width="3"');
  h += circ(-60, -240, 10, '#8a8a94', 'opacity=".5"') + circ(70, -250, 8, '#8a8a94', 'opacity=".4"');
  for (const wx of [-100, 100]) h += g(circ(0, 0, 40, '#3a3a3e', 'stroke="#121214" stroke-width="6"') + stroke('M-30,0 L30,0 M0,-30 L0,30', '#121214', 5), `translate(${wx},-34) rotate(${t * 400})`);
  return g(h, `translate(${x},${y}) scale(${s})`);
};
PROPS.rat = (x, y, s = 1, t = 0, o = {}) => { // origin = feet centre; o.flip, o.nibble
  const tw = Math.sin(t * 9 + x) * 6, nb = o.nibble ? Math.sin(t * 24) * 4 : 0;
  let h = stroke(`M-70,-24 Q-140,${-10 + tw} -170,${-60 + tw}`, '#d89a9a', 9);
  h += ell(0, -40, 80, 46, '#6a6470', 'stroke="#2a2630" stroke-width="6"') + ell(-10, -28, 50, 20, '#8a8490', 'opacity=".5"');
  h += g(path('M0,-30 Q40,-40 80,-4 Q40,14 0,12Z', '#6a6470', 'stroke="#2a2630" stroke-width="6"') + circ(84, -2, 9, '#e8a0a8') + circ(36, -20, 9, '#ff3b2f') + circ(38, -22, 3, '#fff')
    + ell(14, -40, 20, 24, '#b88a90', 'stroke="#2a2630" stroke-width="5"') + stroke('M84,0 L120,-10 M84,2 L122,8', '#2a2630', 2), `translate(56,${-44 + nb})`);
  h += ell(-40, -2, 16, 8, '#d89a9a') + ell(40, -2, 16, 8, '#d89a9a');
  return g(h, `translate(${x},${y}) scale(${(o.flip ? -1 : 1) * s},${s})`);
};
PROPS.loaf = (x, y, s = 1, bite = 0) => g(ell(0, 0, 70, 38, '#8a5a2e', 'stroke="#3a2010" stroke-width="5"') + ell(-14, -12, 30, 10, '#b8824a', 'opacity=".7"') + (bite ? circ(58, -20, 28 * bite, '#2e2620') + circ(40, -34, 20 * bite, '#2e2620') : ''), `translate(${x},${y}) scale(${s})`);
PROPS.drops = (t, x, y0, y1, n = 4, seed = 2) => { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const xx = x + (R() - .5) * 80, q = ((t * .9 + R()) % 1); s += path('M0,-16 Q9,0 0,8 Q-9,0 0,-16Z', '#9ad0f0', `transform="translate(${xx},${lerp(y0, y1, q * q)})" opacity=".85"`); } return s; };
PROPS.gas = (x, y, s = 1, t = 0, k = 1) => { // drifting firedamp cloud
  if (k <= 0) return ''; let o = '';
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + t * .5; o += circ(Math.cos(a) * 140 * k, Math.sin(a) * 70 * k, (80 + 24 * Math.sin(t * 2 + i)) * k, '#9ac86a', 'opacity=".22"'); }
  return g(o, `translate(${x},${y}) scale(${s})`);
};
PROPS.note = (x, y, s = 1, k = 1) => k <= 0 ? '' : g(ell(-20, 30, 24, 18, '#FFD21F', 'stroke="#2a1a10" stroke-width="6" transform="rotate(-20,-20,30)"') + stroke('M2,26 L2,-60 Q30,-50 40,-24', '#2a1a10', 8) + stroke('M2,26 L2,-60 Q30,-50 40,-24', '#FFD21F', 3), `translate(${x},${y}) scale(${s * Ease.back(clamp(k))})`);
PROPS.sketch = (x, y, s = 1, k = 1) => { // commission drawing: a small child in a chain harness dragging a tub, in sepia
  if (k <= 0) return '';
  let h = rect(-300, -220, 600, 440, '#efe2c0', 'stroke="#8a6a3a" stroke-width="8"') + rect(-280, -200, 560, 400, 'none', 'stroke="#c9b48a" stroke-width="3"');
  const ink = '#5a3a1e';
  h += stroke('M-260,120 L260,120', ink, 4) + stroke('M-260,-150 Q0,-190 260,-150', ink, 3, 'opacity=".6"');
  h += g(path('M-150,-40 L-165,-120 L10,-120 L-5,-40Z', 'none', `stroke="${ink}" stroke-width="5"`) + circ(-120, -28, 16, 'none', `stroke="${ink}" stroke-width="5"`) + circ(-40, -28, 16, 'none', `stroke="${ink}" stroke-width="5"`), 'translate(60,120) scale(.95)');
  // crawling child silhouette (hands & knees), chain to the tub
  h += g(circ(-150, -70, 22, ink) + path('M-130,-60 Q-80,-80 -40,-56 L-36,-20 L-52,-20 L-60,-46 L-120,-40 L-130,0 L-146,0 Z', ink), 'translate(-40,120)');
  h += stroke('M-150,80 Q-40,100 40,100', ink, 4, 'stroke-dasharray="10 6"');
  h += CBTXT(0, 190, 34, ink, 'HURRIER, 1842', 'opacity=".8"');
  return g(h, `translate(${x},${y}) scale(${s * Ease.back(clamp(k))}) rotate(-3)`);
};
function headgear(x, y, s = 1, t = 0, spin = 0, col = MN.timberD) { // pit winding gear, origin = ground centre
  let h = stroke('M-170,0 L-30,-720 M170,0 L30,-720 M-130,-220 L130,-220 M-90,-460 L90,-460 M-130,-220 L90,-460 M130,-220 L-90,-460', col, 26);
  h += stroke('M40,-720 L330,0', col, 18);
  h += g(circ(0, 0, 120, 'none', `stroke="${col}" stroke-width="20"`) + [0, 1, 2, 3].map(i => stroke(`M${Math.cos(i * .785 + spin) * 120},${Math.sin(i * .785 + spin) * 120} L${-Math.cos(i * .785 + spin) * 120},${-Math.sin(i * .785 + spin) * 120}`, col, 10)).join('') + circ(0, 0, 20, col), 'translate(0,-740)');
  h += stroke('M-120,-740 L-120,0', '#1a1410', 5);
  h += rect(-200, -110, 400, 110, col);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function engineHouse(x, y, s = 1, t = 0, col = '#6a3a2a', smoke = true) {
  let h = rect(-160, -400, 320, 400, col, `stroke="${shade(col, -.4)}" stroke-width="6"`) + path('M-180,-400 L0,-520 L180,-400Z', shade(col, -.25), `stroke="${shade(col, -.45)}" stroke-width="6"`);
  h += path('M-80,-300 Q-80,-350 -40,-350 Q0,-350 0,-300 L0,-180 L-80,-180Z', '#ffcf6a', 'opacity=".75"') + path('M40,-300 Q40,-350 80,-350 Q120,-350 120,-300 L120,-180 L40,-180Z', '#ffcf6a', 'opacity=".75"');
  h += rect(200, -900, 70, 900, shade(col, -.1), `stroke="${shade(col, -.4)}" stroke-width="6"`) + rect(192, -910, 86, 24, shade(col, -.3));
  if (smoke) h += smokePuffs(235, -940, 1.3, t, 2, '#2a2420', .7);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function mnSky(time) {
  if (time === 'night') return sky([[0, '#0a0c1c'], [.6, '#1a1c34'], [1, '#2e2a40']]);
  if (time === 'dawn') return sky([[0, '#1a1c34'], [.7, '#4a3a52'], [1, '#8a5a52']]);
  if (time === 'storm') return sky([[0, '#1a1e26'], [.6, '#3a4048'], [1, '#5a5e62']]);
  if (time === 'sunny') return sky([[0, '#6ab0e0'], [1, '#f0e4b0']]);
  if (time === 'grey') return sky([[0, '#6e6e72'], [1, '#b0aca0']]);
  return sky([[0, '#8a8478'], [1, '#c8bca0']]);
}
function snowGround(y) { let s = rect(-200, y, W + 400, H - y + 300, '#e8eaf0'); const R = rng(5); for (let i = 0; i < 14; i++) s += ell(R() * W, y + 30 + R() * 400, 80 + R() * 80, 14, '#cfd4e0'); return s; }

// ---------- backgrounds ----------
BG.mine = (t, o = {}) => { // coal tunnel, looking at a timbered arch; the door is drawn by trapDoor() in shot.back
  let s = rect(-200, -200, W + 400, H + 400, MN.rock);
  const R = rng(o.seed || 6); for (let i = 0; i < 70; i++) s += path(`M0,0 l${40 + R() * 60},${-20 - R() * 30} l${40 + R() * 40},${30 + R() * 20} l${-20 - R() * 30},${30 + R() * 20}Z`, i % 3 ? MN.rockL : MN.rockD, `transform="translate(${-100 + R() * (W + 200)},${R() * 1500})" opacity=".55"`);
  for (let i = 0; i < 3; i++) s += path(`M-200,${600 + i * 300} Q540,${560 + i * 300} 1280,${640 + i * 300} L1280,${680 + i * 300} Q540,${600 + i * 300} -200,${640 + i * 300}Z`, MN.coal, 'opacity=".75"'); // coal seams
  s += path('M-200,1480 L1280,1480 L1280,2200 L-200,2200Z', '#241e1a') + stroke('M-200,1480 L1280,1480', '#120e0c', 8);
  const rx = DOOR.x; // rails converging on the door
  s += stroke(`M${rx - 150},1500 L${rx - 520},2100 M${rx + 150},1500 L${rx + 520},2100`, '#6a6a72', 14) + stroke(`M${rx - 150},1500 L${rx - 520},2100 M${rx + 150},1500 L${rx + 520},2100`, '#2a2a2e', 4);
  for (let i = 0; i < 7; i++) { const k = i / 6, yy = 1510 + k * k * 560, hw = 170 + k * 420; s += rect(rx - hw, yy, hw * 2, 16 + k * 20, '#3e2a1a'); }
  // near timber posts framing the shot
  if (!o.noPosts) s += rect(-40, -200, 110, 1720, MN.timber, `stroke="${MN.timberD}" stroke-width="8"`) + rect(1010, -200, 110, 1720, MN.timber, `stroke="${MN.timberD}" stroke-width="8"`) + rect(-200, 240, W + 400, 100, MN.timberL, `stroke="${MN.timberD}" stroke-width="8"`);
  if (o.water) { const lv = H - o.water * 1500; let wv = `M-200,${lv}`; for (let i = 0; i <= 16; i++) wv += ` Q${-200 + i * 95 + 47},${lv + Math.sin(t * 5 + i) * 22 - 14} ${-200 + (i + 1) * 95},${lv}`; s += path(wv + ` L1300,2200 L-200,2200Z`, '#2e5a7a', 'opacity=".9"') + stroke(wv, '#8ac0e0', 8, 'fill="none"'); }
  s += rgrad('mnVig', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]) + rect(-200, -200, W + 400, H + 400, 'url(#mnVig)');
  return s;
};
BG.shaft = (t, o = {}) => { // looking at the shaft wall; daylight disc far above
  let s = bricks(-200, -200, W + 400, H + 400, '#3a302a', { bw: 90, bh: 40, mortar: '#15100c', py: -200 - ((t * (o.scroll || 0)) % 80) });
  s += grad('mnShaft', [[0, 'rgba(0,0,0,.05)'], [1, 'rgba(0,0,0,.85)']]) + rect(-200, -200, W + 400, H + 400, 'url(#mnShaft)');
  const k = o.light ?? 1;
  s += ell(540, -60, 360 * k, 160 * k, o.sky || '#2a2e4a', 'stroke="#15100c" stroke-width="10"');
  if (o.stars) { const R = rng(2); for (let i = 0; i < 8; i++) s += circ(540 + (R() - .5) * 500 * k, -60 + (R() - .5) * 180 * k, 4, '#fff8d8'); }
  s += PROPS.drops(t, 300, 0, H, 3, 4) + PROPS.drops(t, 800, 0, H, 3, 7);
  return s;
};
BG.pithead = (t, o = {}) => {
  const tm = o.time || 'night', n = tm === 'night' || tm === 'dawn';
  let s = mnSky(tm);
  if (tm === 'night') { const R = rng(3); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 900, 2 + R() * 3, '#fff8d8', `opacity="${.4 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); s += moon(200, 300, 60); }
  if (tm === 'sunny') s += circ(800, 360, 130, '#fff1a8') + rays(800, 360, '#fff6c8', 16, .2, t);
  const hill = n ? '#1a1a28' : tm === 'sunny' ? '#7a8a5a' : '#5a5a50';
  s += path('M-200,1200 Q150,980 500,1120 Q800,960 1280,1100 L1280,1500 L-200,1500Z', hill);
  s += path('M620,1300 Q850,900 1150,1300Z', '#141210') + path('M900,1300 Q1080,1050 1280,1250 L1280,1300Z', '#1e1a16');
  s += engineHouse(170, 1320, .85, t, n ? '#3a2420' : '#7a4030', !o.noSmoke);
  s += headgear(640, 1330, .95, t, o.spin ? t * 2 : 0, n ? '#1a120c' : MN.timberD);
  s += (o.snow ? snowGround(1320) : rect(-200, 1320, W + 400, 900, n ? '#1e1a18' : '#3a322a'));
  s += stroke('M-200,1460 L1300,1400 M-200,1520 L1300,1460', '#4a4a52', 8);
  if (n) s += rect(-200, -200, W + 400, H + 400, '#0a0c22', 'opacity=".2"');
  return s;
};
BG.cottage = (t, o = {}) => { // miner's one-room cottage
  let s = rect(-200, -200, W + 400, H + 400, '#8a8274');
  const R = rng(4); for (let i = 0; i < 40; i++) s += ell(R() * W, R() * 1500, 60 + R() * 30, 30 + R() * 14, shade('#8a8274', (R() - .5) * .2), 'stroke="#5a5448" stroke-width="3"');
  s += rect(-200, -200, W + 400, 180, '#3a2a1a') + stroke('M-200,-20 L1280,-20', '#2a1a10', 14);
  s += rect(700, 420, 240, 240, '#1a2240', 'stroke="#4a3626" stroke-width="14"') + stroke('M820,420 L820,660 M700,540 L940,540', '#4a3626', 10) + circ(880, 480, 22, '#f7f1d0');
  s += rect(60, 900, 380, 620, '#1e1c1e', 'stroke="#0a0a0a" stroke-width="8"') + rect(120, 1160, 260, 200, '#0a0808') + flames(250, 1350, .25, t, .5) + rect(40, 880, 420, 40, '#3a3430');
  s += rect(-200, 1500, W + 400, 700, '#4a3e32'); for (let i = 0; i < 8; i++) s += stroke(`M-200,${1530 + i * 60} L1300,${1530 + i * 60}`, '#2e261e', 4, 'opacity=".6"');
  s += rgrad('mnVigC', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]) + rect(-200, -200, W + 400, H + 400, 'url(#mnVigC)');
  return s;
};
BG.drift = (t, o = {}) => { // storm over a hillside pit entrance (Huskar)
  let s = mnSky('storm');
  const fl = o.flash ? clamp(1 - Math.abs(t - o.flash) * 4) : 0;
  if (fl > 0) s += rect(-200, -200, W + 400, H + 400, '#e8f0ff', `opacity="${fl * .7}"`) + stroke('M700,-100 L640,200 L720,240 L620,560', '#fff8d8', 14, `opacity="${fl}"`);
  s += path('M-200,700 Q300,520 700,640 Q1000,560 1280,620 L1280,2200 L-200,2200Z', '#2e3a26');
  for (let i = 0; i < 9; i++) s += g(path('M0,0 L-50,-170 L0,-150 L50,-170Z', '#1e2a1a') + rect(-8, 0, 16, 40, '#2a1a10'), `translate(${-100 + i * 150},${660 - Math.sin(i) * 40})`);
  s += path('M-200,1100 Q540,980 1280,1100 L1280,2200 L-200,2200Z', '#3a3426');
  // drift mouth
  s += path('M380,1500 L380,1150 Q540,1020 700,1150 L700,1500Z', '#050403') + stroke('M360,1500 L360,1130 Q540,990 720,1130 L720,1500', MN.timber, 34, 'fill="none"');
  s += path('M-200,1500 L1280,1500 L1280,2200 L-200,2200Z', '#2a241c');
  if (o.flow) { const k = o.flow; s += path(`M-200,1560 Q300,1500 400,1480 L680,1480 Q800,1520 1280,1600 L1280,${1600 + 300 * k} L-200,${1600 + 300 * k}Z`, '#3e6a8a', 'opacity=".85"'); for (let i = 0; i < 8; i++) { const q = ((t * .8 + i / 8) % 1); s += stroke(`M${-100 + q * 500 + i * 30},${1560 + i * 30} l80,-10`, '#a8d0e8', 6, `opacity="${1 - q}"`); } }
  if (o.rain !== false) { const R = rng(8); for (let i = 0; i < 90; i++) { const x = R() * (W + 400) - 200, y = ((R() * H + t * 1700) % (H + 100)) - 50; s += stroke(`M${x},${y} l-14,60`, '#a8b8c8', 3, 'opacity=".55"'); } }
  return s;
};
BG.candles = (t, o = {}) => { // memorial: rows of small candles in the dark
  let s = rect(-200, -200, W + 400, H + 400, '#070505');
  const n = o.n ?? 26, k = o.k ?? 1;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 6), col = i % 6, off = row % 2 ? 60 : 0;
    const x = 160 + col * 160 + off - (row % 2 && col === 5 ? 960 : 0), y = 1000 + row * 170;
    if (i / n > k) continue;
    s += circ(x, y - 90, 90, '#ffb347', 'opacity=".07"') + smallCandle(x, y, 1.2, t + i * .37, 1);
  }
  return s;
};
BG.churchyard = (t, o = {}) => { // Silkstone churchyard with the Huskar obelisk
  let s = mnSky(o.time || 'grey');
  s += path('M-200,1100 Q540,1020 1280,1100 L1280,1500 L-200,1500Z', '#5a6a4a');
  // church with square tower
  const c = '#8a8070', cd = '#5a5244';
  s += rect(-120, 420, 300, 800, c, `stroke="${cd}" stroke-width="8"`); for (let i = 0; i < 6; i++) s += rect(-120 + i * 54, 380, 30, 44, c, `stroke="${cd}" stroke-width="6"`);
  s += path('M-10,700 Q30,620 70,700 L70,880 L-10,880Z', '#2e3440', `stroke="${cd}" stroke-width="6"`) + circ(30, 560, 44, '#e8e0cc', `stroke="${cd}" stroke-width="6"`);
  s += rect(180, 820, 520, 400, c, `stroke="${cd}" stroke-width="8"`) + path('M160,830 L440,650 L720,830Z', '#4a5260', `stroke="${cd}" stroke-width="8"`);
  for (let i = 0; i < 3; i++) s += path(`M${250 + i * 150},1100 L${250 + i * 150},950 Q${290 + i * 150},890 ${330 + i * 150},950 L${330 + i * 150},1100Z`, '#2e3440', `stroke="${cd}" stroke-width="6"`);
  s += rect(-200, 1200, W + 400, 1000, '#4e5e3e');
  const R = rng(3); for (let i = 0; i < 7; i++) { const x = 60 + i * 170 + (R() - .5) * 40, y = 1380 + (i % 2) * 90; if (Math.abs(x - 540) < 200) continue; s += path(`M${x - 50},${y} L${x - 50},${y - 150} Q${x},${y - 200} ${x + 50},${y - 150} L${x + 50},${y}Z`, '#9a9488', `stroke="#5a564c" stroke-width="6" transform="rotate(${(R() - .5) * 10},${x},${y})"`); }
  // obelisk memorial
  const mx = 540, my = 1560;
  s += ell(mx, my, 260, 40, '#2e3a22', 'opacity=".5"') + rect(mx - 200, my - 90, 400, 90, '#a8a294', 'stroke="#5a564c" stroke-width="7"') + rect(mx - 150, my - 330, 300, 240, '#b8b2a4', 'stroke="#5a564c" stroke-width="7"');
  s += path(`M${mx - 90},${my - 330} L${mx - 50},${my - 900} L${mx},${my - 960} L${mx + 50},${my - 900} L${mx + 90},${my - 330}Z`, '#c4beb0', 'stroke="#5a564c" stroke-width="7"');
  for (let i = 0; i < 5; i++) s += stroke(`M${mx - 110},${my - 290 + i * 36} L${mx + 110},${my - 290 + i * 36}`, '#6a665c', 5, 'opacity=".6"');
  if (o.flowers) for (let i = 0; i < 9; i++) s += circ(mx - 160 + i * 40, my - 20 + (i % 2) * 14, 16, ['#e06a8a', '#fff', '#f2c230'][i % 3], 'stroke="#6a3a4a" stroke-width="3"');
  s += rect(-200, -200, W + 400, H + 400, '#4a4a48', 'opacity=".12"');
  return s;
};
BG.moors = (t, o = {}) => { // rolling Yorkshire pit country, dozens of headgears
  let s = mnSky('day');
  s += path('M-200,800 Q300,700 700,780 Q1000,720 1280,760 L1280,2200 L-200,2200Z', '#6a7050');
  s += path('M-200,1100 Q400,980 800,1080 Q1100,1020 1280,1060 L1280,2200 L-200,2200Z', '#7a7a52');
  s += path('M-200,1450 Q540,1380 1280,1460 L1280,2200 L-200,2200Z', '#8a845a');
  const R = rng(11);
  for (let i = 0; i < 26; i++) { const row = i < 12 ? 0 : i < 20 ? 1 : 2, y = [800, 1100, 1460][row] - 10, x = R() * W, sc = [.12, .2, .3][row]; s += headgear(x, y, sc, t, 0, '#2a2420') + smokePuffs(x + 40, y - 200 * sc, sc * 1.4, t, i, '#4a4440', .5); }
  s += path('M540,1920 Q500,1700 560,1560 Q620,1440 540,1380', 'none', 'stroke="#b8aa80" stroke-width="40"');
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

// =====================================================================
// CAST + HELPERS
// =====================================================================
const BOY = { outfit: 'sweepkid', hair: 'shaggy', hairColor: '#3a2a20', skin: '#d4a87e', soot: .55, robe: '#4e4640', hat: 'flatcap', hatCol: '#3a3430' };
const DAD = { outfit: 'coat', robe: '#3a3430', kerchief: '#8a2a22', hair: 'short', hairColor: '#2a1d17', beard: 'stubble', hat: 'flatcap', hatCol: '#2a2624', soot: .9, thin: .2 };
const HURRIER = { outfit: 'sweepkid', hair: 'short', hairColor: '#2a1d17', skin: '#c89a70', soot: .9, robe: '#3a3430' };
const GIRL = { outfit: 'shawl', hair: 'bob', hairColor: '#5a3a22', soot: .5, robe: '#4a4038', shawlCol: '#6a3a30', apron: '#8a8070', thin: .3 };
const GENT = { outfit: 'frock', hair: 'bald', chops: true, beard: 'chops', hairColor: '#e8e4dc', hat: 'tophat', robe: '#1e1e26', vest: '#4a4a52' };
const GENT2 = { outfit: 'frock', hair: 'short', hairColor: '#6a4a2a', hat: 'tophat', robe: '#2a2a3a', vest: '#8a6a3a' };
const MOM = { outfit: 'shawl', hair: 'updo', hairColor: '#4a3020', thin: .6, robe: '#4a3e44', shawlCol: '#5a4a3a' };
const SIB = { outfit: 'sweepkid', hair: 'bob', hairColor: '#6a4a2a', robe: '#6a5a5a', thin: .6 };
const BANKSMAN = { outfit: 'coat', robe: '#4a3e30', kerchief: '#3a5a7a', hair: 'short', hairColor: '#8a7a6a', beard: 'chops', hat: 'flatcap', hatCol: '#5a4a3a', soot: .4 };

const HERO_SEAT = { id: 'hero', x: 290, y: 1660, s: 1.0, pose: 'seated', expr: 'worried' };
const LAMP = { x: 120, y: 1660 };
const doorOpenK = (t, sh, a, b, d = .22) => prog(t, sh.R(a), d) * (1 - prog(t, sh.R(b), d));
function doorHandle(open) { const ww = DOOR.w * Math.cos(clamp(open) * 1.35); return [DOOR.x - DOOR.w / 2 + ww * .85, DOOR.y - DOOR.h / 2 + 40]; }
function tubPass(t, t0, dur = 1.3) { // tub rolling out of the door toward camera
  const q = clamp((t - t0) / dur); if (q <= 0 || q >= 1) return '';
  const e = q * q; return PROPS.tub(lerp(DOOR.x, DOOR.x + 380, e), lerp(1490, 2350, e), lerp(.32, 2.6, e), t);
}
const seatedString = (a, open = 0, pull = 0) => { const [hx, hy] = doorHandle(open), [px, py] = handW(a); return stringLine(hx, hy, px, py, pull); };
const pennies = (x, y, s = 1) => g([[-40, 0], [40, -14]].map(([px, py]) => g(circ(0, 0, 48, '#b87333', 'stroke="#6a3a12" stroke-width="7"') + circ(0, 0, 32, 'none', 'stroke="#e0a060" stroke-width="4"') + CBTXT(0, 18, 50, '#6a3a12', '1d'), `translate(${px},${py})`)).join(''), `translate(${x},${y}) scale(${s})`);

window.STORY = {
  title: 'The Trapper Boy',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: BOY, dad: DAD, hurrier: HURRIER, girl: GIRL, gent: GENT, gent2: GENT2, mom: MOM, sib: SIB, banksman: BANKSMAN,
    insp: { ...GENT2, robe: '#1e1e22' },
  },
  captions: {
    skip: ['The Trapper Boy'],
    red: ['you have to live one', 'so cooked', 'total darkness', 'twelve hours', 'eating your lunch', 'can explode', "you're the door", 'Tuppence', 'sit in the dark', "can't see your hand", 'climb on your feet', 'too scared', 'beat you awake', 'never see the sun', 'Twenty-six children drowned', 'youngest was seven', 'without a light', 'kids in chains', 'No kids under ten', 'starving', 'one inspector', "you're ten", 'back into the dark', 'one churchyard'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Trapper Boy-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE TRAPPER BOY', halo: true, bg: '#6e1a1a', char: { ...BOY, expr: 'scared' } },
      { label: 'THE CLIMBING BOY', char: { outfit: 'rags', hair: 'shaggy', hairColor: '#2e2420', expr: 'scared', robe: '#4e4640' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE SIN EATER', char: { outfit: 'rags', hair: 'shaggy', hairColor: '#3b2a1e', expr: 'grimace', robe: '#5a5048' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Trapper Boy-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', expr: 'scared',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      front: (t) => smallCandle(540, 1150 - 1.15 * 160, 1.1, t, 1),
      overlays: [{ type: 'title', lines: ['THE TRAPPER', 'BOY'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're six", bg: 'mine', music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1400 },
      back: (t) => trapDoor(0),
      actors: [{ ...HERO_SEAT, keys: [{ at: 'darkness', expr: 'scared' }] }],
      front: (t, lt, sh) => { const k = prog(t, sh.R('darkness'), .15); return smallCandle(LAMP.x, LAMP.y, 1.3, t, 1 - k) + darkness(t, k < 1 ? [{ x: 200, y: 1480, r: 700 * (1 - k) + 1 }] : [], lerp(.6, .97, k)) + darkEyes(HERO_SEAT, t, { op: k, look: .3 }); },
      overlays: [{ type: 'label', at: 'six', until: 'darkness', text: 'AGE 6', size: 150, y: 190 }],
      sfx: [{ at: 'darkness', name: 'whoosh_fast', gain: -4 }, { at: 'darkness+0.1', name: 'boom', gain: -10 }],
    },
    { at: 'For twelve hours', bg: 'mine',
      cam: { s0: 1.25, s1: 1.35, oy: 1350, ox: 300 },
      actors: [{ ...HERO_SEAT, expr: 'scared' }],
      front: (t) => darkness(t, [], .97) + darkEyes(HERO_SEAT, t, { look: Math.sin(t * 2) }),
      overlays: [{ type: 'label', at: 'twelve', text: '12 HOURS', size: 150, y: 190 }],
    },
    { at: 'Something is eating your lunch', bg: 'mine',
      cam: { s0: 1.15, s1: 1.22, oy: 1500 },
      back: (t) => trapDoor(0),
      actors: [{ ...HERO_SEAT, expr: 'scared', look: 1, lookY: .6, shiver: 2 }],
      front: (t, lt, sh) => PROPS.loaf(600, 1670, 1.1, clamp(lt / 1.5)) + PROPS.rat(500, 1690, .8, t, { nibble: true }) + darkness(t, [{ x: 500, y: 1620, r: 420 }, { x: 290, y: 1290, r: 380 }], .93),
      sfx: [{ at: 'eating', name: 'squish', gain: -6 }, { at: 'lunch', name: 'squish', gain: -8 }],
    },
    { at: "And you're holding a string", bg: 'mine',
      cam: { s0: 1.0, s1: 1.06, oy: 1400 },
      back: (t) => trapDoor(0),
      actors: [{ ...HERO_SEAT, expr: 'worried', lookY: .3, look: .8, keys: [{ at: 'why', expr: 'scared', look: 1, lookY: -.5 }] }],
      front: (t, lt, sh) => seatedString(HERO_SEAT, 0, prog(t, sh.R('string'), .3)) + darkness(t, [{ x: 480, y: 1450, r: 560 }], .9) + PROPS.question(780, 760, 1, prog(t, sh.R('why'), .3)),
      sfx: [{ at: 'why', name: 'pop' }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Yorkshire', bg: 'pithead', bgo: { time: 'night', snow: true, spin: true }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'dad', x: 380, y: 1700, s: .9, expr: 'neutral', keys: [{ at: 0, x: 520, dur: 2.5, ease: 'linear' }] },
        { id: 'hero', x: 250, y: 1720, s: .62, expr: 'sad', keys: [{ at: 0, x: 380, dur: 2.5, ease: 'linear' }] }],
      particles: [{ kind: 'snow', n: 40, seed: 5 }],
      overlays: [{ type: 'location', title: 'YORKSHIRE', sub: 'ENGLAND, 1841', y: 170 }],
    },
    { at: 'Four in the morning', bg: 'shaft', bgo: { scroll: 260, stars: true }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      back: (t) => stroke('M540,-300 L540,1290', '#8a7a5a', 14) + stroke('M540,-300 L540,1290', '#3a2a1a', 4, 'stroke-dasharray="14 10"'),
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.0, expr: 'scared', lookY: 1, hands: [[-10, -430], [10, -520]], shiver: 2, keys: [{ at: 'rope', fx: 'shake', dur: .4, amp: 10 }] }],
      overlays: [{ type: 'label', at: 'Four', text: '4 AM', size: 150, y: 190 }],
      sfx: [{ at: 'lower', name: 'whoosh', gain: -6 }],
    },
    { at: 'Down here, the air can explode', bg: 'mine', music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      back: (t) => trapDoor(0),
      actors: [{ ...HERO_SEAT, expr: 'worried', keys: [{ at: 'explode', expr: 'shocked' }, { at: 'explode', fx: 'shake', dur: .4 }] }],
      front: (t, lt, sh) => PROPS.gas(640, 1100, 1.4, t, .7 + .3 * clamp(lt / 1.2)) + PROPS.gas(300, 900, 1, t + 2, .8) + darkness(t, [{ x: LAMP.x, y: 1520, r: 700 }], .6) + smallCandle(LAMP.x, LAMP.y, 1.3, t, 1),
      overlays: [{ type: 'flash', at: 'explode', dur: .35, color: '#ffd27a' }],
      shakes: [{ at: 'explode', amp: 22, dur: .4 }],
      sfx: [{ at: 'explode$', name: 'boom', gain: -4 }],
    },
    { at: 'It has to keep moving', bg: 'mine',
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      back: (t) => trapDoor(.8),
      actors: [{ ...HERO_SEAT, expr: 'worried', look: 1 }],
      front: (t, lt) => { let w = ''; for (let i = 0; i < 7; i++) { const q = ((lt * .9 + i / 7) % 1); w += stroke(`M${1100 - q * 700},${900 + i * 80} q-60,-30 -120,0 t-120,0`, '#e8e0d0', 10, `fill="none" opacity="${Math.sin(q * Math.PI) * .6}"`); } return PROPS.gas(620 - clamp(lt / 1.2) * 300, 1100, 1.2, t, 1 - clamp(lt / 1.4)) + w + darkness(t, [{ x: LAMP.x, y: 1520, r: 700 }], .6) + smallCandle(LAMP.x, LAMP.y, 1.3, t, 1); },
      sfx: [{ at: 'moving', name: 'whoosh_big', gain: -8 }],
    },
    { at: "So there's a wooden door", bg: 'mine',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      back: (t, lt, sh) => g(trapDoor(0), '', ''),
      actors: [{ id: 'hero', x: 230, y: 1700, s: 1.0, expr: 'worried', look: 1, keys: [{ at: "you're the door", expr: 'shocked', look: 0 }, { at: "you're the door", fx: 'hop', dur: .3, amp: 40 }] }],
      front: (t) => darkness(t, [{ x: 450, y: 1200, r: 900 }], .5),
      overlays: [{ type: 'poster', at: "you're the door", lines: [['YOUR JOB:', 'w'], ['THE DOOR', 'r']], y: 150 }],
      sfx: [{ at: 'wooden door', name: 'thud', gain: -4 }],
    },
    { at: 'A coal tub rumbles by', bg: 'mine',
      cam: { s0: 1.0, s1: 1.04, oy: 1400 },
      back: (t, lt, sh) => { const k = doorOpenK(t, sh, 'Open', 'Shut'); return trapDoor(k) + seatedString(HERO_SEAT, k, k) + tubPass(t, sh.R('Open+0.15'), 1.2); },
      actors: [{ ...HERO_SEAT, expr: 'worried', keys: [{ at: 'pull', expr: 'grimace' }, { at: 'Shut', expr: 'sad' }] }],
      front: (t) => darkness(t, [{ x: 400, y: 1450, r: 800 }], .55) + smallCandle(LAMP.x, LAMP.y, 1.3, t, 1),
      shakes: [{ at: 'rumbles', amp: 8, dur: .6 }],
      sfx: [{ at: 'rumbles', name: 'boom', gain: -10 }, { at: 'Open', name: 'whoosh_fast', gain: -4 }, { at: 'Shut', name: 'thud', gain: -2 }],
    },
    { at: 'Your pay', bg: 'mine',
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      back: (t) => trapDoor(0),
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.3, expr: 'worried', pose: 'hold', keys: [{ at: 'Tuppence', expr: 'sad' }] }],
      front: (t, lt, sh) => pennies(540, 1800 - 1.3 * 180, prog(t, sh.R('Tuppence'), .3, Ease.back) * .9) + darkness(t, [{ x: 540, y: 1300, r: 800 }], .5),
      overlays: [{ type: 'poster', at: 'Tuppence', lines: [['DAILY PAY:', 'w'], ['2 PENNIES', 'r']], y: 150 }],
      sfx: [{ at: 'Tuppence', name: 'ding', gain: -6 }],
    },
    { at: 'A candle costs money', bg: 'mine',
      cam: { s0: 1.15, s1: 1.2, oy: 1500, ox: 300 },
      back: (t) => trapDoor(0),
      actors: [{ ...HERO_SEAT, expr: 'sad', look: -1, lookY: .5, keys: [{ at: 'dark', expr: 'scared', look: 0, lookY: 0 }] }],
      front: (t, lt, sh) => { const k = prog(t, sh.R('dark'), .12); return smallCandle(LAMP.x, LAMP.y, 1.3, t, 1 - k) + darkness(t, k < 1 ? [{ x: LAMP.x + 60, y: 1500, r: 600 * (1 - k) + 1 }] : [], lerp(.75, .97, k)) + darkEyes(HERO_SEAT, t, { op: k }); },
      sfx: [{ at: 'dark', name: 'whoosh_fast', gain: -4 }],
    },
    { at: "It's so black", bg: 'mine',
      cam: { s0: 1.3, s1: 1.45, oy: 1350, ox: 300 },
      actors: [{ ...HERO_SEAT, expr: 'scared' }],
      front: (t, lt) => darkness(t, [], .985) + stroke(`M${330 + Math.sin(lt * 5) * 30},1420 l0,-60 m-24,20 l0,-50 m48,10 l0,-46`, '#6a5a4a', 14, 'opacity=".12"') + darkEyes(HERO_SEAT, t, { look: .2, lookY: 1 }),
    },
    { at: 'Water drips down your neck', bg: 'mine',
      cam: { s0: 1.2, s1: 1.28, oy: 1350, ox: 300 },
      actors: [{ ...HERO_SEAT, expr: 'sick', shiver: 3, keys: [{ at: 'freezing', fx: 'shiver', dur: 1.2, amp: 8 }] }],
      front: (t) => PROPS.drops(t, 300, 700, 1300, 5, 3) + darkness(t, [{ x: 290, y: 1300, r: 520 }], .82, '#02040c') + rect(-200, -200, W + 400, H + 400, '#3a6aaa', 'opacity=".12"'),
      sfx: [{ at: 'drips', name: 'pop_hi', gain: -12 }, { at: 'neck', name: 'pop_hi', gain: -10 }],
    },
    { at: 'Then you hear the rats', bg: 'mine',
      cam: { s0: 1.0, s1: 1.08, oy: 1400 },
      actors: [{ ...HERO_SEAT, expr: 'scared' }],
      front: (t, lt, sh) => darkness(t, [], .985) + darkEyes(HERO_SEAT, t, { look: Math.sin(t * 4) }) + ratEyes(t, [[620, 1620, 1], [820, 1500, .8], [480, 1700, 1.1], [900, 1720, 1], [720, 1380, .7], [120, 1740, 1]], prog(t, sh.R('rats'), 1.0, Ease.linear)),
      sfx: [{ at: 'rats', name: 'squish', gain: -10 }],
    },
    { at: 'They eat your bread', bg: 'mine',
      cam: { s0: 1.15, s1: 1.2, oy: 1550 },
      actors: [{ ...HERO_SEAT, expr: 'scared', look: 1, lookY: 1, shiver: 2, keys: [{ at: 'climb', expr: 'shocked' }, { at: 'climb', shiver: 6 }] }],
      front: (t, lt, sh) => { const k = prog(t, sh.R('climb'), .6); return PROPS.loaf(720, 1690, 1.1, .6) + PROPS.rat(640, 1700, .8, t, { nibble: true }) + PROPS.rat(lerp(860, 420, k), lerp(1720, 1610, k), .7, t, { flip: true }) + PROPS.rat(lerp(980, 240, k), lerp(1700, 1650, k), .65, t, { flip: true }) + darkness(t, [{ x: 560, y: 1600, r: 520 }, { x: 290, y: 1290, r: 380 }], .9); },
      sfx: [{ at: 'eat', name: 'squish', gain: -6 }, { at: 'climb', name: 'whoosh_fast', gain: -6 }],
    },
    { at: 'You want to sing', bg: 'mine',
      cam: { s0: 1.2, s1: 1.26, oy: 1400, ox: 340 },
      actors: [{ ...HERO_SEAT, expr: 'sad', talk: true, keys: [{ at: 'But', talk: false }, { at: 'scared', expr: 'scared' }] }],
      front: (t, lt, sh) => { const out = 1 - prog(t, sh.R('But'), .15); return (out > 0 ? g(PROPS.note(460, 1100 + Math.sin(t * 3) * 20, 1, prog(t, sh.R('sing'), .3)) + PROPS.note(180, 1020 + Math.sin(t * 3 + 1) * 20, .8, prog(t, sh.R('sing+0.2'), .3)), '', `opacity="${out}"`) : '') + darkness(t, [{ x: 290, y: 1300, r: 520 * (1 - .5 * prog(t, sh.R('scared'), .3)) }], .9); },
      sfx: [{ at: 'sing', name: 'little_bell', gain: -10 }, { at: 'scared', name: 'uhoh', gain: -8 }],
    },
    { at: 'You fall asleep', bg: 'mine',
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      back: (t) => trapDoor(0),
      actors: [{ ...HERO_SEAT, expr: 'sleep', headRot: 14 }],
      front: (t, lt, sh) => PROPS.gas(640, 1200, 1.2, t, .3 + .9 * prog(t, sh.R('gas'), 1.2)) + darkness(t, [{ x: 420, y: 1400, r: 760 }], .6),
      sfx: [{ at: 'door stays shut', name: 'thud', gain: -8 }, { at: 'gas builds', name: 'riser', gain: -8 }],
    },
    { at: 'So the big boys beat you awake', bg: 'mine',
      cam: { s0: 1.05, s1: 1.1, oy: 1350 },
      back: (t) => trapDoor(0),
      actors: [
        { ...HERO_SEAT, expr: 'sleep', headRot: 14, keys: [{ at: 'beat', expr: 'shocked', headRot: 0 }, { at: 'beat', fx: 'shake', dur: .4, amp: 14 }] },
        { id: 'hurrier', x: 1300, y: 1760, s: 1.3, flip: true, expr: 'angry', pose: 'swing', keys: [{ at: 'big boys', x: 640, dur: .35, ease: 'out' }] }],
      front: (t) => darkness(t, [{ x: 450, y: 1350, r: 800 }], .55),
      overlays: [{ type: 'flash', at: 'beat', dur: .3, color: '#fff' }],
      shakes: [{ at: 'beat', amp: 24, dur: .35 }],
      sfx: [{ at: 'beat$', name: 'thud', gain: -2 }, { at: 'awake', name: 'slash', gain: -10 }],
    },
    { at: 'At five, you climb out', bg: 'pithead', bgo: { time: 'night', spin: true }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 640, y: 1460, s: .55, expr: 'sick', opacity: 0, keys: [{ at: 'climb', opacity: 1, y: 1440, dur: .4 }, { at: 'In the dark', x: 260, dur: 1.6, ease: 'linear' }] }],
      overlays: [{ type: 'label', at: 'five', text: '5 PM', size: 150, y: 190 }],
    },
    { at: 'All winter', bg: 'pithead', bgo: { time: 'night', snow: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1250 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.3, expr: 'sad', lookY: -1, shiver: 2 }],
      particles: [{ kind: 'snow', n: 50, seed: 2 }],
      overlays: [{ type: 'poster', at: 'never', lines: [['DAYS OF SUN:', 'w'], ['ZERO', 'r']], y: 150 }],
      sfx: [{ at: 'sun', name: 'sad', gain: -6 }],
    },

    // ---------------- HUSKAR ----------------
    { at: 'Three years ago', bg: 'drift', bgo: { flow: 1 }, trans: 'flash', music: 'dark',
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      back: (t, lt, sh) => BG.drift(t, { flow: .3 + .7 * prog(t, sh.R('flooded'), 1), flash: sh.R('storm') }),
      actors: [],
      overlays: [{ type: 'label', at: 'Three', text: '1838', size: 150, y: 190 }],
      sfx: [{ at: 'storm$', name: 'boom', gain: -4 }, { at: 'flooded', name: 'whoosh_big', gain: -6 }],
    },
    { at: 'Twenty-six children drowned', bg: 'candles', bgo: { n: 0 }, trans: 'fade', transDur: .5,
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      back: (t, lt) => BG.candles(t, { k: clamp(lt / 1.0) }),
      actors: [],
      overlays: [{ type: 'label', at: 'Twenty-six', text: '26', size: 220, y: 240 }],
      sfx: [{ at: 'drowned', name: 'gong', gain: -8 }],
    },
    { at: "You're six", bg: 'mine', music: null,
      cam: { s0: 1.5, s1: 1.62, oy: 1300, ox: 290 },
      actors: [{ ...HERO_SEAT, expr: 'scared', shiver: 2 }],
      front: (t) => smallCandle(LAMP.x, LAMP.y, 1.3, t, 1) + darkness(t, [{ x: 230, y: 1380, r: 460 }], .95),
      sfx: [{ at: 'six', name: 'boom', gain: -8 }],
    },

    // ---------------- THE COMMISSION ----------------
    { at: 'Then men in top hats', bg: 'mine', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1250 },
      back: (t) => trapDoor(0),
      actors: [
        { ...HERO_SEAT, x: 240, expr: 'shocked', lookY: -.5, look: 1 },
        { id: 'gent', x: 1300, y: 1760, s: 1.2, flip: true, expr: 'worried', pose: 'hold', props: ['book'], keys: [{ at: 'top hats', x: 860, dur: .5, ease: 'out' }, { at: 'sketchbooks', fx: 'nod', dur: .5 }] },
        { id: 'gent2', x: 1500, y: 1700, s: 1.05, flip: true, expr: 'neutral', keys: [{ at: 'top hats+0.2', x: 620, dur: .5, ease: 'out' }] }],
      front: (t) => darkness(t, [{ x: 620, y: 1250, r: 900 }, { x: LAMP.x, y: 1500, r: 400 }], .6) + smallCandle(LAMP.x, LAMP.y, 1.3, t, 1),
      sfx: [{ at: 'top hats', name: 'pop', gain: -6 }],
    },
    { at: 'A girl your age', bg: 'mine', bgo: { seed: 9 },
      cam: { s0: 1.05, s1: 1.1, oy: 1400 },
      back: (t) => trapDoor(0),
      actors: [
        { id: 'girl', x: 300, y: 1680, s: 1.0, pose: 'seated', expr: 'sad', keys: [{ at: 'I have', talk: true, expr: 'scared' }, { at: 'scared$', talk: false }] },
        { id: 'gent', x: 860, y: 1780, s: 1.2, flip: true, expr: 'sad', pose: 'hold', props: ['book'] }],
      front: (t) => smallCandle(130, 1690, 1.0, t, 1) + darkness(t, [{ x: 300, y: 1400, r: 480 }, { x: 860, y: 1200, r: 600 }], .75),
      overlays: [{ type: 'bubble', at: 'I have', text: 'I HAVE TO TRAP<br>WITHOUT A LIGHT.<br>AND I\'M SCARED.', x: 520, y: 880 }],
    },
    { at: 'Their drawings', bg: 'commons', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [
        { id: 'gent', x: 230, y: 1860, s: 1.2, expr: 'neutral', keys: [{ at: 'shock', expr: 'shocked' }, { at: 'shock', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'gent2', x: 850, y: 1860, s: 1.2, flip: true, expr: 'neutral', keys: [{ at: 'shock', expr: 'shocked', pose: 'cover' }] }],
      front: (t, lt, sh) => PROPS.sketch(540, 700, 1.15, prog(t, sh.t0 + .05, .35)),
      sfx: [{ at: 'chains', name: 'reveal_hit', gain: -6 }, { at: 'shock', name: 'boom', gain: -6 }],
    },
    { at: 'Eighteen forty-two', bg: 'commons',
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      actors: [{ id: 'gent', x: 540, y: 1860, s: 1.35, expr: 'neutral', pose: 'hold', props: ['scroll'], scrollText: 'LAW', keys: [{ at: 'No kids', expr: 'smug' }, { at: 'No kids', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'Eighteen', until: 'No kids', text: '1842', size: 150, y: 190 },
        { type: 'poster', at: 'No kids', lines: [['NO KIDS UNDER 10', 'w'], ['UNDERGROUND', 'r']], sizes: [100, 140], y: 150 }],
      sfx: [{ at: 'new law', name: 'gong', gain: -8 }],
    },
    { at: "You're free", bg: 'pithead', bgo: { time: 'sunny', noSmoke: true }, trans: 'flash', music: 'wonder',
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.3, pose: 'armsUp', expr: 'happy', keys: [{ at: 'free', fx: 'hop', dur: .4, amp: 60 }] }],
      particles: [{ kind: 'sparkles', n: 20, seed: 4 }],
      sfx: [{ at: 'free', name: 'fanfare', gain: -6 }],
    },
    { at: 'Except now', bg: 'cottage', music: 'dark',
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [
        { id: 'mom', x: 760, y: 1800, s: 1.3, expr: 'sad', flip: true, pose: 'hold' },
        { id: 'sib', x: 960, y: 1820, s: .8, expr: 'sick', flip: true, shiver: 1 },
        { id: 'hero', x: 300, y: 1820, s: 1.05, expr: 'happy', keys: [{ at: 'starving', expr: 'sad' }] }],
      front: (t) => g(path('M-80,-10 Q0,70 80,-10Z', '#8a5a32', 'stroke="#3a2010" stroke-width="6"') + ell(0, -10, 80, 16, '#3a2a1a', 'stroke="#3a2010" stroke-width="5"'), 'translate(760,1590)'),
      sfx: [{ at: 'starving', name: 'sad', gain: -6 }],
    },
    { at: "And there's one inspector", bg: 'moors', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.1, oy: 1500 },
      actors: [{ id: 'insp', x: 560, y: 1640, s: .35, expr: 'worried', pose: 'hold', props: ['book'], keys: [{ at: 0, x: 600, dur: 2.5, ease: 'linear' }] }],
      overlays: [{ type: 'label', at: 'one inspector', text: '1 INSPECTOR', size: 130, y: 190 }, { type: 'label', at: 'whole country', text: 'WHOLE COUNTRY', size: 100, y: 360, sfx: false }],
      sfx: [{ at: 'country', name: 'uhoh', gain: -8 }],
    },
    { at: 'So your dad tells them', bg: 'pithead', bgo: { time: 'dawn', spin: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      actors: [
        { id: 'dad', x: 250, y: 1820, s: 1.3, expr: 'neutral', talk: true, keys: [{ at: 'ten$', talk: false }] },
        { id: 'hero', x: 520, y: 1830, s: .9, expr: 'worried', lookY: -.5, look: -1, keys: [{ at: 'ten', expr: 'scared' }] },
        { id: 'banksman', x: 830, y: 1820, s: 1.3, flip: true, expr: 'neutral', keys: [{ at: 'ten$', expr: 'smug' }, { at: 'ten$', fx: 'nod', dur: .5 }] }],
      overlays: [{ type: 'bubble', at: 'tells', text: "HE'S TEN.", x: 330, y: 900 }],
    },
    { at: 'And you go back into the dark', bg: 'shaft', bgo: { scroll: 320, light: .6 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.2, oy: 1200 },
      back: (t) => stroke('M540,-300 L540,1290', '#8a7a5a', 14),
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.0, expr: 'sad', lookY: -1, hands: [[-10, -430], [10, -520]] }],
      front: (t, lt, sh) => darkness(t, [{ x: 540, y: 1300, r: 700 * (1 - prog(t, sh.R('dark'), .8)) + 1 }], lerp(.5, 1, prog(t, sh.R('dark'), .8))),
      sfx: [{ at: 'back', name: 'whoosh', gain: -6 }],
    },
    { at: 'The Huskar children', bg: 'churchyard', bgo: { flowers: true }, trans: 'fade', transDur: .5, music: 'wonder',
      cam: { s0: 1.0, s1: 1.12, oy: 1100 },
      actors: [],
      particles: [{ kind: 'leaves', n: 14, seed: 6 }],
      overlays: [{ type: 'label', at: 'one churchyard', text: 'SILKSTONE', size: 120, y: 190 }],
    },
    { at: 'This is based on a true story', bg: 'churchyard', bgo: { time: 'dawn', flowers: true },
      cam: { s0: 1.0, s1: 1.15, oy: 1300 },
      actors: [],
      particles: [{ kind: 'leaves', n: 10, seed: 9 }],
    },
    { at: 'Just look up', bg: 'mine',
      cam: { s0: 1.25, s1: 1.35, oy: 1400, ox: 300 },
      back: (t) => trapDoor(0),
      actors: [{ ...HERO_SEAT, expr: 'sad', keys: [{ at: 'Pit$+0.35', expr: 'scared' }] }],
      front: (t, lt, sh) => { const k = prog(t, sh.R('Pit$+0.35'), .1); return smallCandle(LAMP.x, LAMP.y, 1.3, t, 1 - k) + darkness(t, k < 1 ? [{ x: 200, y: 1480, r: 600 }] : [], lerp(.7, .985, k)) + darkEyes(HERO_SEAT, t, { op: k }); },
      overlays: [{ type: 'search', at: 'Just look', text: 'HUSKAR PIT', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Pit$+0.35', name: 'boom', gain: -9 }],
    },
  ],
};
