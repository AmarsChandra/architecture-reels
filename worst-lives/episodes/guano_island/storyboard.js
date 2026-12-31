// THE POOP MINER (guano_island) — storyboard.
// Chinese contract laborers digging guano on Peru's Chincha Islands, 1850s.
// Episode-only art (backgrounds, props, hats, outfits) is defined at the top (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================

// ---- outfits / hats / face extras ----
OUTFITS.coolie = { robe: '#3f6fb5', belt: '#2b4a78' };

const _hatGI = hat;
hat = (o, r) => {
  let s = '';
  if (o.mask) { // dust rag tied over nose + mouth
    s += path(`M${-r * .98},${r * .2} Q0,${r * .1} ${r * .98},${r * .2} A${r},${r} 0 0 1 ${-r * .98},${r * .2}Z`, '#d8ccb0', `stroke="#9c8f72" stroke-width="5"`);
    s += stroke(`M${-r * .7},${r * .42} Q0,${r * .34} ${r * .7},${r * .42} M${-r * .5},${r * .66} Q0,${r * .6} ${r * .5},${r * .66}`, '#b3a586', 4);
    s += path(`M${r * .95},${r * .25} l${r * .35},${-r * .12} l${-r * .05},${r * .25}Z`, '#d8ccb0', `stroke="#9c8f72" stroke-width="4"`);
  }
  switch (o.hat) {
    case 'tophat': return s + rect(-r * 1.05, -r * .78, r * 2.1, r * .18, '#1d1b22', 'rx="8"') + rect(-r * .66, -r * 1.95, r * 1.32, r * 1.22, '#26232c', `stroke="#111" stroke-width="5"`) + rect(-r * .66, -r * 1.0, r * 1.32, r * .2, '#b8302b') + rect(-r * .5, -r * 1.85, r * .16, r * .8, '#fff', 'opacity=".12"');
    case 'planter': return s + ell(0, -r * .58, r * 1.6, r * .28, '#d8c08a', `stroke="#9c8250" stroke-width="5"`) + path(`M${-r * .75},${-r * .6} Q${-r * .75},${-r * 1.45} 0,${-r * 1.45} Q${r * .75},${-r * 1.45} ${r * .75},${-r * .6}Z`, '#e3cd96', `stroke="#9c8250" stroke-width="5"`) + rect(-r * .76, -r * .85, r * 1.52, r * .2, '#6b4a2a');
    case 'coolie': return s + path(`M${-r * 1.55},${-r * .42} L0,${-r * 1.5} L${r * 1.55},${-r * .42} Q0,${-r * .2} ${-r * 1.55},${-r * .42}Z`, o.hatCol || '#e6c47a', `stroke="#a8823a" stroke-width="5"`) + stroke(`M${-r * .95},${-r * .78} Q0,${-r * .62} ${r * .95},${-r * .78} M${-r * .5},${-r * 1.08} Q0,${-r * .98} ${r * .5},${-r * 1.08}`, '#b8924a', 4) + (o.splat ? path(`M${-r * .2},${-r * 1.25} q${r * .2},${-r * .25} ${r * .45},${-r * .05} q${r * .1},${r * .25} ${-r * .1},${r * .32} q${-r * .05},${r * .25} ${-r * .12},${r * .02} q${-r * .2},${r * .1} ${-r * .23},${-r * .29}Z`, '#fbfaf3', `stroke="#c9c2ad" stroke-width="3"`) : '');
    default: return s + _hatGI(o, r);
  }
};

const _beardGI = beard;
beard = (o, r) => {
  if (o.beard === 'mustache') return path(`M0,${r * .3} Q${-r * .25},${r * .18} ${-r * .5},${r * .32} Q${-r * .72},${r * .42} ${-r * .66},${r * .2} Q${-r * .74},${r * .5} ${-r * .4},${r * .44} Q${-r * .2},${r * .42} 0,${r * .38} Q${r * .2},${r * .42} ${r * .4},${r * .44} Q${r * .74},${r * .5} ${r * .66},${r * .2} Q${r * .72},${r * .42} ${r * .5},${r * .32} Q${r * .25},${r * .18} 0,${r * .3}Z`, o.hairColor || '#3b2a1e');
  return _beardGI(o, r);
};

// shovel blade/shaft, origin = grip
function spadeSvg(rot = 0, s = 1) {
  return g(stroke('M0,-150 L0,120', '#5e3517', 22) + stroke('M0,-150 L0,120', '#9a6534', 14) + rect(-30, -168, 60, 18, '#5e3517', 'rx="8"')
    + path('M-44,112 L44,112 L40,190 Q0,236 -40,190Z', '#a9b4bf', 'stroke="#5f6a75" stroke-width="6"') + stroke('M-26,128 L-24,186', '#fff', 5, 'opacity=".4"'), `rotate(${rot}) scale(${s})`);
}
function coinSvg(t = 0, s = 1) {
  const glint = Math.max(0, Math.sin(t * 3)) ;
  return g(circ(0, 0, 30, '#f2c230', 'stroke="#a87a10" stroke-width="5"') + circ(0, 0, 19, 'none', 'stroke="#c99512" stroke-width="4"') + rect(-7, -7, 14, 14, '#a87a10') + path('M-14,-20 Q-22,-8 -18,4', 'none', 'stroke="#fff6c8" stroke-width="5" stroke-linecap="round"')
    + g(path('M0,-22 L5,-5 L22,0 L5,5 L0,22 L-5,5 L-22,0 L-5,-5Z', '#fffbe0'), `translate(22,-24) scale(${.4 + glint})`), `scale(${s})`);
}
function paperSvg(o = {}) {
  let s = g(rect(-95, -125, 190, 250, '#f6efdc', 'rx="6" stroke="#9c8a63" stroke-width="5"') + path('M60,-125 L95,-90 L60,-90Z', '#dccfae'), `rotate(${o.rot ?? -4})`);
  for (let i = 0; i < 7; i++) s += stroke(`M-70,${-90 + i * 26} q12,-8 24,0 t24,0 t24,0 t24,0 t24,0`, '#6b5a44', 4, `opacity=".7" transform="rotate(${o.rot ?? -4})"`);
  if (o.seal !== false) s += circ(55, 85, 20, '#c9302c', 'stroke="#8e1f1b" stroke-width="4"');
  if (o.mark) s += stroke('M-60,70 L-20,110 M-20,70 L-60,110', '#1d1b22', 9, `opacity="${o.mark}"`);
  return s;
}
function whipSvg(t = 0, crack = 0) {
  const k = clamp(crack);
  return stroke('M0,0 L0,-70', '#4a2d1a', 16) + stroke(`M0,-70 Q${60 + k * 120},${-200 + k * 60} ${140 + k * 160},${-120 + k * 120} Q${200 + k * 160},${-60 + k * 160} ${260 + k * 60},${-140 + k * 200}`, '#6b4423', 7);
}
function carrotSvg(s = 1) {
  return g(path('M-34,0 Q0,-14 34,0 Q20,140 0,230 Q-20,140 -34,0Z', '#ef8a2a', 'stroke="#b45f17" stroke-width="5"') + stroke('M-18,50 L6,48 M-10,110 L10,108 M-6,160 L6,158', '#b45f17', 4)
    + path('M0,0 Q-40,-70 -30,-110 Q-10,-60 0,-10Z M0,0 Q0,-90 12,-120 Q20,-60 4,-6Z M0,0 Q40,-70 46,-100 Q20,-40 6,-2Z', '#4fae3c', 'stroke="#2f7a26" stroke-width="4"'), `scale(${s})`);
}

