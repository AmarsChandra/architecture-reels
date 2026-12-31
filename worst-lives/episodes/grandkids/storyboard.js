// THE NODDING GRANDPA (Guo Ziyi, 697-781, Tang dynasty) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).

// =====================================================================
// Episode-specific art (Tang dynasty China)
// =====================================================================

// ---------- outfits ----------
OUTFITS.tangrobe = { robe: '#6a3f9a', belt: '#c9a227', collar: '#6a3f9a' };   // round-collar official robe
OUTFITS.tangarmor = { robe: '#b8302b', robe2: '#c9a227', belt: '#5a3a1a' };   // red robe + gold scale armour

const _gk_body = body;
body = (o) => {
  let s = _gk_body(o);
  const out = o.outfit;
  if (out === 'tangrobe' || out === 'tangarmor') {
    const robe = o.robe || OUTFITS[out].robe;
    // round collar + side fastening
    s += path('M-46,-300 Q0,-236 46,-300 Q0,-262 -46,-300Z', shade(robe, -.35)) + stroke('M-46,-300 Q0,-240 46,-300', shade(robe, -.4), 6);
    s += stroke('M40,-292 Q46,-250 30,-210', shade(robe, -.3), 4, 'opacity=".7"');
    // jade plaques on the belt
    for (const x of [-48, -16, 16, 48]) s += rect(x - 10, -164, 20, 26, '#7fd0b0', 'rx="4" stroke="#3d7a62" stroke-width="3"');
  }
  if (out === 'tangarmor') {
    const c2 = o.robe2 || OUTFITS.tangarmor.robe2;
    // two round chest mirrors (mingguang) + scale skirt rows
    s += circ(-34, -236, 26, '#e9d27a', `stroke="${shade(c2, -.4)}" stroke-width="5"`) + circ(34, -236, 26, '#e9d27a', `stroke="${shade(c2, -.4)}" stroke-width="5"`);
    for (let i = 0; i < 4; i++) { const y = -126 + i * 28; s += rect(-86 + i * 3, y, 172 - i * 6, 16, c2, `rx="4" stroke="${shade(c2, -.35)}" stroke-width="3" opacity=".95"`); }
    s += circ(-70, -282, 30, c2, `stroke="${shade(c2, -.35)}" stroke-width="4"`) + circ(70, -282, 30, c2, `stroke="${shade(c2, -.35)}" stroke-width="4"`);
  }
  return s;
};

// ---------- hats ----------
const _gk_hat = hat;
hat = (o, r) => {
  if (o.hat === 'futou') { // Tang black gauze cap with two stiff tails
    const c = o.hatCol || '#1d1a22';
    return stroke(`M${-r * .55},${-r * .75} Q${-r * 1.25},${-r * .95} ${-r * 1.55},${-r * .55}`, c, 14) + stroke(`M${r * .55},${-r * .75} Q${r * 1.25},${-r * .95} ${r * 1.55},${-r * .55}`, c, 14)
      + path(`M${-r * .98},${-r * .3} Q${-r * 1.02},${-r * 1.0} 0,${-r * 1.04} Q${r * 1.02},${-r * 1.0} ${r * .98},${-r * .3} Z`, c, 'stroke="#000" stroke-width="4"')
      + path(`M${-r * .48},${-r * .95} Q${-r * .5},${-r * 1.5} 0,${-r * 1.52} Q${r * .5},${-r * 1.5} ${r * .48},${-r * .95} Z`, c, 'stroke="#000" stroke-width="4"')
      + rect(-r * 1.0, -r * .42, r * 2.0, r * .14, shade(c, .15), 'rx="6"') + circ(0, -r * .85, r * .1, o.gem || '#2e8b7a');
  }
  if (o.hat === 'tanghelm') { // Tang iron helmet with gold brow band, neck flaps and red tassel
    return path(`M${-r * 1.08},${r * .35} L${-r * 1.12},${-r * .2} Q${-r * 1.1},${-r * 1.15} 0,${-r * 1.18} Q${r * 1.1},${-r * 1.15} ${r * 1.12},${-r * .2} L${r * 1.08},${r * .35} L${r * .86},${r * .35} L${r * .84},${-r * .32} L${-r * .84},${-r * .32} L${-r * .86},${r * .35} Z`, '#5a6270', 'stroke="#2e333c" stroke-width="5"')
      + rect(-r * 1.12, -r * .46, r * 2.24, r * .18, '#c9a227', 'rx="6" stroke="#7a5a12" stroke-width="4"') + circ(0, -r * .37, r * .1, '#d63a2f')
      + stroke(`M0,${-r * 1.18} L0,${-r * 1.5}`, '#c9a227', 10) + path(`M0,${-r * 1.5} Q${-r * .45},${-r * 1.75} ${-r * .3},${-r * 1.25} Q0,${-r * 1.45} ${r * .3},${-r * 1.25} Q${r * .45},${-r * 1.75} 0,${-r * 1.5}Z`, '#d63a2f');
  }
  if (o.hat === 'furhat') { // steppe rider's pointed cap with fur brim
    return path(`M${-r * .85},${-r * .5} Q${-r * .6},${-r * 1.5} ${r * .15},${-r * 1.95} Q${r * .3},${-r * 1.4} ${r * .85},${-r * .5} Z`, o.capColor || '#8e2a22', 'stroke="#4a1410" stroke-width="5"')
      + rect(-r * 1.05, -r * .62, r * 2.1, r * .3, '#e9dcc0', 'rx="14" stroke="#b8a888" stroke-width="5"')
      + stroke(`M${-r * .9},${-r * .5} L${-r * .8},${-r * .62} M${-r * .5},${-r * .5} L${-r * .4},${-r * .62} M${-r * .1},${-r * .5} L0,${-r * .62} M${r * .3},${-r * .5} L${r * .4},${-r * .62} M${r * .7},${-r * .5} L${r * .8},${-r * .62}`, '#b8a888', 3);
  }
  return _gk_hat(o, r);
};

// ---------- beards ----------
const _gk_beard = beard;
beard = (o, r) => {
  const c = o.hairColor || '#1f1a1c';
  if (o.beard === 'stache')
    return path(`M0,${r * .3} Q${-r * .35},${r * .22} ${-r * .62},${r * .7} Q${-r * .3},${r * .38} 0,${r * .4} Q${r * .3},${r * .38} ${r * .62},${r * .7} Q${r * .35},${r * .22} 0,${r * .3}Z`, c)
      + path(`M${-r * .1},${r * .8} L0,${r * 1.15} L${r * .1},${r * .8}Z`, c);
  return _gk_beard(o, r);
};

// ---------- faces: tears, ugly official ----------
const _gk_head = head;
head = (o) => {
  let s = _gk_head(o);
  const r = 100;
  if (o.ugly) { // warts, unibrow, wonky snaggle tooth
    s += circ(-r * .62, r * .02, r * .1, shade(o.skin || SKIN, -.3)) + circ(r * .5, r * .66, r * .07, shade(o.skin || SKIN, -.3)) + circ(r * .2, -r * .62, r * .06, shade(o.skin || SKIN, -.3));
    s += stroke(`M${-r * .65},${-r * .46} Q0,${-r * .3} ${r * .65},${-r * .46}`, '#1f1a1c', 11);
    if (!o.talk && o.expr !== 'grimace') s += rect(r * .02, r * .48, r * .14, r * .18, '#fff6d8', 'rx="3" stroke="#3a2416" stroke-width="3"');
  }
  if (o.tears) { const t = o.t || 0; for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const q = ((t * 1.6 + i * .5 + (sx > 0 ? .25 : 0)) % 1); s += path('M0,-12 Q9,2 0,10 Q-9,2 0,-12Z', '#8fd3ff', `transform="translate(${sx * 38 + sx * q * 14},${-2 + q * 110}) scale(1.4)" opacity="${1 - q * .6}"`); } }
  if (o.wink) s += ell(r * .38, -r * .08, r * .3, r * .3, o.skin || SKIN) + stroke(`M${r * .2},${-r * .06} Q${r * .38},${r * .06} ${r * .56},${-r * .06}`, INK, 6);
  return s;
};

