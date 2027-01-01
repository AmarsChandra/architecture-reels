// THE RADIUM GIRL (radium_girl) — storyboard.
// Grace Fryer, US Radium Corporation dial studio, Orange, New Jersey. Started 1917 aged 18, painting luminous
// (radium "Undark") numbers on watch and instrument dials for the war. Taught "lip, dip, paint": point the brush
// with the lips, dip it, paint. Paid per dial. Radium dust covered the girls; they glowed walking home and painted
// nails/teeth for fun; told it was safe (even good for them), while the firm's chemists used lead screens and tongs.
// Teeth loosened, extraction sockets never healed, jaw bone decayed; Grace wore a steel back brace. Company-chosen
// doctors said the women were fine; Mollie Maggia (d. 1922, aged 24) was recorded as dying of syphilis (exhumed
// 1927: radium). The company's own commissioned study (Drinker, 1924) linked the disease to radium and was
// misrepresented/suppressed. Grace sued in 1927 with four others; at the 1928 hearings some were too ill to raise
// an arm to take the oath. The company stalled; they settled (June 1928). Grace died in 1933 aged 34. Radium-226
// half-life ~1,600 years: the women's remains are still radioactive.
// All episode-only art lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART (Orange, New Jersey, 1917-1933)
// =====================================================================
const RG = {
  brick: '#a04a36', brickD: '#5a2618', cream: '#e8dcbc', creamD: '#b8a884', wood: '#7a4a2a', woodD: '#4a2a16', woodL: '#a8703e',
  glow: '#b6ff7a', glowD: '#5fd43a', glowW: '#f0ffd8', steel: '#8a949e', steelD: '#4e565e', green: '#5e7a6a', ink: '#2a2420',
};
const RGTXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
let _rgId = 0;

