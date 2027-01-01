// THE HEADLESS CHICKEN — storyboard (Mike the Headless Chicken, Fruita, Colorado, 1945).
// Episode-only art lives here (WORKFLOW Step 3b): the chicken character, farm hats, overalls,
// Colorado farm / kitchen / lab / sideshow / motel / festival backgrounds, and props.

const TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
NUMERIC.push('peck', 'flap', 'neckS');

// =====================================================================
// CHICKEN CHARACTER (flat, thick-outline; faces right; origin = between the feet).
// Options: chicken:true, headless, expr (when it has a head), peck 0..1, flap 0..1, flapping,
// walk, crow, tuck (sleeping, neck under wing), emote '?'|'!'|'zzz'|'!?', tophat, bowtie,
// hen (brown hen colours), metal (scrap-metal statue), beakOpen.
// =====================================================================
const CK_INK = '#3a2416';
function ckPal(o) {
  if (o.metal) return { body: '#9aa3ab', bodyD: '#6e767e', wing: '#868f98', hackle: '#a8b0b8', tail: '#5e666e', tail2: '#7a838c', comb: '#b0603a', leg: '#7a5a3a', beak: '#a87a3a', ink: '#2e3338', metal: true };
  if (o.hen) return { body: o.body || '#c07a3a', bodyD: '#8e5422', wing: '#a8642a', hackle: '#d9974e', tail: '#6e3e1a', tail2: '#8e5422', comb: '#e0352b', leg: '#f2a93b', beak: '#f2b23b', ink: CK_INK };
  return { body: '#fbf6ea', bodyD: '#ddd2ba', wing: '#efe5cf', hackle: '#f4d892', tail: '#2c3a34', tail2: '#3f6b55', comb: '#e0352b', leg: '#f2a93b', beak: '#f2b23b', ink: CK_INK };
}
function ckLeg(x, dx, P) {
  const d = `M${x},-96 L${x + dx},-10`;
  return stroke(d, P.ink, 22) + stroke(d, P.leg, 12)
    + stroke(`M${x + dx},-8 L${x + dx + 34},-2 M${x + dx},-8 L${x + dx - 22},-2 M${x + dx},-8 L${x + dx + 14},4`, P.ink, 14)
    + stroke(`M${x + dx},-8 L${x + dx + 34},-2 M${x + dx},-8 L${x + dx - 22},-2 M${x + dx},-8 L${x + dx + 14},4`, P.leg, 6);
}
function ckHead(o, P) {
  const e = o.expr || 'neutral';
  const sw = `stroke="${P.ink}" stroke-width="7"`;
  let s = '';
  // comb (behind)
  s += circ(-44, -92, 34, P.comb, sw) + circ(0, -118, 40, P.comb, sw) + circ(44, -92, 34, P.comb, sw);
  s += circ(0, 0, 100, P.body, sw);
  s += path('M-55,-70 Q-20,-92 15,-85', 'none', 'stroke="#fff" stroke-width="8" opacity=".3" stroke-linecap="round"');
  if (!P.metal && e !== 'sleep') s += ell(-66, 34, 17, 11, '#f08a8a', 'opacity=".55"') + ell(66, 34, 17, 11, '#f08a8a', 'opacity=".55"');
  s += eyes({ ...o, skin: P.body, browColor: P.ink }, 100);
  // wattle
  s += path('M-14,52 Q-24,104 0,112 Q24,104 14,52Z', P.comb, `stroke="${P.ink}" stroke-width="5"`);
  // beak
  const open = o.beakOpen || o.crow || ['shocked', 'scared', 'happy'].includes(e) || (o.talk && Math.sin((o.t || 0) * 13) > 0);
  if (open) s += path('M-30,22 L30,22 L0,46Z', P.beak, `stroke="${P.ink}" stroke-width="5" stroke-linejoin="round"`) + path('M-24,52 L24,52 L0,74Z', P.beak, `stroke="${P.ink}" stroke-width="5" stroke-linejoin="round"`) + path('M-18,46 L18,46 L18,54 L-18,54Z', '#5a1f14');
  else s += path('M-30,24 L30,24 L0,66Z', P.beak, `stroke="${P.ink}" stroke-width="5" stroke-linejoin="round"`) + stroke('M-22,36 L22,36', P.ink, 3, 'opacity=".5"');
  if (o.sweat) s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', 'transform="translate(96,-40) scale(1.5)"');
  return s;
}
function ckEmote(o, x, y) {
  const t = o.t || 0, em = o.emote;
  if (!em) return '';
  const bob = Math.sin(t * 6) * 6;
  const st = `stroke="${CK_INK}" stroke-width="7" paint-order="stroke"`;
  if (em === 'zzz') return [0, 1, 2].map(i => { const q = ((t * .7 + i / 3) % 1); return TXT(x + 30 + q * 90, y - 20 - q * 160, 50 + q * 40, '#fff', 'Z', `${st} opacity="${1 - q * .8}"`); }).join('');
  if (em === 'hearts') return [0, 1].map(i => { const q = ((t * .8 + i / 2) % 1); return heart(x + (i ? 50 : -40), y - 30 - q * 140, .9, '#e8253a'); }).join('');
  if (em === 'sweat') return [0, 1].map(i => path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${x + (i ? 60 : -50)},${y + 10 + ((t * 50 + i * 20) % 30)}) scale(1.8)" stroke="${CK_INK}" stroke-width="2"`)).join('');
  return TXT(x, y + bob, 120, em === '!' ? '#ffd21f' : '#fff', em, st);
}
function Chicken(o) {
  const P = ckPal(o), t = o.t || 0;
  const sw = `stroke="${P.ink}" stroke-width="7" stroke-linejoin="round"`;
  let s = '';
  if (o.shadow !== false) s += ell(0, 0, 150, 17, '#000', 'opacity=".18"');
  // legs
  const ph = o.walk ? Math.sin(t * 11) : 0;
  s += ckLeg(-30, ph * 26 - 4, P) + ckLeg(34, -ph * 26 + 4, P);
  // tail (behind body)
  const tw = Math.sin(t * 2.3) * 3;
  let tail = '';
  [[-58, P.tail], [-30, P.tail2], [-4, P.tail], [22, P.tail2]].forEach(([a, c], i) => {
    tail += g(path('M-26,0 Q-40,-120 0,-190 Q40,-120 26,0Z', c, sw), `rotate(${a + tw * (i % 2 ? 1 : -1)})`);
  });
  s += g(tail, 'translate(-110,-230)');
  // neck + head (rotates for pecking / tucking)
  const neckRot = o.tuck ? -118 : (o.peck || 0) * 72;
  const nS = o.neckS ?? (o.crow ? 1.15 : 1);
  let neck = '';
  neck += path('M-34,40 L-30,-96 Q0,-112 32,-96 L44,40Z', P.hackle, sw);
  neck += stroke('M-22,-60 L-6,-30 L10,-62 L26,-30', shade(P.hackle, -.2), 5, 'opacity=".7"');
  if (o.headless) {
    neck += ell(1, -100, 33, 12, '#e9958a', `stroke="${P.ink}" stroke-width="6"`) + ell(1, -101, 11, 4.5, '#b8544c');
    if (o.tophat) neck += g(ell(0, 0, 62, 14, '#1d1d22', `stroke="${P.ink}" stroke-width="5"`) + rect(-38, -86, 76, 86, '#1d1d22', `stroke="${P.ink}" stroke-width="5"`) + rect(-38, -26, 76, 16, '#c9302c') + ell(0, -86, 38, 9, '#2e2e36', `stroke="${P.ink}" stroke-width="5"`), 'translate(1,-106)');
  } else {
    neck += g(ckHead(o, P), `translate(6,-150) scale(.62) rotate(${-(o.peck || 0) * 20})`);
  }
  if (o.bowtie) neck += path('M0,10 L-40,-14 L-40,34 Z M0,10 L40,-14 L40,34Z', '#c9302c', `stroke="${P.ink}" stroke-width="5"`) + circ(0, 10, 10, '#8e1f1b');
  s += g(g(neck, `scale(1,${nS})`), `translate(66,-282) rotate(${neckRot})`);
  // body
  s += path('M-150,-210 Q-150,-330 -20,-322 Q110,-320 150,-220 Q160,-110 40,-86 Q-120,-70 -150,-210Z', P.body, sw);
  s += path('M60,-300 Q140,-270 146,-200 Q150,-130 60,-100 Q110,-200 60,-300Z', P.bodyD, 'opacity=".55"');
  if (P.metal) { const R = rng(5); for (let i = 0; i < 14; i++) s += circ(-120 + R() * 240, -300 + R() * 200, 5, '#5e666e'); s += stroke('M-130,-250 Q0,-230 130,-260 M-120,-170 Q0,-150 140,-170', '#6e767e', 6); }
  else for (let i = 0; i < 5; i++) s += stroke(`M${-100 + i * 40},-130 q14,14 28,0`, P.bodyD, 5);
  // wing (front)
  const flap = o.flapping ? .5 + .5 * Math.sin(t * 28) : (o.flap || 0);
  s += g(path('M-150,10 Q-120,-50 0,-40 Q60,-30 60,0 Q30,80 -70,90 Q-150,80 -150,10Z', P.wing, sw)
    + stroke('M-120,40 q20,20 40,0 q20,20 40,0 q20,18 36,-4', shade(P.wing, -.22), 5), `translate(40,-230) rotate(${-flap * 55})`);
  // emote over the neck top
  const top = o.headless ? -400 : -560;
  s += ckEmote(o, o.tuck ? -40 : 90, top - 20);
  return s;
}
const _CharHC = Char;
Char = o => o.chicken ? Chicken(o) : o.cat ? Cat(o) : _CharHC(o);

