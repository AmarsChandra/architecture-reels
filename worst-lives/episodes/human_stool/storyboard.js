// THE HUMAN STOOL (Emperor Valerian, captured by Shapur I in 260 AD) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).

// =====================================================================
// Episode-specific art: Roman Empire + Sasanian Persia (3rd century AD)
// =====================================================================

// ---------- hats ----------
const _hs_hat = hat;
hat = (o, r) => {
  if (o.hat === 'laurel') { // gold laurel wreath
    let s = '';
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const a = Math.PI * (1.5 + side * (.12 + i * .085));
      const x = Math.cos(a) * r * .98, y = Math.sin(a) * r * .98 - r * .05;
      const rot = a * 180 / Math.PI + 90 + side * 25;
      s += g(ell(0, 0, r * .2, r * .085, '#f2c230', 'stroke="#b88a12" stroke-width="4"'), `translate(${x},${y}) rotate(${rot})`);
    }
    return s + circ(0, -r * 1.0, r * .09, '#d63a2f', 'stroke="#b88a12" stroke-width="3"');
  }
  if (o.hat === 'sasanian') { // Shapur's crenellated crown + korymbos (silk-wrapped hair globe) + ribbons
    const t = o.t || 0, fl = Math.sin(t * 3) * 6;
    let s = '';
    s += stroke(`M${-r * .8},${-r * .6} Q${-r * 1.3},${-r * .3 + fl} ${-r * 1.55},${r * .1 + fl}`, '#e8eef5', 16) + stroke(`M${r * .8},${-r * .6} Q${r * 1.3},${-r * .3 - fl} ${r * 1.55},${r * .1 - fl}`, '#e8eef5', 16);
    s += circ(0, -r * 1.62, r * .52, '#7b3a8a', 'stroke="#4e1f5c" stroke-width="5"');
    for (const [dx, dy] of [[-.25, -1.75], [.2, -1.85], [.3, -1.45], [-.2, -1.4], [0, -2.0]]) s += circ(r * dx, r * dy, r * .06, '#f2c230');
    s += path(`M${-r * .82},${-r * .45} L${-r * .82},${-r * .98} L${-r * .55},${-r * .98} L${-r * .55},${-r * 1.18} L${-r * .2},${-r * 1.18} L${-r * .2},${-r * .98} L${r * .2},${-r * .98} L${r * .2},${-r * 1.18} L${r * .55},${-r * 1.18} L${r * .55},${-r * .98} L${r * .82},${-r * .98} L${r * .82},${-r * .45} Z`, '#f2c230', 'stroke="#b88a12" stroke-width="5"');
    s += rect(-r * .86, -r * .6, r * 1.72, r * .16, '#d63a2f', 'rx="5"') + circ(0, -r * .78, r * .1, '#2e9a9a', 'stroke="#b88a12" stroke-width="3"');
    return s;
  }
  if (o.hat === 'galea') { // Roman legionary helmet with red crest
    return path(`M${-r * 1.06},${-r * .1} Q${-r * 1.08},${-r * 1.12} 0,${-r * 1.14} Q${r * 1.08},${-r * 1.12} ${r * 1.06},${-r * .1} Z`, '#c9ccd4', 'stroke="#6b7682" stroke-width="5"')
      + rect(-r * 1.12, -r * .42, r * 2.24, r * .14, '#a8752f', 'rx="5"')
      + path(`M${-r * 1.0},${-r * .3} L${-r * 1.05},${r * .35} L${-r * .78},${r * .3} L${-r * .8},${-r * .3}Z`, '#b0b4bc', 'stroke="#6b7682" stroke-width="4"')
      + path(`M${r * 1.0},${-r * .3} L${r * 1.05},${r * .35} L${r * .78},${r * .3} L${r * .8},${-r * .3}Z`, '#b0b4bc', 'stroke="#6b7682" stroke-width="4"')
      + rect(-r * .06, -r * 1.36, r * .12, r * .26, '#6b7682')
      + path(`M${-r * .75},${-r * 1.3} Q0,${-r * 1.75} ${r * .75},${-r * 1.3} L${r * .7},${-r * 1.15} Q0,${-r * 1.45} ${-r * .7},${-r * 1.15}Z`, '#d63a2f', 'stroke="#8e1f1b" stroke-width="4"');
  }
  if (o.hat === 'pcap') { // Persian soldier's soft cap, tip flopping forward
    const c = o.capColor || '#e0a92e';
    return path(`M${-r * 1.0},${-r * .2} Q${-r * 1.05},${-r * 1.2} ${-r * .1},${-r * 1.3} Q${r * .6},${-r * 1.45} ${r * .55},${-r * 1.0} Q${r * .9},${-r * 1.0} ${r * 1.0},${-r * .2} Z`, c, `stroke="${shade(c, -.3)}" stroke-width="5"`)
      + rect(-r * 1.05, -r * .36, r * 2.1, r * .16, shade(c, -.3), 'rx="6"');
  }
  return _hs_hat(o, r);
};

// ---------- hair ----------
const _hs_hairBack = hairBack;
hairBack = (o, r) => {
  if (o.hair === 'persian') { // big curly bunches at the sides and back
    const c = o.hairColor || '#1f1a1c'; let s = '';
    for (const sx of [-1, 1]) for (const [dx, dy, rr] of [[1.0, -.1, .34], [1.05, .3, .36], [.95, .7, .34], [.7, .95, .3]]) s += circ(sx * r * dx, r * dy, r * rr, c);
    return s;
  }
  return _hs_hairBack(o, r);
};
const _hs_hairFront = hairFront;
hairFront = (o, r) => {
  if (o.hair === 'persian') {
    const c = o.hairColor || '#1f1a1c';
    let s = path(`M${-r * 1.02},${-r * .1} A${r * 1.02},${r * 1.02} 0 0 1 ${r * 1.02},${-r * .1} Q${r * .6},${-r * .5} 0,${-r * .55} Q${-r * .6},${-r * .5} ${-r * 1.02},${-r * .1} Z`, c);
    for (let i = 0; i < 7; i++) s += circ(-r * .75 + i * r * .25, -r * .52 - Math.sin(i / 6 * Math.PI) * r * .2, r * .16, c);
    return s;
  }
  return _hs_hairFront(o, r);
};

// ---------- beards ----------
const _hs_beard = beard;
beard = (o, r) => {
  const c = o.hairColor || '#1f1a1c';
  if (o.beard === 'persian') { // long curled royal beard + moustache
    let s = path(`M${-r * .82},${r * .2} Q${-r * .75},${r * 1.4} 0,${r * 1.75} Q${r * .75},${r * 1.4} ${r * .82},${r * .2} Q${r * .35},${r * .85} 0,${r * .82} Q${-r * .35},${r * .85} ${-r * .82},${r * .2}Z`, c);
    for (let i = 0; i < 5; i++) s += circ(-r * .5 + i * r * .25, r * 1.45 + Math.sin(i / 4 * Math.PI) * r * .25, r * .17, c);
    for (let i = 0; i < 3; i++) s += stroke(`M${-r * .4 + i * r * .4},${r * 1.0} q${r * .08},${r * .15} 0,${r * .3}`, '#3a3438', 4);
    s += path(`M0,${r * .3} Q${-r * .45},${r * .18} ${-r * .8},${r * .55} Q${-r * .4},${r * .42} 0,${r * .42} Q${r * .4},${r * .42} ${r * .8},${r * .55} Q${r * .45},${r * .18} 0,${r * .3}Z`, c);
    return s;
  }
  return _hs_beard(o, r);
};

