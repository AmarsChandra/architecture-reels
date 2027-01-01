// THE DOUBLE SURVIVOR — storyboard (Tsutomu Yamaguchi, Hiroshima 6 Aug 1945 -> Nagasaki 9 Aug 1945).
// Tone: gentle. Flashes, silence and bandages only. No clouds of destruction, no injuries shown.
// Episode-only art (WORKFLOW Step 3b): round glasses + head/arm bandages, 1940s Hiroshima street,
// the Industrial Promotion Hall (whole + skeleton), shipyard, shelter, steam train, Nagasaki harbor,
// office with big window, tatami room, hillside tunnel, speech hall, peace park, lantern river; props.

// =====================================================================
// CHARACTER EXTRAS
// =====================================================================
const _hatDS = hat;
hat = (o, r) => {
  let s = '';
  // head bandage (0..1 = how many wraps)
  const b = o.bandage || 0;
  if (b > 0) {
    const W0 = '#f7f4ec', E = 'stroke="#b9b2a2" stroke-width="4"';
    if (b > .05) s += path(`M${-r * 1.02},${-r * .42} Q0,${-r * .62} ${r * 1.02},${-r * .42} L${r * .98},${-r * .18} Q0,${-r * .38} ${-r * .98},${-r * .18}Z`, W0, E);
    if (b > .45) s += path(`M${-r * .95},${-r * .62} Q${-r * .1},${-r * 1.05} ${r * .7},${-r * .78} L${r * .78},${-r * .55} Q0,${-r * .82} ${-r * 1.0},${-r * .38}Z`, W0, E);
    if (b > .75) s += rect(r * .42, r * .08, r * .4, r * .3, W0, `rx="6" ${E} transform="rotate(-12)"`) + stroke(`M${r * .5},${r * .12} L${r * .74},${r * .34} M${r * .74},${r * .12} L${r * .5},${r * .34}`, '#d9d2c2', 3);
    if (b > .05) s += stroke(`M${r * .98},${-r * .3} q${r * .35},${r * .1} ${r * .42},${r * .5}`, W0, 16) + stroke(`M${r * .98},${-r * .3} q${r * .25},${r * .2} ${r * .2},${r * .6}`, W0, 14);
  }
  if (o.glasses) {
    const gc = o.glassCol || '#2a1a10';
    s += circ(-r * .38, -r * .08, r * .3, 'rgba(220,235,245,.18)', `stroke="${gc}" stroke-width="6"`) + circ(r * .38, -r * .08, r * .3, 'rgba(220,235,245,.18)', `stroke="${gc}" stroke-width="6"`)
      + stroke(`M${-r * .08},${-r * .12} Q0,${-r * .18} ${r * .08},${-r * .12} M${-r * .68},${-r * .12} L${-r * .98},${-r * .2} M${r * .68},${-r * .12} L${r * .98},${-r * .2}`, gc, 5);
  }
  if (o.stache) s += path(`M0,${r * .3} Q${-r * .3},${r * .2} ${-r * .42},${r * .4} Q${-r * .2},${r * .34} 0,${r * .4} Q${r * .2},${r * .34} ${r * .42},${r * .4} Q${r * .3},${r * .2} 0,${r * .3}Z`, o.stacheCol || '#2a1d17');
  if (o.ring) { // ears ringing: little arcs beside the head
    const k = ((o.t || 0) * 3) % 1;
    for (const sd of [-1, 1]) for (const d of [0, .5]) { const q = (k + d) % 1; s += stroke(`M${sd * r * (1.15 + q * .5)},${-r * .3} Q${sd * r * (1.3 + q * .6)},0 ${sd * r * (1.15 + q * .5)},${r * .3}`, '#fff', 7, `opacity="${(1 - q).toFixed(2)}"`); }
  }
  return s + _hatDS(o, r);
};
// left-arm bandage drawn over the arm
const _bodyDS = body;
body = o => {
  let s = _bodyDS(o);
  if (o.armBandage) {
    const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, top = -300;
    const from = [-sw + 8, top + 34], to = handPositions(o)[0];
    const mx = (from[0] + to[0]) / 2 + (to[0] > from[0] ? -10 : 10), my = (from[1] + to[1]) / 2 + 12;
    const d = `M${lerp(from[0], mx, .35)},${lerp(from[1], my, .35)} Q${mx},${my} ${lerp(mx, to[0], .8)},${lerp(my, to[1], .8)}`;
    s += stroke(d, '#b9b2a2', 44) + stroke(d, '#f7f4ec', 38) + stroke(d, '#d9d2c2', 38, 'stroke-dasharray="4 18" stroke-linecap="butt"');
  }
  return s;
};

const HERO = { outfit: 'suit', hair: 'short', robe: '#8a7d55', belt: '#8a7d55', collar: '#efe9dc', glasses: true, pattern: 'none' };
const HERO_B = { ...HERO, bandage: 1, armBandage: true };
const OLD = { ...HERO, robe: '#3a3d4c', belt: '#3a3d4c', hairColor: '#e6e2da', browColor: '#e6e2da' };
const BOSS = { outfit: 'suit', hair: 'short', robe: '#2f3240', hairColor: '#5b5b5b', stache: true, stacheCol: '#4a4a4a', glasses: true, glassCol: '#5a3a1a' };
const WIFE = { outfit: 'kimono', hair: 'updo', robe: '#5d6f95', belt: '#c9a86a', collar: '#f3efe6', pattern: 'dots' };
const CO1 = { outfit: 'suit', hair: 'short', robe: '#6f6a52', collar: '#efe9dc', bandage: .5 };
const CO2 = { outfit: 'suit', hair: 'short', robe: '#59606e', collar: '#efe9dc', bandage: .8, glasses: true };
const DOC = { outfit: 'whiterobe', hair: 'short', hairColor: '#3a3a3a', glasses: true, pattern: 'none' };

