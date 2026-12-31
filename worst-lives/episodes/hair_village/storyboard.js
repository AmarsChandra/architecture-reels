// THE VILLAGE FAVORITE — storyboard (Kondh "Meriah" sacrifice, hills of Odisha, eastern India, 1830s).
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).

// =====================================================================
// Episode art (Step 3b): eastern-Indian hill village, Kondh clothes, props
// =====================================================================
const SK = '#b9804e', SK2 = '#a8703f', SK3 = '#c9925c';   // skin woods
const TURMERIC = '#f0b72a';
const MARIGOLD = ['#f39a1e', '#f6c234', '#e86a1c'];

function marigold(x, y, r, col) {
  let s = circ(0, 0, r, col, `stroke="${shade(col, -.35)}" stroke-width="3"`);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; s += circ(Math.cos(a) * r * .55, Math.sin(a) * r * .55, r * .32, shade(col, .12)); }
  return g(s + circ(0, 0, r * .3, shade(col, -.2)), `translate(${x},${y})`);
}

// ---- long hair that can grow (hairLen in head radii; default 2.6) ----
const _hairBack = hairBack;
hairBack = (o, r) => {
  if (o.hair === 'long' && o.hairLen !== undefined) {
    const c = o.hairColor || '#1f1a1c', L = o.hairLen;
    return path(`M${-r * 1.02},${-r * .2} Q${-r * 1.14},${r * L * .55} ${-r * .98},${r * L} Q0,${r * (L + .12)} ${r * .98},${r * L} Q${r * 1.14},${r * L * .55} ${r * 1.02},${-r * .2} Z`, c, `stroke="${shade(c, -.4)}" stroke-width="4"`);
  }
  if (o.hair === 'bunflowers') return circ(0, -r * 1.02, r * .42, o.hairColor || '#1f1a1c');
  return _hairBack(o, r);
};
const _hairFront = hairFront;
hairFront = (o, r) => {
  if (o.hair === 'bunflowers') {
    const c = o.hairColor || '#1f1a1c';
    return path(`M${-r * 1.02},${r * .05} A${r * 1.02},${r * 1.02} 0 0 1 ${r * 1.02},${r * .05} Q${r * .6},${-r * .5} 0,${-r * .52} Q${-r * .6},${-r * .5} ${-r * 1.02},${r * .05} Z`, c)
      + marigold(-r * .42, -r * 1.12, r * .17, MARIGOLD[0]) + marigold(r * .02, -r * 1.36, r * .17, MARIGOLD[1]) + marigold(r * .44, -r * 1.12, r * .17, MARIGOLD[2]);
  }
  return _hairFront(o, r);
};

// ---- hats / face extras: pagri (head cloth), flower crown, officer's cap, tears, nose ring ----
const _hat = hat;
hat = (o, r) => {
  let s = '';
  if (o.nosering) s += circ(r * .16, r * .3, r * .1, 'none', 'stroke="#e8b430" stroke-width="5"');
  if (o.tears) {
    const t = o.t || 0;
    for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) {
      const q = ((t * 1.3 + i * .5 + (sx > 0 ? .25 : 0)) % 1);
      s += path('M0,-12 Q9,2 0,10 Q-9,2 0,-12Z', '#8fd3ff', `stroke="#4a9bd0" stroke-width="2.5" transform="translate(${sx * r * .38},${r * .2 + q * r * .9}) scale(${1.3 - q * .4})" opacity="${1 - q * .6}"`);
    }
    s += stroke(`M${-r * .38},${r * .12} L${-r * .38},${r * .6} M${r * .38},${r * .12} L${r * .38},${r * .6}`, '#8fd3ff', 7, 'opacity=".6"');
  }
  switch (o.hat) {
    case 'pagri': {
      const c = o.hatColor || '#f2ece0', d = shade(c, -.25);
      s += path(`M${-r * 1.04},${-r * .18} Q${-r * 1.2},${-r * 1.25} 0,${-r * 1.3} Q${r * 1.2},${-r * 1.25} ${r * 1.04},${-r * .18} Q0,${-r * .5} ${-r * 1.04},${-r * .18}Z`, c, `stroke="${d}" stroke-width="5"`);
      s += stroke(`M${-r * .95},${-r * .45} Q0,${-r * 1.0} ${r * .95},${-r * .7}`, d, 4) + stroke(`M${-r * .9},${-r * .8} Q0,${-r * 1.25} ${r * .8},${-r * .98}`, d, 4);
      return s;
    }
    case 'flowercrown': {
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * .133); s += marigold(Math.cos(a) * r * .98, Math.sin(a) * r * .98 + r * .08, r * .2, MARIGOLD[i % 3]); }
      return s;
    }
    case 'officer': {
      s += path(`M${-r * .78},${-r * .55} L${-r * .7},${-r * 1.4} L${r * .7},${-r * 1.4} L${r * .78},${-r * .55}Z`, '#1d2233', 'stroke="#0d0f18" stroke-width="5"');
      s += rect(-r * .82, -r * .7, r * 1.64, r * .16, '#e8b430') + path(`M${-r * .95},${-r * .55} Q0,${-r * .3} ${r * .95},${-r * .55} L${r * .95},${-r * .45} Q0,${-r * .2} ${-r * .95},${-r * .45}Z`, '#0d0f18');
      s += circ(0, -r * 1.05, r * .12, '#e8b430');
      return s;
    }
  }
  return s + _hat(o, r);
};