// ---------- the kneeling "stool" (side view, facing right; origin = ground under the body) ----------
// The back is flat at y = -285 (unscaled), so a standing actor can be placed on it.
function stoolMan(o) {
  const robe = o.robe || '#f1ece1', robe2 = o.robe2 || '#6b2a7a', skin = o.skin || SKIN, t = o.t || 0;
  const sag = (o.sag || 0) * 30, br = Math.sin(t * 2.4) * 3;
  let s = ell(-20, 0, 300, 24, '#000', 'opacity=".18"');
  // far limbs (darker)
  s += stroke('M-120,-190 L-110,-30 L-280,-22', shade(robe, -.25), 62) + ell(-300, -16, 34, 16, '#2a1d17');
  s += arm([80, -215], [70, -16], shade(robe, -.2), shade(skin, -.15), 36);
  // torso (a flat back for a step)
  s += path(`M-215,${-200} Q-225,${-288 + sag} -150,${-288 + sag + br} L110,${-288 + br} Q175,${-285} 175,${-215} Q170,-150 110,-145 L-160,-140 Q-215,-140 -215,-200Z`, robe, `stroke="${shade(robe, -.28)}" stroke-width="6"`);
  s += stroke(`M-150,${-284 + sag} Q-40,-215 60,-150`, robe2, 26) + path('M-200,-210 Q-60,-170 100,-150 L110,-145 L-160,-140 Q-215,-140 -215,-200Z', '#000', 'opacity=".07"');
  // near limbs
  s += stroke('M-150,-185 L-150,-28 L-330,-22', robe, 66) + stroke('M-150,-185 L-150,-28 L-330,-22', shade(robe, -.28), 66, 'opacity=".0"') + ell(-345, -16, 36, 17, '#2a1d17');
  s += stroke('M-150,-80 L-150,-28', shade(robe, -.2), 4, 'opacity=".5"');
  s += arm([130, -210], [140, -16], robe, skin, 38);
  // head
  s += g(head({ ...o, skin, look: o.look ?? 1, lookY: o.lookY ?? 0 }), `translate(245,${-255 + (o.headDY || 0)}) rotate(${o.headRot || 0}) scale(1.05)`);
  return s;
}
const KNEEL = (extra = {}) => ({
  custom: (st, t) => g(stoolMan({ ...st, t }), `translate(${st.x},${st.y}) rotate(${st.rot || 0}) scale(${(st.s ?? 1) * (st.sx ?? 1) * (st.flip ? -1 : 1)},${(st.s ?? 1) * (st.sy ?? 1)})`, st.opacity !== undefined ? `opacity="${st.opacity}"` : ''),
  ...extra,
});

// ---------- horse (side view, facing right; o.part 'back' | 'front' | undefined = all) ----------
function hsHorse(x, y, s = 1, t = 0, o = {}) {
  const col = o.col || '#f1ece1', ln = o.line || '#a89c86', mane = o.mane || '#3a2a22';
  const nod = Math.sin(t * 2) * 4, step = o.walk ? Math.sin(t * 9) * 14 : 0;
  let h = '';
  if (o.part !== 'front') {
    for (const [lx, ph] of [[-170, 0], [-110, 1], [120, 1], [180, 0]]) {
      const sw = ph ? step : -step;
      h += g(rect(-20, 0, 40, 200, shade(col, -.08), `stroke="${ln}" stroke-width="5" rx="12"`) + rect(-24, 174, 48, 26, '#3a2a22', 'rx="6"'), `translate(${lx},-200) rotate(${sw} 0 0)`);
    }
    h += path('M-225,-290 Q-310,-240 -300,-110 Q-268,-200 -225,-245Z', mane);
    h += ell(0, -260, 235, 112, col, `stroke="${ln}" stroke-width="6"`);
    h += g(path('M150,-300 Q200,-460 260,-500 Q340,-520 385,-470 Q405,-430 362,-410 Q300,-400 280,-360 Q250,-300 232,-240Z', col, `stroke="${ln}" stroke-width="6"`)
      + circ(330, -468, 11, '#1d1a1f') + ell(378, -440, 8, 6, '#6b5a4a')
      + path('M252,-500 Q228,-420 186,-330 Q208,-420 208,-484Z', mane) + path('M290,-505 L300,-552 L322,-505Z', col, `stroke="${ln}" stroke-width="4"`)
      + stroke('M300,-480 L380,-440 M300,-480 L290,-400', '#b8302b', 7), `rotate(${nod} 200 -300)`);
  }
  if (o.part !== 'back') { // saddle cloth (drawn over a rider's legs)
    h += path('M-150,-350 Q-20,-385 120,-350 L140,-200 Q-10,-180 -160,-200Z', o.cloth || '#c9302c', 'stroke="#7e1a16" stroke-width="6"');
    h += stroke('M-150,-215 Q-10,-195 136,-215', '#f2c230', 10);
    for (let i = 0; i < 4; i++) h += circ(-110 + i * 70, -280, 12, '#f2c230');
  }
  return g(h, `translate(${x},${y}) scale(${o.flip ? -s : s},${s})`);
}

