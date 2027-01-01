// THE SIN EATER (sin_eater) — storyboard.
// Sin eaters of the Welsh Marches (Wales / Shropshire / Herefordshire, 17th-19th c.): an outcast was paid a few
// pennies to eat bread and drink beer passed over a corpse, taking the dead person's sins. Shunned by everyone.
// Richard Munslow of Ratlinghope, Shropshire (d. 1906) was a farmer, not a pauper, and is called the last sin eater.
// He took it up after losing three children in one week. His grave in St Margaret's churchyard was restored and
// rededicated in 2010.
// All episode-only art lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART (rural 1800s Shropshire / Welsh border)
// =====================================================================
const SE = {
  stone: '#aea597', stoneD: '#6e675d', stoneL: '#cbc3b5',
  thatch: '#c9a25a', thatchD: '#8a6a32', slate: '#58606c',
  grass: '#79a050', grassD: '#547a36', hill: '#8a7a6a', hill2: '#6e7a55',
  wood: '#8a5a2e', woodD: '#4e3018', woodL: '#b07a44',
  bread: '#d79a48', breadD: '#8a5520', breadL: '#f0c27a',
  sin: '#3b2a4a', sinD: '#1a1024',
};
const SETXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
let _seId = 0;

// ---------- hats: hood, wide felt hat, bonnet ----------
const _seHat = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'hood': { // ragged outcast hood, frames the face
      const c = o.hatCol || '#4a4038', d = shade(c, -.35);
      return path(`M${-r * 1.18},${r * .9} Q${-r * 1.35},${-r * 1.0} 0,${-r * 1.32} Q${r * 1.35},${-r * 1.0} ${r * 1.18},${r * .9} L${r * .98},${r * .7} Q${r * 1.05},${-r * .55} 0,${-r * .72} Q${-r * 1.05},${-r * .55} ${-r * .98},${r * .7}Z`, c, `stroke="${d}" stroke-width="6"`)
        + stroke(`M${-r * .5},${-r * 1.18} L${-r * .35},${-r * .95} M${r * .45},${-r * 1.2} L${r * .3},${-r * .98}`, d, 4, 'opacity=".6"')
        + path(`M${r * .9},${-r * .2} l${r * .3},${r * .06} l${-r * .12},${r * .2}Z`, shade(c, .15), `stroke="${d}" stroke-width="3"`);
    }
    case 'felt': { // wide-brim round felt hat
      const c = o.hatCol || '#3a2e26', d = shade(c, -.35);
      return ell(0, -r * .55, r * 1.55, r * .28, c, `stroke="${d}" stroke-width="6"`)
        + path(`M${-r * .82},${-r * .6} Q${-r * .88},${-r * 1.45} 0,${-r * 1.48} Q${r * .88},${-r * 1.45} ${r * .82},${-r * .6}Z`, c, `stroke="${d}" stroke-width="6"`)
        + rect(-r * .84, -r * .8, r * 1.68, r * .16, o.band || shade(c, -.2));
    }
    case 'bonnet': { // poke bonnet
      const c = o.hatCol || '#2a2428', d = shade(c, -.35);
      return path(`M${-r * 1.2},${r * .35} Q${-r * 1.4},${-r * 1.35} 0,${-r * 1.42} Q${r * 1.4},${-r * 1.35} ${r * 1.2},${r * .35} Q${r * 1.05},${-r * .4} 0,${-r * .62} Q${-r * 1.05},${-r * .4} ${-r * 1.2},${r * .35}Z`, c, `stroke="${d}" stroke-width="6"`)
        + stroke(`M${-r * .9},${r * .4} Q${-r * .4},${r * 1.2} 0,${r * 1.05} M${r * .9},${r * .4} Q${r * .4},${r * 1.2} 0,${r * 1.05}`, o.ribbon || '#f1ece1', 7);
    }
    default: return _seHat(o, r);
  }
};

// ---------- outfits: smock frock, tattered coat, black mourning dress, parson ----------
OUTFITS.smock = { robe: '#e8dec6', belt: '#e8dec6' };
OUTFITS.tatters = { robe: '#5a5048', belt: '#3a3028' };
OUTFITS.mourning = { robe: '#2a2630', belt: '#2a2630' };
OUTFITS.parson = { robe: '#22222a', belt: '#22222a' };
OUTFITS.waistcoat = { robe: '#f1ece1', belt: '#f1ece1' };
const _seBody = body;
body = o => {
  const out = o.outfit;
  if (!['smock', 'tatters', 'mourning', 'parson', 'waistcoat'].includes(out)) return _seBody(o);
  const def = OUTFITS[out], robe = o.robe || def.robe, top = -300, bot = -14;
  const sw = 72 * (1 - (o.thin || 0) * .22), hw = 98 * (1 - (o.thin || 0) * .22);
  let s = _seBody({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt, sleeve: o.sleeve || robe });
  const D = shade(robe, -.3);
  if (out === 'smock') {
    s += path(`M-44,${top + 2} L44,${top + 2} L40,${top + 40} L-40,${top + 40}Z`, shade(robe, -.06), `stroke="${D}" stroke-width="4"`);
    for (let i = -4; i <= 4; i++) s += stroke(`M${i * 10},${top + 50} L${i * 10},${top + 120}`, D, 3, 'opacity=".55"');
    s += stroke(`M-46,${top + 85} L46,${top + 85}`, D, 3, 'opacity=".4"');
    s += rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, robe);  // hide belt
    s += stroke(`M${-sw - 4},${top + 165} L${sw + 4},${top + 165}`, D, 3, 'opacity=".35"');
  }
  if (out === 'waistcoat') {
    s += rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, robe);
    s += path(`M${-sw},${top + 10} L-14,${top + 30} L-10,${top + 210} L${-sw - 8},${top + 210}Z M${sw},${top + 10} L14,${top + 30} L10,${top + 210} L${sw + 8},${top + 210}Z`, o.vest || '#6b3a2a', `stroke="${shade(o.vest || '#6b3a2a', -.3)}" stroke-width="4"`);
    for (let i = 0; i < 4; i++) s += circ(-20, top + 60 + i * 40, 5, '#d9c08a');
    s += path(`M${-hw},${bot - 60} L${hw},${bot - 60} L${hw + 4},${bot} L${-hw - 4},${bot}Z`, o.trousers || '#4a4a52');
  }
  if (out === 'tatters') {
    const R = rng(hash(robe + 't'));
    for (let i = 0; i < 3; i++) { const x = (R() - .5) * 110, y = top + 60 + R() * 200; s += rect(x - 18, y - 16, 36, 32, shade(robe, i % 2 ? .18 : -.15), `stroke="${D}" stroke-width="3" transform="rotate(${(R() - .5) * 30},${x},${y})"`) + stroke(`M${x - 14},${y - 12} l6,4 M${x + 8},${y + 10} l6,4`, D, 2); }
    let d = `M${-hw - 2},${bot - 30}`; for (let i = 0; i <= 8; i++) d += ` L${-hw + i * hw / 4},${bot + (i % 2 ? 18 : -6)}`;
    s += stroke(d, robe, 10) + stroke(`M-30,${top + 10} L-20,${top + 90} M25,${top + 20} L15,${top + 80}`, D, 3, 'opacity=".5"');
  }
  if (out === 'mourning') {
    s += path(`M${-sw - 8},${top + 6} Q0,${top + 40} ${sw + 8},${top + 6} L10,${top + 150} L-10,${top + 150}Z`, o.shawl || '#3e3844', `stroke="${shade(o.shawl || '#3e3844', -.3)}" stroke-width="4"`);
    s += stroke(`M-26,${top + 4} Q0,${top + 20} 26,${top + 4}`, '#f1ece1', 6);
    s += rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, robe);
  }
  if (out === 'parson') {
    s += rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, robe);
    s += rect(-14, top + 4, 12, 46, '#f7f4ec') + rect(2, top + 4, 12, 46, '#f7f4ec');
    for (let i = 0; i < 6; i++) s += circ(0, top + 70 + i * 36, 5, '#4a4a55');
  }
  return s;
};

