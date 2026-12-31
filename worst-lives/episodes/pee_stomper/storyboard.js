// THE PEE STOMPER — storyboard.
// A boy enslaved in a Roman fullonica (laundry) in Pompeii, treading clothes in urine vats, 79 AD.
// All Roman art (backgrounds, vats, pots, laurel wreath) is defined here, per WORKFLOW Step 3b.

// ======================= EPISODE ART =======================
const STONE = '#ddd0b4', STONE_D = '#9a8c72', PEE = '#e9c42c', PEE_D = '#c99c16', POMP_RED = '#a8322a', TERRA = '#c2603a';

function vesuvius(x, y, s = 1, o = {}) {
  const col = o.col || '#7d6a8f', dark = shade(col, -.3);
  let v = '';
  if (o.erupt) { // Plinian ash column with an umbrella top
    const k = o.k ?? 1, wob = Math.sin((o.t || 0) * 1.3) * 12;
    v += path(`M-90,-360 Q-150,${-700 * k} ${-60 + wob},${-1050 * k} L${60 + wob},${-1050 * k} Q150,${-700 * k} 90,-360Z`, '#7a6e70', `stroke="#3a3034" stroke-width="6"`);
    const R = rng(4);
    for (let i = 0; i < 14; i++) { const a = R() * Math.PI, rr = 140 + R() * 120; v += circ(Math.cos(a) * (260 + R() * 200) * (R() > .5 ? 1 : -1) * k + wob, -1050 * k - Math.sin(a) * 120 * k, rr * k, i % 3 ? '#7a6e70' : '#93878a'); }
    v += ell(0, -370, 170, 70, '#ff7a2a', 'opacity=".85"') + ell(0, -380, 90, 40, '#ffd06b');
    for (let i = 0; i < 5; i++) { const q = ((o.t || 0) * .9 + i / 5) % 1; v += circ(-120 + i * 60, -380 - q * 380, 16 * (1 - q), '#ff9a3a', `opacity="${1 - q}"`); }
  }
  v += path('M-680,0 Q-440,-170 -210,-330 Q-160,-372 -96,-362 L-44,-330 L12,-378 Q86,-404 156,-350 Q420,-160 680,0Z', col, `stroke="${dark}" stroke-width="6"`);
  v += path('M-680,0 Q-440,-170 -210,-330 Q-160,-372 -96,-362 L-150,-300 Q-380,-130 -460,0Z', '#fff', 'opacity=".1"');
  if (!o.erupt) v += path('M-680,0 Q-470,-150 -360,-210 Q0,-150 360,-210 Q470,-150 680,0Z', o.green || '#6f9a5a', 'opacity=".75"');
  if (o.smoke) for (let i = 0; i < 3; i++) v += stroke(`M${-20 + i * 30},-380 q-30,-60 0,-120 q30,-60 0,-120`, '#ffffff', 10, `opacity="${.35 - i * .08}"`);
  return g(v, `translate(${x},${y}) scale(${s})`);
}

function romanHouse(x, y, s = 1, o = {}) {
  const h = o.h || 260, wall = o.wall || '#f0d9a8', band = o.band || POMP_RED;
  let r = path(`M-175,${-h} L0,${-h - 80} L175,${-h}Z`, TERRA, `stroke="#7e3a1e" stroke-width="6"`);
  for (let i = -5; i <= 5; i++) r += stroke(`M${i * 30},${-h - 4} L${i * 4},${-h - 72}`, '#8e4426', 4, 'opacity=".55"');
  r += rect(-150, -h, 300, h, wall, `stroke="${shade(wall, -.3)}" stroke-width="6"`);
  r += rect(-150, -80, 300, 80, band, `stroke="${shade(band, -.3)}" stroke-width="6"`);
  r += path('M-45,0 L-45,-150 Q0,-195 45,-150 L45,0Z', '#5a3420', 'stroke="#3a2416" stroke-width="6"');
  r += rect(72, -215, 48, 44, '#3a2416') + rect(-120, -215, 48, 44, '#3a2416');
  if (o.text) r += `<text x="0" y="${-h + 52}" text-anchor="middle" font-family="Anton" font-size="38" fill="${POMP_RED}" letter-spacing="3">${o.text}</text>`;
  return g(r, `translate(${x},${y}) scale(${s})`);
}

function column(x, y, h, s = 1, broken = 0) {
  let c = rect(-28, -h, 56, h, '#f3ead8', `stroke="#b8a682" stroke-width="5"`);
  c += rect(-28, -h * .36, 56, h * .36, POMP_RED, 'stroke="#7a221c" stroke-width="5"');
  for (const fx of [-12, 0, 12]) c += stroke(`M${fx},${-h + 10} L${fx},${-h * .36}`, '#c9b48a', 3, 'opacity=".7"');
  if (!broken) c += rect(-44, -h - 26, 88, 28, '#ece0c4', `stroke="#b8a682" stroke-width="5" rx="4"`);
  else c += path(`M-28,${-h} L-10,${-h - 22} L6,${-h - 6} L28,${-h - 30} L28,${-h + 2} L-28,${-h + 2}Z`, '#f3ead8');
  c += rect(-40, -16, 80, 16, '#ece0c4', `stroke="#b8a682" stroke-width="5"`);
  return g(c, `translate(${x},${y}) scale(${s})`);
}

function tunicHanging(x, y, col, t, i) {
  const sw = Math.sin(t * 1.7 + i) * 4;
  return g(path('M-46,0 L46,0 L70,30 L52,48 L42,36 L40,120 L-40,120 L-42,36 L-52,48 L-70,30Z', col, `stroke="${shade(col, -.3)}" stroke-width="5"`) + rect(-10, -8, 20, 16, '#8a6a3a'), `translate(${x},${y}) rotate(${sw})`);
}

function ruinWall(x, y, w, h, o = {}) {
  const col = o.col || '#dcc7a0';
  let r = path(`M0,0 L0,${-h} L${w * .18},${-h + 26} L${w * .32},${-h - 10} L${w * .5},${-h + 44} L${w * .7},${-h + 8} L${w * .86},${-h + 50} L${w},${-h + 30} L${w},0Z`, col, `stroke="${shade(col, -.3)}" stroke-width="6"`);
  r += rect(0, -h * .32, w, h * .32, '#b9705e', 'opacity=".55"');
  for (let i = 0; i < 4; i++) r += stroke(`M${w * (.15 + i * .22)},${-h * .5} l${12},${30}`, shade(col, -.25), 4, 'opacity=".6"');
  return g(r, `translate(${x},${y})`);
}

