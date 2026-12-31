// THE ONE-YEAR GOD — storyboard (Toxcatl, Tenochtitlan, ~1500).
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).

// =====================================================================
// Episode art (Step 3b): Aztec headdresses, face paint, outfits, props, backgrounds
// =====================================================================
const AZ_SKIN = '#c68f5e';
const FEATHERS = ['#f4f1ea', '#d63a2f', '#2fa58f', '#f4f1ea', '#e8b430', '#2fa58f', '#d63a2f', '#f4f1ea', '#2fa58f'];

function azFlower(x, y, r, col, center = '#f7d046') {
  return g([0, 72, 144, 216, 288].map(a => ell(0, -r * .62, r * .5, r * .62, col, `transform="rotate(${a})" stroke="${shade(col, -.3)}" stroke-width="2.5"`)).join('') + circ(0, 0, r * .38, center), `translate(${x},${y})`);
}
// stepped-pyramid fret band (Aztec border motif)
function fretBand(x0, x1, y, h, col, col2) {
  let s = rect(x0, y, x1 - x0, h, col);
  const u = h * 1.3;
  for (let x = x0 + u * .1; x < x1 - u * .9; x += u) {
    const p = [[0, 1], [.15, 1], [.15, .72], [.3, .72], [.3, .45], [.45, .45], [.45, .2], [.55, .2], [.55, .45], [.7, .45], [.7, .72], [.85, .72], [.85, 1], [1, 1]];
    s += path('M' + p.map(([a, b]) => `${x + a * u},${y + h * .08 + b * h * .8}`).join(' L') + 'Z', col2);
  }
  return s;
}

// ---- face paint (Tezcatlipoca's black band across the eyes) + new hats ----
const _hat = hat;
hat = (o, r) => {
  let s = '';
  if (o.paint) {
    const y0 = -r * .4, y1 = r * .13, a0 = Math.sqrt(r * r - y0 * y0), a1 = Math.sqrt(r * r - y1 * y1);
    s += path(`M${-a0},${y0} L${a0},${y0} A${r},${r} 0 0 1 ${a1},${y1} L${-a1},${y1} A${r},${r} 0 0 1 ${-a0},${y0}Z`, '#1c1820', `opacity="${o.paint}"`);
    s += stroke(`M${-a1 + 4},${y1 + 4} L${a1 - 4},${y1 + 4}`, '#e8b430', 6, `opacity="${o.paint}"`);
    s += eyes({ ...o, skin: '#1c1820' }, r);
  }
  switch (o.hat) {
    case 'plume': {
      let f = '';
      const n = FEATHERS.length;
      for (let i = 0; i < n; i++) {
        const a = -64 + i * 128 / (n - 1) + Math.sin((o.t || 0) * 2 + i) * 1.5, L = r * (1.25 + (i % 2) * .18), c = FEATHERS[i];
        f += g(ell(0, -L * .55, r * .2, L * .55, c, `stroke="${shade(c, -.35)}" stroke-width="4"`) + stroke(`M0,${-L * .1} L0,${-L * 1.0}`, shade(c, -.3), 3, 'opacity=".6"') + ell(0, -L * .96, r * .1, r * .14, '#1f3b6a', 'opacity=".8"'), `translate(0,${-r * .7}) rotate(${a})`);
      }
      s += f;
      s += path(`M${-r * .98},${-r * .38} Q0,${-r * .95} ${r * .98},${-r * .38} L${r * .92},${-r * .62} Q0,${-r * 1.15} ${-r * .92},${-r * .62}Z`, '#f2c230', `stroke="#b88a12" stroke-width="5"`);
      for (let i = -2; i <= 2; i++) s += circ(i * r * .36, -r * .62 - (2 - Math.abs(i)) * r * .1 + Math.abs(i) * r * .02, r * .09, '#2fa58f', 'stroke="#1c6b5c" stroke-width="3"');
      s += azFlower(-r * .82, -r * .45, r * .2, '#f0f0f0') + azFlower(r * .82, -r * .45, r * .2, '#e05a7a');
      s += circ(-r * 1.0, r * .18, r * .16, '#f2c230', 'stroke="#b88a12" stroke-width="4"') + circ(r * 1.0, r * .18, r * .16, '#f2c230', 'stroke="#b88a12" stroke-width="4"');
      return s;
    }
    case 'headband':
      return s + rect(-r * 1.0, -r * .6, r * 2.0, r * .2, '#c9302c', 'rx="6"') + g(ell(0, -r * .35, r * .1, r * .38, '#f4f1ea', 'stroke="#b8b0a2" stroke-width="3"'), `translate(${r * .7},${-r * .75}) rotate(25)`);
    case 'priest':
      return s + rect(-r * .98, -r * .62, r * 1.96, r * .18, '#b8302b', 'rx="6"')
        + [-22, 0, 22].map((a, i) => g(ell(0, -r * .45, r * .12, r * .48, '#f4f1ea', 'stroke="#b8b0a2" stroke-width="3"'), `translate(${-r * .55 + i * r * .2},${-r * .7}) rotate(${a - 15})`)).join('')
        + circ(-r * 1.0, r * .18, r * .13, '#e8e1d4');
    case 'jaguar': {
      let j = path(`M${-r * 1.12},${-r * .2} Q${-r * 1.15},${-r * 1.3} 0,${-r * 1.32} Q${r * 1.15},${-r * 1.3} ${r * 1.12},${-r * .2} Q${r * .7},${-r * .5} 0,${-r * .52} Q${-r * .7},${-r * .5} ${-r * 1.12},${-r * .2}Z`, '#e8a92c', `stroke="#9c6a12" stroke-width="5"`);
      j += circ(-r * .72, -r * 1.1, r * .22, '#e8a92c', `stroke="#9c6a12" stroke-width="5"`) + circ(r * .72, -r * 1.1, r * .22, '#e8a92c', `stroke="#9c6a12" stroke-width="5"`) + circ(-r * .72, -r * 1.1, r * .1, '#7a4a1a') + circ(r * .72, -r * 1.1, r * .1, '#7a4a1a');
      const R = rng(4); for (let i = 0; i < 9; i++) j += circ((R() - .5) * r * 1.5, -r * (.7 + R() * .5), r * (.07 + R() * .05), '#3a2416', 'opacity=".85"');
      for (let i = -4; i <= 4; i++) j += path(`M${i * r * .2 - r * .08},${-r * .5} L${i * r * .2},${-r * .32} L${i * r * .2 + r * .08},${-r * .5}Z`, '#fff', 'stroke="#9c9080" stroke-width="2"');
      return s + j;
    }
    case 'eagle': {
      let e = path(`M${-r * 1.1},${-r * .2} Q${-r * 1.15},${-r * 1.3} 0,${-r * 1.35} Q${r * 1.15},${-r * 1.3} ${r * 1.1},${-r * .2} Q${r * .7},${-r * .52} 0,${-r * .55} Q${-r * .7},${-r * .52} ${-r * 1.1},${-r * .2}Z`, '#f4f1ea', `stroke="#b8b0a2" stroke-width="5"`);
      for (let i = 0; i < 5; i++) e += stroke(`M${-r * .8 + i * r * .4},${-r * 1.0} q${r * .1},${r * .2} 0,${r * .35}`, '#c9c1b2', 4);
      e += path(`M${-r * .35},${-r * .62} Q0,${-r * .78} ${r * .35},${-r * .62} L0,${-r * .3}Z`, '#f2c230', `stroke="#b88a12" stroke-width="5"`);
      e += circ(-r * .5, -r * .8, r * .09, '#2a1a10') + circ(r * .5, -r * .8, r * .09, '#2a1a10');
      return s + e;
    }
    case 'flowercrown': {
      let c = '';
      const cols = o.crownCols || ['#e05a7a', '#f2c230', '#f4f1ea', '#e8763a'];
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.12 + i * .127); c += azFlower(Math.cos(a) * r * .98, Math.sin(a) * r * .98 + r * .1, r * .2, cols[i % cols.length]); }
      return s + c;
    }
  }
  return s + _hat(o, r);
};