// =====================================================================
// PROPS
// =====================================================================
const dsBaby = (x, y, s = 1, t = 0) => g(ell(0, 0, 70, 46, '#f3ead6', 'stroke="#c9b997" stroke-width="5"') + circ(-34, -6, 30, '#e7bf90', 'stroke="#b78e62" stroke-width="3"') + stroke('M-44,-8 q5,-4 10,0 M-30,-8 q5,-4 10,0', '#3a2416', 3) + ell(-46, 6, 6, 4, '#f08a8a', 'opacity=".6"') + stroke('M10,-30 Q30,0 10,34', '#d9ccb0', 4), `translate(${x},${y + Math.sin(t * 2) * 2}) scale(${s})`);
const dsPlane = (x, y, s = 1) => g(ell(0, 0, 120, 16, '#5a6070') + path('M-20,0 L-60,-110 L-30,-110 L30,0 L-30,110 L-60,110Z', '#5a6070') + path('M-100,0 L-125,-40 L-110,-40 L-90,0 L-110,40 L-125,40Z', '#5a6070'), `translate(${x},${y}) scale(${s})`);
const dsChute = (x, y, s = 1, t = 0) => g(path('M-60,0 Q-60,-70 0,-74 Q60,-70 60,0 Q30,-14 0,0 Q-30,-14 -60,0Z', '#f4f1ea', 'stroke="#8a8578" stroke-width="5"') + stroke('M-60,0 L0,90 M60,0 L0,90 M0,0 L0,90', '#8a8578', 3) + rect(-12, 88, 24, 30, '#5a6070', 'rx="4"'), `translate(${x},${y}) scale(${s}) rotate(${Math.sin(t * 1.6 + x) * 8})`);
const dsBlueprint = (x, y, s = 1, rot = 0) => g(rect(-150, -100, 300, 200, '#2f6db5', 'stroke="#1c4a80" stroke-width="6" rx="4"') + stroke('M-120,40 L-90,-30 L100,-30 L120,40 Z M-60,-30 L-50,-70 L-10,-70 L0,-30 M-130,60 L130,60', '#dbe9fb', 5) + stroke('M-110,-80 L110,-80', '#dbe9fb', 2, 'stroke-dasharray="8 8"') + ell(-150, 0, 14, 100, '#2a62a6', 'stroke="#1c4a80" stroke-width="5"'), `translate(${x},${y}) scale(${s}) rotate(${rot})`);
const dsSuitcase = (x, y, s = 1) => g(rect(-110, -80, 220, 160, '#8a5a34', 'rx="14" stroke="#5e3517" stroke-width="6"') + rect(-40, -112, 80, 36, 'none', 'rx="10" stroke="#5e3517" stroke-width="10"') + rect(-110, -10, 220, 16, '#5e3517') + rect(-70, -26, 20, 48, '#c9a227') + rect(50, -26, 20, 48, '#c9a227'), `translate(${x},${y}) scale(${s})`);
const dsDesk = (x, y, s = 1, o = {}) => {
  let d = rect(-420, -40, 840, 60, '#8a5a34', 'stroke="#5e3517" stroke-width="6" rx="6"') + rect(-400, 20, 800, 380, '#7a4d2a', 'stroke="#5e3517" stroke-width="6"') + rect(-360, 60, 300, 120, '#8a5a34', 'stroke="#5e3517" stroke-width="5"') + circ(-210, 120, 10, '#c9a227');
  if (o.papers !== false) d += rect(120, -70, 190, 40, '#f4efe2', 'stroke="#c9c2b0" stroke-width="3" transform="rotate(-4 200 -50)"') + rect(140, -100, 180, 36, '#fbf8ef', 'stroke="#c9c2b0" stroke-width="3" transform="rotate(3 220 -80)"');
  if (o.phone) d += g(rect(-40, -30, 80, 30, '#1f1f24', 'rx="8"') + path('M-50,-40 Q0,-80 50,-40 L40,-28 Q0,-58 -40,-28Z', '#1f1f24'), 'translate(-250,-40)');
  return g(d, `translate(${x},${y}) scale(${s})`);
};
const dsFrame = (x, y, s = 1) => g(rect(-80, -100, 160, 200, '#6b4423', 'stroke="#3a2416" stroke-width="6" rx="6"') + rect(-60, -80, 120, 160, '#d8cfbd') + circ(0, -20, 34, '#d9ae7f', 'stroke="#b78e62" stroke-width="3"') + path('M-30,-40 A34,34 0 0 1 30,-40 Q0,-56 -30,-40Z', '#1f1a1c') + path('M-44,80 Q-40,30 0,26 Q40,30 44,80Z', '#2f3240') + circ(-12, -22, 3, '#3a2416') + circ(12, -22, 3, '#3a2416') + stroke('M-10,-4 Q0,2 10,-4', '#3a2416', 3), `translate(${x},${y}) scale(${s})`);
const dsCert = (x, y, s = 1, stampK = 0, rot = 0) => {
  let d = rect(-170, -220, 340, 440, '#fbf6e6', 'stroke="#c9b48a" stroke-width="6" rx="6"') + rect(-150, -200, 300, 400, 'none', 'stroke="#d9b65c" stroke-width="4"');
  d += `<text x="0" y="-130" text-anchor="middle" font-family="Anton" font-size="46" fill="#3a2416">HIROSHIMA</text><text x="0" y="-70" text-anchor="middle" font-family="Anton" font-size="46" fill="#3a2416">NAGASAKI</text>`;
  d += stroke('M-110,-10 L110,-10 M-110,30 L110,30 M-110,70 L60,70', '#c9bfa8', 6);
  d += stroke('M110,-152 l14,14 l26,-34 M110,-92 l14,14 l26,-34', '#2e8b57', 9);
  if (stampK > 0) { const sc = 1 + (1 - Ease.out(clamp(stampK))) * 1.5; d += g(circ(0, 0, 52, 'none', 'stroke="#d0342c" stroke-width="9"') + circ(0, 0, 38, '#d0342c', 'opacity=".9"') + `<text x="0" y="14" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="38" fill="#fbf6e6">認定</text>`, `translate(80,140) scale(${sc}) rotate(-10)`, `opacity="${clamp(stampK * 3)}"`); }
  return g(d, `translate(${x},${y}) scale(${s}) rotate(${rot})`);
};
const dsCrane = (x, y, s = 1, col = '#e8503a', rot = 0) => g(path('M0,0 L-70,-30 L-10,-10 L-30,-70 L10,-10 L80,-24 L20,4 L60,20 L6,12Z', col, `stroke="${shade(col, -.35)}" stroke-width="3" stroke-linejoin="round"`), `translate(${x},${y}) scale(${s}) rotate(${rot})`);
function dsCranes(t, n = 14, seed = 5) {
  const R = rng(seed), cols = ['#e8503a', '#f2c230', '#3f8fd5', '#f39ac0', '#6ac04f', '#ffffff']; let s = '';
  for (let i = 0; i < n; i++) { const x0 = R() * W, y0 = R() * H, sp = .3 + R() * .5, ph = R() * 6; const y = ((y0 + t * 70 * sp) % (H + 200)) - 100; s += dsCrane(x0 + Math.sin(t * .8 + ph) * 50, y, .8 + R() * .6, cols[i % cols.length], Math.sin(t + ph) * 15); }
  return s;
}
// bandage strips flying off (k = 0..1)
function dsStrips(cx, cy, k, seed = 3) {
  if (k <= 0) return '';
  const R = rng(seed); let s = '';
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (.1 + R() * .8) + (R() - .5) * .6, d = 80 + Ease.out(k) * (300 + R() * 300);
    const x = cx + Math.cos(a) * d * (R() > .5 ? 1 : -1), y = cy + Math.sin(a) * d + k * k * 200;
    s += g(stroke('M-60,0 Q-20,-30 20,0 T60,0', '#b9b2a2', 26) + stroke('M-60,0 Q-20,-30 20,0 T60,0', '#f7f4ec', 20), `translate(${x},${y}) rotate(${(R() - .5) * 60 + k * 300 * (R() - .5)})`, `opacity="${(1 - clamp((k - .7) / .3)).toFixed(2)}"`);
  }
  return s;
}
function dsPapers(cx, cy, k, seed = 9) {
  if (k <= 0) return '';
  const R = rng(seed); let s = '';
  for (let i = 0; i < 8; i++) { const a = R() * Math.PI * 2, d = Ease.out(k) * (200 + R() * 500); s += g(rect(-40, -28, 80, 56, '#fbf8ef', 'stroke="#c9c2b0" stroke-width="3"'), `translate(${cx + Math.cos(a) * d},${cy + Math.sin(a) * d * .6 + k * 250}) rotate(${(R() - .5) * 400 * k})`); }
  return s;
}
// white glow overlay (k = 0..1), used for the flashes
const dsWhite = (k, col = '#fffdf2') => k > 0 ? rect(-400, -400, W + 800, H + 800, col, `opacity="${clamp(k).toFixed(3)}"`) : '';