// ---------- bread, beer, pennies, sins ----------
function loafSvg(s = 1, bite = 0, dark = 0) { // round cottage loaf, origin = centre. bite 0..1 eats from the right. dark 0..1 = full of sins
  const id = 'lb' + (_seId++);
  const col = dark ? mixHex(SE.bread, '#4a3350', dark) : SE.bread, colL = dark ? mixHex(SE.breadL, '#6a4a78', dark) : SE.breadL;
  let m = '';
  const nb = Math.round(bite * 5);
  for (let i = 0; i < nb; i++) m += circ(70 - i * 30, -10 + (i % 2) * 22, 38, '#000');
  let b = ell(0, 8, 80, 44, col, `stroke="${SE.breadD}" stroke-width="6"`) + ell(0, -24, 50, 30, col, `stroke="${SE.breadD}" stroke-width="6"`)
    + ell(-14, -32, 22, 10, colL, 'opacity=".7"') + ell(-30, 2, 30, 10, colL, 'opacity=".6"')
    + stroke('M-40,-4 Q-30,14 -20,18 M0,-4 Q8,14 16,18 M36,-4 Q44,10 52,14', SE.breadD, 4, 'opacity=".7"');
  if (dark > .2) b += circ(-20, 6, 6, '#fff', `opacity="${dark}"`) + circ(14, 6, 6, '#fff', `opacity="${dark}"`) + circ(-20, 7, 3, SE.sinD) + circ(14, 7, 3, SE.sinD) + stroke('M-28,-6 L-12,0 M22,-6 L6,0', SE.sinD, 4, `opacity="${dark}"`);
  const body = nb ? `<mask id="${id}"><rect x="-200" y="-200" width="400" height="400" fill="#fff"/>${m.replace(/#000/g, '#000')}</mask>` + g(b, '', `mask="url(#${id})"`) : b;
  return g(body, `scale(${s})`);
}
function mixHex(a, b, k) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); }
function mugSvg(s = 1) { // wooden ale mug with foam
  return g(rect(-40, -60, 80, 100, SE.woodL, `rx="8" stroke="${SE.woodD}" stroke-width="6"`) + stroke('M-40,-30 L40,-30 M-40,14 L40,14', SE.woodD, 6)
    + stroke('M40,-40 Q78,-36 76,-10 Q74,14 40,12', SE.woodD, 10) + path('M-46,-60 Q-40,-92 -10,-84 Q6,-100 26,-86 Q50,-92 46,-60Z', '#fbf3dc', 'stroke="#d8c8a0" stroke-width="4"'), `scale(${s})`);
}
function pennySvg(s = 1) { return g(circ(0, 0, 30, '#c0733a', 'stroke="#7a3f1a" stroke-width="5"') + circ(0, 0, 20, 'none', 'stroke="#e0965a" stroke-width="3"') + ell(-8, -8, 7, 4, '#f2b27a'), `scale(${s})`); }
function sinBlob(x, y, s = 1, t = 0, seed = 0) { // grumpy little sin: purple-black puff with angry eyes
  const w = Math.sin(t * 7 + seed) * 4;
  return g(path(`M-38,10 Q-52,-14 -30,-26 Q-26,-48 -2,-44 Q14,-60 32,-40 Q54,-34 44,-8 Q56,14 30,22 Q0,34 -26,24 Q-46,24 -38,10Z`, SE.sin, `stroke="${SE.sinD}" stroke-width="5"`)
    + circ(-12, -8, 8, '#fff') + circ(14, -8, 8, '#fff') + circ(-10, -6, 4, SE.sinD) + circ(12, -6, 4, SE.sinD)
    + stroke('M-22,-22 L-4,-14 M24,-22 L6,-14', SE.sinD, 5) + stroke(`M-10,10 Q2,${4 + w * .5} 12,10`, '#fff', 3, 'opacity=".7"'), `translate(${x},${y + w}) scale(${s}) rotate(${Math.sin(t * 3 + seed) * 10})`);
}
function sinOrbit(cx, cy, t, n = 5, rx = 260, ry = 90, s = .9, seed = 1) { let o = ''; for (let i = 0; i < n; i++) { const a = t * 1.6 + i * 6.283 / n; o += sinBlob(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, s * (.85 + .15 * Math.sin(a)), t, i + seed); } return o; }
function sinStream(x0, y0, x1, y1, t, t0, n = 6, dur = 1.2) { // sins fly from (x0,y0) into (x1,y1), one after another
  let o = ''; if (t < t0) return '';
  for (let i = 0; i < n; i++) { const q = clamp((t - t0 - i * .16) / dur); if (q <= 0 || q >= 1) continue; const e = Ease.inOut(q); o += sinBlob(lerp(x0, x1, e) + Math.sin(q * 6 + i) * 40, lerp(y0, y1, e) - Math.sin(q * Math.PI) * 160, .8 * (1 - q * .6), t, i); }
  return o;
}

// held props
const _seProps = propsSvg;
propsSvg = (o, front) => {
  let s = _seProps(o, front);
  if (!front) return s;
  const P = o.props || [], [h0, h1] = handPositions(o);
  if (P.includes('loaf')) s += g(loafSvg(o.pose === 'chew' ? .6 : .75, o.bite || 0, o.darkBread || 0), `translate(${(h0[0] + h1[0]) / 2},${Math.min(h0[1], h1[1]) + (o.pose === 'chew' ? 75 : -10)})`);
  if (P.includes('mug')) s += g(mugSvg(.8), `translate(${h1[0] + 10},${h1[1] - 10})`);
  if (P.includes('penny')) s += g(pennySvg(1), `translate(${h1[0]},${h1[1] - 30})`);
  return s;
};

