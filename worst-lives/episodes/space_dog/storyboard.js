// THE ONE-WAY DOG — storyboard (Laika, Sputnik 2, 1957).
// Episode-only art lives here (WORKFLOW Step 3b): the dog character, ushanka, lab coat,
// Moscow / lab / flat / launch pad / capsule / space backgrounds, and props.

// =====================================================================
// DOG CHARACTER (same flat, thick-outline peg-doll look; head sits where a human head does,
// so the engine's face tracking keeps captions off her face)
// =====================================================================
const DOG_INK = '#3a2416';
function dogPal(o) {
  if (o.bronze) return { fur: '#c08944', furD: '#7d5222', patch: '#9a6630', patchD: '#6e4518', inner: '#8a5a28', ink: '#4a2e12', bronze: true };
  const patch = o.patch || '#c98443';
  return { fur: o.fur || '#f6f0e4', furD: '#d4c8b4', patch, patchD: shade(patch, -.3), inner: '#f2a3a0', ink: DOG_INK };
}

function dogEar(side, o, P) {
  const e = o.expr || 'neutral', t = o.t || 0;
  const droop = o.earsDown ?? (['sad', 'worried', 'scared', 'sick', 'sleep', 'grimace'].includes(e) ? 1 : 0);
  let rot = 14 + droop * 58;
  if (o.floatEars) rot = 4 + Math.sin(t * 1.7 + side) * 10;
  if (o.perk) rot += Math.sin(t * 14) * 4;
  const shape = path('M-40,6 Q-34,-118 6,-156 Q44,-104 42,6Z', P.patch, `stroke="${P.ink}" stroke-width="7" stroke-linejoin="round"`)
    + path('M-20,-6 Q-16,-88 6,-118 Q26,-80 24,-6Z', P.inner, P.bronze ? '' : 'opacity=".85"');
  return g(shape, `translate(${side * 60},-52) rotate(${side * rot}) scale(${side < 0 ? -.8 : .8},.8)`);
}

function dogHead(o, P) {
  const r = 100, e = o.expr || 'neutral', t = o.t || 0;
  let s = dogEar(-1, o, P) + dogEar(1, o, P);
  s += `<defs><clipPath id="dogHC"><circle cx="0" cy="0" r="97"/></clipPath></defs>`;
  s += circ(0, 0, r, P.fur, `stroke="${P.ink}" stroke-width="6"`);
  // tan patches over ears/eyes, white blaze down the middle (Laika's markings)
  s += g(ell(-64, -34, 58, 70, P.patch) + ell(66, -30, 54, 66, P.patch) + ell(0, -120, 40, 40, P.patch), '', 'clip-path="url(#dogHC)"');
  s += circ(0, 0, r, 'none', `stroke="${P.ink}" stroke-width="6"`);
  s += path(`M${-r * .55},${-r * .7} Q${-r * .2},${-r * .92} ${r * .15},${-r * .85}`, 'none', `stroke="#fff" stroke-width="8" opacity=".2" stroke-linecap="round"`);
  if (!P.bronze && e !== 'sleep') s += ell(-68, 30, 17, 11, '#f08a8a', 'opacity=".5"') + ell(68, 30, 17, 11, '#f08a8a', 'opacity=".5"');
  // eyes + brows (shared with the human cast)
  s += eyes({ ...o, skin: P.patch, browColor: P.ink }, r);
  // muzzle
  s += ell(0, 44, 56, 40, P.fur, `stroke="${P.furD}" stroke-width="4"`);
  // mouth
  const my = 50;
  if (o.pant || e === 'happy') {
    s += path(`M-28,${my} Q0,${my + 44} 28,${my}Z`, '#5a1f14', `stroke="${P.ink}" stroke-width="4.5"`);
    const tl = o.pant ? 34 + Math.sin(t * 12) * 5 : 18;
    s += path(`M-14,${my + 12} L-14,${my + tl} Q0,${my + tl + 16} 14,${my + tl} L14,${my + 12}Z`, '#e8706a', `stroke="${P.ink}" stroke-width="4"`) + stroke(`M0,${my + 14} L0,${my + tl}`, '#c0504a', 3);
  } else if (e === 'shocked' || e === 'scared') {
    s += stroke(`M0,28 L0,${my - 6}`, P.ink, 4.5) + ell(0, my + 10, 12, 15, '#5a1f14', `stroke="${P.ink}" stroke-width="4.5"`);
  } else if (e === 'sad' || e === 'worried' || e === 'sick' || e === 'grimace') {
    s += stroke(`M0,28 L0,${my - 4}`, P.ink, 4.5) + stroke(`M-22,${my + 12} Q0,${my - 4} 22,${my + 12}`, P.ink, 5);
  } else {
    s += stroke(`M0,28 L0,${my}`, P.ink, 4.5) + stroke(`M-24,${my - 2} Q-12,${my + 12} 0,${my} Q12,${my + 12} 24,${my - 2}`, P.ink, 5);
  }
  // nose
  s += path('M-20,14 Q0,4 20,14 Q16,32 0,34 Q-16,32 -20,14Z', P.bronze ? '#5a3a18' : '#2a1a10') + ell(-6, 16, 6, 3.5, '#fff', 'opacity=".55"');
  if (o.sweat) s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${r * .95},${-r * .3}) scale(1.4)"`) + path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${-r * .98},${-r * .1}) scale(1.1)"`);
  if (o.tear) s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(-40,${18 + (t * 40) % 30}) scale(1.2)"`);
  return s;
}

function dogBody(o, P) {
  const t = o.t || 0;
  const strokeA = `stroke="${P.ink}" stroke-width="6" stroke-linejoin="round"`;
  let s = '';
  // tail (behind)
  const wag = o.wag ? Math.sin(t * 16) * 24 : Math.sin(t * 2) * 5 - (o.tailDown ? 40 : 0);
  s += g(stroke('M0,0 Q58,-18 66,-100', P.ink, 36) + stroke('M0,0 Q58,-18 66,-100', P.fur, 24), `translate(66,-40) rotate(${wag})`);
  const suit = o.suit, sc = o.suitCol || '#a9b4bf', scD = shade(sc, -.3);
  // haunches
  s += ell(-90, -64, 62, 60, suit ? sc : P.fur, strokeA) + ell(90, -64, 62, 60, suit ? sc : P.fur, strokeA);
  // chest
  s += path('M-80,-24 Q-96,-210 -54,-296 L54,-296 Q96,-210 80,-24 Z', suit ? sc : P.fur, strokeA);
  if (!suit) s += path('M-34,-280 Q0,-230 34,-280 Q24,-200 0,-190 Q-24,-200 -34,-280Z', '#fff', P.bronze ? 'opacity=".15"' : 'opacity=".55"');
  // front legs (soft inner lines so the body doesn't read as bars)
  for (const lx of [-56, 16]) s += rect(lx, -190, 40, 182, suit ? sc : P.fur, `rx="18"`);
  s += stroke('M-16,-180 L-16,-24 M16,-180 L16,-24', suit ? scD : P.furD, 5);
  // paws
  for (const px of [-38, 38]) s += ell(px, -12, 36, 19, P.fur, strokeA) + stroke(`M${px - 10},-22 L${px - 10},-6 M${px + 10},-22 L${px + 10},-6`, P.ink, 4);
  if (suit) {
    s += rect(-82, -170, 164, 26, '#e8742a', `rx="8" stroke="${scD}" stroke-width="4"`);
    s += stroke('M-50,-290 L46,-180 M50,-290 L-46,-180', scD, 8, 'opacity=".55"');
    s += path('M0,-262 L7,-244 L27,-244 L11,-232 L17,-212 L0,-224 L-17,-212 L-11,-232 L-27,-244 L-7,-244Z', '#d63a2f', 'stroke="#8e1f1b" stroke-width="3"');
    s += rect(-58, -50, 40, 14, scD, 'rx="6" opacity=".6"') + rect(18, -50, 40, 14, scD, 'rx="6" opacity=".6"');
    // sensor wire
    if (o.wires) s += stroke('M60,-240 Q160,-300 200,-200', '#2b2d42', 6) + circ(60, -240, 9, '#c9302c');
  }
  if (o.collar && !suit) s += path('M-58,-284 Q0,-250 58,-284 L56,-262 Q0,-228 -56,-262Z', '#c9302c', `stroke="${P.ink}" stroke-width="4"`) + circ(0, -246, 13, '#f2c230', 'stroke="#b88a12" stroke-width="3"');
  return s;
}

