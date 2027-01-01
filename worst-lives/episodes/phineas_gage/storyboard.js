// THE IRON HEAD (phineas_gage) — storyboard.
// Phineas Gage, railroad foreman, Cavendish, Vermont, 13 Sept 1848: a tamping iron blasts up through
// his left cheek and out the top of his skull. He lives; his personality doesn't. Skull + iron: Harvard.
// All episode art lives here (WORKFLOW Step 3b). Injury is kept cartoon: a bar, a hole, a patch. No gore.

// =====================================================================
// EPISODE ART
// =====================================================================
const PG_IRON = '#4d535d', PG_IRON_D = '#1f2228', PG_IRON_L = '#a7aeb9', PG_GOLD = '#f2c230', PG_GOLD_D = '#b88a12';

// ---- the tamping iron through the head (head units: r = 100, head centre = 0,0) ----
// a = position of the pointed tip along the path (0 = at the cheek, 148 = at the top of the skull).
const ROD_E = [48, 40], ROD_D = [-.324, -.946], ROD_X = 148, ROD_L = 430;
function rodSeg(u0, u1, lo) {
  if (u1 - u0 < 1) return '';
  const P = u => [ROD_E[0] + ROD_D[0] * u, ROD_E[1] + ROD_D[1] * u], N = [-ROD_D[1], ROD_D[0]];
  const hw = u => { const k = clamp((u - lo) / ROD_L); return k < .78 ? 12 - 3 * k : lerp(9.6, 2.5, (k - .78) / .22); };
  const A = [], B = [];
  for (let i = 0; i <= 8; i++) { const u = lerp(u0, u1, i / 8), [x, y] = P(u), w = hw(u); A.push(`${(x + N[0] * w).toFixed(1)},${(y + N[1] * w).toFixed(1)}`); B.unshift(`${(x - N[0] * w).toFixed(1)},${(y - N[1] * w).toFixed(1)}`); }
  const [hx0, hy0] = P(u0), [hx1, hy1] = P(u1);
  return path(`M${A.join(' L')} L${B.join(' L')}Z`, PG_IRON, `stroke="${PG_IRON_D}" stroke-width="5" stroke-linejoin="round"`)
    + stroke(`M${(hx0 + N[0] * 5).toFixed(1)},${(hy0 + N[1] * 5).toFixed(1)} L${(hx1 + N[0] * 4).toFixed(1)},${(hy1 + N[1] * 4).toFixed(1)}`, PG_IRON_L, 4, 'opacity=".8"');
}
function rodInHead(a = 300, o = {}) {
  const lo = a - ROD_L, hi = a;
  let s = '';
  s += rodSeg(Math.max(lo, -9999), Math.min(hi, 0), lo);                // below the cheek
  if (hi > ROD_X) s += rodSeg(Math.max(lo, ROD_X - 8), hi, lo);        // out of the top of the skull
  if (o.lines) for (let i = 0; i < 3; i++) { const off = (i - 1) * 34; s += stroke(`M${ROD_E[0] + 0.946 * off - ROD_D[0] * 40},${ROD_E[1] + 0.324 * off + 180} l${ROD_D[0] * 160},${ROD_D[1] * 160}`, '#fff', 7, 'opacity=".75"'); }
  return s;
}
// draw the iron through an actor's head from a shot's front() (actor at x,y, scale s)
const rodAt = (x, y, s, a, o = {}) => g(rodInHead(a, o), `translate(${x},${y - 390 * s}) scale(${1.12 * s})`);

// ---- head extras: rod / hole / bandage / eye patch ----
const _headPG = head;
head = o => {
  let s = _headPG(o);
  const t = o.t || 0;
  if (o.hole) { // small cartoon hole on top + little cheek mark
    s += ell(-6, -93, 17, 8, '#3a2416', `stroke="${shade(o.skin || SKIN, -.3)}" stroke-width="3"`);
    if (!o.bandage) { const k = (t * .8) % 1; s += circ(-6 + Math.sin(t * 3) * 6, -110 - k * 70, 9 + k * 12, '#f1ede6', `opacity="${(1 - k) * .75}"`) + circ(-12 + Math.sin(t * 3 + 2) * 6, -110 - ((k + .5) % 1) * 70, 9 + ((k + .5) % 1) * 12, '#f1ede6', `opacity="${(1 - (k + .5) % 1) * .75}"`); }
    s += circ(ROD_E[0] + 6, ROD_E[1] + 6, 8, shade(o.skin || SKIN, -.35));
  }
  if (o.bandage) {
    s += stroke('M-100,-26 Q-96,-128 0,-130 Q96,-128 100,-26', '#8a8070', 40) + stroke('M-100,-26 Q-96,-128 0,-130 Q96,-128 100,-26', '#f6f2e8', 30);
    s += stroke('M-60,-106 L-40,-70 M10,-128 L16,-90 M60,-106 L44,-72', '#d8d0c0', 4);
    s += g(rect(-20, -8, 40, 16, '#f6f2e8', 'rx="4" stroke="#b8ad94" stroke-width="3"') + rect(-8, -20, 16, 40, '#f6f2e8', 'rx="4" stroke="#b8ad94" stroke-width="3"'), `translate(${ROD_E[0] + 10},${ROD_E[1] + 14}) rotate(20)`);
  }
  if (o.patch) {
    const ex = 38, ey = -8;
    s += stroke(`M${ex - 14},${ey - 22} L-96,-52 M${ex + 24},${ey - 6} L99,-16`, '#1a1a1a', 6);
    s += ell(ex, ey, 29, 27, '#1d1b1e', 'stroke="#000" stroke-width="3"') + ell(ex - 8, ey - 9, 8, 5, '#fff', 'opacity=".18"');
  }
  if (o.rod) s += rodInHead(o.rodA ?? 300);
  return s;
};

// ---- hats ----
const _hatPG = hat;
hat = (o, r) => {
  if (o.hat === 'tophat') return rect(-r * 1.05, -r * .78, r * 2.1, r * .18, '#1d1b22', 'rx="8"') + rect(-r * .66, -r * 1.95, r * 1.32, r * 1.22, '#26232c', 'stroke="#111" stroke-width="5"') + rect(-r * .66, -r * 1.0, r * 1.32, r * .2, o.band || '#5a3a3a') + rect(-r * .5, -r * 1.85, r * .16, r * .8, '#fff', 'opacity=".12"');
  if (o.hat === 'slouch') { const c = o.hatCol || '#6b4a2f', d = shade(c, -.35); return path(`M${-r * 1.45},${-r * .5} Q0,${-r * .8} ${r * 1.45},${-r * .5} Q${r * 1.2},${-r * .3} 0,${-r * .38} Q${-r * 1.2},${-r * .3} ${-r * 1.45},${-r * .5}Z`, c, `stroke="${d}" stroke-width="5"`) + path(`M${-r * .75},${-r * .55} Q${-r * .8},${-r * 1.45} 0,${-r * 1.42} Q${r * .8},${-r * 1.45} ${r * .75},${-r * .55}Z`, c, `stroke="${d}" stroke-width="5"`) + rect(-r * .76, -r * .78, r * 1.52, r * .17, d); }
  if (o.hat === 'bonnet') return path(`M${-r * 1.15},${r * .1} Q${-r * 1.28},${-r * 1.3} 0,${-r * 1.3} Q${r * 1.28},${-r * 1.3} ${r * 1.15},${r * .1} Q${r * .95},${-r * .9} 0,${-r * .92} Q${-r * .95},${-r * .9} ${-r * 1.15},${r * .1}Z`, o.hatCol || '#f1e4c8', `stroke="${shade(o.hatCol || '#f1e4c8', -.3)}" stroke-width="5"`) + stroke(`M${-r * 1.1},${r * .1} L${-r * .95},${r * .7} M${r * 1.1},${r * .1} L${r * .95},${r * .7}`, o.ribbon || '#3f6fb5', 8);
  if (o.hat === 'chupalla') return ell(0, -r * .55, r * 1.6, r * .26, '#e3c06a', 'stroke="#a8823a" stroke-width="5"') + path(`M${-r * .72},${-r * .58} L${-r * .62},${-r * 1.25} L${r * .62},${-r * 1.25} L${r * .72},${-r * .58}Z`, '#e3c06a', 'stroke="#a8823a" stroke-width="5"') + rect(-r * .7, -r * .8, r * 1.4, r * .16, '#2a2020');
  return _hatPG(o, r);
};

// ---- beards ----
const _beardPG = beard;
beard = (o, r) => {
  const hc = o.hairColor || '#3b2a1e';
  if (o.beard === 'sideburns') return path(`M${-r * 1.0},${-r * .2} Q${-r * 1.02},${r * .45} ${-r * .72},${r * .62} L${-r * .78},${-r * .2}Z`, hc) + path(`M${r * 1.0},${-r * .2} Q${r * 1.02},${r * .45} ${r * .72},${r * .62} L${r * .78},${-r * .2}Z`, hc);
  if (o.beard === 'mustache') return path(`M0,${r * .3} Q${-r * .3},${r * .2} ${-r * .56},${r * .4} Q${-r * .3},${r * .48} 0,${r * .38} Q${r * .3},${r * .48} ${r * .56},${r * .4} Q${r * .3},${r * .2} 0,${r * .3}Z`, hc);
  if (o.beard === 'chin') return path(`M${-r * .72},${r * .4} Q${-r * .5},${r * 1.35} 0,${r * 1.45} Q${r * .5},${r * 1.35} ${r * .72},${r * .4} Q${r * .3},${r * .95} 0,${r * .92} Q${-r * .3},${r * .95} ${-r * .72},${r * .4}Z`, hc);
  return _beardPG(o, r);
};

