// THE BROKE EMPEROR (emperor_norton) — storyboard.
// Joshua Norton, bankrupt rice speculator turned "Emperor of the United States", San Francisco 1850s-1880.
// All episode-only art (backgrounds, props, hats, outfits) is defined here (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const NAVY = '#2c4a8c', GOLD = '#f2c230', GOLD_D = '#b88a12';

// ---- hats ----
const _hatEN = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'tophat':
      return rect(-r * 1.05, -r * .78, r * 2.1, r * .18, '#1d1b22', 'rx="8"') + rect(-r * .66, -r * 1.95, r * 1.32, r * 1.22, '#26232c', `stroke="#111" stroke-width="5"`) + rect(-r * .66, -r * 1.0, r * 1.32, r * .2, o.band || '#6a4a3a') + rect(-r * .5, -r * 1.85, r * .16, r * .8, '#fff', 'opacity=".12"');
    case 'emperor': { // tall beaver hat, rosette + a big peacock feather
      let s = '';
      if (o.feather !== false) {
        const sw = Math.sin((o.t || 0) * 2.4) * 3;
        s += g(stroke(`M0,0 Q${r * .35},${-r * 1.0} ${r * .1},${-r * 2.1}`, '#2f7a3a', 7)
          + path(`M0,-${r * .2} Q${r * .62},${-r * 1.0} ${r * .28},${-r * 2.15} Q${-r * .1},${-r * 1.1} 0,-${r * .2}Z`, '#3fae5a', `stroke="#1f6a35" stroke-width="5"`)
          + ell(r * .22, -r * 1.86, r * .2, r * .26, '#1f8fa8', `stroke="${GOLD_D}" stroke-width="5"`) + ell(r * .22, -r * 1.82, r * .09, r * .12, '#13306b'),
          `translate(${r * .38},${-r * 1.55}) rotate(${14 + sw})`);
      }
      s += rect(-r * 1.08, -r * .78, r * 2.16, r * .18, '#1d1b22', 'rx="8"') + rect(-r * .68, -r * 1.98, r * 1.36, r * 1.25, '#2a2530', `stroke="#111" stroke-width="5"`);
      s += rect(-r * .68, -r * 1.02, r * 1.36, r * .22, '#b8302b') + rect(-r * .5, -r * 1.88, r * .16, r * .8, '#fff', 'opacity=".12"');
      s += circ(r * .38, -r * .92, r * .2, GOLD, `stroke="${GOLD_D}" stroke-width="5"`) + circ(r * .38, -r * .92, r * .09, '#b8302b');
      return s;
    }
    case 'bowler':
      return ell(0, -r * .72, r * 1.12, r * .17, o.hatCol || '#3a2e28') + path(`M${-r * .78},${-r * .72} Q${-r * .82},${-r * 1.62} 0,${-r * 1.62} Q${r * .82},${-r * 1.62} ${r * .78},${-r * .72}Z`, o.hatCol || '#3a2e28', `stroke="${shade(o.hatCol || '#3a2e28', -.4)}" stroke-width="5"`) + rect(-r * .78, -r * .92, r * 1.56, r * .14, '#1d1b22');
    case 'police': { // 1860s-style blue kepi with a gold star
      const c = '#1f2f5c';
      return path(`M${-r * .9},${-r * .55} L${-r * .78},${-r * 1.45} Q0,${-r * 1.58} ${r * .78},${-r * 1.45} L${r * .9},${-r * .55}Z`, c, `stroke="#111a33" stroke-width="5"`)
        + path(`M${-r * .95},${-r * .55} Q0,${-r * .7} ${r * .95},${-r * .55} L${r * .7},${-r * .38} Q0,${-r * .5} ${-r * .7},${-r * .38}Z`, '#111', '')
        + rect(-r * .9, -r * .78, r * 1.8, r * .12, o.chief ? GOLD : '#111a33')
        + star(0, -r * 1.08, r * .2, GOLD, GOLD_D);
    }
    case 'bonnet':
      return path(`M${-r * 1.18},${r * .15} Q${-r * 1.3},${-r * 1.3} 0,${-r * 1.32} Q${r * 1.3},${-r * 1.3} ${r * 1.18},${r * .15} Q${r * .95},${-r * .9} 0,${-r * .95} Q${-r * .95},${-r * .9} ${-r * 1.18},${r * .15}Z`, o.hatCol || '#f1d9a8', `stroke="${shade(o.hatCol || '#f1d9a8', -.3)}" stroke-width="5"`)
        + circ(r * .7, -r * 1.0, r * .16, '#e05a7a') + circ(r * .45, -r * 1.12, r * .12, '#f4f1ea')
        + stroke(`M${-r * 1.08},${r * .2} Q${-r * .5},${r * 1.15} 0,${r * 1.05} Q${r * .5},${r * 1.15} ${r * 1.08},${r * .2}`, o.ribbon || '#e05a7a', 8, 'opacity=".85"');
    case 'cap': return _hatEN({ ...o }, r);
    default: return _hatEN(o, r);
  }
};

