// THE POOP TASTER (King Goujian of Yue, ~494-473 BC) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).

// =====================================================================
// Episode-specific art (ancient China, Spring and Autumn period)
// =====================================================================

// ---------- hats ----------
const _kt_hat = hat;
hat = (o, r) => {
  if (o.hat === 'guan') // small gold crown-cap on a topknot, with a hairpin
    return ell(0, -r * 1.0, r * .34, r * .2, '#1f1a1c')
      + path(`M${-r * .32},${-r * .95} L${-r * .38},${-r * 1.38} Q0,${-r * 1.62} ${r * .38},${-r * 1.38} L${r * .32},${-r * .95} Z`, '#f2c230', 'stroke="#b88a12" stroke-width="5"')
      + stroke(`M${-r * .62},${-r * 1.2} L${r * .62},${-r * 1.2}`, '#b88a12', 7) + circ(r * .64, -r * 1.2, r * .08, '#d63a2f')
      + circ(0, -r * 1.3, r * .08, '#2e8b7a');
  if (o.hat === 'mian') { // flat royal board with bead strings
    let s = rect(-r * .34, -r * 1.25, r * .68, r * .4, '#1d1a22', 'rx="6"') + rect(-r * .9, -r * 1.42, r * 1.8, r * .2, '#1d1a22', 'rx="5" stroke="#f2c230" stroke-width="5"');
    for (let i = -3; i <= 3; i++) { const x = i * r * .26; s += stroke(`M${x},${-r * 1.24} L${x},${-r * .78}`, '#f2c230', 3); for (let k = 0; k < 3; k++) s += circ(x, -r * 1.12 + k * r * .15, r * .055, k % 2 ? '#d63a2f' : '#f2c230'); }
    return s;
  }
  if (o.hat === 'helmet') // bronze helmet with red plume
    return path(`M${-r * 1.06},${-r * .05} Q${-r * 1.1},${-r * 1.1} 0,${-r * 1.14} Q${r * 1.1},${-r * 1.1} ${r * 1.06},${-r * .05} L${r * .8},${-r * .1} L${r * .8},${-r * .4} L${-r * .8},${-r * .4} L${-r * .8},${-r * .1} Z`, '#a8752f', 'stroke="#6e4a1a" stroke-width="5"')
      + rect(-r * 1.1, -r * .5, r * 2.2, r * .14, '#6e4a1a', 'rx="5"') + rect(-r * .08, -r * 1.5, r * .16, r * .4, '#6e4a1a')
      + path(`M0,${-r * 1.5} Q${r * .5},${-r * 1.9} ${r * .9},${-r * 1.4} Q${r * .4},${-r * 1.55} 0,${-r * 1.4}Z`, '#d63a2f');
  if (o.hat === 'blackguan') // official's black cap
    return path(`M${-r * .5},${-r * .78} L${-r * .42},${-r * 1.3} L${r * .42},${-r * 1.3} L${r * .5},${-r * .78} Z`, '#1d1a22', 'stroke="#000" stroke-width="4"') + stroke(`M${-r * .6},${-r * .82} L${r * .6},${-r * .82}`, '#1d1a22', 10);
  return _kt_hat(o, r);
};

// ---------- beards ----------
const _kt_beard = beard;
beard = (o, r) => {
  const c = o.hairColor || '#1f1a1c';
  if (o.beard === 'stache') // thin droopy mustache + little goatee
    return path(`M0,${r * .3} Q${-r * .35},${r * .22} ${-r * .62},${r * .7} Q${-r * .3},${r * .38} 0,${r * .4} Q${r * .3},${r * .38} ${r * .62},${r * .7} Q${r * .35},${r * .22} 0,${r * .3}Z`, c)
      + path(`M${-r * .1},${r * .8} L0,${r * 1.15} L${r * .1},${r * .8}Z`, c);
  if (o.beard === 'kingbeard') // big black royal beard
    return path(`M${-r * .7},${r * .35} Q${-r * .55},${r * 1.5} 0,${r * 1.65} Q${r * .55},${r * 1.5} ${r * .7},${r * .35} Q${r * .3},${r * .85} 0,${r * .82} Q${-r * .3},${r * .85} ${-r * .7},${r * .35}Z`, c)
      + path(`M0,${r * .3} Q${-r * .45},${r * .18} ${-r * .75},${r * .5} Q${-r * .4},${r * .4} 0,${r * .42} Q${r * .4},${r * .4} ${r * .75},${r * .5} Q${r * .45},${r * .18} 0,${r * .3}Z`, c);
  return _kt_beard(o, r);
};

// ---------- tears ----------
const _kt_head = head;
head = (o) => {
  let s = _kt_head(o);
  if (o.tears) { const t = o.t || 0; for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const q = ((t * 1.6 + i * .5 + (sx > 0 ? .25 : 0)) % 1); s += path('M0,-12 Q9,2 0,10 Q-9,2 0,-12Z', '#8fd3ff', `transform="translate(${sx * 38 + sx * q * 14},${-2 + q * 110}) scale(1.4)" opacity="${1 - q * .6}"`); } }
  return s;
};

// ---------- hand props ----------
function poopBowl(t, s = 1, stink = true) {
  let b = path('M-80,-6 Q-74,64 0,70 Q74,64 80,-6Z', '#c58a2e', 'stroke="#7a5218" stroke-width="6"') + rect(-34, 64, 68, 16, '#7a5218', 'rx="6"')
    + stroke('M-62,22 Q0,38 62,22', '#7a5218', 4) + ell(0, -6, 80, 18, '#5a3a1a', 'stroke="#7a5218" stroke-width="5"');
  // swirl
  b += path('M-56,-6 Q-60,-34 -26,-36 Q-36,-62 0,-64 Q-6,-90 14,-104 Q20,-82 36,-70 Q60,-60 46,-38 Q70,-30 58,-6Z', '#7a4a22', 'stroke="#4a2a12" stroke-width="5"')
    + stroke('M-34,-30 Q0,-22 34,-36 M-14,-58 Q10,-52 30,-62', '#9a6234', 5, 'opacity=".8"');
  if (stink) for (let i = 0; i < 3; i++) { const ph = t * 3 + i * 2; b += stroke(`M${-36 + i * 36},-110 Q${-50 + i * 36 + Math.sin(ph) * 12},-150 ${-36 + i * 36},-190 Q${-22 + i * 36 + Math.sin(ph) * 12},-220 ${-36 + i * 36},-250`, '#9ccf5a', 7, 'opacity=".75"'); }
  return g(b, `scale(${s})`);
}
function jian(len = 1, glow = 0) { // bronze sword, gold hilt with teal inlay; origin = grip, blade points up
  let s = '';
  if (glow) s += path(`M0,${-560 * len} L22,${-520 * len} L22,-40 L-22,-40 L-22,${-520 * len}Z`, '#fff6c8', `opacity="${glow * .5}" stroke="#fff6c8" stroke-width="26"`);
  s += path(`M0,${-560 * len} L24,${-510 * len} L18,-40 L-18,-40 L-24,${-510 * len}Z`, '#d9b45a', 'stroke="#7a5a1a" stroke-width="5"')
    + stroke(`M0,${-540 * len} L0,-50`, '#a8822f', 5);
  for (let i = 0; i < 6; i++) s += path(`M0,${-120 - i * 60 * len} l12,24 l-12,24 l-12,-24z`, '#3d6f6a', 'opacity=".55"');
  s += rect(-50, -46, 100, 22, '#2e8b7a', 'rx="8" stroke="#1d5a50" stroke-width="5"') + circ(-30, -35, 6, '#7fe0d0') + circ(30, -35, 6, '#7fe0d0')
    + rect(-12, -24, 24, 92, '#5a3a1a', 'rx="6"') + stroke('M-12,0 L12,10 M-12,24 L12,34 M-12,48 L12,58', '#c9a227', 4)
    + ell(0, 78, 26, 12, '#c9a227', 'stroke="#7a5a1a" stroke-width="4"');
  return s;
}
const _kt_props = propsSvg;
propsSvg = (o, front) => {
  let s = _kt_props(o, front);
  if (!front) return s;
  const P = o.props || [], t = o.t || 0;
  const H0 = o.pose === 'seated' ? -112 : -180;
  if (P.includes('poopbowl')) s += g(poopBowl(t, .9, o.stink !== false), `translate(0,${H0 + 4})`);
  if (P.includes('spoon')) { const [hx, hy] = handPositions(o)[1]; s += g(stroke('M0,0 L0,-120', '#c9a227', 12) + ell(0, -132, 22, 28, '#c9a227', 'stroke="#8a6a12" stroke-width="4"') + ell(0, -136, 12, 14, '#7a4a22'), `translate(${hx},${hy}) rotate(${o.spoonRot ?? -20})`); }
  if (P.includes('jian')) { const [hx, hy] = handPositions(o)[1]; s += g(jian(.55), `translate(${hx},${hy}) rotate(${o.swordRot ?? 20}) scale(.8)`); }
  if (P.includes('brush')) { const [hx, hy] = handPositions(o)[1]; s += g(stroke('M0,0 L0,-140', '#8a5a2b', 12) + rect(-34, -186, 68, 50, '#c9a35a', 'rx="10" stroke="#8a6a35" stroke-width="5"') + stroke('M-24,-186 L-26,-206 M0,-186 L0,-210 M24,-186 L26,-206', '#8a6a35', 4), `translate(${hx},${hy}) rotate(${o.brushRot ?? 30})`); }
  if (P.includes('banner')) { const [hx, hy] = handPositions(o)[1]; s += g(stroke('M0,60 L0,-420', '#5e3517', 12) + path('M6,-420 L190,-400 Q170,-330 190,-260 L6,-280Z', o.bannerCol || '#2e8b7a', 'stroke="#1d5a50" stroke-width="5"') + `<text x="98" y="-320" text-anchor="middle" font-family="Anton" font-size="62" fill="#fff6d8">${o.bannerTxt || '越'}</text>`, `translate(${hx},${hy})`); }
  return s;
};