// ---- outfits: railroad worker (shirt, trousers, suspenders), poncho ----
OUTFITS.worker = { robe: '#8fb3d9', belt: '#5a3420', collar: '#f4f1ea' };
OUTFITS.poncho = { robe: '#f1ece1', belt: '#5a3420', collar: '#f4f1ea' };
OUTFITS.apron = { robe: '#8a6a44', belt: '#5a3420', collar: '#f4f1ea' };
const _bodyPG = body;
body = o => {
  const out = o.outfit;
  let s = _bodyPG(o);
  if (out !== 'worker' && out !== 'poncho' && out !== 'apron') return s;
  const top = -300, thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK;
  const skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
  const hands = handPositions(o);
  const sleeve = o.sleeve || o.robe || OUTFITS[out].robe;
  if (out === 'worker' || out === 'poncho') {
    const tc = o.trousers || '#5b4634';
    s += path(`M-88,-140 L88,-140 L99,-14 Q99,-6 90,-6 L10,-6 L0,-70 L-10,-6 L-90,-6 Q-99,-6 -99,-14Z`, tc, `stroke="${shade(tc, -.35)}" stroke-width="5"`);
    s += path(`M-30,${top} L0,${top + 36} L30,${top} L20,${top + 18} L0,${top + 52} L-20,${top + 18}Z`, '#f4f1ea', 'stroke="#c8c0b0" stroke-width="3"');
    if (out === 'worker') {
      s += stroke(`M-42,${top + 8} L-46,-152 M42,${top + 8} L46,-152`, o.braces || '#6b3a22', 13);
      s += path(`M-18,${top + 30} Q0,${top + 44} 18,${top + 30} L6,${top + 64} L-6,${top + 64}Z`, o.scarf || '#c9302c');
    }
  }
  if (out === 'apron') s += path(`M-60,${top + 60} L60,${top + 60} L84,-20 L-84,-20Z`, '#e8dcc2', 'stroke="#a8997a" stroke-width="5"') + stroke(`M-60,${top + 60} L-40,${top + 10} M60,${top + 60} L40,${top + 10}`, '#a8997a', 6);
  if (out === 'poncho') {
    const pc = o.ponchoCol || '#b8302b';
    let p = path(`M${-sw - 30},${top + 24} Q0,${top - 12} ${sw + 30},${top + 24} L${sw + 56},-120 Q0,-96 ${-sw - 56},-120Z`, pc, `stroke="${shade(pc, -.35)}" stroke-width="5"`);
    for (const yy of [-250, -200, -160]) p += stroke(`M${-sw - 40},${yy} Q0,${yy + 18} ${sw + 40},${yy}`, yy === -200 ? '#f2c230' : '#1d3d70', yy === -200 ? 10 : 8, 'opacity=".9"');
    s += p;
  }
  s += arm([-sw + 8, top + 34], hands[0], sleeve, skin) + arm([sw - 8, top + 34], hands[1], sleeve, skin);
  return s;
};
const _seatedPG = seatedBody;
seatedBody = o => _seatedPG((o.outfit === 'worker' || o.outfit === 'poncho') ? { ...o, outfit: 'kimono', robe: o.outfit === 'poncho' ? (o.ponchoCol || '#b8302b') : (o.robe || '#8fb3d9'), belt: '#5a3420', collar: shade(o.outfit === 'poncho' ? (o.ponchoCol || '#b8302b') : (o.robe || '#8fb3d9'), -.12) } : o);

