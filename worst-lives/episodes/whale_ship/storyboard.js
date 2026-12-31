// THE SHIPWRECKED SAILOR (whale_ship) — storyboard.
// Owen Coffin, 17, cabin boy/sailor on the Nantucket whaleship Essex (1820-21).
// Tone: tragic irony. Death and survival cannibalism are implied only (drawing lots, an offscreen shot, cut away).
// Episode-only art (outfits, hats, props, backgrounds) is defined at the top (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const WS_TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
const WS_NAVY = '#26365a', WS_WOOD = '#8a5a32', WS_WOODD = '#4e2f17';

// ---------- outfits ----------
OUTFITS.sailor = { robe: '#f4f1ea', belt: '#5a3a22' };
OUTFITS.captain = { robe: WS_NAVY, belt: WS_NAVY, collar: '#f4f1ea' };
OUTFITS.jacket = { robe: '#4f7a5a', belt: '#3a2a1c' };
OUTFITS.homedress = { robe: '#6a4a8a', belt: '#f4f1ea', collar: '#f4f1ea' };

function wsRobePath(o) {
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, hw = 98 * thinK, top = -300, bot = -14;
  return `M${-sw},${top + 20} Q${-sw},${top} ${-sw + 20},${top} L${sw - 20},${top} Q${sw},${top} ${sw},${top + 20} L${hw},${bot} Q${hw},${bot + 6} ${hw - 10},${bot + 6} L${-hw + 10},${bot + 6} Q${-hw},${bot + 6} ${-hw},${bot} Z`;
}
const _wsBody = body;
body = o => {
  const out = o.outfit;
  if (out !== 'sailor' && out !== 'captain' && out !== 'homedress') return _wsBody(o);
  const def = OUTFITS[out];
  const robe = o.robe || def.robe;
  let s = _wsBody({ ...o, pattern: 'none' });
  const rp = path(wsRobePath(o), robe, `stroke="${shade(robe, -.28)}" stroke-width="5"`);
  const id = 'wsclip' + out + Math.round((o.thin || 0) * 100);
  let deco = `<defs><clipPath id="${id}"><path d="${wsRobePath(o)}"/></clipPath></defs>`;
  if (out === 'sailor') {
    let st = ''; for (let i = 0; i < 8; i++) st += rect(-120, -290 + i * 36, 240, 16, o.stripe || '#2f4f8a');
    deco += g(st, '', `clip-path="url(#${id})"`);
  }
  if (out === 'captain') {
    deco += path('M-40,-300 L0,-210 L40,-300Z', '#f4f1ea') + path('M-58,-298 L-8,-200 L-30,-120 Z', shade(robe, -.25)) + path('M58,-298 L8,-200 L30,-120 Z', shade(robe, -.25));
    for (let i = 0; i < 4; i++) deco += circ(-26, -170 + i * 40, 8, '#e4b33d', 'stroke="#a87a10" stroke-width="3"') + circ(26, -170 + i * 40, 8, '#e4b33d', 'stroke="#a87a10" stroke-width="3"');
  }
  if (out === 'homedress') {
    deco += g(rect(-60, -230, 120, 240, '#f4f1ea', 'opacity=".95"'), '', `clip-path="url(#${id})"`); // apron
  }
  s = s.replace(rp, rp + deco);
  if (out === 'sailor') s += path('M-40,-300 L40,-300 L0,-246Z', o.scarf || '#c9302c', `stroke="${shade(o.scarf || '#c9302c', -.3)}" stroke-width="4"`) + path('M-8,-258 L-26,-214 L-4,-224Z M8,-258 L26,-214 L4,-224Z', o.scarf || '#c9302c');
  if (out === 'homedress') s += path('M-46,-300 Q0,-250 46,-300 L36,-292 Q0,-262 -36,-292Z', '#f4f1ea', 'stroke="#c9c1b0" stroke-width="3"');
  return s;
};

// ---------- hats ----------
const _wsHat = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'beanie': {
      const c = o.hatCol || '#3d6fb0', d = shade(c, -.3);
      let s = path(`M${-r * 1.04},${-r * .22} Q${-r * 1.08},${-r * 1.25} 0,${-r * 1.3} Q${r * 1.08},${-r * 1.25} ${r * 1.04},${-r * .22}Z`, c, `stroke="${d}" stroke-width="5"`);
      for (let i = -3; i <= 3; i++) s += stroke(`M${i * r * .26},${-r * .45} Q${i * r * .2},${-r * .9} ${i * r * .12},${-r * 1.2}`, d, 4, 'opacity=".45"');
      s += rect(-r * 1.1, -r * .5, r * 2.2, r * .34, shade(c, .12), `rx="14" stroke="${d}" stroke-width="5"`);
      return s;
    }
    case 'captainhat': {
      const c = WS_NAVY;
      return path(`M${-r * 1.0},${-r * .45} Q${-r * 1.25},${-r * 1.25} 0,${-r * 1.25} Q${r * 1.25},${-r * 1.25} ${r * 1.0},${-r * .45}Z`, c, 'stroke="#141c30" stroke-width="5"')
        + rect(-r * 1.02, -r * .62, r * 2.04, r * .24, '#141c30', 'rx="6"')
        + path(`M${-r * .95},${-r * .42} Q0,${-r * .1} ${r * .95},${-r * .42} L${r * .9},${-r * .36} Q0,${-r * .02} ${-r * .9},${-r * .36}Z`, '#141c30')
        + circ(0, -r * .9, r * .17, '#e4b33d', 'stroke="#a87a10" stroke-width="4"');
    }
    case 'bonnet': {
      let s = path(`M${-r * 1.12},${r * .05} Q${-r * 1.2},${-r * 1.3} 0,${-r * 1.28} Q${r * 1.2},${-r * 1.3} ${r * 1.12},${r * .05} Q${r * .9},${-r * .55} 0,${-r * .6} Q${-r * .9},${-r * .55} ${-r * 1.12},${r * .05}Z`, '#f6f2e8', 'stroke="#c9c1b0" stroke-width="5"');
      s += stroke(`M${-r * .95},${-r * .5} Q0,${-r * .82} ${r * .95},${-r * .5}`, '#d9d1c0', 4);
      return s;
    }
    default: return _wsHat(o, r);
  }
};

// ---------- held props ----------
function wsPaper(dot = 0, s = 1, rot = 0) {
  let p = rect(-70, -50, 140, 100, '#f8f2e0', 'rx="4" stroke="#9c8a63" stroke-width="5"') + stroke('M0,-50 L0,50', '#d8ccb0', 3);
  if (dot) p += circ(0, 0, 26 * dot, '#111');
  return g(p, `rotate(${rot}) scale(${s})`);
}
function wsCup(water = .3) {
  return path('M-38,-60 L38,-60 L32,30 Q0,40 -32,30Z', '#aab4be', 'stroke="#5f6a75" stroke-width="5"') + ell(0, -60, 38, 10, '#7f8a95', 'stroke="#5f6a75" stroke-width="4"')
    + (water ? ell(0, -60 + 70 * (1 - water) * 0, 32, 7, '#7fd3f0') : '') + stroke('M38,-40 Q70,-30 36,10', '#5f6a75', 7);
}
function wsOar(len = 520) {
  return g(stroke(`M0,0 L0,${len}`, '#6b4423', 22) + stroke(`M0,0 L0,${len}`, '#b58250', 14) + path(`M-26,${len - 10} L26,${len - 10} L22,${len + 150} Q0,${len + 170} -22,${len + 150}Z`, '#b58250', 'stroke="#6b4423" stroke-width="5"'));
}
const _wsProps = propsSvg;
propsSvg = (o, front) => {
  let s = _wsProps(o, front);
  if (!front) return s;
  const P = o.props || [];
  const [lx, ly] = handPositions(o)[0], [hx, hy] = handPositions(o)[1];
  if (P.includes('paper')) s += g(wsPaper(o.dot ?? 0, 1.05, o.paperRot || 0), `translate(${(lx + hx) / 2},${(ly + hy) / 2 - 50})`) + circ(lx, ly, 21, o.skin || SKIN) + circ(hx, hy, 21, o.skin || SKIN);
  if (P.includes('paperR')) s += g(wsPaper(o.dot ?? 0, .8, -10), `translate(${hx + 10},${hy - 50})`);
  if (P.includes('cup')) s += g(wsCup(o.water ?? .3), `translate(${hx},${hy})`);
  if (P.includes('oar')) s += g(wsOar(), `translate(${hx},${hy}) rotate(${o.oarRot ?? 30})`);
  if (P.includes('lothat')) s += g(PROPS.lotHat(0, 0, .9), `translate(${(lx + hx) / 2},${(ly + hy) / 2 + 10})`);
  if (P.includes('egg')) s += ell(hx, hy - 30, 24, 30, '#f2ead6', 'stroke="#b8ab8a" stroke-width="4"') + circ(hx - 6, hy - 38, 4, '#a89a78');
  return s;
};