// ---------- scenery helpers ----------
function cnRoof(w, h, col = '#2f4a4a', edge = '#1f3333') { // curved roof with upturned eaves, origin = eave line centre
  return path(`M${-w / 2 - 70},${-20} Q${-w / 2 - 40},${-10} ${-w / 2 + 10},${-36} Q${-w / 4},${-h * .7} ${-w / 4},${-h} L${w / 4},${-h} Q${w / 4},${-h * .7} ${w / 2 - 10},${-36} Q${w / 2 + 40},${-10} ${w / 2 + 70},${-20} Q${w / 2 + 40},${10} ${w / 2},${8} L${-w / 2},${8} Q${-w / 2 - 40},${10} ${-w / 2 - 70},${-20}Z`, col, `stroke="${edge}" stroke-width="6"`)
    + rect(-w / 4 - 30, -h - 16, w / 2 + 60, 22, edge, 'rx="8"') + path(`M${-w / 4 - 30},${-h - 16} q-30,-30 -10,-50 q6,26 30,30Z`, '#f2c230') + path(`M${w / 4 + 30},${-h - 16} q30,-30 10,-50 q-6,26 -30,30Z`, '#f2c230')
    + Array.from({ length: 9 }, (_, i) => stroke(`M${(i - 4) * w / 9},4 L${(i - 4) * w / 20},${-h + 6}`, edge, 3, 'opacity=".5"')).join('');
}
function cnHall(x, y, s = 1, o = {}) { // Tang hall: white walls, red pillars, grey-green tiled roof; origin = bottom centre
  let h = rect(-330, -20, 660, 40, '#c9bfae', 'stroke="#9a8f7c" stroke-width="5"');
  h += rect(-280, -300, 560, 280, '#f1e4c8');
  for (let i = 0; i < 4; i++) { const xx = -250 + i * 145; h += rect(xx, -280, 110, 240, o.door && (i === 1 || i === 2) ? '#7e1a16' : '#e6cf98', 'stroke="#8a5a2b" stroke-width="5"'); if (!(o.door && (i === 1 || i === 2))) { for (let k = 1; k < 4; k++) h += stroke(`M${xx + k * 27.5},-280 L${xx + k * 27.5},-40`, '#8a5a2b', 3); for (let k = 1; k < 5; k++) h += stroke(`M${xx},${-280 + k * 48} L${xx + 110},${-280 + k * 48}`, '#8a5a2b', 3); } else for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) h += circ(xx + 25 + c * 30, -230 + r * 50, 7, '#f2c230'); }
  for (const xx of [-290, -140, 120, 270]) h += rect(xx, -320, 22, 300, '#c9302c', 'stroke="#8e1f1b" stroke-width="4"');
  h += rect(-310, -340, 620, 30, '#c9302c') + rect(-310, -324, 620, 8, '#f2c230');
  h += g(cnRoof(640, 170, o.roof || '#3f5a5a', o.roofEdge || '#26393a'), 'translate(0,-336)');
  if (o.plaque) h += rect(-110, -470, 220, 90, '#1d3a5a', 'stroke="#f2c230" stroke-width="8"') + `<text x="0" y="-408" text-anchor="middle" font-family="Anton" font-size="56" fill="#f2c230">${o.plaque}</text>`;
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function karst(x, y, s = 1, col = '#5f9a7a', hi = '#79b592') {
  return g(path('M-230,0 Q-220,-180 -120,-300 Q-60,-380 0,-390 Q70,-380 110,-290 Q170,-160 230,0Z', col) + path('M0,-390 Q70,-380 110,-290 Q170,-160 230,0 L60,0 Q80,-200 0,-390Z', '#000', 'opacity=".08"') + path('M-120,-300 Q-60,-380 0,-390 Q-40,-330 -70,-250Z', hi, 'opacity=".7"'), `translate(${x},${y}) scale(${s})`);
}
function hills(y, cols, seed = 4, n = 6, s = 1, px = 0) { // soft rolling hills
  const R = rng(seed); let o = '';
  for (let i = 0; i < n; i++) { const x = -100 + i * (W + 200) / (n - 1) + (R() - .5) * 80 + px, w = (260 + R() * 140) * s, h = (160 + R() * 120) * s; o += path(`M${x - w},${y} Q${x - w * .5},${y - h} ${x},${y - h} Q${x + w * .5},${y - h} ${x + w},${y}Z`, cols[i % cols.length]); }
  return o;
}
function blossomTree(x, y, s = 1) {
  return g(stroke('M0,0 Q-10,-120 10,-220 M6,-150 Q60,-200 110,-230 M4,-180 Q-60,-230 -100,-250', '#6b4027', 22)
    + [[0, -280, 110], [110, -250, 80], [-100, -270, 80], [50, -330, 70], [-50, -320, 70]].map(([a, b, r]) => circ(a, b, r, '#f4a6c4')).join('')
    + [[20, -300, 50], [-70, -280, 40], [100, -260, 34]].map(([a, b, r]) => circ(a, b, r, '#f9c9da')).join(''), `translate(${x},${y}) scale(${s})`);
}
function cnBanner(x, y, s = 1, col = '#c9302c', txt = '郭', t = 0) {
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
function cushion(x, y, s = 1) { return g(ell(0, 0, 250, 60, '#b8302b', 'stroke="#7e1a16" stroke-width="6"') + ell(0, -16, 220, 40, '#d9473a') + stroke('M-180,-10 Q0,10 180,-10', '#f2c230', 6), `translate(${x},${y}) scale(${s})`); }
function cnBed(x, y, s = 1) {
  return g(rect(-300, -520, 600, 30, '#7e1a16') + rect(-300, -520, 26, 520, '#7e1a16') + rect(274, -520, 26, 520, '#7e1a16')
    + path('M-274,-490 Q-200,-300 -250,-60 L-180,-60 Q-150,-300 -220,-490Z', '#d9a441', 'opacity=".9"') + path('M274,-490 Q200,-300 250,-60 L180,-60 Q150,-300 220,-490Z', '#d9a441', 'opacity=".9"')
    + rect(-280, -160, 560, 120, '#a8452a', 'stroke="#6e2c1a" stroke-width="6"') + rect(-260, -200, 520, 50, '#f3ead8', 'rx="20"'), `translate(${x},${y}) scale(${s})`);
}
function horse(x, y, s = 1, t = 0, o = {}) { // origin = between the hooves, faces right (o.flip faces left)
  const nod = Math.sin(t * (o.gallop ? 9 : 2)) * (o.gallop ? 8 : 4);
  const col = o.col || '#8a5a3a', dk = shade(col, -.35);
  const gl = o.gallop ? Math.sin(t * 14) * 18 : 0;
  let h = ell(0, -260, 230, 110, col, `stroke="${dk}" stroke-width="6"`);
  [-170, -110, 120, 180].forEach((lx, i) => { const sw = (i % 2 ? gl : -gl); h += g(rect(-20, 0, 40, 200, shade(col, -.1), `stroke="${dk}" stroke-width="5" rx="10"`) + rect(-24, 174, 48, 26, '#2a1d17', 'rx="6"'), `translate(${lx},-200) rotate(${sw})`); });
  h += g(path('M150,-300 Q200,-460 260,-500 Q340,-520 380,-470 Q400,-430 360,-410 Q300,-400 280,-360 Q250,-300 230,-240Z', col, `stroke="${dk}" stroke-width="6"`) + circ(330, -470, 10, '#1d1a1f') + ell(372, -440, 8, 6, '#3a2416') + path('M250,-500 Q230,-420 190,-330 Q210,-420 210,-480Z', '#2a1d17') + path('M290,-505 L300,-550 L320,-505Z', shade(col, -.1)), `rotate(${nod} 200 -300)`);
  h += path('M-225,-280 Q-300,-240 -290,-120 Q-260,-200 -220,-240Z', '#2a1d17');
  h += path('M-90,-372 Q-30,-392 40,-372 L50,-300 L-100,-300Z', o.saddle || '#b8302b', 'stroke="#6e1a16" stroke-width="5"');
  return g(h, `translate(${x},${y}) scale(${o.flip ? -s : s},${s})`);
}
// horse + rider as one custom actor: { id, custom: RIDER, rider: {...char}, s, x, y, flip, gallop }
function RIDER(st, t) {
  const rd = { ...(st.rider || {}), t, pose: (st.rider || {}).pose || 'hold' };
  const bob = st.gallop ? Math.abs(Math.sin(t * 9)) * -22 : 0;
  const dir = st.flip ? -1 : 1;
  let s = g(CharSvg({ ...rd, x: -30 * dir, y: -320 + bob, s: .82, shadow: false, noBob: true, flip: false }) , '');
  s += horse(0, 0, 1, t, { gallop: st.gallop, col: st.horseCol, saddle: st.saddle, flip: st.flip });
  // leg over the horse's side
  const robe = rd.robe || (OUTFITS[rd.outfit] || {}).robe || '#555';
  s += stroke(`M${-20 * dir},${-330 + bob} Q${-6 * dir},${-260 + bob} ${-30 * dir},${-200 + bob}`, robe, 34) + ell(-30 * dir, -192 + bob, 30, 16, '#2a1d17');
  if (st.banner) s += cnBanner(-150 * dir, -260 + bob, 1, st.bannerCol || '#c9302c', st.banner, t);
  return g(g(s, ''), `translate(${st.x},${st.y}) scale(${st.s ?? 1})`, st.opacity !== undefined ? `opacity="${st.opacity}"` : '');
}
function army(t, o = {}) { // massed soldiers seen from the front; o.fur = steppe riders
  const R = rng(o.seed || 9); let s = '';
  const rows = o.rows || 4, y0 = o.y ?? 1200, sc0 = o.s ?? .5;
  for (let r = 0; r < rows; r++) {
    const sc = sc0 * (1 + r * .35), y = y0 + r * 120 * (1 + r * .3), per = Math.round((o.per || 9) - r * 1.5);
    for (let i = 0; i < per; i++) {
      const x = (i + .5) * W / per + (R() - .5) * 30 + (r % 2) * 30;
      const bob = Math.sin(t * 6 + i + r) * (o.march ? 8 : 1.5);
      const k = o.bowAt !== undefined ? clamp((t - o.bowAt - (i + r) * .04) / .35) : 0;
      let p = path('M-70,0 L-80,-180 Q0,-210 80,-180 L70,0Z', o.col || '#2e8b7a', `stroke="${shade(o.col || '#2e8b7a', -.35)}" stroke-width="5"`) + rect(-80, -120, 160, 20, '#a8752f');
      let hd = circ(0, -260, 80, '#d9ae7f', 'stroke="#a8825a" stroke-width="4"') + circ(-26, -262, 8, '#3a2416') + circ(26, -262, 8, '#3a2416') + stroke('M-16,-224 L16,-224', '#3a2416', 5);
      if (o.fur) hd += path('M-70,-300 Q-50,-390 12,-420 Q26,-370 70,-300Z', o.capCol || '#8e2a22', 'stroke="#4a1410" stroke-width="4"') + rect(-86, -318, 172, 34, '#e9dcc0', 'rx="14" stroke="#b8a888" stroke-width="4"') + path('M-50,-200 Q0,-170 50,-200 Q30,-150 0,-146 Q-30,-150 -50,-200Z', '#3b2a1e');
      else hd += path('M-84,-262 Q-88,-345 0,-350 Q88,-345 84,-262 L60,-270 L60,-300 L-60,-300 L-60,-270Z', o.helm || '#5a6270', 'stroke="#2e333c" stroke-width="5"') + path('M0,-350 Q40,-400 70,-360 Q30,-370 0,-340Z', '#d63a2f');
      p += g(hd, `rotate(${k * 0} 0 -150) translate(0,${k * 70})`);
      if (!o.noSpear) p += stroke('M96,20 L96,-470', '#6b4027', 10) + path('M96,-470 L82,-520 L96,-560 L110,-520Z', '#c9ccd4', 'stroke="#7a7e88" stroke-width="4"') + circ(96, -140, 22, '#d9ae7f');
      s += g(p, `translate(${x},${y + bob}) scale(${sc})`);
    }
    if (o.banners && r === 0) for (let i = 0; i < 3; i++) s += cnBanner(150 + i * 380, y - 80 * sc, sc * 1.3, o.bannerCol || o.col || '#2e8b7a', o.txt || '', t);
  }
  return s;
}
function scrollPaper(x, y, w, h, inner = '') { // hanging scroll, origin = top centre
  return g(rect(-w / 2 - 30, -20, w + 60, 30, '#6b4027', 'rx="12"') + stroke(`M-40,-20 L0,-90 L40,-20`, '#3a2416', 5)
    + rect(-w / 2 - 14, 10, w + 28, h, '#2e5a5a', 'stroke="#1d3a3a" stroke-width="6"') + rect(-w / 2, 40, w, h - 60, '#f3e6c4', 'stroke="#c9a35a" stroke-width="5"') + inner
    + rect(-w / 2 - 30, h + 6, w + 60, 30, '#6b4027', 'rx="12"'), `translate(${x},${y})`);
}
function burningCity(y, t) { // silhouettes of roofs with flames
  let s = '';
  for (let i = 0; i < 5; i++) { const x = 60 + i * 240; s += g(cnRoof(240, 70, '#3a1a1a', '#2a1010') + rect(-100, 0, 200, 160, '#3a1a1a'), `translate(${x},${y - 160 - (i % 2) * 40})`); }
  for (let i = 0; i < 7; i++) { const x = 40 + i * 170, f = Math.sin(t * 9 + i * 2) * 14; s += path(`M${x - 50},${y - 150} Q${x - 40},${y - 260 - f} ${x},${y - 330 - f} Q${x + 30},${y - 250} ${x + 50},${y - 150}Z`, '#f08a2a', 'opacity=".9"') + path(`M${x - 24},${y - 150} Q${x - 10},${y - 230 - f} ${x + 4},${y - 260 - f} Q${x + 16},${y - 210} ${x + 24},${y - 150}Z`, '#ffd66b'); }
  return s;
}

// ---------- backgrounds ----------
BG.changan = (t, o = {}) => { // Chang'an seen from above: walls, a grid of wards, the palace
  let s = sky([[0, '#f2b77a'], [.5, '#f6d8a8'], [1, '#f3e0c0']]);
  s += sun(820, 420, 170, '#e8352b');
  s += hills(900, ['#d9a27a', '#e0b08a'], 5, 6, 1.2);
  s += rect(-200, 880, W + 400, H, '#d8c39a');
  // ward grid in perspective
  for (let i = 0; i < 9; i++) { const y = 900 + Math.pow(i / 8, 1.6) * 1020; s += stroke(`M-200,${y} L1280,${y}`, '#b89c6a', 4 + i * 1.5); }
  for (let i = -8; i <= 8; i++) s += stroke(`M${540 + i * 40},880 L${540 + i * 260},1920`, '#b89c6a', 5);
  s += path('M500,880 L580,880 L760,1920 L320,1920Z', '#c9b083');
  const R = rng(21);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const yy = 960 + r * r * 50 + r * 60, sc = .18 + r * .1, xx = 540 + (i - 3) * (140 + r * 120) + (R() - .5) * 30; if (Math.abs(xx - 540) < 60 + r * 40) continue; s += g(cnRoof(300, 70, ['#3f5a5a', '#4f6a6a', '#5a4a3a'][(i + r) % 3], '#26393a') + rect(-140, 0, 280, 90, '#efe2c6'), `translate(${xx},${yy}) scale(${sc})`); }
  s += cnHall(540, 900, .55, { roof: '#2f4a4a' });
  if (o.smoke) for (let i = 0; i < 4; i++) { const x = 200 + i * 220; s += path(`M${x},940 q${-40 + Math.sin(t + i) * 20},-160 ${20},-360`, 'none', `stroke="#4a3a3a" stroke-width="60" opacity=".35" stroke-linecap="round"`); }
  return s;
};
BG.mansion = (t, o = {}) => { // Guo family courtyard
  let s = sky([[0, '#9fd0e6'], [.6, '#e9f0e0'], [1, '#f3ead0']]);
  s += cloud(220, 260, 1) + cloud(860, 420, .8);
  s += hills(980, ['#8fb89a', '#a3c8a8'], 3, 6, 1);
  // long white wall with tiled top
  s += rect(-200, 820, W + 400, 200, '#efe6d2', 'stroke="#b8ac90" stroke-width="5"') + rect(-200, 800, W + 400, 40, '#3f5a5a') + rect(-200, 832, W + 400, 10, '#26393a');
  s += cnHall(540, 1160, o.hallS ?? .95, { door: true, plaque: o.plaque ?? '郭' });
  s += lantern(150, 640, .9, t) + lantern(930, 640, .9, t);
  s += rect(-200, 1160, W + 400, H, '#cfc3a8');
  for (let i = 0; i < 8; i++) s += stroke(`M-200,${1200 + i * i * 14 + i * 40} L1280,${1200 + i * i * 14 + i * 40}`, '#b8ac90', 4);
  for (let i = -6; i <= 6; i++) s += stroke(`M${540 + i * 90},1160 L${540 + i * 300},1920`, '#b8ac90', 4);
  if (o.tree !== false) s += blossomTree(80, 1240, 1.0) + blossomTree(1010, 1220, .85);
  s += particles(t, 'petals', 14, 5);
  return s;
};
BG.hall = (t, o = {}) => { // inside the Guo house
  let s = rect(-200, -200, W + 400, H + 400, '#5e1a16');
  s += latticeWall(180, 1280, o.dark ? '#3a1414' : '#8e2a22', o.dark ? '#7a6a4a' : '#e9c873', o.dark ? '#5a2a1a' : '#a8452a');
  s += rect(-200, 120, W + 400, 70, '#7e1a16') + rect(-200, 150, W + 400, 12, '#f2c230');
  for (let i = 0; i < 16; i++) s += circ(-160 + i * 90, 135, 12, '#f2c230');
  if (o.screen) s += g(rect(-300, -620, 600, 620, '#3b6f8f', 'stroke="#c9a227" stroke-width="14"') + path('M-280,-200 Q-180,-470 -70,-280 Q0,-520 100,-280 Q190,-420 280,-200 L280,-14 L-280,-14Z', '#5f9a7a') + circ(160, -480, 54, '#e8352b') + blossomTree(-170, -14, .7), `translate(${o.screenX ?? 540},1290)`);
  if (o.bed) s += cnBed(540, 1330, 1.05);
  s += pillar(70, 160, 1300) + pillar(1010, 160, 1300);
  s += rect(-200, 1280, W + 400, H, '#9a3a2a') + rect(-200, 1280, W + 400, 20, '#5e1a16');
  for (let i = 0; i < 8; i++) s += stroke(`M${-200 + i * 220},1300 L${-700 + i * 330},1920`, '#7e2a1e', 5, 'opacity=".7"');
  if (o.lanterns !== false) s += lantern(250, 360, .9, t) + lantern(830, 360, .9, t);
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#0c0820', 'opacity=".45"');
  return s;
};
BG.battle = (t, o = {}) => {
  let s = sky([[0, '#5a2a3a'], [.5, '#d9623a'], [1, '#f0a85a']]);
  s += sun(540, 700, 260, '#f5d36a');
  s += hills(1000, ['#7a3a3a', '#6a2e34'], 11, 6, 1.1);
  s += burningCity(1080, t);
  s += ground(1060, '#8a6a4a', '#9a7a5a');
  const R = rng(4);
  for (let i = 0; i < 5; i++) { const x = R() * W, h = 250 + R() * 300; s += path(`M${x},1000 q${-60 + Math.sin(t + i) * 20},${-h / 2} ${10},${-h}`, 'none', `stroke="#3a2a2a" stroke-width="${40 + R() * 30}" opacity=".35" stroke-linecap="round"`); }
  s += particles(t, 'embers', 40, 6);
  return s;
};
BG.steppe = (t, o = {}) => { // open frontier plain at dusk
  let s = sky([[0, o.night ? '#1d2440' : '#e88a5a'], [.55, o.night ? '#3a3a5a' : '#f6c98a'], [1, '#e9d6a8']]);
  if (!o.night) s += sun(300, 760, 200, '#f5e08a'); else s += moon(780, 420, 90);
  s += hills(1000, o.night ? ['#2e3450', '#383e5a'] : ['#c98a6a', '#d99a78'], 7, 7, 1);
  s += rect(-200, 990, W + 400, H, o.night ? '#4a4a40' : '#c9b26a');
  const R = rng(8); for (let i = 0; i < 40; i++) { const x = R() * W, y = 1040 + R() * 880; s += stroke(`M${x},${y} l-8,-24 M${x + 8},${y} l4,-26 M${x + 16},${y} l10,-22`, o.night ? '#5a5a48' : '#a89050', 4); }
  if (o.dust) s += particles(t, 'dust', 50, 4);
  return s;
};
BG.parchment = (t, o = {}) => { // history book page
  let s = rect(-200, -200, W + 400, H + 400, '#3a2416');
  s += rect(60, 120, 960, 1680, '#f1e2bd', 'stroke="#c9a35a" stroke-width="10" rx="10"');
  for (let c = 0; c < 9; c++) { const x = 940 - c * 100; for (let i = 0; i < 14; i++) { if ((c * 7 + i * 3) % 11 === 0) continue; s += rect(x - 26, 200 + i * 110, 52, 70, '#3a2416', `rx="6" opacity="${.12 + ((c + i) % 3) * .05}"`); } }
  s += circ(160, 1660, 70, '#c9302c', 'opacity=".85"') + rect(122, 1622, 76, 76, 'none', 'stroke="#f1e2bd" stroke-width="8"');
  return s;
};
BG.modern = (t, o = {}) => { // a living room today
  let s = rect(-200, -200, W + 400, H + 400, '#e9dfcc');
  s += rect(-200, -200, W + 400, 300, '#f4ede0');
  s += rect(700, 260, 300, 420, '#bfe3f2', 'stroke="#fff" stroke-width="18"') + rect(700, 520, 300, 160, '#8aa7b8') + rect(740, 450, 40, 230, '#6f8a9a') + rect(820, 400, 60, 280, '#7a96a6') + rect(910, 480, 50, 200, '#6f8a9a');
  s += rect(-200, 1360, W + 400, H, '#b88a5a') + rect(-200, 1360, W + 400, 20, '#8a6232');
  for (let i = 0; i < 9; i++) s += stroke(`M${-200 + i * 200},1380 L${-600 + i * 300},1920`, '#a07848', 4, 'opacity=".6"');
  // altar table with incense, fruit, red envelopes
  s += rect(250, 1180, 580, 40, '#7e1a16', 'stroke="#4a0e0c" stroke-width="5"') + rect(280, 1220, 30, 160, '#7e1a16') + rect(770, 1220, 30, 160, '#7e1a16');
  s += path('M440,1180 Q440,1130 490,1130 Q540,1130 540,1180Z', '#a8752f');
  for (let i = 0; i < 3; i++) { s += stroke(`M${470 + i * 20},1140 L${470 + i * 20},1020`, '#c9302c', 4); const ph = t * 1.5 + i; s += path(`M${470 + i * 20},1015 q${Math.sin(ph) * 20},-50 0,-100 q${-Math.sin(ph) * 20},-50 0,-100`, 'none', 'stroke="#cfc8c0" stroke-width="5" opacity=".6"'); }
  for (let i = 0; i < 4; i++) s += circ(640 + (i % 2) * 40, 1160 - Math.floor(i / 2) * 34, 22, '#f08a2a');
  s += rect(330, 1150, 50, 30, '#d63a2f', 'rx="4"') + rect(345, 1158, 20, 10, '#f2c230');
  return s;
};