function Dog(o) {
  const P = dogPal(o);
  let s = '';
  if (o.shadow !== false) s += ell(0, 0, 150, 18, '#000', 'opacity=".18"');
  s += dogBody(o, P);
  const headTf = `translate(${o.headX || 0},${-390 + (o.headDY || 0)}) rotate(${o.headRot || 0}) scale(1.12)`;
  s += g(dogHead(o, P), headTf);
  return s;
}
const _CharSD = Char;
Char = o => o.dog ? Dog(o) : _CharSD(o);

// ---- human extras: ushanka hat, lab coat
const _hatSD = hat;
hat = (o, r) => {
  if (o.hat !== 'ushanka') return _hatSD(o, r);
  const c = o.hatCol || '#5b4030', fur = o.furCol || '#8a6a4e';
  return ell(-r * .9, -r * .12, r * .2, r * .32, fur, `stroke="${shade(fur, -.3)}" stroke-width="4"`) + ell(r * .9, -r * .12, r * .2, r * .32, fur, `stroke="${shade(fur, -.3)}" stroke-width="4"`)
    + path(`M${-r * .9},${-r * .35} Q${-r * .95},${-r * 1.25} 0,${-r * 1.28} Q${r * .95},${-r * 1.25} ${r * .9},${-r * .35}Z`, c, `stroke="${shade(c, -.3)}" stroke-width="5"`)
    + rect(-r * 1.04, -r * .62, r * 2.08, r * .36, fur, `rx="${r * .16}" stroke="${shade(fur, -.3)}" stroke-width="5"`)
    + path('M0,-14 L4,-4 L14,-4 L6,3 L9,13 L0,7 L-9,13 L-6,3 L-14,-4 L-4,-4Z', '#d63a2f', `transform="translate(0,${-r * .44}) scale(1.1)"`);
};
const _bodySD = body;
body = o => {
  if (o.outfit !== 'labcoat') return _bodySD(o);
  let s = _bodySD({ ...o, outfit: 'suit', robe: o.robe || '#f2f1ea', collar: o.collar || '#7fa2c8' });
  s += rect(-60, -150, 34, 30, '#e2e0d6', 'rx="4"') + stroke('M-56,-150 L-30,-150', '#4a7cc0', 4) + circ(36, -170, 6, '#c9c5b8') + circ(36, -120, 6, '#c9c5b8') + circ(36, -70, 6, '#c9c5b8');
  return s;
};

// =====================================================================
// BACKGROUNDS
// =====================================================================
function onion(x, y, s, col, stripe, tower = '#d9c6a8') {
  let d = rect(-46, -150, 92, 150, tower, 'stroke="#8a6a4e" stroke-width="4"') + rect(-30, -120, 18, 40, '#6a4a3a', 'rx="9"') + rect(12, -120, 18, 40, '#6a4a3a', 'rx="9"');
  d += path('M-62,-150 Q-84,-210 0,-290 Q84,-210 62,-150Z', col, `stroke="${shade(col, -.35)}" stroke-width="5"`);
  if (stripe) for (const k of [-1, 0, 1]) d += stroke(`M${k * 30},-150 Q${k * 46},-220 0,-288`, stripe, 9, 'opacity=".9"');
  d += stroke('M0,-290 L0,-340 M-14,-322 L14,-322', '#d9a441', 6);
  return g(d, `translate(${x},${y}) scale(${s})`);
}
function cathedral(x, y, s = 1) {
  let c = rect(-260, -260, 520, 260, '#c0473a', 'stroke="#7e2a22" stroke-width="6"');
  for (let i = 0; i < 6; i++) c += rect(-230 + i * 80, -200, 40, 70, '#f4e3c8', 'rx="20"');
  c += onion(-190, -250, .8, '#3f8a5f', '#f2c230') + onion(190, -250, .8, '#3f6fb5', '#f4f1ea') + onion(-95, -330, .95, '#e8a13a', '#c9302c') + onion(95, -330, .95, '#c9302c', '#2e8b57');
  c += rect(-40, -560, 80, 300, '#d9c6a8', 'stroke="#8a6a4e" stroke-width="5"') + path('M-50,-560 L0,-760 L50,-560Z', '#3f8a5f', 'stroke="#2a5e3e" stroke-width="5"') + onion(0, -740, .5, '#f2c230', null, '#f2c230');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function block(x, y, w, h, col, night) {
  let b = rect(x, y - h, w, h, col, `stroke="${shade(col, -.3)}" stroke-width="5"`) + rect(x - 10, y - h - 24, w + 20, 28, shade(col, -.2));
  for (let r = 0; r < Math.floor((h - 60) / 90); r++) for (let c = 0; c < Math.floor((w - 30) / 70); c++) {
    const lit = night ? ((r * 7 + c * 3 + x) % 5 < 2) : false;
    b += rect(x + 24 + c * 70, y - h + 30 + r * 90, 38, 54, lit ? '#ffd56b' : night ? '#2a3350' : '#7fa2c8', `stroke="${shade(col, -.4)}" stroke-width="3"`);
  }
  return b;
}
function streetLamp(x, y, s = 1, on = false) {
  return g(rect(-8, -420, 16, 420, '#2b2d42') + path('M-34,-420 L34,-420 L20,-470 L-20,-470Z', '#2b2d42') + ell(0, -430, 22, 14, on ? '#ffe9a8' : '#d9d3c6') + (on ? circ(0, -430, 90, '#ffd56b', 'opacity=".18"') : ''), `translate(${x},${y}) scale(${s})`);
}
BG.moscow = (t, o = {}) => {
  const px = o.px || 0, night = o.night;
  let s = night ? sky([[0, '#0e1430'], [.6, '#24305e'], [1, '#3a4472']]) : sky([[0, '#8fa3c8'], [.55, '#e9c7b6'], [1, '#f6e2cf']]);
  if (night) { const R = rng(4); for (let i = 0; i < 70; i++) s += circ(R() * W, R() * 1000, 1.5 + R() * 2.5, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); s += moon(860, 300, 80); }
  else s += sun(800 + px * .1, 470, 170, '#f2a37a') + cloud(260 + px * .15, 360, .9, '#fbeee6') + cloud(860 + px * .15, 250, .7, '#fbeee6');
  s += g(cathedral(540 + px * .2, 1060, 1.05), '', night ? 'opacity=".75"' : '');
  if (night) s += rect(-200, 200, W + 400, 900, '#0e1430', 'opacity=".25"');
  s += block(-120 + px * .5, 1150, 330, 620, night ? '#5a4a5a' : '#d9a27a', night) + block(870 + px * .5, 1150, 330, 560, night ? '#4a4a62' : '#c98a6a', night);
  s += ground(1130, night ? '#c4cfe6' : '#eef1f8', night ? '#d9e1f2' : '#ffffff');
  s += ell(80, 1180, 200, 40, night ? '#d9e1f2' : '#ffffff') + ell(1000, 1170, 200, 36, night ? '#d9e1f2' : '#ffffff');
  if (o.lamps !== false) s += streetLamp(150 + px * .6, 1210, 1, night) + streetLamp(930 + px * .6, 1210, 1, night);
  s += particles(t, 'snow', o.snow ?? 45, 4);
  return s;
};

function flask(x, y, col, s = 1) { return g(path('M-10,-60 L10,-60 L10,-30 L30,10 Q30,22 18,22 L-18,22 Q-30,22 -30,10 L-10,-30Z', '#e9f3f7', 'stroke="#7a8a96" stroke-width="4"') + path('M-24,0 L24,0 L30,10 Q30,22 18,22 L-18,22 Q-30,22 -30,10Z', col), `translate(${x},${y}) scale(${s})`); }
BG.lab = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#efe3c4');
  s += rect(-200, -200, W + 400, 260, '#e2d2ae');
  // window with domes
  s += g(rect(-140, -170, 280, 340, '#9fb8d6') + cathedral(0, 170, .32) + rect(-140, 110, 280, 60, '#eef1f8') + rect(-140, -170, 280, 340, 'none', 'stroke="#8a6a4e" stroke-width="18"') + stroke('M0,-170 L0,170 M-140,0 L140,0', '#8a6a4e', 10), `translate(${o.winX ?? 800},560)`);
  // shelf with flasks
  s += rect(70, 540, 420, 20, '#8a5a34') + flask(130, 520, '#6ac04f') + flask(220, 520, '#e8742a') + flask(310, 520, '#3f8ad9') + flask(400, 520, '#d63a2f');
  // tiles
  s += rect(-200, 900, W + 400, 420, '#8cc7b5');
  for (let x = -200; x < W + 200; x += 60) s += rect(x, 900, 3, 420, '#6aa892');
  for (let y = 900; y < 1320; y += 60) s += rect(-200, y, W + 400, 3, '#6aa892');
  s += rect(-200, 892, W + 400, 14, '#5e9a86');
  // floor
  s += rect(-200, 1310, W + 400, 700, '#a8714a') + stroke('M-200,1312 L1280,1312', '#6e4428', 10);
  for (let i = 0; i < 7; i++) s += stroke(`M${-100 + i * 220},1312 L${-500 + i * 330},1920`, '#8a5a38', 5, 'opacity=".6"');
  // lamp
  s += stroke('M540,-200 L540,120', '#3a3a3a', 6) + path('M450,180 L630,180 L590,110 L490,110Z', '#3f8a5f', 'stroke="#2a5e3e" stroke-width="5"') + ell(540, 186, 60, 12, '#fff6c8');
  if (o.glow !== false) s += path('M470,186 L610,186 L900,1400 L180,1400Z', '#fff6c8', 'opacity=".12"');
  if (o.red) s += rect(-200, -200, W + 400, H + 400, '#d63a2f', `opacity="${o.red}"`);
  return s;
};

