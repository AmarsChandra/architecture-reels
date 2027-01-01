// THE WHEAT FARMER — storyboard (the Great Emu War, Western Australia, 1932).
// Episode-only art lives here (WORKFLOW Step 3b): the emu character, Aussie slouch hat, khaki
// uniform, farmer clothes, Lewis gun, truck, outback / trench / shack / parliament / coat-of-arms
// backgrounds and props. Emus are cartoon birds that run away: never shown hurt.

const TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
NUMERIC.push('gunRot', 'peck', 'headX', 'headY');
const EI = '#2a1d17';

// =====================================================================
// EMU (flat, thick outline; faces right; origin = between the feet; ~650 tall)
// o.emu, run, runSpeed, eat (pecking loop), peck 0..1, guard (tall neck), honk, expr, emote,
// medal, helmet, sil (black silhouette), seed
// =====================================================================
function emuPal(o) {
  if (o.sil) { const k = o.silCol || '#1f1a1c'; return { body: k, bodyL: k, bodyD: k, neck: k, neckD: k, face: k, beak: k, leg: k, ink: k, sil: true }; }
  return { body: '#5c4737', bodyL: '#7d6552', bodyD: '#3e2e23', neck: '#6f86a8', neckD: '#4f6488', face: '#8aa8d2', beak: '#3d3532', leg: '#8d8379', ink: EI };
}
function emuLeg(hx, a, moving, P) {
  const fx = hx + (moving ? Math.sin(a) * 85 : 0), lift = moving ? Math.max(0, Math.cos(a)) * 55 : 0;
  const fy = -8 - lift, ax = (hx + fx) / 2 - 34, ay = -105 - lift * .5;
  const d = `M${hx},-210 L${ax},${ay} L${fx},${fy}`;
  const toes = `M${fx},${fy} l44,6 M${fx},${fy} l30,14 M${fx},${fy} l-26,6`;
  return stroke(d, P.ink, 32) + stroke(d, P.leg, 20) + stroke(toes, P.ink, 16) + stroke(toes, P.leg, 7);
}
function helmetSvg(r, col = '#5c6138') { // Brodie helmet, head-space r=100
  const d = shade(col, -.35);
  return ell(0, -r * .62, r * 1.35, r * .24, col, `stroke="${d}" stroke-width="6"`) + path(`M${-r * .85},${-r * .62} Q${-r * .85},${-r * 1.4} 0,${-r * 1.4} Q${r * .85},${-r * 1.4} ${r * .85},${-r * .62}Z`, col, `stroke="${d}" stroke-width="6"`) + path(`M${-r * .5},${-r * 1.2} Q0,${-r * 1.34} ${r * .4},${-r * 1.22}`, 'none', 'stroke="#fff" stroke-width="7" opacity=".18" stroke-linecap="round"');
}
function emuHead(o, P) {
  const e = o.expr || 'neutral', sw = `stroke="${P.ink}" stroke-width="7" stroke-linejoin="round"`, t = o.t || 0;
  let s = stroke('M-40,-78 L-62,-136 M-10,-92 L-14,-152 M22,-90 L36,-146 M50,-72 L78,-118', P.bodyD, 18);
  s += circ(0, 0, 100, P.face, sw);
  const open = o.honk || ['shocked', 'scared', 'happy'].includes(e) || (o.talk && Math.sin(t * 13) > 0);
  if (!P.sil) {
    s += path('M-55,-70 Q-20,-92 15,-85', 'none', 'stroke="#fff" stroke-width="8" opacity=".3" stroke-linecap="round"');
    if (e !== 'sleep' && e !== 'sad') s += ell(-66, 34, 17, 11, '#f08a8a', 'opacity=".5"') + ell(66, 34, 17, 11, '#f08a8a', 'opacity=".5"');
    s += eyes({ ...o, skin: P.face, browColor: P.ink, thin: 0 }, 100);
  }
  if (open) s += path('M-46,26 Q0,14 46,26 L0,60Z', P.beak, sw) + path('M-26,52 L26,52 L20,70 L-20,70Z', '#5a1f14') + path('M-34,72 L34,72 L0,108Z', P.beak, sw);
  else s += path('M-46,30 Q0,18 46,30 L12,88 Q0,98 -12,88Z', P.beak, sw) + stroke('M-30,42 L30,42', '#fff', 4, 'opacity=".25"');
  if (o.helmet) s += helmetSvg(100);
  return s;
}
function medalSvg(x, y, s = 1) {
  return g(path('M-22,-60 L22,-60 L16,-10 L-16,-10Z', '#c9302c', `stroke="${EI}" stroke-width="5"`) + rect(-6, -60, 12, 50, '#3f6fb5') + circ(0, 18, 30, '#f2c230', `stroke="#a87a12" stroke-width="6"`) + path('M0,2 L6,14 L19,15 L9,23 L12,36 L0,29 L-12,36 L-9,23 L-19,15 L-6,14Z', '#fff3b0'), `translate(${x},${y}) scale(${s})`);
}
function Emu(o) {
  const P = emuPal(o), t = o.t || 0, sw = `stroke="${P.ink}" stroke-width="7" stroke-linejoin="round"`, seed = o.seed || 0;
  const run = !!o.run, a = t * (o.runSpeed || 13) + seed;
  const bob = run ? -Math.abs(Math.sin(a)) * 16 : Math.sin(t * 2 + seed) * 3;
  let s = o.shadow === false ? '' : ell(0, 0, 150, 16, '#000', 'opacity=".18"');
  s += emuLeg(-40, a + Math.PI, run, P) + emuLeg(30, a, run, P);
  let hx = 120, hy = -580;
  if (run) { hx = 210; hy = -500; }
  if (o.guard) { hx = 70; hy = -720; }
  const pk = o.eat ? Math.pow(Math.max(0, Math.sin(t * 4.5 + seed)), .6) : (o.peck || 0);
  hx = lerp(hx, 250, pk) + (o.headX || 0); hy = lerp(hy, -120, pk) + (o.headY || 0);
  let up = '';
  const nd = `M95,-330 Q${(95 + hx) / 2 + 30},${(-330 + hy) / 2} ${hx},${hy + 20}`;
  up += stroke(nd, P.ink, 54) + stroke(nd, P.neck, 40) + (P.sil ? '' : stroke(nd, P.neckD, 8, 'stroke-dasharray="6 22" opacity=".6"'));
  let d = 'M-178,-255 C-180,-360 -70,-392 20,-388 C125,-384 184,-332 180,-262';
  const N = 14; for (let i = 0; i <= N; i++) { const x = 180 - i * (358 / N); const yb = -268 + 108 * Math.sqrt(Math.max(0, 1 - (x / 184) ** 2)); d += ` L${x.toFixed(1)},${(yb + (i % 2 ? 30 : 0)).toFixed(1)}`; }
  up += path(d + 'Z', P.body, sw);
  if (!P.sil) {
    for (const [x, y] of [[-110, -330], [-50, -352], [20, -338], [85, -322], [-90, -270], [-20, -288], [50, -272], [125, -285], [-130, -222], [-40, -226], [40, -220]]) up += stroke(`M${x},${y} q14,18 30,4`, P.bodyL, 6, 'opacity=".85"');
    up += path('M-140,-330 Q-60,-380 40,-372', 'none', 'stroke="#fff" stroke-width="9" opacity=".12" stroke-linecap="round"');
    if (o.medal) up += medalSvg(135, -280, 1.1);
  }
  up += g(emuHead(o, P), `translate(${hx},${hy}) rotate(${o.headRot || 0}) scale(.56)`);
  s += g(up, `translate(0,${bob}) rotate(${run ? 8 : 0} 0 -270)`);
  if (o.emote) { const st = `stroke="${EI}" stroke-width="7" paint-order="stroke"`; s += TXT(hx, hy - 110 + Math.sin(t * 6) * 6, 120, o.emote === '!' ? '#ffd21f' : '#fff', o.emote, st); }
  return s;
}
const _CharEW = Char;
Char = o => o.emu ? Emu(o) : _CharEW(o);

// a running / eating herd drawn straight into back/front (no caption tracking)
function emuHerd(t, o = {}) {
  const R = rng(o.seed || 5), n = o.n || 12, items = [];
  for (let i = 0; i < n; i++) {
    const depth = R(), y = lerp(o.y0 ?? 1050, o.y1 ?? 1500, depth), sc = lerp(o.s0 ?? .25, o.s1 ?? .6, depth);
    const sp = (o.speed ?? 0) * (.8 + R() * .4), span = W + 800;
    let x = (o.x0 ?? -100) + R() * ((o.x1 ?? 1180) - (o.x0 ?? -100));
    if (sp) x = (((x + t * sp * (o.dir ?? 1)) % span) + span) % span - 400;
    items.push({ y, sc, x, seed: R() * 10, flip: (o.dir ?? 1) < 0, eat: o.eat && R() > .25 });
  }
  items.sort((a, b) => a.y - b.y);
  return items.map(e => g(Emu({ emu: true, t, seed: e.seed, run: !!o.speed || o.run, eat: e.eat, expr: o.expr || (e.eat ? 'happy' : 'neutral'), sil: o.sil, silCol: o.silCol }), `translate(${e.x},${e.y}) scale(${(e.flip ? -1 : 1) * e.sc},${e.sc})`)).join('');
}
// emus bursting outward from a point (scatter), each running away from the centre
function emuScatter(t, t0, cx, cy, n = 10, s = .45) {
  const R = rng(4); let out = '', list = [];
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + R() * .4, q = Math.max(0, t - t0), dist = 30 + q * (700 + R() * 300);
    const x = cx + Math.cos(ang) * dist, y = cy + Math.sin(ang) * dist * .35;
    list.push({ x, y, flip: Math.cos(ang) < 0, seed: R() * 9, sc: s * (1 + Math.sin(ang) * .25) });
  }
  list.sort((a, b) => a.y - b.y);
  for (const e of list) out += g(Emu({ emu: true, t, seed: e.seed, run: t >= t0, expr: t >= t0 ? 'shocked' : 'happy', eat: t < t0 }), `translate(${e.x},${e.y}) scale(${(e.flip ? -1 : 1) * e.sc},${e.sc})`);
  return out;
}