// ---- a smug orange cat (for "a cat ate yours")
function Cat(o) {
  const t = o.t || 0, ink = CK_INK, fur = '#e8913a', furD = '#b8632a';
  const sw = `stroke="${ink}" stroke-width="7" stroke-linejoin="round"`;
  let s = ell(0, 0, 140, 16, '#000', 'opacity=".18"');
  s += g(stroke('M0,0 Q90,-10 100,-120 Q104,-170 70,-180', ink, 36) + stroke('M0,0 Q90,-10 100,-120 Q104,-170 70,-180', fur, 24), `translate(70,-50) rotate(${Math.sin(t * 2.5) * 8})`);
  s += path('M-110,-10 Q-130,-220 0,-250 Q130,-220 110,-10Z', fur, sw);
  s += path('M-44,-220 Q0,-150 44,-220 Q30,-90 0,-80 Q-30,-90 -44,-220Z', '#fbe3c4');
  for (const x of [-50, 50]) s += ell(x, -10, 40, 20, fur, sw);
  // head
  let h = path('M-96,-30 L-84,-132 L-30,-84Z', fur, sw) + path('M96,-30 L84,-132 L30,-84Z', fur, sw);
  h += path('M-80,-60 L-78,-108 L-46,-80Z', '#f2a3a0') + path('M80,-60 L78,-108 L46,-80Z', '#f2a3a0');
  h += circ(0, 0, 100, fur, sw);
  h += stroke('M-20,-96 L-14,-60 M0,-100 L0,-60 M20,-96 L14,-60', furD, 7);
  h += eyes({ ...o, skin: fur, browColor: ink }, 100);
  h += path('M-14,22 L14,22 L0,36Z', '#e8706a', `stroke="${ink}" stroke-width="4"`);
  h += stroke('M0,36 L0,48 M0,48 Q-16,62 -30,50 M0,48 Q16,62 30,50', ink, 5);
  if (o.lick) h += path('M8,52 Q30,60 34,82 Q20,90 10,70Z', '#e8706a', `stroke="${ink}" stroke-width="4"`);
  h += stroke('M-50,30 L-120,20 M-50,44 L-118,52 M50,30 L120,20 M50,44 L118,52', ink, 4);
  s += g(h, 'translate(0,-390) scale(1.12)');
  if (o.feather) s += g(feather(0, 0, 1, '#fbf6ea'), `translate(26,-300) rotate(-20)`);
  return s;
}

// ---- humans: overalls, farm hat, fedora, glasses, lab coat
const _bodyHC = body;
body = o => {
  if (o.outfit === 'overalls') {
    let s = _bodyHC({ ...o, outfit: 'suit', robe: o.robe || '#3f6fb5', sleeve: o.sleeve || '#c2342b', collar: o.shirt || '#c2342b' });
    s = s.replace(/<path d="M-8,-280 L8,-280 L12,-190 L0,-174 L-12,-190Z" fill="#b8302b" \/>/, '');
    s += rect(-52, -250, 104, 110, o.robe || '#3f6fb5', `rx="10" stroke="${shade(o.robe || '#3f6fb5', -.35)}" stroke-width="5"`) + rect(-24, -228, 48, 34, shade(o.robe || '#3f6fb5', -.15), 'rx="6"');
    s += stroke('M-46,-248 L-60,-300 M46,-248 L60,-300', shade(o.robe || '#3f6fb5', -.2), 14) + circ(-44, -236, 8, '#e0a92e') + circ(44, -236, 8, '#e0a92e');
    s += stroke('M0,-140 L0,-16', shade(o.robe || '#3f6fb5', -.35), 5);
    return s;
  }
  if (o.outfit === 'labcoat') {
    let s = _bodyHC({ ...o, outfit: 'suit', robe: o.robe || '#f2f1ea', collar: o.collar || '#7fa2c8' });
    s += rect(-60, -150, 34, 30, '#e2e0d6', 'rx="4"') + stroke('M-56,-150 L-30,-150', '#4a7cc0', 4) + circ(36, -170, 6, '#c9c5b8') + circ(36, -120, 6, '#c9c5b8') + circ(36, -70, 6, '#c9c5b8');
    return s;
  }
  return _bodyHC(o);
};
const _hatHC = hat;
hat = (o, r) => {
  let s = '';
  if (o.glasses) { const ex = r * .38, ey = -r * .08; s += circ(-ex, ey, r * .3, 'none', `stroke="#3a2416" stroke-width="6"`) + circ(ex, ey, r * .3, 'none', `stroke="#3a2416" stroke-width="6"`) + stroke(`M${-ex + r * .3},${ey} L${ex - r * .3},${ey}`, '#3a2416', 6); }
  if (o.hat === 'farmhat') {
    const c = o.hatCol || '#e0b863', d = shade(c, -.3);
    return s + ell(0, -r * .62, r * 1.45, r * .26, c, `stroke="${d}" stroke-width="6"`) + path(`M${-r * .72},${-r * .62} Q${-r * .8},${-r * 1.42} 0,${-r * 1.38} Q${r * .8},${-r * 1.42} ${r * .72},${-r * .62}Z`, c, `stroke="${d}" stroke-width="6"`) + path(`M${-r * .3},${-r * 1.38} Q0,${-r * 1.16} ${r * .3},${-r * 1.38}`, 'none', `stroke="${d}" stroke-width="5"`) + rect(-r * .74, -r * .86, r * 1.48, r * .2, '#8a3a2a');
  }
  if (o.hat === 'fedora') {
    const c = o.hatCol || '#4a4038', d = shade(c, -.35);
    return s + ell(0, -r * .66, r * 1.22, r * .2, c, `stroke="${d}" stroke-width="6"`) + path(`M${-r * .72},${-r * .66} Q${-r * .78},${-r * 1.4} 0,${-r * 1.28} Q${r * .78},${-r * 1.4} ${r * .72},${-r * .66}Z`, c, `stroke="${d}" stroke-width="6"`) + rect(-r * .74, -r * .9, r * 1.48, r * .2, '#1d1a1c');
  }
  return s + _hatHC(o, r);
};