// ---- outfits: fret hem, jaguar spots, skulls, flower garland ----
OUTFITS.aztec = { robe: '#f1ece1', belt: '#c9302c', collar: '#f1ece1' };
const _body = body;
body = o => {
  let s = _body(o);
  const pose = o.pose || 'stand';
  if (o.fret) s += fretBand(-92, 92, -62, 30, o.fret, o.fret2 || '#f2c230');
  if (o.spots) { const R = rng(9); for (let i = 0; i < 14; i++) s += circ((R() - .5) * 140, -270 + R() * 240, 8 + R() * 6, '#3a2416', 'opacity=".8"'); }
  if (o.skulls) for (const x of [-52, 0, 52]) s += g(ell(0, 0, 17, 15, '#f4f1ea') + rect(-9, 10, 18, 10, '#f4f1ea', 'rx="3"') + circ(-6, 0, 5, '#221d27') + circ(6, 0, 5, '#221d27'), `translate(${x},-52)`);
  if (o.garland) {
    const cols = ['#d63a2f', '#f2c230', '#f4f1ea', '#e05a7a'];
    for (let i = 0; i <= 8; i++) { const k = i / 8, x = (1 - k) * (1 - k) * -62 + 2 * k * (1 - k) * 0 + k * k * 62, y = (1 - k) * (1 - k) * -292 + 2 * k * (1 - k) * -140 + k * k * -292; s += azFlower(x, y, 17, cols[i % 4]); }
  }
  return s;
};

// ---- hand props ----
const FLUTE_HANDS = [[52, -292], [120, -248]];
const _propsSvg = propsSvg;
propsSvg = (o, front) => {
  let s = _propsSvg(o, front);
  if (!front) return s;
  const P = o.props || [], hand = handPositions(o)[1];
  const fluteSvg = (broken) => g(rect(-10, 0, 20, 190, '#b5653a', 'rx="8" stroke="#6e3a1c" stroke-width="4"') + [40, 75, 110, 145].map(y => circ(0, y, 4.5, '#4a2410')).join('') + rect(-12, 0, 24, 16, '#e8b430', 'rx="5"') + (broken ? '' : ''), '');
  if (P.includes('flute')) {
    if (o.playing) s += g(fluteSvg(), `translate(6,-332) rotate(-52)`);
    else s += g(fluteSvg(), `translate(${hand[0]},${hand[1] - 40}) rotate(${o.fluteRot ?? 15})`);
  }
  if (P.includes('knife')) s += g(rect(-9, 0, 18, 60, '#6e3a1c', 'rx="6"') + path('M-20,0 Q-24,-90 0,-150 Q24,-90 20,0Z', '#16131a', 'stroke="#000" stroke-width="3"') + path('M-6,-20 Q-8,-80 2,-120', 'none', 'stroke="#6c6878" stroke-width="5" stroke-linecap="round"'), `translate(${hand[0]},${hand[1] + 10}) rotate(${o.knifeRot ?? 0})`);
  if (P.includes('spear')) s += g(stroke('M0,120 L0,-330', '#8a5a2b', 12) + path('M-20,-320 L0,-420 L20,-320Z', '#2a2530', 'stroke="#000" stroke-width="3"'), `translate(${hand[0]},${hand[1]})`);
  if (P.includes('shield')) { const h0 = handPositions(o)[0]; s += g(circ(0, 0, 82, '#2f7fb8', 'stroke="#1d4a6e" stroke-width="6"') + circ(0, 0, 54, '#f4f1ea') + circ(0, 0, 26, '#d63a2f') + [0, 1, 2].map(i => ell(-30 + i * 30, 92, 10, 26, '#f4f1ea')).join(''), `translate(${h0[0] - 10},${h0[1] - 10})`); }
  if (P.includes('brush')) s += g(stroke('M0,0 L0,-120', '#8a5a2b', 10) + ell(0, -130, 12, 22, '#1c1820'), `translate(${hand[0]},${hand[1]}) rotate(-35)`);
  if (P.includes('jar')) s += g(path('M-40,-60 Q-60,0 -30,40 L30,40 Q60,0 40,-60Z', '#c0703a', 'stroke="#7a4220" stroke-width="5"') + rect(-26, -78, 52, 20, '#c0703a', 'rx="6" stroke="#7a4220" stroke-width="4"') + fretBand(-40, 40, -30, 18, '#7a4220', '#f2c230'), `translate(${hand[0]},${hand[1] - 20}) rotate(${o.jarRot ?? 0})`);
  if (P.includes('rope')) s += stroke(`M${handPositions(o)[0][0]},${handPositions(o)[0][1]} Q0,${handPositions(o)[0][1] + 40} ${hand[0]},${hand[1]}`, '#c9a35a', 10);
  if (P.includes('plate')) s += g(ell(0, 0, 80, 20, '#c0703a', 'stroke="#7a4220" stroke-width="4"') + ell(-25, -14, 26, 16, '#e8c66a') + ell(22, -14, 26, 16, '#f2d48a') + circ(0, -30, 14, '#d63a2f'), `translate(0,${o.pose === 'seated' ? -120 : -190})`);
  return s;
};

