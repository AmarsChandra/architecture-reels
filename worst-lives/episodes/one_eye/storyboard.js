// THE ONE-EYED GUIDE (Battle of Kleidion, 1014) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).
// The blinding is only ever implied: clean bandages, a cut to black. Nothing is shown.

// =====================================================================
// Episode-specific art (medieval Balkans, Bulgarian & Byzantine)
// =====================================================================

// ---------- bandages (drawn over the face, under the hat) ----------
function oeBandage(kind, r) {
  const ink = '#3a2416', cloth = '#f6f1e6', fold = '#d8cfbf';
  if (kind === 'both') {
    return path(`M${-r * .92},${-r * .42} Q0,${-r * .54} ${r * .92},${-r * .42} L${r * .99},${r * .2} Q0,${r * .1} ${-r * .99},${r * .2} Z`, cloth, `stroke="${ink}" stroke-width="4.5"`)
      + stroke(`M${-r * .94},${-r * .14} Q0,${-r * .26} ${r * .96},${-r * .1}`, fold, 4)
      + stroke(`M${-r * .5},${-r * .44} L${-r * .2},${r * .14} M${r * .35},${-r * .46} L${r * .55},${r * .14}`, fold, 3.5)
      + path(`M${-r * .96},${-r * .1} Q${-r * 1.3},${r * .05} ${-r * 1.28},${r * .45} Q${-r * 1.12},${r * .2} ${-r * .98},${r * .12}Z`, cloth, `stroke="${ink}" stroke-width="4"`)
      + path(`M${-r * .96},${-r * .02} Q${-r * 1.4},${-r * .2} ${-r * 1.42},${r * .12} Q${-r * 1.18},${-r * .02} ${-r * .98},${r * .1}Z`, cloth, `stroke="${ink}" stroke-width="4"`);
  }
  if (kind === 'one') { // strap across the forehead + pad over the right eye
    return path(`M${-r * .78},${-r * .86} L${-r * .6},${-r * .98} L${r * 1.0},${-r * .08} L${r * .95},${r * .16} Z`, cloth, `stroke="${ink}" stroke-width="4.5"`)
      + ell(r * .38, -r * .08, r * .36, r * .33, cloth, `stroke="${ink}" stroke-width="4.5"`)
      + stroke(`M${r * .2},${-r * .2} Q${r * .38},${-r * .26} ${r * .56},${-r * .18} M${r * .18},${r * .04} Q${r * .38},${r * .1} ${r * .58},${r * .02}`, fold, 3.5);
  }
  return '';
}
const _oe_head = head;
head = (o) => {
  if (!o.bandage) return _oe_head(o);
  return _oe_head({ ...o, hat: null }) + oeBandage(o.bandage, 100) + hat(o, 100);
};

// ---------- hats ----------
const _oe_hat = hat;
hat = (o, r) => {
  if (o.hat === 'kalpak') { // Bulgarian fur hat
    const c = o.hatColor || '#6b4a2e', d = shade(c, -.35), l = shade(c, .18);
    let s = path(`M${-r * .96},${-r * .38} Q${-r * 1.04},${-r * 1.18} ${-r * .55},${-r * 1.3} Q0,${-r * 1.42} ${r * .55},${-r * 1.3} Q${r * 1.04},${-r * 1.18} ${r * .96},${-r * .38} Q0,${-r * .56} ${-r * .96},${-r * .38}Z`, c, `stroke="${d}" stroke-width="5"`);
    for (let i = 0; i < 7; i++) { const x = -r * .7 + i * r * .23, y = -r * (.8 + (i % 2) * .22); s += stroke(`M${x},${y} q${r * .06},${-r * .1} ${r * .14},${-r * .04}`, l, 5); }
    s += path(`M${-r * 1.0},${-r * .3} Q0,${-r * .5} ${r * 1.0},${-r * .3} L${r * .98},${-r * .52} Q0,${-r * .72} ${-r * .98},${-r * .52}Z`, l, `stroke="${d}" stroke-width="4"`);
    return s;
  }
  if (o.hat === 'byzhelm') { // conical Byzantine helmet with mail flaps + red plume
    return path(`M${-r * 1.08},${-r * .1} L${-r * 1.12},${r * .55} L${-r * .9},${r * .55} L${-r * .9},${-r * .1}Z M${r * 1.08},${-r * .1} L${r * 1.12},${r * .55} L${r * .9},${r * .55} L${r * .9},${-r * .1}Z`, '#8d96a3', 'stroke="#4f5763" stroke-width="4"')
      + path(`M${-r * 1.04},${-r * .22} Q${-r * .98},${-r * 1.05} 0,${-r * 1.6} Q${r * .98},${-r * 1.05} ${r * 1.04},${-r * .22} Z`, '#b4bcc8', 'stroke="#4f5763" stroke-width="5"')
      + stroke(`M0,${-r * 1.55} L0,${-r * .35} M${-r * .55},${-r * 1.2} L${-r * .62},${-r * .35} M${r * .55},${-r * 1.2} L${r * .62},${-r * .35}`, '#7d8693', 4)
      + rect(-r * 1.08, -r * .36, r * 2.16, r * .18, '#c9a227', 'rx="6" stroke="#8a6a12" stroke-width="4"')
      + path(`M0,${-r * 1.58} Q${-r * .4},${-r * 2.05} ${-r * .05},${-r * 2.2} Q${r * .5},${-r * 2.0} 0,${-r * 1.58}Z`, '#c9302c', 'stroke="#7e1a17" stroke-width="4"');
  }
  if (o.hat === 'stemma') { // Byzantine imperial crown with pearl pendants
    let s = '';
    for (const sx of [-1, 1]) { s += stroke(`M${sx * r * .78},${-r * .62} L${sx * r * .9},${r * .3}`, '#c99512', 4); for (let k = 0; k < 4; k++) s += circ(sx * (r * .8 + k * r * .03), -r * .4 + k * r * .22, r * .07, k % 2 ? '#d63a2f' : '#fff6e0', 'stroke="#8a6a12" stroke-width="2"'); }
    s += path(`M${-r * .62},${-r * 1.0} Q0,${-r * 1.75} ${r * .62},${-r * 1.0}Z`, '#f2c230', 'stroke="#b88a12" stroke-width="5"');
    s += stroke(`M0,${-r * 1.4} L0,${-r * 1.95} M${-r * .16},${-r * 1.75} L${r * .16},${-r * 1.75}`, '#b88a12', 9) + stroke(`M0,${-r * 1.4} L0,${-r * 1.95} M${-r * .16},${-r * 1.75} L${r * .16},${-r * 1.75}`, '#f2c230', 5);
    s += rect(-r * .86, -r * 1.02, r * 1.72, r * .44, '#f2c230', 'rx="8" stroke="#b88a12" stroke-width="5"');
    [[-.5, '#2e6fb5'], [0, '#d63a2f'], [.5, '#2e8b57']].forEach(([x, c]) => { s += rect(r * x - r * .1, -r * .92, r * .2, r * .24, c, 'rx="4" stroke="#8a6a12" stroke-width="3"'); });
    for (let i = 0; i < 9; i++) s += circ(-r * .78 + i * r * .195, -r * .62, r * .045, '#fff6e0');
    return s;
  }
  if (o.hat === 'tsarcrown') { // gold crown on a fur band
    return _oe_hat({ ...o, hat: 'crown' }, r) + path(`M${-r * .98},${-r * .42} Q0,${-r * .62} ${r * .98},${-r * .42} L${r * .9},${-r * .72} Q0,${-r * .9} ${-r * .9},${-r * .72}Z`, '#7a5432', 'stroke="#3e2814" stroke-width="5"')
      + [-.6, -.2, .2, .6].map(x => stroke(`M${r * x},${-r * .5} q${r * .06},${-r * .1} ${r * .14},${-r * .06}`, '#a5774a', 5)).join('');
  }
  return _oe_hat(o, r);
};

