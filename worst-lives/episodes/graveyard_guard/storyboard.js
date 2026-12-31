// THE GRAVEYARD GUARD (graveyard_guard) — storyboard.
// Juan Ortiz: Spanish sailor sent to Florida in 1528 to find the lost Narváez expedition. Lured ashore
// with a letter on a stick, captured by Hirrihigua, chief of Uzita (Tampa Bay), whose nose Narváez had cut
// off and whose mother Narváez had killed. Roasted on a grill, saved by the chief's daughter, set to guard
// the wooden burial chests at night; killed the cougar that dragged off a body. The daughter later helped
// him escape to chief Mocoso, who protected him. Found by de Soto's men in 1539 (shouted "Sevilla"),
// served as de Soto's translator and died in the winter of 1541-42 on the march.
// All episode-only art lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
const UZ = '#a8714a', UZ2 = '#97603c', DEER = '#b08552';

// ---- hats: chief feathers, single feather, Spanish morion; eyepatch; face paint ----
const _hatGG = hat;
hat = (o, r) => {
  let s = '';
  if (o.paint) s += stroke(`M${-r * .82},${r * .1} L${-r * .52},${r * .1} M${-r * .8},${r * .24} L${-r * .54},${r * .24}`, '#b8302b', 6, 'opacity=".85"')
    + stroke(`M${r * .52},${r * .1} L${r * .82},${r * .1} M${r * .54},${r * .24} L${r * .8},${r * .24}`, '#b8302b', 6, 'opacity=".85"');
  if (o.patch) s += stroke(`M${-r * .98},${-r * .42} L${r * .2},${-r * .3} M${r * .6},${-r * .2} L${r * .99},${r * .05}`, '#1a1418', 6) + ell(r * .38, -r * .08, r * .28, r * .25, '#1a1418');
  const feather = (a, L, c = '#f4f1ea', tip = '#1d1a1f') => g(ell(0, -L * .5, r * .13, L * .5, c, `stroke="${shade(c, -.35)}" stroke-width="4"`) + path(`M${-r * .11},${-L * .82} Q0,${-L * 1.06} ${r * .11},${-L * .82} Q0,${-L * .9} ${-r * .11},${-L * .82}Z`, tip) + stroke(`M0,${-L * .05} L0,${-L * .9}`, shade(c, -.3), 3, 'opacity=".7"'), `translate(0,${-r * 1.15}) rotate(${a})`);
  switch (o.hat) {
    case 'chief':
      s += feather(-28, r * .95) + feather(28, r * .95) + feather(0, r * 1.15);
      s += rect(-r * 1.0, -r * .62, r * 2.0, r * .2, '#5a2e18', 'rx="6"');
      for (let i = -4; i <= 4; i++) s += circ(i * r * .21, -r * .52, r * .06, '#f4ecd8');
      return s;
    case 'feather':
      return s + feather(18, r * .9, '#e8e0cf', '#7a4a24');
    case 'morion': {
      const c = '#b9c2cc', d = '#5f6873';
      s += path(`M${-r * .82},${-r * .52} Q${-r * .88},${-r * 1.38} 0,${-r * 1.42} Q${r * .88},${-r * 1.38} ${r * .82},${-r * .52}Z`, c, `stroke="${d}" stroke-width="5"`);
      s += path(`M${-r * .42},${-r * 1.3} Q0,${-r * 1.95} ${r * .42},${-r * 1.3}Z`, shade(c, -.12), `stroke="${d}" stroke-width="5"`);
      s += path(`M${-r * 1.5},${-r * .82} Q${-r * 1.12},${-r * .36} 0,${-r * .42} Q${r * 1.12},${-r * .36} ${r * 1.5},${-r * .82} Q${r * 1.05},${-r * .6} 0,${-r * .64} Q${-r * 1.05},${-r * .6} ${-r * 1.5},${-r * .82}Z`, c, `stroke="${d}" stroke-width="5"`);
      s += path(`M${-r * .5},${-r * 1.2} Q${-r * .55},${-r * .8} ${-r * .45},${-r * .7}`, 'none', 'stroke="#fff" stroke-width="9" opacity=".35" stroke-linecap="round"');
      for (const x of [-.55, 0, .55]) s += circ(x * r, -r * .7, r * .05, '#e7ebef');
      return s;
    }
    default: return s + _hatGG(o, r);
  }
};

// ---- outfits ----
OUTFITS.uzita = { robe: DEER, belt: '#6b3f1f' };          // bare chest, deerskin breechcloth
OUTFITS.moss = { robe: '#8d977a', belt: '#5e6a4c', collar: '#8d977a' };   // Spanish-moss dress
OUTFITS.sailor = { robe: '#ece3cf', belt: '#b8302b' };
OUTFITS.conq = { robe: '#a8322a', belt: '#4a3222' };
const _bodyGG = body;
body = o => {
  const out = o.outfit;
  if (!['uzita', 'conq', 'sailor', 'moss'].includes(out)) return _bodyGG(o);
  const skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
  const def = OUTFITS[out], robe = o.robe || def.robe, belt = o.belt || def.belt;
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, hw = 98 * thinK, top = -300, bot = -14;
  const Wy = y => sw + (hw - sw) * ((y - top) / (bot - top));
  let s = _bodyGG(out === 'uzita' ? { ...o, robe: skin, sleeve: skin } : o);
  const beltR = rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, belt, `rx="8" stroke="${shade(belt, -.25)}" stroke-width="4"`);
  if (out === 'uzita') {
    if (o.tattoo) {
      s += stroke(`M-46,${top + 40} L-30,${top + 62} L-14,${top + 40} L2,${top + 62} L18,${top + 40} L34,${top + 62} L48,${top + 40}`, '#2c3654', 5, 'opacity=".55"');
      s += stroke(`M-40,${top + 92} L40,${top + 92}`, '#2c3654', 5, 'opacity=".5"') + stroke(`M-34,${top + 108} L34,${top + 108}`, '#2c3654', 4, 'opacity=".45"');
    }
    const y0 = top + 150;
    s += path(`M${-Wy(y0)},${y0} L${Wy(y0)},${y0} L${hw * .72},${bot - 20} L${-hw * .72},${bot - 20}Z`, robe, `stroke="${shade(robe, -.3)}" stroke-width="5"`);
    for (let i = -3; i <= 3; i++) s += stroke(`M${i * 18},${bot - 22} L${i * 18},${bot - 2}`, shade(robe, -.25), 5);
    s += beltR;
    if (o.gorget) s += circ(0, top + 70, 30, '#efe6d2', 'stroke="#a89a7c" stroke-width="5"') + circ(0, top + 70, 14, 'none', 'stroke="#a89a7c" stroke-width="4"') + stroke(`M-40,${top + 8} Q0,${top + 50} 40,${top + 8}`, '#5a2e18', 4);
  }
  if (out === 'moss') {
    const R = rng(hash(robe + 'm'));
    for (let i = 0; i < 18; i++) { const x = (R() - .5) * 150, y = top + 40 + R() * 250; s += stroke(`M${x},${y} q6,14 0,28 q-6,14 0,28`, shade(robe, -.22), 4, 'opacity=".7"'); }
    s += stroke(`M-46,${top + 6} Q0,${top + 70} 46,${top + 6}`, '#5a2e18', 4);
    for (let i = 0; i < 7; i++) { const k = i / 6, x = lerp(-40, 40, k), y = top + 8 + Math.sin(k * Math.PI) * 52; s += ell(x, y, 9, 11, '#f4ecd8', 'stroke="#a89a7c" stroke-width="3"'); }
  }
  if (out === 'conq') {
    s += path(`M${-sw + 4},${top + 14} Q0,${top} ${sw - 4},${top + 14} L${sw - 2},${top + 120} Q0,${top + 150} ${-sw + 2},${top + 120}Z`, '#b9c2cc', 'stroke="#5f6873" stroke-width="5"');
    s += stroke(`M0,${top + 14} L0,${top + 136}`, '#8e98a4', 5) + path(`M${-sw + 18},${top + 30} Q${-sw + 22},${top + 80} ${-sw + 30},${top + 110}`, 'none', 'stroke="#fff" stroke-width="10" opacity=".3" stroke-linecap="round"');
    s += beltR;
    const y0 = top + 164;
    for (let i = -2; i <= 2; i++) { const x = i * 34; s += path(`M${x - 8},${y0} L${x + 8},${y0} L${x * 1.35 + 9},${bot - 4} L${x * 1.35 - 9},${bot - 4}Z`, '#e8b430', 'opacity=".9"'); }
  }
  if (out === 'sailor') {
    s += path(`M${-sw},${top + 20} L-18,${top + 6} L-26,${top + 130} L${-sw - 2},${top + 130}Z`, '#2f5b8a', 'stroke="#1e3c5e" stroke-width="4"');
    s += path(`M${sw},${top + 20} L18,${top + 6} L26,${top + 130} L${sw + 2},${top + 130}Z`, '#2f5b8a', 'stroke="#1e3c5e" stroke-width="4"');
    s += beltR;
  }
  const hands = handPositions(o);
  const slv = out === 'uzita' ? skin : (o.sleeve || robe);
  s += arm([-sw + 8, top + 34], hands[0], slv, skin) + arm([sw - 8, top + 34], hands[1], slv, skin);
  return s;
};