// ---- buildings + scene props ----
function volcano(x, y, s = 1, col = '#8a93b8', t = 0, smoke = false) {
  let v = path('M-560,0 L-120,-380 Q0,-420 120,-380 L560,0Z', col) + path('M-120,-380 Q0,-420 120,-380 L210,-300 L130,-280 L60,-320 L0,-270 L-70,-315 L-140,-280 L-210,-300Z', '#f5f3f7') + path('M0,-410 L560,0 L0,0Z', '#000', 'opacity=".08"');
  if (smoke) for (let i = 0; i < 4; i++) { const q = ((t * .12 + i / 4) % 1); v += circ(Math.sin(q * 6 + i) * 30 + q * 140, -420 - q * 380, 40 + q * 70, '#e9e2df', `opacity="${.75 * (1 - q)}"`); }
  return g(v, `translate(${x},${y}) scale(${s})`);
}
function shrine(x, y, w, h, col, roof) {
  let s = rect(-w / 2, -h, w, h, col, `stroke="${shade(col, -.3)}" stroke-width="5"`) + rect(-w * .22, -h * .62, w * .44, h * .62, '#2a1a14');
  s += rect(-w / 2 - 8, -h - 30, w + 16, 30, roof || '#f4f1ea', `stroke="${shade(roof || '#f4f1ea', -.3)}" stroke-width="4"`);
  for (let i = 0; i < 5; i++) s += rect(-w / 2 + i * w / 4.5, -h - 62, w / 9, 34, roof || '#f4f1ea', `stroke="${shade(roof || '#f4f1ea', -.3)}" stroke-width="3"`);
  return g(s, `translate(${x},${y})`);
}
// Templo Mayor: twin shrines (red Huitzilopochtli / blue Tlaloc), double stair
function pyramid(x, y, s = 1, o = {}) {
  let p = '';
  const tiers = 4, th = 120, w0 = 760;
  for (let i = 0; i < tiers; i++) {
    const w = w0 - i * 110, yy = -i * th;
    p += path(`M${-w / 2},${yy} L${-w / 2 + 26},${yy - th} L${w / 2 - 26},${yy - th} L${w / 2},${yy}Z`, '#ece0c6', 'stroke="#b8a47e" stroke-width="5"');
    p += rect(-w / 2 + 14, yy - 22, w - 28, 10, '#d1bf98');
    p += path(`M${w / 4},${yy} L${w / 2},${yy} L${w / 2 - 26},${yy - th} L${w / 4},${yy - th}Z`, '#000', 'opacity=".06"');
  }
  const topY = -tiers * th, sw = 260;
  p += path(`M${-sw / 2},0 L${-sw / 2 + 50},${topY} L${sw / 2 - 50},${topY} L${sw / 2},0Z`, '#d8c8a4', 'stroke="#a8946c" stroke-width="5"');
  for (let k = 1; k < 18; k++) { const yy = k * topY / 18, ww = sw / 2 - 50 * k / 18; p += stroke(`M${-ww},${yy} L${ww},${yy}`, '#b8a47e', 3); }
  p += stroke(`M0,0 L0,${topY}`, '#c9302c', 10);
  p += shrine(-120, topY, 170, 140, '#c9302c', '#f4f1ea') + shrine(120, topY, 170, 140, '#3d7ab8', '#f4f1ea');
  if (o.fires) p += PROPS.fire(-230, topY, .5, o.t || 0) + PROPS.fire(230, topY, .5, o.t || 0);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
// small single-stair temple (where the impersonator climbed alone)
function smallTemple(x, y, s = 1, o = {}) {
  let p = '';
  for (let i = 0; i < 3; i++) { const w = 560 - i * 120, yy = -i * 120; p += path(`M${-w / 2},${yy} L${-w / 2 + 24},${yy - 120} L${w / 2 - 24},${yy - 120} L${w / 2},${yy}Z`, o.col || '#cdbf9f', 'stroke="#8f8062" stroke-width="5"'); }
  p += path('M-90,0 L-50,-360 L50,-360 L90,0Z', '#b8aa88', 'stroke="#8f8062" stroke-width="5"');
  for (let k = 1; k < 12; k++) { const yy = -k * 30, ww = 90 - 40 * k / 12; p += stroke(`M${-ww},${yy} L${ww},${yy}`, '#8f8062', 3); }
  p += shrine(0, -360, 190, 150, '#7a3a2a', '#e8e1d4');
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function aztHouse(x, y, s = 1, col = '#f1ece1') {
  return g(rect(-120, -150, 240, 150, col, `stroke="${shade(col, -.25)}" stroke-width="5"`) + rect(-130, -168, 260, 22, shade(col, -.1)) + fretBand(-120, 120, -146, 22, '#c9302c', '#f2c230') + rect(-30, -90, 60, 90, '#5e3a24') + path('M-100,-168 Q-70,-210 -40,-168Z', '#4f8a5b'), `translate(${x},${y}) scale(${s})`);
}
function nopal(x, y, s = 1) {
  return g(ell(0, -60, 34, 60, '#5e9c4a', 'stroke="#3b6e2e" stroke-width="4"') + ell(-42, -130, 26, 44, '#6aae52', 'stroke="#3b6e2e" stroke-width="4" transform="rotate(-25 -42 -130)"') + ell(40, -125, 24, 42, '#6aae52', 'stroke="#3b6e2e" stroke-width="4" transform="rotate(25 40 -125)"') + circ(-48, -176, 8, '#e05a7a') + circ(46, -168, 8, '#e05a7a'), `translate(${x},${y}) scale(${s})`);
}
function waterBand(y0, y1, t, col = '#3f9aa0', col2 = '#7cc4c0') {
  let s = rect(-200, y0, W + 400, y1 - y0, col);
  const R = rng(5); for (let i = 0; i < 26; i++) { const x = ((R() * (W + 300) + t * 30 * (R() + .3)) % (W + 300)) - 150, y = y0 + 20 + R() * (y1 - y0 - 30); s += stroke(`M${x},${y} q20,-10 40,0 q20,10 40,0`, col2, 5, 'opacity=".7"'); }
  return s;
}
function torch(x, y, s, t) {
  const f = 1 + .15 * Math.sin(t * 15 + x) + .08 * Math.sin(t * 27);
  return g(rect(-10, 0, 20, 220, '#5e3a24') + path('M-40,0 L40,0 L28,40 L-28,40Z', '#7a4a2a') + ell(0, -40 * f, 34 * f, 60 * f, '#ff9a2e') + ell(0, -26, 18, 34 * f, '#ffe08a') + circ(0, -30, 170, '#ffb347', 'opacity=".12"'), `translate(${x},${y}) scale(${s})`);
}

PROPS.fire = (x, y, s, t) => {
  let f = '';
  for (let i = 0; i < 3; i++) { const k = 1 + .18 * Math.sin(t * 13 + i * 2); f += path(`M${-50 + i * 50 - 30},0 Q${-50 + i * 50 - 30},${-90 * k} ${-50 + i * 50},${-150 * k} Q${-50 + i * 50 + 30},${-90 * k} ${-50 + i * 50 + 30},0Z`, ['#e8452f', '#ff9a2e', '#e8452f'][i]); }
  f += path('M-35,0 Q-35,-60 0,-95 Q35,-60 35,0Z', '#ffe08a');
  f = stroke('M-80,10 L80,-10 M-80,-10 L80,10', '#5e3a24', 18) + f + circ(0, -60, 220, '#ffb347', 'opacity=".12"');
  return g(f, `translate(${x},${y}) scale(${s})`);
};
PROPS.canoe = (x, y, s = 1) => g(path('M-420,-60 Q-380,40 0,50 Q380,40 420,-60 Q0,-20 -420,-60Z', '#7a4a2a', 'stroke="#4a2a14" stroke-width="7"') + stroke('M-380,-40 Q0,0 380,-40', '#a0703f', 6), `translate(${x},${y}) scale(${s})`);
PROPS.brokenFlute = (x, y, rot, s = 1) => g(g(rect(-10, 0, 20, 90, '#b5653a', 'rx="8" stroke="#6e3a1c" stroke-width="4"') + path('M-12,88 L-4,104 L4,92 L12,106 L12,88Z', '#b5653a'), `rotate(${rot})`) + g(rect(-10, 0, 20, 90, '#b5653a', 'rx="8" stroke="#6e3a1c" stroke-width="4"') + path('M-12,2 L-4,-14 L4,-2 L12,-16 L12,2Z', '#b5653a'), `translate(40,30) rotate(${-rot * 1.4 + 70})`), `translate(${x},${y}) scale(${s})`);
PROPS.feast = (x, y, s = 1) => g(ell(0, 0, 330, 60, '#d8b26a', 'stroke="#a8823a" stroke-width="6"') + [[-210, '#e8c66a'], [-80, '#d63a2f'], [60, '#f2d48a'], [200, '#6aae52']].map(([px, c]) => ell(px, -10, 70, 22, '#c0703a', 'stroke="#7a4220" stroke-width="4"') + ell(px, -26, 46, 24, c)).join('') + g(path('M-30,-60 L30,-60 L24,0 L-24,0Z', '#7a4a2a') + ell(0, -60, 30, 8, '#4a2a14') + stroke('M-10,-70 q-8,-25 4,-45 M10,-70 q8,-25 -4,-45', '#f4f1ea', 4, 'opacity=".6"'), 'translate(0,-20)'), `translate(${x},${y}) scale(${s})`);
// crowd seen from behind, kneeling/bowing, Aztec hair + cloaks
PROPS.aztecCrowd = (t, o = {}) => {
  const R = rng(o.seed || 5); let s = '';
  const rows = o.rows || 2, per = o.per || 5, y0 = o.y ?? 1650;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const x = 60 + (i + (r % 2) * .5) * (W - 120) / (per - 1 + .5) + (R() - .5) * 30;
    const y = y0 + r * 150 + (R() - .5) * 20;
    const sc = (o.s ?? 1) * (1 + r * .18);
    const bow = o.bow ? clamp((t - (o.bowT ?? -99)) / .5) * 60 + Math.sin(t * 2 + i) * 4 : 0;
    const dance = o.dance ? Math.abs(Math.sin(t * 5 + i * 1.3)) * 30 : 0;
    const col = ['#f1ece1', '#2fa58f', '#d6702e', '#f1ece1', '#c9302c', '#e8b430'][Math.floor(R() * 6)];
    let p = path('M-120,140 Q-120,10 0,0 Q120,10 120,140Z', col, `stroke="${shade(col, -.25)}" stroke-width="4"`) + circ(80, 20, 16, shade(col, -.3));
    const hy = -70 + bow - dance;
    p += circ(0, hy, 78, '#1f1a1c');
    if (o.flowers && i % 2) p += azFlower(-40, hy - 50, 22, '#e05a7a') + azFlower(30, hy - 66, 20, '#f2c230');
    if (o.dance) p += stroke(`M-100,40 L${-150},${-80 - dance}`, col, 34) + stroke(`M100,40 L150,${-80 - dance}`, col, 34) + circ(-150, -80 - dance, 20, AZ_SKIN) + circ(150, -80 - dance, 20, AZ_SKIN);
    s += g(p, `translate(${x},${y + dance}) scale(${sc})`);
  }
  return s;
};

// ---- backgrounds ----
BG.tenoch = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#7fb2df'], [.55, '#f2d7ae'], [1, '#f6e6c6']]);
  s += sun(820 + px * .1, 330, 150, '#f6c64a') + cloud(260 + px * .15, 300, .9, '#fff6ea') + cloud(900 + px * .15, 560, .7, '#fff6ea');
  s += volcano(250 + px * .2, 960, .95, '#8a93b8', t, true) + volcano(850 + px * .2, 960, .75, '#9aa2c2');
  s += waterBand(930, 1090, t);
  if (o.field) {
    s += ground(1060, '#b9c46a', '#c9d47a');
    s += nopal(130 + px * .6, 1180, .9) + nopal(960 + px * .6, 1160, .8);
    return s;
  }
  s += pyramid((o.pyrX ?? 540) + px * .4, 1040, o.pyrS ?? .62, { t });
  s += aztHouse(90 + px * .5, 1060, .6) + aztHouse(990 + px * .5, 1060, .6, '#efe2c8') + aztHouse(240 + px * .5, 1075, .5, '#efe2c8') + aztHouse(840 + px * .5, 1075, .5);
  if (o.causeway) {
    s += path(`M440,1060 L640,1060 L1060,1920 L20,1920Z`, '#d9c39a', 'stroke="#a8946c" stroke-width="6"');
    for (let i = 0; i < 9; i++) { const k = Math.pow(i / 9, 1.6), yy = 1060 + k * 860, ww = 100 + k * 520; s += stroke(`M${540 - ww},${yy} L${540 + ww},${yy}`, '#b8a47e', 4); }
    s += waterBand(1090, 1920, t).replace(/<rect[^>]*>/, '') ;
  } else {
    s += ground(1080, '#d9c39a', '#e6d2aa');
    for (let i = 0; i < 7; i++) s += stroke(`M${-200 + i * 260},1085 L${-700 + i * 420},1920`, '#c4ab7e', 5, 'opacity=".7"');
    s += stroke('M-200,1300 L1280,1300 M-200,1580 L1280,1580', '#c4ab7e', 5, 'opacity=".7"');
  }
  return s;
};
BG.aztec_room = (t, o = {}) => {
  let s = sky([[0, o.night ? '#7a3a22' : '#e0823e'], [1, o.night ? '#4a1f14' : '#c4602c']]);
  s += fretBand(-200, W + 200, 140, 120, '#a8261f', '#f2c230') + rect(-200, 260, W + 400, 16, '#5e1a14');
  for (const x of [80, 1000]) s += rect(x - 50, 276, 100, 1030, shade(o.night ? '#7a3a22' : '#d0703a', -.12)) + rect(x - 60, 276, 120, 30, '#5e1a14');
  s += fretBand(-200, W + 200, 1180, 120, '#2f8f83', '#f1ece1');
  s += ground(1300, '#d8b26a') + stroke('M-200,1300 L1280,1300', '#8a6a35', 10);
  for (let i = 0; i < 9; i++) s += stroke(`M${-100 + i * 160},1300 L${-500 + i * 260},1920`, '#b8924a', 6, 'opacity=".6"');
  for (let i = 0; i < 6; i++) s += stroke(`M-200,${1380 + i * i * 22} L1280,${1380 + i * i * 22}`, '#b8924a', 5, 'opacity=".45"');
  if (o.torches !== false) s += torch(200, 900, 1, t) + torch(880, 900, 1, t);
  if (o.night) s += rect(-200, -200, W + 400, H + 400, '#160a20', 'opacity=".35"');
  return s;
};
BG.aztec_night = (t, o = {}) => {
  let s = sky([[0, '#141a3e'], [.6, '#2a2f62'], [1, '#4a3a6a']]);
  s += moon(840, 300, 90);
  const R = rng(2); for (let i = 0; i < 50; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += volcano(250, 980, .95, '#2c3364') + volcano(850, 980, .75, '#343b6e');
  s += pyramid(540, 1060, .62, { fires: true, t }).replace(/#ece0c6/g, '#8a7f96').replace(/#d8c8a4/g, '#7a7088').replace(/#d1bf98/g, '#776c86');
  s += ground(1060, '#5a4a5e', '#66566a');
  if (o.fires !== false) s += PROPS.fire(150, 1240, .9, t) + PROPS.fire(930, 1240, .9, t);
  s += particles(t, 'embers', 30, 8);
  return s;
};
BG.lake = (t, o = {}) => {
  let s = sky([[0, '#e78a5a'], [.55, '#f6c58e'], [1, '#f8e0b4']]);
  s += sun(540, 760, 210, '#f8e9b8', { rays: true, t, rayOp: .1 });
  s += volcano(220, 980, .8, '#a07a8a') + volcano(880, 980, .6, '#b08a96');
  if (o.temple) s += smallTemple(o.templeX ?? 800, 1010, .45, { col: '#c4a88a' });
  else s += pyramid(300, 1000, .22) + aztHouse(150, 1000, .25) + aztHouse(440, 1000, .25);
  s += waterBand(990, 1920, t, '#3f8f98', '#8cc8c4');
  return s;
};
BG.temple_steps = (t, o = {}) => {
  let s = sky([[0, '#5a6aa8'], [.5, '#e89a7a'], [1, '#f6d2a0']]);
  s += sun(540, 420, 170, '#f8e0a0', { rays: true, t, rayOp: .08 });
  s += volcano(160, 1000, .7, '#7a7aa0') + volcano(920, 1000, .6, '#8a88aa');
  // pyramid body + one long stair in close perspective
  s += path('M-200,1920 L180,700 L900,700 L1280,1920Z', '#cdbf9f', 'stroke="#8f8062" stroke-width="6"');
  for (let i = 0; i < 4; i++) { const y = 1000 + i * 260; s += rect(-200, y, W + 400, 14, '#b4a684'); }
  s += path('M240,1920 L400,700 L680,700 L840,1920Z', '#b8aa88', 'stroke="#8f8062" stroke-width="6"');
  for (let k = 0; k <= 16; k++) { const q = k / 16, y = 1920 - q * 1220, hw = lerp(300, 140, q); s += rect(540 - hw, y - 8, hw * 2, 16, '#9a8c6c'); }
  if (o.shrine) s += shrine(540, 700, 380, 260, '#7a3a2a', '#e8e1d4');
  if (o.flutes) { const R = rng(3); for (let i = 0; i < o.flutes; i++) s += PROPS.brokenFlute(380 + R() * 300, 1880 - i * 130, R() * 60 - 30, .8); }
  return s;
};

// =====================================================================
// Cast
// =====================================================================
const CAPTIVE = { outfit: 'tunic', robe: '#e8dcc4', belt: '#c9302c', hair: 'bob', skin: AZ_SKIN, hat: 'headband', pattern: 'none' };
const GOD = { outfit: 'aztec', robe: '#f1ece1', belt: '#2fa58f', hair: 'bob', skin: AZ_SKIN, hat: 'plume', paint: 1, garland: true, fret: '#c9302c', fret2: '#f2c230', pattern: 'none', props: ['flute'] };
const PLAY = { playing: true, hands: FLUTE_HANDS };

window.STORY = {
  title: 'The One-Year God',
  musicFlavor: 'generic',
  tail: 1.4,
  // Whisper stretches "are..." over the 1.6 s pause, so its caption would linger onto the title card: hide it there.
  hideCaptions: (t) => { const w = window.WORDS_DATA.words, i = w.findIndex(x => x.line === 2), j = w.findIndex(x => x.line === 3); return i > 0 && t >= w[i].start - .4 && t < w[j].start - .02; },
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: GOD,
    captive: CAPTIVE,
    priest: { outfit: 'tunic', robe: '#221d27', belt: '#b8302b', hair: 'long', hairColor: '#2c2733', skin: '#6a6070', hat: 'priest', skulls: true, pattern: 'none', noBlush: true },
    priest2: { outfit: 'tunic', robe: '#2c2530', belt: '#2f8f83', hair: 'long', hairColor: '#2c2733', skin: '#6a6070', pattern: 'none', noBlush: true },
    jaguar: { outfit: 'tunic', robe: '#e8a92c', belt: '#3a2416', hair: 'bob', skin: AZ_SKIN, hat: 'jaguar', spots: true, pattern: 'none', expr: 'angry', props: ['spear', 'shield'] },
    eagle: { outfit: 'tunic', robe: '#f1ece1', belt: '#c9302c', hair: 'bob', skin: AZ_SKIN, hat: 'eagle', fret: '#3d7ab8', pattern: 'none', expr: 'angry', props: ['spear'] },
    wife1: { outfit: 'aztec', robe: '#f4efe4', belt: '#e05a7a', hair: 'long', skin: AZ_SKIN, hat: 'flowercrown', fret: '#e05a7a', fret2: '#f4efe4', pattern: 'none' },
    wife2: { outfit: 'aztec', robe: '#f4efe4', belt: '#2fa58f', hair: 'long', skin: '#bd8656', hat: 'flowercrown', crownCols: ['#f2c230', '#f4f1ea'], fret: '#2fa58f', fret2: '#f4efe4', pattern: 'none' },
    wife3: { outfit: 'aztec', robe: '#f4efe4', belt: '#e8763a', hair: 'long', skin: '#d09a68', hat: 'flowercrown', crownCols: ['#e8763a', '#e05a7a'], fret: '#e8763a', fret2: '#f4efe4', pattern: 'none' },
    wife4: { outfit: 'aztec', robe: '#f4efe4', belt: '#7e57c2', hair: 'long', skin: '#c08a5a', hat: 'flowercrown', crownCols: ['#f4f1ea', '#7e57c2'], fret: '#7e57c2', fret2: '#f4efe4', pattern: 'none' },
    servant: { outfit: 'tunic', robe: '#f1ece1', belt: '#2fa58f', hair: 'bob', skin: '#bd8656', pattern: 'none', expr: 'happy' },
    next: { ...CAPTIVE, hair: 'short', skin: '#bf8a58', hat: 'headband', robe: '#e2d2b4' },
  },
  captions: { skip: ['The One-Year God'], red: ['you have to live one', 'so cooked', 'counting your days', 'to what', 'lost a battle', "You're perfect", 'paint you black', "you're a god", 'never leave', 'four beautiful wives', 'look away', 'Twenty days left', 'they leave', 'yourself', { p: 'Snap', all: true }, 'black stone knife', 'another prisoner', 'counting again', 'Toxcatl'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'The One-Year God-0.9',   // 'are...' alignment swallows the pause, so anchor to the title
    title: 'The One-Year God-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE ONE-YEAR GOD', halo: true, bg: '#6e1a1a', char: { ...GOD, ...PLAY, expr: 'worried' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
      { label: 'THE PLAGUE DIGGER', char: { outfit: 'rags', hair: 'short', expr: 'worried' } },
      { label: 'THE CHIMNEY KID', char: { outfit: 'rags', hair: 'curly', expr: 'scared', skin: '#b98a5e' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The One-Year God-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', ...PLAY, x: 540, y: 1150, s: 1.0, expr: 'worried',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace', playing: false, hands: undefined }] }],
      overlays: [{ type: 'title', lines: ['THE ONE-YEAR', 'GOD'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'A whole city is bowing', bg: 'tenoch', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [{ id: 'hero', ...PLAY, x: 540, y: 1330, s: .8, expr: 'worried', keys: [{ at: 'anything', expr: 'happy', playing: false, hands: undefined, pose: 'armsUp' }] }],
      front: (t, lt, sh) => PROPS.aztecCrowd(t, { rows: 2, per: 5, y: 1640, bow: true, bowT: sh.R('bowing'), s: .95, flowers: true }),
      sfx: [{ at: 'bowing', name: 'gong', gain: -8 }, { at: 'anything', name: 'sparkle', gain: -6 }],
    },
    { at: 'But an old priest', bg: 'aztec_room', bgo: { night: true },
      cam: { s0: 1.15, s1: 1.25, oy: 1100 },
      actors: [
        { id: 'priest', x: 330, y: 1880, s: 1.5, expr: 'smug', z: 2 },
        { id: 'hero', x: 820, y: 1800, s: 1.2, expr: 'neutral', look: -1, z: 1, keys: [{ at: 'to what', expr: 'scared' }, { at: 'to what', fx: 'hop', dur: .3, amp: 25 }] }],
      overlays: [{ type: 'day', at: 'counting', from: 1, to: 300, countDur: 1.4, x: 540, y: 150 }],
      sfx: [{ at: 'to what', name: 'uhoh', gain: -8 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'The Aztec Empire', bg: 'tenoch', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.07, oy: 1000 },
      overlays: [{ type: 'location', title: 'AZTEC EMPIRE', sub: 'AROUND 1500 AD', y: 170 }],
      front: (t) => PROPS.aztecCrowd(t, { rows: 1, per: 6, y: 1800, s: .8, seed: 3 }),
    },
    { at: "You're a young warrior", bg: 'tenoch', bgo: { field: true },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'captive', x: 400, y: 1760, s: 1.4, expr: 'happy', pose: 'hips', keys: [{ at: 'lost', expr: 'shocked', pose: 'armsUp' }] },
        { id: 'jaguar', x: 1400, y: 1760, s: 1.4, flip: true, keys: [{ at: 'lost', x: 830, dur: .3, ease: 'out' }] }],
      sfx: [{ at: 'lost$', name: 'boom', gain: -6 }],
    },
    { at: 'They drag you', bg: 'tenoch', bgo: { causeway: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [
        { id: 'eagle', x: 700, y: 1600, s: 1.0, props: ['spear'], z: 1 },
        { id: 'captive', x: 400, y: 1820, s: 1.25, expr: 'scared', pose: 'pray', z: 2, keys: [{ at: 0.1, fx: 'hop', dur: .3, amp: 20 }, { at: 0.8, fx: 'hop', dur: .3, amp: 20 }] }],
      front: (t, lt) => stroke(`M${400 + 0},${1820 - 1.25 * 230} Q560,${1600 - 260} ${700 + 1.0 * 110},${1600 - 1.0 * 125}`, '#c9a35a', 9),
      sfx: [{ at: 'giant city', name: 'whoosh', gain: -6 }],
    },
    { at: 'The priests check your teeth', bg: 'aztec_room',
      cam: { s0: 1.3, s1: 1.4, oy: 900 },
      actors: [
        { id: 'priest2', x: 130, y: 1780, s: 1.4, expr: 'neutral', look: 1, z: 2 },
        { id: 'captive', hat: null, x: 560, y: 1760, s: 1.45, expr: 'grimace', z: 1, keys: [{ at: 'Your skin', expr: 'worried', fx: 'squash', dur: .3 }, { at: 'whole body', expr: 'shocked', fx: 'spin', dur: .5 }] },
        { id: 'priest', x: 980, y: 1780, s: 1.4, flip: true, expr: 'neutral', look: -1, z: 2 }],
      sfx: [{ at: 'teeth', name: 'pop_hi', gain: -6 }, { at: 'Your skin', name: 'pop', gain: -6 }, { at: 'whole body', name: 'whoosh_fast', gain: -4 }],
    },
    { at: 'Not one scar', bg: 'sunvoid', bgo: { top: '#2f6b6a', bot: '#123a3a', sunCol: '#e8b430' },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'captive', hat: null, x: 540, y: 1700, s: 1.45, expr: 'worried', keys: [{ at: 'perfect', expr: 'smug', pose: 'hips' }, { at: 'perfect', fx: 'hop', dur: .35, amp: 40 }] }],
      particles: [{ kind: 'sparkles', n: 22, seed: 5 }],
      overlays: [{ type: 'label', at: 'perfect', text: '100% PERFECT', size: 120, y: 170 }],
      sfx: [{ at: 'perfect$', name: 'ding', gain: -4 }],
    },
    { at: 'So they wash you', bg: 'aztec_room',
      cam: { s0: 1.1, s1: 1.16, oy: 1000 },
      actors: [
        { id: 'servant', x: 230, y: 1860, s: 1.3, pose: 'swing', props: ['jar'], jarRot: 0, keys: [{ at: 'wash', jarRot: 70, dur: .3 }, { at: 'paint', jarRot: 0, props: [], pose: 'stand', dur: .2 }] },
        { id: 'captive', hat: null, x: 560, y: 1820, s: 1.4, expr: 'grimace', paint: 0, keys: [{ at: 'paint you black', paint: 1, expr: 'shocked' }] },
        { id: 'priest', x: 900, y: 1860, s: 1.3, flip: true, expr: 'smug', pose: 'swing', props: ['brush'] }],
      front: (t, lt, sh) => {
        const t0 = sh.R('wash'), t1 = sh.R('paint');
        if (t < t0 || t > t1) return '';
        let s = ''; for (let i = 0; i < 8; i++) { const q = ((t - t0) * 2.2 + i / 8) % 1; s += circ(430 + q * 90 + Math.sin(i) * 20, 1180 + q * 300, 12, '#8fd3ff', `opacity="${1 - q}"`); }
        return s;
      },
      overlays: [{ type: 'flash', at: 'black', dur: .2, color: '#000', op: .6 }],
      sfx: [{ at: 'wash', name: 'squish', gain: -6 }, { at: 'black$', name: 'slash', gain: -6 }],
    },
    { at: 'They put flowers in your hair', bg: 'aztec_room',
      cam: { s0: 1.05, s1: 1.12, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.45, expr: 'shocked', hat: null, garland: false, props: [],
        keys: [{ at: 'flowers', hat: 'plume', garland: true, expr: 'worried' }, { at: 'flowers', fx: 'squash', dur: .3 }, { at: 'flute', props: ['flute'], pose: 'hold', expr: 'neutral' }, { at: 'flute', fx: 'hop', dur: .3, amp: 25 }] }],
      particles: [{ kind: 'petals', n: 30, seed: 12 }],
      sfx: [{ at: 'flowers', name: 'sparkle', gain: -4 }, { at: 'flute', name: 'pop' }],
    },
    { at: 'The old priest says', bg: 'aztec_room', bgo: { night: true },
      cam: { s0: 1.3, s1: 1.38, oy: 950 },
      actors: [
        { id: 'priest', x: 380, y: 1760, s: 1.5, expr: 'happy', talk: true, keys: [{ at: 'play$', talk: false, expr: 'smug' }] },
        { id: 'hero', x: 860, y: 1800, s: 1.3, expr: 'worried', look: -1, pose: 'hold' }],
      overlays: [{ type: 'bubble', at: 'learn', until: 'You ask', text: 'LEARN<br>TO PLAY.', x: 330, y: 700 }],
    },
    { at: 'You ask why', bg: 'aztec_room', bgo: { night: true },
      cam: { s0: 1.25, s1: 1.32, oy: 950 },
      actors: [{ id: 'hero', x: 560, y: 1880, s: 1.55, expr: 'worried', pose: 'hold', talk: true, keys: [{ at: 'why$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'why', text: 'WHY?', x: 560, y: 760 }],
    },
    { at: 'He just smiles', bg: 'aztec_room', bgo: { night: true }, music: 'dark',
      cam: { s0: 1.45, s1: 1.6, oy: 900 },
      actors: [{ id: 'priest', x: 540, y: 1760, s: 1.55, expr: 'neutral', keys: [{ at: 'smiles', expr: 'happy' }] }],
      sfx: [{ at: 'smiles', name: 'uhoh', gain: -8 }],
    },
    { at: 'Now you walk the streets', bg: 'tenoch', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'hero', ...PLAY, x: 300, y: 1760, s: 1.3, expr: 'serene', keys: [{ at: 0.1, x: 560, dur: 2.2, ease: 'linear' }] },
        { id: 'jaguar', x: -100, y: 1720, s: 1.1, z: 0, keys: [{ at: 0.1, x: 160, dur: 2.2, ease: 'linear' }] }],
      particles: [{ kind: 'petals', n: 16, seed: 7 }],
    },
    { at: 'And everyone kneels', bg: 'tenoch',
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [{ id: 'hero', ...PLAY, x: 540, y: 1360, s: .78, expr: 'shocked' }],
      front: (t, lt, sh) => PROPS.aztecCrowd(t, { rows: 2, per: 5, y: 1620, bow: true, bowT: sh.R('kneels'), s: 1, seed: 11 }),
      sfx: [{ at: 'kneels', name: 'gong', gain: -8 }, { at: 'dirt', name: 'thud', gain: -8 }],
    },
    { at: "They think you're a god", bg: 'sunvoid', bgo: { top: '#7a2a1a', bot: '#3a0f0a', sunCol: '#e8b430' }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => rays(540, 820, '#fff3c4', 18, .12, t),
      actors: [{ id: 'hero', x: 540, y: 1720, s: 1.45, expr: 'happy', pose: 'armsUp', keys: [{ at: 'god', fx: 'hop', dur: .4, amp: 50 }] }],
      particles: [{ kind: 'sparkles', n: 26, seed: 4 }],
      sfx: [{ at: 'god', name: 'fanfare', gain: -4 }],
    },
    { at: 'You eat like a king', bg: 'aztec_room',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.35, pose: 'chew', chew: true, props: ['plate'], expr: 'happy' }],
      front: (t) => PROPS.feast(540, 1820, 1.2),
      sfx: [{ at: 'eat', name: 'squish', gain: -8 }],
    },
    { at: 'You get eight servants', bg: 'aztec_room',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        ...[0, 1, 2, 3].map(i => ({ id: 'servant', x: 110 + i * 120, y: 1640 + (i % 2) * 40, s: .9, seed: i, skin: ['#bd8656', '#c68f5e', '#b07a4a', '#d09a68'][i], z: 0, opacity: 0, keys: [{ at: 'eight', opacity: 1, dur: .15 }, { at: 'eight', fx: 'hop', dur: .3, amp: 30 }] })),
        ...[0, 1, 2, 3].map(i => ({ id: 'servant', x: 610 + i * 120, y: 1640 + ((i + 1) % 2) * 40, s: .9, seed: i + 4, skin: ['#c08a5a', '#bd8656', '#d09a68', '#b07a4a'][i], z: 0, opacity: 0, keys: [{ at: 'servants', opacity: 1, dur: .15 }, { at: 'servants', fx: 'hop', dur: .3, amp: 30 }] })),
        { id: 'hero', x: 540, y: 1840, s: 1.15, expr: 'smug', pose: 'hips', z: 5 }],
      overlays: [{ type: 'label', at: 'eight', text: 'x8 SERVANTS', size: 120, y: 170 }],
    },
    { at: "But there's one rule", bg: 'aztec_room', bgo: { night: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'jaguar', x: 190, y: 1820, s: 1.25, z: 1 },
        { id: 'eagle', x: 890, y: 1820, s: 1.25, flip: true, z: 1 },
        { id: 'hero', x: 540, y: 1760, s: 1.3, expr: 'worried', pose: 'hold', z: 2, keys: [{ at: 'never leave', expr: 'scared' }, { at: 'never leave', fx: 'shake', dur: .4 }] }],
      overlays: [{ type: 'poster', at: 'You can', lines: [['YOU CAN', 'w'], ['NEVER LEAVE', 'r']], y: 130 }],
      sfx: [{ at: 'never leave$', name: 'boom', gain: -6 }],
    },
    { at: 'Months go by', bg: 'aztec_night', bgo: { fires: false }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', ...PLAY, x: 540, y: 1760, s: 1.3, expr: 'sleep', pose: 'stand' }],
      overlays: [{ type: 'day', at: 'Months', from: 20, to: 300, countDur: 1.2, y: 150 }],
    },
    { at: 'And the old priest keeps counting', bg: 'aztec_room', bgo: { night: true },
      cam: { s0: 1.35, s1: 1.45, oy: 950 },
      actors: [{ id: 'priest', x: 540, y: 1770, s: 1.5, expr: 'smug', pose: 'point', keys: [{ at: 'counting', fx: 'nod', dur: .6 }] }],
      overlays: [{ type: 'day', at: 'keeps', from: 300, to: 345, countDur: 1.0, y: 150 }],
    },
    { at: 'Then he brings you four', bg: 'aztec_room', music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'wife1', x: 140, y: 1720, s: 1.0, expr: 'happy', z: 1 },
        { id: 'wife2', x: 330, y: 1790, s: 1.05, expr: 'happy', z: 2 },
        { id: 'wife3', x: 750, y: 1790, s: 1.05, expr: 'happy', z: 2 },
        { id: 'wife4', x: 940, y: 1720, s: 1.0, expr: 'happy', z: 1 },
        { id: 'hero', x: 540, y: 1860, s: 1.2, expr: 'shocked', z: 3, keys: [{ at: 'beautiful', expr: 'happy' }, { at: 'wives', fx: 'hop', dur: .35, amp: 40 }] }],
      particles: [{ kind: 'petals', n: 30, seed: 3 }],
      sfx: [{ at: 'wives', name: 'sparkle', gain: -4 }],
    },
    { at: 'You ask them', bg: 'aztec_room', bgo: { night: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [
        { id: 'wife2', x: 160, y: 1860, s: 1.25, expr: 'neutral', look: 1, keys: [{ at: 'look away', expr: 'sad', look: -1, flip: true }] },
        { id: 'wife3', x: 920, y: 1860, s: 1.25, flip: true, expr: 'neutral', look: -1, keys: [{ at: 'look away', expr: 'sad', look: 1, flip: false }] },
        { id: 'hero', x: 540, y: 1820, s: 1.3, expr: 'happy', talk: true, keys: [{ at: 'end$', talk: false }, { at: 'look away', expr: 'worried' }] }],
      overlays: [{ type: 'bubble', at: 'what happens', until: 'And they look', text: 'WHAT HAPPENS<br>AT THE END?', x: 540, y: 620 }],
      sfx: [{ at: 'look away', name: 'sad', gain: -6 }],
    },
    { at: 'Twenty days left', bg: 'aztec_night', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1500, s: .9, expr: 'worried', pose: 'armsUp' }],
      front: (t) => PROPS.aztecCrowd(t, { rows: 2, per: 5, y: 1650, dance: true, s: .9, flowers: true, seed: 6 }),
      overlays: [{ type: 'poster', at: 'Twenty', lines: [['20', 'r'], ['DAYS LEFT', 'w']], sizes: [190, 110], y: 120 }],
      sfx: [{ at: 'parties', name: 'fanfare', gain: -6 }],
    },
    { at: 'Then they row you', bg: 'lake', capY: 1720, music: 'dark', trans: 'fade', transDur: .5,
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      back: (t) => PROPS.canoe(540, 1500 + Math.sin(t * 2) * 6, 1.0),
      actors: [
        { id: 'servant', x: 230, y: 1480, s: .75, pose: 'swing', expr: 'neutral', z: 1 },
        { id: 'wife1', x: 380, y: 1470, s: .7, expr: 'sad', z: 1 },
        { id: 'hero', x: 560, y: 1490, s: .85, expr: 'worried', pose: 'hold', z: 2 },
        { id: 'wife3', x: 730, y: 1470, s: .7, expr: 'sad', z: 1 },
        { id: 'servant', x: 870, y: 1480, s: .75, flip: true, pose: 'swing', expr: 'neutral', z: 1 }],
      front: (t) => g(path('M-420,-60 Q-380,40 0,50 Q380,40 420,-60 L380,-10 Q0,20 -380,-10Z', '#7a4a2a', 'stroke="#4a2a14" stroke-width="7"'), `translate(540,${1500 + Math.sin(t * 2) * 6})`) + waterBand(1520, 1600, t, '#3f8f98', '#8cc8c4').replace(/<rect[^>]*>/, ''),
      sfx: [{ at: 'row', name: 'whoosh', gain: -10 }],
    },
    { at: 'Your wives hug you goodbye', bg: 'lake', bgo: { temple: true, templeX: 900 },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'wife1', x: 200, y: 1800, s: 1.1, expr: 'sad', pose: 'hold', keys: [{ at: 'And they leave', x: -300, dur: .7, flip: true }] },
        { id: 'wife2', x: 360, y: 1880, s: 1.15, expr: 'sad', pose: 'hold', keys: [{ at: 'And they leave', x: -200, dur: .8, flip: true }] },
        { id: 'hero', x: 560, y: 1840, s: 1.25, expr: 'sad', z: 5, keys: [{ at: 'leave', expr: 'scared' }] },
        { id: 'wife3', x: 760, y: 1880, s: 1.15, flip: true, expr: 'sad', pose: 'hold', keys: [{ at: 'And they leave', x: 1300, dur: .8, flip: false }] },
        { id: 'wife4', x: 910, y: 1800, s: 1.1, flip: true, expr: 'sad', pose: 'hold', keys: [{ at: 'And they leave', x: 1400, dur: .7, flip: false }] }],
      sfx: [{ at: 'leave', name: 'whoosh', gain: -6 }],
    },
    { at: "Now it's just you", bg: 'lake', bgo: { temple: true, templeX: 540 }, music: null,
      cam: { s0: 1.0, s1: 1.15, oy: 1000 },
      back: (t) => path('M-200,1480 Q540,1380 1280,1480 L1280,1920 L-200,1920Z', '#e2cc98', 'stroke="#b8a47e" stroke-width="8"'),
      actors: [{ id: 'hero', x: 540, y: 1600, s: .55, expr: 'worried', lookY: -1 }],
    },
    { at: 'Nobody grabs you', bg: 'temple_steps', music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.3, expr: 'worried', lookY: -1, keys: [{ at: 'climb', y: 1700, s: 1.15, dur: 1.0 }, { at: 'climb', fx: 'hop', dur: .3, amp: 30 }] }],
    },
    { at: 'On every step', bg: 'temple_steps',
      cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1660, s: 1.25, expr: 'sad', pose: 'hold', keys: [{ at: 'snap', fx: 'shake', dur: .3, amp: 10 }, { at: 'snap', props: [], expr: 'grimace' }] }],
      front: (t, lt, sh) => t > sh.R('snap') ? PROPS.brokenFlute(560, 1660 - 1.25 * 170 + clamp((t - sh.R('snap')) / .5) * 300, (t - sh.R('snap')) * 200, 1.2) : '',
      sfx: [{ at: 'snap', name: 'slash', gain: -4 }],
    },
    { at: 'Snap Snap', bg: 'temple_steps', bgo: { flutes: 3 },
      cam: { s0: 1.0, s1: 1.04 },
      camKeys: [{ at: 'Snap Snap$-0.25', s: 1.12, dur: .12 }, { at: 'Snap Snap Snap$-0.25', s: 1.24, dur: .12 }],
      actors: [{ id: 'hero', x: 540, y: 1500, s: .95, expr: 'grimace', pose: 'hold', props: [],
        keys: [{ at: 0, fx: 'shake', dur: .25 }, { at: 'Snap Snap$-0.25', y: 1360, s: .85, dur: .15 }, { at: 'Snap Snap$-0.25', fx: 'shake', dur: .25 }, { at: 'Snap Snap Snap$-0.25', y: 1220, s: .75, dur: .15 }, { at: 'Snap Snap Snap$-0.25', fx: 'shake', dur: .25 }] }],
      shakes: [{ at: 0, amp: 12, dur: .2 }, { at: 'Snap Snap$-0.25', amp: 12, dur: .2 }, { at: 'Snap Snap Snap$-0.25', amp: 14, dur: .2 }],
      sfx: [{ at: 0, name: 'slash', gain: -4 }, { at: 'Snap Snap$-0.25', name: 'slash', gain: -4 }, { at: 'Snap Snap Snap$-0.25', name: 'slash', gain: -3 }],
    },
    { at: 'At the top', bg: 'sunvoid', capY: 1760, bgo: { top: '#5a1010', bot: '#1a0505', sunCol: '#c9302c' }, music: 'dark',
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      back: (t) => smallTemple(540, 2050, 1.4, { col: '#6a4a40' }),
      actors: [
        { id: 'hero', x: 300, y: 1560, s: .95, expr: 'scared', look: 1 },
        { id: 'priest', x: 760, y: 1560, s: 1.05, flip: true, expr: 'happy', pose: 'hold', keys: [{ at: 'black stone knife', props: ['knife'], pose: 'swing', expr: 'smug' }] }],
      overlays: [{ type: 'flash', at: 'knife$+0.15', dur: .35, color: '#fff', op: .9 }],
      sfx: [{ at: 'knife$', name: 'slash', gain: -4 }, { at: 'knife$+0.15', name: 'boom', gain: -3 }],
    },

    // ---------------- THE CYCLE ----------------
    { at: 'And back in the city', bg: 'tenoch', music: 'mischief', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'next', x: 540, y: 1780, s: 1.35, expr: 'scared', pose: 'pray', keys: [{ at: 'prisoner', expr: 'shocked', pose: 'stand' }] },
        { id: 'jaguar', x: 170, y: 1740, s: 1.15 },
        { id: 'eagle', x: 910, y: 1740, s: 1.15, flip: true }],
      sfx: [{ at: 'another', name: 'pop', gain: -6 }],
    },
    { at: 'Flowers in his hair', bg: 'aztec_room',
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [{ id: 'hero', ...GOD, skin: '#bf8a58', hair: 'short', x: 540, y: 1800, s: 1.45, expr: 'happy', props: [], pose: 'stand',
        keys: [{ at: 'flute', props: ['flute'], pose: 'hold' }, { at: 'flute', fx: 'hop', dur: .3, amp: 30 }] }],
      particles: [{ kind: 'petals', n: 26, seed: 8 }],
      sfx: [{ at: 'Flowers', name: 'sparkle', gain: -6 }, { at: 'flute', name: 'pop' }],
    },
    { at: 'And the old priest starts counting', bg: 'aztec_room', bgo: { night: true }, music: 'dark',
      cam: { s0: 1.35, s1: 1.5, oy: 950 },
      actors: [{ id: 'priest', x: 540, y: 1770, s: 1.5, expr: 'smug', keys: [{ at: 'again', expr: 'happy' }] }],
      overlays: [{ type: 'day', at: 'counting', from: 365, to: 1, countDur: .6, y: 150 }],
      sfx: [{ at: 'again', name: 'gong', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'lake', bgo: { temple: true, templeX: 540 }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.2, oy: 1000 },
    },
    { at: 'Just look up', bg: 'tenoch', capY: 1720,
      cam: { s0: 1.2, s1: 1.32, oy: 1100 },
      actors: [{ id: 'hero', ...PLAY, skin: '#bf8a58', hair: 'short', x: 540, y: 1700, s: 1.4, expr: 'serene',
        keys: [{ at: 'Toxcatl$+0.35', expr: 'scared', playing: false, hands: undefined }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'TOXCATL', typeDur: .9, y: 140 }],
      sfx: [{ at: 'Toxcatl$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