function wallCarpet(x, y, w, h) {
  let s = rect(-w / 2, -h / 2, w, h, '#9c2b2b', 'stroke="#5e1717" stroke-width="8"') + rect(-w / 2 + 24, -h / 2 + 24, w - 48, h - 48, 'none', 'stroke="#e0a92e" stroke-width="8"');
  for (let i = -2; i <= 2; i++) s += path(`M${i * 100},-70 L${i * 100 + 46},0 L${i * 100},70 L${i * 100 - 46},0Z`, i % 2 ? '#2e5e8c' : '#e0a92e', 'stroke="#5e1717" stroke-width="4"') + circ(i * 100, 0, 12, '#f3ead8');
  s += stroke(`M${-w / 2 + 50},${-h / 2 + 60} L${w / 2 - 50},${-h / 2 + 60} M${-w / 2 + 50},${h / 2 - 60} L${w / 2 - 50},${h / 2 - 60}`, '#f3ead8', 6, 'stroke-dasharray="18 14"');
  return g(s, `translate(${x},${y})`);
}
BG.flat = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#d98a5a');
  for (let x = -200; x < W + 200; x += 70) s += rect(x, -200, 22, 1500, '#e49a68', 'opacity=".55"');
  s += wallCarpet(560, 720, 640, 440);
  // window: night snow
  s += g(rect(-110, -160, 220, 320, '#24305e') + circ(50, -90, 26, '#f7f1d0') + rect(-110, 100, 220, 60, '#d9e1f2') + rect(-110, -160, 220, 320, 'none', 'stroke="#f3ead8" stroke-width="16"') + stroke('M0,-160 L0,160 M-110,-10 L110,-10', '#f3ead8', 9), `translate(110,640)`);
  // lamp glow
  s += circ(940, 1000, 260, '#ffd56b', 'opacity=".14"') + stroke('M940,1320 L940,1000', '#3a2a20', 8) + path('M880,1000 L1000,1000 L970,930 L910,930Z', '#e8a13a', 'stroke="#a8702a" stroke-width="5"');
  s += rect(-200, 1300, W + 400, 700, '#7a4a2a') + stroke('M-200,1302 L1280,1302', '#4a2a14', 10);
  for (let i = 0; i < 9; i++) s += stroke(`M-200,${1360 + i * 70} L1280,${1360 + i * 70}`, '#6a3e22', 4, 'opacity=".6"');
  s += ell(540, 1640, 460, 150, '#3f6fb5', 'opacity=".9"') + ell(540, 1640, 400, 120, 'none', 'stroke="#e0a92e" stroke-width="8"');
  return s;
};