// =====================================================================
// Cast
// =====================================================================
const OLD = { hairColor: '#efeae0', browColor: '#f4f1ea', beard: 'monk' };
const HERO = { outfit: 'tangrobe', pattern: 'none', hair: 'short', ...OLD, hat: 'futou', robe: '#6a3f9a', belt: '#c9a227' };
const HERO_ARMOR = { outfit: 'tangarmor', pattern: 'none', hair: 'short', ...OLD, hat: 'tanghelm', robe: '#b8302b', robe2: '#c9a227', belt: '#5a3a1a' };
const HERO_BARE = { ...HERO_ARMOR, hat: null, hair: 'topknot', hairColor: '#efeae0' };
const EMPEROR = { outfit: 'tangrobe', pattern: 'none', hair: 'short', hat: 'futou', beard: 'stache', robe: '#e8b630', belt: '#c9302c', gem: '#d63a2f' };
const LUQI = { outfit: 'tangrobe', pattern: 'none', hair: 'short', hat: 'futou', robe: '#3f7a4a', belt: '#1d1a22', skin: '#9cb8a8', ugly: true, noBlush: true };
const KID = (robe, hair, extra = {}) => ({ outfit: 'tangrobe', pattern: 'none', hair, robe, belt: '#f2c230', ...extra });
const LADY = (robe, extra = {}) => ({ outfit: 'dress', hair: 'updo', robe, pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c', ...extra });
const UIGHUR = (robe, extra = {}) => ({ outfit: 'tunic', hair: 'short', hat: 'furhat', beard: 'full', hairColor: '#3b2a1e', robe, belt: '#c9a227', ...extra });
const OFFICIAL = (robe, extra = {}) => ({ outfit: 'tangrobe', pattern: 'none', hair: 'short', hat: 'futou', robe, belt: '#1d1a22', ...extra });

const GRANDKIDS = (y, s, t0Fn) => [
  { id: 'k1', x: 120, y, s, expr: 'happy', pose: 'wave' }, { id: 'k2', x: 300, y: y + 20, s, expr: 'happy' }, { id: 'k3', x: 470, y, s, expr: 'happy', pose: 'wave' },
  { id: 'k4', x: 640, y: y + 20, s, expr: 'happy' }, { id: 'k5', x: 800, y, s, expr: 'happy', pose: 'wave' }, { id: 'k6', x: 960, y: y + 20, s, expr: 'happy' }];

window.STORY = {
  title: 'The Nodding Grandpa',
  musicFlavor: 'china',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO, general: HERO_ARMOR, bare: HERO_BARE, emperor: EMPEROR, luqi: LUQI,
    k1: KID('#d6334a', 'buns'), k2: KID('#3f6fb5', 'topknot'), k3: KID('#2e8b57', 'buns'), k4: KID('#e0a92e', 'topknot'), k5: KID('#7e57c2', 'bob'), k6: KID('#d97a1e', 'topknot'),
    son1: OFFICIAL('#3f6fb5', { beard: 'stache' }), son2: OFFICIAL('#2e8b57', { beard: 'stache' }), son3: OFFICIAL('#b8302b'), son4: OFFICIAL('#d97a1e', { beard: 'stache' }),
    princess: { ...LADY('#e86aa0'), hat: 'crown', pattern: 'none' },
    lady1: LADY('#7e4fb0'), lady2: LADY('#2e8b7a'), lady3: LADY('#d6334a'),
    off1: OFFICIAL('#3f6fb5', { beard: 'stache' }), off2: OFFICIAL('#2e8b57'), off3: OFFICIAL('#b8302b', { beard: 'stache' }),
    uig1: UIGHUR('#7a3b2a'), uig2: UIGHUR('#3f6a8a', { capColor: '#2f4a6a' }), uig3: UIGHUR('#6a7a3a', { capColor: '#5a3a1a' }),
    rebel: { outfit: 'armor', hair: 'short', hat: 'helmet', beard: 'stache', robe: '#3a3a44', robe2: '#22232e', expr: 'smug' },
  },
  captions: {
    skip: ['The Nodding Grandpa'],
    red: ['you have to live one', 'so cooked', 'actually good', "can't tell them apart", 'terrified', 'runs away', 'three thousand', 'princess', "what's the catch", "You're dead", 'helmet', 'our father', 'always get killed', 'ugly', 'hide', 'laughed at his face', 'never forgets', 'crushes', 'own bed', 'five days', 'nothing was missing', 'Guo Ziyi'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Nodding Grandpa-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE NODDING GRANDPA', halo: true, bg: '#6e1a1a', char: { ...HERO, expr: 'happy', pose: 'hold' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout'], pattern: 'none', thin: .3, expr: 'scared' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'kimono', pattern: 'none', robe: '#2e8b7a', expr: 'sick' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'tunic', hair: 'short', expr: 'grimace' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'whiterobe', hair: 'bob', expr: 'smug', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'armor', hair: 'curly', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE SNOW EATER', char: { outfit: 'tunic', hair: 'curly', expr: 'happy', skin: '#a8754a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Nodding Grandpa-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', expr: 'happy',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE NODDING', 'GRANDPA'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },
    { at: 'Wait', bg: 'sunvoid', bgo: { sunCol: '#f2c230', top: '#e8664a', bot: '#7a2a4a' }, music: 'wonder', trans: 'whip',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.5, pose: 'stand', expr: 'shocked', look: -1,
        keys: [{ at: 'This one', look: 1, dur: .2 }, { at: 'actually', expr: 'happy', pose: 'armsUp' }, { at: 'actually', fx: 'hop', dur: .4, amp: 60 }] }],
      overlays: [{ type: 'label', at: 'actually good', text: 'BEST LIFE EVER?', size: 108, y: 200 }],
      particles: [{ kind: 'sparkles', n: 30, seed: 4 }],
      sfx: [{ at: 'Wait', name: 'uhoh', gain: -8 }, { at: 'good', name: 'sparkle', gain: -4 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'You have so many grandkids', bg: 'hall', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => cushion(540, 1370, .9),
      actors: [
        { id: 'hero', x: 540, y: 1360, s: 1.0, pose: 'seated', expr: 'worried', z: 0,
          keys: [{ at: 'apart', expr: 'neutral' }, { at: 'nod', fx: 'nod', dur: .9 }, { at: 'nod', headDY: 14, dur: .15 }, { at: 'nod+0.2', headDY: 0, dur: .15 }, { at: 'nod+0.4', headDY: 14, dur: .15 }, { at: 'nod+0.6', headDY: 0, dur: .15 }] },
        ...GRANDKIDS(1900, .75)],
      sfx: [{ at: 'nod', name: 'pop', gain: -8 }, { at: 'nod+0.4', name: 'pop', gain: -8 }],
    },
    { at: 'And the whole empire', bg: 'changan', bgo: {},
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [
        { id: 'off1', x: 170, y: 1860, s: 1.15, expr: 'worried', keys: [{ at: 'terrified', expr: 'scared' }, { at: 'terrified', fx: 'shake', dur: .4 }] },
        { id: 'off2', x: 540, y: 1900, s: 1.25, expr: 'worried', keys: [{ at: 'terrified', expr: 'scared' }, { at: 'terrified', fx: 'shake', dur: .4 }] },
        { id: 'off3', x: 910, y: 1860, s: 1.15, expr: 'worried', pose: 'cover', keys: [{ at: 'terrified', expr: 'shocked' }, { at: 'why', look: 1 }] }],
      sfx: [{ at: 'terrified', name: 'uhoh', gain: -8 }],
    },

    // ---------------- STORY ----------------
    { at: 'China', bg: 'changan', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.07 },
      overlays: [{ type: 'location', title: 'CHINA', sub: 'THE YEAR 755', y: 170 }],
    },
    { at: "You're an old general", bg: 'mansion', bgo: { tree: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'general', x: 540, y: 1780, s: 1.5, pose: 'hips', expr: 'smug', keys: [{ at: 'old', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'general', name: 'gong', gain: -10 }],
    },
    { at: 'Rebels storm the capital', bg: 'battle', trans: 'whip', music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => army(t, { y: 1220, s: .45, rows: 3, per: 8, col: '#3a3a44', helm: '#22232e', banners: true, bannerCol: '#22232e', march: true, seed: 3 }),
      sfx: [{ at: 'storm', name: 'boom', gain: -6 }],
    },
    { at: 'The emperor runs away', bg: 'steppe',
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'emp', custom: RIDER, rider: { ...EMPEROR, expr: 'scared', pose: 'armsUp' }, x: 900, y: 1760, s: .95, flip: true, gallop: true, saddle: '#f2c230',
        keys: [{ at: 'runs', x: -400, dur: 1.4, ease: 'in' }] }],
      sfx: [{ at: 'runs', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'So they call you', bg: 'mansion',
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [
        { id: 'off1', x: 230, y: 1860, s: 1.35, expr: 'worried', pose: 'point', talk: true, keys: [{ at: 'you$', talk: false }] },
        { id: 'general', x: 780, y: 1860, s: 1.45, expr: 'neutral', flip: true, keys: [{ at: 'you', expr: 'smug' }] }],
    },
    { at: 'And you take it all back', bg: 'changan', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => army(t, { y: 1250, s: .4, rows: 2, per: 9, col: '#b8302b', banners: true, bannerCol: '#c9302c', txt: '郭', march: true, seed: 6 }),
      actors: [{ id: 'gen', custom: RIDER, rider: { ...HERO_ARMOR, expr: 'angry', pose: 'swing' }, x: 300, y: 1880, s: 1.0, gallop: true,
        keys: [{ at: 'take', x: 620, dur: 1.0, ease: 'out' }] }],
      sfx: [{ at: 'back', name: 'fanfare', gain: -4 }],
      capY: 1100,
    },
    { at: 'The emperor gives you a house', bg: 'mansion', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [
        { id: 'emperor', x: 260, y: 1820, s: 1.25, expr: 'happy', pose: 'point' },
        { id: 'hero', x: 800, y: 1820, s: 1.25, expr: 'shocked', flip: true, keys: [{ at: 'three thousand', expr: 'happy' }] }],
      overlays: [{ type: 'label', at: 'three thousand', text: '3,000 PEOPLE', size: 120, y: 170 }],
      sfx: [{ at: 'house', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'Some of them never even meet', bg: 'hall',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'son3', x: 160, y: 1800, s: 1.3, expr: 'neutral', look: 1, keys: [{ at: 'meet', expr: 'shocked' }] },
        { id: 'lady2', x: 920, y: 1800, s: 1.3, expr: 'neutral', look: -1, flip: true, keys: [{ at: 'meet', expr: 'shocked' }] }],
      overlays: [{ type: 'bubble', at: 'meet', text: 'WHO ARE<br>YOU?', x: 540, y: 860 }],
    },
    { at: 'You have eight sons', bg: 'mansion', bgo: { tree: false },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'son1', x: 110, y: 1700, s: .9, expr: 'happy' }, { id: 'son2', x: 320, y: 1720, s: .9, expr: 'smug' },
        { id: 'son3', x: 760, y: 1720, s: .9, expr: 'happy' }, { id: 'son4', x: 970, y: 1700, s: .9, expr: 'neutral' },
        { id: 'son4', x: 170, y: 1880, s: 1.0, robe: '#7e57c2', expr: 'happy' }, { id: 'son1', x: 390, y: 1900, s: 1.0, robe: '#4a7c8c', expr: 'smug' },
        { id: 'son2', x: 690, y: 1900, s: 1.0, robe: '#a8452a', expr: 'happy' }, { id: 'son3', x: 910, y: 1880, s: 1.0, robe: '#5a8a3a', expr: 'neutral' },
        { id: 'hero', x: 540, y: 1640, s: .95, expr: 'happy', z: 1700 }],
      overlays: [{ type: 'label', at: 'eight', text: '8 SONS', size: 130, y: 170 }],
    },
    { at: 'One marries a princess', bg: 'hall', bgo: { screen: true },
      cam: { s0: 1.1, s1: 1.16 },
      actors: [
        { id: 'son1', x: 330, y: 1800, s: 1.35, expr: 'smug', look: 1 },
        { id: 'princess', x: 760, y: 1800, s: 1.35, expr: 'happy', flip: true, opacity: 0, keys: [{ at: 'princess', opacity: 1, dur: .2 }, { at: 'princess', fx: 'hop', dur: .35, amp: 40 }] }],
      particles: [{ kind: 'sparkles', n: 18, seed: 9 }],
      sfx: [{ at: 'princess', name: 'sparkle', gain: -3 }],
    },
    { at: 'The grandkids line up', bg: 'hall',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => cushion(760, 1820, 1.0),
      actors: [
        { id: 'hero', x: 760, y: 1800, s: 1.25, pose: 'seated', expr: 'neutral', flip: true,
          keys: [{ at: 'Nod', headDY: 22, dur: .12 }, { at: 'Nod$', headDY: 0, dur: .15 },
                 { at: 'Nod Nod$-0.25', headDY: 22, dur: .12 }, { at: 'Nod Nod$', headDY: 0, dur: .15 },
                 { at: 'Nod Nod Nod$-0.25', headDY: 22, dur: .12 }, { at: 'Nod Nod Nod$', headDY: 0, dur: .15 }] },
        { id: 'k1', x: 300, y: 1880, s: .8, expr: 'happy', pose: 'wave', keys: [{ at: 'Nod$', x: -300, dur: .35 }] },
        { id: 'k2', x: 1400, y: 1880, s: .8, expr: 'happy', pose: 'wave', keys: [{ at: 'Nod$', x: 300, dur: .3 }, { at: 'Nod Nod$', x: -300, dur: .35 }] },
        { id: 'k5', x: 1400, y: 1880, s: .8, expr: 'happy', pose: 'wave', keys: [{ at: 'Nod Nod$', x: 300, dur: .3 }] }],
      overlays: [{ type: 'bubble', at: 'say hi', until: 'Nod', text: 'HI<br>GRANDPA!', x: 300, y: 1180 }],
    },
    { at: "So what's the catch", bg: 'steppe', bgo: { night: true }, music: 'dark', trans: 'whip',
      cam: { s0: 1.2, s1: 1.3, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1850, s: 1.5, expr: 'worried', look: 1, keys: [{ at: 'catch', look: -1, dur: .3 }] }],
      sfx: [{ at: 'catch', name: 'uhoh', gain: -6 }],
    },
    { at: 'Your enemies spread a rumor', bg: 'steppe', bgo: { night: true },
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'rebel', x: 300, y: 1800, s: 1.35, expr: 'smug', talk: true, keys: [{ at: 'rumor$', talk: false }] },
        { id: 'uig1', x: 780, y: 1800, s: 1.35, expr: 'neutral', flip: true, keys: [{ at: "You're dead", expr: 'shocked' }] }],
      overlays: [{ type: 'bubble', at: "You're dead", text: "HE'S<br>DEAD!", x: 330, y: 900 }],
    },
    { at: 'A giant army rides in', bg: 'steppe', bgo: { dust: true },
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      back: (t) => army(t, { y: 1150, s: .42, rows: 4, per: 9, col: '#7a3b2a', fur: true, banners: true, bannerCol: '#8e2a22', march: true, seed: 12 }),
      sfx: [{ at: 'army', name: 'boom', gain: -4 }, { at: 'rides', name: 'whoosh_big', gain: -6 }],
    },
    { at: "But you're not dead", bg: 'mansion', trans: 'whip',
      cam: { s0: 1.1, s1: 1.16, oy: 1000 },
      actors: [{ id: 'general', x: 540, y: 1800, s: 1.5, expr: 'sleep', keys: [{ at: 'not', expr: 'smug' }, { at: 'not', fx: 'hop', dur: .3, amp: 30 }] }],
    },
    { at: 'You ride out', bg: 'steppe',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'r1', custom: RIDER, rider: { outfit: 'armor', hair: 'short', hat: 'tanghelm', robe: '#7e1a16', expr: 'scared' }, x: 280, y: 1640, s: .62, horseCol: '#6b4a3a' },
        { id: 'r2', custom: RIDER, rider: { outfit: 'armor', hair: 'short', hat: 'tanghelm', robe: '#7e1a16', expr: 'worried' }, x: 820, y: 1640, s: .62, horseCol: '#a07850' },
        { id: 'gen', custom: RIDER, rider: { ...HERO_ARMOR, expr: 'smug', pose: 'hold' }, x: 540, y: 1840, s: .95, horseCol: '#e9e2d6' }],
      overlays: [{ type: 'label', at: 'few dozen', text: '~30 MEN', size: 120, y: 170 }],
    },
    { at: 'And you take off', bg: 'steppe',
      cam: { s0: 1.1, s1: 1.18, oy: 1000 },
      actors: [{ id: 'general', x: 540, y: 1820, s: 1.5, expr: 'neutral', pose: 'stand',
        keys: [{ at: 'helmet', hat: null, hair: 'topknot', pose: 'armsUp', expr: 'serene' }, { at: 'helmet', fx: 'squash', dur: .3 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('helmet'); if (t < t0) return ''; const q = clamp((t - t0) / .7); return g(HelmetOnly(), `translate(${540 + 260 * q},${1060 - 260 * Math.sin(q * Math.PI * .8)}) rotate(${q * 220}) scale(1.6)`); },
      sfx: [{ at: 'helmet', name: 'whoosh' }, { at: 'helmet$', name: 'sparkle', gain: -4 }],
    },
    { at: 'They see your face', bg: 'steppe', music: 'wonder',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'uig1', x: 200, y: 1800, s: 1.1, expr: 'shocked', keys: [{ at: 'jump', fx: 'hop', dur: .4, amp: 90 }, { at: 'bow', pose: 'pray', expr: 'happy', rot: 16, headDY: 24, dur: .3 }] },
        { id: 'uig2', x: 540, y: 1830, s: 1.15, expr: 'shocked', keys: [{ at: 'jump+0.1', fx: 'hop', dur: .4, amp: 90 }, { at: 'bow', pose: 'pray', expr: 'happy', rot: 16, headDY: 24, dur: .3 }] },
        { id: 'uig3', x: 880, y: 1800, s: 1.1, expr: 'shocked', keys: [{ at: 'jump+0.2', fx: 'hop', dur: .4, amp: 90 }, { at: 'bow', pose: 'pray', expr: 'happy', rot: 16, headDY: 24, dur: .3 }] }],
      sfx: [{ at: 'jump', name: 'whoosh_fast' }, { at: 'bow', name: 'gong', gain: -4 }],
    },
    { at: 'They shout', bg: 'steppe',
      cam: { s0: 1.1, s1: 1.18, oy: 1100 },
      actors: [
        { id: 'uig2', x: 300, y: 1880, s: 1.35, expr: 'happy', pose: 'armsUp', talk: true, keys: [{ at: 'father$', talk: false }] },
        { id: 'bare', x: 800, y: 1880, s: 1.35, expr: 'shocked', flip: true, keys: [{ at: 'father', expr: 'happy' }] }],
      overlays: [{ type: 'bubble', at: 'really', text: 'OUR<br>FATHER!', x: 330, y: 960 }],
      sfx: [{ at: 'father', name: 'fanfare', gain: -6 }],
    },
    { at: "Now you're the most powerful", bg: 'hall', trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => rays(540, 1100, '#fff3c4', 18, .12, t) + cushion(540, 1640, 1.2),
      actors: [{ id: 'hero', x: 540, y: 1630, s: 1.3, pose: 'seated', expr: 'smug' }],
      particles: [{ kind: 'sparkles', n: 24, seed: 2 }],
      sfx: [{ at: 'powerful', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'Men like that', bg: 'hall', bgo: { dark: true, lanterns: false }, music: 'dark',
      cam: { s0: 1.05, s1: 1.14 },
      back: (t, lt) => { let s = ''; for (const [x, d] of [[160, 0], [920, .3]]) { const k = clamp((lt - d) / .8); s += g(path('M-90,0 Q-100,-300 0,-330 Q100,-300 90,0Z', '#0a0610') + circ(0, -390, 90, '#0a0610') + circ(-30, -395, 10, '#ff3b3b') + circ(30, -395, 10, '#ff3b3b'), `translate(${x + (x < 540 ? 1 : -1) * 60 * k},1800) scale(1.3)`, `opacity="${k * .95}"`); } return s; },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.35, expr: 'worried', look: -1, keys: [{ at: 'killed', look: 1, expr: 'scared' }] }],
      sfx: [{ at: 'killed', name: 'boom', gain: -6 }],
    },
    { at: 'But nobody ever comes', bg: 'hall', bgo: { dark: true, bed: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1300, s: .9, pose: 'seated', expr: 'sleep', hat: null, hair: 'topknot', z: 2 }],
      front: (t) => path('M180,1220 Q540,1140 900,1220 L930,1330 L150,1330Z', '#b8302b', 'stroke="#7e1a16" stroke-width="6"') + `<text x="760" y="${1000 - (t * 30) % 60}" font-family="Anton" font-size="70" fill="#fff6d8" opacity=".8">Z z</text>`,
      sfx: [{ at: 'comes', name: 'little_bell', gain: -10 }],
    },
    { at: 'Then an ugly official', bg: 'mansion', music: 'mischief', trans: 'whip',
      cam: { s0: 1.15, s1: 1.25, oy: 1000 },
      actors: [{ id: 'luqi', x: 540, y: 1850, s: 1.5, expr: 'grimace', keys: [{ at: 'ugly', fx: 'shake', dur: .3 }] }],
      particles: [{ kind: 'flies', n: 4, cx: 540, cy: 1100, spread: 600, seed: 2 }],
      sfx: [{ at: 'ugly', name: 'uhoh', gain: -4 }],
    },
    { at: 'You tell the women', bg: 'hall', bgo: { screen: true, screenX: 760 },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'hero', x: 250, y: 1800, s: 1.3, expr: 'worried', pose: 'point', talk: true, keys: [{ at: 'hide$', talk: false }] },
        { id: 'lady1', x: 620, y: 1820, s: 1.1, expr: 'happy', flip: true, keys: [{ at: 'hide', x: 760, opacity: 0, dur: .4 }, { at: 'hide', expr: 'shocked' }] },
        { id: 'lady2', x: 820, y: 1840, s: 1.1, expr: 'happy', flip: true, keys: [{ at: 'hide+0.1', x: 900, opacity: 0, dur: .4 }, { at: 'hide', expr: 'shocked' }] },
        { id: 'lady3', x: 980, y: 1800, s: 1.1, expr: 'happy', flip: true, keys: [{ at: 'hide+0.2', x: 1200, opacity: 0, dur: .4 }, { at: 'hide', expr: 'shocked' }] }],
      sfx: [{ at: 'hide', name: 'whoosh_fast' }],
    },
    { at: 'He looks around', bg: 'hall', bgo: { screen: true, screenX: 760 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'luqi', x: 320, y: 1820, s: 1.3, expr: 'neutral', look: -1, keys: [{ at: 'around', look: 1, dur: .3 }, { at: 'Empty', look: -1, dur: .3 }, { at: 'Empty', expr: 'angry' }] },
        { id: 'hero', x: 820, y: 1820, s: 1.3, expr: 'happy', flip: true, keys: [{ at: 'You nod', headDY: 18, dur: .15 }, { at: 'You nod+0.3', headDY: 0, dur: .15 }] }],
      sfx: [{ at: 'Empty', name: 'tick', gain: -6 }],
    },
    { at: 'Later they ask', bg: 'hall',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'lady1', x: 200, y: 1820, s: 1.15, expr: 'worried', look: 1 },
        { id: 'lady3', x: 420, y: 1860, s: 1.15, expr: 'worried', look: 1, talk: true, keys: [{ at: 'hide$', talk: false }] },
        { id: 'hero', x: 820, y: 1820, s: 1.3, expr: 'neutral', flip: true }],
      overlays: [{ type: 'bubble', at: 'why', text: 'WHY DID<br>WE HIDE?', x: 360, y: 930 }],
    },
    { at: 'You say', bg: 'hall',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => { const k = clamp((t - sh.R('laughed')) / .25); if (k <= 0) return ''; return g(ell(0, 0, 300, 240, '#fff', 'stroke="#2a1a10" stroke-width="8"') + circ(-210, 250, 34, '#fff', 'stroke="#2a1a10" stroke-width="6"') + circ(-260, 320, 20, '#fff', 'stroke="#2a1a10" stroke-width="5"') + CharSvg({ ...LUQI, x: 0, y: 200, s: .62, expr: 'grimace', t, shadow: false }), `translate(560,760) scale(${Ease.back(k)})`); },
      actors: [
        { id: 'hero', x: 820, y: 1860, s: 1.3, expr: 'neutral', flip: true, talk: true, keys: [{ at: 'face$', talk: false }] },
        { id: 'lady1', x: 200, y: 1860, s: 1.15, expr: 'worried', keys: [{ at: 'laughed', expr: 'happy' }, { at: 'laughed', fx: 'hop', dur: .3, amp: 30 }, { at: 'face', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'lady3', x: 430, y: 1880, s: 1.15, expr: 'worried', keys: [{ at: 'laughed+0.1', expr: 'happy' }, { at: 'laughed+0.1', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'laughed', name: 'pop_hi', gain: -6 }],
    },
    { at: 'And he never forgets', bg: 'hall', bgo: { dark: true, lanterns: false }, music: 'dark',
      cam: { s0: 1.2, s1: 1.32, oy: 950 },
      actors: [{ id: 'luqi', x: 540, y: 1900, s: 1.6, expr: 'angry', look: 1, keys: [{ at: 'forgets', expr: 'smug' }] }],
      sfx: [{ at: 'forgets', name: 'boom', gain: -6 }],
    },
    { at: 'Soon, he runs', bg: 'hall', bgo: { screen: true },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => rays(540, 900, '#e8664a', 16, .1, t),
      actors: [
        { id: 'luqi', x: 540, y: 1560, s: 1.15, expr: 'smug', pose: 'hips', z: 1 },
        { id: 'off1', x: 170, y: 1900, s: 1.1, expr: 'scared', z: 2, pose: 'pray' }, { id: 'off3', x: 910, y: 1900, s: 1.1, expr: 'scared', z: 2, pose: 'pray', flip: true }],
      sfx: [{ at: 'government', name: 'gong', gain: -6 }],
    },
    { at: 'And he crushes', bg: 'parchment',
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt, sh) => { let s = ''; const t0 = sh.R('crushes'); for (let i = 0; i < 6; i++) { const k = clamp((t - t0 - i * .15) / .18); const x = 860 - i * 120; if (k > 0) s += stroke(`M${x},${260} L${x + 10},${260 + 1300 * k}`, '#d6232a', 24); } return s; },
      actors: [{ id: 'luqi', x: 250, y: 1920, s: 1.3, expr: 'smug', pose: 'point', z: 5 }],
      capY: 1750,
      sfx: [{ at: 'crushes', name: 'slash' }, { at: 'enemies', name: 'slash', gain: -3 }],
    },
    { at: 'But nobody in your house', bg: 'mansion', music: 'wonder', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'lady1', x: 150, y: 1780, s: 1.0, expr: 'serene' }, { id: 'son1', x: 330, y: 1800, s: 1.05, expr: 'serene' },
        { id: 'hero', x: 540, y: 1820, s: 1.2, expr: 'serene', z: 1900 },
        { id: 'son2', x: 750, y: 1800, s: 1.05, expr: 'serene' }, { id: 'lady2', x: 930, y: 1780, s: 1.0, expr: 'serene' },
        { id: 'k3', x: 440, y: 1920, s: .7, expr: 'serene' }, { id: 'k4', x: 640, y: 1920, s: .7, expr: 'serene' }],
      sfx: [{ at: 'laughed', name: 'ding', gain: -6 }],
    },
    { at: 'You die at', bg: 'hall', bgo: { bed: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 540, y: 1300, s: .9, pose: 'seated', expr: 'serene', hat: null, hair: 'topknot', z: 2, keys: [{ at: 'own bed', expr: 'sleep' }] },
        { id: 'k1', x: 150, y: 1880, s: .75, expr: 'sad', z: 5 }, { id: 'son1', x: 330, y: 1900, s: 1.0, expr: 'sad', z: 5 },
        { id: 'lady1', x: 760, y: 1900, s: 1.0, expr: 'sad', z: 5 }, { id: 'k6', x: 950, y: 1880, s: .75, expr: 'sad', z: 5 }],
      front: (t) => path('M180,1220 Q540,1140 900,1220 L930,1330 L150,1330Z', '#b8302b', 'stroke="#7e1a16" stroke-width="6"'),
      overlays: [{ type: 'label', at: 'die+0.3', text: 'AGE 84', size: 130, y: 170 }],
      capY: 1560,
    },
    { at: 'The emperor cancels court', bg: 'hall',
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [{ id: 'emperor', x: 540, y: 1880, s: 1.55, expr: 'sad', tears: true, keys: [{ at: 'five', fx: 'shake', dur: .4 }] }],
      overlays: [{ type: 'poster', at: 'cancels', lines: [['NO COURT', 'w'], ['5 DAYS', 'r']], y: 130 }],
      sfx: [{ at: 'five', name: 'sad', gain: -6 }],
    },
    { at: 'History books say', bg: 'parchment', music: 'wonder',
      cam: { s0: 1.0, s1: 1.08 },
      overlays: [{ type: 'poster', at: 'nothing', lines: [['NOTHING', 'w'], ['WAS MISSING', 'r']], y: 640 }],
      sfx: [{ at: 'missing', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'People still hang', bg: 'modern', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => scrollPaper(540, 300, 400, 760, CharSvg({ ...HERO, x: 0, y: 690, s: .95, expr: 'happy', pose: 'hold', t, shadow: false }) + `<text x="0" y="110" text-anchor="middle" font-family="Anton" font-size="56" fill="#c9302c">福</text>`),
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1760, bow: true, s: 1.05, seed: 3 }),
      sfx: [{ at: 'picture', name: 'pop', gain: -4 }, { at: 'luck', name: 'sparkle', gain: -4 }],
    },
    { at: 'This is based on a true story', bg: 'modern',
      cam: { s0: 1.1, s1: 1.4, oy: 800 },
      back: (t) => scrollPaper(540, 300, 400, 760, CharSvg({ ...HERO, x: 0, y: 690, s: .95, expr: 'happy', pose: 'hold', t, shadow: false }) + `<text x="0" y="110" text-anchor="middle" font-family="Anton" font-size="56" fill="#c9302c">福</text>`),
    },
    { at: 'Just look up', bg: 'modern',
      cam: { s0: 1.55, s1: 1.65, oy: 720 },
      back: (t) => scrollPaper(540, 300, 400, 760, ''),
      actors: [{ id: 'hero', x: 540, y: 990, s: .95, expr: 'happy', pose: 'hold', shadow: false, keys: [{ at: 'Ziyi$+0.35', wink: true, expr: 'smug' }, { at: 'Ziyi$+0.35', fx: 'nod', dur: .5 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'GUO ZIYI', typeDur: .8, y: 140 }],
      sfx: [{ at: 'Ziyi$+0.35', name: 'ding', gain: -4 }],
      capY: 1560,
    },
  ],
};

function HelmetOnly() { // the general's helmet as a loose prop (centred)
  return g(hat({ hat: 'tanghelm' }, 100), 'translate(0,60)');
}