// ---- outfits: dhoti (bare chest + white wrap with red border), sari drape, garland ----
OUTFITS.dhoti = { robe: SK, belt: '#c9302c', collar: SK };
OUTFITS.sari = { robe: '#d6334a', robe2: '#f2c230', belt: '#f2c230' };
const _body = body;
body = o => {
  let s = _body(o);
  const out = o.outfit;
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, hw = 98 * thinK, top = -300, bot = -14;
  const skin = o.skin || SKIN;
  if (out === 'dhoti') {
    const yA = top + 150, k = (yA - top) / (bot - top), wA = sw + (hw - sw) * k;
    const cloth = o.cloth || '#f4efe2';
    s += path(`M${-wA - 4},${yA} L${wA + 4},${yA} L${hw + 6},${bot + 6} L${-hw - 6},${bot + 6}Z`, cloth, `stroke="${shade(cloth, -.25)}" stroke-width="5"`);
    s += rect(-hw - 6, bot - 18, 2 * hw + 12, 16, o.border || '#c9302c');
    s += stroke(`M-10,${yA + 10} L-24,${bot}`, shade(cloth, -.18), 5);
    s += rect(-wA - 6, yA - 6, 2 * wA + 12, 22, o.border || '#c9302c', 'rx="6"');
    if (o.shawl) s += path(`M${-sw},${top + 10} Q${-sw + 30},${top - 4} ${-sw + 50},${top} L${sw - 10},${yA - 6} L${sw - 50},${yA - 6}Z`, o.shawl, `stroke="${shade(o.shawl, -.3)}" stroke-width="4"`);
    // redraw arms over the cloth
    const hands = handPositions(o);
    s += arm([-sw + 8, top + 34], hands[0], skin, skin) + arm([sw - 8, top + 34], hands[1], skin, skin);
  }
  if (out === 'sari') {
    s += path(`M${-sw + 6},${top + 6} Q${-sw + 40},${top - 6} ${-sw + 60},${top} L${hw - 6},${bot - 40} L${hw - 60},${bot}Z`, o.robe2 || '#f2c230', 'opacity=".95"');
    s += rect(-hw, bot - 22, 2 * hw, 16, o.robe2 || '#f2c230');
    const hands = handPositions(o);
    s += arm([-sw + 8, top + 34], hands[0], skin, skin) + arm([sw - 8, top + 34], hands[1], skin, skin);
  }
  if (o.garland) for (let i = 0; i <= 10; i++) { const k = i / 10, x = lerp(-58, 58, k), y = -292 + Math.sin(k * Math.PI) * 150; s += marigold(x, y, 16, MARIGOLD[i % 3]); }
  if (o.ropes) s += stroke(`M${-sw - 30},-230 L${sw + 30},-200 M${-sw - 30},-150 L${sw + 30},-120 M${-hw - 20},-70 L${hw + 20},-50`, '#c9a35a', 12) + stroke(`M${-sw - 30},-230 L${sw + 30},-200 M${-sw - 30},-150 L${sw + 30},-120 M${-hw - 20},-70 L${hw + 20},-50`, '#8a6a35', 3, 'stroke-dasharray="10 10"');
  return s;
};

// ---- hand props ----
const _propsSvg = propsSvg;
propsSvg = (o, front) => {
  let s = _propsSvg(o, front);
  if (!front) return s;
  const P = o.props || [], H0 = o.pose === 'seated' ? -112 : -180, hd = handPositions(o)[1];
  const leaf = (w) => ell(0, 0, w, w * .28, '#4f9a3e', 'stroke="#2e6b26" stroke-width="4"');
  if (P.includes('rice')) s += g(leaf(90) + ell(0, -16, 56, 30, '#fbf7ea', 'stroke="#d8d0bc" stroke-width="3"') + circ(-14, -30, 5, '#e8d8a8') + circ(12, -24, 5, '#e8d8a8'), `translate(0,${H0 + 4})`);
  if (P.includes('empty')) s += g(path('M-60,-10 Q0,60 60,-10Z', '#a8643a', 'stroke="#6e3a1c" stroke-width="5"') + ell(0, -10, 60, 14, '#5e3218'), `translate(0,${H0 + 10})`);
  if (P.includes('paste')) s += g(path('M-60,-10 Q0,60 60,-10Z', '#a8643a', 'stroke="#6e3a1c" stroke-width="5"') + ell(0, -10, 60, 14, TURMERIC, 'stroke="#b8841a" stroke-width="3"'), `translate(0,${H0 + 10})`);
  if (P.includes('bundle')) s += g(path('M-46,10 Q-56,-40 0,-56 Q56,-40 46,10 Q0,28 -46,10Z', '#4f9a3e', 'stroke="#2e6b26" stroke-width="5"') + stroke('M-40,-20 Q0,-6 40,-20', '#c9a35a', 6) + stroke('M0,-56 L0,-74', '#2e6b26', 6), `translate(0,${H0 + 6})`);
  if (P.includes('coins')) s += g(circ(0, 0, 16, '#f2c230', 'stroke="#b88a12" stroke-width="4"') + circ(14, -12, 16, '#f2c230', 'stroke="#b88a12" stroke-width="4"'), `translate(${hd[0]},${hd[1] - 20})`);
  if (P.includes('yellowhand')) s += circ(hd[0], hd[1], 22, TURMERIC, 'stroke="#b8841a" stroke-width="3"');
  return s;
};