// ---------- scenery helpers ----------
function cnRoof(w, h, col = '#2f4a4a', edge = '#1f3333') { // curved roof with upturned eaves, origin = eave line centre
  return path(`M${-w / 2 - 70},${-20} Q${-w / 2 - 40},${-10} ${-w / 2 + 10},${-36} Q${-w / 4},${-h * .7} ${-w / 4},${-h} L${w / 4},${-h} Q${w / 4},${-h * .7} ${w / 2 - 10},${-36} Q${w / 2 + 40},${-10} ${w / 2 + 70},${-20} Q${w / 2 + 40},${10} ${w / 2},${8} L${-w / 2},${8} Q${-w / 2 - 40},${10} ${-w / 2 - 70},${-20}Z`, col, `stroke="${edge}" stroke-width="6"`)
    + rect(-w / 4 - 30, -h - 16, w / 2 + 60, 22, edge, 'rx="8"') + path(`M${-w / 4 - 30},${-h - 16} q-30,-30 -10,-50 q6,26 30,30Z`, '#f2c230') + path(`M${w / 4 + 30},${-h - 16} q30,-30 10,-50 q-6,26 -30,30Z`, '#f2c230')
    + Array.from({ length: 9 }, (_, i) => stroke(`M${(i - 4) * w / 9},4 L${(i - 4) * w / 20},${-h + 6}`, edge, 3, 'opacity=".5"')).join('');
}
function cnHall(x, y, s = 1, o = {}) { // palace hall, origin = bottom centre
  let h = rect(-330, -20, 660, 40, '#c9bfae', 'stroke="#9a8f7c" stroke-width="5"');
  h += rect(-280, -300, 560, 280, '#f1e4c8');
  for (let i = 0; i < 4; i++) { const xx = -250 + i * 145; h += rect(xx, -280, 110, 240, '#e6cf98', 'stroke="#8a5a2b" stroke-width="5"'); for (let k = 1; k < 4; k++) h += stroke(`M${xx + k * 27.5},-280 L${xx + k * 27.5},-40`, '#8a5a2b', 3); for (let k = 1; k < 5; k++) h += stroke(`M${xx},${-280 + k * 48} L${xx + 110},${-280 + k * 48}`, '#8a5a2b', 3); }
  for (const xx of [-290, -140, 120, 270]) h += rect(xx, -320, 22, 300, '#c9302c', 'stroke="#8e1f1b" stroke-width="4"');
  h += rect(-310, -340, 620, 30, '#c9302c') + rect(-310, -324, 620, 8, '#f2c230');
  h += g(cnRoof(640, 170, o.roof || '#2f4a4a', o.roofEdge || '#1f3333'), 'translate(0,-336)');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function karst(x, y, s = 1, col = '#5f9a7a', hi = '#79b592') { // rounded Chinese mountain peak
  return g(path('M-230,0 Q-220,-180 -120,-300 Q-60,-380 0,-390 Q70,-380 110,-290 Q170,-160 230,0Z', col) + path('M0,-390 Q70,-380 110,-290 Q170,-160 230,0 L60,0 Q80,-200 0,-390Z', '#000', 'opacity=".08"') + path('M-120,-300 Q-60,-380 0,-390 Q-40,-330 -70,-250Z', hi, 'opacity=".7"'), `translate(${x},${y}) scale(${s})`);
}
function karstRange(y, s, cols, seed = 4, n = 6, px = 0) { const R = rng(seed); let o = ''; for (let i = 0; i < n; i++) o += karst(-60 + i * (W + 120) / (n - 1) + (R() - .5) * 80 + px, y, s * (.7 + R() * .5), cols[i % cols.length][0], cols[i % cols.length][1]); return o; }
function blossomTree(x, y, s = 1) {
  return g(stroke('M0,0 Q-10,-120 10,-220 M6,-150 Q60,-200 110,-230 M4,-180 Q-60,-230 -100,-250', '#6b4027', 22)
    + [[0, -280, 110], [110, -250, 80], [-100, -270, 80], [50, -330, 70], [-50, -320, 70]].map(([a, b, r]) => circ(a, b, r, '#f4a6c4')).join('')
    + [[20, -300, 50], [-70, -280, 40], [100, -260, 34]].map(([a, b, r]) => circ(a, b, r, '#f9c9da')).join(''), `translate(${x},${y}) scale(${s})`);
}
function cnBanner(x, y, s = 1, col = '#c9302c', txt = '吳', t = 0) {
  const w = Math.sin(t * 3 + x) * 10;
  return g(stroke('M0,0 L0,-420', '#5e3517', 12) + path(`M6,-420 L${170 + w},${-410} Q${150 + w},-345 ${170 + w},-280 L6,-290Z`, col, `stroke="${shade(col, -.3)}" stroke-width="5"`) + `<text x="${86 + w / 2}" y="-326" text-anchor="middle" font-family="Anton" font-size="62" fill="#fff6d8">${txt}</text>`, `translate(${x},${y}) scale(${s})`);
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
  return g(rect(-330, -40, 660, 40, '#7e1a16') + rect(-300, -80, 600, 40, '#a8302a') // steps
    + rect(-240, -560, 480, 480, '#3b6f8f', 'stroke="#c9a227" stroke-width="14"') + path('M-230,-180 Q-150,-420 -60,-250 Q0,-480 90,-250 Q160,-380 230,-180Z', '#5f9a7a') + circ(140, -430, 50, '#e8352b') // painted screen
    + rect(-150, -330, 300, 250, '#b8302b', 'rx="16" stroke="#7e1a16" stroke-width="8"') + rect(-190, -230, 40, 150, '#c9a227', 'rx="10"') + rect(150, -230, 40, 150, '#c9a227', 'rx="10"'), `translate(${x},${y}) scale(${s})`);
}
function cnBed(x, y, s = 1) {
  return g(rect(-300, -520, 600, 30, '#7e1a16') + rect(-300, -520, 26, 520, '#7e1a16') + rect(274, -520, 26, 520, '#7e1a16')
    + path('M-274,-490 Q-200,-300 -250,-60 L-180,-60 Q-150,-300 -220,-490Z', '#d9a441', 'opacity=".9"') + path('M274,-490 Q200,-300 250,-60 L180,-60 Q150,-300 220,-490Z', '#d9a441', 'opacity=".9"')
    + rect(-280, -160, 560, 120, '#a8452a', 'stroke="#6e2c1a" stroke-width="6"') + rect(-260, -200, 520, 50, '#f3ead8', 'rx="20"'), `translate(${x},${y}) scale(${s})`);
}
function stickPile(x, y, s = 1) {
  const R = rng(17); let p = '';
  for (let i = 0; i < 26; i++) { const yy = -10 - R() * 70, x0 = -260 + R() * 80, x1 = 180 + R() * 90, col = ['#8a5a2b', '#6b4027', '#a0703f'][i % 3]; p += stroke(`M${x0},${yy + (R() - .5) * 30} L${x1},${yy + (R() - .5) * 30}`, col, 12 + R() * 6); if (i % 4 === 0) p += stroke(`M${x0 + 120},${yy} l-30,-30`, col, 7); }
  return g(ell(0, 0, 300, 26, '#000', 'opacity=".2"') + p, `translate(${x},${y}) scale(${s})`);
}
function gallbladder(x, y, t, s = 1) { // hanging bitter gall on a string
  const sw = Math.sin(t * 1.6) * 6;
  return g(g(stroke('M0,-900 L0,-40', '#5a3a1a', 4) + path('M0,-50 Q46,-40 44,10 Q40,70 0,80 Q-40,70 -44,10 Q-46,-40 0,-50Z', '#5a9a3a', 'stroke="#2f5e1f" stroke-width="6"') + path('M-18,-20 Q-26,10 -14,40', 'none', 'stroke="#b8e08a" stroke-width="8" stroke-linecap="round" opacity=".7"'), `rotate(${sw})`), `translate(${x},${y}) scale(${s})`);
}
function horse(x, y, s = 1, t = 0, flip = false) {
  const nod = Math.sin(t * 2) * 4;
  let h = ell(0, -260, 230, 110, '#8a5a3a', 'stroke="#5a3520" stroke-width="6"');
  for (const lx of [-170, -110, 120, 180]) h += rect(lx - 20, -200, 40, 200, '#7a4a2e', 'stroke="#5a3520" stroke-width="5" rx="10"') + rect(lx - 24, -26, 48, 26, '#2a1d17', 'rx="6"');
  h += g(path('M150,-300 Q200,-460 260,-500 Q340,-520 380,-470 Q400,-430 360,-410 Q300,-400 280,-360 Q250,-300 230,-240Z', '#8a5a3a', 'stroke="#5a3520" stroke-width="6"') + circ(330, -470, 10, '#1d1a1f') + ell(372, -440, 8, 6, '#3a2416') + path('M250,-500 Q230,-420 190,-330 Q210,-420 210,-480Z', '#2a1d17') + path('M290,-505 L300,-550 L320,-505Z', '#7a4a2e'), `rotate(${nod} 200 -300)`);
  h += path('M-225,-280 Q-300,-240 -290,-120 Q-260,-200 -220,-240Z', '#2a1d17');
  h += ell(-30, -300, 120, 30, '#a8783a', 'opacity=".3"');
  return g(h, `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
}
function stoneHut(x, y, s = 1) {
  let h = rect(-240, -300, 480, 300, '#8d8a85', 'stroke="#5e5b57" stroke-width="6"');
  const R = rng(5); for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) h += rect(-236 + i * 80 + (r % 2) * 40 + (R() - .5) * 8, -296 + r * 50, 70, 42, ['#9d9a94', '#7f7c77', '#a8a49e'][(r + i) % 3], 'rx="12" stroke="#5e5b57" stroke-width="3"');
  h += rect(-70, -190, 140, 190, '#2a1d17', 'rx="8"');
  h += path('M-300,-280 Q-200,-440 0,-480 Q200,-440 300,-280 Q0,-250 -300,-280Z', '#c9a35a', 'stroke="#8a6a35" stroke-width="6"');
  for (let i = -5; i <= 5; i++) h += stroke(`M${i * 52},-270 L${i * 22},-460`, '#8a6a35', 3, 'opacity=".6"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function cityWall(y, o = {}) { // Wu capital wall + gate tower, origin = ground line
  let s = rect(-200, y - 520, W + 400, 520, '#8d7f6a', 'stroke="#5e5444" stroke-width="6"');
  for (let r = 0; r < 9; r++) for (let i = -2; i < 14; i++) s += rect(i * 100 + (r % 2) * 50, y - 520 + r * 58, 96, 54, 'none', 'stroke="#6e6352" stroke-width="3" opacity=".6"');
  for (let i = -2; i < 14; i++) s += rect(i * 100 + 10, y - 570, 60, 50, '#8d7f6a', 'stroke="#5e5444" stroke-width="5"');
  s += path(`M380,${y} L380,${y - 260} Q540,${y - 380} 700,${y - 260} L700,${y}Z`, o.open ? '#2a1d17' : '#7e1a16', 'stroke="#4a3020" stroke-width="8"');
  if (!o.open) { s += stroke(`M540,${y - 330} L540,${y}`, '#4a1010', 6); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) s += circ(410 + i * 34 + (i > 1 ? 120 : 0), y - 230 + r * 55, 8, '#f2c230'); }
  s += cnHall(540, y - 560, .7, { roof: '#3a3a44', roofEdge: '#22222a' });
  return s;
}
function army(t, o = {}) { // massed soldiers seen from the front: helmets + spears + banners
  const R = rng(o.seed || 9); let s = '';
  const rows = o.rows || 4, y0 = o.y ?? 1200, sc0 = o.s ?? .5;
  for (let r = 0; r < rows; r++) {
    const sc = sc0 * (1 + r * .35), y = y0 + r * 120 * (1 + r * .3), per = Math.round((o.per || 9) - r * 1.5);
    for (let i = 0; i < per; i++) {
      const x = (i + .5) * W / per + (R() - .5) * 30 + (r % 2) * 30;
      const bob = Math.sin(t * 6 + i + r) * (o.march ? 6 : 1.5);
      let p = path('M-70,0 L-80,-180 Q0,-210 80,-180 L70,0Z', o.col || '#2e8b7a', 'stroke="#1d5a50" stroke-width="5"') + rect(-80, -120, 160, 20, '#a8752f');
      p += circ(0, -260, 80, '#d9ae7f', 'stroke="#a8825a" stroke-width="4"') + circ(-26, -262, 8, '#3a2416') + circ(26, -262, 8, '#3a2416') + stroke('M-16,-224 L16,-224', '#3a2416', 5);
      p += path('M-84,-262 Q-88,-345 0,-350 Q88,-345 84,-262 L60,-270 L60,-300 L-60,-300 L-60,-270Z', '#a8752f', 'stroke="#6e4a1a" stroke-width="5"') + path('M0,-350 Q40,-400 70,-360 Q30,-370 0,-340Z', '#d63a2f');
      p += stroke('M96,20 L96,-470', '#6b4027', 10) + path('M96,-470 L82,-520 L96,-560 L110,-520Z', '#c9ccd4', 'stroke="#7a7e88" stroke-width="4"') + circ(96, -140, 22, '#d9ae7f');
      s += g(p, `translate(${x},${y + bob}) scale(${sc})`);
    }
    if (o.banners && r === 0) for (let i = 0; i < 3; i++) s += cnBanner(150 + i * 380, y - 80 * sc, sc * 1.3, o.col || '#2e8b7a', o.txt || '越', t);
  }
  return s;
}
function glassCase(x, y, w = 560, h = 300) {
  return g(rect(-w / 2 - 20, 0, w + 40, 360, '#4a4f5a', 'stroke="#2b2f38" stroke-width="6"') + rect(-w / 2, -h, w, h, '#bfe6ff', 'opacity=".22" stroke="#e8f6ff" stroke-width="8"') + path(`M${-w / 2 + 30},${-h + 20} L${-w / 2 + 90},${-h + 20} L${-w / 2 + 20},-20 Z`, '#fff', 'opacity=".25"') + rect(-w / 2 - 30, -12, w + 60, 24, '#2b2f38') + rect(-90, 120, 180, 60, '#e9dcc0', 'rx="6"') + stroke('M-60,140 L60,140 M-60,160 L30,160', '#6b5a44', 6), `translate(${x},${y})`);
}

// ---------- backgrounds ----------
BG.china_valley = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#8fc6e0'], [.55, '#f3dcc0'], [1, '#f6e6c8']]);
  s += sun(820 + px * .1, 380, 170, '#e8352b');
  s += cloud(260 + px * .15, 300, 1) + cloud(860 + px * .15, 600, .8);
  s += karstRange(1050, 1.5, [['#9ab9c6', '#b7d0da'], ['#8aaebb', '#a8c6d1']], 3, 5, px * .15);
  s += karstRange(1100, 1.1, [['#5f9a7a', '#79b592'], ['#4f8a6b', '#6aa785']], 7, 6, px * .3);
  s += ground(1100, '#9ccf6b', '#b5dc85');
  s += path(`M${420 + px * .5},1100 Q${560 + px * .5},1300 ${380 + px * .5},1500 Q${200 + px * .5},1700 ${460 + px * .5},1920 L${760 + px * .5},1920 Q${520 + px * .5},1700 ${660 + px * .5},1500 Q${800 + px * .5},1300 ${500 + px * .5},1100Z`, '#7ec3e0', 'stroke="#5aa3c4" stroke-width="6"');
  if (o.hall !== false) s += cnHall(560 + px * .4, 1120, .75);
  s += blossomTree(130 + px * .6, 1260, 1.1) + blossomTree(980 + px * .6, 1220, .9);
  s += particles(t, 'petals', 20, 9);
  return s;
};
BG.wu_court = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#5e1a16');
  s += latticeWall(180, 1280);
  s += rect(-200, 120, W + 400, 70, '#7e1a16') + rect(-200, 150, W + 400, 12, '#f2c230');
  for (let i = 0; i < 16; i++) s += circ(-160 + i * 90, 135, 12, '#f2c230');
  if (o.throne !== false) s += throne(540, 1300, .95);
  if (o.bed) s += cnBed(540, 1330, 1.05);
  s += pillar(70, 160, 1300) + pillar(1010, 160, 1300);
  s += cnBanner(170, 1000, .9, '#c9302c', '吳', t) + g(cnBanner(0, 0, .9, '#c9302c', '吳', t), 'translate(910,1000) scale(-1,1)').replace(/<text[^>]*>[^<]*<\/text>/, '');
  s += rect(-200, 1280, W + 400, H, '#9a3a2a') + rect(-200, 1280, W + 400, 20, '#5e1a16');
  for (let i = 0; i < 8; i++) s += stroke(`M${-200 + i * 220},1300 L${-700 + i * 330},1920`, '#7e2a1e', 5, 'opacity=".7"');
  s += rect(-200, 1300, W + 400, 400, '#c9302c', 'opacity=".25"');
  if (o.lanterns !== false) s += lantern(250, 360, .9, t) + lantern(830, 360, .9, t);
  return s;
};
BG.battle = (t, o = {}) => {
  let s = sky([[0, '#5a2a3a'], [.5, '#d9623a'], [1, '#f0a85a']]);
  s += sun(540, 760, 280, '#f5d36a');
  s += karstRange(1080, 1.2, [['#7a3a3a', '#8e4a46'], ['#6a2e34', '#7e3c40']], 11, 6);
  s += ground(1080, '#8a6a4a', '#9a7a5a');
  const R = rng(4);
  for (let i = 0; i < 6; i++) { const x = R() * W, h = 200 + R() * 300; s += path(`M${x},1100 q${-60 + Math.sin(t + i) * 20},${-h / 2} ${10},${-h}`, 'none', `stroke="#3a2a2a" stroke-width="${40 + R() * 30}" opacity=".35" stroke-linecap="round"`); }
  s += g(cnBanner(0, 0, 1.2, '#2e8b7a', '越', t), 'translate(250,1500) rotate(-28)') + g(cnBanner(0, 0, 1.1, '#2e8b7a', '越', t), 'translate(880,1420) rotate(34)');
  for (let i = 0; i < 9; i++) s += stroke(`M${R() * W},${1300 + R() * 500} l${(R() - .5) * 160},${-60 - R() * 80}`, '#6b4027', 9);
  s += particles(t, 'embers', 40, 6);
  return s;
};
BG.stable = (t, o = {}) => {
  let s = sky([[0, '#7a8796'], [1, '#c4ccd4']]);
  s += cloud(250, 340, 1.2, '#e3e7ec') + cloud(820, 480, 1, '#e3e7ec');
  s += karstRange(1050, 1.2, [['#7d9488', '#92a89c'], ['#6e857a', '#859a8e']], 5, 6);
  s += ground(1060, '#8a8a6a', '#9a9a7a');
  if (o.hut !== false) s += stoneHut(o.hutX ?? 540, 1300, o.hutS ?? 1.1);
  for (let i = 0; i < 7; i++) s += rect(-40 + i * 190, 1240, 20, 140, '#6b4027'); s += rect(-200, 1270, W + 400, 16, '#7a4a2e') + rect(-200, 1320, W + 400, 16, '#7a4a2e');
  s += ell(900, 1700, 160, 40, '#c9a35a') + ell(880, 1680, 120, 30, '#d9b36a');
  if (o.rain !== false) { const R = rng(3); for (let i = 0; i < 70; i++) { const x = R() * W, y = ((R() * H + t * 1500) % H); s += stroke(`M${x},${y} l-10,44`, '#e8eef5', 3, 'opacity=".5"'); } }
  return s;
};
BG.yue_room = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#1d2236');
  s += latticeWall(200, 1260, '#2a2238', '#4a5a7a', '#232a40');
  s += circ(820, 520, 150, '#f7f1d0', 'opacity=".9"') + circ(820, 520, 230, '#f7f1d0', 'opacity=".1"');
  s += pillar(60, 160, 1280, 60) + pillar(1020, 160, 1280, 60);
  if (o.bed !== false) s += cnBed(o.bedX ?? 540, 1300, o.bedS ?? .9);
  s += rect(-200, 1260, W + 400, H, '#3a2a2a') + rect(-200, 1260, W + 400, 16, '#1d1515');
  s += path('M600,520 L1040,520 L1280,1920 L300,1920Z', '#f7f1d0', 'opacity=".06"');
  if (o.candles) s += candle(130, 1240, t);
  return s;
};
BG.wu_gate = (t, o = {}) => {
  let s = sky([[0, '#f0b98a'], [.6, '#f6dcb6'], [1, '#e8e0d0']]);
  s += sun(200, 420, 150, '#f5d36a');
  s += karstRange(1050, 1.0, [['#c9a89a', '#d9bcae']], 2, 6);
  s += cityWall(1260, o);
  if (o.flags) s += cnBanner(200, 780, .9, o.flagCol || '#c9302c', o.flagTxt || '吳', t) + cnBanner(780, 780, .9, o.flagCol || '#c9302c', o.flagTxt || '吳', t);
  s += ground(1260, '#b59a6a', '#c4aa7a');
  s += rect(-200, 1100, W + 400, 200, '#fff', 'opacity=".18"');
  return s;
};
BG.drill_field = (t, o = {}) => {
  let s = sky([[0, '#e9a15a'], [1, '#f6d29a']]);
  s += sun(540, 620, 240, '#d9392f');
  s += karstRange(1000, 1.1, [['#b06a4f', '#c47e62'], ['#9a5a44', '#ad6c55']], 6, 6);
  s += ground(1000, '#c9a35a', '#d9b36a');
  return s;
};
BG.dig = (t, o = {}) => {
  let s = sky([[0, '#9ab9c6'], [1, '#dbe6ea']]);
  s += cloud(300, 300, 1) + cloud(850, 420, .8);
  s += karstRange(760, .8, [['#7d9488', '#92a89c']], 8, 7);
  s += rect(-200, 740, W + 400, 80, '#8cbf6b');
  s += rect(-200, 800, W + 400, H, '#8a5a3a') + rect(-200, 800, W + 400, 30, '#6b4027');
  s += path('M60,900 L1020,900 L940,1700 L140,1700Z', '#5a3520', 'stroke="#4a2a14" stroke-width="8"');
  for (let i = 0; i < 5; i++) s += stroke(`M${100 + i * 30},${960 + i * 140} L${980 - i * 30},${960 + i * 140}`, '#4a2a14', 4, 'opacity=".5"');
  s += path('M240,1450 L840,1450 L800,1650 L280,1650Z', '#3a2010'); // coffin pit
  s += rect(-200, 700, 40, 1, '#000');
  s += stroke('M80,880 L80,700 M1000,880 L1000,700', '#6b4027', 10) + stroke('M80,720 L1000,720', '#e8c440', 6, 'stroke-dasharray="30 20"');
  return s;
};
BG.museum = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, o.dark ? '#1f2a33' : '#d9e3e6');
  s += rect(-200, 1250, W + 400, H, o.dark ? '#2b2620' : '#b8a68a') + stroke('M-200,1250 L1280,1250', o.dark ? '#14110e' : '#8a7a5e', 10);
  for (let i = 0; i < 6; i++) s += stroke(`M${-100 + i * 260},1250 L${-500 + i * 380},1920`, o.dark ? '#1a1612' : '#a8966e', 4, 'opacity=".6"');
  s += rect(140, 220, 800, 220, o.dark ? '#2b3a44' : '#c4d0d4') + `<text x="540" y="360" text-anchor="middle" font-family="Anton" font-size="96" fill="${o.dark ? '#4a5a66' : '#8a9aa0'}" letter-spacing="8">MUSEUM</text>`;
  s += path('M360,0 L720,0 L940,1300 L140,1300Z', '#fff6c8', `opacity="${o.dark ? .12 : .18}"`);
  return s;
};

// =====================================================================
// Cast
// =====================================================================
const HERO = { outfit: 'rags', hair: 'topknot', hat: 'guan', beard: 'stache', robe: '#a08a66', belt: '#6b5a44' };
const HERO_KING = { outfit: 'kimono', pattern: 'none', hair: 'topknot', hat: 'guan', beard: 'stache', robe: '#2e8b7a', belt: '#f2c230', collar: '#f3e6c0' };
const FUCHAI = { outfit: 'kimono', pattern: 'none', hair: 'topknot', hat: 'mian', beard: 'kingbeard', robe: '#b8302b', belt: '#f2c230', collar: '#1d1a22' };
const BLANKET = (y = 1260, w = 290) => ({ id: 'blanket', custom: () => path(`M${540 - w},${y} Q540,${y - 70} ${540 + w},${y} L${555 + w},${y + 70} L${525 - w},${y + 70}Z`, '#b8302b', 'stroke="#7e1a16" stroke-width="6"'), z: .5 });
const COURT = (robe, extra = {}) => ({ outfit: 'kimono', pattern: 'none', hair: 'topknot', hat: 'blackguan', robe, belt: '#1d1a22', collar: '#f3efe6', ...extra });

window.STORY = {
  title: 'The Poop Taster',
  musicFlavor: 'china',
  tail: 1.4,
  // whisper stretches 'are...' over the pause, so its caption would linger on the title card: hide it there
  hideCaptions: (t) => t >= resolveAt('The Poop Taster-0.35').t && t < resolveAt('Bro').t,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    king: HERO_KING,
    fuchai: FUCHAI,
    advisor: { outfit: 'kimono', pattern: 'none', hair: 'oldmonk', beard: 'monk', robe: '#5a4a8a', belt: '#c9a227', collar: '#e9e0cc' },
    c1: COURT('#3f6fb5'), c2: COURT('#7e57c2', { beard: 'stache' }), c3: COURT('#2e8b57'), c4: COURT('#d97a1e', { beard: 'stache' }),
    doc1: COURT('#4a7c8c', { hat: 'blackguan', beard: 'full', hairColor: '#6b6560' }),
    soldier: { outfit: 'armor', hair: 'short', hat: 'helmet', robe: '#2e8b7a', robe2: '#a8752f', beard: 'stache' },
    wuguard: { outfit: 'armor', hair: 'short', hat: 'helmet', robe: '#b8302b', robe2: '#6e4a1a' },
    dig1: { outfit: 'tunic', hair: 'short', hat: 'cap', capColor: '#3d5a80', robe: '#4a6a8a', belt: '#2f3240' },
    dig2: { outfit: 'tunic', hair: 'short', hat: 'cap', capColor: '#5a7a3a', robe: '#6a7a4a', belt: '#2f3240', beard: 'full' },
  },
  captions: {
    skip: ['The Poop Taster'],
    red: ['you have to live one', 'so cooked', "king's poop", 'But why', 'you lose', 'servant', 'laughs at you', 'taste his poop', 'goes quiet', 'good news', 'loves me like you', 'kill him now', 'pile of sticks', 'bitter gallbladder', 'whole army', 'I let you go', 'remember the taste', 'Wu is gone', 'still sharp', 'museum', 'King Goujian'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who+1.6',          // whisper stretches 'are...' across the pause, so anchor on 'who'
    title: 'The Poop Taster-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE POOP TASTER', halo: true, bg: '#6e1a1a', char: { ...HERO, pose: 'hold', props: ['poopbowl'], expr: 'grimace' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'tunic', hair: 'long', robe: '#2f8f83', belt: '#f2c230', expr: 'happy', props: ['flower'] } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'shaggy', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE CHIMNEY KID', char: { outfit: 'rags', hair: 'curly', expr: 'scared', skin: '#b98a5e' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Poop Taster-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['poopbowl'], expr: 'grimace',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'sick' }] }],
      overlays: [{ type: 'title', lines: ['THE POOP', 'TASTER'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're a king", bg: 'wu_court', music: 'mischief',
      cam: { s0: 1.2, s1: 1.3, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.55, pose: 'hold', props: ['poopbowl'], expr: 'worried', sweat: true,
        keys: [{ at: 'poop', expr: 'grimace' }, { at: 'poop', fx: 'shake', dur: .4, amp: 10 }] }],
      particles: [{ kind: 'flies', n: 4, cx: 540, cy: 1250, spread: 300, seed: 3 }],
      sfx: [{ at: 'poop$', name: 'squish', gain: -4 }],
    },
    { at: 'The whole palace is watching', bg: 'wu_court',
      cam: { s0: 1.0, s1: 1.07, oy: 1300 },
      actors: [
        { id: 'fuchai', x: 540, y: 1250, s: .62, pose: 'seated', expr: 'sick', skin: '#b9c48a', z: 0 },
        { id: 'hero', x: 540, y: 1520, s: .75, pose: 'hold', props: ['poopbowl'], expr: 'worried', z: 1 }],
      front: (t) => PROPS.crowdBacks(t, { rows: 2, per: 5, y: 1660, s: .95, seed: 4 }).replace(/#c9302c/g, '#1d1a22'),
      sfx: [{ at: 'watching', name: 'gong', gain: -10 }],
    },
    { at: "And you're smiling", bg: 'wu_court', bgo: { throne: false },
      cam: { s0: 1.35, s1: 1.45, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.6, pose: 'hold', props: ['poopbowl'], expr: 'smug',
        keys: [{ at: 'why', look: 1, dur: .2 }, { at: 'why', fx: 'tilt', dur: .4, amp: 6 }] }],
      sfx: [{ at: 'why', name: 'uhoh', gain: -8 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'China', bg: 'china_valley', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      overlays: [{ type: 'location', title: 'CHINA', sub: '2,500 YEARS AGO', y: 170 }],
    },
    { at: "You're the king of Yue", bg: 'china_valley', bgo: { hall: false },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      back: (t) => army(t, { y: 1180, s: .38, rows: 2, per: 10, banners: true }),
      actors: [{ id: 'king', x: 540, y: 1800, s: 1.45, pose: 'hips', expr: 'smug',
        keys: [{ at: 'You attack', pose: 'point', props: ['jian'], swordRot: 40, expr: 'angry' }, { at: 'You attack', fx: 'hop', dur: .3, amp: 40 }] }],
      overlays: [{ type: 'label', at: 'king of Yue', until: 'You attack', text: 'KING OF YUE', size: 120, y: 170 }],
      sfx: [{ at: 'attack', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'the kingdom of Wu', bg: 'battle', trans: 'whip',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => army(t, { y: 1220, s: .42, rows: 2, per: 9, col: '#b8302b', txt: '吳', banners: true }),
      actors: [{ id: 'king', x: 540, y: 1820, s: 1.4, pose: 'swing', props: ['jian'], swordRot: -20, expr: 'angry', flip: true,
        keys: [{ at: 'Wu', fx: 'shake', dur: .4, amp: 10 }] }],
      sfx: [{ at: 'Wu$', name: 'slash', gain: -4 }],
    },
    { at: 'And you lose', bg: 'battle',
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [{ id: 'king', x: 540, y: 1760, s: 1.3, pose: 'seated', expr: 'shocked', hat: null, rot: 0,
        keys: [{ at: 'Badly', expr: 'dead' }, { at: 'Badly', rot: -8, dur: .2 }] }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('lose')) / .5); return g(hat({ hat: 'guan' }, 100), `translate(${lerp(560, 860, q)},${lerp(1100, 1700, Ease.bounce(q))}) rotate(${q * 160}) scale(1.2)`); },
      shakes: [{ at: 'Badly', amp: 18, dur: .35 }],
      sfx: [{ at: 'lose$', name: 'boom', gain: -4 }, { at: 'Badly', name: 'sad', gain: -4 }],
    },
    { at: "The king of Wu doesn't kill you", bg: 'wu_court', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'fuchai', x: 540, y: 1250, s: .85, pose: 'seated', expr: 'angry', z: 0,
          keys: [{ at: 'better idea', expr: 'smug' }, { at: 'better idea', fx: 'nod', dur: .5 }] },
        { id: 'wuguard', x: 170, y: 1780, s: 1.15, pose: 'hold', props: ['jian'], expr: 'angry', z: 1 },
        { id: 'king', x: 640, y: 1800, s: 1.2, pose: 'seated', hat: null, expr: 'scared', look: -1, lookY: -1, shiver: 2, z: 2 }],
      sfx: [{ at: 'better idea', name: 'ding', gain: -6 }],
    },
    { at: "Now you're his servant", bg: 'stable', bgo: { hutX: 760, hutS: .9 }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'king', x: 380, y: 1760, s: 1.45, expr: 'shocked',
        keys: [{ at: 'servant', ...HERO, expr: 'sad' }, { at: 'servant', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'servant', name: 'whoosh_big', gain: -5 }],
    },
    { at: 'You live in a stone hut', bg: 'stable',
      cam: { s0: 1.0, s1: 1.08, oy: 1350 },
      actors: [{ id: 'hero', x: 540, y: 1520, s: .85, expr: 'sad', shiver: 1.5 }],
      sfx: [{ at: 'stone hut', name: 'thud', gain: -8 }],
    },
    { at: 'and you clean his horses', bg: 'stable', bgo: { hut: false },
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => horse(560, 1650, 1.05, t),
      actors: [{ id: 'hero', x: 210, y: 1780, s: 1.25, pose: 'swing', props: ['brush'], expr: 'grimace',
        keys: [{ at: 'horses', fx: 'tilt', dur: .5, amp: 10 }] }],
      front: (t) => PROPS.splat(720, 1770, .5, '#6b3e1f') + PROPS.splat(830, 1800, .35, '#6b3e1f'),
      particles: [{ kind: 'flies', n: 5, cx: 760, cy: 1500, spread: 350, seed: 5 }],
      sfx: [{ at: 'horses$', name: 'squish', gain: -6 }],
    },
    { at: 'Everybody laughs at you', bg: 'wu_court', bgo: { throne: false },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'c1', x: 150, y: 1700, s: 1.05, expr: 'happy', pose: 'point', z: 1, keys: [{ at: 'laughs', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'c2', x: 930, y: 1700, s: 1.05, expr: 'happy', pose: 'point', flip: true, z: 1, keys: [{ at: 'laughs', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'c3', x: 330, y: 1500, s: .8, expr: 'happy', z: 0 }, { id: 'c4', x: 760, y: 1500, s: .8, expr: 'happy', z: 0 },
        { id: 'hero', x: 540, y: 1800, s: 1.3, pose: 'hold', props: ['bucket'], expr: 'sad', z: 2 }],
      sfx: [{ at: 'laughs', name: 'pop_hi', gain: -8 }],
    },
    { at: 'You just smile', bg: 'stable', bgo: { hut: false },
      cam: { s0: 1.3, s1: 1.38, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.6, expr: 'sad', keys: [{ at: 'smile', expr: 'smug' }] }],
      sfx: [{ at: 'smile', name: 'sparkle', gain: -10 }],
    },

    // ---------------- THE TASTE ----------------
    { at: 'Then the king of Wu gets really sick', bg: 'wu_court', bgo: { throne: false, bed: true }, music: 'dark',
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [{ id: 'fuchai', x: 540, y: 1260, s: .95, pose: 'seated', expr: 'sick', skin: '#b9c48a', shiver: 2, z: 0 }, BLANKET(1260, 290)],

      sfx: [{ at: 'sick', name: 'sad', gain: -8 }],
    },
    { at: 'And nobody knows', bg: 'wu_court', bgo: { throne: false, bed: true },
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      actors: [
        { id: 'fuchai', x: 540, y: 1260, s: .75, pose: 'seated', expr: 'sick', skin: '#b9c48a', z: 0 }, BLANKET(1260, 230),
        { id: 'doc1', x: 200, y: 1760, s: 1.15, expr: 'worried', look: 1, z: 1, keys: [{ at: 'live', expr: 'scared' }] },
        { id: 'advisor', x: 880, y: 1760, s: 1.15, expr: 'worried', look: -1, z: 1, keys: [{ at: 'live', expr: 'sad' }] }],
    },
    { at: 'So you say', bg: 'wu_court', bgo: { throne: false, bed: true },
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [
        { id: 'fuchai', x: 540, y: 1260, s: .7, pose: 'seated', expr: 'sick', skin: '#b9c48a', z: 0 }, BLANKET(1260, 210),
        { id: 'hero', x: 330, y: 1800, s: 1.35, pose: 'armsUp', expr: 'happy', talk: true, z: 2, keys: [{ at: 'poop$', talk: false }] },
        { id: 'advisor', x: 940, y: 1720, s: 1.0, expr: 'worried', look: -1, z: 1, keys: [{ at: 'poop', expr: 'shocked' }] }],
      sfx: [{ at: 'poop$', name: 'boom', gain: -6 }],
    },
    { at: 'The whole room goes quiet', bg: 'wu_court', bgo: { throne: false, lanterns: false }, music: null,
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      actors: [
        { id: 'c1', x: 130, y: 1680, s: .95, expr: 'shocked', look: 1 }, { id: 'c3', x: 330, y: 1560, s: .8, expr: 'shocked', look: 1 },
        { id: 'c2', x: 950, y: 1680, s: .95, expr: 'shocked', look: -1 }, { id: 'c4', x: 750, y: 1560, s: .8, expr: 'shocked', look: -1 },
        { id: 'hero', x: 540, y: 1800, s: 1.2, pose: 'hold', props: ['poopbowl'], expr: 'neutral' }],
      sfx: [{ at: 'quiet', name: 'tick', gain: -6 }],
    },
    { at: 'You take a little taste', bg: 'wu_court', bgo: { throne: false },
      cam: { s0: 1.3, s1: 1.42, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.6, pose: 'hold', props: ['poopbowl', 'spoon'], hands: [[-48, -180], [90, -420]], spoonRot: -60, expr: 'grimace',
        keys: [{ at: 'chew', chew: true, expr: 'sick' }, { at: 'chew', props: ['poopbowl'], hands: [[-48, -180], [48, -180]] }] }],
      particles: [{ kind: 'flies', n: 3, cx: 540, cy: 1200, spread: 300, seed: 7 }],
      sfx: [{ at: 'taste$', name: 'squish', gain: -6 }],
    },
    { at: 'And you say, good news', bg: 'wu_court', bgo: { throne: false, bed: true }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      actors: [
        { id: 'fuchai', x: 540, y: 1260, s: .75, pose: 'seated', expr: 'sick', skin: '#b9c48a', z: 0, keys: [{ at: 'live', expr: 'shocked' }] }, BLANKET(1260, 230),
        { id: 'hero', x: 300, y: 1800, s: 1.35, pose: 'armsUp', expr: 'happy', talk: true, z: 2, keys: [{ at: 'live$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'good news', text: 'GOOD<br>NEWS!', x: 820, y: 760 }],
      sfx: [{ at: 'good news', name: 'ding', gain: -6 }],
    },
    { at: 'And he does', bg: 'wu_court', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t) => rays(540, 900, '#fff3c4', 18, .15, t),
      actors: [{ id: 'fuchai', x: 540, y: 1780, s: 1.4, pose: 'armsUp', expr: 'happy', keys: [{ at: 'does', fx: 'hop', dur: .4, amp: 60 }] }],
      particles: [{ kind: 'sparkles', n: 22, seed: 4 }],
      sfx: [{ at: 'does', name: 'fanfare', gain: -6 }],
    },
    { at: 'He cries', bg: 'wu_court', bgo: { throne: false },
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [
        { id: 'fuchai', x: 380, y: 1820, s: 1.4, pose: 'hold', hands: [[60, -260], [200, -230]], expr: 'sad', tears: true, z: 1 },
        { id: 'hero', x: 760, y: 1820, s: 1.3, expr: 'worried', look: -1, z: 2, keys: [{ at: 'like you', expr: 'smug' }] }],
      overlays: [{ type: 'bubble', at: 'nobody loves', text: 'NOBODY LOVES<br>ME LIKE YOU', x: 360, y: 640 }],
      sfx: [{ at: 'cries', name: 'sad', gain: -8 }],
    },
    { at: 'And he sends you home', bg: 'china_valley', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.35, pose: 'wave', expr: 'happy',
        keys: [{ at: 0, x: 760 }, { at: .2, x: 300, dur: 1.4, ease: 'linear' }, { at: .2, fx: 'hop', dur: .3, amp: 30 }, { at: .6, fx: 'hop', dur: .3, amp: 30 }, { at: 1.0, fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'home', name: 'little_bell', gain: -6 }],
    },
    { at: 'Only his old advisor', bg: 'wu_court', music: 'dark',
      cam: { s0: 1.25, s1: 1.32, oy: 1000 },
      actors: [{ id: 'advisor', x: 540, y: 1860, s: 1.55, expr: 'worried', keys: [{ at: 'scared', expr: 'scared' }, { at: 'kill', expr: 'angry' }, { at: 'kill', talk: true }, { at: 'now$', talk: false }, { at: 'kill', fx: 'shake', dur: .4, amp: 10 }] }],
      overlays: [{ type: 'bubble', at: 'kill him', until: 'Nobody listens', text: 'KILL HIM<br>NOW!', x: 790, y: 640 }],
      sfx: [{ at: 'now$', name: 'boom', gain: -8 }],
    },
    { at: 'Nobody listens', bg: 'wu_court',
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      actors: [
        { id: 'fuchai', x: 540, y: 1250, s: .8, pose: 'seated', expr: 'happy', z: 0 },
        { id: 'advisor', x: 790, y: 1800, s: 1.2, expr: 'sad', pose: 'cover', hands: [[-90, -125], [10, -400]], z: 1 }],
      sfx: [{ at: 'listens', name: 'sad', gain: -8 }],
    },

    // ---------------- REVENGE ----------------
    { at: 'Back home', bg: 'yue_room', trans: 'whip', music: 'dark',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [{ id: 'king', x: 260, y: 1780, s: 1.2, expr: 'neutral', look: 1, keys: [{ at: "don't sleep", expr: 'angry' }] }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('your bed')) / .25); return q ? g(stroke('M-120,-120 L120,120 M120,-120 L-120,120', '#e8253a', 34), `translate(620,1060) scale(${Ease.back(q)})`) : ''; },
      sfx: [{ at: 'your bed', name: 'pop', gain: -4 }],
    },
    { at: 'You sleep on a pile of sticks', bg: 'yue_room', bgo: { bedX: 860, bedS: .6 },
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [{ id: 'king', x: 760, y: 1680, s: 1.15, pose: 'seated', expr: 'grimace', rot: -78, z: 1 }],
      front: (t) => stickPile(560, 1770, 1.5),
      sfx: [{ at: 'sticks', name: 'thud', gain: -4 }],
    },
    { at: 'And every day, you taste', bg: 'yue_room', bgo: { bed: false, candles: true },
      cam: { s0: 1.25, s1: 1.33, oy: 950 },
      actors: [{ id: 'king', x: 450, y: 1850, s: 1.6, expr: 'neutral', look: 1, lookY: -1,
        keys: [{ at: 'bitter', expr: 'disgust' }, { at: 'bitter', fx: 'shake', dur: .4, amp: 10 }] }],
      front: (t) => gallbladder(700, 1060, t, 1.4),
      sfx: [{ at: 'gallbladder$', name: 'squish', gain: -4 }],
    },
    { at: 'So you never, ever forget', bg: 'sunvoid', bgo: { top: '#3a0d12', bot: '#14070a', sunCol: '#b8302b' },
      cam: { s0: 1.2, s1: 1.4, oy: 1000 },
      actors: [{ id: 'king', x: 540, y: 1840, s: 1.6, expr: 'angry' }],
      particles: [{ kind: 'embers', n: 40, seed: 5 }],
      sfx: [{ at: 'taste', name: 'riser', gain: -6 }],
    },
    { at: 'Almost twenty years', bg: 'drill_field', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => army(t, { y: 1080, s: .34, rows: 4, per: 12, march: true, banners: true }),
      actors: [{ id: 'king', x: 540, y: 1840, s: 1.2, pose: 'point', props: ['jian'], swordRot: 60, expr: 'angry' }],
      overlays: [{ type: 'label', at: 'twenty', text: '20 YEARS LATER', size: 110, y: 170 }],
      sfx: [{ at: 'years', name: 'whoosh_big', gain: -6 }],
    },
    { at: 'Then one morning', bg: 'wu_gate',
      cam: { s0: 1.0, s1: 1.06, oy: 900 },
      actors: [{ id: 'fuchai', x: 540, y: 740, s: .6, pose: 'armsUp', expr: 'sleep', z: -1, keys: [{ at: 'looks outside', expr: 'happy' }] }],
      front: (t) => rect(-200, 700, W + 400, 70, '#8d7f6a', 'stroke="#5e5444" stroke-width="5"'),
      sfx: [{ at: 'morning', name: 'little_bell', gain: -8 }],
    },
    { at: "And it's you", bg: 'wu_gate', trans: 'whip', music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1500 },
      back: (t) => army(t, { y: 1300, s: .42, rows: 3, per: 9, march: true, banners: true }),
      actors: [{ id: 'king', x: 540, y: 1900, s: 1.3, pose: 'hold', props: ['jian'], swordRot: 0, expr: 'smug' }],
      shakes: [{ at: 'whole army', amp: 14, dur: .4 }],
      sfx: [{ at: 'you$', name: 'boom', gain: -4 }, { at: 'whole army', name: 'gong', gain: -4 }],
    },
    { at: 'He begs', bg: 'wu_gate', bgo: { open: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      actors: [{ id: 'fuchai', x: 540, y: 1820, s: 1.45, pose: 'pray', expr: 'scared', shiver: 3 }],
      overlays: [{ type: 'bubble', at: 'please', text: 'PLEASE! I LET<br>YOU GO!', x: 540, y: 820 }],
      sfx: [{ at: 'please', name: 'uhoh', gain: -6 }],
    },
    { at: 'And you say, yeah', bg: 'wu_gate', bgo: { open: true },
      cam: { s0: 1.3, s1: 1.4, oy: 950 },
      actors: [{ id: 'king', x: 540, y: 1860, s: 1.6, expr: 'smug', talk: true, keys: [{ at: 'taste$', talk: false }, { at: 'taste', fx: 'nod', dur: .5 }] }],
      sfx: [{ at: 'taste$', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'And just like that', bg: 'wu_gate', bgo: { open: true, flags: true, flagCol: '#2e8b7a', flagTxt: '越' }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.08, oy: 1400 },
      front: (t) => g(hat({ hat: 'mian' }, 100), 'translate(540,1720) rotate(-14) scale(1.3)') + ell(540, 1760, 130, 18, '#000', 'opacity=".2"'),
      particles: [{ kind: 'dust', n: 30, seed: 4 }],
      sfx: [{ at: 'gone', name: 'gong', gain: -4 }],
    },

    // ---------------- STILL HERE TODAY ----------------
    { at: 'But your sword', bg: 'sunvoid', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt) => g(jian(1, .6 + .4 * Math.sin(t * 4)), `translate(540,1300) rotate(${Math.sin(lt * 2) * 8})`),
      particles: [{ kind: 'sparkles', n: 20, seed: 6 }],
      sfx: [{ at: 'sword', name: 'sparkle', gain: -4 }],
    },
    { at: 'Somebody digs it up', bg: 'dig',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'dig1', x: 330, y: 1560, s: 1.0, expr: 'shocked', pose: 'armsUp', z: 1 },
        { id: 'dig2', x: 760, y: 1560, s: 1.0, expr: 'shocked', pose: 'armsUp', z: 1 }],
      front: (t, lt) => { const up = Ease.out(clamp(lt / .8)); return g(jian(.7, .5), `translate(540,${1540 - up * 200}) rotate(${90 - up * 90}) scale(.9)`); },
      overlays: [{ type: 'label', at: 'nineteen', text: '1965', size: 140, y: 170 }],
      sfx: [{ at: 'digs', name: 'dig' }],
    },
    { at: 'Two thousand years in the ground', bg: 'museum',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => {
        const ts = sh.R('still sharp'); const q = clamp((t - ts) / .3);
        let s = rect(330, 1100, 420, 150, '#f6f2e6', 'stroke="#c9c0aa" stroke-width="4"');
        if (t > ts) { s = rect(330, 1100, 200, 150, '#f6f2e6', 'stroke="#c9c0aa" stroke-width="4"') + g(rect(0, 0, 210, 150, '#f6f2e6', 'stroke="#c9c0aa" stroke-width="4"'), `translate(${540 + q * 60},${1100 + q * 120}) rotate(${q * 25})`); }
        return s + rect(280, 1250, 520, 30, '#8a7a5e');
      },
      front: (t, lt, sh) => { const ts = sh.R('still sharp'); const q = clamp((t - ts + .15) / .3); return g(jian(.9, .4), `translate(${lerp(540, 540, q)},${lerp(950, 1350, Ease.in(q))}) rotate(180)`); },
      sfx: [{ at: 'sharp$', name: 'slash', gain: -3 }],
    },
    { at: "And it's sitting in a museum", bg: 'museum',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      back: (t) => g(jian(.95, .3), 'translate(300,1090) rotate(90)') + glassCase(540, 1250, 640, 300),
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1700, phones: true, s: 1.1, seed: 8 }),
      sfx: [{ at: 'museum', name: 'ding', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'museum', bgo: { dark: true },
      cam: { s0: 1.0, s1: 1.2, oy: 1150 },
      back: (t) => g(jian(.95, .5), 'translate(300,1090) rotate(90)') + glassCase(540, 1250, 640, 300),
      actors: [{ id: 'king', x: 540, y: 1000, s: .55, expr: 'smug', opacity: .25, shadow: false }],
    },
    { at: 'Just look up', bg: 'museum', bgo: { dark: true },
      cam: { s0: 1.2, s1: 1.35, oy: 1100 },
      back: (t) => rect(300, 480, 480, 600, '#c9a227', 'stroke="#7a5a1a" stroke-width="14"') + rect(330, 510, 420, 540, '#2e5a5a'),
      actors: [{ id: 'king', x: 540, y: 1040, s: .95, expr: 'smug', shadow: false, keys: [{ at: 'Goujian$+0.35', expr: 'angry' }, { at: 'Goujian$+0.35', look: 0 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'KING GOUJIAN', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Goujian$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
