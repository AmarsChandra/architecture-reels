// THE STOMACH WINDOW (stomach_window) — storyboard.
// Alexis St. Martin, voyageur shot in the stomach at Mackinac Island (1822); Dr. William Beaumont
// studied digestion through the hole that never closed. All episode art lives here (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const SW_NAVY = '#2c3f7a', SW_GOLD = '#f2c230', SW_GOLD_D = '#b88a12';

// ---- hats: voyageur tuque, top hat ----
const _hatSW = hat;
hat = (o, r) => {
  if (o.hat === 'tuque') {
    const c = o.tuqueCol || '#d1352b', cd = shade(c, -.3);
    let s = path(`M${-r * .98},${-r * .5} C${-r * 1.08},${-r * 1.55} ${r * .45},${-r * 1.95} ${r * 1.2},${-r * 1.3} Q${r * 1.58},${-r * .98} ${r * 1.42},${-r * .45} L${r * 1.2},${-r * .5} Q${r * 1.12},${-r * .92} ${r * .92},${-r * .9} L${r * .98},${-r * .5}Z`, c, `stroke="${cd}" stroke-width="5"`);
    s += stroke(`M${-r * .5},${-r * .8} Q${-r * .3},${-r * 1.35} ${r * .3},${-r * 1.45}`, '#fff', 7, 'opacity=".18"');
    s += rect(-r * 1.04, -r * .66, r * 2.08, r * .3, '#2f5fa8', `rx="10" stroke="#1d3d70" stroke-width="5"`);
    for (let i = -3; i <= 3; i++) s += path(`M${i * r * .28},${-r * .62} l${r * .09},${r * .11} l${-r * .09},${r * .11} l${-r * .09},${-r * .11}Z`, SW_GOLD);
    for (let i = 0; i < 5; i++) s += stroke(`M${r * 1.32},${-r * .5} L${r * (1.2 + i * .06)},${-r * .12}`, SW_GOLD, 7);
    s += circ(r * 1.32, -r * .5, r * .1, SW_GOLD_D);
    return s;
  }
  if (o.hat === 'tophat') return rect(-r * 1.05, -r * .78, r * 2.1, r * .18, '#1d1b22', 'rx="8"') + rect(-r * .66, -r * 1.95, r * 1.32, r * 1.22, '#26232c', 'stroke="#111" stroke-width="5"') + rect(-r * .66, -r * 1.0, r * 1.32, r * .2, '#5a3a3a') + rect(-r * .5, -r * 1.85, r * .16, r * .8, '#fff', 'opacity=".12"');
  if (o.hat === 'bonnet') return path(`M${-r * 1.15},${r * .1} Q${-r * 1.28},${-r * 1.3} 0,${-r * 1.3} Q${r * 1.28},${-r * 1.3} ${r * 1.15},${r * .1} Q${r * .95},${-r * .9} 0,${-r * .92} Q${-r * .95},${-r * .9} ${-r * 1.15},${r * .1}Z`, o.hatCol || '#f1e4c8', `stroke="${shade(o.hatCol || '#f1e4c8', -.3)}" stroke-width="5"`) + stroke(`M${-r * 1.05},${r * .15} Q0,${r * 1.2} ${r * 1.05},${r * .15}`, o.ribbon || '#3f6fb5', 8, 'opacity=".85"');
  return _hatSW(o, r);
};

// ---- beards: sideburns / mustache ----
const _beardSW = beard;
beard = (o, r) => {
  const hc = o.hairColor || '#3b2a1e';
  if (o.beard === 'sideburns') return path(`M${-r * 1.0},${-r * .2} Q${-r * 1.02},${r * .45} ${-r * .72},${r * .62} L${-r * .78},${-r * .2}Z`, hc) + path(`M${r * 1.0},${-r * .2} Q${r * 1.02},${r * .45} ${r * .72},${r * .62} L${r * .78},${-r * .2}Z`, hc);
  if (o.beard === 'mustache') return path(`M0,${r * .3} Q${-r * .3},${r * .2} ${-r * .56},${r * .4} Q${-r * .3},${r * .48} 0,${r * .38} Q${r * .3},${r * .48} ${r * .56},${r * .4} Q${r * .3},${r * .2} 0,${r * .3}Z`, hc);
  return _beardSW(o, r);
};

// ---- glasses ----
const _headSW = head;
head = o => {
  let s = _headSW(o);
  if (o.glasses) {
    const r = 100, ex = r * .38, ey = -r * .08;
    s += circ(-ex, ey, 31, '#fff', 'opacity=".18"') + circ(ex, ey, 31, '#fff', 'opacity=".18"');
    s += circ(-ex, ey, 31, 'none', `stroke="${SW_GOLD_D}" stroke-width="6"`) + circ(ex, ey, 31, 'none', `stroke="${SW_GOLD_D}" stroke-width="6"`);
    s += stroke(`M${-ex + 30},${ey - 4} Q0,${ey - 16} ${ex - 30},${ey - 4} M${-ex - 31},${ey - 4} L${-r * .98},${ey - 14} M${ex + 31},${ey - 4} L${r * .98},${ey - 14}`, SW_GOLD_D, 5);
  }
  return s;
};

// ---- the hole (drawn on the body) ----
function holeSvg(o) {
  const x = -10, y = -232;
  if (o.window) { // the twist: a glowing little window in your stomach
    const k = .8 + .2 * Math.sin((o.t || 0) * 4);
    return circ(x, y, 90, '#fff3b0', `opacity="${.25 * k}"`) + rect(x - 44, y - 44, 88, 88, '#ffe27a', 'stroke="#7a4a22" stroke-width="12" rx="6"') + stroke(`M${x},${y - 44} L${x},${y + 44} M${x - 44},${y} L${x + 44},${y}`, '#7a4a22', 9) + rect(x - 34, y - 34, 26, 26, '#fff', 'opacity=".55"');
  }
  let s = ell(x, y, 36, 31, '#e8908a', 'stroke="#9a4a46" stroke-width="5"') + ell(x, y + 2, 24, 20, '#2a0c10') + ell(x - 6, y - 4, 10, 6, '#5a1a22');
  if (o.flap) s += path(`M${x - 36},${y - 4} Q${x},${y - 46} ${x + 36},${y - 4} Q${x},${y - 18} ${x - 36},${y - 4}Z`, shade(o.skin || SKIN, -.1), `stroke="${shade(o.skin || SKIN, -.35)}" stroke-width="4"`);
  return s;
}

// ---- outfits ----
OUTFITS.voyageur = { robe: '#f1ece1', belt: '#c9302c', collar: '#f1ece1' };
OUTFITS.armycoat = { robe: SW_NAVY, belt: '#1d2a55', collar: '#f6f2e8' };
OUTFITS.oldsuit = { robe: '#2f3240', belt: '#2f3240', collar: '#f5f5f5' };
const _bodySW = body;
body = o => {
  const out = o.outfit;
  let s = _bodySW(out === 'oldsuit' ? { ...o, outfit: 'suit' } : o);
  const top = -300, bot = -14;
  if (out === 'voyageur') {
    const vc = o.vest || '#2f5fa8';
    s = _bodySW({ ...o, robe: o.robe || '#f1ece1' });
    // open vest panels
    const vest = (sd) => path(`M${sd * 70},${top + 18} Q${sd * 70},${top} ${sd * 50},${top} L${sd * 34},${top} L${sd * 46},${top + 128} L${sd * 82},${top + 128} Z`, vc, `stroke="${shade(vc, -.3)}" stroke-width="5"`);
    const hands = handPositions(o);
    s += vest(-1) + vest(1);
    // sash fringe
    s += stroke(`M${-50},${top + 160} L${-60},${top + 230} M${-38},${top + 160} L${-44},${top + 236} M${-26},${top + 160} L${-28},${top + 226}`, '#c9302c', 9);
    s += stroke(`M${-70},${top + 140} L${70},${top + 140} M${-70},${top + 152} L${70},${top + 152}`, SW_GOLD, 4, 'opacity=".8"');
    // leggings
    s += rect(-70, -70, 140, 56, '#6b4a2a', 'rx="10"');
    // redraw arms on top so the vest doesn't cover them
    const sw = 72 * (1 - (o.thin || 0) * .22);
    s += arm([-sw + 8, top + 34], hands[0], '#f1ece1', shade(o.skin || SKIN, -(o.thin || 0) * .35)) + arm([sw - 8, top + 34], hands[1], '#f1ece1', shade(o.skin || SKIN, -(o.thin || 0) * .35));
  }
  if (out === 'armycoat') {
    s += path(`M-30,${top} L0,${top + 70} L30,${top}Z`, '#f6f2e8') + rect(-50, top - 6, 100, 24, SW_NAVY, `rx="8" stroke="${SW_GOLD}" stroke-width="4"`);
    for (const bx of [-24, 24]) for (let i = 0; i < 5; i++) s += circ(bx, top + 90 + i * 36, 8, SW_GOLD, `stroke="${SW_GOLD_D}" stroke-width="3"`);
    for (const sd of [-1, 1]) s += g(ell(0, 0, 40, 16, SW_GOLD, `stroke="${SW_GOLD_D}" stroke-width="4"`) + [-24, -12, 0, 12, 24].map(i => stroke(`M${i},8 L${i},26`, SW_GOLD, 5)).join(''), `translate(${sd * 70},${top + 10}) rotate(${sd * 10})`);
  }
  if (o.hole || o.window) s += holeSvg(o);
  return s;
};