// =====================================================================
// BACKGROUND PIECES
// =====================================================================
function dsSky(tod) {
  if (tod === 'haze') return sky([[0, '#8d8a93'], [.5, '#c9ad92'], [1, '#e6cfb0']]);
  if (tod === 'dawn') return sky([[0, '#7f8fc0'], [.6, '#f2b99a'], [1, '#f8dcc0']]);
  if (tod === 'night') return sky([[0, '#0f1733'], [.6, '#1f2c55'], [1, '#2c3b6a']]);
  if (tod === 'dusk') return sky([[0, '#4c4580'], [.55, '#e39079'], [1, '#f6cf9a']]);
  return sky([[0, '#3d96dc'], [.7, '#a9dcf3'], [1, '#e3f4fa']]);
}
function dsHills(y, col, seed = 4, amp = 120) {
  const R = rng(seed); let d = `M-200,${y}`;
  for (let i = 0; i <= 8; i++) d += ` Q${-200 + i * 190 + 95},${y - amp * (.5 + R())} ${-200 + (i + 1) * 190},${y - amp * .3 * R()}`;
  return path(d + ` L1400,${y + 400} L-200,${y + 400}Z`, col);
}
function dsPole(x, y, s = 1, lean = 0) { return g(rect(-9, -520, 18, 520, '#5e4530') + rect(-60, -480, 120, 14, '#5e4530') + circ(-50, -492, 7, '#e8e2d2') + circ(50, -492, 7, '#e8e2d2'), `translate(${x},${y}) rotate(${lean}) scale(${s})`); }
function dsTownHouse(x, y, s = 1, col = '#5a4030') {
  let h = rect(-130, -260, 260, 260, '#e9dcc0', 'stroke="#8b6e4e" stroke-width="5"') + rect(-130, -140, 260, 14, col);
  h += path('M-160,-130 L160,-130 L130,-170 L-130,-170Z', '#4a5568', 'stroke="#2e3645" stroke-width="4"') + path('M-160,-250 L0,-330 L160,-250Z', '#4a5568', 'stroke="#2e3645" stroke-width="4"');
  h += rect(-100, -240, 70, 80, '#8fb2d0', 'stroke="#8b6e4e" stroke-width="4"') + rect(30, -240, 70, 80, '#8fb2d0', 'stroke="#8b6e4e" stroke-width="4"') + rect(-100, -110, 200, 110, '#6b5040') + stroke('M-50,-110 L-50,0 M0,-110 L0,0 M50,-110 L50,0', '#4a3528', 4);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
// Hiroshima Prefectural Industrial Promotion Hall (the dome); ruin=true -> today's skeleton
function dsDome(x, y, s = 1, ruin = false) {
  const wall = ruin ? '#b9ab98' : '#e8dcc4', ink = ruin ? '#6e6255' : '#8b6e4e';
  let d = '';
  if (!ruin) {
    d += rect(-300, -200, 600, 200, wall, `stroke="${ink}" stroke-width="6"`) + rect(-130, -330, 260, 330, wall, `stroke="${ink}" stroke-width="6"`);
    for (let i = 0; i < 6; i++) d += rect(-270 + i * 95, -160, 50, 70, '#7c9bb5', `stroke="${ink}" stroke-width="3"`);
    for (let i = 0; i < 3; i++) d += rect(-100 + i * 75, -300, 50, 80, '#7c9bb5', `stroke="${ink}" stroke-width="3"`);
    d += ell(0, -330, 110, 130, '#5fa58c', `stroke="#3c7a62" stroke-width="6"`) + rect(-115, -335, 230, 20, wall, `stroke="${ink}" stroke-width="4"`) + rect(-10, -480, 20, 30, '#3c7a62');
  } else {
    d += path('M-300,0 L-300,-150 L-250,-190 L-200,-150 L-160,-200 L-130,-180 L-130,-330 L130,-330 L130,-220 L170,-200 L210,-160 L260,-180 L300,-120 L300,0Z', wall, `stroke="${ink}" stroke-width="6" stroke-linejoin="round"`);
    for (let i = 0; i < 5; i++) d += rect(-270 + i * 110, -130, 50, 70, '#5b5048', 'opacity=".7"');
    for (let i = 0; i < 3; i++) d += rect(-100 + i * 75, -300, 50, 80, '#5b5048', 'opacity=".7"');
    for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6); d += stroke(`M${-110 * Math.cos(a) * 0 + (-110 + i * 36.6)},-335 Q${(-110 + i * 36.6) * .5},-470 0,-470`, '#4a4a4a', 7); }
    d += stroke('M-110,-335 Q-110,-470 0,-470 Q110,-470 110,-335', '#4a4a4a', 8) + stroke('M-95,-400 Q0,-430 95,-400', '#4a4a4a', 5);
  }
  return g(d, `translate(${x},${y}) scale(${s})`);
}
function dsShip(x, y, s = 1) {
  let d = path('M-500,-200 L520,-200 L440,0 L-440,0Z', '#3a4a5e', 'stroke="#22303f" stroke-width="8" stroke-linejoin="round"') + rect(-500, -200, 1020, 50, '#c9302c') + rect(-420, -330, 260, 130, '#e8e2d2', 'stroke="#8a8578" stroke-width="6"') + rect(-360, -420, 60, 90, '#2f3240');
  for (let i = 0; i < 4; i++) d += circ(-390 + i * 60, -280, 14, '#7c9bb5', 'stroke="#8a8578" stroke-width="3"');
  return g(d, `translate(${x},${y}) scale(${s})`);
}
function dsGantry(x, y, s = 1) { return g(rect(-20, -900, 40, 900, '#d9623a') + rect(-20, -900, 480, 40, '#d9623a') + stroke('M-20,-860 L440,-900 M0,-700 L-20,-860', '#a8452a', 8) + stroke('M360,-860 L360,-560', '#3a3a3a', 5) + rect(335, -560, 50, 30, '#3a3a3a'), `translate(${x},${y}) scale(${s})`); }
function dsCloud(x, y, s = 1, col = '#ffffff') { return g(circ(-80, 0, 70, col) + circ(0, -40, 95, col) + circ(90, -10, 75, col) + rect(-150, 0, 310, 60, col, 'rx="30"'), `translate(${x},${y}) scale(${s})`); }
function dsStreet(px, o = {}) {
  let s = dsHills(980, '#6f9b86', 6, 160) + dsHills(1040, '#5f8a74', 9, 90);
  s += dsDome(760 + px * .3, 1130, .62);
  for (let i = 0; i < 5; i++) s += dsTownHouse(-40 + i * 270 + px * .5 + (i === 3 ? 60 : 0), 1240 + (i % 2) * 20, .75 + (i % 2) * .1, ['#5a4030', '#3e4a5a'][i % 2]);
  s += ground(1240, '#d8c49a');
  s += rect(-200, 1240, W + 400, 30, '#b9a57a', 'opacity=".6"');
  s += dsPole(120 + px * .7, 1300) + dsPole(960 + px * .7, 1290);
  s += stroke(`M${60 + px * .7},${790} Q540,${860} ${1020 + px * .7},${790}`, '#3a2d22', 3) + stroke(`M${170 + px * .7},${790} Q540,${850} ${910 + px * .7},${790}`, '#3a2d22', 3);
  return s;
}