// ---- hand props: spear, lance, letter-on-a-stick, ropes ----
const _propsGG = propsSvg;
propsSvg = (o, front) => {
  let s = _propsGG(o, front);
  if (!front) return s;
  const P = o.props || [], hs = handPositions(o), hand = o.pose === 'seated' ? [110, -140] : hs[1];
  if (P.includes('spear')) s += g(stroke('M0,150 L0,-300', '#7a4a22', 12) + path('M-17,-292 L0,-390 L17,-292 Q0,-282 -17,-292Z', '#4d4854', 'stroke="#1d1a1f" stroke-width="4"') + stroke('M-11,-296 L11,-282 M-11,-282 L11,-296', '#c9a35a', 4), `translate(${hand[0] + (o.pose === 'hold' ? 62 : 0)},${hand[1]}) rotate(${o.spearRot ?? (o.pose === 'hold' ? 6 : 0)})`);
  if (P.includes('lance')) s += g(stroke('M0,160 L0,-330', '#6b4027', 11) + path('M0,-330 L-13,-380 L0,-430 L13,-380Z', '#d4d9e0', 'stroke="#6c7682" stroke-width="4"'), `translate(${hand[0]},${hand[1]}) rotate(${o.spearRot ?? 0})`);
  if (P.includes('letter')) s += g(stroke('M0,140 L0,-250', '#8a5a2b', 11) + stroke('M0,-250 L-10,-290 M0,-250 L10,-290', '#8a5a2b', 8) + g(rect(-50, -66, 100, 120, '#f6efdc', 'stroke="#8a7a5a" stroke-width="4"') + stroke('M-32,-40 L32,-40 M-32,-18 L32,-18 M-32,4 L20,4 M-32,26 L10,26', '#5a4a3a', 4) + circ(26, 34, 10, '#b8302b'), 'translate(0,-300) rotate(8)'), `translate(${hand[0]},${hand[1]}) rotate(${o.letterRot ?? -6})`);
  if (P.includes('rope')) s += stroke('M-84,-240 Q0,-226 84,-240', '#c9a35a', 12) + stroke('M-90,-196 Q0,-182 90,-196', '#c9a35a', 12) + stroke('M-40,-30 Q0,-20 40,-30', '#c9a35a', 12) + stroke('M-84,-240 Q0,-226 84,-240 M-90,-196 Q0,-182 90,-196 M-40,-30 Q0,-20 40,-30', '#8a6a2a', 3, 'opacity=".7"');
  return s;
};