// ---------- scenery helpers ----------
function wsSea(t, y, col = '#2f7fa8', col2 = '#7cc0dd', h = H) {
  let s = rect(-200, y, W + 400, h + 400, col) + rect(-200, y, W + 400, 10, col2, 'opacity=".6"');
  for (let i = 0; i < 9; i++) { const yy = y + 30 + i * (40 + i * 6), ph = t * 30 * (1 + i * .1); for (let j = -1; j < 7; j++) s += stroke(`M${j * 200 + (ph + i * 70) % 200 - 100},${yy} q25,-12 50,0`, col2, 5 + i * .6, 'opacity=".6"'); }
  return s;
}
function wsGull(x, y, s, t, ph = 0) {
  const f = Math.sin(t * 9 + ph) * 22;
  return g(stroke(`M-46,${f} Q-24,-16 0,0 Q24,-16 46,${f}`, '#fff', 11) + stroke(`M-46,${f} Q-24,-16 0,0 Q24,-16 46,${f}`, '#5a6270', 4, 'opacity=".5"'), `translate(${x},${y}) scale(${s})`);
}
function wsGulls(t, n = 5, seed = 4, y0 = 250, spread = 450, dark = false) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const sp = 30 + R() * 50, x = ((R() * 1400 + t * sp) % 1400) - 160, y = y0 + R() * spread + Math.sin(t * 1.3 + i) * 20; s += dark ? g(stroke(`M-46,0 Q-24,-16 0,0 Q24,-16 46,0`, '#1b1020', 8), `translate(${x},${y}) scale(${.5 + R() * .4})`) : wsGull(x, y, .5 + R() * .5, t, i); }
  return s;
}
const WS_SKIES = {
  day: [[0, '#79b4dc'], [.7, '#d6ecf2'], [1, '#f4efe0']],
  dusk: [[0, '#4b2f63'], [.55, '#d8705a'], [1, '#f6c28a']],
  red: [[0, '#3a0f1e'], [.55, '#a82a2a'], [1, '#f0704a']],
  night: [[0, '#0e1632'], [1, '#2a3f70']],
  hot: [[0, '#f0a24a'], [.6, '#f8d68a'], [1, '#fff2c8']],
  grey: [[0, '#5e6b7c'], [1, '#b9c2cc']],
};
const WS_SEAS = { day: ['#2f7fa8', '#7cc0dd'], dusk: ['#6a3f6e', '#c4808e'], red: ['#5a1622', '#b4504a'], night: ['#16294f', '#3d5f94'], hot: ['#3d8fa8', '#a8dce0'], grey: ['#3f5468', '#8a9cb0'] };