// =====================================================================
// BACKGROUNDS
// =====================================================================
BG.hiro_street = (t, o = {}) => {
  const px = o.px || 0;
  let s = dsSky('day') + sun(830, 330, 110, '#fff2b0') + circ(830, 330, 190, '#fff8d0', 'opacity=".3"');
  s += dsCloud(230 + px * .1, 420, 1.1) + dsCloud(950 + px * .1, 640, .8);
  s += dsStreet(px, o);
  return s;
};
BG.hiro_sky = (t, o = {}) => {
  let s = dsSky('day') + sun(880, 420, 110, '#fff2b0') + circ(880, 420, 200, '#fff8d0', 'opacity=".3"');
  s += dsCloud(200, 1300, 1.5) + dsCloud(900, 1500, 1.3) + dsCloud(500, 1700, 1.8) + dsCloud(300, 600, .7, '#f2f9fc');
  s += dsPole(80, 1950, 1.4);
  s += stroke('M0,1300 Q540,1380 1080,1250', '#3a2d22', 4);
  return s;
};
BG.hiro_gone = (t, o = {}) => {
  let s = dsSky('haze') + circ(760, 520, 90, '#f4dcc0', 'opacity=".8"');
  s += dsHills(1000, '#8e8a84', 6, 150) + dsHills(1060, '#7f7a72', 9, 80);
  s += dsDome(o.domeX ?? 620, 1180, .7, true);
  s += ground(1180, '#a8998a');
  const R = rng(14); for (let i = 0; i < 26; i++) { const x = R() * W, y = 1200 + R() * 700; s += ell(x, y, 40 + R() * 60, 10 + R() * 12, '#8e8073', 'opacity=".7"'); }
  s += dsPole(150, 1400, .8, -12) + dsPole(930, 1380, .7, 9);
  s += rect(-200, -200, W + 400, H + 400, '#e8d6bf', 'opacity=".22"');
  s += particles(t, 'dust', 50, 7);
  return s;
};
BG.shipyard = (t, o = {}) => {
  let s = dsSky('day') + dsCloud(260, 380, 1) + dsCloud(880, 260, .7);
  s += dsHills(1020, '#6f9b86', 3, 140);
  s += rect(-200, 1000, W + 400, 260, '#3f7fb0') + stroke('M-200,1060 L1280,1060 M-200,1140 L1280,1140', '#6fa6cf', 5, `stroke-dasharray="60 40" stroke-dashoffset="${-t * 40}"`);
  s += dsGantry(80, 1280, 1.0);
  s += dsShip(620, 1240, .9);
  s += ground(1260, '#b0a48e') + rect(-200, 1260, W + 400, 20, '#8a7f6c');
  return s;
};
BG.shelter = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#2a1a12');
  s += path('M-100,1500 L-100,700 Q540,180 1180,700 L1180,1500Z', '#4a3322') + path('M60,1500 L60,780 Q540,380 1020,780 L1020,1500Z', '#3a261a');
  for (const x of [120, 960]) s += rect(x - 22, 650, 44, 900, '#6b4a2b', 'stroke="#3a2416" stroke-width="5"');
  s += rect(80, 620, 920, 46, '#6b4a2b', 'stroke="#3a2416" stroke-width="5"');
  s += ground(1400, '#5a4030');
  s += circ(540, 900, 420, '#ffb347', `opacity="${(.1 + .03 * Math.sin(t * 5)).toFixed(3)}"`);
  s += candle(540, 1380, t);
  return s;
};
function dsTrain(x, y, s = 1, t = 0) {
  let d = '';
  for (let c = 0; c < 2; c++) {
    const cx = c * 820;
    d += rect(cx, -420, 800, 360, '#4a3a30', 'stroke="#2a1a10" stroke-width="8" rx="16"') + path(`M${cx},-420 Q${cx + 400},-490 ${cx + 800},-420Z`, '#2f3240', 'stroke="#2a1a10" stroke-width="6"');
    for (let i = 0; i < 4; i++) { const wx = cx + 50 + i * 190; d += rect(wx, -370, 140, 130, '#f0d9a8', 'stroke="#2a1a10" stroke-width="6" rx="8"'); for (let j = 0; j < 3; j++) d += circ(wx + 28 + j * 42, -300, 24, ['#2a1d17', '#3a2a20', '#2a1d17'][j], 'opacity=".8"') + rect(wx + 8 + j * 42, -282, 40, 44, '#4a4f5e', 'opacity=".8"'); }
    for (let i = 0; i < 5; i++) d += circ(cx + 80 + i * 60, -455, 24, '#2a1d17', 'opacity=".9"');
    for (const wx of [cx + 120, cx + 680]) d += circ(wx, -40, 48, '#22232e', 'stroke="#111" stroke-width="6"') + circ(wx, -40, 14, '#8a96a2');
  }
  return g(d, `translate(${x},${y}) scale(${s})`);
}
BG.train = (t, o = {}) => {
  let s = dsSky('dawn') + sun(300, 820, 160, '#f2905a');
  s += dsHills(1000, '#7a8aa8', 5, 140) + dsHills(1060, '#5f7090', 8, 80);
  s += ground(1100, '#a89a80');
  s += rect(-200, 1330, W + 400, 80, '#6a5a4e') + stroke('M-200,1350 L1280,1350 M-200,1390 L1280,1390', '#9aa3ad', 8);
  const tx = o.tx ?? (-200 - t * 60 % 100);
  s += dsTrain(o.trainX ?? 40, 1350, 1, t);
  // steam puffs
  for (let i = 0; i < 5; i++) { const k = ((t * .5 + i / 5) % 1); s += circ(1000 + k * 300, 860 - k * 400, 50 + k * 80, '#ffffff', `opacity="${(.7 * (1 - k)).toFixed(2)}"`); }
  return s;
};
BG.nagasaki = (t, o = {}) => {
  const px = o.px || 0;
  let s = dsSky(o.tod || 'day') + dsCloud(300 + px * .1, 360, 1) + dsCloud(900 + px * .1, 520, .7);
  s += dsHills(1020, '#5f8a74', 11, 420);
  // houses dotted on hills
  const R = rng(21); for (let i = 0; i < 22; i++) { const x = R() * W, y = 800 + R() * 230; s += rect(x - 18, y - 16, 36, 26, '#efe3c8', 'stroke="#8b6e4e" stroke-width="3"') + path(`M${x - 24},${y - 14} L${x},${y - 32} L${x + 24},${y - 14}Z`, '#4a5568'); }
  s += rect(-200, 1040, W + 400, 200, '#3f7fb0') + stroke('M-200,1090 L1280,1090 M-200,1170 L1280,1170', '#6fa6cf', 5, `stroke-dasharray="60 40" stroke-dashoffset="${-t * 40}"`);
  s += dsShip(820 + px * .3, 1110, .35);
  s += ground(1220, '#cdb88f');
  s += dsPole(90 + px * .7, 1290) + dsPole(990 + px * .7, 1280);
  return s;
};
BG.office = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#c9b48a');
  s += rect(-200, 1180, W + 400, 30, '#8a6a45');
  for (let i = 0; i < 9; i++) s += rect(-200 + i * 180, 0, 8, 1180, '#b39e72', 'opacity=".6"');
  // big window
  const wx = o.winX ?? 540;
  const sceneryK = o.white || 0;
  s += rect(wx - 330, 240, 660, 640, '#6b4a2b', 'rx="8"');
  s += `<clipPath id="dswin"><rect x="${wx - 300}" y="270" width="600" height="580"/></clipPath>`;
  s += g(dsSky('day') + dsHills(760, '#5f8a74', 11, 320) + rect(-200, 760, W + 400, 200, '#3f7fb0'), `translate(${wx - 540},0)`, 'clip-path="url(#dswin)"');
  s += stroke(`M${wx},270 L${wx},850 M${wx - 300},560 L${wx + 300},560 M${wx - 150},270 L${wx - 150},850 M${wx + 150},270 L${wx + 150},850`, '#6b4a2b', 14);
  // wall clock (11:00)
  s += circ(wx + 430, 340, 70, '#fbf6e6', 'stroke="#5e3517" stroke-width="8"') + stroke(`M${wx + 430},340 L${wx + 430},290 M${wx + 430},340 L${wx + 410},306`, '#2a1a10', 6);
  // filing cabinet
  s += rect(wx - 520, 700, 150, 500, '#7a7f68', 'stroke="#4a4e3e" stroke-width="6"'); for (let i = 0; i < 3; i++) s += rect(wx - 500, 730 + i * 150, 110, 120, '#858a72', 'stroke="#4a4e3e" stroke-width="4"') + rect(wx - 465, 780 + i * 150, 40, 12, '#c9a227');
  s += ground(1210, '#9a7a52');
  for (let i = 0; i < 8; i++) s += stroke(`M-200,${1260 + i * 90} L1280,${1260 + i * 90}`, '#86683f', 5, 'opacity=".6"');
  return s;
};
BG.tatami = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#5a3a22');
  s += shojiWall(200, 1250, '#f1e6cc', '#b89a6a');
  s += rect(-200, 160, W + 400, 50, '#6b4423');
  s += ground(1250, '#c9b77a') + stroke('M-200,1250 L1280,1250', '#6b4423', 10);
  for (let i = 0; i < 5; i++) s += stroke(`M${-160 + i * 340},1250 L${-500 + i * 420},1920`, '#5e7a3a', 8, 'opacity=".5"');
  s += stroke('M-200,1560 L1280,1560', '#5e7a3a', 8, 'opacity=".5"');
  if (o.lamp !== false) s += g(stroke('M0,-200 L0,0', '#3a2416', 4) + rect(-60, 0, 120, 140, '#f6e2b0', 'stroke="#8a6232" stroke-width="5" rx="14"') + circ(0, 70, 120, '#ffd56b', 'opacity=".15"'), 'translate(860,200)');
  return s;
};
BG.tunnel_hill = (t, o = {}) => {
  let s = dsSky(o.tod || 'day') + dsCloud(250, 360, 1);
  s += dsHills(900, '#6f9b86', 2, 200);
  s += path('M-200,1300 Q540,520 1280,1300 L1280,2200 L-200,2200Z', '#4f7a5a');
  s += path('M300,1480 L300,1200 Q540,980 780,1200 L780,1480Z', '#1a1410', 'stroke="#7a6a58" stroke-width="26" stroke-linejoin="round"');
  s += rect(260, 1170, 560, 40, '#8a7a68', 'rx="8"');
  s += ground(1470, '#8a7050');
  for (let i = 0; i < 7; i++) s += g(path('M0,0 Q-20,-60 0,-90 Q20,-60 0,0Z', '#3e6a48'), `translate(${60 + i * 160},${1100 + (i % 3) * 60}) scale(1.4)`);
  return s;
};
BG.hall = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#1d2d55');
  for (let i = 0; i < 12; i++) s += rect(-200 + i * 130, 0, 70, 1300, '#243a6b', 'opacity=".8"');
  s += rays(540, -100, '#fff6c8', 10, .08, t);
  s += circ(540, 420, 170, '#3d6fb8', 'stroke="#e8e2d2" stroke-width="10"') + stroke('M370,420 L710,420 M540,250 L540,590', '#e8e2d2', 6) + ell(540, 420, 80, 170, 'none', 'stroke="#e8e2d2" stroke-width="6"') + ell(540, 420, 170, 70, 'none', 'stroke="#e8e2d2" stroke-width="5"');
  s += ground(1300, '#2a2f45');
  return s;
};
BG.peace_park = (t, o = {}) => {
  let s = dsSky(o.tod || 'day') + dsCloud(220, 320, 1) + dsCloud(880, 480, .8);
  s += dsHills(1040, '#6f9b86', 6, 120);
  s += treeRow(1080, .7, ['#3f8a5f', '#2f6b4f'], null, 7, 11);
  s += dsDome(o.domeX ?? 540, 1200, .85, true);
  s += ground(1200, '#a9cf7e');
  s += rect(-200, 1240, W + 400, 160, '#5f9fc9') + stroke('M-200,1290 L1280,1290', '#9ccbe6', 6, `stroke-dasharray="50 40" stroke-dashoffset="${-t * 30}"`);
  s += ground(1400, '#9ac46e');
  return s;
};
BG.lantern_river = (t, o = {}) => {
  let s = dsSky('night');
  const R = rng(3); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 1.5 + R() * 2, '#fff', `opacity="${(.3 + .5 * Math.abs(Math.sin(t * 2 + i))).toFixed(2)}"`);
  s += dsDome(720, 1080, .7, true).replace(/#b9ab98/g, '#3e3a48').replace(/#6e6255/g, '#2a2733');
  s += ground(1080, '#1c2240');
  s += rect(-200, 1130, W + 400, 900, '#15204a');
  for (let i = 0; i < 18; i++) { const row = i % 4, x = ((R() * W + t * (20 + row * 6)) % (W + 200)) - 100, y = 1200 + row * 170 + R() * 40, sc = .6 + row * .25;
    s += ell(x, y + 40 * sc, 90 * sc, 20 * sc, '#ffcf6b', 'opacity=".25"') + g(rect(-34, -60, 68, 60, '#fff3cf', 'stroke="#c98a2a" stroke-width="4"') + rect(-40, 0, 80, 14, '#8a5a34') + circ(0, -30, 60, '#ffd56b', 'opacity=".25"'), `translate(${x},${y}) scale(${sc})`); }
  return s;
};