// ---- scene pieces ----
function coffin(x, y, s = 1, o = {}) { // wooden burial chest on short stakes, origin = bottom centre
  const w = 300, h = 120, d = 56, by = -22, ty = by - h;
  let c = rect(-w / 2 + 14, -24, 22, 24, '#3e2414') + rect(w / 2 - 36, -24, 22, 24, '#3e2414') + rect(w / 2 + 14, -24 - d * .6, 18, 22, '#3e2414');
  c += path(`M${w / 2},${by} L${w / 2 + 40},${by - d} L${w / 2 + 40},${ty - d} L${w / 2},${ty}Z`, '#6a4226', 'stroke="#3e2414" stroke-width="6" stroke-linejoin="round"');
  c += rect(-w / 2, ty, w, h, '#8a5a32', 'stroke="#3e2414" stroke-width="6"');
  c += stroke(`M${-w / 2 + 6},${ty + h / 3} L${w / 2 - 6},${ty + h / 3} M${-w / 2 + 6},${ty + 2 * h / 3} L${w / 2 - 6},${ty + 2 * h / 3}`, '#5e3a1e', 4, 'opacity=".7"');
  c += stroke(`M${-w / 2 + 40},${ty} L${-w / 2 + 40},${by} M${w / 2 - 40},${ty} L${w / 2 - 40},${by}`, '#c9a35a', 7);
  const topP = `M${-w / 2},${ty} L${w / 2},${ty} L${w / 2 + 40},${ty - d} L${-w / 2 + 40},${ty - d}Z`;
  if (o.open) {
    c += path(topP, '#140c08', 'stroke="#3e2414" stroke-width="6" stroke-linejoin="round"');
    c += g(rect(-w / 2, -22, w, 30, '#a06a3c', 'stroke="#3e2414" stroke-width="6"') + stroke(`M${-w / 2 + 40},-22 L${-w / 2 + 40},8 M${w / 2 - 40},-22 L${w / 2 - 40},8`, '#c9a35a', 6), `translate(${-w * .1},${ty - d - 6}) rotate(${o.lidRot ?? -14})`);
  } else c += path(topP, '#a06a3c', 'stroke="#3e2414" stroke-width="6" stroke-linejoin="round"') + stroke(`M${-w / 2 + 60},${ty - d / 2} L${w / 2 + 10},${ty - d / 2}`, '#7a4f2b', 4);
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function flames(x, y, s = 1, t = 0, logs = true) {
  let f = circ(0, -90, 190, '#ffb347', 'opacity=".16"');
  if (logs) f += g(rect(-140, -20, 280, 40, '#6b3f1f', 'rx="14" stroke="#3a2010" stroke-width="5"'), 'rotate(12)') + g(rect(-140, -20, 280, 40, '#7a4a24', 'rx="14" stroke="#3a2010" stroke-width="5"'), 'rotate(-12)');
  for (let i = -3; i <= 3; i++) {
    const h = (150 - Math.abs(i) * 22) * (1 + .16 * Math.sin(t * 11 + i * 1.7)), xx = i * 34, w = 34;
    f += path(`M${xx - w},0 Q${xx - w * 1.1},${-h * .5} ${xx + Math.sin(t * 7 + i) * 8},${-h} Q${xx + w * 1.1},${-h * .5} ${xx + w},0Z`, '#f07a2a', 'stroke="#b8401a" stroke-width="4"');
    f += path(`M${xx - w * .5},0 Q${xx - w * .55},${-h * .3} ${xx},${-h * .6} Q${xx + w * .55},${-h * .3} ${xx + w * .5},0Z`, '#ffd04a');
  }
  return g(f, `translate(${x},${y}) scale(${s})`);
}
function rack(x, y, s = 1, front = false) { // wooden grill frame on four posts; top bar at y-300
  let r = '';
  if (!front) {
    r += rect(-260, -320, 26, 320, '#6b3f1f', 'stroke="#3a2010" stroke-width="5"') + rect(234, -320, 26, 320, '#6b3f1f', 'stroke="#3a2010" stroke-width="5"');
    for (let i = 0; i < 6; i++) r += rect(-280 + i * 2, -300 + (i % 2) * 6, 560, 16, '#8a5a2b', 'stroke="#3a2010" stroke-width="4"').replace('x="', `x="`);
  } else {
    r += rect(-290, -312, 580, 24, '#8a5a2b', 'rx="8" stroke="#3a2010" stroke-width="5"');
    r += rect(-305, -320, 40, 330, '#7a4a24', 'stroke="#3a2010" stroke-width="5"') + rect(265, -320, 40, 330, '#7a4a24', 'stroke="#3a2010" stroke-width="5"');
    r += stroke('M-285,-312 l20,-20 M285,-312 l-20,-20', '#c9a35a', 8);
  }
  return g(r, `translate(${x},${y}) scale(${s})`);
}
function panther(x, y, s = 1, o = {}) { // Florida panther lying on its side, faces right
  const c = '#c9955a', d = '#6e461f', l = '#f1dcb8';
  let p = stroke('M-220,-40 Q-330,-30 -330,-120 Q-330,-160 -300,-170', d, 40) + stroke('M-220,-40 Q-330,-30 -330,-120 Q-330,-160 -300,-170', c, 28) + circ(-300, -170, 16, '#4a3018');
  p += ell(-150, -30, 80, 36, c, `stroke="${d}" stroke-width="6"`);
  p += ell(0, -75, 230, 78, c, `stroke="${d}" stroke-width="6"`);
  p += ell(10, -30, 170, 30, l);
  p += ell(180, -16, 84, 24, c, `stroke="${d}" stroke-width="6"`) + ell(250, -14, 32, 20, l, `stroke="${d}" stroke-width="5"`);
  p += path('M205,-170 L215,-225 L250,-180Z', c, `stroke="${d}" stroke-width="6" stroke-linejoin="round"`) + path('M265,-178 L300,-222 L305,-168Z', c, `stroke="${d}" stroke-width="6" stroke-linejoin="round"`);
  p += circ(255, -120, 72, c, `stroke="${d}" stroke-width="6"`);
  p += ell(300, -92, 42, 30, l, `stroke="${d}" stroke-width="4"`) + path('M318,-112 L340,-112 L329,-98Z', '#a0524a');
  p += stroke('M300,-82 Q312,-74 324,-82', d, 4) + stroke('M320,-96 L372,-104 M320,-90 L372,-86', d, 3, 'opacity=".7"');
  if (o.awake) p += circ(240, -134, 12, '#f2d04a', `stroke="${d}" stroke-width="4"`) + circ(285, -134, 12, '#f2d04a', `stroke="${d}" stroke-width="4"`) + circ(240, -134, 5, '#1d1a1f') + circ(285, -134, 5, '#1d1a1f');
  else p += stroke('M228,-134 Q240,-124 252,-134 M273,-134 Q285,-124 297,-134', d, 5);
  if (o.spear) p += g(stroke('M0,0 L0,-460', '#7a4a22', 13) + path('M-15,-452 L0,-500 L15,-452Z', '#4d4854', 'stroke="#1d1a1f" stroke-width="4"'), 'translate(60,-80) rotate(-28)');
  return g(p, `translate(${x},${y}) scale(${o.flip ? -s : s},${s})`);
}
function glowEyes(x, y, s = 1, t = 0, col = '#f2d04a') {
  const bl = ((t + x * .01) % 2.6) < .12 ? .15 : 1;
  return g(ell(-34, 0, 22, 14 * bl, col) + ell(34, 0, 22, 14 * bl, col) + ell(-34, 0, 6, 12 * bl, '#1d1a1f') + ell(34, 0, 6, 12 * bl, '#1d1a1f') + circ(0, 0, 80, col, 'opacity=".07"'), `translate(${x},${y}) scale(${s})`);
}
function ship(x, y, s = 1, t = 0) { // Spanish caravel, red Burgundy saltire on the sails
  const bob = Math.sin(t * 1.6 + x * .01) * 6, rk = Math.sin(t * 1.2 + x) * 1.2;
  let p = '';
  for (const [mx, top, w, h] of [[-130, -500, 200, 260], [80, -580, 240, 320], [240, -400, 150, 190]]) {
    p += stroke(`M${mx},-60 L${mx},${top}`, '#5a3a1e', 12);
    const y0 = top + 30;
    p += path(`M${mx - w / 2},${y0} L${mx + w / 2},${y0} Q${mx + w / 2 + 24},${y0 + h / 2} ${mx + w / 2},${y0 + h} L${mx - w / 2},${y0 + h} Q${mx - w / 2 + 24},${y0 + h / 2} ${mx - w / 2},${y0}Z`, '#f4ecd8', 'stroke="#a8987a" stroke-width="5"');
    p += stroke(`M${mx - w * .32},${y0 + h * .18} L${mx + w * .36},${y0 + h * .82} M${mx + w * .36},${y0 + h * .18} L${mx - w * .32},${y0 + h * .82}`, '#c0302a', 14);
    p += path(`M${mx},${top} L${mx + 60 + Math.sin(t * 5 + mx) * 8},${top + 12} L${mx},${top + 26}Z`, '#c0302a');
  }
  p += path('M-320,-110 L-180,-110 L-180,-60 L320,-60 Q300,40 210,62 L-230,62 Q-320,20 -340,-110Z', '#7a4a26', 'stroke="#3e2414" stroke-width="7" stroke-linejoin="round"');
  p += stroke('M-326,-40 L306,-20', '#e8b430', 8) + stroke('M-300,10 L270,24', '#5a3418', 5);
  for (let i = 0; i < 5; i++) p += circ(-200 + i * 100, -24, 10, '#2a1a10');
  return g(p, `translate(${x},${y + bob}) rotate(${rk}) scale(${s})`);
}
function rowboat(x, y, s = 1) {
  return g(path('M-230,-40 L230,-40 Q200,40 140,50 L-140,50 Q-200,40 -230,-40Z', '#8a5a32', 'stroke="#3e2414" stroke-width="7" stroke-linejoin="round"') + stroke('M-210,-20 L210,-20', '#c9a35a', 6), `translate(${x},${y}) scale(${s})`);
}
function palm(x, y, s = 1, t = 0, lean = 1) {
  const sw = Math.sin(t * 1.3 + x) * 3;
  let p = stroke(`M0,0 Q${40 * lean},-260 ${70 * lean},-520`, '#6b4a2a', 40) + stroke(`M0,0 Q${40 * lean},-260 ${70 * lean},-520`, '#8a6440', 28);
  for (let k = 1; k < 9; k++) { const q = k / 9; p += stroke(`M${lerp(0, 70 * lean, q) - 16},${-520 * q} l32,-6`, '#6b4a2a', 4); }
  const fr = ['#2f7a45', '#3a8f52', '#2a6b3d'];
  [-150, -110, -60, -20, 30, 80, 130].forEach((a, i) => {
    p += g(path('M0,0 Q90,-60 200,10 Q110,-20 0,0Z', fr[i % 3], 'stroke="#1e4f2c" stroke-width="5"'), `translate(${70 * lean},-520) rotate(${a + sw})`);
  });
  p += circ(70 * lean, -515, 20, '#5a3a1e');
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function oak(x, y, s = 1, col = '#2d4a33', moss = '#9aa596', trunk = '#4a3424') { // live oak with Spanish moss
  let p = stroke('M0,0 Q-10,-200 10,-380 M6,-300 Q-120,-360 -260,-380 M8,-320 Q140,-380 280,-370', trunk, 46);
  for (const [a, b, r] of [[-230, -420, 130], [-80, -480, 160], [90, -470, 150], [240, -420, 130], [0, -560, 140]]) p += circ(a, b, r, col);
  const R = rng(Math.floor(x) + 3);
  for (let i = 0; i < 6; i++) { const mx = -250 + i * 100 + R() * 30, my = -370 + R() * 40, L = 50 + R() * 60; for (const dx of [-10, 0, 10]) p += stroke(`M${mx + dx},${my} q-8,${L * .25} 0,${L * .5} q8,${L * .25} 0,${L * (.8 + dx * .01)}`, moss, 5, 'opacity=".7"'); }
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function hut(x, y, s = 1, lit = false) { // thatched, palm-roofed house
  let p = rect(-150, -170, 300, 170, '#a07a4a', 'stroke="#5a3a1e" stroke-width="6"');
  for (let i = 1; i < 6; i++) p += stroke(`M${-150 + i * 50},-170 L${-150 + i * 50},0`, '#7a5630', 5);
  p += rect(-40, -120, 80, 120, lit ? '#f6c05a' : '#2a1a10');
  p += path('M-210,-150 L0,-360 L210,-150Z', '#c9a35a', 'stroke="#7a5a2a" stroke-width="6" stroke-linejoin="round"');
  for (let i = 0; i < 9; i++) p += stroke(`M${-200 + i * 50},-150 L${-185 + i * 46},-125`, '#7a5a2a', 5);
  p += stroke('M-120,-240 L120,-240 M-60,-300 L60,-300', '#a8823a', 5);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function mound(x, y, s = 1, lit = false) { // flat-topped earth mound with the chief's house
  let p = path('M-420,0 L-250,-220 L250,-220 L420,0Z', '#8a6a3a', 'stroke="#5a4020" stroke-width="6"') + path('M-60,0 L-40,-220 L40,-220 L60,0Z', '#a8854e');
  for (let k = 1; k < 8; k++) { const yy = -k * 27, ww = 60 - k * 2.5; p += stroke(`M${-ww},${yy} L${ww},${yy}`, '#6b4e24', 4); }
  p += hut(0, -220, 1.1, lit);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function grave(x, y, s = 1) {
  return g(ell(0, 0, 150, 40, '#6b4a2a') + ell(0, -16, 120, 34, '#8a6440') + [[-60, -30, '#f2c94c'], [0, -40, '#e05a7a'], [55, -28, '#f4f1ea']].map(([a, b, c]) => circ(a, b, 14, c)).join(''), `translate(${x},${y}) scale(${s})`);
}
function crossMark(x, y, s = 1) {
  return g(rect(-12, -200, 24, 200, '#6b4a2a', 'stroke="#3a2010" stroke-width="5"') + rect(-70, -160, 140, 22, '#6b4a2a', 'stroke="#3a2010" stroke-width="5"') + ell(0, 0, 130, 30, '#e6ecf3'), `translate(${x},${y}) scale(${s})`);
}
function goldNugget(x, y, s = 1) {
  return g(path('M-40,10 L-30,-26 L4,-40 L40,-20 L44,16 L8,30Z', '#f2c230', 'stroke="#a8780e" stroke-width="5"') + path('M-24,-20 L0,-30 L10,-12Z', '#fff4b0', 'opacity=".8"'), `translate(${x},${y}) scale(${s})`);
}
// horse (copied style from the series) + rider as a custom actor
function horse(x, y, s = 1, t = 0, o = {}) {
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
function RIDER(st, t) {
  const rd = { ...(st.rider || {}), t, pose: (st.rider || {}).pose || 'hold' };
  const bob = st.gallop ? Math.abs(Math.sin(t * 9)) * -22 : 0;
  const dir = st.flip ? -1 : 1;
  let s = CharSvg({ ...rd, x: -30 * dir, y: -320 + bob, s: .82, shadow: false, noBob: true, flip: st.flip });
  s += horse(0, 0, 1, t, { gallop: st.gallop, col: st.horseCol, saddle: st.saddle, flip: st.flip });
  const robe = rd.robe || (OUTFITS[rd.outfit] || {}).robe || '#555';
  s += stroke(`M${-20 * dir},${-330 + bob} Q${-6 * dir},${-260 + bob} ${-30 * dir},${-200 + bob}`, robe, 34) + ell(-30 * dir, -192 + bob, 30, 16, '#2a1d17');
  return g(s, `translate(${st.x},${st.y}) scale(${st.s ?? 1})`, st.opacity !== undefined ? `opacity="${st.opacity}"` : '');
}
const PANTHER = (st, t) => g(panther(0, 0, 1, st), `translate(${st.x},${st.y}) scale(${st.s ?? 1})`, st.opacity !== undefined ? `opacity="${st.opacity}"` : '');
const bigText = (x, y, label, num, t, t0) => {
  if (t < t0) return '';
  const k = Ease.back(clamp((t - t0) / .3));
  return g(TXT(0, -150, 64, '#FFD21F', label, 'stroke="#2a1a10" stroke-width="16" paint-order="stroke"') + TXT(0, 20, 190, '#FFFFFF', num, 'stroke="#2a1a10" stroke-width="22" paint-order="stroke"'), `translate(${x},${y}) scale(${k})`);
};

// ---- backgrounds ----
function fireflies(t, n = 14, seed = 5, y0 = 900, y1 = 1500) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const x = R() * W + Math.sin(t * .7 + i) * 40, y = y0 + R() * (y1 - y0) + Math.cos(t * .9 + i * 2) * 30, a = .3 + .7 * Math.abs(Math.sin(t * 2 + i)); s += circ(x, y, 14, '#d8ff7a', `opacity="${a * .25}"`) + circ(x, y, 5, '#f4ffb0', `opacity="${a}"`); }
  return s;
}
BG.fl_beach = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky(o.dusk ? [[0, '#5b4a8a'], [.5, '#e98a6a'], [1, '#f6cf8e']] : [[0, '#6cb8e0'], [.55, '#c6ecf0'], [1, '#fbe6bd']]);
  s += sun(820 + px * .1, 360, 150, o.dusk ? '#ffcf6a' : '#ffe08a');
  s += cloud(260 + px * .15, 300, .9, '#ffffff') + cloud(900 + px * .15, 560, .7, '#ffffff');
  s += rect(-200, 960, W + 400, 220, '#2f8fb0') + rect(-200, 960, W + 400, 26, '#5fb7cf');
  for (let i = 0; i < 9; i++) { const yy = 1010 + i * 20, xo = (t * 30 + i * 140) % 300; s += stroke(`M${-200 + xo},${yy} l80,0 M${200 + xo},${yy} l60,0 M${560 + xo},${yy} l90,0 M${900 + xo},${yy} l50,0`, '#8fd0e0', 5, 'opacity=".6"'); }
  if (o.ships) for (const [sx, ss] of [[220, .32], [560, .42], [880, .3]]) s += ship(sx + px * .3, 990, ss, t);
  else if (o.ship) s += ship((o.shipX ?? 760) + px * .3, 990, o.shipS ?? .4, t);
  s += path(`M-200,1170 Q300,${1150 + Math.sin(t * 2) * 8} 540,1170 T1280,1170 L1280,1210 L-200,1210Z`, '#f4f8f8', 'opacity=".8"');
  s += ground(1180, '#efd59a', '#f6e2b2');
  s += palm(-30 + px * .6, 1420, 1.25, t, 1) + palm(1110 + px * .6, 1380, 1.1, t, -1);
  return s;
};
BG.fl_sea = (t, o = {}) => {
  let s = sky([[0, '#f29a62'], [.55, '#f8c98a'], [1, '#fde3b0']]);
  s += sun(540, 980, 300, '#f0603a', { stripes: true, stripeCol: '#f8b08a' });
  s += cloud(180, 420, 1.1, '#fde6d2') + cloud(860, 300, .9, '#fde6d2');
  s += rect(-200, 1000, W + 400, H, '#2a6f9a');
  for (let i = 0; i < 14; i++) { const yy = 1040 + i * 60, xo = (t * 40 + i * 170) % 360; s += stroke(`M${-260 + xo},${yy} q40,-16 80,0 M${120 + xo},${yy} q40,-16 80,0 M${500 + xo},${yy} q40,-16 80,0 M${880 + xo},${yy} q40,-16 80,0`, '#5aa2c8', 7, 'opacity=".7"'); }
  s += ship(o.shipX ?? 540, o.shipY ?? 1420, o.shipS ?? 1.15, t);
  return s;
};
BG.fl_village = (t, o = {}) => {
  const px = o.px || 0, n = o.night;
  let s = sky(n ? [[0, '#1a2045'], [.6, '#3a3f78'], [1, '#6a4e7a']] : [[0, '#e9925a'], [.55, '#f6c27e'], [1, '#fbe2b0']]);
  if (n) { s += moon(840, 320, 100); const R = rng(4); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  else s += sun(300 + px * .1, 420, 200, '#f06a3a');
  s += oak(80 + px * .2, 1120, .9, n ? '#1e2f2a' : '#3d6a45', n ? '#5a6a6a' : '#b4bcae') + oak(1000 + px * .2, 1100, .8, n ? '#1e2f2a' : '#3d6a45', n ? '#5a6a6a' : '#b4bcae');
  s += mound(540 + px * .3, 1150, .95, n);
  s += ground(1140, n ? '#4a4038' : '#d2ad6c', n ? '#5a4e44' : '#ddbb7e');
  s += hut(150 + px * .5, 1300, .85, n) + hut(930 + px * .5, 1290, .8, n);
  s += palm(-60 + px * .6, 1500, 1.1, t, 1) + palm(1140 + px * .6, 1480, 1.0, t, -1);
  if (o.tint) s += rect(-200, -200, W + 400, H + 400, o.tint, `opacity="${o.tintOp ?? .3}"`);
  return s;
};
BG.fl_night = (t, o = {}) => {
  const px = o.px || 0, dawn = o.dawn;
  let s = sky(dawn ? [[0, '#7a8fd0'], [.5, '#f2b08a'], [1, '#fbe0a8']] : [[0, '#0e1430'], [.6, '#1d2a52'], [1, '#2c3d66']]);
  if (dawn) s += sun(540, 1000, 260, '#f8a04a');
  else { s += moon(820 + px * .1, 330, 105); const R = rng(9); for (let i = 0; i < 45; i++) s += circ(R() * W, R() * 850, 2 + R() * 2, '#fff', `opacity="${.25 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  const tc = dawn ? '#3d5a40' : '#132119', mc = dawn ? '#a9b2a0' : '#4b5a58', tr = dawn ? '#4a3424' : '#1a130e';
  s += oak(120 + px * .2, 1180, 1.0, tc, mc, tr) + oak(960 + px * .2, 1150, 1.1, tc, mc, tr) + oak(540 + px * .15, 1080, .7, shade(tc, .1), mc, tr);
  s += ground(1160, dawn ? '#6f8a4a' : '#1f2e22', dawn ? '#7f9a58' : '#26382a');
  if (o.boxes) for (const [bx, by, bs] of [[230, 1260, .55], [540, 1240, .5], [850, 1260, .55]]) s += coffin(bx + px * .5, by, bs, { open: o.openIdx !== undefined && Math.abs(bx - [230, 540, 850][o.openIdx]) < 1 });
  if (o.eyes) s += glowEyes(o.eyes[0], o.eyes[1], o.eyes[2] || 1, t);
  if (!dawn) s += fireflies(t, 12, 5, 700, 1400);
  return s;
};
BG.fl_march = (t, o = {}) => { // swampy forest on the long march; o.winter = snow + bare trees
  const w = o.winter;
  let s = sky(w ? [[0, '#7d8aa6'], [1, '#d6dce6']] : [[0, '#6f8a74'], [1, '#c9d4a8']]);
  const R = rng(13);
  for (let i = 0; i < 9; i++) {
    const x = -40 + i * 145 + R() * 40, sc = .7 + R() * .5, col = w ? '#4d4a52' : '#3d4a36';
    s += path(`M${x - 34 * sc},1200 Q${x - 20 * sc},800 ${x - 12 * sc},${300 + R() * 200} L${x + 12 * sc},${300 + R() * 200} Q${x + 20 * sc},800 ${x + 34 * sc},1200 L${x + 60 * sc},1220 L${x - 60 * sc},1220Z`, col, 'opacity=".9"');
    if (!w) s += stroke(`M${x},${600 + R() * 200} q-14,60 0,120 q10,40 -6,90`, '#9aa596', 10, 'opacity=".85"');
    else s += stroke(`M${x},${700 + R() * 200} L${x + 70 * sc},${620 + R() * 100} M${x},${560 + R() * 100} L${x - 80 * sc},${480 + R() * 100}`, col, 10);
  }
  s += ground(1180, w ? '#e8edf4' : '#5d6b3c', w ? '#f6f8fb' : '#6d7c48');
  if (!w) for (let i = 0; i < 4; i++) s += ell(150 + i * 260, 1300 + (i % 2) * 90, 160, 26, '#4c6a6a', 'opacity=".75"');
  if (w) s += particles(t, 'snow', 50, 7);
  return s;
};

// =====================================================================
// CAST
// =====================================================================
const JUAN = { outfit: 'sailor', hair: 'short', hairColor: '#3b2a1e', hat: 'cap', capColor: '#b8302b' };
const JUAN_C = { outfit: 'uzita', hair: 'shaggy', hairColor: '#3b2a1e' };                     // captive
const JUAN_L = { outfit: 'uzita', hair: 'long', hairColor: '#3b2a1e', beard: 'full', tattoo: true, paint: true };   // years later
const CHIEF = { outfit: 'uzita', skin: UZ, hair: 'topknot', hat: 'chief', tattoo: true, gorget: true, paint: true, robe: '#8a5a32' };
const DAUGHTER = { outfit: 'moss', skin: UZ, hair: 'long' };
const WARRIOR = { outfit: 'uzita', skin: UZ2, hair: 'topknot', tattoo: true };
const NARVAEZ = { outfit: 'conq', hat: 'morion', beard: 'full', hairColor: '#a8461e', patch: true };
const SOLDIER = { outfit: 'conq', hat: 'morion', beard: 'samurai', hair: 'short' };

window.STORY = {
  title: 'The Graveyard Guard',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    juan: JUAN, juanC: JUAN_C, juanL: JUAN_L, chief: CHIEF, daughter: DAUGHTER,
    w1: WARRIOR, w2: { ...WARRIOR, skin: UZ, hat: 'feather' },
    mocoso: { ...WARRIOR, skin: UZ2, hat: 'feather', gorget: true, robe: '#7a5a3a' },
    narvaez: NARVAEZ, sol1: SOLDIER, sol2: { ...SOLDIER, beard: 'full', hairColor: '#2a1d17', robe: '#2f5b8a' },
  },
  captions: {
    skip: ['The Graveyard Guard'],
    red: ['you have to live one', 'so cooked', 'dead bodies', "can't see what", "It's a trap", 'cut off his nose', 'killed his mother', 'over a fire', 'stop', 'Guard the dead', 'back on the fire', 'A body is gone', 'panther', 'through the heart', 'still wants you dead', 'Run', 'with spears', 'Sevilla', 'no gold', 'you die out there', 'walked you to death', 'Juan Ortiz'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Graveyard Guard-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE GRAVEYARD GUARD', halo: true, bg: '#6e1a1a', char: { ...JUAN_C, props: ['spear'], pose: 'hold', expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', expr: 'sleep' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Graveyard Guard-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      back: () => coffin(250, 1160, .62) + coffin(830, 1160, .62),
      actors: [{ id: 'juanC', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['spear'], expr: 'scared',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['GRAVEYARD', 'GUARD'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'Every night, you guard', bg: 'fl_night', bgo: { boxes: true }, music: 'dark',
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [{ id: 'juanC', x: 540, y: 1720, s: 1.3, pose: 'hold', props: ['spear'], expr: 'worried', look: -1,
        keys: [{ at: 'dead bodies', look: 1, dur: .3 }] }],
      sfx: [{ at: 'dead', name: 'gong', gain: -10 }],
    },
    { at: 'Alone, in the woods', bg: 'fl_night', bgo: { boxes: true, eyes: [960, 980, .7] },
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [{ id: 'juanC', x: 540, y: 1420, s: .6, pose: 'hold', props: ['spear'], expr: 'scared' }],
    },
    { at: 'Something keeps stealing them', bg: 'fl_night', bgo: { openIdx: 2 },
      cam: { s0: 1.0, s1: 1.1, x1: -60, oy: 1400 },
      back: (t) => coffin(560, 1640, 1.35, { open: true, lidRot: -20 }),
      front: (t, lt) => glowEyes(860 + lt * 60, 1030, 1.1, t),
      sfx: [{ at: 'stealing', name: 'uhoh', gain: -8 }],
    },
    { at: "But you can't see what", bg: 'fl_night', bgo: { boxes: true }, capY: 1690,
      cam: { s0: 1.25, s1: 1.32, oy: 950 },
      actors: [{ id: 'juanC', x: 540, y: 1880, s: 1.55, pose: 'hold', props: ['spear'], expr: 'scared', look: -1, shiver: 2,
        keys: [{ at: 'see', look: 1, dur: .2 }, { at: 'what', look: -1, dur: .2 }] }],
    },

    // ---------------- 1528 ----------------
    { at: 'Florida', bg: 'fl_sea', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      overlays: [{ type: 'location', title: 'FLORIDA', sub: '1528', y: 170 }],
      sfx: [{ at: 'Florida', name: 'whoosh_big', gain: -6 }],
    },
    { at: "You're a Spanish sailor", bg: 'fl_sea', bgo: { shipX: 860, shipY: 1300, shipS: .7 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'juan', x: 380, y: 1800, s: 1.4, expr: 'happy', pose: 'point', flip: false,
        keys: [{ at: 'lost', expr: 'worried' }] }],
      overlays: [{ type: 'poster', at: 'lost expedition', lines: [['MISSING', 'w'], ['300 MEN', 'r']], y: 140 }],
    },
    { at: 'On the beach', bg: 'fl_beach', bgo: { ship: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'w1', x: 360, y: 1720, s: 1.25, expr: 'happy', pose: 'swing', props: ['letter'], hands: [[-90, -125], [150, -300]], keys: [{ at: 'wave', fx: 'tilt', dur: .5, amp: 8 }] },
        { id: 'w2', x: 760, y: 1740, s: 1.2, expr: 'happy', pose: 'wave', keys: [{ at: 'letter', fx: 'hop', dur: .35, amp: 30 }] }],
      sfx: [{ at: 'letter', name: 'pop' }],
    },
    { at: 'From the lost men', bg: 'fl_beach', bgo: { ship: true, shipX: 820, shipS: .5 },
      cam: { s0: 1.1, s1: 1.16, oy: 1000 },
      actors: [{ id: 'juan', x: 540, y: 1660, s: 1.35, expr: 'happy', pose: 'armsUp', keys: [{ at: 'lost men', fx: 'hop', dur: .35, amp: 40 }] }],
      front: () => rowboat(540, 1660, 1.6),
      sfx: [{ at: 'men', name: 'sparkle', gain: -6 }],
    },
    { at: 'You row in to grab it', bg: 'fl_beach', bgo: { ship: true, shipX: 860, shipS: .32 },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [
        { id: 'w1', x: 220, y: 1520, s: .85, expr: 'happy', pose: 'swing', props: ['letter'], hands: [[-90, -125], [150, -300]],
          keys: [{ at: 'trap', expr: 'angry' }, { at: 'trap', props: ['spear'], hands: undefined, pose: 'hold' }] },
        { id: 'w2', x: 420, y: 1540, s: .85, expr: 'happy', keys: [{ at: 'trap', expr: 'angry', pose: 'hold', props: ['spear'] }] },
        { id: 'juan', x: 980, y: 1640, s: .95, expr: 'happy', pose: 'hold', z: 5,
          keys: [{ at: 'row', x: 760, dur: 1.0, ease: 'out' }, { at: 'trap', expr: 'shocked' }, { at: 'trap', fx: 'shake', dur: .4 }] }],
      front: (t, lt, sh) => { const x = t < sh.R('row') ? 980 : lerp(980, 760, Ease.out(clamp((t - sh.R('row')) / 1.0))); return rowboat(x, 1640, 1.15); },
      shakes: [{ at: 'trap', amp: 16, dur: .35 }],
      overlays: [{ type: 'flash', at: 'trap', dur: .2, color: '#fff' }],
      sfx: [{ at: 'row', name: 'whoosh' }, { at: 'trap', name: 'boom', gain: -4 }],
    },

    // ---------------- THE CHIEF ----------------
    { at: 'They bring you to the chief', bg: 'fl_village', trans: 'whip', music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'chief', x: 540, y: 1420, s: .85, expr: 'neutral', pose: 'hips', keys: [{ at: 'Hirrihigua', fx: 'squash', dur: .3 }] },
        { id: 'w1', x: 190, y: 1780, s: 1.2, expr: 'neutral', pose: 'hold', props: ['spear'] },
        { id: 'juan', x: 600, y: 1800, s: 1.25, expr: 'scared', props: ['rope'], hands: [[-30, -150], [30, -150]], lookY: -1, z: 9 },
        { id: 'w2', x: 900, y: 1780, s: 1.2, expr: 'neutral', pose: 'hold', props: ['spear'] }],
      overlays: [{ type: 'label', at: 'Hirrihigua', text: 'HIRRIHIGUA', size: 110, y: 150 }],
      sfx: [{ at: 'chief', name: 'gong', gain: -8 }],
    },
    { at: 'And he hates Spaniards', bg: 'fl_village', capY: 1690,
      cam: { s0: 1.25, s1: 1.33, oy: 950 },
      actors: [{ id: 'chief', x: 540, y: 1880, s: 1.55, expr: 'neutral', pose: 'hips', keys: [{ at: 'hates', expr: 'angry' }, { at: 'hates', fx: 'shake', dur: .4, amp: 10 }] }],
      sfx: [{ at: 'hates', name: 'thud', gain: -4 }],
    },
    { at: 'Because the last Spaniards here', bg: 'fl_village', bgo: { tint: '#6a2a10', tintOp: .35 }, trans: 'fade',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'narvaez', x: 330, y: 1760, s: 1.35, expr: 'angry', pose: 'swing', props: ['sword'], swordRot: -20, keys: [{ at: 'cut', swordRot: 60, dur: .2 }] },
        { id: 'chief', x: 790, y: 1760, s: 1.3, flip: true, hat: null, paint: false, expr: 'scared', pose: 'stand', keys: [{ at: 'cut', pose: 'cover', hands: [[-90, -125], [-10, -380]], expr: 'grimace' }] }],
      overlays: [{ type: 'label', at: 'last Spaniards', text: 'NARVÁEZ', size: 120, y: 150 }, { type: 'flash', at: 'nose', dur: .18, color: '#ffffff' }],
      shakes: [{ at: 'nose', amp: 16, dur: .3 }],
      sfx: [{ at: 'cut', name: 'slash' }],
    },
    { at: 'And killed his mother', bg: 'fl_village', bgo: { tint: '#2a1a3a', tintOp: .45 },
      cam: { s0: 1.08, s1: 1.14, oy: 1300 },
      back: () => grave(640, 1720, 1.2),
      actors: [{ id: 'chief', x: 380, y: 1760, s: 1.3, hat: null, paint: false, expr: 'sad', pose: 'pray' }],
      particles: [{ kind: 'dust', n: 20, seed: 4 }],
      sfx: [{ at: 'mother', name: 'sad', gain: -6 }],
    },

    // ---------------- THE FIRE ----------------
    { at: 'He ties you over a fire', bg: 'fl_village', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      back: (t) => rack(560, 1720, 1.0) + flames(560, 1720, .75, t),
      actors: [
        { id: 'juanC', x: 800, y: 1330, s: 1.0, rot: -90, expr: 'scared', props: ['rope'], hands: [[-30, -150], [30, -150]], z: 2 },
        { id: 'chief', x: 160, y: 1800, s: 1.15, expr: 'angry', pose: 'hips', z: 3 }],
      front: () => rack(560, 1720, 1.0, true),
      particles: [{ kind: 'embers', n: 26, seed: 6 }],
      sfx: [{ at: 'fire', name: 'whoosh_big', gain: -6 }],
    },
    { at: 'And slowly, it gets hotter', bg: 'fl_village', bgo: { night: true },
      cam: { s0: 1.35, s1: 1.5, oy: 1250, x0: 60, x1: 60 },
      back: (t, lt) => rack(560, 1720, 1.0) + flames(560, 1720, .75 + lt * .1, t),
      actors: [{ id: 'juanC', x: 800, y: 1330, s: 1.0, rot: -90, expr: 'scared', props: ['rope'], hands: [[-30, -150], [30, -150]], shiver: 2, sweat: true,
        keys: [{ at: 'hotter', expr: 'grimace' }] }],
      front: () => rack(560, 1720, 1.0, true),
      particles: [{ kind: 'embers', n: 34, seed: 7 }],
    },
    { at: 'Then someone screams', bg: 'fl_village', bgo: { night: true }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'chief', x: 300, y: 1760, s: 1.3, expr: 'angry', pose: 'hips', keys: [{ at: 'stop', expr: 'shocked', pose: 'stand' }] },
        { id: 'daughter', x: 1300, y: 1760, s: 1.3, flip: true, expr: 'angry', pose: 'armsUp', keys: [{ at: 'screams', x: 800, dur: .5, ease: 'out' }, { at: 'stop', fx: 'hop', dur: .3, amp: 40 }] }],
      overlays: [{ type: 'bubble', at: 'stop', text: 'STOP!', x: 780, y: 820 }],
      shakes: [{ at: 'stop', amp: 14, dur: .3 }],
      sfx: [{ at: 'stop', name: 'reveal_hit', gain: -4 }],
    },
    { at: "It's his own daughter", bg: 'fl_village', bgo: { night: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [{ id: 'daughter', x: 540, y: 1840, s: 1.5, expr: 'worried', pose: 'stand' }],
      sfx: [{ at: 'daughter', name: 'sparkle', gain: -8 }],
    },
    { at: 'She begs', bg: 'fl_village', bgo: { night: true },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'chief', x: 330, y: 1770, s: 1.3, expr: 'angry', pose: 'hips', keys: [{ at: 'somehow', expr: 'neutral', pose: 'stand' }, { at: 'listens', fx: 'nod', dur: .6 }] },
        { id: 'daughter', x: 760, y: 1780, s: 1.25, flip: true, expr: 'sad', pose: 'pray' }],
    },

    // ---------------- GUARD THE DEAD ----------------
    { at: 'But now you have a job', bg: 'fl_night', bgo: { boxes: true }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'chief', x: 260, y: 1780, s: 1.3, expr: 'smug', pose: 'point' },
        { id: 'juanC', x: 760, y: 1780, s: 1.3, flip: true, expr: 'worried', pose: 'stand', keys: [{ at: 'Guard the dead', pose: 'hold', props: ['spear'], expr: 'scared' }, { at: 'Guard', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'Guard the dead', name: 'pop' }],
    },
    { at: 'One rule', bg: 'fl_night', bgo: { boxes: true },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => t > sh.R('back on the fire') ? flames(540, 1900, 1.4, t, false) : '',
      actors: [{ id: 'juanC', x: 540, y: 1760, s: 1.4, pose: 'hold', props: ['spear'], expr: 'worried', keys: [{ at: 'back on the fire', expr: 'scared' }, { at: 'back on the fire', fx: 'shake', dur: .4 }] }],
      overlays: [{ type: 'poster', at: 'Lose a body', lines: [['LOSE A BODY', 'w'], ['BACK ON', 'r'], ['THE FIRE', 'r']], y: 130 }],
      sfx: [{ at: 'back on the fire', name: 'whoosh_big', gain: -6 }],
    },
    { at: 'Every night, you sit alone', bg: 'fl_night', music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1400 },
      back: () => coffin(200, 1500, .85) + coffin(880, 1500, .85),
      actors: [{ id: 'juanC', x: 540, y: 1720, s: 1.15, pose: 'seated', props: ['spear'], spearRot: -8, expr: 'worried', look: 1 }],
      front: () => coffin(-40, 1960, 1.2) + coffin(1120, 1960, 1.2),
    },
    { at: 'One night, you close your eyes', bg: 'fl_night',
      cam: { s0: 1.2, s1: 1.32, oy: 1100 },
      back: () => coffin(200, 1500, .85) + coffin(880, 1500, .85),
      actors: [{ id: 'juanC', x: 540, y: 1720, s: 1.15, pose: 'seated', props: ['spear'], spearRot: -8, expr: 'sick', headRot: 0,
        keys: [{ at: 'close', expr: 'sleep' }, { at: 'second', headRot: 14, dur: .6 }] }],
      front: (t, lt, sh) => { if (t < sh.R('close')) return ''; const k = (t - sh.R('close')); return [0, 1, 2].map(i => { const q = ((k * .6 + i / 3) % 1); return TXT(700 + q * 120, 900 - q * 220, 70 + q * 30, '#f4f1ea', 'Z', `opacity="${1 - q}" stroke="#1d1a1f" stroke-width="8" paint-order="stroke"`); }).join(''); },
      music: null,
    },
    { at: 'Crunch', bg: 'fl_night', music: 'dark', trans: 'flash',
      cam: { s0: 1.0, s1: 1.1, oy: 1400 },
      back: (t) => coffin(540, 1640, 1.35, { open: true, lidRot: -26 }),
      front: (t, lt) => glowEyes(860 + lt * 160, 1050, 1.1, t),
      shakes: [{ at: 'Crunch', amp: 22, dur: .35 }],
      sfx: [{ at: 'Crunch', name: 'slash', gain: -2 }, { at: 'open', name: 'thud', gain: -6 }],
    },
    { at: 'A body is gone', bg: 'fl_night',
      cam: { s0: 1.05, s1: 1.12, oy: 1250 },
      back: () => coffin(540, 1360, .8, { open: true, lidRot: -26 }),
      actors: [{ id: 'juanC', x: 540, y: 1840, s: 1.35, pose: 'armsUp', props: ['spear'], expr: 'shocked', keys: [{ at: 'gone', fx: 'shake', dur: .4 }] }],
      sfx: [{ at: 'gone', name: 'uhoh', gain: -4 }],
    },
    { at: 'You throw your spear', bg: 'fl_night', bgo: { eyes: [930, 1020, .9] }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'juanC', x: 300, y: 1780, s: 1.35, pose: 'swing', props: ['spear'], spearRot: 60, expr: 'angry',
        keys: [{ at: 'throw', props: [], dur: .1 }, { at: 'throw', fx: 'tilt', dur: .4, amp: 14 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('throw'); if (t < t0) return ''; const q = clamp((t - t0) / .45); if (q >= 1) return ''; const x = lerp(420, 930, q), y = lerp(1150, 1020, q) - Math.sin(q * Math.PI) * 120; return g(stroke('M-200,0 L200,0', '#7a4a22', 13) + path('M190,-16 L270,0 L190,16Z', '#4d4854', 'stroke="#1d1a1f" stroke-width="4"'), `translate(${x},${y}) rotate(${lerp(-18, 12, q)})`); },
      overlays: [{ type: 'fadeblack', at: 'dark+0.2', dur: .3, out: true }],
      sfx: [{ at: 'throw', name: 'whoosh_fast' }, { at: 'dark', name: 'thud', gain: -4 }],
    },
    { at: 'The sun comes up', bg: 'fl_night', bgo: { dawn: true }, music: 'wonder', trans: 'fade',
      cam: { s0: 1.0, s1: 1.08, oy: 1500 },
      actors: [
        { id: 'pan', custom: PANTHER, x: 520, y: 1700, s: 1.25, spear: true, keys: [] },
        { id: 'juanC', x: 960, y: 1500, s: .75, flip: true, expr: 'scared', pose: 'cover', keys: [{ at: 'panther', expr: 'shocked', pose: 'stand' }, { at: 'heart', expr: 'happy', pose: 'armsUp' }, { at: 'heart', fx: 'hop', dur: .4, amp: 40 }] }],
      overlays: [{ type: 'label', at: 'panther', text: 'PANTHER', size: 130, y: 170 }],
      sfx: [{ at: 'panther', name: 'reveal_hit', gain: -5 }, { at: 'heart', name: 'ding', gain: -4 }],
    },

    // ---------------- ESCAPE ----------------
    { at: 'But the chief still wants you dead', bg: 'fl_village', music: 'dark', capY: 1690,
      cam: { s0: 1.22, s1: 1.3, oy: 950 },
      actors: [{ id: 'chief', x: 540, y: 1880, s: 1.55, expr: 'neutral', pose: 'hips', keys: [{ at: 'wants', expr: 'angry' }, { at: 'dead', fx: 'shake', dur: .4, amp: 10 }] }],
      sfx: [{ at: 'dead', name: 'thud', gain: -4 }],
    },
    { at: 'So his daughter sneaks you out', bg: 'fl_night',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'daughter', x: 300, y: 1760, s: 1.3, expr: 'worried', pose: 'wave', keys: [{ at: 'Run', pose: 'point', expr: 'scared' }] },
        { id: 'juanC', x: 760, y: 1780, s: 1.3, expr: 'scared', pose: 'stand', keys: [{ at: 'Run', x: 1350, dur: .7, ease: 'in' }, { at: 'Run', pose: 'armsUp' }, { at: 'Run', fx: 'hop', dur: .3, amp: 40 }] }],
      sfx: [{ at: 'Run', name: 'whoosh_fast' }],
    },
    { at: 'Another chief hides you', bg: 'fl_village', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'mocoso', x: 320, y: 1780, s: 1.3, expr: 'happy', pose: 'hips' },
        { id: 'juanL', x: 760, y: 1790, s: 1.3, expr: 'happy', pose: 'stand', hair: 'shaggy', beard: null, tattoo: false, paint: false, keys: [{ at: 'years', hair: 'long', beard: 'full', tattoo: true, paint: true }, { at: 'years', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'years', name: 'whoosh', gain: -6 }],
    },
    { at: 'Eleven years later', bg: 'fl_beach', bgo: { ships: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'juanL', x: 540, y: 1820, s: 1.4, expr: 'neutral', pose: 'stand', keys: [{ at: 'ships', expr: 'shocked', pose: 'armsUp' }, { at: 'ships', fx: 'hop', dur: .35, amp: 40 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('Eleven'); const k = Ease.out(clamp((t - t0) / .8)); return bigText(540, 360, 'YEAR', Math.max(1, Math.round(lerp(1, 11, k))), t, t0); },
      sfx: [{ at: 'ships', name: 'fanfare', gain: -6 }],
    },
    { at: 'You run to them', bg: 'fl_beach', bgo: { ships: true },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'juanL', x: 260, y: 1780, s: 1.2, expr: 'happy', pose: 'armsUp', keys: [{ at: 'charge', expr: 'scared', pose: 'cover', hands: [[-90, -125], [30, -320]] }] },
        { id: 'rider', custom: RIDER, rider: { ...SOLDIER, expr: 'angry', pose: 'hold', props: ['lance'], spearRot: 70 }, x: 1500, y: 1800, s: .85, flip: true, gallop: true, horseCol: '#5a3a2a',
          keys: [{ at: 'charge', x: 760, dur: .9, ease: 'out' }] }],
      shakes: [{ at: 'spears', amp: 14, dur: .3 }],
      sfx: [{ at: 'charge', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'You forgot your Spanish', bg: 'fl_beach', bgo: { ships: true }, capY: 1690,
      cam: { s0: 1.25, s1: 1.32, oy: 950 },
      actors: [{ id: 'juanL', x: 540, y: 1880, s: 1.55, expr: 'grimace', pose: 'cover', hands: [[-90, -125], [30, -320]], keys: [{ at: 'Sevilla', expr: 'shocked', pose: 'armsUp', hands: undefined }, { at: 'Sevilla', fx: 'shake', dur: .4, amp: 12 }] }],
      overlays: [{ type: 'bubble', at: 'forgot', until: 'one word', text: '???', x: 800, y: 820 }, { type: 'poster', at: 'Sevilla', lines: [['¡SEVILLA!', 'y']], y: 150 }],
      shakes: [{ at: 'Sevilla', amp: 12, dur: .3 }],
      sfx: [{ at: 'forgot', name: 'pop', gain: -6 }, { at: 'Sevilla', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'Then they drag you along', bg: 'fl_march', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, x1: -30 },
      actors: [
        { id: 'sol1', x: 180, y: 1800, s: 1.15, expr: 'smug', pose: 'hold', props: ['lance'] },
        { id: 'juanL', x: 540, y: 1790, s: 1.2, expr: 'worried', pose: 'stand' },
        { id: 'sol2', x: 880, y: 1800, s: 1.15, expr: 'happy', pose: 'point', keys: [{ at: 'gold', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t, lt, sh) => t > sh.R('gold') ? g(goldNugget(0, 0, 1.6) + circ(0, 0, 90, '#fff3a0', 'opacity=".2"'), `translate(880,${880 + Math.sin(t * 3) * 10}) scale(${Ease.back(clamp((t - sh.R('gold')) / .3))})`) : '',
      sfx: [{ at: 'gold', name: 'sparkle', gain: -4 }],
    },
    { at: 'There is no gold', bg: 'fl_march',
      cam: { s0: 1.15, s1: 1.2, oy: 1000 },
      actors: [{ id: 'sol2', x: 540, y: 1850, s: 1.5, expr: 'sad', pose: 'hold', hands: [[-60, -170], [60, -170]] }],
      front: (t, lt) => { const q = clamp(lt / .6); return g(goldNugget(0, 0, 1.2), `translate(540,${1580 - 0}) scale(${1 - q})`, `opacity="${1 - q}"`); },
      sfx: [{ at: 'no gold', name: 'sad', gain: -4 }],
    },
    { at: 'Three years later', bg: 'fl_march', bgo: { winter: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1500 },
      actors: [{ id: 'juanL', x: 540, y: 1700, s: 1.2, pose: 'seated', expr: 'sick', shiver: 3, keys: [{ at: 'die', expr: 'sleep', shiver: 0 }] }],
      front: (t, lt, sh) => bigText(540, 380, 'YEAR', Math.round(lerp(11, 14, Ease.out(clamp((t - sh.t0) / .8)))), t, sh.t0),
      sfx: [{ at: 'die', name: 'sad', gain: -6 }],
    },
    { at: 'You survived the fire', bg: 'sunvoid', bgo: { top: '#3a2a1a', bot: '#1a0f08', sunCol: '#a8502a' }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt, sh) => {
        const pop = (p, k) => t < sh.R(p) ? '' : g(k, `scale(${Ease.back(clamp((t - sh.R(p)) / .3))})`);
        const check = stroke('M-50,0 L-14,40 L60,-50', '#5fd36a', 22);
        const disc = (r = 160) => circ(0, 0, r, '#2a1a10', 'stroke="#f2c230" stroke-width="10"');
        return g(pop('fire', disc() + flames(0, 80, .55, t) + g(check, 'translate(100,110)')), 'translate(290,640)')
          + g(pop('chief,', disc() + CharSvg({ ...CHIEF, x: 0, y: 250, s: .5, expr: 'angry', t, shadow: false }) + g(check, 'translate(100,110)')), 'translate(790,640)')
          + g(pop('panther', disc(170) + panther(-30, 90, .5, { awake: true }) + g(check, 'translate(110,120)')), 'translate(540,1060)');
      },
      sfx: [{ at: 'fire', name: 'pop' }, { at: 'chief,', name: 'pop' }, { at: 'panther', name: 'pop_hi' }],
    },
    { at: 'But your own people', bg: 'fl_march', bgo: { winter: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1400 },
      back: () => crossMark(300, 1640, 1.3),
      actors: [
        { id: 'sol1', x: 640, y: 1500, s: .7, expr: 'neutral', pose: 'hold', props: ['lance'], keys: [{ at: 'walked', x: 1250, dur: 2.0, ease: 'in' }] },
        { id: 'sol2', x: 820, y: 1520, s: .72, expr: 'neutral', pose: 'stand', keys: [{ at: 'walked', x: 1450, dur: 2.0, ease: 'in' }] }],
      sfx: [{ at: 'death', name: 'boom', gain: -8 }],
    },
    { at: 'This is based on a true story', bg: 'fl_night', bgo: { boxes: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.25, oy: 1250 },
      actors: [{ id: 'juanC', x: 540, y: 1420, s: .5, pose: 'hold', props: ['spear'], expr: 'worried' }],
    },
    { at: 'Just look up', bg: 'fl_night', bgo: { boxes: true, eyes: [900, 960, .8] },
      cam: { s0: 1.2, s1: 1.32, oy: 1200 },
      actors: [{ id: 'juanC', x: 540, y: 1760, s: 1.3, pose: 'hold', props: ['spear'], expr: 'worried',
        keys: [{ at: 'Ortiz$+0.35', expr: 'scared' }, { at: 'Ortiz$+0.35', fx: 'shake', dur: .4 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'JUAN ORTIZ', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Ortiz$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
