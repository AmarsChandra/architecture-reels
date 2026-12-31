// THE CANDY EATER (sticky_candy) — storyboard.
// Vipeholm Hospital near Lund, Sweden (1945–1955): residents with intellectual disabilities were fed
// specially made sticky toffee (up to 24 a day) to measure tooth decay, without consent, partly funded
// by the sugar industry. Result: the 1957 advice "candy only on Saturdays" (lördagsgodis).
// The hero is never the joke — the institution is. All episode art lives here (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const SC_INK = '#2a1a10', SC_BLUE = '#006aa7', SC_YEL = '#fecc02';
const txt = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;

// ---- Swedish flag ----
function sweFlag(x, y, s = 1, t = 0) {
  const w = Math.sin(t * 3 + x) * 6;
  const f = path(`M0,0 Q60,${-w} 120,0 Q180,${w} 240,0 L240,150 Q180,${150 + w} 120,150 Q60,${150 - w} 0,150Z`, SC_BLUE, `stroke="${SC_INK}" stroke-width="5"`)
    + rect(66, 0, 32, 150, SC_YEL) + rect(0, 58, 240, 32, SC_YEL);
  return g(rect(-14, -20, 14, 520, '#8a8f99', `stroke="${SC_INK}" stroke-width="4"`) + circ(-7, -24, 12, SC_YEL) + f, `translate(${x},${y}) scale(${s})`);
}