// ---- scenery helpers ----
function hillBand(y, col, amp, seed, n = 5) {
  const R = rng(seed); let d = `M-200,${y}`;
  for (let i = 0; i <= n; i++) { const x = -200 + (i + .5) * (W + 400) / (n + 1), x2 = -200 + (i + 1) * (W + 400) / (n + 1); d += ` Q${x},${y - amp * (.6 + R() * .7)} ${x2},${y}`; }
  return path(d + ` L${W + 200},${H + 200} L-200,${H + 200}Z`, col);
}
function salTree(x, y, s = 1, col = '#3f8a4a', o = {}) {
  let t = path('M-22,0 L-14,-260 L14,-260 L22,0Z', o.trunk || '#6e4a2e', `stroke="${shade(o.trunk || '#6e4a2e', -.3)}" stroke-width="4"`);
  if (o.dead) {
    t += stroke('M0,-200 L-70,-300 M-40,-255 L-60,-330 M0,-240 L60,-340 M40,-290 L90,-320', o.trunk || '#6e4a2e', 12);
    return g(t, `translate(${x},${y}) scale(${s})`);
  }
  for (const [cx, cy, r] of [[-70, -270, 80], [70, -280, 85], [0, -340, 100], [-30, -250, 70], [40, -230, 65]]) t += circ(cx, cy, r, col, `stroke="${shade(col, -.3)}" stroke-width="5"`);
  t += circ(-20, -360, 34, shade(col, .15), 'opacity=".7"');
  return g(t, `translate(${x},${y}) scale(${s})`);
}
function hut(x, y, s = 1, o = {}) {
  const wall = o.wall || '#c98a5a', roof = o.roof || '#d9b25e';
  let h = rect(-150, -170, 300, 170, wall, `stroke="${shade(wall, -.3)}" stroke-width="6"`);
  h += rect(-150, -40, 300, 40, shade(wall, -.15));
  for (let i = 0; i < 6; i++) h += path(`M${-120 + i * 48},-120 l14,-18 l14,18 l-14,18Z`, '#fbf3e0', 'opacity=".9"');
  h += rect(-34, -120, 68, 120, '#3a2416', 'rx="30"');
  h += path(`M-200,-150 L0,-330 L200,-150 Q0,-120 -200,-150Z`, roof, `stroke="${shade(roof, -.35)}" stroke-width="6"`);
  for (let i = -3; i <= 3; i++) h += stroke(`M${i * 20},-320 L${i * 56},-150`, shade(roof, -.2), 4, 'opacity=".7"');
  if (o.night) h += rect(-34, -120, 68, 120, '#ffb347', 'rx="30" opacity=".6"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function fire(x, y, s, t) {
  let f = stroke('M-80,10 L80,-10 M-80,-10 L80,10', '#4a2a14', 18);
  for (let i = 0; i < 3; i++) { const k = 1 + .18 * Math.sin(t * 13 + i * 2 + x); f += path(`M${i * 50 - 80},0 Q${i * 50 - 80},${-90 * k} ${i * 50 - 50},${-150 * k} Q${i * 50 - 20},${-90 * k} ${i * 50 - 20},0Z`, ['#e8452f', '#ff9a2e', '#e8452f'][i]); }
  f += path(`M-35,0 Q-35,-60 0,${-95 - 10 * Math.sin(t * 9)} Q35,-60 35,0Z`, '#ffe08a') + circ(0, -60, 230, '#ffb347', 'opacity=".13"');
  return g(f, `translate(${x},${y}) scale(${s})`);
}
function rainFx(t, n = 70, op = .55) {
  const R = rng(17); let s = '';
  for (let i = 0; i < n; i++) { const x0 = R() * (W + 300) - 100, sp = .8 + R() * .6, y = ((R() * H + t * 1900 * sp) % (H + 200)) - 100; s += stroke(`M${x0 - y * .12},${y} l-12,60`, '#cfe6ff', 4, `opacity="${op}"`); }
  return s;
}
function diamondBand(y, col = '#fbf3e0', n = 9) {
  let s = '';
  for (let i = 0; i < n; i++) { const x = (i + .5) * W / n; s += path(`M${x},${y - 34} L${x + 30},${y} L${x},${y + 34} L${x - 30},${y}Z`, 'none', `stroke="${col}" stroke-width="6"`) + circ(x, y, 7, col); }
  return s + stroke(`M-200,${y - 52} L${W + 200},${y - 52} M-200,${y + 52} L${W + 200},${y + 52}`, col, 5);
}

// ---- scene props ----
PROPS.post = (x, y, s = 1) => g(rect(-34, -760, 68, 760, '#7a4a2a', 'stroke="#4a2a14" stroke-width="6"') + rect(-48, -800, 96, 50, '#8a5a32', 'rx="8" stroke="#4a2a14" stroke-width="6"') + path('M-30,-820 L0,-880 L30,-820Z', '#8a5a32', 'stroke="#4a2a14" stroke-width="5"') + stroke('M-20,-700 L-14,-40 M14,-640 L18,-100', '#5e3418', 4, 'opacity=".6"') + marigold(0, -770, 20, MARIGOLD[0]) + marigold(-30, -760, 16, MARIGOLD[1]) + marigold(30, -760, 16, MARIGOLD[2]), `translate(${x},${y}) scale(${s})`);
PROPS.hairPile = (x, y, s = 1) => {
  let h = ell(0, 0, 210, 34, '#000', 'opacity=".2"');
  for (let i = 0; i < 14; i++) { const a = -200 + i * 30; h += stroke(`M${a},${-6 + (i % 3) * 6} Q${a + 60},${-40 + (i % 4) * 10} ${a + 140},${-4 + (i % 2) * 8}`, i % 2 ? '#1f1a1c' : '#2e2628', 14); }
  return g(h, `translate(${x},${y}) scale(${s})`);
};
PROPS.buffalo = (x, y, s = 1, t = 0) => {
  const c = '#4a4650', d = '#2c2a31';
  let b = ell(0, -230, 250, 130, c, `stroke="${d}" stroke-width="7"`);
  for (const lx of [-170, -90, 90, 170]) b += rect(lx - 24, -150, 48, 150, c, `stroke="${d}" stroke-width="6" rx="10"`) + rect(lx - 26, -20, 52, 20, d, 'rx="6"');
  b += stroke('M-240,-250 Q-300,-200 -290,-120', c, 16);
  const hx = 230, hy = -290 + Math.sin(t * 2) * 4;
  b += g(ell(0, 0, 90, 80, c, `stroke="${d}" stroke-width="7"`) + ell(40, 36, 52, 38, '#6a6470', `stroke="${d}" stroke-width="5"`) + circ(26, 40, 7, d) + circ(56, 40, 7, d)
    + path('M-50,-50 Q-200,-90 -150,-210 Q-150,-120 -30,-74Z', '#e8e0cc', 'stroke="#8a826e" stroke-width="5"') + path('M40,-60 Q190,-110 150,-220 Q140,-130 20,-84Z', '#e8e0cc', 'stroke="#8a826e" stroke-width="5"')
    + circ(-10, -10, 14, '#fff', `stroke="${d}" stroke-width="4"`) + circ(-6, -8, 7, '#1d1a1f') + circ(44, -14, 14, '#fff', `stroke="${d}" stroke-width="4"`) + circ(48, -12, 7, '#1d1a1f'), `translate(${hx},${hy})`);
  for (let i = 0; i <= 8; i++) { const k = i / 8; b += marigold(hx - 70 + k * 120, hy + 60 + Math.sin(k * Math.PI) * 70, 18, MARIGOLD[i % 3]); }
  b += circ(hx, hy - 60, 14, '#c9302c');
  return g(b, `translate(${x},${y}) scale(${s})`);
};
// village crowd seen from behind (topknots / flower buns / head cloths), optional bow / dance / reach
PROPS.villageCrowd = (t, o = {}) => {
  const R = rng(o.seed || 5); let s = '';
  const rows = o.rows || 2, per = o.per || 5, y0 = o.y ?? 1650;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const x = 60 + (i + (r % 2) * .5) * (W - 120) / (per - 1 + .5) + (R() - .5) * 30;
    const y = y0 + r * 150 + (R() - .5) * 20;
    const sc = (o.s ?? 1) * (1 + r * .18);
    const bow = o.bow ? clamp((t - (o.bowT ?? -99)) / .5) * 60 + Math.sin(t * 2 + i) * 4 : 0;
    const dance = o.dance ? Math.abs(Math.sin(t * 5 + i * 1.3)) * 30 : 0;
    const col = ['#f4efe2', '#d6334a', '#2fa58f', '#e8763a', '#7e4fb0', '#f2c230'][Math.floor(R() * 6)];
    const kind = Math.floor(R() * 3);
    let p = path('M-120,140 Q-120,10 0,0 Q120,10 120,140Z', col, `stroke="${shade(col, -.25)}" stroke-width="4"`);
    if (col === '#f4efe2') p += path('M-120,140 Q-120,10 0,0 L-40,140Z', '#c9302c', 'opacity=".9"');
    const hy = -70 + bow - dance;
    if (o.dance || o.reach) { const up = o.reach ? 40 + Math.sin(t * 7 + i) * 25 : dance; p += stroke(`M-100,40 L-150,${-90 - up}`, SK, 32) + stroke(`M100,40 L150,${-90 - up}`, SK, 32) + circ(-150, -90 - up, 20, SK2) + circ(150, -90 - up, 20, SK2); }
    p += circ(0, hy, 78, '#1f1a1c');
    if (kind === 0) p += ell(0, hy - 70, 24, 26, '#1f1a1c') + rect(-20, hy - 56, 40, 9, '#c9302c', 'rx="3"');
    else if (kind === 1) p += circ(0, hy - 62, 34, '#1f1a1c') + marigold(-30, hy - 80, 16, MARIGOLD[0]) + marigold(26, hy - 86, 16, MARIGOLD[1]);
    else p += path(`M-82,${hy - 10} Q-90,${hy - 100} 0,${hy - 104} Q90,${hy - 100} 82,${hy - 10} Q0,${hy - 40} -82,${hy - 10}Z`, '#f2ece0', 'stroke="#c9c0ac" stroke-width="5"');
    s += g(p, `translate(${x},${y + dance * .3}) scale(${sc})`);
  }
  return s;
};

