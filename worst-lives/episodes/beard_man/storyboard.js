// THE BEARD MAN (Hans Steininger, town captain of Braunau am Inn, d. 28 Sept 1567) — storyboard.
// His beard was ~1.4 m (4.5 ft) long; he kept it rolled up in a leather pouch. During a town fire he ran without
// rolling it up, stepped on it, fell down the stairs and broke his neck. The beard was cut off and preserved; it is
// shown today in the Bezirksmuseum Herzogsburg, Braunau. His red-marble tombstone on St. Stephan's shows him with it.
// Times are anchored to words in script.txt. All episode-only art lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART (16th-century Braunau am Inn, Bavaria; a modern museum)
// =====================================================================
const BM = {
  beam: '#4a2e1c', plaster: '#f1e4c6', roof: '#b4533a',
  wood: '#b07a42', woodD: '#6b4422', woodL: '#c99257',
  beard: '#5e3b22', beardD: '#34200f', beardL: '#8a5a34',
  leather: '#8a5428', leatherD: '#4e2c12',
  gold: '#f2c230', stone: '#b4a89a', stoneD: '#7a6e62', marble: '#b0584a', marbleD: '#6e2e26', marbleL: '#d07a6a',
  fire: '#ff7a1f', fireY: '#ffd34a', fireR: '#e8352b',
};
NUMERIC.push('lbLen', 'lbRoll', 'lbTaut');   // let keys tween the beard

// ---------- the beard: a tapering ribbon along a smooth centreline ----------
function crSample(P, per = 8) { // Catmull-Rom through the points
  if (P.length < 2) return P.slice();
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const u = k / per, u2 = u * u, u3 = u2 * u;
      const f = (a, b, c, d) => .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(P[P.length - 1]);
  return out;
}
function cutPolyline(P, len) { // keep the first `len` px of a polyline
  const out = [P[0]]; let acc = 0;
  for (let i = 1; i < P.length; i++) {
    const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (acc + d >= len) { const k = (len - acc) / Math.max(1e-6, d); out.push([lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)]); return out; }
    acc += d; out.push(P[i]);
  }
  return out;
}
function beardRibbon(P, w0 = 150, w1 = 60, o = {}) {
  const S = crSample(P, 10); if (S.length < 2) return '';
  const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const tot = L[L.length - 1] || 1;
  const left = [], right = [], mids = [[], []];
  for (let i = 0; i < S.length; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const q = L[i] / tot;
    let w = lerp(w0, w1, q);
    if (q > .82) w *= 1 - Math.pow((q - .82) / .18, 1.6) * .92;   // pointed tip
    if (q < .08) w *= .85 + q / .08 * .15;
    const wob = Math.sin(L[i] * .045 + (o.t || 0) * 3) * 4;
    left.push([S[i][0] - dy * (w / 2 + wob), S[i][1] + dx * (w / 2 + wob)]);
    right.push([S[i][0] + dy * (w / 2 - wob), S[i][1] - dx * (w / 2 - wob)]);
    mids[0].push([S[i][0] - dy * w * .2, S[i][1] + dx * w * .2]);
    mids[1].push([S[i][0] + dy * w * .22, S[i][1] - dx * w * .22]);
  }
  const pts = left.concat(right.reverse()).map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L');
  const col = o.col || BM.beard, d = o.colD || BM.beardD, l = o.colL || BM.beardL;
  let s = path(`M${pts}Z`, col, `stroke="${d}" stroke-width="${o.sw ?? 7}" stroke-linejoin="round"`);
  for (const m of mids) { const mm = m.slice(1, Math.floor(m.length * .9)); if (mm.length > 1) s += stroke('M' + mm.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L'), l, 5, 'opacity=".7"'); }
  const c = S[Math.floor(S.length * .5)];
  s += stroke('M' + S.slice(2, Math.floor(S.length * .75)).map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L'), d, 3, 'opacity=".35"');
  return s;
}
function pouchSvg(x, y, s = 1, o = {}) { // leather drawstring pouch (origin = centre)
  let p = path('M-62,-40 Q-80,40 -50,70 Q0,92 50,70 Q80,40 62,-40 Q0,-24 -62,-40Z', BM.leather, `stroke="${BM.leatherD}" stroke-width="6"`);
  p += path('M-66,-44 Q0,-30 66,-44 L58,-62 Q0,-50 -58,-62Z', shade(BM.leather, -.15), `stroke="${BM.leatherD}" stroke-width="5"`);
  p += stroke('M-50,-52 Q-20,-38 0,-48 Q20,-38 50,-52', '#e8d6a8', 4);
  p += ell(-22, 10, 14, 24, shade(BM.leather, .2), 'opacity=".5"') + stroke('M-30,50 Q0,62 30,50', BM.leatherD, 4, 'opacity=".5"');
  if (o.empty) p += path('M-44,-40 Q0,-10 44,-40', 'none', `stroke="${BM.leatherD}" stroke-width="5"`);
  if (o.strap) p += stroke('M-56,-56 Q-90,-160 -60,-230 M56,-56 Q90,-160 60,-230', BM.leatherD, 8);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function beardRoll(x, y, r, t = 0) { // rolled-up beard: a cylinder end with a spiral
  let s = circ(x, y, r, BM.beard, `stroke="${BM.beardD}" stroke-width="6"`);
  let d = `M${x},${y}`; for (let a = 0; a < Math.PI * 5; a += .3) { const rr = r * a / (Math.PI * 5.2); d += ` L${(x + Math.cos(a + t * 2) * rr).toFixed(1)},${(y + Math.sin(a + t * 2) * rr).toFixed(1)}`; }
  return s + stroke(d, BM.beardL, 4, 'opacity=".8"');
}
// centreline in character space: chin at (0,-300)
function beardPoints(o) {
  const t = o.t || 0, dir = o.lbDir || 1, mode = o.lb;
  const sway = Math.sin(t * 2.2 + (o.seed || 0)) * 6;
  if (mode === 'pts') return o.lbPts;
  if (mode === 'wind') {
    const len = o.lbLen ?? 700, P = [];
    for (let i = 0; i <= 10; i++) { const q = i / 10; P.push([dir * (q * len * .95 + 10), -300 + q * 60 + Math.sin(t * 11 - q * 6) * 50 * q - q * q * 120]); }
    return P;
  }
  if (mode === 'roll') {
    const k = o.lbRoll ?? 0, yEnd = lerp(-20, -215, k);
    return [[0, -300], [sway * .3, lerp(-300, yEnd, .5)], [0, yEnd]];
  }
  // hang: straight down, then along the floor in direction dir
  const base = [[0, -300], [sway * .4, -200], [sway * .2, -90], [dir * 8, -34], [dir * 50, -14], [dir * 120, -12], [dir * 2400, -12]];
  return cutPolyline(base, o.lbLen ?? 600);
}
function longBeardSvg(o) {
  if (!o.lb) return '';
  if (o.lb === 'pouch') return beardRibbon([[0, -300], [0, -250], [0, -215]], 150, 120, o) + pouchSvg(0, -175, 1.05);
  const P = beardPoints(o);
  let s = beardRibbon(P, 150, 60, o);
  if (o.lb === 'roll') { const k = o.lbRoll ?? 0, e = P[P.length - 1]; s += beardRoll(e[0], e[1] + 10, lerp(30, 78, k), o.t || 0); }
  return s;
}
const _bmChar = Char;
Char = o => {
  if (!o.lb) return _bmChar(o);
  const base = _bmChar({ ...o, beard: o.beard || 'full', hairColor: o.hairColor || BM.beard });
  return base + longBeardSvg(o);
};

// ---------- hats: beret, coif, kerchief, nightcap, traveller's felt hat ----------
const _bmHat = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'coif': case 'kerchief': {
      const c = o.hatCol || (o.hat === 'coif' ? '#f6f1e4' : '#b8402a'), d = shade(c, -.25);
      let s = path(`M${-r * 1.1},${r * .3} Q${-r * 1.22},${-r * 1.12} 0,${-r * 1.2} Q${r * 1.22},${-r * 1.12} ${r * 1.1},${r * .3} Q${r * .98},${-r * .3} 0,${-r * .44} Q${-r * .98},${-r * .3} ${-r * 1.1},${r * .3}Z`, c, `stroke="${d}" stroke-width="6"`);
      s += stroke(`M${-r * .85},${-r * .45} Q0,${-r * .7} ${r * .85},${-r * .45}`, d, 4, 'opacity=".7"');
      if (o.hat === 'kerchief') s += circ(r * 1.0, -r * .55, r * .16, c, `stroke="${d}" stroke-width="5"`);
      return s;
    }
    case 'beret': {
      const c = o.hatCol || '#2b2530', d = shade(c, -.4);
      return ell(r * .12, -r * .82, r * 1.12, r * .34, c, `stroke="${d}" stroke-width="6" transform="rotate(-8)"`) + ell(r * .1, -r * .66, r * .9, r * .14, d, 'transform="rotate(-8)"')
        + (o.feather ? path(`M${r * .5},${-r * .95} Q${r * 1.5},${-r * 1.7} ${r * 1.9},${-r * 1.1} Q${r * 1.3},${-r * 1.25} ${r * .6},${-r * .8}Z`, o.feather, `stroke="${shade(o.feather, -.3)}" stroke-width="4"`) : '');
    }
    case 'nightcap': {
      const c = o.hatCol || '#efe6d2', d = shade(c, -.3);
      return path(`M${-r * .95},${-r * .4} Q${-r * .9},${-r * 1.3} ${r * .2},${-r * 1.25} Q${r * 1.2},${-r * 1.2} ${r * 1.6},${-r * .3} Q${r * .9},${-r * .9} ${r * .95},${-r * .4} Q0,${-r * .62} ${-r * .95},${-r * .4}Z`, c, `stroke="${d}" stroke-width="6"`)
        + circ(r * 1.62, -r * .26, r * .17, '#e8d6a8', `stroke="${d}" stroke-width="4"`) + rect(-r, -r * .56, r * 2, r * .2, shade(c, -.08), 'rx="8"');
    }
    case 'felt': {
      const c = o.hatCol || '#3a2e26', d = shade(c, -.35);
      return ell(0, -r * .55, r * 1.55, r * .28, c, `stroke="${d}" stroke-width="6"`)
        + path(`M${-r * .82},${-r * .6} Q${-r * .88},${-r * 1.45} 0,${-r * 1.48} Q${r * .88},${-r * 1.45} ${r * .82},${-r * .6}Z`, c, `stroke="${d}" stroke-width="6"`)
        + rect(-r * .84, -r * .8, r * 1.68, r * .16, o.band || shade(c, -.2));
    }
    case 'ballcap': return _bmHat({ ...o, hat: 'cap' }, r);
    default: return _bmHat(o, r);
  }
};

// ---------- outfits: councillor's robe, jerkin, peasant frock, nightshirt, modern tourist ----------
OUTFITS.council = { robe: '#7a1f2a', belt: '#3a1a14' };
OUTFITS.jerkin = { robe: '#7a5c3e', belt: '#3e2c1c' };
OUTFITS.frock = { robe: '#2f8f8a', belt: '#5a3a22' };
OUTFITS.nightshirt = { robe: '#efe6d2', belt: '#efe6d2' };
OUTFITS.tourist = { robe: '#e8603a', belt: '#e8603a' };
const _bmBody = body;
body = o => {
  const out = o.outfit;
  if (!['council', 'jerkin', 'frock', 'nightshirt', 'tourist'].includes(out)) return _bmBody(o);
  const def = OUTFITS[out], robe = o.robe || def.robe, top = -300, bot = -14;
  const sw = 72 * (1 - (o.thin || 0) * .22), hw = 98;
  let s = _bmBody({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt, sleeve: o.sleeve || (out === 'frock' ? shade(robe, .12) : robe) });
  if (out === 'council') {
    s += path(`M${-sw - 6},${top + 6} Q0,${top + 70} ${sw + 6},${top + 6} L${sw - 6},${top + 50} Q0,${top + 100} ${-sw + 6},${top + 50}Z`, '#8a6a4a', 'stroke="#5a4028" stroke-width="5"');
    for (const sx of [-1, 1]) s += rect(sx * 30 - 10, top + 60, 20, 250, '#8a6a4a', 'stroke="#5a4028" stroke-width="4"');
    s += stroke(`M-50,${top + 40} Q0,${top + 150} 50,${top + 40}`, BM.gold, 7) + circ(0, top + 140, 16, BM.gold, 'stroke="#b88a12" stroke-width="4"');
  }
  if (out === 'frock') {
    s += path(`M-58,${top + 150} L58,${top + 150} L74,${bot - 4} L-74,${bot - 4}Z`, o.apron || '#f4efe2', `stroke="#cfc6b2" stroke-width="4"`);
    s += path(`M-36,${top + 4} L36,${top + 4} L30,${top + 130} L-30,${top + 130}Z`, '#f4efe2', 'stroke="#cfc6b2" stroke-width="3"');
  }
  if (out === 'jerkin') {
    s += stroke(`M0,${top + 10} L0,${top + 130}`, shade(robe, -.35), 5);
    for (let i = 0; i < 4; i++) s += circ(0, top + 30 + i * 28, 6, '#d9c08a');
  }
  if (out === 'nightshirt') {
    s += rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, robe);
    s += stroke(`M-20,${top + 6} L0,${top + 60} L20,${top + 6}`, shade(robe, -.25), 5);
  }
  if (out === 'tourist') {
    s += rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, robe);
    s += path(`M${-hw},${bot - 110} L${hw},${bot - 110} L${hw + 4},${bot} L${-hw - 4},${bot}Z`, '#3d5a80');
    s += stroke(`M-30,${top + 4} Q0,${top + 30} 30,${top + 4}`, shade(robe, -.3), 6) + stroke('M-60,-200 L60,-260', '#2a2a2a', 6);
  }
  return s;
};