// ---- wrapped toffee ----
function toffee(x, y, s = 1, rot = 0, col = '#c8862e') {
  const wrap = '#f4ecd8';
  const sv = path('M-34,0 L-70,-26 L-62,0 L-70,26Z', wrap, `stroke="${SC_INK}" stroke-width="5" stroke-linejoin="round"`)
    + path('M34,0 L70,-26 L62,0 L70,26Z', wrap, `stroke="${SC_INK}" stroke-width="5" stroke-linejoin="round"`)
    + ell(0, 0, 40, 30, col, `stroke="${SC_INK}" stroke-width="5"`)
    + stroke('M-22,-12 Q0,-22 20,-12', '#fff', 6, 'opacity=".4"')
    + stroke('M-14,-30 L-14,30 M14,-30 L14,30', '#c9302c', 5, 'opacity=".7"');
  return g(sv, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function toffeePile(x, y, s = 1, n = 9, seed = 3) {
  const R = rng(seed); let o = '';
  for (let i = 0; i < n; i++) { const row = Math.floor(Math.sqrt(i * 2)); o += toffee((R() - .5) * 220 * (1 - row * .2), -row * 36 - R() * 10, .8, (R() - .5) * 70, ['#c8862e', '#b5702a', '#d99a3e'][i % 3]); }
  return g(o, `translate(${x},${y}) scale(${s})`);
}
function toffeeBowl(x, y, s = 1, n = 8) {
  return g(toffeePile(0, -30, .9, n, 7) + path('M-170,-40 Q0,120 170,-40Z', '#f4f1ea', `stroke="${SC_INK}" stroke-width="6"`) + stroke('M-150,-10 Q0,60 150,-10', '#5b8fd1', 8), `translate(${x},${y}) scale(${s})`);
}
function toffeeBox(x, y, s = 1, open = 1) {
  let o = rect(-210, -230, 420, 230, '#d8343a', `stroke="${SC_INK}" stroke-width="8" rx="10"`);
  o += rect(-210, -150, 420, 70, '#f4ecd8', `stroke="${SC_INK}" stroke-width="5"`) + txt(0, -95, 'TOFFEE', 66, '#d8343a');
  o += path(`M-210,-230 L${-210 - 40 * open},${-300 * open - 230 * (1 - open)} L-10,${-300 * open - 230 * (1 - open)} L-10,-230Z`, '#b82a30', `stroke="${SC_INK}" stroke-width="6"`);
  if (open > .2) o = toffeePile(30, -215, 1.15, 12, 11) + o;
  return g(o, `translate(${x},${y}) scale(${s})`);
}
// sticky caramel strand between two points
function strand(x1, y1, x2, y2, t, w = 9) {
  const sag = 50 + Math.sin(t * 4) * 12, mx = (x1 + x2) / 2, my = Math.max(y1, y2) + sag;
  return stroke(`M${x1},${y1} Q${mx},${my} ${x2},${y2}`, '#8a4f16', w + 6) + stroke(`M${x1},${y1} Q${mx},${my} ${x2},${y2}`, '#d9953a', w)
    + stroke(`M${x1},${y1 + 6} Q${mx + 10},${my + 22} ${x2},${y2 + 4}`, '#d9953a', w * .6, 'opacity=".9"');
}
// notebook with a tooth chart (marks count up with k)
function toothBook(x, y, s = 1, k = 0, rotS = -4) {
  let o = rect(-300, -220, 600, 440, '#7a4a22', `stroke="${SC_INK}" stroke-width="8" rx="16"`) + rect(-280, -200, 275, 400, '#f6efdc') + rect(5, -200, 275, 400, '#f6efdc') + stroke('M0,-200 L0,200', '#b8ad94', 6);
  o += txt(-142, -140, 'PATIENT', 46, '#5a4a3a') + txt(-142, -80, 'No. 117', 54, '#b8302b');
  for (let i = 0; i < 3; i++) o += stroke(`M-250,${-20 + i * 50} L-40,${-20 + i * 50}`, '#cfc5ad', 5);
  const marks = Math.floor(k * 12);
  for (let i = 0; i < 12; i++) {
    const tx = 50 + (i % 4) * 58, ty = -140 + Math.floor(i / 4) * 110;
    o += path(`M${tx - 20},${ty - 26} Q${tx},${ty - 38} ${tx + 20},${ty - 26} L${tx + 16},${ty + 20} L${tx + 6},${ty + 30} L${tx},${ty + 10} L${tx - 6},${ty + 30} L${tx - 16},${ty + 20}Z`, i < marks ? '#8a6a2a' : '#fff', `stroke="${SC_INK}" stroke-width="4"`);
    if (i < marks) o += stroke(`M${tx - 18},${ty - 20} L${tx + 18},${ty + 18} M${tx + 18},${ty - 20} L${tx - 18},${ty + 18}`, '#c9302c', 6);
  }
  return g(o, `translate(${x},${y}) rotate(${rotS}) scale(${s})`);
}

// ---- backgrounds ----
function barredWindow(x, y, w, h, night = false, t = 0) {
  let o = rect(x - w / 2 - 20, y - h / 2 - 20, w + 40, h + 40, '#e8e4d8', `stroke="${SC_INK}" stroke-width="6"`);
  o += rect(x - w / 2, y - h / 2, w, h, night ? '#1d2c55' : '#a9c8e6');
  o += path(`M${x - w / 2},${y + h / 2} L${x - w / 2},${y + h * .15} Q${x - w * .2},${y} ${x},${y + h * .12} Q${x + w * .25},${y + h * .02} ${x + w / 2},${y + h * .12} L${x + w / 2},${y + h / 2}Z`, night ? '#8a9ac2' : '#f4f6fb');
  for (let i = 0; i < 3; i++) o += pine(x - w * .3 + i * w * .3, y + h * .3, .35, night ? '#1d3b3a' : '#2f6b4f', '#f4f6fb');
  const R = rng(5); for (let i = 0; i < 10; i++) o += circ(x - w / 2 + R() * w, y - h / 2 + ((R() * h + t * 60) % h), 4, '#fff', 'opacity=".8"');
  for (let i = 1; i < 5; i++) o += rect(x - w / 2 + i * w / 5 - 5, y - h / 2, 10, h, '#4a4f5a');
  o += rect(x - w / 2, y - 5, w, 10, '#4a4f5a');
  return o;
}
function ironBed(x, y, s = 1) {
  return g(rect(-170, -70, 340, 60, '#f4f1ea', `stroke="${SC_INK}" stroke-width="5" rx="12"`) + rect(-170, -86, 110, 30, '#fff', `stroke="${SC_INK}" stroke-width="4" rx="12"`)
    + rect(-60, -80, 230, 50, '#8fb3d6', `stroke="${SC_INK}" stroke-width="4" rx="8"`)
    + stroke('M-180,0 L-180,-170 M180,0 L180,-110 M-180,-150 L-180,-150', '#3f4652', 10) + stroke('M-180,-160 Q-180,-190 -150,-190 L-150,-60', '#3f4652', 8), `translate(${x},${y}) scale(${s})`);
}
BG.ward = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, o.night ? '#5a6f78' : '#cfe3d4');
  s += rect(-200, 820, W + 400, 480, o.night ? '#4a6066' : '#9fc7b4');
  for (let x = -200; x < W + 200; x += 70) s += stroke(`M${x},820 L${x},1300`, o.night ? '#3e5258' : '#87b3a0', 3);
  for (let y = 820; y < 1300; y += 70) s += stroke(`M-200,${y} L${W + 200},${y}`, o.night ? '#3e5258' : '#87b3a0', 3);
  s += rect(-200, 805, W + 400, 22, '#e8e4d8');
  if (o.window !== false) s += barredWindow(o.wx ?? 300, 520, 300, 380, o.night, t);
  if (o.calendar !== false && !o.night) s += g(rect(-70, -90, 140, 180, '#fff', `stroke="${SC_INK}" stroke-width="5"`) + rect(-70, -90, 140, 46, '#c9302c') + txt(0, -54, '1947', 34, '#fff') + [0, 1, 2, 3].map(i => [0, 1, 2].map(j => rect(-50 + j * 36, -30 + i * 28, 24, 18, '#e0dccf')).join('')).join(''), `translate(820,520)`);
  s += rect(-200, 1300, W + 400, 700, o.night ? '#6c6a5c' : '#d8c9a3');
  for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) s += path(`M${-200 + i * 130 + (j * 40)},${1300 + j * 110} l130,0 l${40},110 l-130,0Z`, o.night ? '#5c5a4e' : '#c7b68c');
  s += stroke('M-200,1300 L1280,1300', '#8a7a5a', 8);
  if (o.beds) for (const [bx, bs] of o.beds) s += ironBed(bx, 1330, bs);
  if (o.night) s += rect(-200, -200, W + 400, H + 400, '#0d1638', 'opacity=".35"') + path(`M${(o.wx ?? 300) - 150},700 L${(o.wx ?? 300) + 150},700 L${(o.wx ?? 300) + 420},1920 L${(o.wx ?? 300) - 300},1920Z`, '#cfe0ff', 'opacity=".12"');
  return s;
};
BG.dental = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#f3ead2');
  for (let x = -200; x < W + 200; x += 80) for (let y = 700; y < 1300; y += 80) s += rect(x + 3, y + 3, 74, 74, '#e6f0ec', `stroke="#c3d4cc" stroke-width="3"`);
  s += rect(-200, 680, W + 400, 20, '#cfc5ad');
  // tooth poster
  s += g(rect(-120, -160, 240, 320, '#fff', `stroke="${SC_INK}" stroke-width="6"`) + path('M-70,-100 Q-80,-130 -40,-130 Q0,-120 40,-130 Q80,-130 70,-100 Q66,-20 50,60 Q40,100 26,60 L14,10 Q0,0 -14,10 L-26,60 Q-40,100 -50,60 Q-66,-20 -70,-100Z', '#fff', `stroke="${SC_INK}" stroke-width="6"`) + circ(-22, -70, 7, SC_INK) + circ(22, -70, 7, SC_INK) + stroke('M-20,-40 Q0,-24 20,-40', SC_INK, 5), `translate(${o.px ?? 200},420)`);
  // shelf with bottles
  s += rect(560, 470, 420, 20, '#a0703f', `stroke="${SC_INK}" stroke-width="4"`);
  [['#7ec4a8', 600], ['#e8a13a', 680], ['#c9302c', 750], ['#5b8fd1', 830], ['#f4f1ea', 910]].forEach(([c, x], i) => { s += rect(x, 470 - 90 - (i % 2) * 20, 50, 90 + (i % 2) * 20, c, `stroke="${SC_INK}" stroke-width="4" rx="8"`) + rect(x + 10, 470 - 110 - (i % 2) * 20, 30, 22, '#4a4f5a', 'rx="4"'); });
  s += rect(-200, 1300, W + 400, 700, '#cfd8d4') + stroke('M-200,1300 L1280,1300', '#8a9590', 8);
  for (let i = 0; i < 10; i++) s += stroke(`M${-100 + i * 150},1300 L${-500 + i * 240},1920`, '#b6c2bd', 5);
  return s;
};
function dentalChair(x, y, s = 1) {
  return g(rect(-40, -60, 80, 60, '#4a4f5a') + ell(0, 0, 130, 20, '#4a4f5a')
    + path('M-170,-90 L150,-90 Q180,-90 180,-130 L180,-160 L-120,-160 Q-170,-160 -170,-120Z', '#2e8b7a', `stroke="${SC_INK}" stroke-width="6"`)
    + path('M100,-160 L150,-520 Q160,-560 200,-550 L230,-540 Q250,-520 240,-490 L180,-160Z', '#2e8b7a', `stroke="${SC_INK}" stroke-width="6"`), `translate(${x},${y}) scale(${s})`);
}
function dentalLamp(t) { return stroke('M1100,120 L880,260 L760,240', '#4a4f5a', 14) + ell(740, 250, 70, 46, '#f4f1ea', `stroke="${SC_INK}" stroke-width="6"`) + ell(740, 270, 50, 22, '#fff8c4'); }