function star(x, y, r, col, line) {
  let p = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)} `; }
  return path(p + 'Z', col, `stroke="${line}" stroke-width="3"`);
}

// ---- beards: Norton's full beard + mustache; plain mustache ----
const _beardEN = beard;
beard = (o, r) => {
  const hc = o.hairColor || '#3b2a1e';
  const stache = path(`M0,${r * .3} Q${-r * .25},${r * .18} ${-r * .5},${r * .32} Q${-r * .72},${r * .42} ${-r * .66},${r * .2} Q${-r * .74},${r * .5} ${-r * .4},${r * .44} Q${-r * .2},${r * .42} 0,${r * .38} Q${r * .2},${r * .42} ${r * .4},${r * .44} Q${r * .74},${r * .5} ${r * .66},${r * .2} Q${r * .72},${r * .42} ${r * .5},${r * .32} Q${r * .25},${r * .18} 0,${r * .3}Z`, hc);
  if (o.beard === 'mustache') return stache;
  if (o.beard === 'norton') return _beardEN({ ...o, beard: 'full' }, r) + stache;
  return _beardEN(o, r);
};

// ---- outfits ----
OUTFITS.uniform = { robe: NAVY, belt: '#1d2f5e', collar: GOLD };
OUTFITS.police = { robe: '#1f2f5c', belt: '#14141c', collar: '#1f2f5c' };
const _bodyEN = body;
body = o => {
  let s = _bodyEN(o);
  const out = o.outfit, top = -300;
  if (out === 'uniform') {
    s += rect(-56, top - 4, 112, 26, GOLD, `rx="8" stroke="${GOLD_D}" stroke-width="4"`);
    for (const bx of [-26, 26]) for (let i = 0; i < 5; i++) s += circ(bx, top + 50 + i * 42, 9, GOLD, `stroke="${GOLD_D}" stroke-width="3"`);
    for (let i = 0; i < 5; i++) s += stroke(`M-26,${top + 50 + i * 42} L26,${top + 50 + i * 42}`, GOLD, 4, 'opacity=".75"');
    const ep = o.epaulets ?? 1;
    if (ep > 0) for (const side of [-1, 1]) {
      let e = '';
      for (let i = -4; i <= 4; i++) e += stroke(`M${i * 11},6 L${i * 12},${52 + (4 - Math.abs(i)) * 2}`, GOLD, 8) + stroke(`M${i * 11},6 L${i * 12},${52 + (4 - Math.abs(i)) * 2}`, GOLD_D, 2, 'opacity=".6"');
      e += ell(0, 0, 58, 26, GOLD, `stroke="${GOLD_D}" stroke-width="5"`) + ell(0, -2, 30, 11, '#ffe58a');
      s += g(e, `translate(${side * 76},${top + 12}) rotate(${side * 12}) scale(${ep * 1.15})`);
    }
  }
  if (out === 'police') {
    for (let i = 0; i < 6; i++) s += circ(0, top + 30 + i * 40, 8, GOLD, `stroke="${GOLD_D}" stroke-width="3"`);
    s += star(-38, top + 70, 20, GOLD, GOLD_D);
  }
  if (o.apron) s += path(`M-70,${top + 150} L70,${top + 150} L84,-20 L-84,-20Z`, '#f6f2e8', 'stroke="#c9c1b0" stroke-width="5"');
  return s;
};

// ---- salute pose ----
const _handsEN = handPositions;
handPositions = o => {
  if (o.pose === 'salute' && !o.hands) return [[-90, -125], [96, -452]];
  if (o.pose === 'fist' && !o.hands) return [[-160, -420], [160, -420]];
  return _handsEN(o);
};

// ---- small things ----
function noteSvg(o = {}) { // Norton scrip note, origin = centre, 300 x 150
  let s = rect(-150, -75, 300, 150, '#eef0d6', 'rx="6" stroke="#5f7a4a" stroke-width="6"');
  s += rect(-136, -61, 272, 122, 'none', 'stroke="#7a9a5f" stroke-width="3" stroke-dasharray="8 5"');
  s += circ(-82, 0, 40, '#d9e3c0', 'stroke="#5f7a4a" stroke-width="4"') + circ(-82, -6, 15, '#c9a27a') + path('M-104,30 Q-82,8 -60,30Z', NAVY) + rect(-94, -30, 24, 12, '#2a2530');
  s += `<text x="40" y="-22" text-anchor="middle" font-family="Anton" font-size="34" fill="#3d5a2e">NORTON I</text>`;
  s += `<text x="40" y="20" text-anchor="middle" font-family="Anton" font-size="26" fill="#5f7a4a">EMPEROR</text>`;
  s += `<text x="40" y="56" text-anchor="middle" font-family="Anton" font-size="30" fill="#b8302b">${o.value || '50 CENTS'}</text>`;
  return s;
}
const note = (x, y, s = 1, rot = 0, o = {}) => g(noteSvg(o), `translate(${x},${y}) rotate(${rot}) scale(${s})`);

function newspaperSvg(o = {}) { // origin = centre, ~ 300 x 380
  let s = rect(-150, -190, 300, 380, '#f4eedc', 'stroke="#a8997a" stroke-width="6"');
  s += `<text x="0" y="-140" text-anchor="middle" font-family="Anton" font-size="38" fill="#2a2530">${o.mast || 'THE BULLETIN'}</text>`;
  s += stroke('M-130,-126 L130,-126 M-130,-118 L130,-118', '#2a2530', 3);
  s += `<text x="0" y="-62" text-anchor="middle" font-family="Anton" font-size="${o.hsize || 64}" fill="${o.hcol || '#b8302b'}">${o.head || 'EMPEROR!'}</text>`;
  if (o.face !== false) s += rect(-120, -36, 110, 130, '#d9cfb6', 'stroke="#8a7d62" stroke-width="4"') + circ(-65, 15, 32, '#c9a27a') + rect(-98, -26, 66, 26, '#2a2530') + path('M-88,40 Q-65,30 -42,40 L-42,70 L-88,70Z', NAVY);
  for (let i = 0; i < 7; i++) s += rect(o.face !== false ? 4 : -120, -30 + i * 20, o.face !== false ? 116 : 240, 8, '#b8ad94');
  for (let i = 0; i < 4; i++) s += rect(-120, 108 + i * 18, 240, 8, '#b8ad94');
  return s;
}
const newspaper = (x, y, s = 1, rot = 0, o = {}) => g(newspaperSvg(o), `translate(${x},${y}) rotate(${rot}) scale(${s})`);

function quillSvg() { return path('M0,0 Q40,-90 110,-170 Q60,-80 8,6Z', '#f4f1ea', 'stroke="#b8b0a2" stroke-width="4"') + stroke('M0,0 L-14,26', '#2a2530', 5); }

function riceSack(x, y, s = 1, rot = 0) {
  return g(path('M-80,0 Q-96,-90 -66,-150 Q-40,-176 0,-168 Q40,-176 66,-150 Q96,-90 80,0Z', '#d9c08a', 'stroke="#9c8250" stroke-width="6"')
    + stroke('M-44,-158 Q0,-140 44,-158', '#9c8250', 6) + path('M-24,-168 L-10,-196 L10,-196 L24,-168Z', '#d9c08a', 'stroke="#9c8250" stroke-width="5"')
    + `<text x="0" y="-60" text-anchor="middle" font-family="Anton" font-size="44" fill="#7a5a2a">RICE</text>`, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}

function shipSvg(x, y, s = 1, t = 0, o = {}) {
  const bob = Math.sin(t * 1.6 + x * .01) * 6, roll = Math.sin(t * 1.2 + x * .01) * 2;
  let p = '';
  for (const [mx, mh] of [[-170, 520], [10, 620], [180, 480]]) {
    p += rect(mx - 9, -mh - 60, 18, mh + 60, '#5e3517');
    for (let k = 0; k < 3; k++) { const w = 150 - k * 22, top = -mh - 40 + k * 160; p += path(`M${mx - w / 2},${top} L${mx + w / 2},${top} Q${mx + w / 2 + 18},${top + 70} ${mx + w / 2},${top + 140} L${mx - w / 2},${top + 140} Q${mx - w / 2 + 14},${top + 70} ${mx - w / 2},${top}Z`, '#f6eedb', 'stroke="#b9a986" stroke-width="5"'); }
  }
  p += path('M10,-680 L80,-660 L10,-640Z', o.flag || '#c9302c');
  if (o.rice) for (const rx of [-200, -60, 80, 220]) p += riceSack(rx, -50, .8);
  p += path('M-340,-60 L360,-60 Q390,-60 380,-30 L320,90 Q300,120 260,120 L-260,120 Q-300,120 -320,90 L-370,-40 Q-376,-60 -340,-60Z', '#7a4a22', 'stroke="#4a2d14" stroke-width="7"');
  p += rect(-330, -40, 690, 22, o.stripe || '#2c4a8c') + rect(-310, 30, 640, 10, '#4a2d14', 'opacity=".5"');
  for (let i = 0; i < 6; i++) p += circ(-240 + i * 95, 0, 14, '#2a1a10');
  return g(p, `translate(${x},${y + bob}) rotate(${roll}) scale(${s})`);
}

function seaBand(t, y, col = '#3f8fb5', col2 = '#6fb3d3') {
  let s = rect(-200, y, W + 400, H, col);
  for (let i = 0; i < 8; i++) { const yy = y + 30 + i * 45, ph = t * 30 * (1 + i * .1); for (let j = -1; j < 7; j++) s += stroke(`M${j * 200 + (ph + i * 70) % 200 - 100},${yy} q25,-12 50,0`, col2, 5, 'opacity=".7"'); }
  return s;
}

function gasLamp(x, y, s = 1, lit = true, t = 0) {
  let l = rect(-10, -520, 20, 520, '#2a2a30') + rect(-26, -20, 52, 20, '#2a2a30') + stroke('M0,-520 L-26,-540 M0,-520 L26,-540', '#2a2a30', 8);
  l += path('M-40,-640 L40,-640 L28,-540 L-28,-540Z', lit ? '#ffe08a' : '#9a9a8a', 'stroke="#2a2a30" stroke-width="7"') + path('M-50,-640 L0,-690 L50,-640Z', '#2a2a30');
  if (lit) l += circ(0, -590, 150, '#ffd36b', `opacity="${.16 + .04 * Math.sin(t * 5)}"`) + circ(0, -590, 70, '#fff1b8', 'opacity=".3"');
  return g(l, `translate(${x},${y}) scale(${s})`);
}

// false-front wooden storefront (Gold Rush San Francisco)
function storefront(x, y, s = 1, o = {}) {
  const wcol = o.col || '#c98a5a', h = o.h || 420, w = o.w || 300;
  let b = path(`M${-w / 2},0 L${-w / 2},${-h} L${-w * .3},${-h} L${-w * .3},${-h - 50} L${w * .3},${-h - 50} L${w * .3},${-h} L${w / 2},${-h} L${w / 2},0Z`, wcol, `stroke="${shade(wcol, -.35)}" stroke-width="6"`);
  for (let i = 1; i < 9; i++) b += stroke(`M${-w / 2},${-h + i * h / 9} L${w / 2},${-h + i * h / 9}`, shade(wcol, -.2), 3, 'opacity=".6"');
  b += rect(-w * .44, -h + 30, w * .88, 70, o.sign || '#f3e6c4', `stroke="${shade(wcol, -.4)}" stroke-width="5"`);
  if (o.text) b += `<text x="0" y="${-h + 84}" text-anchor="middle" font-family="Anton" font-size="${o.ts || 48}" fill="${o.tcol || '#7a2a1e'}">${o.text}</text>`;
  const win = o.dark ? '#ffd56b' : '#9fc6d8';
  b += rect(-w * .4, -h + 130, w * .3, 120, win, `stroke="${shade(wcol, -.45)}" stroke-width="6"`) + rect(w * .1, -h + 130, w * .3, 120, win, `stroke="${shade(wcol, -.45)}" stroke-width="6"`);
  b += stroke(`M${-w * .25},${-h + 130} L${-w * .25},${-h + 250} M${w * .25},${-h + 130} L${w * .25},${-h + 250}`, shade(wcol, -.45), 4);
  b += rect(-w * .14, -170, w * .28, 170, '#4a2d1a', 'stroke="#2a1a10" stroke-width="5"');
  b += path(`M${-w / 2 - 10},-190 L${w / 2 + 10},-190 L${w / 2 - 10},-150 L${-w / 2 + 10},-150Z`, o.awning || '#b8302b', 'stroke="#6e1c18" stroke-width="4"');
  for (let i = 0; i < 6; i++) b += rect(-w / 2 + i * w / 6 + 4, -190, w / 12, 40, '#f4ead2', 'opacity=".75"');
  return g(b, `translate(${x},${y}) scale(${s})`);
}

function hills(y, col, col2) {
  return path(`M-200,${y} Q100,${y - 260} 380,${y - 120} Q640,${y - 330} 900,${y - 140} Q1100,${y - 250} 1280,${y - 120} L1280,${y + 40} L-200,${y + 40}Z`, col) + (col2 ? path(`M-200,${y} Q300,${y - 120} 600,${y - 40} Q900,${y - 130} 1280,${y - 30} L1280,${y + 40} L-200,${y + 40}Z`, col2) : '');
}

function rain(t, n = 60, op = .5) {
  const R = rng(31); let s = '';
  for (let i = 0; i < n; i++) { const x0 = R() * (W + 300) - 150, sp = .8 + R() * .5, y = ((R() * H + t * 2200 * sp) % (H + 200)) - 100, x = x0 - (y * .12); s += stroke(`M${x},${y} l-10,70`, '#cfe0ff', 3, `opacity="${op}"`); }
  return s;
}

function bars(x, y, w, h, open = 0) {
  let b = '';
  const dx = open * w * .9;
  let door = rect(-w / 2, -h, w, 26, '#3a3a44') + rect(-w / 2, -40, w, 26, '#3a3a44');
  for (let i = 0; i <= 7; i++) door += rect(-w / 2 + i * w / 7 - 9, -h, 18, h, '#4a4a56', 'stroke="#22222a" stroke-width="4"');
  b += g(door, `translate(${dx},0)`);
  return g(b, `translate(${x},${y})`);
}

function ledger(x, y, s = 1, k = 1) { // census book page; k = write progress of the last line
  let b = rect(-300, -200, 600, 400, '#5a3a22', 'rx="14"') + rect(-286, -188, 282, 376, '#f6efdc') + rect(4, -188, 282, 376, '#f6efdc') + stroke('M0,-190 L0,190', '#8a7d62', 5);
  for (let i = 0; i < 9; i++) b += stroke(`M-270,${-150 + i * 38} L-20,${-150 + i * 38} M20,${-150 + i * 38} L270,${-150 + i * 38}`, '#c9bfa5', 3);
  b += `<text x="-150" y="-120" text-anchor="middle" font-family="Anton" font-size="32" fill="#6b5a44">NAME</text><text x="150" y="-120" text-anchor="middle" font-family="Anton" font-size="32" fill="#6b5a44">JOB</text>`;
  const rows = [['Smith', 'Baker'], ['Murphy', 'Sailor'], ['Lee', 'Cook']];
  rows.forEach(([n, j], i) => { b += `<text x="-150" y="${-58 + i * 52}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="34" fill="#3a3a5a">${n}</text><text x="150" y="${-58 + i * 52}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="34" fill="#3a3a5a">${j}</text>`; });
  const word = 'Emperor', nn = Math.round(clamp(k) * word.length);
  b += `<text x="-150" y="${98}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="40" fill="#3a3a5a">Norton</text>`;
  b += `<text x="150" y="${100}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="bold" font-size="52" fill="#b8302b">${word.slice(0, nn)}</text>`;
  if (k >= 1) b += stroke('M60,118 L240,118', '#b8302b', 5);
  return g(b, `translate(${x},${y}) scale(${s})`);
}

