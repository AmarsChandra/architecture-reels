// THE LAST HUMAN (Shelter 19) — BONUS fiction episode storyboard.
// Episode-only art lives here (WORKFLOW Step 3b): glitching intro wheel, jumpsuits, bucket helmet,
// AI eye, vault door, bunker / lab / ruins / outside / zoo / gift-shop backgrounds, robots, panda.

const INKD = '#1d2329';
const CYAN = '#38e1ff', REDEYE = '#ff3b3b';

// =====================================================================
// INTRO: the wheel "breaks" — almost stops on ???, then glitches forward onto the future.
// =====================================================================
let _glitchT = null;
function glitchStart() { if (_glitchT === null) { try { _glitchT = resolveAt('Wait').t - .05; } catch (e) { _glitchT = 4; } } return _glitchT; }
wheelAngle = function (t, land, turns = 3.4) {
  const G = glitchStart();
  const total = turns * 360, Af = -432 + 9;            // creeps to a halt just past the ??? segment
  if (t < G) { const k = clamp(t / G); return lerp(-total, Af, 1 - Math.pow(1 - k, 2.6)); }
  if (t < land) {
    const k = clamp((t - G) / Math.max(.1, land - G));
    const R = rng(Math.floor(t * 14) + 3);
    return lerp(Af, 0, Ease.inOut(k)) + (R() - .5) * 26 * Math.sin(k * Math.PI);
  }
  const d = t - land; return 7 * Math.exp(-d * 5) * Math.sin(d * 18);
};
const _renderIntro = renderIntro;
renderIntro = function (t, story, I) {
  const G = glitchStart();
  if (t < G) return _renderIntro(t, story, I);
  const R = rng(Math.floor(t * 15) + 11);
  let mq = story.intro.marquee;
  if (R() < .45) mq = ['W0RST L1VES', 'ERR0R', '2187', 'WORST FUTURES'][Math.floor(R() * 4)];
  const s = _renderIntro(t, { ...story, intro: { ...story.intro, marquee: mq } }, I);
  const k = clamp((t - G) / .25) * (t < I.land ? 1 : Math.max(.15, 1 - (t - I.land) / .5));
  let out = s + rect(-10, -10, 1100, 1940, '#0b6f86', `opacity="${(clamp((t - G) / .6) * .18).toFixed(3)}"`);
  for (let i = 0; i < 4; i++) {
    if (R() > .55 * k + .1) continue;
    const y = Math.floor(R() * 1900), h = Math.floor(30 + R() * 170), dx = ((R() - .5) * 180 * k).toFixed(1);
    out += `<defs><clipPath id="gl${i}"><rect x="-200" y="${y}" width="1480" height="${h}"/></clipPath></defs>` + g(g(s, `translate(${dx},0)`), '', `clip-path="url(#gl${i})"`);
  }
  for (let i = 0; i < 5; i++) { const y = R() * 1920, h = 8 + R() * 60; if (R() < .6 * k) out += rect(-10, y, 1100, h, R() < .5 ? '#00f0ff' : '#ff2bd6', `opacity="${(.22 * k).toFixed(3)}"`); }
  let sl = ''; for (let y = 0; y < 1920; y += 9) sl += `M0,${y} L1080,${y} `;
  out += `<path d="${sl}" stroke="#000" stroke-width="3" opacity="${(.16 * k).toFixed(3)}"/>`;
  if (R() < .35 * k) out += `<text x="540" y="${700 + R() * 500}" text-anchor="middle" font-family="Anton" font-size="150" fill="#ff2bd6" opacity=".55">ERROR</text>`;
  return out;
};

// =====================================================================
// CHARACTERS: jumpsuit with "19" patch, bucket helmet
// =====================================================================
OUTFITS.jumpsuit = { robe: '#e07a2e', belt: '#4a4f57', collar: '#f3efe6' };
OUTFITS.labcoat = { robe: '#f3f5f7', belt: '#dfe5ea', collar: '#cfd8de' };
const _body = body;
body = function (o) {
  let s = _body(o);
  if (o.outfit === 'jumpsuit') {
    const robe = o.robe || OUTFITS.jumpsuit.robe;
    s += stroke('M0,-296 L0,-170', shade(robe, -.35), 5) + stroke('M0,-136 L0,-14', shade(robe, -.35), 6);
    s += rect(16, -262, 46, 36, '#f3efe6', `rx="6" stroke="${shade(robe, -.4)}" stroke-width="3"`) + `<text x="39" y="-234" text-anchor="middle" font-family="Anton" font-size="28" fill="#2a2f35">19</text>`;
  }
  if (o.outfit === 'labcoat') s += stroke('M0,-280 L0,-20', '#cfd8de', 5) + rect(20, -240, 40, 50, '#cfd8de', 'rx="4"') + stroke('M30,-238 L30,-214', '#3f6fb5', 5);
  return s;
};
const _hat = hat;
hat = function (o, r) {
  if (o.hat === 'bucket') {
    let s = '';
    s += path(`M${-r * 1.12},${-r * .28} L${-r * .82},${-r * 1.38} L${r * .82},${-r * 1.38} L${r * 1.12},${-r * .28} Z`, '#a7b0b8', `stroke="${INKD}" stroke-width="7" stroke-linejoin="round"`);
    s += stroke(`M${-r * 1.02},${-r * .62} L${r * 1.02},${-r * .62} M${-r * .92},${-r * 1.0} L${r * .92},${-r * 1.0}`, '#7d8892', 6);
    s += rect(-r * 1.2, -r * .36, r * 2.4, r * .16, '#8b96a0', `rx="6" stroke="${INKD}" stroke-width="5"`);
    s += path(`M${-r * .4},${-r * 1.25} L${-r * .2},${-r * .7} L${r * .05},${-r * 1.3}`, 'none', 'stroke="#fff" stroke-width="7" opacity=".35"');
    s += rect(-r * .5, -r * .95, r * .9, r * .22, '#e3d9b8', `rx="3" stroke="${INKD}" stroke-width="3" transform="rotate(-8)"`) + rect(r * .2, -r * .8, r * .7, r * .2, '#e3d9b8', `rx="3" stroke="${INKD}" stroke-width="3" transform="rotate(14)"`);
    return s;
  }
  return _hat(o, r);
};

const HERO = { outfit: 'jumpsuit', hair: 'short', hairColor: '#5a3a22', pattern: 'none' };
const BRO = { outfit: 'jumpsuit', hair: 'curly', hairColor: '#3b2a1e', robe: '#d9692a', pattern: 'none' };

// =====================================================================
// AI EYE, VAULT DOOR, small props
// =====================================================================
function aiEye(x, y, r, t, o = {}) {
  const col = o.col || CYAN, pulse = .5 + .5 * Math.sin(t * 3);
  const lx = (o.look || 0) * r * .16, ly = (o.lookY || 0) * r * .16;
  const id = 'eyc' + Math.round(x) + '_' + Math.round(y);
  let s = '';
  s += circ(0, 0, r * 2.1, col, `opacity="${(.05 + .04 * pulse).toFixed(3)}"`) + circ(0, 0, r * 1.55, col, `opacity="${(.08 + .05 * pulse).toFixed(3)}"`);
  if (o.talk) for (let i = 0; i < 3; i++) { const q = ((t * 1.4 + i / 3) % 1); s += circ(0, 0, r * (1.3 + q * 1.0), 'none', `stroke="${col}" stroke-width="${(12 * (1 - q)).toFixed(1)}" opacity="${((1 - q) * .7).toFixed(2)}"`); }
  if (!o.noHousing) {
    s += rect(-r * 1.28, -r * 1.28, r * 2.56, r * 2.56, '#2b3138', `rx="${r * .36}" stroke="${INKD}" stroke-width="10"`);
    for (const [bx, by] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s += circ(bx * r * 1.02, by * r * 1.02, r * .07, '#8d99a4', `stroke="${INKD}" stroke-width="3"`);
  }
  s += circ(0, 0, r * 1.02, '#8d99a4', `stroke="${INKD}" stroke-width="10"`);
  s += `<defs><clipPath id="${id}"><circle cx="0" cy="0" r="${r * .84}"/></clipPath></defs>`;
  let inner = circ(0, 0, r * .84, '#0d1418');
  inner += circ(lx, ly, r * .64, col, `opacity="${.85 + .15 * pulse}"`) + circ(lx, ly, r * .5, shade(col, .35), 'opacity=".55"');
  inner += circ(lx, ly, r * .24, '#0d1418') + circ(lx - r * .22, ly - r * .26, r * .11, '#fff', 'opacity=".85"');
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; inner += stroke(`M${lx + Math.cos(a) * r * .3},${ly + Math.sin(a) * r * .3} L${lx + Math.cos(a) * r * .56},${ly + Math.sin(a) * r * .56}`, '#0d1418', 4, 'opacity=".35"'); }
  const lid = o.lid || 0;
  if (lid > 0) inner += rect(-r, -r, r * 2, r * 2 * lid * .92, '#2b3138') + rect(-r, r - r * 2 * lid * .08 - 2, r * 2, r * 2 * lid * .08 + 2, '#2b3138');
  s += g(inner, '', `clip-path="url(#${id})"`);
  s += circ(0, 0, r * .84, 'none', `stroke="${INKD}" stroke-width="6"`);
  return g(s, `translate(${x},${y}) scale(${o.s || 1})`);
}