// =====================================================================
// HUMANS: khaki uniform, farmer shirt + braces, slouch / bush / brodie / top hat / flat cap
// =====================================================================
OUTFITS.aussie = { robe: '#a48d5f', belt: '#6b4a2a', collar: '#a48d5f' };
OUTFITS.farmer = { robe: '#6d8fb5', belt: '#5a3d22', collar: '#6d8fb5' };
const _bodyEW = body;
body = o => {
  const out = o.outfit;
  if (out !== 'aussie' && out !== 'farmer') return _bodyEW(o);
  const def = OUTFITS[out], robe = o.robe || def.robe, d = shade(robe, -.32), top = -300;
  let s = _bodyEW({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt, pattern: 'none' });
  if (out === 'aussie') {
    s += rect(-46, top - 8, 92, 26, robe, `rx="8" stroke="${d}" stroke-width="4"`);
    for (let i = 0; i < 4; i++) s += circ(0, top + 34 + i * 30, 6, '#c9a227');
    for (const x of [-62, 22]) s += rect(x, top + 44, 40, 34, 'none', `stroke="${d}" stroke-width="4"`) + rect(x - 2, top + 40, 44, 12, d, 'rx="3"');
    if (o.officer) s += stroke(`M-58,${top + 14} L62,${top + 150}`, '#6b4226', 14);
  } else {
    s += path(`M-30,${top} L0,${top + 44} L30,${top}Z`, shade(robe, -.2));
    s += stroke(`M-42,${top + 4} L-36,${top + 140} M42,${top + 4} L36,${top + 140}`, o.braces || '#5a3d22', 11);
    if (o.patch) s += rect(20, top + 190, 44, 40, o.patch, `rx="4" stroke="${shade(o.patch, -.3)}" stroke-width="3" stroke-dasharray="6 5"`);
  }
  if (o.medals) s += [[-46, 0], [-20, 1]].map(([x, i]) => rect(x - 10, top + 52, 20, 14, i ? '#2e5d9a' : '#c9302c') + circ(x, top + 82, 11, '#f2c230', 'stroke="#a87a12" stroke-width="3"')).join('');
  // redraw arms over the extra details
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, hands = handPositions(o), skin = shade(o.skin || SKIN, -(o.thin || 0) * .35), sl = o.sleeve || robe;
  s += arm([-sw + 8, top + 34], hands[0], sl, skin) + arm([sw - 8, top + 34], hands[1], sl, skin);
  return s;
};
const _hatEW = hat;
hat = (o, r) => {
  let s = '';
  if (o.glasses) s += circ(-r * .38, -r * .08, r * .3, 'none', 'stroke="#2a2a2a" stroke-width="7"') + circ(r * .38, -r * .08, r * .3, 'none', 'stroke="#2a2a2a" stroke-width="7"') + stroke(`M${-r * .08},${-r * .12} L${r * .08},${-r * .12}`, '#2a2a2a', 6);
  if (o.mustache) s += path(`M0,${r * .3} Q${-r * .32},${r * .18} ${-r * .46},${r * .42} Q${-r * .2},${r * .36} 0,${r * .4} Q${r * .2},${r * .36} ${r * .46},${r * .42} Q${r * .32},${r * .18} 0,${r * .3}Z`, o.mustacheCol || '#3b2a1e');
  if (o.stubble) { const R = rng(3); for (let i = 0; i < 26; i++) { const a = Math.PI * (.15 + R() * .7), rr = r * (.62 + R() * .3); s += circ(Math.cos(a) * rr, Math.sin(a) * rr, 3, '#5a4030', 'opacity=".55"'); } }
  switch (o.hat) {
    case 'slouch': { // Australian slouch hat, left brim pinned up with the rising-sun badge
      const c = o.hatCol || '#9c845a', d = shade(c, -.35);
      return s + path(`M${-r * .8},${-r * .55} Q${r * .4},${-r * .82} ${r * 1.55},${-r * .5} Q${r * 1.2},${-r * .3} ${r * .2},${-r * .36} Q${-r * .5},${-r * .36} ${-r * .8},${-r * .55}Z`, c, `stroke="${d}" stroke-width="5"`)
        + path(`M${-r * .75},${-r * .55} Q${-r * .82},${-r * 1.5} 0,${-r * 1.42} Q${r * .82},${-r * 1.5} ${r * .75},${-r * .55}Z`, c, `stroke="${d}" stroke-width="5"`)
        + stroke(`M${-r * .3},${-r * 1.38} Q0,${-r * 1.2} ${r * .3},${-r * 1.38}`, d, 5)
        + rect(-r * .77, -r * .84, r * 1.54, r * .22, '#7d6a45') + stroke(`M${-r * .77},${-r * .76} L${r * .77},${-r * .76}`, '#6a5838', 3)
        + path(`M${-r * .72},${-r * .5} Q${-r * 1.28},${-r * .85} ${-r * 1.12},${-r * 1.62} Q${-r * .84},${-r * 1.35} ${-r * .66},${-r * .9}Z`, c, `stroke="${d}" stroke-width="5"`)
        + circ(-r * .98, -r * 1.12, r * .14, '#e0b64a', 'stroke="#9a7a22" stroke-width="3"');
    }
    case 'bush': { // farmer's wide felt hat
      const c = o.hatCol || '#7a5a3a', d = shade(c, -.35);
      return s + ell(0, -r * .58, r * 1.55, r * .28, c, `stroke="${d}" stroke-width="6"`)
        + path(`M${-r * .74},${-r * .58} Q${-r * .8},${-r * 1.42} 0,${-r * 1.36} Q${r * .8},${-r * 1.42} ${r * .74},${-r * .58}Z`, c, `stroke="${d}" stroke-width="6"`)
        + rect(-r * .76, -r * .82, r * 1.52, r * .18, shade(c, -.5)) + stroke(`M${-r * .28},${-r * 1.34} Q0,${-r * 1.18} ${r * .28},${-r * 1.34}`, d, 5);
    }
    case 'brodie': return s + helmetSvg(r, o.hatCol || '#5c6138');
    case 'tophat': {
      const c = '#1d1d22';
      return s + ell(0, -r * .62, r * 1.2, r * .2, c) + rect(-r * .7, -r * 1.75, r * 1.4, r * 1.15, c, 'stroke="#000" stroke-width="4"') + rect(-r * .7, -r * .88, r * 1.4, r * .2, '#8a1f1f') + ell(0, -r * 1.75, r * .7, r * .12, '#2e2e36');
    }
    case 'flatcap': {
      const c = o.hatCol || '#5b5349';
      return s + path(`M${-r * .98},${-r * .32} Q${-r},${-r * 1.15} ${r * .1},${-r * 1.1} Q${r * .95},${-r * 1.05} ${r * 1.0},${-r * .45} L${r * 1.45},${-r * .35} Q${r * 1.2},${-r * .2} ${r * .6},${-r * .3}Z`, c, `stroke="${shade(c, -.35)}" stroke-width="5"`);
    }
    default: return s + _hatEW(o, r);
  }
};

