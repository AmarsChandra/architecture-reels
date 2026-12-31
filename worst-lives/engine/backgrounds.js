// Background building blocks + full scene backdrops (1080x1920).
// Each BG[name](t, o) returns svg. o.px = parallax offset (camera x drift).

let _gid = 0;
function grad(id, stops, x2 = 0, y2 = 1) {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
}
function rgrad(id, stops, cx = .5, cy = .5, r = .5) {
  return `<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${op ?? 1}"/>`).join('')}</radialGradient></defs>`;
}
function sky(stops, id) { id = id || 'sky' + (_gid++); return grad(id, stops) + rect(-200, -200, W + 400, H + 400, `url(#${id})`); }
function sun(x, y, r, col = '#e8352b', o = {}) {
  let s = circ(x, y, r, col);
  if (o.rays) { let rr = ''; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + (o.t || 0) * .05; rr += path(`M${x},${y} L${x + Math.cos(a) * 1800},${y + Math.sin(a) * 1800} L${x + Math.cos(a + .1) * 1800},${y + Math.sin(a + .1) * 1800}Z`, o.rayCol || '#fff', `opacity="${o.rayOp ?? .08}"`); } s = rr + s; }
  if (o.stripes) for (let i = 0; i < 3; i++) s += rect(x - r - 40, y + r * .3 + i * r * .22, r * 2 + 80, r * .07, o.stripeCol || '#f4c9b5', 'rx="20" opacity=".9"');
  return s;
}
function cloud(x, y, s = 1, col = '#fbeee6') {
  return g(rect(-150, -18, 300, 36, col, 'rx="18"') + rect(-90, -50, 210, 36, col, 'rx="18"') + rect(-200, 14, 220, 32, col, 'rx="16"'), `translate(${x},${y}) scale(${s})`);
}
function fuji(x, y, s = 1, col = '#7b86b8', snow = '#f5f3f7') {
  return g(path('M-520,0 L-80,-430 Q0,-470 80,-430 L520,0Z', col) + path('M-80,-430 Q0,-470 80,-430 L190,-322 L120,-300 L60,-340 L0,-290 L-60,-335 L-120,-298 L-190,-322Z', snow) + path('M0,-460 L520,0 L0,0Z', '#000', 'opacity=".08"'), `translate(${x},${y}) scale(${s})`);
}
function pine(x, y, s = 1, col = '#2f6b4f', snow = null) {
  let p = rect(-12, -20, 24, 40, '#5b3a29');
  for (let i = 0; i < 3; i++) {
    const w = 110 - i * 26, yy = -20 - i * 70;
    p += path(`M${-w},${yy} L0,${yy - 120} L${w},${yy}Z`, col);
    if (snow) p += path(`M${-w * .45},${yy - 66} L0,${yy - 120} L${w * .45},${yy - 66} Q${w * .2},${yy - 50} 0,${yy - 62} Q${-w * .2},${yy - 50} ${-w * .45},${yy - 66}Z`, snow) + path(`M${-w},${yy} Q${-w * .5},${yy - 14} 0,${yy - 4} Q${w * .5},${yy - 14} ${w},${yy}Z`, snow, 'opacity=".9"');
  }
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function treeRow(y, s, cols, snow, seed = 3, n = 9, px = 0) {
  const R = rng(seed); let out = '';
  for (let i = 0; i < n; i++) { const x = -80 + i * (W + 160) / (n - 1) + (R() - .5) * 60 + px; out += pine(x, y + (R() - .5) * 30, s * (.85 + R() * .3), cols[i % cols.length], snow); }
  return out;
}
function house(x, y, s = 1, o = {}) {
  let h = rect(-150, -170, 300, 170, '#f3ead8', 'stroke="#c9b997" stroke-width="5"');
  h += rect(-120, -140, 90, 110, '#e9dcc0', 'stroke="#8b6e4e" stroke-width="4"') + stroke('M-75,-140 L-75,-30 M-120,-85 L-30,-85', '#8b6e4e', 3);
  h += rect(10, -150, 110, 150, '#8b6e4e');
  h += path('M-210,-150 L-120,-320 L120,-320 L210,-150Z', '#b88a4a', 'stroke="#8a6232" stroke-width="5"');
  for (let i = -3; i <= 3; i++) h += stroke(`M${i * 45},${-155} L${i * 30},${-315}`, '#8a6232', 3, 'opacity=".6"');
  if (o.snow) h += path('M-215,-150 L-120,-325 L120,-325 L215,-150 Q100,-175 0,-160 Q-100,-175 -215,-150Z', '#fff', 'opacity=".95"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function lantern(x, y, s = 1, t = 0) {
  return g(stroke('M0,-80 L0,-40', '#3a2416', 4) + ell(0, 0, 44, 52, '#d9392f', 'stroke="#8e1f1b" stroke-width="4"') + stroke('M-44,-15 Q0,-5 44,-15 M-44,15 Q0,25 44,15', '#8e1f1b', 3) + rect(-22, -56, 44, 10, '#3a2416') + rect(-22, 46, 44, 10, '#3a2416') + ell(0, 0, 70, 80, '#ffb347', `opacity="${.12 + .05 * Math.sin(t * 3 + x)}"`), `translate(${x},${y}) scale(${s}) rotate(${Math.sin(t * 1.3 + x) * 3})`);
}
function moon(x, y, r = 110) { return circ(x, y, r * 1.6, '#fff8d8', 'opacity=".08"') + circ(x, y, r, '#f7f1d0') + circ(x - r * .3, y - r * .2, r * .2, '#e6dcb0') + circ(x + r * .35, y + r * .25, r * .14, '#e6dcb0') + circ(x + r * .1, y - r * .45, r * .1, '#e6dcb0'); }
function temple(x, y, s = 1, o = {}) {
  let t = '';
  t += rect(-430, -40, 860, 60, '#cfc6bb') + rect(-380, -10, 760, 30, '#b8aea2');
  t += rect(-360, -420, 720, 390, '#f4ebd5');
  for (let i = 0; i < 6; i++) { if (i === 2 || i === 3) continue; t += rect(-340 + i * 115, -400, 100, 340, '#f8f1dc', 'stroke="#c9b48a" stroke-width="4"') + stroke(`M${-340 + i * 115 + 50},-400 L${-340 + i * 115 + 50},-60 M${-340 + i * 115},-230 L${-240 + i * 115},-230`, '#c9b48a', 3); }
  t += rect(-110, -400, 220, 360, o.glow ? '#ffd56b' : '#e8d9b5');
  if (o.glow) t += rect(-110, -400, 220, 360, '#fff2b0', 'opacity=".5"');
  t += rect(-300, -460, 34, 440, '#c9302c') + rect(266, -460, 34, 440, '#c9302c') + rect(-150, -460, 30, 440, '#c9302c') + rect(120, -460, 30, 440, '#c9302c');
  t += rect(-420, -490, 840, 50, '#c9302c') + rect(-420, -470, 840, 10, '#f2c230');
  for (let i = 0; i < 14; i++) t += rect(-410 + i * 60, -486, 30, 12, ['#f2c230', '#3f6fb5', '#2e8b57'][i % 3]);
  t += path('M-520,-480 Q-300,-560 -260,-700 L260,-700 Q300,-560 520,-480Z', '#3d5a80', 'stroke="#2b3f5c" stroke-width="6"');
  for (let i = -8; i <= 8; i++) t += stroke(`M${i * 55},-490 L${i * 30},-690`, '#2b3f5c', 4, 'opacity=".5"');
  if (o.snow) t += path('M-500,-500 Q-300,-575 -258,-705 L258,-705 Q300,-575 500,-500 Q300,-560 0,-560 Q-300,-560 -500,-500Z', '#fff', 'opacity=".95"');
  t += path('M-560,-700 Q-600,-740 -640,-720 L-560,-690Z', '#f2c230') + path('M560,-700 Q600,-740 640,-720 L560,-690Z', '#f2c230');
  t += lantern(-210, -330, .9, o.t || 0) + lantern(210, -330, .9, o.t || 0);
  return g(t, `translate(${x},${y}) scale(${s})`);
}
function shojiWall(y0, y1, col = '#e8c76a', grid = '#c79d3c') {
  let s = rect(-200, y0, W + 400, y1 - y0, col);
  for (let x = -200; x < W + 200; x += 270) s += rect(x, y0, 14, y1 - y0, '#7a4a2a');
  for (let x = -200; x < W + 200; x += 90) s += rect(x, y0, 4, y1 - y0, grid, 'opacity=".55"');
  for (let y = y0; y < y1; y += 110) s += rect(-200, y, W + 400, 4, grid, 'opacity=".55"');
  return s;
}
function pineBranch(x, y, s = 1, flip = false) {
  return g(stroke('M0,0 Q180,-60 300,-200 M150,-70 Q260,-40 380,-60', '#6b4423', 26) + [[300, -220, 130], [390, -80, 120], [180, -120, 100]].map(([a, b, r]) => ell(a, b, r, r * .38, '#4f8a5b', 'stroke="#2f5e3b" stroke-width="6"') + ell(a, b - 8, r * .8, r * .22, '#6fae72', 'opacity=".6"')).join(''), `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
}
function roundWindow(x, y, r, inner) {
  return g(`<defs><clipPath id="rw${x}${y}"><circle cx="0" cy="0" r="${r}"/></clipPath></defs>` + g(inner, '', `clip-path="url(#rw${x}${y})"`) + circ(0, 0, r, 'none', 'stroke="#7a4a2a" stroke-width="22"') + stroke(`M${-r},0 L${r},0 M0,${-r} L0,${r}`, '#7a4a2a', 8), `translate(${x},${y})`);
}
function rays(cx, cy, col = '#fff6c8', n = 18, op = .18, t = 0, len = 2400) {
  let s = ''; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t * .08; s += path(`M${cx},${cy} L${cx + Math.cos(a) * len},${cy + Math.sin(a) * len} L${cx + Math.cos(a + Math.PI / n * .9) * len},${cy + Math.sin(a + Math.PI / n * .9) * len}Z`, col, `opacity="${op}"`); } return s;
}
function ground(y, col, col2) { return rect(-200, y, W + 400, H - y + 300, col) + (col2 ? path(`M-200,${y} Q${W / 2},${y - 50} ${W + 200},${y} L${W + 200},${y + 40} Q${W / 2},${y - 10} -200,${y + 40}Z`, col2) : ''); }

const BG = {
  // ---------- generic stage looks ----------
  titlecard(t, o = {}) {
    let s = sky([[0, '#2a0d12'], [.5, '#3d1218'], [1, '#14070a']]);
    s += rays(540, -200, '#ff9a8a', 10, .06, 0, 2600);
    s += circ(540, 760, 470, o.sunCol || '#e8664a') + circ(540, 760, 470, '#000', 'opacity=".05"');
    const R = rng(11); for (let i = 0; i < 40; i++) { const x = R() * W, y = ((R() * H + t * 1400) % H); s += stroke(`M${x},${y} l-18,60`, '#ff6b5a', 2, 'opacity=".35"'); }
    return s;
  },
  sunvoid(t, o = {}) {
    let s = sky([[0, o.top || '#3a1d5c'], [1, o.bot || '#1c0f33']]);
    s += rays(540, 820, '#ffffff', 22, .05, t);
    s += sun(540, 820, 440, o.sunCol || '#d9392f', { stripes: true, stripeCol: '#f0b8a8' });
    s += cloud(170, 1150, 1.1, '#f0b8a8') + cloud(900, 1020, 1, '#f0b8a8');
    return s;
  },
  // ---------- Japan ----------
  japan_spring(t, o = {}) {
    const px = o.px || 0;
    let s = sky([[0, '#b9a2d6'], [.45, '#f3c6d4'], [1, '#f7e2d6']]);
    s += sun(250 + px * .1, 380, 230, '#e8352b');
    s += cloud(820 + px * .15, 300, 1) + cloud(160 + px * .15, 560, .8);
    s += fuji(620 + px * .2, 980, 1.25, '#8e98c7');
    s += treeRow(1010, .95, ['#d86ba3', '#3f8a5f', '#e58db8'], null, 5, 11, px * .4);
    s += ground(1020, '#8cc66b', '#a3d47e');
    s += house(120 + px * .6, 1180, .9) + house(980 + px * .6, 1150, .75);
    s += circ(880 + px * .6, 1010, 90, '#f4a6c4') + circ(960 + px * .6, 980, 70, '#f8bcd3');
    s += particles(t, 'petals', 26, 9);
    return s;
  },
  japan_snow(t, o = {}) {
    const px = o.px || 0;
    let s = sky([[0, '#6f5fa0'], [.5, '#e59a8c'], [1, '#f6d7b0']]);
    s += sun(860 + px * .1, 430, 250, '#e8352b');
    s += cloud(300 + px * .15, 520, 1, '#f6e3d3');
    s += fuji(520 + px * .2, 1000, 1.25, '#7b86b8');
    s += treeRow(1010, 1.0, ['#2f6b4f', '#285c45'], '#f4f6fb', 8, 10, px * .4);
    s += ground(1030, '#eef1f8', '#ffffff');
    if (o.sacredTree) s += sacredTree(o.sacredTree.x ?? 760, 1500, o.sacredTree.s ?? 1.3, o.sacredTree.bitten || 0);
    s += particles(t, 'snow', 45, 4);
    return s;
  },
  japan_autumn(t, o = {}) {
    let s = sky([[0, '#e9a15a'], [1, '#f6d29a']]);
    s += sun(540, 640, 260, '#d9392f');
    s += fuji(540, 1000, 1.2, '#b06a4f', '#f7e7d4');
    s += treeRow(1010, 1.0, ['#d9622b', '#b8402a', '#e8a13a'], null, 12, 10);
    s += ground(1030, '#e0b25a', '#ecc673');
    s += particles(t, 'leaves', 30, 13);
    return s;
  },
  night_mountain(t, o = {}) {
    let s = sky([[0, '#16234a'], [.6, '#2c4378'], [1, '#41609e']]);
    s += moon(820, 360, 120);
    const R = rng(2); for (let i = 0; i < 50; i++) s += circ(R() * W, R() * 900, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
    s += fuji(360, 980, 1.3, '#3b4f86', '#c9d3ee');
    s += treeRow(1040, 1.0, ['#1f4a3d', '#244f43'], '#dfe6f5', 21, 9);
    s += ground(1060, '#c4cfe6', '#d9e1f2');
    if (o.stairs) { for (let i = 0; i < 9; i++) { const y = 1900 - i * 95, w = 520 - i * 40; s += rect(540 - w / 2, y - 26, w, 26, '#9aa7c4') + rect(540 - w / 2, y - 6, w, 8, '#7c88a8'); } }
    s += particles(t, 'snow', 50, 5);
    return s;
  },
  temple_night(t, o = {}) {
    let s = sky([[0, '#16234a'], [1, '#33507f']]);
    if (!o.noMoon) s += moon(220, 300, 95);
    s += temple(540, 1430, 1.0, { glow: true, snow: true, t });
    s += ground(1440, '#c4cfe6');
    s += path('M440,1440 L640,1440 L1000,1920 L80,1920Z', '#ffe9a8', 'opacity=".35"');
    s += particles(t, 'snow', 40, 6);
    return s;
  },
  temple_inside(t, o = {}) {
    let s = rect(-200, -200, W + 400, H + 400, '#5e2a1f');
    s += rect(-200, 0, W + 400, 300, '#6e2c22') + rect(-200, 280, W + 400, 40, '#4a1f17');
    s += shojiWall(320, 1300, o.wall || '#e6c56e');
    s += roundWindow(860, 560, 150, BG.japan_snow(t, {}).replace(/<defs>.*?<\/defs>/, '') );
    s += pineBranch(-120, 760, 1.2) + pineBranch(1200, 640, 1.1, true);
    s += ground(1300, '#c9a35a') + stroke('M-200,1300 L1280,1300', '#8a6a35', 10);
    for (let i = 0; i < 6; i++) s += stroke(`M${-100 + i * 260},1300 L${-400 + i * 360},1920`, '#a8823a', 6, 'opacity=".7"');
    if (o.candles) s += candle(150, 1250, t) + candle(930, 1250, t);
    return s;
  },
  underground(t, o = {}) {
    const surf = o.surf ?? 560;
    let s = sky([[0, '#e59a8c'], [1, '#f6d7b0']]);
    s += fuji(540, surf - 40, .7, '#7b86b8');
    s += treeRow(surf - 20, .6, ['#2f6b4f'], '#f4f6fb', 31, 12);
    s += rect(-200, surf - 20, W + 400, 60, '#eef1f8');
    s += rect(-200, surf + 30, W + 400, H, '#6b4027') + rect(-200, surf + 30, W + 400, 40, '#55321e');
    const R = rng(7); for (let i = 0; i < 35; i++) s += ell(R() * W, surf + 120 + R() * (H - surf), 10 + R() * 14, 7 + R() * 8, '#4e2e1b', 'opacity=".8"');
    for (let i = 0; i < 6; i++) s += stroke(`M${R() * W},${surf + 40} q${(R() - .5) * 80},120 ${(R() - .5) * 60},260`, '#3e2414', 5, 'opacity=".6"');
    s += particles(t, 'snow', 15, 9).replace(/cy="(\d+)/g, (m, y) => +y > surf ? 'cy="-99' : m);
    return s;
  },
  gold_shrine(t, o = {}) {
    let s = rect(-200, -200, W + 400, H + 400, '#6e2c22');
    s += shojiWall(320, 1300, '#f0d27a', '#d1a742');
    s += rays(540, 820, '#fff4b8', 20, .22, t);
    s += pineBranch(-120, 760, 1.2) + pineBranch(1200, 640, 1.1, true);
    s += ground(1300, '#c9a35a');
    s += rect(240, 1300, 600, 260, '#b8302b', 'stroke="#8e1f1b" stroke-width="6"');
    for (let i = 0; i < 5; i++) s += rect(270 + i * 115, 1340, 90, 170, 'none', 'stroke="#f2c230" stroke-width="8"');
    if (o.candles !== false) s += candle(130, 1260, t) + candle(950, 1260, t);
    s += particles(t, 'sparkles', 18, 3);
    return s;
  },
};

function candle(x, y, t) {
  const f = 1 + .12 * Math.sin(t * 17 + x) + .08 * Math.sin(t * 29);
  return g(rect(-18, -120, 36, 120, '#f3ead8', 'rx="6"') + ell(0, -140, 16 * f, 30 * f, '#ffb347') + ell(0, -136, 8, 16 * f, '#fff3c4') + circ(0, -140, 120, '#ffcc66', 'opacity=".12"'), `translate(${x},${y})`);
}

function sacredTree(x, y, s = 1, bitten = 0) {
  let tr = rect(-120, -1300, 240, 1300, '#9c4a2e') + rect(-120, -1300, 60, 1300, '#000', 'opacity=".1"');
  for (let i = 0; i < 5; i++) tr += stroke(`M${-80 + i * 40},-1250 Q${-70 + i * 40},-600 ${-85 + i * 40},0`, '#6e2f1b', 5, 'opacity=".6"');
  tr += stroke('M-140,-700 Q0,-640 140,-700', '#e8d6a8', 24) + stroke('M-140,-700 Q0,-640 140,-700', '#c9b07a', 6, 'stroke-dasharray="20 14"');
  for (let i = 0; i < 4; i++) tr += path(`M${-90 + i * 60},-672 l14,0 l-6,26 l12,0 l-6,30 l-14,0z`, '#fff');
  if (bitten) tr += path(`M-120,-420 Q-40,-460 -40,-380 Q-60,-330 -30,-300 Q-60,-260 -120,-250Z`, '#e8b98a');
  return g(tr, `translate(${x},${y}) scale(${s})`);
}