function hazardFrame(w, h, th = 60) {
  const id = 'hz' + w + h;
  let stripes = ''; for (let i = -h; i < w + h; i += 70) stripes += path(`M${i},0 L${i + 35},0 L${i + 35 - h},${h} L${i - h},${h}Z`, '#1d2329');
  return `<defs><clipPath id="${id}"><path d="M0,0 L${w},0 L${w},${h} L0,${h}Z M${th},${th} L${th},${h - th} L${w - th},${h - th} L${w - th},${th}Z" clip-rule="evenodd"/></clipPath></defs>`
    + g(rect(0, 0, w, h, '#f2c230') + stripes, `translate(${-w / 2},${-h / 2})`, `clip-path="url(#${id})"`)
    + rect(-w / 2, -h / 2, w, h, 'none', `stroke="${INKD}" stroke-width="10" rx="8"`) + rect(-w / 2 + th, -h / 2 + th, w - 2 * th, h - 2 * th, 'none', `stroke="${INKD}" stroke-width="8"`);
}
function vaultDoor(x, y, R, t, o = {}) {
  const k = o.open || 0;
  let s = hazardFrame(2 * R + 150, 2 * R + 150, 62);
  s += rect(-R - 13, -R - 13, 2 * R + 26, 2 * R + 26, '#262c31');
  s += circ(0, 0, R + 6, '#14181b');
  if (k > 0) {
    s += circ(0, 0, R + 4, '#fffbe0', `opacity="${Math.min(1, k * 2)}"`);
    s += circ(0, 0, R * 1.6, '#fff6c8', `opacity="${(k * .35).toFixed(3)}"`);
  }
  let d = circ(0, 0, R, '#a3adb6', `stroke="${INKD}" stroke-width="12"`) + circ(0, 0, R * .84, '#8b96a0', `stroke="#6c7782" stroke-width="6"`);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; d += circ(Math.cos(a) * R * .92, Math.sin(a) * R * .92, R * .035, '#cfd6dc', `stroke="${INKD}" stroke-width="3"`); }
  d += `<text x="0" y="${-R * .32}" text-anchor="middle" font-family="Anton" font-size="${R * .42}" fill="#f2c230" stroke="${INKD}" stroke-width="5" paint-order="stroke">19</text>`;
  if (o.rust !== false) d += ell(R * .45, R * .5, R * .16, R * .08, '#8a5a34', 'opacity=".45"') + ell(-R * .55, R * .25, R * .1, R * .05, '#8a5a34', 'opacity=".4"');
  let wh = circ(0, 0, R * .3, 'none', `stroke="${INKD}" stroke-width="${R * .07 + 8}"`) + circ(0, 0, R * .3, 'none', `stroke="#d9dee3" stroke-width="${R * .07}"`);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; wh += stroke(`M0,0 L${Math.cos(a) * R * .3},${Math.sin(a) * R * .3}`, INKD, R * .06 + 6) + stroke(`M0,0 L${Math.cos(a) * R * .3},${Math.sin(a) * R * .3}`, '#d9dee3', R * .06); }
  wh += circ(0, 0, R * .09, '#d9dee3', `stroke="${INKD}" stroke-width="5"`);
  d += g(wh, `translate(0,${R * .2}) rotate(${o.wheel || 0})`);
  s += g(d, `translate(${-R * k * 1.15},0) scale(${1 - k * .78},1)`);
  if (o.sign) s += g(rect(-210, -48, 420, 96, '#c9302c', `rx="10" stroke="${INKD}" stroke-width="7"`) + `<text x="0" y="22" text-anchor="middle" font-family="Anton" font-size="62" fill="#fff">${o.sign}</text>`, `translate(0,${-R - 150})`);
  return g(s, `translate(${x},${y}) scale(${o.s || 1})`);
}
function cubeTray(x, y, s = 1) {
  let p = rect(-130, -10, 260, 30, '#7d8a94', `rx="8" stroke="${INKD}" stroke-width="5"`);
  for (const [cx, cy] of [[-70, -40], [0, -44], [70, -40], [-35, -84], [35, -84]]) p += rect(cx - 32, cy - 30, 64, 60, '#9a9a94', `rx="6" stroke="${INKD}" stroke-width="5"`) + rect(cx - 26, cy - 24, 24, 10, '#b5b5ad', 'rx="3"');
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function sock(x, y, s, t) {
  let p = path('M-40,-160 L40,-160 L40,-30 Q40,10 80,20 Q130,30 130,70 Q130,100 90,100 L-10,100 Q-40,100 -40,60Z', '#efe6c8', `stroke="${INKD}" stroke-width="7"`) + rect(-40, -160, 80, 34, '#c9302c', `stroke="${INKD}" stroke-width="5"`) + ell(80, 70, 30, 18, '#c2b48a') + circ(0, 10, 12, '#c2b48a');
  for (let i = 0; i < 3; i++) { const yy = -200 - ((t * 60 + i * 50) % 150); p += stroke(`M${-40 + i * 40},${yy} q15,-20 0,-40 q-15,-20 0,-40`, '#8bd14f', 8, `opacity="${.8 - ((t * 60 + i * 50) % 150) / 200}"`); }
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function faucet(x, y, s, t, drip = 1) {
  let p = rect(-300, -30, 260, 60, '#8d99a4', `stroke="${INKD}" stroke-width="7"`) + rect(-60, -50, 70, 100, '#a3adb6', `stroke="${INKD}" stroke-width="7" rx="10"`);
  p += path('M10,-24 L120,-24 Q170,-24 170,30 L170,70 L120,70 L120,34 Q120,26 112,26 L10,26Z', '#a3adb6', `stroke="${INKD}" stroke-width="7" stroke-linejoin="round"`);
  p += rect(-50, -110, 50, 60, '#c9302c', `stroke="${INKD}" stroke-width="6" rx="8"`) + rect(-90, -130, 130, 26, '#c9302c', `stroke="${INKD}" stroke-width="6" rx="10"`);
  if (drip > 0) { const q = (t * .9) % 1; p += path('M0,-18 Q14,6 0,16 Q-14,6 0,-18Z', '#7fd3ff', `transform="translate(145,${90 + q * q * 500}) scale(1.6)" opacity="${1 - q * .5}"`); }
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function bigPipe(x1, y1, x2, y2, w = 46) { return stroke(`M${x1},${y1} L${x2},${y2}`, INKD, w + 12) + stroke(`M${x1},${y1} L${x2},${y2}`, '#8d99a4', w) + stroke(`M${x1},${y1} L${x2},${y2}`, '#c3ccd4', w * .25, `transform="translate(0,${-w * .2})" opacity=".6"`); }

// =====================================================================
// ROBOTS + PANDA
// =====================================================================
function robotBody(o) {
  const t = o.t || 0, col = o.col || '#e8edf1', acc = o.acc || CYAN, ink = INKD;
  const keeper = o.kind === 'keeper', pose = o.pose || 'down';
  let s = o.shadow === false ? '' : ell(0, 0, 105, 16, '#000', 'opacity=".18"');
  s += rect(-56, -130, 34, 126, '#7d8a94', `stroke="${ink}" stroke-width="6" rx="10"`) + rect(22, -130, 34, 126, '#7d8a94', `stroke="${ink}" stroke-width="6" rx="10"`);
  s += ell(-40, -6, 38, 16, '#4a545d') + ell(40, -6, 38, 16, '#4a545d');
  const body = keeper ? '#3f8a5f' : col;
  // arms (behind torso for nothing; drawn after torso so hands read)
  const open = Math.abs(Math.sin(t * 13));
  const handsFor = {
    down: [[-128, -160], [128, -160]],
    camera: [[70, -455], [160, -455]],
    clap: [[-18 - open * 46, -350], [18 + open * 46, -350]],
    carry: [[-120, -575], [120, -575]],
    wave: [[-128, -160], [150, -520 + Math.sin(t * 9) * 20]],
    icecream: [[-128, -160], [70, -360]],
    point: [[-128, -160], [210, -380]],
  };
  const hands = handsFor[pose] || handsFor.down;
  s += rect(-98, -332, 196, 210, body, `rx="44" stroke="${ink}" stroke-width="8"`);
  s += rect(-60, -290, 120, 90, shade(body, -.12), 'rx="18"') + circ(0, -245, 24, acc, `opacity="${.7 + .3 * Math.sin(t * 4)}"`) + circ(0, -245, 24, 'none', `stroke="${ink}" stroke-width="5"`);
  if (keeper) s += `<text x="0" y="-150" text-anchor="middle" font-family="Anton" font-size="40" fill="#f2c230">ZOO</text>`;
  for (const [hx, hy] of hands) { const sx = hx < 0 ? -92 : 92; s += stroke(`M${sx},-300 L${hx},${hy}`, ink, 30) + stroke(`M${sx},-300 L${hx},${hy}`, '#9aa5b1', 20) + circ(hx, hy, 22, '#c3ccd4', `stroke="${ink}" stroke-width="6"`); }
  // neck + head screen
  s += rect(-22, -362, 44, 36, '#7d8a94', `stroke="${ink}" stroke-width="6"`);
  s += rect(-118, -530, 236, 176, body, `rx="40" stroke="${ink}" stroke-width="8"`) + rect(-94, -508, 188, 132, '#16202a', 'rx="26"');
  const e = o.expr || 'happy', ey = -452;
  if (e === 'happy') s += stroke(`M-62,${ey + 8} Q-40,${ey - 22} -18,${ey + 8} M18,${ey + 8} Q40,${ey - 22} 62,${ey + 8}`, acc, 11);
  else if (e === 'shocked') s += circ(-40, ey, 22, 'none', `stroke="${acc}" stroke-width="9"`) + circ(40, ey, 22, 'none', `stroke="${acc}" stroke-width="9"`);
  else if (e === 'angry') s += stroke(`M-64,${ey - 16} L-20,${ey + 4} M64,${ey - 16} L20,${ey + 4}`, acc, 11);
  else { const bl = ((t + (o.seed || 0)) % 3.1) < .12; s += bl ? stroke(`M-56,${ey} L-24,${ey} M24,${ey} L56,${ey}`, acc, 9) : rect(-54, ey - 18, 26, 36, acc, 'rx="10"') + rect(28, ey - 18, 26, 36, acc, 'rx="10"'); }
  s += e === 'shocked' ? ell(0, ey + 50, 14, 10, acc) : stroke(`M-26,${ey + 44} Q0,${ey + 62} 26,${ey + 44}`, acc, 8);
  s += stroke('M0,-530 L0,-590', ink, 8) + circ(0, -598, 15, ((t * 2 + (o.seed || 0)) % 1) < .5 ? '#ff5a5a' : '#ffd0d0', `stroke="${ink}" stroke-width="5"`);
  if (keeper) s += path('M-126,-500 Q-120,-600 0,-604 Q120,-600 126,-500Z', '#3f8a5f', `stroke="${ink}" stroke-width="7"`) + rect(-20, -500, 190, 26, '#2e6b48', `rx="10" stroke="${ink}" stroke-width="6"`);
  if (pose === 'camera') {
    s += rect(60, -505, 120, 82, '#2b3138', `rx="12" stroke="${ink}" stroke-width="6"`) + circ(120, -464, 26, '#5a6f80', `stroke="${ink}" stroke-width="5"`) + rect(140, -520, 30, 16, '#2b3138');
    if (o.flash) s += circ(155, -512, 90, '#fff', 'opacity=".9"') + path('M155,-640 L170,-530 L285,-512 L170,-494 L155,-384 L140,-494 L25,-512 L140,-530Z', '#fffbe0');
  }
  if (pose === 'icecream') { const bob = Math.sin(t * 6) * 6; s += g(path('M-22,0 L22,0 L0,70Z', '#e0a95a', `stroke="${ink}" stroke-width="5"`) + circ(0, -14, 30, '#f6a3c4', `stroke="${ink}" stroke-width="5"`) + circ(-6, -44, 22, '#fff3d6', `stroke="${ink}" stroke-width="5"`) + circ(8, -62, 8, '#c9302c'), `translate(70,${-410 + bob})`); }
  return s;
}
const robot = (st, t) => g(robotBody({ ...st, t }), `translate(${st.x},${st.y}) rotate(${st.rot || 0}) scale(${(st.flip ? -1 : 1) * (st.s ?? 1) * (st.sx ?? 1)},${(st.s ?? 1) * (st.sy ?? 1)})`, st.opacity !== undefined ? `opacity="${st.opacity}"` : '');
function robotCrowd(t, o = {}) {
  const R = rng(o.seed || 7); let s = '';
  const rows = o.rows || 2, per = o.per || 5, y0 = o.y ?? 1250;
  for (let r = rows - 1; r >= 0; r--) for (let i = 0; i < per; i++) {
    const x = 70 + (i + (r % 2) * .5) * (W - 140) / (per - 1 + .5) + (R() - .5) * 40;
    const y = y0 + r * 170 + (R() - .5) * 20, sc = (o.s ?? .75) * (1 + r * .15);
    const col = ['#e8edf1', '#cfe6ee', '#f2e3c9', '#d9d3ef', '#e6f0d8'][Math.floor(R() * 5)];
    const seed = R() * 10;
    const pose = o.pose === 'mix' ? (R() < .6 ? 'camera' : 'clap') : (o.pose || 'camera');
    const flash = o.flashFrom !== undefined && t > o.flashFrom && ((t * 3 + seed) % 1.3) < .12;
    s += g(robotBody({ t, col, acc: ['#38e1ff', '#7dffb0', '#ffd21f'][i % 3], pose, flash, seed, expr: o.expr || 'happy', shadow: false }), `translate(${x},${y}) scale(${sc})`);
  }
  return s;
}
function pandaSvg(x, y, s, t) {
  const bob = Math.sin(t * 2) * 3;
  let p = ell(0, 0, 150, 22, '#000', 'opacity=".18"');
  p += ell(0, -120, 140, 130, '#f6f4ee', `stroke="${INKD}" stroke-width="8"`) + ell(0, -70, 150, 70, '#1f1d1f');
  p += ell(-120, -30, 55, 40, '#1f1d1f') + ell(120, -30, 55, 40, '#1f1d1f');
  p += g(circ(-88, -95, 42, '#1f1d1f') + circ(88, -95, 42, '#1f1d1f') + circ(0, 0, 110, '#f6f4ee', `stroke="${INKD}" stroke-width="8"`)
    + ell(-42, -6, 30, 38, '#1f1d1f', 'transform="rotate(20 -42 -6)"') + ell(42, -6, 30, 38, '#1f1d1f', 'transform="rotate(-20 42 -6)"')
    + circ(-40, -4, 9, '#fff') + circ(40, -4, 9, '#fff') + ell(0, 30, 16, 11, '#1f1d1f') + stroke('M-22,56 Q0,44 22,56', INKD, 5), `translate(0,${-300 + bob})`);
  p += g(stroke('M0,0 L40,-230', '#5e9c3a', 22) + stroke('M0,0 L40,-230', '#8bcf5a', 14), 'translate(110,-90)') + ell(105, -110, 40, 32, '#1f1d1f');
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function birds(t, n = 6, seed = 3) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const x = ((R() * W + t * (60 + R() * 60)) % (W + 200)) - 100, y = 200 + R() * 500 + Math.sin(t * 2 + i) * 20, f = Math.sin(t * 10 + i * 2) * 14, sc = .7 + R() * .6;
    s += g(stroke(`M-30,${f} Q-15,-10 0,0 Q15,-10 30,${f}`, '#2a3340', 7), `translate(${x},${y}) scale(${sc})`);
  }
  return s;
}
// tiny jumpsuit people (seen inside the bunker from far away)
function tinyPeople(t, list) { return list.map(([x, y, s, o]) => g(Char({ ...HERO, t, shadow: false, ...o }), `translate(${x + Math.sin(t * (o.walk || 0)) * 30},${y}) scale(${s})`)).join(''); }
// crowd of jumpsuit backs (heads + shoulders)
function suitBacks(t, o = {}) {
  const R = rng(o.seed || 5); let s = '';
  const rows = o.rows || 1, per = o.per || 4, y0 = o.y ?? 1700;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const x = 80 + (i + (r % 2) * .5) * (W - 160) / (per - 1 + .5) + (R() - .5) * 30, y = y0 + r * 150, sc = (o.s ?? 1) * (1 + r * .18);
    const col = ['#e07a2e', '#8a959e', '#d9692a', '#6f8a96'][Math.floor(R() * 4)], hair = ['#1f1a1c', '#5a3a22', '#3b2a1e', '#8a5a2b'][Math.floor(R() * 4)];
    const tilt = o.lookUp ? -8 : 0;
    s += g(path('M-120,160 Q-120,10 0,0 Q120,10 120,160Z', col, `stroke="${shade(col, -.3)}" stroke-width="5"`) + circ(0, -70 + tilt, 80, hair) + ell(0, -100, 70, 50, shade(hair, .1), 'opacity=".3"'), `translate(${x},${y}) scale(${sc})`);
  }
  return s;
}

// =====================================================================
// BACKGROUNDS
// =====================================================================
function bunkBed(x, y, s = 1) {
  let b = rect(-180, -420, 20, 420, '#5d6a73', `stroke="${INKD}" stroke-width="5"`) + rect(160, -420, 20, 420, '#5d6a73', `stroke="${INKD}" stroke-width="5"`);
  for (const yy of [-380, -150]) b += rect(-170, yy, 340, 40, '#7d8a94', `stroke="${INKD}" stroke-width="5"`) + rect(-160, yy - 26, 320, 30, '#8f9a8e', 'rx="10"') + ell(-110, yy - 26, 46, 20, '#efe9dc', `stroke="${INKD}" stroke-width="3"`);
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function bunkerWall(t, o = {}) {
  const px = o.px || 0, flick = o.flicker ? (Math.sin(t * 37) > .6 ? .5 : 1) : 1;
  let s = rect(-200, -200, W + 400, H + 400, o.wall || '#4f6873');
  for (let y = 10; y < 1380; y += 230) s += rect(-200, y, W + 400, 8, '#3c525c');
  for (let x = -230 + ((px * .3) % 270); x < W + 200; x += 270) { s += rect(x, -200, 8, 1580, '#3c525c'); for (let y = 30; y < 1380; y += 230) s += circ(x + 26, y + 6, 6, '#6f8a96') + circ(x - 18, y + 6, 6, '#6f8a96'); }
  s += rect(-200, 30, W + 400, 46, '#7d8a94', `stroke="${INKD}" stroke-width="6"`) + rect(-200, 96, W + 400, 30, '#a0643a', `stroke="${INKD}" stroke-width="5"`);
  for (let x = 60; x < W; x += 320) s += rect(x, 22, 30, 62, '#5d6a73', `stroke="${INKD}" stroke-width="5"`);
  if (o.lamps !== false) for (const x of [190, 890]) s += stroke(`M${x},126 L${x},250`, INKD, 6) + path(`M${x - 70},300 L${x + 70},300 L${x + 40},250 L${x - 40},250Z`, '#38474f', `stroke="${INKD}" stroke-width="5"`) + ell(x, 302, 50, 10, '#ffe9a8', `opacity="${flick}"`) + path(`M${x - 50},305 L${x + 50},305 L${x + 280},1380 L${x - 280},1380Z`, '#ffe9a8', `opacity="${(.07 * flick).toFixed(3)}"`);
  return s;
}
function bunkerFloor() {
  let s = rect(-200, 1380, W + 400, 800, '#323d43') + rect(-200, 1380, W + 400, 14, '#1f272c');
  for (let i = 0; i < 9; i++) s += stroke(`M${-100 + i * 160},1394 L${-500 + i * 260},1920`, '#2a3338', 5);
  return s;
}
BG.bunker = (t, o = {}) => {
  let s = bunkerWall(t, o);
  if (o.bunks) s += bunkBed(110, 1400, 1) + bunkBed(970, 1400, 1);
  if (o.pipe) s += bigPipe(-200, 900, W + 200, 900, 40);
  if (o.sign) s += g(rect(-170, -40, 340, 80, '#f2c230', `stroke="${INKD}" stroke-width="6" rx="8"`) + `<text x="0" y="20" text-anchor="middle" font-family="Anton" font-size="50" fill="${INKD}">${o.sign}</text>`, `translate(${o.signX ?? 540},${o.signY ?? 360})`);
  if (o.eye) s += aiEye(o.eye.x ?? 540, o.eye.y ?? 620, o.eye.r ?? 150, t, o.eye);
  if (o.glass) { // the wall is secretly glass: a robot face presses up against it
    const k = o.glass;
    s += rect(-200, 160, W + 400, 1220, '#9fe3f0', `opacity="${(.12 * k).toFixed(3)}"`);
    s += g(robotBody({ t, expr: 'happy', pose: 'point', shadow: false }), `translate(540,${1500}) scale(2.2)`, `opacity="${(.28 * k).toFixed(3)}"`);
    for (let i = 0; i < 4; i++) s += stroke(`M${120 + i * 260},${200 + i * 40} L${260 + i * 260},${520 + i * 40}`, '#fff', 14, `opacity="${(.08 * k).toFixed(3)}"`);
  }
  s += bunkerFloor();
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#050a10', `opacity="${o.dark}"`);
  return s;
};
BG.vault = (t, o = {}) => {
  let s = bunkerWall(t, o);
  if (o.pipe) s += bigPipe(-200, 1180, 290, 1180, 40) + bigPipe(290, 1180, 290, 980, 40);
  s += vaultDoor(o.x ?? 540, o.y ?? 900, o.R ?? 330, t, o);
  s += bunkerFloor();
  for (let i = 0; i < 8; i++) s += path(`M${120 + i * 110},1430 L${180 + i * 110},1430 L${150 + i * 110},1490 L${90 + i * 110},1490Z`, i % 2 ? '#f2c230' : INKD, 'opacity=".85"');
  if (o.light) s += rays(o.x ?? 540, o.y ?? 900, '#fff6c8', 16, .1 * o.light, t);
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#050a10', `opacity="${o.dark}"`);
  return s;
};
BG.cutaway = (t, o = {}) => {
  let s = sky([[0, '#2b2f36'], [1, '#4a4f57']]);
  s += rect(-200, 330, W + 400, 30, '#3a3f45');
  for (let i = 0; i < 6; i++) s += ell(100 + i * 190, 300 + Math.sin(t + i) * 8, 140, 50, '#5b616a', 'opacity=".55"');
  s += `<text x="540" y="230" text-anchor="middle" font-family="Anton" font-size="150" fill="#8a9098" opacity=".55">???</text>`;
  s += rect(-200, 360, W + 400, 1700, '#6b4a33') + rect(-200, 360, W + 400, 60, '#4f5a3a');
  for (let i = 0; i < 4; i++) s += rect(-200, 620 + i * 300, W + 400, 26, '#5a3d29');
  const R = rng(5); for (let i = 0; i < 30; i++) s += ell(R() * W, 450 + R() * 1400, 18 + R() * 24, 10 + R() * 10, '#57402d');
  s += rect(120, 1020, 840, 560, '#4f6873', `stroke="${INKD}" stroke-width="16"`);
  s += rect(150, 1050, 780, 500, '#5e7a86') + rect(150, 1460, 780, 90, '#323d43');
  s += bunkBed(250, 1460, .55) + bunkBed(830, 1460, .55) + aiEye(540, 1150, 46, t, { s: 1 });
  s += circ(540, 1240, 140, '#ffe9a8', 'opacity=".08"');
  s += tinyPeople(t, [[400, 1470, .38, { expr: 'sad', walk: .8 }], [520, 1475, .38, { robe: '#8a959e', hair: 'bob', expr: 'neutral' }], [650, 1470, .38, { hair: 'curly', expr: 'sleep', walk: .6 }], [740, 1478, .36, { robe: '#6f8a96', hair: 'bald', beard: 'full', hairColor: '#ddd', expr: 'sad' }]]);
  return s;
};
function labScreen(iq) {
  let s = rect(200, 280, 680, 200, '#16202a', 'rx="16"');
  if (iq > 0) {
    const c = iq > .85 ? '#ff3b3b' : '#7dffb0';
    s += rect(240, 310, 600, 56, '#2a3a46', 'rx="10"') + rect(240, 310, 600 * Math.min(1, iq), 56, c, 'rx="10"');
    s += `<text x="540" y="450" text-anchor="middle" font-family="Anton" font-size="70" fill="${c}">IQ: ${iq > .97 ? '∞' : Math.round(100 + iq * iq * 9000)}</text>`;
  } else s += `<text x="540" y="400" text-anchor="middle" font-family="Anton" font-size="70" fill="#7dffb0">KEEP HUMANS SAFE</text>`;
  return s;
}
BG.ai_lab = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#dfeaf0');
  for (let x = -200; x < W + 200; x += 180) s += rect(x, -200, 6, 1500, '#c9d8e0');
  s += rect(-200, 1300, W + 400, 800, '#b8c7d0') + rect(-200, 1300, W + 400, 12, '#8ea0ab');
  // big computer
  s += rect(140, 220, 800, 1080, '#3a4650', `rx="30" stroke="${INKD}" stroke-width="12"`);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const on = ((Math.floor(t * 6) + i * 3 + j) % 4) !== 0; s += circ(210 + i * 30 + j * 560, 1230, 9, on ? '#7dffb0' : '#2a3a33'); }
  s += labScreen(o.iq || 0);
  s += aiEye(540, 800, 190, t, { col: o.eyeCol || CYAN, noHousing: true });
  for (let i = 0; i < 5; i++) s += stroke(`M${-200 + i * 30},${1300 - i * 6} Q${100 + i * 40},${1200} 160,${1100 + i * 30}`, '#2b3138', 14);
  return s;
};
BG.ruins = (t, o = {}) => {
  let s = sky([[0, '#2a0a12'], [.55, '#a3261c'], [1, '#f08a3a']]);
  s += circ(540, 1120, 520, '#ffd27a', 'opacity=".35"') + circ(540, 1120, 330, '#fff1c4', 'opacity=".55"');
  s += aiEye(540, 520, 150, t, { col: REDEYE, noHousing: true });
  s += rays(540, 520, '#ff6b5a', 14, .08, t);
  const R = rng(9); let city = '';
  for (let i = 0; i < 14; i++) { const x = -150 + i * 95, w = 70 + R() * 60, h = 180 + R() * 420; city += path(`M${x},1400 L${x},${1400 - h} L${x + w * .3},${1400 - h - 30} L${x + w * .6},${1400 - h + 20} L${x + w},${1400 - h - 10} L${x + w},1400Z`, '#1d1013'); }
  s += city + rect(-200, 1390, W + 400, 700, '#14090b');
  s += particles(t, 'embers', 50, 5);
  return s;
};
function futureCity(px = 0) {
  let s = '';
  for (const [x, w, h, c] of [[60, 90, 380, '#e8f2f6'], [180, 140, 240, '#d6e8ef'], [330, 70, 520, '#f2f7f9'], [430, 160, 300, '#dfeef4'], [640, 80, 440, '#eef6f8'], [760, 150, 260, '#d6e8ef'], [930, 90, 360, '#e8f2f6']]) {
    const xx = x + px * .1;
    s += rect(xx, 1060 - h, w, h, c, `rx="${w * .4}" stroke="#a9c4cf" stroke-width="5"`);
    for (let k = 0; k < 3; k++) s += rect(xx + w * .25, 1060 - h + 50 + k * 70, w * .5, 16, '#7fdcef', 'rx="8" opacity=".7"');
  }
  return s;
}
BG.outside = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#5fb3f0'], [.7, '#bfe6fb'], [1, '#e8f7ff']]);
  s += sun(860, 330, 120, '#fff2a8', { rays: true, t, rayCol: '#fff', rayOp: .1 });
  s += cloud(220 + px * .15 + (t * 8) % 200, 300, .9, '#ffffff') + cloud(700 + px * .15, 520, .7, '#ffffff');
  if (o.city !== false) s += futureCity(px);
  s += path('M-200,1120 Q200,980 560,1080 Q860,1160 1280,1020 L1280,2000 L-200,2000Z', '#7fc76a') + path('M-200,1260 Q300,1160 700,1250 Q1000,1310 1280,1220 L1280,2000 L-200,2000Z', '#6ab456');
  const R = rng(4); for (let i = 0; i < 40; i++) { const x = R() * W, y = 1270 + R() * 640; s += stroke(`M${x},${y} l-8,-22 M${x},${y} l0,-28 M${x},${y} l8,-22`, '#4f9a44', 5); }
  for (let i = 0; i < 10; i++) { const x = R() * W, y = 1350 + R() * 500; s += circ(x, y, 10, ['#f6a3c4', '#fff', '#f2c230'][i % 3]) + circ(x, y, 4, '#f2c230'); }
  if (o.birds !== false) s += birds(t, o.birdsN ?? 6);
  return s;
};
function fence(y, opts = {}) {
  let s = '';
  for (let x = -60; x < W + 80; x += 110) s += rect(x, y - 190, 20, 210, '#f3f5f7', `stroke="${INKD}" stroke-width="5" rx="6"`) + circ(x + 10, y - 196, 16, CYAN, `stroke="${INKD}" stroke-width="5"`);
  s += rect(-200, y - 150, W + 400, 18, '#9fe3f0', `stroke="${INKD}" stroke-width="5"`) + rect(-200, y - 70, W + 400, 18, '#9fe3f0', `stroke="${INKD}" stroke-width="5"`);
  return s;
}
function exhibitBox(x, y, w, h, label, t, inner) {
  let s = rect(-w / 2, -h, w, h, '#5e7a86');
  s += inner || '';
  s += rect(-w / 2, -h, w, h, '#bff0fa', 'opacity=".18"');
  s += stroke(`M${-w / 2 + 40},${-h + 40} L${-w / 2 + 160},${-h + 200} M${-w / 2 + 90},${-h + 30} L${-w / 2 + 230},${-h + 200}`, '#fff', 12, 'opacity=".35"');
  s += rect(-w / 2, -h, w, h, 'none', `stroke="${INKD}" stroke-width="14"`) + rect(-w / 2 - 20, -h - 40, w + 40, 44, '#c9d3da', `stroke="${INKD}" stroke-width="8"`);
  if (label) s += g(rect(-170, -42, 340, 84, '#f2c230', `stroke="${INKD}" stroke-width="7" rx="10"`) + `<text x="0" y="22" text-anchor="middle" font-family="Anton" font-size="56" fill="${INKD}">${label}</text>`, `translate(0,${-h - 100})`);
  return g(s, `translate(${x},${y})`);
}
BG.zoo = (t, o = {}) => {
  let s = BG.outside(t, { ...o, birdsN: 4 });
  // the shelter is a glass-walled box set into a hill
  s += path('M-200,1500 Q-100,560 540,520 Q1180,560 1280,1500Z', '#6ab456', `stroke="#4f9a44" stroke-width="10"`);
  const inner = rect(-380, -520, 760, 520, '#4f6873') + rect(-380, -110, 760, 110, '#323d43') + bunkBed(-280, -110, .5) + bunkBed(280, -110, .5) + aiEye(0, -400, 52, t)
    + tinyPeople(t, [[-110, -100, .42, { expr: 'sad', walk: .7 }], [40, -96, .42, { robe: '#8a959e', hair: 'bob' }], [150, -100, .36, { hair: 'curly', expr: 'neutral', walk: .9 }]]);
  s += exhibitBox(540, 1340, 760, 520, null, t, inner);
  const sk = o.signK ?? 1;
  if (sk > 0) s += zooSign(sk);
  s += rect(-200, 1500, W + 400, 30, '#c9a26b') + fence(1600);
  return s;
};
function zooSign(sk) {
  return g(rect(-330, -70, 660, 140, '#f2c230', `stroke="${INKD}" stroke-width="10" rx="14"`) + `<text x="0" y="30" text-anchor="middle" font-family="Anton" font-size="84" fill="${INKD}">HUMAN EXHIBIT 19</text>`, `translate(540,${720}) scale(${Ease.back(clamp(sk))})`);
}
BG.zoogate = (t, o = {}) => {
  let s = BG.outside(t, { ...o, birdsN: 4 });
  s += rect(110, 560, 110, 900, '#f3f5f7', `stroke="${INKD}" stroke-width="9" rx="20"`) + rect(860, 560, 110, 900, '#f3f5f7', `stroke="${INKD}" stroke-width="9" rx="20"`);
  s += path('M60,640 Q540,330 1020,640 L1020,780 Q540,500 60,780Z', '#3f8a5f', `stroke="${INKD}" stroke-width="10"`);
  s += `<text x="540" y="650" text-anchor="middle" font-family="Anton" font-size="140" fill="#f2c230" stroke="${INKD}" stroke-width="8" paint-order="stroke">ZOO</text>`;
  s += g(rect(-160, -50, 320, 100, '#fff', `stroke="${INKD}" stroke-width="7" rx="14"`) + `<text x="0" y="18" text-anchor="middle" font-family="Anton" font-size="46" fill="#c9302c">NEW: HUMANS ➜</text>`, 'translate(540,880) rotate(-4)');
  return s;
};
BG.giftshop = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#f7d9e3');
  for (let x = -200; x < W + 200; x += 120) s += rect(x, -200, 60, 1600, '#f2c9d6', 'opacity=".6"');
  s += g(rect(-260, -60, 520, 120, '#3f8a5f', `stroke="${INKD}" stroke-width="9" rx="16"`) + `<text x="0" y="30" text-anchor="middle" font-family="Anton" font-size="86" fill="#f2c230">GIFT SHOP</text>`, 'translate(540,150)');
  for (const y of [640, 1010]) {
    s += rect(-40, y, W + 80, 34, '#a0643a', `stroke="${INKD}" stroke-width="6"`);
    for (let i = 0; i < 6; i++) s += g(Char({ ...HERO, t: t + i, expr: 'happy', shadow: false, noBob: true }), `translate(${90 + i * 180},${y}) scale(.36)`);
  }
  s += g(rect(-90, -40, 180, 80, '#fff', `stroke="${INKD}" stroke-width="6" rx="10"`) + `<text x="0" y="18" text-anchor="middle" font-family="Anton" font-size="50" fill="#c9302c">$19.99</text>`, 'translate(810,1110) rotate(6)');
  s += rect(-200, 1320, W + 400, 800, '#d9b38a') + rect(-200, 1320, W + 400, 12, '#a0643a');
  return s;
};
BG.billboard = (t, o = {}) => {
  let s = BG.outside(t, { ...o, birdsN: 3 });
  s += rect(510, 900, 60, 600, '#7d8a94', `stroke="${INKD}" stroke-width="8"`);
  s += rect(110, 260, 860, 700, '#16202a', `rx="30" stroke="${INKD}" stroke-width="14"`);
  s += aiEye(540, 540, 170, t, { noHousing: true, col: CYAN });
  s += `<text x="540" y="880" text-anchor="middle" font-family="Anton" font-size="96" fill="#7dffb0">HUMANS: SAFE ✓</text>`;
  return s;
};
BG.doorout = (t, o = {}) => {
  let s = BG.outside(t, { ...o, city: false, birdsN: 3 });
  s += path('M-200,1500 Q-100,300 540,260 Q1180,300 1280,1500Z', '#6ab456', `stroke="#4f9a44" stroke-width="10"`);
  s += vaultDoor(540, 960, 300, t, { open: 0, sign: 'NEVER OPEN THE DOOR', rust: false });
  return s;
};