BG.vipeholm = (t, o = {}) => {
  const n = o.night;
  let s = sky(n ? [[0, '#121c3c'], [1, '#33456f']] : [[0, '#8fa9c9'], [.6, '#c8d4e4'], [1, '#e8ecf3']]);
  if (n) s += moon(860, 300, 90);
  else s += sun(820, 330, 150, '#f6d7a0');
  s += cloud(200, 420, .9, n ? '#4a5a80' : '#f4f6fb');
  s += treeRow(1080, .9, n ? ['#1d3b3a', '#244a45'] : ['#2f5f4f', '#3a6b58'], '#f4f6fb', 14, 10);
  // the big brick institution
  const bx = o.bx ?? 540, by = 1150, sc = o.bs ?? 1;
  let b = rect(-480, -420, 960, 420, '#a8503a', `stroke="${SC_INK}" stroke-width="8"`);
  b += path('M-510,-420 L0,-560 L510,-420Z', '#5a3a3a', `stroke="${SC_INK}" stroke-width="8"`);
  b += rect(-90, -700, 180, 300, '#a8503a', `stroke="${SC_INK}" stroke-width="8"`) + path('M-115,-700 L0,-820 L115,-700Z', '#5a3a3a', `stroke="${SC_INK}" stroke-width="8"`);
  b += circ(0, -610, 46, '#f4f1ea', `stroke="${SC_INK}" stroke-width="6"`) + stroke('M0,-610 L0,-640 M0,-610 L22,-600', SC_INK, 5);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { if (r === 2 && (i === 3 || i === 4)) continue; const wx = -430 + i * 112, wy = -380 + r * 120; b += rect(wx, wy, 64, 84, n ? (((i * 7 + r * 3) % 5) ? '#2a3454' : '#ffd97a') : '#3a4a66', `stroke="#e8e4d8" stroke-width="7"`) + stroke(`M${wx + 32},${wy} L${wx + 32},${wy + 84}`, '#e8e4d8', 4); }
  b += rect(-70, -150, 140, 150, '#4a2d1a', `stroke="${SC_INK}" stroke-width="6"`) + path('M-70,-150 Q0,-210 70,-150Z', '#4a2d1a', `stroke="${SC_INK}" stroke-width="6"`);
  b += path('M-510,-420 L0,-560 L510,-420 L470,-410 L0,-536 L-470,-410Z', '#f4f6fb');
  s += g(b, `translate(${bx},${by}) scale(${sc})`, n ? 'opacity=".9"' : '');
  s += ground(1150, '#eef1f8', '#ffffff');
  if (o.fence) for (let i = -2; i < 16; i++) s += rect(i * 80, 1300, 14, 160, '#3f4652') + circ(i * 80 + 7, 1296, 10, '#3f4652');
  if (o.fence) s += rect(-200, 1330, W + 400, 12, '#3f4652') + rect(-200, 1420, W + 400, 12, '#3f4652');
  s += particles(t, 'snow', 40, 21);
  if (n) s += rect(-200, -200, W + 400, H + 400, '#0d1638', 'opacity=".2"');
  return s;
};
BG.home40s = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#f2d58a');
  const R = rng(4); for (let i = 0; i < 60; i++) s += circ((i % 10) * 120 + (Math.floor(i / 10) % 2) * 60, Math.floor(i / 10) * 140 + 140, 12, '#e3b960');
  s += g(rect(-170, -210, 340, 420, '#f4f1ea', `stroke="${SC_INK}" stroke-width="10"`) + rect(-150, -190, 300, 380, '#a9c8e6') + path('M-150,190 L-150,60 Q0,20 150,70 L150,190Z', '#f4f6fb') + stroke('M0,-190 L0,190 M-150,0 L150,0', '#f4f1ea', 12) + rect(-200, -230, 400, 50, '#c9302c', 'rx="10"'), `translate(${o.wx ?? 780},600)`);
  s += g(rect(-90, -110, 180, 220, '#7a4a22', `stroke="${SC_INK}" stroke-width="6"`) + rect(-70, -90, 140, 180, '#e8d9b8') + circ(0, -20, 40, '#d9ae7f') + path('M-60,90 Q0,20 60,90Z', '#3f6fb5'), `translate(${o.px ?? 220},520)`);
  s += rect(-200, 1250, W + 400, 700, '#a0703f');
  for (let i = 0; i < 14; i++) s += stroke(`M-200,${1250 + i * 60} L1280,${1250 + i * 60}`, '#7a5230', 4);
  s += rect(-200, 1236, W + 400, 22, '#7a4a22');
  return s;
};
BG.factory = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#8f9aa6');
  for (let i = 0; i < 6; i++) s += rect(-200 + i * 260, 0, 30, 1300, '#7a8591');
  s += stroke('M-200,260 L1280,260 M-200,330 L1280,330', '#5a6470', 26) + stroke('M300,260 L300,900 M800,330 L800,700', '#5a6470', 22);
  s += g(rect(-220, -60, 440, 120, '#f2c230', `stroke="${SC_INK}" stroke-width="8"`) + txt(0, 36, 'EXTRA STICKY', 78, SC_INK), `translate(540,560) rotate(-3)`);
  // the machine
  s += rect(560, 820, 360, 380, '#c9302c', `stroke="${SC_INK}" stroke-width="8" rx="14"`) + circ(740, 960, 70, '#f4f1ea', `stroke="${SC_INK}" stroke-width="6"`) + stroke(`M740,960 L${740 + Math.cos(t * 3) * 50},${960 + Math.sin(t * 3) * 50}`, SC_INK, 7);
  const pr = Math.abs(Math.sin(t * 4)) * 60;
  s += rect(700, 1150 + pr * .3, 80, 60, '#5a6470', `stroke="${SC_INK}" stroke-width="5"`);
  // conveyor
  s += rect(-200, 1260, W + 400, 60, '#3f4652', `stroke="${SC_INK}" stroke-width="6"`);
  for (let i = 0; i < 16; i++) s += circ(((i * 90 + t * 120) % 1480) - 200, 1290, 20, '#6b7682', `stroke="${SC_INK}" stroke-width="4"`);
  for (let i = 0; i < 8; i++) s += toffee(((i * 190 + t * 120) % 1480) - 200, 1222, .8, 0, ['#c8862e', '#b5702a'][i % 2]);
  s += rect(-200, 1320, W + 400, 700, '#6b6f78');
  return s;
};
BG.office = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#5e3a24');
  for (let i = 0; i < 8; i++) s += rect(-200 + i * 190, 0, 170, 1300, '#6e4630', `stroke="#4a2d1a" stroke-width="6"`);
  s += g(rect(0, 0, 520, 330, SC_BLUE, `stroke="${SC_INK}" stroke-width="8"`) + rect(150, 0, 70, 330, SC_YEL) + rect(0, 130, 520, 70, SC_YEL), `translate(280,260)`);
  s += rect(-200, 1300, W + 400, 700, '#8a2a2a') + rect(-200, 1290, W + 400, 20, '#4a2d1a');
  return s;
};
function podium(x, y) { return g(path('M-170,0 L-140,-360 L140,-360 L170,0Z', '#7a4a22', `stroke="${SC_INK}" stroke-width="8"`) + rect(-190, -390, 380, 40, '#5e3a24', `stroke="${SC_INK}" stroke-width="6"`) + circ(0, -200, 60, SC_YEL, `stroke="${SC_INK}" stroke-width="5"`) + stroke('M-20,-390 L-40,-470', '#3f4652', 8) + ell(-44, -480, 16, 24, '#3f4652'), `translate(${x},${y})`); }
BG.godis_street = (t, o = {}) => {
  let s = sky([[0, '#8ec5ee'], [1, '#dcefff']]);
  s += cloud(220, 260, 1) + cloud(860, 380, .8);
  const cols = ['#e8a13a', '#c9302c', '#4f9a7a', '#f2d58a', '#5b8fd1'];
  for (let i = 0; i < 6; i++) {
    const x = -100 + i * 230, h = 760 + (i % 3) * 90, c = cols[i % cols.length];
    s += rect(x, 1250 - h, 220, h, c, `stroke="${SC_INK}" stroke-width="6"`) + path(`M${x - 10},${1250 - h} L${x + 110},${1250 - h - 130} L${x + 230},${1250 - h}Z`, shade(c, -.3), `stroke="${SC_INK}" stroke-width="6"`);
    for (let r = 0; r < 3; r++) for (let j = 0; j < 2; j++) s += rect(x + 40 + j * 90, 1250 - h + 80 + r * 150, 50, 80, '#f4f6fb', `stroke="${SC_INK}" stroke-width="4"`);
  }
  // candy store (GODIS) in front
  s += rect(250, 760, 580, 500, '#f39ac0', `stroke="${SC_INK}" stroke-width="8"`);
  s += rect(230, 700, 620, 120, '#fff', `stroke="${SC_INK}" stroke-width="8" rx="16"`) + txt(540, 800, 'GODIS', 100, '#c9302c', `stroke="${SC_INK}" stroke-width="3"`);
  for (let i = 0; i < 6; i++) s += path(`M${250 + i * 97},830 L${347 + i * 97},830 L${347 + i * 97},880 Q${298 + i * 97},910 ${250 + i * 97},880Z`, i % 2 ? '#fff' : '#c9302c', `stroke="${SC_INK}" stroke-width="4"`);
  s += rect(300, 920, 480, 300, '#cfe8f5', `stroke="${SC_INK}" stroke-width="6"`);
  for (let i = 0; i < 4; i++) s += g(rect(-40, -100, 80, 100, '#fff', `stroke="${SC_INK}" stroke-width="4" rx="10" opacity=".9"`) + [0, 1, 2, 3, 4].map(k => circ(-20 + (k % 3) * 20, -30 - Math.floor(k / 3) * 30, 12, ['#e8253a', '#f2c230', '#6ac04f', '#7e57c2', '#f39ac0'][k])).join(''), `translate(${360 + i * 120},1200)`);
  if (o.flag !== false) s += sweFlag(40, 620, .9, t);
  s += ground(1250, '#c4c0b8') + rect(-200, 1360, W + 400, 30, '#a8a49c');
  if (o.confetti) s += particles(t, 'sparkles', 20, 5);
  return s;
};