function cobbles(y0, y1, col = '#bdb09a') {
  const R = rng(21); let s = rect(-200, y0, W + 400, y1 - y0, '#a89c86');
  for (let r = 0; r < 9; r++) {
    const yy = y0 + 30 + r * (y1 - y0) / 8, sz = 40 + r * 14;
    for (let x = -100 + (r % 2) * sz * .6; x < W + 100; x += sz * 1.25) s += ell(x + (R() - .5) * 10, yy, sz * .55, sz * .28, R() > .5 ? col : shade(col, -.08), `stroke="#8a7e68" stroke-width="4"`);
  }
  return s;
}

function stink(x, y, t, n = 3, col = '#7fc24a', h = 260) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const q = ((t * .6 + i / n) % 1), xx = x + (i - (n - 1) / 2) * 70, yy = y - q * 120;
    s += stroke(`M${xx},${yy} q-28,${-h * .25} 0,${-h * .5} q28,${-h * .25} 0,${-h * .5}`, col, 12, `opacity="${(Math.sin(q * Math.PI) * .85).toFixed(2)}"`);
  }
  return s;
}

function fallingRocks(t, t0, n = 26, seed = 5, area = { x0: -100, x1: 1180 }) {
  if (t < t0) return '';
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const x0 = area.x0 + R() * (area.x1 - area.x0), sp = .7 + R() * .7, ph = R() * 2400, sz = .6 + R() * .9;
    const y = ((t - t0) * 1100 * sp + ph) % 2300 - 300, x = x0 - (y + 300) * .18;
    s += stroke(`M${x + 6},${y - 70} L${x},${y}`, '#ffffff', 6 * sz, 'opacity=".25"');
    s += g(path('M-18,-10 Q-6,-22 10,-16 Q22,-6 16,10 Q4,22 -12,16 Q-24,4 -18,-10Z', i % 3 ? '#a49a8c' : '#c9bfae', 'stroke="#5a524c" stroke-width="4"'), `translate(${x},${y}) scale(${sz * 1.3}) rotate(${(t * 200 * sp + i * 40) % 360})`);
  }
  return s;
}

function ashFigure(x, y, s = 1) { // a quiet grey shape in the ash (plaster-cast style), never graphic
  const c = '#a39d94', d = '#6f6a63';
  return g(path('M-260,0 Q-280,-70 -200,-90 Q-80,-120 40,-96 Q140,-80 170,-30 Q180,0 150,6Z', c, `stroke="${d}" stroke-width="6"`) + circ(-250, -96, 62, c, `stroke="${d}" stroke-width="6"`) + stroke('M-60,-96 Q20,-170 120,-150', c, 46) + stroke('M-60,-96 Q20,-170 120,-150', d, 4, 'opacity=".5"'), `translate(${x},${y}) scale(${s})`);
}

Object.assign(PROPS, {
  vatBack(x, y, s = 1, t = 0, o = {}) {
    const liq = o.liq || PEE;
    let v = path('M-230,0 L-212,190 Q0,236 212,190 L230,0Z', STONE, `stroke="${STONE_D}" stroke-width="7"`);
    v += ell(0, 0, 230, 58, '#ece2cc', `stroke="${STONE_D}" stroke-width="7"`);
    if (o.empty) return g(v + ell(0, 6, 204, 46, '#8d8170') + ell(0, 0, 204, 40, '#6f6455'), `translate(${x},${y}) scale(${s})`);
    v += ell(0, 6, 204, 46, liq) + ell(0, -6, 190, 34, shade(liq, -.12), 'opacity=".5"');
    const rings = o.shake ? 3 : 1, sp = o.shake ? 1.8 : .5;
    for (let i = 0; i < rings; i++) { const q = (t * sp + i / rings) % 1; v += ell(0, 8, 30 + 170 * q, 8 + 36 * q, 'none', `stroke="#fff6b8" stroke-width="5" opacity="${(1 - q) * .8}"`); }
    if (o.shake) for (let i = 0; i < 6; i++) { const q = (t * 2.3 + i / 6) % 1; v += circ(-150 + i * 60, 0 - Math.sin(q * Math.PI) * 50, 9, liq, `stroke="${PEE_D}" stroke-width="3"`); }
    return g(v, `translate(${x},${y}) scale(${s})`);
  },
  vatFront(x, y, s = 1, t = 0, o = {}) {
    let v = '';
    if (!o.empty) v += path('M-204,6 A204,46 0 0 0 204,6Z', o.liq || PEE, 'opacity=".82"');
    v += path('M-230,0 A230,58 0 0 0 230,0 L212,190 Q0,236 -212,190Z', STONE, `stroke="${STONE_D}" stroke-width="7"`);
    v += stroke('M-226,2 A226,56 0 0 0 226,2', '#efe6d2', 14) + stroke('M-180,120 Q0,150 180,120', STONE_D, 5, 'opacity=".45"');
    if (o.crack) v += stroke('M-60,60 L-40,110 L-70,150 L-50,200', STONE_D, 5);
    return g(v, `translate(${x},${y}) scale(${s})`);
  },
  splash(x, y, t, t0, s = 1, col = PEE) {
    const q = clamp((t - t0) / .55); if (q <= 0 || q >= 1) return '';
    let o = '';
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (.1 + i * .1); o += circ(x + Math.cos(a) * 220 * q * s, y + Math.sin(a) * 180 * q * s + 260 * q * q * s, (14 - i % 3 * 3) * s, col, `stroke="${PEE_D}" stroke-width="3" opacity="${1 - q * .6}"`); }
    return o;
  },
  peePot(x, y, s = 1, o = {}) {
    let p = path('M-92,-200 Q-160,-120 -124,-26 Q-104,0 0,0 Q104,0 124,-26 Q160,-120 92,-200Z', TERRA, `stroke="#7e3a1e" stroke-width="7"`);
    p += stroke('M-130,-110 Q0,-90 130,-110', '#8e4426', 6, 'opacity=".6"') + stroke('M-120,-60 Q0,-42 120,-60', '#8e4426', 5, 'opacity=".5"');
    p += path('M-92,-200 Q-150,-120 -118,-30 Q-90,-80 -80,-190Z', '#fff', 'opacity=".12"');
    p += ell(0, -202, 100, 26, '#a84c2c', `stroke="#7e3a1e" stroke-width="7"`);
    if (o.full !== false) p += ell(0, -198, 80, 16, PEE);
    return g(p, `translate(${x},${y}) scale(${s}) rotate(${o.rot || 0})`);
  },
  coin(x, y, s = 1, t = 0) { const sq = Math.abs(Math.cos(t * 4)); return g(ell(0, 0, 24 * (.3 + .7 * sq), 24, '#f2c230', 'stroke="#b88a12" stroke-width="5"') + ell(0, 0, 12 * (.3 + .7 * sq), 12, 'none', 'stroke="#b88a12" stroke-width="3"'), `translate(${x},${y}) scale(${s})`); },
  coinPile(x, y, n, s = 1) {
    let c = ''; const R = rng(17);
    for (let i = 0; i < n; i++) { const row = Math.floor(Math.sqrt(i * 2)); const xx = (R() - .5) * (160 - row * 18), yy = -row * 16 - R() * 6; c += ell(xx, yy, 26, 10, '#f2c230', 'stroke="#b88a12" stroke-width="4"'); }
    return g(c, `translate(${x},${y}) scale(${s})`);
  },
  moneyBox(x, y, s = 1, o = {}) {
    let b = rect(-100, -120, 200, 120, '#8a5a2b', 'stroke="#4e2f14" stroke-width="7" rx="6"');
    b += rect(-60, -120, 20, 120, '#4a4a52') + rect(40, -120, 20, 120, '#4a4a52');
    if (o.open) b += PROPS.coinPile(0, -122, 18, .8);
    b += path('M-104,-120 Q0,-190 104,-120Z', '#9c6a36', 'stroke="#4e2f14" stroke-width="7"') + rect(-14, -96, 28, 34, '#c9a227', 'stroke="#7a5a12" stroke-width="4" rx="4"');
    return g(b, `translate(${x},${y}) scale(${s}) rotate(${o.rot || 0})`);
  },
});

