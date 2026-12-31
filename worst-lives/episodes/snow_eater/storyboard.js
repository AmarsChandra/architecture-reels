// THE SNOW EATER (snow_eater) — storyboard.
// Rongelap Atoll, Marshall Islands, 1 March 1954: fallout from the Castle Bravo test falls like snow.
// Episode-only art (backgrounds, props, hats, outfits) is defined at the top (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const SKIN_M = '#a8744a', SKIN_M2 = '#94633d', HAIR_B = '#1a1416';
const ASH = '#f3f2ec', ASH_D = '#c9c6bb';

function flowerSvg(x, y, s = 1, col = '#fff') {
  return g([0, 72, 144, 216, 288].map(a => ell(0, -13, 9, 13, col, `transform="rotate(${a})" stroke="${shade(col, -.3)}" stroke-width="2.5"`)).join('') + circ(0, 0, 7, '#f7c933', 'stroke="#c9952a" stroke-width="2"'), `translate(${x},${y}) scale(${s})`);
}

// ---- hats / face extras: flower crown, sailor cap, glasses, neck patch, ash in hair
const _hatSE = hat;
hat = (o, r) => {
  let s = '';
  if (o.glasses) s += circ(-r * .38, -r * .08, r * .3, 'none', 'stroke="#2a2a2a" stroke-width="7"') + circ(r * .38, -r * .08, r * .3, 'none', 'stroke="#2a2a2a" stroke-width="7"') + stroke(`M${-r * .1},${-r * .12} L${r * .1},${-r * .12}`, '#2a2a2a', 6);
  if (o.patch) s += g(rect(-r * .24, -r * .17, r * .48, r * .34, '#f7f4ea', 'rx="8" stroke="#c9c2ad" stroke-width="3"') + stroke(`M${-r * .1},0 L${r * .1},0 M0,${-r * .07} L0,${r * .07}`, '#d9a0a0', 3), `translate(${r * .66},${r * .8}) rotate(-15)`);
  if (o.flowerEar) s += flowerSvg(-r * .92, -r * .3, 1.5, '#fff') + flowerSvg(-r * .7, -r * .55, 1.0, '#f39ac0');
  if (o.ashHair) { const R = rng(5); for (let i = 0; i < 16; i++) { const a = Math.PI * (1.08 + R() * .84), rr = r * (.72 + R() * .32); s += circ(Math.cos(a) * rr, Math.sin(a) * rr, r * (.06 + R() * .06), ASH, `stroke="${ASH_D}" stroke-width="2"`); } }
  switch (o.hat) {
    case 'flowercrown': {
      const cols = ['#fff', '#f7c933', '#f39ac0', '#e8453a', '#fff', '#f39ac0', '#f7c933'];
      let c = stroke(`M${-r * .9},${-r * .5} Q0,${-r * 1.5} ${r * .9},${-r * .5}`, '#3f8a3a', 9);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.16 + i * .113); c += flowerSvg(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0 - r * .08, 1.05, cols[i]); }
      return s + c;
    }
    case 'dixie': return s + path(`M${-r * .72},${-r * .6} Q${-r * .6},${-r * 1.22} 0,${-r * 1.24} Q${r * .6},${-r * 1.22} ${r * .72},${-r * .6}Z`, '#fafaf6', 'stroke="#b9bcc2" stroke-width="5"') + rect(-r * .9, -r * .74, r * 1.8, r * .24, '#fafaf6', 'rx="14" stroke="#b9bcc2" stroke-width="5"');
    default: return s + _hatSE(o, r);
  }
};

// ---- flower-print dresses
const _bodySE = body;
body = o => {
  let s = _bodySE(o);
  if (o.pattern === 'flowers') [[-58, -100], [6, -112], [62, -92], [-32, -52], [36, -48], [-72, -30], [70, -28]].forEach(([x, y], i) => { s += flowerSvg(x, y, 1.05, i % 2 ? '#fff6d8' : '#fff'); });
  return s;
};

// ---- held props
function brushSvg(hair = 0) {
  let s = rect(-11, 0, 22, 120, '#8a5a2b', 'rx="9" stroke="#5e3517" stroke-width="4"') + rect(-40, -78, 80, 86, '#b07a45', 'rx="26" stroke="#5e3517" stroke-width="5"');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) s += circ(-24 + i * 16, -58 + j * 22, 4, '#5e3517');
  if (hair) s += stroke('M-30,-40 q-22,50 -8,110 M-12,-46 q-20,60 4,120 M8,-44 q-8,55 12,115 M26,-40 q4,50 20,96', HAIR_B, 5, `opacity="${hair}"`);
  return s;
}
const _propsSE = propsSvg;
propsSvg = (o, front) => {
  let s = _propsSE(o, front);
  if (!front) return s;
  const P = o.props || [];
  const [hx, hy] = handPositions(o)[1], [lx, ly] = handPositions(o)[0];
  if (P.includes('ashball')) s += g(circ(0, 0, 32, ASH, `stroke="${ASH_D}" stroke-width="5"`) + circ(-10, -10, 9, '#fff') + circ(12, 8, 5, ASH_D), `translate(${hx},${hy - 24})`);
  if (P.includes('clipboard')) s += g(rect(-58, -78, 116, 156, '#a8784a', 'rx="8" stroke="#6b4a2a" stroke-width="5"') + rect(-46, -60, 92, 128, '#fbfaf3') + rect(-24, -88, 48, 22, '#9aa5b1', 'rx="5"') + [0, 1, 2, 3, 4].map(i => stroke(`M-32,${-38 + i * 22} L${i === 4 ? 0 : 32},${-38 + i * 22}`, '#7d8794', 4)).join(''), `translate(${lx + 14},${ly - 50}) rotate(-8)`);
  if (P.includes('coconut')) s += g(circ(0, 0, 44, '#6b4423', 'stroke="#3e2414" stroke-width="5"') + circ(-13, -12, 7, '#3e2414') + circ(10, -15, 7, '#3e2414') + circ(-2, 5, 7, '#3e2414') + path('M-30,-28 Q-10,-40 14,-36', 'none', 'stroke="#8a5a32" stroke-width="5" stroke-linecap="round"'), `translate(${hx},${hy - 34})`);
  if (P.includes('fish')) s += g(path('M-70,0 Q-20,-40 40,0 Q-20,40 -70,0Z', '#7fb3c9', 'stroke="#3f6f88" stroke-width="5"') + path('M36,0 L78,-30 L78,30Z', '#7fb3c9', 'stroke="#3f6f88" stroke-width="5"') + circ(-44, -6, 6, '#1d1a1f') + stroke('M-20,-14 Q-12,0 -20,14', '#3f6f88', 4), `translate(${hx - 10},${hy - 30}) rotate(${o.fishRot ?? -20})`);
  if (P.includes('scrub')) s += g(rect(-50, -24, 100, 40, '#c98d52', 'rx="12" stroke="#7a4f2b" stroke-width="5"') + [0, 1, 2, 3, 4, 5].map(i => stroke(`M${-40 + i * 16},16 L${-40 + i * 16},40`, '#e8d6a8', 6)).join(''), `translate(${hx},${hy - 10}) rotate(${(o.scrubRot ?? 0) + Math.sin((o.t || 0) * 18) * 18})`);
  if (P.includes('bundle')) s += g(circ(0, 0, 62, '#e8453a', 'stroke="#a3271f" stroke-width="5"') + [[-20, -10], [22, 14], [-6, 28], [24, -24]].map(([x, y]) => flowerSvg(x, y, .9)).join('') + path('M-20,-58 L0,-86 L20,-58Z', '#e8453a', 'stroke="#a3271f" stroke-width="5"'), `translate(${hx},${hy + 30})`);
  return s;
};

