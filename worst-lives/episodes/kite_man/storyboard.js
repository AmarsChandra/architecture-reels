// THE HUMAN KITE (Yuan Huangtou, Northern Qi, 559 AD) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).

// =====================================================================
// Episode-specific art (Northern Qi, Ye city, Northern & Southern dynasties)
// =====================================================================

// ---------- hats ----------
const _hk_hat = hat;
hat = (o, r) => {
  if (o.hat === 'mian') { // emperor's flat board crown with bead strings
    let s = rect(-r * .34, -r * 1.25, r * .68, r * .4, '#1d1a22', 'rx="6"') + rect(-r * .95, -r * 1.42, r * 1.9, r * .2, '#1d1a22', 'rx="5" stroke="#f2c230" stroke-width="5"');
    for (let i = -3; i <= 3; i++) { const x = i * r * .27; s += stroke(`M${x},${-r * 1.24} L${x},${-r * .78}`, '#f2c230', 3); for (let k = 0; k < 3; k++) s += circ(x, -r * 1.12 + k * r * .15, r * .055, k % 2 ? '#d63a2f' : '#f2c230'); }
    return s;
  }
  if (o.hat === 'longguan') { // Northern-dynasties lacquered gauze "cage" cap
    const c = o.hatCol || '#1d1a22';
    let s = path(`M${-r * .62},${-r * .72} L${-r * .5},${-r * 1.55} Q0,${-r * 1.68} ${r * .5},${-r * 1.55} L${r * .62},${-r * .72} Z`, c, 'opacity=".88" stroke="#000" stroke-width="5"');
    for (let i = -2; i <= 2; i++) s += stroke(`M${i * r * .22},${-r * .76} L${i * r * .19},${-r * 1.55}`, '#4a4458', 3, 'opacity=".8"');
    s += stroke(`M${-r * .58},${-r * 1.1} L${r * .58},${-r * 1.1}`, '#4a4458', 3, 'opacity=".8"');
    s += stroke(`M${-r * .8},${-r * 1.0} L${r * .8},${-r * 1.0}`, '#c9a227', 7) + circ(r * .82, -r * 1.0, r * .07, '#c9a227');
    return s;
  }
  if (o.hat === 'nqhelm') { // iron helmet with neck flaps and red plume
    return path(`M${-r * 1.1},${r * .4} L${-r * 1.12},${-r * .2} Q${-r * 1.1},${-r * 1.15} 0,${-r * 1.18} Q${r * 1.1},${-r * 1.15} ${r * 1.12},${-r * .2} L${r * 1.1},${r * .4} L${r * .86},${r * .4} L${r * .84},${-r * .3} L${-r * .84},${-r * .3} L${-r * .86},${r * .4} Z`, '#5a6270', 'stroke="#2e333c" stroke-width="5"')
      + rect(-r * 1.12, -r * .44, r * 2.24, r * .16, '#8e2a22', 'rx="6" stroke="#4a1410" stroke-width="4"')
      + stroke(`M0,${-r * 1.18} L0,${-r * 1.45}`, '#2e333c', 10) + path(`M0,${-r * 1.45} Q${r * .6},${-r * 1.9} ${r * .95},${-r * 1.3} Q${r * .45},${-r * 1.55} 0,${-r * 1.35}Z`, '#d63a2f');
  }
  if (o.hat === 'band') // white mourning headband
    return rect(-r * 1.02, -r * .62, r * 2.04, r * .22, '#f7f4ee', 'rx="8" stroke="#cfc8bc" stroke-width="4"') + path(`M${r * .9},${-r * .55} L${r * 1.3},${-r * .2} L${r * 1.15},${-r * .1} L${r * .85},${-r * .45}Z`, '#f7f4ee', 'stroke="#cfc8bc" stroke-width="3"');
  return _hk_hat(o, r);
};

// ---------- beards ----------
const _hk_beard = beard;
beard = (o, r) => {
  const c = o.hairColor || '#1f1a1c';
  if (o.beard === 'stache')
    return path(`M0,${r * .3} Q${-r * .35},${r * .22} ${-r * .62},${r * .7} Q${-r * .3},${r * .38} 0,${r * .4} Q${r * .3},${r * .38} ${r * .62},${r * .7} Q${r * .35},${r * .22} 0,${r * .3}Z`, c)
      + path(`M${-r * .1},${r * .8} L0,${r * 1.15} L${r * .1},${r * .8}Z`, c);
  return _hk_beard(o, r);
};

// ---------- tears ----------
const _hk_head = head;
head = (o) => {
  let s = _hk_head(o);
  if (o.tears) { const t = o.t || 0; for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const q = ((t * 1.6 + i * .5 + (sx > 0 ? .25 : 0)) % 1); s += path('M0,-12 Q9,2 0,10 Q-9,2 0,-12Z', '#8fd3ff', `transform="translate(${sx * 38 + sx * q * 14},${-2 + q * 110}) scale(1.4)" opacity="${1 - q * .6}"`); } }
  return s;
};

// ---------- the paper owl kite + bamboo-mat wings (worn on the body) ----------
function owlHead(r = 95, o = {}) {
  let s = path(`M${-r * .85},${-r * .45} L${-r * .95},${-r * 1.35} L${-r * .3},${-r * .85}Z`, '#d6453a', 'stroke="#7a1f18" stroke-width="5"')
    + path(`M${r * .85},${-r * .45} L${r * .95},${-r * 1.35} L${r * .3},${-r * .85}Z`, '#d6453a', 'stroke="#7a1f18" stroke-width="5"');
  s += circ(0, 0, r, '#f6ead0', 'stroke="#8a6a35" stroke-width="6"');
  for (const sx of [-1, 1]) {
    s += circ(sx * r * .42, -r * .08, r * .36, '#fff', `stroke="${o.dead ? '#3a2416' : '#d6453a'}" stroke-width="7"`);
    if (o.dead) s += stroke(`M${sx * r * .42 - 16},${-r * .08 - 16} l32,32 M${sx * r * .42 + 16},${-r * .08 - 16} l-32,32`, '#3a2416', 7);
    else s += circ(sx * r * .42, -r * .08, r * .14, '#1d1a1f') + circ(sx * r * .42 + 5, -r * .14, r * .05, '#fff');
  }
  s += path(`M${-r * .14},${r * .3} L${r * .14},${r * .3} L0,${r * .58}Z`, '#f2a93a', 'stroke="#a8682a" stroke-width="4"');
  s += stroke(`M${-r * .5},${r * .62} Q0,${r * .8} ${r * .5},${r * .62}`, '#e3c98e', 5);
  return s;
}
function kiteWing(side, flap = 0) { // side -1 left / 1 right; origin = shoulder
  let s = '';
  const f = (x, y) => `${side * x},${y}`;
  s += path(`M${f(0, 0)} L${f(430, -120)} Q${f(450, -60)} ${f(410, 20)} L${f(360, 110)} Q${f(330, 70)} ${f(290, 120)} Q${f(250, 80)} ${f(210, 140)} Q${f(170, 100)} ${f(130, 150)} Q${f(90, 110)} ${f(40, 150)} L${f(0, 80)} Z`, '#f6ead0', 'stroke="#8a6a35" stroke-width="6" stroke-linejoin="round"');
  for (let i = 0; i < 5; i++) { const x = 60 + i * 80; s += stroke(`M${f(x * .9, -x * .27 + 20)} L${f(x * .92 + 10, 110 - (i % 2) * 20)}`, i % 2 ? '#2e9a8a' : '#d6453a', 9, 'opacity=".85"'); }
  s += stroke(`M${f(0, 0)} L${f(440, -124)}`, '#8a5a2b', 12) + stroke(`M${f(20, 40)} L${f(380, 70)}`, '#a8783a', 6, 'opacity=".8"');
  return g(s, `rotate(${side * flap})`);
}
function kiteBack(o) {
  const t = o.t || 0;
  const flap = (o.kiteFlap || 0) * Math.sin(t * 9) + (o.wingUp || 0);
  let s = g(kiteWing(-1, -flap), 'translate(-50,-270)') + g(kiteWing(1, flap), 'translate(50,-270)');
  s += stroke('M0,-300 L0,-560', '#8a5a2b', 12);
  s += g(owlHead(92, { dead: o.owlDead }), 'translate(0,-640)');
  return s;
}
function matWing(side, flap = 0) {
  const f = (x, y) => `${side * x},${y}`;
  let s = path(`M${f(10, -40)} L${f(300, -150)} L${f(330, 60)} L${f(30, 130)} Z`, '#d9b36a', 'stroke="#8a6a35" stroke-width="6"');
  for (let i = 1; i < 6; i++) { const k = i / 6; s += stroke(`M${f(10 + 290 * k, -40 - 110 * k)} L${f(30 + 300 * k, 130 - 70 * k)}`, '#b8913f', 5); }
  for (let i = 1; i < 4; i++) { const k = i / 4; s += stroke(`M${f(10 + 20 * k, -40 + 170 * k)} L${f(300 + 30 * k, -150 + 210 * k)}`, '#b8913f', 4, 'opacity=".7"'); }
  return g(s, `rotate(${side * flap})`);
}
const _hk_body = body;
body = (o) => {
  let pre = '';
  const t = o.t || 0;
  if (o.kite) pre += kiteBack(o);
  if (o.mats) { const flap = (o.kiteFlap || 0) * Math.sin(t * 11) + (o.wingUp || 0); pre += g(matWing(-1, -flap), 'translate(-50,-250)') + g(matWing(1, flap), 'translate(50,-250)'); }
  let s = pre + _hk_body(o);
  if (o.kite || o.mats) s += stroke('M-62,-292 L50,-150 M62,-292 L-50,-150', '#c9302c', 11) + circ(0, -222, 12, '#c9302c');
  return s;
};