// ---- backgrounds ----
BG.hills = (t, o = {}) => {
  const mode = o.drought ? 'dry' : o.night ? 'night' : 'day';
  const P = {
    day: { sky: [[0, '#8fc6e4'], [.55, '#f4ddb0'], [1, '#f6e6c4']], sun: '#fff2b8', h1: '#93b79a', h2: '#6a9e64', tree: '#3f8a4a', gr: '#c98f55', gr2: '#d6a068' },
    dry: { sky: [[0, '#e9a04a'], [.6, '#f5cf86'], [1, '#f8e2a8']], sun: '#fff4c8', h1: '#c9a06a', h2: '#b0844e', tree: '#8a7a3e', gr: '#d4a25e', gr2: '#ddb06e' },
    night: { sky: [[0, '#141a3e'], [.6, '#2a2f62'], [1, '#4a3a6a']], sun: null, h1: '#2c3a62', h2: '#24324f', tree: '#1f3a3a', gr: '#5a4038', gr2: '#674a40' },
  }[mode];
  let s = sky(P.sky);
  if (P.sun) s += sun(o.sunX ?? 800, 360, 150, P.sun, { rays: true, t, rayOp: .07 });
  else { s += moon(820, 300, 90); const R = rng(2); for (let i = 0; i < 45; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  if (mode === 'day') s += cloud(250, 300, .9, '#fff6ea') + cloud(860, 560, .6, '#fff6ea');
  s += hillBand(860, P.h1, 220, 3) + hillBand(960, P.h2, 150, 8, 4);
  for (let i = 0; i < 9; i++) s += salTree(-40 + i * 145, 1010 + (i % 2) * 12, .55 + (i % 3) * .06, P.tree, { dead: o.drought && i % 3 === 0 });
  s += ground(1000, P.gr, P.gr2);
  if (o.huts !== false) s += hut(150, 1180, .9, { night: mode === 'night' }) + hut(950, 1150, .75, { night: mode === 'night' });
  if (o.drought) { const R = rng(4); for (let i = 0; i < 14; i++) { const x = R() * W, y = 1250 + R() * 600; s += stroke(`M${x},${y} l${30 + R() * 30},${10 - R() * 20} l${20 + R() * 20},${R() * 30} M${x + 30},${y + 5} l${-10},${30}`, '#a87a3e', 4); } }
  if (o.path) s += path('M440,1010 L640,1010 L980,1920 L100,1920Z', shade(P.gr, .12), 'opacity=".8"');
  if (mode === 'night' && o.fires !== false) s += fire(130, 1300, .9, t) + fire(950, 1300, .9, t) + particles(t, 'embers', 30, 8);
  if (o.rain) s += rainFx(t);
  return s;
};
BG.hut_inside = (t, o = {}) => {
  const wall = o.night ? '#7a3e26' : '#b8643a';
  let s = rect(-200, -200, W + 400, H + 400, wall);
  s += diamondBand(330, '#fbf3e0', 8);
  s += rect(-200, 1000, W + 400, 300, shade(wall, -.15));
  for (let i = 0; i < 7; i++) s += circ(80 + i * 155, 1120, 14, '#fbf3e0', 'opacity=".8"');
  s += rect(700, 520, 220, 260, o.night ? '#1a1a3a' : '#9fd0e8', 'stroke="#5e3218" stroke-width="14"') + stroke('M773,520 L773,780 M846,520 L846,780', '#5e3218', 10);
  if (o.dawn) s += path('M700,780 L920,780 L1100,1500 L520,1500Z', '#ffe9a8', 'opacity=".25"');
  s += ground(1300, '#8a4a2a') + stroke('M-200,1300 L1280,1300', '#5e3218', 10);
  // oil lamp
  s += g(path('M-36,0 Q0,30 36,0 L28,-14 L-28,-14Z', '#a8643a') + ell(0, -26, 9, 18 * (1 + .1 * Math.sin(t * 15)), '#ffb347') + circ(0, -26, 90, '#ffcc66', 'opacity=".15"'), 'translate(180,990)');
  if (o.night) s += rect(-200, -200, W + 400, H + 400, '#160a20', 'opacity=".3"');
  return s;
};
BG.grove = (t, o = {}) => {
  let s = sky(o.night ? [[0, '#0f1a1e'], [1, '#22302a']] : [[0, '#9ed08a'], [1, '#e6efc0']]);
  for (let i = 0; i < 4; i++) s += path(`M${180 + i * 230},-100 L${260 + i * 230},-100 L${420 + i * 230},1500 L${300 + i * 230},1500Z`, '#fffbe0', `opacity="${o.night ? .03 : .12}"`);
  const tr = o.night ? '#2a1e1a' : '#5e3e26';
  for (const [x, w] of [[30, 110], [260, 80], [800, 90], [1040, 120], [520, 60]]) s += rect(x - w / 2, -200, w, 1500, tr, `stroke="${shade(tr, -.3)}" stroke-width="6"`) + stroke(`M${x - w * .2},0 L${x - w * .15},1290`, shade(tr, -.2), 5, 'opacity=".6"');
  for (let i = 0; i < 8; i++) s += circ(-60 + i * 170, 60 + (i % 2) * 70, 170, o.night ? '#16302a' : '#3f8a4a', `stroke="${o.night ? '#0d1e1a' : '#2d6a37'}" stroke-width="6"`);
  s += ground(1280, o.night ? '#2e2620' : '#7a5a34', o.night ? '#3a2e24' : '#8a6a3e');
  const R = rng(6); for (let i = 0; i < 22; i++) s += ell(R() * W, 1320 + R() * 600, 16, 8, o.night ? '#3e3226' : '#b8843e', `transform="rotate(${R() * 180} 0 0)" opacity=".7"`);
  if (o.post) s += PROPS.post(o.postX ?? 540, o.postY ?? 1700, o.postS ?? 1);
  if (o.night) s += particles(t, 'embers', 26, 4);
  return s;
};
BG.fields = (t, o = {}) => {
  let s = sky(o.rain ? [[0, '#5c6a86'], [1, '#a8b6c4']] : o.dawn ? [[0, '#f0a46a'], [1, '#f8dcb0']] : [[0, '#8fc6e4'], [1, '#f4e4bc']]);
  if (o.rain) s += cloud(250, 280, 1.4, '#7a86a0') + cloud(820, 360, 1.2, '#6e7a94');
  else s += sun(540, 620, 160, o.dawn ? '#fff0c0' : '#fff6c8', { rays: true, t, rayOp: .08 });
  s += hillBand(880, o.rain ? '#5e7a72' : '#93b79a', 200, 5);
  const green = o.dry ? ['#c9a46a', '#d6b47a'] : ['#6ab04f', '#86c45e'];
  for (let i = 0; i < 6; i++) { const y = 960 + i * i * 34 + i * 60; s += path(`M-200,${y} Q540,${y - 50} ${W + 200},${y} L${W + 200},${H + 200} L-200,${H + 200}Z`, green[i % 2], `stroke="${o.dry ? '#a8844e' : '#4f8a3a'}" stroke-width="7"`); }
  if (o.sprouts) { const k = o.sprouts; const R = rng(9); for (let i = 0; i < 24; i++) { const x = R() * W, y = 1300 + R() * 560, h = 40 * k * (1 + R()); s += stroke(`M${x},${y} q-6,${-h * .5} -14,${-h} M${x},${y} q6,${-h * .5} 14,${-h}`, '#2e7a2a', 6); } }
  if (o.rain) s += rainFx(t, 80, .6);
  return s;
};

// ---- cast ----
const HERO_KID = { outfit: 'dhoti', skin: SK3, robe: SK3, hair: 'long', hairLen: 1.0, pattern: 'none' };
const HERO = { outfit: 'dhoti', skin: SK3, robe: SK3, hair: 'long', hairLen: 2.6, pattern: 'none' };
const HERO_GOLD = { ...HERO, skin: TURMERIC, robe: TURMERIC, garland: true, hat: 'flowercrown', hairLen: 0, hair: 'short' };
const HERO_GOLD_LONG = { ...HERO, skin: TURMERIC, robe: TURMERIC, garland: true, hairLen: 2.8 };

window.STORY = {
  title: 'The Village Favorite',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    kid: HERO_KID,
    dad: { outfit: 'dhoti', skin: SK2, robe: SK2, hair: 'topknot', beard: 'full', hairColor: '#1f1a1c', thin: .3 },
    stranger: { outfit: 'dhoti', skin: SK2, robe: SK2, hair: 'short', hat: 'pagri', hatColor: '#6e4a8a', beard: 'samurai', shawl: '#3a3a5a', cloth: '#d8ccb0' },
    elder: { outfit: 'dhoti', skin: SK2, robe: SK2, hair: 'short', hat: 'pagri', hatColor: '#f2ece0', beard: 'monk', shawl: '#f2ece0', browColor: '#f4f1ea' },
    mom: { outfit: 'sari', skin: SK, robe: '#d6334a', robe2: '#f2c230', hair: 'bunflowers', nosering: true },
    mom2: { outfit: 'sari', skin: SK2, robe: '#2fa58f', robe2: '#f2c230', hair: 'bunflowers', nosering: true },
    man: { outfit: 'dhoti', skin: SK, robe: SK, hair: 'topknot', beard: 'samurai', shawl: '#2f6fb5' },
    man2: { outfit: 'dhoti', skin: SK2, robe: SK2, hair: 'topknot', shawl: '#c9302c' },
    wife: { outfit: 'sari', skin: SK3, robe: '#e8763a', robe2: '#c9302c', hair: 'long', hairLen: 2.7, nosering: true },
    child1: { outfit: 'dhoti', skin: SK3, robe: SK3, hair: 'long', hairLen: 1.8 },
    child2: { outfit: 'sari', skin: SK3, robe: '#7e4fb0', robe2: '#f2c230', hair: 'long', hairLen: 2.0 },
    officer: { outfit: 'suit', robe: '#b8302b', collar: '#f4f1ea', hair: 'short', hairColor: '#7a4a2a', hat: 'officer', skin: '#e8c4a0', beard: 'full' },
  },
  captions: {
    skip: ['The Village Favorite'],
    red: ['you have to live one', 'so cooked', 'tell you why', 'sells you', 'little god', 'cut your hair', 'on the floor', 'Ten days left', 'turmeric', 'to a post', 'your tears', 'not our fault', 'piece of you', 'buffalo', 'Meriah sacrifice'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Village Favorite-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE VILLAGE FAVORITE', halo: true, bg: '#6e1a1a', char: { ...HERO_GOLD_LONG, expr: 'worried' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'toga', robe: '#f1ece1', robe2: '#c9302c', hair: 'long', skin: '#c68f5e', expr: 'worried' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
      { label: 'THE SNOW EATER', char: { outfit: 'rags', hair: 'short', expr: 'sick', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Village Favorite-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', ...HERO_GOLD_LONG, x: 540, y: 1150, s: 1.15, expr: 'worried',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE VILLAGE', 'FAVORITE'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'A whole village is fighting', bg: 'hills', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [{ id: 'hero', ...HERO_GOLD_LONG, x: 540, y: 1560, s: 1.2, expr: 'scared', keys: [{ at: 'touch', fx: 'shiver', dur: .6 }] }],
      front: (t) => PROPS.villageCrowd(t, { rows: 2, per: 5, y: 1700, reach: true, s: .95, seed: 3 }),
      sfx: [{ at: 'fighting', name: 'whoosh_fast', gain: -4 }],
    },
    { at: 'They scrape the paint', bg: 'hills',
      cam: { s0: 1.25, s1: 1.32, oy: 900 },
      actors: [
        { id: 'hero', ...HERO_GOLD_LONG, x: 540, y: 1800, s: 1.5, expr: 'grimace', z: 1 },
        { id: 'mom', x: 120, y: 1900, s: 1.5, expr: 'happy', pose: 'point', z: 2, hands: [[-90, -125], [150, -380]],
          keys: [{ at: 'paint', props: ['yellowhand'] }, { at: 'paint', hands: [[-90, -125], [210, -330]], dur: .3 }] },
        { id: 'mom2', x: 960, y: 1900, s: 1.5, expr: 'happy', pose: 'point', flip: true, z: 2, hands: [[-90, -125], [140, -360]], props: ['yellowhand'] }],
      sfx: [{ at: 'scrape', name: 'squish', gain: -6 }, { at: 'skin', name: 'pop', gain: -6 }],
    },
    { at: 'Every mother hugs you', bg: 'hut_inside',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'hero', ...HERO_GOLD_LONG, x: 560, y: 1780, s: 1.45, expr: 'worried', z: 1 },
        { id: 'mom', x: 330, y: 1800, s: 1.45, expr: 'happy', hands: [[-90, -125], [250, -230]], z: 2, keys: [{ at: 'hugs', fx: 'squash', dur: .3 }] }],
      particles: [{ kind: 'sparkles', n: 14, seed: 4 }],
      sfx: [{ at: 'hugs', name: 'pop_hi', gain: -6 }],
    },
    { at: 'But nobody will tell you why', bg: 'hills', bgo: { huts: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [
        { id: 'man', x: 200, y: 1820, s: 1.3, expr: 'worried', look: -1, z: 1 },
        { id: 'mom2', x: 880, y: 1820, s: 1.3, expr: 'worried', look: 1, z: 1 },
        { id: 'hero', ...HERO_GOLD_LONG, x: 540, y: 1780, s: 1.45, expr: 'worried', look: -1, z: 2, keys: [{ at: 'why', look: 1, dur: .2 }, { at: 'why', expr: 'scared' }] }],
      sfx: [{ at: 'why', name: 'uhoh', gain: -8 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Eastern India', bg: 'hills', bgo: { drought: true, path: true }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'dad', x: 640, y: 1500, s: .8, expr: 'worried' },
        { id: 'kid', x: 470, y: 1500, s: .55, expr: 'neutral' }],
      overlays: [{ type: 'location', title: 'INDIA', sub: 'EASTERN HILLS, 1835', y: 170 }],
    },
    { at: "You're five", bg: 'hills', bgo: { drought: true },
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [{ id: 'kid', x: 540, y: 1780, s: 1.4, expr: 'happy', keys: [{ at: 'five', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'five', text: 'AGE 5', size: 130, y: 200 }],
    },
    { at: 'The harvest failed', bg: 'fields', bgo: { dry: true },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'dad', x: 380, y: 1800, s: 1.4, expr: 'sad', pose: 'hold', props: ['empty'], keys: [{ at: 'no food', fx: 'shake', dur: .3, amp: 6 }] },
        { id: 'kid', x: 790, y: 1800, s: 1.0, expr: 'sad', look: -1 }],
      particles: [{ kind: 'dust', n: 30, seed: 3 }],
      sfx: [{ at: 'no food', name: 'sad', gain: -6 }],
    },
    { at: 'So your dad sells you', bg: 'hills', bgo: { drought: true },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'dad', x: 200, y: 1800, s: 1.35, expr: 'sad', look: 1 },
        { id: 'kid', x: 430, y: 1800, s: .95, expr: 'worried', look: -1, keys: [{ at: 'stranger', x: 640, dur: .5, ease: 'out' }, { at: 'stranger', expr: 'scared' }] },
        { id: 'stranger', x: 870, y: 1800, s: 1.35, expr: 'smug', pose: 'point', flip: true, props: ['coins'] }],
      sfx: [{ at: 'sells', name: 'ding', gain: -6 }],
    },
    { at: 'He walks you into the hills', bg: 'hills', bgo: { path: true, huts: false }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'stranger', x: 620, y: 1900, s: 1.0, expr: 'neutral', keys: [{ at: 0.1, y: 1150, s: .45, x: 560, dur: 1.6, ease: 'linear' }] },
        { id: 'kid', x: 440, y: 1900, s: .7, expr: 'worried', keys: [{ at: 0.1, y: 1150, s: .32, x: 500, dur: 1.6, ease: 'linear' }] }],
      sfx: [{ at: 'walks', name: 'whoosh', gain: -8 }],
    },
    { at: 'But then the whole village bows', bg: 'hills',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [{ id: 'kid', x: 540, y: 1320, s: .8, expr: 'shocked', keys: [{ at: 'bows', expr: 'happy' }] }],
      front: (t, lt, sh) => PROPS.villageCrowd(t, { rows: 2, per: 5, y: 1640, bow: true, bowT: sh.R('bows'), s: .95, seed: 7 }),
      sfx: [{ at: 'bows', name: 'gong', gain: -8 }],
    },
    { at: 'They give you sweet rice', bg: 'hut_inside',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'mom', x: 280, y: 1800, s: 1.4, expr: 'happy', pose: 'hold', props: ['rice'], keys: [{ at: 'house', props: [] }] },
        { id: 'kid', x: 720, y: 1800, s: 1.05, expr: 'shocked', keys: [{ at: 'house', pose: 'hold', props: ['rice'], expr: 'happy' }, { at: 'land', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'rice', name: 'pop', gain: -6 }, { at: 'house', name: 'pop_hi', gain: -6 }, { at: 'land', name: 'sparkle', gain: -6 }],
    },
    { at: "You're basically a little god", bg: 'sunvoid', bgo: { top: '#c9681e', bot: '#7a2a12', sunCol: '#f2c230' }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'kid', x: 540, y: 1650, s: 1.35, expr: 'smug', hat: 'flowercrown', garland: true, pose: 'armsUp', keys: [{ at: 'god', fx: 'hop', dur: .4, amp: 40 }] }],
      particles: [{ kind: 'sparkles', n: 22, seed: 6 }],
      sfx: [{ at: 'god', name: 'fanfare', gain: -6 }],
    },
    { at: "But there's one rule", bg: 'hut_inside', bgo: { night: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'elder', x: 270, y: 1820, s: 1.35, expr: 'neutral', pose: 'point', talk: true, z: 1, keys: [{ at: 'hair$', talk: false }] },
        { id: 'kid', x: 760, y: 1800, s: 1.05, expr: 'worried', look: -1, z: 2, keys: [{ at: 'Nobody', pose: 'cover', expr: 'shocked', hands: [[-90, -125], [90, -440]] }] }],
      overlays: [{ type: 'poster', at: 'Nobody', lines: [['NEVER CUT', 'w'], ['THE HAIR', 'r']], y: 130 }],
    },
    { at: 'So it grows', bg: 'hills', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'kid', x: 540, y: 1780, s: 1.0, hairLen: 1.0, expr: 'happy',
        keys: [{ at: 'grows', hairLen: 1.7, dur: .8 }, { at: "You're ten", s: 1.2, hairLen: 2.0, dur: .4, ease: 'out' }, { at: 'fifteen', s: 1.4, hairLen: 2.4, dur: .4, ease: 'out' }, { at: 'fifteen', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [
        { type: 'label', at: "You're ten", until: 'fifteen', text: 'AGE 10', size: 130, y: 200 },
        { type: 'label', at: 'fifteen', text: 'AGE 15', size: 130, y: 200 }],
      sfx: [{ at: 'grows', name: 'whoosh', gain: -8 }],
    },
    { at: "It's down to your waist", bg: 'hills',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.5, hairLen: 2.6, expr: 'smug', keys: [{ at: 'waist', hairLen: 3.0, dur: .5 }, { at: 'waist', fx: 'tilt', dur: .4, amp: 10 }] }],
      sfx: [{ at: 'waist', name: 'sparkle', gain: -6 }],
    },
    { at: 'They even give you a wife', bg: 'hills',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 360, y: 1790, s: 1.4, hairLen: 3.0, expr: 'shocked', keys: [{ at: 'wife', expr: 'happy' }] },
        { id: 'wife', x: 760, y: 1790, s: 1.35, expr: 'happy', opacity: 0, keys: [{ at: 'wife-0.2', opacity: 1, dur: .2 }, { at: 'wife', fx: 'hop', dur: .3, amp: 30 }] }],
      particles: [{ kind: 'petals', n: 30, seed: 5 }],
      sfx: [{ at: 'wife', name: 'ding', gain: -6 }],
    },
    { at: 'And your kids never cut', bg: 'hut_inside',
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [
        { id: 'hero', x: 250, y: 1700, s: 1.2, hairLen: 3.0, expr: 'happy', z: 1 },
        { id: 'wife', x: 830, y: 1700, s: 1.15, expr: 'happy', z: 1 },
        { id: 'child1', x: 440, y: 1860, s: .9, expr: 'happy', z: 2 },
        { id: 'child2', x: 650, y: 1860, s: .85, expr: 'happy', z: 2, keys: [{ at: 'either', fx: 'hop', dur: .3, amp: 25 }] }],
    },

    // ---------------- THE TURN ----------------
    { at: 'Then one morning', bg: 'hut_inside', bgo: { dawn: true },
      cam: { s0: 1.1, s1: 1.18, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.4, pose: 'seated', hair: 'short', robe: '#f4efe2', belt: '#c9302c', expr: 'sleep', keys: [{ at: 'wake', expr: 'neutral' }, { at: 'wake', fx: 'hop', dur: .3, amp: 20 }] }],
      sfx: [{ at: 'wake', name: 'pop', gain: -8 }],
    },
    { at: 'And your hair is on the floor', bg: 'hut_inside', bgo: { dawn: true }, music: null,
      cam: { s0: 1.0, s1: 1.15, oy: 1600 },
      actors: [{ id: 'hero', x: 540, y: 1600, s: 1.2, pose: 'seated', hair: 'short', robe: '#f4efe2', belt: '#c9302c', expr: 'shocked', lookY: 1, keys: [{ at: 'floor', fx: 'shake', dur: .4, amp: 10 }] }],
      front: () => PROPS.hairPile(540, 1760, 1.4),
      shakes: [{ at: 'floor', amp: 22, dur: .4 }],
      sfx: [{ at: 'floor', name: 'boom', gain: -4 }],
    },
    { at: 'Ten days left', bg: 'hills', bgo: { night: true, fires: false }, music: 'dark', trans: 'flash',
      cam: { s0: 1.3, s1: 1.4, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.6, hair: 'short', expr: 'scared', shiver: 2 }],
      overlays: [{ type: 'label', at: 'Ten', text: '10 DAYS LEFT', size: 150, y: 180 }],
      sfx: [{ at: 'left', name: 'gong', gain: -6 }],
    },
    { at: 'The whole village dances', bg: 'hills', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [{ id: 'hero', ...HERO_GOLD, skin: SK3, robe: SK3, x: 540, y: 1420, s: .9, expr: 'worried' }],
      front: (t) => PROPS.villageCrowd(t, { rows: 2, per: 5, y: 1680, dance: true, s: .95, seed: 11 }),
      overlays: [
        { type: 'label', at: 'Nine', until: 'Eight', text: '9', size: 220, y: 160 },
        { type: 'label', at: 'Eight', until: 'Seven', text: '8', size: 220, y: 160 },
        { type: 'label', at: 'Seven', text: '7', size: 220, y: 160 }],
      sfx: [{ at: 'dances', name: 'little_bell', gain: -6 }],
    },
    { at: 'They smear you with yellow turmeric', bg: 'hut_inside', bgo: { night: true },
      cam: { s0: 1.1, s1: 1.16, oy: 1150 },
      actors: [
        { id: 'hero', ...HERO_GOLD, garland: false, skin: SK3, robe: SK3, x: 620, y: 1800, s: 1.45, expr: 'worried', z: 1,
          keys: [{ at: 'turmeric', skin: TURMERIC, robe: TURMERIC }, { at: 'turmeric', fx: 'squash', dur: .3 }, { at: 'flowers', garland: true }] },
        { id: 'mom', x: 230, y: 1830, s: 1.4, expr: 'happy', pose: 'hold', props: ['paste'], z: 2 }],
      sfx: [{ at: 'turmeric', name: 'squish', gain: -6 }, { at: 'flowers', name: 'sparkle', gain: -6 }],
    },
    { at: 'And everyone fights for a smudge', bg: 'hills', bgo: { night: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [{ id: 'hero', ...HERO_GOLD, x: 540, y: 1560, s: 1.2, expr: 'scared', keys: [{ at: 'fights', fx: 'shiver', dur: .8 }] }],
      front: (t) => PROPS.villageCrowd(t, { rows: 2, per: 5, y: 1700, reach: true, s: .95, seed: 13 }),
      shakes: [{ at: 'fights', amp: 10, dur: .4 }],
      sfx: [{ at: 'fights', name: 'whoosh_fast', gain: -4 }],
    },
    { at: "It's lucky", bg: 'hills', bgo: { night: true },
      cam: { s0: 1.25, s1: 1.3, oy: 900 },
      actors: [{ id: 'mom2', x: 540, y: 1900, s: 1.6, expr: 'smug', pose: 'point', props: ['yellowhand'], hands: [[-90, -125], [150, -420]] }],
      particles: [{ kind: 'sparkles', n: 10, seed: 2 }],
      sfx: [{ at: 'lucky', name: 'ding', gain: -8 }],
    },
    { at: 'Then they walk you into the sacred grove', bg: 'grove',
      cam: { s0: 1.0, s1: 1.08, x1: 30 },
      actors: [
        { id: 'man', x: 280, y: 1860, s: 1.3, expr: 'neutral', keys: [{ at: 0.1, x: 360, dur: 1.4, ease: 'linear' }] },
        { id: 'hero', ...HERO_GOLD, x: 520, y: 1840, s: 1.35, expr: 'worried', keys: [{ at: 0.1, x: 600, dur: 1.4, ease: 'linear' }] },
        { id: 'man2', x: 770, y: 1860, s: 1.3, expr: 'neutral', keys: [{ at: 0.1, x: 850, dur: 1.4, ease: 'linear' }] }],
    },
    { at: 'and tie you to a post', bg: 'grove', bgo: { post: true, postY: 1820, postS: 1.25 },
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', ...HERO_GOLD, x: 540, y: 1800, s: 1.35, expr: 'scared', ropes: false, keys: [{ at: 'post', ropes: true }, { at: 'post', fx: 'shake', dur: .3, amp: 8 }] }],
      sfx: [{ at: 'tie', name: 'whoosh', gain: -6 }, { at: 'post', name: 'thud' }],
    },
    { at: 'An old man finally tells you why', bg: 'grove',
      cam: { s0: 1.3, s1: 1.38, oy: 900 },
      actors: [{ id: 'elder', x: 540, y: 1900, s: 1.6, expr: 'neutral', talk: true, keys: [{ at: 'why$', talk: false }] }],
    },
    { at: 'The Earth Goddess is hungry', bg: 'fields', bgo: { dry: true },
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'elder', x: 540, y: 1820, s: 1.4, expr: 'serene', pose: 'armsUp', talk: true, keys: [{ at: 'hungry$', talk: false }] }],
      sfx: [{ at: 'hungry', name: 'gong', gain: -8 }],
    },
    { at: 'And your tears bring the rain', bg: 'grove', bgo: { post: true, postY: 2100, postS: 1.6 },
      cam: { s0: 1.3, s1: 1.4, oy: 950 },
      actors: [{ id: 'hero', ...HERO_GOLD, x: 540, y: 2080, s: 1.6, expr: 'sad', ropes: true, keys: [{ at: 'tears', tears: true }] }],
      sfx: [{ at: 'rain', name: 'sad', gain: -6 }],
    },
    { at: 'The more you cry', bg: 'fields', bgo: { rain: true },
      cam: { s0: 1.0, s1: 1.08 },
      back: (t, lt) => BG.fields(t, { rain: true, sprouts: clamp(lt / 2) }),
      actors: [
        { id: 'man', x: 300, y: 1780, s: 1.15, expr: 'happy', pose: 'armsUp', keys: [{ at: 'harvest', fx: 'hop', dur: .35, amp: 40 }] },
        { id: 'mom', x: 780, y: 1780, s: 1.15, expr: 'happy', pose: 'armsUp', keys: [{ at: 'harvest+0.1', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'harvest', name: 'sparkle', gain: -6 }],
    },
    { at: 'And we bought you', bg: 'grove',
      cam: { s0: 1.2, s1: 1.26, oy: 950 },
      actors: [{ id: 'elder', x: 540, y: 1880, s: 1.5, expr: 'neutral', pose: 'hips', talk: true, keys: [{ at: 'fault$', talk: false }, { at: 'fault', expr: 'smug' }] }],
      overlays: [{ type: 'bubble', at: 'bought', text: 'WE PAID<br>FOR YOU.', x: 540, y: 560 }],
      sfx: [{ at: 'fault', name: 'uhoh', gain: -6 }],
    },
    { at: 'Then they light the fires', bg: 'grove', bgo: { night: true, post: true, postY: 1340, postS: .55 },
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      actors: [{ id: 'hero', ...HERO_GOLD, x: 540, y: 1330, s: .55, expr: 'scared', ropes: true, tears: true, shadow: false }],
      front: (t, lt) => fire(220, 1700, 1.4 * clamp(lt / .4), t) + fire(860, 1720, 1.5 * clamp((lt - .2) / .4), t) + fire(540, 1880, 1.2 * clamp((lt - .35) / .4), t),
      particles: [{ kind: 'embers', n: 30, seed: 3 }],
      sfx: [{ at: 'fires', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'By morning', bg: 'fields', bgo: { dawn: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'man', x: 250, y: 1760, s: 1.2, expr: 'serene', pose: 'hold', props: ['bundle'], keys: [{ at: 0.1, x: 330, dur: 2, ease: 'linear' }] },
        { id: 'mom2', x: 560, y: 1820, s: 1.2, expr: 'serene', pose: 'hold', props: ['bundle'], keys: [{ at: 0.1, x: 640, dur: 2, ease: 'linear' }] },
        { id: 'man2', x: 850, y: 1760, s: 1.2, expr: 'serene', pose: 'hold', props: ['bundle'], keys: [{ at: 0.1, x: 930, dur: 2, ease: 'linear' }] }],
      music: 'dark',
    },
    { at: 'And buries it in their field', bg: 'fields', bgo: { dawn: true },
      cam: { s0: 1.1, s1: 1.16, oy: 1300 },
      actors: [{ id: 'man', x: 480, y: 1760, s: 1.3, expr: 'serene', pose: 'hold', hands: [[-90, -125], [120, -60]] }],
      front: (t, lt) => PROPS.dirtFall(t, 700, 1600, 80) + ell(700, 1760, 110, 30, '#6b4027'),
      sfx: [{ at: 'buries', name: 'dig' }],
    },
    { at: 'Years later', bg: 'hills', music: 'wonder', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'officer', x: 300, y: 1800, s: 1.35, expr: 'happy', pose: 'wave' },
        { id: 'child1', x: 620, y: 1820, s: .85, expr: 'happy', keys: [{ at: 'rescue', fx: 'hop', dur: .35, amp: 30 }] },
        { id: 'child2', x: 820, y: 1820, s: .85, expr: 'happy', keys: [{ at: 'rescue+0.1', fx: 'hop', dur: .35, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'thousand', text: '1,000+ SAVED', size: 120, y: 200 }],
      sfx: [{ at: 'rescue', name: 'fanfare', gain: -6 }],
    },
    { at: 'And the village still holds the festival', bg: 'hills',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      front: (t) => PROPS.villageCrowd(t, { rows: 2, per: 5, y: 1640, dance: true, s: .95, seed: 21 }),
      overlays: [{ type: 'label', at: 'today', text: 'TODAY', size: 140, y: 200 }],
      particles: [{ kind: 'petals', n: 26, seed: 8 }],
    },
    { at: 'But now, they use a buffalo', bg: 'hills',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'man', x: 170, y: 1800, s: 1.2, expr: 'smug', pose: 'point' }],
      front: (t, lt, sh) => t >= sh.R('buffalo') - .1 ? PROPS.buffalo(560, 1820, 1.15, t) : '',
      sfx: [{ at: 'buffalo', name: 'boom', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'grove', bgo: { night: true, post: true, postY: 1500, postS: .7 },
      cam: { s0: 1.0, s1: 1.2, oy: 1150 },
    },
    { at: 'Just look up', bg: 'hut_inside', bgo: { night: true },
      cam: { s0: 1.2, s1: 1.35, oy: 1050 },
      actors: [{ id: 'child2', x: 540, y: 1880, s: 1.45, hairLen: 2.6, expr: 'neutral', look: 0, keys: [{ at: 'sacrifice$+0.35', expr: 'scared' }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'MERIAH SACRIFICE', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'sacrifice$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