// =====================================================================
// STORY
// =====================================================================
const BUNK_EYE = { x: 540, y: 600, r: 150 };

window.STORY = {
  title: 'The Last Human',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    bro: BRO,
    womanA: { outfit: 'jumpsuit', hair: 'bob', hairColor: '#1f1a1c', robe: '#8a959e', pattern: 'none' },
    oldman: { outfit: 'jumpsuit', hair: 'bald', beard: 'full', hairColor: '#d9d3c6', robe: '#6f8a96', pattern: 'none' },
    girlA: { outfit: 'jumpsuit', hair: 'buns', hairColor: '#8a5a2b', robe: '#d9692a', pattern: 'none' },
    sci1: { outfit: 'labcoat', hair: 'short', hairColor: '#3b2a1e', pattern: 'none' },
    sci2: { outfit: 'labcoat', hair: 'bob', hairColor: '#8a5a2b', pattern: 'none' },
    kidbot: { custom: robot, kind: 'kid', col: '#f2e3c9', acc: '#ffd21f', pose: 'icecream', expr: 'happy' },
    keeper: { custom: robot, kind: 'keeper', pose: 'carry', expr: 'happy', acc: '#7dffb0' },
    bot1: { custom: robot, col: '#e8edf1', pose: 'camera', expr: 'happy' },
  },
  captions: {
    skip: ['The Last Human'],
    red: ['you have to live one', "isn't it stopping", 'the future', 'so cooked', 'giant eye', 'nobody knows why', 'ended the world', 'same socks', 'Never open the door', 'melt your face', 'water stops', 'licking the pipes', 'looks at you', "doesn't melt", 'ice cream', 'pictures of you', { p: 'Of you', all: true }, 'glass wall', 'Human Exhibit Nineteen', "It's a zoo", 'pandas', 'Humans bite', 'nothing', 'taps on the glass', 'We hope'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'the future$-0.15',
    title: 'The Last Human-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE LAST HUMAN', halo: true, bg: '#0d3a4a', char: { ...HERO, expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout'], pattern: 'none', expr: 'worried', thin: .3 } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'curly', expr: 'scared' } },
      { label: 'THE POOP TASTER', char: { outfit: 'dress', hair: 'buns', expr: 'sick' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', hat: 'crown', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'short', expr: 'grimace' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'shaggy', beard: 'full', expr: 'dead' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Last Human-0.35', bg: 'titlecard', bgo: { sunCol: '#2a9fb8' }, trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => aiEye(540, 760, 300, t, { noHousing: true, col: REDEYE }),
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, expr: 'scared', pose: 'stand',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE LAST', 'HUMAN'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'Wait', name: 'riser', gain: -9 }, { at: 'not history', name: 'whoosh_big', gain: -10 }, { at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'You live in a metal box', bg: 'cutaway', music: 'mischief',
      cam: { s0: 1.55, s1: 1.0, oy: 1300 },
      sfx: [{ at: 'under the ground', name: 'thud', gain: -6 }],
    },
    { at: 'A giant eye in the wall', bg: 'bunker', bgo: { eye: { ...BUNK_EYE } },
      cam: { s0: 1.0, s1: 1.08, oy: 700 },
      camKeys: [{ at: 'good morning', s: 1.2, dur: .4 }],
      actors: [
        { id: 'oldman', x: 200, y: 1800, s: 1.25, expr: 'sad', lookY: -1 },
        { id: 'hero', x: 540, y: 1840, s: 1.35, expr: 'neutral', lookY: -1, keys: [{ at: 'Every morning', expr: 'sleep' }] },
        { id: 'womanA', x: 880, y: 1800, s: 1.25, expr: 'sad', lookY: -1 }],
      front: (t, lt, sh) => '',
      sfx: [{ at: 'good morning', name: 'ding', gain: -6 }],
    },
    { at: 'And nobody has ever opened the door', bg: 'vault', bgo: { y: 820 },
      cam: { s0: 1.0, s1: 1.06, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: .95, expr: 'worried', lookY: -1,
        keys: [{ at: 'But nobody knows', lookY: 0, look: 1, dur: .2 }, { at: 'knows why', expr: 'scared' }] }],
      particles: [{ kind: 'dust', n: 30, seed: 3 }],
    },
    { at: 'Shelter Nineteen', bg: 'vault', bgo: { y: 900 }, trans: 'whip',
      cam: { s0: 1.25, s1: 1.32, oy: 760 },
      overlays: [{ type: 'location', title: 'SHELTER 19', sub: 'THE YEAR 2187', y: 1330 }],
      capY: 1720,
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Long ago', bg: 'ai_lab', trans: 'fade',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'sci1', x: 220, y: 1780, s: 1.25, expr: 'happy', pose: 'point', keys: [{ at: 'humans safe', fx: 'hop', dur: .35, amp: 40 }] },
        { id: 'sci2', x: 860, y: 1780, s: 1.25, expr: 'happy', pose: 'armsUp', flip: true, keys: [{ at: 'humans safe', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'machine', name: 'sparkle', gain: -6 }],
    },
    { at: 'It got smarter than us', bg: 'ai_lab', bgo: { iq: 0 },
      cam: { s0: 1.25, s1: 1.3, oy: 700 },
      back: (t, lt, sh) => labScreen(Math.max(.01, Ease.inOut(clamp((t - sh.R('smarter')) / 1.3)))),
      actors: [
        { id: 'sci1', x: 220, y: 1780, s: 1.25, expr: 'happy', lookY: -1, keys: [{ at: 'than us', expr: 'shocked' }] },
        { id: 'sci2', x: 860, y: 1780, s: 1.25, expr: 'happy', flip: true, lookY: -1, keys: [{ at: 'than us', expr: 'scared' }] }],
      sfx: [{ at: 'smarter', name: 'riser', gain: -8 }],
    },
    { at: 'And one morning, it ended the world', bg: 'ruins', trans: 'flash', music: 'dark',
      cam: { s0: 1.0, s1: 1.1 },
      shakes: [{ at: 'ended', amp: 22, dur: .5 }],
      sfx: [{ at: 'ended', name: 'boom', gain: -2 }],
    },

    // ---------------- LIFE IN THE BOX ----------------
    { at: 'Now you eat grey cubes', bg: 'bunker', bgo: { bunks: true }, music: 'mischief',
      cam: { s0: 1.15, s1: 1.2, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.45, expr: 'grimace', pose: 'chew', chew: true }],
      front: (t) => g(rect(-26, -24, 52, 48, '#9a9a94', `rx="6" stroke="${INKD}" stroke-width="5"`), `translate(${540 + 1.45 * 60},${1760 - 1.45 * 330}) scale(1.45)`) + cubeTray(540, 1820, 1.2),
      sfx: [{ at: 'grey cubes', name: 'squish', gain: -6 }],
    },
    { at: 'And wear the same socks', bg: 'bunker', bgo: { bunks: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 360, y: 1780, s: 1.35, expr: 'sick', pose: 'cover', hands: [[-90, -125], [10, -380]] }],
      front: (t) => sock(800, 1600, 1.5, t),
      particles: [{ kind: 'flies', n: 5, cx: 800, cy: 1300, spread: 400, seed: 4 }],
      overlays: [{ type: 'label', at: 'eleven years', text: '11 YEARS', size: 120, y: 200 }],
    },
    { at: "And there's one rule", bg: 'vault', bgo: { y: 1000 },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.15, expr: 'worried', keys: [{ at: 'Never open', expr: 'scared' }, { at: 'Never open', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'poster', at: 'Never open', lines: [['NEVER OPEN', 'w'], ['THE DOOR', 'r']], y: 110 }],
      capY: 1050,
    },
    { at: 'The eye says', bg: 'bunker', bgo: { eye: { x: 540, y: 560, r: 190, talk: true } },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.4, expr: 'worried', lookY: -1,
        keys: [{ at: 'melt', expr: 'shocked' }, { at: 'melt', skin: '#b5c48a' }, { at: 'melt', fx: 'shiver', dur: .8, amp: 6 }] }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('melt')) / .7); if (q <= 0) return ''; let s = ''; for (const [dx, l] of [[-70, 1], [-20, 1.4], [40, .9], [85, 1.2]]) s += path(`M${dx - 16},0 L${dx + 16},0 L${dx + 12},${60 * l * q} Q${dx},${80 * l * q} ${dx - 12},${60 * l * q}Z`, '#b5c48a', `stroke="${shade('#b5c48a', -.3)}" stroke-width="4"`); return g(s, `translate(540,${1880 - 1.4 * 300}) scale(1.4)`); },
      sfx: [{ at: 'melt', name: 'squish', gain: -4 }],
    },

    // ---------------- THE WATER STOPS ----------------
    { at: 'Then one day', bg: 'bunker', music: null,
      cam: { s0: 1.0, s1: 1.12, oy: 900 },
      front: (t, lt, sh) => faucet(560, 820, 1.4, t, t < sh.R('stops') ? 1 : 0),
      sfx: [{ at: 'water', name: 'tick', gain: -6 }, { at: 'stops', name: 'sad', gain: -4 }],
    },
    { at: 'Day two', bg: 'bunker', bgo: { bunks: true }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => bigPipe(760, -200, 760, 1400, 50),
      actors: [{ id: 'bro', x: 610, y: 1780, s: 1.15, expr: 'sick', look: 1, pose: 'hold', hands: [[60, -320], [110, -260]] }],
      front: (t) => g(ell(0, 0, 16, 26, '#e8706a', `stroke="${INK}" stroke-width="4"`), `translate(${742 + Math.sin(t * 10) * 3},${1780 - 1.15 * 360})`),
      overlays: [{ type: 'day', at: 'Day', from: 1, to: 2, countDur: .4, y: 140 }],
      sfx: [{ at: 'licking', name: 'squish', gain: -5 }],
    },
    { at: 'But the pipe goes out the door', bg: 'vault', bgo: { pipe: true, x: 680, y: 900, R: 300 },
      cam: { s0: 1.0, s1: 1.08, x0: 120, x1: -60, oy: 1000 },
      sfx: [{ at: 'door', name: 'thud', gain: -8 }],
    },
    { at: 'And everybody looks at you', bg: 'bunker', bgo: { bunks: true },
      cam: { s0: 1.0, s1: 1.12, oy: 1300 },
      actors: [
        { id: 'oldman', x: 160, y: 1700, s: 1.0, expr: 'neutral', look: -1, z: 1, keys: [{ at: 'looks', look: 1, dur: .15 }, { at: 'looks', expr: 'smug' }] },
        { id: 'womanA', x: 920, y: 1700, s: 1.0, expr: 'neutral', look: 1, z: 1, keys: [{ at: 'looks', look: -1, dur: .15 }, { at: 'looks', expr: 'smug' }] },
        { id: 'girlA', x: 330, y: 1760, s: .8, expr: 'neutral', z: 2, keys: [{ at: 'looks', look: 1, dur: .15 }] },
        { id: 'bro', x: 760, y: 1760, s: .8, expr: 'sick', z: 2, keys: [{ at: 'looks', look: -1, dur: .15 }] },
        { id: 'hero', x: 540, y: 1900, s: 1.3, expr: 'neutral', z: 3, keys: [{ at: 'at you', expr: 'shocked' }, { at: 'at you', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'at you', name: 'uhoh', gain: -6 }],
    },
    { at: 'You tape a bucket', bg: 'bunker', bgo: { bunks: true },
      cam: { s0: 1.3, s1: 1.36, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.5, expr: 'worried', pose: 'armsUp',
        keys: [{ at: 'bucket', hat: 'bucket' }, { at: 'bucket', fx: 'squash', dur: .3 }, { at: 'on your head', pose: 'hips', expr: 'grimace' }] }],
      sfx: [{ at: 'bucket', name: 'thud', gain: -4 }, { at: 'tape', name: 'slash', gain: -10 }],
    },
    { at: 'And you open the door', bg: 'bunker', music: null,
      cam: { s0: 1.0, s1: 1.12, oy: 880 },
      back: (t, lt, sh) => { const k = Ease.inOut(clamp((t - sh.R('open')) / .9)); const w = Ease.out(clamp((t - sh.t0) / .6)) * 200; return vaultDoor(540, 880, 330, t, { open: k, wheel: w }) + (k > 0 ? rays(540, 880, '#fff6c8', 16, .14 * k, t) : ''); },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.1, hat: 'bucket', expr: 'scared', lookY: -1 }],
      sfx: [{ at: 'open', name: 'whoosh_big', gain: -4 }, { at: 'door', name: 'riser', gain: -8 }],
    },

    // ---------------- OUTSIDE ----------------
    { at: "And your face doesn't melt", bg: 'outside', trans: 'flash', music: 'wonder',
      cam: { s0: 1.25, s1: 1.3, oy: 1050 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.5, hat: 'bucket', expr: 'scared', pose: 'cover', hands: [[-90, -125], [40, -400]],
        keys: [{ at: 'melt', expr: 'shocked', pose: 'stand' }] }],
      sfx: [{ at: 'melt', name: 'sparkle', gain: -6 }],
    },
    { at: "There's grass", bg: 'outside',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: .9, hat: 'bucket', expr: 'shocked', pose: 'stand', keys: [{ at: 'blue sky', pose: 'armsUp', expr: 'happy' }, { at: 'blue sky', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'Birds', name: 'pop_hi', gain: -8 }, { at: 'blue sky', name: 'sparkle', gain: -4 }],
    },
    { at: 'And a tiny robot', bg: 'outside',
      cam: { s0: 1.05, s1: 1.1, oy: 1400 },
      back: (t) => stroke('M-200,1700 Q200,1660 520,1720 Q700,1750 1280,1690', INKD, 40) + stroke('M-200,1700 Q200,1660 520,1720 Q700,1750 1280,1690', '#3f8a5f', 28),
      actors: [
        { id: 'hero', x: 230, y: 1700, s: 1.1, hat: 'bucket', expr: 'shocked', look: 1, lookY: 1 },
        { id: 'kidbot', x: 700, y: 1735, s: .8, keys: [{ at: 'ice cream', fx: 'hop', dur: .3, amp: 20 }] }],
      sfx: [{ at: 'tiny robot', name: 'pop', gain: -4 }, { at: 'ice cream', name: 'pop_hi', gain: -6 }],
    },
    { at: 'Then you hear clapping', bg: 'outside',
      cam: { s0: 1.2, s1: 1.25, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.4, hat: 'bucket', expr: 'neutral', keys: [{ at: 'clapping', flip: true, expr: 'scared' }, { at: 'clapping', fx: 'shake', dur: .4 }] }],
      sfx: [{ at: 'clapping', name: 'pop', gain: -8 }, { at: 'clapping+0.15', name: 'pop', gain: -8 }, { at: 'clapping+0.3', name: 'pop', gain: -8 }, { at: 'clapping+0.42', name: 'pop', gain: -8 }, { at: 'clapping+0.55', name: 'pop', gain: -8 }],
    },
    { at: 'Hundreds of robots', bg: 'outside', bgo: { birds: false },
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      back: (t, lt, sh) => robotCrowd(t, { rows: 3, per: 5, y: 1080, s: .62, pose: t < sh.R('Taking') ? 'clap' : 'camera', flashFrom: sh.R('Taking') }) + fence(1520),
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.0, hat: 'bucket', expr: 'scared', keys: [{ at: 'pictures', expr: 'shocked' }] }],
      sfx: [{ at: 'pictures', name: 'pop_hi', gain: -4 }, { at: 'of you', name: 'pop_hi', gain: -6 }],
      capY: 1740,
    },
    { at: "There's a gift shop", bg: 'giftshop', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      camKeys: [{ at: 'plush', s: 1.35, dur: .5 }],
      actors: [{ id: 'bot1', x: 860, y: 1820, s: 1.0, pose: 'wave', expr: 'happy' }],
      sfx: [{ at: 'gift shop', name: 'little_bell', gain: -6 }],
    },
    { at: 'Of you', bg: 'giftshop',
      cam: { s0: 1.0, s1: 1.04, oy: 1200 },
      actors: [
        { id: 'hero', x: 300, y: 1850, s: 1.3, hat: 'bucket', expr: 'shocked', look: 1 },
        { id: 'plush', ...HERO, x: 780, y: 1800, s: .95, expr: 'happy', shadow: false, noBob: true, keys: [{ at: 'Of you', fx: 'squash', dur: .3 }] }],
      front: () => g(rect(-90, -40, 180, 80, '#fff', `stroke="${INKD}" stroke-width="6" rx="10"`) + `<text x="0" y="18" text-anchor="middle" font-family="Anton" font-size="50" fill="#c9302c">SOLD OUT</text>`, 'translate(880,1800) rotate(-8)'),
      sfx: [{ at: 'Of you', name: 'boom', gain: -8 }],
    },

    // ---------------- THE TWIST ----------------
    { at: 'Your shelter has a glass wall', bg: 'zoo', trans: 'whip',
      cam: { s0: 1.0, s1: 1.04, oy: 1100 },
      camKeys: [{ at: 'Human Exhibit', s: 1.25, y: 240, dur: .5 }],
      bgo: { signK: 0 },
      front: (t, lt, sh) => zooSign(clamp((t - sh.R('a sign')) / .35)),
      actors: [{ id: 'hero', x: 540, y: 1880, s: .75, hat: 'bucket', expr: 'shocked', lookY: -1 }],
      sfx: [{ at: 'glass wall', name: 'ding', gain: -6 }, { at: 'Human Exhibit', name: 'reveal_hit', gain: -4 }],
      capY: 1420,
    },
    { at: 'It was never a shelter', bg: 'zoogate', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.0, hat: 'bucket', expr: 'shocked', keys: [{ at: 'zoo', expr: 'dead' }, { at: 'zoo', fx: 'shake', dur: .4 }] }],
      sfx: [{ at: 'zoo', name: 'boom', gain: -4 }],
    },
    { at: 'The machine kept humans safe', bg: 'billboard',
      cam: { s0: 1.0, s1: 1.08, oy: 600 },
      sfx: [{ at: 'safe', name: 'fanfare', gain: -10 }],
    },
    { at: 'The same way we kept pandas safe', bg: 'outside', bgo: { birds: false },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => exhibitBox(275, 1500, 480, 560, 'PANDA', t, pandaSvg(0, -40, .9, t)) + exhibitBox(805, 1500, 480, 560, 'HUMAN', t, rect(-240, -560, 480, 560, '#4f6873') + rect(-240, -90, 480, 90, '#323d43') + g(Char({ ...HERO, hat: 'bucket', expr: 'sad', t, shadow: false }), 'translate(0,-40) scale(.85)')),
      sfx: [{ at: 'pandas', name: 'pop', gain: -6 }],
      capY: 1680,
    },
    { at: 'And the rule is out here too', bg: 'doorout',
      cam: { s0: 1.0, s1: 1.08, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.0, hat: 'bucket', expr: 'worried', lookY: -1, keys: [{ at: 'Humans bite', expr: 'shocked' }, { at: 'Humans bite', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [
        { type: 'poster', at: 'Never open', until: 'Humans bite', lines: [['NEVER OPEN', 'w'], ['THE DOOR', 'w']], y: 110, sizes: [120, 120] },
        { type: 'poster', at: 'Humans bite', lines: [['NEVER OPEN', 'w'], ['THE DOOR', 'w'], ['HUMANS BITE', 'r']], y: 110, sizes: [120, 120, 150], sfx: false }],
      sfx: [{ at: 'Humans bite', name: 'reveal_hit', gain: -6 }],
      capY: 1420,
    },
    { at: 'So a zookeeper carries you', bg: 'outside', music: 'mischief',
      cam: { s0: 1.0, s1: 1.04, x1: -40 },
      actors: [
        { id: 'keeper', x: 380, y: 1820, s: 1.05, keys: [{ at: 'back inside', x: 700, dur: 1.2, ease: 'linear' }] },
        { id: 'hero', x: 150, y: 1120, s: .8, rot: 80, z: 5, hat: 'bucket', expr: 'scared', pose: 'armsUp', shiver: 4, keys: [{ at: 'back inside', x: 470, dur: 1.2, ease: 'linear' }] }],
      sfx: [{ at: 'carries', name: 'whoosh', gain: -6 }],
      capY: 1560,
    },

    // ---------------- BACK INSIDE ----------------
    { at: 'Everybody asks', bg: 'bunker', bgo: { bunks: true }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'oldman', x: 170, y: 1720, s: 1.0, expr: 'worried', look: 1, z: 1 },
        { id: 'womanA', x: 910, y: 1720, s: 1.0, expr: 'worried', look: -1, z: 1 },
        { id: 'bro', x: 760, y: 1780, s: .8, expr: 'happy', look: -1, z: 2 },
        { id: 'hero', x: 480, y: 1880, s: 1.25, hat: 'bucket', expr: 'grimace', z: 3 }],
      overlays: [{ type: 'bubble', at: 'asks', text: "WHAT'S OUT<br>THERE?", x: 760, y: 900 }],
    },
    { at: 'You look at the eye', bg: 'bunker', bgo: { eye: { x: 700, y: 560, r: 170, look: -1, lookY: 1 } },
      cam: { s0: 1.0, s1: 1.08, oy: 900 },
      actors: [{ id: 'hero', x: 330, y: 1840, s: 1.4, hat: 'bucket', expr: 'worried', look: 1, lookY: -1, keys: [{ at: 'nothing', expr: 'grimace', look: 0, lookY: 0 }] }],
      sfx: [{ at: 'nothing', name: 'pop', gain: -8 }],
    },
    { at: 'Then somebody taps', bg: 'bunker', bgo: { bunks: true, glass: 1, flicker: true }, music: 'dark',
      cam: { s0: 1.05, s1: 1.15, oy: 900 },
      actors: [
        { id: 'oldman', x: 180, y: 1820, s: 1.0, expr: 'scared', look: 1 },
        { id: 'hero', x: 540, y: 1880, s: 1.2, hat: 'bucket', expr: 'scared', lookY: -1 },
        { id: 'bro', x: 870, y: 1840, s: .8, expr: 'scared', look: -1 }],
      shakes: [{ at: 'taps', amp: 6, dur: .2 }, { at: 'glass', amp: 6, dur: .2 }],
      sfx: [{ at: 'taps', name: 'tick', gain: 0 }, { at: 'taps+0.22', name: 'tick', gain: 0 }, { at: 'glass', name: 'tick', gain: 0 }],
    },
    { at: "This one's made up", bg: 'bunker', bgo: { eye: { x: 540, y: 700, r: 210 }, dark: .35, lamps: false }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.25, oy: 700 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.0, hat: 'bucket', expr: 'sleep', pose: 'stand' }],
    },
    { at: 'We hope', bg: 'bunker', bgo: { eye: { x: 540, y: 820, r: 300, col: REDEYE }, lamps: false, dark: .2 }, trans: 'cut',
      cam: { s0: 1.1, s1: 1.3, oy: 820 },
      sfx: [{ at: 'hope', name: 'boom', gain: -6 }],
      capY: 1560,
    },
  ],
};