// ---------- Roman architecture ----------
function column(x, y0, y1, w = 70, col = '#efe7d6', ln = '#b8ad9a') {
  let s = rect(x - w / 2, y0 + 30, w, y1 - y0 - 50, col, `stroke="${ln}" stroke-width="5"`);
  for (let i = 1; i < 4; i++) s += stroke(`M${x - w / 2 + i * w / 4},${y0 + 40} L${x - w / 2 + i * w / 4},${y1 - 30}`, ln, 3, 'opacity=".6"');
  s += rect(x - w / 2 - 14, y0, w + 28, 32, col, `stroke="${ln}" stroke-width="5" rx="6"`) + rect(x - w / 2 - 12, y1 - 24, w + 24, 24, col, `stroke="${ln}" stroke-width="5"`);
  return s;
}
function romanTemple(x, y, s = 1, o = {}) {
  let t = rect(-330, -40, 660, 40, '#ddd3bf', 'stroke="#b8ad9a" stroke-width="5"') + rect(-300, -75, 600, 38, '#e6ddca', 'stroke="#b8ad9a" stroke-width="5"');
  t += rect(-250, -420, 500, 345, '#d9cfb9');
  for (let i = 0; i < 6; i++) t += column(-250 + i * 100, -420, -75, 56);
  t += rect(-290, -480, 580, 62, '#efe7d6', 'stroke="#b8ad9a" stroke-width="5"') + rect(-290, -455, 580, 12, '#c9302c', 'opacity=".7"');
  t += path('M-305,-480 L0,-640 L305,-480Z', '#efe7d6', 'stroke="#b8ad9a" stroke-width="6"') + path('M-240,-492 L0,-615 L240,-492Z', '#e2d7c2');
  t += circ(0, -545, 26, '#f2c230', 'stroke="#b88a12" stroke-width="4"');
  t += path('M-20,-640 L0,-690 L20,-640Z', '#f2c230');
  return g(t, `translate(${x},${y}) scale(${s})`);
}
function romeHouse(x, y, s = 1, col = '#f0d9b5') {
  let h = rect(-150, -200, 300, 200, col, `stroke="${shade(col, -.25)}" stroke-width="5"`);
  for (let i = 0; i < 3; i++) h += rect(-120 + i * 90, -160, 60, 70, '#6b4027', 'rx="30" ry="12"');
  h += path('M-180,-200 L-120,-270 L120,-270 L180,-200Z', '#c4553a', 'stroke="#8e3a26" stroke-width="5"');
  for (let i = -4; i <= 4; i++) h += stroke(`M${i * 36},-204 L${i * 28},-266`, '#8e3a26', 3, 'opacity=".6"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function cypress(x, y, s = 1) { return g(rect(-8, -30, 16, 30, '#5b3a29') + path('M0,-330 Q46,-200 40,-60 Q0,-20 -40,-60 Q-46,-200 0,-330Z', '#2f6b4f', 'stroke="#22503a" stroke-width="5"'), `translate(${x},${y}) scale(${s})`); }
function purpleCurtain(x, y0, y1, w, flip = false) {
  let c = path(`M0,${y0} L${w},${y0} Q${w * .55},${(y0 + y1) / 2} ${w * .3},${y1} L0,${y1}Z`, '#6b2a7a', 'stroke="#46184f" stroke-width="6"');
  for (let i = 1; i < 4; i++) c += stroke(`M${i * w * .2},${y0} Q${i * w * .12},${(y0 + y1) / 2} ${i * w * .08},${y1}`, '#46184f', 5, 'opacity=".6"');
  c += rect(0, y0 - 20, w, 30, '#f2c230');
  return g(c, flip ? `translate(${x},0) scale(-1,1)` : `translate(${x},0)`);
}
function throne(x, y, s = 1) {
  return g(rect(-170, -520, 340, 520, '#f2c230', 'stroke="#b88a12" stroke-width="8" rx="24"') + rect(-140, -490, 280, 300, '#6b2a7a', 'rx="14"') + rect(-200, -200, 400, 70, '#f2c230', 'stroke="#b88a12" stroke-width="8" rx="14"') + rect(-190, -130, 380, 130, '#c9a227', 'stroke="#b88a12" stroke-width="6"') + circ(0, -560, 40, '#f2c230', 'stroke="#b88a12" stroke-width="6"'), `translate(${x},${y}) scale(${s})`);
}

// ---------- Persian architecture ----------
function palm(x, y, s = 1, t = 0) {
  let p = stroke('M0,0 Q-20,-200 20,-420', '#8a5a3a', 36) + stroke('M0,0 Q-20,-200 20,-420', '#6b4027', 36, 'stroke-dasharray="6 30" opacity=".6"');
  const sw = Math.sin(t * 1.2 + x) * 3;
  for (let i = 0; i < 7; i++) { const a = -160 + i * 26 + sw; p += g(path('M0,0 Q90,-40 200,10 Q90,-10 0,12Z', i % 2 ? '#3f8a5f' : '#2f6b4f', 'stroke="#22503a" stroke-width="4"'), `translate(20,-420) rotate(${a + 180})`); }
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function iwan(x, y, s = 1, o = {}) { // Persian arched gateway with crenellations
  let a = rect(-320, -620, 640, 620, '#e8d2a8', 'stroke="#b8975e" stroke-width="6"');
  for (let i = 0; i < 9; i++) a += path(`M${-320 + i * 80},-620 L${-320 + i * 80},-660 L${-300 + i * 80},-680 L${-260 + i * 80},-680 L${-240 + i * 80},-660 L${-240 + i * 80},-620Z`, '#e8d2a8', 'stroke="#b8975e" stroke-width="5"');
  a += path('M-170,0 L-170,-330 Q-170,-500 0,-520 Q170,-500 170,-330 L170,0Z', '#2e9a9a', 'stroke="#1f6e6e" stroke-width="6"');
  a += path('M-130,0 L-130,-320 Q-130,-460 0,-475 Q130,-460 130,-320 L130,0Z', o.open ? '#3a2416' : '#5a3a22');
  for (let i = 0; i < 9; i++) { const ang = Math.PI * (1 + i / 8); a += circ(Math.cos(ang) * 150, -330 + Math.sin(ang) * 170, 9, '#f2c230'); }
  for (const sx of [-1, 1]) a += rect(sx * 250 - 30, -560, 60, 520, '#d9bd88', 'stroke="#b8975e" stroke-width="4"') + circ(sx * 250, -480, 18, '#2e9a9a');
  return g(a, `translate(${x},${y}) scale(${s})`);
}
function tent(x, y, s = 1, col = '#c9302c') {
  return g(path('M-170,0 L0,-230 L170,0Z', col, `stroke="${shade(col, -.3)}" stroke-width="6"`) + path('M-40,0 L0,-150 L40,0Z', '#3a2416') + stroke('M0,-230 L0,-280', '#6b4027', 8) + path('M0,-280 L40,-268 L0,-256Z', '#f2c230'), `translate(${x},${y}) scale(${s})`);
}
function dunes(y, cols, px = 0) {
  return path(`M-200,${y} Q${150 + px},${y - 120} ${450 + px},${y - 30} Q${750 + px},${y - 150} ${1280},${y - 20} L1280,${y + 300} L-200,${y + 300}Z`, cols[0]) + path(`M-200,${y + 60} Q${300 + px},${y - 40} ${700 + px},${y + 40} Q${950 + px},${y} 1280,${y + 50} L1280,${y + 400} L-200,${y + 400}Z`, cols[1]);
}
function carpet(y0) {
  let s = rect(-200, y0, W + 400, H, '#8e1f2a');
  for (let r = 0; r < 5; r++) for (let i = -1; i < 8; i++) { const cx = i * 170 + (r % 2) * 85, cy = y0 + 90 + r * 150; s += path(`M${cx},${cy - 50} L${cx + 60},${cy} L${cx},${cy + 50} L${cx - 60},${cy}Z`, '#f2c230', 'opacity=".55"') + circ(cx, cy, 12, '#2e9a9a'); }
  return s + rect(-200, y0, W + 400, 26, '#f2c230');
}
// a fake stone-relief figure: any Char drawn in rock colours
const STONE = { skin: '#d6bf95', robe: '#cdb489', robe2: '#bfa67b', belt: '#b89e72', collar: '#c9b085', hairColor: '#a98e66', capColor: '#c9b085', noBlush: true, pattern: 'none', shadow: false };
function stoneChar(o) { return CharSvg({ ...o, ...STONE }).replace(/#f2c230|#d63a2f|#7b3a8a|#2e9a9a|#e8eef5|#b88a12|#4e1f5c/g, m => ({ '#f2c230': '#c9b085', '#d63a2f': '#bfa67b', '#7b3a8a': '#c4aa7e', '#2e9a9a': '#bfa67b', '#e8eef5': '#d6bf95', '#b88a12': '#a98e66', '#4e1f5c': '#a98e66' }[m])); }
function stoneHorse(x, y, s, t) { return hsHorse(x, y, s, 0, { col: '#cdb489', line: '#a98e66', mane: '#b89e72', cloth: '#c4aa7e' }).replace(/#f2c230|#7e1a16|#b8302b|#1d1a1f|#6b5a4a|#3a2a22/g, m => ({ '#f2c230': '#bfa67b', '#7e1a16': '#a98e66', '#b8302b': '#a98e66', '#1d1a1f': '#8a7556', '#6b5a4a': '#8a7556', '#3a2a22': '#a98e66' }[m])); }

// ---------- scroll prop (the Roman writer's book) ----------
function scroll(x, y, s = 1, o = {}) {
  let p = rect(-170, -120, 340, 240, '#f3e3bc', 'stroke="#b8975e" stroke-width="6"');
  p += rect(-190, -140, 30, 280, '#a8752f', 'rx="14" stroke="#6e4a1a" stroke-width="5"') + rect(160, -140, 30, 280, '#a8752f', 'rx="14" stroke="#6e4a1a" stroke-width="5"');
  // doodle: a crowned stick king standing on a kneeling stick man
  p += stroke('M-120,60 L-30,60 M-120,60 L-130,95 M-30,60 L-25,95 M-30,60 L0,40 M0,40 L10,95', '#3a2416', 7);
  p += circ(15, 30, 16, 'none', 'stroke="#3a2416" stroke-width="6"');
  p += stroke('M-75,55 L-75,-10 M-75,20 L-100,40 M-75,20 L-50,40 M-75,-10 L-95,55 M-75,-10 L-55,55', '#3a2416', 7).replace('M-75,-10 L-95,55 M-75,-10 L-55,55', '');
  p += circ(-75, -30, 18, 'none', 'stroke="#3a2416" stroke-width="6"') + path('M-92,-48 L-88,-64 L-80,-52 L-75,-68 L-70,-52 L-62,-64 L-58,-48Z', '#3a2416');
  for (let i = 0; i < 4; i++) p += stroke(`M40,${-80 + i * 34} L140,${-80 + i * 34}`, '#8a6a45', 6, 'opacity=".7"');
  if (o.q) p += `<text x="90" y="100" text-anchor="middle" font-family="Anton" font-size="120" fill="#d63a2f" stroke="#7e1a16" stroke-width="4">?</text>`;
  return g(p, `translate(${x},${y}) scale(${s}) rotate(${o.rot || 0})`);
}

// ---------- backgrounds ----------
BG.rome_forum = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#7fb8dc'], [.55, '#f3dcc0'], [1, '#f6e6c8']]);
  s += sun(840 + px * .1, 330, 150, '#f5c84a');
  s += cloud(230 + px * .15, 280, 1) + cloud(800 + px * .15, 560, .8);
  s += path('M-200,1000 Q200,880 540,950 Q850,860 1280,960 L1280,1100 L-200,1100Z', '#b9c99a');
  s += romeHouse(80 + px * .3, 1030, .7, '#f0d9b5') + romeHouse(1010 + px * .3, 1020, .65, '#ecc9a0') + cypress(250 + px * .3, 1030, .8) + cypress(860 + px * .3, 1030, .9);
  s += romanTemple(540 + px * .4, 1080, 1.05);
  s += ground(1080, '#e3d3b0', '#ecdfc0');
  for (let i = 0; i < 7; i++) s += stroke(`M${-200 + i * 260},1090 L${-600 + i * 380},1920`, '#c9b48a', 5, 'opacity=".6"');
  for (let i = 0; i < 5; i++) s += stroke(`M-200,${1150 + i * i * 45} L1280,${1150 + i * i * 45}`, '#c9b48a', 4, 'opacity=".5"');
  return s;
};
BG.roman_hall = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#9c2b2b');
  for (let i = 0; i < 4; i++) s += rect(-100 + i * 330, 380, 230, 600, '#b8403a', 'stroke="#f2c230" stroke-width="6"');
  s += rect(-200, 980, W + 400, 320, '#2a1d1a') + rect(-200, 980, W + 400, 14, '#f2c230');
  if (o.study) { // scroll shelf
    s += rect(240, 420, 600, 420, '#6b4027', 'stroke="#3a2416" stroke-width="8"');
    for (let r = 0; r < 3; r++) { s += rect(240, 560 + r * 140, 600, 14, '#3a2416'); for (let i = 0; i < 8; i++) s += circ(290 + i * 72, 510 + r * 140, 28, ['#f3e3bc', '#e8d2a8', '#d9bd88'][(i + r) % 3], 'stroke="#8a6a45" stroke-width="4"'); }
    s += candle(140, 1290, t) + candle(940, 1290, t);
  }
  s += column(60, 160, 1300, 90) + column(1020, 160, 1300, 90);
  if (o.curtains !== false) s += purpleCurtain(-60, 150, 1100, 260) + purpleCurtain(1140, 150, 1100, 260, true);
  s += rect(-200, 120, W + 400, 50, '#efe7d6', 'stroke="#b8ad9a" stroke-width="5"');
  if (o.throne) s += throne(540, 1330, 1.0);
  s += rect(-200, 1300, W + 400, H, '#e6ddca');
  for (let r = 0; r < 6; r++) for (let i = -1; i < 9; i++) if ((i + r) % 2) s += rect(i * 140 + (r % 2) * 0, 1300 + r * 110, 140, 110, '#cdbf9f');
  s += rect(-200, 1300, W + 400, 18, '#8a7a5e');
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#0a0610', `opacity="${o.dark}"`);
  return s;
};
BG.persia = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, o.dusk ? '#5a2a5a' : '#7fb8dc'], [.6, o.dusk ? '#e2744a' : '#f3d9a8'], [1, o.dusk ? '#f2b25a' : '#f6e2b0']]);
  s += sun(o.sunX ?? 830, o.sunY ?? 420, 190, o.dusk ? '#f5d36a' : '#f5c84a');
  if (!o.dusk) s += cloud(260 + px * .15, 300, .9);
  s += dunes(1000, o.dusk ? ['#c9845a', '#b8704a'] : ['#e8c084', '#ddb070'], px * .2);
  if (o.iwan) s += iwan(o.iwanX ?? 560, 1180, o.iwanS ?? 1.0, { open: true });
  if (o.tents) s += tent(160 + px * .4, 1170, .9, '#c9302c') + tent(860 + px * .4, 1150, .8, '#f1ece1') + tent(520 + px * .4, 1120, .6, '#c9302c');
  if (o.palms !== false) s += palm(70 + px * .5, 1200, 1.1, t) + palm(1000 + px * .5, 1160, .9, t);
  s += ground(1180, o.dusk ? '#c48a5a' : '#e6c58a', o.dusk ? '#d29a68' : '#efd39c');
  if (o.road) s += path(`M500,1180 L580,1180 L900,1920 L180,1920Z`, o.dusk ? '#a8704a' : '#d2ae72');
  if (o.wall) { s += rect(-200, 1460, W + 400, 460, '#b8865a', 'stroke="#7a5230" stroke-width="6"'); for (let r = 0; r < 4; r++) for (let i = -1; i < 9; i++) s += rect(i * 150 + (r % 2) * 75, 1470 + r * 110, 140, 100, ['#c4936a', '#ad7c52'][(i + r) % 2], 'stroke="#7a5230" stroke-width="4" rx="6"'); }
  s += particles(t, 'dust', 26, 5);
  return s;
};
BG.persian_hall = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#7a1f2a');
  for (let i = 0; i < 3; i++) { const x = 180 + i * 360; s += path(`M${x - 130},1200 L${x - 130},560 Q${x - 130},330 ${x},300 Q${x + 130},330 ${x + 130},560 L${x + 130},1200Z`, '#2e9a9a', 'stroke="#f2c230" stroke-width="10"') + path(`M${x - 95},1200 L${x - 95},580 Q${x - 95},390 ${x},370 Q${x + 95},390 ${x + 95},580 L${x + 95},1200Z`, '#1f6e6e'); for (let k = 0; k < 6; k++) s += circ(x, 470 + k * 120, 14, '#f2c230'); }
  s += rect(-200, 120, W + 400, 80, '#5a1520') + rect(-200, 180, W + 400, 14, '#f2c230');
  for (let i = 0; i < 14; i++) s += circ(-160 + i * 100, 160, 14, '#2e9a9a', 'stroke="#f2c230" stroke-width="4"');
  s += carpet(1200);
  if (o.candles) s += candle(90, 1230, t) + candle(990, 1230, t);
  return s;
};
BG.fire_temple = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#1c1014');
  s += path('M60,1400 L60,560 Q60,200 540,170 Q1020,200 1020,560 L1020,1400Z', '#2c1a1c', 'stroke="#3e2628" stroke-width="10"');
  s += rgrad('ftglow', [[0, '#ff9a3a', .55], [1, '#ff9a3a', 0]], .5, .5, .5) + circ(540, 1150, 700, 'url(#ftglow)');
  // the red hanging shape (implied, far back, in shadow)
  if (o.hang) {
    const sw = Math.sin(t * 1.1) * 2;
    s += stroke('M540,170 L540,420', '#5a3a2a', 6);
    s += g(path('M0,0 Q-40,10 -50,70 L-170,150 L-160,190 L-50,150 L-60,420 L-20,420 L0,290 L20,420 L60,420 L50,150 L160,190 L170,150 L50,70 Q40,10 0,0Z', '#b8202a', 'opacity=".9"') + circ(0, -40, 50, '#b8202a', 'opacity=".9"'), `translate(540,470) rotate(${sw})`);
  }
  // fire altar
  s += rect(400, 1180, 280, 60, '#8d8a85', 'stroke="#5e5b57" stroke-width="6"') + path('M430,1240 L650,1240 L620,1480 L460,1480Z', '#9d9a94', 'stroke="#5e5b57" stroke-width="6"') + rect(380, 1480, 320, 60, '#8d8a85', 'stroke="#5e5b57" stroke-width="6"');
  for (let i = 0; i < 5; i++) { const f = 1 + .15 * Math.sin(t * 13 + i * 2); s += path(`M${450 + i * 45},1182 Q${430 + i * 45},${1100 - 60 * f} ${470 + i * 45},${1000 - (i % 2 ? 40 : 90) * f} Q${500 + i * 45},${1100 - 40 * f} ${490 + i * 45},1182Z`, i % 2 ? '#ffb347' : '#ff6a2a'); }
  s += rect(-200, 1540, W + 400, H, '#2a1c1a') + rect(-200, 1540, W + 400, 14, '#3e2a26');
  s += particles(t, 'embers', 30, 4, { cx: 540, cy: 1000 });
  return s;
};
BG.cliff = (t, o = {}) => {
  let s = sky([[0, o.dusk ? '#3a2a5a' : '#7fb8dc'], [1, o.dusk ? '#e2905a' : '#f3dcb0']]);
  s += path('M-200,180 Q100,120 300,160 Q600,90 800,150 Q1000,110 1280,170 L1280,1420 L-200,1420Z', '#c9a36e', 'stroke="#9a7a4e" stroke-width="8"');
  const R = rng(9); for (let i = 0; i < 14; i++) s += stroke(`M${R() * W},${200 + R() * 300} l${(R() - .5) * 60},${120 + R() * 200}`, '#a8865a', 6, 'opacity=".55"');
  // cross-shaped royal tomb facade above (Naqsh-e Rostam)
  s += path('M440,210 L640,210 L640,300 L760,300 L760,420 L640,420 L640,520 L440,520 L440,420 L320,420 L320,300 L440,300Z', '#b8935e', 'stroke="#8a6a40" stroke-width="6"');
  for (let i = 0; i < 4; i++) s += column(370 + i * 113, 305, 418, 24, '#c9a36e', '#8a6a40');
  s += rect(500, 430, 80, 80, '#3a2a1a');
  // the relief panel
  s += rect(60, 580, 960, 820, '#b8935e', 'stroke="#8a6a40" stroke-width="10" rx="10"') + rect(90, 610, 900, 760, '#c4a06a');
  s += stoneHorse(560, 1330, 1.12, t);
  s += stoneChar({ x: 470, y: 1330 - 1.12 * 330, s: .95, pose: 'stand', outfit: 'tunic', hair: 'persian', beard: 'persian', hat: 'sasanian', expr: 'smug', hands: [[-90, -125], [-200, -170]], t: 0, blink: false });
  s += stoneChar({ x: 230, y: 1330, s: .95, pose: 'armsUp', hands: [[-90, -160], [110, -250]], outfit: 'toga', hair: 'short', beard: 'full', hat: 'laurel', expr: o.scared ? 'scared' : 'sad', t: 0, blink: false });
  s += ground(1420, '#d9b884', '#e3c594');
  s += stroke('M-200,1560 L1280,1560', '#8a6a40', 8) + [0, 1, 2, 3, 4, 5].map(i => rect(-40 + i * 220, 1480, 22, 120, '#6b4027')).join('');
  if (o.dusk) s += rect(-200, -200, W + 400, H + 400, '#2a1040', 'opacity=".25"');
  return s;
};