// ---------- held props: scissors, phone ----------
const _bmProps = propsSvg;
propsSvg = (o, front) => {
  let s = _bmProps(o, front);
  if (!front) return s;
  const P = o.props || [], t = o.t || 0, [h0, h1] = handPositions(o);
  if (P.includes('scissors')) { const open = 14 + Math.abs(Math.sin(t * 8)) * 16; s += g(scissorsSvg(open, .7), `translate(${h1[0] + 10},${h1[1] - 40}) rotate(-30)`); }
  if (P.includes('phone')) s += g(rect(-34, -60, 68, 110, '#1b1b22', 'rx="10"') + rect(-28, -52, 56, 92, '#8fd3ff', 'rx="5"') + circ(0, -10, 12, '#fff', 'opacity=".7"'), `translate(${h1[0]},${h1[1] - 40})`);
  if (P.includes('bucket2')) s += g(path('M-38,-40 L38,-40 L30,30 L-30,30Z', '#a0703f', 'stroke="#6b4423" stroke-width="5"') + ell(0, -40, 38, 10, '#5aa6d6'), `translate(${h1[0]},${h1[1] + 30})`);
  return s;
};
function scissorsSvg(open = 20, s = 1) {
  const blade = a => g(path('M0,0 L210,-14 Q226,0 210,12 Z', '#dfe6ee', 'stroke="#6b7682" stroke-width="6"') + circ(-60, 0, 34, 'none', 'stroke="#2a2a2a" stroke-width="14"') + stroke('M-28,0 L0,0', '#2a2a2a', 14), `rotate(${a})`);
  return g(blade(-open) + blade(open) + circ(0, 0, 9, '#6b7682'), `scale(${s})`);
}