// ---------- hand props ----------
const _oe_props = propsSvg;
propsSvg = (o, front) => {
  let s = _oe_props(o, front);
  if (!front) return s;
  const P = o.props || [];
  if (P.includes('spear')) { const [hx, hy] = handPositions(o)[1]; s += g(stroke('M0,170 L0,-430', '#5e3b1d', 16) + stroke('M0,170 L0,-430', '#8a5a2b', 10) + path('M0,-520 L22,-440 L0,-420 L-22,-440Z', '#cfd6df', 'stroke="#59616c" stroke-width="4"') + rect(-14, -428, 28, 12, '#59616c', 'rx="3"'), `translate(${hx},${hy}) rotate(${o.spearRot ?? 0})`); }
  if (P.includes('staff')) { const [hx, hy] = handPositions(o)[1]; s += g(stroke('M0,200 L0,-330', '#4a2c14', 20) + stroke('M0,200 L0,-330', '#9a6a3c', 13) + stroke('M0,-330 Q0,-390 50,-392 Q92,-390 92,-350', '#4a2c14', 20) + stroke('M0,-330 Q0,-390 50,-392 Q92,-390 92,-350', '#9a6a3c', 13), `translate(${hx},${hy}) rotate(${o.staffRot ?? 0})`); }
  if (P.includes('plank')) s += g(rect(-170, -30, 340, 60, '#a0703f', 'rx="10" stroke="#5e3b1d" stroke-width="5"') + stroke('M-140,-6 L60,-6 M-60,12 L130,12', '#6e4523', 4), `translate(0,-200)`);
  return s;
};