// ---- scenery helpers
function qpt(p0, p1, p2, k) { const a = (1 - k) * (1 - k), b = 2 * (1 - k) * k, c = k * k; return [a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]; }
function palm(x, y, s = 1, lean = 0, t = 0, ash = 0, sway = 1) {
  const top = [lean * 260, -640], mid = [lean * 40, -330];
  let p = stroke(`M0,0 Q${mid[0]},${mid[1]} ${top[0]},${top[1]}`, '#6b4423', 52) + stroke(`M0,0 Q${mid[0]},${mid[1]} ${top[0]},${top[1]}`, '#9c6b3e', 38);
  for (let i = 1; i < 11; i++) { const [px, py] = qpt([0, 0], mid, top, i / 11); p += stroke(`M${px - 18},${py} Q${px},${py + 8} ${px + 18},${py}`, '#6b4423', 5); }
  const rot = Math.sin(t * 1.3 + x * .01) * 3 * sway;
  const frond = (a, flip, L = 320) => {
    const d = `M0,0 Q${L * .5},${-L * .38} ${L},${L * .18} Q${L * .52},${-L * .08} 0,0Z`;
    let f = path(d, '#3f9a4f', 'stroke="#25683a" stroke-width="6"') + stroke(`M0,0 Q${L * .5},${-L * .24} ${L},${L * .18}`, '#25683a', 4);
    for (let i = 1; i < 7; i++) f += stroke(`M${L * i / 7},${-L * .2 * Math.sin(Math.PI * i / 7) + L * .02 * i} l${L * .05},${L * .12}`, '#25683a', 4, 'opacity=".7"');
    if (ash) f += path(`M${L * .15},${-L * .1} Q${L * .5},${-L * .38} ${L * .85},${L * .06} Q${L * .5},${-L * .22} ${L * .15},${-L * .1}Z`, ASH, `opacity="${.9 * ash}"`);
    return g(f, `${flip ? 'scale(-1,1) ' : ''}rotate(${a + rot})`);
  };
  let fr = frond(-40, false) + frond(-8, false, 300) + frond(22, false, 260) + frond(-40, true) + frond(-8, true, 300) + frond(22, true, 260) + frond(-75, false, 240) + frond(-75, true, 240);
  fr += circ(-22, 18, 22, '#6b4423') + circ(14, 24, 22, '#5a3a1e') + circ(-2, 40, 20, '#6b4423');
  p += g(fr, `translate(${top[0]},${top[1]})`);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function mhut(x, y, s = 1, o = {}) { // Marshallese thatched hut
  let h = rect(-170, -170, 340, 170, '#c9a46a', 'stroke="#8a6a3a" stroke-width="6"');
  for (let i = 1; i < 6; i++) h += stroke(`M-170,${-170 + i * 28} L170,${-170 + i * 28}`, '#a8844e', 4, 'opacity=".7"');
  for (let i = -5; i <= 5; i++) h += stroke(`M${i * 30},-170 L${i * 30},0`, '#a8844e', 3, 'opacity=".5"');
  h += rect(-50, -130, 100, 130, '#3a2a1c');
  if (o.ruin) {
    h += path('M-240,-150 L-60,-330 L40,-250 L120,-300 L240,-150Z', '#7a6a4a', 'stroke="#4e4430" stroke-width="7"') + path('M-30,-290 L40,-220 L90,-260 L60,-180 L-60,-200Z', '#2a2018');
    for (let i = 0; i < 9; i++) h += path(`M${-180 + i * 45},0 q${-10 + (i % 3) * 8},-60 ${6 - (i % 2) * 14},-${90 + (i % 4) * 25} q4,50 14,${90 + (i % 4) * 25}Z`, '#4f8a3a');
    h += stroke('M150,-150 q30,60 -10,120 M-150,-150 q-30,70 10,130', '#4f8a3a', 8);
    return g(h, `translate(${x},${y}) scale(${s})`);
  }
  h += path('M-240,-150 L0,-370 L240,-150Z', '#b98a3e', 'stroke="#7a5a26" stroke-width="7"');
  for (let i = 1; i < 5; i++) { const yy = -150 - i * 44, w = 240 * (1 - i * 44 / 220); h += stroke(`M${-w},${yy} L${w},${yy}`, '#8e6a2c', 5, 'opacity=".7"'); }
  for (let i = -8; i <= 8; i++) h += stroke(`M${i * 28},-152 L${i * 28 + 4},-124`, '#9a7232', 7);
  if (o.ash) h += path('M-130,-252 L0,-374 L130,-252 Q70,-236 0,-246 Q-70,-234 -130,-252Z', ASH, `stroke="${ASH_D}" stroke-width="4"`);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function navyShip(x, y, s = 1) {
  let h = rect(-190, -190, 230, 100, '#8f99a6', 'stroke="#5d6672" stroke-width="5"') + rect(-60, -270, 120, 90, '#9aa4b1', 'stroke="#5d6672" stroke-width="5"') + rect(-40, -250, 80, 22, '#2e3a4a');
  h += rect(-175, -250, 56, 70, '#5d6672') + rect(-175, -260, 56, 16, '#2e3a4a');
  h += stroke('M0,-270 L0,-420 M-50,-380 L50,-380', '#4f5866', 7);
  h += ell(250, -100, 60, 22, '#7d8794') + stroke('M250,-112 L360,-140', '#5d6672', 14);
  h += path('M-400,-90 L470,-90 L400,0 L-370,0Z', '#7d8794', 'stroke="#4f5866" stroke-width="6"') + rect(-390, -60, 840, 10, '#5d6672');
  h += `<text x="300" y="-28" font-family="Anton" font-size="56" fill="#f4f4f0" text-anchor="middle">498</text>`;
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function rainbowShip(x, y, s = 1, t = 0) {
  let h = stroke('M-150,-80 L-150,-520 M140,-80 L140,-460', '#6b4423', 12) + stroke('M-150,-500 L-400,-90 M-150,-500 L140,-440 M140,-440 L440,-90', '#4e3a2a', 3);
  h += rect(-260, -190, 300, 110, '#f6f4ec', 'stroke="#9aa0a6" stroke-width="5"') + [0, 1, 2, 3].map(i => circ(-215 + i * 70, -140, 16, '#5cc6dc', 'stroke="#4f5866" stroke-width="4"')).join('');
  h += path('M-420,-90 L470,-90 L400,0 L-390,0Z', '#2f7d4a', 'stroke="#1e5a33" stroke-width="6"');
  ['#e8453a', '#f2a23a', '#f7d046', '#4fae5a', '#3f8fd0', '#7e57c2'].forEach((c, i) => { h += stroke(`M${180 + i * 22},-82 Q${300 + i * 16},-60 ${330 + i * 14},-8`, c, 14); });
  h += `<text x="-120" y="-26" font-family="Anton" font-size="38" fill="#f6f4ec" text-anchor="middle">RAINBOW WARRIOR</text>`;
  return g(h, `translate(${x},${y + Math.sin(t * 1.6) * 6}) scale(${s})`);
}
function mushroom(x, y, s = 1, t = 0) {
  const b = 1 + .025 * Math.sin(t * .9);
  let m = circ(0, -700, 560, '#fff1c8', 'opacity=".16"') + circ(0, -700, 380, '#fff1c8', 'opacity=".14"');
  m += ell(0, -20, 300, 60, '#e9a35a', 'stroke="#b8683a" stroke-width="6"') + ell(0, -40, 200, 40, '#f2c07a');
  m += path('M-80,-20 Q-40,-320 -95,-580 L95,-580 Q40,-320 80,-20Z', '#f0b06a', 'stroke="#b8683a" stroke-width="6"') + path('M-20,-30 Q0,-320 -30,-570 L20,-570 Q20,-320 30,-30Z', '#fbd9a0', 'opacity=".7"');
  m += ell(0, -420, 190, 44, 'none', 'stroke="#fbe3b0" stroke-width="16" opacity=".75"');
  const puffs = [[-210, -640, 150], [210, -640, 150], [0, -600, 190], [-120, -800, 160], [120, -800, 160], [0, -760, 230], [-260, -730, 110], [260, -730, 110]];
  m += g(puffs.map(([a, c, r]) => circ(a, c + 20, r, '#d98a4a')).join('') + puffs.map(([a, c, r]) => circ(a, c, r, '#f7d08a', 'stroke="#c98a4a" stroke-width="6"')).join('') + puffs.map(([a, c, r]) => circ(a - r * .25, c - r * .3, r * .35, '#fff3d0', 'opacity=".6"')).join(''), `translate(0,-700) scale(${b}) translate(0,700)`);
  return g(m, `translate(${x},${y}) scale(${s})`);
}
function bigHand(x, y, s = 1, o = {}) { // open palm, close-up, holding a pile of ash
  const sk = SKIN_M, dk = shade(SKIN_M, -.3);
  let h = rect(-120, 120, 240, 600, sk, `stroke="${dk}" stroke-width="8"`);
  [[-150, -250, 205], [-55, -300, 240], [45, -290, 235], [140, -230, 200]].forEach(([fx, fy, l]) => { h += rect(fx - 42, fy, 84, l + 60, sk, `rx="42" stroke="${dk}" stroke-width="8"`); });
  h += g(rect(-40, -170, 84, 230, sk, `rx="42" stroke="${dk}" stroke-width="8"`), 'translate(-210,80) rotate(-48)');
  h += ell(0, 40, 200, 190, sk, `stroke="${dk}" stroke-width="8"`) + rect(-140, -10, 280, 60, sk);
  h += stroke('M-150,-10 Q-40,40 120,-20 M-130,90 Q-20,60 60,130', dk, 5, 'opacity=".6"');
  
  const R = rng(4);
  h += path('M-120,40 Q-90,-40 0,-60 Q90,-40 120,40 Q0,70 -120,40Z', ASH, `stroke="${ASH_D}" stroke-width="5"`);
  for (let i = 0; i < 14; i++) h += circ(-100 + R() * 200, -40 + R() * 80, 6 + R() * 10, i % 3 ? ASH : '#fff', `stroke="${ASH_D}" stroke-width="2"`);
  if (o.glow) h += ell(0, -10, 170, 110, 'none', `stroke="#9dff6a" stroke-width="14" opacity="${o.glow * (.55 + .25 * Math.sin((o.t || 0) * 8))}"`);
  if (o.glow) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + (o.t || 0) * .6; h += circ(Math.cos(a) * 150, -10 + Math.sin(a) * 90, 7, '#c8ff8a', `opacity="${o.glow * .8}"`); }
  return g(h, `translate(${x},${y}) scale(${s}) rotate(${o.rot || 0})`);
}
function ashFall(t, t0 = -99, n = 55, seed = 4, big = 1) { // falling "snow" (fallout ash)
  const op = clamp((t - t0) / 1.0); if (op <= 0) return '';
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const x0 = R() * W, y0 = R() * H, sp = .35 + R() * .6, sz = (.7 + R() * 1.1) * big, ph = R() * 6.28;
    const y = ((y0 + t * 110 * sp) % (H + 100) + H + 100) % (H + 100) - 50;
    const x = ((x0 + Math.sin(t * .8 * sp + ph) * 45) % W + W) % W;
    s += path(`M${-7 * sz},0 Q${-6 * sz},${-7 * sz} 0,${-7 * sz} Q${7 * sz},${-6 * sz} ${7 * sz},${1 * sz} Q${4 * sz},${7 * sz} ${-2 * sz},${6 * sz} Q${-8 * sz},${5 * sz} ${-7 * sz},0Z`, i % 4 ? ASH : '#ffffff', `transform="translate(${x},${y}) rotate(${(t * 60 * sp + ph * 40) % 360})" stroke="${ASH_D}" stroke-width="1.5" opacity=".92"`);
  }
  return g(s, '', `opacity="${op}"`);
}
function waterFront(t, y) {
  let s = rect(-200, y, W + 400, H - y + 300, '#4fbcd6', 'opacity=".88"') + rect(-200, y, W + 400, 14, '#bff0f7', 'opacity=".8"');
  for (let i = 0; i < 6; i++) for (let j = -1; j < 7; j++) s += stroke(`M${j * 200 + (t * 40 + i * 70) % 200 - 100},${y + 40 + i * 50} q25,-12 50,0`, '#bff0f7', 5, 'opacity=".7"');
  return s;
}
function bubbles(t, x, y, n = 10, seed = 3) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const q = (t * .9 + R()) % 1; s += circ(x + (R() - .5) * 360 + Math.sin(t * 3 + i) * 10, y - q * 380, 10 + R() * 18, '#fff', `opacity="${.8 * (1 - q)}" stroke="#bfeaf2" stroke-width="3"`); }
  return s;
}
function mapBoard(x, y, s = 1, t = 0, k = 0) { // wind map: Bikini (test) -> Rongelap
  let m = rect(-360, -260, 720, 520, '#f6efdc', 'rx="10" stroke="#6b4a2a" stroke-width="14"') + rect(-330, -230, 660, 460, '#a9d9e6');
  m += ell(-210, 40, 90, 54, 'none', 'stroke="#e9d8a6" stroke-width="18"') + ell(210, -40, 80, 46, 'none', 'stroke="#e9d8a6" stroke-width="18"');
  m += stroke('M-240,10 L-180,70 M-180,10 L-240,70', '#c9302c', 12);
  m += `<text x="-210" y="150" font-family="Anton" font-size="44" fill="#2a1a10" text-anchor="middle">BIKINI</text><text x="210" y="62" font-family="Anton" font-size="44" fill="#2a1a10" text-anchor="middle">RONGELAP</text>`;
  for (let i = 0; i < 3; i++) {
    const q = clamp(k * 1.3 - i * .15), yy = -10 + (i - 1) * 60;
    if (q <= 0) continue;
    const x1 = lerp(-120, 110, q);
    m += stroke(`M-120,${yy} L${x1},${yy - q * 30}`, '#2a3f8f', 12) + path(`M${x1 + 26},${yy - q * 30} L${x1 - 6},${yy - q * 30 - 22} L${x1 - 6},${yy - q * 30 + 22}Z`, '#2a3f8f');
  }
  return g(m, `translate(${x},${y}) scale(${s})`);
}
function cageSvg(x, y, s = 1, t = 0) {
  let c = rect(-170, -20, 340, 30, '#6b4a2a', 'rx="6"') + ell(0, -40, 60, 34, '#fbfaf3', 'stroke="#b9b4a8" stroke-width="5"') + circ(50, -62, 16, '#fbfaf3', 'stroke="#b9b4a8" stroke-width="4"') + circ(52, -62, 8, '#f3a0b0') + circ(66, -44, 5, '#1d1a1f') + stroke(`M-58,-30 q-50,${10 + Math.sin(t * 4) * 12} -80,-20`, '#f3a0b0', 5);
  c += path('M-160,-20 L-160,-240 Q0,-320 160,-240 L160,-20', 'none', 'stroke="#9aa5b1" stroke-width="8"');
  for (let i = 1; i < 8; i++) { const xx = -160 + i * 40; c += stroke(`M${xx},-20 L${xx},${-240 - Math.sin(Math.PI * i / 8) * 60}`, '#9aa5b1', 5); }
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function photoSvg(x, y, s = 1, t = 0, rot = 6) {
  return g(rect(-120, -160, 240, 300, '#fbfaf3', 'stroke="#c9c2ad" stroke-width="5"') + rect(-100, -140, 200, 210, '#a6e0f5') + g(Char({ ...HERO, expr: 'happy', t, shadow: false }), 'translate(0,75) scale(.36)'), `translate(${x},${y}) scale(${s}) rotate(${rot})`);
}
function meetingTable(y, papers = true) {
  let s = rect(-200, y, W + 400, 70, '#6b3f22', 'stroke="#3e2414" stroke-width="6"') + rect(-200, y + 70, W + 400, H, '#4e2e1a');
  if (papers) [[150, -8], [420, 5], [700, -4], [930, 8]].forEach(([px, r]) => { s += g(rect(-70, -16, 140, 26, '#fbfaf3', 'stroke="#c9c2ad" stroke-width="3"'), `translate(${px},${y + 10}) rotate(${r})`); });
  return s;
}

// ---- backgrounds
BG.atoll = (t, o = {}) => {
  const px = o.px || 0, ash = o.ash || 0, gr = o.ground ?? ash;
  let s = '';
  if (o.dusk) s += sky([[0, '#4a3a7a'], [.55, '#e48a6a'], [1, '#f3c58a']]);
  else if (o.dawn) s += sky([[0, '#2c2f63'], [.55, '#c9787a'], [1, '#f2b98e']]);
  else if (ash) s += sky([[0, '#a3a7ab'], [.6, '#d9d9d3'], [1, '#eeede6']]);
  else s += sky([[0, '#3fa9e0'], [.6, '#9edcf3'], [1, '#e2f6fb']]);
  if (!ash && !o.dawn && !o.dusk) s += sun(820 + px * .1, 330, 140, '#ffd84a') + circ(820 + px * .1, 330, 200, '#fff6c0', 'opacity=".3"');
  if (o.dusk) s += sun(300 + px * .1, 860, 190, '#f36b3a', { stripes: true, stripeCol: '#f7b48a' });
  if (o.dawn && o.flash) { const f = o.flash; s += circ(90, 900, 700 * f + 60, '#ffe7a8', `opacity="${.3 * f}"`) + rays(90, 900, '#fff3c4', 16, .14 * f, t) + circ(90, 900, 260 * f + 20, '#fffbe8', `opacity="${.95 * f}"`); }
  if (!o.dawn) s += cloud(260 + px * .15, 420, .9, ash ? '#e6e5df' : '#ffffff') + cloud(900 + px * .15, 640, .7, ash ? '#e6e5df' : '#ffffff');
  const oc = o.dusk ? '#d77a6a' : o.dawn ? '#8a5a78' : ash ? '#8fb0b4' : '#1f9ec4', oc2 = o.dusk ? '#f2b08a' : o.dawn ? '#d99a8a' : ash ? '#c6d6d6' : '#6fd0e2';
  s += rect(-200, 880, W + 400, 260, oc);
  for (let i = 0; i < 5; i++) for (let j = -1; j < 7; j++) s += stroke(`M${j * 200 + (t * 18 + i * 90) % 200 - 100 + px * .3},${910 + i * 42} q30,-12 60,0`, oc2, 5, 'opacity=".7"');
  if (o.ship) s += navyShip(700 + px * .25, 1010, .55);
  if (o.rainbow) s += rainbowShip(560 + px * .25, 1060, .9, t);
  s += ground(1100, gr > .5 ? '#ecebe4' : '#f1dca5', gr > .5 ? '#f8f7f2' : '#f7e7bb');
  if (gr > 0 && gr <= .5) { const R = rng(21); for (let i = 0; i < 26; i++) s += ell(R() * W, 1120 + R() * 800, 40 + R() * 60, 12 + R() * 10, ASH, `opacity="${gr * 1.6}"`); }
  if (gr > .5) { const R = rng(22); for (let i = 0; i < 30; i++) s += ell(R() * W, 1120 + R() * 800, 30 + R() * 50, 8 + R() * 8, '#dedcd2', 'opacity=".6"'); }
  if (o.empty) { const R = rng(23); for (let i = 0; i < 40; i++) { const x = R() * W, y = 1130 + R() * 760; s += path(`M${x},${y} q-6,-40 -2,-${40 + R() * 40} q8,40 10,${40 + R() * 40}Z M${x + 12},${y} q8,-30 18,-${30 + R() * 30} q-4,30 -8,${30 + R() * 30}Z`, '#5f9a44'); } }
  if (o.hut !== false) s += mhut(830 + px * .5, 1190, .78, { ash: gr > .5, ruin: o.empty });
  if (o.empty) s += mhut(250 + px * .5, 1150, .55, { ruin: true });
  s += palm(70 + px * .6, 1270, 1.05, .28, t, ash) + palm(1030 + px * .6, 1210, .92, -.3, t, ash);
  if (o.farPalms !== false) s += palm(420 + px * .4, 1110, .32, .1, t, ash, .4) + palm(600 + px * .4, 1105, .28, -.15, t, ash, .4);
  return s;
};
BG.atoll_map = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#1f8fb3');
  const R = rng(9); for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * H; s += stroke(`M${x + Math.sin(t + i) * 8},${y} q20,-10 40,0`, '#5fc0dc', 5, 'opacity=".6"'); }
  s += ell(540, 1060, 470, 360, '#4fb8d6') + ell(540, 1060, 410, 300, '#f1dca5') + ell(540, 1060, 360, 252, '#8fe0e6') + ell(540, 1060, 260, 170, '#a8ecef', 'opacity=".7"');
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + .5; s += ell(540 + Math.cos(a) * 385, 1060 + Math.sin(a) * 276, 40, 30, '#8fe0e6'); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + .2; if (i % 4 === 1) continue; const x = 540 + Math.cos(a) * 385, y = 1060 + Math.sin(a) * 276; s += ell(x, y, 46, 24, '#4f9a4a', 'stroke="#2f6e33" stroke-width="5"') + circ(x - 14, y - 8, 10, '#6fbf5a') + circ(x + 12, y - 4, 9, '#6fbf5a'); }
  return s;
};
BG.hut_in = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#3a2618');
  s += rect(-200, 260, W + 400, 1060, '#7a5634');
  for (let y = 280; y < 1300; y += 46) for (let x = -200; x < W + 200; x += 46) s += stroke(`M${x},${y} l23,23 M${x + 23},${y} l-23,23`, (Math.floor(x / 46) + Math.floor(y / 46)) % 2 ? '#6a4a2c' : '#8a6440', 4, 'opacity=".55"');
  s += path('M-200,-200 L1280,-200 L1280,300 L540,120 L-200,300Z', '#5e4020') + stroke('M-200,300 L540,120 L1280,300', '#3e2a14', 12);
  for (let i = 0; i < 12; i++) s += stroke(`M${-200 + i * 130},${300 - i * 15} L${-180 + i * 130},-200`, '#4e3418', 6, 'opacity=".6"');
  s += rect(700, 480, 260, 300, '#1b2a52', 'stroke="#3e2a14" stroke-width="16"');
  const R = rng(3); for (let i = 0; i < 12; i++) s += circ(712 + R() * 236, 492 + R() * 276, 2 + R() * 3, '#fff', `opacity="${.4 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += circ(880, 560, 40, '#f7f1d0');
  s += ground(1300, '#b8935a') + stroke('M-200,1300 L1280,1300', '#7a5a2c', 10);
  for (let i = 0; i < 10; i++) s += stroke(`M-200,${1340 + i * 64} L1280,${1340 + i * 64}`, '#a07c46', 6, 'opacity=".6"');
  const f = 1 + .06 * Math.sin(t * 11);
  s += circ(170, 1180, 320 * f, '#ffb347', 'opacity=".13"') + g(rect(-30, -20, 60, 80, '#6b4a2a', 'rx="8"') + ell(0, -50, 34, 44, '#fff3c4', 'opacity=".85" stroke="#9a7a4a" stroke-width="5"') + ell(0, -46, 10 * f, 18 * f, '#ffb347'), 'translate(170,1260)');
  return s;
};
BG.clinic = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#d5ead9');
  s += rect(-200, 900, W + 400, 420, '#9cc7a8') + rect(-200, 890, W + 400, 22, '#6f9e7c');
  s += rect(620, 300, 360, 440, '#9edcf3', 'stroke="#f6f4ec" stroke-width="22"') + stroke('M800,300 L800,740 M620,520 L980,520', '#f6f4ec', 14) + g(palm(0, 0, .5, .2, t, 0, .5), 'translate(700,860)');
  s += rect(140, 320, 180, 230, '#fbfaf3', 'stroke="#9aa0a6" stroke-width="6"') + rect(205, 360, 50, 150, '#e8453a') + rect(155, 410, 150, 50, '#e8453a');
  for (let i = 0; i < 7; i++) s += stroke(`M60,${640 + i * 40} L${i % 2 ? 90 : 110},${640 + i * 40}`, '#4f7a5c', 5);
  s += ground(1320, '#e9e6dc') + stroke('M-200,1320 L1280,1320', '#b9b4a8', 10);
  for (let i = 0; i < 8; i++) s += stroke(`M${-200 + i * 220},1320 L${-500 + i * 300},1920`, '#cfcabd', 5);
  return s;
};
BG.bomb = (t, o = {}) => {
  let s = sky([[0, '#4a1a2a'], [.45, '#d9583a'], [1, '#f7c56a']]);
  s += mushroom(540, 1080, o.cs ?? 1.12, t);
  s += rect(-200, 1080, W + 400, H, '#8a3a32') + rect(-200, 1080, W + 400, 30, '#f7c56a', 'opacity=".6"');
  for (let i = 0; i < 9; i++) for (let j = -1; j < 7; j++) s += stroke(`M${j * 200 + (t * 25 + i * 70) % 200 - 100},${1130 + i * 80} q30,-12 60,0`, '#e98a5a', 6, 'opacity=".6"');
  s += path('M440,1090 L640,1090 L760,1920 L320,1920Z', '#ffd98a', 'opacity=".25"');
  return s;
};
BG.meeting = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#5a3a26');
  for (let x = -200; x < W + 200; x += 180) s += rect(x + 10, 120, 160, 1100, '#6b4630', 'stroke="#4a2e1c" stroke-width="6"');
  s += rect(-200, 1180, W + 400, 30, '#3e2414');
  s += rect(330, 300, 420, 300, '#f6efdc', 'stroke="#3e2414" stroke-width="14"') + stroke('M370,560 L450,520 L520,540 L600,440 L700,350', '#c9302c', 10) + stroke('M370,340 L370,570 L720,570', '#2a1a10', 5);
  s += stroke('M540,-200 L540,120', '#2a2a2a', 6) + path('M460,120 L620,120 L660,190 L420,190Z', '#2f6b4f', 'stroke="#1e4a34" stroke-width="5"') + path('M420,190 L660,190 L900,800 L180,800Z', '#fff2b0', 'opacity=".08"');
  s += ground(1210, '#3e2a1c');
  return s;
};
BG.desk = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#6b3f22');
  for (let i = 0; i < 14; i++) s += stroke(`M-200,${i * 150 + 40} Q540,${i * 150 + 20} 1280,${i * 150 + 60}`, '#5a3420', 6, 'opacity=".6"');
  s += circ(540, 860, 900, '#ffe9a8', 'opacity=".12"');
  s += g(rect(-330, -430, 660, 860, '#fbfaf3', 'stroke="#c9c2ad" stroke-width="5"') + [...Array(12)].map((_, i) => stroke(`M-260,${-330 + i * 56} L${i % 4 === 3 ? 60 : 260},${-330 + i * 56}`, '#9a948a', 7)).join(''), 'translate(620,1000) rotate(9)');
  s += g(rect(-360, -470, 720, 940, '#e3c27a', 'rx="12" stroke="#a8823a" stroke-width="8"') + rect(-360, -520, 260, 70, '#e3c27a', 'rx="12" stroke="#a8823a" stroke-width="8"')
    + `<text x="0" y="-250" font-family="Anton" font-size="64" fill="#5a4220" text-anchor="middle">ATOMIC ENERGY COMMISSION</text><text x="0" y="-170" font-family="Anton" font-size="56" fill="#5a4220" text-anchor="middle">MEETING NOTES · 1956</text>`
    + [...Array(5)].map((_, i) => stroke(`M-260,${-60 + i * 60} L${i === 4 ? 80 : 260},${-60 + i * 60}`, '#a8823a', 7)).join(''), 'translate(500,1060) rotate(-4)');
  return s;
};
function stampSvg(t, t0) {
  const k = clamp((t - t0) / .18); if (t < t0) return '';
  const sc = lerp(2.4, 1, Ease.out(k));
  return g(rect(-300, -90, 600, 180, 'none', 'rx="18" stroke="#d63a2f" stroke-width="16"') + `<text x="0" y="52" font-family="Anton" font-size="150" fill="#d63a2f" text-anchor="middle">TOP SECRET</text>`, `translate(520,1180) rotate(-12) scale(${sc})`, `opacity="${.92 * clamp(k * 3)}"`);
}

// ---- cast
const HERO = { outfit: 'dress', hair: 'long', hairColor: HAIR_B, skin: SKIN_M, robe: '#e0453a', belt: '#f2c94c', collar: '#e0453a', pattern: 'flowers', hat: 'flowercrown' };
const HERO_ADULT = { ...HERO, hair: 'updo', robe: '#2f8f83', collar: '#2f8f83', belt: '#f2c94c', hat: null, flowerEar: true };
const MOM = { outfit: 'dress', hair: 'updo', hairColor: HAIR_B, skin: SKIN_M2, robe: '#3f6fb5', belt: '#f2c94c', collar: '#3f6fb5', pattern: 'flowers', flowerEar: true };
const KID1 = { outfit: 'tunic', hair: 'short', hairColor: HAIR_B, skin: '#9a6a43', robe: '#f2c230', belt: '#3f6fb5', pattern: 'none' };
const KID2 = { outfit: 'dress', hair: 'bob', hairColor: HAIR_B, skin: '#b07a4e', robe: '#7e57c2', belt: '#f2c94c', collar: '#7e57c2', pattern: 'flowers' };
const KID3 = { outfit: 'tunic', hair: 'curly', hairColor: HAIR_B, skin: '#8f5f3a', robe: '#4aa3c9', belt: '#2b4a78', pattern: 'none' };
const SAILOR = { outfit: 'tunic', hair: 'short', hairColor: '#6b4a2a', robe: '#f2f2ee', belt: '#1f2a44', hat: 'dixie', pattern: 'none' };
const DOC = { outfit: 'suit', hair: 'short', hairColor: '#8a6a48', robe: '#f4f4f0', collar: '#cfe3f5', glasses: true };
const BOSS = { outfit: 'suit', hair: 'short', hairColor: '#4a3426', robe: '#3a3f52', glasses: true };
const BOSS2 = { outfit: 'suit', hair: 'short', hairColor: '#b9a27a', robe: '#4b4237' };

// =====================================================================
// STORY
// =====================================================================
window.STORY = {
  title: 'The Snow Eater',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: { hero: HERO, adult: HERO_ADULT, mom: MOM, kid1: KID1, kid2: KID2, kid3: KID3, sailor: SAILOR, sailor2: { ...SAILOR, hairColor: '#1f1a1c', skin: '#c99a6e' }, doc: DOC, doc2: { ...DOC, hairColor: '#3b2a1e', glasses: false }, boss: BOSS, boss2: BOSS2 },
  captions: { skip: ['The Snow Eater'], red: ['you have to live one', 'so cooked', 'eating it', 'never snows here', 'wrong side', 'giant boom', "doesn't melt", 'burns', 'stays in the brush', 'nobody tells you why', 'radioactive ash', 'biggest bomb', 'thousand times Hiroshima', 'they knew', "it's safe", 'stings', 'lumps', 'most poisoned place', 'very interesting', 'than mice', 'still mostly empty', 'Rongelap'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Snow Eater-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE SNOW EATER', halo: true, bg: '#6e1a1a', char: { ...HERO, pose: 'hold', props: ['ashball'], expr: 'happy' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Snow Eater-0.35', bg: 'titlecard', bgo: { sunCol: '#9fd4e8' }, trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['ashball'], expr: 'happy',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'scared' }] }],
      front: (t) => ashFall(t, -99, 30, 2),
      overlays: [{ type: 'title', lines: ['THE SNOW', 'EATER'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "It's snowing on a tropical island", bg: 'atoll', bgo: { ash: 1 }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.12, x1: -20 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, pose: 'chew', props: ['ashball'], expr: 'happy', ashHair: true,
        keys: [{ at: 'eating', chew: true }, { at: 'eating', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t) => ashFall(t, -99, 60, 4),
      sfx: [{ at: 'eating', name: 'squish', gain: -8 }],
    },
    { at: 'All the kids are playing', bg: 'atoll', bgo: { ash: 1 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'kid1', x: 220, y: 1800, s: 1.15, pose: 'armsUp', expr: 'happy', keys: [{ at: 'kids', fx: 'hop', dur: .4, amp: 60 }, { at: 'playing', fx: 'hop', dur: .4, amp: 60 }] },
        { id: 'kid3', x: 540, y: 1700, s: 1.0, pose: 'armsUp', expr: 'happy', keys: [{ at: 'are', fx: 'hop', dur: .4, amp: 50 }, { at: 'in it', fx: 'hop', dur: .4, amp: 50 }] },
        { id: 'kid2', x: 860, y: 1800, s: 1.15, pose: 'swing', props: ['ashball'], expr: 'happy', flip: true }],
      front: (t, lt) => { const q = (lt * .9) % 1; return circ(lerp(780, 300, q), 1250 - Math.sin(q * Math.PI) * 300, 30, ASH, `stroke="${ASH_D}" stroke-width="5"`) + ashFall(t, -99, 50, 5); },
      sfx: [{ at: 'playing', name: 'pop', gain: -8 }],
    },
    { at: 'But it never snows here', bg: 'atoll', bgo: { ash: 1 },
      cam: { s0: 1.25, s1: 1.38, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.5, expr: 'worried', lookY: -1, pose: 'stand', ashHair: true,
        keys: [{ at: 'never', expr: 'shocked' }, { at: 'never', fx: 'shake', dur: .3, amp: 8 }] }],
      front: (t) => ashFall(t, -99, 60, 6),
      sfx: [{ at: 'here$', name: 'boom', gain: -8 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'The Marshall Islands', bg: 'atoll_map', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08, oy: 1060 },
      front: (t, lt) => { const p = popScale(t, t - lt + .6, .3); return g(path('M0,0 L-34,-60 L34,-60Z', '#e8253a', 'stroke="#fff" stroke-width="8"') + `<text x="0" y="-80" font-family="Anton" font-size="90" fill="#FFF3D9" stroke="#2a1a10" stroke-width="12" paint-order="stroke" text-anchor="middle">YOU</text>`, `translate(${540 + Math.cos(.95) * 385},${1060 + Math.sin(.95) * 276 - 30}) scale(${p})`); },
      overlays: [{ type: 'location', title: '<span style="font-size:120px">MARSHALL ISLANDS</span>', sub: '1954', y: 170 }],
    },
    { at: "You're eight", bg: 'atoll',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, expr: 'happy', pose: 'hold', props: ['coconut'],
        keys: [{ at: 'coconuts', fx: 'hop', dur: .35, amp: 40 }, { at: 'ocean', fx: 'squash', dur: .3 }] }],
      overlays: [{ type: 'label', at: 'eight', text: 'AGE 8', size: 130, y: 170 }],
      sfx: [{ at: 'ocean', name: 'sparkle', gain: -8 }],
    },
    { at: 'One morning', bg: 'atoll', bgo: { dawn: true },
      cam: { s0: 1.0, s1: 1.06, x1: 30 },
      back: (t, lt, sh) => { const k = clamp((t - sh.R('rises')) / .9); return k > 0 ? BG.atoll(t, { dawn: true, flash: Ease.out(k) }) : ''; },
      actors: [
        { id: 'mom', x: 760, y: 1790, s: 1.4, expr: 'neutral', look: -1, keys: [{ at: 'west', expr: 'shocked' }] },
        { id: 'hero', x: 400, y: 1800, s: 1.25, expr: 'neutral', look: -1, keys: [{ at: 'rises', expr: 'shocked' }] }],
      sfx: [{ at: 'rises', name: 'riser', gain: -8 }],
    },
    { at: 'Wait', bg: 'atoll', bgo: { dawn: true, flash: 1 },
      cam: { s0: 1.35, s1: 1.45, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.5, expr: 'shocked', look: -1, keys: [{ at: 'wrong', look: 1, dur: .2 }, { at: 'wrong', expr: 'scared' }] }],
    },
    { at: 'Then a giant boom', bg: 'atoll', bgo: { dawn: true, flash: .7 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.04 },
      back: (t, lt, sh) => { const q = clamp((t - sh.R('boom')) / 1.2); return q > 0 && q < 1 ? ell(90, 900, 1400 * q, 260 * q, 'none', `stroke="#fff3c4" stroke-width="${30 * (1 - q)}" opacity="${1 - q}"`) : ''; },
      actors: [
        { id: 'hero', x: 380, y: 1800, s: 1.3, expr: 'scared', pose: 'cover', shiver: 2 },
        { id: 'mom', x: 740, y: 1790, s: 1.4, expr: 'scared', pose: 'cover', flip: true }],
      shakes: [{ at: 'boom', amp: 34, dur: .8 }],
      sfx: [{ at: 'boom', name: 'boom' }],
    },
    { at: 'Hours later', bg: 'atoll', bgo: { ash: 1, ground: 0 }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.35, expr: 'worried', lookY: -1, keys: [{ at: 'snow', expr: 'shocked' }] }],
      front: (t, lt, sh) => ashFall(t, sh.R('snow'), 55, 7),
      sfx: [{ at: 'snow', name: 'sparkle', gain: -6 }],
    },
    { at: "You've never seen snow", bg: 'atoll', bgo: { ash: 1, ground: .4 },
      cam: { s0: 1.3, s1: 1.4, oy: 980 },
      actors: [{ id: 'hero', x: 540, y: 1850, s: 1.5, expr: 'shocked', lookY: -1 }],
      front: (t) => ashFall(t, -99, 55, 8),
    },
    { at: 'So you run outside', bg: 'atoll', bgo: { ash: 1, ground: .5 },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'hero', x: 120, y: 1800, s: 1.3, expr: 'happy', pose: 'armsUp', keys: [{ at: 0, x: 560, dur: 1.1, ease: 'out' }, { at: .05, fx: 'hop', dur: .3, amp: 50 }, { at: .4, fx: 'hop', dur: .3, amp: 50 }, { at: .75, fx: 'hop', dur: .3, amp: 50 }] },
        { id: 'kid1', x: -100, y: 1720, s: 1.05, expr: 'happy', pose: 'armsUp', keys: [{ at: .1, x: 260, dur: 1.1, ease: 'out' }, { at: .2, fx: 'hop', dur: .3, amp: 50 }, { at: .6, fx: 'hop', dur: .3, amp: 50 }] },
        { id: 'kid2', x: 1200, y: 1740, s: 1.05, expr: 'happy', pose: 'armsUp', flip: true, keys: [{ at: .1, x: 850, dur: 1.1, ease: 'out' }, { at: .3, fx: 'hop', dur: .3, amp: 50 }, { at: .7, fx: 'hop', dur: .3, amp: 50 }] }],
      front: (t) => ashFall(t, -99, 55, 9),
      sfx: [{ at: 'run', name: 'whoosh_fast' }],
    },
    { at: 'You throw it', bg: 'atoll', bgo: { ash: 1 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 300, y: 1800, s: 1.3, expr: 'happy', pose: 'swing', props: ['ashball'], keys: [{ at: 'throw', props: [] }] },
        { id: 'kid1', x: 820, y: 1800, s: 1.2, expr: 'happy', flip: true, keys: [{ at: 'throw+0.4', fx: 'hop', dur: .35, amp: 40 }, { at: 'throw+0.4', expr: 'shocked' }] }],
      front: (t, lt, sh) => { const t0 = sh.R('throw'), q = clamp((t - t0) / .4); if (t < t0) return ashFall(t, -99, 45, 10); return (q < 1 ? circ(lerp(420, 800, q), 1110 - Math.sin(q * Math.PI) * 160, 30, ASH, `stroke="${ASH_D}" stroke-width="5"`) : PROPS.splat(800, 1340, .8, ASH)) + ashFall(t, -99, 45, 10); },
      sfx: [{ at: 'throw', name: 'whoosh' }, { at: 'throw+0.4', name: 'pop' }],
    },
    { at: 'You put it in your hair', bg: 'atoll', bgo: { ash: 1 },
      cam: { s0: 1.3, s1: 1.36, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.5, expr: 'happy', pose: 'armsUp', hands: [[-150, -470], [150, -470]], keys: [{ at: 'hair', ashHair: true }, { at: 'hair', fx: 'squash', dur: .3 }] }],
      front: (t) => ashFall(t, -99, 45, 11),
      sfx: [{ at: 'hair', name: 'sparkle', gain: -6 }],
    },
    { at: 'You taste it', bg: 'atoll', bgo: { ash: 1 },
      cam: { s0: 1.35, s1: 1.45, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.5, expr: 'happy', pose: 'chew', props: ['ashball'], ashHair: true, keys: [{ at: 'taste', chew: true }] }],
      front: (t) => ashFall(t, -99, 40, 12),
      sfx: [{ at: 'taste', name: 'squish', gain: -10 }],
    },
    { at: 'It tastes like nothing', bg: 'atoll', bgo: { ash: 1 },
      cam: { s0: 1.1, s1: 1.15, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.4, expr: 'neutral', look: 1, chew: true, ashHair: true, keys: [{ at: 'nothing$', chew: false }] }],
      front: (t) => ashFall(t, -99, 40, 13),
    },
    { at: "And it doesn't melt", bg: 'atoll', bgo: { ash: 1 }, capY: 1750,
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      front: (t) => bigHand(540, 1240, 1.25, { t }) + ashFall(t, -99, 35, 14),
      sfx: [{ at: 'melt', name: 'ding', gain: -6 }],
    },
    { at: 'That night', bg: 'hut_in', music: 'dark', trans: 'fade',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.45, expr: 'worried', pose: 'cover', shiver: 2.5, keys: [{ at: 'burns', expr: 'grimace' }, { at: 'burns', fx: 'shake', dur: .4, amp: 12 }] }],
      front: (t, lt, sh) => { if (t < sh.R('itches')) return ''; let s = ''; [[350, 1180], [730, 1260], [400, 1460]].forEach(([x, y], i) => { const w = Math.sin(t * 20 + i) * 6; s += stroke(`M${x},${y + w} l18,-14 l18,14 l18,-14 l18,14`, '#ffd21f', 7, 'opacity=".9"'); }); return s; },
      sfx: [{ at: 'burns', name: 'uhoh', gain: -6 }],
    },
    { at: 'Your mom brushes', bg: 'hut_in',
      cam: { s0: 1.1, s1: 1.16, oy: 1150 },
      actors: [
        { id: 'hero', x: 400, y: 1840, s: 1.35, expr: 'sad', z: 2, keys: [{ at: 'stays', expr: 'scared' }] },
        { id: 'mom', x: 760, y: 1790, s: 1.45, expr: 'worried', flip: true, z: 1, keys: [{ at: 'stays', expr: 'shocked' }] }],
      front: (t, lt, sh) => {
        const ts = sh.R('stays'), up = Ease.out(clamp((t - ts) / .4));
        const bx = lerp(420 + Math.sin(t * 7) * 30, 640, up), by = lerp(1150 + Math.cos(t * 7) * 30, 860, up);
        return g(brushSvg(up), `translate(${bx},${by}) rotate(${lerp(-30, -10, up)}) scale(1.5)`);
      },
      sfx: [{ at: 'brushes', name: 'whoosh', gain: -10 }, { at: 'stays', name: 'sad', gain: -4 }],
    },
    { at: 'Two days later', bg: 'atoll', bgo: { ash: 1, ship: true }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'sailor', x: 1250, y: 1780, s: 1.3, expr: 'neutral', flip: true, keys: [{ at: 'navy', x: 860, dur: .6, ease: 'out' }] },
        { id: 'mom', x: 230, y: 1790, s: 1.35, expr: 'worried', look: 1 },
        { id: 'hero', x: 460, y: 1820, s: 1.15, expr: 'worried', look: 1 }],
      overlays: [{ type: 'label', at: 'Two days', text: '2 DAYS LATER', size: 110, y: 170 }],
      sfx: [{ at: 'ship', name: 'gong', gain: -10 }],
    },
    { at: 'They scrub you', bg: 'atoll', bgo: { ash: 0, ground: 0, hut: false },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'hero', x: 450, y: 1760, s: 1.3, expr: 'grimace', keys: [{ at: 'Again', fx: 'shake', dur: .3, amp: 10 }, { at: 'and again', fx: 'shake', dur: .3, amp: 10 }] },
        { id: 'sailor2', x: 800, y: 1780, s: 1.35, expr: 'neutral', flip: true, pose: 'swing', props: ['scrub'], hands: [[-90, -125], [200, -330]] }],
      front: (t) => waterFront(t, 1560) + bubbles(t, 560, 1560, 12, 5),
      sfx: [{ at: 'scrub', name: 'squish', gain: -6 }, { at: 'Again', name: 'squish', gain: -6 }, { at: 'and again', name: 'squish', gain: -6 }],
    },
    { at: 'Men with clipboards', bg: 'clinic',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'doc', x: 210, y: 1820, s: 1.3, expr: 'neutral', pose: 'hold', props: ['clipboard'], look: 1 },
        { id: 'doc2', x: 870, y: 1820, s: 1.3, expr: 'neutral', pose: 'hold', props: ['clipboard'], look: -1, flip: true },
        { id: 'hero', x: 540, y: 1760, s: 1.15, expr: 'worried', look: -1, keys: [{ at: 'write', look: 1, dur: .2 }] }],
      sfx: [{ at: 'write', name: 'typing', gain: -8 }],
    },
    { at: 'But nobody tells you why', bg: 'clinic',
      cam: { s0: 1.3, s1: 1.4, oy: 1000 },
      actors: [
        { id: 'doc', x: 140, y: 1880, s: 1.4, expr: 'smug', pose: 'hold', props: ['clipboard'], z: 1 },
        { id: 'hero', x: 560, y: 1880, s: 1.5, expr: 'sad', look: -1, z: 2 }],
    },

    // ---------------- TWIST ----------------
    { at: "It wasn't snow", bg: 'atoll', bgo: { ash: 1 }, trans: 'flash', music: null, capY: 1750,
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      front: (t) => bigHand(540, 1260, 1.25, { t }),
      sfx: [{ at: 'snow', name: 'boom', gain: -6 }],
    },
    { at: 'It was radioactive ash', bg: 'atoll', bgo: { ash: 1 }, music: 'dark', capY: 1750,
      cam: { s0: 1.2, s1: 1.3, oy: 1150 },
      front: (t, lt, sh) => bigHand(540, 1300, 1.25, { t, glow: clamp((t - sh.R('radioactive')) / .3) }),
      overlays: [{ type: 'poster', at: 'radioactive', lines: [['RADIOACTIVE', 'y'], ['ASH', 'r']], sizes: [130, 190], y: 150 }],
      sfx: [{ at: 'radioactive', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'From the biggest bomb', bg: 'bomb', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08, oy: 900 },
      overlays: [{ type: 'label', at: 'biggest', text: 'CASTLE BRAVO', size: 110, y: 150 }],
      shakes: [{ at: 'bomb', amp: 20, dur: .5 }],
      sfx: [{ at: 'bomb', name: 'boom', gain: -3 }],
    },
    { at: 'A thousand times Hiroshima', bg: 'bomb', bgo: { cs: .8 },
      cam: { s0: 1.15, s1: 1.0, oy: 1000 },
      overlays: [{ type: 'poster', at: 'thousand', lines: [['1,000 X', 'w'], ['HIROSHIMA', 'r']], sizes: [150, 150], y: 150 }],
      sfx: [{ at: 'Hiroshima', name: 'boom', gain: -8 }],
    },
    { at: 'And they knew the wind', bg: 'meeting',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => mapBoard(540, 560, 1.15, t, clamp((t - sh.R('wind')) / 1.0)),
      actors: [
        { id: 'boss', x: 260, y: 1820, s: 1.35, expr: 'neutral', pose: 'point', look: 1, keys: [{ at: 'your way', expr: 'smug' }] },
        { id: 'boss2', x: 830, y: 1820, s: 1.35, expr: 'neutral', look: -1, flip: true, keys: [{ at: 'your way', fx: 'nod', dur: .6 }] }],
      sfx: [{ at: 'wind', name: 'whoosh', gain: -6 }, { at: 'your way', name: 'uhoh', gain: -6 }],
    },

    // ---------------- AFTER ----------------
    { at: 'Three years later', bg: 'atoll', trans: 'whip', music: 'mischief',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'boss', x: 640, y: 1800, s: 1.45, expr: 'happy', pose: 'wave', talk: true, keys: [{ at: 'Go home$', talk: false }] }],
      overlays: [
        { type: 'label', at: 'Three years', text: '3 YEARS LATER', size: 110, y: 160 },
        { type: 'bubble', at: "it's safe", text: "IT'S SAFE.<br>GO HOME!", x: 330, y: 960 }],
    },
    { at: 'You go home', bg: 'atoll',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'mom', x: 300, y: 1790, s: 1.35, expr: 'happy' },
        { id: 'hero', x: 640, y: 1810, s: 1.25, expr: 'happy', pose: 'hold', props: ['bundle'], keys: [{ at: 'home', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'home', name: 'sparkle', gain: -8 }],
    },
    { at: 'But the food stings', bg: 'atoll',
      cam: { s0: 1.3, s1: 1.38, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.5, expr: 'neutral', pose: 'chew', props: ['fish'], chew: true,
        keys: [{ at: 'stings', chew: false }, { at: 'stings', expr: 'disgust' }, { at: 'stings', fx: 'shake', dur: .4, amp: 12 }] }],
      sfx: [{ at: 'food', name: 'squish', gain: -10 }, { at: 'stings', name: 'slash', gain: -10 }],
    },
    { at: 'Then your friends get lumps', bg: 'clinic',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'kid1', x: 200, y: 1800, s: 1.1, expr: 'worried', keys: [{ at: 'lumps', patch: true }] },
        { id: 'kid2', x: 450, y: 1800, s: 1.1, expr: 'worried', keys: [{ at: 'One by', patch: true }] },
        { id: 'kid3', x: 700, y: 1800, s: 1.1, expr: 'worried', keys: [{ at: 'by one', patch: true }] },
        { id: 'doc', x: 950, y: 1820, s: 1.25, expr: 'neutral', pose: 'hold', props: ['clipboard'], flip: true }],
      sfx: [{ at: 'lumps', name: 'pop', gain: -8 }, { at: 'One by', name: 'pop', gain: -8 }, { at: 'by one', name: 'pop', gain: -8 }],
    },
    { at: 'Years later', bg: 'desk', music: 'dark', trans: 'whip',
      cam: { s0: 1.0, s1: 1.1, oy: 1100 },
      front: (t, lt, sh) => stampSvg(t, sh.R('secret')),
      sfx: [{ at: 'secret', name: 'thud' }],
    },
    { at: 'A scientist said', bg: 'meeting',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'boss2', x: 190, y: 1640, s: 1.1, expr: 'neutral', z: 1 },
        { id: 'doc', x: 890, y: 1640, s: 1.1, expr: 'neutral', z: 1 },
        { id: 'boss', x: 540, y: 1680, s: 1.3, expr: 'neutral', talk: true, z: 2, keys: [{ at: 'world$', talk: false }] }],
      front: () => meetingTable(1500),
      overlays: [{ type: 'bubble', at: 'most poisoned', text: 'MOST POISONED<br>PLACE IN<br>THE WORLD', x: 540, y: 560 }],
    },
    { at: 'It will be very interesting', bg: 'meeting',
      cam: { s0: 1.25, s1: 1.33, oy: 1000 },
      actors: [{ id: 'boss', x: 540, y: 1680, s: 1.3, expr: 'smug', talk: true, keys: [{ at: 'back$', talk: false }, { at: 'interesting', fx: 'nod', dur: .6 }] }],
      front: () => meetingTable(1500),
      overlays: [{ type: 'bubble', at: 'very interesting', text: 'VERY<br>INTERESTING', x: 540, y: 690 }],
      sfx: [{ at: 'interesting', name: 'ding', gain: -8 }],
    },
    { at: 'Because these people', bg: 'meeting',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'boss2', x: 540, y: 1560, s: 1.1, expr: 'smug', pose: 'point', z: 0 }],
      front: (t) => meetingTable(1500, false) + cageSvg(270, 1560, 1.1, t) + photoSvg(810, 1480, 1.1, t),
      sfx: [{ at: 'mice', name: 'boom', gain: -6 }],
    },
    { at: 'So you call for help', bg: 'atoll', bgo: { dusk: true }, trans: 'whip',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'adult', x: 540, y: 1800, s: 1.45, expr: 'worried', pose: 'wave', keys: [{ at: 'help', expr: 'angry' }] }],
      overlays: [{ type: 'label', at: 'So you', text: '1985', size: 130, y: 160 }],
    },
    { at: 'And Greenpeace sails you away', bg: 'atoll', bgo: { rainbow: true, hut: false },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'adult', x: 300, y: 1800, s: 1.3, expr: 'sad', pose: 'hold', props: ['bundle'], keys: [{ at: 'away', x: 360, dur: .8 }] },
        { id: 'mom', x: 760, y: 1780, s: 1.3, expr: 'sad', hair: 'updo', hairColor: '#e8e4dc', keys: [{ at: 'away', x: 820, dur: .8 }] }],
      sfx: [{ at: 'Greenpeace', name: 'whoosh_big', gain: -8 }],
    },
    { at: 'And your island is still', bg: 'atoll', bgo: { dusk: true, empty: true, hut: true },
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      sfx: [{ at: 'empty', name: 'sad', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'atoll', bgo: { ash: 1 }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.15, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: .75, expr: 'happy', pose: 'hold', props: ['ashball'], ashHair: true }],
      front: (t) => ashFall(t, -99, 55, 15),
    },
    { at: 'Just look up', bg: 'atoll', bgo: { ash: 1 },
      cam: { s0: 1.25, s1: 1.38, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.45, expr: 'happy', pose: 'chew', props: ['ashball'], ashHair: true,
        keys: [{ at: 'Rongelap$+0.35', expr: 'scared' }] }],
      front: (t) => ashFall(t, -99, 50, 16),
      overlays: [{ type: 'search', at: 'Just look', text: 'RONGELAP', typeDur: .9, y: 140, sfx: false }],
      sfx: [{ at: 'Just look', name: 'pop', gain: -4 }, { at: 'Just look+0.25', name: 'typing', gain: -8 }, { at: 'Rongelap$+0.35', name: 'boom', gain: -10 }],
    },
  ],
};