function priceBoard(x, y, s, k) { // chalkboard: rice price 12c -> 3c
  const p = Math.round(lerp(12, 3, clamp(k)));
  let b = rect(-260, -200, 520, 400, '#2f3b32', 'rx="10" stroke="#7a4a22" stroke-width="18"');
  b += `<text x="0" y="-90" text-anchor="middle" font-family="Anton" font-size="78" fill="#f4f1ea">RICE</text>`;
  b += `<text x="-30" y="80" text-anchor="middle" font-family="Anton" font-size="150" fill="${k > .5 ? '#ff6a6a' : '#f4f1ea'}">${p}¢</text>`;
  if (k > 0) b += g(stroke('M0,0 L0,140', '#ff4a4a', 22) + path('M-40,120 L40,120 L0,180Z', '#ff4a4a'), `translate(180,${-60}) scale(${clamp(k * 2)})`);
  return g(b, `translate(${x},${y}) scale(${s})`);
}

function bayBridge(x, y, s = 1, o = {}) { // suspension bridge, origin = deck centre
  const col = o.col || '#d4d9e0', d = '#7a8494';
  let b = '';
  const towers = [-330, 330], TH = 720;
  // main cables (behind towers)
  b += stroke(`M-900,-120 Q-620,-200 -330,${-TH + 20}`, d, 12) + stroke(`M-330,${-TH + 20} Q0,-40 330,${-TH + 20}`, d, 12) + stroke(`M330,${-TH + 20} Q620,-200 900,-120`, d, 12);
  for (let j = 1; j < 14; j++) { const xx = -330 + 660 * j / 14, q = j / 14, yy = (1 - q) * (1 - q) * (-TH + 20) + 2 * q * (1 - q) * (-40) + q * q * (-TH + 20); b += stroke(`M${xx},${yy} L${xx},0`, d, 4, 'opacity=".8"'); }
  for (let j = 1; j < 7; j++) { const xx = -330 - 570 * j / 7, q = j / 7, yy = (1 - q) * (1 - q) * (-TH + 20) + 2 * q * (1 - q) * (-200) + q * q * (-120); b += stroke(`M${xx},${yy} L${xx},0`, d, 4, 'opacity=".8"') + stroke(`M${-xx},${yy} L${-xx},0`, d, 4, 'opacity=".8"'); }
  for (const tx of towers) {
    b += rect(tx - 46, -TH, 26, TH + 260, col, `stroke="${d}" stroke-width="6"`) + rect(tx + 20, -TH, 26, TH + 260, col, `stroke="${d}" stroke-width="6"`);
    for (const yy of [-TH + 30, -TH * .7, -TH * .4, -TH * .12]) b += rect(tx - 46, yy, 92, 26, col, `stroke="${d}" stroke-width="5"`);
    b += stroke(`M${tx - 33},${-TH * .7 + 26} L${tx + 33},${-TH * .4} M${tx + 33},${-TH * .7 + 26} L${tx - 33},${-TH * .4}`, d, 6);
  }
  b += rect(-900, -16, 1800, 44, col, `stroke="${d}" stroke-width="6"`) + rect(-900, 22, 1800, 14, d);
  for (let i = 0; i < 18; i++) b += rect(-880 + i * 100, -6, 40, 12, '#ffd56b', 'opacity=".7"');
  return g(b, `translate(${x},${y}) scale(${s})`);
}

function bridgePlan(x, y, s, k) { // dashed outline of a bridge being "ordered"
  const L = 2600, off = L * (1 - clamp(k));
  const st = `stroke-dasharray="26 16" stroke-dashoffset="0" opacity=".95"`;
  let b = '';
  const towers = [-520, -170, 180, 530];
  let d = 'M-900,0 L900,0 ';
  for (const tx of towers) d += `M${tx},120 L${tx},-380 `;
  for (let i = 0; i < 3; i++) { const a = towers[i], c = towers[i + 1]; d += `M${a},-370 Q${(a + c) / 2},-20 ${c},-370 `; }
  b += `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" ${st} pathLength="${L}" style="stroke-dasharray:${L};stroke-dashoffset:${off}"/>`;
  return g(b, `translate(${x},${y}) scale(${s})`);
}