// =====================================================================
// STORY
// =====================================================================
const flashK = (t, t0, rise = .12, hold = .5, fall = 1.2) => t < t0 ? 0 : t < t0 + rise ? (t - t0) / rise : t < t0 + rise + hold ? 1 : 1 - clamp((t - t0 - rise - hold) / fall);

window.STORY = {
  title: 'The Double Survivor',
  musicFlavor: 'japan',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO, heroB: HERO_B, old: OLD, boss: BOSS, wife: WIFE, co1: CO1, co2: CO2, doc: DOC,
  },
  captions: { skip: ['The Double Survivor'], red: ['you have to live one', 'so cooked', "thinks you're crazy", 'window turns white', 'sky flashes white', 'city is gone', 'Alive', 'impossible', 'Again', 'fly right off', 'alive too', 'both cities', 'never again', 'only one', 'Tsutomu Yamaguchi'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Double Survivor-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE DOUBLE SURVIVOR', halo: true, bg: '#6e1a1a', char: { ...HERO_B, expr: 'shocked' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE WAITING DOG', char: { ...PRESETS.peasant, expr: 'sad' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'shaggy', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'grimace', props: ['bowl'], pose: 'hold' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Double Survivor-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'heroB', x: 540, y: 1150, s: 1.15, expr: 'worried', pose: 'stand',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE DOUBLE', 'SURVIVOR'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're wrapped in bandages", bg: 'office', music: 'mischief',
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [{ id: 'heroB', x: 540, y: 1560, s: 1.35, expr: 'worried', pose: 'hold', keys: [{ at: 'desk', fx: 'nod', dur: .4 }] }],
      front: () => dsDesk(540, 1500, 1.05, { phone: true }),
      sfx: [{ at: 'bandages', name: 'pop', gain: -8 }],
    },
    { at: 'And your boss thinks', bg: 'office', bgo: { winX: 700 },
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'boss', x: 540, y: 1800, s: 1.55, expr: 'smug', pose: 'hips', keys: [{ at: 'crazy', pose: 'point', expr: 'angry' }, { at: 'crazy', fx: 'hop', dur: .3, amp: 20 }] }],
      sfx: [{ at: 'crazy', name: 'pop_hi', gain: -6 }],
    },
    { at: 'You tell him what you saw', bg: 'office',
      cam: { s0: 1.25, s1: 1.32, oy: 950 },
      actors: [{ id: 'heroB', x: 540, y: 1820, s: 1.6, expr: 'worried', pose: 'armsUp', talk: true, keys: [{ at: 'ago$', talk: false }] }],
    },
    { at: 'But nobody believes you', bg: 'office', bgo: { winX: 540 },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'boss', x: 300, y: 1780, s: 1.3, expr: 'happy', pose: 'hips', keys: [{ at: 'believes', fx: 'hop', dur: .3, amp: 25 }] },
        { id: 'heroB', x: 780, y: 1780, s: 1.3, expr: 'sad', look: -1 }],
      overlays: [{ type: 'bubble', at: 'nobody', until: 'Then the window', text: 'HA HA HA', x: 300, y: 860 }],
    },
    { at: 'Then the window turns white', bg: 'office', music: null,
      cam: { s0: 1.05, s1: 1.2, oy: 700 },
      actors: [
        { id: 'boss', x: 300, y: 1780, s: 1.3, expr: 'happy', look: 1, keys: [{ at: 'white', expr: 'shocked' }, { at: 'white', look: 0, lookY: -1 }] },
        { id: 'heroB', x: 780, y: 1780, s: 1.3, expr: 'sad', look: -1, keys: [{ at: 'turns', expr: 'scared' }, { at: 'turns', fx: 'shake', dur: .5, amp: 10 }] }],
      back: (t, lt, sh) => g(rect(240, 270, 600, 580, '#fffdf2', `opacity="${clamp((t - sh.R('window')) / .6).toFixed(3)}"`)),
      front: (t, lt, sh) => dsWhite(clamp((t - sh.R('white')) / .5) * .85),
      sfx: [{ at: 'white', name: 'riser', gain: -12 }],
    },

    // ---------------- HIROSHIMA ----------------
    { at: 'Hiroshima', bg: 'hiro_street', trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 360, y: 1760, s: 1.4, expr: 'happy', pose: 'stand' }],
      front: (t) => dsSuitcase(560, 1700, .8),
      overlays: [{ type: 'location', title: 'HIROSHIMA', sub: 'JAPAN, 1945', y: 170 }],
    },
    { at: "You're Tsutomu Yamaguchi", bg: 'shipyard',
      cam: { s0: 1.05, s1: 1.1, x1: -20 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, expr: 'smug', pose: 'hold', keys: [{ at: 'ships', expr: 'happy' }, { at: 'ships', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t, lt, sh) => t >= sh.R('design') ? dsBlueprint(540, 1780 - 1.45 * 200, .9 * popScale(t, sh.R('design'), .3)) : '',
      sfx: [{ at: 'design', name: 'pop' }, { at: 'Mitsubishi', name: 'ding', gain: -8 }],
    },
    { at: "You've been here three months", bg: 'hiro_street', bgo: {},
      cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'worried', pose: 'hold', keys: [{ at: 'Tomorrow', expr: 'happy' }, { at: 'go home', fx: 'hop', dur: .35, amp: 40 }, { at: 'go home', pose: 'armsUp' }] }],
      front: (t, lt, sh) => t >= sh.R('Tomorrow') ? dsSuitcase(540, 1800 - 1.5 * 170, .8) : '',
      overlays: [{ type: 'day', at: 'three months', from: 1, to: 90, countDur: .9, y: 150 }],
      sfx: [{ at: 'go home', name: 'sparkle', gain: -6 }],
    },
    { at: 'August sixth', bg: 'hiro_street',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 200, y: 1760, s: 1.3, expr: 'happy', keys: [{ at: 'walk', x: 760, dur: 2.2, ease: 'linear' }, { at: 'walk', fx: 'hop', dur: .3, amp: 14 }, { at: 'shipyard', fx: 'hop', dur: .3, amp: 14 }] }],
      overlays: [{ type: 'label', at: 'August', text: 'AUGUST 6', size: 130, y: 170 }],
      sfx: [{ at: 'sun', name: 'little_bell', gain: -12 }],
    },
    { at: 'A lone plane hums', bg: 'hiro_sky',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt) => dsPlane(-150 + lt * 260, 620, .9),
      actors: [{ id: 'hero', x: 820, y: 2050, s: 1.2, expr: 'neutral', lookY: -1, look: -1 }],
      sfx: [{ at: 'hums', name: 'whoosh', gain: -10 }],
    },
    { at: 'Two tiny parachutes', bg: 'hiro_sky',
      cam: { s0: 1.0, s1: 1.1, oy: 700 },
      front: (t, lt) => dsChute(420, 420 + lt * 90, .9, t) + dsChute(640, 330 + lt * 80, .75, t),
      actors: [{ id: 'hero', x: 820, y: 2050, s: 1.2, expr: 'worried', lookY: -1, look: -1 }],
    },
    { at: 'Then the sky flashes white', bg: 'hiro_street', music: null,
      cam: { s0: 1.05, s1: 1.15 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.4, expr: 'scared', pose: 'cover', keys: [{ at: 'flashes', fx: 'shake', dur: .6, amp: 12 }] }],
      front: (t, lt, sh) => dsWhite(flashK(t, sh.R('flashes'), .08, 2, 1)),
      overlays: [{ type: 'flash', at: 'flashes', dur: .6, color: '#fff', op: 1 }],
      sfx: [{ at: 'flashes', name: 'boom', gain: -14 }],
    },
    { at: 'You dive to the ground', bg: 'hiro_street', trans: 'fade',
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.3, expr: 'scared', pose: 'cover', keys: [{ at: 'dive', rot: -88, x: 720, y: 1700, dur: .3, ease: 'out' }, { at: 'silent', expr: 'sleep' }] }],
      front: (t, lt, sh) => dsWhite(.75 - clamp(lt / 3) * .3, '#f6efe2'),
      particles: [{ kind: 'dust', n: 40, seed: 4 }],
      sfx: [{ at: 'dive', name: 'thud', gain: -8 }],
    },
    { at: 'When you stand up', bg: 'hiro_gone', music: 'dark',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'shocked', ring: true, keys: [{ at: 'Your arm', pose: 'cover', hands: [[-90, -125], [-60, -180]], expr: 'grimace' }] }],
      sfx: [{ at: 'ringing', name: 'ding', gain: -16 }],
    },
    { at: 'And the city is gone', bg: 'hiro_gone',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [{ id: 'hero', x: 300, y: 1760, s: .9, expr: 'sad', lookY: -.5, look: 1 }],
    },
    { at: 'You spend the night in a shelter', bg: 'shelter',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'heroB', x: 540, y: 1700, s: 1.2, pose: 'seated', expr: 'sad', keys: [{ at: 'coworkers', expr: 'shocked' }, { at: 'Alive', expr: 'happy' }] },
        { id: 'co1', x: 120, y: 1860, s: 1.2, expr: 'worried', opacity: 0, keys: [{ at: 'two coworkers', opacity: 1, x: 200, dur: .3 }, { at: 'Alive', fx: 'hop', dur: .35, amp: 30 }, { at: 'Alive', expr: 'happy' }] },
        { id: 'co2', x: 960, y: 1860, s: 1.2, expr: 'worried', opacity: 0, keys: [{ at: 'two coworkers', opacity: 1, x: 880, dur: .3 }, { at: 'Alive', fx: 'hop', dur: .35, amp: 30 }, { at: 'Alive', expr: 'happy' }] }],
      sfx: [{ at: 'Alive', name: 'sparkle', gain: -6 }],
    },
    { at: 'The next morning', bg: 'train',
      cam: { s0: 1.05, s1: 1.1, x1: -30 },
      actors: [{ id: 'heroB', x: 560, y: 1330, s: .8, expr: 'grimace', z: 2, keys: [{ at: 'squeeze', sx: .78, dur: .25 }, { at: 'squeeze', fx: 'shake', dur: .4, amp: 6 }] }],
      front: (t) => [380, 740].map((x, i) => g(circ(0, -330, 80, i ? '#3a2a20' : '#2a1d17') + path('M-90,-250 L90,-250 L100,0 L-100,0Z', i ? '#59606e' : '#4a4f5e'), `translate(${x},1330) scale(.8)`)).join(''),
      sfx: [{ at: 'squeeze', name: 'squish', gain: -8 }],
    },
    { at: 'Home', bg: 'nagasaki', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'heroB', x: 540, y: 1760, s: 1.4, expr: 'sad', keys: [{ at: 'Nagasaki', expr: 'happy' }] }],
      overlays: [{ type: 'location', at: 'Nagasaki', title: 'NAGASAKI', sub: 'AUGUST 8', y: 170 }],
    },
    { at: 'Your wife cries', bg: 'tatami',
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [
        { id: 'wife', x: 330, y: 1800, s: 1.4, expr: 'sad', pose: 'hold', tear: true },
        { id: 'heroB', x: 790, y: 1800, s: 1.4, expr: 'sad', look: -1 }],
      front: (t) => dsBaby(330, 1800 - 1.4 * 190, 1.2, t),
      particles: [],
    },
    { at: 'A doctor wraps you', bg: 'tatami',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [
        { id: 'doc', x: 250, y: 1820, s: 1.45, expr: 'neutral', pose: 'hold', keys: [{ at: 'wraps', fx: 'nod', dur: .5 }] },
        { id: 'hero', x: 760, y: 1820, s: 1.45, expr: 'grimace', bandage: 0, keys: [{ at: 'wraps', bandage: .5, dur: .3 }, { at: 'bandages', bandage: 1, armBandage: true, dur: .3 }] }],
      sfx: [{ at: 'wraps', name: 'whoosh_fast', gain: -8 }, { at: 'bandages', name: 'pop' }],
    },
    { at: 'And on August ninth', bg: 'nagasaki',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'heroB', x: 220, y: 1760, s: 1.3, expr: 'happy', pose: 'wave', keys: [{ at: 'go back', x: 700, dur: 1.4, ease: 'linear' }, { at: 'work', fx: 'hop', dur: .35, amp: 30 }] }],
      front: (t) => dsSuitcase(840, 1720, .6).replace('#8a5a34', '#5e3517'),
      overlays: [{ type: 'label', at: 'August', text: 'AUGUST 9', size: 130, y: 170 }],
    },
    { at: 'Your boss asks', bg: 'office',
      cam: { s0: 1.15, s1: 1.2, oy: 1050 },
      actors: [{ id: 'boss', x: 540, y: 1660, s: 1.45, expr: 'neutral', pose: 'hold', talk: true, keys: [{ at: 'happened$', talk: false }] }],
      front: () => dsDesk(540, 1600, 1.1),
    },
    { at: 'You say, one bomb', bg: 'office', bgo: { winX: 760 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'heroB', x: 540, y: 1800, s: 1.45, expr: 'worried', pose: 'point', talk: true, keys: [{ at: 'One flash', pose: 'armsUp', expr: 'scared' }, { at: 'whole city', fx: 'shake', dur: .4, amp: 10 }, { at: 'city$', talk: false }] }],
      overlays: [{ type: 'poster', at: 'one bomb', until: 'He says', lines: [['ONE BOMB', 'w'], ['ONE CITY', 'r']], y: 130 }],
    },
    { at: 'He says, impossible', bg: 'office',
      cam: { s0: 1.2, s1: 1.26, oy: 1000 },
      actors: [{ id: 'boss', x: 540, y: 1820, s: 1.55, expr: 'smug', pose: 'hips', talk: true, keys: [{ at: 'impossible', fx: 'shake', dur: .5, amp: 8 }, { at: "can't do that", expr: 'happy' }, { at: 'that$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'impossible', until: 'And right then', text: 'IMPOSSIBLE!', x: 540, y: 620 }],
      sfx: [{ at: 'impossible', name: 'pop_hi', gain: -6 }],
    },
    { at: 'And right then', bg: 'office', music: null,
      cam: { s0: 1.0, s1: 1.15, oy: 700 },
      actors: [
        { id: 'boss', x: 260, y: 1800, s: 1.25, expr: 'happy', keys: [{ at: 'white', expr: 'shocked' }, { at: 'window', lookY: -1 }] },
        { id: 'heroB', x: 820, y: 1800, s: 1.25, expr: 'worried', look: -1, keys: [{ at: 'window', expr: 'scared' }, { at: 'window', look: 0, lookY: -1 }] }],
      back: (t, lt, sh) => g(rect(240, 270, 600, 580, '#fffdf2', `opacity="${clamp((t - sh.R('window')) / .5).toFixed(3)}"`)),
      front: (t, lt, sh) => dsWhite(clamp((t - sh.R('white')) / .4) * .9),
      sfx: [{ at: 'white', name: 'riser', gain: -12 }],
    },
    { at: 'Again', bg: 'office', trans: 'flash',
      cam: { s0: 1.4, s1: 1.5, oy: 900 },
      actors: [{ id: 'heroB', x: 540, y: 1900, s: 1.6, expr: 'shocked', keys: [{ at: 'Again', fx: 'shake', dur: .7, amp: 14 }] }],
      front: (t, lt) => dsWhite(.6 + .25 * Math.sin(lt * 20) * (1 - clamp(lt))),
      shakes: [{ at: 'Again', amp: 16, dur: .5 }],
      sfx: [{ at: 'Again', name: 'boom', gain: -14 }],
    },
    { at: 'You hit the floor', bg: 'office', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'heroB', x: 540, y: 1780, s: 1.3, expr: 'scared', keys: [{ at: 'floor', rot: -88, x: 720, y: 1700, dur: .3, ease: 'out' }, { at: 'bandages', bandage: 0, armBandage: false, expr: 'shocked', dur: .05 }] }],
      front: (t, lt, sh) => dsPapers(540, 1100, (t - sh.R('floor')) / 1.2) + dsStrips(560, 1300, (t - sh.R('bandages')) / 1.2),
      particles: [{ kind: 'dust', n: 30, seed: 8 }],
      sfx: [{ at: 'floor', name: 'thud' }, { at: 'fly', name: 'whoosh_big', gain: -4 }],
    },
    { at: "But you're alive", bg: 'office',
      cam: { s0: 1.2, s1: 1.26, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, pose: 'seated', expr: 'shocked', keys: [{ at: 'alive', expr: 'happy' }, { at: 'alive', fx: 'hop', dur: .3, amp: 20 }] }],
      particles: [{ kind: 'dust', n: 30, seed: 8 }],
      sfx: [{ at: 'alive', name: 'ding', gain: -6 }],
    },
    { at: 'Your wife and baby', bg: 'tunnel_hill', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'wife', x: 540, y: 1480, s: 1.0, expr: 'worried', pose: 'hold', opacity: .0, keys: [{ at: 'tunnel', opacity: 1, y: 1560, s: 1.2, dur: .5 }, { at: 'alive too', expr: 'happy' }, { at: 'alive too', fx: 'hop', dur: .35, amp: 30 }] },
        { id: 'hero', x: 900, y: 1800, s: 1.3, expr: 'worried', look: -1, keys: [{ at: 'alive too', expr: 'happy' }, { at: 'alive too', pose: 'armsUp' }] }],
      front: (t, lt, sh) => t >= sh.R('tunnel') ? dsBaby(540, 1560 - 1.2 * 190, 1.0, t) : '',
      particles: [{ kind: 'petals', n: 16, seed: 5 }],
      sfx: [{ at: 'alive too', name: 'sparkle' }],
    },

    // ---------------- AFTER ----------------
    { at: 'For years', bg: 'tatami', music: 'dark',
      cam: { s0: 1.15, s1: 1.22, oy: 1550 },
      actors: [{ id: 'old', x: 540, y: 1820, s: 1.6, pose: 'seated', expr: 'sad', look: 1 }],
      overlays: [{ type: 'label', at: 'For years', text: 'YEARS LATER', size: 120, y: 170 }],
    },
    { at: 'Then your son dies', bg: 'tatami', bgo: { lamp: true },
      cam: { s0: 1.25, s1: 1.32, oy: 1500 },
      actors: [{ id: 'old', x: 540, y: 1900, s: 1.8, expr: 'sad', pose: 'hold', keys: [{ at: 'quiet anymore', expr: 'angry' }, { at: 'quiet anymore', fx: 'nod', dur: .4 }] }],
      front: (t) => dsFrame(540, 1900 - 1.8 * 190, 1.3),
      sfx: [{ at: 'quiet', name: 'little_bell', gain: -8 }],
    },
    { at: 'At ninety-three', bg: 'tatami',
      cam: { s0: 1.15, s1: 1.2, oy: 1500 },
      actors: [{ id: 'old', x: 540, y: 1880, s: 1.6, expr: 'neutral', pose: 'hold', keys: [{ at: 'official', expr: 'happy' }] }],
      front: (t, lt, sh) => dsCert(540, 1880 - 1.6 * 120, .75, (t - sh.R('official')) / .3),
      overlays: [{ type: 'label', at: 'ninety-three', text: 'AGE 93', size: 120, y: 160, until: 'The only' }],
      sfx: [{ at: 'official', name: 'thud' }, { at: 'both cities', name: 'ding', gain: -6 }],
    },
    { at: 'You tell the whole world', bg: 'hall', music: 'wonder',
      cam: { s0: 1.15, s1: 1.22, oy: 1300 },
      actors: [{ id: 'old', x: 540, y: 1520, s: 1.3, expr: 'neutral', pose: 'point', talk: true, keys: [{ at: 'never', expr: 'angry' }, { at: 'again$', talk: false }] }],
      front: (t) => g(path('M-180,0 L180,0 L150,380 L-150,380Z', '#6b4423', 'stroke="#3a2416" stroke-width="8"') + circ(0, 150, 60, '#3d6fb8', 'stroke="#e8e2d2" stroke-width="6"'), 'translate(540,1330)') + PROPS.crowdBacks(t, { rows: 1, per: 5, y: 1860, s: 1.0, seed: 4 }),
      overlays: [{ type: 'poster', at: 'never again', lines: [['NEVER', 'w'], ['AGAIN', 'r']], y: 110 }],
      sfx: [{ at: 'never', name: 'gong', gain: -8 }],
    },
    { at: "You're still the only one", bg: 'peace_park',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'old', x: 540, y: 1780, s: 1.3, expr: 'serene' }],
      front: (t) => dsCranes(t, 14, 6),
      sfx: [{ at: 'only one', name: 'little_bell', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'lantern_river',
      cam: { s0: 1.0, s1: 1.12, oy: 1200 },
    },
    { at: 'Just look up', bg: 'peace_park', bgo: { tod: 'dusk' },
      cam: { s0: 1.2, s1: 1.3, oy: 1000 },
      actors: [{ id: 'old', x: 540, y: 1820, s: 1.55, expr: 'serene', pose: 'hold',
        keys: [{ at: 'Yamaguchi$+0.3', expr: 'happy' }] }],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('Yamaguchi$')) / .6); return dsCrane(lerp(900, 540, Ease.out(k)), lerp(500, 1820 - 1.55 * 200, Ease.out(k)), 1.3, '#e8503a', 0) + dsCranes(t, 8, 3); },
      overlays: [{ type: 'search', at: 'Just look', text: 'TSUTOMU YAMAGUCHI', typeDur: 1.2, y: 140 }],
      sfx: [{ at: 'Yamaguchi$+0.3', name: 'little_bell', gain: -4 }],
    },
  ],
};