// ---- seated hero keeps the hole too ----
const _seatedSW = seatedBody;
seatedBody = o => {
  let s = _seatedSW(o.outfit === 'voyageur' ? { ...o, robe: '#f1ece1', belt: '#c9302c', collar: '#f1ece1' } : o);
  if (o.outfit === 'voyageur' && (o.hole || o.window)) s += g(holeSvg(o), 'translate(0,20)');
  return s;
};

// ---- food on strings ----
function foodSvg(kind, s = 1) {
  let f = '';
  if (kind === 'beef') f = path('M-42,-20 Q-30,-40 10,-34 Q46,-30 44,0 Q40,30 0,30 Q-46,30 -46,4Z', '#c23a3a', 'stroke="#7a1f1f" stroke-width="5"') + stroke('M-30,-8 Q0,-24 30,-6', '#f6e3d3', 8) + circ(14, 10, 7, '#f6e3d3');
  else if (kind === 'bread') f = path('M-46,14 Q-50,-30 0,-32 Q50,-30 46,14Z', '#d9a35a', 'stroke="#8a5a2a" stroke-width="5"') + stroke('M-22,-18 l10,12 M0,-22 l10,12 M22,-18 l10,12', '#8a5a2a', 5);
  else if (kind === 'cabbage') f = circ(0, 0, 38, '#7ec45a', 'stroke="#3b7a2e" stroke-width="5"') + stroke('M0,-36 Q-14,0 0,36 M-30,-20 Q-6,0 -26,26 M30,-20 Q6,0 26,26', '#4f9a3a', 4);
  else if (kind === 'nub') f = path('M-16,-10 Q0,-20 14,-8 Q20,10 0,14 Q-20,12 -16,-10Z', '#8a5a4a', 'stroke="#5a2f22" stroke-width="4"');
  return g(f, `scale(${s})`);
}
// string from (hx,hy) to food at (fx,fy); food drawn unless kind falsy
function stringFood(hx, hy, fx, fy, kind, s = 1) {
  const mx = (hx + fx) / 2, my = Math.max(hy, fy) + 40;
  let o = stroke(`M${hx},${hy} Q${mx},${my} ${fx},${fy}`, '#5a4a3a', 7) + stroke(`M${hx},${hy} Q${mx},${my} ${fx},${fy}`, '#f4f1ea', 3.5);
  if (kind && s > 0) o += g(foodSvg(kind, s), `translate(${fx},${fy + 30 * s})`);
  return o;
}
const holeAt = (x, y, s) => [x - 10 * s, y - 232 * s];

// ---- held props ----
const _propsSW = propsSvg;
propsSvg = (o, front) => {
  let s = _propsSW(o, front);
  if (!front) return s;
  const P = o.props || [];
  const [hx, hy] = handPositions(o)[1];
  const [lx, ly] = handPositions(o)[0];
  if (P.includes('musket')) s += g(rect(-8, -330, 14, 300, '#6e7782', 'rx="4"') + path('M-14,-40 L14,-40 L22,80 Q0,100 -22,80Z', '#7a4a22', 'stroke="#4a2a14" stroke-width="4"') + rect(-10, -60, 20, 30, '#4a2a14'), `translate(${hx},${hy}) rotate(${o.gunRot ?? -15})`);
  if (P.includes('axe')) s += g(rect(-8, -230, 16, 250, '#a0703f', 'rx="6" stroke="#6b4423" stroke-width="4"') + path('M0,-230 L60,-250 Q78,-200 60,-160 L0,-180Z', '#9aa5b1', 'stroke="#5a6470" stroke-width="5"'), `translate(${hx},${hy}) rotate(${o.axeRot ?? 0})`);
  if (P.includes('notebook')) s += g(rect(-70, -50, 140, 100, '#7a4a22', 'rx="6"') + rect(-62, -44, 124, 88, '#f6efdc') + [0, 1, 2].map(i => stroke(`M-50,${-24 + i * 22} L50,${-24 + i * 22}`, '#b8ad94', 4)).join(''), `translate(${lx + 20},${ly - 30}) rotate(-12)`);
  if (P.includes('quill')) s += g(path('M0,0 Q20,-80 60,-130 Q30,-60 6,4Z', '#f4f1ea', 'stroke="#b8b0a2" stroke-width="3"') + stroke('M0,0 L-8,24', '#2a1a10', 4), `translate(${hx},${hy})`);
  if (P.includes('vial')) s += g(rect(-14, -70, 28, 80, '#dff2f6', 'rx="10" stroke="#7aa8b8" stroke-width="4"') + rect(-11, -30, 22, 36, '#d9d27a', 'rx="8"') + rect(-12, -82, 24, 14, '#a0703f', 'rx="4"'), `translate(${hx},${hy - 20}) rotate(${o.vialRot ?? 0})`);
  if (P.includes('plate')) s += g(ell(0, 0, 90, 22, '#f4f1ea', 'stroke="#b8b0a2" stroke-width="5"') + ell(-14, -14, 40, 16, '#e8c45a', 'stroke="#a8823a" stroke-width="4"') + ell(30, -12, 22, 12, '#c0703a'), `translate(0,-120)`);
  if (P.includes('letter')) s += g(rect(-60, -40, 120, 80, '#f4eedc', 'stroke="#a8997a" stroke-width="5"') + stroke('M-60,-40 L0,6 L60,-40', '#a8997a', 4) + circ(0, 6, 12, '#b8302b'), `translate(${hx},${hy - 30}) rotate(-10)`);
  if (P.includes('telegram')) s += g(rect(-90, -60, 180, 120, '#f6efc8', 'stroke="#a8997a" stroke-width="5"') + `<text x="0" y="-22" text-anchor="middle" font-family="Anton" font-size="26" fill="#b8302b">TELEGRAM</text>` + [0, 1, 2].map(i => rect(-70, -6 + i * 20, 140, 7, '#b8ad94')).join(''), `translate(0,-200) rotate(-4)`);
  return s;
};