// ---------- scenery ----------
function cobbles(y0, col = '#a89a88', dark = '#7e7264') {
  let s = rect(-200, y0, W + 400, H - y0 + 300, col); let row = 0;
  for (let y = y0 + 16, h = 18; y < H + 60; y += h + 6, h *= 1.12, row++) { const w = h * 2.4; for (let x = -200 + (row % 2) * w * .5; x < W + 200; x += w + 6) s += rect(x, y, w, h, row % 3 ? shade(col, .06) : shade(col, -.04), `rx="${h * .4}" stroke="${dark}" stroke-width="3"`); }
  return s;
}
// Inn-Salzach town house: tall pastel facade with a flat, stepped top that hides the roof
function innHouse(x, y, s = 1, o = {}) {
  const w = o.w || 260, h = o.h || 520, wall = o.wall || '#f1d9a8', night = o.night, glass = o.lit ? '#ffd56b' : night ? '#2a3350' : '#9fc6e0';
  const d = shade(wall, -.3);
  let p = rect(-w / 2, -h, w, h, wall, `stroke="${d}" stroke-width="6"`);
  p += rect(-w / 2 - 8, -h - 30, w + 16, 34, shade(wall, -.08), `stroke="${d}" stroke-width="5"`);
  if (o.step) p += rect(-w * .22, -h - 80, w * .44, 54, shade(wall, -.08), `stroke="${d}" stroke-width="5"`) + circ(0, -h - 53, 14, d);
  // arcade on the ground floor
  p += rect(-w / 2, -150, w, 150, shade(wall, -.12), `stroke="${d}" stroke-width="5"`);
  for (const ax of [-w / 4, w / 4]) p += path(`M${ax - 44},0 L${ax - 44},-80 Q${ax},-130 ${ax + 44},-80 L${ax + 44},0Z`, night ? '#1e1a22' : '#4a3426', `stroke="${d}" stroke-width="5"`);
  const rows = Math.max(1, Math.floor((h - 190) / 120));
  for (let j = 0; j < rows; j++) for (const wx of [-w / 4, w / 4]) {
    const wy = -h + 40 + j * 120;
    p += rect(wx - 30, wy, 60, 78, glass, `stroke="${BM.beam}" stroke-width="6"`) + stroke(`M${wx},${wy} L${wx},${wy + 78} M${wx - 30},${wy + 39} L${wx + 30},${wy + 39}`, BM.beam, 4);
    if (o.shutter) p += rect(wx - 52, wy, 20, 78, o.shutter, `stroke="${BM.beam}" stroke-width="4"`) + rect(wx + 32, wy, 20, 78, o.shutter, `stroke="${BM.beam}" stroke-width="4"`);
  }
  return g(p, `translate(${x},${y}) scale(${s})`);
}
// St. Stephan's: tall gothic tower with a steep spire
function stephanTower(x, y, s = 1, o = {}) {
  const c = o.night ? '#6e6a78' : BM.stone, d = BM.stoneD;
  let p = rect(-110, -1100, 220, 1100, c, `stroke="${d}" stroke-width="8"`);
  for (let j = 0; j < 4; j++) p += path(`M-40,${-300 - j * 220} L-40,${-400 - j * 220} Q0,${-450 - j * 220} 40,${-400 - j * 220} L40,${-300 - j * 220}Z`, o.night ? '#1e1a2a' : '#3a2e3a', `stroke="${d}" stroke-width="5"`);
  p += rect(-130, -1130, 260, 40, d);
  for (const sx of [-1, 1]) p += path(`M${sx * 130},-1130 L${sx * 118},-1230 L${sx * 106},-1130Z`, c, `stroke="${d}" stroke-width="4"`);
  p += path('M-100,-1130 L0,-1780 L100,-1130Z', o.night ? '#4a5a6a' : '#6b8a7a', `stroke="${d}" stroke-width="8"`);
  for (let k = 1; k < 6; k++) { const yy = -1130 - k * 110, hw = 100 * (1 - k * 110 / 650); p += stroke(`M${-hw},${yy} L${hw},${yy}`, d, 4, 'opacity=".6"'); }
  p += stroke('M0,-1780 L0,-1850 M-18,-1826 L18,-1826', '#d9b04a', 7);
  if (o.bell !== undefined) p += g(path('M-40,30 Q-40,-30 0,-34 Q40,-30 40,30Z', '#d9a441', 'stroke="#8a6212" stroke-width="5"') + circ(0, 36, 9, '#8a6212'), `translate(0,-940) rotate(${o.bell})`);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function flame(x, y, s = 1, t = 0, seed = 0) {
  const f = k => Math.sin(t * 9 + seed * 1.7 + k) * 12;
  const sh = (w, h, col) => path(`M${-w},0 Q${-w * 1.1},${-h * .45} ${-w * .35 + f(1)},${-h * .7} Q${-w * .5},${-h * .9} ${f(2)},${-h} Q${w * .35},${-h * .8} ${w * .45 + f(3)},${-h * .6} Q${w * 1.1},${-h * .4} ${w},0 Q0,${h * .12} ${-w},0Z`, col);
  return g(sh(80, 240 + f(4) * 2, BM.fireR) + sh(58, 180 + f(5) * 1.5, BM.fire) + sh(32, 110 + f(6), BM.fireY), `translate(${x},${y}) scale(${s})`);
}
function smoke(x, y, s, t, n = 4, seed = 0) { let o = ''; for (let i = 0; i < n; i++) { const q = ((t * .35 + i / n + seed * .13) % 1); o += circ(x + Math.sin(q * 6 + i) * 40 * s + q * 60 * s, y - q * 520 * s, (40 + q * 90) * s, '#3a3040', `opacity="${(1 - q) * .55}"`); } return o; }
function tinyRunner(x, y, s, t, seed) {
  const R = rng(seed * 7 + 3); const col = ['#2f8f8a', '#b8402a', '#7a5c3e', '#3f6fb5', '#7e4fb0', '#c98a3e'][Math.floor(R() * 6)];
  const ph = t * 14 + seed, hop = Math.abs(Math.sin(ph)) * 14;
  let p = path('M-30,0 L-18,-92 Q0,-100 18,-92 L30,0Z', col, `stroke="${shade(col, -.35)}" stroke-width="5"`);
  p += stroke(`M-14,-84 L${-40},${-150 + Math.sin(ph) * 14} M14,-84 L40,${-150 - Math.sin(ph) * 14}`, shade(col, -.1), 11);
  p += circ(0, -126, 32, '#d9ae7f', 'stroke="#a07850" stroke-width="4"') + ell(-10, -128, 5, 7, '#2a1a10') + ell(10, -128, 5, 7, '#2a1a10') + ell(0, -112, 7, 9, '#5a1f14');
  return g(p, `translate(${x},${y - hop * s}) scale(${s})`);
}
function runners(t, o = {}) {
  let s = ''; const n = o.n || 9;
  for (let i = 0; i < n; i++) { const R = rng(i * 13 + 1), dir = R() > .5 ? 1 : -1, sp = 260 + R() * 220, sc = .55 + R() * .5, y = (o.y0 ?? 1330) + sc * 300;
    const x = dir > 0 ? ((R() * 1400 + t * sp) % 1500) - 200 : 1300 - ((R() * 1400 + t * sp) % 1500);
    s += g(tinyRunner(0, 0, 1, t, i), `translate(${x},${y}) scale(${dir * sc},${sc})`); }
  return s;
}
function townScene(t, o = {}) {
  const px = o.px || 0, night = o.night, fire = o.fire;
  let s = sky(night ? (fire ? [[0, '#1a0f24'], [.6, '#5a1e1a'], [1, '#c2441a']] : [[0, '#0f1633'], [1, '#2c3d6e']]) : [[0, '#86c0e6'], [.6, '#d6ebf2'], [1, '#f4ecd8']]);
  if (night && !fire) s += moon(820, 300, 90);
  if (!night) s += sun(170 + px * .1, 330, 110, '#ffe27a') + cloud(780 + px * .15, 330, .8, '#fff');
  s += stephanTower(560 + px * .15, 1240, .62, { night, bell: o.bell });
  const cols = [['#f1d9a8', '#3f6fb5'], ['#e8b6a0', '#2e6b5a'], ['#cfe0c0', '#b8402a'], ['#f4e2b8', '#2e6b5a'], ['#d8c8e8', '#b8402a']];
  [[-30, 560, 1], [230, 470, 0], [850, 470, 1], [1110, 560, 0]].forEach(([hx, hh, st], i) => {
    s += innHouse(hx + px * .5, 1300, .9, { wall: night ? shade(cols[i][0], -.45) : cols[i][0], shutter: cols[i][1], h: hh, step: st, night, lit: fire && i % 2 === 0 });
  });
  if (fire) {
    for (const [fx, fy, fs, sd] of [[-30, 730, 1.2, 1], [230, 820, .9, 2], [850, 820, 1.0, 3], [1110, 730, 1.3, 4], [120, 1160, .6, 5], [960, 1160, .7, 6]]) s += smoke(fx + px * .5, fy - 100, 1, t, 3, sd) + flame(fx + px * .5, fy, fs, t, sd);
    s += rect(-200, -200, W + 400, H + 400, '#ff6a1a', `opacity="${.12 + Math.sin(t * 7) * .03}"`);
  }
  s += cobbles(1300, night ? '#5e5060' : '#b0a08a', night ? '#3e3444' : '#8a7a66');
  if (night && !fire) s += rect(-200, -200, W + 400, H + 400, '#0f1633', 'opacity=".22"');
  if (fire) s += rect(-200, 1300, W + 400, 700, '#ff7a1f', 'opacity=".12"');
  return s;
}
BG.bm_square = (t, o = {}) => townScene(t, o);
BG.bm_room = (t, o = {}) => { // timber-framed bedroom / parlour
  const night = o.night, glow = o.fire;
  let s = rect(-200, -200, W + 400, H + 400, night ? '#6a5a4e' : '#e9d9b8');
  for (let i = 0; i < 6; i++) s += rect(-60 + i * 240, -200, 34, 1500, BM.beam);
  s += rect(-200, 380, W + 400, 30, BM.beam) + rect(-200, 1000, W + 400, 30, BM.beam);
  s += rect(380, 500, 300, 360, glow ? '#ff9a3a' : night ? '#24305a' : '#bfe0f0', `stroke="${BM.beam}" stroke-width="18"`);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) s += path(`M${380 + i * 50 + 25},${500 + j * 52} l25,26 l-25,26 l-25,-26z`, 'none', 'stroke="#6a6a6a" stroke-width="3" opacity=".6"');
  if (glow) s += flame(470, 860, .6, t, 2) + flame(600, 860, .8, t, 5);
  s += ground(1300, night ? '#5a3a22' : '#8a5a32') + stroke('M-200,1300 L1280,1300', '#5e3517', 12);
  for (let i = 0; i < 8; i++) s += stroke(`M${-100 + i * 180},1300 L${-400 + i * 260},1920`, '#6b4422', 5, 'opacity=".6"');
  if (night) s += rect(-200, -200, W + 400, H + 400, '#0f1633', `opacity="${glow ? .15 : .3}"`);
  if (glow) s += rect(-200, -200, W + 400, H + 400, '#ff6a1a', `opacity="${.1 + Math.sin(t * 8) * .04}"`);
  return s;
};
// staircase going down to the right: landing y=1060 for x<330, then 9 steps (90 wide, 72 tall)
const STAIR = { x0: 330, y0: 1060, w: 90, h: 72, n: 9 };
const stairY = x => x < STAIR.x0 ? STAIR.y0 : STAIR.y0 + Math.min(STAIR.n, Math.ceil((x - STAIR.x0) / STAIR.w)) * STAIR.h;
BG.bm_stairs = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#5a4a40');
  for (let i = 0; i < 6; i++) s += rect(-60 + i * 240, -200, 30, 2200, BM.beam);
  s += rect(-200, 420, W + 400, 26, BM.beam);
  s += rect(700, 480, 220, 280, '#ff9a3a', `stroke="${BM.beam}" stroke-width="16"`) + flame(760, 760, .45, t, 1) + flame(860, 760, .55, t, 3);
  // stairs
  let d = `M-200,${STAIR.y0} L${STAIR.x0},${STAIR.y0}`;
  for (let i = 0; i < STAIR.n; i++) { const x = STAIR.x0 + i * STAIR.w, y = STAIR.y0 + (i + 1) * STAIR.h; d += ` L${x},${y} L${x + STAIR.w},${y}`; }
  d += ` L1300,${STAIR.y0 + STAIR.n * STAIR.h} L1300,2200 L-200,2200Z`;
  s += path(d, BM.woodD, `stroke="${BM.beam}" stroke-width="8"`);
  for (let i = 0; i < STAIR.n; i++) { const x = STAIR.x0 + i * STAIR.w, y = STAIR.y0 + (i + 1) * STAIR.h; s += rect(x, y - 2, STAIR.w + 6, 14, BM.woodL); }
  s += rect(-200, STAIR.y0 - 4, STAIR.x0 + 200, 14, BM.woodL);
  // banister
  s += stroke(`M${STAIR.x0},${STAIR.y0 - 220} L${STAIR.x0 + STAIR.n * STAIR.w},${STAIR.y0 + STAIR.n * STAIR.h - 220}`, BM.beam, 18);
  for (let i = 0; i <= STAIR.n; i += 2) { const x = STAIR.x0 + i * STAIR.w; s += stroke(`M${x},${STAIR.y0 + i * STAIR.h - 220} L${x},${STAIR.y0 + i * STAIR.h}`, BM.beam, 10); }
  s += rect(-200, -200, W + 400, H + 400, '#ff6a1a', `opacity="${.1 + Math.sin(t * 8) * .04}"`);
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#0a0610', `opacity="${o.dark}"`);
  return s;
};
BG.bm_museum = (t, o = {}) => { // modern museum room: grey walls, spotlight, parquet
  let s = rect(-200, -200, W + 400, H + 400, o.dim ? '#2a2a34' : '#d8d4cc');
  s += rect(-200, 300, W + 400, 14, o.dim ? '#1e1e26' : '#bdb8ae');
  for (const fx of [120, 960]) s += rect(fx - 90, 560, 180, 240, o.dim ? '#3a3a44' : '#f4efe6', `stroke="${o.dim ? '#555' : '#b8a27a'}" stroke-width="14"`) + rect(fx - 66, 584, 132, 192, o.dim ? '#4a4a5a' : ['#c9a27a', '#8fb4c8'][fx > 500 ? 1 : 0]);
  s += path('M440,-200 L640,-200 L900,1500 L180,1500Z', '#fffbe8', `opacity="${o.dim ? .12 : .35}"`);
  s += ground(1400, o.dim ? '#3a2a20' : '#a87a4a') + stroke('M-200,1400 L1280,1400', '#6b4a2a', 10);
  for (let i = 0; i < 10; i++) s += stroke(`M${-100 + i * 150},1400 L${-500 + i * 230},1920`, '#8a5e36', 5, 'opacity=".6"');
  if (o.rope) s += [[110, 1520], [970, 1520]].map(([x, y]) => rect(x - 10, y - 180, 20, 180, '#c9a227') + circ(x, y - 190, 18, '#c9a227')).join('') + stroke('M110,1330 Q540,1440 970,1330', '#a8201c', 16);
  return s;
};
function glassCase(x, y, s = 1, o = {}) { // pedestal + tall glass box; the beard hangs inside from a hook
  const t = o.t || 0;
  let p = rect(-170, 0, 340, 300, '#f4efe6', 'stroke="#9a948a" stroke-width="8"') + rect(-190, -10, 380, 26, '#e6e0d4', 'stroke="#9a948a" stroke-width="6"');
  p += rect(-80, 80, 160, 50, '#d8d2c6', 'rx="6"') + stroke('M-56,100 L56,100 M-56,114 L30,114', '#8a847a', 4);
  // backing velvet
  p += rect(-150, -620, 300, 610, o.velvet || '#5a1e2a', 'stroke="#3a1018" stroke-width="6"');
  // the beard
  const flick = o.flick ? Math.sin(clamp(o.flick) * Math.PI) * 40 : 0;
  const sw = Math.sin(t * 1.5) * 4;
  p += stroke('M0,-600 L0,-560', '#c9a227', 8) + circ(0, -600, 10, '#c9a227');
  p += beardRibbon([[0, -560], [sw, -430], [-sw, -280], [sw + flick * .3, -140], [flick, -40]], 110, 60, { t });
  p += rect(-44, -572, 88, 28, '#c9a227', 'rx="8" stroke="#8a6a12" stroke-width="4"');
  // glass
  p += rect(-160, -640, 320, 630, '#cfe8f4', 'opacity=".22" stroke="#eaf6fb" stroke-width="8"');
  p += stroke('M-120,-600 L-70,-420 M-100,-300 L-70,-200 M90,-560 L120,-460', '#ffffff', 10, 'opacity=".55"');
  p += rect(-166, -660, 332, 24, '#9a948a');
  return g(p, `translate(${x},${y}) scale(${s})`);
}
BG.bm_church = (t, o = {}) => { // St. Stephan's outer wall with the red-marble tombstone
  let s = sky([[0, '#86c0e6'], [1, '#e6eef0']]);
  s += rect(-200, -200, W + 400, 1500, BM.stone);
  for (let j = 0; j < 14; j++) for (let i = 0; i < 8; i++) s += rect(i * 170 - 140 + (j % 2) * 85, j * 100 - 60, 160, 92, (i + j) % 3 ? '#bdb2a4' : '#a89c8e', `rx="6" stroke="${BM.stoneD}" stroke-width="4"`);
  s += path('M330,-200 L330,60 Q540,-140 750,60 L750,-200Z', '#5a6a7a', `stroke="${BM.stoneD}" stroke-width="12"`);
  s += ground(1500, '#6fa04f', '#82b45c');
  s += tombstone(540, 1440, 1);
  return s;
};
function tombstone(x, y, s = 1) { // arched red-marble epitaph: a man holding his long beard
  let p = path('M-300,0 L-300,-880 Q0,-1080 300,-880 L300,0Z', BM.marble, `stroke="${BM.marbleD}" stroke-width="12"`);
  p += path('M-250,-120 L-250,-840 Q0,-1010 250,-840 L250,-120Z', shade(BM.marble, -.1), `stroke="${BM.marbleD}" stroke-width="6"`);
  for (let i = 0; i < 9; i++) p += stroke(`M${-260 + i * 60},-870 Q${-230 + i * 60},-500 ${-270 + i * 60},-60`, BM.marbleL, 3, 'opacity=".35"');
  const relief = `<g opacity=".95">${_bmChar({ outfit: 'council', robe: shade(BM.marble, .08), hair: 'short', hairColor: shade(BM.marble, -.15), skin: shade(BM.marble, .2), beard: 'full', expr: 'serene', pose: 'hold', shadow: false, blink: false, belt: shade(BM.marble, -.15) })}</g>`;
  p += g(relief, 'translate(-20,-150) scale(1.15)');
  p += g(beardRibbon([[0, -300], [10, -200], [40, -100], [90, -20], [140, 10]], 140, 60, { col: shade(BM.marble, -.05), colD: BM.marbleD, colL: BM.marbleL }), 'translate(-20,-150) scale(1.15)');
  p += rect(-240, -110, 480, 100, shade(BM.marble, .12), `stroke="${BM.marbleD}" stroke-width="5"`);
  p += `<text x="0" y="-45" text-anchor="middle" font-family="Anton" font-size="52" fill="${BM.marbleD}">HANS STAININGER · 1567</text>`;
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function euroCrowd(t, o = {}) { // backs of heads: coifs, berets, bare heads
  const R = rng(o.seed || 5); let s = '';
  const rows = o.rows || 2, per = o.per || 5, y0 = o.y ?? 1650;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const x = 60 + (i + (r % 2) * .5) * (W - 120) / (per - 1 + .5) + (R() - .5) * 30;
    const y = y0 + r * 150 + (R() - .5) * 20, sc = (o.s ?? 1) * (1 + r * .18);
    const col = ['#2f8f8a', '#7a5c3e', '#b8402a', '#3f6fb5', '#6b5a44', '#c98a3e'][Math.floor(R() * 6)];
    const hair = ['#5a3a22', '#2a1d17', '#c9a050', '#3b2a1e'][Math.floor(R() * 4)];
    const bow = o.bow ? Math.max(0, Math.sin(t * 2.2 + i * .4)) * 30 + 30 : 0;
    let p = path('M-120,140 Q-120,10 0,0 Q120,10 120,140Z', col) + stroke('M-30,10 L0,60 L30,10', shade(col, -.25), 6);
    p += circ(0, -70 + bow, 78, hair);
    const hk = Math.floor(R() * 3);
    if (hk === 0) p += path(`M-84,${-40 + bow} Q-92,${-160 + bow} 0,${-162 + bow} Q92,${-160 + bow} 84,${-40 + bow} Q40,${-60 + bow} 0,${-58 + bow} Q-40,${-60 + bow} -84,${-40 + bow}Z`, '#f6f1e4', 'stroke="#cfc6b2" stroke-width="5"');
    else if (hk === 1) p += ell(6, -138 + bow, 92, 28, '#2b2530', 'transform="rotate(-6)"');
    s += g(p, `translate(${x},${y}) scale(${sc})`);
  }
  return s;
}
function soupTable(x, y, t, o = {}) { // table top at y, bowl of soup
  let s = rect(x - 330, y, 660, 34, '#8a5a2b', `stroke="${BM.beam}" stroke-width="6"`) + rect(x - 330, y + 34, 660, 400, '#6b4422', `stroke="${BM.beam}" stroke-width="6"`);
  s += path(`M${x - 110},${y - 60} Q${x},${y + 40} ${x + 110},${y - 60}Z`, '#d9d2c2', 'stroke="#8a847a" stroke-width="6"') + ell(x, y - 60, 110, 24, '#c98a3e', 'stroke="#8a847a" stroke-width="5"');
  for (let i = 0; i < 3; i++) s += stroke(`M${x - 40 + i * 40},${y - 90} Q${x - 50 + i * 40 + Math.sin(t * 3 + i) * 10},${y - 140} ${x - 40 + i * 40},${y - 190}`, '#fff', 5, 'opacity=".4"');
  s += stroke(`M${x + 170},${y - 4} L${x + 260},${y - 10}`, '#9aa5b1', 10) + ell(x + 160, y - 4, 26, 12, '#9aa5b1');
  return s;
}
function bedSvg(x, y) { // headboard on the left, mattress; actor sits "in" it, blanket drawn in front
  return rect(x - 380, y - 420, 60, 460, BM.woodD, `stroke="${BM.beam}" stroke-width="6"`) + rect(x - 330, y - 110, 720, 130, '#efe6d2', 'stroke="#b8ad98" stroke-width="6"') + rect(x - 330, y + 20, 720, 60, BM.woodD, `stroke="${BM.beam}" stroke-width="6"`) + ell(x - 250, y - 120, 80, 40, '#fff', 'stroke="#cfc6b2" stroke-width="5"');
}
function blanketSvg(x, y, beardOver = true, t = 0) {
  let s = path(`M${x - 220},${y - 190} Q${x + 60},${y - 230} ${x + 390},${y - 160} L${x + 390},${y + 10} L${x - 240},${y + 10}Z`, '#3f6fb5', 'stroke="#2a4a80" stroke-width="6"');
  for (let i = 0; i < 4; i++) s += stroke(`M${x - 180 + i * 150},${y - 185} L${x - 190 + i * 150},${y}`, '#fff', 4, 'opacity=".3"');
  if (beardOver) s += beardRibbon([[x - 20, y - 250], [x + 40, y - 200], [x + 180, y - 190], [x + 340, y - 170], [x + 470, y - 60], [x + 480, y + 60]], 130, 60, { t });
  return s;
}