// =====================================================================
// Cast
// =====================================================================
const VAL = { outfit: 'toga', robe: '#f1ece1', robe2: '#6b2a7a', belt: '#c9a227', hair: 'short', hairColor: '#7a7570', beard: 'full', hat: 'laurel' };
const VAL_OLD = { ...VAL, hairColor: '#e6e2da' };
const SHAPUR = { outfit: 'tunic', robe: '#2e8b7a', belt: '#f2c230', pattern: 'dots', hair: 'persian', beard: 'persian', hat: 'sasanian', skin: '#c99a68' };
const GALL = { outfit: 'toga', robe: '#f1ece1', robe2: '#6b2a7a', belt: '#c9a227', hair: 'curly', hairColor: '#6b4027', hat: 'laurel' };
const LEGION = (extra = {}) => ({ outfit: 'armor', robe: '#b8302b', robe2: '#c9ccd4', hair: 'short', hat: 'galea', ...extra });
const PGUARD = (cap, robe, extra = {}) => ({ outfit: 'tunic', robe, belt: '#f2c230', pattern: 'dots', hair: 'persian', beard: 'persian', hat: 'pcap', capColor: cap, skin: '#c99a68', ...extra });
const OLDEMP = (robe2) => ({ outfit: 'toga', robe: '#f1ece1', robe2, belt: '#c9a227', hair: 'short', hat: 'laurel', beard: 'full', hairColor: '#3b2a1e' });
const WRITER = { outfit: 'toga', robe: '#e8dcc0', robe2: '#8a6a45', belt: '#8a6a45', hair: 'oldmonk', beard: 'monk' };
const SON_DARK = { ...GALL, skin: '#2a1d22', robe: '#241820', robe2: '#241820', belt: '#241820', hairColor: '#120c10', blink: false, noBlush: true };