function hatOnGround(x, y, s = 1, t = 0) {
  let h = g(rect(-110, -18, 220, 36, '#1d1b22', 'rx="12"') + rect(-70, -150, 140, 140, '#2a2530', 'stroke="#111" stroke-width="5"') + rect(-70, -50, 140, 22, '#b8302b'), 'rotate(-80) translate(60,0)');
  h += g(path('M0,0 Q70,-60 40,-200 Q20,-90 0,0Z', '#3fae5a', 'stroke="#1f6a35" stroke-width="5"'), 'translate(-40,-40) rotate(-70)');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function coinSvg(x, y, s = 1, t = 0) {
  const glint = Math.max(0, Math.sin(t * 3 + x));
  return g(circ(0, 0, 30, GOLD, `stroke="#a87a10" stroke-width="5"`) + circ(0, 0, 19, 'none', 'stroke="#c99512" stroke-width="4"') + g(path('M0,-22 L5,-5 L22,0 L5,5 L0,22 L-5,5 L-22,0 L-5,-5Z', '#fffbe0'), `translate(22,-24) scale(${.3 + glint * .8})`), `translate(${x},${y}) scale(${s})`);
}

function dog(x, y, s = 1, t = 0, flip = false) {
  const wag = Math.sin(t * 14) * 18;
  let d = g(stroke('M0,0 Q20,-40 10,-70', '#8a5a2b', 14), `translate(-90,-90) rotate(${wag})`);
  d += ell(0, -80, 100, 46, '#b07a45', 'stroke="#6e4422" stroke-width="5"');
  for (const lx of [-70, -40, 40, 70]) d += rect(lx - 11, -60, 22, 60, '#b07a45', 'rx="8" stroke="#6e4422" stroke-width="4"');
  d += circ(90, -130, 46, '#b07a45', 'stroke="#6e4422" stroke-width="5"') + ell(126, -118, 26, 18, '#d9ae7f') + circ(144, -124, 8, '#2a1a10');
  d += ell(70, -160, 16, 30, '#6e4422', 'transform="rotate(-20 70 -160)"') + circ(98, -140, 7, '#2a1a10');
  return g(d, `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
}

// ---- held props ----
const _propsEN = propsSvg;
propsSvg = (o, front) => {
  let s = _propsEN(o, front);
  if (!front) return s;
  const P = o.props || [];
  const [hx, hy] = handPositions(o)[1];
  if (P.includes('note')) s += g(noteSvg(o.noteOpt || {}), `translate(${hx + 40},${hy - 50}) rotate(${o.noteRot ?? -12}) scale(.62)`);
  if (P.includes('paper')) s += g(newspaperSvg(o.paperOpt || {}), `translate(0,${-190}) scale(.62)`) + circ(-80, -170, 21, o.skin || SKIN) + circ(80, -170, 21, o.skin || SKIN);
  if (P.includes('coin')) s += coinSvg(hx, hy - 34, 1.1, o.t || 0);
  if (P.includes('quill')) s += g(quillSvg(), `translate(${hx},${hy}) rotate(${o.quillRot ?? 0})`);
  if (P.includes('book')) s += g(rect(-90, -60, 180, 120, '#5a3a22', 'rx="8"') + rect(-82, -54, 78, 108, '#f6efdc') + rect(4, -54, 78, 108, '#f6efdc') + [0, 1, 2, 3].map(i => stroke(`M-70,${-34 + i * 24} L-16,${-34 + i * 24} M16,${-34 + i * 24} L70,${-34 + i * 24}`, '#b8ad94', 4)).join(''), `translate(0,-200) rotate(-6)`);
  if (P.includes('plate')) s += g(ell(0, 0, 90, 24, '#f4f1ea', 'stroke="#b8b0a2" stroke-width="5"') + ell(-10, -16, 46, 22, '#a8522a', 'stroke="#6e3418" stroke-width="4"') + ell(40, -12, 22, 14, '#6aae52'), `translate(${hx},${hy - 30})`);
  if (P.includes('saber')) s += g(path('M-6,-20 Q-30,-150 10,-280 Q-6,-150 8,-20Z', '#dfe6ee', 'stroke="#9aa5b1" stroke-width="3"') + rect(-26, -26, 52, 12, GOLD, 'rx="4"') + path('M-26,-20 Q-40,20 -10,40', 'none', `stroke="${GOLD}" stroke-width="6"`) + rect(-8, -16, 16, 56, '#2b2d42', 'rx="4"'), `translate(${hx},${hy}) rotate(${o.saberRot ?? 20})`);
  return s;
};

// ---- backgrounds ----
BG.sf_street = (t, o = {}) => {
  const px = o.px || 0, night = o.night, dusk = o.dusk;
  let s = night ? sky([[0, '#0e1430'], [.6, '#26305a'], [1, '#3a3a5a']]) : dusk ? sky([[0, '#6a4a8a'], [.45, '#e8825a'], [1, '#f6c27a']]) : sky([[0, '#7fb6e0'], [.6, '#d6ecf2'], [1, '#f6e7c8']]);
  if (!night) s += sun(820 + px * .1, dusk ? 760 : 300, dusk ? 170 : 120, dusk ? '#ffb347' : '#ffe08a') + cloud(240 + px * .15, 330, 1, '#ffffff') + cloud(880 + px * .15, 520, .7, '#ffffff');
  else s += moon(820, 300, 80);
  s += hills(1000, night ? '#2a3350' : dusk ? '#8a5a6a' : '#86a86a', night ? '#323c5c' : dusk ? '#a8707a' : '#9cbf78');
  const fronts = [[60, '#c98a5a', 'SALOON', '#b8302b'], [370, '#e0b878', 'BANK', '#2c4a8c'], [680, '#a8c0b0', 'HOTEL', '#3f8a5f'], [990, '#d99a6a', 'GOLD & CO', '#c9302c']];
  for (const [fx, c, txt, aw] of fronts) s += storefront(fx + px * .5, 1250, 1, { col: night ? shade(c, -.55) : dusk ? shade(c, -.15) : c, text: txt, awning: night ? shade(aw, -.5) : aw, dark: night, ts: txt.length > 6 ? 40 : 52 });
  s += rect(-200, 1250, W + 400, 40, night ? '#3a2a20' : '#8a5a34') + stroke('M-200,1252 L1280,1252', night ? '#22160e' : '#5e3517', 6);
  s += rect(-200, 1290, W + 400, 800, night ? '#3a3430' : '#c9a878');
  const R = rng(13); for (let i = 0; i < 30; i++) s += ell(R() * W, 1330 + R() * 600, 20 + R() * 30, 6 + R() * 6, night ? '#2e2a26' : '#b8966a', 'opacity=".7"');
  if (o.lamps !== false) s += gasLamp(225 + px * .6, 1300, .9, night || dusk, t) + gasLamp(845 + px * .6, 1300, .9, night || dusk, t);
  if (night && o.rain) s += rect(-200, 1290, W + 400, 800, '#6a7aa8', 'opacity=".12"') + [300, 700].map(x => ell(x, 1600, 180, 22, '#8a9ac8', 'opacity=".25"')).join('');
  return s;
};

BG.sf_harbor = (t, o = {}) => {
  const px = o.px || 0;
  let s = o.dusk ? sky([[0, '#6a4a8a'], [.5, '#e8825a'], [1, '#f6c27a']]) : sky([[0, '#7fb6e0'], [.6, '#d6ecf2'], [1, '#f6e7c8']]);
  s += sun(840 + px * .1, 330, 120, '#ffe08a') + cloud(220 + px * .15, 360, 1, '#ffffff') + cloud(900 + px * .15, 560, .7, '#ffffff');
  s += hills(980, '#7d8ab0', '#8f9cc0');
  s += seaBand(t, 960);
  if (o.plan !== undefined) s += bridgePlan(540, 1020, .55, o.plan);
  const n = o.ships ?? 1, arr = o.arrive ?? 1;
  const slots = [[540, 1150, .55], [170, 1090, .4], [900, 1090, .4], [360, 1040, .3], [760, 1030, .3]];
  for (let i = n - 1; i >= 0; i--) { const [sx, sy, ss] = slots[i]; const dx = i === 0 ? 0 : (1 - Ease.out(clamp(arr * 1.4 - (i - 1) * .18))) * 1200; s += shipSvg(sx + dx + px * .3, sy, ss, t, { rice: i === 0 }); }
  // wharf
  s += rect(-200, 1300, W + 400, 800, '#8a5a34') + rect(-200, 1300, W + 400, 22, '#5e3517');
  for (let i = 0; i < 12; i++) s += stroke(`M${-200 + i * 130},1322 L${-260 + i * 150},1920`, '#6e4422', 5, 'opacity=".6"');
  for (const xx of [60, 1020]) s += rect(xx - 22 + px * .6, 1210, 44, 110, '#5e3517', 'rx="8"');
  return s;
};

BG.restaurant = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, 1300, '#8e1f2a');
  for (let i = 0; i < 12; i++) s += rect(-200 + i * 130, -200, 50, 1300, '#a42a36', 'opacity=".7"');
  s += rect(-200, 1050, W + 400, 300, '#5a3420') + rect(-200, 1040, W + 400, 26, '#c9a227');
  for (let i = 0; i < 9; i++) s += rect(-160 + i * 150, 1090, 110, 220, '#6e4228', 'stroke="#3a2416" stroke-width="5"');
  // framed ship painting + mirror
  s += rect(110, 380, 300, 220, '#c9a227', 'stroke="#7a5a12" stroke-width="8"') + rect(130, 400, 260, 180, '#9fc6d8') + g(shipSvg(0, 0, .22, t), 'translate(260,540)');
  s += ell(800, 500, 130, 170, '#c9a227', 'stroke="#7a5a12" stroke-width="8"') + ell(800, 500, 108, 148, '#cfe0e8') + stroke('M740,420 L790,380 M730,480 L810,410', '#fff', 8, 'opacity=".6"');
  // chandelier
  s += stroke('M540,-200 L540,140', '#7a5a12', 6) + ell(540, 170, 180, 30, GOLD, `stroke="${GOLD_D}" stroke-width="6"`);
  for (const cx of [380, 460, 540, 620, 700]) s += rect(cx - 8, 110, 16, 50, '#fff8e0') + ell(cx, 100, 9, 16, '#ffb347') + circ(cx, 100, 40, '#ffd36b', 'opacity=".18"');
  s += rect(-200, 1340, W + 400, 700, '#6e4228') + rect(-200, 1340, W + 400, 14, '#3a2416');
  return s;
};

BG.office = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, 2400, '#6e4228');
  for (let i = 0; i < 10; i++) s += rect(-200 + i * 160, -200, 8, 2400, '#5a3420');
  s += rect(330, 260, 420, 520, '#16203a', 'stroke="#3a2416" stroke-width="20"') + moon(620, 400, 60) + stroke('M540,260 L540,780 M330,520 L750,520', '#3a2416', 14);
  for (let i = 0; i < 12; i++) { const R = rng(i + 3); s += circ(360 + R() * 360, 300 + R() * 460, 3, '#fff', 'opacity=".7"'); }
  s += rect(-200, 1360, W + 400, 700, '#4a2d1a');
  return s;
};

BG.jail = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, 2400, o.morning ? '#9a958a' : '#6e6a64');
  const R = rng(8);
  for (let r = 0; r < 18; r++) for (let c = 0; c < 6; c++) s += rect(-200 + c * 260 + (r % 2) * 130, -200 + r * 90, 250, 82, R() > .5 ? (o.morning ? '#a8a396' : '#77736c') : (o.morning ? '#a09b8e' : '#716d66'), 'stroke="#4a4740" stroke-width="5" rx="4"');
  s += rect(400, 360, 280, 220, o.morning ? '#fff2c4' : '#1a2240', 'stroke="#3a3a44" stroke-width="10"');
  for (let i = 1; i < 5; i++) s += rect(400 + i * 56 - 7, 360, 14, 220, '#3a3a44');
  if (o.morning) s += path('M400,580 L680,580 L860,1500 L160,1500Z', '#fff2c4', 'opacity=".22"');
  s += rect(-200, 1360, W + 400, 700, '#55524c');
  return s;
};

BG.police_station = (t, o = {}) => {
  let s = sky([[0, '#f3c98a'], [.5, '#fbe3b4'], [1, '#fdf1d8']]);
  s += sun(540, 560, 200, '#ffd36b');
  s += rect(-60, 380, 1200, 900, '#a8503a', 'stroke="#6e2e1e" stroke-width="8"');
  const R = rng(3); for (let r = 0; r < 18; r++) for (let c = 0; c < 14; c++) if (R() > .7) s += rect(-60 + c * 90 + (r % 2) * 45, 400 + r * 48, 80, 38, '#b8604a', 'opacity=".7"');
  s += rect(260, 430, 560, 120, '#2c4a8c', 'stroke="#f4ead2" stroke-width="8" rx="8"') + `<text x="540" y="518" text-anchor="middle" font-family="Anton" font-size="86" fill="#f4ead2" letter-spacing="6">POLICE</text>`;
  s += rect(420, 820, 240, 460, '#3a2416', 'stroke="#22160e" stroke-width="8"') + circ(625, 1060, 12, GOLD);
  for (const wx of [110, 830]) s += rect(wx, 640, 160, 220, '#2a2530', 'stroke="#6e2e1e" stroke-width="10"') + [1, 2, 3].map(i => rect(wx + i * 40 - 5, 640, 10, 220, '#55555f')).join('');
  s += rect(-200, 1280, W + 400, 800, '#c9a878') + rect(-200, 1270, W + 400, 22, '#8a7a6a');
  return s;
};

BG.bay_today = (t, o = {}) => {
  let s = sky([[0, '#4f9fe0'], [.6, '#bfe0f2'], [1, '#f2e6cc']]);
  s += sun(860, 300, 110, '#ffe08a') + cloud(230, 360, 1, '#ffffff') + cloud(860, 600, .7, '#ffffff');
  s += hills(1000, '#7d8ab0');
  // modern skyline, far left
  const R = rng(5); for (let i = 0; i < 9; i++) { const h = 140 + R() * 260; s += rect(-80 + i * 60, 1000 - h, 54, h, '#8a94b0', 'stroke="#6a7490" stroke-width="3"'); }
  s += seaBand(t, 990);
  s += bayBridge(540, 1250, 1.0);
  return s;
};

BG.auction = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, 2400, '#1e1a2a');
  s += path('M440,-200 L640,-200 L1000,1600 L80,1600Z', '#fff6d8', 'opacity=".08"');
  s += rect(-200, 1360, W + 400, 700, '#2a1a12') + rect(-200, 1350, W + 400, 20, '#5a3a22');
  return s;
};

// ---- Search bar: keep the term on one line (wrapper, engine untouched) ----
const _searchEN = OVERLAY.search;
OVERLAY.search = (o, t) => _searchEN(o, t).replace('<div class="search" style="', '<div class="search" style="white-space:nowrap;font-size:76px;padding:14px 40px 14px 28px;');

// =====================================================================
// CAST
// =====================================================================
const RICH = { outfit: 'suit', robe: '#4a3a46', hair: 'short', hairColor: '#3b2a1e', beard: 'norton', hat: 'tophat' };
const EMP = { outfit: 'uniform', hair: 'short', hairColor: '#4a3a2e', beard: 'norton', hat: 'emperor', props: ['saber'], saberRot: 160 };
const BROKE = { outfit: 'suit', robe: '#6a5a50', hair: 'short', hairColor: '#3b2a1e', beard: 'norton', hat: null };
const COP = { outfit: 'police', hair: 'short', hat: 'police', beard: 'mustache', hairColor: '#5a3a22', skin: '#e0b48a' };

window.STORY = {
  title: 'The Broke Emperor',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: EMP,
    rich: RICH,
    broke: BROKE,
    waiter: { outfit: 'suit', robe: '#26232c', hair: 'short', hairColor: '#1f1a1c', beard: 'mustache', apron: true, skin: '#c99a6a' },
    lady: { outfit: 'dress', hair: 'updo', hat: 'bonnet', robe: '#d9608a', pattern: 'none', belt: '#f4f1ea', collar: '#f4f1ea' },
    lady2: { outfit: 'dress', hair: 'bob', hairColor: '#8a5a2b', hat: 'bonnet', hatCol: '#c9e0f0', ribbon: '#3f6fb5', robe: '#3f8a5f', pattern: 'none', belt: '#f4f1ea', collar: '#f4f1ea' },
    gent: { outfit: 'suit', robe: '#5a4030', hair: 'short', hat: 'bowler', beard: 'mustache', skin: '#e0b48a' },
    gent2: { outfit: 'suit', robe: '#2f3a4a', hair: 'short', hairColor: '#8a8a8a', hat: 'tophat', beard: 'full', hairColor2: '#8a8a8a' },
    sailor: { outfit: 'tunic', robe: '#f4f1ea', belt: '#2c4a8c', pattern: 'stripes', hair: 'curly', hat: 'cap', capColor: '#2c4a8c', skin: '#b98a5e' },
    kid: { outfit: 'tunic', robe: '#a8703a', belt: '#5a3a22', hair: 'shaggy', hat: 'cap', capColor: '#6a5a44', pattern: 'none' },
    officer: { outfit: 'uniform', hair: 'short', hairColor: '#8a8a8a', hat: 'police', beard: 'mustache', epaulets: .6 },
    cop: COP,
    cop2: { ...COP, beard: null, skin: '#c99a6a' },
    cop3: { ...COP, beard: 'full', hairColor: '#8a5a2b' },
    chief: { ...COP, chief: true, beard: 'full', hairColor: '#8a8a8a', skin: '#e8c09a' },
    census: { outfit: 'suit', robe: '#3a4a3a', hair: 'bald', beard: 'mustache', hairColor: '#8a8a8a', hat: 'bowler', hatCol: '#2a2a2a' },
  },
  captions: { skip: ['The Broke Emperor'], red: ['you have to live one', 'so cooked', 'printed yourself', 'tell you why', 'lose everything', 'Emperor of the United States', 'they print it', 'fire Congress', 'city laughs', "you're crazy", 'never hurt anybody', 'says sorry', 'salutes you', 'writes it down', 'in on it', 'kingdom of nothing', 'few coins', 'Ten thousand', 'built it', 'thousands', 'Emperor Norton'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who+1.1',
    title: 'The Broke Emperor-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE BROKE EMPEROR', halo: true, bg: '#6e1a1a', char: { ...EMP, pose: 'hold', props: ['note'], expr: 'smug' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick', pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'tunic', hair: 'shaggy', hairColor: '#6b4423', robe: '#5b8fa8', expr: 'grimace', pattern: 'none' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE POOP MINER', char: { outfit: 'rags', hair: 'shaggy', expr: 'worried' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'curly', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'mustache', expr: 'dead' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Broke Emperor-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.05, pose: 'hold', props: ['note', 'saber'], expr: 'smug',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'shocked' }] }],
      overlays: [{ type: 'title', lines: ['THE BROKE', 'EMPEROR'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'You pay for dinner', bg: 'restaurant', music: 'mischief',
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [
        { id: 'waiter', x: 800, y: 1800, s: 1.35, expr: 'neutral', pose: 'hold', props: ['plate'], hands: [[-90, -125], [120, -200]], flip: true },
        { id: 'hero', x: 330, y: 1800, s: 1.4, expr: 'smug', pose: 'point', props: ['note', 'saber'], noteRot: -20 }],
      front: (t) => rect(-200, 1720, W + 400, 300, '#f4f1ea', 'stroke="#c9c1b0" stroke-width="8"') + rect(-200, 1720, W + 400, 30, '#e8e2d4'),
      sfx: [{ at: 'printed', name: 'pop' }],
    },
    { at: 'Your name is on it', bg: 'restaurant',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => rect(-200, -200, W + 400, 2400, '#000', 'opacity=".35"'),
      front: (t, lt) => { const k = Ease.back(clamp(lt / .35)); return note(540, 900, 2.6 * k + .01, -6 + Math.sin(t * 2) * 2) + (lt > .5 ? ell(640, 830, 230, 75, 'none', 'stroke="#FF2D4B" stroke-width="12" transform="rotate(-6 540 900)"') : ''); },
      sfx: [{ at: 'name', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'And the waiter takes it', bg: 'restaurant',
      cam: { s0: 1.2, s1: 1.26, oy: 1000 },
      actors: [
        { id: 'hero', x: 250, y: 1840, s: 1.4, expr: 'smug', pose: 'point', props: ['note'], noteRot: -20, keys: [{ at: 'takes', props: [] }] },
        { id: 'waiter', x: 760, y: 1840, s: 1.4, flip: true, expr: 'happy', pose: 'stand', keys: [{ at: 'takes', pose: 'point', props: ['note'] }, { at: 'takes', fx: 'nod', dur: .5 }] }],
      sfx: [{ at: 'takes', name: 'ding', gain: -6 }],
    },
    { at: 'But nobody will tell you why', bg: 'restaurant', cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [
        { id: 'lady', x: 200, y: 1780, s: 1.2, expr: 'happy', z: 1 },
        { id: 'gent', x: 880, y: 1780, s: 1.2, expr: 'happy', z: 1 },
        { id: 'hero', x: 540, y: 1820, s: 1.4, expr: 'worried', look: -1, z: 2, keys: [{ at: 'why', look: 1, dur: .2 }, { at: 'why', expr: 'scared' }] }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'San Francisco', bg: 'sf_street', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'rich', x: 540, y: 1760, s: 1.45, expr: 'happy', pose: 'hips' }],
      overlays: [{ type: 'location', title: 'SAN FRANCISCO', sub: '1852', y: 170 }],
    },
    { at: "You're rich", bg: 'sf_harbor', bgo: { ships: 1 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'rich', x: 300, y: 1780, s: 1.4, expr: 'smug', pose: 'hold', props: ['coin'],
        keys: [{ at: 'on one ship', pose: 'point', expr: 'happy' }] }],
      front: (t, lt, sh) => coinSvg(140, 1620, 1.3, t) + coinSvg(460, 1660, 1, t + 1) + (t > sh.R('rice') ? riceSack(800, 1800, 1.3) : ''),
      sfx: [{ at: 'rich', name: 'sparkle', gain: -6 }, { at: 'rice', name: 'thud', gain: -4 }],
    },
    { at: 'Then more ships show up', bg: 'sf_harbor',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt, sh) => BG.sf_harbor(t, { ships: 5, arrive: clamp(lt / 1.4) }),
      actors: [{ id: 'rich', x: 540, y: 1840, s: 1.3, expr: 'happy', keys: [{ at: 'ships', expr: 'shocked', dur: .1 }, { at: 'Full of rice', expr: 'scared' }] }],
      front: (t, lt, sh) => { const t0 = sh.R('Full of rice'); if (t < t0) return ''; let s = ''; for (let i = 0; i < 6; i++) { const q = clamp((t - t0 - i * .08) / .4); s += riceSack(120 + i * 170, lerp(-200, 1900 - (i % 2) * 40, Ease.bounce(q)), 1.1, (i % 2 ? 1 : -1) * 12); } return s; },
      sfx: [{ at: 'ships', name: 'whoosh_big', gain: -4 }, { at: 'Full of rice', name: 'thud' }, { at: 'Full of rice+0.25', name: 'thud', gain: -3 }],
    },
    { at: 'The price crashes', bg: 'sf_street',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt) => priceBoard(540, 820, 1.4, clamp((lt - .2) / .6)),
      actors: [{ id: 'rich', x: 540, y: 1820, s: 1.25, expr: 'shocked', pose: 'armsUp', lookY: -1,
        keys: [{ at: 'lose', outfit: 'suit', robe: '#6a5a50', hat: null, expr: 'sad', pose: 'stand' }, { at: 'lose', fx: 'squash', dur: .3 }] }],
      shakes: [{ at: 'crashes', amp: 14, dur: .3 }],
      sfx: [{ at: 'crashes$', name: 'boom', gain: -4 }, { at: 'everything', name: 'sad', gain: -4 }],
    },
    { at: 'So you write a letter', bg: 'office', music: 'mischief', trans: 'whip',
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [{ id: 'broke', x: 540, y: 1700, s: 1.35, expr: 'smug', pose: 'hold', props: ['quill'], quillRot: -20, keys: [{ at: 'newspaper', fx: 'nod', dur: .4 }] }],
      front: (t) => { const wig = Math.sin(t * 14) * 6; return rect(-200, 1440, W + 400, 600, '#7a4a22', 'stroke="#4a2d14" stroke-width="8"') + rect(-200, 1440, W + 400, 30, '#9a6a3a') + g(rect(-130, -170, 260, 340, '#f6efdc', 'stroke="#b8ad94" stroke-width="5"') + [0, 1, 2, 3, 4].map(i => stroke(`M-100,${-120 + i * 50} q20,-12 40,0 t40,0 t40,0 t40,0`, '#3a3a5a', 5)).join(''), `translate(540,1520) scale(1,.45)`) + g(quillSvg(), `translate(${610 + wig},1480) scale(1.4)`) + g(rect(-24, -60, 48, 60, '#f4f1ea') + ell(0, -76, 10, 20, '#ffb347') + circ(0, -76, 60, '#ffd36b', 'opacity=".2"'), 'translate(880,1470)'); },
      sfx: [{ at: 'write', name: 'typing', gain: -10 }],
    },
    { at: 'It says', bg: 'office',
      cam: { s0: 1.1, s1: 1.16, oy: 1300 },
      actors: [{ id: 'broke', x: 540, y: 1720, s: 1.35, expr: 'smug', pose: 'armsUp', keys: [{ at: 'Emperor', fx: 'hop', dur: .35, amp: 40 }] }],
      overlays: [{ type: 'poster', at: 'I am now', lines: [['I AM NOW', 'w'], ['EMPEROR', 'r']], y: 130 }],
      front: (t) => rect(-200, 1560, W + 400, 600, '#7a4a22', 'stroke="#4a2d14" stroke-width="8"'),
      sfx: [{ at: 'States$', name: 'fanfare', gain: -6 }],
    },
    { at: 'And they print it', bg: 'sf_street', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'lady', x: 180, y: 1780, s: 1.1, expr: 'shocked', z: 1 },
        { id: 'gent', x: 900, y: 1780, s: 1.1, expr: 'shocked', z: 1 },
        { id: 'kid', x: 540, y: 1840, s: 1.25, expr: 'happy', pose: 'hold', props: ['paper'], paperOpt: { head: 'EMPEROR!' }, talk: true, z: 2 }],
      front: (t, lt) => { const k = Ease.back(clamp((lt - .05) / .3)); return newspaper(540, 640, 1.35 * k + .01, -4, { head: 'EMPEROR!' }); },
      sfx: [{ at: 'print', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'The army gives you', bg: 'sf_street', trans: 'whip',
      cam: { s0: 1.15, s1: 1.22, oy: 1050 },
      actors: [{ id: 'broke', x: 540, y: 1840, s: 1.55, expr: 'worried', hat: null,
        keys: [{ at: 'blue uniform', outfit: 'uniform', epaulets: 0, props: [], expr: 'happy' }, { at: 'blue uniform', fx: 'squash', dur: .3 },
          { at: 'gold shoulders', epaulets: 1.25, dur: .3, ease: 'back' }, { at: 'gold shoulders', expr: 'smug' }] }],
      overlays: [{ type: 'flash', at: 'blue uniform', dur: .2, color: '#fff' }],
      sfx: [{ at: 'blue uniform', name: 'whoosh_big', gain: -4 }, { at: 'gold shoulders', name: 'sparkle' }],
    },
    { at: 'You add a tall hat', bg: 'sf_street',
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.4, expr: 'smug', pose: 'hips', hat: null, props: [],
        keys: [{ at: 'tall hat', hat: 'emperor', feather: false }, { at: 'tall hat', fx: 'hop', dur: .3, amp: 30 },
          { at: 'feather', feather: true }, { at: 'feather', fx: 'hop', dur: .3, amp: 30 },
          { at: 'sword', pose: 'swing', props: ['saber'], saberRot: 10 }, { at: 'sword', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'tall hat', name: 'pop' }, { at: 'feather', name: 'pop_hi' }, { at: 'sword', name: 'slash' }],
    },
    { at: 'You fire Congress', bg: 'sf_street',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.35, expr: 'angry', pose: 'point', keys: [{ at: 'fire', fx: 'shake', dur: .3, amp: 10 }] }],
      overlays: [{ type: 'poster', at: 'Congress', until: 'You order', lines: [['CONGRESS', 'w'], ["YOU'RE FIRED", 'r']], sizes: [110, 130], y: 140 }],
      sfx: [{ at: 'Congress$', name: 'gong', gain: -6 }],
    },
    { at: 'You order a giant bridge', bg: 'sf_harbor', bgo: { ships: 1 },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt) => bridgePlan(540, 1010, .55, clamp((lt - .3) / 1.2)),
      actors: [{ id: 'hero', x: 260, y: 1820, s: 1.3, expr: 'smug', pose: 'point', flip: false }],
      sfx: [{ at: 'bridge', name: 'sparkle', gain: -6 }],
    },
    { at: 'And the whole city laughs', bg: 'sf_street',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'gent2', x: 150, y: 1760, s: 1.1, expr: 'happy', z: 1, keys: [{ at: 'laughs', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'lady2', x: 930, y: 1760, s: 1.1, expr: 'happy', z: 1, keys: [{ at: 'laughs+0.1', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'sailor', x: 330, y: 1900, s: 1.2, expr: 'happy', z: 2, keys: [{ at: 'laughs+0.05', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'kid', x: 760, y: 1900, s: 1.1, expr: 'happy', z: 2, keys: [{ at: 'laughs+0.15', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'hero', x: 540, y: 1700, s: 1.0, expr: 'worried', z: 0 }],
      sfx: [{ at: 'laughs', name: 'pop_hi', gain: -6 }],
    },

    // ---------------- ARREST ----------------
    { at: 'One day, a policeman', bg: 'sf_street', music: 'dark', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 380, y: 1800, s: 1.35, expr: 'happy', keys: [{ at: 'grabs', expr: 'shocked' }, { at: 'grabs', fx: 'shake', dur: .3, amp: 10 }] },
        { id: 'cop', x: 1400, y: 1800, s: 1.4, flip: true, expr: 'angry', pose: 'point', keys: [{ at: 'policeman', x: 720, dur: .35, ease: 'out' }] }],
      sfx: [{ at: 'grabs', name: 'thud' }],
    },
    { at: 'He says', bg: 'sf_street', cam: { s0: 1.25, s1: 1.32, oy: 950 },
      actors: [{ id: 'cop', x: 560, y: 1880, s: 1.6, expr: 'angry', talk: true, keys: [{ at: 'crazy$', talk: false }] }],
      overlays: [{ type: 'bubble', at: "you're crazy", until: 'locks', text: "YOU'RE<br>CRAZY!", x: 300, y: 560 }],
    },
    { at: 'And he locks you up', bg: 'jail',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1740, s: 1.35, expr: 'sad', pose: 'stand' }],
      front: (t, lt) => bars(540 + (1 - Ease.out(clamp(lt / .3))) * 900, 1800, 900, 1500),
      sfx: [{ at: 'locks', name: 'slash', gain: -4 }, { at: 'up', name: 'boom', gain: -6 }],
    },
    { at: 'The next morning', bg: 'police_station', music: 'mischief', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'kid', x: 540, y: 1860, s: 1.2, expr: 'angry', pose: 'hold', props: ['paper'], paperOpt: { head: 'OUTRAGE!' }, talk: true, z: 2 },
        { id: 'gent', x: 190, y: 1780, s: 1.15, expr: 'angry', pose: 'fist', z: 1, keys: [{ at: 'furious', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'lady2', x: 890, y: 1780, s: 1.15, expr: 'angry', pose: 'fist', z: 1, keys: [{ at: 'furious', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'furious', name: 'boom', gain: -6 }],
    },
    { at: 'But not at you', bg: 'police_station',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'cop', x: 540, y: 1700, s: 1.0, expr: 'scared', z: 0 },
        { id: 'lady', x: 260, y: 1880, s: 1.3, expr: 'angry', pose: 'point', z: 2, talk: true, keys: [{ at: 'anybody$', talk: false }] },
        { id: 'gent2', x: 830, y: 1880, s: 1.3, flip: true, expr: 'angry', pose: 'fist', z: 2 }],
      overlays: [{ type: 'bubble', at: 'never hurt', until: 'So the police', text: 'HE NEVER HURT<br>ANYBODY!', x: 540, y: 640 }],
    },
    { at: 'So the police chief', bg: 'jail', bgo: { morning: true },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 330, y: 1780, s: 1.3, expr: 'sad', keys: [{ at: 'sorry', expr: 'happy' }] },
        { id: 'chief', x: 780, y: 1780, s: 1.35, flip: true, expr: 'worried', keys: [{ at: 'sorry', rot: -18, dur: .3 }, { at: 'sorry', expr: 'sad' }] }],
      front: (t, lt, sh) => bars(540 + Ease.inOut(clamp((t - sh.R('lets you out')) / .5)) * 900, 1800, 900, 1500),
      sfx: [{ at: 'lets you out', name: 'whoosh' }, { at: 'sorry', name: 'ding', gain: -6 }],
    },
    { at: 'Now every cop in town', bg: 'sf_street', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'cop2', x: 150, y: 1760, s: 1.05, expr: 'happy', z: 1, keys: [{ at: 'salutes', pose: 'salute' }] },
        { id: 'cop3', x: 930, y: 1760, s: 1.05, flip: true, expr: 'happy', z: 1, keys: [{ at: 'salutes+0.1', pose: 'salute' }] },
        { id: 'cop', x: 300, y: 1900, s: 1.2, expr: 'happy', z: 2, keys: [{ at: 'salutes+0.05', pose: 'salute' }] },
        { id: 'chief', x: 780, y: 1900, s: 1.2, flip: true, expr: 'happy', z: 2, keys: [{ at: 'salutes+0.15', pose: 'salute' }] },
        { id: 'hero', x: 540, y: 1700, s: 1.05, expr: 'smug', z: 0, keys: [{ at: 'salutes', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'salutes', name: 'fanfare', gain: -6 }],
    },
    { at: 'The census man', bg: 'office', music: 'mischief',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'census', x: 780, y: 1800, s: 1.35, flip: true, expr: 'neutral', pose: 'hold', props: ['book'], talk: true, keys: [{ at: 'job$', talk: false }] },
        { id: 'hero', x: 290, y: 1800, s: 1.35, expr: 'smug', keys: [{ at: 'You say', talk: true }, { at: 'Emperor$', talk: false }, { at: 'Emperor', fx: 'nod', dur: .4 }] }],
      overlays: [{ type: 'bubble', at: 'You say', until: 'He writes', text: 'EMPEROR.', x: 330, y: 760 }],
    },
    { at: 'He writes it down', bg: 'office',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => rect(-200, -200, W + 400, 2400, '#000', 'opacity=".3"'),
      front: (t, lt) => ledger(540, 980, 1.5, clamp((lt - .1) / .9)),
      sfx: [{ at: 'writes', name: 'typing', gain: -8 }, { at: 'down', name: 'ding', gain: -4 }],
    },
    { at: "So where's the catch", bg: 'sf_street',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.6, expr: 'worried', look: -1, keys: [{ at: 'catch', look: 1, dur: .25 }, { at: "There isn't", look: 0, expr: 'shocked' }] }],
      sfx: [{ at: "There isn't", name: 'pop' }],
    },
    { at: 'The whole city is in on it', bg: 'sf_street', bgo: { dusk: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'lady', x: 140, y: 1760, s: 1.0, expr: 'happy', pose: 'wave', z: 1 },
        { id: 'waiter', x: 940, y: 1760, s: 1.0, flip: true, expr: 'happy', pose: 'wave', z: 1 },
        { id: 'kid', x: 310, y: 1900, s: 1.1, expr: 'happy', pose: 'armsUp', z: 2 },
        { id: 'cop', x: 780, y: 1900, s: 1.15, flip: true, expr: 'happy', pose: 'salute', z: 2 },
        { id: 'hero', x: 540, y: 1720, s: 1.1, expr: 'happy', z: 0, keys: [{ at: 'in on it', fx: 'hop', dur: .35, amp: 40 }] }],
      particles: [{ kind: 'sparkles', n: 24, seed: 6 }],
      sfx: [{ at: 'in on it', name: 'sparkle' }],
    },
    { at: 'For twenty years', bg: 'sf_street', bgo: { dusk: true },
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 520, y: 1760, s: 1.35, expr: 'serene', pose: 'hips' }],
      front: (t) => dog(840, 1800, .9, t, true),
      overlays: [{ type: 'label', at: 'twenty', text: '20 YEARS', size: 120, y: 170 }],
      sfx: [{ at: 'nothing', name: 'little_bell', gain: -6 }],
    },

    // ---------------- DEATH ----------------
    { at: 'Then one rainy night', bg: 'sf_street', bgo: { night: true, rain: true }, music: 'dark', trans: 'fade',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.1, expr: 'worried', thin: .2,
        keys: [{ at: 'fall', rot: -84, x: 880, y: 1720, dur: .45, ease: 'bounce' }, { at: 'fall', expr: 'sleep' }] }],
      front: (t) => rain(t, 70, .45),
      sfx: [{ at: 'fall', name: 'thud' }],
    },
    { at: 'In your pockets', bg: 'sf_street', bgo: { night: true, rain: true },
      cam: { s0: 1.15, s1: 1.25, oy: 1500 },
      front: (t, lt, sh) => { const t1 = sh.R('fake money'); let s = hatOnGround(380, 1640, 1.2, t); for (const [x, i] of [[560, 0], [640, 1], [600, 2]]) s += t > sh.R('few coins') + i * .12 ? coinSvg(x, 1660 - i * 10, 1.2, t) : ''; if (t > t1) s += note(800, 1610, .8 * Ease.back(clamp((t - t1) / .3)) + .01, 14) + note(760, 1650, .8 * Ease.back(clamp((t - t1 - .1) / .3)) + .01, -8, { value: '1 DOLLAR' }); return s + rain(t, 50, .4); },
      sfx: [{ at: 'few coins', name: 'little_bell', gain: -8 }, { at: 'fake money', name: 'pop' }],
    },
    { at: 'Ten thousand people', bg: 'sf_street', bgo: { dusk: true, lamps: false }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t) => g(rect(-110, -60, 220, 60, '#2a2530', 'rx="10"') + rect(-120, -80, 240, 26, '#3a3440', 'rx="8"') + path('M-30,-80 Q-10,-130 20,-110 Q40,-150 60,-100Z', '#e05a7a'), 'translate(540,1300)'),
      front: (t) => PROPS.crowdBacks(t, { rows: 3, per: 6, y: 1450, s: .9, seed: 4 }),
      overlays: [{ type: 'label', at: 'Ten thousand', text: '10,000', size: 150, y: 170 }],
      sfx: [{ at: 'goodbye', name: 'sad', gain: -6 }],
    },

    // ---------------- TWIST ----------------
    { at: 'And that bridge', bg: 'sf_harbor', bgo: { ships: 1, plan: 1 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'gent2', x: 250, y: 1840, s: 1.15, expr: 'happy', keys: [{ at: 'laughed', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'lady2', x: 820, y: 1840, s: 1.15, flip: true, expr: 'happy', keys: [{ at: 'laughed+0.1', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'laughed', name: 'pop', gain: -8 }],
    },
    { at: 'They built it', bg: 'bay_today', trans: 'flash',
      cam: { s0: 1.05, s1: 1.0 },
      particles: [{ kind: 'sparkles', n: 18, seed: 3 }],
      sfx: [{ at: 'built$', name: 'reveal_hit', gain: -3 }],
    },
    { at: 'And your fake money', bg: 'auction',
      cam: { s0: 1.0, s1: 1.08 },
      front: (t, lt, sh) => { const tag = sh.R('thousands'); let s = rect(240, 620, 600, 440, '#cfe6f2', 'opacity=".25" stroke="#e8f4fa" stroke-width="10"') + note(540, 840, 1.5, -4, { value: '10 DOLLARS' }) + rect(340, 1060, 400, 300, '#3a2a20', 'stroke="#22160e" stroke-width="6"'); if (t > tag) { const k = Ease.back(clamp((t - tag) / .3)); s += g(rect(-150, -60, 300, 120, '#FFD21F', 'rx="16" stroke="#2a1a10" stroke-width="8"') + `<text x="0" y="28" text-anchor="middle" font-family="Anton" font-size="84" fill="#2a1a10">$$$$</text>`, `translate(760,640) rotate(10) scale(${k})`); } return s; },
      sfx: [{ at: 'Today', name: 'ding', gain: -6 }, { at: 'thousands$', name: 'fanfare', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'sf_street', bgo: { dusk: true },
      cam: { s0: 1.0, s1: 1.2, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1720, s: .9, expr: 'serene', pose: 'salute' }],
      front: (t) => dog(780, 1760, .6, t, true),
    },
    { at: 'Just look up', bg: 'bay_today',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.35, expr: 'smug', pose: 'hold', props: ['note'],
        keys: [{ at: 'Norton$+0.35', fx: 'hop', dur: .35, amp: 40 }, { at: 'Norton$+0.35', expr: 'happy' }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'EMPEROR NORTON', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Norton$+0.35', name: 'boom', gain: -6 }],
    },
  ],
};