function rocketR7(x, y, s = 1, o = {}) {
  const body = '#dfe3dc', shd = '#a9b0a6', ink = '#4a5048';
  let r = '';
  const flame = o.flame || 0, t = o.t || 0;
  if (flame > 0) for (let i = -2; i <= 2; i++) { const f = 1 + .15 * Math.sin(t * 30 + i); r += path(`M${i * 46 - 30},0 Q${i * 46},${(260 + 80 * Math.abs(i % 2)) * flame * f} ${i * 46 + 30},0Z`, '#ffb347') + path(`M${i * 46 - 16},0 Q${i * 46},${150 * flame * f} ${i * 46 + 16},0Z`, '#fff3c4'); }
  // boosters
  for (const sd of [-1, 1]) r += path(`M${sd * 40},-20 L${sd * 150},-20 Q${sd * 150},-200 ${sd * 60},-460 L${sd * 40},-460Z`, sd < 0 ? body : shd, `stroke="${ink}" stroke-width="6" stroke-linejoin="round"`) + rect(sd * 150 - (sd > 0 ? 34 : 0) + (sd < 0 ? 0 : 0) - (sd < 0 ? 0 : 0), -40, 34, 26, ink, 'opacity=".0"');
  // core
  r += rect(-56, -900, 112, 880, body, `stroke="${ink}" stroke-width="6"`) + rect(10, -900, 46, 880, '#000', 'opacity=".08"');
  r += rect(-56, -620, 112, 24, '#c9302c') + rect(-56, -300, 112, 18, shd);
  r += path('M-56,-900 L-40,-990 L40,-990 L56,-900Z', body, `stroke="${ink}" stroke-width="6"`);
  r += path('M-40,-990 Q0,-1130 40,-990Z', '#c9c2a8', `stroke="${ink}" stroke-width="6"`);
  r += `<text x="0" y="-700" text-anchor="middle" font-family="Anton" font-size="44" fill="#c9302c" transform="rotate(90 0 -700)">CCCP</text>`;
  // nozzles
  for (const nx of [-110, -50, 0, 50, 110]) r += path(`M${nx - 18},-22 L${nx + 18},-22 L${nx + 24},4 L${nx - 24},4Z`, '#55595a');
  return g(r, `translate(${x},${y}) scale(${s})`);
}
function gantry(x, y, h, s = 1) {
  let gg = rect(-40, -h, 14, h, '#c9302c') + rect(40, -h, 14, h, '#c9302c');
  for (let yy = -h; yy < 0; yy += 80) gg += stroke(`M-34,${yy} L46,${yy + 80} M46,${yy} L-34,${yy + 80}`, '#a82820', 5) + rect(-40, yy, 94, 8, '#a82820');
  return g(gg, `translate(${x},${y}) scale(${s})`);
}
BG.launch = (t, o = {}) => {
  let s = sky([[0, '#2b2350'], [.5, '#c9604a'], [1, '#f2b56b']]);
  s += sun(300, 1150, 200, '#f6d27a');
  const R = rng(9); for (let i = 0; i < 30; i++) s += circ(R() * W, R() * 500, 1.5 + R() * 2, '#fff', `opacity="${.3 + .4 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += path('M-200,1320 Q300,1250 700,1300 T1280,1290 L1280,1400 L-200,1400Z', '#8a6a5a');
  s += ground(1340, '#d9b27a', '#e6c08a');
  s += rect(260, 1320, 560, 40, '#6a6e72') + rect(300, 1360, 480, 40, '#55595a');
  return s;
};

function rivetPanel(x, y, w, h, col) { let p = rect(x, y, w, h, col, 'rx="18" stroke="#2a3038" stroke-width="6"'); for (const [a, b] of [[x + 18, y + 18], [x + w - 18, y + 18], [x + 18, y + h - 18], [x + w - 18, y + h - 18]]) p += circ(a, b, 7, '#c9d1d8'); return p; }
function dial(x, y, r, a, col = '#f4f1ea') { return circ(x, y, r, col, 'stroke="#2a3038" stroke-width="6"') + stroke(`M${x},${y} L${x + Math.cos(a) * r * .75},${y + Math.sin(a) * r * .75}`, '#c9302c', 6) + circ(x, y, 6, '#2a3038'); }
BG.capsule = (t, o = {}) => {
  const heat = o.heat || 0;
  let s = rect(-200, -200, W + 400, H + 400, '#3c4651');
  s += rgrad('capG', [[0, '#7a8896'], [1, '#3c4651']], .5, .45, .6) + rect(-200, -200, W + 400, H + 400, 'url(#capG)');
  for (let i = 0; i < 6; i++) s += stroke(`M-200,${300 + i * 280} Q540,${240 + i * 280} 1280,${300 + i * 280}`, '#2e3640', 10, 'opacity=".5"');
  // panel with dials and fan
  s += rivetPanel(70, 300, 300, 420, '#58636e') + dial(220, 400, 60, -1 + Math.sin(t * 1.3) * .3 + heat * 2.2) + dial(150, 600, 40, 1 + Math.sin(t) * .4) + dial(290, 600, 40, -2 + Math.sin(t * 2) * .3);
  // fan
  const fanA = o.fanBroken ? 15 : t * 900;
  s += rivetPanel(720, 300, 290, 290, '#58636e') + circ(865, 445, 105, '#2a3038') + g([0, 90, 180, 270].map(a => ell(0, -50, 26, 50, '#c9d1d8', `transform="rotate(${a})"`)).join('') + circ(0, 0, 18, '#8a96a2'), `translate(865,445) rotate(${fanA})`);
  // warning light
  const alarm = o.alarm ? (Math.sin(t * 9) > 0 ? 1 : .25) : 0;
  s += circ(540, 230, 46, o.alarm ? '#ff4a3a' : '#6a2a2a', `stroke="#2a3038" stroke-width="7" opacity="${o.alarm ? .5 + alarm * .5 : 1}"`) + (o.alarm ? circ(540, 230, 140, '#ff4a3a', `opacity="${alarm * .2}"`) : '');
  // floor / seat
  s += rect(-200, 1560, W + 400, 600, '#2e3640') + path('M180,1560 L900,1560 L960,1700 L120,1700Z', '#6a7480', 'stroke="#2a3038" stroke-width="6"');
  if (heat > 0) s += rect(-200, -200, W + 400, H + 400, '#ff6a2a', `opacity="${heat * .32}"`) + particles(t, 'embers', Math.round(20 * heat), 5);
  return s;
};

function earth(x, y, r, t = 0, id = 'eG') {
  let e = circ(x, y, r * 1.08, '#8fd3ff', 'opacity=".18"') + circ(x, y, r * 1.03, '#8fd3ff', 'opacity=".25"');
  e += `<defs><clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath></defs>`;
  let land = circ(x, y, r, '#2f6fc0');
  const sh = (t * 8) % (r * 4);
  for (const [a, b, rx, ry] of [[-.4, -.3, .35, .22], [.3, -.1, .28, .32], [-.1, .4, .4, .18], [.6, .5, .2, .14], [-.7, .2, .18, .25]]) {
    const cx = x + (a * r + sh) % (r * 2.4) - (sh > r * 1.4 ? r * 2.4 : 0);
    land += ell(cx, y + b * r, rx * r, ry * r, '#5fae5a') + ell(cx + rx * r * .3, y + b * r - ry * r * .2, rx * r * .5, ry * r * .4, '#79c46e');
  }
  land += ell(x - r * .3, y - r * .5, r * .5, r * .06, '#fff', 'opacity=".55"') + ell(x + r * .3, y + r * .1, r * .4, r * .05, '#fff', 'opacity=".5"');
  land += circ(x + r * .35, y + r * .2, r, '#000', 'opacity=".18"');
  e += g(land, '', `clip-path="url(#${id})"`);
  return e;
}
BG.space = (t, o = {}) => {
  let s = sky([[0, '#05060f'], [.6, '#0c1430'], [1, '#14224a']]);
  const R = rng(17); for (let i = 0; i < 120; i++) s += circ(R() * W, R() * H, 1 + R() * 2.6, '#fff', `opacity="${.25 + .6 * Math.abs(Math.sin(t * 1.5 + i))}"`);
  if (o.earth !== false) s += earth(o.ex ?? 540, o.ey ?? 2350, o.er ?? 1050, t, 'earthBG');
  return s;
};

// =====================================================================
// PROPS
// =====================================================================
function cage(x, y, w, h, s = 1) { // drawn in front of the dog: bars only
  let c = rect(-w / 2, -h, w, h, 'none', 'stroke="#6a747e" stroke-width="16" rx="10"');
  const n = Math.max(2, Math.round(w / 70));
  for (let i = 1; i < n; i++) c += rect(-w / 2 + i * w / n - 4, -h, 8, h, '#8a96a2');
  c += rect(-w / 2 - 10, -h - 10, w + 20, 22, '#58636e', 'rx="8"') + rect(-w / 2 - 10, -14, w + 20, 22, '#58636e', 'rx="8"');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function cageBack(x, y, w, h) { return rect(x - w / 2, y - h, w, h, '#2e3640', 'opacity=".35" rx="10"'); }
function bowl(x, y, s = 1, full = true) { return g(path('M-80,-30 Q0,50 80,-30Z', '#c9302c', 'stroke="#8e1f1b" stroke-width="6"') + ell(0, -30, 80, 18, full ? '#a8522a' : '#5a1f14', 'stroke="#8e1f1b" stroke-width="5"') + (full ? ell(-20, -40, 26, 12, '#c96a3a') + ell(26, -38, 22, 10, '#d9824a') : ''), `translate(${x},${y}) scale(${s})`); }
function sausage(x, y, s = 1, rot = 0) { return g(rect(-70, -20, 140, 40, '#b8503a', 'rx="20" stroke="#6e2a1a" stroke-width="5"') + stroke('M-40,-6 L40,-6', '#e08a6a', 5, 'opacity=".7"'), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function heart(x, y, s = 1, col = '#e8253a') { return g(path('M0,30 C-50,-5 -40,-45 -10,-40 Q0,-38 0,-25 Q0,-38 10,-40 C40,-45 50,-5 0,30Z', col, 'stroke="#8e1f1b" stroke-width="4"'), `translate(${x},${y}) scale(${s})`); }
function ball(x, y, s = 1) { return g(circ(0, 0, 40, '#e8253a', 'stroke="#8e1f1b" stroke-width="5"') + stroke('M-38,-8 Q0,10 38,-8', '#f3ead8', 9) + ell(-14, -16, 10, 6, '#fff', 'opacity=".6"'), `translate(${x},${y}) scale(${s})`); }
function speaker(x, y, s = 1, t = 0, on = true) {
  let p = rect(-80, -120, 160, 240, '#3a3f4a', 'rx="14" stroke="#1d2028" stroke-width="6"') + circ(0, -50, 34, '#1d2028') + circ(0, 50, 50, '#1d2028') + circ(0, 50, 20, '#58636e');
  if (on) for (let i = 0; i < 3; i++) { const q = ((t * 2.2 + i / 3) % 1); p += stroke(`M${100 + q * 140},${-60 - q * 60} Q${150 + q * 180},0 ${100 + q * 140},${60 + q * 60}`, '#ffd21f', 10, `opacity="${1 - q}"`); }
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function newspaper(x, y, s = 1, rot = 0, head = 'SPACE DOG!', dogExpr = 'happy') {
  let n = rect(-180, -240, 360, 480, '#f4efe0', 'stroke="#3a2416" stroke-width="6"') + rect(-160, -220, 320, 60, '#2a1a10') + `<text x="0" y="-174" text-anchor="middle" font-family="Anton" font-size="46" fill="#f4efe0">DAILY NEWS</text>`;
  n += `<text x="0" y="-100" text-anchor="middle" font-family="Anton" font-size="62" fill="#c9302c">${head}</text>`;
  n += rect(-150, -70, 180, 200, '#d9d3c6', 'stroke="#3a2416" stroke-width="4"') + g(Dog({ dog: true, suit: true, expr: dogExpr, t: 0, shadow: false }), 'translate(-60,190) scale(.32)', 'clip-path="url(#npClip)"');
  n += `<defs><clipPath id="npClip"><rect x="-150" y="-70" width="180" height="200"/></clipPath></defs>`;
  for (let i = 0; i < 8; i++) n += rect(48, -60 + i * 24, 100, 8, '#b8ad94');
  for (let i = 0; i < 3; i++) n += rect(-150, 150 + i * 24, 300, 8, '#b8ad94');
  return g(n, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
// ECG trace: rate = beats/s, flat 0..1 flattens it
function ecg(t, x, y, w, h, rate = 1.2, flat = 0, col = '#5cff8a') {
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const px = i / 120, ph = ((px * 3 - t * rate) % 1 + 1) % 1;
    let v = 0;
    if (ph > .40 && ph < .45) v = -(ph - .40) / .05 * .3; else if (ph >= .45 && ph < .50) v = -.3 + (ph - .45) / .05 * 1.3; else if (ph >= .50 && ph < .55) v = 1 - (ph - .50) / .05 * 1.5; else if (ph >= .55 && ph < .6) v = -.5 + (ph - .55) / .05 * .5;
    v *= (1 - flat);
    d += (i ? 'L' : 'M') + (x + px * w).toFixed(1) + ',' + (y - v * h).toFixed(1);
  }
  return rect(x - 30, y - h - 40, w + 60, 2 * h + 80, '#0b1a14', 'rx="20" stroke="#2a3038" stroke-width="8" opacity=".92"') + stroke(d, col, 9) + stroke(d, col, 22, 'opacity=".18"');
}
function thermometer(x, y, k, s = 1) {
  return g(rect(-26, -300, 52, 300, '#f4f1ea', 'rx="26" stroke="#2a3038" stroke-width="6"') + circ(0, 20, 46, '#e8253a', 'stroke="#2a3038" stroke-width="6"') + rect(-12, -280 + 270 * (1 - k), 24, 270 * k + 30, '#e8253a', 'rx="12"') + [0, 1, 2, 3, 4].map(i => stroke(`M26,${-250 + i * 55} L44,${-250 + i * 55}`, '#2a3038', 5)).join(''), `translate(${x},${y}) scale(${s})`);
}
function capsuleCraft(x, y, s = 1, rot = 0, o = {}) { // Sputnik 2 (cone with antennas)
  let c = '';
  for (const a of [-30, 30]) c += stroke(`M0,40 L${Math.sin(a * Math.PI / 180) * 240},${40 + Math.cos(a * Math.PI / 180) * 240}`, '#c9d1d8', 5);
  c += path('M-90,80 L-60,-120 Q0,-200 60,-120 L90,80Z', '#dfe3e6', 'stroke="#4a5048" stroke-width="7" stroke-linejoin="round"');
  c += rect(-96, 60, 192, 40, '#a9b0b6', 'rx="10" stroke="#4a5048" stroke-width="6"') + circ(0, -40, 40, '#2b2d42', 'stroke="#4a5048" stroke-width="6"');
  if (o.dogFace) c += g(dogHead({ dog: true, expr: o.expr || 'neutral', t: o.t || 0 }, dogPal({})), 'translate(0,-34) scale(.3)');
  if (o.fire) { const f = o.fire; c = path(`M-100,40 Q0,${380 * f} 100,40Z`, '#ff8a2a', 'opacity=".9"') + path(`M-60,40 Q0,${240 * f} 60,40Z`, '#fff3c4') + c; }
  return g(c, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function monument(x, y, s = 1) { // Moscow 2008: a rocket that becomes an open palm; Laika stands on it
  const br = '#b07a3a', brD = '#6e4518';
  let m = rect(-200, -40, 400, 140, '#9aa3ad', 'stroke="#4a5058" stroke-width="7"') + rect(-230, 80, 460, 40, '#7a828c');
  m += path('M-70,-40 L-60,-520 Q0,-620 60,-520 L70,-40Z', br, `stroke="${brD}" stroke-width="7"`) + rect(-70, -200, 140, 20, brD, 'opacity=".5"');
  // the open hand on top (palm up)
  m += path('M-160,-560 Q-170,-500 -60,-500 L60,-500 Q170,-500 170,-560 L150,-580 Q120,-540 80,-560 L80,-600 Q60,-620 40,-600 L40,-560 L-40,-560 L-40,-600 Q-60,-620 -80,-600 L-80,-560 Q-120,-540 -150,-580Z', br, `stroke="${brD}" stroke-width="7" stroke-linejoin="round"`);
  m += ell(-30, -480, 40, 140, '#fff', 'opacity=".12"');
  return g(m, `translate(${x},${y}) scale(${s})`);
}
function backHead(x, y, s, coat, hatC) {
  return g(path('M-120,160 Q-120,20 0,10 Q120,20 120,160Z', coat) + circ(0, -60, 72, '#3b2a1e') + path('M-76,-70 Q-80,-150 0,-152 Q80,-150 76,-70Z', hatC) + rect(-84, -86, 168, 34, '#8a6a4e', 'rx="14"') + ell(-74, -40, 18, 34, '#8a6a4e') + ell(74, -40, 18, 34, '#8a6a4e'), `translate(${x},${y}) scale(${s})`);
}
function flowers(x, y, s = 1) { return g([-60, -20, 20, 60].map((dx, i) => stroke(`M${dx},0 L${dx * .6},-90`, '#4a8f3a', 6) + circ(dx * .6, -96, 18, ['#e8253a', '#f2c230', '#e8253a', '#f39ac0'][i])).join(''), `translate(${x},${y}) scale(${s})`); }

// =====================================================================
// CAST
// =====================================================================
const LAIKA = { dog: true };
const LAIKA_SUIT = { dog: true, suit: true };
const DOC = { outfit: 'labcoat', hair: 'short', hairColor: '#3b2a1e', pattern: 'none' };
const DOC2 = { outfit: 'labcoat', hair: 'bald', beard: 'full', hairColor: '#4a3020', pattern: 'none' };

window.STORY = {
  title: 'The One-Way Dog',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: LAIKA,
    doc: DOC,
    doc2: DOC2,
    oldDoc: { ...DOC, hairColor: '#cfcfcf', hair: 'short', beard: null },
    official: { outfit: 'suit', hair: 'short', hat: 'ushanka', robe: '#3a3f4a', collar: '#f5f5f5', pattern: 'none' },
    kidA: { ...PRESETS.girl, hairColor: '#6b4a32' },
    kidB: { outfit: 'tunic', hair: 'short', robe: '#3f6fb5', belt: '#2a4a80', hairColor: '#8a5a2b', pattern: 'none' },
    dogB: { dog: true, fur: '#3a3a3f', patch: '#1d1d22' },
    dogC: { dog: true, fur: '#d9b27a', patch: '#8a5a2b' },
  },
  captions: {
    skip: ['The One-Way Dog'],
    red: ['you have to live one', 'so cooked', 'way home', 'always hungry', 'barely move', 'Good girl', "something you don't", 'never coming down', "you're alive", 'Really hot', 'goes quiet', 'doing fine', 'shooting star', "he's sorry", { p: 'Laika', all: true }],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The One-Way Dog-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE ONE-WAY DOG', halo: true, bg: '#1d2a4f', char: { ...LAIKA_SUIT, expr: 'worried' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'curly', expr: 'shocked', hairColor: '#8a5a2b' } },
      { label: 'THE POOP TASTER', char: { outfit: 'suit', hair: 'short', expr: 'sick' } },
      { label: 'THE ONE-YEAR GOD', char: { ...PRESETS.king, hat: 'crown', outfit: 'goldrobe', expr: 'happy' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'rags', hair: 'shaggy', expr: 'grimace' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'worried', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The One-Way Dog-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', ...LAIKA_SUIT, x: 540, y: 1200, s: 1.45, expr: 'worried',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'scared' }] }],
      overlays: [{ type: 'title', lines: ['THE ONE-WAY', 'DOG'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're a little dog", bg: 'space', bgo: { ey: 2250 }, music: 'wonder',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', ...LAIKA_SUIT, x: 540, y: 1620, s: 1.45, expr: 'neutral', floatEars: true, keys: [{ at: 'space suit', fx: 'hop', dur: .35, amp: 30 }, { at: 'space suit', expr: 'happy' }] }],
      sfx: [{ at: 'suit', name: 'sparkle', gain: -6 }],
    },
    { at: 'And the whole world knows', bg: 'moscow', bgo: { lamps: false },
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt, sh) => {
        const k = i => Ease.back(clamp((t - sh.t0 - .1 - i * .35) / .3));
        return [[290, 820, -10], [790, 900, 8], [540, 1380, -3]].map(([x, y, r], i) => k(i) > 0 ? g(newspaper(0, 0, 1.05, r), `translate(${x},${y}) scale(${k(i)})`) : '').join('');
      },
      sfx: [{ at: 'whole', name: 'pop' }, { at: 'world', name: 'pop' }, { at: 'knows', name: 'pop' }],
      capY: 1800,
    },
    { at: "You're about to circle", bg: 'space', bgo: { ey: 1150, er: 330 },
      cam: { s0: 1.0, s1: 1.08 },
      front: (t, lt) => { const a = lt * .9 - 2.2; return capsuleCraft(540 + Math.cos(a) * 430, 1150 + Math.sin(a) * 430, .9, a * 57 + 90, { dogFace: true, t, expr: 'happy' }); },
      sfx: [{ at: 'circle', name: 'whoosh', gain: -6 }],
    },
    { at: 'But nobody built you', bg: 'capsule', music: 'dark',
      cam: { s0: 1.15, s1: 1.25, oy: 1100 },
      actors: [{ id: 'hero', ...LAIKA_SUIT, x: 540, y: 1640, s: 1.4, expr: 'neutral', keys: [{ at: 'way home', expr: 'worried' }, { at: 'way home', fx: 'shake', dur: .4, amp: 8 }] }],
      sfx: [{ at: 'home', name: 'sad', gain: -5 }],
    },

    // ---------------- STRAY ----------------
    { at: 'Moscow', bg: 'moscow', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.3, expr: 'neutral', look: -1 }],
      overlays: [{ type: 'location', title: 'MOSCOW', sub: '1957', y: 170 }],
    },
    { at: "You're a stray", bg: 'moscow', cam: { s0: 1.12, s1: 1.2, oy: 1200 },
      actors: [{ id: 'hero', x: 600, y: 1760, s: 1.4, expr: 'worried', shiver: 2, keys: [{ at: 'Three years', fx: 'hop', dur: .3, amp: 25 }] }],
      front: (t) => rect(-200, 1600, 400, 400, '#5a4a4a') + rect(-200, 1580, 400, 30, '#3a2a2a'),
      overlays: [{ type: 'label', at: 'Three years', text: 'AGE 3', size: 120, y: 170 }],
    },
    { at: 'Skinny, cold', bg: 'moscow', bgo: { snow: 70 }, cam: { s0: 1.2, s1: 1.3, oy: 1300 },
      actors: [{ id: 'hero', x: 520, y: 1760, s: 1.45, expr: 'sad', shiver: 3, headDY: 30, keys: [{ at: 'hungry', expr: 'sick' }] }],
      front: (t) => bowl(800, 1760, 1.1, false),
      sfx: [{ at: 'hungry', name: 'sad', gain: -8 }],
    },
    { at: 'Then some men in white coats', bg: 'moscow', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'doc', x: 1350, y: 1780, s: 1.3, expr: 'happy', pose: 'stand', keys: [{ at: 'men', x: 720, dur: .5, ease: 'out' }, { at: 'scoop', pose: 'hold' }] },
        { id: 'doc2', x: -300, y: 1760, s: 1.25, expr: 'happy', z: 1, keys: [{ at: 'white', x: 200, dur: .5, ease: 'out' }] },
        { id: 'hero', x: 560, y: 1780, s: 1.1, expr: 'neutral', z: 3, keys: [{ at: 'white', expr: 'shocked' }, { at: 'scoop', x: 720, y: 1640, s: .7, dur: .35, ease: 'out' }] }],
      sfx: [{ at: 'scoop', name: 'whoosh_fast' }, { at: 'street', name: 'pop_hi', gain: -6 }],
    },
    { at: 'And honestly', bg: 'lab',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 480, y: 1760, s: 1.4, expr: 'neutral', collar: true, keys: [{ at: 'amazing', expr: 'happy', wag: true }, { at: 'amazing', fx: 'hop', dur: .35, amp: 50 }] }],
      front: (t, lt, sh) => t > sh.R('Free food') ? bowl(820, 1770, 1.1, true) + sausage(820, 1690, .8, -10) : '',
      particles: [{ kind: 'sparkles', n: 14, seed: 6 }],
      overlays: [{ type: 'poster', at: 'warm room', lines: [['WARM ROOM', 'w'], ['FREE FOOD', 'y']], sizes: [120, 130], y: 140 }],
      sfx: [{ at: 'amazing', name: 'sparkle', gain: -4 }, { at: 'Free food', name: 'pop' }],
    },
    { at: 'Everybody pets you', bg: 'lab', cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'doc', x: 230, y: 1800, s: 1.3, expr: 'happy', hands: [[-90, -125], [150, -170]], z: 1 },
        { id: 'doc2', x: 860, y: 1800, s: 1.3, expr: 'happy', flip: true, hands: [[-90, -125], [150, -170]], z: 1 },
        { id: 'hero', x: 540, y: 1780, s: 1.3, expr: 'happy', collar: true, wag: true, z: 2, keys: [{ at: 'pets', fx: 'squash', dur: .3 }] }],
      front: (t, lt) => [0, 1, 2].map(i => { const q = ((lt * .8 + i / 3) % 1); return heart(460 + i * 80, 1000 - q * 300, .9, '#e8253a').replace('<g', `<g opacity="${(1 - q).toFixed(2)}"`); }).join(''),
      sfx: [{ at: 'pets', name: 'pop_hi', gain: -6 }],
    },
    { at: 'But the training is weird', bg: 'lab', music: 'mischief',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [
        { id: 'doc', x: 300, y: 1860, s: 1.4, expr: 'smug', pose: 'point' },
        { id: 'hero', x: 780, y: 1800, s: 1.2, expr: 'neutral', collar: true, keys: [{ at: 'weird', expr: 'worried', look: -1 }] }],
      sfx: [{ at: 'weird', name: 'uhoh', gain: -8 }],
    },
    { at: 'They put you in a tiny box', bg: 'lab', bgo: { glow: false },
      cam: { s0: 1.0, s1: 1.1, oy: 1250 },
      back: (t, lt, sh) => cageBack(540, 1790, 700, 760),
      actors: [{ id: 'hero', x: 540, y: 1770, s: 1.3, expr: 'neutral', collar: true,
        keys: [{ at: 'smaller box', sx: .85, expr: 'worried', dur: .3 }, { at: 'even smaller', sx: .7, sy: .9, expr: 'scared', dur: .3 }] }],
      front: (t, lt, sh) => {
        const w = t < sh.R('smaller box') ? 700 : t < sh.R('even smaller') ? lerp(700, 560, Ease.out(clamp((t - sh.R('smaller box')) / .3))) : lerp(560, 430, Ease.out(clamp((t - sh.R('even smaller')) / .3)));
        const h = t < sh.R('even smaller') ? lerp(760, 740, clamp((t - sh.R('smaller box')) / .3)) : lerp(740, 680, Ease.out(clamp((t - sh.R('even smaller')) / .3)));
        return cage(540, 1790, w, h);
      },
      sfx: [{ at: 'box', name: 'thud', gain: -4 }, { at: 'smaller box', name: 'thud', gain: -3 }, { at: 'even smaller', name: 'thud' }],
    },
    { at: 'For up to twenty days', bg: 'lab', bgo: { glow: false },
      cam: { s0: 1.0, s1: 1.06 },
      back: () => cageBack(540, 1790, 430, 680),
      actors: [{ id: 'hero', x: 540, y: 1770, s: 1.3, sx: .7, sy: .9, expr: 'sad', collar: true, keys: [{ at: 'barely', expr: 'sad', fx: 'shiver', dur: .6, amp: 4 }] }],
      front: () => cage(540, 1790, 430, 680),
      overlays: [{ type: 'day', at: 'twenty days', from: 1, to: 20, countDur: .8, y: 150 }],
    },
    { at: 'They spin you in a machine', bg: 'lab', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt) => {
        const a = lt * lt * 260 + lt * 200, cx = 540, cy = 1250, L = 380;
        let s = rect(cx - 50, cy, 100, 560, '#58636e', 'stroke="#2a3038" stroke-width="6"') + rect(cx - 160, cy + 520, 320, 60, '#3c4651', 'rx="12"');
        s += g(rect(-L, -24, 2 * L, 48, '#8a96a2', 'rx="20" stroke="#2a3038" stroke-width="6"'), `translate(${cx},${cy}) rotate(${a})`);
        const ex = cx + Math.cos(a * Math.PI / 180) * L, ey = cy + Math.sin(a * Math.PI / 180) * L;
        const ox = cx - Math.cos(a * Math.PI / 180) * L, oy = cy - Math.sin(a * Math.PI / 180) * L;
        s += g(rect(-60, -60, 120, 120, '#58636e', 'rx="20" stroke="#2a3038" stroke-width="6"'), `translate(${ox},${oy})`);
        s += g(rect(-120, -40, 240, 170, '#a9b4bf', 'rx="30" stroke="#2a3038" stroke-width="7"'), `translate(${ex},${ey})`) + CharSvg({ dog: true, x: ex, y: ey + 120, s: .42, expr: 'scared', t, noBob: true, shadow: false, floatEars: true });
        s += circ(cx, cy, 50, '#2a3038') + circ(cx, cy, 20, '#c9d1d8');
        for (let i = 0; i < 3; i++) s += stroke(`M${cx + Math.cos((a - 30 - i * 14) * Math.PI / 180) * (L + 60)},${cy + Math.sin((a - 30 - i * 14) * Math.PI / 180) * (L + 60)} A${L + 60},${L + 60} 0 0 1 ${cx + Math.cos((a - 10 - i * 14) * Math.PI / 180) * (L + 60)},${cy + Math.sin((a - 10 - i * 14) * Math.PI / 180) * (L + 60)}`, '#fff', 8, `opacity="${.5 - i * .15}"`);
        return s;
      },
      sfx: [{ at: 'spin', name: 'whoosh_big', gain: -4 }, { at: 'machine', name: 'whoosh', gain: -6 }],
    },
    { at: 'They blast you with rocket noise', bg: 'lab', cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 640, y: 1780, s: 1.35, expr: 'grimace', collar: true, earsDown: 1, keys: [{ at: 'blast', fx: 'shake', dur: 1.0, amp: 10 }, { at: 'noise', expr: 'scared' }] }],
      front: (t, lt, sh) => speaker(180, 1450, 1.4, t, t > sh.R('blast')),
      shakes: [{ at: 'blast', amp: 12, dur: .4 }, { at: 'noise', amp: 14, dur: .4 }],
      sfx: [{ at: 'blast', name: 'boom', gain: -6 }],
    },
    { at: 'The other dogs panic', bg: 'lab', bgo: { glow: false },
      cam: { s0: 1.0, s1: 1.06 },
      back: () => cageBack(250, 1820, 400, 640) + cageBack(830, 1820, 400, 640),
      actors: [
        { id: 'dogB', x: 250, y: 1800, s: 1.05, expr: 'scared', shiver: 4, z: 1 },
        { id: 'dogC', x: 830, y: 1800, s: 1.05, expr: 'shocked', shiver: 4, z: 1, keys: [{ at: 'panic', fx: 'hop', dur: .3, amp: 40 }] }],
      front: () => cage(250, 1820, 400, 640) + cage(830, 1820, 400, 640),
      sfx: [{ at: 'panic', name: 'uhoh', gain: -6 }],
    },
    { at: 'But you stay calm', bg: 'lab', cam: { s0: 1.1, s1: 1.18, oy: 1200 },
      actors: [
        { id: 'hero', x: 520, y: 1780, s: 1.45, expr: 'serene', collar: true, z: 2, keys: [{ at: 'Good girl', expr: 'happy', wag: true }] },
        { id: 'doc', x: 1000, y: 1880, s: 1.35, expr: 'happy', flip: true, z: 1, keys: [{ at: 'Good girl', hands: [[-90, -125], [230, -260]], dur: .3 }] }],
      sfx: [{ at: 'Good girl', name: 'ding', gain: -6 }],
    },
    { at: 'So they pick you', bg: 'lab', bgo: { glow: false }, trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => rays(540, 1100, '#fff3c4', 18, .14, t),
      actors: [
        { id: 'dogB', x: 160, y: 1860, s: .8, expr: 'sad', z: 0 },
        { id: 'dogC', x: 920, y: 1860, s: .8, expr: 'sad', z: 0 },
        { id: 'hero', x: 540, y: 1760, s: 1.35, expr: 'shocked', collar: true, z: 2, keys: [{ at: 'name you', expr: 'happy' }, { at: 'barker', fx: 'hop', dur: .3, amp: 40 }] }],
      overlays: [{ type: 'poster', at: 'Laika', lines: [['LAIKA', 'r'], ['= "BARKER"', 'w']], sizes: [190, 100], y: 120 },
        { type: 'bubble', at: 'barker', text: 'WOOF!', x: 790, y: 880 }],
      sfx: [{ at: 'pick', name: 'fanfare', gain: -6 }],
    },

    // ---------------- HOME ----------------
    { at: 'Before the launch', bg: 'flat', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'doc', x: 380, y: 1780, s: 1.35, expr: 'happy', pose: 'wave' },
        { id: 'hero', x: 760, y: 1780, s: 1.15, expr: 'happy', collar: true, wag: true, keys: [{ at: 'home', fx: 'hop', dur: .3, amp: 40 }] }],
      sfx: [{ at: 'home', name: 'little_bell', gain: -6 }],
    },
    { at: 'His kids play with you', bg: 'flat', cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'kidA', x: 210, y: 1800, s: 1.05, expr: 'happy', pose: 'armsUp' },
        { id: 'kidB', x: 870, y: 1800, s: 1.05, expr: 'happy', pose: 'armsUp', flip: true },
        { id: 'hero', x: 540, y: 1790, s: 1.15, expr: 'happy', pant: true, wag: true, collar: true, keys: [{ at: 'play', fx: 'hop', dur: .35, amp: 60 }, { at: 'all day', fx: 'hop', dur: .35, amp: 60 }] }],
      front: (t, lt) => { const q = (lt * 1.1) % 1; return ball(lerp(260, 820, q), 1050 - Math.sin(q * Math.PI) * 300, 1); },
      sfx: [{ at: 'play', name: 'pop_hi', gain: -6 }],
    },
    { at: 'Because he knows', bg: 'flat', music: 'dark',
      cam: { s0: 1.25, s1: 1.35, oy: 1000 },
      actors: [
        { id: 'doc', x: 380, y: 1880, s: 1.55, expr: 'sad', look: 1, lookY: 1 },
        { id: 'hero', x: 860, y: 1880, s: 1.0, expr: 'happy', collar: true, wag: true, look: -1 }],
      sfx: [{ at: "don't", name: 'sad', gain: -6 }],
    },

    // ---------------- LAUNCH ----------------
    { at: 'Your rocket goes up', bg: 'launch', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => gantry(730, 1350, 1100),
      front: (t) => rocketR7(540, 1330, 1.0, { t }),
      overlays: [{ type: 'poster', at: 'never coming', lines: [['ONE WAY', 'r'], ['ONLY', 'w']], sizes: [170, 110], y: 120 }],
      sfx: [{ at: 'never', name: 'gong', gain: -8 }],
    },
    { at: 'Three, two, one', bg: 'launch',
      cam: { s0: 1.0, s1: 1.0 },
      front: (t, lt, sh) => {
        const go = clamp((t - sh.R('one')) / 1.2);
        const y = 1330 - Ease.in(go) * 1400;
        const smoke = go > 0 ? [0, 1, 2, 3, 4, 5].map(i => circ(260 + i * 110, 1380 - Math.sin(i) * 20, 90 + go * 80, '#f3ead8', 'opacity=".9"')).join('') : '';
        return rocketR7(540 + (go > 0 ? Math.sin(t * 60) * 4 : 0), y, 1.0, { t, flame: t > sh.R('one') - .15 ? 1 : 0 }) + smoke;
      },
      overlays: [
        { type: 'label', at: 'Three', until: 'two', text: '3', size: 260, y: 200, sfx: false },
        { type: 'label', at: 'two', until: 'one', text: '2', size: 260, y: 200, sfx: false },
        { type: 'label', at: 'one', until: 'one$+0.3', text: '1', size: 260, y: 200, sfx: false }],
      shakes: [{ at: 'one', amp: 22, dur: .5 }],
      sfx: [{ at: 'Three', name: 'tick' }, { at: 'two', name: 'tick' }, { at: 'one$+0.05', name: 'boom', gain: -4 }, { at: 'one$+0.15', name: 'riser', gain: -8 }],
      capY: 1560,
    },
    { at: 'Your heart beats', bg: 'capsule',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', ...LAIKA_SUIT, wires: true, x: 540, y: 1700, s: 1.4, expr: 'shocked', shiver: 3, keys: [{ at: 'alive', expr: 'neutral', shiver: 0 }, { at: 'alive', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t, lt, sh) => ecg(t, 120, 330, 840, 90, t < sh.R('alive') ? 3.6 : 2.2),
      overlays: [{ type: 'label', at: 'three times', text: 'x3', size: 150, y: 560 }],
      shakes: [{ at: 'heart', amp: 10, dur: .5 }],
      sfx: [{ at: 'beats', name: 'thud', gain: -6 }, { at: 'alive', name: 'sparkle', gain: -6 }],
    },
    { at: "You're floating", bg: 'space', bgo: { ey: 2200, er: 1000 }, music: 'wonder', trans: 'fade',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', ...LAIKA_SUIT, x: 540, y: 1520, s: 1.3, expr: 'serene', floatEars: true, noBob: true, rot: -6,
        keys: [{ at: 'Weightless', rot: 6, y: 1440, dur: 1.2 }, { at: 'Above', rot: -3, y: 1480, dur: 1.2 }, { at: 'world', expr: 'happy' }] }],
      particles: [{ kind: 'sparkles', n: 12, seed: 2 }],
    },

    // ---------------- HEAT ----------------
    { at: 'Then the cooling breaks', bg: 'capsule', bgo: { fanBroken: true, alarm: true }, music: 'dark',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', ...LAIKA_SUIT, wires: true, x: 540, y: 1700, s: 1.35, expr: 'neutral', keys: [{ at: 'breaks', expr: 'worried' }] }],
      sfx: [{ at: 'breaks', name: 'uhoh', gain: -4 }],
    },
    { at: 'It gets hot', bg: 'capsule', bgo: { fanBroken: true, alarm: true, heat: .8 },
      cam: { s0: 1.15, s1: 1.25, oy: 1200 },
      actors: [{ id: 'hero', ...LAIKA_SUIT, x: 480, y: 1700, s: 1.35, expr: 'sick', pant: true, sweat: true }],
      front: (t, lt, sh) => thermometer(900, 1500, lerp(.4, .97, clamp((t - sh.t0) / 1.4)), 1.2),
      sfx: [{ at: 'Really', name: 'riser', gain: -10 }],
    },
    { at: 'A few hours in', bg: 'capsule', bgo: { fanBroken: true, heat: .45 }, music: null,
      cam: { s0: 1.0, s1: 1.12, oy: 1300 },
      actors: [{ id: 'hero', ...LAIKA_SUIT, x: 540, y: 1700, s: 1.35, expr: 'sad', headDY: 0, keys: [{ at: 'heart goes', expr: 'sleep', headDY: 22, headRot: 10, dur: 1.0 }] }],
      front: (t, lt, sh) => ecg(t, 120, 330, 840, 90, 1.0, clamp((t - sh.R('heart goes')) / .9), '#5cff8a'),
    },
    { at: 'Down on Earth', bg: 'moscow', trans: 'fade', music: 'dark',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'official', x: 540, y: 1800, s: 1.45, expr: 'happy', pose: 'wave', talk: true, keys: [{ at: 'fine$', talk: false, expr: 'smug' }] }],
      front: (t, lt, sh) => g(newspaper(0, 0, .75, 8, 'SHE\'S FINE!', 'happy'), `translate(860,1520) scale(${Ease.back(clamp((t - sh.R('doing')) / .3))})`),
      sfx: [{ at: 'doing', name: 'pop' }],
    },
    { at: 'And your capsule keeps circling', bg: 'space', bgo: { ey: 1100, er: 300 }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt, sh) => {
        const a = lt * 2.2;
        const n = Math.round(lerp(1, 2570, Ease.inOut(clamp((t - sh.R('Two thousand')) / 1.4))));
        return stroke(`M${540 - 420},1100 A420,160 0 1 0 ${540 + 420},1100`, '#8fd3ff', 3, 'opacity=".25" stroke-dasharray="14 12"')
          + capsuleCraft(540 + Math.cos(a) * 420, 1100 + Math.sin(a) * 160, .55, Math.cos(a) * 20)
          + `<text x="540" y="470" text-anchor="middle" font-family="Anton" font-size="70" fill="#FFD21F" stroke="#2a1a10" stroke-width="10" paint-order="stroke fill">ORBITS</text>`
          + `<text x="540" y="650" text-anchor="middle" font-family="Anton" font-size="190" fill="#fff" stroke="#2a1a10" stroke-width="14" paint-order="stroke fill">${n.toLocaleString('en-US')}</text>`;
      },
      sfx: [{ at: 'Two thousand', name: 'tick', gain: -6 }, { at: 'times', name: 'ding', gain: -6 }],
    },
    { at: 'Until it burns up', bg: 'moscow', bgo: { night: true, lamps: true },
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt, sh) => {
        const q = clamp((t - sh.R('burns')) / 1.3);
        const x = lerp(1100, 200, q), y = lerp(250, 700, q);
        let s = q > 0 && q < 1 ? stroke(`M${x},${y} L${x + 260},${y - 130}`, '#fff3c4', 10, 'opacity=".7"') + circ(x, y, 16, '#fff') + circ(x, y, 40, '#ffd56b', 'opacity=".35"') : '';
        s += backHead(300, 1780, 1.15, '#3f6fb5', '#5b4030') + backHead(560, 1830, .95, '#c2342b', '#7a2a2a') + backHead(800, 1790, 1.15, '#2e8b57', '#5b4030');
        return s;
      },
      sfx: [{ at: 'shooting', name: 'sparkle', gain: -2 }],
    },

    // ---------------- AFTER ----------------
    { at: 'Forty years later', bg: 'flat',
      cam: { s0: 1.2, s1: 1.3, oy: 1000 },
      actors: [{ id: 'oldDoc', x: 540, y: 1880, s: 1.6, expr: 'sad', keys: [{ at: 'sorry', expr: 'sad', fx: 'nod', dur: .6 }] }],
      overlays: [{ type: 'label', at: 'Forty', text: '1998', size: 140, y: 170 },
        { type: 'bubble', at: 'says', text: "I'M SORRY.", x: 540, y: 700 }],
      front: (t) => g(newspaper(0, 0, .5, -6, 'SPACE DOG!', 'happy'), 'translate(170,1500)'),
      sfx: [{ at: 'sorry', name: 'sad', gain: -6 }],
    },
    { at: "And now you're a statue", bg: 'moscow', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: () => monument(540, 1800, 1.4),
      actors: [{ id: 'hero', bronze: true, x: 540, y: 1800 - 560 * 1.4 - 4, s: .85, expr: 'neutral', noBob: true, shadow: false, blink: false }],
      front: () => flowers(300, 1950, 1.2) + flowers(780, 1960, 1.1),
      overlays: [{ type: 'label', at: 'statue', text: 'MOSCOW', size: 110, y: 150 }],
      sfx: [{ at: 'statue', name: 'reveal_hit', gain: -6 }],
    },
    { at: "You're still standing there today", bg: 'moscow', bgo: { snow: 60 },
      cam: { s0: 1.2, s1: 1.28, oy: 900 },
      back: () => monument(540, 1800, 1.4),
      actors: [{ id: 'hero', bronze: true, x: 540, y: 1800 - 560 * 1.4 - 4, s: .85, expr: 'neutral', noBob: true, shadow: false, blink: false }],
      front: () => backHead(250, 1950, 1.2, '#3a3f4a', '#5b4030') + backHead(830, 1960, 1.2, '#7e4fb0', '#3a2a20'),
      sfx: [{ at: 'today', name: 'pop', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'space', bgo: { ey: 1150, er: 380 }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.2, oy: 1150 },
      front: (t, lt) => { const a = lt * .8; return capsuleCraft(540 + Math.cos(a) * 500, 1150 + Math.sin(a) * 200, .4, 0); },
    },
    { at: 'Just look up', bg: 'moscow', bgo: { night: true, lamps: false },
      cam: { s0: 1.15, s1: 1.25, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.4, expr: 'neutral', collar: true, lookY: -1,
        keys: [{ at: 'Laika$+0.35', expr: 'sad', tear: true }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'LAIKA', typeDur: .7, y: 140 }],
      front: (t, lt) => circ(820, 560, 10, '#fff', `opacity="${.6 + .4 * Math.sin(t * 4)}"`) + circ(820, 560, 30, '#fff3c4', 'opacity=".25"'),
      sfx: [{ at: 'Laika$+0.35', name: 'little_bell', gain: -6 }],
    },
  ],
};