// ---- characters ----
OUTFITS.pajama = { robe: '#dbe9f6', belt: '#b9cfe6', collar: '#f4f6fb' };
OUTFITS.labcoat = { robe: '#f7f7f2', belt: '#f7f7f2', collar: '#cfe0ee' };
OUTFITS.nurse = { robe: '#8fb3d6', belt: '#f7f7f2', collar: '#f7f7f2' };
const _bodySC = body;
body = o => {
  const out = o.outfit;
  if (out === 'pajama') {
    const robe = o.robe || OUTFITS.pajama.robe;
    let s = _bodySC({ ...o, outfit: 'tunic', robe, belt: o.belt || OUTFITS.pajama.belt, pattern: 'none' });
    const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, hw = 98 * thinK, top = -300, bot = -14;
    let st = '';
    for (let k = -.75; k <= .76; k += .25) st += stroke(`M${k * sw},${top + 6} L${k * hw},${bot}`, o.stripe || '#5b8fd1', 9);
    st += stroke(`M-30,${top + 2} L0,${top + 50} L30,${top + 2}`, '#f4f6fb', 12);
    for (let i = 0; i < 3; i++) st += circ(0, top + 70 + i * 36, 6, '#f4f6fb', `stroke="${SC_INK}" stroke-width="2"`);
    const hands = handPositions(o), skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
    s += st + rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, o.belt || OUTFITS.pajama.belt, `rx="8" stroke="${shade(o.belt || OUTFITS.pajama.belt, -.25)}" stroke-width="4"`);
    s += arm([-sw + 8, top + 34], hands[0], robe, skin) + arm([sw - 8, top + 34], hands[1], robe, skin);
    return s;
  }
  if (out === 'labcoat') {
    let s = _bodySC({ ...o, outfit: 'suit', robe: '#f7f7f2', belt: '#f7f7f2', collar: '#cfe0ee' });
    const top = -300;
    s += circ(0, top + 160, 7, '#cfc5ad') + circ(0, top + 210, 7, '#cfc5ad') + rect(28, top + 70, 40, 46, '#e6e2d6', `stroke="#b8b0a2" stroke-width="3"`) + stroke(`M40,${top + 64} L40,${top + 90} M54,${top + 64} L54,${top + 90}`, '#5b8fd1', 5);
    const hands = handPositions(o), skin = o.skin || SKIN, sw = 72;
    s += arm([-sw + 8, top + 34], hands[0], '#f7f7f2', skin) + arm([sw - 8, top + 34], hands[1], '#f7f7f2', skin);
    return s;
  }
  if (out === 'nurse') {
    let s = _bodySC({ ...o, outfit: 'dress', robe: o.robe || '#8fb3d6', belt: '#f7f7f2', collar: '#f7f7f2', pattern: 'none' });
    s += path('M-60,-150 L60,-150 L80,-20 L-80,-20Z', '#f7f7f2', `stroke="#cfc5ad" stroke-width="4"`);
    const hands = handPositions(o), sw = 72, top = -300;
    s += arm([-sw + 8, top + 34], hands[0], o.robe || '#8fb3d6', o.skin || SKIN) + arm([sw - 8, top + 34], hands[1], o.robe || '#8fb3d6', o.skin || SKIN);
    return s;
  }
  return _bodySC(o);
};
const _seatedSC = seatedBody;
seatedBody = o => {
  if (o.outfit === 'pajama') {
    let s = _seatedSC({ ...o, outfit: 'whiterobe', robe: '#dbe9f6', belt: '#b9cfe6', collar: '#f4f6fb' });
    for (let k = -.6; k <= .61; k += .3) s += stroke(`M${k * 70},-290 L${k * 95},-90`, '#5b8fd1', 8, 'opacity=".8"');
    return s;
  }
  return _seatedSC(o);
};
const _hatSC = hat;
hat = (o, r) => {
  if (o.hat === 'nursecap') return path(`M${-r * .75},${-r * .55} L${-r * .6},${-r * 1.15} L${r * .6},${-r * 1.15} L${r * .75},${-r * .55} Q0,${-r * .75} ${-r * .75},${-r * .55}Z`, '#fff', `stroke="#b8b0a2" stroke-width="5"`) + rect(-r * .2, -r * 1.02, r * .4, r * .1, '#c9302c') + rect(-r * .05, -r * 1.12, r * .1, r * .3, '#c9302c');
  if (o.hat === 'fedora') return path(`M${-r * 1.3},${-r * .5} Q0,${-r * .3} ${r * 1.3},${-r * .5} Q${r * 1.2},${-r * .7} ${r * .8},${-r * .65} L${r * .7},${-r * 1.3} Q0,${-r * 1.15} ${-r * .7},${-r * 1.3} L${-r * .8},${-r * .65} Q${-r * 1.2},${-r * .7} ${-r * 1.3},${-r * .5}Z`, o.hatCol || '#3a3f4a', `stroke="#1d1b22" stroke-width="5"`) + rect(-r * .76, -r * .8, r * 1.52, r * .16, '#1d1b22');
  return _hatSC(o, r);
};
const _beardSC = beard;
beard = (o, r) => {
  if (o.beard === 'mustache') return path(`M0,${r * .3} Q${-r * .3},${r * .2} ${-r * .56},${r * .4} Q${-r * .3},${r * .48} 0,${r * .38} Q${r * .3},${r * .48} ${r * .56},${r * .4} Q${r * .3},${r * .2} 0,${r * .3}Z`, o.hairColor || '#3b2a1e');
  return _beardSC(o, r);
};
// grin that shows the teeth; decay 0..1 turns them brown and knocks some out
const _mouthSC = mouth;
mouth = (o, r) => {
  if ((o.expr === 'grin' || o.teeth) && !o.talk && !o.chew) {
    const y = r * .42, d = o.decay || 0, sad = o.expr !== 'grin';
    let s = sad ? path(`M-46,${y + 22} Q0,${y - 26} 46,${y + 22} Q0,${y + 10} -46,${y + 22}Z`, '#5a1f14', `stroke="${INK}" stroke-width="5"`) : path(`M-46,${y - 10} Q0,${y + 50} 46,${y - 10}Z`, '#5a1f14', `stroke="${INK}" stroke-width="5"`);
    if (sad) { let tt = ''; for (let i = 0; i < 6; i++) { const x = -38 + i * 15.5, gone = d > .75 && (i === 1 || i === 4) || d > .9 && i === 2; if (gone) continue; const brown = d > (i % 3) * .2 + .2; tt += rect(x, y - 4 + Math.abs(i - 2.5) * 3, 13, 14, brown ? (d > .6 ? '#6b4a1e' : '#a8843a') : '#fff', `stroke="${INK}" stroke-width="2.5"`); } return s + tt; }
    for (let i = 0; i < 6; i++) {
      const x = -38 + i * 15.5, gone = d > .75 && (i === 1 || i === 4) || d > .9 && i === 2;
      if (gone) continue;
      const brown = d > (i % 3) * .2 + .2;
      s += rect(x, y - 10, 13, 16, brown ? (d > .6 ? '#6b4a1e' : '#a8843a') : '#fff', `stroke="${INK}" stroke-width="2.5"`);
    }
    return s;
  }
  return _mouthSC(o, r);
};
const _headSC = head;
head = o => {
  let s = _headSC(o);
  const r = 100, ex = r * .38, ey = -r * .08;
  if (o.glasses) s += circ(-ex, ey, 32, 'none', `stroke="${INK}" stroke-width="7"`) + circ(ex, ey, 32, 'none', `stroke="${INK}" stroke-width="7"`) + stroke(`M${-ex + 32},${ey - 4} L${ex - 32},${ey - 4} M${-ex - 32},${ey - 6} L${-r * .98},${ey - 16} M${ex + 32},${ey - 6} L${r * .98},${ey - 16}`, INK, 6);
  if (o.headMirror) s += stroke(`M${-r * .98},${-r * .55} Q0,${-r * .9} ${r * .98},${-r * .55}`, '#3f4652', 10) + circ(0, -r * .7, 30, '#dfe6ee', `stroke="${INK}" stroke-width="6"`) + circ(-8, -r * .74, 10, '#fff');
  if (o.ache) s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${r * .95},${-r * .35})"`) + stroke(`M${r * 1.05},${r * .2} l18,-10 l-8,22 l20,-8`, '#e8253a', 5);
  return s;
};
const _propsSC = propsSvg;
propsSvg = (o, front) => {
  let s = _propsSC(o, front);
  if (!front) return s;
  const P = o.props || [];
  const [hx, hy] = handPositions(o)[1];
  const [lx, ly] = handPositions(o)[0];
  if (P.includes('toffee')) s += toffee(hx, hy - 34, .8, -20);
  if (P.includes('strand')) s += strand(0, -334, hx - 8, hy - 26, o.t || 0, 9) + toffee(hx, hy - 34, .7, -20);
  if (P.includes('clipboard')) s += g(rect(-60, -80, 120, 160, '#a0703f', `stroke="${SC_INK}" stroke-width="5" rx="8"`) + rect(-48, -62, 96, 130, '#fff') + rect(-24, -90, 48, 22, '#5a6470', 'rx="5"') + [0, 1, 2, 3].map(i => stroke(`M-36,${-36 + i * 26} L36,${-36 + i * 26}`, '#b8ad94', 5)).join(''), `translate(${lx + 30},${ly - 50}) rotate(-8)`);
  if (P.includes('pencil')) s += g(rect(-6, -70, 12, 80, '#f2c230', `stroke="${SC_INK}" stroke-width="3"`) + path('M-6,10 L6,10 L0,26Z', '#2a1a10'), `translate(${hx},${hy}) rotate(${o.pencilRot ?? 30})`);
  if (P.includes('mirror')) s += g(stroke('M0,0 L0,-90', '#9aa5b1', 8) + circ(0, -100, 22, '#dfe6ee', `stroke="${SC_INK}" stroke-width="5"`), `translate(${hx},${hy}) rotate(${o.mirrorRot ?? -30})`);
  if (P.includes('porridge')) s += g(path('M-90,-10 Q0,90 90,-10Z', '#f4f1ea', `stroke="${SC_INK}" stroke-width="5"`) + ell(0, -10, 90, 20, '#cfc8b4', `stroke="${SC_INK}" stroke-width="4"`) + stroke('M30,-20 L90,-120', '#9aa5b1', 9), `translate(0,-150)`);
  if (P.includes('money')) s += g(path('M-60,40 Q-80,-30 -30,-50 L30,-50 Q80,-30 60,40Z', '#c9a26b', `stroke="${SC_INK}" stroke-width="5"`) + stroke('M-30,-50 Q0,-80 30,-50', SC_INK, 5) + txt(0, 26, 'KR', 44, '#2f6b4f'), `translate(${hx},${hy + 40})`);
  if (P.includes('sack')) s += g(path('M-80,60 Q-100,-60 -40,-80 L40,-80 Q100,-60 80,60Z', '#f4ecd8', `stroke="${SC_INK}" stroke-width="5"`) + txt(0, 20, 'SOCKER', 38, SC_BLUE), `translate(${lx},${ly + 60})`);
  if (P.includes('candybag')) s += g(path('M-40,-60 L40,-60 L50,60 L-50,60Z', '#fff', `stroke="${SC_INK}" stroke-width="5"`) + [0, 1, 2, 3, 4].map(k => circ(-24 + (k % 3) * 24, -10 + Math.floor(k / 3) * 30, 12, ['#e8253a', '#f2c230', '#6ac04f', '#7e57c2', '#f39ac0'][k])).join(''), `translate(${hx},${hy + 50})`);
  return s;
};