// ---- Backgrounds ----
BG.rome_street = (t, o = {}) => {
  const px = o.px || 0;
  let s = o.dark ? sky([[0, '#1c1418'], [.5, '#3a2a2c'], [1, '#6a4a3a']]) : sky([[0, '#7fb6e0'], [.55, '#cfe6ef'], [1, '#f6e7c8']]);
  if (!o.dark) s += sun(830 + px * .1, 330, 140, '#f7c64a') + cloud(260 + px * .15, 340, 1, '#ffffff') + cloud(880 + px * .15, 560, .7, '#ffffff');
  s += vesuvius(540 + px * .2, 1010, 1.05, { erupt: o.erupt, smoke: o.smoke, t, col: o.dark ? '#3a3036' : '#7d6a8f' });
  s += romanHouse(360 + px * .45, 1080, .62, { wall: '#ead2a2' }) + romanHouse(740 + px * .45, 1080, .62, { wall: '#e2b779', band: '#6a3a2a' });
  s += romanHouse(110 + px * .6, 1190, 1.0, { wall: '#f0d9a8' }) + romanHouse(980 + px * .6, 1190, 1.0, { wall: '#e9c27e', band: '#5d6b3a' });
  s += rect(-200, 1190, W + 400, 36, '#c9b48a', 'stroke="#9a855c" stroke-width="5"');
  s += cobbles(1226, 2000);
  if (o.stones !== false) for (const xx of [330, 540, 750]) s += ell(xx + px * .7, 1560, 70, 34, '#cfc4ae', 'stroke="#8a7e68" stroke-width="6"');
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#1a1016', 'opacity=".35"');
  return s;
};

BG.fullonica = (t, o = {}) => {
  const dark = o.dark || o.erupt, ash = o.ash;
  let s = dark ? sky([[0, '#140e12'], [1, '#5a3a2e']]) : sky([[0, '#7fb6e0'], [1, '#f3e3c2']]);
  s += vesuvius(560, 1020, .9, { erupt: o.erupt, t, col: dark ? '#3a3036' : '#7d6a8f' });
  s += rect(-200, 960, W + 400, 140, dark ? '#4a3a34' : '#d9b98a');
  // upper wall with Pompeian frieze
  s += rect(-200, -200, W + 400, 560, POMP_RED) + rect(-200, 250, W + 400, 54, '#2b2226') + rect(-200, 262, W + 400, 8, '#e8c26a') + rect(-200, 290, W + 400, 6, '#e8c26a');
  for (let i = 0; i < 6; i++) s += rect(-60 + i * 230, 40, 170, 170, 'none', 'stroke="#e8c26a" stroke-width="6" opacity=".7"');
  // clothes lines
  for (const [yy, cols] of [[440, ['#e2d8c4', '#5b8fa8', '#c9a227', '#e2d8c4', '#a8322a', '#efe9dc']], [560, ['#7e57c2', '#efe9dc', '#3f8a5f', '#e2d8c4', '#5b8fa8']]]) {
    s += stroke(`M-100,${yy} Q540,${yy + 60} 1180,${yy}`, '#5a3a22', 5);
    cols.forEach((c, i) => { const xx = 40 + i * (1000 / (cols.length - .5)) + (yy > 500 ? 90 : 0); const sag = yy + 60 * (1 - Math.pow((xx - 540) / 640, 2)) - 6; s += tunicHanging(xx, sag, c, t, i + yy); });
  }
  // colonnade + low wall
  s += rect(-200, 940, W + 400, 140, POMP_RED, 'stroke="#7a221c" stroke-width="6"') + rect(-200, 940, W + 400, 22, '#ece0c4');
  for (const xx of [20, 380, 700, 1060]) s += column(xx, 1080, 760, 1);
  // floor
  s += rect(-200, 1080, W + 400, 1000, '#c98a5a') + rect(-200, 1080, W + 400, 16, '#8e5a34');
  for (let i = 0; i < 9; i++) s += stroke(`M${-200 + i * 190},1096 L${-700 + i * 320},1920`, '#a86e44', 5, 'opacity=".6"');
  for (let j = 0; j < 6; j++) { const yy = 1096 + Math.pow(j / 6, 1.6) * 830; s += stroke(`M-200,${yy} L1280,${yy}`, '#a86e44', 5, 'opacity=".6"'); }
  if (dark) s += rect(-200, -200, W + 400, H + 400, '#1a0f0c', 'opacity=".35"') + rect(-200, -200, W + 400, H + 400, '#ff6a2a', `opacity="${.06 + .04 * Math.sin(t * 7)}"`);
  if (ash) s += rect(-200, -200, W + 400, H + 400, '#8f8a84', 'opacity=".72"') + particles(t, 'dust', 60, 4);
  return s;
};

BG.eruption = (t, o = {}) => {
  let s = sky([[0, '#120a0e'], [.6, '#3d1f1a'], [1, '#a2441f']]);
  s += vesuvius(540, 1300, 1.0, { erupt: true, t, k: o.k ?? .8, col: '#2e2428' });
  s += romanHouse(130, 1640, 1.1, { wall: '#5a4038', band: '#2e1a16' }) + romanHouse(560, 1660, 1.0, { wall: '#4e3832', band: '#2e1a16' }) + romanHouse(960, 1640, 1.1, { wall: '#5a4038', band: '#2e1a16' });
  s += rect(-200, 1640, W + 400, 600, '#2a1c18');
  return s;
};