// ---------- props ----------
PROPS.whaleboat = (x, y, sc = 1, t = 0, o = {}) => { // double-ended whaleboat, side view; origin = gunwale centre line + 130 (put actors' feet at y)
  const bob = o.still ? 0 : Math.sin(t * 1.7 + x) * 6, roll = o.still ? 0 : Math.sin(t * 1.3 + x) * 1.5;
  const c = o.col || WS_WOOD;
  let p = '';
  if (o.sail) p += stroke('M120,-130 L120,-620', '#5e3517', 14) + path('M128,-600 Q300,-420 128,-180Z', '#efe6cf', 'stroke="#b9a986" stroke-width="5"');
  p += path('M-520,-150 Q-470,-130 -420,-128 L420,-128 Q470,-130 520,-150 Q470,40 300,80 L-300,80 Q-470,40 -520,-150Z', c, `stroke="${WS_WOODD}" stroke-width="8"`);
  p += stroke('M-500,-120 Q0,-104 500,-120', shade(c, .18), 14) + stroke('M-490,-150 Q-470,-132 -420,-132 L420,-132 Q470,-132 490,-150', WS_WOODD, 10);
  p += stroke('M-470,-60 Q0,-40 470,-60 M-420,10 Q0,30 420,10', shade(c, -.25), 6, 'opacity=".7"');
  if (o.label) p += WS_TXT(0, -40, 60, '#f4e7c8', o.label, 'opacity=".9"');
  let out = g(p, `translate(${x},${y + bob}) rotate(${roll}) scale(${sc})`);
  if (o.water !== false) { // water line in front of the hull
    const wy = y + bob + 60 * sc;
    out += path(`M${x - 620 * sc},${wy} Q${x - 300 * sc},${wy - 20 * sc} ${x},${wy} T${x + 620 * sc},${wy} L${x + 620 * sc},${wy + 400} L${x - 620 * sc},${wy + 400}Z`, o.waterCol || '#2f7fa8', 'opacity=".95"');
    out += stroke(`M${x - 560 * sc},${wy + 8} q40,-14 80,0 M${x + 300 * sc},${wy + 10} q40,-14 80,0 M${x - 100 * sc},${wy + 30} q40,-14 80,0`, o.waterCol2 || '#7cc0dd', 6, 'opacity=".7"');
  }
  return out;
};
PROPS.essex = (x, y, s = 1, t = 0, o = {}) => { // 3-masted whaler, origin = waterline centre
  const sink = o.sink || 0;
  const bob = Math.sin(t * 1.6) * 6 + sink * 360, roll = Math.sin(t * 1.2) * 2 + sink * 24 + (o.tilt || 0);
  let p = '';
  for (const [mx, mh] of [[-180, 500], [10, 600], [190, 460]]) {
    p += rect(mx - 9, -mh - 60, 18, mh + 60, '#5e3517');
    for (let k = 0; k < 3; k++) { const w = 150 - k * 22, top = -mh - 40 + k * 155; p += path(`M${mx - w / 2},${top} L${mx + w / 2},${top} Q${mx + w / 2 + 16},${top + 68} ${mx + w / 2},${top + 135} L${mx - w / 2},${top + 135} Q${mx - w / 2 + 12},${top + 68} ${mx - w / 2},${top}Z`, sink > .2 ? '#d8cfb8' : '#f6eedb', 'stroke="#b9a986" stroke-width="5"'); }
  }
  p += stroke('M-180,-560 L-420,-70 M190,-520 L400,-70 M10,-660 L-180,-560 M10,-660 L190,-520', '#3a2416', 4, 'opacity=".7"');
  p += path('M10,-690 L80,-670 L10,-650Z', '#c9302c');
  p += path('M-360,-60 L380,-60 Q410,-60 400,-30 L330,90 Q310,120 270,120 L-270,120 Q-310,120 -330,90 L-390,-40 Q-396,-60 -360,-60Z', '#5a3a22', 'stroke="#2e1d10" stroke-width="7"');
  p += rect(-350, -42, 730, 26, '#e9dfc4') + rect(-320, 30, 660, 10, '#2e1d10', 'opacity=".5"');
  for (let i = 0; i < 7; i++) p += rect(-300 + i * 92, -38, 40, 18, '#2a1a10');
  // whaleboats hanging on davits
  p += path('M-300,-110 Q-220,-70 -140,-110 Z', '#9a6a3c', 'stroke="#4e2f17" stroke-width="4"') + path('M120,-110 Q200,-70 280,-110 Z', '#9a6a3c', 'stroke="#4e2f17" stroke-width="4"');
  if (o.name) p += WS_TXT(0, 90, 56, '#e9dfc4', 'ESSEX');
  if (o.hole) p += path('M-160,10 L-120,-20 L-90,20 L-60,-10 L-50,40 L-100,60 L-150,50Z', '#140c06');
  let sv = g(p, `translate(${x},${y + bob}) rotate(${roll}) scale(${s})`);
  return sv;
};
PROPS.whale = (x, y, s = 1, t = 0, o = {}) => { // sperm whale, facing left, origin = centre
  const c = o.col || '#4d5866', d = shade(c, -.3), sw = Math.sin(t * 3) * 6;
  let p = '';
  p += path(`M-520,-120 Q-540,-200 -440,-210 L-60,-200 Q120,-190 300,-110 Q420,-60 520,-20 L560,${-10 + sw} L520,30 Q300,80 60,110 L-440,120 Q-540,110 -540,20Z`, c, `stroke="${d}" stroke-width="9"`);
  p += g(path('M0,0 Q60,-80 150,-110 Q110,-30 40,0 Q110,30 150,110 Q60,80 0,0Z', c, `stroke="${d}" stroke-width="8"`), `translate(540,${-5 + sw}) rotate(${sw * .8})`);
  p += path('M-500,60 Q-300,110 -60,100 L-60,118 L-440,120 Q-520,110 -520,70Z', shade(c, .25), 'opacity=".8"');
  p += path('M-520,40 L-280,60 L-280,72 L-520,56Z', '#e9e4d6'); // jaw line
  for (let i = 0; i < 5; i++) p += stroke(`M${-380 + i * 70},${-160 + (i % 2) * 30} q30,10 60,0`, d, 5, 'opacity=".5"');
  p += path('M120,-170 Q150,-200 170,-160', 'none', `stroke="${d}" stroke-width="10"`); // hump
  p += g(path('M0,0 Q-40,70 30,110 Q20,50 60,10Z', c, `stroke="${d}" stroke-width="7"`), 'translate(-150,90)'); // flipper
  const eo = o.eye ?? 1;
  p += ell(-300, -40, 34 * eo, 26, '#fff', `stroke="${INK}" stroke-width="5"`) + circ(-312, -38, 14, '#2a1a10');
  if (o.angry) p += stroke('M-348,-88 L-262,-64', INK, 10);
  return g(p, `translate(${x},${y}) scale(${o.flip ? -s : s},${s}) rotate(${o.rot || 0})`);
};
PROPS.splash = (x, y, s = 1, k = 1) => { // big white splash burst
  if (k <= 0 || k >= 1) return '';
  const e = Ease.out(k), op = 1 - k;
  let p = '';
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (.1 + .8 * i / 8), r = 120 + 260 * e; p += ell(Math.cos(a) * r, Math.sin(a) * r, 40 * (1 - k * .5), 56 * (1 - k * .5), '#ffffff', `opacity="${op}"`); }
  p += ell(0, 0, 200 * e + 60, 60, '#e8f6fb', `opacity="${op}"`);
  return g(p, `translate(${x},${y}) scale(${s})`);
};
PROPS.lotHat = (x, y, s = 1) => { // upturned cap holding folded paper lots
  let p = '';
  for (const [px, r] of [[-40, -18], [-5, 8], [30, -6], [55, 20]]) p += g(rect(-22, -60, 44, 60, '#f8f2e0', 'stroke="#9c8a63" stroke-width="4"'), `translate(${px},-20) rotate(${r})`);
  p += path('M-120,-30 Q-130,70 0,80 Q130,70 120,-30 Z', WS_NAVY, 'stroke="#141c30" stroke-width="6"') + ell(0, -30, 120, 26, '#141c30');
  p += g(rect(-22, -60, 44, 60, '#f8f2e0', 'stroke="#9c8a63" stroke-width="4"'), 'translate(10,-34) rotate(-4)');
  p += ell(0, -30, 120, 26, 'none', 'stroke="#141c30" stroke-width="6"');
  return g(p, `translate(${x},${y}) scale(${s})`);
};
PROPS.bigPaper = (x, y, s = 1, k = 1, rot = -4) => g(rect(-260, -190, 520, 380, '#f8f2e0', 'rx="8" stroke="#9c8a63" stroke-width="10"') + stroke('M0,-190 L0,190 M-260,0 L260,0', '#e2d6b8', 5) + circ(0, 0, 90 * Ease.back(clamp(k)), '#111'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
PROPS.skull = (x, y, s = 1) => g(path('M-60,-10 Q-70,-90 0,-95 Q70,-90 60,-10 L42,10 L42,40 L-42,40 L-42,10Z', '#f4efe0', 'stroke="#3a2416" stroke-width="7"') + ell(-26, -30, 18, 20, '#3a2416') + ell(26, -30, 18, 20, '#3a2416') + path('M0,-8 L-9,10 L9,10Z', '#3a2416') + stroke('M-20,24 L-20,40 M0,24 L0,40 M20,24 L20,40', '#3a2416', 5), `translate(${x},${y}) scale(${s})`);

// ---------- backgrounds ----------
BG.ws_sea = (t, o = {}) => { // open ocean; o.mood day|dusk|red|night|hot|grey, o.hz horizon
  const m = o.mood || 'day', hz = o.hz ?? 1050;
  let s = sky(WS_SKIES[m]);
  if (m === 'night') { s += moon(820, 330, 80); const R = rng(2); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * hz * .8, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  else if (m === 'dusk' || m === 'red') s += sun(o.sunX ?? 540, o.sunY ?? hz - 40, 170, m === 'red' ? '#ff6a3a' : '#f8a05a');
  else if (m === 'hot') s += rays(o.sunX ?? 760, o.sunY ?? 360, '#fff6c8', 16, .25, t) + sun(o.sunX ?? 760, o.sunY ?? 360, 170, '#fff2a8');
  else if (m === 'day') s += sun(o.sunX ?? 820, o.sunY ?? 330, 130, '#fbe7a6') + cloud(260, 420, .9, '#fff') + cloud(780, 640, .6, '#fff');
  if (m === 'grey') s += cloud(300, 300, 1.4, '#9aa6b5') + cloud(800, 520, 1.1, '#a8b3c1');
  if (o.island) s += path(`M${o.island.x - 260},${hz + 4} Q${o.island.x - 160},${hz - 110} ${o.island.x - 40},${hz - 130} Q${o.island.x + 120},${hz - 150} ${o.island.x + 260},${hz + 4}Z`, o.island.col || '#4f7a5a');
  const [c1, c2] = WS_SEAS[m];
  s += wsSea(t, hz, c1, c2);
  if (o.ship) s += PROPS.essex(o.ship.x ?? 540, o.ship.y ?? hz + 60, o.ship.s ?? .5, t, o.ship);
  if (o.gulls) s += wsGulls(t, o.gulls, 3, 260, 400, m === 'red' || m === 'dusk');
  return s;
};
BG.ws_deck = (t, o = {}) => { // whaleship deck: rail, rigging, mast, sea behind
  const rock = Math.sin(t * 1.1) * 1.2;
  let inner = sky(WS_SKIES[o.mood || 'day']) + (o.mood === 'dusk' ? sun(300, 980, 150, '#f8a05a') : sun(820, 300, 110, '#fbe7a6') + cloud(250, 380, .8, '#fff'));
  inner += wsSea(t, 1000, ...(WS_SEAS[o.mood || 'day']));
  inner += stroke('M860,-200 L860,1300', '#5e3517', 44) + stroke('M846,-200 L846,1300', '#7a4a22', 10);
  inner += stroke('M860,0 L-100,1180 M860,200 L-40,1200 M860,0 L1280,1150', '#3a2416', 6, 'opacity=".75"');
  for (let i = 0; i < 9; i++) inner += stroke(`M${-80 + i * 60},${1110 - i * 4} L${-40 + i * 100},${1200 - i * 90}`, '#3a2416', 3, 'opacity=".4"');
  inner += rect(-200, 1130, W + 400, 34, '#6b4423', 'stroke="#3a2416" stroke-width="6"');
  for (let i = 0; i < 12; i++) inner += rect(-180 + i * 130, 1160, 26, 130, '#7a4a22', 'stroke="#3a2416" stroke-width="5"');
  inner += rect(-200, 1280, W + 400, 30, '#6b4423', 'stroke="#3a2416" stroke-width="6"');
  inner += rect(-200, 1310, W + 400, 900, '#b98a56');
  for (let i = 0; i < 10; i++) inner += stroke(`M-200,${1340 + i * i * 9 + i * 30} L1280,${1340 + i * i * 9 + i * 30}`, '#8a6236', 5);
  inner += g(ell(0, 0, 90, 30, '#d8c08a', 'stroke="#8a6a3a" stroke-width="6"') + ell(0, -14, 64, 20, 'none', 'stroke="#8a6a3a" stroke-width="5"') + ell(0, -26, 36, 12, 'none', 'stroke="#8a6a3a" stroke-width="5"'), 'translate(980,1500)');
  if (o.barrel !== false) inner += g(rect(-70, -170, 140, 170, '#8a5a32', 'rx="26" stroke="#4e2f17" stroke-width="7"') + rect(-72, -140, 144, 14, '#4e2f17') + rect(-72, -46, 144, 14, '#4e2f17'), 'translate(110,1420)');
  return g(inner, `rotate(${rock} 540 1200)`);
};
BG.ws_town = (t, o = {}) => { // Nantucket: grey-shingle houses, harbour, wharf
  let s = sky(WS_SKIES[o.mood || 'day']) + (o.mood === 'grey' ? cloud(300, 300, 1.4, '#9aa6b5') + cloud(800, 480, 1.1, '#a8b3c1') : sun(860, 280, 110, '#fbe7a6') + cloud(280, 360, .8, '#fff'));
  s += wsSea(t, 900, ...(WS_SEAS[o.mood || 'day']));
  if (o.ship !== false) s += PROPS.essex(760, 1000, .36, t);
  const house = (x, y, w, h, c) => g(rect(-w / 2, -h, w, h, c, 'stroke="#4e5560" stroke-width="6"') + [...Array(Math.floor(h / 26))].map((_, i) => stroke(`M${-w / 2},${-h + 26 * i} L${w / 2},${-h + 26 * i}`, shade(c, -.15), 3)).join('')
    + path(`M${-w / 2 - 30},${-h} L0,${-h - w * .45} L${w / 2 + 30},${-h}Z`, '#5a5f6a', 'stroke="#3a3f48" stroke-width="6"')
    + rect(-w / 2 + 30, -h + 40, 70, 80, '#2e3440', 'stroke="#f4f1ea" stroke-width="10"') + rect(w / 2 - 100, -h + 40, 70, 80, '#2e3440', 'stroke="#f4f1ea" stroke-width="10"')
    + rect(-45, -150, 90, 150, '#6a3a2a', 'stroke="#f4f1ea" stroke-width="10"') + rect(-14, -h - w * .45 + 40, 40, 90, '#8a4a3a'), `translate(${x},${y})`);
  s += house(170, 1150, 380, 340, '#9aa0a8') + house(930, 1170, 420, 380, '#a7acb3');
  s += rect(-200, 1150, W + 400, 900, '#b9a27a') + rect(-200, 1150, W + 400, 16, '#8a7350');
  for (let i = 0; i < 9; i++) s += stroke(`M-200,${1200 + i * i * 10 + i * 34} L1280,${1200 + i * i * 10 + i * 34}`, '#a08a62', 5);
  return s;
};
BG.ws_door = (t, o = {}) => { // close: front of a grey-shingle house with an open door, warm light inside
  let s = sky(WS_SKIES[o.mood || 'grey']) + cloud(260, 260, 1.2, '#9aa6b5');
  s += rect(-200, 200, W + 400, 1300, '#9aa0a8');
  for (let i = 0; i < 48; i++) s += stroke(`M-200,${220 + i * 28} L1280,${220 + i * 28}`, '#848a93', 4);
  s += rect(340, 500, 400, 860, '#f4f1ea') + rect(370, 530, 340, 830, '#ffd98a') + rect(370, 530, 340, 830, '#fff2c4', 'opacity=".35"');
  s += path('M370,530 L520,580 L520,1330 L370,1360Z', '#6a3a2a', 'stroke="#3a2416" stroke-width="6"');
  s += rect(60, 600, 180, 220, '#2e3440', 'stroke="#f4f1ea" stroke-width="14"') + rect(840, 600, 180, 220, '#2e3440', 'stroke="#f4f1ea" stroke-width="14"');
  s += rect(-200, 1360, W + 400, 700, '#b9a27a') + rect(300, 1360, 480, 50, '#8a7350');
  return s;
};
BG.ws_island = (t, o = {}) => { // Henderson Island: low limestone island, scrub, seabirds; o.empty = stripped bare
  let s = sky(WS_SKIES.day) + sun(840, 300, 120, '#fbe7a6') + cloud(250, 420, .8, '#fff');
  s += wsSea(t, 980);
  s += path('M-200,1100 L-200,880 Q100,800 400,820 Q700,790 1000,830 L1280,860 L1280,1100Z', '#d9ceb0', 'stroke="#a89b78" stroke-width="7"');
  for (let i = 0; i < 9; i++) s += stroke(`M${-120 + i * 160},${850 - (i % 3) * 10} L${-100 + i * 160},${1060}`, '#b5a888', 6, 'opacity=".6"');
  const scrub = o.empty ? '#9a8a5a' : '#4f8a4a';
  const R = rng(6); for (let i = 0; i < 14; i++) { const x = -150 + i * 100 + R() * 40, y = 830 - R() * 20; s += circ(x, y, 50 + R() * 30, scrub, `stroke="${shade(scrub, -.3)}" stroke-width="5"`); }
  s += rect(-200, 1100, W + 400, 900, '#efe2bf') + rect(-200, 1100, W + 400, 14, '#d4c49a');
  for (let i = 0; i < 25; i++) s += ell(R() * W, 1160 + R() * 700, 7, 4, '#d4c49a');
  if (!o.empty) {
    s += wsGulls(t, 8, 5, 240, 420);
    for (const [x, y] of [[180, 1240], [900, 1220], [700, 1700]]) s += ell(x, y, 60, 18, '#a89470') + ell(x - 18, y - 14, 15, 19, '#f2ead6', 'stroke="#b8ab8a" stroke-width="3"') + ell(x + 16, y - 12, 15, 19, '#f2ead6', 'stroke="#b8ab8a" stroke-width="3"');
  }
  return s;
};
BG.ws_paradise = (t, o = {}) => { // the Marquesas: green volcanic peaks, palms, calm lagoon
  let s = sky([[0, '#5fb8e0'], [.6, '#c6ecf0'], [1, '#f4f6e4']]) + sun(820, 300, 130, '#fff1a8') + cloud(240, 400, .9, '#fff');
  s += path('M-200,1000 L60,520 Q140,420 220,520 L420,760 L560,560 Q620,480 690,560 L980,900 L1280,760 L1280,1000Z', '#3f8f5a', 'stroke="#2c6a40" stroke-width="7"');
  s += path('M60,520 Q140,420 220,520 L180,560 L140,520 L100,570Z', '#5fae6a');
  s += wsSea(t, 1000, '#2bb3c0', '#9ae4e0');
  s += path('M-200,1260 Q540,1200 1280,1260 L1280,2200 L-200,2200Z', '#f2dfae');
  return s + palmPair(t);
};
function palmPair(t) {
  const one = (x, y, sc, flip) => {
    let p = stroke('M0,0 Q30,-220 -10,-460', '#6b4423', 38) + stroke('M0,0 Q30,-220 -10,-460', '#9a6a3c', 26);
    for (let i = 0; i < 6; i++) { const a = -170 + i * 40 + Math.sin(t * 1.5 + i) * 4; p += g(path('M0,0 Q100,-60 230,20 Q110,-10 0,0Z', '#3f9a4f', 'stroke="#2c6a40" stroke-width="6"'), `translate(-10,-460) rotate(${a})`); }
    return g(p, `translate(${x},${y}) scale(${flip ? -sc : sc},${sc})`);
  };
  return one(40, 1420, 1.2, false) + one(1050, 1380, 1.1, true);
}
BG.ws_map = (t, o = {}) => { // parchment chart of the South Pacific
  let s = rect(-200, -200, W + 400, H + 400, '#5a3a22');
  s += rect(40, 120, 1000, 1680, '#efe0b8', 'rx="12" stroke="#8a6a3a" stroke-width="12"');
  for (let i = 1; i < 6; i++) s += stroke(`M${40 + i * 166},130 L${40 + i * 166},1790`, '#d8c494', 3) ;
  for (let i = 1; i < 10; i++) s += stroke(`M50,${120 + i * 168} L1030,${120 + i * 168}`, '#d8c494', 3);
  for (const [x, y] of [[300, 1500], [600, 300], [200, 900], [800, 1300]]) s += stroke(`M${x},${y} q20,-12 40,0 t40,0`, '#b8a070', 4);
  // South America coast on the right
  s += path('M1040,250 Q960,420 980,600 Q940,800 900,1000 Q880,1250 940,1500 L1040,1790Z', '#c9b27a', 'stroke="#8a6a3a" stroke-width="7"');
  s += WS_TXT(1000, 900, 44, '#6b4a2a', 'SOUTH', 'transform="rotate(-80 1000 900)"') + WS_TXT(1050, 900, 44, '#6b4a2a', 'AMERICA', 'transform="rotate(-80 1050 900)"');
  // Marquesas cluster (upper left), Henderson (lower middle), wreck X (centre)
  const MQ = [330, 600], WR = [580, 760], HE = [430, 1220];
  for (const [dx, dy, r] of [[0, 0, 26], [50, 30, 18], [-40, 40, 16], [30, -40, 14]]) s += circ(MQ[0] + dx, MQ[1] + dy, r, '#8ab06a', 'stroke="#5a7a40" stroke-width="5"');
  s += WS_TXT(MQ[0] + 10, MQ[1] - 120, 64, '#6b4a2a', 'MARQUESAS');
  s += circ(HE[0], HE[1], 14, '#8ab06a', 'stroke="#5a7a40" stroke-width="4"');
  s += stroke(`M${WR[0] - 26},${WR[1] - 26} L${WR[0] + 26},${WR[1] + 26} M${WR[0] + 26},${WR[1] - 26} L${WR[0] - 26},${WR[1] + 26}`, '#c9302c', 12);
  // compass
  s += g(circ(0, 0, 70, 'none', 'stroke="#8a6a3a" stroke-width="5"') + path('M0,-90 L16,0 L0,90 L-16,0Z', '#8a6a3a') + path('M-90,0 L0,16 L90,0 L0,-16Z', '#b8a070') + WS_TXT(0, -100, 40, '#6b4a2a', 'N'), 'translate(820,1640)');
  // near arrow to islands
  if (o.near) { const k = clamp(o.near); s += stroke(`M${WR[0]},${WR[1]} L${lerp(WR[0], MQ[0] + 40, k)},${lerp(WR[1], MQ[1] + 40, k)}`, '#2f7f3a', 12, 'stroke-dasharray="26 18"'); }
  if (o.skull) { const k = Ease.back(clamp(o.skull)); s += PROPS.skull(MQ[0] + 10, MQ[1] + 10, 1.3 * k); if (o.cross) s += stroke(`M${MQ[0] - 110},${MQ[1] - 100} L${MQ[0] + 130},${MQ[1] + 120} M${MQ[0] + 130},${MQ[1] - 100} L${MQ[0] - 110},${MQ[1] + 120}`, '#c9302c', 22, `opacity="${clamp(o.cross)}"`); }
  if (o.route) { // long way: south past Henderson, then east toward South America
    const pts = [[WR[0], WR[1]], [520, 950], [HE[0], HE[1]], [480, 1450], [700, 1500], [900, 1380]];
    let len = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); len += d; }
    let rem = len * clamp(o.route), d = `M${pts[0][0]},${pts[0][1]}`, tip = pts[0];
    for (let i = 1; i < pts.length && rem > 0; i++) { const k = Math.min(1, rem / seg[i - 1]); tip = [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; d += ` L${tip[0]},${tip[1]}`; rem -= seg[i - 1]; }
    s += stroke(d, '#c9302c', 12, 'stroke-dasharray="26 18"') + PROPS.whaleboat(tip[0], tip[1] - 10, .12, t, { water: false });
  }
  return s;
};
BG.ws_eye = (t, o = {}) => { // extreme close-up of the whale's eye in wrinkled grey skin
  let s = rect(-200, -200, W + 400, H + 400, '#4d5866');
  for (let i = 0; i < 14; i++) s += ell(540, 900, 160 + i * 70, 80 + i * 45, 'none', `stroke="#3c4552" stroke-width="${8 - i * .3}" opacity=".7"`);
  for (let i = 0; i < 9; i++) s += stroke(`M${-100 + i * 150},${300 + (i % 3) * 500} l120,-40`, '#6b7686', 6, 'opacity=".5"');
  const open = o.open ?? 1;
  s += ell(540, 900, 260, 170 * open, '#fff', `stroke="#1d1b22" stroke-width="16"`);
  if (open > .15) s += circ(540 + (o.look || 0) * 40, 900, 110 * Math.min(1, open * 1.4), '#c8962a', 'stroke="#1d1b22" stroke-width="8"') + circ(540 + (o.look || 0) * 40, 900, 64 * Math.min(1, open * 1.4), '#141018') + circ(510 + (o.look || 0) * 40, 860, 20 * open, '#fff', 'opacity=".9"');
  s += path('M260,780 Q540,600 820,780', 'none', 'stroke="#3c4552" stroke-width="22"');
  s += rgrad('wseyev', [[0, '#000', 0], [1, '#000', .55]], .5, .47, .7) + rect(-200, -200, W + 400, H + 400, 'url(#wseyev)');
  return s;
};
BG.ws_black = () => rect(-200, -200, W + 400, H + 400, '#07050a');

// ---------- cast ----------
const OWEN = { outfit: 'sailor', hair: 'short', hairColor: '#7a4a26', hat: 'beanie', expr: 'neutral' };
const POLLARD = { outfit: 'captain', hair: 'short', hairColor: '#3b2a1e', beard: 'full', hat: 'captainhat' };
const CHARLES = { outfit: 'tunic', robe: '#4f8a5a', belt: '#2f4a36', hair: 'curly', hairColor: '#b5562a' };
const RAY = { outfit: 'tunic', robe: '#a8453a', belt: '#5a2a22', hair: 'shaggy', hairColor: '#3b2a1e', beard: 'full' };
const MOM = { outfit: 'homedress', hat: 'bonnet', hair: 'bob', hairColor: '#7a4a26' };
const BOATY = 1640; // feet line for people sitting/standing in the whaleboat

window.STORY = {
  title: 'The Shipwrecked Sailor',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    owen: OWEN,
    pollard: POLLARD,
    charles: CHARLES,
    ray: RAY,
    mom: MOM,
    sailorA: { outfit: 'sailor', hair: 'shaggy', hairColor: '#2a1d17', stripe: '#8a2a2a', scarf: '#2f4f8a' },
    sailorB: { outfit: 'tunic', robe: '#6a5a8a', hair: 'short', hairColor: '#1f1a1c', beard: 'full' },
    sailorC: { outfit: 'jacket', hair: 'bald', beard: 'full', hairColor: '#5a4030' },
    islA: { outfit: 'tunic', robe: '#e0a92e', belt: '#7a4a22', hair: 'long', skin: '#b9835a', props: ['flower'] },
    islB: { outfit: 'tunic', robe: '#c2342b', belt: '#7a4a22', hair: 'curly', skin: '#a8714a' },
  },
  captions: { skip: ['The Shipwrecked Sailor'], red: ['you have to live one', 'so cooked', 'black dot', 'Bring my boy home', 'giant whale', 'rams the ship', 'cannibals', 'Thousands of miles', 'nobody moves', 'the thing you feared', 'The black dot loses', "It's the dot", 'best friend', 'probably safe', "Where's my boy", 'Whaleship Essex'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Shipwrecked Sailor-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE SHIPWRECKED SAILOR', halo: true, bg: '#1d2a4f', char: { ...OWEN, pose: 'hold', props: ['oar'], oarRot: 160, expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout'], pattern: 'none', expr: 'scared', thin: .3 } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'worried' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Shipwrecked Sailor-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1600,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'owen', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['oar'], oarRot: 160, expr: 'scared',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['<span style="font-size:76px">THE</span><br><span style="font-size:112px">SHIPWRECKED</span>', 'SAILOR'], y: 1170, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're in a tiny boat", bg: 'ws_sea', bgo: { mood: 'dusk', hz: 1000 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [
        { id: 'pollard', x: 700, y: BOATY, s: 1.15, thin: .7, expr: 'sad', pose: 'hold', props: ['lothat'], look: -1, z: 1 },
        { id: 'owen', x: 340, y: BOATY + 10, s: 1.2, thin: .7, expr: 'worried', look: 1, z: 2, hands: [[-90, -125], [150, -170]],
          keys: [{ at: 'pulling', hands: [[-90, -125], [220, -230]] }, { at: 'paper', props: ['paperR'] }] }],
      front: (t) => PROPS.whaleboat(540, BOATY, 1.0, t, { waterCol: '#6a3f6e', waterCol2: '#c4808e' }),
      sfx: [{ at: 'paper', name: 'pop', gain: -8 }],
    },
    { at: 'One has a black dot', bg: 'ws_black', cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt, sh) => PROPS.bigPaper(540, 820, 1.25, (t - sh.R('black dot')) / .3) ,
      sfx: [{ at: 'black dot', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'But nobody will say', bg: 'ws_sea', bgo: { mood: 'dusk', hz: 1000 },
      cam: { s0: 1.05, s1: 1.12, oy: 1250 },
      actors: [
        { id: 'ray', x: 160, y: BOATY, s: 1.0, thin: .75, expr: 'sad', look: -1, z: 1 },
        { id: 'pollard', x: 900, y: BOATY, s: 1.05, thin: .75, expr: 'sad', look: 1, z: 1 },
        { id: 'charles', x: 380, y: BOATY + 10, s: 1.05, thin: .75, expr: 'worried', lookY: 1, z: 2 },
        { id: 'owen', x: 650, y: BOATY + 20, s: 1.12, thin: .7, expr: 'worried', z: 3, keys: [{ at: 'means', expr: 'scared' }, { at: 'means', look: -1, dur: .2 }] }],
      front: (t) => PROPS.whaleboat(540, BOATY, 1.0, t, { waterCol: '#6a3f6e', waterCol2: '#c4808e' }),
    },

    // ---------------- BACKSTORY ----------------
    { at: 'The Pacific Ocean', bg: 'ws_sea', bgo: { mood: 'day', hz: 1100, ship: { x: 560, y: 1230, s: 1.05 }, gulls: 4 }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      overlays: [{ type: 'location', title: 'PACIFIC OCEAN', sub: '1820', y: 170 }],
    },
    { at: "You're seventeen", bg: 'ws_deck', cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'owen', x: 470, y: 1700, s: 1.45, expr: 'happy', pose: 'hips', keys: [{ at: 'whaling', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'seventeen', text: 'AGE 17', size: 120, y: 190, until: 'called' }],
    },
    { at: 'called the Essex', bg: 'ws_sea', bgo: { mood: 'day', hz: 1150, gulls: 3 }, cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      back: (t) => PROPS.essex(540, 1300, 1.25, t, { name: true }),
      sfx: [{ at: 'Essex', name: 'ding', gain: -6 }],
    },
    { at: 'The captain is your cousin', bg: 'ws_deck', cam: { s0: 1.05, s1: 1.12, x1: -20 },
      actors: [
        { id: 'owen', x: 280, y: 1760, s: 1.25, expr: 'happy', look: 1, z: 1 },
        { id: 'pollard', x: 700, y: 1740, s: 1.45, expr: 'smug', pose: 'hips', z: 2, keys: [{ at: 'cousin', fx: 'nod', dur: .5 }] }],
    },
    { at: 'Your mom made him promise', bg: 'ws_town', trans: 'whip', dir: -1, cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'mom', x: 300, y: 1760, s: 1.4, expr: 'worried', pose: 'point', talk: true, z: 2, keys: [{ at: 'home$', talk: false }] },
        { id: 'pollard', x: 790, y: 1740, s: 1.35, expr: 'neutral', look: -1, flip: true, z: 1, keys: [{ at: 'home', expr: 'happy' }, { at: 'home', fx: 'nod', dur: .5 }] },
        { id: 'owen', x: 560, y: 1640, s: .95, expr: 'happy', z: 0 }],
      overlays: [{ type: 'bubble', at: 'Bring', text: 'BRING MY<br>BOY HOME', x: 330, y: 700 }],
    },

    // ---------------- THE WHALE ----------------
    { at: 'One morning', bg: 'ws_sea', bgo: { mood: 'day', hz: 1000 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      back: (t, lt) => PROPS.essex(820, 1080, .55, t),
      front: (t, lt) => PROPS.whale(330, 1240 + Math.max(0, 80 - lt * 80), 1.0, t, { flip: true }) + wsSea(t, 1320, '#2f7fa8', '#7cc0dd'),
    },
    { at: 'stares right at you', bg: 'ws_eye', bgo: { open: 1 }, cam: { s0: 1.0, s1: 1.18, oy: 900 },
      sfx: [{ at: 'stares', name: 'boom', gain: -8 }],
    },
    { at: 'It rams the ship', bg: 'ws_sea', bgo: { mood: 'day', hz: 1050 }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05, oy: 1100 },
      back: (t, lt, sh) => { const hit = sh.R('rams'); const k = clamp((t - hit + .4) / .4); return PROPS.essex(680, 1150, .9, t, { tilt: t > hit ? -8 * Math.exp(-(t - hit) * 2) + 4 : 0, hole: t > hit }) ; },
      front: (t, lt, sh) => { const hit = sh.R('rams'); const k = clamp((t - hit + .45) / .45); return PROPS.whale(lerp(-600, 40, Ease.in(k)), 1190, .8, t, { angry: true, flip: true }) + PROPS.splash(400, 1180, 1.1, (t - hit) / .7) + wsSea(t, 1270); },
      shakes: [{ at: 'rams', amp: 30, dur: .5 }],
      sfx: [{ at: 'rams', name: 'boom' }, { at: 'rams', name: 'thud', gain: -2 }],
    },
    { at: 'Then it comes back', bg: 'ws_sea', bgo: { mood: 'grey', hz: 1000 },
      cam: { s0: 1.0, s1: 1.15, oy: 1100 },
      back: (t) => PROPS.essex(820, 1080, .55, t, { hole: true, tilt: 6 }),
      front: (t, lt) => PROPS.whale(lerp(-500, 200, Ease.in(clamp(lt / 1.0))), 1200, 1.0, t, { flip: true, angry: true }) + PROPS.splash(680, 1180, .7, (lt - .9) / .6) + wsSea(t, 1290, '#3f5468', '#8a9cb0'),
      shakes: [{ at: 'more', amp: 30, dur: .5 }],
      sfx: [{ at: 'comes back', name: 'whoosh_big', gain: -4 }, { at: 'more', name: 'boom' }],
    },
    { at: 'Your ship is gone', bg: 'ws_sea', bgo: { mood: 'grey', hz: 1000 },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt) => PROPS.essex(560, 1080, .8, t, { sink: clamp(.3 + lt / 2.5) }),
      front: (t) => wsSea(t, 1150, '#3f5468', '#8a9cb0'),
      sfx: [{ at: 'gone', name: 'sad', gain: -4 }],
    },
    { at: 'Twenty men', bg: 'ws_sea', bgo: { mood: 'grey', hz: 900 },
      cam: { s0: 1.0, s1: 1.08 },
      front: (t) => PROPS.whaleboat(250, 1150, .32, t, { waterCol: '#3f5468', waterCol2: '#8a9cb0' }) + PROPS.whaleboat(820, 1260, .38, t, { waterCol: '#3f5468', waterCol2: '#8a9cb0' }) + PROPS.whaleboat(540, 1650, .6, t, { waterCol: '#3f5468', waterCol2: '#8a9cb0' }),
      actors: [
        ...[160, 250, 340].map((x, i) => ({ id: ['sailorA', 'sailorB', 'sailorC'][i], x, y: 1150, s: .36, expr: 'worried', seed: i })),
        { id: 'pollard', x: 720, y: 1260, s: .42, expr: 'worried' }, { id: 'owen', x: 830, y: 1260, s: .42, expr: 'scared' }, { id: 'charles', x: 930, y: 1260, s: .42, expr: 'worried' },
        ...[400, 540, 680].map((x, i) => ({ id: ['sailorC', 'ray', 'sailorA'][i], x, y: 1650, s: .62, expr: 'worried', seed: i + 5 }))],
      overlays: [{ type: 'label', at: 'Twenty', text: '20 MEN', size: 120, y: 190, until: 'Three' }, { type: 'label', at: 'Three', text: '3 TINY BOATS', size: 110, y: 190 }],
    },

    // ---------------- THE CHOICE ----------------
    { at: 'The closest islands', bg: 'ws_black', trans: 'whip', cam: { s0: 1.0, s1: 1.05, oy: 700 },
      back: (t, lt, sh) => BG.ws_map(t, { near: (t - sh.R('right there')) / .5 }),
      sfx: [{ at: 'right there', name: 'whoosh', gain: -8 }],
    },
    { at: 'But everyone says', bg: 'ws_black', cam: { s0: 1.15, s1: 1.25, oy: 650, ox: 380 },
      back: (t, lt, sh) => BG.ws_map(t, { near: 1, skull: (t - sh.R('cannibals')) / .3, cross: (t - sh.R('cannibals$')) / .2 }),
      sfx: [{ at: 'cannibals', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'So you row the other way', bg: 'ws_black', cam: { s0: 1.0, s1: 1.04, oy: 960 },
      back: (t, lt, sh) => BG.ws_map(t, { skull: 1, cross: 1, route: lt / 1.4 }),
      sfx: [{ at: 'other way', name: 'whoosh', gain: -6 }],
    },
    { at: 'Thousands of miles', bg: 'ws_sea', bgo: { mood: 'hot', hz: 1000 }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [
        { id: 'charles', x: 330, y: BOATY, s: 1.1, thin: .3, expr: 'grimace', pose: 'hold', props: ['oar'], oarRot: 35, z: 1, keys: [{ at: 0.1, headRot: -4 }] },
        { id: 'owen', x: 720, y: BOATY + 10, s: 1.15, thin: .3, expr: 'grimace', pose: 'hold', props: ['oar'], oarRot: 35, z: 2 }],
      front: (t) => PROPS.whaleboat(540, BOATY, 1.0, t, { waterCol: '#3d8fa8', waterCol2: '#a8dce0' }),
    },
    { at: 'One cup of water', bg: 'ws_sea', bgo: { mood: 'hot', hz: 1000 },
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'owen', x: 540, y: 1820, s: 1.5, thin: .4, expr: 'worried', pose: 'hold', hands: [[-90, -125], [40, -150]], props: ['cup'], water: .2, sweat: true,
        keys: [{ at: 'tongue', expr: 'sick' }, { at: 'swells', fx: 'squash', dur: .4 }] }],
      overlays: [{ type: 'poster', at: 'One cup', lines: [['ONE CUP', 'w'], ['A DAY', 'r']], y: 140, until: 'tongue' }],
      sfx: [{ at: 'water', name: 'pop', gain: -8 }, { at: 'swells', name: 'squish', gain: -4 }],
    },
    { at: 'After a month', bg: 'ws_island', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'owen', x: 330, y: 1720, s: 1.2, thin: .55, expr: 'happy', pose: 'armsUp', keys: [{ at: 'island', fx: 'hop', dur: .35, amp: 50 }] },
        { id: 'charles', x: 760, y: 1700, s: 1.15, thin: .55, expr: 'happy', pose: 'armsUp', keys: [{ at: 'island', fx: 'hop', dur: .35, amp: 50 }] }],
      overlays: [{ type: 'day', at: 'After', from: 1, to: 30, countDur: .8, y: 140 }],
      sfx: [{ at: 'island', name: 'fanfare', gain: -6 }],
    },
    { at: 'In one week', bg: 'ws_island',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'owen', x: 330, y: 1720, s: 1.2, thin: .5, expr: 'happy', pose: 'chew', chew: true, props: ['egg'] },
        { id: 'charles', x: 760, y: 1700, s: 1.15, thin: .5, expr: 'happy', pose: 'chew', chew: true }],
      back: (t, lt, sh) => t > sh.R('everything') ? rect(-200, -200, W + 400, 1300, '#9a8a5a', `opacity="${.35 * clamp((t - sh.R('everything')) / .5)}"`) : '',
      overlays: [{ type: 'day', at: 'In one week', from: 1, to: 7, countDur: 1.2, y: 140 }],
      sfx: [{ at: 'eat', name: 'squish', gain: -8 }],
    },
    { at: 'So you row back out', bg: 'ws_island', bgo: { empty: true },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'owen', x: 300, y: 1720, s: 1.2, thin: .6, expr: 'sad', pose: 'stand' },
        { id: 'charles', x: 760, y: 1700, s: 1.15, thin: .6, expr: 'sad', pose: 'stand' }],
      sfx: [{ at: 'row back', name: 'sad', gain: -6 }],
    },

    // ---------------- DESPERATION ----------------
    { at: 'A man dies', bg: 'ws_sea', bgo: { mood: 'dusk', hz: 1000 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [
        { id: 'sailorB', x: 250, y: BOATY, s: 1.0, thin: .7, expr: 'sad', pose: 'pray', z: 1 },
        { id: 'pollard', x: 820, y: BOATY, s: 1.05, thin: .7, expr: 'sad', pose: 'pray', z: 1, hat: null },
        { id: 'owen', x: 530, y: BOATY + 10, s: 1.1, thin: .7, expr: 'sad', z: 2, keys: [{ at: 'sea', lookY: 1, dur: .3 }] }],
      front: (t, lt, sh) => PROPS.whaleboat(540, BOATY, 1.0, t, { waterCol: '#6a3f6e', waterCol2: '#c4808e' }) + PROPS.splash(140, BOATY + 120, .45, (t - sh.R('sea')) / .8),
      sfx: [{ at: 'sea', name: 'squish', gain: -8 }],
    },
    { at: 'Another man dies', bg: 'ws_sea', bgo: { mood: 'night', hz: 1000 }, music: null,
      cam: { s0: 1.05, s1: 1.14, oy: 1300 },
      actors: [
        { id: 'sailorB', x: 230, y: BOATY, s: 1.0, thin: .8, expr: 'neutral', z: 1, keys: [{ at: 'nobody', look: 1, dur: .3 }] },
        { id: 'pollard', x: 850, y: BOATY, s: 1.05, thin: .8, expr: 'neutral', z: 1, keys: [{ at: 'nobody', look: -1, dur: .3 }] },
        { id: 'owen', x: 540, y: BOATY + 10, s: 1.1, thin: .8, expr: 'worried', z: 2, keys: [{ at: 'moves', look: -1, dur: .2 }, { at: 'moves$+0.2', look: 1, dur: .2 }] }],
      front: (t) => PROPS.whaleboat(540, BOATY, 1.0, t, { waterCol: '#16294f', waterCol2: '#3d5f94', still: true }),
      sfx: [{ at: 'moves', name: 'gong', gain: -12 }],
    },
    { at: 'You rowed away from cannibals', bg: 'ws_black', music: 'dark',
      back: (t) => BG.ws_map(t, { skull: 1, route: 1 }),
      cam: { s0: 1.2, s1: 1.3, oy: 800, ox: 450 },
    },
    { at: "Now, you're the thing", bg: 'ws_sea', bgo: { mood: 'red', hz: 1100 }, trans: 'flash',
      cam: { s0: 1.25, s1: 1.4, oy: 1050 },
      back: (t) => PROPS.skull(540, 520, 2.6).replace('<g ', '<g opacity=".18" '),
      actors: [{ id: 'owen', x: 540, y: 1900, s: 1.6, thin: .85, expr: 'grimace', shiver: 1.5 }],
      sfx: [{ at: 'feared', name: 'boom', gain: -6 }],
    },

    // ---------------- THE LOTS ----------------
    { at: 'Four of you left', bg: 'ws_sea', bgo: { mood: 'dusk', hz: 1000 },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'ray', x: 160, y: BOATY, s: 1.0, thin: .85, expr: 'sick', z: 1 },
        { id: 'pollard', x: 900, y: BOATY, s: 1.05, thin: .85, expr: 'sad', z: 1 },
        { id: 'charles', x: 380, y: BOATY + 10, s: 1.05, thin: .85, expr: 'sad', z: 2 },
        { id: 'owen', x: 650, y: BOATY + 20, s: 1.1, thin: .85, expr: 'sad', z: 3 }],
      front: (t) => PROPS.whaleboat(540, BOATY, 1.0, t, { waterCol: '#6a3f6e', waterCol2: '#c4808e' }),
      overlays: [{ type: 'label', at: 'Four', text: '4 LEFT', size: 130, y: 190 }],
    },
    { at: 'So you make one rule', bg: 'ws_sea', bgo: { mood: 'dusk', hz: 1000 },
      cam: { s0: 1.15, s1: 1.22, oy: 1250 },
      actors: [{ id: 'pollard', x: 540, y: BOATY + 120, s: 1.3, thin: .85, expr: 'sad', pose: 'hold', props: ['lothat'] }],
      front: (t) => PROPS.whaleboat(540, BOATY + 120, 1.0, t, { waterCol: '#6a3f6e', waterCol2: '#c4808e' }),
      overlays: [{ type: 'poster', at: 'Draw lots', lines: [['BLACK DOT', 'w'], ['LOSES', 'r']], y: 130 }],
    },
    { at: 'You open yours', bg: 'ws_sea', bgo: { mood: 'red', hz: 1100 },
      cam: { s0: 1.25, s1: 1.32, oy: 1000 },
      actors: [{ id: 'owen', x: 540, y: 1880, s: 1.55, thin: .85, expr: 'worried', pose: 'hold', props: ['paper'], dot: 0, hands: [[-80, -110], [80, -110]],
        keys: [{ at: "It's the dot", dot: 1 }, { at: 'dot', expr: 'shocked' }, { at: 'dot', fx: 'shake', dur: .4, amp: 10 }] }],
      shakes: [{ at: 'dot', amp: 14, dur: .3 }],
      sfx: [{ at: 'dot', name: 'reveal_hit', gain: -2 }],
    },
    { at: 'Your cousin begs', bg: 'ws_sea', bgo: { mood: 'dusk', hz: 1000 },
      cam: { s0: 1.1, s1: 1.16, oy: 1250 },
      actors: [
        { id: 'pollard', x: 330, y: BOATY + 40, s: 1.2, thin: .85, expr: 'sad', pose: 'armsUp', talk: true, look: 1, z: 1, keys: [{ at: 'place$', talk: false }] },
        { id: 'owen', x: 760, y: BOATY + 60, s: 1.2, thin: .85, expr: 'sad', look: -1, z: 2, keys: [{ at: 'You say no', fx: 'nod', dur: .7 }, { at: 'no', expr: 'serene' }] }],
      front: (t) => PROPS.whaleboat(540, BOATY + 40, 1.0, t, { waterCol: '#6a3f6e', waterCol2: '#c4808e' }),
      overlays: [{ type: 'bubble', at: 'take your place', until: 'You say', text: 'TAKE ME<br>INSTEAD!', x: 330, y: 760 }],
    },
    { at: 'They draw again', bg: 'ws_sea', bgo: { mood: 'dusk', hz: 1000 },
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [
        { id: 'ray', x: 160, y: BOATY, s: 1.0, thin: .85, expr: 'worried', z: 1, look: 1 },
        { id: 'pollard', x: 900, y: BOATY, s: 1.05, thin: .85, expr: 'worried', z: 1, look: -1 },
        { id: 'charles', x: 540, y: BOATY + 10, s: 1.1, thin: .85, expr: 'worried', pose: 'hold', props: ['paper'], dot: 0, hands: [[-80, -110], [80, -110]], z: 2,
          keys: [{ at: "It's your best", dot: 1 }, { at: 'best friend', expr: 'shocked' }, { at: 'Charles', fx: 'shake', dur: .4, amp: 10 }] }],
      front: (t) => PROPS.whaleboat(540, BOATY, 1.0, t, { waterCol: '#6a3f6e', waterCol2: '#c4808e' }),
      sfx: [{ at: 'best friend', name: 'reveal_hit', gain: -4 }],
    },
    { at: "He's shaking", bg: 'ws_sea', bgo: { mood: 'red', hz: 1100 },
      cam: { s0: 1.3, s1: 1.4, oy: 1000 },
      actors: [{ id: 'charles', x: 540, y: 1900, s: 1.6, thin: .85, expr: 'sad', shiver: 3, keys: [{ at: "can't even", look: -1, headRot: -12, dur: .4 }] }],
    },
    { at: 'So you lay your head', bg: 'ws_sea', bgo: { mood: 'red', hz: 1100 },
      cam: { s0: 1.15, s1: 1.28, oy: 1300 },
      actors: [{ id: 'owen', x: 480, y: BOATY + 160, s: 1.35, thin: .85, pose: 'seated', expr: 'sad', rot: 0,
        keys: [{ at: 'head', rot: 28, x: 560, dur: 1.0 }, { at: 'side', expr: 'sleep' }] }],
      front: (t) => PROPS.whaleboat(600, BOATY + 160, 1.15, t, { waterCol: '#5a1622', waterCol2: '#b4504a', still: true }),
    },
    // cut away: tiny boat on the horizon, offscreen shot, the gulls scatter
    { at: 'boat$+0.3', bg: 'ws_sea', bgo: { mood: 'red', hz: 1150, sunY: 1100 }, trans: 'fade', music: null, autoSfx: false, capY: 1560,
      cam: { s0: 1.0, s1: 1.03 },
      front: (t, lt) => {
        let s = PROPS.whaleboat(540, 1180, .14, t, { water: false, col: '#1b1020' });
        const k = lt - .45; // gulls burst up from the water after the shot
        for (let i = 0; i < 7; i++) { const a = -Math.PI * (.2 + .6 * i / 6); const r = k > 0 ? k * 520 : 0; s += g(stroke(`M-46,${Math.sin(t * 12 + i) * 16} Q-24,-16 0,0 Q24,-16 46,${Math.sin(t * 12 + i) * 16}`, '#1b1020', 8), `translate(${540 + Math.cos(a) * r},${1100 + Math.sin(a) * r * .8}) scale(.5)`); }
        return s;
      },
      sfx: [{ at: .45, name: 'boom', gain: -10 }],
    },

    // ---------------- AFTERMATH ----------------
    { at: 'Weeks later', bg: 'ws_sea', bgo: { mood: 'day', hz: 1000, gulls: 3 }, music: 'dark', trans: 'fade',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      back: (t, lt) => PROPS.essex(lerp(1100, 860, clamp(lt / 2)), 1080, .45, t),
      actors: [
        { id: 'charles', x: 380, y: BOATY, s: 1.05, thin: 1, expr: 'sleep', z: 1, keys: [{ at: 'finds', expr: 'sad' }] },
        { id: 'pollard', x: 700, y: BOATY, s: 1.1, thin: 1, expr: 'sleep', z: 1, keys: [{ at: 'finds', expr: 'sad' }] }],
      front: (t) => PROPS.whaleboat(540, BOATY, 1.0, t),
      sfx: [{ at: 'finds', name: 'little_bell', gain: -6 }],
    },
    { at: 'And those islands', bg: 'ws_paradise', music: 'wonder', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'islA', x: 360, y: 1700, s: 1.2, expr: 'happy', pose: 'wave' },
        { id: 'islB', x: 730, y: 1690, s: 1.2, expr: 'happy', pose: 'wave', flip: true }],
      overlays: [{ type: 'label', at: 'probably safe', text: 'SAFE', size: 160, y: 190 }],
      sfx: [{ at: 'safe', name: 'ding', gain: -4 }],
    },
    { at: 'Your cousin goes home', bg: 'ws_town', bgo: { mood: 'grey', ship: false }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'pollard', x: 540, y: 1760, s: 1.4, thin: .7, expr: 'sad', lookY: 1 }],
    },
    { at: 'Your mom is waiting', bg: 'ws_door', cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'mom', x: 620, y: 1420, s: 1.35, expr: 'happy', z: 1, keys: [{ at: 'door', look: -1, dur: .3 }] }],
    },
    { at: 'She has one question', bg: 'ws_door', cam: { s0: 1.3, s1: 1.42, oy: 1000 },
      actors: [
        { id: 'mom', x: 620, y: 1420, s: 1.35, expr: 'worried', look: -1, talk: false, z: 1, keys: [{ at: "Where's", talk: true }, { at: 'boy$', talk: false }, { at: 'boy$', expr: 'sad' }] },
        { id: 'pollard', x: 240, y: 1960, s: 1.4, thin: .7, expr: 'sad', lookY: 1, z: 2 }],
      capY: 1170,
      overlays: [{ type: 'bubble', at: "Where's", text: "WHERE'S<br>MY BOY?", x: 760, y: 560 }],
      sfx: [{ at: 'boy', name: 'sad', gain: -4 }],
    },
    { at: 'This is based on a true story', bg: 'ws_sea', bgo: { mood: 'night', hz: 1150 }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.15, oy: 1150 },
      back: (t) => PROPS.whaleboat(380, 1210, .3, t, { water: false, col: '#2a2030' }) + g(path('M0,0 Q-20,-120 -160,-170 Q-60,-150 0,-100 Q60,-150 160,-170 Q20,-120 0,0Z', '#2a3448', 'stroke="#121a2a" stroke-width="8"'), `translate(760,${1190 - Math.sin(t) * 10})`),
    },
    { at: 'Just look up', bg: 'ws_black',
      back: (t, lt, sh) => BG.ws_eye(t, { open: lerp(.05, 1, Ease.back(clamp((t - sh.R('Essex$+0.35')) / .3))) }),
      cam: { s0: 1.05, s1: 1.15, oy: 900 },
      overlays: [{ type: 'search', at: 'Just look', text: 'WHALESHIP ESSEX', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Essex$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};