const HERO = { outfit: 'pajama', hair: 'shaggy', hairColor: '#e3b94a' };
const HERO_KID = { outfit: 'tunic', hair: 'shaggy', hairColor: '#e3b94a', robe: '#e8a13a', belt: '#7a4a22' };
const DENTIST = { outfit: 'labcoat', hair: 'short', hairColor: '#cfcfcf', glasses: true, headMirror: true, beard: 'mustache', browColor: '#9a9a9a' };
const NURSE = { outfit: 'nurse', hair: 'bob', hairColor: '#8a4a2a', hat: 'nursecap' };
const RES = (robe, hair, hc, skin) => ({ outfit: 'pajama', robe, stripe: shade(robe, -.35), belt: shade(robe, -.12), hair, hairColor: hc, skin });

// =====================================================================
window.STORY = {
  title: 'The Candy Eater',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    kid: HERO_KID,
    dentist: DENTIST,
    nurse: NURSE,
    mom: { outfit: 'dress', hair: 'updo', hairColor: '#b8862e', robe: '#4f9a7a', pattern: 'dots', belt: '#f2c94c', collar: '#f4f1ea' },
    official: { outfit: 'suit', hair: 'short', hat: 'fedora', beard: 'mustache', robe: '#3a3f4a' },
    boss: { outfit: 'suit', hair: 'bald', hat: 'fedora', hatCol: '#5a3a2a', robe: '#4a3a5a' },
    r1: RES('#f2d6d6', 'curly', '#3b2a1e'),
    r2: RES('#d9ecd2', 'short', '#5a3a2a', '#c99a6e'),
    r3: RES('#efe3c2', 'bob', '#2a1d17'),
    r4: RES('#e3d7f0', 'bald', '#2a1d17', '#e0b88f'),
    kidA: { outfit: 'dress', hair: 'buns', hairColor: '#e3b94a', robe: '#e8253a', pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c' },
    kidB: { outfit: 'tunic', hair: 'short', hairColor: '#8a5a2b', robe: '#3f6fb5', belt: '#2a3a5a' },
    kidC: { outfit: 'tunic', hair: 'curly', hairColor: '#2a1d17', robe: '#6ac04f', belt: '#2f6b4f', skin: '#a8754a' },
  },
  captions: {
    skip: ['The Candy Eater'],
    red: ['you have to live one', 'so cooked', 'tell you why', 'For life', 'twenty-four a day', 'On purpose', 'turn brown', 'counts the holes', 'a test', 'rot a human mouth', 'sugar companies', 'every tooth', 'on Saturdays', 'who paid for it', 'Vipeholm'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Candy Eater-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE CANDY EATER', halo: true, bg: '#6e1a1a', char: { ...HERO, props: ['strand'], hands: [[-90, -125], [150, -240]], expr: 'worried' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3 } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'tunic', hair: 'short', expr: 'grimace', robe: '#c2342b' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', hat: 'crown', expr: 'smug', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'curly', expr: 'shocked', robe: '#7e57c2' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', expr: 'dead', beard: 'full' } },
      { label: 'THE STOMACH WINDOW', char: { outfit: 'whiterobe', hair: 'shaggy', expr: 'worried' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Candy Eater-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, props: ['strand'], hands: [[-90, -125], [150, -240]], expr: 'worried',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE CANDY', 'EATER'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're eating toffee", bg: 'ward', music: 'mischief',
      cam: { s0: 1.1, s1: 1.18, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.5, props: ['strand'], hands: [[-90, -125], [170, -250]], expr: 'happy',
        keys: [{ at: 'sticky', expr: 'worried' }, { at: 'stuck', expr: 'shocked' }, { at: 'stuck', fx: 'shake', dur: .4, amp: 10 }] }],
      front: (t) => toffeeBowl(860, 1830, .9),
      sfx: [{ at: 'toffee', name: 'squish', gain: -6 }, { at: 'stuck', name: 'squish', gain: -3 }],
    },
    { at: 'And every day', bg: 'ward', bgo: { beds: [[880, .9]] },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'hero', x: 330, y: 1760, s: 1.3, expr: 'worried', pose: 'hold', look: 1 },
        { id: 'nurse', x: 1300, y: 1760, s: 1.3, expr: 'neutral', pose: 'hold', flip: true, keys: [{ at: 'every day', x: 780, dur: .5, ease: 'out' }] }],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('more')) / .3); return toffeeBowl(540, 1800, .8 + k * .2, 6 + Math.round(k * 8)) + (k > 0 ? toffeePile(540, 1690, k, 5, 9) : ''); },
      sfx: [{ at: 'more', name: 'pop' }],
    },
    { at: 'But nobody will tell you why', bg: 'ward',
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'nurse', x: 230, y: 1830, s: 1.3, expr: 'smug', z: 1 },
        { id: 'dentist', x: 850, y: 1830, s: 1.35, expr: 'smug', pose: 'hold', props: ['clipboard', 'pencil'], z: 1 },
        { id: 'hero', x: 540, y: 1790, s: 1.45, expr: 'worried', look: -1, z: 2, keys: [{ at: 'why', look: 1, dur: .2 }, { at: 'why', expr: 'scared' }] }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Sweden', bg: 'vipeholm', bgo: { bs: .8, bx: 540 }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => sweFlag(870, 760, .9, t),
      overlays: [{ type: 'location', title: 'SWEDEN', sub: '1947', y: 170 }],
    },
    { at: 'You were born', bg: 'home40s',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'mom', x: 640, y: 1800, s: 1.45, expr: 'happy', hands: [[-150, -130], [-20, -200]] },
        { id: 'kid', x: 360, y: 1800, s: 1.05, expr: 'happy', z: 2, keys: [{ at: 'disability', fx: 'hop', dur: .35, amp: 30 }] }],
      sfx: [{ at: 'born', name: 'sparkle', gain: -8 }],
    },
    { at: 'And back then', bg: 'home40s',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [
        { id: 'official', x: 860, y: 1800, s: 1.35, expr: 'angry', pose: 'point', flip: true, props: ['clipboard'] },
        { id: 'mom', x: 470, y: 1800, s: 1.35, expr: 'sad', pose: 'cover', keys: [{ at: 'For life', expr: 'shocked' }] },
        { id: 'kid', x: 220, y: 1800, s: 1.0, expr: 'worried', look: 1, keys: [{ at: 'For life', expr: 'scared' }] }],
      shakes: [{ at: 'For life', amp: 12, dur: .3 }],
      sfx: [{ at: 'For life', name: 'boom', gain: -5 }],
    },
    { at: 'To a giant hospital', bg: 'vipeholm', bgo: { fence: true }, music: 'dark',
      cam: { s0: 1.15, s1: 1.0, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.1, expr: 'worried', lookY: -1, flip: true }],
      overlays: [{ type: 'label', at: 'Vipeholm', text: 'VIPEHOLM', size: 130, y: 190 }],
      sfx: [{ at: 'giant', name: 'gong', gain: -8 }],
    },
    { at: 'Hundreds of people', bg: 'ward', bgo: { beds: [[180, .8], [900, .8]] },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'r1', x: 150, y: 1700, s: .95, expr: 'neutral', z: 0 },
        { id: 'r2', x: 400, y: 1690, s: .95, expr: 'sad', z: 0 },
        { id: 'r3', x: 680, y: 1700, s: .95, expr: 'neutral', z: 0 },
        { id: 'r4', x: 930, y: 1690, s: .95, expr: 'sad', z: 0 },
        { id: 'hero', x: 540, y: 1880, s: 1.2, expr: 'neutral', z: 2, keys: [{ at: 'just like you', expr: 'happy' }] }],
    },
    { at: 'The food is plain', bg: 'ward', bgo: { calendar: false },
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'neutral', pose: 'hold', props: ['porridge'], keys: [{ at: 'no sugar', expr: 'sad' }] }],
      overlays: [{ type: 'poster', at: 'no sugar', lines: [['ALMOST NO', 'w'], ['SUGAR', 'r']], y: 140 }],
    },
    { at: 'Then one day, a dentist', bg: 'ward', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [
        { id: 'hero', x: 260, y: 1790, s: 1.3, expr: 'neutral', look: 1, keys: [{ at: 'dentist', expr: 'shocked' }] },
        { id: 'dentist', x: 1350, y: 1790, s: 1.35, expr: 'happy', pose: 'hold', flip: true, keys: [{ at: 'walks', x: 780, dur: .6, ease: 'out' }] }],
      sfx: [{ at: 'walks', name: 'whoosh' }],
    },
    { at: 'With a giant box', bg: 'ward',
      cam: { s0: 1.0, s1: 1.06, oy: 1150 },
      back: (t) => rays(540, 1500, '#fff6c8', 18, .2, t),
      actors: [{ id: 'dentist', x: 800, y: 1800, s: 1.3, expr: 'happy', pose: 'armsUp' }],
      front: (t, lt, sh) => toffeeBox(400, 1830, 1.0, clamp((t - sh.R('toffee')) / .35)),
      particles: [{ kind: 'sparkles', n: 18, seed: 5 }],
      sfx: [{ at: 'box', name: 'thud', gain: -6 }, { at: 'toffee', name: 'sparkle' }],
    },
    { at: 'He smiles and says', bg: 'ward',
      cam: { s0: 1.25, s1: 1.32, oy: 950 },
      actors: [
        { id: 'hero', x: 150, y: 1900, s: 1.2, expr: 'shocked', look: 1, z: 2 },
        { id: 'dentist', x: 600, y: 1880, s: 1.55, expr: 'happy', pose: 'hold', props: ['toffee'], talk: true, z: 1, keys: [{ at: 'for you$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'these are', text: 'THESE ARE<br>FOR YOU!', x: 640, y: 640 }],
    },
    { at: 'And you love them', bg: 'ward',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.5, expr: 'happy', pose: 'armsUp', keys: [{ at: 'love', fx: 'hop', dur: .4, amp: 50 }] }],
      particles: [{ kind: 'sparkles', n: 22, seed: 8 }],
      front: (t) => toffeePile(540, 1880, 1.3, 10, 4),
      sfx: [{ at: 'love', name: 'sparkle', gain: -4 }],
    },
    { at: 'First a few', bg: 'ward', bgo: { calendar: false },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.3, chew: true, pose: 'chew', expr: 'happy', keys: [{ at: 'twenty-four', expr: 'worried' }] }],
      front: (t, lt, sh) => {
        const t1 = sh.R('twenty-four'), k = clamp((t - t1) / .9);
        const n = t < t1 ? 3 : Math.round(lerp(3, 24, Ease.out(k)));
        let s = '';
        for (let i = 0; i < n; i++) s += toffee(130 + (i % 6) * 164, 1880 - Math.floor(i / 6) * 70 - (i % 2) * 10, .85, ((i * 37) % 50) - 25, ['#c8862e', '#b5702a', '#d99a3e'][i % 3]);
        const pop = t < t1 ? 1 : 1 + .15 * Math.max(0, 1 - (t - t1 - .9) / .2);
        s += g(txt(0, 0, n, 190, '#fff', `stroke="${SC_INK}" stroke-width="12" paint-order="stroke"`) + txt(0, 70, 'A DAY', 64, '#FFD21F', `stroke="${SC_INK}" stroke-width="8" paint-order="stroke"`), `translate(790,520) scale(${pop})`);
        return s;
      },
      sfx: [{ at: 'few', name: 'pop' }, { at: 'twenty-four', name: 'riser', gain: -8 }, { at: 'a day', name: 'pop_hi' }],
    },
    { at: "They're extra sticky", bg: 'ward', bgo: { calendar: false }, capY: 760,
      cam: { s0: 1.4, s1: 1.55, oy: 820 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, props: ['strand'], hands: [[-90, -125], [200, -200]], expr: 'grimace', keys: [{ at: 'sticky', fx: 'shake', dur: .4, amp: 8 }] }],
      sfx: [{ at: 'sticky', name: 'squish' }],
    },
    { at: 'A candy factory', bg: 'factory', trans: 'whip',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'boss', x: 260, y: 1800, s: 1.3, expr: 'smug', pose: 'point', keys: [{ at: 'On purpose', fx: 'nod', dur: .5 }] }],
      sfx: [{ at: 'factory', name: 'thud', gain: -8 }, { at: 'On purpose', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'Your teeth start to ache', bg: 'ward', bgo: { calendar: false },
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1790, s: 1.5, expr: 'grimace', pose: 'cover', hands: [[-90, -125], [120, -330]], ache: true, shiver: 2 }],
      shakes: [{ at: 'ache', amp: 6, dur: .3 }],
    },
    { at: 'Then they turn brown', bg: 'ward', bgo: { calendar: false }, capY: 760,
      cam: { s0: 1.7, s1: 1.8, oy: 760 },
      actors: [{ id: 'hero', x: 540, y: 1790, s: 1.5, expr: 'grin', decay: .1, keys: [{ at: 'brown', decay: .65, dur: .5 }] }],
      sfx: [{ at: 'brown', name: 'uhoh', gain: -6 }],
    },
    { at: 'Every few months', bg: 'dental', music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => dentalChair(420, 1760, 1.15),
      actors: [
        { id: 'hero', x: 380, y: 1640, s: 1.05, pose: 'seated', expr: 'scared', z: 1 },
        { id: 'dentist', x: 830, y: 1800, s: 1.35, expr: 'neutral', pose: 'point', flip: true, props: ['mirror'], mirrorRot: -60, z: 2 }],
      front: (t) => dentalLamp(t),
      sfx: [{ at: 'mouth', name: 'tick' }],
    },
    { at: 'And writes it down', bg: 'dental',
      cam: { s0: 1.0, s1: 1.04 },
      front: (t, lt, sh) => toothBook(540, 1100, 1.4, clamp((t - sh.t0) / 1.4)),
      sfx: [{ at: 'writes', name: 'typing', gain: -8 }],
    },
    { at: 'He just counts the holes', bg: 'dental',
      cam: { s0: 1.25, s1: 1.35, oy: 950 },
      actors: [{ id: 'dentist', x: 540, y: 1880, s: 1.6, expr: 'smug', pose: 'hold', props: ['clipboard', 'pencil'], keys: [{ at: 'holes', fx: 'nod', dur: .5 }] }],
      sfx: [{ at: 'holes', name: 'ding', gain: -6 }],
    },
    { at: 'Nobody asks if you want this', bg: 'ward', bgo: { night: true, beds: [[540, 1.25]] },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 520, y: 1620, s: .95, pose: 'seated', expr: 'sad' }],
    },
    { at: 'Nobody asks your family', bg: 'home40s',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'mom', x: 700, y: 1780, s: 1.45, expr: 'sad', look: 1, lookY: -1 }],
      back: (t) => rect(-200, -200, W + 400, H + 400, '#0d1638', 'opacity=".18"'),
    },

    // ---------------- TWIST ----------------
    { at: 'Because it was never a gift', bg: 'dental', trans: 'flash', music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'dentist', x: 540, y: 1820, s: 1.45, expr: 'smug', pose: 'hold', props: ['clipboard'], keys: [{ at: 'a test', fx: 'shake', dur: .4, amp: 8 }] }],
      overlays: [{ type: 'poster', at: 'It was a test', lines: [['IT WAS A', 'w'], ['TEST', 'r']], y: 130 }],
      sfx: [{ at: 'test', name: 'reveal_hit', gain: -3 }],
    },
    { at: 'How much candy', bg: 'dental',
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt, sh) => {
        const k = clamp(lt / 1.8);
        let s = rect(140, 520, 800, 900, '#fff', `stroke="${SC_INK}" stroke-width="10" rx="20"`);
        s += stroke('M240,1300 L860,1300 M240,1300 L240,620', SC_INK, 10);
        s += txt(560, 1380, 'CANDY →', 60, '#5a4a3a') + `<text x="190" y="980" text-anchor="middle" font-family="Anton" font-size="60" fill="#5a4a3a" transform="rotate(-90 190 980)">HOLES →</text>`;
        const pts = []; for (let i = 0; i <= 20; i++) { const q = i / 20; if (q > k) break; pts.push(`${240 + q * 600},${1300 - Math.pow(q, 1.8) * 640}`); }
        if (pts.length > 1) s += stroke('M' + pts.join(' L'), '#e8253a', 14);
        return s;
      },
      sfx: [{ at: 'rot', name: 'boom', gain: -6 }],
    },
    { at: 'And the sugar companies', bg: 'office',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'boss', x: 260, y: 1800, s: 1.3, expr: 'smug', pose: 'hold', props: ['sack', 'money'], hands: [[-60, -150], [150, -190]] },
        { id: 'dentist', x: 800, y: 1800, s: 1.3, expr: 'happy', flip: true, pose: 'point', keys: [{ at: 'pay', fx: 'hop', dur: .35, amp: 30 }] }],
      sfx: [{ at: 'pay', name: 'ding', gain: -4 }],
    },
    { at: 'Hundreds of you', bg: 'ward', bgo: { night: true, beds: [[180, .8], [900, .8]] },
      cam: { s0: 1.08, s1: 1.0 },
      actors: [
        { id: 'r1', x: 140, y: 1700, s: .95, expr: 'sad' },
        { id: 'r2', x: 390, y: 1690, s: .95, expr: 'sad' },
        { id: 'r3', x: 690, y: 1700, s: .95, expr: 'sad' },
        { id: 'r4', x: 940, y: 1690, s: .95, expr: 'sad' },
        { id: 'hero', x: 540, y: 1880, s: 1.2, expr: 'sad', z: 2 }],
    },
    { at: 'Some lose almost every tooth', bg: 'ward', bgo: { night: true, calendar: false }, capY: 760,
      cam: { s0: 1.5, s1: 1.6, oy: 820 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'sad', teeth: true, decay: .65, keys: [{ at: 'every tooth', decay: 1, dur: .4 }] }],
      sfx: [{ at: 'tooth', name: 'sad', gain: -6 }],
    },
    { at: 'Then the dentists publish', bg: 'dental', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'dentist', x: 540, y: 1820, s: 1.35, expr: 'happy', pose: 'armsUp', keys: [{ at: 'answer', fx: 'hop', dur: .4, amp: 40 }] }],
      front: (t, lt, sh) => { const k = Ease.back(clamp((t - sh.R('answer')) / .4)); if (k <= 0) return ''; return g(rect(-280, -180, 560, 360, '#f4f1ea', `stroke="${SC_INK}" stroke-width="8"`) + txt(0, -100, 'DENTAL JOURNAL', 56, SC_INK) + stroke('M-240,-80 L240,-80', SC_INK, 5) + txt(0, 10, 'SUGAR', 100, '#e8253a') + txt(0, 110, 'ROTS TEETH!', 90, SC_INK), `translate(540,560) rotate(${(1 - k) * 360 - 5}) scale(${k})`); },
      sfx: [{ at: 'publish', name: 'whoosh_big', gain: -6 }],
    },
    { at: 'Sugar between meals', bg: 'ward', bgo: { calendar: false },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.4, expr: 'sad', pose: 'hold', props: ['toffee'] }],
      overlays: [{ type: 'poster', at: 'Sugar between', lines: [['SUGAR BETWEEN MEALS', 'w'], ['= ROTTEN TEETH', 'r']], sizes: [92, 120], y: 150 }],
    },
    { at: 'So Sweden makes a new rule', bg: 'office', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'official', x: 540, y: 1600, s: 1.2, expr: 'neutral', pose: 'point', talk: true, keys: [{ at: 'rule$', talk: false }] }],
      front: (t) => podium(540, 1900),
      sfx: [{ at: 'rule', name: 'gong', gain: -8 }],
    },
    { at: 'Kids only get candy', bg: 'godis_street',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'kidA', x: 260, y: 1820, s: 1.05, expr: 'shocked', keys: [{ at: 'Saturdays', expr: 'happy' }, { at: 'Saturdays', fx: 'hop', dur: .4, amp: 40 }] },
        { id: 'kidB', x: 540, y: 1840, s: 1.1, expr: 'shocked', keys: [{ at: 'Saturdays', expr: 'happy' }, { at: 'Saturdays', fx: 'hop', dur: .4, amp: 40 }] },
        { id: 'kidC', x: 820, y: 1820, s: 1.05, expr: 'shocked', keys: [{ at: 'Saturdays', expr: 'happy' }, { at: 'Saturdays', fx: 'hop', dur: .4, amp: 40 }] }],
      overlays: [{ type: 'poster', at: 'only get', lines: [['CANDY ONLY ON', 'w'], ['SATURDAYS', 'y']], sizes: [100, 150], y: 130 }],
      sfx: [{ at: 'Saturdays', name: 'fanfare', gain: -6 }],
    },
    { at: 'Today, Swedish kids', bg: 'godis_street', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'kidA', x: -150, y: 1800, s: .9, expr: 'happy', pose: 'armsUp', keys: [{ at: 'run', x: 300, dur: 1.0, ease: 'out' }, { at: 'run', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'kidB', x: -350, y: 1850, s: 1.0, expr: 'happy', pose: 'armsUp', keys: [{ at: 'candy store', x: 560, dur: 1.0, ease: 'out' }] },
        { id: 'kidC', x: 1300, y: 1820, s: .95, expr: 'happy', pose: 'armsUp', flip: true, keys: [{ at: 'run', x: 820, dur: 1.1, ease: 'out' }] }],
      overlays: [{ type: 'label', at: 'every Saturday', text: 'LÖRDAGSGODIS', size: 110, y: 180 }],
      sfx: [{ at: 'run', name: 'whoosh_fast' }],
    },
    { at: "It's a national tradition", bg: 'godis_street', bgo: { confetti: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      actors: [
        { id: 'kidA', x: 260, y: 1820, s: 1.05, expr: 'happy', pose: 'wave', props: ['candybag'], hands: [[-90, -125], [110, -150]] },
        { id: 'kidB', x: 540, y: 1840, s: 1.1, expr: 'happy', props: ['candybag'], hands: [[-90, -125], [110, -150]] },
        { id: 'kidC', x: 820, y: 1820, s: 1.05, expr: 'happy', props: ['candybag'], hands: [[-90, -125], [110, -150]] }],
      sfx: [{ at: 'tradition', name: 'sparkle', gain: -6 }],
    },
    { at: 'And almost nobody remembers', bg: 'vipeholm', bgo: { fence: true }, music: 'dark', trans: 'fade',
      cam: { s0: 1.0, s1: 1.1, oy: 1250 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.05, expr: 'sad', keys: [{ at: 'paid', expr: 'serene' }] }],
      sfx: [{ at: 'paid', name: 'little_bell', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'vipeholm', bgo: { night: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.2, oy: 1100 },
    },
    { at: 'Just look up', bg: 'ward', bgo: { night: true, calendar: false }, capY: 760,
      cam: { s0: 1.2, s1: 1.32, oy: 1000 },
      actors: [
        { id: 'dentist', x: 1350, y: 1900, s: 1.5, expr: 'smug', pose: 'hold', props: ['toffee'], flip: true, z: 1, keys: [{ at: 'Vipeholm$+0.3', x: 900, dur: .3, ease: 'out' }] },
        { id: 'hero', x: 460, y: 1880, s: 1.5, expr: 'neutral', z: 2, keys: [{ at: 'Vipeholm$+0.3', expr: 'scared' }, { at: 'Vipeholm$+0.3', look: 1, dur: .15 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'VIPEHOLM', typeDur: .9, y: 140 }],
      sfx: [{ at: 'Vipeholm$+0.3', name: 'boom', gain: -4 }],
    },
  ],
};