// ---- held props ----
function ironBar(x, y, rot = 0, s = 1, len = 560) { // bottom at (x,y), pointed top
  const w = 15;
  const d = `M${-w},0 L${-w * .85},${-len * .72} L${-2},${-len} L2,${-len} L${w * .85},${-len * .72} L${w},0Z`;
  return g(path(d, PG_IRON, `stroke="${PG_IRON_D}" stroke-width="6" stroke-linejoin="round"`) + stroke(`M${-w * .4},-10 L${-w * .35},${-len * .7}`, PG_IRON_L, 5, 'opacity=".8"') + ell(0, 0, w, 6, PG_IRON_D), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function skullSvg(x, y, s = 1, o = {}) {
  const t = o.t || 0, jaw = o.chatter ? Math.abs(Math.sin(t * 16)) * 14 : 0;
  let k = '';
  k += g(rect(-52, 52, 104, 64, '#eadfc2', 'rx="22" stroke="#7a6a4a" stroke-width="6"') + stroke('M-30,60 L-30,100 M-10,60 L-10,104 M10,60 L10,104 M30,60 L30,100', '#7a6a4a', 4), `translate(0,${jaw})`);
  k += path('M-100,10 Q-104,-100 0,-104 Q104,-100 100,10 Q96,62 56,70 L-56,70 Q-96,62 -100,10Z', '#f3ead0', 'stroke="#7a6a4a" stroke-width="6"');
  k += path('M-70,-70 Q-30,-94 20,-90', 'none', 'stroke="#fff" stroke-width="10" opacity=".5" stroke-linecap="round"');
  k += ell(-40, -4, 27, 30, '#3a2a20') + ell(40, -4, 27, 30, '#3a2a20');
  if (o.glint) k += circ(-34, -12, 7, '#ff3b3b', `opacity="${o.glint}"`) + circ(46, -12, 7, '#ff3b3b', `opacity="${o.glint}"`);
  k += path('M0,26 L-12,46 L12,46Z', '#3a2a20');
  k += ell(-8, -99, 17, 8, '#3a2a20') + circ(54, 36, 8, '#3a2a20');   // the two holes, cartoon-sized
  k += stroke('M-8,-92 Q-20,-60 -50,-50 M-8,-92 Q10,-70 30,-74', '#b8a880', 3, 'opacity=".7"');
  return g(k, `translate(${x},${y}) scale(${s})`);
}
const _propsPG = propsSvg;
propsSvg = (o, front) => {
  let s = _propsPG(o, front);
  if (!front) return s;
  const P = o.props || [];
  const [lx, ly] = handPositions(o)[0], [hx, hy] = handPositions(o)[1];
  if (P.includes('iron')) s += ironBar(hx, hy + (o.ironDY ?? 150), o.ironRot ?? 0, 1, o.ironLen ?? 520) + circ(hx, hy, 21, o.skin || SKIN, `stroke="${shade(o.skin || SKIN, -.25)}" stroke-width="3"`);
  if (P.includes('bag')) s += g(path('M-56,-10 L56,-10 L62,60 Q0,74 -62,60Z', '#3a2a20', 'stroke="#1a120c" stroke-width="5"') + stroke('M-30,-10 Q0,-52 30,-10', '#1a120c', 7) + rect(-10, 8, 20, 14, PG_GOLD), `translate(${lx},${ly + 30})`);
  if (P.includes('plan')) s += g(rect(-80, -60, 160, 120, '#f6efdc', 'stroke="#a8997a" stroke-width="5"') + `<text x="0" y="-14" text-anchor="middle" font-family="Anton" font-size="38" fill="#2a2530">PLAN</text>` + [0, 1].map(i => rect(-56, 8 + i * 20, 112, 8, '#b8ad94')).join(''), `translate(${(lx + hx) / 2},${(ly + hy) / 2 - 30}) rotate(-4)`);
  if (P.includes('tape')) s += g(circ(0, 0, 26, '#f2c230', 'stroke="#b88a12" stroke-width="5"') + circ(0, 0, 8, '#b88a12'), `translate(${lx},${ly})`) + stroke(`M${lx + 20},${ly} L${o.tapeTo ? o.tapeTo[0] : hx},${o.tapeTo ? o.tapeTo[1] : hy}`, '#f6d44a', 12) + stroke(`M${lx + 20},${ly} L${o.tapeTo ? o.tapeTo[0] : hx},${o.tapeTo ? o.tapeTo[1] : hy}`, '#2a2530', 2, 'stroke-dasharray="4 14"');
  if (P.includes('skull')) s += skullSvg(hx, hy - 70, .62, { t: o.t });
  if (P.includes('shovel')) s += g(stroke('M0,0 L0,-300', '#8a5a2b', 14) + path('M-40,0 L40,0 L30,80 Q0,110 -30,80Z', '#9aa5b1', 'stroke="#6b7682" stroke-width="5"'), `translate(${hx},${hy + 60}) rotate(${o.shovelRot ?? 15})`);
  return s;
};

// ---- scene props ----
function burst(x, y, k, s = 1) { // explosion, k 0..1
  if (k <= 0 || k >= 1) return '';
  const r = 60 + Ease.out(k) * 240, op = 1 - clamp((k - .5) / .5);
  const star = n => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r * .55 : r; d += `${i ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`; } return d + 'Z'; };
  return g(path(star(9), '#ff8a2a', `stroke="#c9302c" stroke-width="8"`) + g(path(star(9), '#ffd84a'), 'scale(.62)') + circ(0, 0, r * .22, '#fff7d0'), `translate(${x},${y}) scale(${s}) rotate(${k * 40})`, `opacity="${op}"`)
    + g([[-1, -.3], [1, -.5], [-.4, -1], [.5, -1.1], [0, -.6]].map(([a, b]) => circ(a * r * .8, b * r * .8, r * .45, '#cfc8bd', `opacity="${op * .7}"`)).join(''), `translate(${x},${y}) scale(${s})`);
}
function hillsVT(y, px = 0, fall = .3) {
  let s = path(`M-200,${y} Q100,${y - 280} 420,${y - 150} Q700,${y - 330} 1000,${y - 170} Q1200,${y - 240} 1300,${y - 120} L1300,${y + 200} L-200,${y + 200}Z`, '#7fae69');
  s += path(`M-200,${y + 60} Q200,${y - 130} 560,${y - 20} Q860,${y - 150} 1300,${y} L1300,${y + 300} L-200,${y + 300}Z`, '#5f9650');
  const R = rng(17);
  for (let i = 0; i < 16; i++) {
    const x = -60 + i * 80 + (R() - .5) * 40 + px * .3, yy = y + 20 - Math.sin(i * .9) * 50 + R() * 30;
    const c = R() < fall ? ['#e0802a', '#d0502a', '#f2b233'][Math.floor(R() * 3)] : ['#3f7a45', '#4f8a4a', '#336b3c'][Math.floor(R() * 3)];
    s += rect(x - 6, yy, 12, 40, '#5a3a22') + circ(x, yy - 10, 44 + R() * 16, c, `stroke="${shade(c, -.25)}" stroke-width="4"`);
  }
  return s;
}
function rockWall(x0, x1, yTop, yBot, flip) {
  let s = path(flip ? `M${x0},${yBot} L${x0},${yTop + 60} L${x0 + 90},${yTop} L${x1},${yTop + 120} L${x1},${yBot}Z` : `M${x0},${yBot} L${x0},${yTop + 120} L${x1 - 90},${yTop} L${x1},${yTop + 60} L${x1},${yBot}Z`, '#9a948a', 'stroke="#5e5a54" stroke-width="7"');
  for (let i = 1; i < 6; i++) { const yy = yTop + 70 + i * (yBot - yTop - 70) / 6; s += stroke(`M${x0},${yy} q${(x1 - x0) * .3},-20 ${(x1 - x0) * .6},6 t${(x1 - x0) * .4},-4`, '#6e6960', 5, 'opacity=".75"'); }
  s += path(flip ? `M${x0 + 90},${yTop} L${x1},${yTop + 120} L${x1},${yTop + 150} L${x0 + 60},${yTop + 40}Z` : `M${x1 - 90},${yTop} L${x0},${yTop + 120} L${x0},${yTop + 150} L${x1 - 60},${yTop + 40}Z`, '#5f9650');
  return s;
}
BG.vt_cut = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#6fb3e6'], [.6, '#cde8f4'], [1, '#f3ead2']]);
  s += sun(830 + px * .1, 300, 110, '#ffe08a') + cloud(240 + px * .15, 360, 1, '#fff') + cloud(860 + px * .15, 560, .7, '#fff');
  s += hillsVT(1020, px);
  if (!o.noRock) s += rockWall(-200, 250, 760, 1300) + rockWall(840, 1280, 820, 1300, true);
  s += ground(1180, '#c2ab86', '#d1bc96');
  const R = rng(5); for (let i = 0; i < 26; i++) s += ell(R() * W, 1220 + R() * 700, 10 + R() * 16, 6 + R() * 8, '#a08a68', 'opacity=".8"');
  if (o.keg !== false) s += g(ell(0, -110, 60, 18, '#7a4a22') + rect(-60, -110, 120, 110, '#a0703f', 'stroke="#5a3420" stroke-width="6"') + rect(-62, -80, 124, 12, '#444') + rect(-62, -30, 124, 12, '#444') + `<text x="0" y="-42" text-anchor="middle" font-family="Anton" font-size="30" fill="#2a1a10">POWDER</text>`, `translate(${o.kegX ?? 930},1330) scale(.9)`);
  return s;
};
BG.vt_rock = (t, o = {}) => { // close-up of the rock ledge with the drill hole
  let s = sky([[0, '#6fb3e6'], [1, '#e6f1ea']]);
  s += hillsVT(760, 0, .35);
  s += path('M-200,1040 Q300,980 700,1020 Q1000,1050 1300,1000 L1300,2200 L-200,2200Z', '#a29c91', 'stroke="#5e5a54" stroke-width="8"');
  for (let i = 0; i < 7; i++) s += stroke(`M${-100 + i * 180},${1120 + (i % 3) * 180} q90,-24 190,8`, '#7e7a70', 7, 'opacity=".7"');
  s += ell(540, 1380, 56, 20, '#2a2622') + ell(540, 1376, 40, 12, '#141210');
  return s;
};
function clapHouse(x, y, s = 1, o = {}) {
  let h = rect(-200, -300, 400, 300, o.col || '#f4f1ea', 'stroke="#b8ad94" stroke-width="6"');
  for (let i = 1; i < 10; i++) h += stroke(`M-200,${-300 + i * 30} L200,${-300 + i * 30}`, '#d8d0c0', 3);
  h += path('M-230,-300 L0,-440 L230,-300Z', o.roof || '#6a5a5a', 'stroke="#3a2e2e" stroke-width="6"');
  h += rect(-40, -160, 80, 160, '#7a4a2a', 'stroke="#4a2a14" stroke-width="5"') + rect(-160, -240, 80, 90, '#8cc6ea', 'stroke="#2f4f3a" stroke-width="8"') + rect(80, -240, 80, 90, '#8cc6ea', 'stroke="#2f4f3a" stroke-width="8"');
  h += rect(-176, -246, 14, 102, '#2f6b4f') + rect(-78, -246, 14, 102, '#2f6b4f') + rect(64, -246, 14, 102, '#2f6b4f') + rect(162, -246, 14, 102, '#2f6b4f');
  if (o.sign) h += g(rect(-120, -50, 240, 80, '#2f4f3a', 'stroke="#f2c230" stroke-width="6" rx="8"') + `<text x="0" y="12" text-anchor="middle" font-family="Anton" font-size="52" fill="#f2c230">${o.sign}</text>`, 'translate(0,-380) scale(.8)');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function steeple(x, y, s = 1) {
  let c = rect(-120, -300, 240, 300, '#f4f1ea', 'stroke="#b8ad94" stroke-width="6"') + path('M-140,-300 L0,-400 L140,-300Z', '#6a5a5a', 'stroke="#3a2e2e" stroke-width="6"');
  c += rect(-45, -520, 90, 140, '#f4f1ea', 'stroke="#b8ad94" stroke-width="6"') + path('M-55,-520 L0,-740 L55,-520Z', '#f4f1ea', 'stroke="#b8ad94" stroke-width="6"') + rect(-20, -480, 40, 56, '#3a2e2e');
  c += rect(-34, -140, 68, 140, '#7a4a2a');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
BG.vt_town = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#6fb3e6'], [.6, '#cde8f4'], [1, '#f3ead2']]);
  s += sun(170 + px * .1, 300, 100, '#ffe08a') + cloud(760 + px * .15, 330, .9, '#fff');
  s += hillsVT(950, px);
  s += steeple(820 + px * .4, 1160, .9);
  s += clapHouse(240 + px * .5, 1180, .9, { sign: o.sign ?? 'HOTEL' });
  s += ground(1170, '#b9a27a', '#c9b48c');
  s += path('M-200,1300 Q540,1250 1280,1300 L1280,1500 Q540,1440 -200,1500Z', '#a68d66', 'opacity=".6"');
  return s;
};
BG.porch = (t, o = {}) => { // standing on the hotel porch
  let s = rect(-200, -200, W + 400, 1700, '#f4f1ea');
  for (let y = 0; y < 1500; y += 46) s += stroke(`M-200,${y} L1280,${y}`, '#d8d0c0', 4);
  s += rect(560, 420, 300, 820, '#7a4a2a', 'stroke="#4a2a14" stroke-width="8"') + rect(600, 470, 220, 300, '#8a5a32', 'stroke="#4a2a14" stroke-width="5"') + rect(600, 820, 220, 360, '#8a5a32', 'stroke="#4a2a14" stroke-width="5"') + circ(800, 860, 14, PG_GOLD);
  s += rect(60, 460, 340, 440, '#8cc6ea', 'stroke="#2f4f3a" stroke-width="14"') + stroke('M230,460 L230,900 M60,680 L400,680', '#2f4f3a', 10) + rect(30, 450, 34, 460, '#2f6b4f') + rect(396, 450, 34, 460, '#2f6b4f');
  s += g(rect(-170, -50, 340, 100, '#2f4f3a', 'stroke="#f2c230" stroke-width="7" rx="10"') + `<text x="0" y="22" text-anchor="middle" font-family="Anton" font-size="66" fill="#f2c230">HOTEL</text>`, 'translate(710,300)');
  s += rect(-200, 1240, W + 400, 700, '#9a6a3a') + rect(-200, 1240, W + 400, 24, '#5a3420');
  for (let i = 0; i < 9; i++) s += stroke(`M-200,${1300 + i * 80} L1280,${1300 + i * 80}`, '#7a4a22', 5);
  s += rect(-200, -200, W + 400, 160, '#5a4a4a') + rect(-200, -40, W + 400, 30, '#3a2e2e');
  s += rect(-20, -20, 50, 1290, '#f4f1ea', 'stroke="#b8ad94" stroke-width="6"') + rect(1050, -20, 50, 1290, '#f4f1ea', 'stroke="#b8ad94" stroke-width="6"');
  return s;
};
function rockingChair(x, y, s = 1) {
  return g(rect(-120, -420, 24, 420, '#7a4a22', 'stroke="#4a2a14" stroke-width="5"') + rect(96, -420, 24, 420, '#7a4a22', 'stroke="#4a2a14" stroke-width="5"') + [0, 1, 2, 3].map(i => rect(-100, -400 + i * 60, 200, 18, '#8a5a32')).join('') + rect(-150, -150, 300, 30, '#8a5a32', 'stroke="#4a2a14" stroke-width="5"') + stroke('M-180,0 Q0,40 180,0', '#5a3420', 14), `translate(${x},${y}) scale(${s})`);
}
BG.sickroom = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, 1600, o.wall || '#e6d6a8');
  for (let x = -200; x < 1300; x += 90) s += rect(x, -200, 30, 1600, '#000', 'opacity=".04"');
  s += rect(620, 300, 320, 380, o.night ? '#26305a' : '#9fd0ee', 'stroke="#6b4a2a" stroke-width="16"') + (o.night ? moon(780, 420, 50) : path('M620,600 Q780,520 940,590 L940,680 L620,680Z', '#6f9e5a')) + stroke('M780,300 L780,680 M620,490 L940,490', '#6b4a2a', 10);
  s += path('M600,290 Q560,500 590,700 L640,700 Q620,500 650,290Z', '#b8302b') + path('M960,290 Q1000,500 970,700 L920,700 Q940,500 910,290Z', '#b8302b');
  s += rect(-200, 1380, W + 400, 700, '#8a5a32') + rect(-200, 1380, W + 400, 18, '#5a3420');
  for (let i = 0; i < 12; i++) s += stroke(`M${-200 + i * 130},1398 L${-500 + i * 170},1920`, '#6b4423', 5, 'opacity=".7"');
  if (o.lamp !== false) s += g(rect(-40, -20, 80, 20, '#7a4a22') + rect(-14, -120, 28, 100, '#b88a12') + ell(0, -160, 44, 56, '#ffe7a0', 'opacity=".85"') + circ(0, -150, 160, '#ffd56b', 'opacity=".12"'), 'translate(160,1000)') + rect(80, 1000, 160, 380, '#7a4a22', 'stroke="#4a2a14" stroke-width="6"');
  return s;
};
function bedBack(x, y, s = 1) { return g(rect(-420, -520, 50, 520, '#6b4423', 'stroke="#3a2416" stroke-width="6"') + path('M-420,-520 Q-395,-580 -370,-520Z', '#6b4423') + rect(-400, -250, 820, 120, '#f4f1ea', 'stroke="#b8ad94" stroke-width="6" rx="30"') + ell(-290, -270, 110, 50, '#fff', 'stroke="#c8c0b0" stroke-width="5"') + rect(-420, -140, 860, 140, '#6b4423', 'stroke="#3a2416" stroke-width="6"'), `translate(${x},${y}) scale(${s})`); }
function bedFront(x, y, s = 1, col = '#4f6fa8') { return g(path('M-250,-250 Q-100,-290 60,-260 Q260,-240 420,-250 L430,-110 L-250,-110Z', col, `stroke="${shade(col, -.35)}" stroke-width="6"`) + [0, 1, 2, 3].map(i => rect(-220 + i * 160, -240, 70, 120, '#fff', 'opacity=".14"')).join('') + rect(380, -400, 50, 400, '#6b4423', 'stroke="#3a2416" stroke-width="6"'), `translate(${x},${y}) scale(${s})`); }
function coffin(x, y, s = 1, o = {}) { // standing, origin bottom centre
  let c = path('M-70,0 L-110,-380 L-60,-520 L60,-520 L110,-380 L70,0Z', '#7a4a22', 'stroke="#3a2416" stroke-width="8"') + path('M-50,-20 L-84,-380 L-44,-496 L44,-496 L84,-380 L50,-20Z', '#8f5a2c');
  c += stroke('M0,-460 L0,-300 M-50,-400 L50,-400', '#c9a227', 12);
  return g(c, `translate(${x},${y}) scale(${s}) rotate(${o.rot || 0})`);
}
function coffinFlat(x, y, s = 1, open = true) { // lying, seen from the side (cutaway), origin centre
  let c = path('M-380,-60 L-300,-110 L380,-100 L420,-50 L420,60 L-380,60Z', '#5a3420', 'stroke="#2a1a10" stroke-width="8"') + rect(-360, -80, 760, 130, '#e8dcc2', 'opacity=".9"');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function coffinFlatFront(x, y, s = 1) { return g(rect(-390, 0, 820, 70, '#7a4a22', 'stroke="#2a1a10" stroke-width="8"') + stroke('M-300,34 L340,34', '#5a3420', 5), `translate(${x},${y}) scale(${s})`); }
function suitOnHanger(x, y, s = 1) { return g(stroke('M0,-40 Q0,-70 20,-70 Q36,-66 30,-52', '#8a8a8a', 6) + stroke('M-100,0 L0,-40 L100,0', '#8a5a2a', 10) + path('M-96,0 L96,0 L110,300 L30,300 L0,120 L-30,300 L-110,300Z', '#1d1b22', 'stroke="#000" stroke-width="5"') + path('M-24,0 L0,70 L24,0Z', '#f4f1ea') + stroke('M-6,20 L6,20 L10,60 L0,72 L-10,60Z', '#1d1b22', 3), `translate(${x},${y}) scale(${s})`); }
function ox(x, y, s = 1, t = 0, walk = 0) {
  const lg = i => Math.sin(t * 8 * walk + i * Math.PI) * 14 * walk;
  let o = '';
  for (const [lx, i] of [[-120, 0], [-70, 1], [80, 1], [130, 0]]) o += g(rect(-14, 0, 28, 110, '#6b4a2a', 'rx="10" stroke="#3a2416" stroke-width="4"') + rect(-16, 96, 32, 18, '#2a1a10', 'rx="5"'), `translate(${lx},-110) rotate(${lg(i)})`);
  o += ell(0, -170, 190, 100, '#8a5a32', 'stroke="#4a2a14" stroke-width="6"') + ell(40, -140, 80, 50, '#a0703f', 'opacity=".6"');
  o += g(ell(0, 0, 70, 60, '#8a5a32', 'stroke="#4a2a14" stroke-width="6"') + ell(-30, 30, 44, 30, '#e3b88a', 'stroke="#4a2a14" stroke-width="5"') + circ(-44, 28, 6, '#2a1a10') + circ(-20, 30, 6, '#2a1a10') + circ(-10, -14, 10, '#1d1a1a') + stroke('M-30,-40 Q-80,-90 -40,-110 M30,-40 Q80,-90 40,-110', '#f4f1ea', 16) + ell(50, -30, 26, 14, '#6b4a2a'), 'translate(-220,-200)');
  o += stroke('M180,-170 Q230,-140 220,-80', '#6b4a2a', 10);
  return g(o, `translate(${x},${y}) scale(${s})`);
}
function cartBack(x, y, s = 1) { return g(rect(-280, -160, 560, 40, '#8a5a32', 'stroke="#4a2a14" stroke-width="6"') + stroke('M-280,-140 L-520,-160', '#6b4423', 16), `translate(${x},${y}) scale(${s})`); }
function cartFront(x, y, s = 1, t = 0, spin = 0) { return g(rect(-290, -280, 580, 150, '#a0703f', 'stroke="#4a2a14" stroke-width="7"') + [0, 1, 2, 3].map(i => stroke(`M${-290 + i * 145 + 72},-280 L${-290 + i * 145 + 72},-130`, '#6b4423', 6)).join('') + g(circ(0, 0, 120, 'none', 'stroke="#4a2a14" stroke-width="22"') + [0, 45, 90, 135].map(a => stroke(`M${-110 * Math.cos(a * Math.PI / 180)},${-110 * Math.sin(a * Math.PI / 180)} L${110 * Math.cos(a * Math.PI / 180)},${110 * Math.sin(a * Math.PI / 180)}`, '#6b4423', 12)).join('') + circ(0, 0, 24, '#4a2a14'), `translate(0,-120) rotate(${t * spin * -200})`), `translate(${x},${y}) scale(${s})`); }
function horse(x, y, s = 1, t = 0, ph = 0, col = '#6b4a2a') {
  const lg = i => Math.sin(t * 12 + ph + i * Math.PI) * 26;
  let h = '';
  for (const [lx, i] of [[-100, 0], [-60, 1], [70, 1], [110, 0]]) h += g(rect(-11, 0, 22, 130, shade(col, -.1), 'rx="8" stroke="#2a1a10" stroke-width="4"') + rect(-13, 120, 26, 16, '#1a120c', 'rx="4"'), `translate(${lx},-130) rotate(${lg(i)})`);
  h += ell(0, -180, 160, 70, col, 'stroke="#2a1a10" stroke-width="6"');
  h += path('M-120,-210 L-200,-330 Q-230,-360 -270,-330 L-290,-290 Q-290,-270 -260,-270 L-200,-270 L-140,-160Z', col, 'stroke="#2a1a10" stroke-width="6"') + path('M-200,-330 Q-150,-300 -130,-220 L-150,-220 Q-170,-290 -210,-320Z', '#2a1a10') + circ(-240, -318, 7, '#1a120c') + path('M-228,-350 L-218,-380 L-206,-346Z', col, 'stroke="#2a1a10" stroke-width="4"');
  h += stroke(`M150,-200 Q${200 + Math.sin(t * 8 + ph) * 10},-160 190,-90`, '#2a1a10', 18);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function coachBack(x, y, s = 1) {
  let c = path('M-260,-460 Q-280,-180 -230,-140 L260,-140 Q300,-180 280,-460 Q10,-500 -260,-460Z', '#8a2a2a', 'stroke="#3a1414" stroke-width="8"');
  c += rect(-160, -420, 150, 130, '#f3d58a', 'stroke="#5a2a14" stroke-width="7"') + rect(40, -420, 150, 130, '#f3d58a', 'stroke="#5a2a14" stroke-width="7"') + rect(-300, -520, 620, 60, '#3a2a20', 'rx="12"');
  c += path('M-380,-300 L-260,-300 L-260,-260 L-400,-260Z', '#5a3420', 'stroke="#2a1a10" stroke-width="6"');
  c += stroke('M-320,-380 L-320,-300', '#5a3420', 10);
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function coachFront(x, y, s = 1, t = 0) { return g([-170, 190].map(wx => g(circ(0, 0, 100, 'none', 'stroke="#2a1a10" stroke-width="18"') + [0, 45, 90, 135].map(a => stroke(`M${-92 * Math.cos(a * Math.PI / 180)},${-92 * Math.sin(a * Math.PI / 180)} L${92 * Math.cos(a * Math.PI / 180)},${92 * Math.sin(a * Math.PI / 180)}`, '#c9a227', 8)).join(''), `translate(${wx},-100) rotate(${-t * 300})`)).join(''), `translate(${x},${y}) scale(${s})`); }
BG.chile = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#f0a85a'], [.55, '#f6d29a'], [1, '#fbe8c0']]);
  s += sun(820 + px * .1, 330, 150, '#ffb347');
  s += path('M-200,1000 L60,560 L220,760 L420,420 L620,760 L800,520 L1000,800 L1280,600 L1280,1100 L-200,1100Z', '#8a7aa6', 'stroke="#5a4a76" stroke-width="7"');
  s += path('M60,560 L130,680 L90,650 L40,690Z M420,420 L500,560 L440,530 L380,570 L350,540Z M800,520 L870,640 L820,610 L760,630Z', '#f7f3ff');
  s += path('M-200,1080 Q200,900 560,1020 Q860,920 1280,1040 L1280,1300 L-200,1300Z', '#c99a5a');
  s += ground(1180, '#e3c48a', '#ecd29c');
  for (const [cx, cs] of [[120, 1], [980, .8]]) s += g(rect(-24, -220, 48, 220, '#4f8a43', 'rx="24" stroke="#2f5a2a" stroke-width="5"') + path('M-24,-100 L-70,-100 L-70,-170', 'none', 'stroke="#2f5a2a" stroke-width="40" stroke-linecap="round"') + path('M-24,-100 L-70,-100 L-70,-170', 'none', 'stroke="#4f8a43" stroke-width="30" stroke-linecap="round"'), `translate(${cx + px * .5},1330) scale(${cs})`);
  return s;
};
BG.stage_ny = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, 1700, '#5a1420');
  for (let i = 0; i < 14; i++) s += path(`M${-200 + i * 110},-200 Q${-145 + i * 110},600 ${-200 + i * 110},1500 L${-90 + i * 110},1500 Q${-145 + i * 110 + 20},600 ${-90 + i * 110},-200Z`, i % 2 ? '#8a1f2a' : '#a02432');
  s += rays(540, -100, '#fff6c8', 12, .12, t, 2400);
  s += g(rect(-420, -70, 840, 140, '#f2c230', 'stroke="#8a5a12" stroke-width="10" rx="12"') + `<text x="0" y="36" text-anchor="middle" font-family="Anton" font-size="96" fill="#5a1420">SEE THE IRON MAN!</text>`, 'translate(540,240)');
  s += rect(-200, 1380, W + 400, 700, '#7a4a22') + rect(-200, 1380, W + 400, 30, '#4a2a14');
  for (let i = 0; i < 12; i++) s += circ(-160 + i * 120, 1420, 16, '#fff3c4', 'opacity=".9"');
  return s;
};
BG.grave_night = (t, o = {}) => {
  const surf = o.surf ?? 760;
  let s = sky([[0, '#0e1430'], [1, '#33507f']]) + moon(820, 260, 80);
  const R0 = rng(2); for (let i = 0; i < 30; i++) s += circ(R0() * W, R0() * (surf - 200), 2 + R0() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += treeRow(surf - 10, .7, ['#1f4a3d', '#244f43'], null, 21, 10);
  s += rect(-200, surf, W + 400, 40, '#4f7a3a');
  for (const cx of [120, 940]) s += path(`M${cx - 60},${surf} L${cx - 60},${surf - 130} Q${cx},${surf - 200} ${cx + 60},${surf - 130} L${cx + 60},${surf}Z`, '#9a9488', 'stroke="#5e5a54" stroke-width="6"');
  s += rect(-200, surf + 40, W + 400, H, '#5a3520');
  const R = rng(7); for (let i = 0; i < 30; i++) s += ell(R() * W, surf + 120 + R() * (H - surf), 10 + R() * 14, 7 + R() * 8, '#4a2a18', 'opacity=".8"');
  if (o.shaft) s += rect(140, surf + 40, 800, o.shaft, '#3a2214');
  return s;
};
BG.harvard = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, 1600, '#4a2620');
  for (let i = 0; i < 8; i++) s += rect(-140 + i * 180, 120, 140, 1100, '#5a2e26', 'stroke="#321812" stroke-width="6"');
  s += rect(-200, -200, W + 400, 200, '#321812') + rect(-200, 0, W + 400, 30, '#a07040');
  s += g(rect(-300, -60, 600, 120, '#1d1210', 'stroke="#a07040" stroke-width="8" rx="8"') + `<text x="0" y="28" text-anchor="middle" font-family="Anton" font-size="72" fill="#f2d79a">ANATOMY MUSEUM</text>`, 'translate(540,170)');
  s += path('M340,-200 L740,-200 L1000,1500 L80,1500Z', '#fff6d8', 'opacity=".08"');
  for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) s += rect(-200 + c * 170, 1300 + r * 100, 170, 100, (r + c) % 2 ? '#2a2a34' : '#d8d4cc');
  return s;
};
// glass case with the skull and the iron, side by side. origin = bottom centre of the case
function caseContents(x, y, s = 1, t = 0, o = {}) {
  let c = rect(-300, -40, 600, 40, '#2a1a10') + rect(-280, -60, 560, 24, '#6b4423');
  c += g(rect(-60, -40, 120, 30, '#2a1a10') + rect(-20, -150, 40, 120, '#3a2416'), 'translate(-120,-40)') + skullSvg(-120, -320, 1.15, { t, glint: o.glint, chatter: o.chatter });
  c += ironBar(170, -70, 0, 1, 660) + rect(120, -80, 100, 24, '#3a2416');
  c += g(rect(-100, -26, 200, 52, '#f2d79a', 'stroke="#a07040" stroke-width="5"') + `<text x="0" y="12" text-anchor="middle" font-family="Anton" font-size="32" fill="#2a1a10">P. GAGE 1848</text>`, 'translate(0,-10)');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function glassFront(x, y, s = 1, w = 680, h = 860) {
  let c = rect(-w / 2, -h, w, h, '#cfeaf5', 'opacity=".14"') + rect(-w / 2, -h, w, h, 'none', 'stroke="#e8f6fb" stroke-width="10" opacity=".85"');
  c += path(`M${-w / 2 + 60},${-h + 30} L${-w / 2 + 140},${-h + 30} L${-w / 2 + 20},${-h + 330} L${-w / 2 + 20},${-h + 180}Z`, '#fff', 'opacity=".28"') + path(`M${w / 2 - 80},${-260} L${w / 2 - 30},${-260} L${w / 2 - 120},-40 L${w / 2 - 170},-40Z`, '#fff', 'opacity=".2"');
  c += rect(-w / 2 - 20, -h - 30, w + 40, 30, '#6b4423', 'stroke="#3a2416" stroke-width="5"') + rect(-w / 2 - 30, 0, w + 60, 260, '#6b4423', 'stroke="#3a2416" stroke-width="7"') + rect(-w / 2, 40, w, 180, '#5a3420');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
// 1800s crowd seen from behind; modern:true → phones up
function crowd1848(t, o = {}) {
  const R = rng(o.seed || 5); let s = '';
  const rows = o.rows || 1, per = o.per || 5, y0 = o.y ?? 1700;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const x = 60 + (i + (r % 2) * .5) * (W - 120) / (per - 1 + .5) + (R() - .5) * 30;
    const y = y0 + r * 150 + (R() - .5) * 20, sc = (o.s ?? 1) * (1 + r * .18);
    const col = ['#2f3240', '#5b4634', '#2c3f7a', '#6b2a2a', '#3f5a3a', '#7e4fb0'][Math.floor(R() * 6)];
    const hair = ['#1f1a1c', '#3b2a1e', '#7a5230', '#c9a060'][Math.floor(R() * 4)];
    const kind = o.modern ? 'none' : ['top', 'bonnet', 'slouch'][Math.floor(R() * 3)];
    const bob = Math.sin(t * 2 + i) * 4;
    let p = path('M-120,140 Q-120,10 0,0 Q120,10 120,140Z', col) + stroke('M-30,10 L0,70 L30,10', shade(col, -.25), 6);
    const hy = -70 + bob;
    p += circ(0, hy, 78, hair);
    if (kind === 'top') p += rect(-96, hy - 70, 192, 20, '#1d1b22', 'rx="8"') + rect(-60, hy - 190, 120, 130, '#26232c');
    if (kind === 'bonnet') p += path(`M-92,${hy + 20} Q-100,${hy - 110} 0,${hy - 110} Q100,${hy - 110} 92,${hy + 20}Z`, '#f1e4c8', 'stroke="#c8b890" stroke-width="5"');
    if (kind === 'slouch') p += ell(0, hy - 48, 130, 26, '#6b4a2f') + path(`M-66,${hy - 50} Q-70,${hy - 140} 0,${hy - 138} Q70,${hy - 140} 66,${hy - 50}Z`, '#6b4a2f');
    if (o.modern) { const up = Math.sin(t * 1.5 + i) * 6; p += stroke(`M60,60 L90,${-60 + up}`, col, 30) + g(rect(-34, -60, 68, 110, '#1b1b22', 'rx="10"') + rect(-28, -52, 56, 92, '#8fd3ff', 'rx="5"'), `translate(96,${-120 + up}) rotate(8)`); }
    s += g(p, `translate(${x},${y}) scale(${sc})`);
  }
  return s;
}
function paperBall(x, y, s = 1, rot = 0) { return g(path('M-30,-20 L-10,-34 L18,-28 L34,-6 L26,24 L0,34 L-26,22 L-36,0Z', '#f6efdc', 'stroke="#a8997a" stroke-width="5"') + stroke('M-20,-10 L10,4 M0,-26 L-6,20 M14,-18 L22,14', '#c8bca0', 3), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function bigBook(x, y, s = 1, t = 0) {
  let b = path('M-420,-260 Q-210,-300 0,-250 Q210,-300 420,-260 L420,220 Q210,180 0,230 Q-210,180 -420,220Z', '#f6efdc', 'stroke="#7a4a22" stroke-width="10"') + stroke('M0,-250 L0,230', '#c8bca0', 6);
  b += path('M-440,-240 L-440,250 Q-210,210 0,258 Q210,210 440,250 L440,-240', 'none', 'stroke="#8a2a2a" stroke-width="18"');
  b += skullSvg(-210, -20, .95, { t }) + ironBar(-150, 170, -28, .68, 560);
  b += `<text x="210" y="-160" text-anchor="middle" font-family="Anton" font-size="56" fill="#2a1a10">CHAPTER 1</text><text x="210" y="-96" text-anchor="middle" font-family="Anton" font-size="44" fill="#8a2a2a">PHINEAS GAGE</text>`;
  for (let i = 0; i < 6; i++) b += rect(80, -50 + i * 40, 260, 12, '#b8ad94');
  return g(b, `translate(${x},${y}) scale(${s}) rotate(${Math.sin(t * 1.5) * 1.5})`);
}
function drillBit(x, y, s = 1) { return g(rect(-12, -360, 24, 360, '#8a909a', 'stroke="#3a3e44" stroke-width="5"') + path('M-12,0 L12,0 L0,26Z', '#5a5e64') + rect(-20, -380, 40, 24, '#5a5e64', 'rx="6"'), `translate(${x},${y}) scale(${s})`); }
function sledge(x, y, rot, s = 1) { return g(rect(-10, 0, 20, 300, '#a0703f', 'stroke="#6b4423" stroke-width="4" rx="6"') + rect(-70, -40, 140, 60, '#5a5e64', 'stroke="#2a2e34" stroke-width="6" rx="8"'), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function powderHorn(x, y, rot, s = 1) { return g(path('M-120,-30 Q0,-70 110,-10 L120,20 Q0,-20 -120,20Z', '#efe4c4', 'stroke="#7a6a4a" stroke-width="6"') + rect(108, -12, 36, 30, '#5a3420', 'rx="6"') + stroke('M-80,-40 Q-100,-90 -40,-100', '#5a3420', 6), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function sandBucket(x, y, s = 1) { return g(path('M-70,-110 L70,-110 L56,0 L-56,0Z', '#a0703f', 'stroke="#5a3420" stroke-width="6"') + ell(0, -110, 70, 16, '#e8cf8a', 'stroke="#5a3420" stroke-width="5"') + rect(-72, -80, 144, 12, '#5a3420') + `<text x="0" y="-26" text-anchor="middle" font-family="Anton" font-size="40" fill="#fff6e2" stroke="#2a1a10" stroke-width="2">SAND</text>`, `translate(${x},${y}) scale(${s})`); }
function motionLines(x, y, n = 5, len = 200, col = '#fff') { let s = ''; for (let i = 0; i < n; i++) s += stroke(`M${x + (i - n / 2) * 40},${y + (i % 2) * 60} l0,${len}`, col, 8, 'opacity=".7"'); return s; }
const redTint = (op = .18) => rect(-200, -200, W + 400, H + 400, '#6ad14f', `opacity="${op}"`);

// =====================================================================
// CAST
// =====================================================================
const HERO = { outfit: 'worker', hair: 'short', hairColor: '#3b2a1e', robe: '#8fb3d9', skin: '#e0b48a' };
const HURT = { ...HERO, hole: true };
const PATCHED = { ...HERO, hole: true, patch: true };
const DOC = { outfit: 'suit', hair: 'short', hairColor: '#5a3a22', hat: 'tophat', beard: 'sideburns', skin: '#e3b88a' };
const BOSS = { outfit: 'suit', robe: '#4a3a2a', belt: '#4a3a2a', hair: 'short', hairColor: '#8a8a8a', hat: 'tophat', band: '#8a2a2a', beard: 'mustache', skin: '#e0b48a' };

window.STORY = {
  title: 'The Iron Head',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    hurt: HURT,
    patched: PATCHED,
    doc: DOC,
    olddoc: { ...DOC, hairColor: '#cfcac0', beard: 'full' },
    boss: BOSS,
    helper: { outfit: 'worker', robe: '#c9665a', hair: 'shaggy', hairColor: '#7a5230', hat: 'slouch', scarf: '#2c3f7a', skin: '#e3b88a' },
    worker2: { outfit: 'worker', robe: '#9cc07a', hair: 'short', hat: 'slouch', hatCol: '#4a3a2a', beard: 'full', hairColor: '#2a1d17', braces: '#3a2a20' },
    man: { outfit: 'tunic', robe: '#5b6a8a', belt: '#2a2a3a', hair: 'short', hat: 'slouch', beard: 'chin', hairColor: '#5a3a22', pattern: 'none' },
    lady: { outfit: 'dress', hair: 'updo', hairColor: '#3b2a1e', hat: 'bonnet', robe: '#2e8b57', pattern: 'none', belt: '#f4f1ea', collar: '#f4f1ea' },
    kid: { outfit: 'dress', hair: 'buns', hairColor: '#7a5230', robe: '#d6334a', pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c' },
    coffinman: { outfit: 'apron', robe: '#6b5a44', hair: 'short', hairColor: '#9a9a9a', beard: 'full', skin: '#e0b48a' },
    digger: { outfit: 'worker', robe: '#6b6a7a', hair: 'shaggy', hat: 'slouch', hatCol: '#3a3030', hairColor: '#2a1d17', braces: '#2a2020', scarf: '#5a3a22' },
    chileno: { ...PATCHED, outfit: 'poncho', hat: 'chupalla', ponchoCol: '#b8302b' },
    visitor: { outfit: 'suit', robe: '#3f6fb5', belt: '#3f6fb5', hair: 'bob', hairColor: '#c9a060', skin: '#e3b88a' },
    visitor2: { outfit: 'tunic', robe: '#2e8b57', hair: 'curly', hairColor: '#1f1a1c', skin: '#9a6a44', pattern: 'none' },
  },
  captions: { skip: ['The Iron Head'], red: ['you have to live one', 'so cooked', 'through your head', 'business enough', "how you're alive", 'forgets the sand', 'Boom', 'top of your skull', 'eighty feet', 'start talking', 'coffin maker', 'one eye', 'not you anymore', 'swear', 'no longer Gage', 'best friend', 'six horses', 'you die', 'bury the bar', 'dig you up', 'your skull', 'Side by side', 'Phineas Gage'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Iron Head-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE IRON HEAD', halo: true, bg: '#6e1a1a', char: { ...HERO, rod: true, expr: 'shocked' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'curly', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
      { label: 'THE STOMACH WINDOW', char: { outfit: 'tunic', robe: '#f1ece1', hair: 'short', hairColor: '#2a1d17', expr: 'worried', pattern: 'none' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Iron Head-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1250, s: 1.15, expr: 'shocked', rod: true, noBob: true,
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE IRON', 'HEAD'], y: 1260, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'An iron bar just flew', bg: 'vt_cut', music: 'mischief',
      cam: { s0: 1.35, s1: 1.45, oy: 1050 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, expr: 'neutral', noBob: true,
        keys: [{ at: 'flew', expr: 'shocked' }, { at: 'flew', fx: 'shake', dur: .5, amp: 12 }, { at: 'head$', hole: true }] }],
      front: (t, lt, sh) => {
        const t0 = sh.R('flew'), q = (t - t0) / .7;
        if (q < 0) return '';
        if (q > 1.3) return '';
        return rodAt(540, 1780, 1.45, lerp(-40, 1500, Ease.in(clamp(q))), { lines: q < 1 });
      },
      sfx: [{ at: 'flew', name: 'whoosh_big' }, { at: 'head', name: 'boom', gain: -6 }],
    },
    { at: "And now you're sitting on a porch", bg: 'porch',
      cam: { s0: 1.0, s1: 1.06 },
      back: () => rockingChair(540, 1760, 1.2),
      actors: [
        { id: 'man', x: 180, y: 1900, s: 1.2, expr: 'shocked', z: 3 },
        { id: 'lady', x: 900, y: 1900, s: 1.2, expr: 'scared', z: 3 },
        { id: 'hurt', x: 540, y: 1700, s: 1.2, pose: 'seated', expr: 'happy', talk: true }],
      sfx: [{ at: 'porch', name: 'pop', gain: -8 }, { at: 'chatting', name: 'pop_hi', gain: -8 }],
    },
    { at: 'A doctor runs up', bg: 'vt_town', bgo: { sign: 'HOTEL' }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'hurt', x: 300, y: 1760, s: 1.2, pose: 'seated', expr: 'happy', look: 1 },
        { id: 'doc', x: 1350, y: 1780, s: 1.3, expr: 'worried', props: ['bag'],
          keys: [{ at: 0, x: 800, dur: .6, ease: 'out' }, { at: .05, fx: 'hop', dur: .25, amp: 30 }, { at: .3, fx: 'hop', dur: .25, amp: 30 }] }],
      back: () => rockingChair(300, 1800, 1.0),
      sfx: [{ at: 'runs', name: 'whoosh_fast' }],
    },
    { at: "You say, here's business", bg: 'porch',
      cam: { s0: 1.15, s1: 1.22, oy: 1250 },
      back: () => rockingChair(380, 1800, 1.2),
      actors: [
        { id: 'hurt', x: 380, y: 1740, s: 1.3, pose: 'seated', expr: 'happy', talk: true, look: 1, keys: [{ at: 'for you$', talk: false, expr: 'smug' }] },
        { id: 'doc', x: 920, y: 1920, s: 1.45, expr: 'shocked', props: ['bag'], look: -1 }],
      overlays: [{ type: 'bubble', at: 'business', text: "HERE'S BUSINESS<br>ENOUGH FOR YOU!", x: 560, y: 760 }],
    },
    { at: 'But nobody can explain', bg: 'vt_town', bgo: { sign: 'HOTEL' },
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'doc', x: 200, y: 1820, s: 1.2, expr: 'shocked', pose: 'cover', hands: [[-90, -125], [60, -470]] },
        { id: 'hurt', x: 540, y: 1740, s: 1.2, pose: 'seated', expr: 'happy', keys: [{ at: 'alive', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'lady', x: 880, y: 1820, s: 1.2, expr: 'worried', keys: [{ at: 'alive', expr: 'shocked' }] }],
      back: () => rockingChair(540, 1780, 1.0),
      overlays: [{ type: 'label', at: 'explain', text: '???', size: 160, y: 200 }],
      sfx: [{ at: 'alive', name: 'uhoh', gain: -6 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Vermont', bg: 'vt_cut', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'helper', x: 250, y: 1620, s: .75, pose: 'swing', expr: 'happy' },
        { id: 'hero', x: 560, y: 1660, s: .85, expr: 'happy', props: ['iron'], ironDY: 120, ironLen: 440 },
        { id: 'worker2', x: 840, y: 1610, s: .72, pose: 'hold', expr: 'neutral' }],
      overlays: [{ type: 'location', title: 'VERMONT', sub: '1848 · CAVENDISH', y: 170 }],
    },
    { at: "You're twenty five", bg: 'vt_cut', bgo: { keg: false },
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [{ id: 'hero', x: 420, y: 1800, s: 1.4, expr: 'happy', props: ['iron'], keys: [{ at: 'blast', expr: 'shocked' }, { at: 'railroad', expr: 'happy' }] }],
      back: (t, lt, sh) => burst(860, 900, (t - sh.R('blast')) / .9, 1.2),
      overlays: [{ type: 'label', at: 'twenty five', until: 'blast', text: 'AGE 25', size: 130, y: 220 }],
      shakes: [{ at: 'blast', amp: 22, dur: .4 }],
      sfx: [{ at: 'blast', name: 'boom', gain: -4 }],
    },
    { at: 'Your boss says', bg: 'vt_cut',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'boss', x: 250, y: 1800, s: 1.3, expr: 'happy', pose: 'point', talk: true, keys: [{ at: "got$", talk: false }] },
        { id: 'hero', x: 780, y: 1800, s: 1.3, expr: 'happy', pose: 'hips', keys: [{ at: 'best foreman', expr: 'smug' }, { at: 'best foreman', fx: 'hop', dur: .3, amp: 25 }] }],
      sfx: [{ at: 'best', name: 'sparkle', gain: -6 }],
    },
    { at: 'Smart', bg: 'sunvoid', bgo: { top: '#2c3f7a', bot: '#16234a', sunCol: '#f2c230' },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, expr: 'happy', pose: 'wave', keys: [{ at: 'Polite', fx: 'nod', dur: .5 }, { at: 'Careful', pose: 'hold', expr: 'serene' }] }],
      overlays: [
        { type: 'label', at: 'Smart', text: 'SMART', size: 120, y: 120 },
        { type: 'label', at: 'Polite', text: 'POLITE', size: 120, y: 270 },
        { type: 'label', at: 'Careful', text: 'CAREFUL', size: 120, y: 420 }],
      sfx: [{ at: 'Smart', name: 'ding', gain: -8 }, { at: 'Polite', name: 'ding', gain: -6 }, { at: 'Careful', name: 'ding', gain: -4 }],
    },
    { at: 'Drill a hole', bg: 'vt_rock', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'helper', x: 860, y: 1500, s: 1.0, expr: 'happy', pose: 'swing', z: -1 }],
      front: (t, lt, sh) => {
        const t0 = sh.R('Drill'), hits = t < t0 ? 0 : Math.abs(Math.sin((t - t0) * 7));
        return drillBit(540, 1380, 1.2) + sledge(600, 900 - hits * 40, -60 + hits * 30, 1.1);
      },
      sfx: [{ at: 'Drill', name: 'thud', gain: -6 }, { at: 'hole', name: 'thud', gain: -4 }],
    },
    { at: 'Pour in powder', bg: 'vt_rock',
      cam: { s0: 1.3, s1: 1.38, oy: 1400 },
      front: (t, lt) => {
        let s = powderHorn(660, 1180, 38, 1.2);
        for (let i = 0; i < 10; i++) { const q = ((t * 1.8 + i / 10) % 1); s += circ(545 + Math.sin(i) * 8, 1250 + q * 130, 7, '#1a1a1a', `opacity="${1 - q * .5}"`); }
        return s;
      },
      sfx: [{ at: 'powder', name: 'typing', gain: -10 }],
    },
    { at: 'Tamp it down', bg: 'vt_cut',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 480, y: 1800, s: 1.45, expr: 'happy', props: ['iron'], ironDY: 200, ironLen: 560, hands: [[40, -160], [50, -200]],
        keys: [{ at: 'Tamp', headDY: 6, dur: .15 }, { at: 'down', headDY: 0, dur: .15 }, { at: 'long iron', expr: 'smug' }] }],
      overlays: [{ type: 'label', at: 'long iron bar', text: '13 POUNDS', size: 120, y: 200 }],
      sfx: [{ at: 'Tamp', name: 'thud', gain: -6 }, { at: 'down', name: 'thud', gain: -6 }, { at: 'bar', name: 'pop', gain: -6 }],
    },
    { at: 'But today, somebody forgets', bg: 'vt_cut', music: 'dark',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'helper', x: 400, y: 1800, s: 1.35, expr: 'happy', look: -1, pose: 'hips', talk: true },
        { id: 'hero', x: 1000, y: 1800, s: 1.2, expr: 'neutral', props: ['iron'], look: -1, z: -1 }],
      front: (t, lt, sh) => sandBucket(720, 1820, 1.3) + (t > sh.R('sand') ? circ(720, 1560, 110, 'none', `stroke="#E8253A" stroke-width="14" opacity="${clamp((t - sh.R('sand')) / .2)}"`) + stroke('M640,1480 L800,1640', '#E8253A', 14, `opacity="${clamp((t - sh.R('sand')) / .2)}"`) : ''),
      sfx: [{ at: 'sand', name: 'uhoh', gain: -4 }],
    },
    { at: 'You tamp. It sparks', bg: 'vt_rock',
      cam: { s0: 1.3, s1: 1.4, oy: 1350 },
      front: (t, lt, sh) => {
        const tt = sh.R('tamp'), ts = sh.R('sparks'), tb = sh.R('Boom');
        const down = t < tt ? 0 : Ease.out(clamp((t - tt) / .15));
        let s = t < tb ? ironBar(540, 1290 + down * 80, 0, 1, 700) : '';
        if (t > ts && t < tb) s += particles(t * 3, 'sparkles', 14, 3).replace(/translate\(([\d.]+),([\d.]+)\)/g, (m, x, y) => `translate(${460 + (+x % 160)},${1260 + (+y % 150)})`);
        s += burst(540, 1300, (t - tb) / .8, 1.6);
        return s;
      },
      overlays: [{ type: 'flash', at: 'Boom', dur: .3, color: '#fff' }],
      shakes: [{ at: 'Boom', amp: 36, dur: .5 }],
      sfx: [{ at: 'tamp', name: 'thud', gain: -3 }, { at: 'sparks', name: 'sparkle', gain: -2 }, { at: 'Boom', name: 'boom', gain: -3 }],
    },
    { at: 'The bar shoots in', bg: 'vt_cut', trans: 'flash',
      cam: { s0: 1.5, s1: 1.62, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'shocked', noBob: true,
        keys: [{ at: 'Out the top', fx: 'shake', dur: .4, amp: 14 }, { at: 'skull$', hole: true }, { at: 'skull$', expr: 'dead' }] }],
      front: (t, lt, sh) => {
        const t0 = sh.R('shoots'), t1 = sh.R('Out the top'), t2 = sh.R('skull$');
        let a = t < t0 ? -30 : t < t1 ? lerp(-30, 60, Ease.out(clamp((t - t0) / .4))) : lerp(60, 1700, Ease.in(clamp((t - t1) / Math.max(.3, t2 - t1))));
        if (a > 1650) return '';
        return rodAt(540, 1800, 1.5, a, { lines: t > t1 });
      },
      sfx: [{ at: 'shoots', name: 'whoosh' }, { at: 'Out the top', name: 'whoosh_big' }, { at: 'skull', name: 'pop_hi' }],
    },
    { at: 'And lands eighty feet away', bg: 'vt_cut', bgo: { keg: false },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hurt', x: 180, y: 1760, s: .8, expr: 'dead', rot: -80, noBob: true }],
      front: (t, lt, sh) => {
        const t0 = sh.R('lands'), q = clamp((t - t0) / .6);
        const x = lerp(300, 860, q), y = lerp(-300, 1760, Ease.in(q));
        let s = stroke('M220,1500 Q560,200 860,1700', '#fff', 8, `stroke-dasharray="26 26" opacity=".7"`);
        s += ironBar(x, y, lerp(-40, 14, q), 1, 560);
        return s;
      },
      overlays: [{ type: 'label', at: 'eighty', text: '80 FEET', size: 140, y: 180 }],
      shakes: [{ at: 'away', amp: 14, dur: .3 }],
      sfx: [{ at: 'away', name: 'thud' }],
    },
    { at: 'And you sit up', bg: 'vt_cut', music: 'mischief',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'helper', x: 170, y: 1800, s: 1.15, expr: 'scared', keys: [{ at: 'sit up', expr: 'shocked' }] },
        { id: 'worker2', x: 920, y: 1800, s: 1.15, expr: 'scared', keys: [{ at: 'sit up', expr: 'shocked' }, { at: 'talking', fx: 'hop', dur: .3, amp: 40 }] },
        { id: 'hurt', x: 470, y: 1820, s: 1.3, expr: 'sleep', rot: -86, noBob: true,
          keys: [{ at: 'sit up', rot: 0, dur: .45, ease: 'back' }, { at: 'sit up', expr: 'neutral' }, { at: 'talking', expr: 'happy', talk: true }] }],
      sfx: [{ at: 'sit up', name: 'whoosh_fast' }, { at: 'talking', name: 'pop_hi', gain: -6 }],
    },
    { at: 'They put you in an ox cart', bg: 'vt_cut', bgo: { keg: false },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt) => { const x = 700 - Math.min(lt, 4) * 70; return ox(x - 470, 1800, .9, t, 1) + cartBack(x, 1760, 1); },
      actors: [{ id: 'hurt', x: 700, y: 1620, s: 1.0, pose: 'seated', expr: 'happy', keys: [{ at: 0, x: 420, dur: 4, ease: 'linear' }] }],
      front: (t, lt) => cartFront(700 - Math.min(lt, 4) * 70, 1800, 1, t, 1),
      sfx: [{ at: 'ox', name: 'thud', gain: -8 }],
    },
    { at: 'You ride into town', bg: 'vt_town', bgo: { sign: 'HOTEL' },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt) => { const x = 900 - Math.min(lt, 4) * 110; return ox(x - 400, 1580, .7, t, 1) + cartBack(x, 1560, .8); },
      actors: [
        { id: 'hurt', x: 900, y: 1440, s: .8, pose: 'seated', expr: 'happy', keys: [{ at: 0, x: 460, dur: 4, ease: 'linear' }, { at: 'sitting up', pose: 'seated', expr: 'smug' }] },
        { id: 'lady', x: 180, y: 1880, s: 1.2, expr: 'shocked', z: 5 },
        { id: 'kid', x: 920, y: 1880, s: .9, expr: 'shocked', z: 5 }],
      front: (t, lt) => cartFront(900 - Math.min(lt, 4) * 110, 1580, .8, t, 1),
    },
    { at: 'Then the infection hits', bg: 'sickroom', music: 'dark',
      cam: { s0: 1.05, s1: 1.12 },
      back: () => bedBack(540, 1700, 1),
      actors: [{ id: 'hurt', x: 650, y: 1420, s: .95, expr: 'sick', rot: -90, noBob: true, shiver: 2 }],
      front: (t) => bedFront(540, 1700, 1, '#4f6fa8') + redTint(.16),
      particles: [{ kind: 'flies', n: 4, cx: 420, cy: 1150, spread: 400, seed: 3 }],
      sfx: [{ at: 'infection', name: 'sad', gain: -6 }],
    },
    { at: 'A coffin maker measures you', bg: 'sickroom',
      cam: { s0: 1.0, s1: 1.06 },
      back: () => coffin(960, 1380, .85) + bedBack(360, 1720, .9),
      actors: [
        { id: 'hurt', x: 460, y: 1470, s: .85, expr: 'sick', rot: -90, noBob: true, z: 1 },
        { id: 'coffinman', x: 860, y: 1860, s: 1.25, expr: 'neutral', props: ['tape'], hands: [[-140, -160], [90, -125]], tapeTo: [-420, -210], z: 3, keys: [{ at: 'measures', expr: 'smug' }] }],
      front: () => bedFront(360, 1720, .9, '#4f6fa8'),
      sfx: [{ at: 'coffin', name: 'thud', gain: -6 }, { at: 'measures', name: 'pop', gain: -6 }],
    },
    { at: 'Your funeral clothes are ready', bg: 'sickroom',
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      back: () => suitOnHanger(820, 820, 1.1) + bedBack(480, 1720, .9),
      actors: [{ id: 'hurt', x: 580, y: 1470, s: .85, expr: 'sick', rot: -90, noBob: true, look: 1 }],
      front: () => bedFront(480, 1720, .9, '#4f6fa8'),
      sfx: [{ at: 'ready', name: 'gong', gain: -10 }],
    },
    { at: 'But you wake up', bg: 'sickroom', music: 'mischief',
      cam: { s0: 1.05, s1: 1.12 },
      back: () => bedBack(540, 1760, 1),
      actors: [{ id: 'hurt', x: 660, y: 1480, s: 1.0, expr: 'sleep', bandage: true, rot: -90, noBob: true,
        keys: [{ at: 'wake', rot: 0, x: 480, y: 1620, s: 1.05, dur: .4, ease: 'back' }, { at: 'wake', pose: 'seated' }, { at: 'wake', expr: 'shocked' }, { at: 'one eye', patch: true }, { at: 'one eye', fx: 'shake', dur: .3 }, { at: "That's it", expr: 'happy' }, { at: "That's it", fx: 'hop', dur: .35, amp: 40 }] }],
      front: () => bedFront(540, 1760, 1, '#4f6fa8'),
      sfx: [{ at: 'wake', name: 'whoosh_fast' }, { at: 'one eye', name: 'pop' }, { at: "That's it", name: 'ding', gain: -4 }],
    },
    { at: "Except, you're not you", bg: 'sunvoid', bgo: { top: '#2a0d12', bot: '#14070a', sunCol: '#6e1a1a' }, music: 'dark',
      cam: { s0: 1.2, s1: 1.4, oy: 1100 },
      actors: [{ id: 'patched', x: 540, y: 1800, s: 1.5, expr: 'neutral', keys: [{ at: 'anymore', expr: 'angry' }, { at: 'anymore', fx: 'shake', dur: .4, amp: 12 }] }],
      shakes: [{ at: 'anymore', amp: 14, dur: .3 }],
      sfx: [{ at: 'anymore', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'The polite guy is gone', bg: 'vt_town', bgo: { sign: 'HOTEL' }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 280, y: 1800, s: 1.25, expr: 'happy', pose: 'wave', opacity: .6, keys: [{ at: 'gone', opacity: 0, y: 1500, dur: .5 }] },
        { id: 'patched', x: 760, y: 1800, s: 1.3, expr: 'angry', pose: 'hips' }],
      sfx: [{ at: 'gone', name: 'whoosh', gain: -6 }],
    },
    { at: 'Now you swear at everyone', bg: 'vt_town', bgo: { sign: 'HOTEL' },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'patched', x: 330, y: 1800, s: 1.35, expr: 'angry', pose: 'point', talk: true, keys: [{ at: 'everyone', fx: 'shake', dur: .4 }] },
        { id: 'lady', x: 830, y: 1820, s: 1.25, expr: 'shocked', pose: 'cover', hands: [[-90, -125], [-150, -160]], z: 1 },
        { id: 'kid', x: 700, y: 1860, s: .9, expr: 'shocked', z: 2 }],
      overlays: [{ type: 'bubble', at: 'swear', text: '#@%&!!', x: 380, y: 860 }],
      sfx: [{ at: 'swear', name: 'slash', gain: -6 }],
    },
    { at: 'You make plans', bg: 'vt_town', bgo: { sign: 'HOTEL' },
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [{ id: 'patched', x: 540, y: 1800, s: 1.45, expr: 'happy', pose: 'hold', props: ['plan'], keys: [{ at: 'trash', props: [], pose: 'armsUp', expr: 'angry' }] }],
      front: (t, lt, sh) => { const t0 = sh.R('trash'); if (t < t0) return ''; const q = clamp((t - t0) / .8); return paperBall(540 + q * 380, 1100 - Math.sin(q * Math.PI) * 300 + q * 400, 1.4, q * 400) + paperBall(540 - q * 360, 1100 - Math.sin(q * Math.PI) * 260 + q * 500, 1.1, -q * 300); },
      sfx: [{ at: 'plans', name: 'pop', gain: -6 }, { at: 'trash', name: 'squish', gain: -3 }],
    },
    { at: 'Your friends say', bg: 'vt_cut',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'helper', x: 330, y: 1820, s: 1.3, expr: 'worried', talk: true, look: 1 },
        { id: 'worker2', x: 760, y: 1820, s: 1.3, expr: 'sad', look: -1, keys: [{ at: 'no longer Gage', fx: 'nod', dur: .6 }] }],
      overlays: [{ type: 'poster', at: 'Gage is', lines: [['GAGE IS', 'w'], ['NO LONGER', 'w'], ['GAGE', 'r']], y: 120 }],
      sfx: [{ at: 'no longer', name: 'sad', gain: -8 }],
    },
    { at: "The railroad won't take you back", bg: 'vt_cut',
      cam: { s0: 1.1, s1: 1.16 },
      actors: [
        { id: 'boss', x: 720, y: 1820, s: 1.35, expr: 'angry', pose: 'hold', keys: [{ at: 'take', fx: 'nod', dur: .5 }] },
        { id: 'patched', x: 250, y: 1840, s: 1.25, expr: 'sad', look: 1 }],
      overlays: [{ type: 'bubble', at: 'take you', text: 'NOPE.', x: 760, y: 900 }],
      sfx: [{ at: 'back', name: 'thud', gain: -6 }],
    },
    { at: 'So you carry your iron bar everywhere', bg: 'vt_town', bgo: { sign: 'HOTEL' },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'patched', x: 540, y: 1800, s: 1.4, expr: 'happy', props: ['iron'], keys: [{ at: 'best friend', pose: 'hold', hands: [[-40, -200], [50, -200]], ironDY: 200, expr: 'serene' }, { at: 'best friend', fx: 'squash', dur: .35 }] }],
      front: (t, lt, sh) => t > sh.R('best friend') ? [[-1, 0], [1, .4], [0, .8]].map(([a, b], i) => { const q = ((t - sh.R('best friend')) * .8 + i * .33) % 1; return g(path('M0,10 C-30,-20 -30,-44 0,-30 C30,-44 30,-20 0,10Z', '#ff4d6d', 'stroke="#8a1f2a" stroke-width="4"'), `translate(${540 + a * 180},${900 - q * 300 - b * 60}) scale(${1.4 - q * .4})`, `opacity="${1 - q}"`); }).join('') : '',
      sfx: [{ at: 'best friend', name: 'sparkle', gain: -4 }],
    },
    { at: 'You show it off', bg: 'stage_ny', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'patched', x: 540, y: 1420, s: 1.1, expr: 'smug', props: ['iron'], hands: [[-140, -160], [120, -330]], ironDY: 240, keys: [{ at: 'New York', fx: 'hop', dur: .35, amp: 30 }] }],
      front: (t) => crowd1848(t, { rows: 2, per: 5, y: 1700, s: .9, seed: 4 }),
      overlays: [{ type: 'label', at: 'New York', text: 'NEW YORK', size: 110, y: 380 }],
      sfx: [{ at: 'museum', name: 'fanfare', gain: -11 }],
    },
    { at: 'Then you move to Chile', bg: 'chile', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'chileno', x: 540, y: 1780, s: 1.4, expr: 'happy', pose: 'wave' }],
      overlays: [{ type: 'location', title: 'CHILE', sub: 'SOUTH AMERICA', y: 170 }],
      sfx: [{ at: 'Chile', name: 'pop', gain: -6 }],
    },
    { at: 'And drive a stagecoach', bg: 'chile',
      cam: { s0: 1.18, s1: 1.24, oy: 1500, ox: 600 },
      back: (t) => coachBack(760, 1700, .85),
      actors: [{ id: 'chileno', x: 730, y: 1340, s: .62, pose: 'seated', expr: 'happy', keys: [{ at: 'six horses', expr: 'smug' }] }],
      front: (t) => horse(150, 1560, .55, t, 0, '#8a5a32') + horse(300, 1660, .62, t, 1.2, '#5a3a22') + coachFront(760, 1700, .85, t) + horse(-20, 1770, .7, t, 2.1, '#2a2020') + horse(130, 1860, .78, t, .6, '#8a5a32') + horse(-120, 1620, .6, t, 1.8, '#6b4a2a') + horse(360, 1880, .74, t, 2.7, '#c9a070'),
      overlays: [{ type: 'label', at: 'six horses', text: '6 HORSES', size: 120, y: 200 }],
      shakes: [{ at: 'stagecoach', amp: 6, dur: 2 }],
      sfx: [{ at: 'stagecoach', name: 'whoosh', gain: -6 }, { at: 'horses', name: 'fanfare', gain: -10 }],
    },
    { at: 'At thirty six', bg: 'sickroom', bgo: { night: true, wall: '#b8a880' }, music: 'dark',
      cam: { s0: 1.05, s1: 1.14 },
      back: () => bedBack(540, 1700, 1),
      actors: [{ id: 'patched', x: 650, y: 1420, s: .95, expr: 'scared', rot: -90, noBob: true, shiver: 4, keys: [{ at: 'you die', shiver: 0, expr: 'dead' }] }],
      front: () => bedFront(540, 1700, 1, '#6b4a8a'),
      overlays: [{ type: 'label', at: 'thirty six', until: 'seizures', text: 'AGE 36', size: 130, y: 220 }],
      sfx: [{ at: 'seizures', name: 'uhoh', gain: -6 }, { at: 'you die', name: 'sad', gain: -4 }],
    },
    { at: 'They bury the bar with you', bg: 'grave_night', bgo: { surf: 700 },
      cam: { s0: 1.0, s1: 1.06 },
      back: () => coffinFlat(540, 1420, 1),
      actors: [{ id: 'patched', x: 180, y: 1400, s: .8, expr: 'sleep', rot: 90, noBob: true, pose: 'hold', shadow: false, z: 1 }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('bar')) / .4); return ironBar(80, 1400 - 12 + (1 - q) * -300, 90, .9, 560) + coffinFlatFront(540, 1420, 1) + PROPS.dirtFall(t, 540, 760, 500); },
      sfx: [{ at: 'bury', name: 'dig' }, { at: 'bar', name: 'thud', gain: -6 }],
    },
    { at: 'Seven years later', bg: 'grave_night', bgo: { surf: 1250 }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'olddoc', x: 250, y: 1270, s: 1.0, expr: 'smug', pose: 'hold' },
        { id: 'digger', x: 720, y: 1290, s: 1.05, expr: 'grimace', pose: 'swing', props: ['shovel'], shovelRot: 30, keys: [{ at: 'dig', fx: 'tilt', dur: .4, amp: 14 }, { at: 'up', fx: 'tilt', dur: .4, amp: 14 }] }],
      front: (t) => PROPS.dirtFall(t, 880, 900, 160),
      overlays: [{ type: 'label', at: 'Seven', text: '7 YEARS LATER', size: 110, y: 200 }],
      sfx: [{ at: 'dig', name: 'dig' }],
    },
    { at: 'Your old doctor wants', bg: 'sickroom', bgo: { night: true, wall: '#b8a880' },
      cam: { s0: 1.25, s1: 1.35, oy: 950 },
      actors: [{ id: 'olddoc', x: 540, y: 1880, s: 1.6, expr: 'smug', pose: 'hold', talk: true, keys: [{ at: 'skull$', talk: false }] }],
      front: (t, lt, sh) => t > sh.R('skull') ? skullSvg(860, 560, .8, { t }) + circ(860, 560, 130, 'none', 'stroke="#fff" stroke-width="10" stroke-dasharray="20 18" opacity=".8"') : '',
      sfx: [{ at: 'skull', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'He gets it', bg: 'sickroom', bgo: { night: true, wall: '#b8a880' },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'olddoc', x: 540, y: 1820, s: 1.4, expr: 'happy', pose: 'armsUp', hands: [[-170, -300], [170, -300]], props: ['skull'], keys: [{ at: 'bar too', fx: 'hop', dur: .35, amp: 30 }] }],
      front: (t, lt, sh) => t > sh.R('bar too') ? ironBar(540 - 170 * 1.4, 1820 - 300 * 1.4 + 180, -12, 1.1, 520) : '',
      sfx: [{ at: 'gets', name: 'sparkle', gain: -6 }, { at: 'bar too', name: 'pop' }],
    },

    // ---------------- TODAY ----------------
    { at: "And today, you're both", bg: 'harvard', music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => caseContents(540, 1340, .85, t),
      front: (t) => glassFront(540, 1340, .85) + crowd1848(t, { rows: 1, per: 4, y: 1800, s: 1.05, seed: 8, modern: true }),
      overlays: [{ type: 'location', at: 'Harvard', title: 'HARVARD', sub: 'TODAY', y: 330 }],
      sfx: [{ at: 'glass case', name: 'sparkle', gain: -6 }, { at: 'Side by side', name: 'ding', gain: -4 }],
    },
    { at: 'Every brain book', bg: 'sunvoid', bgo: { top: '#2c3f7a', bot: '#16234a', sunCol: '#f2c230' },
      cam: { s0: 1.0, s1: 1.06 },
      front: (t) => bigBook(540, 1150, 1.05, t),
      particles: [{ kind: 'sparkles', n: 18, seed: 2 }],
      sfx: [{ at: 'book', name: 'whoosh', gain: -6 }, { at: 'story', name: 'sparkle', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'harvard',
      cam: { s0: 1.2, s1: 1.35, oy: 1000 },
      back: (t) => caseContents(540, 1340, .85, t),
      front: (t) => glassFront(540, 1340, .85),
    },
    { at: 'Just look up', bg: 'harvard',
      cam: { s0: 1.6, s1: 1.75, oy: 1000, ox: 470 },
      back: (t, lt, sh) => caseContents(540, 1340, .85, t, { glint: clamp((t - sh.R('Gage$+0.3')) / .2), chatter: t > sh.R('Gage$+0.3') }),
      front: (t) => glassFront(540, 1340, .85),
      overlays: [{ type: 'search', at: 'Just look', text: 'PHINEAS GAGE', typeDur: 1.0, y: 160 }],
      shakes: [{ at: 'Gage$+0.3', amp: 10, dur: .3 }],
      sfx: [{ at: 'Gage$+0.3', name: 'boom', gain: -4 }],
    },
  ],
};