// ---------- scenery helpers ----------
function oePeak(x, y, h, bw, col, snow) {
  let s = path(`M${x - bw},${y} L${x - bw * .12},${y - h * .92} Q${x},${y - h - 8} ${x + bw * .12},${y - h * .92} L${x + bw},${y}Z`, col);
  s += path(`M${x},${y - h} L${x + bw},${y} L${x + bw * .1},${y}Z`, '#000', 'opacity=".1"');
  if (snow) s += path(`M${x - bw * .33},${y - h * .7} L${x - bw * .12},${y - h * .92} Q${x},${y - h - 8} ${x + bw * .12},${y - h * .92} L${x + bw * .33},${y - h * .7} L${x + bw * .16},${y - h * .77} L${x + bw * .02},${y - h * .67} L${x - bw * .13},${y - h * .78}Z`, snow);
  return s;
}
function oeRange(y, peaks, col, snow, px = 0) { return peaks.map(([x, h, bw]) => oePeak(x + px, y, h, bw, col, snow)).join('') + rect(-200, y - 2, W + 400, 300, col); }
function oeHouse(x, y, s = 1) { // whitewashed Balkan house, red tile roof
  let h = rect(-150, -170, 300, 170, '#f1e8d4', 'stroke="#8a6e4e" stroke-width="6"');
  h += stroke('M-150,-120 L150,-120 M-60,-170 L-60,0 M60,-170 L60,0', '#6b4a2e', 10);
  h += rect(-40, -95, 80, 95, '#6b4a2e', 'rx="6"') + rect(80, -100, 50, 50, '#3c5a78', 'stroke="#6b4a2e" stroke-width="6"');
  h += path('M-190,-165 L0,-290 L190,-165Z', '#c0502f', 'stroke="#7e2e1a" stroke-width="6"');
  for (let i = 1; i < 4; i++) h += stroke(`M${-190 + i * 40},${-165 - i * 26} L${190 - i * 40},${-165 - i * 26}`, '#8e3820', 4, 'opacity=".7"');
  h += rect(70, -280, 34, 70, '#b8aea2', 'stroke="#6e6458" stroke-width="5"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function oeTent(x, y, s = 1, col = '#c9302c', col2 = '#f3ead8') {
  let t = path('M-200,0 L0,-300 L200,0Z', col2, 'stroke="#5e3b1d" stroke-width="6"');
  for (let i = -2; i <= 2; i += 2) t += path(`M${i * 40 - 20},0 L0,-300 L${i * 40 + 20},0Z`, col);
  t += path('M-40,0 L0,-120 L40,0Z', '#3a2416') + stroke('M0,-300 L0,-390', '#5e3b1d', 8) + path('M4,-390 L80,-372 L4,-352Z', '#5e2b82');
  return g(t, `translate(${x},${y}) scale(${s})`);
}
function oeBanner(x, y, s = 1, col = '#5e2b82', t = 0) { // purple imperial banner with gold cross
  const w = Math.sin(t * 3 + x) * 10;
  return g(stroke('M0,0 L0,-560', '#5e3b1d', 14) + circ(0, -566, 14, '#f2c230') + path(`M8,-540 L190,${-530 + w} L180,${-360 + w} L8,-370Z`, col, `stroke="${shade(col, -.35)}" stroke-width="5"`) + stroke(`M96,${-505 + w / 2} L96,${-395 + w / 2} M56,${-462 + w / 2} L136,${-462 + w / 2}`, '#f2c230', 14), `translate(${x},${y}) scale(${s})`);
}
function oeFortress(x, y, s = 1) { // stone hill fortress, origin = bottom centre of the wall
  let f = path('M-620,80 Q-460,-40 -300,-10 L300,-10 Q460,-40 620,80 L620,200 L-620,200Z', '#8f7f62') + path('M-620,80 Q-460,-40 -300,-10 L300,-10 Q460,-40 620,80', 'none', 'stroke="#6e5c42" stroke-width="8"');
  const stone = '#bfae90', edge = '#6e5c42';
  const cren = (x0, w, yy) => { let c = ''; for (let i = 0; i * 46 < w; i += 2) c += rect(x0 + i * 46, yy - 40, 46, 42, stone, `stroke="${edge}" stroke-width="5"`); return c; };
  f += rect(-330, -300, 660, 300, stone, `stroke="${edge}" stroke-width="6"`) + cren(-330, 660, -300);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) f += rect(-330 + i * 76 + (r % 2) * 38, -290 + r * 48, 70, 4, edge, 'opacity=".35"');
  f += path('M-80,0 L-80,-150 Q0,-230 80,-150 L80,0Z', '#2a1d17', `stroke="${edge}" stroke-width="8"`) + stroke('M-80,-110 L80,-110 M-80,-60 L80,-60 M-40,-190 L-40,0 M0,-200 L0,0 M40,-190 L40,0', '#5a4a38', 6, 'opacity=".9"');
  for (const tx of [-400, 400]) {
    f += rect(tx - 90, -470, 180, 470, stone, `stroke="${edge}" stroke-width="6"`) + cren(tx - 90, 180, -470);
    f += rect(tx - 18, -380, 36, 70, '#2a1d17', 'rx="18"') + rect(tx - 18, -230, 36, 70, '#2a1d17', 'rx="18"');
    f += stroke(`M${tx},-510 L${tx},-640`, '#4a2c14', 8) + path(`M${tx + 4},-640 L${tx + 110},-616 L${tx + 4},-590Z`, '#c9302c', 'stroke="#7e1a17" stroke-width="4"');
  }
  return g(f, `translate(${x},${y}) scale(${s})`);
}
function oePalisade(x0, x1, yb, h, o = {}) { // sharpened-log wall
  let s = '';
  for (let x = x0, i = 0; x < x1; x += 56, i++) {
    const hh = h + ((i * 37) % 3) * 14;
    s += path(`M${x},${yb} L${x},${yb - hh} L${x + 28},${yb - hh - 46} L${x + 56},${yb - hh} L${x + 56},${yb}Z`, i % 2 ? '#a5743f' : '#966837', 'stroke="#5e3b1d" stroke-width="6"');
    s += stroke(`M${x + 18},${yb - hh + 30} L${x + 18},${yb - 20}`, '#7a5230', 4, 'opacity=".6"');
  }
  s += rect(x0 - 10, yb - h * .78, x1 - x0 + 20, 30, '#6e4523', 'rx="8" stroke="#3e2814" stroke-width="5"') + rect(x0 - 10, yb - h * .3, x1 - x0 + 20, 30, '#6e4523', 'rx="8" stroke="#3e2814" stroke-width="5"');
  if (o.arrows) for (const [ax, ay, r] of o.arrows) s += oeArrow(ax, ay, r, 1.1);
  return s;
}
function oeArrow(x, y, rot, s = 1) {
  return g(stroke('M-70,0 L60,0', '#5e3b1d', 7) + path('M60,-12 L92,0 L60,12Z', '#9aa5b1', 'stroke="#4f5763" stroke-width="3"') + path('M-70,0 L-92,-16 L-60,-2Z M-70,0 L-92,16 L-60,2Z', '#e8e0cf', 'stroke="#8a7f6a" stroke-width="2"'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function oeFire(x, y, t, s = 1) {
  const f = 1 + .1 * Math.sin(t * 17 + x) + .06 * Math.sin(t * 31);
  return g(circ(0, -60, 260, '#ffb347', 'opacity=".14"') + stroke('M-70,0 L70,-30 M-70,-30 L70,0', '#5e3b1d', 22)
    + path(`M-60,-20 Q-70,${-110 * f} -10,${-170 * f} Q-20,${-100 * f} 20,${-90 * f} Q30,${-150 * f} 60,${-130 * f} Q80,-60 60,-20Z`, '#f2742c')
    + path(`M-30,-20 Q-30,${-80 * f} 0,${-120 * f} Q10,${-70 * f} 30,-20Z`, '#ffd56b'), `translate(${x},${y}) scale(${s})`);
}

// ---------- the column of blind men ----------
const BLIND_V = [
  { robe: '#6d7f3e', hair: 'short', hat: 'kalpak' },
  { robe: '#4f6a8a', hair: 'shaggy', hairColor: '#4a3020', beard: 'full' },
  { robe: '#9b8466', hair: 'curly', hat: 'kalpak', hatColor: '#4a3424' },
  { robe: '#7a3f5a', hair: 'short', beard: 'full', hairColor: '#2a1d17' },
  { robe: '#b07a3a', hair: 'shaggy', hat: 'kalpak', hatColor: '#8a6440' },
  { robe: '#5a6e6a', hair: 'curly', hairColor: '#3b2a1e' },
];
const blindMan = (i, extra = {}) => ({ outfit: 'tunic', belt: '#3e2c1c', pattern: 'none', ...BLIND_V[i % BLIND_V.length], bandage: 'both', expr: i % 3 ? 'worried' : 'sad', pose: 'hold', ...extra });
// points along a winding path, far -> near
function oeColumnPts(n, far, mid, near) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), u = 1 - k;
    const x = u * u * far[0] + 2 * u * k * mid[0] + k * k * near[0];
    const y = u * u * far[1] + 2 * u * k * mid[1] + k * k * near[1];
    const s = far[2] + (y - far[1]) / (near[1] - far[1]) * (near[2] - far[2]);
    out.push([x, y, s]);
  }
  return out;
}
function oeColumn(t, pts, o = {}) {
  let s = '';
  pts.forEach(([x, y, sc], i) => {
    const step = Math.abs(Math.sin(t * 4.5 + i * .9)) * 10 * sc;
    const isHero = o.hero && i === pts.length - 1;
    const c = isHero ? { ...HERO, bandage: 'one', pose: 'point', props: ['staff'], expr: o.heroExpr || 'worried' } : blindMan(i + (o.seed || 0));
    s += CharSvg({ ...c, x, y: y - step, s: sc, t, seed: i, shadow: sc > .3 });
  });
  return s;
}
function oeGroups(t, lt) { // blocks of 100 heads; in each, one lit up
  let s = '';
  const R = rng(4);
  for (let b = 0; b < 6; b++) {
    const bx = 130 + (b % 2) * 430, by = 560 + Math.floor(b / 2) * 400;
    const q = clamp((lt - .1 - b * .08) / .25);
    if (q <= 0) continue;
    let blk = rect(-20, -20, 400, 360, '#000', 'opacity=".25" rx="20"');
    const pick = Math.floor(R() * 100);
    for (let i = 0; i < 100; i++) {
      const x = (i % 10) * 36 + 18, y = Math.floor(i / 10) * 32 + 20;
      blk += i === pick ? circ(x, y, 15, '#FFD21F', 'stroke="#3a2416" stroke-width="3"') : circ(x, y, 12, '#d9ae7f', 'stroke="#3a2416" stroke-width="3"') + rect(x - 12, y - 4, 24, 7, '#f6f1e6');
    }
    s += g(blk, `translate(${bx + 180},${by + 160}) scale(${Ease.back(q)}) translate(-180,-160)`);
  }
  return s;
}
function oeBook(t) { // open history book with a portrait of Basil
  let s = path('M-440,-300 Q-220,-340 0,-290 Q220,-340 440,-300 L440,330 Q220,290 0,340 Q-220,290 -440,330Z', '#7a3a22', 'stroke="#3e1a10" stroke-width="8"');
  s += path('M-410,-280 Q-200,-310 -6,-268 L-6,316 Q-200,272 -410,300Z', '#f6ecd2', 'stroke="#b9a47a" stroke-width="4"') + path('M410,-280 Q200,-310 6,-268 L6,316 Q200,272 410,300Z', '#f3e6c6', 'stroke="#b9a47a" stroke-width="4"');
  s += rect(-360, -220, 300, 330, '#e5d3a8', 'stroke="#8a6a35" stroke-width="6"') + g(Char({ ...BASIL, t, expr: 'smug', shadow: false }), 'translate(-210,96) scale(.56)');
  s += `<text x="-210" y="180" text-anchor="middle" font-family="Anton" font-size="46" fill="#3a2416">BASIL II</text>`;
  s += `<text x="210" y="-150" text-anchor="middle" font-family="Anton" font-size="62" fill="#9c2b2b">BULGAR-</text><text x="210" y="-80" text-anchor="middle" font-family="Anton" font-size="62" fill="#9c2b2b">SLAYER</text>`;
  for (let i = 0; i < 7; i++) s += rect(70, -30 + i * 40, 280 - (i % 3) * 40, 12, '#bba77d', 'rx="6"');
  return g(s, 'translate(540,1300)');
}