// =====================================================================
// PROPS
// =====================================================================
function lewisSvg(t, o = {}) { // Lewis gun, origin = grip, points +x
  const ink = '#1d1f1c', st = '#3b403c', stL = '#596159', wood = '#8a5a2b', sw = `stroke="${ink}" stroke-width="6" stroke-linejoin="round"`;
  let s = '';
  if (o.bipod) s += stroke('M250,16 L205,150 M250,16 L300,150', ink, 12);
  s += path('M-40,-18 L-190,-6 L-200,46 L-150,40 L-40,14Z', wood, sw);
  s += path('M-20,14 L-34,72 L-4,76 L12,14Z', wood, sw);
  s += rect(-52, -34, 112, 52, st, `rx="8" ${sw}`);
  s += rect(54, -46, 250, 70, st, `rx="18" ${sw}`);
  for (let i = 0; i < 8; i++) s += stroke(`M${80 + i * 27},-38 L${80 + i * 27},16`, '#262a27', 4);
  s += stroke('M70,-34 L290,-34', '#8a948a', 5, 'opacity=".5"');
  s += rect(300, -24, 60, 24, '#262a27', `rx="5" ${sw}`);
  s += ell(0, -54, 94, 20, stL, sw) + ell(0, -66, 94, 20, st, sw) + ell(0, -68, 26, 7, ink);
  if (o.fire) {
    if (Math.floor(t * 22) % 2) s += path('M362,-12 L420,-60 L404,-20 L470,-14 L404,-2 L420,40Z', '#ffd21f', 'stroke="#ff7a1a" stroke-width="6" stroke-linejoin="round"');
    for (let i = 0; i < 3; i++) { const q = (t * 3 + i / 3) % 1; s += rect(20 + q * 90, 20 + q * q * 260, 10, 24, '#e0b64a', `transform="rotate(${q * 400} ${25 + q * 90} ${32 + q * q * 260})"`); }
  }
  if (o.jam) for (let i = 0; i < 4; i++) { const q = (t * .8 + i / 4) % 1; s += circ(370 + q * 40, -20 - q * 220, 18 + q * 30, '#9a9a9a', `opacity="${(1 - q) * .8}"`); }
  return s;
}
const lewis = (x, y, s = 1, rot = 0, t = 0, o = {}) => g(lewisSvg(t, o), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
function sheaf(s = 1, bent = 0) {
  let o = '';
  for (let i = -3; i <= 3; i++) { const bx = i * 8, tx = i * 22 + bent * 60, ty = -200 + Math.abs(bent) * 60; o += stroke(`M${bx},40 Q${bx},-80 ${tx},${ty}`, '#c99a3a', 7) + ell(tx, ty - 24, 11, 30, '#e8c15a', `stroke="#a8782a" stroke-width="3" transform="rotate(${i * 8 + bent * 40} ${tx} ${ty - 24})"`); }
  return g(o + rect(-24, -20, 48, 16, '#8a5a2b', 'rx="4"'), `scale(${s})`);
}
function paper(w, h, lines, col = '#f6f0dc', rot = 0, stamp) {
  let s = rect(-w / 2, -h / 2, w, h, col, `rx="6" stroke="${EI}" stroke-width="5"`);
  lines.forEach((l, i) => { s += typeof l === 'string' ? TXT(0, -h / 2 + 52 + i * 46, 40, '#3a2416', l) : rect(-w / 2 + 24, -h / 2 + 30 + i * 30, (w - 48) * l, 10, '#b5a888'); });
  if (stamp) s += g(rect(-100, -30, 200, 60, 'none', 'stroke="#c9302c" stroke-width="7" rx="6"') + TXT(0, 18, 46, '#c9302c', stamp), `translate(0,${h / 4}) rotate(-14)`);
  return g(s, `rotate(${rot})`);
}
const _propsEW = propsSvg;
propsSvg = (o, front) => {
  let s = _propsEW(o, front);
  if (!front) return s;
  const P = o.props || [], t = o.t || 0, hd = handPositions(o);
  if (P.includes('lewis')) s += g(lewisSvg(t, { fire: o.fire, jam: o.jam }), `translate(0,-178) rotate(${o.gunRot || 0}) scale(.72)`);
  if (P.includes('wheat')) s += g(sheaf(1, o.bent || 0), `translate(${hd[1][0]},${hd[1][1]})`);
  if (P.includes('deed')) s += g(paper(190, 240, ['LAND', .8, .6, .7, .5]), `translate(0,-200)`);
  if (P.includes('bread')) s += g(path('M-40,20 L-40,-20 Q-40,-50 0,-50 Q40,-50 40,-20 L40,20Z', '#e8c98a', `stroke="${EI}" stroke-width="5"`) + rect(-30, -14, 60, 26, '#f6e6c4', 'rx="4"'), `translate(0,-190)`);
  if (P.includes('axe')) s += g(stroke('M0,60 L0,-200', '#8a5a2b', 14) + path('M0,-200 L70,-230 Q90,-190 70,-150 L0,-170Z', '#9aa5b1', `stroke="${EI}" stroke-width="5"`), `translate(${hd[1][0]},${hd[1][1]}) rotate(${o.axeRot ?? 20})`);
  if (P.includes('suitcase')) s += g(rect(-60, 0, 120, 90, '#8a4a2b', `rx="10" stroke="${EI}" stroke-width="5"`) + rect(-20, -20, 40, 24, 'none', `stroke="${EI}" stroke-width="6" rx="6"`) + stroke('M-60,40 L60,40', '#5e2f1a', 5), `translate(${hd[0][0]},${hd[0][1]})`);
  if (P.includes('letter')) s += g(paper(210, 150, ['OVERDUE', .8, .6], '#fbf7ea', 0), `translate(${hd[1][0]},${hd[1][1] - 60}) rotate(-8)`);
  if (P.includes('emptybox')) s += g(rect(-90, -60, 180, 110, '#5c6138', `rx="6" stroke="${EI}" stroke-width="6"`) + rect(-80, -60, 160, 20, '#2a2d1a') + TXT(0, 30, 42, '#e6dcb0', '.303'), `translate(0,-180) rotate(${Math.sin(t * 14) * 8})`);
  if (P.includes('hammer')) s += g(stroke('M0,40 L0,-130', '#8a5a2b', 12) + rect(-34, -150, 68, 30, '#6b7682', `rx="5" stroke="${EI}" stroke-width="4"`), `translate(${hd[1][0]},${hd[1][1]}) rotate(${o.hammerRot ?? -30})`);
  return s;
};

function gumTree(x, y, s = 1, seed = 1) {
  const R = rng(seed), leaf = ['#7f915c', '#93a56b', '#6b7d4c'];
  let c = path('M-24,0 Q-14,-160 -44,-300 L-26,-306 Q0,-200 6,-170 Q30,-250 72,-306 L86,-294 Q42,-220 26,-120 Q22,-60 26,0Z', '#ece4d6', `stroke="#9c8f7e" stroke-width="6" stroke-linejoin="round"`);
  c += stroke('M-6,-60 q8,-10 2,-30 M12,-140 q-6,-12 4,-24', '#b8ab98', 4);
  for (let i = 0; i < 8; i++) c += ell(-150 + R() * 300, -300 - R() * 170, 80 + R() * 40, 50 + R() * 25, leaf[i % 3], `stroke="${shade(leaf[i % 3], -.25)}" stroke-width="4"`);
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function windmill(x, y, s, t) {
  let c = stroke('M-60,0 L-8,-520 M60,0 L8,-520 M-50,-100 L50,-100 M-38,-220 L38,-220 M-26,-340 L26,-340 M-50,-100 L38,-220 M50,-100 L-38,-220', '#6b6258', 8);
  let bl = ''; for (let i = 0; i < 16; i++) bl += path('M0,0 L-12,-130 L12,-130Z', i % 2 ? '#d8d2c8' : '#b8b0a4', `transform="rotate(${i * 22.5})" stroke="#6b6258" stroke-width="3"`);
  c += g(bl, `translate(0,-540) rotate(${t * 60})`) + circ(0, -540, 18, '#6b6258') + path('M10,-540 L150,-560 L150,-500Z', '#c9302c', 'stroke="#6b6258" stroke-width="4"');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function fenceRow(y, px = 0, broken = 0, t = 0) {
  let f = '';
  for (let x = -240, i = 0; x < W + 240; x += 150, i++) {
    const br = broken && i % 2 === 1 ? broken : 0;
    f += g(rect(-11, -150, 22, 160, '#9c7a52', `stroke="#5e4630" stroke-width="4"`), `translate(${x + px},${y}) rotate(${br * (i % 4 === 1 ? 60 : -70)})`);
  }
  if (!broken) f += stroke(`M-240,${y - 110} L${W + 240},${y - 104} M-240,${y - 60} L${W + 240},${y - 56}`, '#6b6258', 4);
  else f += stroke(`M-240,${y - 110} L200,${y - 104} Q320,${y - 10} 380,${y} M700,${y - 20} Q780,${y - 90} ${W + 240},${y - 104}`, '#6b6258', 4);
  return f;
}
function tufts(y0, y1, n, seed, col = '#8a9a5a', px = 0) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const y = lerp(y0, y1, R()), k = lerp(.5, 1.4, (y - y0) / (y1 - y0 + 1)), x = ((R() * (W + 300) + px) % (W + 300) + W + 300) % (W + 300) - 150; s += stroke(`M${x - 30 * k},${y} L${x - 12 * k},${y - 40 * k} M${x},${y} L${x},${y - 52 * k} M${x + 30 * k},${y} L${x + 12 * k},${y - 40 * k}`, col, 6 * k); }
  return s;
}
function wheatFront(t, y, n = 26, seed = 2, h = 260, flat = 0) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const x = -40 + i * (W + 80) / n + R() * 20, hh = h * (.75 + R() * .4), sway = Math.sin(t * 1.6 + i * .7) * 12;
    const tx = x + sway + flat * (60 + R() * 60) * (i % 2 ? 1 : -1), ty = y - hh * (1 - flat * .8);
    s += stroke(`M${x},${y + 30} Q${x},${(y + ty) / 2} ${tx},${ty}`, '#c99a3a', 8) + ell(tx, ty - 26, 12, 32, '#e8c15a', `stroke="#a8782a" stroke-width="4" transform="rotate(${sway + flat * 70 * (i % 2 ? 1 : -1)} ${tx} ${ty - 26})"`);
  }
  return s;
}
function dustPuff(x, y, q, s = 1) { if (q <= 0 || q >= 1) return ''; const k = Ease.out(q); return g([[-60, 0], [0, -40], [60, 0], [-30, 30], [40, 30]].map(([dx, dy]) => circ(dx * (1 + k), dy * (1 + k), 50 * (.5 + k), '#e9d6b4', `stroke="#b89a6a" stroke-width="5"`)).join(''), `translate(${x},${y}) scale(${s})`, `opacity="${1 - q}"`); }
function truck(x, y, sc, t, o = {}) { // 1930s flatbed, faces right, origin = ground centre
  const ink = EI, sw = `stroke="${ink}" stroke-width="7" stroke-linejoin="round"`, bounce = o.bounce ? Math.abs(Math.sin(t * 9)) * -26 : 0, col = o.col || '#5f6a3e';
  let b = '';
  b += rect(-380, -190, 480, 40, '#8a5a2b', sw) + stroke('M-370,-190 L-370,-250 M-250,-190 L-250,-250 M-130,-190 L-130,-250 M-10,-190 L-10,-250 M-380,-245 L90,-245', '#8a5a2b', 12);
  b += path('M100,-150 L100,-360 Q100,-380 120,-380 L250,-380 Q280,-380 290,-350 L310,-250 L400,-240 Q430,-236 430,-200 L430,-150Z', col, sw);
  b += path('M130,-350 L250,-350 L270,-270 L130,-270Z', '#bfe0ec', sw) + rect(400, -225, 30, 30, '#f7e7a0', `rx="6" ${sw}`);
  b += path('M-140,-150 Q-140,-220 -60,-220 Q20,-220 20,-150Z', col, sw) + path('M240,-150 Q240,-220 320,-220 Q400,-220 400,-150Z', col, sw);
  let s = g(b, `translate(0,${bounce})`);
  for (const wx of [-60, 320]) s += g(circ(0, 0, 66, '#2a2624', sw) + circ(0, 0, 30, '#9a948a', 'stroke="#2a2624" stroke-width="5"') + stroke('M-30,0 L30,0 M0,-30 L0,30', '#2a2624', 6), `translate(${wx},-66) rotate(${o.moving ? t * 500 : 0})`);
  if (o.moving) for (let i = 0; i < 3; i++) s += dustPuff(-420 - i * 90, -60, (t * 1.5 + i / 3) % 1, .8);
  return g(s, `translate(${x},${y}) scale(${(o.flip ? -1 : 1) * sc},${sc})`);
}
function ammoCrate(x, y, s = 1, label = '1,000 RDS') { return g(rect(-120, -110, 240, 110, '#5c6138', `rx="6" stroke="${EI}" stroke-width="6"`) + rect(-120, -110, 240, 20, '#4a4e2c') + TXT(0, -60, 38, '#e6dcb0', '.303') + TXT(0, -20, 34, '#e6dcb0', label), `translate(${x},${y}) scale(${s})`); }
function movieCam(x, y, s, t) {
  let c = stroke('M0,-200 L-90,0 M0,-200 L90,0 M0,-200 L0,0', '#5e4630', 10);
  c += rect(-80, -300, 160, 110, '#2a2624', `rx="10" stroke="${EI}" stroke-width="6"`) + rect(80, -270, 60, 50, '#3b403c', `stroke="${EI}" stroke-width="5"`) + circ(140, -245, 18, '#8ab0d0');
  for (const rx of [-40, 50]) c += g(circ(0, 0, 52, '#3b403c', `stroke="${EI}" stroke-width="6"`) + stroke('M-40,0 L40,0 M0,-40 L0,40', '#1d1f1c', 6), `translate(${rx},-350) rotate(${t * 200})`);
  c += path('M-80,-260 Q-130,-260 -130,-220', 'none', 'stroke="#1d1f1c" stroke-width="8"');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function newspaper(x, y, s, rot, head, sub, t = 0) {
  let c = rect(-330, -420, 660, 840, '#f4eedc', `stroke="${EI}" stroke-width="8"`);
  c += TXT(0, -340, 66, '#2a2a2a', 'THE DAILY BUGLE') + stroke('M-300,-318 L300,-318 M-300,-306 L300,-306', '#2a2a2a', 4);
  c += TXT(0, -190, 150, '#1a1a1a', head, 'letter-spacing="2"') + TXT(0, -110, 56, '#c9302c', sub);
  c += rect(-300, -70, 300, 300, '#d8ceb4', `stroke="#2a2a2a" stroke-width="4"`) + g(Emu({ emu: true, t, expr: 'smug', shadow: false }), 'translate(-150,220) scale(.42)');
  for (let i = 0; i < 12; i++) c += rect(30, -60 + i * 26, 270 - (i % 3) * 30, 10, '#b5a888');
  for (let i = 0; i < 5; i++) c += rect(-300, 260 + i * 26, 600 - (i % 2) * 80, 10, '#b5a888');
  return g(c, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function rabbit(x, y, s, t, ph = 0) {
  const q = (t * 3 + ph) % 1, hop = -Math.sin(q * Math.PI) * 60;
  const c = '#a89a8a', sw = `stroke="${EI}" stroke-width="6"`;
  let r = ell(0, -60, 70, 50, c, sw) + ell(60, -100, 38, 34, c, sw) + ell(48, -160, 12, 40, c, `${sw} transform="rotate(-15 48 -160)"`) + ell(72, -160, 12, 40, c, `${sw} transform="rotate(10 72 -160)"`) + circ(72, -104, 6, EI) + circ(-70, -70, 16, '#f4efe6', sw) + ell(20, -14, 30, 12, c, sw);
  return g(r, `translate(${x},${y + hop}) scale(${s})`);
}
function kangaroo(s = 1) { // faces right, origin = feet
  const c = '#b9713e', d = '#7a4522', sw = `stroke="${EI}" stroke-width="7" stroke-linejoin="round"`;
  let k = stroke('M-60,-80 Q-220,-40 -260,20', EI, 46) + stroke('M-60,-80 Q-220,-40 -260,20', c, 32);
  k += path('M-90,-60 Q-120,-260 0,-330 Q70,-350 80,-280 Q60,-160 40,-60Z', c, sw);
  k += ell(-10, -40, 90, 40, c, sw) + path('M0,-20 L110,-10 L110,10 L0,10Z', c, sw);
  k += g(ell(0, 0, 58, 44, c, sw) + ell(-20, -60, 14, 40, c, sw) + ell(14, -64, 14, 40, c, sw) + ell(50, 10, 36, 24, c, sw) + circ(18, -6, 9, EI) + circ(84, 8, 8, EI), 'translate(40,-360)');
  k += stroke('M40,-250 Q110,-230 120,-200 M30,-220 Q100,-190 110,-160', d, 14);
  return g(k, `scale(${s})`);
}
function coatOfArms(t, x, y, s) {
  const sw = `stroke="${EI}" stroke-width="8" stroke-linejoin="round"`;
  let c = '';
  // wattle sprays
  for (let i = 0; i < 14; i++) { const a = Math.PI * (.05 + i / 13 * .9); c += circ(Math.cos(a) * 330, 180 + Math.sin(a) * 120, 26, '#f2c230', 'stroke="#c99512" stroke-width="4"'); }
  c += g(kangaroo(1.15), 'translate(-300,300)');
  c += g(Emu({ emu: true, t, expr: 'smug', shadow: false }), 'translate(330,300) scale(-.78,.78)');
  c += path('M-200,-260 L200,-260 L200,60 Q200,220 0,280 Q-200,220 -200,60Z', '#f4eedc', sw);
  const cols = ['#c9302c', '#3f6fb5', '#2e8b57', '#f2c230', '#7e4fb0', '#e07b2e'];
  for (let i = 0; i < 6; i++) { const cx = -200 + (i % 3) * 133, cy = -260 + Math.floor(i / 3) * 170; c += rect(cx + 12, cy + 12, 109, 146, cols[i], 'opacity=".85"'); }
  c += path('M-200,-260 L200,-260 L200,60 Q200,220 0,280 Q-200,220 -200,60Z', 'none', sw);
  c += path('M0,-420 L20,-360 L80,-360 L30,-325 L50,-265 L0,-300 L-50,-265 L-30,-325 L-80,-360 L-20,-360Z', '#f2c230', 'stroke="#b88a12" stroke-width="6"');
  c += rect(-260, 320, 520, 80, '#f4eedc', `rx="14" ${sw}`) + TXT(0, 378, 56, '#2a2a2a', 'AUSTRALIA');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function emuSign(x, y, s, t) {
  let c = rect(-14, -40, 28, 470, '#8a8f96', `stroke="${EI}" stroke-width="5"`) + path('M0,-300 L240,-60 L0,180 L-240,-60Z', '#f2c230', `stroke="${EI}" stroke-width="10"`) + path('M0,-276 L216,-60 L0,156 L-216,-60Z', 'none', 'stroke="#1d1a1c" stroke-width="8"');
  c += g(Emu({ emu: true, sil: true, t: 0, shadow: false }), 'translate(-10,120) scale(.3)');
  c += rect(-170, 210, 340, 90, '#f2c230', `rx="6" stroke="${EI}" stroke-width="8"`) + TXT(0, 280, 62, '#1d1a1c', 'NEXT 20 km');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function priceBoard(x, y, s, k) {
  let c = rect(-300, -220, 600, 440, '#2f3b33', `rx="12" stroke="#8a5a2b" stroke-width="18"`) + TXT(0, -140, 64, '#f4eedc', 'WHEAT PRICE');
  const pts = [[-240, -70], [-160, -40], [-90, -60], [-20, 20], [60, 0], [140, 110], [230, 170]];
  const n = Math.max(1, Math.floor(k * (pts.length - 1)));
  let d = `M${pts[0][0]},${pts[0][1]}`; for (let i = 1; i <= n; i++) d += ` L${pts[i][0]},${pts[i][1]}`;
  c += stroke(d, '#ff4b4b', 14);
  if (k >= 1) c += path('M230,170 L190,120 L250,130Z', '#ff4b4b', 'stroke="#ff4b4b" stroke-width="10" stroke-linejoin="round"');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function signPost(x, y, s, text, col = '#f4eedc', tcol = '#c9302c', rot = 0) { return g(rect(-12, -320, 24, 320, '#8a5a2b', `stroke="${EI}" stroke-width="5"`) + rect(-220, -420, 440, 140, col, `rx="8" stroke="${EI}" stroke-width="8"`) + TXT(0, -325, 80, tcol, text), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }

// =====================================================================
// BACKGROUNDS
// =====================================================================
const SKY = {
  day: [[0, '#6fb2e0'], [.55, '#bfe0ec'], [1, '#f5e3bf']],
  hot: [[0, '#e68f3e'], [.6, '#f4c46e'], [1, '#f8e2a6']],
  dusk: [[0, '#3d2a5e'], [.5, '#d9684a'], [1, '#f3b35a']],
};
BG.outback = (t, o = {}) => {
  const px = (o.px || 0) - (o.scroll || 0) * t, hz = o.hz ?? 1000;
  let s = sky(SKY[o.sky || 'day']);
  s += sun(o.sunX ?? 820, o.sunY ?? 330, o.sunR ?? 140, o.sky === 'dusk' ? '#e8452f' : o.sky === 'hot' ? '#f26b2a' : '#f7c84a');
  if (o.sky !== 'hot') s += cloud(((220 + px * .1) % 1400 + 1400) % 1400 - 200, 470, .9, '#f7efe4');
  s += path(`M-200,${hz} L-200,${hz - 40} Q200,${hz - 90} 500,${hz - 50} Q800,${hz - 20} 1280,${hz - 70} L1280,${hz}Z`, o.sky === 'dusk' ? '#8a4a4a' : '#b98062');
  const R = rng(o.seed || 4);
  if (!o.noTrees) for (let i = 0; i < 6; i++) { const x = (((i * 240 + R() * 80 + px * .3) % 1440) + 1440) % 1440 - 180; s += gumTree(x, hz + 10, .45 + R() * .2, i + 3); }
  if (o.windmill !== undefined) s += windmill(o.windmill + px * .4, hz + 60, .8, t);
  const gc = o.dry ? '#d08a52' : o.stubble ? '#c9a25a' : '#c8643a';
  s += ground(hz, gc, shade(gc, .12));
  if (o.hill) s += path(`M-200,1400 Q100,1380 300,1150 Q540,900 800,1150 Q1000,1380 1280,1400 L1280,2100 L-200,2100Z`, shade(gc, -.08), `stroke="${shade(gc, -.3)}" stroke-width="8"`);
  if (o.wheat) { s += rect(-200, hz + 30, W + 400, H, '#e3b84f'); for (let i = 0; i < 14; i++) { const y = hz + 50 + i * i * 6.5; s += stroke(`M-200,${y} Q540,${y - 10} 1280,${y}`, '#c9962f', 3 + i * .6, 'opacity=".7"'); } }
  if (o.stubble) { const R2 = rng(9); for (let i = 0; i < 160; i++) { const y = lerp(hz + 40, H, Math.pow(R2(), .7)), k = (y - hz) / 900; s += stroke(`M${R2() * W},${y} l${(R2() - .5) * 8},${-16 * k - 4}`, '#8a6a32', 3 + 3 * k); } }
  if (o.dry) { const R2 = rng(11); for (let i = 0; i < 30; i++) { const x = R2() * W, y = lerp(hz + 80, H, R2()); s += stroke(`M${x},${y} l${40 + R2() * 60},${10} l${20},${30 + R2() * 20} M${x + 60},${y + 10} l${-30},${40}`, '#8a4a2a', 4 + (y - hz) / 250); } }
  if (!o.wheat && !o.stubble && !o.dry) s += tufts(hz + 40, H, 40, 5, '#8a9a5a', px * .8);
  if (o.dam) s += ell(o.dam.x ?? 540, o.dam.y ?? 1350, o.dam.rx ?? 380, o.dam.ry ?? 90, '#8a5a36', 'stroke="#6b4027" stroke-width="8"') + (o.dam.mud ? ell(o.dam.x ?? 540, (o.dam.y ?? 1350) + 10, (o.dam.rx ?? 380) * .35, (o.dam.ry ?? 90) * .35, '#6b4a2e') : ell(o.dam.x ?? 540, (o.dam.y ?? 1350) + 6, (o.dam.rx ?? 380) - 30, (o.dam.ry ?? 90) - 20, '#5fa8c8'));
  if (o.fence) s += fenceRow(o.fence, px, o.broken || 0, t);
  if (o.road) s += path(`M500,${hz} L580,${hz} L1100,${H + 100} L-20,${H + 100}Z`, '#5a5a5e') + path(`M536,${hz} L544,${hz} L560,${H + 100} L520,${H + 100}Z`, '#f2e6b0', 'stroke-dasharray="40 60"');
  if (o.heat) s += particles(t, 'dust', 30, 3);
  return s;
};
BG.trench = (t, o = {}) => {
  const fl = Math.max(0, Math.sin(t * 3.1) * Math.sin(t * 7.3));
  let s = sky([[0, '#2a2a36'], [1, '#6a5a4a']]);
  s += circ(300, 500, 260, '#ffb347', `opacity="${fl * .35}"`) + circ(820, 380, 200, '#fff3b0', `opacity="${Math.max(0, Math.sin(t * 2.3 + 1)) * .25}"`);
  s += path('M-200,820 L1280,820 L1280,2100 L-200,2100Z', '#4a3a2a');
  s += path('M-200,820 Q100,800 200,900 L240,1900 L-200,1900Z', '#5a4634') + path('M1280,820 Q980,800 880,900 L840,1900 L1280,1900Z', '#5a4634');
  for (let i = 0; i < 9; i++) s += ell(60 + i * 120, 820, 70, 34, '#9a8a62', `stroke="#5e5040" stroke-width="5"`);
  s += stroke('M-200,760 q40,-30 80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0', '#2a2a2a', 4);
  for (let i = 0; i < 12; i++) s += rect(220 + i * 0, 1500 + i * 40, 640, 18, '#7a5a3a', 'opacity=".9"');
  s += ground(1480, '#3e3024');
  s += particles(t, 'embers', 14, 5);
  return s;
};
BG.shack = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#8a8278');
  for (let x = -200; x < W + 200; x += 60) s += rect(x, -200, 30, 1500, '#a39a8e') + stroke(`M${x + 30},-200 L${x + 30},1300`, '#6e665c', 4);
  s += stroke('M-200,1000 Q300,960 600,1010', '#7a5a3a', 6, 'opacity=".6"');
  s += rect(620, 380, 300, 260, '#f7d27a', `stroke="#5e4630" stroke-width="14"`) + stroke('M770,380 L770,640 M620,510 L920,510', '#5e4630', 10) + circ(840, 450, 40, '#f26b2a');
  s += rect(120, 360, 160, 40, '#5e4630') + rect(150, 300, 30, 60, '#d9d2c4') + rect(200, 310, 40, 50, '#c2a06a');
  s += ground(1300, '#7a5a3a') + stroke('M-200,1300 L1280,1300', '#4a3424', 10);
  for (let i = 0; i < 8; i++) s += stroke(`M-200,${1340 + i * 80} L1280,${1340 + i * 80}`, '#5e4630', 5, 'opacity=".5"');
  return s;
};
const shackTable = (y = 1560) => rect(60, y, 960, 50, '#8a5a2b', `stroke="${EI}" stroke-width="7"`) + rect(110, y + 50, 30, 400, '#6b4226') + rect(940, y + 50, 30, 400, '#6b4226');
BG.parliament = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#6b4a2a');
  for (let x = -200; x < W + 200; x += 180) s += rect(x + 10, 100, 160, 700, '#7d5a36', 'stroke="#4a3220" stroke-width="6"');
  s += rect(-200, 60, W + 400, 40, '#4a3220');
  for (let i = 0; i < 4; i++) { const y = 860 + i * 150; s += rect(-200, y, W + 400, 100, '#2f7a52', 'stroke="#1d4a32" stroke-width="6" rx="10"') + rect(-200, y + 100, W + 400, 50, '#5a3e24'); }
  s += path('M440,100 L640,100 L620,560 L460,560Z', '#4a3220', 'stroke="#2e1f14" stroke-width="6"') + circ(540, 200, 50, '#c9a227');
  return s;
};
BG.town = (t, o = {}) => {
  let s = sky(SKY.day);
  const shops = [['#c98a5a', 'GENERAL STORE'], ['#8aa87a', 'BANK'], ['#d9b86a', 'HOTEL']];
  shops.forEach(([c, n], i) => { const x = -60 + i * 400; s += rect(x, 520, 380, 700, c, `stroke="${EI}" stroke-width="7"`) + rect(x + 20, 560, 340, 90, '#f4eedc', `stroke="${EI}" stroke-width="5"`) + TXT(x + 190, 625, 54, '#3a2416', n) + rect(x + 60, 760, 110, 240, '#bfe0ec', `stroke="${EI}" stroke-width="6"`) + rect(x + 220, 820, 100, 400, '#5e4630', `stroke="${EI}" stroke-width="6"`); });
  s += path('M-200,1000 L1280,1000 L1280,1060 L-200,1060Z', '#8a3a2a') + [0, 1, 2, 3, 4, 5, 6].map(i => rect(-40 + i * 190, 1060, 22, 180, '#f4eedc')).join('');
  s += ground(1220, '#c8643a', '#d47a48');
  return s;
};
BG.arms = (t, o = {}) => sky([[0, '#1d3a6e'], [1, '#2f5fa0']]) + rays(540, 900, '#fff3b0', 20, .18, t) + particles(t, 'sparkles', 16, 3);

// =====================================================================
// CAST
// =====================================================================
const FARMER = { outfit: 'farmer', hair: 'short', hairColor: '#6a4a2a', hat: 'bush', patch: '#8a6a4a' };
const FARMER_WAR = { outfit: 'aussie', hair: 'short', hairColor: '#6a4a2a', hat: 'brodie', pattern: 'none' };
const EMU = { emu: true, headDY: -170 };
const MAJOR = { outfit: 'aussie', officer: true, hair: 'short', hairColor: '#4a3424', hat: 'slouch', mustache: true, pattern: 'none' };

window.STORY = {
  title: 'The Wheat Farmer',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: FARMER,
    major: MAJOR,
    gunA: { outfit: 'aussie', hair: 'short', hairColor: '#c0662a', hat: 'slouch', pattern: 'none', skin: '#e3b88a' },
    gunB: { outfit: 'aussie', hair: 'short', hairColor: '#2a1d17', hat: 'slouch', pattern: 'none', skin: '#c99a6e' },
    camman: { outfit: 'tunic', robe: '#6a6a7a', belt: '#3a3a44', hat: 'flatcap', hair: 'short', pattern: 'none' },
    official: { outfit: 'suit', hair: 'bald', glasses: true, mustache: true, mustacheCol: '#bbb' },
    banker: { outfit: 'suit', hat: 'tophat', hair: 'short', hairColor: '#888', mustache: true, mustacheCol: '#777', robe: '#24252e' },
    pol1: { outfit: 'suit', hair: 'bald', mustache: true, mustacheCol: '#ccc', glasses: true, robe: '#34364a' },
    pol2: { outfit: 'suit', hair: 'short', hairColor: '#3b2a1e', mustache: true, robe: '#2a2c36' },
    kid1: { outfit: 'dress', hair: 'bob', hairColor: '#8a5a2b', robe: '#a07a6a', pattern: 'none', belt: '#7a5a4a', collar: '#e9e0cc', thin: .35 },
    kid2: { outfit: 'rags', hair: 'shaggy', hairColor: '#6a4a2a', thin: .35 },
    emu: EMU, emu2: { ...EMU, seed: 3 }, guard: { ...EMU, guard: true },
    lady: { ...PRESETS.mom, robe: '#3f8a7a', hairColor: '#6a3a22' },
    man: { outfit: 'suit', hair: 'short', hat: 'flatcap', robe: '#5a4a3a' },
  },
  captions: {
    skip: ['The Wheat Farmer'],
    red: ['you have to live one', 'so cooked', 'By birds', 'the birds win', 'bleed', 'worth nothing', 'bread and fat', 'mud', 'Twenty thousand emus', 'Just like you', 'rabbits', 'three men', 'camera crew', 'gun jams', "can't keep up", 'vanish', 'gives up', 'laughs at you', 'bullets are gone', 'your crop', 'takes the farm', 'lost it to birds', 'coat of arms', 'Great Emu War'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Wheat Farmer-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE WHEAT FARMER', halo: true, bg: '#6e1a1a', char: { ...FARMER, pose: 'hold', props: ['wheat'], bent: .5, expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE SIN EATER', char: { outfit: 'rags', hair: 'shaggy', expr: 'grimace' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE CLIMBING BOY', char: { outfit: 'rags', hair: 'curly', expr: 'scared', skin: '#b98a5e' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Wheat Farmer-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [
        { id: 'emu', x: 860, y: 1250, s: .9, flip: true, expr: 'happy', opacity: 0, z: 0, keys: [{ at: 'cooked', opacity: 1, dur: .15 }, { at: 'cooked', x: 780, dur: .25, ease: 'out' }] },
        { id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['wheat'], bent: .5, expr: 'scared', z: 2,
          keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE WHEAT', 'FARMER'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'Your whole farm', bg: 'outback', bgo: { wheat: true, windmill: 900 }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => emuHerd(t, { n: 9, y0: 1060, y1: 1300, s0: .2, s1: .4, eat: true, seed: 3 }),
      actors: [
        { id: 'emu', x: 250, y: 1700, s: 1.0, eat: true, expr: 'happy' },
        { id: 'hero', x: 640, y: 1800, s: 1.35, expr: 'shocked', pose: 'armsUp', keys: [{ at: 'By birds', fx: 'hop', dur: .3, amp: 40 }] },
        { id: 'emu2', x: 950, y: 1880, s: 1.1, flip: true, eat: true, expr: 'happy' }],
      front: (t) => wheatFront(t, 1900, 22, 4, 200),
      sfx: [{ at: 'eaten', name: 'squish', gain: -8 }, { at: 'By birds', name: 'pop_hi', gain: -4 }],
    },
    { at: 'Twenty thousand of them', bg: 'outback', bgo: { wheat: true, hz: 900 },
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      back: (t) => emuHerd(t, { n: 40, y0: 960, y1: 1800, s0: .12, s1: .55, eat: true, seed: 8 }),
      front: (t) => wheatFront(t, 1950, 24, 6, 160),
      overlays: [{ type: 'label', at: 'Twenty', text: '20,000', size: 170, y: 190 }],
      capY: 1290,
    },
    { at: 'The army shows up', bg: 'outback', bgo: { dam: { x: 540, y: 1250 } }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'gunA', x: 330, y: 1780, s: 1.4, pose: 'hold', props: ['lewis'], expr: 'angry', fire: false, keys: [{ at: 'machine guns', fire: true }] },
        { id: 'major', x: 800, y: 1760, s: 1.3, pose: 'point', expr: 'angry' }],
      sfx: [{ at: 'machine guns', name: 'typing', gain: -2 }],
    },
    { at: 'And the birds win', bg: 'outback', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t, lt, sh) => emuHerd(t, { n: 8, y0: 1080, y1: 1300, s0: .25, s1: .45, speed: 0, seed: 12, expr: 'happy' }),
      actors: [
        { id: 'emu', x: 300, y: 1760, s: 1.05, expr: 'happy', keys: [{ at: 'win', fx: 'hop', dur: .4, amp: 80 }] },
        { id: 'major', x: 720, y: 1800, s: 1.3, expr: 'shocked', keys: [{ at: 'How', expr: 'scared' }] },
        { id: 'emu2', x: 1000, y: 1700, s: .95, flip: true, expr: 'happy', keys: [{ at: 'win+0.1', fx: 'hop', dur: .4, amp: 80 }] }],
      particles: [{ kind: 'sparkles', n: 20, seed: 4 }],
      sfx: [{ at: 'win', name: 'fanfare', gain: -6 }, { at: 'How', name: 'uhoh', gain: -6 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Western Australia', bg: 'outback', bgo: { windmill: 200, fence: 1500 }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 700, y: 1780, s: 1.35, expr: 'neutral', pose: 'hips' }],
      overlays: [{ type: 'location', title: 'AUSTRALIA', sub: 'WESTERN AUSTRALIA, 1932', y: 170 }],
    },
    { at: 'You survived the trenches', bg: 'trench', music: 'dark', trans: 'flash',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', ...FARMER_WAR, x: 540, y: 1820, s: 1.45, expr: 'scared', shiver: 2, keys: [{ at: 'World War', fx: 'shake', dur: .4 }] }],
      shakes: [{ at: 'trenches', amp: 16, dur: .4 }, { at: 'One', amp: 20, dur: .4 }],
      sfx: [{ at: 'trenches', name: 'boom', gain: -6 }, { at: 'One', name: 'boom', gain: -4 }],
      capY: 1620,
    },
    { at: 'As a thank you', bg: 'outback', music: 'mischief',
      cam: { s0: 1.1, s1: 1.16 },
      actors: [
        { id: 'official', x: 260, y: 1800, s: 1.35, pose: 'hold', props: ['deed'], expr: 'smug', keys: [{ at: 'gives you land', props: [], pose: 'stand' }] },
        { id: 'hero', x: 780, y: 1800, s: 1.35, expr: 'worried', keys: [{ at: 'gives you land', pose: 'hold', props: ['deed'], expr: 'happy' }, { at: 'land', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'land', name: 'sparkle', gain: -6 }],
    },
    { at: "It's dry scrub", bg: 'outback', bgo: { noTrees: true, sky: 'hot' },
      cam: { s0: 1.0, s1: 1.15, oy: 1500 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: .8, pose: 'hold', props: ['deed'], expr: 'happy', keys: [{ at: 'No water', expr: 'worried' }, { at: 'No roads', expr: 'sad' }] }],
      overlays: [{ type: 'label', at: 'No water', until: 'No roads', text: 'NO WATER', size: 120, y: 200 }, { type: 'label', at: 'No roads', text: 'NO ROADS', size: 120, y: 200 }],
      particles: [{ kind: 'dust', n: 30, seed: 2 }],
      sfx: [{ at: 'scrub', name: 'whoosh', gain: -10 }],
    },
    { at: 'You clear it by hand', bg: 'outback', bgo: { sky: 'hot', noTrees: true },
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => gumTree(200, 1500, .9, 7),
      actors: [{ id: 'hero', x: 620, y: 1780, s: 1.4, pose: 'swing', props: ['axe'], axeRot: 20, expr: 'grimace', sweat: true,
        keys: [{ at: 'by hand', axeRot: 110, dur: .2 }, { at: 'by hand+0.3', axeRot: 20, dur: .25 }, { at: 'Your hands', axeRot: 110, dur: .2 }, { at: 'bleed', axeRot: 20, dur: .25 }, { at: 'bleed', expr: 'sad', thin: .3, dur: .8 }] }],
      overlays: [{ type: 'day', at: 'for years', from: 1, to: 1460, countDur: .9, y: 180 }],
      sfx: [{ at: 'by hand', name: 'thud', gain: -4 }, { at: 'Your hands', name: 'thud', gain: -4 }],
    },
    { at: 'Then the Great Depression hits', bg: 'shack', music: 'dark', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => priceBoard(540, 650, 1.1, clamp((t - sh.R('Depression')) / 1.2)),
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.35, expr: 'worried', thin: .3, keys: [{ at: 'worth nothing', expr: 'shocked' }, { at: 'worth nothing', fx: 'shake', dur: .4 }] }],
      sfx: [{ at: 'hits', name: 'boom', gain: -4 }, { at: 'nothing', name: 'sad', gain: -6 }],
    },
    { at: 'The bank wants its money', bg: 'town',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'banker', x: 300, y: 1820, s: 1.4, pose: 'point', expr: 'angry', talk: true, keys: [{ at: 'money$', talk: false }] },
        { id: 'hero', x: 800, y: 1820, s: 1.35, thin: .35, expr: 'scared', pose: 'stand', props: ['letter'], hands: [[-90, -125], [40, -200]] }],
      sfx: [{ at: 'money', name: 'pop', gain: -6 }],
    },
    { at: 'Your kids eat', bg: 'shack',
      cam: { s0: 1.15, s1: 1.2, oy: 1200 },
      actors: [
        { id: 'kid1', x: 330, y: 1610, s: 1.0, pose: 'hold', props: ['bread'], expr: 'sad' },
        { id: 'kid2', x: 750, y: 1610, s: 1.0, pose: 'hold', props: ['bread'], expr: 'sad', keys: [{ at: 'fat', expr: 'sick' }] }],
      front: () => shackTable(1580),
      particles: [{ kind: 'flies', n: 3, cx: 540, cy: 1400, spread: 500, seed: 3 }],
      sfx: [{ at: 'fat', name: 'squish', gain: -8 }],
    },
    { at: 'Then the drought comes', bg: 'outback', bgo: { sky: 'hot', dry: true, sunR: 300, sunY: 420, sunX: 540, dam: { x: 540, y: 1420, mud: true } }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.35, thin: .45, expr: 'sick', keys: [{ at: 'mud', expr: 'sad' }] }],
      particles: [{ kind: 'dust', n: 40, seed: 7 }],
      sfx: [{ at: 'mud', name: 'squish', gain: -6 }],
    },
    { at: 'And then, over the hill', bg: 'outback', bgo: { sky: 'dusk', hill: true, wheat: true, hz: 1000 },
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      back: (t, lt, sh) => { const k = clamp((t - sh.R('drumming')) / 1.2); return k > 0 ? [0, 1, 2, 3].map(i => dustPuff(300 + i * 160, 960, ((t * .7 + i / 4) % 1), 1.6 * k)).join('') : ''; },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.45, thin: .45, expr: 'worried', lookY: -1, keys: [{ at: 'drumming', expr: 'scared' }, { at: 'drumming', fx: 'shiver', dur: 1.2, amp: 4 }] }],
      sfx: [{ at: 'drumming', name: 'thud', gain: -4 }, { at: 'drumming+0.35', name: 'thud', gain: -4 }, { at: 'sound', name: 'thud', gain: -3 }, { at: 'sound$+0.1', name: 'thud', gain: -2 }],
    },
    { at: 'Twenty thousand emus', bg: 'outback', bgo: { sky: 'dusk', hill: true, hz: 1000 }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.1, oy: 1300 },
      back: (t, lt) => emuHerd(t, { n: 34, y0: 980, y1: 1700, s0: .14, s1: .55, speed: 260, dir: 1, seed: 21 }),
      overlays: [{ type: 'label', at: 'Twenty', text: '20,000 EMUS', size: 130, y: 190 }],
      shakes: [{ at: 'emus', amp: 10, dur: .6 }],
      capY: 1830,
    },
    { at: 'Thirsty. Starving.', bg: 'outback', bgo: { sky: 'hot', dry: true },
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [
        { id: 'emu', x: 330, y: 1860, s: 1.25, expr: 'sad', keys: [{ at: 'Just like you', headRot: 10 }] },
        { id: 'hero', x: 780, y: 1860, s: 1.35, thin: .5, expr: 'sad', keys: [{ at: 'Just like you', look: -1 }] }],
    },
    { at: 'They eat your wheat', bg: 'outback', bgo: { wheat: true }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t) => emuHerd(t, { n: 10, y0: 1060, y1: 1350, s0: .2, s1: .4, eat: true, seed: 31 }),
      actors: [
        { id: 'emu', x: 320, y: 1820, s: 1.1, eat: true, expr: 'happy' },
        { id: 'emu2', x: 820, y: 1780, s: 1.0, flip: true, eat: true, expr: 'happy', keys: [{ at: 'trample', eat: false, run: true }] }],
      front: (t, lt, sh) => wheatFront(t, 1900, 22, 9, 220, clamp((t - sh.R('trample')) / .4)),
      sfx: [{ at: 'eat', name: 'squish', gain: -8 }, { at: 'trample', name: 'thud', gain: -4 }, { at: 'rest', name: 'thud', gain: -4 }],
    },
    { at: 'They smash your fences', bg: 'outback', bgo: { fence: 1500, broken: 0 },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => t > sh.R('smash') ? fenceRow(1500, 0, 1) : '',
      actors: [{ id: 'emu', x: -200, y: 1700, s: 1.2, run: true, expr: 'shocked', keys: [{ at: 'smash', x: 600, dur: .4, ease: 'linear' }, { at: 'rabbits', x: 1400, dur: .5, ease: 'linear' }] }],
      front: (t, lt, sh) => { const t0 = sh.R('rabbits'); if (t < t0) return ''; let s = ''; for (let i = 0; i < 9; i++) { const x = -150 + ((t - t0) * 500 + i * 150) % 1400; s += rabbit(x, 1650 + (i % 3) * 110, .9 + (i % 3) * .15, t, i * .3); } return s; },
      sfx: [{ at: 'smash', name: 'boom', gain: -4 }, { at: 'rabbits', name: 'pop_hi', gain: -6 }, { at: 'pour', name: 'pop', gain: -6 }],
    },
    { at: 'You beg the army', bg: 'town', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'hero', x: 330, y: 1820, s: 1.3, thin: .5, pose: 'pray', expr: 'sad', keys: [{ at: 'three men', expr: 'shocked' }] },
        { id: 'major', x: 770, y: 1800, s: 1.35, expr: 'smug', pose: 'hips' }],
      overlays: [{ type: 'label', at: 'three men', text: '3 MEN', size: 150, y: 190 }],
    },
    { at: 'Two machine guns', bg: 'outback',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => ammoCrate(260, 1520, .9) + ammoCrate(500, 1520, .9) + ammoCrate(380, 1420, .9) + lewis(820, 1440, .9, 0, t, { bipod: true }),
      actors: [
        { id: 'gunA', x: 230, y: 1860, s: 1.25, pose: 'hold', props: ['lewis'], expr: 'smug' },
        { id: 'camman', x: 1300, y: 1840, s: 1.25, expr: 'happy', keys: [{ at: 'camera crew', x: 880, dur: .3, ease: 'out' }] }],
      front: (t, lt, sh) => t > sh.R('camera crew') ? movieCam(630, 1880, 1.0, t) : '',
      overlays: [{ type: 'label', at: 'Ten thousand', until: 'camera', text: '10,000 BULLETS', size: 110, y: 190 }],
      sfx: [{ at: 'camera', name: 'pop', gain: -4 }],
    },
    { at: 'The emus scatter', bg: 'outback', bgo: { dam: { x: 640, y: 1250 } }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt, sh) => emuScatter(t, sh.R('scatter'), 640, 1250, 10, .42),
      actors: [{ id: 'gunA', x: 250, y: 1900, s: 1.2, pose: 'hold', props: ['lewis'], expr: 'angry', fire: true,
        keys: [{ at: 'gun jams', fire: false, jam: true, expr: 'shocked' }, { at: 'jams', fx: 'shake', dur: .4 }] }],
      sfx: [{ at: 'scatter', name: 'whoosh_big', gain: -4 }, { at: 'jams', name: 'thud' }],
    },
    { at: 'They put the gun on a truck', bg: 'outback', bgo: { scroll: 700 }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt, sh) => emuHerd(t, { n: 4, y0: 1500, y1: 1560, s0: .5, s1: .55, x0: 700, x1: 1000, run: true, seed: 5 }),
      front: (t, lt, sh) => {
        const k = clamp((t - sh.R("can't keep up")) / 1.5), x = 380 - k * 700, b = Math.abs(Math.sin(t * 9)) * -26;
        return truck(x, 1750, .9, t, { moving: true, bounce: true }) + g(CharSvg({ ...STORY.cast.gunB, x: 0, y: 0, s: .9, pose: 'hold', props: ['lewis'], gunRot: Math.sin(t * 9) * 25 - 10, fire: true, expr: 'scared', t }), `translate(${x - 150},${1750 - 170 * .9 + b * .9})`);
      },
      capY: 1050,
      sfx: [{ at: 'truck', name: 'whoosh', gain: -6 }, { at: "can't keep up", name: 'sad', gain: -6 }],
    },
    { at: 'One tall emu stands guard', bg: 'outback', bgo: { sky: 'dusk', sunX: 540, sunY: 900, sunR: 330 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.12, oy: 1200 },
      back: (t, lt, sh) => t < sh.R('vanish') ? emuHerd(t, { n: 10, y0: 1250, y1: 1500, s0: .25, s1: .4, eat: true, seed: 17 }) : [0, 1, 2, 3, 4].map(i => dustPuff(150 + i * 190, 1400, (t - sh.R('vanish')) / .8, 1.1)).join(''),
      actors: [{ id: 'guard', x: 540, y: 1150, s: 1.0, expr: 'angry', look: 1, keys: [{ at: 'honks', honk: true, expr: 'shocked' }, { at: 'honks', fx: 'shake', dur: .4 }, { at: 'vanish', opacity: 0, dur: .2 }] }],
      overlays: [{ type: 'bubble', at: 'honks', until: 'vanish', text: 'HONK!', x: 760, y: 560 }],
      sfx: [{ at: 'honks', name: 'uhoh', gain: -4 }, { at: 'vanish', name: 'whoosh_big', gain: -2 }],
      capY: 1700,
    },
    { at: 'After one week', bg: 'outback', bgo: { sky: 'dusk' },
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt) => truck(700 - lt * 240, 1500, .6, t, { moving: true, flip: true }),
      actors: [{ id: 'hero', x: 300, y: 1860, s: 1.45, thin: .5, expr: 'shocked', pose: 'armsUp', keys: [{ at: 'gives up', expr: 'sad', pose: 'stand' }] }],
      overlays: [{ type: 'label', at: 'After', text: 'WEEK 1', size: 130, y: 190 }],
      sfx: [{ at: 'gives up', name: 'sad', gain: -6 }],
    },
    { at: 'The newspapers laugh', bg: 'sunvoid', bgo: { sunCol: '#e8452f' }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt) => newspaper(540, 900, lerp(.3, 1.05, Ease.back(clamp(lt / .4))), lerp(-400, -4, Ease.out(clamp(lt / .4))), 'EMUS WIN!', 'ARMY RUNS HOME', t),
      sfx: [{ at: 'newspapers', name: 'whoosh_big', gain: -4 }],
      capY: 1640,
    },
    { at: 'Parliament laughs', bg: 'parliament',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'pol1', x: 280, y: 1800, s: 1.35, expr: 'happy', pose: 'hips', keys: [{ at: 'laughs', fx: 'hop', dur: .35, amp: 30 }] },
        { id: 'pol2', x: 800, y: 1800, s: 1.35, expr: 'happy', pose: 'point', keys: [{ at: 'laughs+0.1', fx: 'hop', dur: .35, amp: 30 }] }],
    },
    { at: 'The whole country laughs at you', bg: 'town',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [
        { id: 'lady', x: 160, y: 1760, s: 1.1, expr: 'happy', pose: 'cover', z: 1 },
        { id: 'man', x: 920, y: 1760, s: 1.1, expr: 'happy', pose: 'point', flip: true, z: 1 },
        { id: 'pol2', x: 770, y: 1560, s: .8, expr: 'happy', pose: 'point', flip: true, z: 0 },
        { id: 'hero', x: 540, y: 1880, s: 1.4, thin: .55, expr: 'sad', z: 2, keys: [{ at: 'at you', expr: 'grimace' }, { at: 'at you', fx: 'shake', dur: .4 }] }],
      sfx: [{ at: 'laughs', name: 'pop_hi', gain: -6 }],
    },
    { at: 'You beg again', bg: 'outback', bgo: { stubble: true }, music: 'dark',
      cam: { s0: 1.1, s1: 1.16 },
      actors: [
        { id: 'hero', x: 330, y: 1820, s: 1.3, thin: .55, pose: 'pray', expr: 'sad' },
        { id: 'major', x: 1300, y: 1800, s: 1.35, expr: 'neutral', keys: [{ at: 'They come back', x: 780, dur: .35, ease: 'out' }] }],
    },
    { at: 'A month later', bg: 'outback', bgo: { stubble: true },
      cam: { s0: 1.05, s1: 1.1 },
      back: () => ammoCrate(200, 1560, .9, 'EMPTY') + ammoCrate(880, 1560, .9, 'EMPTY'),
      actors: [{ id: 'gunA', x: 540, y: 1820, s: 1.4, pose: 'hold', props: ['emptybox'], expr: 'worried', keys: [{ at: 'gone', expr: 'shocked' }] }],
      overlays: [{ type: 'label', at: 'A month', until: 'bullets', text: '1 MONTH LATER', size: 120, y: 190 }],
      sfx: [{ at: 'gone', name: 'sad', gain: -6 }],
    },
    { at: 'And so is your crop', bg: 'outback', bgo: { stubble: true, sky: 'hot' },
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      back: (t) => emuHerd(t, { n: 8, y0: 1060, y1: 1250, s0: .2, s1: .35, seed: 41, expr: 'happy' }),
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.4, thin: .6, pose: 'seated', expr: 'sad', props: ['wheat'], bent: 1 }],
      sfx: [{ at: 'crop', name: 'sad', gain: -8 }],
    },
    { at: 'The bank takes the farm', bg: 'outback', bgo: { stubble: true, windmill: 880 }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => signPost(500, 1330, .75, 'FORECLOSED', '#f4eedc', '#c9302c', Math.sin(t * 2) * 2),
      actors: [
        { id: 'banker', x: 220, y: 1800, s: 1.3, pose: 'swing', props: ['hammer'], expr: 'smug', keys: [{ at: 'farm', hammerRot: 40, dur: .15 }] },
        { id: 'hero', x: 760, y: 1840, s: 1.35, thin: .6, pose: 'stand', props: ['suitcase'], expr: 'sad', keys: [{ at: 'farm$', x: 1400, dur: 2.2, ease: 'in' }] }],
      sfx: [{ at: 'farm', name: 'thud' }],
    },
    { at: 'You fought a world war', bg: 'outback', bgo: { sky: 'dusk', noTrees: true },
      cam: { s0: 1.1, s1: 1.2, oy: 1200 },
      actors: [
        { id: 'hero', ...FARMER_WAR, x: 420, y: 1860, s: 1.45, thin: .6, expr: 'sad', keys: [{ at: 'lost it', hat: null }, { at: 'birds', expr: 'grimace' }] },
        { id: 'emu', x: 1400, y: 1860, s: 1.1, flip: true, expr: 'smug', helmet: false, keys: [{ at: 'And you lost', x: 830, dur: .35, ease: 'out' }, { at: 'lost it', helmet: true, expr: 'happy' }, { at: 'birds', fx: 'hop', dur: .35, amp: 50 }] }],
      sfx: [{ at: 'lost it', name: 'pop' }, { at: 'birds', name: 'uhoh', gain: -4 }],
    },

    // ---------------- TODAY ----------------
    { at: 'Today, emus still roam', bg: 'outback', bgo: { road: true }, music: 'wonder', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => emuSign(760, 1350, .9, t),
      actors: [{ id: 'emu', x: 320, y: 1800, s: 1.0, run: true, runSpeed: 9, expr: 'happy' }],
    },
    { at: 'And one of them is on the national coat of arms', bg: 'arms', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t) => coatOfArms(t, 540, 860, 1.05),
      sfx: [{ at: 'coat of arms', name: 'fanfare', gain: -5 }],
      capY: 1640,
    },
    { at: 'This is based on a true story', bg: 'outback', bgo: { sky: 'dusk', sunX: 540, sunY: 880, sunR: 300, noTrees: true },
      cam: { s0: 1.0, s1: 1.2, oy: 1100 },
      back: (t) => g(Emu({ emu: true, guard: true, sil: true, t }), 'translate(540,1010) scale(.55)') + g(Emu({ emu: true, sil: true, t: t + 1, eat: true }), 'translate(300,1010) scale(.35)') + g(Emu({ emu: true, sil: true, t: t + 2, eat: true }), 'translate(820,1010) scale(-.4,.4)'),
      capY: 1420,
    },
    { at: 'Just look up', bg: 'outback', bgo: { sky: 'dusk', wheat: true },
      cam: { s0: 1.05, s1: 1.15, oy: 1100 },
      actors: [{ id: 'emu', x: 480, y: 1900, s: 1.1, expr: 'happy',
        keys: [{ at: 'War$+0.3', expr: 'smug', look: 1 }, { at: 'War$+0.3', fx: 'nod', dur: .5 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'GREAT EMU WAR', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'War$+0.3', name: 'boom', gain: -4 }],
    },
  ],
};