BG.ruins = (t, o = {}) => {
  const px = o.px || 0;
  let s = o.old ? sky([[0, '#d9c08a'], [1, '#f3e4c0']]) : sky([[0, '#4f9fe0'], [1, '#d8ecf2']]);
  s += sun(840, 320, 130, o.old ? '#f3d48a' : '#ffd25a') + cloud(240 + px * .15, 380, 1, '#ffffff');
  s += vesuvius(560 + px * .2, 1010, 1.05, { col: '#7a7a96', green: '#6fa058' });
  s += ruinWall(-80 + px * .5, 1080, 300, 200) + ruinWall(300 + px * .5, 1070, 220, 150, { col: '#e3d2ae' }) + ruinWall(620 + px * .5, 1080, 260, 210) + ruinWall(900 + px * .5, 1075, 260, 160, { col: '#e3d2ae' });
  s += column(280 + px * .5, 1090, 300, .8, 1) + column(860 + px * .5, 1090, 380, .8, 0);
  s += rect(-200, 1080, W + 400, 1000, o.old ? '#9a8a74' : '#d8c8a8') + rect(-200, 1080, W + 400, 14, '#b39f7a');
  const R = rng(9); for (let i = 0; i < 40; i++) s += ell(R() * W, 1120 + R() * 800, 6 + R() * 10, 4 + R() * 5, '#b8a888', 'opacity=".7"');
  if (o.old) { // ash still covering everything
    s += path('M-200,1300 Q100,1120 360,1260 Q600,1100 860,1240 Q1040,1150 1280,1260 L1280,2000 L-200,2000Z', '#8d8478', 'stroke="#6e6559" stroke-width="7"');
    s += rect(-200, -200, W + 400, H + 400, '#c8a46a', 'opacity=".16"');
  }
  return s;
};

// ---- Search bar: keep the long search term on one line (wrapper, engine untouched) ----
const _searchOv = OVERLAY.search;
OVERLAY.search = (o, t) => _searchOv(o, t).replace('<div class="search" style="', '<div class="search" style="white-space:nowrap;font-size:70px;padding:14px 40px 14px 28px;');

// ---- Laurel wreath hat (emperor) ----
const _hatPS = hat;
hat = (o, r) => {
  if (o.hat !== 'laurel') return _hatPS(o, r);
  let s = stroke(`M${-r * .98},${-r * .05} Q0,${-r * 1.28} ${r * .98},${-r * .05}`, '#3f6e2e', 8);
  for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
    const a = (-90 + side * (18 + i * 12)) * Math.PI / 180, rr = r * .98;
    const lx = Math.cos(a) * rr, ly = Math.sin(a) * rr * .72 - r * .12;
    s += ell(0, 0, 22, 10, '#5b9a3e', `stroke="#3f6e2e" stroke-width="3" transform="translate(${lx},${ly}) rotate(${a * 180 / Math.PI + 90 + side * 30})"`);
  }
  return s;
};

// ---- Cast ----
const HERO = { outfit: 'tunic', hair: 'shaggy', hairColor: '#6b4423', robe: '#5b8fa8', belt: '#8a6a3a', pattern: 'none' };
const BOSS = { outfit: 'toga', hair: 'bald', beard: 'full', hairColor: '#4a3a2e', robe: '#efe3c8', robe2: '#b8302b', belt: '#c9a227', skin: '#d39c6c' };
const EMPEROR = { outfit: 'toga', hair: 'short', hairColor: '#8a8a8a', hat: 'laurel', robe: '#f1ece1', robe2: '#6a2c8a', belt: '#c9a227' };
const vatPair = (x, y, s, o = {}) => ({ back: (t) => PROPS.vatBack(x, y, s, t, o), front: (t) => PROPS.vatFront(x, y, s, t, o) });