// ---------- backgrounds ----------
BG.balkan = (t, o = {}) => {
  const px = o.px || 0, night = !!o.night, dusk = !!o.dusk;
  let s = night ? sky([[0, '#101834'], [.6, '#23325a'], [1, '#384a76']]) : dusk ? sky([[0, '#4b3a78'], [.5, '#d9826a'], [1, '#f4c48a']]) : sky([[0, '#7fb2dc'], [.55, '#cfe3ea'], [1, '#f3e7c9']]);
  if (night) {
    s += moon(800 + px * .1, 330, 100);
    const R = rng(2); for (let i = 0; i < 50; i++) s += circ(R() * W, R() * 850, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
  } else {
    s += sun((o.sunX ?? 780) + px * .1, o.sunY ?? 500, 170, dusk ? '#f06a3a' : '#f7d27a');
    s += cloud(260 + px * .15, 360, .9, dusk ? '#f3b9a0' : '#ffffff') + cloud(900 + px * .15, 640, .7, dusk ? '#f3b9a0' : '#ffffff');
  }
  const farC = night ? '#2c3a66' : dusk ? '#6b5a9a' : '#8b93c4', midC = night ? '#22304f' : dusk ? '#7a5d86' : '#5f8794';
  const snow = night ? '#b9c3df' : '#f4f2f7';
  s += oeRange(1000, [[100, 520, 380], [520, 660, 420], [960, 560, 400]], farC, snow, px * .15);
  s += oeRange(1060, [[-60, 330, 330], [340, 390, 360], [760, 300, 320], [1140, 360, 330]], midC, null, px * .25);
  if (o.ridgeMen) s += o.ridgeMen(t);
  s += treeRow(1080, .75, night ? ['#1b3a33', '#1f4038'] : ['#2f6b4f', '#3b7a55'], null, 6, 11, px * .4);
  const gc = night ? '#2f4366' : dusk ? '#8a9455' : '#88b35e', gc2 = night ? '#3a5078' : dusk ? '#9aa45f' : '#9cc46c';
  s += ground(1090, gc, gc2);
  if (o.road) s += path('M470,1090 Q640,1290 330,1500 Q90,1700 360,1990 L840,1990 Q560,1700 730,1500 Q900,1290 520,1090Z', night ? '#56688c' : '#d6bb85');
  if (o.village) s += oeHouse(170 + px * .6, 1260, .8) + oeHouse(930 + px * .6, 1220, .65);
  if (o.camp) s += oeTent(140 + px * .6, 1250, .85, '#5e2b82') + oeTent(960 + px * .6, 1230, .75, '#c9302c') + oeBanner(330 + px * .6, 1300, .8, '#5e2b82', t) + oeBanner(780 + px * .6, 1290, .75, '#9c2b2b', t);
  if (o.fortress) s += oeFortress(540 + px * .5, 1230, .8);
  if (o.fire) s += oeFire(o.fire.x ?? 540, o.fire.y ?? 1560, t, o.fire.s ?? 1);
  if (o.dust) s += particles(t, 'dust', 26, 5);
  if (night) s += particles(t, 'embers', o.fire ? 18 : 0, 8);
  return s;
};
BG.dark = (t, o = {}) => rect(-200, -200, W + 400, H + 400, o.col || '#0d0708') + rgrad('oedk', [[0, '#5a1010', .5], [1, '#000', 0]]) + rect(-200, -200, W + 400, H + 400, 'url(#oedk)');

// ---------- cast ----------
const HERO = { outfit: 'tunic', robe: '#b5452f', belt: '#4a2c18', hair: 'short', hairColor: '#3b2a1e', hat: 'kalpak', pattern: 'none' };
const BYZ = { outfit: 'armor', robe: '#8e2330', robe2: '#c3c9d2', belt: '#5a3a1a', hair: 'short', hat: 'byzhelm', beard: 'full', hairColor: '#2a1d17', expr: 'angry', props: ['spear'] };
const BASIL = { outfit: 'goldrobe', robe: '#5e2b82', robe2: '#f2c230', belt: '#f2c230', collar: '#f2c230', hair: 'short', hairColor: '#2a1d17', beard: 'full', hat: 'stemma' };
const SAMUEL = { outfit: 'tunic', robe: '#9c2b2b', belt: '#f2c230', hair: 'short', hairColor: '#ece6da', beard: 'full', hat: 'tsarcrown', pattern: 'none' };
const BUL = (i, extra = {}) => { const b = blindMan(i); delete b.bandage; return { ...b, expr: 'happy', pose: 'stand', props: ['spear'], ...extra }; };

window.STORY = {
  title: 'The One-Eyed Guide',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    basil: BASIL,
    samuel: SAMUEL,
    byzA: BYZ,
    byzB: { ...BYZ, robe: '#2f5e9e', beard: null },
    byzC: { ...BYZ, robe: '#6e2a7a' },
    b0: blindMan(0), b1: blindMan(1), b2: blindMan(2), b3: blindMan(3), b4: blindMan(4),
    s0: BUL(0), s1: BUL(1), s2: BUL(2), s3: BUL(3),
  },
  captions: { skip: ['The One-Eyed Guide'], red: ['you have to live one', 'so cooked', 'why only one', 'wooden wall', 'actually winning', 'behind you', 'fifteen thousand', 'has an idea', 'lose their eyes', 'only take one', 'walk them home', 'always say yes', 'see him', 'falls to the ground', "he's dead", 'Bulgar Slayer', 'Battle of Kleidion'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The One-Eyed Guide-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE ONE-EYED GUIDE', halo: true, bg: '#6e1a1a', char: { ...HERO, bandage: 'one', pose: 'stand', props: ['staff'], expr: 'worried' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', pose: 'armsUp' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'shaggy', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'tunic', hair: 'long', robe: '#2f8f83', belt: '#f2c230', expr: 'happy', props: ['flower'], skin: '#b98a5e' } },
      { label: 'THE BROKE EMPEROR', char: { outfit: 'suit', hair: 'short', beard: 'full', hat: 'crown', expr: 'smug' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The One-Eyed Guide-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, bandage: 'one', pose: 'stand', props: ['staff'], expr: 'worried',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE ONE-EYED', 'GUIDE'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'A hundred men walk', bg: 'balkan', bgo: { dusk: true, road: true, dust: true }, music: 'dark', capY: 1050,
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      front: (t) => oeColumn(t, oeColumnPts(10, [640, 1110, .12], [-60, 1420, .5], [640, 1900, 1.1]), { hero: true }),
    },
    { at: 'Each one holds', bg: 'balkan', bgo: { dusk: true, road: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [
        { id: 'b2', x: 330, y: 1560, s: .95, z: 1, hands: [[-90, -125], [150, -250]] },
        { id: 'b1', x: 560, y: 1700, s: 1.15, z: 2, hands: [[-90, -125], [160, -250]] },
        { id: 'hero', x: 800, y: 1860, s: 1.35, z: 3, bandage: 'one', pose: 'point', props: ['staff'], expr: 'worried' }],
      sfx: [{ at: 'shoulder', name: 'thud', gain: -10 }],
    },
    { at: 'Ninety-nine of them', bg: 'balkan', bgo: { dusk: true },
      cam: { s0: 1.25, s1: 1.32, oy: 950 },
      actors: [
        { id: 'b0', x: 190, y: 1880, s: 1.4, z: 1 },
        { id: 'b3', x: 890, y: 1880, s: 1.4, z: 1 },
        { id: 'b4', x: 540, y: 1930, s: 1.55, z: 2, keys: [{ at: 'bandages', fx: 'shiver', dur: .5, amp: 4 }] }],
      overlays: [{ type: 'label', at: 'Ninety-nine', text: '99', size: 170, y: 120 }],
    },
    { at: "And you're leading them", bg: 'balkan', bgo: { dusk: true, road: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      back: (t) => oeColumn(t, oeColumnPts(7, [430, 1130, .16], [300, 1350, .4], [360, 1560, .72])),
      actors: [{ id: 'hero', x: 640, y: 1800, s: 1.45, bandage: 'one', pose: 'point', props: ['staff'], expr: 'worried', look: .6,
        keys: [{ at: 'leading', fx: 'hop', dur: .3, amp: 25 }] }],
    },
    { at: "You've got one eye left", bg: 'sunvoid', bgo: { top: '#3a1418', bot: '#160709', sunCol: '#a5302b' },
      cam: { s0: 1.35, s1: 1.55, oy: 880 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.7, bandage: 'one', expr: 'worried', look: -1,
        keys: [{ at: 'left', look: 1, dur: .3 }, { at: 'why', look: 0, dur: .2 }, { at: 'why', expr: 'scared' }] }],
      sfx: [{ at: 'only one', name: 'reveal_hit', gain: -6 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Bulgaria', bg: 'balkan', bgo: { village: true }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.45, expr: 'happy', pose: 'wave' }],
      overlays: [{ type: 'location', title: 'BULGARIA', sub: '1014 AD', y: 170 }],
    },
    { at: "You're a farmer", bg: 'balkan', bgo: { village: true },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 300, y: 1780, s: 1.3, expr: 'happy', pose: 'stand', props: ['staff'],
          keys: [{ at: 'army', props: ['spear'], expr: 'worried' }, { at: 'army', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'samuel', x: 780, y: 1760, s: 1.35, expr: 'smug', pose: 'point', opacity: 0, keys: [{ at: 'Tsar', opacity: 1, dur: .2 }, { at: 'Tsar', fx: 'hop', dur: .3, amp: 40 }] }],
      sfx: [{ at: 'Tsar', name: 'fanfare', gain: -8 }],
    },
    { at: 'The Byzantine emperor', bg: 'balkan', bgo: { camp: true, dusk: true }, trans: 'whip', dir: -1,
      cam: { s0: 1.1, s1: 1.18, oy: 1050 },
      actors: [{ id: 'basil', x: 540, y: 1830, s: 1.55, expr: 'smug', pose: 'hips',
        keys: [{ at: 'wants', pose: 'point' }, { at: 'whole country', fx: 'shake', dur: .4, amp: 8 }] }],
      sfx: [{ at: 'Basil', name: 'gong', gain: -8 }, { at: 'whole country', name: 'uhoh', gain: -8 }],
    },
    { at: 'So you block', bg: 'balkan',
      cam: { s0: 1.0, s1: 1.07 },
      back: (t, lt) => { const n = clamp(lt / 1.6); return oePalisade(-40, -40 + 1160 * Ease.out(n), 1500, 300); },
      actors: [
        { id: 's1', x: 250, y: 1820, s: 1.2, pose: 'hold', props: ['plank'], expr: 'grimace' },
        { id: 'hero', x: 720, y: 1840, s: 1.35, pose: 'hold', props: ['plank'], expr: 'happy' }],
      sfx: [{ at: 'block', name: 'thud', gain: -4 }, { at: 'wooden wall', name: 'thud' }],
    },
    { at: 'Basil attacks it', bg: 'balkan', bgo: { dusk: true },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt) => oePalisade(-40, 1120, 1500, 300, { arrows: [[180, 1300, 20], [470, 1250, 35], [760, 1320, 15], [940, 1270, 28]].filter((_, i) => lt > .25 + i * .3) }),
      front: (t, lt) => { let s = ''; for (let i = 0; i < 4; i++) { const q = ((lt * .9 + i * .25) % 1); s += oeArrow(1200 - q * 900, 300 + q * 700 - Math.sin(q * Math.PI) * 220, 25 + q * 20, .9); } return s; },
      actors: [
        { id: 'hero', x: 360, y: 1860, s: 1.3, pose: 'stand', props: ['spear'], expr: 'scared', keys: [{ at: 'wall holds', expr: 'happy' }, { at: 'wall holds', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 's2', x: 780, y: 1860, s: 1.25, pose: 'stand', props: ['spear'], expr: 'scared', keys: [{ at: 'wall holds', expr: 'happy' }] }],
      sfx: [{ at: 'attacks', name: 'whoosh_fast' }, { at: 'again', name: 'thud', gain: -6 }, { at: 'and again', name: 'thud', gain: -6 }, { at: 'holds', name: 'ding', gain: -6 }],
    },
    { at: "You're winning", bg: 'balkan',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => oePalisade(-40, 1120, 1420, 260),
      actors: [
        { id: 's0', x: 170, y: 1820, s: 1.1, pose: 'armsUp', props: [], keys: [{ at: 'winning', fx: 'hop', dur: .35, amp: 50 }, { at: 'actually', fx: 'hop', dur: .35, amp: 50 }] },
        { id: 's3', x: 910, y: 1820, s: 1.1, pose: 'armsUp', props: [], keys: [{ at: 'winning+0.15', fx: 'hop', dur: .35, amp: 50 }, { at: 'actually+0.15', fx: 'hop', dur: .35, amp: 50 }] },
        { id: 'hero', x: 540, y: 1880, s: 1.35, pose: 'armsUp', expr: 'happy', keys: [{ at: 'actually', fx: 'hop', dur: .4, amp: 60 }] }],
      particles: [{ kind: 'leaves', n: 24, seed: 3 }],
      sfx: [{ at: 'actually winning', name: 'fanfare', gain: -6 }],
    },
    { at: 'Then one morning', bg: 'balkan', music: 'dark',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      back: (t) => oePalisade(-40, 1120, 1420, 260),
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.55, pose: 'stand', props: ['spear'], expr: 'happy',
        keys: [{ at: 'shouting', expr: 'worried' }, { at: 'From behind', expr: 'shocked' }, { at: 'From behind', flip: true, look: 1 }, { at: 'From behind', fx: 'shake', dur: .4, amp: 12 }] }],
      shakes: [{ at: 'behind you', amp: 14, dur: .3 }],
      sfx: [{ at: 'shouting', name: 'whoosh', gain: -6 }, { at: 'behind you', name: 'boom', gain: -4 }],
    },
    { at: "Basil's men climbed", bg: 'balkan', bgo: {
        ridgeMen: (t, ) => { let s = ''; for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 4; s += CharSvg({ ...BYZ, beard: i % 3 ? null : 'full', robe: ['#8e2330', '#2f5e9e', '#6e2a7a'][i % 3], x: 340 + side * (40 + k * 230), y: 720 + k * 300, s: .26 + k * .08, t, seed: i, shadow: false }); } return s; } },
      cam: { s0: 1.0, s1: 1.18, oy: 1050 },
      actors: [{ id: 'basil', x: 800, y: 1840, s: 1.2, expr: 'smug', pose: 'point', z: 2 }],
      sfx: [{ at: 'over the mountain', name: 'whoosh_big', gain: -4 }],
    },
    { at: "Now you're trapped", bg: 'balkan', bgo: { dusk: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [
        { id: 'byzA', x: 130, y: 1780, s: 1.25, z: 1 },
        { id: 'byzC', x: 950, y: 1780, s: 1.25, z: 1 },
        { id: 'byzB', x: 540, y: 1500, s: .8, z: 0 },
        { id: 'hero', x: 540, y: 1870, s: 1.3, z: 2, pose: 'armsUp', expr: 'scared', shiver: 2 }],
      overlays: [{ type: 'label', at: 'fifteen thousand', text: '15,000', size: 150, y: 140 }],
      sfx: [{ at: 'trapped', name: 'slash', gain: -6 }],
    },
    { at: 'You think, maybe', bg: 'balkan', bgo: { dusk: true },
      cam: { s0: 1.25, s1: 1.3, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.6, pose: 'pray', expr: 'worried', lookY: -1, keys: [{ at: 'let us go', expr: 'happy' }] }],
    },
    { at: 'And he does', bg: 'balkan', bgo: { camp: true, dusk: true },
      cam: { s0: 1.2, s1: 1.32, oy: 950 },
      actors: [{ id: 'basil', x: 540, y: 1900, s: 1.6, expr: 'happy', pose: 'hips',
        keys: [{ at: 'he does', fx: 'nod', dur: .5 }, { at: 'But first', expr: 'smug' }, { at: 'idea', pose: 'point' }] }],
      sfx: [{ at: 'idea', name: 'ding', gain: -6 }],
    },
    { at: 'He splits you', bg: 'dark', bgo: { col: '#1a0a0c' },
      cam: { s0: 1.0, s1: 1.04 },
      back: (t, lt) => oeGroups(t, lt),
      overlays: [{ type: 'poster', at: 'groups', lines: [['GROUPS OF', 'w'], ['100', 'r']], y: 120 }],
      capY: 1750,
      sfx: [{ at: 'groups', name: 'pop', gain: -6 }],
    },
    { at: 'And in every group', bg: 'balkan', bgo: { night: true, fire: { x: 900, y: 1330, s: .8 } }, music: 'dark',
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      actors: [
        { id: 's0', props: [], x: 200, y: 1800, s: 1.2, expr: 'scared', shiver: 2 },
        { id: 's1', props: [], x: 540, y: 1860, s: 1.3, expr: 'scared', shiver: 2 },
        { id: 's2', props: [], x: 880, y: 1800, s: 1.2, expr: 'scared', shiver: 2 }],
      overlays: [{ type: 'fadeblack', at: 'lose', out: true, dur: .35 }],
      sfx: [{ at: 'lose their eyes$', name: 'boom', gain: -6 }],
    },
    { at: "Then it's your turn", bg: 'balkan', bgo: { night: true, fire: { x: 180, y: 1300, s: .8 } },
      cam: { s0: 1.25, s1: 1.35, oy: 950 },
      actors: [
        { id: 'byzA', x: 900, y: 1820, s: 1.5, z: 1, expr: 'angry' },
        { id: 'hero', x: 420, y: 1920, s: 1.6, z: 2, expr: 'scared', shiver: 3 }],
      overlays: [{ type: 'fadeblack', at: 'take one', out: true, dur: .25 }],
    },
    { at: 'Because somebody', bg: 'sunvoid', bgo: { top: '#3a1418', bot: '#160709', sunCol: '#a5302b' }, trans: 'flash',
      cam: { s0: 1.3, s1: 1.42, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.65, bandage: 'one', expr: 'sad', look: 0 }],
      sfx: [{ at: 'walk them home', name: 'sad', gain: -6 }],
    },
    { at: "So now you're the guide", bg: 'balkan', bgo: { road: true, dust: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      front: (t) => oeColumn(t, oeColumnPts(9, [380, 1110, .12], [1100, 1420, .5], [440, 1900, 1.1]), { hero: true, seed: 2 }),
      capY: 1050,
    },
    { at: 'Ninety-nine men follow', bg: 'balkan', bgo: { road: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [
        { id: 'b3', x: 270, y: 1700, s: 1.0, z: 1, hands: [[-90, -125], [150, -250]] },
        { id: 'hero', x: 640, y: 1880, s: 1.45, z: 2, bandage: 'one', pose: 'point', props: ['staff'], expr: 'worried', talk: true, keys: [{ at: 'voice$', talk: false }] }],
    },
    { at: 'You shout every rock', bg: 'balkan', bgo: { road: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      back: (t) => g(ell(0, 0, 150, 70, '#8f8a80', 'stroke="#4f4a40" stroke-width="7"') + ell(-30, -30, 90, 40, '#a7a196'), 'translate(300,1720)'),
      actors: [{ id: 'hero', x: 700, y: 1820, s: 1.35, bandage: 'one', pose: 'point', props: ['staff'], expr: 'shocked', talk: true, flip: true }],
      overlays: [{ type: 'bubble', at: 'rock', text: 'ROCK!', x: 470, y: 900 }],
    },
    { at: 'Every root', bg: 'balkan', bgo: { road: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      back: (t) => stroke('M-100,1700 Q150,1650 300,1730 Q420,1790 520,1700', '#6e4523', 34) + stroke('M150,1690 Q220,1760 180,1820', '#6e4523', 22),
      actors: [{ id: 'hero', x: 760, y: 1820, s: 1.35, bandage: 'one', pose: 'point', props: ['staff'], expr: 'shocked', talk: true, flip: true }],
      overlays: [{ type: 'bubble', at: 'root', text: 'ROOT!', x: 520, y: 900 }],
    },
    { at: 'Every river', bg: 'balkan', bgo: { road: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      back: (t) => path('M-200,1560 Q540,1500 1280,1600 L1280,1760 Q540,1680 -200,1740Z', '#5aa0d0', 'stroke="#2e6a96" stroke-width="7"') + [0, 1, 2].map(i => stroke(`M${100 + i * 330 + (t * 80) % 120},${1630 + i * 10} q30,-14 60,0`, '#d8eef8', 6)).join(''),
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.35, bandage: 'one', pose: 'armsUp', expr: 'shocked', talk: true }],
      overlays: [{ type: 'bubble', at: 'river', text: 'RIVER!', x: 540, y: 820 }],
      sfx: [{ at: 'river', name: 'squish', gain: -10 }],
    },
    { at: 'At night', bg: 'balkan', bgo: { night: true, fire: { x: 540, y: 1560, s: 1 } },
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'b0', x: 190, y: 1820, s: 1.1, pose: 'seated', z: 1, talk: true, keys: [{ at: 'close$', talk: false }] },
        { id: 'b2', x: 880, y: 1820, s: 1.1, pose: 'seated', z: 1 }],
      overlays: [{ type: 'bubble', at: 'are we close', until: 'always', text: 'ARE WE<br>CLOSE?', x: 300, y: 1020 }],
    },
    { at: 'And you always say yes', bg: 'balkan', bgo: { night: true, fire: { x: 180, y: 1320, s: .7 } },
      cam: { s0: 1.25, s1: 1.3, oy: 950 },
      actors: [{ id: 'hero', x: 560, y: 1900, s: 1.6, bandage: 'one', expr: 'worried', sweat: true, keys: [{ at: 'yes', expr: 'happy' }, { at: 'yes', fx: 'nod', dur: .5 }] }],
      sfx: [{ at: 'yes', name: 'pop_hi', gain: -8 }],
    },
    { at: 'For weeks', bg: 'balkan', bgo: { dusk: true, road: true, dust: true },
      cam: { s0: 1.0, s1: 1.12, oy: 1150 },
      back: (t) => oeColumn(t, oeColumnPts(9, [700, 1090, .08], [880, 1180, .16], [470, 1260, .3]), { seed: 3 }),
      front: (t) => oeColumn(t, oeColumnPts(7, [470, 1290, .3], [0, 1500, .6], [560, 1900, 1.1]), { hero: true, seed: 1, heroExpr: 'sad' }),
      capY: 1050,
    },

    // ---------------- THE FORTRESS ----------------
    { at: 'Finally, you see the fortress', bg: 'balkan', bgo: { dusk: true, fortress: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [{ id: 'hero', x: 780, y: 1900, s: 1.25, bandage: 'one', pose: 'point', props: ['staff'], expr: 'worried', keys: [{ at: 'fortress', expr: 'happy' }] }],
      sfx: [{ at: 'fortress', name: 'sparkle', gain: -8 }],
    },
    { at: 'Tsar Samuel runs out', bg: 'balkan', bgo: { dusk: true, fortress: true },
      cam: { s0: 1.05, s1: 1.15, oy: 1250 },
      actors: [{ id: 'samuel', x: 540, y: 1300, s: .55, expr: 'happy', pose: 'armsUp',
        keys: [{ at: 'runs', y: 1840, s: 1.35, dur: 1.2, ease: 'out' }, { at: 'runs', fx: 'hop', dur: .3, amp: 30 }, { at: 'meet', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'Samuel', name: 'fanfare', gain: -8 }],
    },
    { at: 'But nobody waves back', bg: 'balkan', bgo: { dusk: true, road: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      front: (t) => oeColumn(t, oeColumnPts(8, [800, 1120, .14], [960, 1380, .42], [420, 1860, 1.05]), { seed: 4 }),
      actors: [{ id: 'samuel', x: 860, y: 1950, s: 1.3, z: 9, flip: true, pose: 'wave', expr: 'happy', keys: [{ at: 'Nobody can', pose: 'stand', expr: 'worried' }] }],
      capY: 1050,
      music: null,
    },
    { at: 'He looks at the line', bg: 'balkan', bgo: { dusk: true, fortress: true },
      cam: { s0: 1.25, s1: 1.3, oy: 950 },
      actors: [{ id: 'samuel', x: 540, y: 1900, s: 1.6, expr: 'shocked', pose: 'stand',
        keys: [{ at: 'falls', rot: -84, x: 880, y: 1560, dur: .45, ease: 'bounce' }, { at: 'falls', expr: 'sleep' }] }],
      shakes: [{ at: 'ground', amp: 22, dur: .4 }],
      sfx: [{ at: 'line', name: 'reveal_hit', gain: -8 }, { at: 'ground', name: 'thud' }],
      music: 'dark',
    },
    { at: 'Two days later', bg: 'dark', bgo: { col: '#120a10' }, trans: 'fade',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => candle(300, 1500, t) + candle(780, 1500, t) + rect(330, 1450, 420, 60, '#6b3e1f', 'rx="10"') + g(_oe_hat({ hat: 'crown' }, 100), 'translate(540,1600) scale(1.6) rotate(-14)'),
      overlays: [{ type: 'label', at: 'Two days', text: 'TWO DAYS LATER', size: 110, y: 200 }],
      sfx: [{ at: "he's dead", name: 'sad', gain: -4 }],
    },

    // ---------------- TWIST ----------------
    { at: 'And Basil', bg: 'balkan', bgo: { camp: true }, music: 'mischief', trans: 'whip',
      cam: { s0: 1.2, s1: 1.3, oy: 950 },
      actors: [{ id: 'basil', x: 540, y: 1900, s: 1.6, expr: 'smug', pose: 'hips', keys: [{ at: 'nickname', expr: 'happy' }, { at: 'nickname', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'nickname', name: 'sparkle', gain: -6 }],
    },
    { at: 'The Bulgar Slayer', bg: 'sunvoid', bgo: { top: '#3d1a52', bot: '#1a0a26', sunCol: '#7a3aa0' }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'basil', x: 540, y: 1800, s: 1.5, expr: 'smug', pose: 'hips' }],
      overlays: [{ type: 'poster', at: 'Bulgar', lines: [['THE BULGAR', 'w'], ['SLAYER', 'r']], y: 120 }],
      sfx: [{ at: 'Slayer', name: 'gong', gain: -6 }],
    },
    { at: 'History still calls', bg: 'dark', bgo: { col: '#2a1a12' },
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      back: (t) => oeBook(t),
      capY: 1800,
      sfx: [{ at: 'today', name: 'pop', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'balkan', bgo: { night: true, road: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.2, oy: 1150 },
      front: (t) => oeColumn(t, oeColumnPts(10, [500, 1110, .1], [700, 1350, .3], [540, 1700, .62]), { hero: true, seed: 5, heroExpr: 'sad' }),
      capY: 1800,
    },
    { at: 'Just look up', bg: 'balkan', bgo: { night: true },
      cam: { s0: 1.25, s1: 1.4, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1920, s: 1.6, bandage: 'one', expr: 'sad', look: 0,
        keys: [{ at: 'Kleidion$+0.35', expr: 'scared' }, { at: 'Kleidion$+0.35', fx: 'shake', dur: .4, amp: 10 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'BATTLE OF KLEIDION', typeDur: 1.1, y: 140 }],
      sfx: [{ at: 'Kleidion$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