function crumpledKite(x, y, s = 1, rot = 0) { // a broken paper owl lying flat
  let k = g(kiteWing(-1, 30), 'translate(-30,0) scale(.7,.45)') + g(kiteWing(1, -18), 'translate(30,0) scale(.6,.4)');
  k += g(owlHead(70, { dead: true }), 'translate(0,-40) rotate(-20)');
  return g(ell(0, 30, 260, 26, '#000', 'opacity=".18"') + k, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function fish(x, y, s = 1, col = '#8fb0c4', rot = 0) {
  return g(path('M-70,0 Q-20,-40 40,-10 L80,-36 L74,0 L80,36 L40,10 Q-20,40 -70,0Z', col, `stroke="${shade(col, -.35)}" stroke-width="5"`) + circ(-42, -6, 6, '#1d1a1f') + stroke('M-20,-20 Q-10,0 -20,20', shade(col, -.3), 4), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}

// ---------- scenery helpers ----------
function cnRoof(w, h, col = '#2f4a4a', edge = '#1f3333') {
  return path(`M${-w / 2 - 70},${-20} Q${-w / 2 - 40},${-10} ${-w / 2 + 10},${-36} Q${-w / 4},${-h * .7} ${-w / 4},${-h} L${w / 4},${-h} Q${w / 4},${-h * .7} ${w / 2 - 10},${-36} Q${w / 2 + 40},${-10} ${w / 2 + 70},${-20} Q${w / 2 + 40},${10} ${w / 2},${8} L${-w / 2},${8} Q${-w / 2 - 40},${10} ${-w / 2 - 70},${-20}Z`, col, `stroke="${edge}" stroke-width="6"`)
    + rect(-w / 4 - 30, -h - 16, w / 2 + 60, 22, edge, 'rx="8"') + path(`M${-w / 4 - 30},${-h - 16} q-30,-30 -10,-50 q6,26 30,30Z`, '#f2c230') + path(`M${w / 4 + 30},${-h - 16} q30,-30 10,-50 q-6,26 -30,30Z`, '#f2c230')
    + Array.from({ length: 9 }, (_, i) => stroke(`M${(i - 4) * w / 9},4 L${(i - 4) * w / 20},${-h + 6}`, edge, 3, 'opacity=".5"')).join('');
}
function cnHall(x, y, s = 1, o = {}) {
  let h = rect(-330, -20, 660, 40, '#c9bfae', 'stroke="#9a8f7c" stroke-width="5"');
  h += rect(-280, -300, 560, 280, '#f1e4c8');
  for (let i = 0; i < 4; i++) { const xx = -250 + i * 145; h += rect(xx, -280, 110, 240, '#e6cf98', 'stroke="#8a5a2b" stroke-width="5"'); for (let k = 1; k < 4; k++) h += stroke(`M${xx + k * 27.5},-280 L${xx + k * 27.5},-40`, '#8a5a2b', 3); }
  for (const xx of [-290, -140, 120, 270]) h += rect(xx, -320, 22, 300, '#c9302c', 'stroke="#8e1f1b" stroke-width="4"');
  h += rect(-310, -340, 620, 30, '#c9302c') + rect(-310, -324, 620, 8, '#f2c230');
  h += g(cnRoof(640, 170, o.roof || '#2f4a4a', o.roofEdge || '#1f3333'), 'translate(0,-336)');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function karst(x, y, s = 1, col = '#5f9a7a', hi = '#79b592') {
  return g(path('M-230,0 Q-220,-180 -120,-300 Q-60,-380 0,-390 Q70,-380 110,-290 Q170,-160 230,0Z', col) + path('M0,-390 Q70,-380 110,-290 Q170,-160 230,0 L60,0 Q80,-200 0,-390Z', '#000', 'opacity=".08"') + path('M-120,-300 Q-60,-380 0,-390 Q-40,-330 -70,-250Z', hi, 'opacity=".7"'), `translate(${x},${y}) scale(${s})`);
}
function karstRange(y, s, cols, seed = 4, n = 6, px = 0) { const R = rng(seed); let o = ''; for (let i = 0; i < n; i++) o += karst(-60 + i * (W + 120) / (n - 1) + (R() - .5) * 80 + px, y, s * (.7 + R() * .5), cols[i % cols.length][0], cols[i % cols.length][1]); return o; }
function cnBanner(x, y, s = 1, col = '#c9302c', txt = '齊', t = 0) {
  const w = Math.sin(t * 3 + x) * 10;
  return g(stroke('M0,0 L0,-420', '#5e3517', 12) + path(`M6,-420 L${170 + w},${-410} Q${150 + w},-345 ${170 + w},-280 L6,-290Z`, col, `stroke="${shade(col, -.3)}" stroke-width="5"`) + (txt ? `<text x="${86 + w / 2}" y="-326" text-anchor="middle" font-family="Anton" font-size="62" fill="#fff6d8">${txt}</text>` : ''), `translate(${x},${y}) scale(${s})`);
}
function latticeWall(y0, y1, base = '#8e2a22', panel = '#e9c873', line = '#a8452a') {
  let s = rect(-200, y0, W + 400, y1 - y0, base);
  for (let x = -120; x < W + 120; x += 240) {
    s += rect(x + 30, y0 + 40, 180, y1 - y0 - 80, panel, `stroke="${line}" stroke-width="6"`);
    for (let k = 1; k < 4; k++) s += stroke(`M${x + 30 + k * 45},${y0 + 40} L${x + 30 + k * 45},${y1 - 40}`, line, 4);
    for (let yy = y0 + 100; yy < y1 - 40; yy += 70) s += stroke(`M${x + 30},${yy} L${x + 210},${yy}`, line, 4);
  }
  return s;
}
function pillar(x, y0, y1, w = 70) { return rect(x - w / 2, y0, w, y1 - y0, '#c9302c', 'stroke="#7e1a16" stroke-width="6"') + rect(x - w / 2 - 10, y1 - 30, w + 20, 30, '#f2c230') + rect(x - w / 2 - 10, y0, w + 20, 30, '#f2c230') + rect(x - w / 2 + 10, y0 + 30, 12, y1 - y0 - 60, '#fff', 'opacity=".15"'); }
function throne(x, y, s = 1) {
  return g(rect(-330, -40, 660, 40, '#3a1a1a') + rect(-300, -80, 600, 40, '#5a2424')
    + rect(-240, -560, 480, 480, '#2a2a3a', 'stroke="#c9a227" stroke-width="14"') + path('M-230,-180 Q-150,-420 -60,-250 Q0,-480 90,-250 Q160,-380 230,-180Z', '#4a5a6a') + circ(140, -430, 50, '#e8352b')
    + rect(-150, -330, 300, 250, '#7e1a16', 'rx="16" stroke="#3a0a08" stroke-width="8"') + rect(-190, -230, 40, 150, '#c9a227', 'rx="10"') + rect(150, -230, 40, 150, '#c9a227', 'rx="10"'), `translate(${x},${y}) scale(${s})`);
}
function railing(y, x0 = -200, x1 = W + 200, gap = null) { // red wooden balustrade, origin = floor line
  let s = '';
  const seg = (a, b) => rect(a, y - 170, b - a, 20, '#c9302c', 'stroke="#7e1a16" stroke-width="5"') + rect(a, y - 70, b - a, 16, '#c9302c', 'stroke="#7e1a16" stroke-width="4"');
  if (gap) s += seg(x0, gap[0]) + seg(gap[1], x1); else s += seg(x0, x1);
  for (let x = x0; x <= x1; x += 120) { if (gap && x > gap[0] - 10 && x < gap[1] + 10) continue; s += rect(x - 14, y - 190, 28, 190, '#b8302b', 'stroke="#7e1a16" stroke-width="5"') + circ(x, y - 196, 18, '#f2c230', 'stroke="#b88a12" stroke-width="4"'); }
  return s;
}
function roofField(y0, y1, offs = 0, seed = 21, o = {}) { // city seen from far above: rows of little roofs in perspective, scrollable
  const R = rng(seed); let s = rect(-200, y0, W + 400, y1 - y0 + 400, o.ground || '#cdb98c');
  const rows = o.rows || 7;
  for (let r = 0; r < rows; r++) {
    const k = r / (rows - 1), y = y0 + Math.pow(k, 1.5) * (y1 - y0), sc = (o.s0 ?? .12) + k * (o.s1 ?? .32), gap = 420 * sc + 40;
    const shift = ((offs * (0.4 + k)) % gap + gap) % gap;
    s += stroke(`M-200,${y + 30 * sc} L${W + 200},${y + 30 * sc}`, '#b8a274', 4 + k * 6);
    for (let x = -gap + shift - 200; x < W + 200; x += gap) {
      const col = ['#3f5a5a', '#4f6a6a', '#5a4a3a', '#4a5560'][Math.floor(R() * 4)];
      s += g(rect(-140, 0, 280, 90, '#efe2c6', 'stroke="#c9b58c" stroke-width="4"') + cnRoof(300, 70, col, shade(col, -.35)), `translate(${x + (R() - .5) * 20},${y}) scale(${sc})`);
    }
  }
  return s;
}
function phoenixTower(x, y, s = 1, o = {}) { // Golden Phoenix Terrace: rammed-earth platform + 3-tier pavilion; origin = bottom centre
  let h = path('M-300,0 L-220,-620 L220,-620 L300,0Z', '#b8955f', 'stroke="#7a5a2f" stroke-width="8"');
  for (let i = 1; i < 9; i++) { const yy = -i * 68, k = i / 9; h += stroke(`M${-300 + 80 * k},${yy} L${300 - 80 * k},${yy}`, '#9a7a48', 4, 'opacity=".7"'); }
  h += path('M-60,0 L-40,-620 L40,-620 L60,0Z', '#a8854f', 'stroke="#7a5a2f" stroke-width="5"');
  for (let i = 1; i < 16; i++) h += stroke(`M${-60 + i * 1.3},${-i * 39} L${60 - i * 1.3},${-i * 39}`, '#7a5a2f', 3);
  h += rect(-250, -650, 500, 34, '#c9302c', 'stroke="#7e1a16" stroke-width="5"');
  h += cnHall(0, -650, .62, { roof: '#2f4a4a' });
  h += g(rect(-140, -160, 280, 160, '#f1e4c8', 'stroke="#8a5a2b" stroke-width="5"') + rect(-120, -150, 22, 150, '#c9302c') + rect(98, -150, 22, 150, '#c9302c') + g(cnRoof(300, 110), 'translate(0,-160)'), 'translate(0,-930)');
  h += g(rect(-80, -120, 160, 120, '#f1e4c8', 'stroke="#8a5a2b" stroke-width="5"') + g(cnRoof(180, 90), 'translate(0,-120)'), 'translate(0,-1190)');
  // golden phoenix on the ridge
  h += g(path('M-50,0 Q-30,-60 10,-70 Q40,-100 60,-60 Q30,-50 30,-20 Q70,-30 90,-70 Q90,-10 40,10 Z', '#f2c230', 'stroke="#b88a12" stroke-width="5"') + circ(48, -72, 5, '#3a2416'), 'translate(0,-1410)');
  if (o.glow) h += circ(0, -1440, 60, '#fff6c8', 'opacity=".35"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function cityWallFar(y, s = 1, col = '#8d7f6a') { // long city wall seen from a distance, origin = ground line
  let w = rect(-200, y - 90 * s, W + 400, 90 * s, col, `stroke="${shade(col, -.3)}" stroke-width="4"`);
  for (let x = -200; x < W + 200; x += 60 * s) w += rect(x, y - 110 * s, 34 * s, 22 * s, col, `stroke="${shade(col, -.3)}" stroke-width="3"`);
  return w;
}
function cloudBand(t, speed = 60, y0 = 0, seed = 3, n = 6, col = '#fbf3e6', sc = 1) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const span = W + 700, x = ((R() * span - t * speed * (.6 + R() * .6)) % span + span) % span - 350, y = y0 + R() * 1500; s += cloud(x, y, (.6 + R() * .8) * sc, col); }
  return s;
}
function windLines(t, n = 9, seed = 5, col = '#ffffff') {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const y = 200 + R() * 1500, sp = 900 + R() * 900, len = 160 + R() * 240, x = ((R() * 2000 - t * sp) % 2000 + 2000) % 2000 - 300; s += stroke(`M${x},${y} q${len / 2},-20 ${len},0`, col, 7, 'opacity=".55"'); }
  return s;
}

// ---------- backgrounds ----------
BG.ye_city = (t, o = {}) => { // Ye, capital of Northern Qi, with the giant terrace
  let s = sky([[0, '#8fc6e0'], [.5, '#f3dcc0'], [1, '#f6e6c8']]);
  s += sun(840, 360, 150, '#e8352b');
  s += cloud(220, 300, 1) + cloud(900, 560, .7);
  s += karstRange(1000, 1.0, [['#b7c6c9', '#cbd7d9'], ['#a8bcc0', '#bfd0d3']], 3, 6);
  s += roofField(980, 1880, 0, 21, { rows: 7 });
  s += cityWallFar(1000, 1.2);
  s += phoenixTower(o.towerX ?? 540, o.towerY ?? 1500, o.towerS ?? .78);
  if (o.kiteDot) { const k = clamp((t - o.kiteDot) / 3); s += g(owlHead(30) + stroke('M-90,40 L90,40', '#8a5a2b', 6) + path('M-90,40 L0,30 L90,40 L0,70Z', '#f6ead0', 'stroke="#8a6a35" stroke-width="3"'), `translate(${540 + k * 480},${360 - Math.sin(k * 3) * 60}) scale(.8)`); }
  return s;
};
BG.tower_top = (t, o = {}) => { // up on the terrace: city far below, red balustrade, platform
  let s = sky([[0, o.dusk ? '#e98a5a' : '#8fc6e0'], [.45, o.dusk ? '#f6c08a' : '#dcebf0'], [1, '#f3e6c8']]);
  s += sun(o.dusk ? 540 : 860, o.dusk ? 700 : 330, 140, o.dusk ? '#f5d36a' : '#e8352b');
  s += cloud(200, 380, .9) + cloud(880, 620, .7);
  s += karstRange(980, .7, [['#b7c6c9', '#cbd7d9']], 5, 7);
  s += roofField(960, 1420, 0, 11, { rows: 6, s0: .06, s1: .18 });
  s += cityWallFar(985, .6);
  s += rect(-200, 1420, W + 400, 600, '#a8783a') + rect(-200, 1420, W + 400, 24, '#7a5228');
  for (let i = 0; i < 9; i++) s += stroke(`M${-200 + i * 200},1444 L${-500 + i * 290},1920`, '#8a5e2c', 5, 'opacity=".7"');
  for (let i = 0; i < 4; i++) s += stroke(`M-200,${1520 + i * i * 40 + i * 60} L${W + 200},${1520 + i * i * 40 + i * 60}`, '#8a5e2c', 4, 'opacity=".5"');
  s += railing(1440, -200, W + 200, o.gap ? [380, 700] : null);
  if (o.pillars !== false) s += pillar(40, -100, 1440, 80) + pillar(1040, -100, 1440, 80) + rect(-200, -100, W + 400, 70, '#7e1a16') + rect(-200, -40, W + 400, 14, '#f2c230');
  if (o.banners) s += cnBanner(170, 1290, .75, '#1d1a22', '齊', t) + cnBanner(820, 1290, .75, '#1d1a22', '齊', t);
  return s;
};
BG.tower_side = (t, o = {}) => { // side view: the terrace wall and the long drop
  let s = sky([[0, '#8fc6e0'], [.6, '#e2eef0'], [1, '#f3e6c8']]);
  s += cloud(760, 300, 1) + cloud(940, 900, .7);
  s += karstRange(1500, .9, [['#b7c6c9', '#cbd7d9']], 9, 6);
  s += cityWallFar(1700, 1.4) + rect(-200, 1700, W + 400, 400, '#cdb98c') + stroke('M-200,1700 L1280,1700', '#9a865a', 8);
  // the terrace: rammed earth wall on the left
  s += path('M-200,640 L560,640 L640,1720 L-200,1720Z', '#b8955f', 'stroke="#7a5a2f" stroke-width="8"');
  for (let i = 1; i < 16; i++) { const yy = 640 + i * 68; s += stroke(`M-200,${yy} L${560 + (yy - 640) * .074},${yy}`, '#9a7a48', 4, 'opacity=".7"'); }
  s += rect(-200, 600, 790, 44, '#c9302c', 'stroke="#7e1a16" stroke-width="5"');
  s += railing(600, -200, 300, null);
  return s;
};
BG.qi_court = (t, o = {}) => { // Northern Qi throne hall: dark lacquer, red pillars
  let s = rect(-200, -200, W + 400, H + 400, '#2a1414');
  s += latticeWall(180, 1280, '#4a1a16', o.yuan ? '#e9c873' : '#c9a55a', '#6a2a1e');
  s += rect(-200, 120, W + 400, 70, '#5e1a16') + rect(-200, 150, W + 400, 12, '#f2c230');
  for (let i = 0; i < 16; i++) s += circ(-160 + i * 90, 135, 12, '#f2c230');
  if (o.throne !== false) s += throne(540, 1300, .95);
  s += pillar(70, 160, 1300) + pillar(1010, 160, 1300);
  const txt = o.yuan ? '元' : '齊', col = o.yuan ? '#2e9a8a' : '#1d1a22';
  s += cnBanner(170, 1000, .9, col, txt, t) + g(cnBanner(0, 0, .9, col, '', t), 'translate(910,1000) scale(-1,1)');
  s += rect(-200, 1280, W + 400, H, '#6a2a1e') + rect(-200, 1280, W + 400, 20, '#2a1414');
  for (let i = 0; i < 8; i++) s += stroke(`M${-200 + i * 220},1300 L${-700 + i * 330},1920`, '#4a1a14', 5, 'opacity=".7"');
  if (o.lanterns !== false) s += lantern(250, 360, .9, t) + lantern(830, 360, .9, t);
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#0c0820', `opacity="${o.dark}"`);
  return s;
};
BG.zhang_river = (t, o = {}) => { // the river outside Ye at dusk
  let s = sky([[0, '#3a2a4a'], [.5, '#a8506a'], [1, '#e8906a']]);
  s += sun(540, 980, 190, '#f5b86a');
  s += karstRange(1020, 1.0, [['#5a3a5a', '#6a4a6a'], ['#4a3050', '#5a3a5a']], 2, 6);
  s += rect(-200, 1000, W + 400, 140, '#6a5a4a');
  s += rect(-200, 1120, W + 400, H, '#3d4f6a');
  for (let i = 0; i < 9; i++) { const y = 1180 + i * i * 12 + i * 50, x = ((i * 173 + t * 40) % 1400) - 200; s += stroke(`M${x},${y} q60,-14 120,0 q60,14 120,0`, '#8aa0c0', 6, 'opacity=".5"'); }
  s += path('M-200,1120 L1280,1120 L1280,1140 L-200,1140Z', '#2e3a52');
  if (o.ripples) for (let i = 0; i < 3; i++) { const q = ((t - (o.ripples || 0)) * .8 + i * .33) % 1; if (t < o.ripples) break; s += ell(540, 1420, 80 + q * 380, 20 + q * 90, 'none', `stroke="#c8d8f0" stroke-width="7" opacity="${(1 - q) * .8}"`); }
  for (let i = 0; i < 10; i++) { const x = -80 + i * 40; s += stroke(`M${x},1920 Q${x + 10},1760 ${x + Math.sin(t * 2 + i) * 12},1600`, '#3a4a2a', 10); }
  for (let i = 0; i < 10; i++) { const x = 900 + i * 40; s += stroke(`M${x},1920 Q${x - 10},1760 ${x + Math.sin(t * 2 + i) * 12},1620`, '#3a4a2a', 10); }
  return s;
};
BG.fish_market = (t, o = {}) => { // street market in Ye
  let s = sky([[0, '#9fd0e6'], [.6, '#e9f0e0'], [1, '#f3ead0']]);
  s += cloud(260, 260, 1) + cloud(860, 380, .8);
  for (let i = 0; i < 4; i++) s += g(rect(-170, -260, 340, 260, '#efe2c6', 'stroke="#c9b58c" stroke-width="5"') + rect(-50, -160, 100, 160, '#6b4027') + g(cnRoof(360, 100, '#3f5a5a', '#26393a'), 'translate(0,-260)'), `translate(${60 + i * 330},1100) scale(.9)`);
  s += rect(-200, 1100, W + 400, H, '#cfc3a8');
  for (let i = 0; i < 8; i++) s += stroke(`M-200,${1140 + i * i * 14 + i * 40} L1280,${1140 + i * i * 14 + i * 40}`, '#b8ac90', 4);
  // stall: awning + table of fish
  s += rect(140, 780, 800, 60, '#c9302c', 'stroke="#7e1a16" stroke-width="6"');
  for (let i = 0; i < 8; i++) s += path(`M${140 + i * 100},840 l50,40 l50,-40Z`, i % 2 ? '#f2e6c8' : '#c9302c', 'stroke="#7e1a16" stroke-width="4"');
  s += stroke('M160,840 L160,1340 M920,840 L920,1340', '#6b4027', 18);
  return s;
};
function fishTable(t, flies = false) {
  let s = rect(140, 1340, 800, 46, '#8a5a2b', 'stroke="#5e3517" stroke-width="6"') + rect(170, 1386, 34, 200, '#6b4027') + rect(876, 1386, 34, 200, '#6b4027');
  const cols = ['#8fb0c4', '#a8c0a0', '#c4a88f'];
  for (let i = 0; i < 6; i++) s += fish(230 + i * 125, 1310 - (i % 2) * 18, .95, cols[i % 3], (i % 2 ? -8 : 8));
  for (let i = 0; i < 4; i++) s += fish(290 + i * 160, 1270, .85, cols[(i + 1) % 3], i % 2 ? 6 : -6);
  if (flies) s += particles(t, 'flies', 5, 4, { cx: 540, cy: 1200, spread: 500 });
  return s;
}
BG.cell = (t, o = {}) => { // stone prison cell, light from a barred window
  let s = rect(-200, -200, W + 400, H + 400, '#2a3046');
  const R = rng(5);
  for (let r = 0; r < 14; r++) for (let i = -1; i < 7; i++) s += rect(i * 180 + (r % 2) * 90, 100 + r * 90, 172, 84, ['#353c56', '#30364e', '#3a415c'][Math.floor(R() * 3)], 'rx="10"');
  s += rect(380, 260, 320, 280, '#1a1e2e', 'stroke="#14172a" stroke-width="10"') + rect(390, 270, 300, 260, '#c8dcef');
  for (let i = 1; i < 5; i++) s += rect(380 + i * 64 - 8, 270, 16, 260, '#2a2f40');
  s += path('M390,530 L690,530 L980,1920 L100,1920Z', '#fff8d8', 'opacity=".12"');
  s += rect(-200, 1380, W + 400, H, '#1f2436') + stroke('M-200,1380 L1280,1380', '#14172a', 10);
  for (let i = 0; i < 26; i++) { const x = 60 + R() * 960, y = 1420 + R() * 460; s += stroke(`M${x},${y} l${30 + R() * 30},${-6 + R() * 12}`, '#b8a060', 5, 'opacity=".7"'); }
  return s;
};
function cellBars() { let s = ''; for (let i = 0; i < 8; i++) s += rect(20 + i * 150, -200, 30, 2400, '#4a3a2a', 'stroke="#2a1d14" stroke-width="6"'); return s + rect(-200, 260, W + 400, 34, '#4a3a2a', 'stroke="#2a1d14" stroke-width="6"'); }
BG.sky_fly = (t, o = {}) => { // up in the air above the city; o.speed scrolls the ground
  let s = sky([[0, '#5fa8d6'], [.5, '#a8d4ea'], [1, '#e6f0e6']]);
  s += sun(860, 260, 120, '#e8352b');
  s += cloudBand(t, 80, 100, 8, 5, '#ffffff', 1.1);
  if (o.ground !== false) {
    const y0 = o.groundY ?? 1300, scroll = t * (o.speed ?? 260);
    if (o.fields) {
      s += rect(-200, y0, W + 400, H, '#9ccf6b');
      for (let i = 0; i < 12; i++) { const x = ((i * 220 - scroll * .8) % 2640 + 2640) % 2640 - 400; s += rect(x, y0 + 60 + (i % 3) * 140, 200, 120, ['#b5dc85', '#8cc05a', '#d6c86a'][i % 3], 'stroke="#7aa04a" stroke-width="4"'); }
    } else s += roofField(y0, H + 60, -scroll, 31, { rows: 6, s0: .14, s1: .34 });
  }
  s += cloudBand(t, 160, 300, 3, 3, '#ffffff', 1.6);
  return s;
};
BG.fields = (t, o = {}) => { // outside the walls: the place he landed
  let s = sky([[0, '#8fc6e0'], [.6, '#e9f0e0'], [1, '#f3ead0']]);
  s += cloud(240, 300, 1) + cloud(860, 460, .8);
  s += karstRange(1060, .9, [['#9ab9c6', '#b7d0da']], 6, 6);
  s += cityWallFar(1080, .8) + phoenixTower(o.towerX ?? 820, 1080, .3);
  s += ground(1080, '#9ccf6b', '#b5dc85');
  for (let i = 0; i < 6; i++) s += stroke(`M-200,${1160 + i * i * 22 + i * 40} L1280,${1150 + i * i * 22 + i * 40}`, '#8cc05a', 6, 'opacity=".7"');
  const R = rng(4); for (let i = 0; i < 30; i++) { const x = R() * W, y = 1150 + R() * 760; s += stroke(`M${x},${y} l-6,-22 M${x + 8},${y} l4,-24`, '#6a9a3a', 4); }
  return s;
};
BG.funeral = (t, o = {}) => { // grey palace courtyard hung with white banners
  let s = sky([[0, '#9aa3ad'], [1, '#d8dcdf']]);
  s += cloud(240, 300, 1.1, '#eef0f2') + cloud(840, 420, .9, '#eef0f2');
  s += cnHall(540, 1120, 1.05, { roof: '#3a3f48', roofEdge: '#22262e' });
  for (let i = 0; i < 4; i++) { const x = 90 + i * 300, w = Math.sin(t * 2 + i) * 8; s += stroke(`M${x},1200 L${x},420`, '#6b5a44', 12) + path(`M${x + 6},440 L${x + 90 + w},450 L${x + 84 + w},980 L${x + 6},960Z`, '#f7f4ee', 'stroke="#cfc8bc" stroke-width="5"'); }
  s += rect(-200, 1120, W + 400, H, '#bdb8ae');
  for (let i = 0; i < 7; i++) s += stroke(`M-200,${1160 + i * i * 14 + i * 40} L1280,${1160 + i * i * 14 + i * 40}`, '#a8a398', 4);
  return s;
};
BG.history = (t, o = {}) => { // old book page (Zizhi Tongjian vibe)
  let s = rect(-200, -200, W + 400, H + 400, '#3a2416');
  s += rect(60, 120, 960, 1680, '#f1e2bd', 'stroke="#c9a35a" stroke-width="10" rx="10"');
  for (let c = 0; c < 9; c++) { const x = 940 - c * 100; for (let i = 0; i < 14; i++) { if ((c * 7 + i * 3) % 11 === 0) continue; s += rect(x - 26, 200 + i * 110, 52, 70, '#3a2416', `rx="6" opacity="${.12 + ((c + i) % 3) * .05}"`); } }
  s += circ(160, 1660, 70, '#c9302c', 'opacity=".85"') + rect(122, 1622, 76, 76, 'none', 'stroke="#f1e2bd" stroke-width="8"');
  return s;
};

// =====================================================================
// Cast
// =====================================================================
const HERO = { outfit: 'kimono', pattern: 'none', hair: 'topknot', robe: '#2e9a8a', belt: '#f2c230', collar: '#f3e6c0' };
const HERO_KITE = { ...HERO, kite: 1 };
const HERO_PRISON = { ...HERO, robe: '#6f8a84', belt: '#5a5040', collar: '#cfc6b0' };
const EMPEROR = { outfit: 'kimono', pattern: 'none', hair: 'topknot', hat: 'mian', beard: 'stache', robe: '#1d1a22', belt: '#f2c230', collar: '#c9302c' };
const OLDYUAN = { outfit: 'kimono', pattern: 'none', hair: 'short', hat: 'longguan', hairColor: '#efeae0', browColor: '#f4f1ea', beard: 'monk', robe: '#6a3f9a', belt: '#c9a227', collar: '#f3e6c0' };
const GUARD = { outfit: 'armor', hair: 'short', hat: 'nqhelm', beard: 'stache', robe: '#8e2a22', robe2: '#5a6270', belt: '#3a3a44' };
const YUAN = (robe, extra = {}) => ({ outfit: 'kimono', pattern: 'none', hair: 'topknot', hat: 'longguan', robe, belt: '#c9a227', collar: '#f3e6c0', ...extra });
const LADY = (robe, extra = {}) => ({ outfit: 'dress', hair: 'updo', robe, pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c', ...extra });
const PRIS = (robe, extra = {}) => ({ outfit: 'rags', hair: 'topknot', robe, belt: '#6b5a44', ...extra });
const MOURN = (extra = {}) => ({ outfit: 'whiterobe', hair: 'topknot', hat: 'band', pattern: 'none', robe: '#efe9dc', ...extra });

window.STORY = {
  title: 'The Human Kite',
  musicFlavor: 'china',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO_KITE, yuan: HERO, prisoner: HERO_PRISON, emperor: EMPEROR, oldyuan: OLDYUAN,
    guard: GUARD, guard2: { ...GUARD, robe: '#5a3a1a', beard: null },
    y1: YUAN('#3f6fb5', { beard: 'stache' }), y2: LADY('#d6334a'), y3: YUAN('#d97a1e'), y4: LADY('#7e4fb0', { hair: 'buns' }),
    p1: PRIS('#8a7a5a', { mats: 1 }), p2: PRIS('#7a6a6a', { mats: 1, hair: 'short', beard: 'full' }), p3: PRIS('#6a7a6a', { kite: 1 }),
    vendor: { outfit: 'tunic', hair: 'topknot', hat: 'straw', robe: '#7a5c3e', belt: '#3e2c1c' },
    buyer: LADY('#2e8b57', { pattern: 'none' }), buyer2: { outfit: 'kimono', pattern: 'none', hair: 'topknot', robe: '#b8302b', belt: '#3e2c1c' },
    m1: MOURN(), m2: MOURN({ beard: 'stache' }), m3: MOURN(), m4: MOURN({ hair: 'short', beard: 'full' }), m5: MOURN(),
  },
  captions: {
    skip: ['The Human Kite'],
    red: ['you have to live one', 'so cooked', 'paper bird', "last guy didn't", 'used to rule everything', 'kill all of them', 'thanks for the tip', 'Seven hundred', 'in the river', 'eat fish', 'Can people fly', { p: 'Nope', all: true }, 'paper owl', 'wind catches you', 'flying', 'Alive', 'only one', 'no food', 'prison floor', 'dies too', 'sheds a tear', 'Yuan Huangtou'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Human Kite-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE HUMAN KITE', halo: true, bg: '#6e1a1a', char: { ...HERO_KITE, expr: 'scared', pose: 'armsUp' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout'], pattern: 'none', thin: .3, expr: 'scared' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'kimono', pattern: 'none', robe: '#2e8b7a', expr: 'sick' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'tunic', hair: 'short', expr: 'grimace' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'whiterobe', hair: 'bob', expr: 'smug', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'armor', hair: 'curly', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE NODDING GRANDPA', char: { outfit: 'kimono', pattern: 'none', hair: 'short', hairColor: '#efeae0', beard: 'monk', robe: '#6a3f9a', expr: 'happy' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Human Kite-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: .92, s1: .96, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1260, s: 1.0, pose: 'armsUp', expr: 'scared', kiteFlap: 4,
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE HUMAN', 'KITE'], y: 1250, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're on top of a giant tower", bg: 'tower_top', bgo: { gap: true }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [{ id: 'yuan', x: 540, y: 1720, s: 1.25, expr: 'worried', look: 1, shiver: 1.5,
        keys: [{ at: 'strapped', kite: 1, expr: 'scared' }, { at: 'strapped', fx: 'squash', dur: .3 }, { at: 'paper bird', wingUp: 8, dur: .3 }] }],
      sfx: [{ at: 'tower', name: 'whoosh', gain: -6 }, { at: 'strapped', name: 'pop' }, { at: 'paper bird', name: 'whoosh_fast', gain: -6 }],
    },
    { at: 'The emperor waves', bg: 'tower_top', bgo: { banners: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [
        { id: 'emperor', x: 330, y: 1840, s: 1.45, expr: 'happy', pose: 'wave', talk: true, keys: [{ at: 'fly$', talk: false }, { at: 'fly', fx: 'hop', dur: .3, amp: 25 }] },
        { id: 'hero', x: 900, y: 1820, s: 1.15, expr: 'scared', look: -1, z: 0 }],
      overlays: [{ type: 'bubble', at: 'fly', until: 'But the last', text: 'FLY.', x: 330, y: 700 }],
    },
    { at: 'But the last guy', bg: 'tower_side', cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [{ id: 'hero', x: 360, y: 600, s: .55, expr: 'shocked', lookY: 1, look: 1, z: 1 }],
      front: (t) => crumpledKite(800, 1760, .9, -6),
      sfx: [{ at: "didn't", name: 'sad', gain: -6 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'China', bg: 'ye_city', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      overlays: [{ type: 'location', title: 'CHINA', sub: '1,500 YEARS AGO', y: 170 }],
    },
    { at: 'Your family used to rule', bg: 'qi_court', bgo: { yuan: true, throne: true },
      cam: { s0: 1.0, s1: 1.06, oy: 1250 },
      actors: [
        { id: 'y2', x: 130, y: 1760, s: 1.05, expr: 'happy' },
        { id: 'y1', x: 330, y: 1800, s: 1.15, expr: 'smug', z: 1 },
        { id: 'y3', x: 760, y: 1800, s: 1.15, expr: 'happy', z: 1 },
        { id: 'y4', x: 950, y: 1760, s: 1.05, expr: 'smug' },
        { id: 'yuan', x: 545, y: 1860, s: 1.3, expr: 'happy', pose: 'hips', z: 2, keys: [{ at: 'Yuan', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'Your name', text: 'YUAN 元', size: 130, y: 170 }],
      sfx: [{ at: 'everything', name: 'sparkle', gain: -6 }],
    },
    { at: 'Then a new family', bg: 'qi_court', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [
        { id: 'emperor', x: 540, y: 1520, s: 1.1, expr: 'smug', pose: 'hips', opacity: 0, keys: [{ at: 'grabs', opacity: 1, dur: .2 }, { at: 'throne', fx: 'squash', dur: .3 }] },
        { id: 'guard', x: 160, y: 1860, s: 1.25, expr: 'angry', z: 3 },
        { id: 'guard2', x: 920, y: 1860, s: 1.25, expr: 'angry', flip: true, z: 3 }],
      sfx: [{ at: 'grabs', name: 'whoosh_big', gain: -4 }, { at: 'throne', name: 'gong', gain: -8 }],
    },
    { at: 'And the new emperor is nervous', bg: 'qi_court', bgo: { dark: .25 },
      cam: { s0: 1.3, s1: 1.38, oy: 950 },
      actors: [{ id: 'emperor', x: 540, y: 1900, s: 1.6, expr: 'worried', shiver: 3, sweat: true, look: -1, keys: [{ at: 'nervous', look: 1, dur: .2 }] }],
      sfx: [{ at: 'nervous', name: 'tick', gain: -4 }],
    },
    { at: 'He asks an old man', bg: 'qi_court', bgo: { throne: false },
      cam: { s0: 1.05, s1: 1.12, oy: 1150 },
      actors: [
        { id: 'emperor', x: 280, y: 1840, s: 1.35, expr: 'neutral', pose: 'point', talk: true, keys: [{ at: 'come back$', talk: false }] },
        { id: 'oldyuan', x: 790, y: 1840, s: 1.35, expr: 'worried', flip: true }],
      overlays: [{ type: 'bubble', at: 'how do dead', until: 'The old man', text: 'HOW DO<br>DYNASTIES<br>COME BACK?', x: 330, y: 760 }],
    },
    { at: 'The old man says', bg: 'qi_court', bgo: { throne: false },
      cam: { s0: 1.3, s1: 1.36, oy: 950 },
      actors: [{ id: 'oldyuan', x: 560, y: 1900, s: 1.6, expr: 'worried', talk: true, keys: [{ at: 'all of them$', talk: false }, { at: 'all of them$', expr: 'scared' }] }],
    },
    { at: 'The emperor says, thanks', bg: 'qi_court', bgo: { throne: false },
      cam: { s0: 1.15, s1: 1.22, oy: 1050 },
      actors: [
        { id: 'emperor', x: 380, y: 1860, s: 1.5, expr: 'smug', talk: true, keys: [{ at: 'tip$', talk: false }, { at: 'thanks', fx: 'nod', dur: .6 }] },
        { id: 'oldyuan', x: 900, y: 1860, s: 1.3, expr: 'scared', flip: true, keys: [{ at: 'tip', fx: 'shake', dur: .4 }] }],
      sfx: [{ at: 'tip', name: 'ding', gain: -6 }],
    },
    { at: 'Seven hundred Yuans', bg: 'zhang_river', music: 'dark', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      overlays: [{ type: 'label', at: 'Seven', text: '700', size: 220, y: 200 }],
      front: (t, lt, sh) => { // a lone gauze cap and an empty boat on the dark water; ripples where the people went
        const t0 = sh.R('river'); let s = '';
        if (t > t0) { const q = clamp((t - t0) / .6); s += g(hat({ hat: 'longguan' }, 100), `translate(${560 + (t - t0) * 40},${1440 + Math.sin(t * 3) * 6}) rotate(${-20 + Math.sin(t * 2) * 8}) scale(.8)`, `opacity="${q}"`); }
        return s;
      },
      bgo: {},
      sfx: [{ at: 'river', name: 'squish', gain: -6 }, { at: 'river$', name: 'boom', gain: -8 }],
    },
    { at: 'For months', bg: 'fish_market', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t) => fishTable(t, true),
      actors: [
        { id: 'vendor', x: 540, y: 1330, s: .95, expr: 'happy', pose: 'hold', z: -1, keys: [{ at: 'eat fish', expr: 'sad' }] },
        { id: 'buyer', x: 190, y: 1880, s: 1.2, expr: 'neutral', look: 1, keys: [{ at: 'nobody', expr: 'disgust', look: -1, dur: .2 }] },
        { id: 'buyer2', x: 890, y: 1880, s: 1.2, expr: 'neutral', flip: true, keys: [{ at: 'eat fish', expr: 'sick' }, { at: 'eat fish', fx: 'shake', dur: .3 }] }],
      sfx: [{ at: 'fish', name: 'uhoh', gain: -6 }],
    },
    { at: 'But you, he keeps', bg: 'cell', music: 'dark',
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      actors: [
        { id: 'prisoner', x: 540, y: 1760, s: 1.3, expr: 'worried', lookY: -1 },
        { id: 'emperor', x: 1000, y: 1880, s: 1.2, expr: 'smug', flip: true, pose: 'point', z: 5 }],
      sfx: [{ at: 'keeps', name: 'thud', gain: -6 }],
    },
    { at: 'Can people fly', bg: 'qi_court', bgo: { throne: false },
      cam: { s0: 1.25, s1: 1.32, oy: 1000 },
      actors: [{ id: 'emperor', x: 540, y: 1880, s: 1.6, expr: 'happy', headRot: 0, keys: [{ at: 'fly', headRot: -14, dur: .3 }, { at: 'fly', expr: 'smug' }] }],
      overlays: [{ type: 'poster', at: 'Can', lines: [['CAN PEOPLE', 'w'], ['FLY?', 'r']], y: 130 }],
      sfx: [{ at: 'fly', name: 'reveal_hit', gain: -6 }],
    },

    // ---------------- THE TOWER ----------------
    { at: 'So you wait in line', bg: 'tower_top', bgo: { gap: true }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'p1', x: 540, y: 1560, s: .75, expr: 'scared', z: 1 },
        { id: 'p2', x: 720, y: 1660, s: .9, expr: 'worried', z: 2 },
        { id: 'p3', x: 330, y: 1720, s: .95, expr: 'scared', z: 3 },
        { id: 'hero', x: 820, y: 1880, s: 1.2, expr: 'worried', look: -1, z: 4 }],
    },
    { at: 'The first prisoner jumps', bg: 'tower_top', bgo: { gap: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'p1', x: 540, y: 1700, s: 1.2, expr: 'scared', pose: 'armsUp', kiteFlap: 0,
          keys: [{ at: 'jumps', fx: 'hop', dur: .35, amp: 120 }, { at: 'jumps+0.3', y: 2700, s: .9, dur: .5, ease: 'in' }, { at: 'bamboo', kiteFlap: 12 }] },
        { id: 'guard', x: 140, y: 1880, s: 1.2, expr: 'neutral', z: 5, keys: [{ at: 'Nope', expr: 'grimace' }] },
        { id: 'emperor', x: 950, y: 1880, s: 1.2, expr: 'happy', flip: true, z: 5, keys: [{ at: 'Nope', expr: 'neutral' }] }],
      overlays: [{ type: 'label', at: 'Nope', text: 'NOPE', size: 170, y: 220 }],
      sfx: [{ at: 'jumps', name: 'whoosh' }, { at: 'Nope', name: 'thud', gain: -10 }],
    },
    { at: 'The next one flaps', bg: 'tower_top', bgo: { gap: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'p2', x: 540, y: 1700, s: 1.2, expr: 'grimace', pose: 'armsUp', kiteFlap: 22,
          keys: [{ at: 'flaps', fx: 'hop', dur: .35, amp: 140 }, { at: 'flaps+0.35', y: 2700, s: .9, rot: 30, dur: .55, ease: 'in' }] },
        { id: 'guard', x: 140, y: 1880, s: 1.2, expr: 'grimace', z: 5, keys: [{ at: 'Nope', expr: 'sad' }] },
        { id: 'emperor', x: 950, y: 1880, s: 1.2, expr: 'neutral', flip: true, z: 5, keys: [{ at: 'Nope', expr: 'smug' }] }],
      overlays: [{ type: 'label', at: 'Nope', text: 'NOPE', size: 170, y: 220 }],
      sfx: [{ at: 'flaps', name: 'whoosh_fast' }, { at: 'Nope', name: 'thud', gain: -10 }],
    },
    { at: "And now, it's your turn", bg: 'tower_top', bgo: { gap: true }, music: null,
      cam: { s0: 1.1, s1: 1.25, oy: 1150 },
      actors: [
        { id: 'emperor', x: 220, y: 1880, s: 1.25, expr: 'happy', pose: 'point', z: 5 },
        { id: 'yuan', x: 640, y: 1760, s: 1.3, expr: 'shocked', look: -1, keys: [{ at: 'turn', fx: 'shake', dur: .4 }] }],
      sfx: [{ at: 'turn', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'They tie you', bg: 'tower_top', bgo: { gap: true, pillars: false }, music: 'dark',
      cam: { s0: .9, s1: .96, oy: 1100 },
      actors: [
        { id: 'yuan', x: 540, y: 1800, s: 1.2, expr: 'scared', pose: 'armsUp',
          keys: [{ at: 'paper owl', kite: 1 }, { at: 'paper owl', fx: 'squash', dur: .35 }, { at: 'giant', expr: 'grimace' }] },
        { id: 'guard', x: 140, y: 1880, s: 1.15, expr: 'angry', z: 5, pose: 'hold' },
        { id: 'guard2', x: 950, y: 1880, s: 1.15, expr: 'angry', flip: true, z: 5, pose: 'hold' }],
      sfx: [{ at: 'tie', name: 'whoosh', gain: -6 }, { at: 'paper owl', name: 'pop' }],
    },
    { at: 'You close your eyes', bg: 'tower_top', bgo: { gap: true, pillars: false },
      cam: { s0: 1.35, s1: 1.45, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.4, expr: 'sleep', pose: 'armsUp',
        keys: [{ at: 'jump', fx: 'hop', dur: .45, amp: 180 }, { at: 'jump+0.3', y: 2900, dur: .4, ease: 'in' }, { at: 'jump', expr: 'shocked' }] }],
      sfx: [{ at: 'close', name: 'riser', gain: -8 }, { at: 'jump', name: 'whoosh_big' }],
    },
    { at: 'You fall', bg: 'tower_side', trans: 'whip',
      cam: { s0: 1.0, s1: 1.0, oy: 1100 },
      actors: [{ id: 'hero', x: 420, y: 700, s: .5, expr: 'scared', pose: 'armsUp', rot: 0,
        keys: [{ at: 0, y: 1150, x: 780, rot: 25, dur: .7, ease: 'in' }, { at: 'And you fall', y: 1550, x: 860, rot: -20, dur: .6, ease: 'linear' }] }],
      sfx: [{ at: 'fall', name: 'whoosh_fast' }, { at: 'And you fall', name: 'whoosh_fast' }],
    },
    { at: 'And then, the wind catches you', bg: 'sky_fly', bgo: { groundY: 1500 }, music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1500, s: .9, expr: 'shocked', pose: 'armsUp', kiteFlap: 3, rot: 20,
        keys: [{ at: 'wind', y: 1050, rot: -6, dur: .8, ease: 'out' }, { at: 'catches', expr: 'happy' }] }],
      front: (t) => windLines(t, 12, 7),
      sfx: [{ at: 'wind', name: 'whoosh_big' }, { at: 'catches', name: 'sparkle' }],
    },
    { at: "You're flying", bg: 'sky_fly', bgo: { speed: 320 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1100, s: .95, expr: 'happy', pose: 'armsUp', kiteFlap: 4, rot: -8,
        keys: [{ at: 'Over the roofs', y: 1000, rot: 6, dur: 1.2 }] }],
      front: (t) => windLines(t, 7, 3),
      sfx: [{ at: 'flying', name: 'fanfare', gain: -6 }],
    },
    { at: 'Over the wall', bg: 'sky_fly', bgo: { speed: 420 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 520, y: 1020, s: .8, expr: 'happy', pose: 'armsUp', kiteFlap: 4, rot: -4 }],
      front: (t, lt, sh) => { const x = 1400 - (t - sh.R('wall')) * 900; return g(rect(-70, 0, 140, 900, '#8d7f6a', 'stroke="#5e5444" stroke-width="8"') + rect(-90, -30, 180, 40, '#7a6e5a', 'stroke="#5e5444" stroke-width="6"'), `translate(${x},1340) skewX(-10)`) + windLines(t, 6, 9); },
      sfx: [{ at: 'wall', name: 'whoosh' }, { at: 'Out of the city', name: 'whoosh' }],
    },
    { at: 'And you land', bg: 'fields', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, oy: 1250 },
      actors: [{ id: 'hero', x: 300, y: 900, s: 1.0, expr: 'scared', pose: 'armsUp', rot: -20,
        keys: [{ at: 0, x: 540, y: 1780, s: 1.25, rot: 0, dur: .55, ease: 'in' }, { at: 'land', fx: 'squash', dur: .3 }, { at: 'Alive', expr: 'shocked' }, { at: 'Alive', fx: 'hop', dur: .35, amp: 40 }] }],
      shakes: [{ at: 'land+0.4', amp: 16, dur: .3 }],
      sfx: [{ at: 'land+0.4', name: 'thud' }, { at: 'Alive', name: 'reveal_hit', gain: -4 }],
    },
    { at: "You're the only one", bg: 'fields', bgo: { towerX: 600 },
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [{ id: 'hero', x: 360, y: 1800, s: 1.25, expr: 'happy', pose: 'armsUp', wingUp: -10, keys: [{ at: 'made it', fx: 'hop', dur: .35, amp: 40 }] }],
      particles: [{ kind: 'sparkles', n: 18, seed: 5 }],
      sfx: [{ at: 'made it', name: 'sparkle' }],
    },

    // ---------------- THE TWIST ----------------
    { at: 'So what does he do', bg: 'tower_top', bgo: { dusk: true }, music: 'dark',
      cam: { s0: 1.25, s1: 1.32, oy: 950 },
      actors: [{ id: 'emperor', x: 540, y: 1900, s: 1.6, expr: 'neutral', look: 1, keys: [{ at: 'can fly', expr: 'smug', look: 0, dur: .3 }] }],
    },
    { at: 'He hands you', bg: 'cell',
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      actors: [
        { id: 'guard', x: 330, y: 1820, s: 1.35, expr: 'angry', pose: 'point' },
        { id: 'prisoner', x: 760, y: 1780, s: 1.3, expr: 'worried', flip: true, keys: [{ at: 'no food', expr: 'shocked' }] }],
      overlays: [{ type: 'poster', at: 'no food', lines: [['NO', 'w'], ['FOOD', 'r']], y: 130 }],
      sfx: [{ at: 'guard', name: 'thud', gain: -6 }, { at: 'no food', name: 'boom', gain: -4 }],
    },
    { at: 'Day one', bg: 'cell',
      cam: { s0: 1.0, s1: 1.06, oy: 1250 },
      actors: [{ id: 'prisoner', x: 540, y: 1780, s: 1.3, pose: 'seated', expr: 'worried',
        keys: [{ at: 'Day five', thin: .5, expr: 'sick', dur: .5 }, { at: 'Day ten', thin: .9, expr: 'sleep', dur: .6 }] }],
      front: () => cellBars(),
      overlays: [{ type: 'day', at: 'Day one', from: 1, to: 10, countDur: 2.0, y: 140 }],
      sfx: [{ at: 'Day five', name: 'tick', gain: -6 }, { at: 'Day ten', name: 'tick', gain: -6 }],
    },
    { at: 'You flew over the whole city', bg: 'sky_fly', bgo: { speed: 300 }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 540, y: 1050, s: .85, expr: 'happy', pose: 'armsUp', kiteFlap: 4, rot: -6 }],
      front: (t) => windLines(t, 6, 4) + rect(-200, -200, W + 400, H + 400, '#3a2416', 'opacity=".22"'),
    },
    { at: 'And you die', bg: 'cell',
      cam: { s0: 1.1, s1: 1.2, oy: 1500 },
      front: (t) => crumpledKite(540, 1640, 1.0, 4),
      sfx: [{ at: 'floor', name: 'sad', gain: -4 }],
    },
    { at: 'That same year', bg: 'qi_court', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [{ id: 'emperor', x: 540, y: 1500, s: 1.1, expr: 'smug',
        keys: [{ at: 'dies', expr: 'dead' }, { at: 'dies', rot: -88, x: 820, y: 1640, dur: .4, ease: 'bounce' }] }],
      sfx: [{ at: 'dies', name: 'thud' }, { at: 'too', name: 'little_bell', gain: -4 }],
    },
    { at: 'At his funeral', bg: 'funeral', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'm1', x: 140, y: 1740, s: 1.0, expr: 'sad', talk: true },
        { id: 'm2', x: 380, y: 1780, s: 1.05, expr: 'sad', talk: true },
        { id: 'm3', x: 640, y: 1760, s: 1.0, expr: 'sad', talk: true },
        { id: 'm4', x: 900, y: 1780, s: 1.05, expr: 'sad', talk: true }],
      sfx: [{ at: 'wails', name: 'sad', gain: -6 }],
    },
    { at: 'But almost nobody', bg: 'funeral',
      cam: { s0: 1.2, s1: 1.26, oy: 1050 },
      actors: [
        { id: 'm2', x: 250, y: 1860, s: 1.4, expr: 'smug', look: 1 },
        { id: 'm4', x: 830, y: 1860, s: 1.4, expr: 'neutral', look: -1, keys: [{ at: 'tear', expr: 'smug' }] },
        { id: 'm5', x: 540, y: 1500, s: .75, expr: 'sad', tears: true, z: -1 }],
      sfx: [{ at: 'tear', name: 'pop', gain: -8 }],
    },

    // ---------------- OUTRO ----------------
    { at: 'This is based on a true story', bg: 'history', music: 'wonder',
      cam: { s0: 1.0, s1: 1.1, oy: 1000 },
      front: (t) => g(owlHead(110), `translate(540,${930 + Math.sin(t * 2) * 10})`),
    },
    { at: 'Just look up', bg: 'tower_top', bgo: { dusk: true },
      cam: { s0: 1.15, s1: 1.3, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.35, expr: 'worried', pose: 'armsUp', kiteFlap: 3,
        keys: [{ at: 'Huangtou$+0.35', expr: 'scared' }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'YUAN HUANGTOU', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Huangtou$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