// extra held props: spade, coin, paper, carrot, whip
const _propsGI = propsSvg;
propsSvg = (o, front) => {
  let s = _propsGI(o, front);
  if (!front) return s;
  const P = o.props || [];
  const [hx, hy] = handPositions(o)[1];
  const [lx, ly] = handPositions(o)[0];
  if (P.includes('spade')) s += g(spadeSvg(o.spadeRot || 0), `translate(${hx},${hy + (o.spadeDY || 0)})`);
  if (P.includes('coin')) s += g(coinSvg(o.t || 0, 1.1), `translate(${hx},${hy - 34})`);
  if (P.includes('coinL')) s += g(coinSvg(o.t || 0, 1.1), `translate(${lx},${ly - 34})`);
  if (P.includes('paper')) s += g(paperSvg({ mark: o.mark }) + circ(-80, 40, 21, o.skin || SKIN) + circ(80, 40, 21, o.skin || SKIN), `translate(0,${(hy + ly) / 2 - 40}) scale(.9)`);
  if (P.includes('carrot')) s += g(carrotSvg(1.3), `translate(${hx},${hy - 40}) rotate(${o.carrotRot ?? -30})`);
  if (P.includes('whip')) s += g(whipSvg(o.t || 0, o.crack || 0), `translate(${hx},${hy})`);
  return s;
};

// ---- scenery helpers ----
function karst(x, y, w, h, col) {
  return path(`M${x - w / 2},${y} Q${x - w * .55},${y - h * .9} ${x - w * .1},${y - h} Q${x + w * .05},${y - h * 1.05} ${x + w * .2},${y - h * .95} Q${x + w * .55},${y - h * .8} ${x + w / 2},${y}Z`, col);
}
function chinaHut(x, y, s = 1) {
  let h = rect(-160, -190, 320, 190, '#f1e7d2', 'stroke="#b9a986" stroke-width="5"');
  h += rect(-40, -130, 80, 130, '#5e3a24') + rect(-130, -140, 60, 50, '#3a2a20') + stroke('M-130,-115 L-70,-115 M-100,-140 L-100,-90', '#8a6a48', 4);
  h += path('M-230,-180 Q-200,-200 -180,-230 L180,-230 Q200,-200 230,-180 Q250,-175 262,-196 L240,-150 L-240,-150 L-262,-196 Q-250,-175 -230,-180Z', '#5d6470', 'stroke="#3c424c" stroke-width="5"');
  for (let i = -5; i <= 5; i++) h += stroke(`M${i * 38},-228 L${i * 42},-154`, '#454b56', 4, 'opacity=".6"');
  h += rect(-185, -240, 370, 16, '#454b56', 'rx="6"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function seaBand(t, y, col = '#3f8fb5', col2 = '#6fb3d3') {
  let s = rect(-200, y, W + 400, H, col);
  for (let i = 0; i < 8; i++) { const yy = y + 30 + i * 45, ph = t * 30 * (1 + i * .1); for (let j = -1; j < 7; j++) s += stroke(`M${j * 200 + (ph + i * 70) % 200 - 100},${yy} q25,-12 50,0`, col2, 5, 'opacity=".7"'); }
  return s;
}
function guanoMountain(x, y, s = 1, o = {}) {
  const c1 = o.gold ? '#f2c230' : o.night ? '#8f97b2' : '#eee4c9', c2 = o.gold ? '#d99a1c' : o.night ? '#757d99' : '#d8caa5', c3 = o.gold ? '#fff2a8' : o.night ? '#b3bad0' : '#fffdf4';
  let m = path('M-620,0 Q-520,-200 -380,-300 Q-300,-420 -170,-520 Q-60,-640 40,-620 Q140,-600 230,-480 Q330,-380 430,-260 Q540,-140 640,0Z', c1, `stroke="${c2}" stroke-width="8"`);
  m += path('M40,-620 Q140,-600 230,-480 Q330,-380 430,-260 Q540,-140 640,0 L200,0 Q240,-300 40,-620Z', '#000', 'opacity=".07"');
  // layered strata + white drips (bird droppings)
  for (let i = 1; i < 5; i++) m += stroke(`M${-560 + i * 90},${-i * 120 + 100} Q0,${-i * 120 + 70} ${560 - i * 90},${-i * 120 + 100}`, c2, 7, 'opacity=".75"');
  const R = rng(17); for (let i = 0; i < 16; i++) { const px = -400 + R() * 800, py = -480 + R() * 420, hh = 20 + R() * 40; m += path(`M${px - 14},${py} Q${px},${py - 14} ${px + 14},${py} L${px + 7},${py + hh} Q${px},${py + hh + 10} ${px - 7},${py + hh}Z`, c3, 'opacity=".9"'); }
  // dig cuts
  if (!o.gold) m += path('M-300,-120 L-180,-120 L-160,-60 L-320,-60Z', c2, 'opacity=".8"') + path('M120,-200 L260,-200 L280,-130 L110,-130Z', c2, 'opacity=".8"');
  return g(m, `translate(${x},${y}) scale(${s})`);
}
function seabird(x, y, s, t, ph = 0) {
  const f = Math.sin(t * 9 + ph) * 22;
  return g(stroke(`M-46,${f} Q-24,-16 0,0 Q24,-16 46,${f}`, '#fff', 11) + stroke(`M-46,${f} Q-24,-16 0,0 Q24,-16 46,${f}`, '#5a6270', 4, 'opacity=".5"') + ell(0, 2, 10, 7, '#f7f7f2'), `translate(${x},${y}) scale(${s})`);
}
function birdsFlock(t, n = 6, seed = 4, y0 = 250, spread = 500) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const sp = 30 + R() * 50, x = ((R() * 1400 + t * sp) % 1400) - 160, y = y0 + R() * spread + Math.sin(t * 1.3 + i) * 20; s += seabird(x, y, .6 + R() * .6, t, i); }
  return s;
}
function shipSvg(x, y, s = 1, t = 0, o = {}) {
  const bob = Math.sin(t * 1.6) * 6, roll = Math.sin(t * 1.2) * 2;
  let p = '';
  for (const [mx, mh] of [[-170, 520], [10, 620], [180, 480]]) {
    p += rect(mx - 9, -mh - 60, 18, mh + 60, '#5e3517');
    for (let k = 0; k < 3; k++) { const w = 150 - k * 22, top = -mh - 40 + k * 160; p += path(`M${mx - w / 2},${top} L${mx + w / 2},${top} Q${mx + w / 2 + 18},${top + 70} ${mx + w / 2},${top + 140} L${mx - w / 2},${top + 140} Q${mx - w / 2 + 14},${top + 70} ${mx - w / 2},${top}Z`, '#f6eedb', 'stroke="#b9a986" stroke-width="5"'); }
  }
  p += path('M10,-680 L80,-660 L10,-640Z', '#c9302c');
  if (o.cargo) p += path('M-280,-40 Q-200,-150 -100,-50 Q-20,-170 80,-50 Q170,-160 260,-40Z', '#eee4c9', 'stroke="#d8caa5" stroke-width="6"');
  p += path('M-340,-60 L360,-60 Q390,-60 380,-30 L320,90 Q300,120 260,120 L-260,120 Q-300,120 -320,90 L-370,-40 Q-376,-60 -340,-60Z', '#7a4a22', 'stroke="#4a2d14" stroke-width="7"');
  p += rect(-330, -40, 690, 22, '#c9302c') + rect(-310, 30, 640, 10, '#4a2d14', 'opacity=".5"');
  for (let i = 0; i < 6; i++) p += circ(-240 + i * 95, 0, 14, '#2a1a10');
  return g(p, `translate(${x},${y + bob}) rotate(${roll}) scale(${s})`);
}
function elephantSvg(x, y, s = 1) {
  const c = '#9aa3ad', d = '#6f7882';
  let e = '';
  for (const lx of [-120, -50, 60, 130]) e += rect(lx - 30, -150, 60, 150, lx < 0 ? d : c, `rx="16" stroke="${d}" stroke-width="5"`);
  e += ell(0, -230, 200, 140, c, `stroke="${d}" stroke-width="6"`);
  e += stroke('M-200,-250 Q-240,-200 -220,-150', d, 10);
  e += circ(190, -300, 105, c, `stroke="${d}" stroke-width="6"`);
  e += ell(130, -300, 70, 95, '#b5bdc6', `stroke="${d}" stroke-width="6"`);
  e += stroke('M270,-270 Q320,-160 280,-70 Q270,-40 300,-30', c, 44) + stroke('M270,-270 Q320,-160 280,-70 Q270,-40 300,-30', d, 4, 'opacity=".5"');
  e += path('M245,-230 Q285,-200 300,-235 L290,-225Z', '#fffdf0', 'stroke="#c9c2ad" stroke-width="3"');
  e += circ(220, -330, 11, INK) + circ(223, -334, 4, '#fff');
  return g(e, `translate(${x},${y}) scale(${s})`);
}
function guanoPile(x, y, s = 1) {
  return g(path('M-200,0 Q-170,-120 -60,-160 Q0,-200 60,-160 Q170,-120 200,0Z', '#eee4c9', 'stroke="#c9b88f" stroke-width="7"') + path('M-90,-140 q10,-10 20,0 l-4,30 q-6,6 -12,0Z M40,-160 q10,-10 20,0 l-4,36 q-6,6 -12,0Z', '#fffdf4') + stroke('M-150,-60 Q0,-90 150,-60', '#d8caa5', 6), `translate(${x},${y}) scale(${s})`);
}
function tallySvg(x, y, n, s = 1) {
  let m = '';
  for (let i = 0; i < n; i++) { const grp = Math.floor(i / 5), k = i % 5, gx = (grp % 6) * 120, gy = Math.floor(grp / 6) * 110; m += k < 4 ? stroke(`M${gx + k * 22},${gy} L${gx + k * 22 + 4},${gy + 80}`, '#fff8e6', 8) : stroke(`M${gx - 12},${gy + 60} L${gx + 90},${gy + 18}`, '#fff8e6', 8); }
  return g(m, `translate(${x},${y}) scale(${s})`);
}
function thoughtCloud(x, y, s, inner) {
  const c = '#fffdf6', st = 'stroke="#d9cdb4" stroke-width="6"';
  let b = '';
  for (const [cx, cy, r] of [[-170, 0, 120], [-60, -70, 140], [80, -60, 140], [180, 10, 110], [60, 70, 120], [-90, 70, 110]]) b += circ(cx, cy, r, c, st);
  b += ell(0, 5, 270, 130, c);
  b += circ(150, 220, 34, c, st) + circ(200, 290, 20, c, st);
  return g(b + inner, `translate(${x},${y}) scale(${s})`);
}