// =====================================================================
// Cast
// =====================================================================
const HANS = { outfit: 'council', hair: 'short', hairColor: BM.beard, beard: 'full', hat: 'beret', hatCol: '#1e1a22', feather: '#f4efe2', lb: 'pouch' };
const HANS_NIGHT = { ...HANS, outfit: 'nightshirt', hat: 'nightcap', feather: null };

window.STORY = {
  title: 'The Beard Man',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HANS,
    night: HANS_NIGHT,
    ghost: { ...HANS, lb: 'pouch' },
    woman: { outfit: 'frock', hair: 'bob', hairColor: '#6b4022', hat: 'coif', robe: '#2f8f8a' },
    man: { outfit: 'jerkin', hair: 'short', hairColor: '#2a1d17', hat: 'beret', hatCol: '#5a3a22', robe: '#6b7a3e' },
    trav1: { outfit: 'jerkin', hair: 'shaggy', hairColor: '#3b2a1e', hat: 'felt', robe: '#5a6a7a' },
    trav2: { outfit: 'frock', hair: 'updo', hairColor: '#a8502a', hat: 'kerchief', robe: '#8a5a8a' },
    kid1: { outfit: 'jerkin', hair: 'curly', hairColor: '#c9a050', robe: '#b8402a' },
    kid2: { outfit: 'frock', hair: 'buns', hairColor: '#5a3a22', robe: '#3f6fb5' },
    barber: { outfit: 'jerkin', hair: 'bald', robe: '#3f6fb5', beard: 'samurai', props: ['scissors'] },
    cnc1: { outfit: 'council', hair: 'short', hairColor: '#8a8a8a', hat: 'beret', hatCol: '#2b2530', robe: '#2e4a6a' },
    cnc2: { outfit: 'council', hair: 'curly', hairColor: '#3b2a1e', hat: 'beret', hatCol: '#5a1a2a', robe: '#4a6a3a' },
    tourist: { outfit: 'tourist', hair: 'bob', hairColor: '#c9a050', robe: '#e8603a' },
    tourist2: { outfit: 'tourist', hair: 'short', hairColor: '#2a1d17', robe: '#2e8b57', hat: 'ballcap', capColor: '#d9392f' },
  },
  captions: { skip: ['The Beard Man'], red: ['you have to live one', 'so cooked', 'in a purse', "isn't there", 'four and a half feet', 'slaps people', 'on fire', 'The pouch', 'step right on it', 'never get up', 'killed its owner', 'cut off the beard', 'like a baby', 'Without you', 'Hans Steininger'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Beard Man-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE BEARD MAN', halo: true, bg: '#6e1a1a', char: { ...HANS, lb: 'hang', lbLen: 380, expr: 'smug' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout'], pattern: 'none', thin: .4, expr: 'sick' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'curly', expr: 'worried' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'shaggy', expr: 'dead', robe: '#4a3a2a' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'short', expr: 'grimace' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', hat: 'crown', expr: 'serene', skin: '#c08a5a' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Beard Man-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 420, y: 1130, s: 1.1, lb: 'hang', lbLen: 760, expr: 'smug', pose: 'hips',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE BEARD', 'MAN'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'You have a beard longer', bg: 'bm_square', music: 'mischief',
      cam: { s0: 1.05, s1: 1.1, x1: -40 },
      actors: [{ id: 'hero', x: 330, y: 1760, s: 1.45, lb: 'hang', lbLen: 280, expr: 'smug', pose: 'hips',
        keys: [{ at: 'longer', lbLen: 1100, dur: 1.1, ease: 'out' }, { at: 'whole body', expr: 'happy' }] }],
      sfx: [{ at: 'longer', name: 'whoosh_big', gain: -6 }, { at: 'body', name: 'pop', gain: -6 }],
    },
    { at: 'And you keep it rolled up', bg: 'bm_room',
      cam: { s0: 1.1, s1: 1.18, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1790, s: 1.55, lb: 'roll', lbRoll: 0, expr: 'neutral', pose: 'stand',
        keys: [{ at: 'rolled', lbRoll: 1, dur: .8 }, { at: 'purse', lb: 'pouch', expr: 'smug' }, { at: 'purse', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'rolled', name: 'whoosh', gain: -6 }, { at: 'purse', name: 'pop' }],
    },
    { at: 'Four hundred years later', bg: 'bm_museum', trans: 'whip',
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      back: (t) => glassCase(540, 1300, .95, { t }),
      front: (t) => PROPS.crowdBacks(t, { rows: 2, per: 5, y: 1640, phones: true, s: .95, seed: 8 }),
      overlays: [{ type: 'label', at: 'Four', text: 'TODAY', size: 120, y: 160 }],
    },
    { at: 'But the rest of you', bg: 'bm_museum', bgo: { dim: true }, music: 'dark',
      cam: { s0: 1.15, s1: 1.3, oy: 1050 },
      back: (t) => glassCase(540, 1300, .95, { t }),
      actors: [{ id: 'ghost', x: 830, y: 1560, s: 1.1, expr: 'sad', opacity: 0, look: -1,
        keys: [{ at: 'rest', opacity: .45, dur: .4 }, { at: "isn't there", opacity: 0, dur: .3 }] }],
      sfx: [{ at: "there", name: 'uhoh', gain: -5 }],
    },

    // ---------------- BRAUNAU ----------------
    { at: 'Braunau', bg: 'bm_square', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 200, y: 1720, s: 1.2, expr: 'happy', keys: [{ at: 0, x: 620, dur: 2.2, ease: 'linear' }] }],
      overlays: [{ type: 'location', title: 'BRAUNAU', sub: 'BAVARIA, 1567', y: 170 }],
    },
    { at: "You're Hans Steininger", bg: 'bm_square',
      cam: { s0: 1.25, s1: 1.32, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.55, expr: 'smug', pose: 'hips' }],
      overlays: [{ type: 'label', at: 'Town captain', text: 'TOWN CAPTAIN', size: 110, y: 170 }],
      sfx: [{ at: 'Town', name: 'ding', gain: -6 }],
    },
    { at: 'The most important man', bg: 'bm_square',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1450, s: .95, expr: 'happy', pose: 'armsUp' }],
      front: (t) => euroCrowd(t, { rows: 2, per: 5, y: 1660, bow: true, s: .95 }),
      sfx: [{ at: 'important', name: 'fanfare', gain: -8 }],
    },
    { at: 'And your beard is four', bg: 'sunvoid', trans: 'flash',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 250, y: 1640, s: 1.2, lb: 'hang', lbLen: 300, expr: 'smug', pose: 'hips',
        keys: [{ at: 'four', lbLen: 1060, dur: .9, ease: 'out' }] }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('long')) / .4); return q <= 0 ? '' : g(rect(0, 0, 820 * q, 44, '#f2c230', 'stroke="#8a6212" stroke-width="5"') + [...Array(Math.floor(17 * q))].map((_, i) => stroke(`M${i * 48 + 10},0 L${i * 48 + 10},${i % 2 ? 18 : 30}`, '#2a1a10', 4)).join(''), 'translate(150,1660)'); },
      overlays: [{ type: 'poster', at: 'four', lines: [['4½ FEET', 'w'], ['OF BEARD', 'r']], y: 140 }],
      sfx: [{ at: 'long', name: 'ding', gain: -4 }],
    },
    { at: 'Every morning', bg: 'bm_room',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1790, s: 1.5, lb: 'roll', lbRoll: 0, expr: 'neutral', pose: 'stand', hat: null,
        keys: [{ at: 'roll it up', lbRoll: 1, dur: 1.2 }, { at: 'carpet', expr: 'happy' }] }],
      overlays: [{ type: 'label', at: 'Every morning', text: 'EVERY MORNING', size: 100, y: 170 }],
      sfx: [{ at: 'roll', name: 'whoosh', gain: -6 }],
    },
    { at: 'And tuck it in', bg: 'bm_room',
      cam: { s0: 1.5, s1: 1.6, oy: 1250 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.6, lb: 'roll', lbRoll: 1, expr: 'smug', pose: 'stand',
        keys: [{ at: 'pouch', lb: 'pouch' }, { at: 'pouch', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'pouch', name: 'pop' }],
    },
    { at: 'Travelers come', bg: 'bm_square',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'hero', x: 540, y: 1760, s: 1.3, lb: 'hang', lbLen: 700, lbDir: -1, expr: 'smug', pose: 'hips' },
        { id: 'trav1', x: 1300, y: 1800, s: 1.2, expr: 'happy', keys: [{ at: 0, x: 900, dur: .8, ease: 'out' }, { at: 'stare', expr: 'shocked' }] },
        { id: 'trav2', x: -250, y: 1820, s: 1.15, expr: 'happy', flip: true, keys: [{ at: .2, x: 160, dur: .8, ease: 'out' }, { at: 'stare', expr: 'shocked' }] }],
      sfx: [{ at: 'stare', name: 'pop_hi', gain: -6 }],
    },
    { at: 'Kids dare each other', bg: 'bm_square',
      cam: { s0: 1.1, s1: 1.16, oy: 1250 },
      actors: [
        { id: 'hero', x: 760, y: 1820, s: 1.45, expr: 'neutral', pose: 'stand', look: -1 },
        { id: 'kid2', x: 130, y: 1830, s: .9, expr: 'happy', talk: true, keys: [{ at: 'touch', talk: false }] },
        { id: 'kid1', x: 330, y: 1840, s: .95, expr: 'worried', pose: 'stand', keys: [{ at: 'touch', pose: 'point', x: 450, dur: .4 }, { at: 'touch', expr: 'scared' }] }],
      overlays: [{ type: 'bubble', at: 'dare', until: 'touch it$+0.3', text: 'TOUCH IT!', x: 250, y: 1120 }],
      sfx: [{ at: 'touch', name: 'pop' }],
    },
    { at: 'At dinner', bg: 'bm_room',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: 1.4, expr: 'happy', pose: 'hold', lb: 'pts', lbPts: [[0, -300], [0, -230], [4, -170], [0, -120]], keys: [{ at: 'soup', expr: 'shocked' }] }],
      front: (t, lt, sh) => soupTable(540, 1420, t) + (t >= sh.R('soup') ? PROPS.splat(540, 1330, .8, '#c98a3e') : ''),
      sfx: [{ at: 'soup', name: 'squish' }],
    },
    { at: 'In the wind', bg: 'bm_square', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [
        { id: 'hero', x: 260, y: 1760, s: 1.3, lb: 'wind', lbLen: 560, expr: 'worried', pose: 'stand' },
        { id: 'man', x: 900, y: 1760, s: 1.3, flip: true, expr: 'neutral',
          keys: [{ at: 'slaps', rot: 18, dur: .15, ease: 'out' }, { at: 'slaps', expr: 'shocked' }, { at: 'slaps+0.2', rot: 0, dur: .3 }] }],
      particles: [{ kind: 'leaves', n: 18, seed: 3 }],
      shakes: [{ at: 'slaps', amp: 14, dur: .3 }],
      sfx: [{ at: 'wind', name: 'whoosh_big', gain: -6 }, { at: 'slaps', name: 'slash', gain: -2 }],
    },
    { at: 'Everyone says trim it', bg: 'bm_square',
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [
        { id: 'barber', x: 820, y: 1800, s: 1.35, flip: true, expr: 'happy', pose: 'wave', talk: true, keys: [{ at: 'trim it$', talk: false }] },
        { id: 'hero', x: 300, y: 1800, s: 1.4, lb: 'hang', lbLen: 420, lbDir: -1, expr: 'worried', pose: 'stand',
          keys: [{ at: 'never', expr: 'angry', pose: 'cover', hands: [[-90, -125], [40, -200]] }, { at: 'never', fx: 'shake', dur: .4 }] }],
      overlays: [{ type: 'bubble', at: 'trim', until: 'But you', text: 'TRIM IT!', x: 780, y: 900 }, { type: 'bubble', at: 'never', text: 'NEVER.', x: 300, y: 900 }],
      sfx: [{ at: 'trim', name: 'slash', gain: -8 }],
    },

    // ---------------- THE FIRE ----------------
    { at: 'Then one night', bg: 'bm_room', bgo: { night: true }, music: 'dark',
      cam: { s0: 1.05, s1: 1.12, oy: 1250 },
      back: () => bedSvg(460, 1560),
      actors: [{ id: 'night', x: 220, y: 1560, s: 1.1, pose: 'seated', expr: 'sleep', lb: null, rot: -8,
        keys: [{ at: 'smell', expr: 'worried' }, { at: 'smoke', expr: 'shocked' }] }],
      front: (t, lt, sh) => blanketSvg(460, 1560, true, t) + (t > sh.R('smell') ? smoke(700, 1100, .9, t, 4, 2) : ''),
      overlays: [{ type: 'label', at: 'September', text: 'SEPT. 1567', size: 110, y: 170 }],
      sfx: [{ at: 'smoke', name: 'uhoh', gain: -6 }],
    },
    { at: 'The town is on fire', bg: 'bm_square', bgo: { night: true, fire: true }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.1, oy: 900 },
      particles: [{ kind: 'embers', n: 50, seed: 5 }],
      sfx: [{ at: 'fire', name: 'boom', gain: -3 }],
    },
    { at: 'Bells ring', bg: 'bm_square', bgo: { night: true, fire: true },
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => '',
      front: (t, lt, sh) => t > sh.R('runs') - .2 ? runners(t, { n: 10, y0: 1380 }) : (t > sh.R('scream') - .1 ? runners(t, { n: 5, y0: 1380 }) : ''),
      particles: [{ kind: 'embers', n: 40, seed: 7 }],
      sfx: [{ at: 'Bells', name: 'gong', gain: -4 }, { at: 'ring', name: 'little_bell', gain: -4 }, { at: 'scream', name: 'uhoh', gain: -8 }, { at: 'runs', name: 'whoosh_fast' }],
    },
    { at: 'You jump out of bed', bg: 'bm_room', bgo: { night: true, fire: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'night', x: 540, y: 1780, s: 1.45, expr: 'shocked', pose: 'armsUp', lb: null,
        keys: [{ at: 'jump', fx: 'hop', dur: .45, amp: 160 }, { at: 'grab', outfit: 'council', pose: 'hold', expr: 'scared' }, { at: 'grab', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'jump', name: 'whoosh_fast' }, { at: 'coat', name: 'whoosh', gain: -6 }],
    },
    { at: 'But you forget one thing', bg: 'bm_room', bgo: { night: true, fire: true },
      cam: { s0: 1.35, s1: 1.5, oy: 1000 },
      actors: [{ id: 'night', outfit: 'council', x: 540, y: 1900, s: 1.5, expr: 'scared', pose: 'hold', lb: 'hang', lbLen: 330, look: -1 }],
    },
    { at: 'The pouch', bg: 'bm_room', bgo: { night: true, fire: true }, trans: 'flash', music: null,
      cam: { s0: 1.0, s1: 1.12, oy: 1400 },
      front: (t) => rect(140, 1500, 800, 34, '#8a5a2b', `stroke="${BM.beam}" stroke-width="6"`) + rect(180, 1534, 30, 400, '#6b4422') + rect(870, 1534, 30, 400, '#6b4422') + pouchSvg(540, 1420, 1.6, { empty: true }),
      sfx: [{ at: 'pouch', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'You sprint for the stairs', bg: 'bm_stairs', music: 'dark', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      actors: [{ id: 'night', outfit: 'council', x: -120, y: 1060, s: 1.0, expr: 'scared', pose: 'armsUp', lb: 'hang', lbLen: 320,
        keys: [{ at: 0, x: 170, dur: 1.0, ease: 'out' }, { at: 'unrolls', lbLen: 760, dur: .7, ease: 'out' }, { at: 'unrolls', expr: 'shocked' }] }],
      sfx: [{ at: 'sprint', name: 'whoosh_fast' }, { at: 'unrolls', name: 'whoosh', gain: -4 }],
    },
    { at: 'You step right on it', bg: 'bm_stairs', bgo: { dark: .2 },
      cam: { s0: 2.0, s1: 2.1, ox: 200, oy: 980, x0: 340, x1: 340 },
      front: (t, lt, sh) => { const q = Ease.in(clamp((t - sh.R('step') + .15) / .35));
        return beardRibbon([[-300, 1020], [-100, 1030], [100, 1035], [300, 1040], [520, 1048]], 110, 60, { t })
          + g(path('M-90,0 Q-100,-70 -40,-80 L70,-80 Q150,-60 160,0Z', '#2a1d17', 'stroke="#120a06" stroke-width="6"') + rect(-50, -400, 90, 330, '#d9ae7f', 'stroke="#a07850" stroke-width="6"') + path('M-110,-560 L130,-560 L150,-380 Q20,-350 -120,-380Z', '#7a1f2a', 'stroke="#4a1018" stroke-width="6"'), `translate(200,${lerp(820, 1045, q)})`); },
      shakes: [{ at: 'step', amp: 20, dur: .35 }],
      sfx: [{ at: 'step', name: 'thud' }],
    },
    { at: 'Your own beard yanks', bg: 'bm_stairs',
      cam: { s0: 1.2, s1: 1.3, oy: 1000 },
      actors: [{ id: 'night', outfit: 'council', x: 250, y: 1060, s: 1.0, expr: 'shocked', pose: 'armsUp', lb: 'pts', headRot: 0,
        lbPts: [[0, -300], [60, -200], [90, -60], [100, -4], [300, -4]],
        keys: [{ at: 'yanks', rot: 38, headRot: 20, dur: .3, ease: 'out' }, { at: 'yanks', expr: 'scared' }, { at: 'down', fx: 'shake', dur: .35 }] }],
      sfx: [{ at: 'yanks', name: 'whoosh_fast' }, { at: 'down', name: 'thud', gain: -4 }],
    },
    { at: 'You tumble down the stairs', bg: 'bm_stairs',
      cam: { s0: 1.0, s1: 1.04, oy: 1200 },
      actors: [{ id: 'night', outfit: 'council', x: 300, y: 1000, s: .85, expr: 'scared', pose: 'armsUp', lb: 'hang', lbLen: 300, rot: 40,
        keys: [{ at: 'tumble', x: 1250, y: 1700, dur: 1.1, ease: 'in' }, { at: 'tumble', fx: 'spin', dur: 1.1, turns: 2 }] }],
      sfx: [{ at: 'tumble', name: 'thud', gain: -6 }, { at: 'tumble+0.35', name: 'thud', gain: -6 }, { at: 'tumble+0.7', name: 'thud', gain: -4 }],
    },
    { at: 'And you never get up', bg: 'bm_stairs', bgo: { dark: .45 }, music: null,
      cam: { s0: 1.3, s1: 1.4, ox: 1000, oy: 1600, x0: -300, x1: -300 },
      front: (t) => beardRibbon([[1500, 1706], [1300, 1704], [1160, 1700], [1090, 1650], [1000, 1590], [920, 1520], [850, 1470]], 130, 60, { t: 0 }),
      sfx: [{ at: 'never', name: 'sad', gain: -4 }],
    },
    { at: 'The most famous beard', bg: 'sunvoid', bgo: { top: '#1a1024', bot: '#0a0610', sunCol: '#5a1a22' }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      front: (t) => beardRibbon([[300, 900], [520, 860], [620, 1000], [520, 1160], [640, 1320], [820, 1300]], 140, 60, { t }),
      overlays: [{ type: 'label', at: 'famous', text: '1 BEARD, 0 OWNERS', size: 96, y: 170 }],
      sfx: [{ at: 'killed', name: 'boom', gain: -6 }],
    },

    // ---------------- AFTERLIFE OF THE BEARD ----------------
    { at: 'So the town does something weird', bg: 'bm_square', music: 'mischief',
      cam: { s0: 1.1, s1: 1.16, oy: 1250 },
      actors: [
        { id: 'cnc1', x: 300, y: 1820, s: 1.4, expr: 'worried', look: 1, keys: [{ at: 'weird', expr: 'smug' }] },
        { id: 'cnc2', x: 780, y: 1820, s: 1.4, expr: 'worried', look: -1, flip: true, keys: [{ at: 'weird', expr: 'smug' }, { at: 'weird', fx: 'nod', dur: .5 }] }],
      sfx: [{ at: 'weird', name: 'pop_hi', gain: -6 }],
    },
    { at: 'They cut off the beard', bg: 'bm_room', capY: 1600,
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      front: (t, lt, sh) => { const q = clamp((t - sh.R('cut')) / .25), open = lerp(26, 2, q);
        return rect(-200, 1380, W + 400, 40, '#8a5a2b', `stroke="${BM.beam}" stroke-width="6"`) + rect(-200, 1420, W + 400, 600, '#6b4422')
          + beardRibbon([[-100, 1340], [200, 1330], [500, 1345], [800, 1330], [1100, 1345]], 140, 70, { t })
          + g(scissorsSvg(open, 2.2), `translate(${lerp(-100, 260, Ease.out(clamp((t - sh.t0) / .4)))},1330)`); },
      shakes: [{ at: 'cut', amp: 12, dur: .25 }],
      sfx: [{ at: 'cut', name: 'slash' }, { at: 'keep', name: 'ding', gain: -6 }],
    },
    { at: 'They put it in a glass case', bg: 'bm_room',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t) => rays(540, 900, '#fff3c4', 18, .14, t) + glassCase(540, 1500, 1.05, { t, velvet: '#2e4a6a' }),
      actors: [
        { id: 'cnc1', x: 170, y: 1860, s: 1.15, expr: 'serene', pose: 'pray' },
        { id: 'cnc2', x: 910, y: 1860, s: 1.15, expr: 'serene', pose: 'pray', flip: true }],
      particles: [{ kind: 'sparkles', n: 14, seed: 4 }],
      sfx: [{ at: 'glass', name: 'sparkle' }, { at: 'relic', name: 'gong', gain: -8 }],
    },
    { at: 'Your tombstone', bg: 'bm_church', trans: 'flash',
      cam: { s0: 1.0, s1: 1.14, oy: 900 },
      sfx: [{ at: 'baby', name: 'pop', gain: -6 }],
    },
    { at: 'And four hundred fifty years later', bg: 'bm_museum', bgo: { rope: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      back: (t) => glassCase(540, 1300, .95, { t }),
      overlays: [{ type: 'label', at: 'four hundred', text: '450 YEARS LATER', size: 100, y: 160, until: 'Right there' }, { type: 'location', at: 'Right there', title: 'BRAUNAU', sub: 'TODAY', y: 170 }],
    },
    { at: 'People take selfies', bg: 'bm_museum',
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      back: (t) => glassCase(680, 1300, .95, { t }),
      actors: [
        { id: 'tourist', x: 290, y: 1800, s: 1.3, expr: 'happy', pose: 'wave', props: ['phone'], hands: [[-90, -125], [140, -360]] },
        { id: 'ghost', x: 960, y: 1700, s: 1.05, expr: 'sad', opacity: 0, look: -1, keys: [{ at: 'Without', opacity: .4, dur: .3 }] }],
      overlays: [{ type: 'flash', at: 'selfies', dur: .2, color: '#fff' }],
      sfx: [{ at: 'selfies', name: 'pop_hi', gain: -2 }, { at: 'Without', name: 'sad', gain: -8 }],
    },
    { at: 'This is based on a true story', bg: 'bm_museum', bgo: { dim: true },
      cam: { s0: 1.0, s1: 1.25, oy: 1150 },
      back: (t) => glassCase(540, 1300, .6, { t }),
    },
    { at: 'Just look up', bg: 'bm_museum', bgo: { dim: true },
      cam: { s0: 1.3, s1: 1.45, oy: 1000 },
      back: (t, lt, sh) => glassCase(540, 1500, 1.15, { t, flick: (t - sh.R('Steininger$+0.35')) / .5 }),
      overlays: [{ type: 'search', at: 'Just look', text: 'HANS STEININGER', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Steininger$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