// ---- scene props ----
function canoeSvg(x, y, s = 1, t = 0, o = {}) {
  const bob = Math.sin(t * 2.4 + x) * 6;
  let c = path('M-420,-70 Q-430,-140 -390,-150 Q-360,-60 0,-50 Q360,-60 390,-150 Q430,-140 420,-70 Q380,40 0,44 Q-380,40 -420,-70Z', '#e8d6a8', 'stroke="#6b4423" stroke-width="8"');
  c += path('M-300,-50 L-250,-50 L-260,20 L-300,10Z', '#6b4423', 'opacity=".35"') + path('M120,-50 L180,-50 L170,30 L120,30Z', '#6b4423', 'opacity=".35"');
  c += stroke('M-400,-60 Q0,-30 400,-60', '#6b4423', 6);
  for (const sx of [-200, 0, 200]) c += stroke(`M${sx},-48 L${sx},30`, '#8a5a2a', 5, 'opacity=".6"');
  if (o.pelts) c += ell(240, -70, 90, 36, '#7a4a2a', 'stroke="#4a2a14" stroke-width="5"') + ell(300, -96, 60, 28, '#8a5a3a', 'stroke="#4a2a14" stroke-width="5"');
  return g(c, `translate(${x},${y + bob}) scale(${s})`);
}
function paddle(x, y, rot, s = 1) { return g(rect(-8, -260, 16, 300, '#a0703f', 'rx="6" stroke="#6b4423" stroke-width="4"') + ell(0, 80, 30, 70, '#c98a5a', 'stroke="#6b4423" stroke-width="5"'), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function smokePuff(x, y, k, s = 1) { if (k <= 0 || k >= 1) return ''; const r = 40 + k * 120; return g([[-1, 0], [1, -.3], [0, -.8], [.6, .6], [-.7, .7]].map(([a, b]) => circ(a * r * .6, b * r * .6, r * .55, '#eae6e0', `opacity="${(1 - k) * .9}"`)).join(''), `translate(${x},${y}) scale(${s})`); }
function jarSvg(x, y, s = 1, label = 'STOMACH') { return g(rect(-90, -220, 180, 220, '#dff2f6', 'rx="24" stroke="#7aa8b8" stroke-width="8" opacity=".9"') + rect(-100, -250, 200, 40, '#a0703f', 'rx="10" stroke="#6b4423" stroke-width="6"') + rect(-70, -140, 140, 60, '#f6efdc', 'stroke="#a8997a" stroke-width="4"') + `<text x="0" y="-98" text-anchor="middle" font-family="Anton" font-size="30" fill="#2a1a10">${label}</text>` + rect(-70, -200, 20, 150, '#fff', 'opacity=".4" rx="8"'), `translate(${x},${y}) scale(${s})`); }
function clockSvg(x, y, s, t, speed = 0) { const a = speed * t * 360; return g(rect(-70, -70, 140, 220, '#7a4a22', 'rx="14" stroke="#4a2a14" stroke-width="6"') + circ(0, 0, 56, '#f6efdc', 'stroke="#4a2a14" stroke-width="5"') + stroke(`M0,0 L${Math.sin(a * Math.PI / 180) * 40},${-Math.cos(a * Math.PI / 180) * 40}`, '#2a1a10', 6) + stroke(`M0,0 L${Math.sin(a / 12 * Math.PI / 180) * 26},${-Math.cos(a / 12 * Math.PI / 180) * 26}`, '#2a1a10', 8) + circ(0, 110, 18, SW_GOLD, `transform="rotate(${Math.sin(t * 4) * 20} 0 60)"`), `translate(${x},${y}) scale(${s})`); }
function contractSvg(x, y, s, k) { // k: 0..1 how much of the X is drawn
  let c = rect(-170, -220, 340, 440, '#f4eedc', 'stroke="#a8997a" stroke-width="7"') + `<text x="0" y="-150" text-anchor="middle" font-family="Anton" font-size="44" fill="#2a2530">CONTRACT</text>`;
  for (let i = 0; i < 6; i++) c += rect(-130, -110 + i * 34, 260, 10, '#b8ad94');
  c += stroke('M-130,150 L130,150', '#2a2530', 4);
  const a = clamp(k * 2), b = clamp(k * 2 - 1);
  if (a > 0) c += stroke(`M-50,90 L${-50 + 100 * a},${90 + 70 * a}`, '#1a1a2a', 14);
  if (b > 0) c += stroke(`M50,90 L${50 - 100 * b},${90 + 70 * b}`, '#1a1a2a', 14);
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function letterPile(x, y, n, t) { let s = ''; const R = rng(4); for (let i = 0; i < n; i++) { const px = (R() - .5) * 420, py = -R() * 60 - (i / Math.max(1, n)) * 120, rot = (R() - .5) * 50; s += g(rect(-60, -40, 120, 80, '#f4eedc', 'stroke="#a8997a" stroke-width="5"') + stroke('M-60,-40 L0,6 L60,-40', '#a8997a', 4) + circ(0, 6, 11, '#b8302b'), `translate(${x + px},${y + py}) rotate(${rot})`); } return s; }
function fallingFood(x, y, t, t0) { let s = ''; if (t < t0) return ''; for (let i = 0; i < 5; i++) { const q = ((t - t0) * 1.3 + i * .21) % 1; s += circ(x + i * 10 - 20 + q * 40, y + q * q * 420, 14 - i, ['#e8c45a', '#c0703a', '#f4f1ea'][i % 3], `opacity="${1 - q * .6}"`); } return s; }

// ---- backgrounds ----
function lakeWater(y, t, night) {
  let s = rect(-200, y, W + 400, H - y + 300, night ? '#1d3360' : '#3d86c0');
  for (let i = 0; i < 9; i++) { const yy = y + 40 + i * 110, off = Math.sin(t * 1.5 + i) * 30; s += stroke(`M${-100 + off},${yy} q60,-20 120,0 q60,20 120,0 M${500 + off},${yy + 50} q60,-20 120,0 q60,20 120,0`, night ? '#3a5590' : '#8cc6ea', 6, 'opacity=".6"'); }
  return s;
}
function fortSvg(x, y, s = 1) {
  let f = path('M-520,0 Q-420,-230 -120,-250 Q200,-260 520,-170 L520,0Z', '#5f9a4f') + path('M-520,0 Q-400,-180 -120,-200 Q200,-210 520,-120 L520,0Z', '#4f8a43');
  f += rect(-300, -360, 560, 120, '#f1ece1', 'stroke="#b8ad94" stroke-width="6"');
  for (let i = 0; i < 12; i++) f += rect(-300 + i * 48, -380, 26, 22, '#f1ece1', 'stroke="#b8ad94" stroke-width="4"');
  f += rect(-340, -470, 130, 130, '#f1ece1', 'stroke="#b8ad94" stroke-width="6"') + path('M-360,-470 L-275,-540 L-190,-470Z', '#8a4a2a', 'stroke="#5a2f1a" stroke-width="5"') + rect(-300, -430, 30, 30, '#2a1a10');
  f += stroke('M140,-360 L140,-560', '#5a4a3a', 7) + rect(140, -560, 120, 70, '#f4f1ea') + [0, 2, 4].map(i => rect(140, -560 + i * 14, 120, 7, '#c9302c')).join('') + rect(140, -560, 50, 35, '#2c3f7a');
  for (let i = 0; i < 7; i++) f += pine(-480 + i * 160, -150 - (i % 2) * 40, .55, i % 2 ? '#2f6b4f' : '#285c45');
  return g(f, `translate(${x},${y}) scale(${s})`);
}
BG.mack_lake = (t, o = {}) => {
  const px = o.px || 0, night = o.night;
  let s = night ? sky([[0, '#0e1430'], [.6, '#26305a'], [1, '#3a4a7a']]) : sky([[0, '#6fb2e6'], [.6, '#cfe8f4'], [1, '#f3ead2']]);
  if (night) { s += moon(800, 330, 90); const R = rng(2); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  else s += sun(830 + px * .1, 330, 120, '#ffe08a') + cloud(230 + px * .15, 360, 1, '#fff') + cloud(880 + px * .15, 560, .7, '#fff');
  s += lakeWater(1000, t, night);
  s += g(fortSvg(o.fortX ?? 380, 1040, o.fortS ?? .9), '', night ? 'opacity=".55"' : '');
  if (!o.water) { s += path('M-200,1350 Q540,1300 1280,1350 L1280,2200 L-200,2200Z', night ? '#5a5a6a' : '#e6d3a3') + path('M-200,1350 Q540,1300 1280,1350 L1280,1380 Q540,1330 -200,1380Z', night ? '#4a4a5a' : '#d1bb86'); }
  return s;
};
function logWall(col, y0 = -200, y1 = 1400) {
  let s = rect(-200, y0, W + 400, y1 - y0, col);
  for (let y = y0; y < y1; y += 90) s += rect(-200, y + 6, W + 400, 78, shade(col, .06), 'rx="36"') + stroke(`M-200,${y + 86} L1280,${y + 86}`, shade(col, -.35), 6) + stroke(`M-200,${y + 22} L1280,${y + 22}`, '#fff', 4, 'opacity=".12"');
  return s;
}
function plankFloor(y, col = '#7a4a2a') { let s = rect(-200, y, W + 400, 900, col) + rect(-200, y, W + 400, 18, shade(col, -.3)); for (let i = 0; i < 12; i++) s += stroke(`M${-200 + i * 130},${y + 18} L${-500 + i * 170},1920`, shade(col, -.25), 5, 'opacity=".7"'); return s; }
BG.post = (t, o = {}) => {
  let s = logWall('#a0683a');
  // shelves of pelts and blankets
  s += rect(60, 520, 960, 20, '#5a3420') + rect(60, 800, 960, 20, '#5a3420');
  const R = rng(3);
  for (let i = 0; i < 6; i++) s += path(`M${110 + i * 150},520 q-40,-60 0,-150 q60,-20 80,40 q10,70 -20,110Z`, ['#7a4a2a', '#8a5a3a', '#5a3a22'][i % 3], 'stroke="#3a2416" stroke-width="5"');
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) s += rect(100 + i * 150, 740 - k * 42, 120, 38, ['#c9302c', '#2f5fa8', '#f2c230', '#2e8b57', '#f1ece1'][(i + k) % 5], 'rx="6" stroke="#3a2416" stroke-width="4"');
  s += plankFloor(1350);
  // counter
  if (o.counter !== false) s += rect(-200, 1080, 700, 290, '#7a4a22', 'stroke="#4a2a14" stroke-width="8"') + rect(-200, 1060, 720, 34, '#a0703f', 'stroke="#4a2a14" stroke-width="6"');
  // barrel
  s += g(ell(0, -120, 90, 24, '#8a5a2a') + rect(-90, -120, 180, 240, '#a0703f', 'stroke="#5a3420" stroke-width="6"') + rect(-92, -80, 184, 16, '#5a5a5a') + rect(-92, 60, 184, 16, '#5a5a5a'), 'translate(940,1290)');
  return s;
};
BG.cabin = (t, o = {}) => {
  let s = logWall(o.wall || '#c08a52');
  // window with lake
  s += rect(620, 300, 340, 400, '#8cc6ea', 'stroke="#5a3420" stroke-width="18"') + rect(620, 560, 340, 140, '#3d86c0') + g(fortSvg(0, 0, .3), 'translate(790,575)') + stroke('M790,300 L790,700 M620,500 L960,500', '#5a3420', 12);
  // shelf with jars
  s += rect(40, 640, 480, 20, '#5a3420');
  for (let i = 0; i < 4; i++) s += g(rect(-40, -110, 80, 110, '#dff2f6', 'rx="14" stroke="#7aa8b8" stroke-width="5" opacity=".9"') + rect(-44, -124, 88, 20, '#a0703f', 'rx="5"') + rect(-30, -60, 60, 50, ['#d9d27a', '#c23a3a', '#7ec45a', '#d9a35a'][i], 'rx="8" opacity=".75"'), `translate(${100 + i * 120},640)`);
  if (o.clock !== false) s += clockSvg(140, 900, .9, t, o.clockSpeed || 0);
  s += plankFloor(1350, '#8a5a32');
  if (o.hearth) s += rect(560, 900, 420, 460, '#8a8a8a', 'stroke="#5a5a5a" stroke-width="8"') + rect(620, 1080, 300, 280, '#2a1a10') + ell(770, 1320, 110, 40, '#ff8a3a', `opacity="${.7 + .2 * Math.sin(t * 9)}"`) + ell(770, 1300, 60, 70, '#ffc04a', `opacity="${.7 + .2 * Math.sin(t * 13)}"`);
  return s;
};
function cabinHouse(x, y, s = 1, o = {}) {
  let h = '';
  for (let i = 0; i < 6; i++) h += rect(-230, -280 + i * 46, 460, 42, i % 2 ? '#8a5a32' : '#9a6a3a', 'rx="20" stroke="#5a3420" stroke-width="4"');
  h += path('M-270,-270 L0,-450 L270,-270Z', o.snow ? '#f4f6fb' : '#6a4a3a', `stroke="${o.snow ? '#c9d3ee' : '#3a2416'}" stroke-width="6"`);
  h += rect(-60, -170, 120, 170, '#5a3420', 'stroke="#3a2416" stroke-width="5"') + rect(110, -200, 90, 80, o.lit ? '#ffd56b' : '#cfe0e8', 'stroke="#3a2416" stroke-width="6"');
  h += rect(120, -480, 50, 140, '#7a7a7a');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function church(x, y, s = 1) {
  let c = rect(-150, -320, 300, 320, '#f1ece1', 'stroke="#b8ad94" stroke-width="6"') + path('M-170,-320 L0,-450 L170,-320Z', '#c9d3ee', 'stroke="#8a96b8" stroke-width="6"');
  c += rect(-50, -560, 100, 140, '#f1ece1', 'stroke="#b8ad94" stroke-width="6"') + path('M-60,-560 L0,-760 L60,-560Z', '#c9d3ee', 'stroke="#8a96b8" stroke-width="6"') + stroke('M0,-760 L0,-830 M-24,-800 L24,-800', '#8a96b8', 8);
  c += rect(-40, -150, 80, 150, '#5a3420') + circ(0, -240, 34, '#8cc6ea', 'stroke="#b8ad94" stroke-width="6"');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
BG.quebec = (t, o = {}) => {
  const night = o.night, summer = o.summer;
  let s = night ? sky([[0, '#0e1430'], [.6, '#26305a'], [1, '#3a4a7a']]) : summer ? sky([[0, '#f0a85a'], [.6, '#f6d29a'], [1, '#fbe8c0']]) : sky([[0, '#9fb6d6'], [.6, '#dfe6f0'], [1, '#f4f1ea']]);
  if (night) s += moon(820, 320, 90); else if (summer) s += sun(780, 420, 190, '#ffb347');
  const snow = summer ? null : '#f4f6fb';
  s += treeRow(1080, .9, ['#2f6b4f', '#285c45'], snow, 8, 9);
  s += church(830, 1180, .8);
  s += cabinHouse(260, 1200, .9, { snow: !summer, lit: night });
  s += ground(1180, summer ? '#8cbc5a' : '#eef1f8', summer ? '#a3d47e' : '#ffffff');
  if (!summer) s += particles(t, 'snow', 40, 4);
  return s;
};
BG.museum = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, 1500, '#3a2050');
  for (let i = 0; i < 9; i++) s += rect(-200 + i * 170, -200, 70, 1500, '#43255c');
  s += rect(330, 280, 420, 330, SW_GOLD, `stroke="${SW_GOLD_D}" stroke-width="10"`) + rect(355, 305, 370, 280, '#6a8aa8');
  s += g(circ(0, -20, 70, '#d9ae7f') + circ(-24, -26, 18, 'none', `stroke="${SW_GOLD_D}" stroke-width="5"`) + circ(24, -26, 18, 'none', `stroke="${SW_GOLD_D}" stroke-width="5"`) + path('M-90,120 Q0,40 90,120Z', SW_NAVY) + path('M-60,-60 Q0,-110 60,-60 Q30,-80 0,-80 Q-30,-80 -60,-60Z', '#7a5230'), 'translate(540,470)');
  const R = rng(1);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) s += rect(-200 + c * 170, 1300 + r * 100, 170, 100, (r + c) % 2 ? '#2a2a34' : '#d8d4cc');
  s += path('M440,-200 L640,-200 L1000,1700 L80,1700Z', '#fff6d8', 'opacity=".08"');
  return s;
};
BG.grave = (t, o = {}) => {
  const surf = 700;
  let s = sky([[0, '#0e1430'], [1, '#33507f']]) + moon(820, 260, 80);
  s += treeRow(surf - 10, .7, ['#1f4a3d', '#244f43'], null, 21, 10);
  s += rect(-200, surf, W + 400, 40, '#4f7a3a');
  for (const cx of [140, 380, 920]) s += rect(cx - 12, surf - 140, 24, 150, '#9a9488') + rect(cx - 50, surf - 110, 100, 24, '#9a9488');
  s += rect(-200, surf + 40, W + 400, H, '#5a3520');
  const R = rng(7); for (let i = 0; i < 30; i++) s += ell(R() * W, surf + 120 + R() * (H - surf), 10 + R() * 14, 7 + R() * 8, '#4a2a18', 'opacity=".8"');
  // the shaft
  s += rect(380, surf + 40, 320, 1040, '#3a2214');
  return s;
};

// ---- search bar: keep it on one line ----
const _searchSW = OVERLAY.search;
OVERLAY.search = (o, t) => _searchSW(o, t).replace('<div class="search" style="', '<div class="search" style="white-space:nowrap;font-size:80px;padding:14px 40px 14px 28px;');

// =====================================================================
// CAST
// =====================================================================
const HERO = { outfit: 'voyageur', hair: 'short', hairColor: '#2a1d17', hat: 'tuque', hole: true };
const OLD = { ...HERO, hairColor: '#e8e4dc', beard: 'full' };
const DOC = { outfit: 'armycoat', hair: 'short', hairColor: '#7a5230', beard: 'sideburns', glasses: true, skin: '#e3b88a' };
const WIFE = { outfit: 'dress', hair: 'updo', hairColor: '#3b2a1e', hat: 'bonnet', robe: '#2e8b57', pattern: 'none', belt: '#f4f1ea', collar: '#f4f1ea' };

window.STORY = {
  title: 'The Stomach Window',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    old: OLD,
    doc: DOC,
    clerk: { outfit: 'tunic', robe: '#7a5c3e', hair: 'short', hairColor: '#5a3a22', beard: 'full', skin: '#e0b48a', pattern: 'none' },
    trapper: { outfit: 'tunic', robe: '#8a6a44', belt: '#4a2a14', hair: 'shaggy', hat: 'cap', capColor: '#6b4a2a', beard: 'full', hairColor: '#3b2a1e', pattern: 'none' },
    wife: WIFE,
    kid1: { outfit: 'dress', hair: 'buns', robe: '#d6334a', pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c' },
    kid2: { outfit: 'voyageur', hair: 'short', hat: 'tuque', tuqueCol: '#2f5fa8', vest: '#c9302c' },
    osler: { outfit: 'oldsuit', hair: 'short', hairColor: '#3b2a1e', hat: 'tophat', beard: 'mustache', skin: '#e3b88a' },
    osler2: { outfit: 'oldsuit', robe: '#3a3a44', hair: 'short', hairColor: '#8a8a8a', hat: 'tophat', beard: 'full', skin: '#e0b48a' },
  },
  captions: { skip: ['The Stomach Window'], red: ['you have to live one', 'so cooked', 'hole in your stomach', 'lowering meat', 'tell you why', 'gun goes off', 'a day and a half', 'falls out of your side', 'never closes', 'silk string', "what's left", 'stomach juice', "You're free", 'he finds you', 'goes back in', 'Until he dies', 'the window', 'fifty eight', 'want your stomach', "You'll be killed", 'until you rot', 'eight feet deep', 'father of digestion', 'Alexis St. Martin'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Stomach Window-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE STOMACH WINDOW', halo: true, bg: '#6e1a1a', char: { ...HERO, expr: 'worried' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'tunic', hair: 'long', robe: '#2f8f83', belt: '#f2c230', expr: 'happy', props: ['flower'] } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, expr: 'grimace' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE BROKE EMPEROR', char: { outfit: 'armycoat', hair: 'short', beard: 'full', hat: 'tophat', expr: 'smug' } },
      { label: 'THE POOP MINER', char: { outfit: 'rags', hair: 'short', hat: 'straw', expr: 'sick' } },
      { label: 'THE SNOW EATER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#b98a5e' } },
      { label: 'THE POOP SPY', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'worried' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Stomach Window-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, expr: 'worried', keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      front: (t) => stringFood(700, 300, 528, 1150 - 232 * 1.15 - 70 + Math.sin(t * 2) * 10, 'beef', .9),
      overlays: [{ type: 'title', lines: ['THE STOMACH', 'WINDOW'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "There's a hole in your stomach", capY: 1740, bg: 'cabin', music: 'mischief',
      cam: { s0: 1.5, s1: 1.62, oy: 1380, ox: 520 },
      actors: [
        { id: 'hero', x: 520, y: 1800, s: 1.5, expr: 'worried', lookY: -1 },
        { id: 'doc', x: 1300, y: 1800, s: 1.5, expr: 'happy', hands: [[-170, -470], [90, -125]], keys: [{ at: 'doctor', x: 880, dur: .4, ease: 'out' }] }],
      front: (t, lt, sh) => {
        const t0 = sh.R('lowering'); if (t < t0) return '';
        const [hx0, hy0] = [880 - 170 * 1.5, 1800 - 470 * 1.5];
        const [fx, fy] = holeAt(520, 1800, 1.5);
        const q = Ease.inOut(clamp((t - t0) / 1.0));
        return stringFood(hx0, hy0, lerp(hx0 - 20, fx, q), lerp(hy0 + 120, fy - 30, q), 'beef', 1.1 * (1 - clamp((q - .85) / .15)));
      },
      sfx: [{ at: 'hole', name: 'reveal_hit', gain: -6 }, { at: 'into it', name: 'squish', gain: -4 }],
    },
    { at: 'On a string', capY: 1740, bg: 'cabin',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'hero', x: 360, y: 1780, s: 1.4, expr: 'grimace', keys: [{ at: 'pulls', fx: 'shake', dur: .4, amp: 10 }] },
        { id: 'doc', x: 820, y: 1780, s: 1.4, expr: 'happy', hands: [[-170, -470], [90, -125]], keys: [{ at: 'look', expr: 'smug' }] }],
      front: (t, lt, sh) => {
        const [hx, hy] = [820 - 170 * 1.4, 1780 - 470 * 1.4];
        const [fx, fy] = holeAt(360, 1780, 1.4);
        const q = Ease.out(clamp((t - sh.R('pulls')) / .6));
        return stringFood(hx, hy, lerp(fx, hx - 10, q), lerp(fy - 30, hy + 140, q), q > .2 ? 'beef' : null, .9 * q);
      },
      sfx: [{ at: 'pulls', name: 'squish' }, { at: 'look', name: 'pop', gain: -6 }],
    },
    { at: "But he won't tell you why", bg: 'cabin', bgo: { clock: false },
      cam: { s0: 1.25, s1: 1.33, oy: 1000 },
      actors: [
        { id: 'doc', x: 700, y: 1850, s: 1.55, expr: 'smug', props: ['notebook', 'quill'], hands: [[-60, -170], [40, -200]] },
        { id: 'hero', x: 180, y: 1880, s: 1.4, expr: 'worried', look: 1, keys: [{ at: 'why', expr: 'scared' }] }],
      sfx: [{ at: 'why', name: 'uhoh', gain: -8 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Michigan', bg: 'mack_lake', bgo: { water: true, fortX: 540, fortS: 1.0 }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 560, y: 1560, s: .7, expr: 'happy', hands: [[-110, -150], [100, -200]], keys: [{ at: 0, x: 380, dur: 2.2, ease: 'linear' }] }],
      front: (t, lt) => canoeSvg(560 - Math.min(lt, 2.2) * 82, 1600, .62, t, { pelts: true }) + paddle(620 - Math.min(lt, 2.2) * 82, 1380, 25 + Math.sin(t * 5) * 18, .7),
      overlays: [{ type: 'location', title: 'MICHIGAN', sub: '1822 · MACKINAC ISLAND', y: 170 }],
    },
    { at: "You're nineteen", bg: 'mack_lake', bgo: { water: true, fortX: 140, fortS: .7 },
      cam: { s0: 1.0, s1: 1.07 },
      actors: [{ id: 'hero', x: 520, y: 1600, s: 1.35, expr: 'happy', hands: [[-120, -160], [120, -230]], keys: [{ at: 'paddle', fx: 'hop', dur: .3, amp: 20 }] }],
      front: (t) => canoeSvg(540, 1680, 1.1, t, { pelts: true }) + paddle(700, 1300, 25 + Math.sin(t * 5) * 20, 1.2),
      overlays: [{ type: 'label', at: 'nineteen', until: 'paddle', text: 'AGE 19', size: 130, y: 220 }],
      particles: [],
      sfx: [{ at: 'paddle', name: 'whoosh', gain: -8 }],
    },
    { at: "You're at the trading post", bg: 'post', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'clerk', x: 200, y: 1500, s: 1.0, expr: 'happy', z: -1 },
        { id: 'hero', x: 560, y: 1800, s: 1.35, expr: 'happy' },
        { id: 'trapper', x: 900, y: 1820, s: 1.3, expr: 'neutral', props: ['musket'], gunRot: -150, hands: [[-90, -125], [-40, -160]], keys: [{ at: 'gun', expr: 'shocked' }] }],
    },
    { at: "And somebody's gun goes off", bg: 'post', trans: 'cut',
      cam: { s0: 1.2, s1: 1.25, oy: 1300 },
      actors: [
        { id: 'trapper', x: 860, y: 1820, s: 1.4, expr: 'shocked', props: ['musket'], gunRot: -105, hands: [[-60, -160], [-30, -170]], keys: [{ at: 'off', fx: 'shake', dur: .4, amp: 14 }] },
        { id: 'hero', x: 260, y: 1820, s: 1.4, expr: 'happy', keys: [{ at: 'off', expr: 'shocked' }] }],
      front: (t, lt, sh) => smokePuff(560, 1500, (t - sh.R('off')) / .9, 1.2),
      overlays: [{ type: 'flash', at: 'off', dur: .25, color: '#fff' }],
      shakes: [{ at: 'off', amp: 30, dur: .4 }],
      sfx: [{ at: 'off', name: 'boom' }],
    },
    { at: 'Into your belly', capY: 1740, bg: 'post', bgo: { counter: false },
      cam: { s0: 1.4, s1: 1.5, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1850, s: 1.5, expr: 'shocked', hole: false, keys: [{ at: 'belly', hole: true, expr: 'sick' }, { at: 'belly', fx: 'shake', dur: .5, amp: 16 }, { at: 'belly+0.3', rot: -8, dur: .4 }] }],
      front: (t, lt, sh) => smokePuff(530, 1500, (t - sh.R('belly')) / .8, .7),
      sfx: [{ at: 'belly', name: 'thud' }],
    },
    { at: 'The army doctor', bg: 'post', bgo: { counter: false },
      cam: { s0: 1.0, s1: 1.07 },
      actors: [
        { id: 'hero', x: 330, y: 1800, s: 1.3, pose: 'cover', hands: [[-90, -125], [-20, -200]], expr: 'sick', shiver: 2 },
        { id: 'doc', x: 1300, y: 1800, s: 1.4, expr: 'neutral', keys: [{ at: 'doctor', x: 800, dur: .4, ease: 'out' }, { at: 'one look', lookY: 1, look: -1, expr: 'worried' }] }],
      sfx: [{ at: 'look', name: 'pop', gain: -6 }],
    },
    { at: 'He gives you a day and a half', bg: 'post', bgo: { counter: false },
      cam: { s0: 1.2, s1: 1.28, oy: 1100 },
      actors: [{ id: 'doc', x: 540, y: 1850, s: 1.55, expr: 'sad', pose: 'hips', keys: [{ at: 'half', fx: 'nod', dur: .5 }] }],
      overlays: [{ type: 'label', at: 'a day', text: '36 HOURS', size: 150, y: 200 }],
      sfx: [{ at: 'half', name: 'sad', gain: -6 }],
    },
    { at: 'But you survive', bg: 'cabin', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'doc', x: 860, y: 1800, s: 1.3, expr: 'shocked', z: -1 },
        { id: 'hero', x: 440, y: 1800, s: 1.45, expr: 'happy', pose: 'armsUp', keys: [{ at: 'survive', fx: 'hop', dur: .4, amp: 60 }] }],
      particles: [{ kind: 'sparkles', n: 18, seed: 5 }],
      sfx: [{ at: 'survive', name: 'sparkle' }],
    },
    { at: 'And when you eat breakfast', capY: 1740, bg: 'cabin',
      cam: { s0: 1.25, s1: 1.33, oy: 1250 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.5, expr: 'happy', pose: 'chew', chew: true, keys: [{ at: 'falls', expr: 'shocked', chew: false, pose: 'stand' }, { at: 'falls', fx: 'shake', dur: .4 }] }],
      front: (t, lt, sh) => { const [x, y] = holeAt(540, 1820, 1.5); return fallingFood(x, y, t, sh.R('falls')); },
      sfx: [{ at: 'falls', name: 'squish' }, { at: 'side', name: 'squish', gain: -4 }],
    },
    { at: 'The hole never closes', capY: 1740, bg: 'cabin', bgo: { clockSpeed: 3 },
      cam: { s0: 1.7, s1: 1.9, oy: 1420, ox: 530 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.5, expr: 'worried', flap: true }],
      sfx: [{ at: 'never', name: 'tick', gain: -4 }],
    },
    { at: 'And the doctor gets an idea', bg: 'cabin', music: 'mischief',
      cam: { s0: 1.25, s1: 1.33, oy: 1000 },
      actors: [{ id: 'doc', x: 540, y: 1850, s: 1.55, expr: 'neutral', pose: 'point', keys: [{ at: 'idea', expr: 'smug' }, { at: 'idea', fx: 'hop', dur: .3, amp: 30 }] }],
      particles: [],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('idea')) / .25); return k > 0 ? rays(540, 420, '#fff3b0', 14, .25 * k, t, 500) + g(circ(0, 0, 60, '#ffe27a', 'stroke="#b88a12" stroke-width="8"') + rect(-24, 50, 48, 40, '#9aa5b1', 'rx="6"') + stroke('M-14,20 L0,-10 L14,20', '#b88a12', 6), `translate(540,420) scale(${Ease.back(k)})`) : ''; },
      sfx: [{ at: 'idea', name: 'ding' }],
    },
    { at: 'He takes you home', bg: 'mack_lake', bgo: { fortX: 380, fortS: .9 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'doc', x: 680, y: 1780, s: 1.3, expr: 'happy', hands: [[-150, -230], [90, -125]], z: 1 },
        { id: 'hero', x: 380, y: 1790, s: 1.3, expr: 'worried', look: 1, z: 2 }],
    },
    { at: 'You chop his wood', bg: 'mack_lake', bgo: { fortX: 700, fortS: .8 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 500, y: 1780, s: 1.4, expr: 'grimace', pose: 'swing', props: ['axe'], axeRot: -20, keys: [{ at: 'chop+0.05', axeRot: 70, dur: .2, ease: 'in' }, { at: 'wood', axeRot: -20, dur: .2 }, { at: 'wood+0.2', axeRot: 70, dur: .2, ease: 'in' }] }],
      front: (t) => g(rect(-110, -50, 220, 70, '#8a5a32', 'stroke="#4a2a14" stroke-width="6"') + ell(-110, -15, 20, 35, '#c98a5a', 'stroke="#4a2a14" stroke-width="5"'), 'translate(780,1800)'),
      sfx: [{ at: 'chop+0.25', name: 'thud' }, { at: 'wood+0.4', name: 'thud' }],
    },
    { at: "You can't read", bg: 'cabin',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 240, y: 1880, s: 1.3, expr: 'worried', look: 1, z: 2 }],
      front: (t, lt, sh) => contractSvg(680, 1000, 1.25, clamp((t - sh.R('sign')) / .6)),
      sfx: [{ at: 'with an X', name: 'slash', gain: -4 }],
    },
    { at: 'Then he ties food', bg: 'cabin',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'doc', x: 540, y: 1850, s: 1.55, expr: 'smug', hands: [[-170, -470], [90, -125]] }],
      front: (t, lt, sh) => { const [hx, hy] = [540 - 170 * 1.55, 1850 - 470 * 1.55]; return stringFood(hx, hy, hx + 10, hy + 210 + Math.sin(t * 3) * 10, 'beef', 1.4 * clamp((t - sh.R('food')) / .3)); },
      sfx: [{ at: 'silk', name: 'pop', gain: -4 }],
    },
    { at: 'Beef', bg: 'sunvoid', bgo: { top: '#2c3f7a', bot: '#141c3a', sunCol: '#e8664a' },
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt, sh) => {
        let s = '';
        [['Beef', 'beef', 240], ['Bread', 'bread', 540], ['Cabbage', 'cabbage', 840]].forEach(([w, k, x], i) => {
          const q = Ease.back(clamp((t - sh.R(w)) / .3)); if (q <= 0) return;
          s += stringFood(x, -50, x, 700 + Math.sin(t * 3 + i) * 20, k, 2.6 * q);
        });
        return s;
      },
      sfx: [{ at: 'Beef', name: 'pop' }, { at: 'Bread', name: 'pop_hi' }, { at: 'Cabbage', name: 'pop' }],
    },
    { at: 'In it goes', capY: 1740, bg: 'cabin', bgo: { clockSpeed: 0 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 360, y: 1800, s: 1.4, expr: 'grimace' },
        { id: 'doc', x: 820, y: 1800, s: 1.4, expr: 'happy', hands: [[-170, -470], [90, -125]] }],
      front: (t, lt, sh) => {
        const [hx, hy] = [820 - 170 * 1.4, 1800 - 470 * 1.4], [fx, fy] = holeAt(360, 1800, 1.4);
        const q = Ease.inOut(clamp(lt / .6));
        return stringFood(hx, hy, lerp(hx - 10, fx, q), lerp(hy + 140, fy - 30, q), 'cabbage', 1.0 * (1 - clamp((q - .8) / .2)));
      },
      sfx: [{ at: 'goes', name: 'squish' }],
    },
    { at: 'One hour', bg: 'cabin', bgo: { clock: false },
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 700, y: 1820, s: 1.3, expr: 'sick' }],
      front: (t, lt) => clockSvg(260, 900, 2.0, t, 1.2) + (() => { const [fx, fy] = holeAt(700, 1820, 1.3); return stringFood(fx + 40, 300, fx, fy - 20, null); })(),
      overlays: [{ type: 'label', at: 'One hour', until: 'Two hours', text: 'HOUR 1', size: 130, y: 200 }, { type: 'label', at: 'Two hours', text: 'HOUR 2', size: 130, y: 200 }],
      sfx: [{ at: 'One', name: 'tick' }, { at: 'Two', name: 'tick' }],
    },
    { at: "Then he checks what's left", capY: 1740, bg: 'cabin',
      cam: { s0: 1.3, s1: 1.4, oy: 1200 },
      actors: [
        { id: 'hero', x: 330, y: 1850, s: 1.5, expr: 'grimace' },
        { id: 'doc', x: 800, y: 1850, s: 1.5, expr: 'neutral', hands: [[-170, -470], [90, -125]], keys: [{ at: 'left', expr: 'happy' }] }],
      front: (t, lt, sh) => {
        const [hx, hy] = [800 - 170 * 1.5, 1850 - 470 * 1.5], [fx, fy] = holeAt(330, 1850, 1.5);
        const q = Ease.out(clamp((t - sh.R('checks')) / .5));
        return stringFood(hx, hy, lerp(fx, hx - 10, q), lerp(fy - 30, hy + 140, q), q > .2 ? 'nub' : null, 1.6);
      },
      sfx: [{ at: 'left', name: 'pop_hi' }],
    },
    { at: 'He even tastes', bg: 'cabin',
      cam: { s0: 1.25, s1: 1.35, oy: 1050 },
      actors: [
        { id: 'hero', x: 180, y: 1880, s: 1.4, expr: 'shocked', look: 1, keys: [{ at: 'juice', expr: 'grimace' }] },
        { id: 'doc', x: 660, y: 1860, s: 1.55, expr: 'happy', props: ['vial'], hands: [[-90, -125], [40, -330]], vialRot: -40, keys: [{ at: 'tastes', expr: 'smug' }] }],
      sfx: [{ at: 'tastes', name: 'squish', gain: -3 }, { at: 'juice', name: 'uhoh', gain: -6 }],
    },

    // ---------------- ESCAPE ----------------
    { at: 'So one night, you run', bg: 'mack_lake', bgo: { water: true, night: true, fortX: 760, fortS: .7 }, music: 'dark', trans: 'whip',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1600, s: 1.2, expr: 'scared', hands: [[-120, -160], [120, -230]], keys: [{ at: 'run', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t) => canoeSvg(560, 1680, 1.0, t) + paddle(690, 1320, 25 + Math.sin(t * 9) * 25, 1.1),
      sfx: [{ at: 'run', name: 'whoosh_fast' }],
    },
    { at: 'All the way home', bg: 'quebec', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.35, expr: 'happy', pose: 'armsUp', keys: [{ at: 'Canada', fx: 'hop', dur: .4, amp: 50 }] }],
      overlays: [{ type: 'location', at: 'Canada', title: 'CANADA', sub: 'HOME', y: 170 }],
    },
    { at: 'You get married', bg: 'quebec', bgo: {},
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 380, y: 1780, s: 1.3, expr: 'happy' },
        { id: 'wife', x: 720, y: 1780, s: 1.3, expr: 'happy' },
        { id: 'kid1', x: 230, y: 1850, s: .8, expr: 'happy', opacity: 0, keys: [{ at: 'kids', opacity: 1, dur: .2 }, { at: 'kids', fx: 'hop', dur: .3, amp: 40 }] },
        { id: 'kid2', x: 880, y: 1850, s: .8, expr: 'happy', opacity: 0, keys: [{ at: 'kids', opacity: 1, dur: .2 }, { at: 'kids', fx: 'hop', dur: .3, amp: 40 }] }],
      particles: [{ kind: 'petals', n: 30, seed: 3 }],
      sfx: [{ at: 'married', name: 'little_bell' }, { at: 'kids', name: 'pop' }],
    },
    { at: "You're free", bg: 'quebec', bgo: { summer: true },
      cam: { s0: 1.1, s1: 1.15 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.5, expr: 'happy', pose: 'armsUp', keys: [{ at: 'free', fx: 'hop', dur: .4, amp: 60 }] }],
      particles: [{ kind: 'sparkles', n: 20, seed: 8 }],
      sfx: [{ at: 'free', name: 'fanfare', gain: -5 }],
    },
    { at: 'Then, four years later', bg: 'quebec', music: 'dark', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [
        { id: 'hero', x: 300, y: 1800, s: 1.3, expr: 'happy', look: 1, keys: [{ at: 'finds', expr: 'scared' }, { at: 'finds', fx: 'shake', dur: .4 }] },
        { id: 'doc', x: 1300, y: 1800, s: 1.3, expr: 'smug', keys: [{ at: 'he finds', x: 780, dur: .35, ease: 'out' }] }],
      overlays: [{ type: 'label', at: 'four', until: 'finds', text: '4 YEARS LATER', size: 120, y: 200 }],
      sfx: [{ at: 'finds', name: 'boom', gain: -4 }],
    },
    { at: 'And your family is hungry', bg: 'cabin', bgo: { hearth: true, clock: false, wall: '#9a6a3a' },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'wife', x: 270, y: 1800, s: 1.25, expr: 'sad', pose: 'hold', props: ['plate'] },
        { id: 'kid1', x: 560, y: 1850, s: .85, expr: 'sad' },
        { id: 'kid2', x: 820, y: 1850, s: .85, expr: 'sad', keys: [{ at: 'hungry', fx: 'shiver', dur: .6, amp: 5 }] }],
      sfx: [{ at: 'hungry', name: 'sad', gain: -6 }],
    },
    { at: 'So you go back', capY: 1740, bg: 'cabin',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 360, y: 1800, s: 1.4, expr: 'sad' },
        { id: 'doc', x: 820, y: 1800, s: 1.4, expr: 'happy', hands: [[-170, -470], [90, -125]] }],
      front: (t, lt, sh) => {
        const t0 = sh.R('string'); const [hx, hy] = [820 - 170 * 1.4, 1800 - 470 * 1.4], [fx, fy] = holeAt(360, 1800, 1.4);
        const q = Ease.inOut(clamp((t - t0) / .7));
        return stringFood(hx, hy, lerp(hx - 10, fx, q), lerp(hy + 140, fy - 30, q), 'bread', 1.0 * (1 - clamp((q - .8) / .2)));
      },
      sfx: [{ at: 'back in', name: 'squish' }],
    },
    { at: 'So you run again', bg: 'mack_lake', bgo: { water: true, fortX: 900, fortS: .6 }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 520, y: 1600, s: 1.3, expr: 'angry', hands: [[-120, -160], [120, -230]], keys: [{ at: 'good', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t) => canoeSvg(540, 1680, 1.05, t) + paddle(690, 1310, 25 + Math.sin(t * 10) * 25, 1.15),
      sfx: [{ at: 'run', name: 'whoosh_fast' }, { at: 'good', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'He writes you letters', bg: 'cabin', bgo: { hearth: true, clock: false, wall: '#9a6a3a' },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 300, y: 1800, s: 1.35, expr: 'worried', look: 1, keys: [{ at: 'twenty', expr: 'scared' }] }],
      front: (t, lt) => letterPile(700, 1820, Math.min(26, Math.floor(lt * 9)), t),
      overlays: [{ type: 'label', at: 'twenty', text: '20 YEARS', size: 140, y: 200 }],
      sfx: [{ at: 'letters', name: 'pop' }, { at: 'twenty', name: 'pop_hi' }],
    },
    { at: 'Until he dies', bg: 'museum',
      cam: { s0: 1.0, s1: 1.1, oy: 500 },
      front: (t, lt) => stroke('M330,280 L540,440 L750,280', '#111', 26) + candle(240, 1300, t) + candle(840, 1300, t),
      sfx: [{ at: 'dies', name: 'gong', gain: -8 }],
    },

    // ---------------- TWIST ----------------
    { at: 'Nobody had ever watched', capY: 1740, bg: 'sunvoid', music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.55, expr: 'serene', hole: false, window: false, keys: [{ at: 'window', window: true, expr: 'shocked' }] }],
      back: (t, lt, sh) => { const k = clamp((t - sh.R('window')) / .3); return k > 0 ? rays(540 - 15, 1700 - 232 * 1.55, '#fff3b0', 20, .3 * k, t) : ''; },
      front: (t, lt, sh) => {
        if (t >= sh.R('window')) return '';
        // a cartoon stomach glowing inside you
        const [x, y] = holeAt(540, 1700, 1.55);
        return g(path('M-50,-60 Q40,-80 60,-10 Q70,60 0,60 Q-40,60 -30,20 Q-70,0 -50,-60Z', '#f08a9a', 'stroke="#a04a5a" stroke-width="6"') + stroke('M-50,-60 Q-60,-90 -40,-110', '#a04a5a', 10), `translate(${x},${y}) scale(${1 + .05 * Math.sin(t * 6)})`);
      },
      sfx: [{ at: 'window', name: 'reveal_hit' }],
    },
    { at: 'He gave you a day and a half', capY: 1740, bg: 'quebec', bgo: { summer: true }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.07 },
      actors: [
        { id: 'hero', x: 540, y: 1780, s: 1.4, expr: 'smug', keys: [{ at: 'fifty', opacity: 0, dur: .3 }] },
        { id: 'old', x: 540, y: 1780, s: 1.4, expr: 'happy', opacity: 0, keys: [{ at: 'fifty', opacity: 1, dur: .3 }] }],
      overlays: [{ type: 'label', at: 'fifty', text: '58 MORE YEARS', size: 120, y: 200 }],
      sfx: [{ at: 'fifty', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'But when you die', bg: 'museum', music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'osler', x: 230, y: 1800, s: 1.3, expr: 'happy', pose: 'point', keys: [{ at: 'museum', expr: 'smug' }] },
        { id: 'osler2', x: 860, y: 1800, s: 1.3, expr: 'happy' }],
      front: (t) => rect(450, 1420, 180, 380, '#f1ece1', 'stroke="#b8ad94" stroke-width="6"') + jarSvg(540, 1420, 1.0),
      sfx: [{ at: 'stomach', name: 'ding', gain: -4 }],
    },
    { at: 'So your family sends a telegram', bg: 'quebec',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'wife', x: 300, y: 1800, s: 1.3, expr: 'angry', pose: 'hold', props: ['telegram'] },
        { id: 'kid2', x: 760, y: 1850, s: .95, expr: 'angry', pose: 'hips' }],
      overlays: [{ type: 'bubble', at: "Don't come", text: "DON'T COME.<br>YOU'LL BE KILLED.", x: 620, y: 860 }],
      sfx: [{ at: 'telegram', name: 'typing', gain: -6 }, { at: 'killed', name: 'boom', gain: -6 }],
    },
    { at: 'They keep you at home', bg: 'quebec', bgo: { summer: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'wife', x: 720, y: 1820, s: 1.2, expr: 'grimace', pose: 'cover', hands: [[-90, -125], [10, -360]] },
        { id: 'kid1', x: 920, y: 1860, s: .85, expr: 'grimace', pose: 'cover', hands: [[-90, -125], [10, -360]] }],
      particles: [{ kind: 'flies', n: 8, cx: 340, cy: 1000, spread: 300, seed: 4 }],
      sfx: [{ at: 'rot', name: 'squish', gain: -6 }],
    },
    { at: 'Then they bury you', bg: 'grave',
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt, sh) => {
        const q = Ease.out(clamp(lt / 1.0));
        let s = g(rect(-120, -60, 240, 120, '#6b4423', 'rx="14" stroke="#3a2416" stroke-width="8"') + stroke('M0,-40 L0,40 M-24,-16 L24,-16', SW_GOLD, 8), `translate(540,${lerp(800, 1620, q)})`);
        const k = clamp((t - sh.R('eight')) / .3);
        if (k > 0) s += stroke('M300,760 L300,1690 M270,760 L330,760 M270,1690 L330,1690', '#e8253a', 10, `opacity="${k}"`);
        return s + PROPS.dirtFall(t, 540, 760, 260);
      },
      overlays: [{ type: 'label', at: 'eight', text: '8 FEET DEEP', size: 120, y: 330 }],
      sfx: [{ at: 'bury', name: 'dig' }, { at: 'deep', name: 'thud' }],
    },
    { at: "Today, he's called", bg: 'museum', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'doc', x: 540, y: 1360, s: 1.05, expr: 'smug', outfit: 'goldrobe', robe: SW_GOLD, robe2: '#d9a82a', skin: '#e8c04a', hairColor: '#b88a12', glasses: true, noBlush: true }],
      back: (t) => rect(380, 1360, 320, 260, '#d8d4cc', 'stroke="#8a8a8a" stroke-width="6"'),
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1780, phones: true, s: 1.05, seed: 8 }),
      sfx: [{ at: 'father', name: 'fanfare', gain: -6 }],
    },
    { at: "You're just the window", capY: 1740, bg: 'sunvoid', bgo: { top: '#2c3f7a', bot: '#141c3a', sunCol: '#3d86c0' },
      cam: { s0: 1.1, s1: 1.2, oy: 1300 },
      actors: [{ id: 'old', x: 540, y: 1760, s: 1.5, expr: 'sad', hole: false, window: true }],
      sfx: [{ at: 'window', name: 'sad', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'mack_lake', bgo: { night: true, fortX: 540, fortS: 1.0 },
      cam: { s0: 1.0, s1: 1.15, oy: 1100 },
    },
    { at: 'Just look up', capY: 1740, bg: 'cabin', bgo: { clock: false },
      cam: { s0: 1.25, s1: 1.38, oy: 1250 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.5, expr: 'worried', keys: [{ at: 'Martin$+0.35', expr: 'scared' }, { at: 'Martin$+0.35', fx: 'shake', dur: .4 }] }],
      front: (t, lt, sh) => { const k = Ease.out(clamp((t - sh.R('Martin$+0.2')) / .4)); if (k <= 0) return ''; const [fx, fy] = holeAt(540, 1820, 1.5); return stringFood(fx + 60, 500, fx + 40, lerp(300, fy - 90, k), 'beef', 1.2); },
      overlays: [{ type: 'search', at: 'Just look', text: 'ALEXIS ST. MARTIN', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Martin$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