// ---- backgrounds ----
BG.china_farm = (t, o = {}) => {
  const px = o.px || 0, dusk = o.dusk;
  let s = sky(dusk ? [[0, '#5b3a78'], [.5, '#e0826a'], [1, '#f6c58a']] : [[0, '#f2b277'], [.5, '#f8d9a0'], [1, '#fbeacb']]);
  s += sun(780 + px * .1, dusk ? 760 : 430, dusk ? 170 : 210, '#e8352b');
  s += cloud(260 + px * .15, 330, .9, dusk ? '#f3b7a0' : '#fff1dc') + cloud(900 + px * .15, 600, .7, dusk ? '#f3b7a0' : '#fff1dc');
  const far = dusk ? '#8a6c9c' : '#a9c1b4', near = dusk ? '#5d4f7a' : '#6f9b7e';
  s += karst(120 + px * .2, 1000, 300, 520, far) + karst(380 + px * .2, 1000, 260, 380, far) + karst(980 + px * .2, 1000, 320, 600, far);
  s += karst(-40 + px * .3, 1040, 300, 380, near) + karst(700 + px * .3, 1040, 280, 430, near) + karst(1150 + px * .3, 1040, 300, 330, near);
  s += ground(1020, dusk ? '#7d9a58' : '#9ccc6e');
  for (let i = 0; i < 5; i++) {
    const y = 1080 + i * 120;
    s += rect(-200, y, W + 400, 70, dusk ? '#c9a3a8' : '#b9dfd0', 'opacity=".85"') + rect(-200, y + 70, W + 400, 14, dusk ? '#5f7a40' : '#6fa04c');
    for (let j = 0; j < 16; j++) s += stroke(`M${j * 75 + (i % 2) * 36 - 20},${y + 56} l-8,-28 M${j * 75 + (i % 2) * 36 - 20},${y + 56} l8,-26`, dusk ? '#5f7a40' : '#4f8f3a', 5);
  }
  s += chinaHut(o.hutX ?? 180 + px * .6, 1110, .85);
  return s;
};
BG.ship_hold = (t, o = {}) => {
  const rock = Math.sin(t * 1.1) * 1.6;
  let s = rect(-200, -200, W + 400, H + 400, '#2a1a12');
  let inner = '';
  for (let i = 0; i < 12; i++) inner += rect(-200 + i * 130, -200, 124, 1700, i % 2 ? '#4a2f1f' : '#432a1c') + rect(-200 + i * 130 + 124, -200, 6, 1700, '#1c110b');
  for (let i = 0; i < 4; i++) inner += rect(-200, 120 + i * 360, W + 400, 46, '#2e1d13') + rect(-200, 160 + i * 360, W + 400, 8, '#1c110b');
  inner += rect(-200, 1500, W + 400, 600, '#5a3a24') + rect(-200, 1500, W + 400, 16, '#1c110b');
  for (let i = 0; i < 9; i++) inner += stroke(`M${-200 + i * 180},1516 L${-460 + i * 260},2100`, '#3e2718', 6);
  if (o.open) {
    const k = o.open;
    inner += rect(340, -200, 400, 320, '#fff7d6', `opacity="${k}"`) + path(`M340,120 L740,120 L1080,1700 L0,1700Z`, '#fff3c4', `opacity="${.28 * k}"`);
    inner += rays(540, 0, '#fff8d8', 14, .12 * k, t, 2000);
  } else {
    // swinging oil lamp
    const sw = Math.sin(t * 1.6) * 8;
    inner += g(stroke('M0,0 L0,170', '#1c110b', 5) + rect(-30, 170, 60, 80, '#c98d52', 'rx="10" stroke="#5e3517" stroke-width="5"') + ell(0, 212, 16, 26, '#ffcc55') + circ(0, 212, 180, '#ffb347', 'opacity=".12"'), `translate(540,160) rotate(${sw})`);
  }
  s += g(inner, `rotate(${rock} 540 960)`);
  s += rgrad('holdv', [[0, '#000', 0], [1, '#000', .6]], .5, .45, .7) + rect(-200, -200, W + 400, H + 400, 'url(#holdv)');
  return s;
};
BG.open_sea = (t, o = {}) => {
  const night = o.night;
  let s = sky(night ? [[0, '#121c3c'], [1, '#2c4378']] : [[0, '#7fb6da'], [1, '#e8f1ef']]);
  if (night) { s += moon(820, 330, 90); const R = rng(2); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 900, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  else s += sun(200, 360, 150, '#f6d36b') + cloud(760, 380, 1, '#fff') + cloud(280, 620, .7, '#fff');
  s += seaBand(t, 1120, night ? '#1f3a66' : '#3f8fb5', night ? '#3d5f94' : '#7cc0dd');
  if (o.ship !== false) s += shipSvg(o.shipX ?? 540, o.shipY ?? 1230, o.shipS ?? 1.1, t, { cargo: o.cargo });
  if (!night) s += birdsFlock(t, 4, 3, 300, 300);
  return s;
};
BG.guano_island = (t, o = {}) => {
  const px = o.px || 0, night = o.night, gold = o.gold, dusk = o.dusk;
  let s = sky(night ? [[0, '#141e40'], [1, '#33507f']] : dusk ? [[0, '#6a3c6e'], [.55, '#e47a5a'], [1, '#f7c48a']] : gold ? [[0, '#f7c86a'], [1, '#fff0c4']] : [[0, '#8cc0de'], [.6, '#d9ecf0'], [1, '#f4efe0']]);
  if (night) { s += moon(830, 300, 90); const R = rng(2); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); }
  else s += sun(dusk ? 820 : 860, dusk ? 760 : 300, 150, dusk ? '#e8352b' : gold ? '#fff2b0' : '#fbe7a6');
  if (gold) s += rays(540, 700, '#fff8d0', 20, .2, t);
  if (!night && !gold) s += cloud(240 + px * .1, 420, .8, '#fff') ;
  s += seaBand(t, 1060, night ? '#1f3a66' : dusk ? '#7a4f78' : '#3f8fb5', night ? '#3d5f94' : dusk ? '#b47a90' : '#7cc0dd');
  if (o.ship) s += shipSvg(o.shipX ?? 880, 1110, .38, t, { cargo: true });
  s += guanoMountain((o.mx ?? 540) + px * .3, o.my ?? 1180, o.ms ?? 1.05, { gold, night });
  const gcol = gold ? '#f0c64a' : night ? '#9aa1bb' : dusk ? '#e2c7b0' : '#ece2c6';
  s += rect(-200, o.gy ?? 1300, W + 400, H, gcol) + rect(-200, o.gy ?? 1300, W + 400, 18, gold ? '#d99a1c' : night ? '#7d84a0' : '#d6c8a2');
  const R = rng(5); for (let i = 0; i < 40; i++) s += ell(R() * W, (o.gy ?? 1300) + 40 + R() * 600, 6 + R() * 10, 4 + R() * 5, gold ? '#fff2a8' : '#fffdf4', 'opacity=".8"');
  if (o.cliff) {
    s += path('M-200,1300 L640,1300 Q700,1310 690,1360 L660,1920 L-200,1920Z', '#ece2c6') + path('M690,1360 L660,1920 L1280,1920 L1280,1500Z', '#3f8fb5');
    s += path('M560,1300 Q700,1310 690,1360 L640,1920 L600,1920 L650,1360Z', '#d6c8a2');
  }
  if (o.shack) s += g(rect(-170, -260, 340, 260, '#9a6a3c', 'stroke="#5e3517" stroke-width="6"') + path('M-210,-250 L0,-360 L210,-250Z', '#7a4a22', 'stroke="#4a2d14" stroke-width="6"') + rect(-50, -170, 100, 170, '#3a2315') + rect(80, -200, 60, 50, '#fff3c4', 'stroke="#5e3517" stroke-width="5"'), `translate(${o.shack.x ?? 840},${(o.gy ?? 1300) + 10}) scale(${o.shack.s ?? 1})`);
  if (gold) s += particles(t, 'sparkles', 26, 5);
  else if (!night) s += birdsFlock(t, o.birds ?? 6, 4, 220, 520);
  if (o.dust) s += particles(t, 'dust', 50, 8);
  return s;
};
BG.england_farm = (t, o = {}) => {
  let s = sky([[0, '#9fbfd9'], [1, '#e6eef0']]);
  s += sun(820, 360, 140, '#fbe7a6') + cloud(300, 330, 1, '#fff') + cloud(820, 560, .8, '#fff');
  s += path('M-200,1050 Q200,880 600,1000 Q900,1080 1280,940 L1280,1300 L-200,1300Z', '#7fb35a') + path('M-200,1120 Q300,1000 700,1100 Q1000,1160 1280,1060 L1280,1400 L-200,1400Z', '#6aa24a');
  s += g(rect(-140, -200, 280, 200, '#b4533a', 'stroke="#7a3322" stroke-width="5"') + path('M-170,-190 L0,-320 L170,-190Z', '#5b5f6b', 'stroke="#3c424c" stroke-width="5"') + rect(-30, -120, 60, 120, '#4a2d1a') + rect(-110, -150, 50, 50, '#fff3c4', 'stroke="#fff" stroke-width="6"') + rect(60, -150, 50, 50, '#fff3c4', 'stroke="#fff" stroke-width="6"') + rect(80, -360, 36, 80, '#7a3322'), 'translate(820,1080) scale(.8)');
  s += ground(1240, '#7a5232');
  for (let i = 0; i < 6; i++) { const y = 1300 + i * 110; s += rect(-200, y, W + 400, 34, '#5e3d22', 'opacity=".7"'); for (let j = 0; j < 9; j++) s += path(`M${j * 130 + (i % 2) * 60},${y + 6} q-26,-40 -14,-56 q8,24 14,40 q4,-34 18,-48 q4,30 -6,50 q22,-22 34,-20 q-14,22 -34,34Z`, '#4fae3c', 'stroke="#2f7a26" stroke-width="3"'); }
  return s;
};