window.STORY = {
  title: 'The Pee Stomper',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    boss: BOSS,
    emperor: EMPEROR,
    w1: { outfit: 'tunic', hair: 'curly', robe: '#9b8466', belt: '#6b5a44', skin: '#b98a5e', pattern: 'none' },
    w2: { outfit: 'tunic', hair: 'short', robe: '#7a5c3e', belt: '#3e2c1c', pattern: 'none' },
    rich: { outfit: 'toga', hair: 'curly', hairColor: '#2a1d17', robe: '#f6f1e4', robe2: '#3f6fb5', belt: '#c9a227' },
    woman: { outfit: 'dress', hair: 'updo', robe: '#3f8a5f', pattern: 'none', belt: '#e8c26a', collar: '#e8c26a' },
    man: { outfit: 'tunic', hair: 'short', robe: '#b8402a', belt: '#5a3420', pattern: 'none' },
    digger1: { outfit: 'tunic', hair: 'short', hat: 'cap', capColor: '#6a5a44', robe: '#efe9dc', belt: '#5a4a3a', beard: 'full', hairColor: '#3b2a1e', pattern: 'none' },
    digger2: { outfit: 'tunic', hair: 'short', hat: 'cap', capColor: '#3d5a80', robe: '#e2d8c4', belt: '#5a4a3a', pattern: 'none', skin: '#c99a6a' },
  },
  captions: { skip: ['The Pee Stomper'], red: ['you have to live one', 'so cooked', 'tub of pee', 'pee is shaking', 'togas in pee', 'tax on pee', "money doesn't stink", 'buy yourself', 'starts shaking', 'explodes', 'raining rocks', 'money box', 'goes quiet', 'thousand coins', 'Pompeii', 'still there today', 'your name', 'Fullonica of Stephanus'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Pee Stomper-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE PEE STOMPER', halo: true, bg: '#6e1a1a', char: { ...HERO, pose: 'armsUp', expr: 'disgust' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout'], pattern: 'none', expr: 'scared', thin: .3 } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick', pattern: 'none' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'curly', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
      { label: 'THE CHIMNEY KID', char: { outfit: 'rags', hair: 'curly', expr: 'scared', skin: '#b98a5e' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Pee Stomper-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1640,
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => PROPS.vatBack(540, 1060, 1.25, t, {}) + stink(540, 820, t, 3),
      actors: [{ id: 'hero', x: 540, y: 1160, s: 1.05, pose: 'armsUp', expr: 'disgust',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      front: (t) => PROPS.vatFront(540, 1060, 1.25, t, {}),
      overlays: [{ type: 'title', lines: ['THE PEE', 'STOMPER'], y: 1250, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're standing in a tub", bg: 'fullonica', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08 }, camKeys: [{ at: 'Up to your knees', s: 1.35, y: -330, dur: .5 }],
      ...vatPair(540, 1560, 1.6),
      actors: [{ id: 'hero', x: 540, y: 1720, s: 1.45, expr: 'disgust', pose: 'hips', keys: [{ at: 'knees', expr: 'grimace' }] }],
      particles: [{ kind: 'flies', n: 5, cx: 540, cy: 1000, spread: 700, seed: 3 }],
      sfx: [{ at: 'pee', name: 'squish', gain: -6 }],
    },
    { at: 'And you stomp it all day', bg: 'fullonica',
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      back: (t) => PROPS.vatBack(200, 1500, .9, t) + PROPS.vatBack(880, 1500, .9, t) + PROPS.vatBack(540, 1640, 1.15, t),
      actors: [
        { id: 'w1', x: 200, y: 1600, s: .85, expr: 'sad', pose: 'hips', keys: [.1, .5, .9, 1.3, 1.7].map(a => ({ at: a, fx: 'hop', dur: .3, amp: 30 })) },
        { id: 'w2', x: 880, y: 1600, s: .85, expr: 'grimace', pose: 'hips', keys: [.3, .7, 1.1, 1.5, 1.9].map(a => ({ at: a, fx: 'hop', dur: .3, amp: 30 })) },
        { id: 'hero', x: 540, y: 1760, s: 1.1, expr: 'disgust', pose: 'armsUp', z: 5, keys: [0, .4, .8, 1.2, 1.6, 2.0].map(a => ({ at: a, fx: 'hop', dur: .3, amp: 40 })) }],
      front: (t) => PROPS.vatFront(200, 1500, .9, t) + PROPS.vatFront(880, 1500, .9, t) + PROPS.vatFront(540, 1640, 1.15, t),
      overlays: [{ type: 'label', at: 'all day', text: 'ALL DAY', size: 120, y: 150 }],
      sfx: [{ at: 'stomp', name: 'squish', gain: -8 }, { at: 'day long', name: 'squish', gain: -10 }],
    },
    { at: 'But today, the pee is shaking', bg: 'fullonica',
      cam: { s0: 1.25, s1: 1.35, oy: 1250 },
      ...vatPair(540, 1560, 1.6, { shake: true }),
      actors: [{ id: 'hero', x: 540, y: 1720, s: 1.45, expr: 'worried', lookY: 1, keys: [{ at: 'shaking', expr: 'shocked', lookY: 0 }, { at: 'shaking', fx: 'shake', dur: .6, amp: 10 }] }],
      shakes: [{ at: 'shaking', amp: 14, dur: .8 }],
      sfx: [{ at: 'shaking', name: 'boom', gain: -8 }, { at: 'shaking$', name: 'uhoh', gain: -8 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Italy', bg: 'rome_street', bgo: { smoke: true }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'woman', x: 230, y: 1720, s: 1.05, expr: 'happy' },
        { id: 'rich', x: 820, y: 1740, s: 1.1, expr: 'smug', pose: 'hips' }],
      overlays: [{ type: 'location', title: 'ITALY', sub: '79 AD', y: 170 }],
    },
    { at: "You're a slave in a Roman laundry", bg: 'fullonica',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => PROPS.vatBack(400, 1560, 1.15, t),
      actors: [
        { id: 'hero', x: 400, y: 1680, s: 1.1, expr: 'sad', z: 1 },
        { id: 'boss', x: 850, y: 1800, s: 1.35, expr: 'smug', pose: 'point', flip: true, z: 2, keys: [{ at: 'laundry', fx: 'nod', dur: .5 }] }],
      front: (t) => PROPS.vatFront(400, 1560, 1.15, t),
      sfx: [{ at: 'slave', name: 'thud', gain: -8 }],
    },
    { at: "And Romans don't use soap", bg: 'rome_street',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'rich', x: 300, y: 1760, s: 1.3, expr: 'neutral', keys: [{ at: 'soap', expr: 'smug' }] },
        { id: 'man', x: 790, y: 1760, s: 1.3, expr: 'neutral', pose: 'hips', keys: [{ at: 'soap', fx: 'nod', dur: .4 }] }],
      overlays: [{ type: 'poster', at: 'soap', lines: [['SOAP?', 'w'], ['NOPE', 'r']], y: 140 }],
    },
    { at: 'So they wash their togas in pee', bg: 'fullonica',
      cam: { s0: 1.05, s1: 1.12 },
      ...vatPair(540, 1640, 1.3),
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.2, expr: 'grimace', pose: 'hold', hands: [[-150, -230], [150, -230]] }],
      front: (t, lt, sh) => {
        const dip = clamp((t - sh.R('pee')) / .3), y = 1640 - 1.2 * 230 + 110 * dip;
        return path(`M${540 - 190},${y - 20} L${540 + 190},${y - 20} L${540 + 170},${y + 200} Q540,${y + 230} ${540 - 170},${y + 200}Z`, '#f6f1e4', 'stroke="#c9bfa8" stroke-width="6"') + stroke(`M${540 - 160},${y + 40} Q540,${y + 120} ${540 + 170},${y + 30}`, '#9c2b2b', 18)
          + PROPS.vatFront(540, 1640, 1.3, t) + PROPS.splash(540, 1600, t, sh.R('pee'), 1.1);
      },
      sfx: [{ at: 'pee', name: 'squish' }],
    },
    { at: 'Every street corner has a big pot', bg: 'rome_street',
      cam: { s0: 1.0, s1: 1.1, oy: 1500 },
      front: (t, lt, sh) => { const p = Ease.back(clamp((t - sh.R('big pot')) / .35)); return g(PROPS.peePot(0, 0, 1.6) + stink(0, -340, t, 3), `translate(540,1780) scale(${Math.max(.01, p)})`); },
      sfx: [{ at: 'big pot', name: 'pop' }],
    },
    { at: 'People pee in it', bg: 'rome_street',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'man', x: 540, y: 1600, s: 1.25, expr: 'smug', look: -1, z: 1 },
        { id: 'woman', x: 170, y: 1720, s: 1.05, expr: 'worried', look: 1, z: 2 },
        { id: 'rich', x: 920, y: 1740, s: 1.1, expr: 'grimace', look: -1, z: 2 }],
      front: (t, lt, sh) => {
        const on = t > sh.R('pee') + .2 && t < sh.R('walk by$') + .2;
        let s = PROPS.peePot(540, 1780, 1.35);
        if (on) for (let i = 0; i < 6; i++) { const q = (t * 3 + i / 6) % 1; s += circ(540 + (i - 2.5) * 16, 1500 - Math.sin(q * Math.PI) * 40, 8, PEE, `opacity="${1 - q}"`); }
        return s + rect(410, 1310, 260, 70, '#111', 'rx="10"') + `<text x="540" y="1362" text-anchor="middle" font-family="Anton" font-size="44" fill="#fff" letter-spacing="4">CENSORED</text>`;
      },
      sfx: [{ at: 'pee', name: 'pop_hi', gain: -10 }, { at: 'walk', name: 'sparkle', gain: -10 }],
    },
    { at: 'And every morning', bg: 'rome_street', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, x1: -30 },
      actors: [{ id: 'hero', x: 1250, y: 1760, s: 1.25, expr: 'grimace', pose: 'hold', hands: [[-110, -560], [110, -560]],
        keys: [{ at: 0, x: 540, dur: 1.0, ease: 'out' }, { at: .1, fx: 'hop', dur: .3, amp: 25 }, { at: .45, fx: 'hop', dur: .3, amp: 25 }, { at: .8, fx: 'hop', dur: .3, amp: 25 }] }],
      front: (t, lt, sh) => {
        const a = sh.actors[0], st = actorState(a, t), sc = st.s;
        return PROPS.peePot(st.x, st.y - 600 * sc, .75 * sc / 1.25 * 1.25) + stink(st.x, st.y - 820 * sc, t, 3, '#7fc24a', 220);
      },
      particles: [{ kind: 'flies', n: 5, cx: 540, cy: 700, spread: 500, seed: 8 }],
      sfx: [{ at: 'carry', name: 'squish', gain: -10 }],
    },
    { at: 'You pour them in the tub', bg: 'fullonica',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => PROPS.vatBack(600, 1600, 1.3, t),
      actors: [{ id: 'hero', x: 220, y: 1800, s: 1.25, expr: 'grimace', pose: 'hold', hands: [[60, -330], [200, -380]] }],
      front: (t, lt, sh) => {
        const k = clamp((t - sh.t0 - .1) / .4), rot = 100 * Ease.out(k);
        let s = PROPS.peePot(390, 1360, .8, { rot });
        if (k > .6) s += stroke(`M${470},${1330} Q${560},${1350} ${590},${1580}`, PEE, 34, 'opacity=".9"') + stroke(`M${470},${1330} Q${560},${1350} ${590},${1580}`, '#fff6b8', 8, 'opacity=".6"');
        return PROPS.vatFront(600, 1600, 1.3, t) + s;
      },
      sfx: [{ at: 'pour', name: 'squish', gain: -4 }],
    },
    { at: 'And you jump in', bg: 'fullonica',
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => PROPS.vatBack(540, 1600, 1.4, t),
      actors: [{ id: 'hero', x: 540, y: 1100, s: 1.3, expr: 'grimace', pose: 'armsUp', keys: [{ at: 'jump', y: 1760, dur: .35, ease: 'in' }, { at: 'in', expr: 'disgust' }] }],
      front: (t, lt, sh) => PROPS.vatFront(540, 1600, 1.4, t) + PROPS.splash(540, 1560, t, sh.R('jump') + .3, 1.4),
      shakes: [{ at: 'in', amp: 12, dur: .3 }],
      sfx: [{ at: 'jump+0.3', name: 'squish' }],
    },
    { at: 'Stomp, stomp, stomp', bg: 'fullonica',
      cam: { s0: 1.3, s1: 1.38, oy: 1450 },
      ...vatPair(540, 1560, 1.6),
      actors: [{ id: 'hero', x: 540, y: 1720, s: 1.45, expr: 'disgust', pose: 'armsUp',
        keys: [0, .38, .76].map(a => ({ at: a, fx: 'hop', dur: .3, amp: 60 })) }],
      front: (t, lt, sh) => {
        let s = PROPS.vatFront(540, 1560, 1.6, t);
        for (const k of [0, .38, .76]) s += PROPS.splash(540, 1540, t, sh.t0 + k + .28, 1.2);
        return s;
      },
      sfx: [{ at: 0.28, name: 'squish', gain: -2 }, { at: 0.66, name: 'squish', gain: -2 }, { at: 1.04, name: 'squish', gain: -2 }],
    },
    { at: 'It burns your legs', bg: 'fullonica',
      cam: { s0: 1.5, s1: 1.6, oy: 1500 },
      ...vatPair(540, 1560, 1.6),
      actors: [{ id: 'hero', x: 540, y: 1720, s: 1.45, expr: 'grimace', pose: 'cover', shiver: 3, keys: [{ at: 'burns', fx: 'shake', dur: .5, amp: 14 }] }],
      particles: [{ kind: 'embers', n: 16, seed: 3 }],
      sfx: [{ at: 'burns', name: 'slash', gain: -8 }],
    },
    { at: 'And the smell never leaves you', bg: 'rome_street',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'woman', x: 190, y: 1740, s: 1.1, expr: 'disgust', pose: 'cover', hands: [[-90, -125], [0, -330]], look: 1 },
        { id: 'hero', x: 540, y: 1700, s: 1.0, expr: 'sad' },
        { id: 'rich', x: 900, y: 1760, s: 1.15, expr: 'disgust', pose: 'cover', hands: [[-90, -125], [0, -330]], look: -1 }],
      front: (t) => stink(540, 1250, t, 3),
      particles: [{ kind: 'flies', n: 7, cx: 540, cy: 1150, spread: 500, seed: 5 }],
    },
    { at: 'The emperor even puts a tax', bg: 'rome_street', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'emperor', x: 540, y: 1780, s: 1.5, expr: 'smug', pose: 'hold', keys: [{ at: 'tax', fx: 'nod', dur: .5 }] }],
      overlays: [{ type: 'poster', at: 'tax', lines: [['PEE', 'w'], ['TAX', 'r']], y: 140 }],
      front: (t) => PROPS.peePot(540, 1780 - 1.5 * 150, .55),
      sfx: [{ at: 'tax', name: 'ding', gain: -4 }],
    },
    { at: 'He says, money', bg: 'rome_street',
      cam: { s0: 1.25, s1: 1.32, oy: 1000 },
      actors: [{ id: 'emperor', x: 620, y: 1860, s: 1.6, expr: 'happy', pose: 'hold', talk: true, hands: [[-90, -125], [-20, -380]], keys: [{ at: 'stink$', talk: false }] }],
      front: (t) => PROPS.coin(620 - 20 * 1.6, 1860 - 380 * 1.6, 1.6, t),
      overlays: [{ type: 'bubble', at: 'money', text: "MONEY DOESN'T<br>STINK!", x: 330, y: 760 }],
      sfx: [{ at: 'stink', name: 'sparkle', gain: -6 }],
    },
    { at: "But there's one way out", bg: 'fullonica',
      cam: { s0: 1.05, s1: 1.12 },
      back: (t) => rays(540, 1000, '#fff3c4', 18, .12, t),
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, expr: 'worried', keys: [{ at: 'way out', expr: 'shocked' }, { at: 'way out', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'way out', name: 'sparkle', gain: -6 }],
    },
    { at: 'Save enough coins', bg: 'fullonica',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 250, y: 1780, s: 1.2, expr: 'happy', look: 1 },
        { id: 'boss', x: 780, y: 1800, s: 1.35, expr: 'smug', talk: true, keys: [{ at: 'yourself$', talk: false }] }],
      front: (t, lt, sh) => PROPS.moneyBox(780, 1800 - 1.35 * 150, 1.0, { open: true }),
      overlays: [{ type: 'bubble', at: 'buy yourself', text: 'BUY<br>YOURSELF!', x: 560, y: 900 }],
      sfx: [{ at: 'coins', name: 'little_bell', gain: -6 }],
    },
    { at: 'So you hide every coin', bg: 'fullonica',
      cam: { s0: 1.2, s1: 1.28, oy: 1150 },
      back: (t) => rect(560, 1180, 150, 90, '#2b1a14', 'stroke="#6e2c22" stroke-width="8" rx="6"'),
      actors: [{ id: 'hero', x: 420, y: 1880, s: 1.45, expr: 'smug', look: 1, pose: 'point', hands: [[-90, -125], [170, -440]] }],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('coin')) / .4); return k < 1 ? PROPS.coin(420 + 170 * 1.45 + 30 * k, 1880 - 440 * 1.45 - 20 * k, 1.3, t) : ''; },
      sfx: [{ at: 'coin$', name: 'pop_hi', gain: -4 }],
    },
    { at: 'Year after year', bg: 'fullonica',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 360, y: 1780, s: 1.3, expr: 'happy', look: 1 }],
      front: (t, lt) => PROPS.coinPile(760, 1760, Math.min(40, Math.floor(lt * 26)), 1.6),
      overlays: [{ type: 'label', at: 0, until: .3, text: 'YEAR 1', size: 120, y: 150, sfx: false }, { type: 'label', at: .55, until: .3, text: 'YEAR 4', size: 120, y: 150, sfx: false }, { type: 'label', at: 1.1, text: 'YEAR 9', size: 120, y: 150, sfx: false }],
      sfx: [{ at: 0, name: 'tick', gain: -4 }, { at: .55, name: 'tick', gain: -4 }, { at: 1.1, name: 'tick', gain: -4 }],
    },

    // ---------------- ERUPTION ----------------
    { at: 'Then one morning', bg: 'fullonica', music: 'dark',
      cam: { s0: 1.05, s1: 1.15, oy: 1400 },
      ...vatPair(540, 1560, 1.6, { shake: true }),
      actors: [{ id: 'hero', x: 540, y: 1720, s: 1.45, expr: 'worried', keys: [{ at: 'shaking', expr: 'scared' }] }],
      shakes: [{ at: 'starts', amp: 16, dur: 1.2 }],
      sfx: [{ at: 'starts', name: 'boom', gain: -6 }],
    },
    { at: 'The mountain behind town', bg: 'eruption', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08, oy: 900 },
      shakes: [{ at: 'explodes', amp: 30, dur: .8 }],
      overlays: [{ type: 'flash', at: 'explodes', dur: .3, color: '#ffb060' }],
      sfx: [{ at: 'explodes', name: 'boom' }, { at: 'explodes+0.1', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'The sky goes black', bg: 'rome_street', bgo: { dark: true, erupt: true },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'woman', x: 220, y: 1740, s: 1.1, expr: 'scared', lookY: -1 },
        { id: 'hero', x: 540, y: 1700, s: 1.0, expr: 'scared', lookY: -1 },
        { id: 'man', x: 870, y: 1760, s: 1.15, expr: 'shocked', lookY: -1 }],
      sfx: [{ at: 'black', name: 'gong', gain: -8 }],
    },
    { at: 'And it starts raining rocks', bg: 'rome_street', bgo: { dark: true, erupt: true },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'woman', x: 220, y: 1740, s: 1.1, expr: 'scared', pose: 'armsUp', shiver: 2 },
        { id: 'man', x: 870, y: 1760, s: 1.15, expr: 'scared', pose: 'armsUp', shiver: 2 }],
      front: (t, lt, sh) => fallingRocks(t, sh.R('raining') - .4, 30, 5),
      sfx: [{ at: 'raining', name: 'thud', gain: -4 }, { at: 'rocks', name: 'thud', gain: -4 }],
    },
    { at: 'Your boss grabs the money box', bg: 'fullonica', bgo: { erupt: true },
      cam: { s0: 1.1, s1: 1.18, oy: 1200 },
      actors: [{ id: 'boss', x: 540, y: 1820, s: 1.5, expr: 'shocked', pose: 'hold', hands: [[-110, -170], [110, -170]], keys: [{ at: 'money box', expr: 'angry' }] }],
      front: (t) => PROPS.moneyBox(540, 1820 - 1.5 * 110, 1.1) + fallingRocks(t, 0, 10, 8),
      sfx: [{ at: 'grabs', name: 'whoosh_fast' }, { at: 'money box', name: 'little_bell', gain: -6 }],
    },
    { at: 'And he runs for the door', bg: 'rome_street', bgo: { dark: true, erupt: true }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'boss', x: 260, y: 1760, s: 1.2, expr: 'scared', pose: 'hold', hands: [[-110, -170], [110, -170]], flip: true,
        keys: [{ at: 0.1, x: 1300, dur: 1.6, ease: 'in' }, ...[.1, .4, .7, 1.0, 1.3].map(a => ({ at: a, fx: 'hop', dur: .28, amp: 30 }))] }],
      front: (t, lt, sh) => { const st = actorState(sh.actors[0], t); return PROPS.moneyBox(st.x, st.y - 1.2 * 110, .9) + fallingRocks(t, 0, 18, 6); },
      sfx: [{ at: 'runs', name: 'whoosh' }],
    },
    { at: 'You climb out of the tub', bg: 'fullonica', bgo: { erupt: true },
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => PROPS.vatBack(470, 1580, 1.4, t, { shake: true }),
      actors: [{ id: 'hero', x: 470, y: 1740, s: 1.35, expr: 'scared', pose: 'armsUp', keys: [{ at: 'climb', y: 1500, x: 600, rot: 18, dur: .5 }, { at: 'tub', y: 1860, x: 820, rot: 0, dur: .4 }] }],
      front: (t) => PROPS.vatFront(470, 1580, 1.4, t, { shake: true }) + fallingRocks(t, 0, 12, 9),
      sfx: [{ at: 'climb', name: 'squish', gain: -4 }],
    },
    { at: 'And you run too', bg: 'rome_street', bgo: { dark: true, erupt: true }, trans: 'whip', dir: -1,
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: -150, y: 1780, s: 1.3, expr: 'scared', pose: 'armsUp', keys: [{ at: 0.05, x: 760, dur: 1.4, ease: 'out' }, ...[.1, .4, .7, 1.0].map(a => ({ at: a, fx: 'hop', dur: .28, amp: 40 }))] }],
      front: (t) => fallingRocks(t, 0, 26, 11),
      sfx: [{ at: 'run', name: 'whoosh_fast' }],
    },
    { at: 'Then everything goes quiet', bg: 'fullonica', bgo: { ash: true }, trans: 'fade', transDur: .6, music: null,
      cam: { s0: 1.0, s1: 1.1, oy: 1400 },
      ...vatPair(540, 1560, 1.3, { liq: '#9a948c' }),
    },

    // ---------------- 1,800 YEARS LATER ----------------
    { at: 'Eighteen hundred years later', bg: 'ruins', bgo: { old: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'digger1', x: 300, y: 1560, s: 1.1, expr: 'neutral', pose: 'swing', hands: [[-90, -125], [120, -330]] },
        { id: 'digger2', x: 800, y: 1600, s: 1.15, expr: 'neutral', pose: 'swing', hands: [[-90, -125], [120, -330]] }],
      front: (t) => PROPS.shovel(300 + 125, 1560 - 330 * 1.1 + 280, -10 + Math.sin(t * 6) * 14) + PROPS.shovel(800 + 135, 1600 - 330 * 1.15 + 280, -14 + Math.sin(t * 6 + 1) * 14) + PROPS.dirtFall(t, 540, 1350, 500),
      overlays: [{ type: 'label', at: 'Eighteen', text: '1912', size: 150, y: 150 }],
      sfx: [{ at: 'digging', name: 'dig' }],
    },
    { at: 'Right by the laundry door', bg: 'ruins', bgo: { old: true },
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      back: (t) => path('M-200,1520 L1280,1520 L1280,2000 L-200,2000Z', '#8d8478') + rect(200, 1000, 70, 520, '#cbb38a', 'stroke="#8a7656" stroke-width="6"') + rect(810, 1000, 70, 520, '#cbb38a', 'stroke="#8a7656" stroke-width="6"') + rect(170, 960, 740, 60, '#d8c29a', 'stroke="#8a7656" stroke-width="6"') + rect(270, 1040, 540, 480, '#5a4a3e'),
      actors: [
        { id: 'digger1', x: 130, y: 1760, s: .95, expr: 'neutral', look: 1, z: 1, keys: [{ at: 'find a man', expr: 'shocked' }] },
        { id: 'digger2', x: 950, y: 1760, s: .95, expr: 'neutral', look: -1, keys: [{ at: 'find a man', expr: 'scared' }] }],
      front: (t) => ashFigure(600, 1560, .9),
      sfx: [{ at: 'man', name: 'gong', gain: -6 }],
    },
    { at: 'Still holding over', bg: 'ruins', bgo: { old: true },
      cam: { s0: 1.3, s1: 1.45, oy: 1500 },
      front: (t, lt) => path('M-200,1520 L1280,1520 L1280,2000 L-200,2000Z', '#8d8478') + ashFigure(500, 1640, 1.2) + PROPS.coinPile(700, 1560, 26, 1.2) + particles(t, 'sparkles', 10, 5).replace(/translate\(([\d.]+),([\d.]+)\)/g, (m, x, y) => `translate(${560 + (+x % 300)},${1380 + (+y % 200)})`),
      overlays: [{ type: 'label', at: 'thousand coins', text: '1,089 COINS', size: 120, y: 170 }],
      sfx: [{ at: 'coins', name: 'little_bell', gain: -6 }],
    },
    { at: 'The city was Pompeii', bg: 'ruins', trans: 'flash', music: 'wonder',
      cam: { s0: 1.0, s1: 1.08 },
      overlays: [{ type: 'location', at: 'Pompeii', title: 'POMPEII', sub: 'ITALY', y: 200 }],
      sfx: [{ at: 'Pompeii', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'And your pee tubs', bg: 'ruins',
      cam: { s0: 1.05, s1: 1.12, oy: 1400 },
      back: (t) => PROPS.vatBack(220, 1450, .8, t, { empty: true }) + PROPS.vatBack(860, 1450, .8, t, { empty: true }) + PROPS.vatBack(540, 1600, 1.1, t, { empty: true }),
      front: (t) => PROPS.vatFront(220, 1450, .8, t, { empty: true, crack: true }) + PROPS.vatFront(860, 1450, .8, t, { empty: true }) + PROPS.vatFront(540, 1600, 1.1, t, { empty: true, crack: true }),
      sfx: [{ at: 'today', name: 'pop', gain: -6 }],
    },
    { at: 'Every day, thousands', bg: 'ruins',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => PROPS.vatBack(540, 1300, .9, t, { empty: true }),
      front: (t) => PROPS.vatFront(540, 1300, .9, t, { empty: true, crack: true }) + PROPS.crowdBacks(t, { rows: 2, per: 5, y: 1620, phones: true, s: 1.0, seed: 8 }),
      sfx: [{ at: 'tourists', name: 'pop', gain: -8 }],
    },
    { at: 'But nobody remembers', bg: 'ruins',
      cam: { s0: 1.1, s1: 1.2, oy: 1300 },
      back: (t) => PROPS.vatBack(540, 1560, 1.3, t, { empty: true }),
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.25, expr: 'sad', opacity: .55, shadow: false }],
      front: (t) => PROPS.vatFront(540, 1560, 1.3, t, { empty: true, crack: true }),
      particles: [{ kind: 'dust', n: 30, seed: 4 }],
    },
    { at: 'This is based on a true story', bg: 'ruins',
      cam: { s0: 1.0, s1: 1.2, oy: 1300 },
      back: (t) => PROPS.vatBack(540, 1500, .9, t, { empty: true }),
      front: (t) => PROPS.vatFront(540, 1500, .9, t, { empty: true, crack: true }),
    },
    { at: 'Just look up', bg: 'fullonica', bgo: { ash: true },
      cam: { s0: 1.15, s1: 1.3, oy: 1450 },
      back: (t, lt, sh) => PROPS.vatBack(540, 1500, 1.4, t, t > sh.R('Stephanus$+0.35') ? { shake: true } : { liq: '#9a948c' }),
      front: (t, lt, sh) => PROPS.vatFront(540, 1500, 1.4, t, t > sh.R('Stephanus$+0.35') ? {} : { liq: '#9a948c' }),
      overlays: [{ type: 'search', at: 'Just look', text: 'FULLONICA OF STEPHANUS', typeDur: 1.2, y: 140 }],
      shakes: [{ at: 'Stephanus$+0.35', amp: 20, dur: .6 }],
      sfx: [{ at: 'Stephanus$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