// =====================================================================
// PROPS
// =====================================================================
function heart(x, y, s = 1, col = '#e8253a') { return g(path('M0,30 C-50,-5 -40,-45 -10,-40 Q0,-38 0,-25 Q0,-38 10,-40 C40,-45 50,-5 0,30Z', col, 'stroke="#8e1f1b" stroke-width="4"'), `translate(${x},${y}) scale(${s})`); }
function feather(x, y, s = 1, col = '#fbf6ea', rot = 0) { return g(path('M0,-60 Q34,-20 10,50 L0,60 L-10,50 Q-34,-20 0,-60Z', col, `stroke="${CK_INK}" stroke-width="5"`) + stroke('M0,-50 L0,70', CK_INK, 4), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function featherBurst(t, t0, x, y, n = 12, spread = 1) {
  if (t < t0) return '';
  const R = rng(21); let s = '';
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, sp = 260 + R() * 380, lt = t - t0;
    const k = Ease.out(clamp(lt / .5));
    const fx = x + Math.cos(a) * sp * k * spread + Math.sin(lt * 3 + i) * 30 * clamp(lt - .4), fy = y + Math.sin(a) * sp * k * .8 + Math.max(0, lt - .4) * 120;
    s += feather(fx, fy, .7 + R() * .5, i % 4 ? '#fbf6ea' : '#f4d892', (R() - .5) * 180 + lt * 90 * (i % 2 ? 1 : -1));
  }
  return s;
}
function axe(x, y, s = 1, rot = 0) {
  return g(rect(-12, -40, 24, 330, '#a8703a', `rx="10" stroke="${CK_INK}" stroke-width="6"`) + path('M-14,-30 L-14,30 L-96,60 Q-120,0 -96,-64Z', '#9aa5b1', `stroke="${CK_INK}" stroke-width="6" stroke-linejoin="round"`) + stroke('M-98,-56 Q-114,0 -98,52', '#eef3f7', 6) + rect(-20, -44, 40, 80, '#6b7682', `rx="6" stroke="${CK_INK}" stroke-width="5"`), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function chopBlock(x, y, s = 1) {
  return g(rect(-170, -180, 340, 180, '#a8703a', `stroke="${CK_INK}" stroke-width="7"`) + ell(0, -180, 170, 46, '#e0b880', `stroke="${CK_INK}" stroke-width="7"`) + ell(0, -180, 110, 28, 'none', 'stroke="#c09060" stroke-width="5"') + ell(0, -180, 55, 13, 'none', 'stroke="#c09060" stroke-width="5"') + stroke('M-120,-120 L-120,-20 M-40,-110 L-40,-10 M60,-120 L60,-20 M130,-110 L130,-30', '#8a5a2b', 6) + stroke('M-60,-196 L30,-166', '#7a4a1b', 6), `translate(${x},${y}) scale(${s})`);
}
function dropper(x, y, s = 1, rot = 0) {
  return g(ell(0, -150, 34, 44, '#e8352b', `stroke="${CK_INK}" stroke-width="6"`) + rect(-24, -112, 48, 20, '#c9302c', `rx="6" stroke="${CK_INK}" stroke-width="5"`) + path('M-16,-92 L16,-92 L6,20 L-6,20Z', '#dff2fb', `stroke="${CK_INK}" stroke-width="5" stroke-linejoin="round"`) + path('M-9,-40 L9,-40 L6,16 L-6,16Z', '#fbf6ea'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function syringe(x, y, s = 1, rot = 0) {
  return g(rect(-150, -30, 240, 60, '#dff2fb', `rx="10" stroke="${CK_INK}" stroke-width="6"`) + rect(-150, -30, 120, 60, '#f4d892', 'rx="10" opacity=".8"') + stroke('M-110,-30 L-110,-10 M-70,-30 L-70,-10 M-30,-30 L-30,-10 M10,-30 L10,-10 M50,-30 L50,-10', CK_INK, 4) + rect(-200, -14, 50, 28, '#9aa5b1', `stroke="${CK_INK}" stroke-width="5"`) + rect(-230, -44, 24, 88, '#9aa5b1', `rx="6" stroke="${CK_INK}" stroke-width="5"`) + path('M90,-14 L120,-8 L120,8 L90,14Z', '#9aa5b1', `stroke="${CK_INK}" stroke-width="5"`) + stroke('M120,0 L220,0', '#6b7682', 6), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function jar(x, y, s = 1, t = 0, o = {}) {
  let j = '';
  j += rect(-130, -330, 260, 330, '#cfe8d8', `rx="40" stroke="${CK_INK}" stroke-width="7" opacity=".9"`) + rect(-130, -250, 260, 250, '#b9e0a8', 'rx="40" opacity=".6"');
  // a chicken head floating inside, peacefully asleep
  j += g(ckHead({ expr: o.expr || 'sleep', t }, ckPal({})), `translate(0,${-150 + Math.sin(t * 1.4) * 8}) scale(.75) rotate(${Math.sin(t) * 6})`);
  for (let i = 0; i < 4; i++) { const q = ((t * .6 + i / 4) % 1); j += circ(-60 + i * 40, -40 - q * 200, 8, '#fff', `opacity="${.6 * (1 - q)}"`); }
  j += rect(-140, -370, 280, 56, '#9aa5b1', `rx="14" stroke="${CK_INK}" stroke-width="7"`) + path('M-90,-300 Q-100,-160 -90,-40', 'none', 'stroke="#fff" stroke-width="14" opacity=".45" stroke-linecap="round"');
  if (o.label) j += rect(-100, -110, 200, 70, '#f6e7c4', `stroke="${CK_INK}" stroke-width="4"`) + TXT(0, -60, 40, '#b8302b', o.label);
  return g(j, `translate(${x},${y}) scale(${s})`);
}
function lifeMag(x, y, s = 1, rot = 0, t = 0) {
  let m = rect(-260, -340, 520, 680, '#f4efe0', `stroke="${CK_INK}" stroke-width="8"`);
  m += rect(-240, -320, 480, 640, '#ffe9b0');
  m += g(Chicken({ chicken: true, headless: true, t, shadow: false }), 'translate(20,250) scale(.95)');
  m += rect(-240, -320, 180, 110, '#e21f26') + TXT(-150, -232, 92, '#fff', 'LIFE');
  m += TXT(70, -250, 46, '#1d1a1c', 'OCT. 1945');
  return g(m, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function bill(x, y, s = 1, rot = 0) { return g(rect(-110, -50, 220, 100, '#8fc48a', `rx="6" stroke="#3e6b3a" stroke-width="5"`) + rect(-90, -34, 180, 68, 'none', 'stroke="#3e6b3a" stroke-width="3"') + circ(0, 0, 26, '#cfe8c4', 'stroke="#3e6b3a" stroke-width="3"') + TXT(0, 12, 34, '#3e6b3a', '$') + TXT(-70, -8, 24, '#3e6b3a', '100') + TXT(70, 30, 24, '#3e6b3a', '100'), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function moneyRain(t, t0, n = 14) { if (t < t0) return ''; const R = rng(8); let s = ''; for (let i = 0; i < n; i++) { const x = R() * W, d = R() * .8, sp = 500 + R() * 400, lt = t - t0 - d; if (lt < 0) continue; s += bill(x + Math.sin(lt * 3 + i) * 40, -120 + lt * sp, .8, Math.sin(lt * 2 + i) * 40); } return s; }
function kernels(x, y, s = 1) { let k = ''; const R = rng(3); for (let i = 0; i < 12; i++) k += ell((R() - .5) * 300, (R() - .5) * 40, 12, 9, '#f2c230', `stroke="#b88a12" stroke-width="3" transform="rotate(${R() * 180} ${(R() - .5) * 300} 0)"`); return g(k, `translate(${x},${y}) scale(${s})`); }
function egg(x, y, s = 1, rot = 0) { return g(ell(0, 0, 38, 50, '#fbf3e2', `stroke="${CK_INK}" stroke-width="6"`) + ell(-12, -18, 8, 14, '#fff', 'opacity=".8"'), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function xStamp(x, y, s = 1, k = 1) { if (k <= 0) return ''; return g(stroke('M-120,-120 L120,120 M120,-120 L-120,120', '#e8253a', 46) + stroke('M-120,-120 L120,120 M120,-120 L-120,120', '#ff5a5a', 20, 'opacity=".5"'), `translate(${x},${y}) scale(${s * lerp(2, 1, Ease.out(k))})`, `opacity="${k}"`); }
function microscope(x, y, s = 1) { return g(rect(-90, -20, 180, 30, '#3a3f4a', 'rx="8"') + path('M40,-20 L40,-180 Q40,-220 0,-220', 'none', 'stroke="#3a3f4a" stroke-width="26"') + rect(-40, -290, 50, 150, '#58636e', `rx="10" stroke="#1d2028" stroke-width="5" transform="rotate(-20 -15 -215)"`) + rect(-70, -110, 140, 20, '#58636e'), `translate(${x},${y}) scale(${s})`); }
function clipboard(x, y, s = 1, rot = 0) { return g(rect(-70, -90, 140, 180, '#b8844a', `rx="10" stroke="${CK_INK}" stroke-width="5"`) + rect(-56, -70, 112, 148, '#fbf6ea') + rect(-30, -100, 60, 24, '#9aa5b1', 'rx="6"') + [0, 1, 2, 3, 4].map(i => rect(-44, -52 + i * 26, 88 - (i % 2) * 24, 8, '#9aa5b1')).join(''), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function sideshowBanner(x, y, s = 1, lines = ['SEE', 'MIKE'], t = 0) {
  let b = rect(-330, -220, 660, 440, '#f6e2b0', `stroke="#6e1119" stroke-width="12"`) + rect(-300, -190, 600, 380, 'none', 'stroke="#d9a441" stroke-width="6"');
  b += g(Chicken({ chicken: true, headless: true, t, shadow: false }), 'translate(0,170) scale(.52)');
  b += TXT(0, -120, 70, '#b8302b', lines[0], 'letter-spacing="3"') + TXT(0, 178, 58, '#1d1a1c', lines[1] || '');
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function backHead(x, y, s, coat, hatC) {
  return g(path('M-120,160 Q-120,20 0,10 Q120,20 120,160Z', coat) + circ(0, -60, 72, '#3b2a1e') + (hatC ? ell(0, -100, 130, 24, hatC) + path('M-70,-100 Q-74,-170 0,-166 Q74,-170 70,-100Z', hatC) : ''), `translate(${x},${y}) scale(${s})`);
}
function cactus(x, y, s = 1) { const c = '#4f8f4a', d = '#2f6030'; return g(rect(-40, -420, 80, 420, c, `rx="40" stroke="${d}" stroke-width="6"`) + path('M-40,-200 L-110,-200 Q-130,-200 -130,-230 L-130,-320', 'none', `stroke="${d}" stroke-width="62" stroke-linecap="round"`) + path('M-40,-200 L-110,-200 Q-130,-200 -130,-230 L-130,-320', 'none', `stroke="${c}" stroke-width="50" stroke-linecap="round"`) + path('M40,-260 L100,-260 Q120,-260 120,-290 L120,-360', 'none', `stroke="${d}" stroke-width="62" stroke-linecap="round"`) + path('M40,-260 L100,-260 Q120,-260 120,-290 L120,-360', 'none', `stroke="${c}" stroke-width="50" stroke-linecap="round"`) + stroke('M0,-400 L0,-20', d, 5, 'opacity=".6"'), `translate(${x},${y}) scale(${s})`); }

// =====================================================================
// BACKGROUNDS
// =====================================================================
function redRock(x, y, s, col) { // Colorado National Monument: flat-topped red cliffs + a monolith
  return g(path('M-420,0 L-360,-210 Q-350,-240 -320,-240 L-120,-240 L-100,-200 L60,-200 L80,-260 L260,-260 Q290,-260 300,-230 L380,0Z', col) + path('M-300,-240 L-290,-150 M-180,-240 L-170,-120 M120,-260 L130,-140 M220,-260 L230,-160', 'none', `stroke="${shade(col, -.2)}" stroke-width="10"`) + rect(-420, -60, 800, 60, shade(col, -.15)) + path('M-40,-200 L-30,-380 Q-10,-400 10,-380 L20,-200Z', shade(col, .06)), `translate(${x},${y}) scale(${s})`);
}
function barn(x, y, s = 1) {
  let b = rect(-230, -300, 460, 300, '#b8302b', `stroke="#6e1a16" stroke-width="8"`);
  for (let i = -200; i < 230; i += 46) b += rect(i, -300, 5, 300, '#8e221e', 'opacity=".6"');
  b += path('M-260,-290 L0,-470 L260,-290Z', '#8e221e', `stroke="#5e1410" stroke-width="8"`) + path('M-250,-296 L0,-462 L250,-296', 'none', 'stroke="#f4ead8" stroke-width="12"');
  b += rect(-90, -200, 180, 200, '#f4ead8') + rect(-80, -190, 160, 190, '#b8302b') + stroke('M-80,-190 L80,0 M80,-190 L-80,0', '#f4ead8', 10);
  b += rect(-40, -400, 80, 70, '#3a1d10', `stroke="#f4ead8" stroke-width="8"`);
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function fence(y, px = 0, col = '#e9dcc0') { let f = ''; for (let x = -240; x < W + 240; x += 120) f += rect(x + px, y - 130, 26, 140, col, `stroke="${shade(col, -.35)}" stroke-width="4"`); f += rect(-240, y - 110, W + 480, 20, col, `stroke="${shade(col, -.35)}" stroke-width="4"`) + rect(-240, y - 56, W + 480, 20, col, `stroke="${shade(col, -.35)}" stroke-width="4"`); return f; }
function coop(x, y, s = 1) { return g(rect(-150, -200, 300, 200, '#e0b863', `stroke="#8a6232" stroke-width="7"`) + path('M-180,-190 L0,-300 L180,-190Z', '#6a4a3a', `stroke="#3a2416" stroke-width="7"`) + path('M-40,0 L-40,-90 Q0,-130 40,-90 L40,0Z', '#3a2416') + stroke('M-30,10 L60,80', '#8a6232', 14), `translate(${x},${y}) scale(${s})`); }
function farmhouse(x, y, s = 1) {
  let h = rect(-200, -260, 400, 260, '#f3ead8', `stroke="#b8a888" stroke-width="7"`);
  for (let i = 0; i < 9; i++) h += rect(-200, -250 + i * 30, 400, 3, '#d9ccb0');
  h += path('M-240,-250 L0,-400 L240,-250Z', '#5a6a7a', `stroke="#3a4a5a" stroke-width="7"`) + rect(-150, -200, 90, 100, '#9fc3e0', `stroke="#3a4a5a" stroke-width="6"`) + rect(60, -200, 90, 100, '#9fc3e0', `stroke="#3a4a5a" stroke-width="6"`) + rect(-40, -150, 80, 150, '#7a4a2a') + rect(-230, -30, 460, 30, '#d9ccb0');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
BG.fruita = (t, o = {}) => {
  const px = o.px || 0, night = o.night, dawn = o.dawn, dusk = o.dusk;
  let s = night ? sky([[0, '#0e1430'], [.6, '#2a2f5e'], [1, '#4a3f6a']]) : dawn ? sky([[0, '#8fb4e0'], [.6, '#f6c9a0'], [1, '#fbe2c0']]) : dusk ? sky([[0, '#4a2a6a'], [.5, '#e0604a'], [1, '#f6b56b']]) : sky([[0, '#5fb0e8'], [.6, '#a8d8f0'], [1, '#e8f4f0']]);
  if (night) { const R = rng(4); for (let i = 0; i < 60; i++) s += circ(R() * W, R() * 900, 1.5 + R() * 2.5, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); s += moon(820, 300, 80); }
  else s += sun(dawn ? 300 : dusk ? 540 : 840 + px * .1, dawn ? 900 : dusk ? 930 : 360, dusk ? 260 : 130, dawn ? '#fbd37a' : dusk ? '#f28a3a' : '#fff3b0', dusk ? { stripes: true, stripeCol: '#f6b56b' } : {}) + cloud(230 + px * .15, 330, .9, '#ffffff') + cloud(780 + px * .15, 520, .7, '#ffffff');
  const rc = night ? '#5a3a4a' : dusk ? '#a8443a' : '#c9583a';
  s += redRock(300 + px * .2, 1000, 1.0, rc) + redRock(900 + px * .2, 1010, .8, shade(rc, -.1));
  s += ground(990, night ? '#4a5a3a' : '#c9a86a', night ? '#5a6a48' : '#d9bb7a');
  if (o.barn !== false) s += barn(o.barnX ?? 820 + px * .5, 1130, .95);
  if (o.house) s += farmhouse(o.houseX ?? 240 + px * .5, 1120, .9);
  if (o.coop) s += coop(o.coopX ?? 230 + px * .5, 1170, .85);
  if (o.fence !== false) s += fence(1240, px * .6, night ? '#9a9aa8' : '#e9dcc0');
  s += rect(-200, 1240, W + 400, 800, night ? '#5a4a3a' : '#b98a5a');
  const R = rng(12); for (let i = 0; i < 40; i++) s += ell(R() * W, 1280 + R() * 640, 10 + R() * 18, 4 + R() * 5, night ? '#4a3a2a' : '#a47648', 'opacity=".8"');
  if (night) s += rect(-200, -200, W + 400, H + 400, '#0e1430', 'opacity=".25"');
  if (o.dust !== false && !night) s += particles(t, 'dust', 20, 7);
  return s;
};
BG.kitchen = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#f2d9a0');
  for (let x = -200; x < W + 200; x += 90) s += rect(x, -200, 30, 1500, '#e9c987', 'opacity=".7"');
  for (let x = -160; x < W + 200; x += 90) for (let y = 0; y < 1200; y += 120) s += circ(x + 15 + (y % 240 ? 45 : 0), y + 40, 10, '#d9634a', 'opacity=".5"');
  // window with red rocks
  s += g(rect(-170, -200, 340, 400, '#8fc8ea') + redRock(0, 190, .45, '#c9583a') + rect(-170, 140, 340, 60, '#c9a86a') + rect(-170, -200, 340, 400, 'none', 'stroke="#f4f1ea" stroke-width="20"') + stroke('M0,-200 L0,200 M-170,0 L170,0', '#f4f1ea', 12) + path('M-200,-230 L-80,-230 Q-120,0 -60,220 L-200,220Z', '#d9392f') + path('M200,-230 L80,-230 Q120,0 60,220 L200,220Z', '#d9392f'), 'translate(780,560)');
  // clock
  s += g(circ(0, 0, 70, '#fbf6ea', `stroke="${CK_INK}" stroke-width="8"`) + stroke(`M0,0 L0,-44 M0,0 L${Math.cos(t) * 34},${Math.sin(t) * 34}`, CK_INK, 6), 'translate(230,420)');
  s += rect(-200, 1100, W + 400, 30, '#8a5a34');
  s += rect(-200, 1130, W + 400, 900, '#c9a27a');
  for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) s += rect(-200 + i * 120, 1130 + j * 120, 120, 120, '#e9dcc0');
  if (o.table !== false) {
    s += rect(-40, 1380, 1160, 60, '#8a4a2a', `stroke="#4a2a14" stroke-width="7"`) + path('M-40,1320 L1120,1320 L1160,1400 L-80,1400Z', '#f6f0e4', `stroke="#c9b997" stroke-width="6"`);
    for (let x = 0; x < 1100; x += 80) s += rect(x, 1324, 40, 72, '#e8524a', 'opacity=".55"');
    s += ell(540, 1350, 130, 30, '#fff', `stroke="#9aa5b1" stroke-width="5"`) + ell(540, 1346, 80, 16, '#eef1f4');
  }
  return s;
};
BG.uni_lab = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#dfe8e4');
  s += rect(-200, -200, W + 400, 260, '#c9d6d0');
  // chalkboard
  s += g(rect(-300, -200, 600, 400, '#2f4a3a', `stroke="#8a5a34" stroke-width="18"`) + TXT(0, -110, 60, '#f4f1ea', o.board || 'HOW???', 'opacity=".9"') + stroke('M-220,-40 L-80,-40 M-220,10 L-40,10 M60,-40 Q120,-100 200,-40', '#f4f1ea', 6, 'opacity=".7"') + g(Chicken({ chicken: true, headless: true, t: 0, shadow: false, metal: false }), 'translate(120,170) scale(.3)', 'opacity=".5"'), 'translate(540,520)');
  s += rect(70, 800, 300, 16, '#8a5a34') + rect(700, 800, 300, 16, '#8a5a34');
  for (let i = 0; i < 3; i++) s += rect(90 + i * 90, 700, 60, 100, ['#6ac04f', '#e8742a', '#3f8ad9'][i], `rx="10" stroke="${CK_INK}" stroke-width="5"`);
  s += TXT(850, 770, 60, '#3a4a5a', 'U OF UTAH', 'opacity=".55"');
  s += rect(-200, 1250, W + 400, 800, '#7a8a96');
  for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) s += rect(-200 + i * 120, 1250 + j * 120, 120, 120, '#9aa8b2');
  if (o.table !== false) s += rect(90, 1290, 900, 40, '#e9ecef', `stroke="#6b7682" stroke-width="7"`) + rect(140, 1330, 24, 400, '#6b7682') + rect(916, 1330, 24, 400, '#6b7682');
  return s;
};
function bulbsRow(x0, x1, y, t, n = 12) { let s = ''; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / (n - 1)), on = (Math.floor(t * 5) + i) % 3 !== 0; s += circ(x, y, 9, on ? '#fff3b0' : '#8a6a2a') + (on ? circ(x, y, 18, '#ffd76b', 'opacity=".3"') : ''); } return s; }
function bunting(y, t, cols = ['#d9392f', '#f2c230', '#2f7ab8', '#2e8b57']) { let s = stroke(`M-100,${y} Q270,${y + 70} 540,${y} Q810,${y + 70} 1180,${y}`, '#3a2416', 4); for (let i = 0; i < 14; i++) { const x = -60 + i * 90, yy = y + 30 * Math.sin((i % 7) / 6.5 * Math.PI) * .9; s += path(`M${x - 28},${yy} L${x + 28},${yy} L${x},${yy + 56}Z`, cols[i % cols.length], `transform="rotate(${Math.sin(t * 2 + i) * 4},${x},${yy})"`); } return s; }
function curtainSide(x, h, col, flip) { let s = ''; for (let i = 0; i < 5; i++) s += path(`M${i * 46},0 Q${i * 46 + 30},${h / 2} ${i * 46 + 10},${h} L${i * 46 + 50},${h} Q${i * 46 + 60},${h / 2} ${i * 46 + 46},0Z`, i % 2 ? col : shade(col, -.15)); return g(s, `translate(${x},0) scale(${flip ? -1 : 1},1)`); }
BG.sideshow = (t, o = {}) => { // inside the tent: stage, curtains, spotlight
  let s = rect(-200, -200, W + 400, H + 400, '#3a0f1a');
  for (let i = 0; i < 12; i++) s += path(`M540,-200 L${-300 + i * 160},1200 L${-220 + i * 160},1200Z`, i % 2 ? '#c9302c' : '#f4ead8', 'opacity=".9"');
  s += rect(-200, -200, W + 400, H + 400, '#000', 'opacity=".35"');
  s += curtainSide(-60, 1400, '#a8202e', false) + curtainSide(1140, 1400, '#a8202e', true);
  if (o.sign !== false) s += g(rect(-360, -90, 720, 180, '#1d1018', 'rx="16" stroke="#d9a441" stroke-width="10"') + bulbsRow(-330, 330, -70, t, 14) + bulbsRow(-330, 330, 70, t, 14) + TXT(0, 30, 84, '#FFD21F', o.sign || 'THE WONDER CHICKEN', 'letter-spacing="2"'), 'translate(540,260) scale(.9)');
  if (o.banners !== false) s += sideshowBanner(150, 720, .42, ['SEE IT', 'WALK!'], t) + sideshowBanner(930, 720, .42, ['NO HEAD', 'ALIVE!'], t);
  if (o.spot !== false) s += path('M540,-100 L200,1400 L880,1400Z', '#fff7d0', `opacity="${o.empty ? .1 : .14}"`);
  s += rect(-200, 1300, W + 400, 800, '#6e3a22') + rect(-200, 1300, W + 400, 30, '#d9a441');
  for (let i = 0; i < 9; i++) s += stroke(`M${-200 + i * 190},1330 L${-700 + i * 300},${H + 100}`, '#4e2a16', 5, 'opacity=".7"');
  if (o.pedestal !== false) s += rect(360, 1290, 360, 60, '#c9302c', `stroke="#6e1119" stroke-width="7"`) + rect(390, 1240, 300, 60, '#f2c230', `stroke="#8a6a1a" stroke-width="7"`);
  return s;
};
BG.tentline = (t, o = {}) => { // outside: tent, ticket booth, a line of people
  let s = sky([[0, '#2b1d4f'], [.6, '#9a4a7a'], [1, '#f08a6a']]);
  const R = rng(4); for (let i = 0; i < 30; i++) s += circ(R() * W, R() * 600, 2 + R() * 2, '#fff', `opacity="${.3 + .4 * Math.abs(Math.sin(t * 2 + i))}"`);
  let tent = '';
  for (let i = 0; i < 8; i++) tent += path(`M0,-430 L${-440 + i * 110},0 L${-330 + i * 110},0Z`, i % 2 ? '#f4ead8' : '#d9392f', 'stroke="#7a1a1a" stroke-width="3"');
  tent += path('M-440,0 L-440,230 L440,230 L440,0Z', '#d9392f') + [...Array(8)].map((_, i) => rect(-440 + i * 110, 0, 55, 230, '#f4ead8')).join('') + path('M-90,230 L-90,60 Q0,20 90,60 L90,230Z', '#2a1020') + stroke('M0,-430 L0,-520', '#3a2416', 8) + path('M0,-520 L70,-495 L0,-470Z', '#f2c230');
  s += g(tent, `translate(${o.tentX ?? 640},1010)`);
  s += bunting(140, t);
  s += sideshowBanner(o.bannerX ?? 220, 700, .55, ['SEE', 'MIKE!'], t);
  s += ground(1240, '#c9925a', '#d9a46a');
  if (o.booth !== false) s += g(rect(-130, -330, 260, 330, '#f2c230', `stroke="#8a6a1a" stroke-width="8"`) + rect(-100, -280, 200, 120, '#3a1d10') + path('M-160,-330 L0,-420 L160,-330Z', '#d9392f', `stroke="#7a1a1a" stroke-width="7"`) + TXT(0, -90, 80, '#b8302b', '25¢') + TXT(0, -20, 40, '#3a1d10', 'A LOOK'), 'translate(900,1290)');
  return s;
};
BG.motel = (t, o = {}) => { // Phoenix motel room at night
  let s = rect(-200, -200, W + 400, H + 400, '#3f6f6a');
  for (let x = -200; x < W + 200; x += 80) s += rect(x, -200, 36, 1500, '#457a74', 'opacity=".8"');
  // window: desert night, saguaro, neon
  const neon = (Math.floor(t * 3) % 7) ? 1 : .35;
  s += g(rect(-220, -230, 440, 460, '#1a1a3a') + circ(120, -140, 40, '#f7f1d0') + path('M-220,120 Q0,60 220,120 L220,230 L-220,230Z', '#3a2a3a') + cactus(-110, 230, .45) + g(rect(-140, -60, 280, 90, '#1d1018', `rx="12" stroke="#ff5a8a" stroke-width="6" opacity="${neon}"`) + TXT(0, 12, 64, '#ff7ad0', 'MOTEL', `opacity="${neon}"`), 'translate(80,-10)') + rect(-220, -230, 440, 460, 'none', 'stroke="#d9c6a8" stroke-width="20"') + stroke('M0,-230 L0,230', '#d9c6a8', 12), 'translate(780,560)');
  // lamp
  if (o.lamp !== false) s += g(rect(-10, -200, 20, 200, '#3a2a20') + path('M-80,-200 L80,-200 L50,-300 L-50,-300Z', '#e8c96a', 'stroke="#a8823a" stroke-width="5"') + circ(0, -220, 200, '#ffd56b', 'opacity=".15"'), 'translate(200,1100)');
  s += rect(80, 1100, 240, 30, '#6a4a2a');
  s += rect(-200, 1250, W + 400, 800, '#6a5a7a');
  for (let i = 0; i < 20; i++) s += circ((i * 137) % W, 1300 + (i * 89) % 600, 14, '#5a4a6a');
  // bed
  if (o.bed !== false) s += rect(300, 1240, 760, 180, '#e9dcc0', `stroke="#8a7a5a" stroke-width="7"`) + rect(300, 1170, 760, 90, '#d9392f', `stroke="#8e1f1b" stroke-width="7" rx="20"`) + rect(920, 1100, 160, 300, '#6a4a2a', `stroke="#3a2416" stroke-width="7"`);
  if (o.red) s += rect(-200, -200, W + 400, H + 400, '#d63a2f', `opacity="${o.red}"`);
  return s;
};
function storefront(x, y, w, h, col, sign) {
  let b = rect(x, y - h, w, h, col, `stroke="${shade(col, -.3)}" stroke-width="6"`) + rect(x - 10, y - h - 20, w + 20, 30, shade(col, -.2));
  b += rect(x + 20, y - 200, w - 40, 160, '#9fc3e0', `stroke="${shade(col, -.4)}" stroke-width="5"`);
  b += path(`M${x + 10},${y - 220} L${x + w - 10},${y - 220} L${x + w + 10},${y - 170} L${x - 10},${y - 170}Z`, '#d9392f') + [0, 1, 2, 3, 4].map(i => path(`M${x + 10 + i * (w - 20) / 5},${y - 220} L${x + 10 + (i + .5) * (w - 20) / 5},${y - 220} L${x + (i + .5) * (w + 20) / 5 - 10},${y - 170} L${x - 10 + i * (w + 20) / 5},${y - 170}Z`, '#f4ead8')).join('');
  if (sign) b += rect(x + 20, y - h + 20, w - 40, 60, '#f6e7c4', `stroke="${shade(col, -.4)}" stroke-width="4"`) + TXT(x + w / 2, y - h + 66, 44, '#3a2416', sign);
  return b;
};
BG.festival = (t, o = {}) => { // downtown Fruita, festival day
  const px = o.px || 0;
  let s = sky([[0, '#5fb0e8'], [.6, '#a8d8f0'], [1, '#e8f4f0']]);
  s += sun(860, 260, 110, '#fff3b0') + cloud(260 + px * .15, 300, .8, '#fff');
  s += redRock(540 + px * .2, 900, 1.2, '#c9583a');
  s += storefront(-120 + px * .5, 1150, 360, 420, '#d9a27a', 'DINER') + storefront(260 + px * .5, 1150, 300, 360, '#8fb0c8', 'FEED') + storefront(580 + px * .5, 1150, 330, 440, '#c98a6a', 'HARDWARE') + storefront(930 + px * .5, 1150, 300, 380, '#e0c070', '');
  s += bunting(560, t) + bunting(700, t + 1, ['#f2c230', '#d9392f', '#f4ead8']);
  if (o.banner !== false) s += g(rect(-420, -70, 840, 140, '#f6e7c4', `stroke="#b8302b" stroke-width="8"`) + TXT(0, 28, 66, '#b8302b', 'MIKE THE HEADLESS CHICKEN FEST', 'textLength="780" lengthAdjust="spacingAndGlyphs"') + stroke('M-420,0 L-540,-60 M420,0 L540,-60', '#3a2416', 5), 'translate(540,420)');
  s += ground(1150, '#9aa0a8', '#b0b6be');
  s += rect(-200, 1150, W + 400, 40, '#d9ccb0');
  for (let i = 0; i < 8; i++) s += rect(-160 + i * 180, 1500, 100, 14, '#f4f1ea', 'opacity=".7"');
  return s;
};
function statue(x, y, s = 1, t = 0) {
  let m = rect(-220, -60, 440, 160, '#b8a88a', `stroke="#6e5e44" stroke-width="8"`) + rect(-250, 80, 500, 40, '#9a8a6e') + TXT(0, 40, 60, '#4a3a24', 'MIKE');
  m += g(Chicken({ chicken: true, headless: true, metal: true, t, shadow: false }), 'translate(0,-60) scale(1.35)');
  return g(m, `translate(${x},${y}) scale(${s})`);
}
BG.diagram = (t, o = {}) => { // x-ray / blueprint style
  let s = rect(-200, -200, W + 400, H + 400, '#1d3a6a');
  for (let x = -200; x < W + 200; x += 60) s += rect(x, -200, 2, H + 400, '#2f5a94', 'opacity=".6"');
  for (let y = -200; y < H + 200; y += 60) s += rect(-200, y, W + 400, 2, '#2f5a94', 'opacity=".6"');
  return s;
};

// ---- x-ray of the neck: what the axe missed
function xrayNeck(t, x, y, s, lt, sh) {
  const ink = '#cfe6ff';
  let d = '';
  // body + neck outline
  d += path('M-300,300 Q-320,60 -120,40 L-80,-260 Q0,-300 80,-260 L120,40 Q320,60 300,300Z', '#2f5a94', `stroke="${ink}" stroke-width="8" stroke-dasharray="22 12"`);
  // cut line
  d += stroke('M-160,-300 L160,-250', '#ff5a5a', 10, 'stroke-dasharray="26 14"');
  // the missing head (dashed ghost)
  d += circ(0, -420, 120, 'none', `stroke="${ink}" stroke-width="6" stroke-dasharray="16 14" opacity=".45"`);
  // spine + brain stem glow
  const glow = .6 + .4 * Math.sin(t * 6);
  d += stroke('M0,300 L0,-250', '#f4f1ea', 18) + ell(0, -250, 44, 34, '#ffd21f', `stroke="#fff" stroke-width="6"`) + ell(0, -250, 90, 70, '#ffd21f', `opacity="${.25 * glow}"`);
  // one ear
  d += ell(-90, -245, 24, 34, '#8fe0a0', `stroke="#fff" stroke-width="5"`);
  return g(d, `translate(${x},${y}) scale(${s})`);
}

// =====================================================================
// OVERLAY TWEAK: search bar with a long term (episode-only; inline font-size beats the class)
// =====================================================================
const _searchHC = OVERLAY.search;
OVERLAY.search = (o, t) => _searchHC(o, t).replace('class="search" style="', `class="search" style="font-size:${o.fs || 88}px;min-width:0;`);

// =====================================================================
// CAST
// =====================================================================
const MIKE = { chicken: true };
const MIKE_HL = { chicken: true, headless: true };
const FARMER = { outfit: 'overalls', hair: 'short', hat: 'farmhat', hairColor: '#5a3a22', robe: '#3f6fb5', sleeve: '#c2342b', pattern: 'none' };
const WIFE = { outfit: 'dress', hair: 'updo', hairColor: '#8a5a2b', robe: '#4a9a7a', pattern: 'dots', belt: '#f4f1ea', collar: '#f4f1ea' };
const MIL = { outfit: 'dress', hair: 'updo', hairColor: '#d8d4cc', robe: '#7e4fb0', pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c', glasses: true };
const DOC = { outfit: 'labcoat', hair: 'short', hairColor: '#3b2a1e', pattern: 'none', glasses: true };
const DOC2 = { outfit: 'labcoat', hair: 'bald', beard: 'full', hairColor: '#6a5040', pattern: 'none' };

window.STORY = {
  title: 'The Headless Chicken',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: MIKE_HL,
    farmer: FARMER,
    wife: WIFE,
    mil: MIL,
    doc: DOC,
    doc2: DOC2,
    manager: { outfit: 'suit', hair: 'short', hat: 'fedora', robe: '#6a4a3a', pattern: 'none' },
    henA: { chicken: true, hen: true },
    henB: { chicken: true, hen: true, body: '#8a5a3a' },
    henC: { chicken: true, hen: true, body: '#e0c090' },
    cat: { cat: true },
    racer: { outfit: 'tunic', hair: 'curly', robe: '#f2c230', belt: '#d9392f', pattern: 'none', hairColor: '#8a5a2b' },
    racer2: { outfit: 'tunic', hair: 'bob', robe: '#2f7ab8', belt: '#f4f1ea', pattern: 'none' },
  },
  captions: {
    skip: ['The Headless Chicken'],
    red: ['you have to live one', 'so cooked', "don't have a head", 'still alive', 'The neck', 'really high', 'Whack', 'head is gone', 'gurgle', 'You can stay', 'eyedropper', 'brain stem', 'never works', 'Wonder Chicken', 'four thousand dollars', "it's not yours", 'A cat ate yours', 'choking', 'last show', 'Mike is gone', 'metal statue', 'Without a head', { p: 'Mike the Headless Chicken', all: false }],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Headless Chicken-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE HEADLESS CHICKEN', halo: true, bg: '#6e1a1a', char: { ...MIKE_HL, emote: '?' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE ONE-WAY DOG', char: { outfit: 'suit', hair: 'bob', expr: 'worried', robe: '#a9b4bf' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Headless Chicken-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 560, y: 1150, s: 1.3, emote: '?', keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', emote: '!', flapping: true }] }],
      overlays: [{ type: 'title', lines: ['THE HEADLESS', 'CHICKEN'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're a chicken", bg: 'fruita', bgo: { coop: true }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 120, y: 1700, s: 1.25, walk: true, keys: [{ at: 'strutting', x: 760, dur: 2.2, ease: 'inOut' }] },
        { id: 'henA', x: 900, y: 1520, s: .8, flip: true, expr: 'neutral', keys: [{ at: 'around', expr: 'shocked' }] }],
      sfx: [{ at: 'strutting', name: 'pop', gain: -8 }],
    },
    { at: "And you don't have a head", bg: 'fruita', bgo: { coop: true },
      cam: { s0: 1.35, s1: 1.5, oy: 1250 },
      actors: [{ id: 'hero', x: 540, y: 1720, s: 1.5, keys: [{ at: 'head', emote: '?' }, { at: 'head', fx: 'hop', dur: .35, amp: 30 }] }],
      sfx: [{ at: 'head', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'Crowds pay to see you', bg: 'sideshow', bgo: { banners: false },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1250, s: 1.0, tophat: true, flapping: true }],
      front: (t) => PROPS.crowdBacks(t, { rows: 2, per: 5, y: 1640, s: .95 }) + moneyRain(t, 0, 0),
      sfx: [{ at: 'pay', name: 'ding', gain: -6 }],
    },
    { at: 'But nobody knows why', bg: 'uni_lab',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [
        { id: 'doc', x: 210, y: 1800, s: 1.3, expr: 'worried', pose: 'hold', keys: [{ at: 'alive', expr: 'shocked' }] },
        { id: 'doc2', x: 880, y: 1800, s: 1.3, expr: 'worried', pose: 'hips', flip: true, keys: [{ at: 'alive', expr: 'shocked' }] },
        { id: 'hero', x: 560, y: 1290, s: .85, emote: null, keys: [{ at: 'alive', emote: '!' }] }],
      sfx: [{ at: 'alive', name: 'uhoh', gain: -6 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Fruita', bg: 'fruita', bgo: { house: true }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', ...MIKE, headless: false, x: 540, y: 1720, s: 1.3, expr: 'happy' }],
      overlays: [{ type: 'location', title: 'COLORADO', sub: 'FRUITA, 1945', y: 170 }],
    },
    { at: "You're a young rooster", bg: 'fruita', bgo: { coop: true },
      cam: { s0: 1.1, s1: 1.16, oy: 1300 },
      actors: [
        { id: 'hero', ...MIKE, headless: false, x: 520, y: 1720, s: 1.35, expr: 'happy', peck: 0,
          keys: [{ at: 'Corn', peck: 1, dur: .2 }, { at: 'Corn+0.25', peck: 0, dur: .2 }, { at: 'Sunshine', crow: true, flapping: true }, { at: 'Life', crow: false, flapping: false, expr: 'happy' }, { at: 'good', fx: 'hop', dur: .4, amp: 60 }] },
        { id: 'henA', x: 150, y: 1600, s: .8, expr: 'happy' }],
      front: () => kernels(760, 1700, 1),
      sfx: [{ at: 'Corn', name: 'pop_hi', gain: -8 }, { at: 'good', name: 'sparkle', gain: -8 }],
    },
    { at: "Then the farmer's mother-in-law", bg: 'kitchen', bgo: { table: false },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'mil', x: 1300, y: 1780, s: 1.45, expr: 'smug', keys: [{ at: 'mother-in-law', x: 700, dur: .5, ease: 'out' }] },
        { id: 'farmer', x: 280, y: 1780, s: 1.45, expr: 'worried', keys: [{ at: 'dinner', expr: 'grimace' }] }],
      sfx: [{ at: 'mother-in-law', name: 'whoosh', gain: -6 }],
    },
    { at: 'And she loves one thing', bg: 'kitchen',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'mil', x: 540, y: 1400, s: 1.2, expr: 'happy', pose: 'hold', keys: [{ at: 'neck', expr: 'smug' }] }],
      overlays: [{ type: 'poster', at: 'The neck', lines: [['SHE LOVES', 'w'], ['THE NECK', 'r']], y: 120 }],
      front: (t, lt, sh) => t > sh.R('neck') ? g(Chicken({ chicken: true, expr: 'scared', t, shadow: false, sweat: true }), `translate(900,${1880 - 60 * Ease.back(clamp((t - sh.R('neck')) / .3))}) scale(.8)`) : '',
      sfx: [{ at: 'neck', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'So the farmer grabs his axe', bg: 'fruita', bgo: { barn: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      actors: [{ id: 'farmer', x: 540, y: 1780, s: 1.55, expr: 'grimace', pose: 'swing' }],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('axe')) / .3); return axe(790, 1150, 1.3, lerp(60, 0, Ease.out(k))); },
      sfx: [{ at: 'axe', name: 'slash', gain: -6 }],
    },
    { at: 'And he aims really high', bg: 'fruita', bgo: { barn: true },
      cam: { s0: 1.2, s1: 1.35, oy: 1300 },
      back: () => chopBlock(540, 1800, 1.3),
      actors: [{ id: 'hero', ...MIKE, headless: false, x: 520, y: 1800 - 234, s: 1.1, expr: 'worried', look: .8, lookY: -1, keys: [{ at: 'high', expr: 'scared', neckS: 1.25, dur: .2 }, { at: 'high', fx: 'shiver', dur: 1, amp: 4 }] }],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('high')) / .3); return axe(720, lerp(900, 760, Ease.out(k)), 1.2, -40 - 20 * Ease.out(k)); },
      sfx: [{ at: 'high', name: 'riser', gain: -8 }],
    },
    { at: 'Whack', bg: 'fruita', bgo: { barn: true }, trans: 'flash', music: null,
      cam: { s0: 1.25, s1: 1.3, oy: 1300 },
      back: () => chopBlock(540, 1800, 1.3),
      actors: [{ id: 'hero', x: 520, y: 1800 - 234, s: 1.1, flapping: true }],
      front: (t, lt, sh) => axe(700, 1600, 1.2, -80) + featherBurst(t, sh.t0, 580, 1300, 16),
      shakes: [{ at: 'Whack', amp: 30, dur: .4 }],
      sfx: [{ at: 'Whack', name: 'thud', gain: -2 }, { at: 'Whack+0.05', name: 'boom', gain: -6 }],
    },
    { at: 'Your head is gone', bg: 'fruita', bgo: { barn: true }, music: 'dark',
      cam: { s0: 1.15, s1: 1.2, oy: 1300 },
      back: () => chopBlock(540, 1860, 1.3),
      actors: [{ id: 'hero', x: 520, y: 1860 - 234, s: 1.1, rot: -80, keys: [{ at: 'get back up', rot: 0, dur: .4, ease: 'back' }, { at: 'get back up', fx: 'hop', dur: .4, amp: 60 }, { at: 'up', emote: '!' }] }],
      front: (t, lt, sh) => featherBurst(t, sh.t0 - .8, 580, 1300, 10, .6),
      sfx: [{ at: 'gone', name: 'sad', gain: -6 }, { at: 'get back up', name: 'pop', gain: -4 }],
    },
    { at: 'You try to peck', bg: 'fruita', bgo: { coop: true },
      cam: { s0: 1.1, s1: 1.15, oy: 1300 },
      actors: [
        { id: 'hero', x: 480, y: 1720, s: 1.35, peck: 0, keys: [{ at: 'peck', peck: 1, dur: .18 }, { at: 'peck+0.25', peck: 0, dur: .18 }, { at: 'peck+0.5', peck: 1, dur: .18 }, { at: 'peck+0.75', peck: 0, dur: .18 }, { at: 'crow', neckS: 1.2, flapping: true, dur: .2 }] },
        { id: 'henA', x: 880, y: 1620, s: .85, flip: true, expr: 'shocked' }],
      front: () => kernels(760, 1720, 1),
      sfx: [{ at: 'peck', name: 'tick' }, { at: 'peck+0.5', name: 'tick' }, { at: 'crow', name: 'whoosh_fast', gain: -6 }],
    },
    { at: 'It comes out as a gurgle', bg: 'fruita', bgo: { coop: true },
      cam: { s0: 1.3, s1: 1.42, oy: 1200 },
      actors: [
        { id: 'hero', x: 540, y: 1720, s: 1.35, neckS: 1.2, flap: .6 },
        { id: 'henB', x: 150, y: 1600, s: .8, expr: 'grimace' },
        { id: 'henC', x: 930, y: 1600, s: .8, flip: true, expr: 'shocked' }],
      front: (t, lt, sh) => { if (t < sh.R('gurgle')) return ''; let s = ''; for (let i = 0; i < 6; i++) { const q = ((t - sh.R('gurgle')) * 1.3 + i / 6) % 1; s += circ(560 + 89 + Math.sin(i * 2 + t * 5) * 40 * q, 1720 - 1.35 * 420 - q * 260, 12 + q * 18, '#e9f6ff', `stroke="${CK_INK}" stroke-width="4" opacity="${1 - q}"`); } return s; },
      sfx: [{ at: 'gurgle', name: 'squish', gain: -3 }],
    },
    { at: 'Next morning', bg: 'fruita', bgo: { dawn: true, coop: true }, trans: 'fade', music: 'mischief',
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [
        { id: 'hero', x: 680, y: 1740, s: 1.3, tuck: true, emote: 'zzz' },
        { id: 'farmer', x: 220, y: 1780, s: 1.4, expr: 'neutral', keys: [{ at: 'asleep', expr: 'shocked' }, { at: 'asleep', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'asleep', name: 'uhoh', gain: -6 }],
    },
    { at: 'Neck tucked', bg: 'fruita', bgo: { dawn: true, coop: true },
      cam: { s0: 1.55, s1: 1.65, oy: 1500, ox: 680 },
      actors: [{ id: 'hero', x: 680, y: 1740, s: 1.3, tuck: true, emote: 'zzz' }],
    },
    { at: 'So he says, fine', bg: 'fruita', bgo: { dawn: true, house: true },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'farmer', x: 300, y: 1760, s: 1.45, expr: 'neutral', pose: 'hips' },
        { id: 'hero', x: 760, y: 1760, s: 1.1, flip: true, keys: [{ at: 'stay', fx: 'hop', dur: .4, amp: 60 }, { at: 'stay', emote: 'hearts', flapping: true }] }],
      overlays: [{ type: 'bubble', at: 'fine', text: 'FINE.', x: 330, y: 820 }],
      sfx: [{ at: 'stay', name: 'sparkle', gain: -6 }],
    },
    { at: 'He feeds you milk', bg: 'kitchen', bgo: { table: true },
      cam: { s0: 1.25, s1: 1.35, oy: 1150 },
      actors: [{ id: 'hero', x: 560, y: 1340, s: 1.2 }],
      front: (t, lt, sh) => { const bob = Math.sin(t * 5) * 14; let s = dropper(560 + 89 * 1.2 / 1.35 * 1.35 - 8, 1340 - 1.2 * 400 - 60 + bob, 1.4, 0); const q = (t * 2) % 1; if (t > sh.R('Straight')) s += ell(560 + 80, 1340 - 1.2 * 400 - 20 + q * 60, 8, 12, '#fbf6ea', `stroke="${CK_INK}" stroke-width="3" opacity="${1 - q}"`); return s; },
      sfx: [{ at: 'eyedropper', name: 'pop_hi', gain: -8 }, { at: 'Straight', name: 'squish', gain: -8 }],
    },
    { at: 'Turns out', bg: 'diagram', trans: 'whip', music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt, sh) => xrayNeck(t, 540, 1150, 1.5, lt, sh) + (t > sh.R('ear') ? TXT(300, 1000, 70, '#8fe0a0', 'EAR', 'stroke="#1d3a6a" stroke-width="8" paint-order="stroke"') : '') + (t > sh.R('brain stem') ? TXT(760, 830, 70, '#ffd21f', 'BRAIN STEM', 'stroke="#1d3a6a" stroke-width="8" paint-order="stroke"') : ''),
      sfx: [{ at: 'brain stem', name: 'ding', gain: -6 }, { at: 'ear', name: 'pop', gain: -6 }],
    },
    { at: 'Scientists in Utah', bg: 'uni_lab', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'doc', x: 200, y: 1820, s: 1.35, expr: 'neutral', pose: 'hold', look: 1 },
        { id: 'doc2', x: 890, y: 1820, s: 1.35, expr: 'shocked', flip: true, look: -1 },
        { id: 'hero', x: 560, y: 1290, s: .85 }],
      front: (t) => clipboard(285, 1550, 1.1, -8) + microscope(900, 1290, .9),
      sfx: [{ at: 'study', name: 'typing', gain: -10 }],
    },
    { at: 'They try it on other chickens', bg: 'uni_lab', bgo: { table: false, board: 'TRY #12' },
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [
        { id: 'henA', x: 200, y: 1700, s: .9, expr: 'scared', sweat: true, keys: [{ at: 'chickens', fx: 'shiver', dur: 2, amp: 3 }] },
        { id: 'henB', x: 540, y: 1700, s: .9, expr: 'scared', keys: [{ at: 'chickens', fx: 'shiver', dur: 2, amp: 3 }] },
        { id: 'henC', x: 880, y: 1700, s: .9, expr: 'scared', sweat: true, keys: [{ at: 'chickens', fx: 'shiver', dur: 2, amp: 3 }] }],
      front: (t, lt, sh) => xStamp(540, 1050, 1.4, clamp((t - sh.R('never works')) / .25)),
      sfx: [{ at: 'never works', name: 'boom', gain: -5 }],
    },

    // ---------------- TOUR ----------------
    { at: 'So you go on tour', bg: 'sideshow', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1250, s: 1.05, tophat: true, bowtie: true, keys: [{ at: 'Wonder', flapping: true }, { at: 'Wonder', fx: 'hop', dur: .4, amp: 50 }] }],
      particles: [{ kind: 'sparkles', n: 14 }],
      sfx: [{ at: 'Wonder', name: 'fanfare', gain: -6 }],
    },
    { at: 'Twenty-five cents a look', bg: 'tentline', bgo: { tentX: 540, bannerX: -400 },
      cam: { s0: 1.05, s1: 1.1, oy: 1200, x1: -20 },
      actors: [{ id: 'manager', x: 380, y: 1780, s: 1.4, expr: 'happy', pose: 'point', talk: true }],
      sfx: [{ at: 'cents', name: 'ding', gain: -6 }],
    },
    { at: 'People line up', bg: 'tentline', bgo: { booth: false },
      cam: { s0: 1.0, s1: 1.08, x0: 0, x1: -60 },
      front: (t) => PROPS.crowdBacks(t, { rows: 3, per: 6, y: 1400, s: .8, hats: false, seed: 9 }),
      sfx: [{ at: 'America', name: 'pop', gain: -6 }],
    },
    { at: "You're in Life magazine", bg: 'sunvoid', bgo: { top: '#c9302c', bot: '#6e1119', sunCol: '#f2c230' },
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt) => lifeMag(540, 1000, 1.05 * Ease.back(clamp(lt / .35)), -4, t),
      sfx: [{ at: 'Life', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'You make four thousand dollars', bg: 'sideshow', bgo: { banners: true },
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1250, s: 1.0, tophat: true, bowtie: true, emote: 'hearts' }],
      front: (t, lt, sh) => moneyRain(t, sh.R('four'), 18),
      overlays: [{ type: 'label', at: 'four thousand', text: '$4,000 / MONTH', size: 110, y: 420 }],
      sfx: [{ at: 'dollars', name: 'ding', gain: -4 }],
    },
    { at: 'Your head rides along', bg: 'sideshow', bgo: { sign: 'THE WONDER CHICKEN', banners: false },
      cam: { s0: 1.1, s1: 1.18, oy: 1150 },
      actors: [{ id: 'hero', x: 740, y: 1250, s: .9, tophat: true, flip: true }],
      front: (t) => jar(330, 1300, 1.05, t),
      sfx: [{ at: 'jar', name: 'little_bell', gain: -6 }],
    },
    { at: "Except it's not yours", bg: 'sideshow', bgo: { banners: false },
      cam: { s0: 1.5, s1: 1.6, oy: 1100, ox: 330 },
      front: (t, lt, sh) => jar(330, 1300, 1.05, t, { expr: t > sh.R('yours') ? 'dead' : 'sleep', label: t > sh.R('yours') ? 'NOT MIKE' : '' }),
      sfx: [{ at: 'yours', name: 'reveal_hit', gain: -5 }],
    },
    { at: 'A cat ate yours', bg: 'fruita', bgo: { house: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1300 },
      actors: [{ id: 'cat', x: 540, y: 1760, s: 1.35, expr: 'happy', lick: true, feather: true, keys: [{ at: 'yours', expr: 'smug' }] }],
      sfx: [{ at: 'cat', name: 'pop_hi', gain: -6 }, { at: 'ate', name: 'squish', gain: -6 }],
    },
    { at: 'Eighteen months later', bg: 'sideshow', bgo: { banners: true },
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1250, s: 1.0, tophat: true, bowtie: true, walk: true, keys: [{ at: 'going', fx: 'hop', dur: .4, amp: 40 }] }],
      overlays: [{ type: 'label', at: 'Eighteen', text: '18 MONTHS', size: 130, y: 420 }],
    },

    // ---------------- THE END ----------------
    { at: 'Then one night', bg: 'motel', bgo: { red: 0 }, music: 'dark', trans: 'fade',
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      actors: [{ id: 'hero', x: 560, y: 1260, s: .9, keys: [{ at: 'choking', fx: 'shiver', dur: 1.2, amp: 8 }, { at: 'choking', emote: 'sweat', flapping: true }] }],
      overlays: [{ type: 'location', at: 'Phoenix', title: 'PHOENIX', sub: 'MARCH 1947', y: 170 }],
      sfx: [{ at: 'choking', name: 'uhoh', gain: -4 }],
    },
    { at: 'The farmer grabs for the syringe', bg: 'motel', bgo: { bed: false },
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [{ id: 'farmer', x: 540, y: 1780, s: 1.55, expr: 'scared', pose: 'armsUp', sweat: true, keys: [{ at: 'syringe', fx: 'shake', dur: .5, amp: 10 }, { at: 'throat', look: -1 }] }],
      front: (t, lt, sh) => { let s = g(path('M-200,0 L200,0 L170,-160 L-170,-160Z', '#6a3a22', `stroke="${CK_INK}" stroke-width="7"`) + rect(-200, -30, 400, 30, '#4a2a14'), 'translate(540,1860)'); return s; },
      sfx: [{ at: 'syringe', name: 'whoosh_fast', gain: -6 }],
    },
    { at: 'But he left it at the last show', bg: 'sideshow', bgo: { empty: true, banners: false, sign: 'CLOSED' }, music: null, capY: 1640,
      cam: { s0: 1.2, s1: 1.35, oy: 1250 },
      front: (t) => syringe(560, 1215, 1.2, -6),
      sfx: [{ at: 'last show', name: 'sad', gain: -4 }],
    },
    { at: 'And just like that', bg: 'motel', bgo: { lamp: false }, music: 'dark', capY: 1640,
      cam: { s0: 1.0, s1: 1.1, oy: 1100 },
      front: (t, lt) => { const q = clamp(lt / 2.2); return g(ell(0, 0, 60, 14, '#1d1d22') + rect(-38, -86, 76, 86, '#1d1d22') + rect(-38, -26, 76, 16, '#c9302c') + ell(0, -86, 38, 9, '#2e2e36'), 'translate(640,1190)') + feather(660 + Math.sin(lt * 3) * 60, lerp(700, 1130, q), 1.1, '#fbf6ea', Math.sin(lt * 3) * 30) + ell(560, lerp(1040, 500, q), 70, 18, 'none', `stroke="#ffd21f" stroke-width="12" opacity="${1 - q * .6}"`); },
      sfx: [{ at: 'gone', name: 'little_bell', gain: -6 }],
    },

    // ---------------- TODAY ----------------
    { at: 'Every year', bg: 'festival', music: 'mischief', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'racer', x: -100, y: 1720, s: 1.2, expr: 'happy', pose: 'armsUp', keys: [{ at: 'races', x: 420, dur: 1.2 }] },
        { id: 'racer2', x: -300, y: 1760, s: 1.2, expr: 'happy', pose: 'armsUp', keys: [{ at: 'races', x: 180, dur: 1.2 }] },
        { id: 'henA', x: 800, y: 1700, s: .9, flip: true, walk: true }],
      front: (t, lt, sh) => { if (t < sh.R('Egg')) return ''; const q = clamp((t - sh.R('Egg')) / 1); return egg(lerp(420, 900, q), 1300 - Math.sin(q * Math.PI) * 500, 1, q * 720); },
      sfx: [{ at: 'party', name: 'fanfare', gain: -8 }, { at: 'races', name: 'whoosh', gain: -6 }, { at: 'Egg', name: 'pop_hi', gain: -6 }],
    },
    { at: 'And a giant metal statue', bg: 'festival', bgo: { banner: false },
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      back: (t, lt, sh) => statue(540, 1600, 1.0 * Ease.back(clamp((t - sh.R('statue')) / .4)) + .0001, t),
      sfx: [{ at: 'statue', name: 'reveal_hit', gain: -5 }],
    },
    { at: "You're still standing there today", bg: 'festival', bgo: { banner: false },
      cam: { s0: 1.25, s1: 1.33, oy: 1100 },
      back: (t) => statue(540, 1600, 1.0, t),
      front: () => backHead(230, 1930, 1.2, '#3f6fb5', '#e0b863') + backHead(860, 1950, 1.2, '#c2342b', null),
      sfx: [{ at: 'Without', name: 'pop', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'fruita', bgo: { dusk: true, fence: false, barn: false }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 240, y: 1500, s: .9, walk: true, keys: [{ at: 'true', x: 520, dur: 2 }] }],
    },
    { at: 'Just look up', bg: 'fruita', bgo: { dusk: true, coop: true },
      cam: { s0: 1.1, s1: 1.2, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.35, keys: [{ at: 'Chicken$+0.3', emote: '?' }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'MIKE THE HEADLESS CHICKEN', fs: 66, typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Chicken$+0.3', name: 'little_bell', gain: -6 }],
    },
  ],
};