// =====================================================================
// CAST
// =====================================================================
const HERO = { outfit: 'coolie', hair: 'short', hat: 'coolie', robe: '#3f6fb5', belt: '#2b4a78', pattern: 'none' };
const HERO_ISL = { ...HERO, pattern: 'dots' };          // guano-stained
const HERO_MASK = { ...HERO_ISL, mask: true };
const HOLD = { pose: 'stand', hands: [[-90, -125], [150, -150]], props: ['spade'], spadeRot: 180 };
const COOLIE = (robe, hatCol) => ({ outfit: 'coolie', hair: 'short', hat: 'coolie', robe, belt: shade(robe, -.3), pattern: 'dots', hatCol });

window.STORY = {
  title: 'The Poop Miner',
  musicFlavor: 'china',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO_ISL,
    farmer: HERO,
    son: { outfit: 'coolie', hair: 'short', robe: '#b8562e', belt: '#6b3a1e', pattern: 'none' },
    agent: { outfit: 'suit', robe: '#8e1f3a', hair: 'short', hat: 'tophat', beard: 'mustache', skin: '#e9bf98', expr: 'smug' },
    boss: { outfit: 'suit', robe: '#e2d6b8', collar: '#fff', hair: 'short', hat: 'planter', beard: 'mustache', skin: '#e8b896', hairColor: '#6b3a1e' },
    guard: { outfit: 'suit', robe: '#2b3a67', collar: '#e9e2cf', hair: 'short', hat: 'cap', capColor: '#2b3a67', beard: 'full', skin: '#c58e62', expr: 'angry' },
    rich: { outfit: 'suit', robe: '#3f6b3a', collar: '#fff', hair: 'short', hat: 'tophat', beard: 'mustache', skin: '#f2c8a6', hairColor: '#8a5a2b', expr: 'smug' },
    c1: COOLIE('#4a7c8c', '#d9b86a'),
    c2: COOLIE('#7a5c3e', '#e6c47a'),
    c3: COOLIE('#5d6f9a', '#d4b060'),
    c4: COOLIE('#6b7a4a', '#e0bd72'),
  },
  captions: { skip: ['The Poop Miner'], red: ['you have to live one', 'so cooked', 'made of poop', 'went home', 'starving', 'mountain of gold', "can't read", 'four months', "doesn't wake up", 'bird poop', 'Five tons', 'elephant', 'cough up blood', 'whip you', 'allowed to die', 'he laughs', 'It says eight', "don't get up", 'With poop', 'nice carrots', 'Almost none', 'still waiting', 'Chincha Islands'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Poop Miner-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE POOP MINER', halo: true, bg: '#6e1a1a', char: { ...HERO_ISL, ...HOLD, expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'worried', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick', pose: 'hold', props: ['bowl'] } },
      { label: 'THE ONE-YEAR GOD', char: { ...PRESETS.king, outfit: 'goldrobe', expr: 'happy' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'rags', hair: 'shaggy', expr: 'grimace', pose: 'armsUp' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'curly', expr: 'shocked', skin: '#e0b48a' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'tophat', beard: 'mustache', expr: 'dead' } },
      { label: 'THE CHIMNEY KID', char: { outfit: 'rags', hair: 'curly', expr: 'scared', skin: '#b98a5e' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Poop Miner-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, ...HOLD, expr: 'scared',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE POOP', 'MINER'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'This whole island', bg: 'guano_island', music: 'mischief',
      cam: { s0: 1.0, s1: 1.1, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: .55, pose: 'swing', props: ['spade'], spadeRot: 150, expr: 'worried',
        keys: [{ at: 'poop', fx: 'hop', dur: .3, amp: 20 }] }],
      sfx: [{ at: 'poop', name: 'squish', gain: -3 }],
    },
    { at: 'And you dig it', bg: 'guano_island', bgo: { mx: 760, ms: 1.6, my: 1300, dust: true },
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 520, y: 1760, s: 1.45, pose: 'hold', props: ['spade'], spadeRot: 25, expr: 'grimace',
        keys: [{ at: 'dig', spadeRot: 25, fx: 'tilt', dur: .35, amp: 14 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('dig'); if (t < t0) return ''; return PROPS.poopBlobs(700, 1600, t, t0).replace(/#6b3e1f/g, '#f4ecd6'); },
      sfx: [{ at: 'dig', name: 'dig' }],
    },
    { at: 'Thousands of men came', bg: 'guano_island', bgo: { gy: 1360 },
      cam: { s0: 1.0, s1: 1.07, oy: 1500 },
      actors: [
        { id: 'c1', x: 140, y: 1700, s: .85, ...HOLD, expr: 'worried' },
        { id: 'c2', x: 340, y: 1660, s: .8, ...HOLD, expr: 'sad' },
        { id: 'hero', x: 540, y: 1720, s: .9, ...HOLD, expr: 'worried', z: 2 },
        { id: 'c3', x: 740, y: 1660, s: .8, ...HOLD, expr: 'worried' },
        { id: 'c4', x: 940, y: 1700, s: .85, ...HOLD, expr: 'sad' }],
      overlays: [{ type: 'label', at: 'rich', text: 'GET RICH!', size: 120, y: 200 }],
      sfx: [{ at: 'rich', name: 'sparkle', gain: -6 }],
    },
    { at: 'Guess how many', bg: 'open_sea', bgo: { shipX: 700, shipS: .7, shipY: 1180 },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 300, y: 1880, s: 1.3, expr: 'sad', look: 1, pose: 'stand' }],
      front: () => rect(-200, 1720, 760, 400, '#ece2c6') + rect(-200, 1720, 760, 16, '#d6c8a2'),
      overlays: [{ type: 'poster', at: 'went home', lines: [['WENT HOME:', 'w'], ['?', 'r']], y: 150 }],
      sfx: [{ at: 'home', name: 'uhoh', gain: -6 }],
    },

    // ---------------- CHINA ----------------
    { at: 'China', bg: 'china_farm', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'farmer', x: 600, y: 1760, s: 1.45, expr: 'happy', ...HOLD }],
      overlays: [{ type: 'location', title: 'CHINA', sub: '1853', y: 170 }],
    },
    { at: "You're a farmer", bg: 'china_farm', cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'farmer', x: 360, y: 1760, s: 1.4, expr: 'neutral', look: 1, keys: [{ at: 'starving', expr: 'worried' }] },
        { id: 'son', x: 760, y: 1780, s: .95, expr: 'sad', keys: [{ at: 'starving', expr: 'sick' }, { at: 'starving', fx: 'shiver', dur: .8, amp: 4 }] }],
      sfx: [{ at: 'starving', name: 'sad', gain: -6 }],
    },
    { at: 'Then a man in a fancy coat', bg: 'china_farm', cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'farmer', x: 300, y: 1760, s: 1.4, expr: 'worried', look: 1, keys: [{ at: 'shiny', expr: 'shocked' }] },
        { id: 'agent', x: 1400, y: 1760, s: 1.4, expr: 'smug', flip: true, pose: 'stand',
          keys: [{ at: 'fancy', x: 790, dur: .4, ease: 'out' }, { at: 'shiny', pose: 'wave', props: ['coin'] }] }],
      sfx: [{ at: 'fancy', name: 'whoosh' }, { at: 'shiny', name: 'sparkle', gain: -3 }],
    },
    { at: 'He says, across the sea', bg: 'china_farm', cam: { s0: 1.15, s1: 1.22, oy: 1300 },
      actors: [
        { id: 'farmer', x: 280, y: 1800, s: 1.3, expr: 'shocked', look: 1, lookY: -1 },
        { id: 'agent', x: 790, y: 1800, s: 1.3, flip: true, expr: 'smug', talk: true, pose: 'wave', keys: [{ at: 'gold$', talk: false }] }],
      front: (t, lt, sh) => {
        const k = Ease.back(clamp((t - sh.R('mountain')) / .35)); if (k <= 0) return '';
        return g(thoughtCloud(0, 0, 1, guanoMountain(0, 60, .32, { gold: true }) + shipSvg(-150, 40, .16, t) + g(path('M0,-14 L3,-3 L14,0 L3,3 L0,14 L-3,3 L-14,0 L-3,-3Z', '#fff'), `translate(60,-120) scale(${1 + Math.sin(t * 6)})`)), `translate(500,640) scale(${k})`);
      },
      sfx: [{ at: 'gold', name: 'sparkle' }],
    },
    { at: 'Work five years', bg: 'china_farm', cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'agent', x: 540, y: 1800, s: 1.45, expr: 'happy', pose: 'armsUp', keys: [{ at: 'rich', fx: 'hop', dur: .35, amp: 40 }] }],
      overlays: [{ type: 'poster', at: 'Work', lines: [['WORK 5 YEARS', 'w'], ['GET RICH', 'y']], sizes: [110, 170], y: 150 }],
      particles: [{ kind: 'sparkles', n: 20, seed: 4 }],
      sfx: [{ at: 'rich', name: 'fanfare', gain: -8 }],
    },
    { at: "You can't read", bg: 'china_farm', cam: { s0: 1.25, s1: 1.33, oy: 1100 },
      actors: [{ id: 'farmer', x: 540, y: 1800, s: 1.4, expr: 'worried', pose: 'hold', props: ['paper'], mark: 0, lookY: 1,
        keys: [{ at: 'sign', mark: 1 }, { at: 'sign', expr: 'grimace' }] }],
      overlays: [{ type: 'bubble', at: 'read', until: 'sign', text: '???', x: 820, y: 700 }],
      sfx: [{ at: 'sign', name: 'slash', gain: -4 }],
    },
    { at: 'You give your son the coin', bg: 'china_farm', bgo: { dusk: true }, music: 'dark',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'farmer', x: 380, y: 1760, s: 1.4, expr: 'sad', pose: 'point', look: 1, props: ['coin'], hands: [[-90, -125], [150, -170]], keys: [{ at: 'You tell', talk: true }, { at: 'five years$', talk: false }] },
        { id: 'son', x: 760, y: 1780, s: .95, flip: true, expr: 'sad', look: -1 }],
      overlays: [{ type: 'bubble', at: 'five years', text: '5 YEARS', x: 400, y: 840 }],
    },

    // ---------------- SHIP ----------------
    { at: 'Then they lock you below deck', bg: 'ship_hold', bgo: { open: 1 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', ...HERO, x: 540, y: 1720, s: 1.35, expr: 'worried', lookY: -1, keys: [{ at: 'lock', expr: 'scared' }] }],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('lock')) / .3); return k <= 0 ? '' : rect(300, -300, 480 * k, 440, '#2a1a12') + rect(300, 124, 480 * k, 16, '#1c110b'); },
      overlays: [{ type: 'day', at: 'four months', from: 1, to: 120, countDur: 1.0, y: 160 }],
      sfx: [{ at: 'lock', name: 'thud' }, { at: 'lock+0.1', name: 'boom', gain: -6 }],
    },
    { at: 'Every morning', bg: 'ship_hold',
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [
        { id: 'c1', x: 160, y: 1700, s: .95, pose: 'seated', ...COOLIE('#4a7c8c'), hat: null, expr: 'worried', look: 1 },
        { id: 'c2', x: 540, y: 1700, s: .95, pose: 'seated', ...COOLIE('#7a5c3e'), hat: null, expr: 'neutral', keys: [{ at: 'wake', expr: 'sleep' }, { at: 'wake', headRot: 0 }] },
        { id: 'hero', x: 900, y: 1720, s: 1.0, pose: 'seated', ...HERO, hat: null, expr: 'worried', look: -1, keys: [{ at: 'wake', expr: 'scared' }] }],
      sfx: [{ at: 'wake', name: 'sad', gain: -5 }],
    },
    { at: 'Then the hatch opens', bg: 'ship_hold', bgo: { open: 1 }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.1, oy: 900 },
      actors: [{ id: 'hero', ...HERO, x: 540, y: 1760, s: 1.4, expr: 'shocked', lookY: -1, pose: 'cover', hands: [[-90, -125], [40, -380]] }],
      sfx: [{ at: 'opens', name: 'riser', gain: -6 }],
    },
    { at: 'A giant, shining mountain', bg: 'guano_island', bgo: { gold: true }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', ...HERO, x: 540, y: 1800, s: 1.3, expr: 'happy', pose: 'armsUp', keys: [{ at: 'mountain', fx: 'hop', dur: .4, amp: 50 }] }],
      sfx: [{ at: 'shining', name: 'fanfare', gain: -4 }],
    },
    { at: 'So why are your eyes burning', bg: 'guano_island', music: 'mischief',
      cam: { s0: 1.25, s1: 1.35, oy: 1100 },
      actors: [{ id: 'hero', ...HERO, x: 540, y: 1800, s: 1.4, expr: 'grimace', pose: 'cover', hands: [[-60, -430], [60, -430]], shiver: 2 }],
      particles: [{ kind: 'dust', n: 60, seed: 2 }],
      sfx: [{ at: 'burning', name: 'uhoh', gain: -6 }],
    },
    { at: "It's not gold", bg: 'guano_island', cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [{ id: 'hero', ...HERO, x: 540, y: 1780, s: 1.4, expr: 'worried', lookY: -1,
        keys: [{ at: 'bird poop', splat: true }, { at: 'bird poop', expr: 'shocked' }, { at: 'bird poop', fx: 'squash', dur: .3 }] }],
      front: (t, lt, sh) => {
        const t0 = sh.R('bird'), k = (t - (t0 - 1.0)) / 1.6;
        let s = seabird(lerp(-100, 1200, clamp(k)), 520, 1.3, t);
        const td = t0 - .35, q = clamp((t - td) / .35); if (t > td && q < 1) s += circ(lerp(470, 540, q), lerp(560, 1780 - 1.4 * 520, q), 18, '#fbfaf3', 'stroke="#c9c2ad" stroke-width="3"');
        return s;
      },
      sfx: [{ at: 'poop', name: 'squish' }],
    },
    { at: 'One rule', bg: 'guano_island', bgo: { mx: 540, ms: 1.2 },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.35, expr: 'worried', ...HOLD, keys: [{ at: 'Five tons', expr: 'shocked' }, { at: 'Five tons', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'poster', at: 'One rule', lines: [['ONE RULE:', 'w'], ['5 TONS A DAY', 'r']], sizes: [110, 150], y: 140 }],
    },
    { at: "That's a whole elephant", bg: 'guano_island', bgo: { gy: 1360 },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => { const k = Ease.back(clamp((t - sh.R('elephant')) / .35)); return guanoPile(280, 1640, 1.5) + (k > 0 ? g(elephantSvg(0, 0, .95), `translate(760,1660) scale(${k})`) : ''); },
      actors: [{ id: 'hero', x: 480, y: 1840, s: .62, expr: 'shocked', ...HOLD, look: 1 }],
      sfx: [{ at: 'elephant', name: 'boom', gain: -6 }],
    },

    // ---------------- THE WORK ----------------
    { at: 'So you dig', bg: 'guano_island', bgo: { mx: 780, ms: 1.6, my: 1300, dust: true },
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 500, y: 1760, s: 1.45, pose: 'hold', props: ['spade'], spadeRot: 25, expr: 'grimace',
        keys: [{ at: 'dig', fx: 'tilt', dur: .35, amp: 14 }, { at: 'nose', mask: true }, { at: 'nose', expr: 'sick' }] }],
      particles: [{ kind: 'dust', n: 50, seed: 6 }],
      sfx: [{ at: 'dig', name: 'dig' }],
    },
    { at: 'You cough up blood', bg: 'guano_island', bgo: { dust: true },
      cam: { s0: 1.3, s1: 1.36, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.45, mask: true, expr: 'sick', pose: 'cover', hands: [[-90, -125], [20, -330]],
        keys: [{ at: 'cough', fx: 'shake', dur: .5, amp: 12 }, { at: 'blood', fx: 'shake', dur: .5, amp: 12 }] }],
      shakes: [{ at: 'cough', amp: 8, dur: .3 }],
      sfx: [{ at: 'cough', name: 'thud', gain: -10 }],
    },
    { at: 'You only dig four tons', bg: 'guano_island', bgo: { mx: 540, ms: 1.2 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 330, y: 1780, s: 1.3, mask: true, ...HOLD, expr: 'worried', look: 1, keys: [{ at: 'whip', expr: 'scared' }, { at: 'whip', fx: 'shake', dur: .4, amp: 14 }] },
        { id: 'boss', x: 790, y: 1780, s: 1.3, flip: true, expr: 'angry', pose: 'stand', keys: [{ at: 'They whip', pose: 'swing', props: ['whip'], crack: 0 }, { at: 'whip', crack: 1, dur: .3 }] }],
      overlays: [{ type: 'label', at: 'four tons', text: '4 / 5 TONS', size: 130, y: 170 }, { type: 'flash', at: 'whip+0.15', dur: .2, color: '#fff' }],
      shakes: [{ at: 'whip+0.15', amp: 20, dur: .3 }],
      sfx: [{ at: 'whip+0.12', name: 'slash' }],
    },
    { at: 'Some men run for the cliffs', bg: 'guano_island', bgo: { cliff: true, ms: .9, mx: 300 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08, x1: 20 },
      actors: [
        { id: 'c1', x: 80, y: 1500, s: .55, pose: 'armsUp', expr: 'scared', flip: true, keys: [{ at: 0, x: 420, dur: 1.6, ease: 'linear' }] },
        { id: 'c3', x: -60, y: 1560, s: .6, pose: 'armsUp', expr: 'scared', flip: true, keys: [{ at: 0, x: 300, dur: 1.6, ease: 'linear' }] }],
    },
    { at: "So now there's a guard", bg: 'guano_island', bgo: { mx: 540, ms: 1.2 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 330, y: 1780, s: 1.35, mask: true, expr: 'sad', look: 1, ...HOLD },
        { id: 'guard', x: 1400, y: 1780, s: 1.4, flip: true, pose: 'hips', expr: 'angry', keys: [{ at: 'guard', x: 790, dur: .35, ease: 'out' }, { at: 'die', fx: 'nod', dur: .5 }] }],
      sfx: [{ at: 'guard', name: 'thud', gain: -4 }, { at: 'die', name: 'uhoh', gain: -6 }],
    },
    { at: 'Every night', bg: 'guano_island', bgo: { night: true, mx: 540 },
      cam: { s0: 1.05, s1: 1.1 },
      back: (t, lt) => rect(160, 820, 760, 520, '#7d84a0', 'rx="40" stroke="#5d6480" stroke-width="8"') + tallySvg(230, 900, Math.min(12, 6 + Math.floor(lt * 3)), 1),
      actors: [{ id: 'hero', x: 820, y: 1820, s: 1.3, mask: true, expr: 'sad', pose: 'point', flip: true, hands: [[-90, -125], [150, -330]] }],
      sfx: [{ at: 'scratch', name: 'slash', gain: -10 }],
    },
    { at: 'Year one', bg: 'guano_island', bgo: { night: true, mx: 540 },
      cam: { s0: 1.0, s1: 1.04 },
      back: (t, lt, sh) => { const k = clamp((t - sh.t0) / Math.max(.1, sh.R('Year five') - sh.t0)); return rect(80, 700, 920, 820, '#7d84a0', 'rx="40" stroke="#5d6480" stroke-width="8"') + tallySvg(190, 790, Math.floor(lerp(12, 180, k)), 1); },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.2, mask: true, expr: 'sad', keys: [{ at: 'Year five', expr: 'happy', mask: false }, { at: 'made', pose: 'armsUp' }, { at: 'made', fx: 'hop', dur: .4, amp: 60 }] }],
      overlays: [
        { type: 'label', at: 'Year one', until: 'Year three', text: 'YEAR 1', size: 140, y: 150, sfx: false },
        { type: 'label', at: 'Year three', until: 'Year five', text: 'YEAR 3', size: 140, y: 150, sfx: false },
        { type: 'label', at: 'Year five', text: 'YEAR 5!', size: 160, y: 150 }],
      sfx: [{ at: 'Year one', name: 'tick' }, { at: 'Year three', name: 'tick' }, { at: 'made', name: 'fanfare', gain: -4 }],
    },

    // ---------------- TWIST ----------------
    { at: 'You show the boss', bg: 'guano_island', bgo: { shack: { x: 820 }, mx: 300 }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 320, y: 1780, s: 1.35, expr: 'happy', pose: 'hold', props: ['paper'], look: 1 },
        { id: 'boss', x: 800, y: 1780, s: 1.35, flip: true, expr: 'neutral', keys: [{ at: 'laughs', expr: 'happy' }, { at: 'laughs', fx: 'shake', dur: .8, amp: 8 }] }],
      sfx: [{ at: 'laughs', name: 'pop_hi', gain: -4 }],
    },
    { at: "It doesn't say five years", bg: 'sunvoid', bgo: { top: '#3a1010', bot: '#1a0606', sunCol: '#b8302b' },
      cam: { s0: 1.0, s1: 1.08 },
      back: (t, lt, sh) => g(paperSvg({ rot: 0 }), 'translate(540,860) scale(2.6)') + (t > sh.R('eight') ? g(rect(-200, -70, 400, 140, 'none', 'stroke="#E8253A" stroke-width="14" rx="14"') + `<text x="0" y="48" text-anchor="middle" font-family="Anton" font-size="110" fill="#E8253A">8 YEARS</text>`, `translate(540,${1000}) rotate(-8) scale(${Ease.back(clamp((t - sh.R('eight')) / .3)) * 1.2})`) : ''),
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.2, expr: 'worried', keys: [{ at: 'eight', expr: 'shocked' }, { at: 'eight', fx: 'shake', dur: .5, amp: 14 }] }],
      shakes: [{ at: 'eight', amp: 18, dur: .35 }],
      sfx: [{ at: 'eight', name: 'reveal_hit', gain: -2 }],
      capY: 1720,
    },
    { at: 'So you pick up the shovel', bg: 'guano_island', bgo: { mx: 760, ms: 1.6, my: 1300, dust: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 520, y: 1780, s: 1.4, mask: true, expr: 'sad', pose: 'hold', props: ['spade'], spadeRot: 25 }],
    },
    { at: 'And one morning', bg: 'guano_island', bgo: { dusk: true, mx: 540 },
      cam: { s0: 1.05, s1: 1.12, oy: 1500 },
      actors: [{ id: 'hero', x: 220, y: 1700, s: 1.1, mask: true, expr: 'sleep', rot: 84, shadow: false }],
      front: () => g(spadeSvg(-70), 'translate(820,1560) scale(1.1)'),
      sfx: [{ at: 'get up', name: 'sad', gain: -5 }],
    },
    { at: 'Nobody digs you a grave', bg: 'guano_island', bgo: { dusk: true, mx: 540 },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => { const k = clamp((t - sh.t0) / Math.max(.3, sh.R('With poop$') - sh.t0)); return guanoPile(380, 1720, lerp(.5, 1.25, k)); },
      actors: [{ id: 'c2', x: 830, y: 1780, s: 1.2, flip: true, expr: 'sad', pose: 'hold', props: ['spade'], spadeRot: 40, keys: [{ at: 'cover', fx: 'tilt', dur: .4, amp: 14 }, { at: 'With', fx: 'tilt', dur: .4, amp: 14 }] }],
      sfx: [{ at: 'cover', name: 'dig', gain: -6 }, { at: 'With poop', name: 'squish', gain: -4 }],
    },
    { at: 'A ship takes the pile', bg: 'open_sea', bgo: { cargo: true }, music: 'mischief', trans: 'whip',
      cam: { s0: 1.0, s1: 1.08, x1: -40 },
      sfx: [{ at: 'England', name: 'whoosh_big', gain: -6 }],
      overlays: [{ type: 'label', at: 'England', text: 'ENGLAND', size: 130, y: 170 }],
    },
    { at: 'And some rich guy', bg: 'england_farm',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'rich', x: 540, y: 1780, s: 1.45, expr: 'smug', pose: 'stand', keys: [{ at: 'carrots', pose: 'wave', props: ['carrot'], expr: 'happy' }, { at: 'carrots', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'carrots', name: 'ding', gain: -4 }],
    },

    // ---------------- ENDING ----------------
    { at: 'Thousands of men. Almost', bg: 'guano_island', bgo: { dusk: true, mx: 540, ship: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1500 },
      front: (t) => { let s = ''; const R = rng(21); for (let i = 0; i < 14; i++) { const x = 60 + (i % 7) * 160 + (R() - .5) * 40, y = 1520 + Math.floor(i / 7) * 220 + R() * 30; s += g(spadeSvg(180 + (R() - .5) * 20, .7), `translate(${x},${y})`); } return s; },
      overlays: [{ type: 'label', at: 'Almost none', text: 'WENT HOME: ALMOST NONE', size: 84, y: 200 }],
    },
    { at: 'And back in China', bg: 'china_farm', bgo: { dusk: true }, music: 'wonder',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'son', x: 600, y: 1780, s: 1.3, expr: 'sad', pose: 'hold', props: ['coin'], hands: [[-90, -125], [0, -200]], look: 1 }],
    },
    { at: 'This is based on a true story', bg: 'guano_island', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.2, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1340, s: .3, mask: true, ...HOLD, expr: 'sad', shadow: false }],
    },
    { at: 'Just look up', bg: 'china_farm', bgo: { dusk: true }, capY: 1700,
      cam: { s0: 1.05, s1: 1.15, oy: 1100 },
      actors: [
        { id: 'son', x: 420, y: 1820, s: 1.35, expr: 'sad', pose: 'hold', props: ['coin'], hands: [[-90, -125], [0, -200]], keys: [{ at: 'Islands$+0.3', look: 1, dur: .2 }, { at: 'Islands$+0.3', expr: 'scared' }] },
        { id: 'agent', x: 1500, y: 1820, s: 1.35, flip: true, expr: 'smug', pose: 'wave', props: ['coin'], keys: [{ at: 'Islands$+0.25', x: 830, dur: .3, ease: 'out' }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'CHINCHA\u00a0ISLANDS', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Islands$+0.3', name: 'boom', gain: -4 }],
    },
  ],
};