// ---------- scenery pieces ----------
function seStones(x0, y0, w, h, col, seed = 3, n = 20) { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += ell(x0 + R() * w, y0 + R() * h, 14 + R() * 14, 8 + R() * 6, shade(col, -.08 - R() * .1), `stroke="${SE.stoneD}" stroke-width="2" opacity=".75"`); return s; }
function cottage(x, y, s = 1, o = {}) { // stone cottage with thatch; origin = ground centre
  const wall = o.wall || SE.stone, glass = o.night ? '#ffd56b' : '#8fb4c8';
  let h = rect(92, -420, 50, 150, wall, `stroke="${SE.stoneD}" stroke-width="5"`) + rect(86, -432, 62, 16, SE.stoneD);
  if (o.smoke) h += PROPS.smoke2(117, -440, .5, o.t || 0, 3);
  h += rect(-180, -210, 360, 210, wall, `stroke="${SE.stoneD}" stroke-width="6"`) + seStones(-170, -200, 340, 190, wall, o.seed || 3, 22);
  h += path('M-222,-196 Q-206,-262 -120,-336 Q0,-392 120,-336 Q206,-262 222,-196 Q0,-176 -222,-196Z', o.roof || SE.thatch, `stroke="${SE.thatchD}" stroke-width="6"`);
  for (let i = -4; i <= 4; i++) h += stroke(`M${i * 42},${-200 + Math.abs(i) * 2} Q${i * 36},${-280} ${i * 26},${-350 + Math.abs(i) * 6}`, SE.thatchD, 3, 'opacity=".5"');
  h += rect(-36, -136, 72, 136, o.door || '#5e3a1e', `stroke="${SE.woodD}" stroke-width="5"`) + stroke('M-36,-96 L36,-96 M-36,-46 L36,-46', SE.woodD, 4, 'opacity=".5"') + circ(22, -66, 6, '#d9c08a');
  for (const wx of [-122, 122]) h += rect(wx - 34, -160, 68, 58, glass, `stroke="${SE.woodD}" stroke-width="6"`) + stroke(`M${wx},-160 L${wx},-102 M${wx - 34},-131 L${wx + 34},-131`, SE.woodD, 4) + rect(wx - 40, -104, 80, 10, SE.stoneL);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
PROPS.smoke2 = (x, y, s = 1, t = 0, seed = 1) => { const R = rng(seed); let o = ''; for (let i = 0; i < 5; i++) { const q = ((t * .25 + R()) % 1); o += circ((R() - .5) * 60 + q * 90, -q * 300, 30 + q * 50, '#e8e4dc', `opacity="${.6 * (1 - q)}"`); } return g(o, `translate(${x},${y}) scale(${s})`); };
function church(x, y, s = 1, o = {}) { // tiny stone church with a west bellcote (St Margaret's, Ratlinghope)
  const wall = SE.stone, d = SE.stoneD, roof = SE.slate, glass = o.night ? '#ffcf66' : '#6f8aa0';
  let h = rect(-300, -260, 600, 260, wall, `stroke="${d}" stroke-width="6"`) + seStones(-290, -250, 580, 240, wall, 9, 34);
  h += path('M-330,-250 L-260,-420 L330,-420 L330,-250Z', roof, `stroke="${shade(roof, -.3)}" stroke-width="6"`);
  for (let i = 0; i < 6; i++) h += stroke(`M${-300 + i * 110},-260 L${-240 + i * 110},-412`, shade(roof, -.2), 3, 'opacity=".5"');
  h += path('M-330,-250 L-260,-420 L-190,-250Z', wall, `stroke="${d}" stroke-width="6"`); // gable end
  h += rect(-290, -500, 60, 90, wall, `stroke="${d}" stroke-width="5"`) + path('M-300,-500 L-260,-550 L-220,-500Z', roof) + path('M-276,-482 Q-260,-500 -244,-482 L-244,-440 L-276,-440Z', '#2a2428') + ell(-260, -452, 10, 12, '#c9a030');
  h += stroke('M-260,-550 L-260,-590 M-274,-574 L-246,-574', d, 7);
  h += path('M-290,-250 L-290,-120 Q-260,-170 -230,-120 L-230,-250Z', wall) + path('M-286,0 L-286,-110 Q-260,-150 -234,-110 L-234,0Z', '#4e3018', `stroke="${SE.woodD}" stroke-width="5"`);
  for (const wx of [-60, 90, 230]) h += path(`M${wx - 26},-80 L${wx - 26},-180 Q${wx},-220 ${wx + 26},-180 L${wx + 26},-80Z`, glass, `stroke="${d}" stroke-width="6"`) + stroke(`M${wx},-80 L${wx},-200`, d, 3);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function yew(x, y, s = 1) {
  return g(rect(-26, -160, 52, 160, '#5a3a24', `stroke="#3a2416" stroke-width="5"`) + path('M-180,-120 Q-220,-260 -120,-330 Q-130,-460 0,-480 Q130,-460 120,-330 Q220,-260 180,-120 Q0,-80 -180,-120Z', '#2f4a32', 'stroke="#1e3020" stroke-width="6"')
    + path('M-120,-200 Q-80,-250 -40,-210 M20,-330 Q60,-380 100,-330 M-40,-400 Q0,-440 40,-400', 'none', 'stroke="#46664a" stroke-width="8" stroke-linecap="round"'), `translate(${x},${y}) scale(${s})`);
}
function headstone(x, y, s = 1, o = {}) { // origin = ground centre
  const c = o.col || '#9a968e', d = shade(c, -.35);
  let h = path('M-70,0 L-70,-150 Q-70,-200 0,-204 Q70,-200 70,-150 L70,0Z', c, `stroke="${d}" stroke-width="6"`) + path('M-50,-150 Q-46,-180 -10,-186', 'none', 'stroke="#fff" stroke-width="7" opacity=".25" stroke-linecap="round"');
  if (o.cross) h += stroke('M0,-170 L0,-100 M-24,-146 L24,-146', d, 8); else h += stroke('M-40,-140 L40,-140 M-34,-110 L34,-110 M-40,-80 L40,-80', d, 5, 'opacity=".6"');
  if (o.moss) h += ell(-30, -20, 40, 16, '#5d7a3a', 'opacity=".8"') + ell(40, -160, 24, 12, '#5d7a3a', 'opacity=".8"');
  return g(h, `translate(${x},${y}) rotate(${o.tilt || 0}) scale(${s})`);
}
PROPS.munslowGrave = (x, y, s = 1, o = {}) => { // o.ruin 0..1 (cracked, tilted, ivy), o.shine 0..1 (restored)
  const ruin = o.ruin || 0, c = ruin ? mixHex('#c8c2b6', '#8a857a', ruin) : '#d8d2c6', d = shade(c, -.38);
  let h = rect(-220, -40, 440, 40, shade(c, -.1), `stroke="${d}" stroke-width="6"`); // kerb
  let st = rect(-130, -330, 260, 300, c, `stroke="${d}" stroke-width="7"`) + path('M-150,-330 L0,-390 L150,-330Z', c, `stroke="${d}" stroke-width="7"`);
  st += SETXT(0, -250, 44, d, 'RICHARD', `opacity="${1 - ruin * .6}"`) + SETXT(0, -198, 44, d, 'MUNSLOW', `opacity="${1 - ruin * .6}"`) + SETXT(0, -120, 50, d, '1906', `opacity="${1 - ruin * .6}"`);
  if (ruin > .2) st += stroke('M40,-330 L10,-260 L40,-200 L0,-120 L20,-40', '#4a463e', 6, `opacity="${ruin}"`);
  if (ruin > .35) { const R = rng(21); for (let i = 0; i < Math.round(ruin * 14); i++) st += ell(-130 + R() * 260, -330 + R() * 300, 22, 12, '#4f7a2e', `stroke="#2f5a1e" stroke-width="3" transform="rotate(${R() * 180})"`); }
  h += g(st, `rotate(${ruin * -9},0,-40)`);
  if (o.shine) h += g(rays(0, -220, '#fff6c8', 12, .22 * o.shine, o.t || 0, 500), '');
  return g(h, `translate(${x},${y}) scale(${s})`);
};
PROPS.coffinTable = (x, y, s = 1, o = {}) => { // table + open coffin (side view) with the dead laid in it; origin = floor centre
  const t = o.t || 0;
  let h = '';
  for (const lx of [-330, 300]) h += rect(lx, -250, 34, 250, SE.woodD);
  h += rect(-380, -270, 760, 34, SE.wood, `rx="6" stroke="${SE.woodD}" stroke-width="6"`);
  const cy = -270;
  h += path(`M-320,${cy} L-320,${cy - 120} L310,${cy - 104} L310,${cy}Z`, '#3a2418'); // inside back wall
  // the dead: head on a pillow at the left, shroud over the body
  h += ell(-250, cy - 130, 70, 30, '#f4efe2', 'stroke="#cfc6b2" stroke-width="4"');
  h += g(head({ hair: 'short', hairColor: '#8a8a8a', beard: 'full', expr: 'sleep', skin: '#cdb596', noBlush: true, ...(o.corpse || {}) }), `translate(-230,${cy - 150}) rotate(-90) scale(.62)`);
  h += path(`M-180,${cy - 110} Q-150,${cy - 190} -40,${cy - 184} Q120,${cy - 176} 200,${cy - 160} Q280,${cy - 150} 290,${cy - 110}Z`, '#f1ece1', 'stroke="#c9c0ac" stroke-width="5"');
  h += stroke(`M-90,${cy - 170} Q-60,${cy - 130} -70,${cy - 112} M60,${cy - 166} Q90,${cy - 130} 80,${cy - 112}`, '#c9c0ac', 4);
  if (o.bread) h += g(loafSvg(.85 * Ease.back(clamp(o.bread)), o.bite || 0, o.dark || 0), `translate(-50,${cy - 218})`);
  if (o.beer) h += g(mugSvg(.8 * Ease.back(clamp(o.beer))), `translate(100,${cy - 190})`);
  // front panel
  h += path(`M-340,${cy} L-346,${cy - 120} L330,${cy - 104} L326,${cy}Z`, '#6b4226', `stroke="${SE.woodD}" stroke-width="7"`);
  h += stroke(`M-300,${cy - 60} L290,${cy - 52}`, SE.woodD, 4, 'opacity=".5"') + [-260, 260].map(hx => rect(hx - 22, cy - 80, 44, 22, '#c9a35a', 'rx="6"')).join('');
  return g(h, `translate(${x},${y}) scale(${s})`);
};
PROPS.smallCoffins = (x, y, s = 1, o = {}) => { // three little coffins on a bench, with bread on each
  let h = rect(-420, -150, 840, 30, SE.wood, `stroke="${SE.woodD}" stroke-width="6"`) + rect(-380, -120, 30, 120, SE.woodD) + rect(350, -120, 30, 120, SE.woodD);
  for (const cx of [-270, 0, 270]) {
    h += path(`M${cx - 110},-150 L${cx - 120},-230 L${cx + 110},-224 L${cx + 104},-150Z`, '#7a4a2a', `stroke="${SE.woodD}" stroke-width="6"`) + stroke(`M${cx - 100},-190 L${cx + 100},-186`, SE.woodD, 3, 'opacity=".5"');
    h += path(`M${cx - 20},-240 L${cx + 20},-240 L${cx + 20},-232 L${cx - 20},-232Z`, '#f1ece1');
    if (o.bread) h += g(loafSvg(.5, (o.bite && cx === 0) ? o.bite : 0), `translate(${cx},-262)`);
  }
  return g(h, `translate(${x},${y}) scale(${s})`);
};
PROPS.hovel = (x, y, s = 1, o = {}) => { // lone tumbledown hut
  let h = rect(-170, -190, 330, 190, '#8e857a', `stroke="${SE.stoneD}" stroke-width="6" transform="skewX(-3)"`) + seStones(-160, -180, 300, 170, '#8e857a', 17, 14);
  h += path('M-210,-180 Q-190,-220 -100,-300 L60,-312 Q150,-250 200,-170 Q0,-158 -210,-180Z', '#8a7448', `stroke="#5a4828" stroke-width="6"`);
  h += path('M-60,-290 L-20,-250 L-70,-232Z', '#6a5a38') + path('M60,-270 L110,-210 L40,-220Z', '#a08850');
  h += rect(-30, -120, 64, 120, '#3a2818', `stroke="${SE.woodD}" stroke-width="5" transform="rotate(4)"`);
  h += rect(70, -140, 52, 44, o.night ? '#f2b84a' : '#2a2428', `stroke="${SE.woodD}" stroke-width="5"`);
  if (o.smoke) h += PROPS.smoke2(120, -300, .45, o.t || 0, 7);
  return g(h, `translate(${x},${y}) scale(${s})`);
};
PROPS.pig = (x, y, s = 1, t = 0, flip = false) => {
  const b = Math.sin(t * 5) * 3;
  let p = ell(0, -90 + b, 140, 85, '#f0a8a8', 'stroke="#b86a6a" stroke-width="6"') + [-90, -40, 40, 90].map(lx => rect(lx - 14, -30, 28, 30, '#e89090', 'stroke="#b86a6a" stroke-width="5"')).join('');
  p += circ(120, -120 + b, 62, '#f0a8a8', 'stroke="#b86a6a" stroke-width="6"') + ell(168, -110 + b, 26, 22, '#e88c8c', 'stroke="#b86a6a" stroke-width="5"') + circ(160, -112 + b, 4, '#7a3a3a') + circ(176, -112 + b, 4, '#7a3a3a');
  p += circ(124, -140 + b, 8, '#2a1d17') + path(`M90,${-170 + b} L80,${-210 + b} L120,${-180 + b}Z`, '#e89090', 'stroke="#b86a6a" stroke-width="5"');
  p += stroke(`M-140,${-100 + b} q-30,-10 -20,-30 q10,-14 20,4`, '#b86a6a', 5);
  return g(p, `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
};
PROPS.sheep = (x, y, s = 1, t = 0, flip = false) => {
  const b = Math.sin(t * 3 + x) * 2;
  let p = [-70, -20, 30, 70].map(lx => rect(lx - 9, -40, 18, 40, '#2a2428')).join('');
  p += ell(0, -90 + b, 120, 70, '#f4efe2', 'stroke="#c9c0ac" stroke-width="6"'); for (let i = 0; i < 7; i++) p += circ(-90 + i * 30, -140 + b + (i % 2) * 10, 24, '#f4efe2');
  p += ell(120, -110 + b, 36, 46, '#2a2428') + circ(132, -118 + b, 6, '#fff');
  return g(p, `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
};
PROPS.candles3 = (x, y, s = 1, t = 0, outs = []) => { // three candles, each blows out at its time
  let h = '';
  [-110, 0, 110].map((cx, i) => {
    h += rect(cx - 20, -150, 40, 150, '#f4efe2', 'stroke="#c9c0ac" stroke-width="5"') + stroke(`M${cx},-150 L${cx},-166`, '#2a1d17', 4);
    const out = outs[i] !== undefined && t >= outs[i];
    if (!out) h += ell(cx, -190 + Math.sin(t * 9 + i) * 2, 14, 26, '#ffcf4a', 'stroke="#f08a2a" stroke-width="4"') + circ(cx, -190, 60, '#ffd56b', 'opacity=".15"');
    else { const q = clamp((t - outs[i]) / 1.2); h += circ(cx + q * 30, -180 - q * 120, 12 + q * 20, '#cfcac0', `opacity="${.7 * (1 - q)}"`); }
  });
  return g(h, `translate(${x},${y}) scale(${s})`);
};
PROPS.gate = (x, y, s = 1, open = 1) => { // pearly gates
  const half = sgn => { let h = rect(0, -520, 250, 520, 'none'); for (let i = 0; i < 6; i++) h += rect(18 + i * 40, -500, 14, 500, '#f2c230', 'stroke="#b88a12" stroke-width="4"'); h += rect(0, -520, 250, 30, '#f2c230', 'stroke="#b88a12" stroke-width="5"') + rect(0, -260, 250, 24, '#f2c230', 'stroke="#b88a12" stroke-width="5"') + circ(125, -380, 50, 'none', 'stroke="#f2c230" stroke-width="12"'); return g(h, `scale(${sgn * (1 - open * .85)},1)`); };
  return g(rect(-330, -620, 70, 620, '#f7f1e2', 'stroke="#cfc6b2" stroke-width="6"') + rect(260, -620, 70, 620, '#f7f1e2', 'stroke="#cfc6b2" stroke-width="6"') + circ(-295, -640, 46, '#f7f1e2', 'stroke="#cfc6b2" stroke-width="6"') + circ(295, -640, 46, '#f7f1e2', 'stroke="#cfc6b2" stroke-width="6"')
    + g(half(1), 'translate(-260,0)') + g(half(-1), 'translate(260,0)'), `translate(${x},${y}) scale(${s})`);
};
PROPS.question = (x, y, s = 1, k = 1) => k <= 0 ? '' : g(SETXT(0, 0, 220, '#FFD21F', '?', 'stroke="#2a1a10" stroke-width="16" paint-order="stroke"'), `translate(${x},${y}) scale(${s * Ease.back(clamp(k))})`);
PROPS.yearCount = (t, t0, dur, from, to, x, y, s = 1) => {
  if (t < t0) return '';
  const k = Ease.out(clamp((t - t0) / dur)), n = Math.round(lerp(from, to, k)), sc = s * Ease.back(clamp((t - t0) / .3));
  return g(SETXT(0, 20, 190, '#fff', n, 'stroke="#2a1a10" stroke-width="22" paint-order="stroke"'), `translate(${x},${y}) scale(${sc})`);
};
function drystone(y, h = 120, seed = 4) { let s = rect(-200, y, W + 400, h, SE.stone, `stroke="${SE.stoneD}" stroke-width="6"`) + seStones(-180, y + 6, W + 360, h - 14, SE.stone, seed, 46); s += rect(-200, y - 18, W + 400, 26, SE.stoneL, `stroke="${SE.stoneD}" stroke-width="5"`); return s; }
function backsCrowd(t, o = {}) { // English villagers from behind: bonnets, felt hats, bare heads
  const R = rng(o.seed || 5); let s = ''; const per = o.per || 5, y0 = o.y ?? 1700;
  for (let i = 0; i < per; i++) {
    const x = 80 + i * (W - 160) / (per - 1) + (R() - .5) * 40, sc = (o.s ?? 1) * (.9 + R() * .2);
    const col = o.modern ? ['#3f6fb5', '#2e8b57', '#c2342b', '#e0a92e', '#4a7c8c'][Math.floor(R() * 5)] : ['#2a2630', '#3a3440', '#4a3a30', '#2f2a26'][Math.floor(R() * 4)];
    const hair = ['#3b2a1e', '#5a4030', '#2a1d17', '#8a6a4a'][Math.floor(R() * 4)];
    let p = path('M-120,160 Q-120,10 0,0 Q120,10 120,160Z', col);
    const kind = o.modern ? 0 : Math.floor(R() * 3);
    p += circ(0, -70, 78, hair);
    if (kind === 1) p += ell(0, -110, 120, 24, '#2a2426') + path('M-66,-110 Q-66,-170 0,-172 Q66,-170 66,-110Z', '#2a2426');
    if (kind === 2) p += path('M-86,-40 Q-96,-160 0,-164 Q96,-160 86,-40 Q0,-80 -86,-40Z', '#2a2428');
    if (o.phones && i % 2 === 0) { const up = Math.sin(t * 1.5 + i) * 6; p += stroke(`M60,60 L90,${-60 + up}`, col, 30) + g(rect(-34, -60, 68, 110, '#1b1b22', 'rx="10"') + rect(-28, -52, 56, 92, '#8fd3ff', 'rx="5"'), `translate(95,${-120 + up}) rotate(8)`); }
    s += g(p, `translate(${x},${y0 + (R() - .5) * 20}) scale(${sc})`);
  }
  return s;
}

// ---------- backgrounds ----------
function seSky(time) {
  if (time === 'night') return sky([[0, '#151a33'], [.6, '#2a2c4f'], [1, '#463b5a']]);
  if (time === 'dusk') return sky([[0, '#3d2c5a'], [.5, '#b0586a'], [1, '#f0a060']]);
  if (time === 'grey') return sky([[0, '#8a95a3'], [1, '#c6cbcf']]);
  return sky([[0, '#8fc3e0'], [1, '#e6f0e4']]);
}
function seHills(time, px = 0) {
  const k = time === 'night' ? -.55 : time === 'dusk' ? -.3 : 0;
  return path(`M${-200 + px * .2},1120 Q150,820 420,930 Q640,760 900,900 Q1100,860 ${1300 + px * .2},960 L1300,1400 L-200,1400Z`, shade('#8a7590', k))
    + path(`M-200,1220 Q200,1040 520,1140 Q820,1020 1300,1150 L1300,1500 L-200,1500Z`, shade('#6f8a55', k));
}
BG.shrop_village = (t, o = {}) => {
  const tm = o.time || 'day', n = tm === 'night';
  let s = seSky(tm);
  if (n) s += moon(850, 300, 80); else if (tm === 'day') s += cloud(220, 340, 1.1, '#fff') + cloud(820, 250, .9, '#fff');
  s += seHills(tm, o.px || 0);
  if (!o.noChurch) s += church(820, 1300, .42, { night: n });
  s += ground(1300, shade(SE.grass, n ? -.5 : tm === 'dusk' ? -.25 : 0));
  s += path('M420,1300 L660,1300 L980,1920 L100,1920Z', shade('#b8a07a', n ? -.5 : tm === 'dusk' ? -.25 : 0));
  s += cottage(150, 1390, .62, { night: n, seed: 2, smoke: !n, t }) + cottage(940, 1420, .7, { night: n, seed: 5, smoke: true, t });
  if (!o.noWall) s += drystone(1560, 90, 8);
  if (n) s = s + rect(-200, -200, W + 400, H + 400, '#0a0c22', 'opacity=".22"');
  return s;
};
BG.cottage_in = (t, o = {}) => { // dim stone room: beams, small window, candles on a shelf
  let s = rect(-200, -200, W + 400, H + 400, '#8e857a') + seStones(-180, 100, W + 360, 1300, '#8e857a', 31, 90);
  s += rect(-200, -200, W + 400, H + 400, '#2a1a10', 'opacity=".25"');
  s += rect(-200, 240, W + 400, 70, SE.woodD) + rect(150, -200, 60, 480, SE.woodD) + rect(870, -200, 60, 480, SE.woodD);
  const gl = o.night ? '#2a2c4f' : '#b8d0dc';
  s += rect(430, 480, 240, 210, gl, `stroke="${SE.woodD}" stroke-width="14"`) + stroke('M550,480 L550,690 M430,585 L670,585', SE.woodD, 8);
  if (o.night) s += moon(610, 540, 24);
  s += rect(70, 840, 260, 18, SE.wood) + rect(760, 840, 260, 18, SE.wood);
  for (const cx of [130, 230, 830, 940]) s += candle(cx, 840, t);
  s += rect(-200, 1440, W + 400, 800, '#5a4a3c') + stroke('M-200,1440 L1300,1440', '#3a2e24', 10);
  for (let i = 0; i < 6; i++) s += stroke(`M${-100 + i * 240},1440 L${-260 + i * 300},1920`, '#3a2e24', 5, 'opacity=".5"');
  s += rgrad('seVig', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]) + rect(-200, -200, W + 400, H + 400, 'url(#seVig)');
  return s;
};
BG.churchyard = (t, o = {}) => {
  const tm = o.time || 'day', n = tm === 'night';
  let s = seSky(tm);
  if (n) s += moon(230, 330, 90); else if (tm !== 'grey') s += cloud(760, 320, 1, '#fff');
  s += seHills(tm, o.px || 0);
  s += ground(1250, shade(SE.grass, n ? -.5 : tm === 'dusk' ? -.3 : tm === 'grey' ? -.15 : 0));
  s += church(o.churchX ?? 700, 1260, .9, { night: n });
  s += yew(o.yewX ?? 90, 1330, 1.0);
  const stones = o.stones ?? [[320, 1380, .8, -4, 1], [980, 1400, .8, 6, 0], [560, 1440, .9, 2, 0]];
  for (const [x, y, sc, tl, cr] of stones) s += headstone(x, y, sc, { tilt: tl, cross: cr, moss: !o.today });
  if (o.today) { const R = rng(4); for (let i = 0; i < 30; i++) { const x = R() * W, y = 1300 + R() * 600; s += circ(x, y, 9, ['#f2c230', '#fff', '#e06a8a'][i % 3]) + circ(x, y, 4, '#c98a1a'); } }
  if (n) s += rect(-200, -200, W + 400, H + 400, '#0a0c22', 'opacity=".25"');
  return s;
};
BG.edge = (t, o = {}) => { // dusk moor: tiny lit village far off, nothing near
  let s = seSky('dusk') + seHills('dusk');
  for (const [x, sc] of [[820, .22], [900, .2], [980, .24]]) s += cottage(x, 1250, sc, { night: true, seed: x });
  s += church(1040, 1250, .16, { night: true });
  s += ground(1250, '#5a5a3a') + path('M-200,1500 Q400,1420 1300,1540 L1300,1920 L-200,1920Z', '#4a4a30');
  s += g(stroke('M0,0 L0,-300 M0,-180 L-80,-260 M0,-230 L70,-300 M-50,-220 L-90,-220', '#2a1d17', 14), 'translate(900,1560)');
  return s;
};
BG.heaven = (t, o = {}) => {
  let s = sky([[0, '#fff3c4'], [1, '#f6d8a0']]) + rays(540, 700, '#ffffff', 20, .2, t);
  s += cloud(100, 1500, 2.2, '#fff') + cloud(900, 1520, 2.2, '#fff') + cloud(500, 1620, 2.6, '#fff') + cloud(200, 500, 1, '#fff') + cloud(900, 420, .9, '#fff');
  return s;
};
BG.farm = (t, o = {}) => { // sunny farm: fields, hedges, a bigger stone farmhouse
  let s = seSky('day') + cloud(760, 300, 1.1, '#fff') + seHills('day');
  for (let i = 0; i < 4; i++) s += path(`M-200,${1180 + i * 40} Q540,${1120 + i * 40} 1300,${1190 + i * 40}`, 'none', `stroke="${i % 2 ? '#7a9a48' : '#a6b85a'}" stroke-width="40"`);
  s += ground(1300, SE.grass);
  s += cottage(760, 1360, .95, { seed: 11, smoke: true, t, roof: SE.slate, wall: '#b9ae9a' });
  s += drystone(1520, 80, 12);
  return s;
};

// =====================================================================
// CAST
// =====================================================================
const EATER = { outfit: 'tatters', hat: 'hood', hatCol: '#4a4038', hair: 'shaggy', hairColor: '#3b2a1e', skin: '#cfa678' };
const MUNSLOW = { outfit: 'smock', hair: 'short', hairColor: '#5a3a22', beard: 'full', hat: 'felt', hatCol: '#3a2e26' };
const MUNSLOW_OLD = { ...MUNSLOW, hairColor: '#b8b4ac', robe: '#ddd3bb' };
const WIDOW = { outfit: 'mourning', hair: 'updo', hairColor: '#4a3020', hat: 'bonnet' };
const SON = { outfit: 'waistcoat', hair: 'short', hairColor: '#6b4022', vest: '#3a3440', trousers: '#2a2630' };
const OLDMAN = { outfit: 'waistcoat', hair: 'short', hairColor: '#8a8a8a', beard: 'full', vest: '#6b3a2a' };
const FARMWIFE = { outfit: 'mourning', robe: '#5a6a8a', shawl: '#8a5a4a', hair: 'updo', hairColor: '#8a5a2a', hat: 'bonnet', hatCol: '#e8dec6', ribbon: '#8a5a4a' };
const KID1 = { outfit: 'smock', hair: 'bob', hairColor: '#8a5a2a' };
const KID2 = { outfit: 'mourning', robe: '#a0506a', shawl: '#e8dec6', hair: 'buns', hairColor: '#6b4022' };
const KID3 = { outfit: 'waistcoat', hair: 'curly', hairColor: '#c9a050', vest: '#3f6f5a' };
const PARSON = { outfit: 'parson', hair: 'short', hairColor: '#d0ccc4' };
const MODERN1 = { outfit: 'suit', hair: 'short', hairColor: '#5a4030' };
const MODERN2 = { outfit: 'dress', hair: 'bob', hairColor: '#a06030', robe: '#3f6fb5', pattern: 'none', belt: '#2f4f80', collar: '#2f4f80' };

const CY = 1700;   // standard floor line for the coffin room
const coffinAt = (o = {}) => (t) => PROPS.coffinTable(o.x ?? 620, o.y ?? CY + 120, o.s ?? 1.2, { t, ...o });

window.STORY = {
  title: 'The Sin Eater',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: EATER, munslow: MUNSLOW, old: MUNSLOW_OLD, widow: WIDOW, son: SON, oldman: OLDMAN, wife: FARMWIFE,
    kid1: KID1, kid2: KID2, kid3: KID3, parson: PARSON, mod1: MODERN1, mod2: MODERN2,
    vil1: { outfit: 'waistcoat', hair: 'short', hairColor: '#3b2a1e', hat: 'felt', vest: '#5a6a3a' },
    vil2: { outfit: 'mourning', robe: '#6a4a3a', shawl: '#a08060', hair: 'updo', hairColor: '#5a3a22', hat: 'bonnet', hatCol: '#e8dec6' },
  },
  captions: {
    skip: ['The Sin Eater'],
    red: ['you have to live one', 'so cooked', "dead man's chest", 'four pennies', 'But why', 'sins stay with you', "can't get into heaven", 'eats it', 'every sin', 'more damned', 'like a ghost', 'nobody ate their sins', 'not poor', 'three of your children die', 'do it yourself', 'last sin eater', 'nobody eats your bread', 'just for you', 'three kids', { p: 'Richard Munslow', all: true }],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Sin Eater-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE SIN EATER', halo: true, bg: '#6e1a1a', char: { ...EATER, pose: 'hold', props: ['loaf'], expr: 'grimace' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE GRAVEYARD GUARD', char: { outfit: 'tunic', hair: 'shaggy', expr: 'worried', robe: '#ece3cf', belt: '#b8302b' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Sin Eater-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['loaf'], expr: 'grimace',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'scared' }] }],
      overlays: [{ type: 'title', lines: ['THE SIN', 'EATER'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're eating bread", bg: 'cottage_in', music: 'dark', capY: 1720,
      cam: { s0: 1.05, s1: 1.12, oy: 1250 },
      actors: [{ id: 'hero', x: 500, y: 1560, s: 1.5, pose: 'chew', chew: true, props: ['loaf'], bite: .2, expr: 'grimace',
        keys: [{ at: 'chest', bite: .5 }] }],
      front: coffinAt({ bread: 0 }),
      sfx: [{ at: 'bread', name: 'squish', gain: -6 }, { at: 'chest', name: 'squish', gain: -8 }],
    },
    { at: 'And his family', bg: 'cottage_in',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'widow', x: 250, y: 1760, s: 1.35, expr: 'sad', pose: 'stand', keys: [{ at: "can't look", pose: 'cover', expr: 'disgust', hands: [[-90, -125], [40, -400]] }] },
        { id: 'son', x: 830, y: 1760, s: 1.35, expr: 'worried', keys: [{ at: "can't look", flip: true, expr: 'disgust' }] },
        { id: 'hero', x: 540, y: 1660, s: .95, expr: 'worried', pose: 'hold', props: ['loaf'], bite: .6, z: -1 }],
      sfx: [{ at: "can't look", name: 'whoosh', gain: -6 }],
    },
    { at: 'They pay you four pennies', bg: 'cottage_in',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [
        { id: 'widow', x: 260, y: 1900, s: 1.5, expr: 'disgust', look: 1, pose: 'point', headRot: -10 },
        { id: 'hero', x: 830, y: 1900, s: 1.5, expr: 'worried', pose: 'hold', keys: [{ at: 'pennies', expr: 'happy' }] }],
      front: (t, lt, sh) => { let s = ''; const t0 = sh.R('four'); for (let i = 0; i < 4; i++) { const q = clamp((t - t0 - i * .15) / .45); if (q <= 0) continue; s += g(pennySvg(1.2), `translate(${lerp(420, 830 + (i - 1.5) * 40, q)},${lerp(1000, 1500 - i * 14, Ease.out(q)) - Math.sin(q * Math.PI) * 180})`); } return s; },
      overlays: [{ type: 'label', at: 'pennies', text: '4 PENNIES', size: 120, y: 200 }],
      sfx: [{ at: 'four', name: 'pop_hi', gain: -6 }, { at: 'pennies', name: 'ding', gain: -6 }],
    },
    { at: 'Then they shove you out', bg: 'shrop_village', bgo: { time: 'night' }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      back: (t) => cottage(540, 1400, 1.5, { night: true, seed: 4 }),
      actors: [{ id: 'hero', x: 540, y: 1500, s: 1.2, expr: 'shocked', pose: 'armsUp', props: [],
        keys: [{ at: 'shove', x: 560, y: 1820, s: 1.4, rot: 14, dur: .35, ease: 'out' }, { at: 'But why', rot: 0, expr: 'sad', pose: 'stand', dur: .3 }] }],
      front: (t, lt, sh) => PROPS.question(850, 900, 1, (t - sh.R('why')) / .3),
      sfx: [{ at: 'shove', name: 'thud' }, { at: 'why', name: 'uhoh', gain: -6 }],
    },

    // ---------------- LOCATION ----------------
    { at: 'Shropshire', bg: 'shrop_village', bgo: { time: 'day' }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'vil1', x: 300, y: 1800, s: 1.2, expr: 'happy' }, { id: 'vil2', x: 780, y: 1800, s: 1.2, expr: 'happy' }],
      front: (t) => PROPS.sheep(540, 1880, .6, t),
      overlays: [{ type: 'location', title: 'SHROPSHIRE', sub: '150 YEARS AGO', y: 170 }],
    },

    // ---------------- THE RULES ----------------
    { at: "Here's the deal", bg: 'shrop_village', bgo: { time: 'grey' },
      cam: { s0: 1.05, s1: 1.12, oy: 1150 },
      actors: [{ id: 'oldman', x: 540, y: 1800, s: 1.5, expr: 'neutral', keys: [{ at: 'your sins', expr: 'worried' }] }],
      front: (t, lt, sh) => t < sh.R('sins') ? '' : sinOrbit(540, 1800 - 1.5 * 300, t, 5, 300, 110, 1.1),
      sfx: [{ at: 'sins', name: 'reveal_hit', gain: -8 }],
    },
    { at: 'Lying', bg: 'shrop_village', bgo: { time: 'day' },
      cam: { s0: 1.2, s1: 1.25, oy: 1000 },
      actors: [{ id: 'oldman', x: 540, y: 1900, s: 1.5, expr: 'smug', talk: true, pose: 'hips' }],
      overlays: [{ type: 'bubble', at: 'Lying', text: 'NOT ME!', x: 780, y: 760 }],
      sfx: [{ at: 'Lying', name: 'pop', gain: -6 }],
    },
    { at: 'Stealing', bg: 'shrop_village', bgo: { time: 'day' },
      cam: { s0: 1.15, s1: 1.2, oy: 1050 },
      actors: [{ id: 'oldman', x: 540, y: 1900, s: 1.5, expr: 'smug', pose: 'hold', props: ['loaf'], look: -1, keys: [{ at: 'Stealing+0.25', look: 1, dur: .15 }] }],
      sfx: [{ at: 'Stealing', name: 'whoosh_fast', gain: -6 }],
    },
    { at: 'Cursing at the pig', bg: 'shrop_village', bgo: { time: 'day' },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'oldman', x: 330, y: 1820, s: 1.4, expr: 'angry', pose: 'point', talk: true, keys: [{ at: 'Cursing', fx: 'shake', dur: .4, amp: 10 }] }],
      front: (t) => PROPS.pig(760, 1830, 1.15, t, true),
      overlays: [{ type: 'bubble', at: 'Cursing', text: '#@%&!', x: 330, y: 700 }],
      sfx: [{ at: 'pig', name: 'squish', gain: -6 }],
    },
    { at: 'With all that', bg: 'heaven', music: 'wonder',
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      back: (t, lt, sh) => PROPS.gate(540, 1420, 1.2, 1 - prog(t, sh.R("can't get"), .4, Ease.out)),
      actors: [{ id: 'oldman', x: 540, y: 1820, s: 1.2, expr: 'happy', keys: [{ at: "can't get", expr: 'shocked' }, { at: "can't get", fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t) => sinOrbit(540, 1820 - 1.2 * 300, t, 4, 240, 80, .9),
      sfx: [{ at: "can't get+0.35", name: 'thud' }],
    },
    { at: 'Unless somebody else', bg: 'cottage_in', music: 'mischief', capY: 1720,
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: 1.35, expr: 'grimace', opacity: 0, keys: [{ at: 'somebody', opacity: 1, dur: .4 }, { at: 'eats', expr: 'worried' }] }],
      front: coffinAt({}),
      sfx: [{ at: 'eats', name: 'uhoh', gain: -6 }],
    },

    // ---------------- THE RITUAL ----------------
    { at: 'So they put bread', bg: 'cottage_in', capY: 1720,
      cam: { s0: 1.35, s1: 1.42, oy: 1250 },
      front: (t, lt, sh) => PROPS.coffinTable(640, CY + 120, 1.2, { t, bread: (t - sh.R('bread')) / .3, beer: (t - sh.R('beer')) / .3 }),
      actors: [{ id: 'widow', x: 900, y: 1500, s: 1.0, expr: 'sad', z: -1 }],
      sfx: [{ at: 'bread', name: 'pop' }, { at: 'beer', name: 'pop_hi' }],
    },
    { at: 'The bread soaks up', bg: 'cottage_in', capY: 1720,
      cam: { s0: 1.35, s1: 1.45, oy: 1250 },
      front: (t, lt, sh) => PROPS.coffinTable(640, CY + 120, 1.2, { t, bread: 1, beer: 1, dark: prog(t, sh.R('every sin'), .8) }) + sinStream(380, 1400, 580, 1260, t, sh.R('soaks'), 6, .9),
      sfx: [{ at: 'soaks', name: 'whoosh', gain: -6 }, { at: 'every sin', name: 'squish', gain: -4 }],
    },
    { at: 'Then the sin eater eats it', bg: 'cottage_in',
      cam: { s0: 1.15, s1: 1.22, oy: 1050 },
      actors: [{ id: 'hero', x: 540, y: 1750, s: 1.5, expr: 'grimace', pose: 'chew', chew: true, props: ['loaf'], darkBread: 1, bite: 0, keys: [{ at: 'eats', bite: .6 }, { at: 'eats it', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'eats', name: 'squish' }, { at: 'it', name: 'squish', gain: -6 }],
    },
    { at: 'Now the dead man is clean', bg: 'cottage_in', music: 'wonder', capY: 1720,
      cam: { s0: 1.3, s1: 1.38, oy: 1250 },
      back: (t) => rays(540, 1200, '#fff3c4', 16, .14, t),
      front: (t) => PROPS.coffinTable(640, CY + 120, 1.2, { t, beer: 1, corpse: { expr: 'serene' } }),
      particles: [{ kind: 'sparkles', n: 20, seed: 3 }],
      sfx: [{ at: 'clean', name: 'sparkle' }],
    },
    { at: "And you're carrying", bg: 'cottage_in', music: 'dark',
      cam: { s0: 1.05, s1: 1.12, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'sad', pose: 'stand', shiver: 1 }],
      front: (t) => sinOrbit(540, 1800 - 1.5 * 330, t, 5, 300, 110, 1.05, 3),
      sfx: [{ at: 'sins', name: 'reveal_hit', gain: -8 }],
    },
    { at: 'Every meal', bg: 'cottage_in', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.35, expr: 'sick', pose: 'chew', chew: true, props: ['loaf'], darkBread: 1 }],
      front: (t, lt) => sinOrbit(540, 1800 - 1.35 * 330, t, 4 + Math.min(8, Math.floor(lt * 4)), 340, 180, .85, 5),
      sfx: [{ at: 'meal', name: 'squish', gain: -8 }, { at: 'damned', name: 'boom', gain: -6 }],
    },

    // ---------------- OUTCAST ----------------
    { at: 'So the village treats you', bg: 'shrop_village', bgo: { time: 'grey' },
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'vil1', x: 220, y: 1820, s: 1.25, expr: 'neutral', flip: true, keys: [{ at: 'ghost', expr: 'disgust' }] },
        { id: 'vil2', x: 860, y: 1820, s: 1.25, expr: 'neutral', keys: [{ at: 'ghost', expr: 'disgust', pose: 'cover', hands: [[-90, -125], [40, -400]] }] },
        { id: 'hero', x: 540, y: 1700, s: 1.1, expr: 'sad', opacity: 1, keys: [{ at: 'ghost', opacity: .45, dur: .4 }] }],
      sfx: [{ at: 'ghost', name: 'whoosh_big', gain: -8 }],
    },
    { at: 'Nobody speaks to you', bg: 'shrop_village', bgo: { time: 'grey' },
      cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      actors: [
        { id: 'hero', x: 250, y: 1900, s: 1.45, expr: 'happy', pose: 'wave', keys: [{ at: 'speaks', expr: 'sad', pose: 'stand' }] },
        { id: 'vil1', x: 800, y: 1880, s: 1.4, expr: 'disgust', keys: [{ at: 'speaks', flip: true }] }],
      sfx: [{ at: 'speaks', name: 'whoosh_fast', gain: -6 }],
    },
    { at: 'Kids hide', bg: 'shrop_village', bgo: { time: 'grey', noWall: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'kid1', x: 360, y: 1700, s: .9, expr: 'scared', keys: [{ at: 'hide', y: 1900, dur: .3 }] },
        { id: 'kid2', x: 720, y: 1700, s: .9, expr: 'scared', keys: [{ at: 'hide+0.1', y: 1900, dur: .3 }] }],
      front: (t) => drystone(1540, 400, 6),
      sfx: [{ at: 'hide', name: 'whoosh_fast', gain: -4 }],
    },
    { at: 'Every sin eater before you', bg: 'edge', music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1350 },
      back: (t) => PROPS.hovel(340, 1620, 1.35, { smoke: true, t }),
      actors: [{ id: 'hero', x: 720, y: 1780, s: 1.1, expr: 'sad', pose: 'hold', props: ['mug'] }],
      particles: [{ kind: 'leaves', n: 10, seed: 6 }],
    },
    { at: 'And when they died', bg: 'churchyard', bgo: { time: 'night' },
      cam: { s0: 1.0, s1: 1.1, oy: 1500 },
      front: (t, lt, sh) => headstone(540, 1720, 1.4, { tilt: -6, moss: true }) + path('M380,1720 Q540,1660 700,1720Z', '#3e3024') + g(loafSvg(.8, 0, 0), 'translate(560,1690)'),
      particles: [{ kind: 'flies', n: 5, cx: 560, cy: 1560, spread: 300, seed: 2 }],
      sfx: [{ at: 'nobody', name: 'sad', gain: -6 }],
    },
    { at: 'So why would anyone', bg: 'edge',
      cam: { s0: 1.2, s1: 1.3, oy: 1050 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.6, expr: 'worried', pose: 'hips' }],
      front: (t, lt, sh) => PROPS.question(250, 860, 1, (t - sh.R('why')) / .3) + PROPS.question(840, 820, .8, (t - sh.R('job')) / .3),
      sfx: [{ at: 'job', name: 'pop' }],
    },

    // ---------------- TWIST ----------------
    { at: "Because you're not poor", bg: 'farm', trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.4, expr: 'sad', keys: [{ at: 'poor', ...MUNSLOW, expr: 'smug', pose: 'hips' }, { at: 'poor', fx: 'spin', dur: .35 }] }],
      front: (t) => PROPS.sheep(170, 1880, .7, t) + PROPS.sheep(900, 1900, .75, t, true),
      overlays: [{ type: 'flash', at: 'poor', dur: .25 }],
      sfx: [{ at: 'poor', name: 'reveal_hit' }],
    },
    { at: "You're Richard Munslow", bg: 'farm',
      cam: { s0: 1.2, s1: 1.26, oy: 1050 },
      actors: [{ id: 'munslow', x: 540, y: 1900, s: 1.55, expr: 'happy', pose: 'hips', keys: [{ at: 'farmer', fx: 'nod', dur: .5 }, { at: 'money', pose: 'hold', props: ['penny'] }] }],
      overlays: [{ type: 'poster', at: 'Richard', lines: [['RICHARD', 'w'], ['MUNSLOW', 'r']], sizes: [110, 150], y: 110 }],
      sfx: [{ at: 'money', name: 'ding', gain: -6 }],
    },
    { at: 'Then, in one week', bg: 'cottage_in', music: null,
      cam: { s0: 1.0, s1: 1.08, oy: 1250 },
      actors: [
        { id: 'munslow', x: 540, y: 1660, s: 1.2, expr: 'happy', hat: null, keys: [{ at: 'children', expr: 'sad' }, { at: 'die', expr: 'sad' }] },
        { id: 'kid1', x: 240, y: 1800, s: .8, expr: 'happy', keys: [{ at: 'three', opacity: 0, dur: .4 }] },
        { id: 'kid2', x: 420, y: 1830, s: .75, expr: 'happy', keys: [{ at: 'children', opacity: 0, dur: .4 }] },
        { id: 'kid3', x: 850, y: 1810, s: .78, expr: 'happy', keys: [{ at: 'die', opacity: 0, dur: .4 }] }],
      front: (t, lt, sh) => PROPS.candles3(540, 1900, .8, t, [sh.R('three'), sh.R('children'), sh.R('die')]),
      overlays: [{ type: 'label', at: 'one week', text: 'ONE WEEK', size: 120, y: 190 }],
      sfx: [{ at: 'three', name: 'sad', gain: -4 }],
    },
    { at: "And there's nobody left", bg: 'churchyard', bgo: { time: 'grey' }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [{ id: 'munslow', x: 540, y: 1600, s: 1.15, expr: 'sad', hat: null, look: -1, keys: [{ at: 'nobody', look: 1, dur: .4 }] }],
      front: (t) => PROPS.smallCoffins(540, 1900, 1.0, { bread: true }),
    },
    { at: 'So you do it yourself', bg: 'churchyard', bgo: { time: 'grey' },
      cam: { s0: 1.2, s1: 1.3, oy: 1100 },
      actors: [{ id: 'munslow', x: 540, y: 1880, s: 1.5, expr: 'sad', hat: null, pose: 'chew', chew: true, props: ['loaf'], bite: .2, keys: [{ at: 'yourself', bite: .5 }] }],
      particles: [{ kind: 'dust', n: 20, seed: 4 }],
      sfx: [{ at: 'yourself', name: 'squish', gain: -10 }],
    },
    { at: 'After that, you never stop', bg: 'shrop_village', bgo: { time: 'dusk', noWall: true }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.05, oy: 1300 },
      actors: [{ id: 'munslow', x: 1200, y: 1800, s: 1.2, expr: 'neutral', flip: true, pose: 'hold', props: ['loaf'], keys: [{ at: 0, x: -100, dur: 3.2, ease: 'linear' }, ...[0, .4, .8, 1.2, 1.6, 2.0, 2.4].map(a => ({ at: a, fx: 'hop', dur: .35, amp: 18 }))] }],
      sfx: [{ at: 'funeral', name: 'little_bell', gain: -6 }],
    },
    { at: 'Bread, beer', bg: 'cottage_in', capY: 1720,
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [{ id: 'munslow', x: 540, y: 1560, s: 1.35, expr: 'serene', hat: null, pose: 'pray' }],
      front: (t) => PROPS.coffinTable(640, CY + 120, 1.2, { t, bread: 1, beer: 1 }),
      sfx: [{ at: 'Bread', name: 'pop' }, { at: 'beer', name: 'pop_hi' }, { at: 'prayer', name: 'little_bell', gain: -6 }],
    },
    { at: 'Years go by', bg: 'shrop_village', bgo: { time: 'day' },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'munslow', x: 540, y: 1820, s: 1.35, expr: 'neutral', keys: [{ at: 'go by', hairColor: '#b8b4ac' }, { at: 'forgets', expr: 'worried' }] },
        { id: 'vil1', x: 180, y: 1800, s: 1.0, expr: 'happy', flip: true, keys: [{ at: 'forgets', expr: 'smug' }] }],
      front: (t, lt, sh) => PROPS.yearCount(t, sh.R('Years'), 1.4, 1870, 1905, 540, 560, 1),
      sfx: [{ at: 'forgets', name: 'whoosh', gain: -8 }],
    },
    { at: 'Nineteen oh six', bg: 'cottage_in', bgo: { night: true }, music: 'dark', capY: 1720,
      cam: { s0: 1.35, s1: 1.42, oy: 1250 },
      front: (t) => PROPS.coffinTable(640, CY + 120, 1.2, { t, corpse: { hairColor: '#b8b4ac' } }),
      overlays: [{ type: 'label', at: 'Nineteen', text: '1906', size: 150, y: 200 }, { type: 'poster', at: 'The last', lines: [['THE LAST', 'w'], ['SIN EATER', 'r']], sizes: [110, 150], y: 480 }],
      sfx: [{ at: 'You die', name: 'gong', gain: -8 }, { at: 'last', name: 'boom', gain: -6 }],
    },
    { at: 'And nobody eats your bread', bg: 'cottage_in', bgo: { night: true }, capY: 1720,
      cam: { s0: 1.5, s1: 1.62, oy: 1200 },
      front: (t) => PROPS.coffinTable(640, CY + 120, 1.2, { t, bread: 1, beer: 1, corpse: { hairColor: '#b8b4ac' } }),
      particles: [{ kind: 'flies', n: 3, cx: 480, cy: 1300, spread: 200, seed: 5 }],
      sfx: [{ at: 'bread', name: 'sad', gain: -6 }],
    },
    { at: 'Your grave slowly crumbles', bg: 'churchyard', bgo: { time: 'grey' },
      cam: { s0: 1.05, s1: 1.15, oy: 1400 },
      front: (t, lt) => PROPS.munslowGrave(540, 1760, 1.2, { ruin: clamp(lt / 2.2) }),
      particles: [{ kind: 'leaves', n: 14, seed: 9 }],
      sfx: [{ at: 'crumbles', name: 'thud', gain: -6 }],
    },

    // ---------------- STILL THERE TODAY ----------------
    { at: 'A century later', bg: 'churchyard', bgo: { time: 'day', today: true }, trans: 'flash', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      back: (t, lt, sh) => PROPS.munslowGrave(540, 1560, 1.0, { ruin: 1 - prog(t, sh.R('rebuilds'), .6), shine: prog(t, sh.R('rebuilds'), .6), t }),
      actors: [
        { id: 'parson', x: 200, y: 1800, s: 1.15, expr: 'happy', pose: 'pray' },
        { id: 'mod2', x: 880, y: 1800, s: 1.1, expr: 'happy', keys: [{ at: 'ceremony', pose: 'armsUp' }, { at: 'ceremony', fx: 'hop', dur: .4, amp: 40 }] }],
      front: (t) => backsCrowd(t, { per: 4, y: 1880, s: .8, modern: true, seed: 3 }),
      overlays: [{ type: 'label', at: 'A century', text: '2010', size: 150, y: 190 }],
      sfx: [{ at: 'rebuilds', name: 'sparkle' }, { at: 'ceremony', name: 'fanfare', gain: -6 }],
    },
    { at: "You're still lying there today", bg: 'churchyard', bgo: { time: 'day', today: true, stones: [[980, 1400, .8, 6, 0]] },
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      front: (t) => PROPS.munslowGrave(440, 1700, 1.0, { t }) + headstone(760, 1720, .55, { cross: 1 }) + headstone(870, 1730, .5, { cross: 1 }) + headstone(980, 1740, .52, { cross: 1 }),
      sfx: [{ at: 'three kids', name: 'little_bell', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'churchyard', bgo: { time: 'dusk' },
      cam: { s0: 1.0, s1: 1.2, oy: 1500 },
      front: (t) => PROPS.munslowGrave(540, 1720, .8, { t }),
    },
    { at: 'Just look up', bg: 'churchyard', bgo: { time: 'night' },
      cam: { s0: 1.2, s1: 1.32, oy: 1450 },
      front: (t, lt, sh) => PROPS.munslowGrave(540, 1780, 1.1, { t }) + (t >= sh.R('Munslow$+0.35') ? g(loafSvg(.9 * Ease.back(clamp((t - sh.R('Munslow$+0.35')) / .3))), 'translate(540,1700)') : ''),
      overlays: [{ type: 'search', at: 'Just look', text: 'RICHARD MUNSLOW', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Munslow$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