// kneeling Valerian on a shot: x,y = ground point; Shapur stands at (x - 40*s, y - 285*s)
const ON_BACK = (x, y, s) => ({ x: x - 40 * s, y: y - 283 * s });

window.STORY = {
  title: 'The Human Stool',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    val: VAL,
    valOld: VAL_OLD,
    stool: KNEEL(VAL),
    stoolOld: KNEEL(VAL_OLD),
    shapur: SHAPUR,
    gall: GALL,
    sonDark: SON_DARK,
    leg1: LEGION(), leg2: LEGION({ beard: 'full', hairColor: '#3b2a1e' }), leg3: LEGION({ skin: '#c08a5a' }), leg4: LEGION({ beard: 'full' }),
    emp1: OLDEMP('#6b2a7a'), emp2: { ...OLDEMP('#6b2a7a'), hair: 'curly', beard: null, skin: '#c99a68' },
    pg1: PGUARD('#e0a92e', '#3f6fb5'), pg2: PGUARD('#c9302c', '#d97a1e'),
    writer: WRITER,
  },
  captions: {
    skip: ['The Human Stool'],
    red: ['you have to live one', 'so cooked', 'standing on your back', 'save you', 'killed by their own soldiers', 'Me next', 'plague', 'drop like flies', 'grabs you', 'Until you', 'by my side', 'hands and knees', 'steps on your back', 'fifty years later', 'never even tries', 'your son', "don't get up", 'dyes it red', 'that part is true', 'Carved into a cliff', 'Emperor Valerian'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Human Stool-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE HUMAN STOOL', halo: true, bg: '#6e1a1a', char: { ...VAL, expr: 'sad' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'tunic', hair: 'long', robe: '#2f8f83', belt: '#f2c230', expr: 'happy', props: ['flower'] } },
      { label: 'THE POOP TASTER', char: { outfit: 'rags', hair: 'topknot', robe: '#a08a66', belt: '#6b5a44', expr: 'grimace' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'shaggy', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE CHIMNEY KID', char: { outfit: 'rags', hair: 'curly', expr: 'scared', skin: '#b98a5e' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Human Stool-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [
        { id: 'stool', x: 560, y: 1180, s: .9, expr: 'grimace', z: 1, keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 14 }] },
        { id: 'shapur', ...ON_BACK(560, 1180, .9), s: .8, expr: 'smug', pose: 'hips', z: 2, keys: [{ at: 'cooked', expr: 'happy' }] }],
      overlays: [{ type: 'title', lines: ['THE HUMAN', 'STOOL'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're the emperor of Rome", bg: 'persian_hall', music: 'mischief', capY: 1640,
      cam: { s0: 1.25, s1: 1.32, oy: 1250, ox: 640 },
      actors: [
        { id: 'stool', x: 500, y: 1700, s: 1.15, expr: 'worried', z: 1, keys: [{ at: 'standing', expr: 'grimace' }, { at: 'standing', fx: 'squash', dur: .3 }] },
        { id: 'shapur', ...ON_BACK(500, 1700, 1.15), y: ON_BACK(500, 1700, 1.15).y - 700, s: 1.0, expr: 'happy', pose: 'armsUp', z: 2,
          keys: [{ at: 'a king', y: ON_BACK(500, 1700, 1.15).y, dur: .3, ease: 'in' }, { at: 'standing', pose: 'hips', expr: 'smug' }] }],
      sfx: [{ at: 'standing', name: 'thud' }],
    },
    { at: 'Every time he gets on his horse', bg: 'persia', bgo: { iwan: true, iwanX: 300 },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => hsHorse(720, 1640, 1.0, t, { part: 'back' }),
      actors: [
        { id: 'stool', x: 330, y: 1700, s: .95, expr: 'grimace', z: 1 },
        { id: 'shapur', ...ON_BACK(330, 1700, .95), s: .85, expr: 'smug', pose: 'stand', z: 2,
          keys: [{ at: 'horse', x: 690, y: 1640 - 300, s: .8, dur: .45, ease: 'out' }, { at: 'horse', fx: 'hop', dur: .45, amp: 160 }, { at: 'horse', pose: 'armsUp', expr: 'happy' }] }],
      front: (t, lt, sh) => t > sh.R('horse') + .3 ? hsHorse(720, 1640, 1.0, t, { part: 'front' }) : '',
      sfx: [{ at: 'horse', name: 'whoosh' }, { at: 'horse+0.4', name: 'thud', gain: -6 }],
    },
    { at: "But why won't Rome save you", bg: 'persia', bgo: { dusk: true, road: true, palms: false, sunX: 540, sunY: 1020 },
      cam: { s0: 1.0, s1: 1.1, oy: 1100 },
      actors: [{ id: 'stool', x: 470, y: 1820, s: 1.0, expr: 'sad', lookY: -.3, look: .3, z: 1, keys: [{ at: 'save', expr: 'worried' }] }],
      sfx: [{ at: 'save', name: 'sad', gain: -6 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Rome, the year', bg: 'rome_forum', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'val', x: 540, y: 1760, s: 1.45, expr: 'happy', pose: 'hips', hat: null }],
      overlays: [{ type: 'location', title: 'ROME', sub: 'THE YEAR 253 AD', y: 170 }], capY: 1640,
    },
    { at: 'This year, two emperors', bg: 'roman_hall',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'leg1', x: 130, y: 1820, s: 1.15, expr: 'angry', pose: 'swing', props: ['sword'], swordRot: -20, z: 1 },
        { id: 'leg2', x: 950, y: 1820, s: 1.15, expr: 'angry', pose: 'swing', props: ['sword'], swordRot: -20, flip: true, z: 1 },
        { id: 'emp1', x: 400, y: 1760, s: 1.15, expr: 'happy', z: 0, keys: [{ at: 'killed', expr: 'dead' }, { at: 'killed', rot: -80, x: 330, y: 1800, dur: .35, ease: 'bounce' }] },
        { id: 'emp2', x: 680, y: 1760, s: 1.15, expr: 'happy', z: 0, keys: [{ at: 'their own', expr: 'dead' }, { at: 'their own', rot: 80, x: 750, y: 1800, dur: .35, ease: 'bounce' }] }],
      overlays: [{ type: 'label', at: 'two emperors', text: '2 EMPERORS', size: 120, y: 170 }],
      sfx: [{ at: 'killed', name: 'slash' }, { at: 'their own', name: 'slash' }, { at: 'soldiers', name: 'thud', gain: -4 }],
    },
    { at: 'And you say, sure', bg: 'roman_hall', capY: 1530,
      cam: { s0: 1.05, s1: 1.12, oy: 1100 },
      actors: [{ id: 'val', x: 540, y: 1800, s: 1.5, hat: null, expr: 'neutral', pose: 'stand', keys: [{ at: 'Me next', pose: 'armsUp', expr: 'happy' }, { at: 'Me next', fx: 'hop', dur: .35, amp: 50 }] }],
      overlays: [{ type: 'bubble', at: 'Me next', text: 'ME NEXT!', x: 760, y: 560 }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('Me next')) / .35); return q > 0 ? g(hat({ hat: 'laurel' }, 100), `translate(540,${lerp(300, 1800 - 1.5 * 390 * 1.0 - 30, Ease.out(q))}) scale(${1.5 * 1.12})`) : ''; },
      sfx: [{ at: 'Me next', name: 'fanfare', gain: -6 }],
    },
    { at: 'You give your son', bg: 'rome_forum',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'val', x: 300, y: 1780, s: 1.35, expr: 'happy', look: 1, pose: 'point' },
        { id: 'gall', x: 790, y: 1780, s: 1.35, expr: 'neutral', hat: null, keys: [{ at: 'half', hat: 'laurel', expr: 'happy' }, { at: 'half', fx: 'hop', dur: .3, amp: 40 }] }],
      sfx: [{ at: 'half', name: 'sparkle', gain: -6 }],
    },
    { at: 'and march east', bg: 'persia', trans: 'whip', bgo: { palms: true },
      cam: { s0: 1.0, s1: 1.05, x1: -30 },
      actors: [
        { id: 'leg1', x: 160, y: 1700, s: .95, expr: 'neutral', keys: [{ at: 0, fx: 'hop', dur: .3, amp: 20 }, { at: .4, fx: 'hop', dur: .3, amp: 20 }, { at: .8, fx: 'hop', dur: .3, amp: 20 }, { at: 1.2, fx: 'hop', dur: .3, amp: 20 }] },
        { id: 'leg3', x: 380, y: 1760, s: 1.0, expr: 'neutral', keys: [{ at: .2, fx: 'hop', dur: .3, amp: 20 }, { at: .6, fx: 'hop', dur: .3, amp: 20 }, { at: 1.0, fx: 'hop', dur: .3, amp: 20 }] },
        { id: 'val', x: 700, y: 1820, s: 1.25, expr: 'smug', pose: 'point', keys: [{ at: 'Persia', expr: 'angry' }] }],
      sfx: [{ at: 'march', name: 'whoosh_fast' }, { at: 'Persia', name: 'gong', gain: -8 }],
    },
    { at: 'Then plague hits your army', bg: 'persia', bgo: { tents: true, palms: false }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [
        { id: 'leg2', x: 230, y: 1780, s: 1.2, expr: 'sick', shiver: 2 },
        { id: 'leg4', x: 820, y: 1780, s: 1.2, expr: 'sick', flip: true, shiver: 2 },
        { id: 'leg3', x: 520, y: 1850, s: 1.3, expr: 'sick', thin: .3 }],
      particles: [{ kind: 'flies', n: 9, cx: 540, cy: 1200, spread: 1000, seed: 5 }],
      sfx: [{ at: 'plague', name: 'uhoh', gain: -6 }],
    },
    { at: 'Your soldiers drop like flies', bg: 'persia', bgo: { tents: true, palms: false },
      cam: { s0: 1.06, s1: 1.1 },
      actors: [
        { id: 'leg2', x: 230, y: 1780, s: 1.2, expr: 'sick', keys: [{ at: 'drop', rot: -85, dur: .3, ease: 'bounce' }, { at: 'drop', expr: 'dead' }] },
        { id: 'leg3', x: 520, y: 1850, s: 1.3, expr: 'sick', keys: [{ at: 'like', rot: 85, dur: .3, ease: 'bounce' }, { at: 'like', expr: 'dead' }] },
        { id: 'leg4', x: 820, y: 1780, s: 1.2, expr: 'sick', flip: true, keys: [{ at: 'flies', rot: -85, dur: .3, ease: 'bounce' }, { at: 'flies', expr: 'dead' }] }],
      particles: [{ kind: 'flies', n: 12, cx: 540, cy: 1300, spread: 1100, seed: 6 }],
      sfx: [{ at: 'drop', name: 'thud', gain: -4 }, { at: 'like', name: 'thud', gain: -4 }, { at: 'flies', name: 'thud', gain: -4 }],
    },
    { at: 'So you ride out', bg: 'persia', bgo: { iwan: true, iwanX: 600 }, music: 'mischief', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'pg1', x: 520, y: 1660, s: .8, expr: 'neutral', z: 0 },
        { id: 'shapur', x: 790, y: 1740, s: 1.2, expr: 'happy', pose: 'wave', z: 1, keys: [{ at: 'Shapur', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'val', x: -200, y: 1780, s: 1.2, expr: 'neutral', z: 2, keys: [{ at: 0, x: 260, dur: 1.2, ease: 'out' }, { at: 'Shapur', expr: 'worried' }] }],
      overlays: [{ type: 'label', at: 'Shapur', text: 'SHAPUR I', size: 120, y: 170 }],
    },
    { at: 'And he grabs you', bg: 'persia', bgo: { iwan: true, iwanX: 600 }, capY: 1640,
      cam: { s0: 1.3, s1: 1.36, oy: 1100 },
      actors: [
        { id: 'shapur', x: 720, y: 1800, s: 1.3, expr: 'happy', pose: 'stand', z: 1, keys: [{ at: 'grabs', hands: [[-90, -125], [-170, -200]], expr: 'smug' }] },
        { id: 'val', x: 330, y: 1800, s: 1.3, expr: 'neutral', z: 2, keys: [{ at: 'grabs', expr: 'shocked', hands: [[-90, -125], [150, -190]] }, { at: 'grabs', fx: 'shake', dur: .5, amp: 16 }] }],
      shakes: [{ at: 'grabs', amp: 14, dur: .3 }],
      sfx: [{ at: 'grabs', name: 'boom', gain: -4 }],
    },
    { at: 'No Roman emperor has ever', bg: 'persian_hall',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'pg1', x: 210, y: 1800, s: 1.25, expr: 'smug', pose: 'hold', props: ['sword'], swordRot: -5, z: 1 },
        { id: 'pg2', x: 870, y: 1800, s: 1.25, expr: 'smug', pose: 'hold', props: ['sword'], swordRot: -5, flip: true, z: 1 },
        { id: 'val', x: 540, y: 1760, s: 1.3, expr: 'scared', pose: 'stand', z: 2, keys: [{ at: 'Until you', fx: 'shake', dur: .4, amp: 12 }] }],
      overlays: [{ type: 'poster', at: 'Until you', lines: [['FIRST EMPEROR', 'w'], ['CAPTURED', 'r']], sizes: [110, 150], y: 140 }],
      sfx: [{ at: 'Until you', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'Shapur smiles', bg: 'persian_hall', bgo: { candles: true },
      cam: { s0: 1.25, s1: 1.33, oy: 950 },
      actors: [
        { id: 'val', x: 130, y: 1900, s: 1.2, expr: 'worried', look: 1, z: 2 },
        { id: 'shapur', x: 600, y: 1880, s: 1.55, expr: 'neutral', pose: 'hips', z: 1, keys: [{ at: 'smiles', expr: 'happy' }, { at: 'He says', talk: true }, { at: 'side$', talk: false }] }],
      sfx: [{ at: 'side', name: 'ding', gain: -8 }],
    },
    { at: 'Then he wants to ride', bg: 'persia', bgo: { iwan: true, iwanX: 300, palms: true },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => hsHorse(760, 1620, .95, t, {}),
      actors: [
        { id: 'shapur', x: 520, y: 1760, s: 1.2, expr: 'happy', pose: 'stand', z: 1, keys: [{ at: 'points', pose: 'point', hands: [[-90, -125], [-200, 40]], expr: 'smug' }] },
        { id: 'val', x: 200, y: 1800, s: 1.2, expr: 'neutral', look: 1, z: 2, keys: [{ at: 'ground', expr: 'shocked', lookY: 1 }] }],
      sfx: [{ at: 'ground', name: 'uhoh', gain: -6 }],
    },
    { at: 'So you get down', bg: 'persia', bgo: { iwan: true, iwanX: 300, palms: true }, capY: 1290,
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => hsHorse(820, 1620, .95, t, {}),
      actors: [
        { id: 'val', x: 400, y: 1800, s: 1.2, expr: 'sad', z: 1, keys: [{ at: 'get down', opacity: 0, dur: .2 }] },
        { id: 'stool', x: 420, y: 1800, s: 1.0, expr: 'sad', opacity: 0, z: 1, keys: [{ at: 'get down', opacity: 1, dur: .2 }, { at: 'knees', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'down', name: 'thud', gain: -6 }],
    },
    { at: 'And he steps on your back', bg: 'persia', bgo: { iwan: true, iwanX: 300, palms: true }, capY: 1830,
      cam: { s0: 1.15, s1: 1.2, oy: 1300 },
      back: (t) => hsHorse(880, 1620, .95, t, {}),
      actors: [
        { id: 'stool', x: 420, y: 1800, s: 1.0, expr: 'sad', z: 1, keys: [{ at: 'steps', expr: 'grimace' }, { at: 'steps', fx: 'squash', dur: .35 }] },
        { id: 'shapur', x: 700, y: 1760, s: .9, expr: 'happy', z: 2, keys: [{ at: 'steps', ...ON_BACK(420, 1800, 1.0), dur: .3, ease: 'out' }, { at: 'steps', fx: 'hop', dur: .3, amp: 120 }, { at: 'back', expr: 'smug', pose: 'hips' }] }],
      shakes: [{ at: 'back', amp: 22, dur: .35 }],
      sfx: [{ at: 'back', name: 'thud' }, { at: 'back+0.1', name: 'boom', gain: -6 }],
    },
    { at: 'At least', bg: 'roman_hall', bgo: { study: true, curtains: false }, trans: 'flash',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'writer', x: 380, y: 1820, s: 1.35, expr: 'smug', pose: 'hold', hands: [[-60, -190], [120, -200]] }],
      front: (t) => scroll(720, 1430, 1.15, { rot: Math.sin(t * 2) * 2 }),
      overlays: [{ type: 'label', at: 'fifty years', text: '50 YEARS LATER', size: 110, y: 170 }],
      sfx: [{ at: 'writer', name: 'typing', gain: -8 }],
    },

    // ---------------- YEARS GO BY ----------------
    { at: 'One year', bg: 'persia', bgo: { iwan: true, iwanX: 760, palms: true }, music: 'dark', capY: 1050,
      cam: { s0: 1.0, s1: 1.04 },
      back: (t, lt, sh) => hsHorse(lerp(1500, 860, Ease.out(clamp((t - sh.R('hooves')) / .6))), 1600, .9, t, { walk: true }),
      actors: [
        { id: 'val', x: 330, y: 1800, s: 1.2, expr: 'sad', z: 1, keys: [{ at: 'hooves', expr: 'scared' }, { at: 'get down', opacity: 0, dur: .15 }] },
        { id: 'stool', x: 340, y: 1800, s: 1.0, expr: 'sad', opacity: 0, z: 1, keys: [{ at: 'get down', opacity: 1, dur: .15 }] }],
      overlays: [{ type: 'label', at: 'One year', text: 'YEAR 1', size: 140, y: 170 }],
      sfx: [{ at: 'hooves', name: 'thud', gain: -10 }, { at: 'hooves+0.25', name: 'thud', gain: -10 }],
    },
    { at: 'Two years', bg: 'persia', bgo: { iwan: true, iwanX: 760, palms: true, dusk: true }, capY: 1050,
      cam: { s0: 1.0, s1: 1.04 },
      back: (t, lt, sh) => hsHorse(lerp(1500, 860, Ease.out(clamp((t - sh.R('hooves')) / .6))), 1600, .9, t, { walk: true }),
      actors: [
        { id: 'valOld', x: 330, y: 1800, s: 1.2, expr: 'sad', thin: .25, rot: 8, z: 1, keys: [{ at: 'hooves', expr: 'worried' }, { at: 'get down', opacity: 0, dur: .15 }] },
        { id: 'stoolOld', x: 340, y: 1800, s: 1.0, expr: 'sad', sag: 1, opacity: 0, z: 1, keys: [{ at: 'get down', opacity: 1, dur: .15 }] }],
      overlays: [{ type: 'label', at: 'Two years', text: 'YEAR 2', size: 140, y: 170 }],
      sfx: [{ at: 'hooves', name: 'thud', gain: -10 }, { at: 'hooves+0.25', name: 'thud', gain: -10 }],
    },
    { at: "Every day, you watch for Rome's army", bg: 'persia', bgo: { dusk: true, road: true, wall: true, palms: true, sunX: 540, sunY: 1020 },
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      actors: [{ id: 'valOld', x: 540, y: 1900, s: 1.3, expr: 'sad', lookY: -.6, thin: .25, z: 1, keys: [{ at: 'army', expr: 'worried' }] }],
      particles: [{ kind: 'dust', n: 30, seed: 8 }],
    },
    { at: 'Only one man can send it', bg: 'roman_hall', bgo: { throne: true, dark: .45 }, music: 'mischief', capY: 1640,
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'sonDark', x: 540, y: 1350, s: 1.15, pose: 'seated', expr: 'neutral', look: 0 }],
      overlays: [{ type: 'label', at: 'back home', text: '???', size: 160, y: 170 }],
    },
    { at: 'And he never even tries', bg: 'roman_hall', bgo: { throne: true, dark: .45 }, capY: 1640,
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [{ id: 'sonDark', x: 540, y: 1350, s: 1.15, pose: 'seated', expr: 'sleep', look: 0 }],
      particles: [{ kind: 'dust', n: 14, seed: 3 }],
      sfx: [{ at: 'tries', name: 'pop', gain: -8 }],
    },
    { at: 'Because that emperor', bg: 'roman_hall', bgo: { throne: true }, trans: 'flash', capY: 1640,
      cam: { s0: 1.05, s1: 1.12, oy: 1000 },
      back: (t) => rays(540, 800, '#fff3c4', 18, .1, t),
      actors: [{ id: 'gall', x: 540, y: 1350, s: 1.15, pose: 'seated', expr: 'neutral', keys: [{ at: 'your son', expr: 'smug' }, { at: 'your son', fx: 'nod', dur: .5 }] }],
      particles: [{ kind: 'sparkles', n: 18, seed: 2 }],
      sfx: [{ at: 'your son', name: 'reveal_hit', gain: -3 }],
    },
    { at: 'You hear hooves', bg: 'persia', bgo: { dusk: true, palms: true, sunX: 300, sunY: 1000 }, music: 'dark', capY: 1050,
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => hsHorse(870, 1600, .9, t),
      actors: [
        { id: 'valOld', x: 330, y: 1800, s: 1.2, expr: 'sad', thin: .4, rot: 14, z: 1, keys: [{ at: 'get down', opacity: 0, dur: .15 }] },
        { id: 'stoolOld', x: 340, y: 1800, s: 1.0, expr: 'sad', thin: .4, sag: 1.4, opacity: 0, z: 1, keys: [{ at: 'get down', opacity: 1, dur: .15 }] }],
      sfx: [{ at: 'hooves', name: 'thud', gain: -10 }],
    },
    { at: 'Then one day', bg: 'persia', bgo: { dusk: true, palms: false, sunX: 540, sunY: 1150 }, music: null, capY: 1050,
      cam: { s0: 1.1, s1: 1.25, oy: 1500 },
      actors: [{ id: 'stoolOld', x: 470, y: 1800, s: 1.05, expr: 'sad', thin: .5, sag: 1.4, z: 1, keys: [{ at: 'get up', expr: 'sleep' }] }],
      overlays: [{ type: 'fadeblack', at: 'get up$+0.2', out: true, dur: .5 }],
    },

    // ---------------- THE SKIN ----------------
    { at: 'But that writer says', bg: 'roman_hall', bgo: { study: true, curtains: false }, music: 'dark',
      cam: { s0: 1.2, s1: 1.28, oy: 1100 },
      actors: [{ id: 'writer', x: 380, y: 1820, s: 1.35, expr: 'worried', pose: 'hold', hands: [[-60, -190], [120, -200]], talk: true, keys: [{ at: 'let you go$', talk: false }] }],
      front: (t) => scroll(720, 1430, 1.15, { rot: Math.sin(t * 2) * 2 }),
    },
    { at: 'He keeps your skin', bg: 'fire_temple', bgo: { hang: true },
      cam: { s0: 1.0, s1: 1.08, oy: 900 },
      actors: [{ id: 'shapur', x: 800, y: 1820, s: 1.2, expr: 'smug', pose: 'hips', z: 1, keys: [{ at: 'temple', expr: 'happy' }] }],
      sfx: [{ at: 'red', name: 'gong', gain: -8 }, { at: 'temple', name: 'boom', gain: -8 }],
    },
    { at: 'Nobody knows if that part is true', bg: 'roman_hall', bgo: { study: true, curtains: false }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'writer', x: 260, y: 1820, s: 1.2, expr: 'smug', pose: 'stand', keys: [{ at: 'But this part', expr: 'shocked' }] }],
      front: (t) => scroll(700, 1300, 1.5, { q: true, rot: -4 }),
      overlays: [{ type: 'poster', at: 'Nobody knows', until: 'But this part', lines: [['LEGEND', 'w'], ['OR TRUE?', 'r']], y: 140 }],
      sfx: [{ at: 'true', name: 'pop' }, { at: 'But this part', name: 'whoosh_big', gain: -4 }],
    },

    // ---------------- STILL THERE TODAY ----------------
    { at: "You're still by his side today", bg: 'cliff', trans: 'flash',
      cam: { s0: 1.25, s1: 1.32, oy: 1000, ox: 420 },
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1800, phones: true, s: 1.1, seed: 8 }),
      sfx: [{ at: 'today', name: 'sparkle', gain: -6 }],
    },
    { at: 'Carved into a cliff in Iran', bg: 'cliff',
      cam: { s0: 1.0, s1: 1.04 },
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1800, phones: true, s: 1.1, seed: 8 }),
      overlays: [{ type: 'location', at: 'Iran', title: 'IRAN', sub: 'NAQSH-E RUSTAM', y: 1300 }],
    },
    { at: 'Right next to his horse', bg: 'cliff',
      cam: { s0: 1.5, s1: 1.62, oy: 900, ox: 300 },
      sfx: [{ at: 'horse', name: 'ding', gain: -8 }],
    },
    { at: 'This is based on a true story', bg: 'cliff', bgo: { dusk: true },
      cam: { s0: 1.0, s1: 1.12, oy: 1000 },
    },
    { at: 'Just look up', bg: 'cliff', bgo: { dusk: true },
      cam: { s0: 1.4, s1: 1.55, oy: 950, ox: 260 },
      front: (t, lt, sh) => t > sh.R('Valerian$+0.35') ? stoneChar({ x: 230, y: 1330, s: .95, pose: 'armsUp', hands: [[-90, -160], [110, -250]], outfit: 'toga', hair: 'short', beard: 'full', hat: 'laurel', expr: 'scared', t: 0, blink: false }) : '',
      overlays: [{ type: 'search', at: 'Just look', text: 'EMPEROR VALERIAN', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Valerian$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