function rgBricks(x, y, w, h, col, o = {}) {
  const id = 'rgb' + (_rgId++), bw = o.bw || 64, bh = o.bh || 28, m = o.mortar || shade(col, -.38);
  return `<defs><pattern id="${id}" width="${bw}" height="${bh * 2}" patternUnits="userSpaceOnUse" x="${x}" y="${y}"><rect width="${bw}" height="${bh * 2}" fill="${col}"/>`
    + `<path d="M0,${bh} L${bw},${bh} M0,${bh * 2} L${bw},${bh * 2} M${bw / 2},0 L${bw / 2},${bh} M0,${bh} L0,${bh * 2} M${bw},${bh} L${bw},${bh * 2}" stroke="${m}" stroke-width="${o.mw || 4}" opacity=".7"/></pattern></defs>`
    + rect(x, y, w, h, `url(#${id})`);
}
// soft green glow blob (stacked translucent ellipses)
function rgGlow(x, y, r, k = 1, t = 0, col = RG.glow) {
  const p = 1 + .07 * Math.sin(t * 4 + x * .01);
  return ell(x, y, r * 1.6 * p, r * 1.6 * p, col, `opacity="${.07 * k}"`) + ell(x, y, r * p, r * p, col, `opacity="${.14 * k}"`) + ell(x, y, r * .5 * p, r * .5 * p, col, `opacity="${.22 * k}"`);
}
// glowing radium dust drifting in the air
function rgDust(t, n = 40, seed = 3, o = {}) {
  const R = rng(seed); let s = '';
  const x0 = o.x0 ?? -50, x1 = o.x1 ?? 1130, y0 = o.y0 ?? 0, y1 = o.y1 ?? 1920;
  for (let i = 0; i < n; i++) {
    const bx = lerp(x0, x1, R()), by = lerp(y0, y1, R()), sp = .3 + R() * .7, ph = R() * 6.28, sz = 3 + R() * 5;
    const y = ((by - t * 30 * sp - y0) % (y1 - y0) + (y1 - y0)) % (y1 - y0) + y0, x = bx + Math.sin(t * sp + ph) * 30;
    const tw = .45 + .55 * Math.abs(Math.sin(t * 2 * sp + ph));
    s += circ(x, y, sz * 2.4, RG.glow, `opacity="${.14 * tw * (o.op ?? 1)}"`) + circ(x, y, sz, RG.glowW, `opacity="${.85 * tw * (o.op ?? 1)}"`);
  }
  return s;
}
function rgDial(x, y, s = 1, o = {}) { // big watch dial: numbers light up as they are painted (o.painted 0..12)
  const n = o.painted ?? 12, dark = !!o.dark, t = o.t || 0;
  let h = circ(0, 0, 250, '#c9a043', 'stroke="#6a4a12" stroke-width="10"') + circ(0, 0, 222, dark ? '#10161a' : '#f4ecd8', 'stroke="#8a6a2a" stroke-width="5"');
  h += rect(-26, -300, 52, 56, '#c9a043', 'rx="8" stroke="#6a4a12" stroke-width="6"');
  for (let i = 1; i <= 12; i++) {
    const a = i / 12 * Math.PI * 2 - Math.PI / 2, nx = Math.cos(a) * 170, ny = Math.sin(a) * 170;
    const lit = i <= n;
    if (lit) h += circ(nx, ny, 34, RG.glow, `opacity="${dark ? .35 : .22}"`);
    h += RGTXT(nx, ny + 20, 56, lit ? (dark ? RG.glowW : '#7adf4a') : '#c8bca0', i, lit ? `stroke="${dark ? RG.glow : '#3a8a2a'}" stroke-width="${dark ? 3 : 2}"` : '');
  }
  const hr = (o.hr ?? 10) / 12 * 360, mn = (o.mn ?? 2) / 60 * 360 + t * 20;
  h += g(path('M-10,10 L0,-110 L10,10Z', dark ? RG.glow : '#2a2420'), `rotate(${hr})`) + g(path('M-7,10 L0,-160 L7,10Z', dark ? RG.glow : '#2a2420'), `rotate(${mn})`) + circ(0, 0, 14, '#c9a043');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function rgBrushSvg(x0, y0, x1, y1, glowTip = 1) { // handle from (x0,y0) to bristle tip (x1,y1)
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  let s = stroke(`M0,0 L${L - 30},0`, '#6a3a1a', 11) + stroke(`M${L - 46},0 L${L - 26},0`, '#c8c8c8', 13);
  s += path(`M${L - 28},-7 Q${L - 8},-4 ${L},0 Q${L - 8},4 ${L - 28},7Z`, glowTip ? RG.glow : '#5a4a3a', `stroke="${glowTip ? RG.glowD : '#3a2a1a'}" stroke-width="3"`);
  if (glowTip) s += circ(L, 0, 22, RG.glow, 'opacity=".35"');
  return g(s, `translate(${x0},${y0}) rotate(${a * 180 / Math.PI})`);
}
function rgCrucible(x, y, s = 1, t = 0) { // tiny porcelain dish of glowing radium paint
  const p = 1 + .06 * Math.sin(t * 5);
  return g(rgGlow(0, -10, 70, 1, t) + path('M-60,-20 Q-56,30 0,34 Q56,30 60,-20Z', '#f4f0e6', 'stroke="#8a8474" stroke-width="5"') + ell(0, -20, 60, 14, '#e8e4d8', 'stroke="#8a8474" stroke-width="5"') + ell(0, -20, 48 * p, 10, RG.glow), `translate(${x},${y}) scale(${s})`);
}
function rgTable(y, t, o = {}) { // worktable in the foreground (drawn in FRONT of actors)
  let s = rect(-200, y, W + 400, 44, RG.woodL, `stroke="${RG.woodD}" stroke-width="7"`) + rect(-200, y + 44, W + 400, H - y, RG.wood, `stroke="${RG.woodD}" stroke-width="6"`);
  for (let i = 0; i < 6; i++) s += stroke(`M-200,${y + 90 + i * 60} L1300,${y + 90 + i * 60}`, RG.woodD, 4, 'opacity=".4"');
  if (o.tray !== false) { // tray of dials waiting to be painted
    s += rect(o.trayX ?? 640, y - 30, 330, 40, '#5a4a3a', 'rx="6" stroke="#2a1a10" stroke-width="5"');
    for (let i = 0; i < 5; i++) s += circ((o.trayX ?? 640) + 36 + i * 64, y - 36, 28, '#f4ecd8', 'stroke="#c9a043" stroke-width="6"') + circ((o.trayX ?? 640) + 36 + i * 64, y - 36, 10, i < (o.litN ?? 2) ? RG.glow : '#c8bca0');
  }
  if (o.crucible !== false) s += rgCrucible(o.cx ?? 250, y - 6, o.cs ?? 1, t);
  if (o.dust) s += rgDust(t, 14, 17, { y0: y - 500, y1: y, op: o.dust });
  return s;
}
function rgCoin(s = 1) { return g(circ(0, 0, 32, '#c8772e', 'stroke="#6a3a12" stroke-width="5"') + RGTXT(0, 13, 36, '#f4d8a8', '1¢'), `scale(${s})`); }
function rgMoney(s = 1) { return g(rect(-80, -40, 160, 80, '#7aa86a', 'rx="6" stroke="#2e5a2a" stroke-width="5"') + ell(0, 0, 30, 26, '#b8d8a8', 'stroke="#2e5a2a" stroke-width="3"') + RGTXT(0, 14, 40, '#2e5a2a', '$') + RGTXT(-56, -12, 22, '#2e5a2a', '100') + RGTXT(56, 30, 22, '#2e5a2a', '100'), `scale(${s})`); }
function rgPaper(x, y, s = 1, rot = 0, lines = [], o = {}) { // document: lines = [[text, size, col], ...]
  let h = rect(-170, -220, 340, 440, '#f4ecd4', 'stroke="#8a7a5a" stroke-width="6"');
  let yy = -150; for (const [txt, sz, col] of lines) { h += RGTXT(0, yy, sz, col || RG.ink, txt); yy += sz * 1.15; }
  for (let i = 0; i < (o.rules ?? 4); i++) h += stroke(`M-130,${yy + 10 + i * 30} L${i === 3 ? 60 : 130},${yy + 10 + i * 30}`, '#b8a880', 5);
  return g(h, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function rgStamp(x, y, t, t0, txt, rot = -12, s = 1, col = '#e8253a') { // rubber stamp slammed on
  if (t < t0) return '';
  const k = clamp((t - t0) / .18), sc = lerp(2.2, 1, Ease.out(k)), w = txt.length * 60 + 80;
  return g(rect(-w / 2, -80, w, 160, 'none', `rx="18" stroke="${col}" stroke-width="14"`) + RGTXT(0, 44, 120, col, txt, 'letter-spacing="4"'), `translate(${x},${y}) rotate(${rot}) scale(${s * sc})`, `opacity="${.92 * clamp(k * 2)}"`);
}
function rgCount(t, t0, dur, from, to, x, y, s = 1, pre = '', post = '', col = '#fff') {
  if (t < t0) return '';
  const k = Ease.out(clamp((t - t0) / dur)), n = Math.round(lerp(from, to, k)), sc = s * Ease.back(clamp((t - t0) / .3));
  return g(RGTXT(0, 0, 170, col, pre + n.toLocaleString('en-US') + post, 'stroke="#2a1a10" stroke-width="22" paint-order="stroke"'), `translate(${x},${y}) scale(${sc})`);
}
function rgShield(x, y, s = 1) { // lead screen on a stand with a little viewing window
  let h = rect(-14, -40, 28, 40, RG.steelD) + rect(-120, -8, 240, 16, RG.steelD, 'rx="6"');
  h += rect(-190, -560, 380, 520, '#6e747c', 'rx="10" stroke="#3a3e44" stroke-width="8"') + rect(-150, -500, 300, 110, '#a8d0c8', 'rx="6" stroke="#3a3e44" stroke-width="6"') + rect(-150, -500, 300, 110, '#fff', 'opacity=".2"');
  h += RGTXT(0, -200, 90, '#3a3e44', 'LEAD', 'letter-spacing="8"') + stroke('M-160,-150 L160,-150', '#3a3e44', 5);
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function rgGrave(x, y, s = 1, txt = ['GRACE', 'FRYER', '1899-1933'], o = {}) { // headstone; origin = ground centre
  let h = path('M-150,0 L-150,-300 Q-150,-400 0,-400 Q150,-400 150,-300 L150,0Z', o.col || '#9aa0a4', `stroke="${shade(o.col || '#9aa0a4', -.35)}" stroke-width="8"`);
  h += path('M-150,-300 Q-150,-400 0,-400 L0,-370 Q-120,-370 -120,-290 L-120,0 L-150,0Z', '#fff', 'opacity=".12"');
  txt.forEach((tx, i) => h += RGTXT(0, -270 + i * 70, i === 2 ? 44 : 62, '#4a5054', tx));
  if (o.stamp) h += g(rect(-140, -50, 280, 90, 'none', 'rx="10" stroke="#e8253a" stroke-width="9"') + RGTXT(0, 24, 66, '#e8253a', o.stamp), `translate(0,-130) rotate(-10) scale(${o.stampK ?? 1})`, `opacity="${o.stampK ?? 1}"`);
  h += ell(0, 4, 190, 20, '#000', 'opacity=".2"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function rgCoffin(x, y, s = 1, t = 0, glow = 0) { // coffin in the earth; glows from inside
  let h = '';
  if (glow > 0) h += rgGlow(0, 0, 380, glow * 1.3, t);
  h += path('M-330,-60 L-250,-130 L330,-110 L330,110 L-250,130 L-330,60Z', '#4a2e1c', 'stroke="#22140a" stroke-width="10"');
  h += path('M-300,-50 L-240,-104 L300,-88 L300,88 L-240,104 L-300,50Z', '#5e3a22');
  if (glow > 0) {
    h += stroke('M-300,-50 L-240,-104 L300,-88 L300,88 L-240,104 L-300,50Z', RG.glow, 10, `opacity="${.8 * glow}"`);
    const p = .8 + .2 * Math.sin(t * 3);
    for (let i = 0; i < 7; i++) h += stroke(`M${-230 + i * 75},-90 L${-230 + i * 75},90`, RG.glow, 5, `opacity="${.35 * glow * p}"`);
  }
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function rgCheck(s = 1) {
  return g(rect(-230, -100, 460, 200, '#e8f0d8', 'rx="8" stroke="#5a7a4a" stroke-width="6"') + RGTXT(-110, -46, 34, '#5a7a4a', 'PAY TO: GRACE') + RGTXT(0, 40, 96, '#2e5a2a', '$10,000') + stroke('M60,80 L210,80', '#5a7a4a', 4), `scale(${s})`);
}
function rgClock(x, y, s, t, speed = 1) {
  return g(circ(0, 0, 120, '#f4ecd8', 'stroke="#4a2e1c" stroke-width="14"') + [0, 1, 2, 3].map(i => circ(Math.cos(i * Math.PI / 2) * 90, Math.sin(i * Math.PI / 2) * 90, 8, '#4a2e1c')).join('')
    + g(stroke('M0,0 L0,-60', '#2a2420', 10), `rotate(${t * 30 * speed})`) + g(stroke('M0,0 L0,-90', '#2a2420', 7), `rotate(${t * 360 * speed})`) + circ(0, 0, 10, '#2a2420'), `translate(${x},${y}) scale(${s})`);
}
function rgGeiger(x, y, s, t, k = 1) { // geiger counter box with a jumping needle
  const nd = -50 + 100 * k * (.55 + .45 * Math.abs(Math.sin(t * 17) * Math.sin(t * 5.3)));
  return g(rect(-110, -80, 220, 160, '#e0b83a', 'rx="14" stroke="#5a4412" stroke-width="7"') + path('M-80,-40 A90,90 0 0 1 80,-40 L60,30 L-60,30Z', '#f4ecd8', 'stroke="#5a4412" stroke-width="5"')
    + g(stroke('M0,0 L0,-80', '#c81e28', 6), `translate(0,30) rotate(${nd})`) + stroke('M110,0 Q200,40 180,160', '#2a2420', 10) + rect(150, 150, 60, 130, '#4a4e54', 'rx="10" stroke="#22252a" stroke-width="6"'), `translate(${x},${y}) scale(${s})`);
}

// ---------- heads: glow, dust specks, missing teeth, jaw bandage, glasses, goggles, moustache ----------
const _rgBeard = beard;
beard = (o, r) => {
  if (o.beard === 'stache') { const c = o.hairColor || '#3a2a1e'; return path(`M0,${r * .3} Q${-r * .3},${r * .2} ${-r * .55},${r * .42} Q${-r * .3},${r * .38} 0,${r * .4} Q${r * .3},${r * .38} ${r * .55},${r * .42} Q${r * .3},${r * .2} 0,${r * .3}Z`, c, `stroke="${shade(c, -.3)}" stroke-width="3"`); }
  return _rgBeard(o, r);
};
const _rgHat = hat;
hat = (o, r) => {
  if (o.hat === 'boater') { const c = '#e8d08a', d = '#9a7a3a'; return ell(0, -r * .72, r * 1.3, r * .22, c, `stroke="${d}" stroke-width="5"`) + rect(-r * .75, -r * 1.2, r * 1.5, r * .5, c, `stroke="${d}" stroke-width="5"`) + rect(-r * .75, -r * .92, r * 1.5, r * .16, '#2a2a3a'); }
  if (o.hat === 'cloche') { const c = o.hatCol || '#5a3a4a'; return path(`M${-r * 1.1},${-r * .05} Q${-r * 1.1},${-r * 1.2} 0,${-r * 1.2} Q${r * 1.1},${-r * 1.2} ${r * 1.1},${-r * .05} Q0,${-r * .35} ${-r * 1.1},${-r * .05}Z`, c, `stroke="${shade(c, -.35)}" stroke-width="5"`) + rect(-r * 1.0, -r * .5, r * 2.0, r * .14, shade(c, .25)); }
  return _rgHat(o, r);
};
const _rgHead = head;
head = o => {
  let s = _rgHead(o);
  const r = 100, t = o.t || 0, gl = clamp(o.glow || 0);
  const e = o.expr || 'neutral';
  if (o.blushBig) s += ell(-r * .62, r * .25, 30, 20, '#ff6a7a', 'opacity=".75"') + ell(r * .62, r * .25, 30, 20, '#ff6a7a', 'opacity=".75"');
  if (o.glasses) s += circ(-r * .38, -r * .08, r * .3, 'none', 'stroke="#2a2420" stroke-width="6"') + circ(r * .38, -r * .08, r * .3, 'none', 'stroke="#2a2420" stroke-width="6"') + stroke(`M${-r * .08},${-r * .1} L${r * .08},${-r * .1}`, '#2a2420', 6) + circ(-r * .3, -r * .18, r * .08, '#fff', 'opacity=".5"') + circ(r * .46, -r * .18, r * .08, '#fff', 'opacity=".5"');
  if (o.goggles) s += rect(-r * 1.0, -r * .2, r * 2.0, r * .14, '#3a3430') + circ(-r * .38, -r * .08, r * .3, '#8ac8d8', 'stroke="#3a3430" stroke-width="10" opacity=".85"') + circ(r * .38, -r * .08, r * .3, '#8ac8d8', 'stroke="#3a3430" stroke-width="10" opacity=".85"');
  // missing teeth: punch dark cells into the teeth-mouth
  if (o.gap && ['scared', 'grimace', 'disgust'].includes(e) && !o.talk) { const y = r * .48; s += rect(-15, y - 11, 13, 25, '#3a1410') + rect(19, y - 11, 13, 12, '#3a1410'); }
  if (o.gap && e === 'happy') s += rect(-8, r * .48 + 2, 12, 10, '#3a1410');
  // jaw bandage: cloth wrapped under the chin and over the head
  if (o.bandage) { // toothache wrap: cloth under the chin, tied in a knot on top of the head
    const c = '#f1ece1', d = '#b8ae9a';
    const band = `M${-r * .93},${-r * .2} Q${-r * 1.0},${r * 1.0} 0,${r * 1.04} Q${r * 1.0},${r * 1.0} ${r * .93},${-r * .2} Q${r * .8},${-r * 1.1} 0,${-r * 1.08} Q${-r * .8},${-r * 1.1} ${-r * .93},${-r * .2}`;
    s += stroke(band, d, 34) + stroke(band, c, 24);
    s += path(`M-8,${-r * 1.08} Q${-r * .45},${-r * 1.6} ${-r * .3},${-r * 1.05}Z M8,${-r * 1.08} Q${r * .45},${-r * 1.6} ${r * .3},${-r * 1.05}Z`, c, `stroke="${d}" stroke-width="5"`) + circ(0, -r * 1.08, 16, c, `stroke="${d}" stroke-width="5"`);
  }
  // radium dust on hair and skin (glows in the dark, faint sparkle in daylight)
  const sp = clamp(o.specks || 0);
  if (sp > 0) {
    const R = rng(77); const n = Math.round(26 * sp);
    for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, rr = r * (.2 + R() * .95), x = Math.cos(a) * rr, y = Math.sin(a) * rr - r * .15, tw = .5 + .5 * Math.abs(Math.sin(t * 3 + i)); s += circ(x, y, 9, RG.glow, `opacity="${.35 * tw}"`) + circ(x, y, 4, RG.glowW, `opacity="${.9 * tw}"`); }
  }
  if (gl > 0) { // green radium glow: face halo + glowing lips
    const p = 1 + .06 * Math.sin(t * 4);
    s += ell(0, 0, r * 1.5 * p, r * 1.5 * p, RG.glow, `opacity="${.08 * gl}"`) + ell(0, r * .2, r * 1.1 * p, r * 1.0 * p, RG.glow, `opacity="${.1 * gl}"`);
    s += ell(0, r * .48, r * .4 * p, r * .2 * p, RG.glow, `opacity="${.4 * gl}"`) + stroke(`M-22,${r * .46} Q0,${r * .56} 22,${r * .46}`, RG.glowW, 8, `opacity="${gl}"`);
  }
  if (o.glowTeeth) { // a big grin of glowing painted teeth
    const y = r * .48, gt = clamp(o.glowTeeth);
    s += ell(0, y, 60, 34, RG.glow, `opacity="${.35 * gt}"`) + path(`M-40,${y - 14} Q0,${y - 20} 40,${y - 14} Q36,${y + 24} 0,${y + 26} Q-36,${y + 24} -40,${y - 14}Z`, RG.glowW, `stroke="${RG.glowD}" stroke-width="5" opacity="${gt}"`)
      + stroke(`M-40,${y + 2} L40,${y + 2} M-20,${y - 16} L-20,${y + 22} M0,${y - 18} L0,${y + 26} M20,${y - 16} L20,${y + 22}`, RG.glowD, 3, `opacity="${gt}"`);
  }
  if (o.tears) { for (const sd of [-1, 1]) { const q = ((t * 1.2 + (sd > 0 ? .5 : 0)) % 1); s += path('M0,-14 Q10,2 0,12 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${sd * r * .45},${r * .15 + q * r * .7})" opacity="${1 - q}"`); } }
  return s;
};

// ---------- bodies: smock, lab coat, judge robe, steel brace, glowing nails/dress ----------
OUTFITS.labcoat = { robe: '#f4f4ee', belt: '#f4f4ee' };
OUTFITS.judge = { robe: '#1e1c22', belt: '#1e1c22' };
OUTFITS.mourning = { robe: '#2a2630', belt: '#2a2630' };
const RG_OUTS = ['labcoat', 'judge', 'mourning'];
const _rgBody = body;
body = o => {
  const out = o.outfit, top = -300;
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, hw = 98 * thinK;
  const skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
  let s;
  if (!RG_OUTS.includes(out)) s = _rgBody(o);
  else {
    const def = OUTFITS[out], robe = o.robe || def.robe;
    s = _rgBody({ ...o, outfit: 'tunic', robe, belt: robe, sleeve: o.sleeve || robe });
    const hideBelt = rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, robe);
    const arms = arm([-sw + 8, top + 34], handPositions(o)[0], o.sleeve || robe, skin) + arm([sw - 8, top + 34], handPositions(o)[1], o.sleeve || robe, skin);
    if (out === 'labcoat') {
      s += hideBelt + path(`M-30,${top} L0,${top + 90} L30,${top}Z`, o.shirt || '#8aa0b8') + path(`M-8,${top + 14} L8,${top + 14} L10,${top + 80} L0,${top + 92} L-10,${top + 80}Z`, o.tie || '#3a3a5a');
      s += stroke(`M-30,${top} L-6,${top + 110} L-40,${top + 60} M30,${top} L6,${top + 110} L40,${top + 60}`, '#c8c8c0', 5) + stroke(`M0,${top + 100} L0,${-20}`, '#c8c8c0', 4);
      s += rect(34, top + 120, 40, 44, 'none', 'stroke="#c8c8c0" stroke-width="4"') + stroke(`M44,${top + 112} L44,${top + 134}`, '#3a5a9a', 5);
      if (o.leadApron) s += rect(-hw * .7, top + 90, hw * 1.4, 200, '#6e747c', 'rx="14" stroke="#3a3e44" stroke-width="6"') + stroke(`M${-sw * .6},${top + 90} L${-sw * .5},${top + 10} M${sw * .6},${top + 90} L${sw * .5},${top + 10}`, '#3a3e44', 8);
      s += arms;
    }
    if (out === 'judge' || out === 'mourning') {
      s += hideBelt;
      if (out === 'judge') s += path(`M-26,${top} L0,${top + 40} L26,${top}Z`, '#f4f4ee') + stroke(`M-10,${top + 30} L-14,${top + 80} M10,${top + 30} L14,${top + 80}`, '#f4f4ee', 10);
      else s += path(`M-26,${top} Q0,${top + 20} 26,${top} L20,${top + 40} L-20,${top + 40}Z`, '#4a4650') + circ(0, top + 46, 8, '#8a8a8a');
      s += arms;
    }
  }
  if (o.smock) s += rect(-hw * .6, top + 100, hw * 1.2, 190, '#f4f0e4', `rx="10" stroke="#c8c0aa" stroke-width="4"`) + rect(-hw * .2, top + 150, hw * .4, 44, 'none', 'stroke="#c8c0aa" stroke-width="4"');
  if (o.brace) { // steel back brace: bands + side rods over the dress
    const st = RG.steel, sd = RG.steelD;
    for (const yy of [top + 60, top + 150, top + 230]) s += rect(-sw - 14, yy, 2 * sw + 28, 20, st, `rx="6" stroke="${sd}" stroke-width="5"`);
    s += stroke(`M${-sw + 6},${top + 50} L${-sw + 10},${top + 260} M${sw - 6},${top + 50} L${sw - 10},${top + 260}`, sd, 10);
    for (const yy of [top + 70, top + 160, top + 240]) s += circ(0, yy, 6, '#d8dce0');
  }
  const bs = clamp(o.bodySpecks || 0);
  if (bs > 0) { const R = rng(31), t = o.t || 0; for (let i = 0; i < Math.round(30 * bs); i++) { const x = (R() - .5) * hw * 1.8, y = top + 20 + R() * 260, tw = .5 + .5 * Math.abs(Math.sin(t * 2.5 + i)); s += circ(x, y, 10, RG.glow, `opacity="${.3 * tw}"`) + circ(x, y, 4, RG.glowW, `opacity="${.9 * tw}"`); } }
  if (o.glowNails) { const [a, b] = handPositions(o); for (const [hx, hy] of [a, b]) { s += circ(hx, hy, 40, RG.glow, 'opacity=".22"'); for (let i = 0; i < 4; i++) s += ell(hx - 15 + i * 10, hy - 17 + Math.abs(i - 1.5) * 3, 5, 7, RG.glowW, `stroke="${RG.glow}" stroke-width="3"`); } }
  return s;
};

// ---------- held props ----------
const _rgProps = propsSvg;
propsSvg = (o, front) => {
  let s = _rgProps(o, front);
  if (!front) return s;
  const P = o.props || [], [h0, h1] = handPositions(o), t = o.t || 0;
  const mid = [(h0[0] + h1[0]) / 2, Math.min(h0[1], h1[1])];
  if (P.includes('brush')) {
    if (o.lip) s += rgBrushSvg(h1[0] + 40, h1[1] + 30, 30, -338, o.glowTip ?? 1); // pointing the brush between the lips
    else s += rgBrushSvg(h1[0] - 10, h1[1] + 20, h1[0] + (o.brushDX ?? -90), h1[1] + (o.brushDY ?? -130), o.glowTip ?? 1);
  }
  if (P.includes('dial')) s += rgDial(mid[0], mid[1] + 10, .34, { painted: o.painted ?? 6, t });
  if (P.includes('bag')) s += g(path('M-70,-40 L70,-40 L80,60 L-80,60Z', '#3a2418', 'stroke="#1a0e08" stroke-width="6"') + path('M-30,-40 Q0,-80 30,-40', 'none', 'stroke="#1a0e08" stroke-width="10"') + rect(-20, -6, 40, 20, '#c9a043') + (o.bagTxt ? RGTXT(0, 48, 26, '#c9a043', o.bagTxt) : ''), `translate(${h0[0]},${h0[1] + 60})`);
  if (P.includes('money')) s += g(rgMoney(.9), `translate(${h1[0]},${h1[1] - 30}) rotate(-10)`);
  if (P.includes('report')) s += rgPaper(h1[0] + 150, h1[1] - 150, .55, 6, [['REPORT', 46], ['RADIUM', 64, '#c9302c'], ['CAUSED', 52, '#c9302c'], ['THIS', 52, '#c9302c']], { rules: 2 });
  if (P.includes('tongs')) s += g(stroke('M0,0 L-6,-260 M0,0 L6,-260', '#5a6068', 10) + rect(-24, -330, 48, 80, '#e8f0f0', 'rx="10" stroke="#5a6068" stroke-width="5"') + rect(-18, -300, 36, 44, RG.glow) + rgGlow(0, -290, 50, 1, t), `translate(${h1[0]},${h1[1]}) rotate(${o.tongRot ?? 20})`);
  if (P.includes('check')) s += g(rgCheck(.6), `translate(${mid[0]},${mid[1] - 40})`);
  if (P.includes('gavel')) s += g(stroke('M0,0 L0,-120', '#6a3a1a', 14) + rect(-50, -160, 100, 50, '#7a4a2a', 'rx="10" stroke="#3a1a0a" stroke-width="5"'), `translate(${h1[0]},${h1[1]}) rotate(${o.gavelRot ?? -30})`);
  if (P.includes('bible')) s += g(rect(-60, -80, 120, 160, '#2a1a12', 'rx="8" stroke="#0e0804" stroke-width="5"') + stroke('M0,-50 L0,30 M-26,-20 L26,-20', '#c9a043', 8), `translate(${h1[0]},${h1[1] - 30})`);
  if (P.includes('geiger')) s += rgGeiger(mid[0] - 30, mid[1] - 30, .7, t, 1);
  if (P.includes('hanky')) s += g(path('M-40,-30 L40,-30 L30,40 L-34,34Z', '#f4f0e4', 'stroke="#c8c0aa" stroke-width="4"'), `translate(${h1[0]},${h1[1] - 10})`);
  return s;
};

// ---------- backgrounds ----------
function rgWindow(x, y, w, h, pane = '#cfe4ee', frame = '#5a4a3a') {
  let s = rect(x, y, w, h, pane, `stroke="${frame}" stroke-width="12"`);
  for (let i = 1; i < 3; i++) s += stroke(`M${x + i * w / 3},${y} L${x + i * w / 3},${y + h}`, frame, 7);
  for (let i = 1; i < 4; i++) s += stroke(`M${x},${y + i * h / 4} L${x + w},${y + i * h / 4}`, frame, 7);
  return s + path(`M${x + 20},${y + h - 20} L${x + w * .5},${y + 20} L${x + w * .7},${y + 20} L${x + w * .2 + 20},${y + h - 20}Z`, '#fff', 'opacity=".18"');
}
function rgLamp(x, y, t, on = true) { // hanging enamel factory lamp
  return stroke(`M${x},-200 L${x},${y - 40}`, '#2a2420', 6) + path(`M${x - 70},${y} L${x - 24},${y - 44} L${x + 24},${y - 44} L${x + 70},${y}Z`, '#3e5a4e', 'stroke="#1e2a24" stroke-width="5"') + (on ? ell(x, y + 4, 26, 12, '#fff3c4') + path(`M${x - 70},${y} L${x + 70},${y} L${x + 260},${y + 700} L${x - 260},${y + 700}Z`, '#fff3c4', 'opacity=".06"') : '');
}
function rgGirl(seed, o = {}) { // random dial painter
  const R = rng(seed * 11 + 5);
  const hairs = ['updo', 'bob', 'updo', 'buns'], cols = ['#5a3a22', '#2a1d17', '#8a5a2b', '#3b2a1e', '#a0522d'];
  const robes = ['#7a6aa0', '#5a7a9a', '#a0606a', '#6a8a6a', '#9a7a4a'];
  return { outfit: 'dress', pattern: 'none', hair: hairs[Math.floor(R() * 4)], hairColor: cols[Math.floor(R() * 5)], robe: robes[Math.floor(R() * 5)], collar: '#f4efe4', belt: '#f4efe4', smock: true, seed, ...o };
}
BG.rg_studio = (t, o = {}) => { // the dial-painting studio: big windows, long tables, rows of girls
  const dk = o.dark || 0;
  let s = rect(-200, -200, W + 400, H + 400, RG.cream);
  s += rect(-200, 880, W + 400, 420, '#8a6a4a') + rect(-200, 870, W + 400, 20, RG.woodD);
  for (let i = 0; i < 3; i++) s += rgWindow(-20 + i * 390, 180, 300, 560, dk ? '#1a2438' : '#cfe4ee');
  for (let i = 0; i < 3; i++) s += rgLamp(160 + i * 380, 860, t, !dk);
  if (o.sign !== false) s += rect(330, 60, 420, 90, '#2a2420', 'stroke="#c9a043" stroke-width="6"') + RGTXT(540, 125, 56, '#f4ecd8', 'U.S. RADIUM', 'letter-spacing="4"');
  if (o.rows !== false) {
    for (let i = 0; i < 7; i++) s += CharSvg({ ...rgGirl(i + 20), x: -40 + i * 190, y: 1260, s: .55, t: t + i, expr: ['neutral', 'happy', 'neutral', 'worried'][i % 4], pose: 'hold', props: ['brush'], shadow: false, bodySpecks: o.specks ?? .3 });
    s += rect(-200, 1130, W + 400, 30, RG.woodL, `stroke="${RG.woodD}" stroke-width="5"`) + rect(-200, 1160, W + 400, 300, RG.wood);
    for (let i = 0; i < 7; i++) s += circ(-40 + i * 190 + 60, 1124, 14, RG.glow) + circ(-40 + i * 190 + 60, 1124, 30, RG.glow, 'opacity=".25"');
  }
  s += rect(-200, 1460, W + 400, 700, '#6a5040');
  for (let i = 0; i < 8; i++) s += stroke(`M-200,${1500 + i * 60} L1300,${1500 + i * 60}`, '#4a3428', 4, 'opacity=".5"');
  if (dk) { // lights out: the room is dark but everything the paint touched glows
    s += rect(-200, -200, W + 400, H + 400, '#04070a', `opacity="${.88 * dk}"`);
    if (o.rows !== false) for (let i = 0; i < 7; i++) { const x = -40 + i * 190; s += rgGlow(x, 1060, 60, dk, t + i) + ell(x, 1060 + 30, 14, 7, RG.glowW, `opacity="${dk}"`) + rgGlow(x + 60, 1124, 40, dk, t); }
  }
  s += rgDust(t, o.dust ?? 24, 5, { op: (o.dustOp ?? .5) + dk * .5 });
  return s;
};
BG.rg_factory = (t, o = {}) => { // U.S. Radium Corporation, Orange, N.J.
  const n = !!o.night;
  let s = n ? sky([[0, '#0c1424'], [1, '#2a3450']]) : sky([[0, '#8ab0c8'], [.6, '#d8d0b0'], [1, '#e8d8b0']]);
  if (!n) s += cloud(200, 320, 1, '#f4ecd8') + cloud(860, 240, .8, '#f4ecd8'); else s += moon(840, 300, 80);
  for (let i = 0; i < 6; i++) s += ell(-60 + i * 240, 1080, 150, 120, n ? '#1a2a24' : '#6a8a5a');
  s += rect(780, 300, 90, 700, RG.brickD, 'stroke="#2a1008" stroke-width="6"') + rect(766, 284, 118, 30, '#4a4a4a');
  if (!n) { const R = rng(4); for (let i = 0; i < 6; i++) { const q = (t * .25 + R()) % 1; s += circ(825 + q * 120, 270 - q * 300, 30 + q * 60, '#8a8478', `opacity="${.5 * (1 - q)}"`); } }
  s += rgBricks(40, 640, 1000, 600, RG.brick, { bw: 44, bh: 18, mw: 2 }) + rect(40, 640, 1000, 600, 'none', `stroke="${RG.brickD}" stroke-width="8"`);
  s += path('M20,640 L80,580 L1000,580 L1060,640Z', '#4a5260', 'stroke="#2e343e" stroke-width="6"');
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) s += rgWindow(90 + i * 160, 700 + r * 250, 100, 170, n ? (i % 2 ? RG.glow : '#2a3450') : '#a8c0c8', '#e8dcbc');
  s += rect(160, 520, 760, 90, '#1e1c22', 'stroke="#c9a043" stroke-width="6"') + RGTXT(540, 588, 58, '#f4ecd8', 'U.S. RADIUM CORPORATION', 'letter-spacing="2"');
  s += rect(470, 1060, 140, 180, '#3a2418', 'stroke="#e8dcbc" stroke-width="8"');
  s += rect(-200, 1240, W + 400, 700, n ? '#2a2a30' : '#a8906a') + rect(-200, 1240, W + 400, 24, n ? '#3a3a44' : '#c8b088');
  if (n) s += rgGlow(600, 880, 300, .5, t);
  return s;
};
BG.rg_street = (t, o = {}) => { // Orange at night: rowhouses, a streetlamp
  let s = sky([[0, '#080c1a'], [.7, '#1a2034'], [1, '#2a2a3a']]);
  const R = rng(2); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 700, 2 + R() * 2, '#fff', `opacity="${.3 + .4 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += moon(200, 260, 80);
  for (let i = 0; i < 5; i++) { const hx = -120 + i * 290; s += rgBricks(hx, 760 + (i % 2) * 60, 270, 760, '#5a3028', { bw: 36, bh: 14, mw: 2 }) + rect(hx, 760 + (i % 2) * 60, 270, 760, 'none', 'stroke="#2a140e" stroke-width="5"') + path(`M${hx - 10},${760 + (i % 2) * 60} L${hx + 135},${660 + (i % 2) * 60} L${hx + 280},${760 + (i % 2) * 60}Z`, '#2a2a36') + rect(hx + 40, 900 + (i % 2) * 60, 70, 110, (i % 3) ? '#ffd36b' : '#1a2034', 'stroke="#e8dcbc" stroke-width="6"') + rect(hx + 160, 1280, 70, 240, '#2a1a14'); }
  s += rect(-200, 1520, W + 400, 60, '#5a5a60') + rect(-200, 1580, W + 400, 600, '#2e2e34');
  s += stroke('M940,1540 L940,1040', '#1e1e22', 16) + path('M900,1040 L980,1040 L960,980 L920,980Z', '#ffd36b', 'stroke="#1e1e22" stroke-width="6"') + circ(940, 1010, 140, '#ffd36b', 'opacity=".1"');
  s += rect(-200, -200, W + 400, H + 400, '#0a0e20', `opacity="${o.dark ?? .35}"`);
  return s;
};
BG.rg_lab = (t, o = {}) => { // company laboratory: tiles, shelves of bottles
  let s = rect(-200, -200, W + 400, H + 400, '#c8d8d0');
  for (let y = 0; y < 1500; y += 80) for (let x = -200; x < 1300; x += 80) s += rect(x, y, 80, 80, 'none', 'stroke="#a8bab0" stroke-width="3"');
  for (const sy of [360, 620]) { s += rect(-200, sy, W + 400, 22, RG.woodD); const R = rng(sy); for (let i = 0; i < 12; i++) { const bx = -60 + i * 100, bh = 60 + R() * 60, c = ['#8ac8a8', '#c8a86a', '#a8a8c8', RG.glow][Math.floor(R() * 4)]; s += rect(bx, sy - bh, 50, bh, c, 'rx="8" stroke="#3a3430" stroke-width="4" opacity=".9"') + rect(bx + 14, sy - bh - 20, 22, 22, '#5a4a3a'); if (c === RG.glow) s += rgGlow(bx + 25, sy - bh / 2, 40, .7, t); } }
  s += rect(-200, 1400, W + 400, 700, '#5a6a64');
  return s;
};
BG.rg_office = (t, o = {}) => { // wood-panelled office (company president / doctor)
  let s = rect(-200, -200, W + 400, H + 400, '#6a4630');
  for (let i = 0; i < 9; i++) s += rect(-160 + i * 170, 820, 130, 480, '#7a5238', 'stroke="#3a2414" stroke-width="5"');
  s += rect(-200, 760, W + 400, 40, '#3a2414');
  s += rgWindow(620, 180, 340, 480, o.night ? '#1a2438' : '#cfe4ee', '#3a2414');
  s += rect(110, 240, 300, 220, '#f4ecd4', 'stroke="#c9a043" stroke-width="14"') + RGTXT(260, 330, 40, RG.ink, o.frame || 'U.S. RADIUM') + RGTXT(260, 390, 30, '#8a7a5a', o.frame2 || 'EST. 1914');
  s += rect(-200, 1500, W + 400, 700, '#3a2a1e');
  s += rgrad('rgVig1', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]) + rect(-200, -200, W + 400, H + 400, 'url(#rgVig1)');
  return s;
};
function rgDesk(y, o = {}) { let s = rect(-200, y, W + 400, 40, RG.woodL, `stroke="${RG.woodD}" stroke-width="7"`) + rect(-200, y + 40, W + 400, H, '#5a3420', `stroke="${RG.woodD}" stroke-width="6"`); if (o.drawer !== undefined) { const dx = lerp(0, 0, 0); s += rect(560, y + 80, 420, 200, '#6a4028', `stroke="${RG.woodD}" stroke-width="6"`) + rect(730, y + 160, 80, 24, '#c9a043', 'rx="8"'); } return s; }
BG.rg_dentist = (t, o = {}) => { // 1920s dental office
  let s = rect(-200, -200, W + 400, H + 400, '#d8e4e4');
  s += rect(-200, 900, W + 400, 600, '#b8c8c8') + rect(-200, 880, W + 400, 24, '#8aa0a0');
  s += rgWindow(90, 200, 300, 460, '#cfe4ee', '#6a7a7a');
  s += stroke('M860,-200 L860,300 L700,420', '#5a6068', 14) + path('M640,400 L760,400 L740,470 L660,470Z', '#e8e8e0', 'stroke="#5a6068" stroke-width="6"') + ell(700, 480, 40, 14, '#fff8c8', 'opacity=".9"');
  s += rect(-200, 1500, W + 400, 700, '#6a7a7a');
  for (let i = 0; i < 9; i++) s += stroke(`M${-200 + i * 180},1500 L${-400 + i * 260},2000`, '#5a6a6a', 5);
  return s;
};
BG.rg_bedroom = (t, o = {}) => { // sickroom: flowered wallpaper, iron bed
  let s = rect(-200, -200, W + 400, H + 400, '#c8b89a');
  const R = rng(6); for (let r = 0; r < 12; r++) for (let i = 0; i < 9; i++) { const x = -100 + i * 150 + (r % 2) * 75, y = 40 + r * 120; s += circ(x, y, 14, '#b89a8a', 'opacity=".6"') + circ(x, y, 5, '#8a6a5a', 'opacity=".6"'); }
  s += rgWindow(640, 240, 300, 440, o.night ? '#1a2438' : '#cfdce0', '#5a4a3a');
  s += rect(-200, 1440, W + 400, 700, '#6a5040');
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#0a0e1a', `opacity="${o.dark}"`);
  return s;
};
function rgBed(y, s = 1) { // iron bed in front; quilt top edge at y
  return rect(-200, y, W + 400, 400, '#e8e0d0', 'stroke="#a89a80" stroke-width="6"') + rect(-200, y + 60, W + 400, 360, '#7a6aa0', 'stroke="#4a3a6a" stroke-width="6"') + stroke(`M-200,${y + 60} L1300,${y + 60}`, '#f4f0e4', 14)
    + stroke(`M-40,${y - 260} L-40,${y + 400} M1120,${y - 260} L1120,${y + 400}`, '#2a2a30', 18) + stroke(`M-40,${y - 200} L1120,${y - 200}`, '#2a2a30', 12);
}
BG.rg_court = (t, o = {}) => { // courtroom, 1928
  let s = rect(-200, -200, W + 400, H + 400, '#7a5238');
  for (let i = 0; i < 8; i++) s += rect(-140 + i * 180, 120, 140, 700, '#8a6244', 'stroke="#4a2a16" stroke-width="6"');
  s += rect(-200, 840, W + 400, 30, '#4a2a16');
  s += g(stroke('M0,0 L0,-600', '#c9a043', 10) + rect(0, -600, 220, 140, '#f4f0e4') + [0, 1, 2, 3].map(i => rect(0, -600 + i * 35 + 17, 220, 17, '#c81e28')).join('') + rect(0, -600, 90, 70, '#2a3a7a'), 'translate(900,840)');
  s += rect(-200, 1400, W + 400, 700, '#4a3020');
  return s;
};
function rgBench(y) { // judge's bench in front of the judge
  return rect(60, y, 960, 50, RG.woodL, `stroke="${RG.woodD}" stroke-width="7"`) + rect(80, y + 50, 920, 500, '#6a4028', `stroke="${RG.woodD}" stroke-width="7"`) + [0, 1, 2].map(i => rect(130 + i * 290, y + 110, 240, 300, 'none', `stroke="${RG.woodD}" stroke-width="6"`)).join('');
}
BG.rg_grave = (t, o = {}) => { // graveyard cross-section: headstone above, glowing coffin below
  const surf = o.surf ?? 1000, day = !!o.day;
  let s = day ? sky([[0, '#8ab8e0'], [1, '#d8ecf0']]) : sky([[0, '#060a16'], [.7, '#121a30'], [1, '#1e2640']]);
  if (!day) { const R = rng(9); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * (surf - 200), 2 + R() * 2, '#fff', `opacity="${.3 + .4 * Math.abs(Math.sin(t * 2 + i))}"`); s += moon(860, 260, 90); }
  else s += cloud(220, 260, 1, '#fff') + cloud(860, 360, .8, '#fff');
  for (let i = 0; i < 6; i++) s += ell(-80 + i * 250, surf - 30, 170, 150, day ? '#5a8a4a' : '#0e1a18');
  for (let i = 0; i < 5; i++) if (i !== 2) s += rgGrave(-40 + i * 280, surf - 10, .5, ['', '', ''], { col: day ? '#a8aca8' : '#4a5058' });
  for (let i = 0; i < 14; i++) s += stroke(`M${-100 + i * 100},${surf - 40} L${-100 + i * 100},${surf - 170}`, day ? '#3a3a3a' : '#0a0a10', 8) + path(`M${-112 + i * 100},${surf - 170} L${-100 + i * 100},${surf - 200} L${-88 + i * 100},${surf - 170}Z`, day ? '#3a3a3a' : '#0a0a10');
  s += stroke(`M-200,${surf - 70} L1300,${surf - 70} M-200,${surf - 150} L1300,${surf - 150}`, day ? '#3a3a3a' : '#0a0a10', 7);
  s += rect(-200, surf - 20, W + 400, 40, day ? '#6aa04a' : '#1e3a2a');
  s += rect(-200, surf + 20, W + 400, H, day ? '#6b4a30' : '#2a1a12') + rect(-200, surf + 20, W + 400, 30, day ? '#5a3a22' : '#1a0e08');
  const R = rng(7); for (let i = 0; i < 30; i++) s += ell(R() * W, surf + 100 + R() * (H - surf), 10 + R() * 14, 7 + R() * 8, day ? '#5a3a22' : '#1a0e08', 'opacity=".8"');
  if (o.coffin !== false) s += rgCoffin(540, o.cy ?? (surf + 520), o.cs ?? 1, t, o.glow ?? 0);
  if (o.stone !== false) s += rgGrave(540, surf + 4, o.gs ?? .9, undefined, { col: day ? '#b8bcb8' : '#7a8088', stamp: o.stamp, stampK: o.stampK });
  if (!day && (o.glow || 0) > 0) s += rgDust(t, 16, 8, { y0: surf + 100, y1: H, op: o.glow * .6 });
  return s;
};
BG.rg_dark = (t, o = {}) => { // pitch-black room, one cold window
  let s = rect(-200, -200, W + 400, H + 400, '#05070c');
  s += rect(700, 340, 220, 280, '#121a2c', 'stroke="#030407" stroke-width="12"') + stroke('M810,340 L810,620 M700,480 L920,480', '#030407', 8) + circ(870, 400, 14, '#f7f1d0', 'opacity=".5"');
  s += path('M700,620 L920,620 L1120,1500 L420,1500Z', '#8aa0d0', 'opacity=".035"');
  s += rect(-200, 1560, W + 400, 600, '#080a10');
  if (o.dust) s += rgDust(t, o.dust, 12, { op: .6 });
  return s;
};

// =====================================================================
// CAST
// =====================================================================
const GRACE = { outfit: 'dress', pattern: 'none', hair: 'updo', hairColor: '#4a2e1e', robe: '#5a7aa8', collar: '#f4efe4', belt: '#f4efe4', skin: '#e2b98c', smock: true, seed: 1 };
const GRACE_DARK = { ...GRACE, skin: '#2e3a36', robe: '#141c1c', collar: '#1e2828', belt: '#1e2828', hairColor: '#0a0e0e', smock: false, noBlush: true, shadow: false, glow: 1, specks: .8, bodySpecks: .8, glowNails: true };
const GRACE_SICK = { ...GRACE, skin: '#cfb08e', thin: .45, smock: false, robe: '#6a7a98' };
const BOSS = { outfit: 'suit', hair: 'short', hairColor: '#3a2a1e', beard: 'stache', robe: '#3a3430', expr: 'smug' };
const CHEMIST = { outfit: 'labcoat', hair: 'short', hairColor: '#5a4a3a', goggles: true, leadApron: true, expr: 'neutral' };
const DOCTOR = { outfit: 'suit', hair: 'short', hairColor: '#8a8478', glasses: true, beard: 'stache', robe: '#2a2e3a', expr: 'smug' };
const DENTIST = { outfit: 'labcoat', hair: 'short', hairColor: '#2a1d17', glasses: true, shirt: '#f4f4ee', tie: '#7a2a2a', expr: 'worried' };
const JUDGE = { outfit: 'judge', hair: 'short', hairColor: '#cfcac0', glasses: true, expr: 'neutral' };
const LAWYER = { outfit: 'suit', hair: 'short', hairColor: '#1e1a1c', robe: '#24242c', expr: 'smug' };
const CLERK = { outfit: 'suit', hair: 'short', hairColor: '#5a3a22', robe: '#3a4a5a', expr: 'neutral' };
const MOLLIE = { ...rgGirl(9), hair: 'bob', hairColor: '#2a1d17', robe: '#a0606a' };
const TECH = { outfit: 'labcoat', hair: 'bob', hairColor: '#3a2a1e', shirt: '#5a8ab8', tie: '#5a8ab8', skin: '#c89a6a', expr: 'worried' };

window.STORY = {
  title: 'The Radium Girl',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: GRACE, dark: GRACE_DARK, sick: GRACE_SICK, boss: BOSS, chemist: CHEMIST, doctor: DOCTOR, doctor2: { ...DOCTOR, hairColor: '#2a1d17', beard: null, robe: '#3a3430', glasses: false },
    dentist: DENTIST, judge: JUDGE, lawyer: LAWYER, clerk: CLERK, mollie: MOLLIE, tech: TECH,
    g1: { ...rgGirl(1), ...GRACE_DARK, hair: 'bob', hairColor: '#0a0e0e', seed: 3 }, g2: { ...GRACE_DARK, hair: 'buns', seed: 5 },
    w1: rgGirl(2), w2: rgGirl(4),
  },
  captions: {
    skip: ['The Radium Girl'],
    red: ['you have to live one', 'so cooked', 'glowing in the dark', 'falling out', "who's paying him", 'radium', 'Lip, dip, paint', 'with your lips', 'back in your mouth', 'never stop', 'Your lungs', 'like a ghost', 'their teeth', 'cheeks rosy', 'lead shields', 'never heals', 'crumble', 'steel brace', "you're fine", 'syphilis', 'Same lie', 'They bury it', 'lift your arm', 'waiting for you to die', 'thirty-four', 'still glowing', 'radioactive', 'thousand years', 'Radium Girls'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Radium Girl-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE RADIUM GIRL', halo: true, bg: '#6e1a1a', char: { ...GRACE, pose: 'hold', props: ['brush'], expr: 'scared', glow: .6, specks: .5 } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE MATCH GIRL', char: { outfit: 'dress', pattern: 'none', hair: 'bob', hairColor: '#5a3a22', robe: '#4a5260', collar: '#cfc3aa', belt: '#cfc3aa', expr: 'sick', thin: .2 } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE SIN EATER', char: { outfit: 'rags', hair: 'shaggy', hairColor: '#3b2a1e', expr: 'grimace', robe: '#5a5048' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe: '#e8e0c8', robe2: '#8a6a3a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Radium Girl-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => rgGlow(540, 800, 330, .8, t),
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['brush'], expr: 'scared', glow: .5, specks: .5,
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE RADIUM', 'GIRL'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're glowing in the dark", bg: 'rg_dark', bgo: { dust: 14 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.1, oy: 1000 },
      actors: [{ id: 'dark', x: 540, y: 1700, s: 1.5, expr: 'worried', glow: 0, specks: .2, bodySpecks: .2, glowNails: false,
        keys: [{ at: 'glowing', glow: 1, specks: .9, bodySpecks: .9, glowNails: true }, { at: 'dark', expr: 'scared' }] }],
      sfx: [{ at: 'glowing', name: 'sparkle', gain: -4 }, { at: 'dark', name: 'riser', gain: -10 }],
    },
    { at: 'And your teeth are falling out', bg: 'rg_dark',
      cam: { s0: 1.3, s1: 1.4, oy: 900 },
      actors: [{ id: 'dark', x: 540, y: 1880, s: 1.6, expr: 'scared', keys: [{ at: 'falling', gap: true, expr: 'grimace' }, { at: 'falling', fx: 'shake', dur: .4, amp: 10 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('falling'); if (t < t0) return ''; const q = clamp((t - t0) / .9); return g(rgGlow(0, 0, 40, 1, t) + path('M-16,-20 Q0,-30 16,-20 Q20,0 10,10 L8,28 L2,14 L-2,14 L-8,28 L-10,10 Q-20,0 -16,-20Z', RG.glowW, `stroke="${RG.glowD}" stroke-width="4"`), `translate(${560 + q * 60},${1880 - 1.6 * 330 + q * q * 600}) rotate(${q * 300}) scale(1.6)`); },
      sfx: [{ at: 'falling', name: 'pop_hi', gain: -4 }, { at: 'out', name: 'thud', gain: -8 }],
    },
    { at: 'Your doctor says', bg: 'rg_office', bgo: { frame: 'DR. OF', frame2: 'MEDICINE' },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'sick', x: 250, y: 1860, s: 1.3, expr: 'sick', gap: true, bandage: true, z: 1 },
        { id: 'doctor', x: 780, y: 1820, s: 1.35, expr: 'happy', talk: true, pose: 'hold', props: ['bag'], z: 2, keys: [{ at: 'healthy$', talk: false, expr: 'smug' }] }],
      overlays: [{ type: 'bubble', at: 'perfectly', text: 'PERFECTLY<br>HEALTHY!', x: 760, y: 760 }],
      sfx: [{ at: 'healthy', name: 'ding', gain: -6 }],
    },
    { at: "But who's paying him", bg: 'rg_office',
      cam: { s0: 1.15, s1: 1.22, oy: 1250 },
      actors: [
        { id: 'boss', x: 300, y: 1860, s: 1.35, expr: 'smug', pose: 'hold', z: 1, keys: [{ at: 'paying', hands: [[-90, -125], [180, -200]] }] },
        { id: 'doctor', x: 790, y: 1850, s: 1.35, expr: 'smug', pose: 'hold', props: ['bag'], look: -1, z: 2, keys: [{ at: 'him', expr: 'happy' }, { at: 'him', fx: 'hop', dur: .3, amp: 25 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('paying'); if (t < t0) return ''; const q = Ease.out(clamp((t - t0) / .5)); let s = ''; for (let i = 0; i < 3; i++) s += g(rgMoney(.8), `translate(${lerp(560, 760, q) + i * 14},${lerp(1590, 1400, q) - i * 22}) rotate(${-10 + i * 8})`); return s; },
      sfx: [{ at: 'paying', name: 'pop', gain: -4 }, { at: 'him', name: 'uhoh', gain: -6 }],
    },

    // ---------------- 1917 ----------------
    { at: 'New Jersey', bg: 'rg_factory', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      overlays: [{ type: 'location', title: 'NEW JERSEY', sub: '1917', y: 170 }],
    },
    { at: "You're eighteen", bg: 'rg_studio',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.45, expr: 'happy', pose: 'hold', props: ['dial'], painted: 4, keys: [{ at: 'soldiers', fx: 'hop', dur: .3, amp: 25 }] }],
      front: (t) => rgTable(1620, t),
      overlays: [{ type: 'label', at: 'eighteen', text: 'AGE 18', size: 140, y: 170 }],
      sfx: [{ at: 'glowing', name: 'sparkle', gain: -8 }],
    },
    { at: 'The paint is made with radium', bg: 'rg_studio', bgo: { rows: false, dust: 10 },
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      back: (t) => rgGlow(540, 1100, 360, .6, t),
      front: (t, lt, sh) => rgCrucible(540, 1180, 3.4, t) + (t > sh.R('miracle') ? particles(t, 'sparkles', 24, 7) : ''),
      overlays: [{ type: 'poster', at: 'miracle', lines: [['RADIUM', 'y'], ['MIRACLE!', 'w']], y: 130 }],
      sfx: [{ at: 'radium', name: 'sparkle', gain: -4 }, { at: 'miracle', name: 'fanfare', gain: -10 }],
      capY: 1640,
    },
    { at: "There's one rule", bg: 'rg_studio',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'boss', x: 800, y: 1820, s: 1.3, expr: 'happy', pose: 'point', z: 1 },
        { id: 'hero', x: 300, y: 1860, s: 1.35, expr: 'neutral', pose: 'hold', props: ['brush'], z: 2, keys: [{ at: 'Lip', expr: 'worried' }] }],
      overlays: [{ type: 'poster', at: 'Lip', lines: [['LIP. DIP.', 'w'], ['PAINT.', 'y']], y: 130 }],
      sfx: [{ at: 'Lip', name: 'pop' }, { at: 'dip', name: 'pop' }, { at: 'paint$', name: 'pop_hi' }],
    },
    { at: 'Point the brush with your lips', bg: 'rg_studio', bgo: { rows: false },
      cam: { s0: 1.35, s1: 1.45, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.6, expr: 'neutral', lip: true, props: ['brush'], hands: [[-60, -140], [110, -270]], glowTip: 1, keys: [{ at: 'lips', glow: .5 }] }],
      sfx: [{ at: 'lips', name: 'squish', gain: -8 }],
    },
    { at: 'Dip it in the glow', bg: 'rg_studio', bgo: { rows: false, dust: 8 },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => rgDial(560, 980, 1.5, { painted: t < sh.R('Paint') ? 0 : Math.min(12, Math.floor((t - sh.R('Paint')) * 10)), t }),
      front: (t, lt, sh) => { const tp = sh.R('Paint'); if (t < tp) { const q = Ease.inOut(clamp((t - sh.t0) / .6)); return rgCrucible(220, 1640, 2.2, t) + rgBrushSvg(520, 1100 + 200 * (1 - q), 260, 1540 - 80 * Math.sin(q * 3.14), 1); } const k = Math.min(12, Math.floor((t - tp) * 10) + 1), a = k / 12 * Math.PI * 2 - Math.PI / 2; const tx = 560 + Math.cos(a) * 255, ty = 980 + Math.sin(a) * 255; return rgCrucible(220, 1640, 2.2, t) + rgBrushSvg(tx + 260, ty + 420, tx, ty, 1); },
      sfx: [{ at: 'Dip', name: 'squish', gain: -6 }, { at: 'glow', name: 'sparkle', gain: -6 }, { at: 'tiny', name: 'pop_hi', gain: -6 }],
      capY: 1750,
    },
    { at: 'Then back in your mouth', bg: 'rg_studio', bgo: { rows: false },
      cam: { s0: 1.3, s1: 1.36, oy: 900 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.6, expr: 'worried', lip: true, props: ['brush'], hands: [[-60, -140], [110, -270]], glow: .6, specks: .2 }],
      front: (t, lt, sh) => rgCount(t, sh.R('Hundreds'), 1.3, 1, 300, 540, 360, 1, '×', '', '#FFD21F'),
      sfx: [{ at: 'mouth', name: 'squish', gain: -6 }, { at: 'Hundreds', name: 'tick', gain: -4 }, { at: 'times', name: 'tick', gain: -4 }, { at: 'day', name: 'ding', gain: -6 }],
    },
    { at: 'Paid by the dial', bg: 'rg_studio',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.45, expr: 'worried', pose: 'hold', props: ['dial'], painted: 9, specks: .3, keys: [{ at: 'never stop', fx: 'shiver', dur: 1.2, amp: 6 }, { at: 'never stop', expr: 'grimace' }] }],
      front: (t, lt, sh) => { let s = rgTable(1620, t, { litN: 5 }); const k = Ease.back(clamp((t - sh.R('dial')) / .3)); for (let i = 0; i < 3; i++) s += g(rgCoin(.9 * k), `translate(${150 + i * 70},${1560 - (i % 2) * 18})`); return s; },
      overlays: [{ type: 'label', at: 'dial', text: 'PER DIAL', size: 130, y: 170 }],
      sfx: [{ at: 'dial', name: 'pop', gain: -4 }, { at: 'never', name: 'tick', gain: -4 }, { at: 'stop', name: 'tick', gain: -4 }],
    },
    { at: 'The dust gets everywhere', bg: 'rg_studio', bgo: { dust: 60, dustOp: 1 },
      cam: { s0: 1.15, s1: 1.25, oy: 1150 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.5, expr: 'neutral', specks: .2, bodySpecks: 0,
        keys: [{ at: 'hair', specks: .9 }, { at: 'dress', bodySpecks: 1 }, { at: 'lungs', expr: 'sick' }, { at: 'lungs', fx: 'shake', dur: .5, amp: 8 }] }],
      front: (t) => rgDust(t, 30, 21, { op: 1 }),
      sfx: [{ at: 'hair', name: 'sparkle', gain: -8 }, { at: 'dress', name: 'sparkle', gain: -8 }, { at: 'lungs', name: 'uhoh', gain: -8 }],
    },
    { at: 'You walk home glowing', bg: 'rg_street', music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'dark', x: 180, y: 1760, s: 1.2, expr: 'neutral', keys: [{ at: 0, x: 860, dur: 2.4, ease: 'linear' }] }],
      sfx: [{ at: 'ghost', name: 'riser', gain: -10 }],
    },
    { at: 'The girls paint their nails', bg: 'rg_studio', bgo: { dark: 1, rows: true, specks: .8 }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'g1', x: 230, y: 1840, s: 1.2, expr: 'happy', pose: 'hips', glowNails: true, z: 1, keys: [{ at: 'teeth', glowTeeth: 1 }, { at: 'fun', fx: 'hop', dur: .35, amp: 35 }] },
        { id: 'g2', x: 850, y: 1840, s: 1.2, expr: 'happy', pose: 'wave', glowNails: true, z: 1, keys: [{ at: 'teeth', glowTeeth: 1 }, { at: 'fun', fx: 'hop', dur: .35, amp: 35 }] },
        { id: 'dark', x: 540, y: 1880, s: 1.4, expr: 'happy', pose: 'armsUp', z: 2, keys: [{ at: 'teeth', glowTeeth: 1 }, { at: 'fun', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'nails', name: 'sparkle', gain: -6 }, { at: 'teeth', name: 'pop_hi', gain: -4 }, { at: 'fun', name: 'sparkle', gain: -6 }],
    },
    { at: 'You ask, is this safe', bg: 'rg_studio',
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [
        { id: 'hero', x: 260, y: 1860, s: 1.35, expr: 'worried', look: 1, talk: true, specks: .5, z: 2, keys: [{ at: 'safe$', talk: false }, { at: 'rosy', blushBig: true, expr: 'happy' }] },
        { id: 'boss', x: 800, y: 1840, s: 1.35, expr: 'happy', pose: 'hips', look: -1, z: 1, keys: [{ at: 'laughs', fx: 'nod', dur: .8 }, { at: 'make', talk: true }, { at: 'rosy$', talk: false, expr: 'smug' }] }],
      overlays: [{ type: 'bubble', at: 'is this', until: 'boss', text: 'IS THIS<br>SAFE?', x: 300, y: 820 }, { type: 'bubble', at: 'make', text: 'ROSY<br>CHEEKS!', x: 790, y: 820 }],
      sfx: [{ at: 'laughs', name: 'pop', gain: -6 }, { at: 'rosy', name: 'sparkle', gain: -6 }],
    },
    { at: 'Meanwhile, the chemists', bg: 'rg_lab', trans: 'whip', music: 'dark',
      cam: { s0: 1.05, s1: 1.12, oy: 1200 },
      actors: [{ id: 'chemist', x: 620, y: 1800, s: 1.4, pose: 'hold', props: ['tongs'], hands: [[-90, -125], [220, -200]], tongRot: 30, keys: [{ at: 'tongs', fx: 'nod', dur: .5 }] }],
      front: (t, lt, sh) => rgShield(320, 1860, 1.3 * Ease.back(clamp((t - sh.R('shields')) / .3))),
      sfx: [{ at: 'lead', name: 'thud', gain: -4 }, { at: 'tongs', name: 'reveal_hit', gain: -8 }],
      capY: 1050,
    },

    // ---------------- THE BODY BREAKS ----------------
    { at: 'Then a tooth aches', bg: 'rg_studio', bgo: { rows: false },
      cam: { s0: 1.3, s1: 1.38, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.6, expr: 'worried', specks: .5, pose: 'cover', hands: [[-90, -125], [90, -300]], keys: [{ at: 'aches', expr: 'grimace' }, { at: 'aches', fx: 'shake', dur: .4, amp: 10 }] }],
      sfx: [{ at: 'aches', name: 'thud', gain: -6 }],
    },
    { at: 'The dentist pulls it', bg: 'rg_dentist',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'hero', x: 330, y: 1860, s: 1.3, expr: 'scared', pose: 'hold', hands: [[-90, -125], [90, -180]], z: 1, keys: [{ at: 'pulls', expr: 'grimace', gap: true }, { at: 'pulls', fx: 'shake', dur: .4, amp: 12 }] },
        { id: 'dentist', x: 800, y: 1840, s: 1.35, pose: 'hold', z: 2, expr: 'neutral', keys: [{ at: 'pulls', hands: [[-90, -125], [-140, -330]] }] }],
      shakes: [{ at: 'pulls', amp: 14, dur: .3 }],
      sfx: [{ at: 'pulls', name: 'pop_hi', gain: -2 }],
    },
    { at: 'The hole never heals', bg: 'rg_dentist',
      cam: { s0: 1.3, s1: 1.4, oy: 950 },
      actors: [{ id: 'sick', x: 540, y: 1900, s: 1.6, expr: 'sad', thin: .3, gap: true, tears: true, pose: 'cover', hands: [[-90, -125], [90, -300]] }],
      overlays: [{ type: 'label', at: 'never', text: 'NEVER HEALS', size: 120, y: 170 }],
      sfx: [{ at: 'never', name: 'sad', gain: -6 }],
    },
    { at: 'Your jaw starts to crumble', bg: 'rg_bedroom',
      cam: { s0: 1.3, s1: 1.42, oy: 950 },
      actors: [{ id: 'sick', x: 540, y: 1900, s: 1.6, expr: 'sick', bandage: true, thin: .5, tears: true, keys: [{ at: 'crumble', fx: 'shake', dur: .5, amp: 12 }] }],
      shakes: [{ at: 'crumble', amp: 12, dur: .35 }],
      sfx: [{ at: 'crumble', name: 'thud', gain: -2 }],
      capY: 1750,
    },
    { at: 'Your back gives out', bg: 'rg_bedroom',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [{ id: 'sick', x: 540, y: 1820, s: 1.5, expr: 'grimace', bandage: true, thin: .55, rot: 0,
        keys: [{ at: 'gives out', rot: 12, dur: .3, ease: 'out' }, { at: 'You live', rot: 0, dur: .3 }, { at: 'steel', brace: true, expr: 'sad' }, { at: 'steel', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'gives', name: 'thud', gain: -4 }, { at: 'steel', name: 'slash', gain: -6 }, { at: 'brace', name: 'thud', gain: -6 }],
    },
    { at: 'The company sends its own doctors', bg: 'rg_bedroom',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'doctor', x: 220, y: 1820, s: 1.25, expr: 'smug', pose: 'hold', props: ['bag'], bagTxt: 'U.S.R.C.', z: 1, keys: [{ at: 'fine', talk: true }, { at: 'fine$', talk: false }, { at: 'fine', fx: 'nod', dur: .5 }] },
        { id: 'doctor2', x: 860, y: 1820, s: 1.25, expr: 'smug', pose: 'hold', props: ['bag'], bagTxt: 'U.S.R.C.', z: 1, keys: [{ at: 'fine', fx: 'nod', dur: .5 }] },
        { id: 'sick', x: 540, y: 1880, s: 1.4, expr: 'sick', bandage: true, brace: true, thin: .55, z: 2 }],
      overlays: [{ type: 'bubble', at: "you're fine", text: "YOU'RE<br>FINE!", x: 250, y: 820 }],
      sfx: [{ at: 'doctors', name: 'thud', gain: -8 }, { at: 'fine', name: 'ding', gain: -6 }],
    },
    { at: 'Your friend Mollie dies', bg: 'rg_grave', bgo: { day: true, coffin: false, stone: false, surf: 1250 },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      back: (t) => rgGrave(540, 1254, .9, ['MOLLIE', '', 'AGE 24'], { col: '#b8bcb8' }),
      actors: [{ id: 'sick', x: 300, y: 1860, s: 1.25, outfit: 'mourning', robe: '#2a2630', expr: 'sad', bandage: true, tears: true, thin: .55, pose: 'hold', props: ['hanky'] }],
      overlays: [{ type: 'label', at: 'twenty-four', text: 'AGE 24', size: 130, y: 170 }],
      sfx: [{ at: 'dies', name: 'sad', gain: -4 }],
    },
    { at: 'Her doctor says syphilis', bg: 'rg_office', bgo: { frame: 'DR. OF', frame2: 'MEDICINE' },
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt, sh) => rgPaper(540, 1050, 1.8, -3, [['DEATH', 50], ['CERTIFICATE', 50], ['MOLLIE M.', 44, '#5a4a3a']]) + rgStamp(540, 1240, t, sh.R('syphilis'), 'SYPHILIS', -10, .85),
      sfx: [{ at: 'syphilis', name: 'thud', gain: -2 }, { at: 'syphilis$', name: 'uhoh', gain: -8 }],
      capY: 1750,
    },
    { at: 'More girls die', bg: 'rg_grave', bgo: { coffin: false, stone: false, surf: 1250 },
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      front: (t, lt, sh) => { let s = ''; const ts = sh.R('Same'); for (let i = 0; i < 4; i++) { const t0 = sh.t0 + .12 + i * .22, k = Ease.back(clamp((t - t0) / .3)); if (k <= 0) continue; s += rgGrave(150 + i * 260, 1260 + (i % 2) * 90, .62 * k, ['', '', ''], { col: '#7a8088', stamp: t > ts + i * .12 ? 'SYPHILIS' : null, stampK: clamp((t - ts - i * .12) / .15) }); } return s; },
      sfx: [{ at: 'girls', name: 'thud', gain: -6 }, { at: 'die', name: 'thud', gain: -6 }, { at: 'Same', name: 'thud', gain: -3 }, { at: 'lie', name: 'thud', gain: -3 }],
      capY: 1750,
    },
    { at: "The company's own study", bg: 'rg_office', bgo: { night: true },
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [{ id: 'boss', x: 540, y: 1840, s: 1.45, expr: 'neutral', pose: 'hold', props: ['report'], keys: [{ at: 'radium', expr: 'shocked' }, { at: 'bury', expr: 'smug', props: [] }] }],
      front: (t, lt, sh) => { let s = rgDesk(1620, { drawer: 1 }); const tb = sh.R('bury'); if (t > tb) { const q = Ease.inOut(clamp((t - tb) / .4)); s += rgPaper(770, lerp(1100, 1700, q), .62 * (1 - q * .6), -4, [['REPORT', 46], ['RADIUM', 64, '#c9302c']], { rules: 2 }); s += rect(560, 1700, 420, 200, '#6a4028', `stroke="${RG.woodD}" stroke-width="6"`) + rect(730, 1780, 80, 24, '#c9a043', 'rx="8"'); } return s + rgStamp(540, 560, t, tb + .35, 'HIDDEN', -8, .9); },
      sfx: [{ at: 'radium', name: 'reveal_hit', gain: -6 }, { at: 'bury', name: 'whoosh', gain: -4 }, { at: 'bury$', name: 'thud', gain: -2 }],
    },

    // ---------------- COURT ----------------
    { at: 'So you sue', bg: 'rg_court', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [{ id: 'judge', x: 540, y: 1500, s: 1.1, pose: 'hold', props: ['gavel'], hands: [[-90, -125], [150, -240]], keys: [{ at: 'sue', gavelRot: 40, dur: .15 }] }],
      front: (t) => rgBench(1200),
      shakes: [{ at: 'sue', amp: 12, dur: .25 }],
      sfx: [{ at: 'sue', name: 'thud', gain: -2 }],
      capY: 1640,
    },
    { at: 'But in court', bg: 'rg_court',
      cam: { s0: 1.15, s1: 1.22, oy: 1250 },
      actors: [
        { id: 'clerk', x: 830, y: 1820, s: 1.3, expr: 'neutral', pose: 'hold', props: ['bible'], hands: [[-90, -125], [-60, -190]], z: 1 },
        { id: 'sick', x: 330, y: 1880, s: 1.4, expr: 'grimace', bandage: true, brace: true, thin: .65, z: 2, hands: [[-90, -125], [95, -135]],
          keys: [{ at: 'lift', hands: [[-90, -125], [130, -190]], dur: .7 }, { at: 'arm', fx: 'shiver', dur: 1.2, amp: 5 }, { at: 'oath', hands: [[-90, -125], [95, -135]], dur: .4 }, { at: 'oath', expr: 'sad', tears: true }] }],
      sfx: [{ at: 'lift', name: 'riser', gain: -10 }, { at: 'oath', name: 'sad', gain: -4 }],
      capY: 1750,
    },
    { at: 'The company stalls', bg: 'rg_court',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'boss', x: 300, y: 1820, s: 1.3, expr: 'smug', pose: 'hips', z: 1 },
        { id: 'lawyer', x: 780, y: 1820, s: 1.3, expr: 'smug', pose: 'hips', z: 1, keys: [{ at: 'die', fx: 'nod', dur: .5 }] }],
      front: (t, lt, sh) => rgClock(540, 620, 1.2, t, 6),
      sfx: [{ at: 'stalls', name: 'tick', gain: -4 }, { at: 'waiting', name: 'tick', gain: -4 }, { at: 'die', name: 'uhoh', gain: -6 }],
    },
    { at: 'You settle', bg: 'rg_bedroom',
      cam: { s0: 1.1, s1: 1.16, oy: 1250 },
      actors: [{ id: 'sick', x: 540, y: 1880, s: 1.45, expr: 'sad', bandage: true, brace: true, thin: .7, pose: 'hold', props: ['check'] }],
      sfx: [{ at: 'settle', name: 'ding', gain: -6 }],
    },
    { at: 'Five years later', bg: 'rg_bedroom', bgo: { night: true, dark: .4 }, music: null,
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [{ id: 'sick', x: 540, y: 1560, s: 1.2, expr: 'sleep', bandage: true, thin: .85, pose: 'seated', keys: [{ at: 'dead', expr: 'dead' }] }],
      front: (t) => rgBed(1500),
      overlays: [{ type: 'label', at: 'Five', text: '1933', size: 140, y: 170 }, { type: 'label', at: 'thirty-four', text: 'AGE 34', size: 110, y: 340 }],
      sfx: [{ at: 'dead', name: 'gong', gain: -8 }],
    },

    // ---------------- TWIST ----------------
    { at: "But you're still glowing", bg: 'rg_grave', bgo: { glow: 0, surf: 900, cy: 1500 }, music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      back: (t, lt, sh) => { const k = clamp((t - sh.R('glowing')) / .6); return k > 0 ? rgCoffin(540, 1500, 1, t, k) : ''; },
      sfx: [{ at: 'glowing', name: 'riser', gain: -8 }, { at: 'glowing$', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'Your bones are radioactive', bg: 'rg_grave', bgo: { day: true, glow: 1, surf: 900, cy: 1500 },
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      actors: [{ id: 'tech', x: 860, y: 880, s: .95, expr: 'worried', pose: 'hold', props: ['geiger'], keys: [{ at: 'radioactive', expr: 'shocked' }] }],
      back: (t) => rgCoffin(540, 1500, 1, t, 1),
      sfx: [{ at: 'radioactive', name: 'tick', gain: -2 }, { at: 'radioactive+0.2', name: 'tick', gain: -3 }, { at: 'radioactive+0.35', name: 'tick', gain: -3 }, { at: 'grave', name: 'tick', gain: -2 }],
    },
    { at: 'For another thousand years', bg: 'rg_grave', bgo: { glow: 1, surf: 900, cy: 1500 },
      cam: { s0: 1.05, s1: 1.15, oy: 1300 },
      front: (t, lt, sh) => rgCount(t, sh.R('another'), 1.2, 1933, 2933, 540, 400, 1, '', '', '#b6ff7a'),
      sfx: [{ at: 'thousand', name: 'tick', gain: -4 }, { at: 'years', name: 'boom', gain: -8 }],
      capY: 1750,
    },
    { at: 'This is based on a true story', bg: 'rg_dark', bgo: { dust: 30 },
      cam: { s0: 1.0, s1: 1.2, oy: 1100 },
      actors: [{ id: 'dark', x: 540, y: 1500, s: .8, expr: 'sad' }],
    },
    { at: 'Just look up', bg: 'rg_studio', bgo: { dark: 1, specks: 1 },
      cam: { s0: 1.25, s1: 1.4, oy: 1000 },
      actors: [{ id: 'dark', x: 540, y: 1900, s: 1.5, expr: 'neutral', keys: [{ at: 'Girls$+0.35', expr: 'scared' }, { at: 'Girls$+0.35', glowTeeth: 1 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'RADIUM GIRLS', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Girls$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
