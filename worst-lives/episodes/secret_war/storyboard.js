// THE MAN WHO COULDN'T SHUT UP — storyboard (Mithridates, Battle of Cunaxa, Persia 401 BC).
// Source: Plutarch, Life of Artaxerxes 11-16 (who follows Ctesias, Artaxerxes' Greek court doctor).
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).

// =====================================================================
// Episode art (Step 3b): Achaemenid Persian hats, beards, outfits, props, backgrounds
// =====================================================================
const P_SKIN = '#c58f60';
const GOLD = '#f2c230', GOLD_D = '#b88a12';

function rosette(x, y, r, col = '#f6e7b8', mid = '#e8b430') {
  let s = '';
  for (let i = 0; i < 8; i++) s += ell(0, -r * .58, r * .26, r * .45, col, `transform="rotate(${i * 45})"`);
  return g(s + circ(0, 0, r * .32, mid, `stroke="${shade(mid, -.3)}" stroke-width="3"`), `translate(${x},${y})`);
}
function rosetteBand(y, h, bg = '#1c2f63', col = '#f6e7b8', mid = '#e8b430') {
  let s = rect(-200, y, W + 400, h, bg) + rect(-200, y, W + 400, 10, GOLD) + rect(-200, y + h - 10, W + 400, 10, GOLD);
  for (let x = -60; x < W + 100; x += h * 1.15) s += rosette(x, y + h / 2, h * .36, col, mid);
  return s;
}

// ---------------- hats ----------------
const _hat = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'tiara': { // soft Persian felt cap (bashlyk) with side flaps
      const c = o.capColor || '#d9b26a', d = shade(c, -.32);
      return path(`M${-r * 1.08},${-r * .05} Q${-r * 1.1},${-r * 1.25} ${r * .05},${-r * 1.28} Q${r * .6},${-r * 1.26} ${r * .82},${-r * 1.4} Q${r * 1.15},${-r * 1.05} ${r * 1.08},${-r * .05} L${r * .92},${-r * .02} Q${r * .85},${-r * .42} 0,${-r * .5} Q${-r * .85},${-r * .42} ${-r * .92},${-r * .02}Z`, c, `stroke="${d}" stroke-width="5"`)
        + path(`M${-r * 1.08},${-r * .1} L${-r * 1.02},${r * .62} Q${-r * .9},${r * .72} ${-r * .8},${r * .6} L${-r * .86},${-r * .1}Z`, c, `stroke="${d}" stroke-width="5"`)
        + path(`M${r * 1.08},${-r * .1} L${r * 1.02},${r * .62} Q${r * .9},${r * .72} ${r * .8},${r * .6} L${r * .86},${-r * .1}Z`, c, `stroke="${d}" stroke-width="5"`)
        + stroke(`M${-r * .9},${-r * .4} Q0,${-r * .7} ${r * .9},${-r * .4}`, d, 5, 'opacity=".6"')
        + (o.capBand ? stroke(`M${-r * .96},${-r * .3} Q0,${-r * .62} ${r * .96},${-r * .3}`, o.capBand, 14) : '');
    }
    case 'kidaris': { // tall crenellated royal crown
      let s = path(`M${-r * .88},${-r * .45} L${-r * .95},${-r * 1.75} L${r * .95},${-r * 1.75} L${r * .88},${-r * .45} Q0,${-r * .62} ${-r * .88},${-r * .45}Z`, GOLD, `stroke="${GOLD_D}" stroke-width="6"`);
      for (let i = 0; i < 7; i++) { const x = -r * .95 + i * r * .317; s += path(`M${x},${-r * 1.74} L${x + r * .158},${-r * 2.05} L${x + r * .317},${-r * 1.74}Z`, GOLD, `stroke="${GOLD_D}" stroke-width="5"`); }
      s += rect(-r * .94, -r * .78, r * 1.88, r * .2, '#2a4f9e', `rx="5" stroke="${GOLD_D}" stroke-width="4"`);
      for (let i = -3; i <= 3; i++) s += circ(i * r * .26, -r * .68, r * .06, i % 2 ? '#d63a2f' : '#f6e7b8');
      s += stroke(`M${-r * .6},${-r * 1.65} L${-r * .6},${-r * .9} M0,${-r * 1.7} L0,${-r * .9} M${r * .6},${-r * 1.65} L${r * .6},${-r * .9}`, GOLD_D, 4, 'opacity=".5"');
      return s;
    }
    case 'queen': { // smaller crenellated crown + veil
      let s = path(`M${-r * .82},${-r * .55} L${-r * .86},${-r * 1.2} L${r * .86},${-r * 1.2} L${r * .82},${-r * .55} Q0,${-r * .7} ${-r * .82},${-r * .55}Z`, GOLD, `stroke="${GOLD_D}" stroke-width="5"`);
      for (let i = 0; i < 6; i++) { const x = -r * .86 + i * r * .287; s += rect(x + r * .04, -r * 1.38, r * .2, r * .2, GOLD, `stroke="${GOLD_D}" stroke-width="4"`); }
      s += circ(0, -r * .88, r * .12, '#d63a2f', `stroke="${GOLD_D}" stroke-width="3"`);
      return s;
    }
    case 'band':
      return rect(-r * 1.0, -r * .62, r * 2.0, r * .22, GOLD, `rx="6" stroke="${GOLD_D}" stroke-width="4"`) + [-2, -1, 0, 1, 2].map(i => circ(i * r * .38, -r * .51, r * .07, i % 2 ? '#2a4f9e' : '#d63a2f')).join('');
    case 'turban': {
      const c = o.capColor || '#7e3fa0', d = shade(c, -.3);
      return path(`M${-r * 1.05},${-r * .3} Q${-r * 1.15},${-r * 1.3} 0,${-r * 1.32} Q${r * 1.15},${-r * 1.3} ${r * 1.05},${-r * .3} Q0,${-r * .62} ${-r * 1.05},${-r * .3}Z`, c, `stroke="${d}" stroke-width="5"`)
        + stroke(`M${-r * 1.0},${-r * .55} Q0,${-r * .95} ${r * 1.0},${-r * .55} M${-r * .9},${-r * .85} Q0,${-r * 1.2} ${r * .9},${-r * .85}`, d, 5, 'opacity=".6"')
        + rect(-r * 1.04, -r * .5, r * 2.08, r * .16, GOLD, 'rx="6"') + circ(0, -r * 1.0, r * .13, GOLD, `stroke="${GOLD_D}" stroke-width="3"`);
    }
    default: return _hat(o, r);
  }
};

// ---------------- beards ----------------
const _beard = beard;
beard = (o, r) => {
  if (o.beard === 'persian') { // long, squared, curled Achaemenid beard + moustache
    const c = o.beardColor || '#1f1a1c';
    let s = path(`M${-r * .82},${r * .15} Q${-r * .9},${r * 1.4} ${-r * .55},${r * 1.85} L${r * .55},${r * 1.85} Q${r * .9},${r * 1.4} ${r * .82},${r * .15} Q${r * .35},${r * .8} 0,${r * .78} Q${-r * .35},${r * .8} ${-r * .82},${r * .15}Z`, c, `stroke="${shade(c, -.3)}" stroke-width="4"`);
    for (let row = 0; row < 4; row++) for (let i = -2; i <= 2; i++) { const x = i * r * .26 + (row % 2) * r * .13 - r * .06, y = r * (1.0 + row * .22); if (Math.abs(x) < r * (.7 - row * .05)) s += circ(x, y, r * .09, 'none', `stroke="#4a3a40" stroke-width="4"`); }
    s += path(`M0,${r * .3} Q${-r * .45},${r * .15} ${-r * .7},${r * .5} Q${-r * .35},${r * .36} 0,${r * .4} Q${r * .35},${r * .36} ${r * .7},${r * .5} Q${r * .45},${r * .15} 0,${r * .3}Z`, c);
    return s;
  }
  if (o.beard === 'greek') {
    const c = o.beardColor || '#8d8a86';
    return path(`M${-r * .85},${r * .2} Q${-r * .75},${r * 1.25} 0,${r * 1.3} Q${r * .75},${r * 1.25} ${r * .85},${r * .2} Q${r * .3},${r * .85} 0,${r * .82} Q${-r * .3},${r * .85} ${-r * .85},${r * .2}Z`, c, `stroke="${shade(c, -.3)}" stroke-width="4"`);
  }
  return _beard(o, r);
};

// ---------------- outfits ----------------
OUTFITS.persian = { robe: '#3d63b0', belt: '#e2b33c', collar: '#f3efe6' };
OUTFITS.kandys = { robe: '#f0c234', robe2: '#c9302c', belt: '#c9302c', collar: '#c9302c' };
OUTFITS.royal = { robe: '#6b3fa0', robe2: '#f2c230', belt: '#f2c230', collar: '#f2c230' };

const _body = body;
body = (o) => {
  let s = _body(o);
  const out = o.outfit, top = -300, sw = 72 * (1 - (o.thin || 0) * .22), bot = -14;
  if (out === 'persian' || out === 'royal' || out === 'kandys') {
    // trousers peeking under the tunic + central embroidered stripe
    const stripe = out === 'kandys' ? '#c9302c' : out === 'royal' ? GOLD : '#e2b33c';
    s += path(`M-18,${top + 160} L18,${top + 160} L30,${bot} L-30,${bot}Z`, stripe, 'opacity=".95"');
    for (let i = 0; i < 4; i++) s += circ(0, top + 190 + i * 32, 7, out === 'kandys' ? GOLD : '#fff', 'opacity=".9"');
  }
  if (out === 'kandys') for (let i = 0; i < 3; i++) s += stroke(`M${-sw + 10},${top + 100 + i * 50} L${-sw + 40},${top + 100 + i * 50}`, '#c9302c', 6);
  if (o.chains) for (let k = 0; k < 2; k++) {
    const d = `M${-sw + 18},${top + 12} Q0,${top + 110 + k * 46} ${sw - 18},${top + 12}`;
    s += stroke(d, GOLD_D, 16) + stroke(d, GOLD, 10, 'stroke-dasharray="2 14"') ;
    s += circ(0, top + 62 + k * 23, 12, GOLD, `stroke="${GOLD_D}" stroke-width="4"`);
  }
  return s;
};

// ---------------- hand props ----------------
function spearSvg(len = 620) { return stroke(`M0,150 L0,${-len}`, '#7a4a22', 12) + path(`M0,${-len - 70} Q20,${-len - 20} 0,${-len + 10} Q-20,${-len - 20} 0,${-len - 70}Z`, '#c9ccd4', 'stroke="#6f7480" stroke-width="5"') + circ(0, 160, 12, GOLD); }
function gobletSvg() { return path('M-30,-60 L30,-60 Q30,-10 0,0 Q-30,-10 -30,-60Z', GOLD, `stroke="${GOLD_D}" stroke-width="5"`) + rect(-5, 0, 10, 30, GOLD_D) + ell(0, 32, 24, 8, GOLD, `stroke="${GOLD_D}" stroke-width="4"`) + ell(0, -58, 26, 7, '#7a1f3a'); }
function pitcherSvg() { return path('M-36,-70 Q-50,-10 -40,40 Q0,60 40,40 Q50,-10 36,-70Z', '#c98a3a', 'stroke="#7a4a1a" stroke-width="6"') + path('M36,-70 L70,-96 L46,-56Z', '#c98a3a', 'stroke="#7a4a1a" stroke-width="5"') + stroke('M-40,-40 Q-80,-20 -44,20', '#7a4a1a', 9) + stroke('M-30,-20 L30,-20', '#f2c230', 6); }
function honeyJarSvg() { return path('M-60,-70 Q-80,20 -55,70 L55,70 Q80,20 60,-70Z', '#d98a1c', 'stroke="#8a4f0c" stroke-width="6"') + rect(-66, -86, 132, 24, '#b8702a', 'rx="8" stroke="#8a4f0c" stroke-width="5"') + path('M-50,-62 Q-40,-20 -46,10 Q-30,-10 -34,-62Z', '#f7c95a', 'opacity=".7"') + stroke('M20,-70 L60,-170', '#8a5a2b', 10) + ell(60, -175, 16, 12, '#f2a91c') + path('M-20,-62 Q-24,-30 -16,-20 Q-8,-30 -12,-62Z', '#f2a91c'); }
function blanketSvg() { let s = path('M-130,-70 L130,-70 L120,90 L-120,90Z', '#b8302b', 'stroke="#7e1a16" stroke-width="6"') + rect(-100, -45, 200, 110, 'none', `stroke="${GOLD}" stroke-width="8"`) + rosette(0, 10, 34, GOLD, '#2a4f9e'); for (let i = 0; i < 9; i++) s += stroke(`M${-112 + i * 28},92 L${-112 + i * 28},122`, GOLD, 6); return s; }
function scrollSvg(open = 1) { const w = 40 + 160 * open; return rect(-w, -70, w * 2, 140, '#f3e6c4', 'stroke="#b89a5a" stroke-width="5"') + (open > .3 ? [0, 1, 2, 3].map(i => stroke(`M${-w + 30},${-40 + i * 26} L${w - 30 - (i % 2) * 40},${-40 + i * 26}`, '#5a4630', 4, `opacity="${clamp((open - .3) * 2)}"`)).join('') : '') + rect(-w - 22, -84, 26, 168, '#c9a16a', 'rx="12" stroke="#8a6a3a" stroke-width="4"') + rect(w - 4, -84, 26, 168, '#c9a16a', 'rx="12" stroke="#8a6a3a" stroke-width="4"'); }

const _propsSvg = propsSvg;
propsSvg = (o, front) => {
  let s = _propsSvg(o, front);
  if (!front) return s;
  const P = o.props || [], hands = handPositions(o), [hx, hy] = hands[1];
  const H0 = o.pose === 'seated' ? -112 : -180;
  if (P.includes('spear')) s = g(spearSvg(o.spearLen || 560), `translate(${hx},${hy}) rotate(${o.spearRot || 0})`) + s;
  if (P.includes('cup')) s += g(gobletSvg(), `translate(${hx},${hy - 10}) rotate(${o.cupRot || 0})`);
  if (P.includes('pitcher')) s += g(pitcherSvg(), `translate(${hx},${hy}) rotate(${o.pitcherRot || 0})`);
  if (P.includes('honey')) s += g(honeyJarSvg(), `translate(0,${H0 + 10})`);
  if (P.includes('blanket')) s += g(blanketSvg(), `translate(0,${H0 - 10})`);
  if (P.includes('scroll')) s += g(scrollSvg(o.open ?? 1), `translate(0,${H0 - 20})`);
  return s;
};

// ---------------- the boats (custom actor; origin = centre of the head) ----------------
function boatHull(x0, x1, y, h, col, up) {
  const k = up ? -1 : 1, dk = shade(col, -.35);
  let s = path(`M${x0},${y} Q${x0 - 10},${y + k * h} ${x0 + 120},${y + k * (h + 10)} L${x1 - 120},${y + k * (h + 10)} Q${x1 + 10},${y + k * h} ${x1},${y}Z`, col, `stroke="${dk}" stroke-width="7"`);
  for (let i = 1; i < 3; i++) s += stroke(`M${x0 + 30},${y + k * h * i / 3} Q${(x0 + x1) / 2},${y + k * (h * i / 3 + 14)} ${x1 - 30},${y + k * h * i / 3}`, dk, 4, 'opacity=".45"');
  for (let x = x0 + 90; x < x1 - 60; x += 110) s += circ(x, y + k * (h - 18), 6, dk, 'opacity=".6"');
  return s;
}
function BOATS(st, t) {
  const hero = { ...(st.hero || {}), t, expr: st.expr || 'worried', look: st.look || 0, lookY: st.lookY || 0, talk: st.talk };
  let s = '';
  const x0 = 70, x1 = 860, y = 40;
  const lid = st.lid || 0;
  s += boatHull(x0, x1, y, 130, '#9c6a3a', false);
  if (!st.empty) {
    s += rect(40, -10, 80, 70, shade(P_SKIN, -.1));                       // neck
    s += ell((x0 + x1) / 2, y, (x1 - x0) / 2 - 20, 26, '#4a2c19');
  }
  s += g(boatHull(x0, x1, y, 120, '#b98048', true) + stroke(`M${x0 + 20},${y} L${x1 - 20},${y}`, '#6b4423', 10), `translate(0,${-lid})`);
  // rope lashings
  if (!lid) for (const rx of [260, 480, 700]) s += rect(rx - 10, y - 40, 20, 80, '#d9c08a', 'rx="6" stroke="#8a7040" stroke-width="4"');
  if (!st.empty) {
    // hands and feet poking out
    s += circ(330, y - 132, 24, P_SKIN, `stroke="${shade(P_SKIN, -.3)}" stroke-width="4"`) + circ(560, y - 132, 24, P_SKIN, `stroke="${shade(P_SKIN, -.3)}" stroke-width="4"`);
    s += ell(x1 + 18, y - 30, 22, 34, P_SKIN, `stroke="${shade(P_SKIN, -.3)}" stroke-width="4"`) + ell(x1 + 18, y + 40, 22, 34, P_SKIN, `stroke="${shade(P_SKIN, -.3)}" stroke-width="4"`);
    s += g(head({ ...hero, skin: P_SKIN }), `rotate(${st.headRot ?? -8}) scale(1.12)`);
    const hk = st.honey ? clamp((t - (st.honeyT ?? -99)) / .6) : 0;
    if (hk > 0) {
      s += g(path(`M-104,-30 Q-100,-110 0,-112 Q100,-110 104,-30 Q90,${-10 + 40 * hk} 70,${-20 + 90 * hk} Q55,-10 40,${-20 + 60 * hk} Q20,-20 0,${-30 + 80 * hk} Q-25,-10 -40,${-20 + 50 * hk} Q-60,-10 -75,${-20 + 85 * hk} Q-95,-20 -104,-30Z`, '#f2a91c', `opacity="${.72 * hk}"`)
        + path('M-60,-90 Q-20,-104 20,-98', 'none', `stroke="#fff6c8" stroke-width="10" stroke-linecap="round" opacity="${.6 * hk}"`), `rotate(${st.headRot ?? -8}) scale(1.12)`);
    }
  }
  return g(s, `translate(${st.x},${st.y}) scale(${st.s ?? 1})`, st.opacity !== undefined ? `opacity="${st.opacity}"` : '');
}

// ---------------- horse + rider (custom actor) ----------------
function horse(x, y, s = 1, t = 0, o = {}) { // origin between the hooves, faces right (o.flip faces left)
  const nod = Math.sin(t * (o.gallop ? 9 : 2)) * (o.gallop ? 8 : 4);
  const col = o.col || '#efe6d6', dk = shade(col, -.35);
  const gl = o.gallop ? Math.sin(t * 14) * 18 : 0;
  let h = ell(0, -260, 230, 110, col, `stroke="${dk}" stroke-width="6"`);
  [-170, -110, 120, 180].forEach((lx, i) => { const sw = (i % 2 ? gl : -gl); h += g(rect(-20, 0, 40, 200, shade(col, -.1), `stroke="${dk}" stroke-width="5" rx="10"`) + rect(-24, 174, 48, 26, '#2a1d17', 'rx="6"'), `translate(${lx},-200) rotate(${sw})`); });
  h += g(path('M150,-300 Q200,-460 260,-500 Q340,-520 380,-470 Q400,-430 360,-410 Q300,-400 280,-360 Q250,-300 230,-240Z', col, `stroke="${dk}" stroke-width="6"`) + circ(330, -470, 10, '#1d1a1f') + ell(372, -440, 8, 6, '#3a2416') + path('M250,-500 Q230,-420 190,-330 Q210,-420 210,-480Z', '#6b4a2a') + path('M290,-505 L300,-550 L320,-505Z', shade(col, -.1)) + stroke('M260,-490 L370,-450', GOLD, 7), `rotate(${nod} 200 -300)`);
  h += path('M-225,-280 Q-300,-240 -290,-120 Q-260,-200 -220,-240Z', '#6b4a2a');
  h += path('M-120,-372 Q-30,-392 60,-372 L70,-250 L-130,-250Z', o.saddle || '#b8302b', 'stroke="#6e1a16" stroke-width="5"') + rect(-110, -300, 170, 12, GOLD);
  return g(h, `translate(${x},${y}) scale(${o.flip ? -s : s},${s})`);
}
function RIDER(st, t) {
  const rd = { ...(st.rider || {}), t, pose: (st.rider || {}).pose || 'point', expr: st.expr || (st.rider || {}).expr };
  const bob = st.gallop ? Math.abs(Math.sin(t * 9)) * -22 : 0;
  const dir = st.flip ? -1 : 1;
  let s = CharSvg({ ...rd, x: -30 * dir, y: -320 + bob, s: .82, shadow: false, noBob: true, flip: st.flip, rot: st.riderRot || 0 });
  s += horse(0, 0, 1, t, { gallop: st.gallop, flip: st.flip, col: st.horseCol });
  const robe = rd.robe || (OUTFITS[rd.outfit] || {}).robe || '#555';
  s += stroke(`M${-20 * dir},${-330 + bob} Q${-6 * dir},${-260 + bob} ${-30 * dir},${-200 + bob}`, robe, 34) + ell(-30 * dir, -192 + bob, 30, 16, '#2a1d17');
  return g(s, `translate(${st.x},${st.y}) rotate(${st.rot || 0}) scale(${st.s ?? 1})`, st.opacity !== undefined ? `opacity="${st.opacity}"` : '');
}

// ---------------- scene props ----------------
function tent(x, y, s = 1, col = '#e9dcc0', stripe = '#b8302b') {
  let p = path('M-230,0 L-200,-260 L0,-380 L200,-260 L230,0Z', col, `stroke="${shade(col, -.35)}" stroke-width="6"`);
  for (let i = -2; i <= 2; i++) p += path(`M${i * 80 - 20},0 L${i * 40 - 10},-330 L${i * 40 + 10},-330 L${i * 80 + 20},0Z`, stripe, 'opacity=".75"');
  p += path('M-60,0 Q0,-200 60,0Z', '#2a1a14') + stroke('M0,-380 L0,-470', '#5e3517', 8) + path('M0,-470 L70,-450 L0,-430Z', stripe);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function torch(x, y, s = 1, t = 0) {
  const f = 1 + .15 * Math.sin(t * 17 + x) + .1 * Math.sin(t * 29 + y);
  return g(circ(0, -230, 160, '#ffb347', 'opacity=".12"') + rect(-10, -200, 20, 200, '#5e3517') + path('M-26,-200 L26,-200 L18,-170 L-18,-170Z', '#7a7e88') + ell(0, -232 * 1, 26 * f, 46 * f, '#ff8a2a') + ell(0, -222, 14, 26 * f, '#ffe08a'), `translate(${x},${y}) scale(${s})`);
}
function column(x, y0, y1, w = 90) { // Persepolis column with twin-bull capital
  let s = rect(x - w / 2, y0 + 120, w, y1 - y0 - 120, '#d8c49a', 'stroke="#9c8656" stroke-width="5"');
  for (let i = 1; i < 4; i++) s += stroke(`M${x - w / 2 + i * w / 4},${y0 + 130} L${x - w / 2 + i * w / 4},${y1 - 10}`, '#9c8656', 4, 'opacity=".6"');
  s += rect(x - w / 2 - 20, y1 - 40, w + 40, 40, '#c4ae80', 'stroke="#9c8656" stroke-width="5"');
  // twin bull heads
  for (const d of [-1, 1]) s += ell(x + d * 70, y0 + 70, 70, 50, '#c4ae80', 'stroke="#8a7446" stroke-width="5"') + ell(x + d * 125, y0 + 85, 26, 30, '#c4ae80', 'stroke="#8a7446" stroke-width="5"') + stroke(`M${x + d * 100},${y0 + 30} Q${x + d * 120},${y0 - 10} ${x + d * 150},${y0 + 10}`, '#8a7446', 8) + circ(x + d * 118, y0 + 72, 6, '#3a2416');
  s += rect(x - 160, y0 - 10, 320, 30, '#b89a5a', 'stroke="#8a7446" stroke-width="5"');
  return s;
}
function throne(x, y, s = 1) {
  return g(rect(-170, -560, 340, 420, GOLD, `rx="20" stroke="${GOLD_D}" stroke-width="8"`) + rect(-130, -520, 260, 340, '#7e1a3a', 'rx="12"') + rosette(0, -360, 70, GOLD, '#2a4f9e')
    + rect(-200, -170, 400, 60, GOLD, `rx="10" stroke="${GOLD_D}" stroke-width="6"`) + rect(-190, -110, 40, 110, GOLD_D) + rect(150, -110, 40, 110, GOLD_D)
    + rect(-320, -10, 640, 50, '#c4ae80', 'stroke="#8a7446" stroke-width="5"') + rect(-380, 30, 760, 50, '#b89a5a', 'stroke="#8a7446" stroke-width="5"'), `translate(${x},${y}) scale(${s})`);
}
function feastTable(y, t, o = {}) {
  let s = rect(-200, y, W + 400, 40, GOLD, `stroke="${GOLD_D}" stroke-width="5"`) + rect(-200, y + 40, W + 400, H - y, '#7e1a3a');
  for (let x = -40; x < W + 80; x += 140) s += path(`M${x},${y + 40} L${x + 70},${y + 40} L${x + 35},${y + 100}Z`, GOLD, 'opacity=".9"');
  const items = o.items || [[140, 'bread'], [330, 'grapes'], [760, 'fruit'], [940, 'bread']];
  for (const [x, k] of items) {
    if (k === 'bread') s += ell(x, y - 18, 70, 30, '#d9a05a', 'stroke="#8a5a2b" stroke-width="5"') + stroke(`M${x - 30},${y - 34} L${x - 20},${y - 10} M${x},${y - 38} L${x + 10},${y - 12} M${x + 30},${y - 34} L${x + 40},${y - 10}`, '#8a5a2b', 4);
    if (k === 'grapes') { for (let i = 0; i < 9; i++) s += circ(x + (i % 3 - 1) * 24 + (Math.floor(i / 3) % 2) * 10, y - 70 + Math.floor(i / 3) * 22, 15, '#6b2f8a', 'stroke="#3e1a52" stroke-width="3"'); s += ell(x, y - 6, 80, 16, GOLD, `stroke="${GOLD_D}" stroke-width="4"`); }
    if (k === 'fruit') s += ell(x, y - 6, 90, 18, GOLD, `stroke="${GOLD_D}" stroke-width="4"`) + circ(x - 40, y - 40, 28, '#e0662b') + circ(x + 10, y - 46, 30, '#d63a2f') + circ(x + 50, y - 36, 26, '#e8b430');
  }
  return s;
}
function reeds(t, y, o = {}) {
  const R = rng(o.seed || 3); let s = '';
  const n = o.n || 14, h0 = o.h || 420, col = o.col || '#5f8a3a', dk = shade(col, -.3);
  for (let i = 0; i < n; i++) {
    const x = (o.x0 ?? -40) + i * ((o.x1 ?? W + 40) - (o.x0 ?? -40)) / (n - 1) + (R() - .5) * 40;
    const h = h0 * (.7 + R() * .5), sw = Math.sin(t * 1.3 + i) * 10;
    s += stroke(`M${x},${y} Q${x + sw * .5},${y - h * .5} ${x + sw},${y - h}`, dk, 12) + stroke(`M${x},${y} Q${x + sw * .5},${y - h * .5} ${x + sw},${y - h}`, col, 7);
    if (R() > .35) s += rect(x + sw * .9 - 11, y - h * .92, 22, 70, '#6b4027', 'rx="11"');
    s += path(`M${x},${y} Q${x - 50},${y - h * .4} ${x - 70 - sw},${y - h * .55} Q${x - 30},${y - h * .35} ${x + 6},${y - 10}Z`, col, `stroke="${dk}" stroke-width="3"`);
  }
  return s;
}
function bonkStars(x, y, t, t0) {
  if (t < t0) return '';
  const k = clamp((t - t0) / 1.2); let s = '';
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + t * 4; s += g(path('M0,-24 L6,-6 L24,0 L6,6 L0,24 L-6,6 L-24,0 L-6,-6Z', '#fff36b', 'stroke="#c9a227" stroke-width="3"'), `translate(${x + Math.cos(a) * 130},${y + Math.sin(a) * 40}) scale(${1 - k * .5})`); }
  return s;
}

// ---------------- backgrounds ----------------
BG.persia_field = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#e99a4c'], [.5, '#f6cd85'], [1, '#f8e2b0']]);
  s += rays(760 + px * .1, 600, '#fff6d0', 16, .12, t);
  s += circ(760 + px * .1, 600, 260, '#fff1c0', 'opacity=".35"') + circ(760 + px * .1, 600, 170, '#fff6d8');
  s += path('M-200,1000 L60,820 L260,930 L520,780 L780,920 L1000,800 L1280,1000Z', '#d59a62');
  // distant city wall with towers
  let w = rect(80, 930, 560, 80, '#c98f55', 'stroke="#9c6a3a" stroke-width="4"');
  for (let i = 0; i < 14; i++) w += rect(84 + i * 40, 912, 22, 20, '#c98f55');
  for (const tx of [80, 340, 600]) w += rect(tx - 10, 880, 60, 130, '#bd8450', 'stroke="#9c6a3a" stroke-width="4"');
  s += g(w, `translate(${px * .2},0)`);
  s += ground(1010, '#e3b878', '#ecc88c');
  const R = rng(4); for (let i = 0; i < 10; i++) { const x = R() * W, y = 1100 + R() * 700; s += ell(x, y, 40 + R() * 40, 10, '#c99a5a', 'opacity=".5"'); }
  if (o.haze) s += rect(-200, -200, W + 400, H + 400, '#f3d7a0', `opacity="${o.haze}"`);
  s += particles(t, 'dust', o.haze ? 90 : 40, 5);
  return s;
};
BG.persia_camp = (t, o = {}) => {
  let s = sky([[0, '#121838'], [.7, '#2c2f5e'], [1, '#4a3a5e']]);
  const R = rng(2); for (let i = 0; i < 50; i++) s += circ(R() * W, R() * 900, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
  if (!o.day) s += moon(830, 330, 100);
  s += path('M-200,1150 L200,1000 L520,1100 L860,980 L1280,1150Z', '#2a2848');
  s += tent(160, 1250, .9, '#d9cdb0', '#2a4f9e') + tent(880, 1230, .8, '#e9dcc0', '#b8302b') + tent(520, 1190, .55, '#d9cdb0', '#b8302b');
  s += ground(1240, '#6e5440', '#7e624a');
  s += torch(340, 1300, 1, t) + torch(720, 1290, 1, t);
  s += ell(540, 1400, 520, 120, '#ffb347', 'opacity=".12"');
  return s;
};
BG.persia_day_camp = (t, o = {}) => {
  let s = sky([[0, '#e8a65a'], [1, '#f6dca8']]);
  s += circ(820, 420, 150, '#fff3c8');
  s += path('M-200,1150 L200,1000 L520,1100 L860,980 L1280,1150Z', '#d29a62');
  s += tent(160, 1250, .9, '#e9dcc0', '#2a4f9e') + tent(880, 1230, .8, '#e9dcc0', '#b8302b');
  s += ground(1240, '#e3b878', '#ecc88c');
  s += particles(t, 'dust', 40, 7);
  return s;
};
BG.persia_palace = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#23396f');
  for (let y = 0; y < 1300; y += 60) for (let x = -200 + ((y / 60) % 2) * 60; x < W + 200; x += 120) s += rect(x, y, 116, 56, '#2a4584', 'stroke="#1b2c58" stroke-width="3"');
  s += rosetteBand(150, 110);
  s += rosetteBand(1150, 90, '#1c2f63');
  if (!o.noColumns) s += column(70, 300, 1300) + column(1010, 300, 1300);
  // hanging lamps
  for (const lx of [300, 780]) { const sw = Math.sin(t * 1.4 + lx) * 4; s += g(stroke('M0,0 L0,160', '#8a6a3a', 4) + path('M-40,160 L40,160 L26,200 L-26,200Z', GOLD, `stroke="${GOLD_D}" stroke-width="4"`) + ell(0, 150, 22 + Math.sin(t * 15 + lx) * 3, 30, '#ffb347') + circ(0, 160, 90, '#ffcc66', 'opacity=".12"'), `translate(${lx},260) rotate(${sw})`); }
  s += ground(1300, '#8e2a2a') + rect(-200, 1300, W + 400, 16, GOLD);
  for (let i = 0; i < 5; i++) s += stroke(`M${-100 + i * 320},1316 L${-400 + i * 450},1920`, '#7a2020', 8, 'opacity=".6"');
  if (o.throne) s += throne(o.throneX ?? 540, 1310, o.throneS ?? 1);
  if (o.dark) s += rect(-200, -200, W + 400, H + 400, '#0a0820', `opacity="${o.dark}"`);
  return s;
};
BG.persia_marsh = (t, o = {}) => {
  const sunset = o.sunset;
  let s = sky(sunset ? [[0, '#4a2a6a'], [.45, '#d9604a'], [1, '#f6b86a']] : [[0, '#7fb3d9'], [.55, '#f3d9a0'], [1, '#f6e3b8']]);
  const sy = sunset ? 900 : 380;
  s += rays(780, sy, '#fff6d0', 16, sunset ? .06 : .14, t);
  s += circ(780, sy, sunset ? 220 : 160, sunset ? '#f8743a' : '#fff6d0') + (sunset ? '' : circ(780, sy, 240, '#fff6d0', 'opacity=".3"'));
  s += path('M-200,1010 L120,900 L380,960 L640,880 L900,950 L1280,1010Z', sunset ? '#6a3a5a' : '#c69a6a');
  s += rect(-200, 1000, W + 400, 200, sunset ? '#c2614f' : '#5aa3b5');
  for (let i = 0; i < 8; i++) s += stroke(`M${(i * 160 + t * 20) % (W + 200) - 100},${1040 + (i % 3) * 50} l60,0`, '#fff', 4, 'opacity=".35"');
  s += reeds(t, 1010, { n: 9, h: 200, seed: 8, col: sunset ? '#4a3a40' : '#6f9a4a' });
  s += ground(1190, sunset ? '#7a4a3a' : '#d9b47a', sunset ? '#8a5a46' : '#e6c48c');
  if (o.dim) s += rect(-200, -200, W + 400, H + 400, '#1a0a20', `opacity="${o.dim}"`);
  return s;
};
BG.persia_room = (t, o = {}) => { // queen mother's chamber: purple hangings
  let s = rect(-200, -200, W + 400, H + 400, '#3a1a3e');
  for (let x = -200; x < W + 200; x += 180) s += path(`M${x},0 Q${x + 90},60 ${x + 180},0 L${x + 180},1300 L${x},1300Z`, '#4e2252', 'stroke="#2a0e2e" stroke-width="5"');
  s += rosetteBand(140, 90, '#2a0e2e', '#f2c230', '#d63a2f');
  s += ground(1300, '#5e1a2a') + rect(-200, 1300, W + 400, 14, GOLD);
  s += torch(120, 1300, 1, t) + torch(960, 1300, 1, t);
  return s;
};
BG.study = (t, o = {}) => { // Ctesias at his desk
  let s = rect(-200, -200, W + 400, H + 400, '#4a3326');
  for (let y = 0; y < 1300; y += 80) s += rect(-200, y, W + 400, 6, '#3a271c');
  s += rect(700, 300, 300, 420, '#2a1a3e', 'stroke="#8a6a3a" stroke-width="14"') + moon(850, 460, 60);
  // shelves of scrolls
  s += rect(60, 380, 420, 20, '#8a5a2b') + rect(60, 620, 420, 20, '#8a5a2b');
  for (let i = 0; i < 8; i++) s += ell(100 + i * 50, 345, 22, 34, '#f3e6c4', 'stroke="#b89a5a" stroke-width="4"') + ell(100 + i * 50, 585, 22, 34, '#e8d6a8', 'stroke="#b89a5a" stroke-width="4"');
  s += ground(1300, '#6b4a34');
  return s;
};
BG.museum = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#e9dcc4');
  s += rect(-200, 1100, W + 400, 200, '#b8a47e') + ground(1300, '#9a8a70');
  s += path('M440,-100 L640,-100 L900,1300 L180,1300Z', '#fffbe8', 'opacity=".45"');
  // display case with the old scroll
  s += rect(260, 760, 560, 360, '#c9e6ee', 'opacity=".55" stroke="#8aa9b2" stroke-width="8"');
  s += rect(300, 1120, 480, 180, '#5e4a3a');
  s += g(scrollSvg(1) + g(boatHull(-60, 80, 0, 22, '#9c6a3a', false) + boatHull(-60, 80, 0, 20, '#b98048', true) + circ(-80, -6, 22, P_SKIN, 'stroke="#3a2416" stroke-width="3"'), 'translate(0,10) scale(.9)'), 'translate(540,960) scale(1.15)');
  s += rect(330, 1180, 420, 50, '#c9a16a', 'rx="6"');
  s += `<text x="540" y="1218" text-anchor="middle" font-family="Anton" font-size="34" fill="#3a2416">PLUTARCH · CTESIAS</text>`;
  return s;
};

// =====================================================================
// Cast
// =====================================================================
const HERO = { outfit: 'persian', hair: 'bob', hat: 'tiara', capColor: '#d9b26a', skin: P_SKIN, robe: '#3d63b0', pattern: 'dots' };
const HERO_BARE = { ...HERO, hat: null };
const HERO_RICH = { ...HERO, outfit: 'kandys', robe: '#f0c234', robe2: '#c9302c', belt: '#c9302c', pattern: 'dots', hat: 'band', chains: true };
const KING = { outfit: 'royal', hair: 'bob', hat: 'kidaris', beard: 'persian', skin: P_SKIN, robe: '#6b3fa0', pattern: 'dots' };
const CYRUS = { outfit: 'royal', hair: 'bob', hat: 'tiara', capColor: '#c9302c', capBand: GOLD, beard: 'persian', skin: '#c99a6a', robe: '#b8302b', pattern: 'none' };

window.STORY = {
  title: "The Man Who Couldn't Shut Up",
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO_BARE,
    king: KING,
    cyrus: CYRUS,
    soldierA: { outfit: 'persian', hair: 'bob', hat: 'tiara', capColor: '#a8784a', beard: 'persian', skin: '#b98258', robe: '#2e8b7a', pattern: 'dots', props: ['spear'] },
    soldierB: { outfit: 'persian', hair: 'bob', hat: 'tiara', capColor: '#8a6a4a', beard: 'persian', skin: '#c99a6a', robe: '#b8302b', pattern: 'dots', props: ['spear'] },
    carian: { outfit: 'tunic', hair: 'curly', hat: 'tiara', capColor: '#5e6b3a', beard: 'full', skin: '#c99a6a', robe: '#8a5a3a', pattern: 'none' },
    servant: { outfit: 'persian', hair: 'bald', hat: 'turban', capColor: '#7e3fa0', skin: '#d0a070', robe: '#2e8b57', belt: GOLD, pattern: 'dots' },
    queen: { outfit: 'dress', hair: 'long', hat: 'queen', skin: '#c99a6a', robe: '#9c1f4a', belt: GOLD, collar: GOLD, pattern: 'dots' },
    guestA: { outfit: 'persian', hair: 'bob', hat: 'tiara', capColor: '#c9a16a', beard: 'persian', skin: '#b98258', robe: '#c2742b', pattern: 'dots' },
    guestB: { outfit: 'persian', hair: 'bob', hat: 'turban', capColor: '#2a4f9e', beard: 'persian', skin: '#c99a6a', robe: '#3f8a5f', pattern: 'dots' },
    guestC: { outfit: 'persian', hair: 'bob', hat: 'tiara', capColor: '#e0d0b0', beardColor: '#9a9590', beard: 'persian', skin: '#c58f60', robe: '#7e4fb0', pattern: 'dots' },
    doctor: { outfit: 'toga', hair: 'curly', hairColor: '#7a7570', beard: 'greek', robe: '#f1ece1', robe2: '#2a4f9e', skin: '#e0b48a' },
  },
  captions: {
    skip: ["The Man Who Couldn't Shut Up"],
    red: ['you have to live one', 'so cooked', 'two boats', 'tell you why', 'next to the eye', 'won the war', 'horse blanket', 'I killed him. Me', 'mouth shut', "he's gone", 'favorite son', 'The boats', 'pour it on your face', 'buzzing', 'Day seventeen', 'wrote it all down', 'You did it', 'scaphism'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: "The Man Who Couldn't Shut Up-0.35",
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: "THE MAN WHO COULDN'T SHUT UP", halo: true, bg: '#6e1a1a', char: { ...HERO_RICH, pose: 'cover', expr: 'grimace' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'tunic', hair: 'long', robe: '#2f8f83', belt: '#f2c230', expr: 'happy', props: ['flower'] } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'shaggy', expr: 'shocked' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE POOP SPY', char: { outfit: 'rags', hair: 'curly', expr: 'worried', skin: '#b98a5e' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: "The Man Who Couldn't Shut Up-0.35", bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1640,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', ...HERO_RICH, x: 540, y: 1120, s: 1.1, pose: 'cover', expr: 'grimace',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'scared' }] }],
      overlays: [{ type: 'title', lines: ['<span style="font-size:96px">THE MAN WHO</span>', "COULDN'T<br>SHUT UP"], y: 1150, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're stuck between two boats", bg: 'persia_marsh', music: 'mischief', capY: 1640,
      cam: { s0: 1.0, s1: 1.08, oy: 1250 },
      actors: [{ id: 'boats', custom: BOATS, hero: HERO_BARE, x: 220, y: 1340, s: .95, expr: 'worried', look: 1,
        keys: [{ at: 'head pokes', expr: 'shocked' }, { at: 'head pokes', fx: 'shake', dur: .3 }] }],
      particles: [{ kind: 'flies', n: 3, cx: 300, cy: 1150, spread: 400, seed: 3 }],
      sfx: [{ at: 'boats', name: 'thud', gain: -6 }, { at: 'pokes', name: 'pop', gain: -4 }],
    },
    { at: 'And they keep feeding you honey', bg: 'persia_marsh', capY: 1700,
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [
        { id: 'boats', custom: BOATS, hero: HERO_BARE, x: 260, y: 1300, s: 1.1, expr: 'happy', look: 1 },
        { id: 'servant', x: 820, y: 1700, s: 1.25, pose: 'hold', props: ['honey'], expr: 'happy', look: -1 }],
      sfx: [{ at: 'honey', name: 'squish', gain: -6 }],
    },
    { at: 'But nobody will tell you why', bg: 'persia_marsh', capY: 1640,
      cam: { s0: 1.0, s1: 1.1, oy: 1000 },
      actors: [{ id: 'boats', custom: BOATS, hero: HERO_BARE, x: 380, y: 1000, s: 1.9, expr: 'worried', look: -1, lookY: -1,
        keys: [{ at: 'why', expr: 'scared' }, { at: 'why', fx: 'shake', dur: .3, amp: 8 }] }],
      particles: [{ kind: 'flies', n: 2, cx: 540, cy: 700, spread: 500, seed: 5 }],
    },

    // ---------------- BATTLE ----------------
    { at: 'Persia', bg: 'persia_field', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'soldierA', x: 180, y: 1700, s: 1.1, expr: 'neutral', z: 1 },
        { id: 'soldierB', x: 900, y: 1700, s: 1.1, expr: 'angry', flip: true, z: 1 },
        { id: 'hero', x: 540, y: 1780, s: 1.4, expr: 'happy', props: ['spear'], z: 2 }],
      overlays: [{ type: 'location', title: 'PERSIA', sub: '401 BC', y: 170 }],
    },
    { at: 'Two royal brothers', bg: 'persia_field',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'king', x: 260, y: 1760, s: 1.3, expr: 'angry', pose: 'point', z: 1, keys: [{ at: 'fighting', fx: 'shake', dur: .3 }] },
        { id: 'cyrus', x: 820, y: 1760, s: 1.3, expr: 'angry', pose: 'point', flip: true, z: 1, keys: [{ at: 'fighting', fx: 'shake', dur: .3 }] }],
      front: (t, lt, sh) => { const k = popScale(t, sh.R('crown'), .3); return k > 0 ? g(path('M-80,0 L-90,-90 L-40,-50 L0,-110 L40,-50 L90,-90 L80,0Z', GOLD, `stroke="${GOLD_D}" stroke-width="6"`) + circ(0, -40, 14, '#d63a2f'), `translate(540,${560 + Math.sin(t * 3) * 10}) scale(${k * 1.4})`) : ''; },
      sfx: [{ at: 'brothers', name: 'slash', gain: -6 }, { at: 'crown', name: 'sparkle', gain: -6 }],
    },
    { at: "You're a young soldier", bg: 'persia_field', bgo: { haze: .45 },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.45, expr: 'worried', props: ['spear'], look: 1 }],
    },
    { at: 'A rider charges', bg: 'persia_field', bgo: { haze: .35 }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'rider', custom: RIDER, rider: CYRUS, expr: 'angry', flip: true, gallop: true, x: 760, y: 1250, s: .45,
        keys: [{ at: 0, x: 620, y: 1750, s: 1.15, dur: 1.4, ease: 'in' }] }],
      sfx: [{ at: 'charges', name: 'whoosh_big', gain: -4 }, { at: 'right at you', name: 'boom', gain: -8 }],
    },
    { at: 'So you throw your spear', bg: 'persia_field', bgo: { haze: .3 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 360, y: 1760, s: 1.4, expr: 'scared', pose: 'swing', props: ['spear'], spearRot: -20,
        keys: [{ at: 'throw', props: [], expr: 'grimace' }, { at: 'throw', fx: 'tilt', dur: .4, amp: 15 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('throw'); if (t < t0) return ''; const q = clamp((t - t0) / .45); return g(spearSvg(560), `translate(${lerp(470, 1350, q)},${lerp(950, 760, q)}) rotate(${lerp(40, 75, q)})`); },
      sfx: [{ at: 'throw', name: 'whoosh_fast' }],
    },
    { at: 'It hits him', bg: 'persia_field', bgo: { haze: .3 },
      cam: { s0: 1.15, s1: 1.2, oy: 1000 },
      actors: [{ id: 'rider', custom: RIDER, rider: CYRUS, expr: 'angry', flip: true, x: 620, y: 1800, s: 1.1,
        keys: [{ at: 'hits', expr: 'shocked' }, { at: 'eye', riderRot: 0 }] }],
      front: (t, lt, sh) => bonkStars(560, 1050, t, sh.R('hits')),
      overlays: [{ type: 'flash', at: 'hits', dur: .2, color: '#fff' }],
      shakes: [{ at: 'hits', amp: 22, dur: .35 }],
      sfx: [{ at: 'hits', name: 'thud' }],
    },

    // ---------------- NIGHT ----------------
    { at: 'That night', bg: 'persia_camp', music: 'dark', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'soldierA', x: 240, y: 1760, s: 1.2, expr: 'shocked', pose: 'armsUp', props: [], keys: [{ at: 'crazy', fx: 'hop', dur: .35, amp: 40 }] },
        { id: 'soldierB', x: 830, y: 1760, s: 1.2, expr: 'scared', pose: 'armsUp', props: [], flip: true, keys: [{ at: 'crazy', fx: 'hop', dur: .35, amp: 40 }] }],
      sfx: [{ at: 'crazy', name: 'gong', gain: -8 }],
    },
    { at: "The king's brother is dead", bg: 'persia_camp',
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      back: (t) => rect(140, 1560, 800, 120, '#b8302b', 'rx="10" stroke="#7e1a16" stroke-width="6"'),
      actors: [
        { id: 'soldierA', x: 200, y: 1460, s: .9, expr: 'sad', z: 1 },
        { id: 'soldierB', x: 880, y: 1460, s: .9, expr: 'sad', flip: true, z: 1 },
        { id: 'cyrus', x: 860, y: 1620, s: 1.05, rot: -90, expr: 'dead', z: 2, shadow: false }],
      sfx: [{ at: 'dead', name: 'sad', gain: -4 }],
    },
    { at: 'Wait', bg: 'persia_camp',
      cam: { s0: 1.3, s1: 1.38, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.6, expr: 'worried', pose: 'hold', look: -1,
        keys: [{ at: 'That was you', expr: 'shocked' }, { at: 'That was you', fx: 'shake', dur: .35 }] }],
      sfx: [{ at: 'That was you', name: 'uhoh', gain: -6 }],
    },
    { at: 'You just won the war', bg: 'sunvoid', bgo: { top: '#c9692a', bot: '#7a2a1a', sunCol: '#f2c230' }, trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.45, expr: 'happy', pose: 'armsUp', keys: [{ at: 'won', fx: 'hop', dur: .4, amp: 60 }] }],
      particles: [{ kind: 'sparkles', n: 30, seed: 4 }],
      sfx: [{ at: 'won', name: 'fanfare', gain: -4 }],
    },

    // ---------------- THE DEAL ----------------
    { at: 'So the king gives you', bg: 'persia_palace', bgo: { throne: true, throneX: 300, throneS: .8 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'king', x: 300, y: 1700, s: 1.25, expr: 'smug', pose: 'point', z: 1 },
        { id: 'hero', x: 800, y: 1760, s: 1.35, expr: 'worried', flip: true, z: 2,
          keys: [{ at: 'golden robe', ...{ outfit: 'kandys', robe: '#f0c234', robe2: '#c9302c', belt: '#c9302c', hat: 'band' } }, { at: 'golden robe', fx: 'squash', dur: .3 }, { at: 'golden robe', expr: 'happy' },
                 { at: 'gold chains', chains: true }, { at: 'gold chains', fx: 'hop', dur: .3, amp: 30 }] }],
      particles: [{ kind: 'sparkles', n: 14, seed: 7 }],
      sfx: [{ at: 'golden robe', name: 'sparkle' }, { at: 'gold chains', name: 'ding', gain: -6 }],
    },
    { at: 'He says', bg: 'persia_palace', bgo: { noColumns: true },
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'king', x: 280, y: 1800, s: 1.4, expr: 'smug', talk: true, z: 1, keys: [{ at: 'blanket$', talk: false }] },
        { id: 'hero', ...HERO_RICH, x: 820, y: 1800, s: 1.3, flip: true, expr: 'happy', pose: 'hold', z: 2,
          keys: [{ at: 'horse blanket', props: ['blanket'], expr: 'worried' }, { at: 'horse blanket', fx: 'hop', dur: .3, amp: 25 }] }],
      sfx: [{ at: 'horse blanket', name: 'pop' }],
    },
    { at: 'Because the king tells everyone', bg: 'persia_palace',
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [{ id: 'king', x: 540, y: 1450, s: 1.15, expr: 'smug', pose: 'armsUp', talk: true,
        keys: [{ at: 'I killed', pose: 'point', hands: [[-90, -125], [20, -220]] }, { at: 'Me', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1700, bow: true, s: 1.1, seed: 6 }),
      overlays: [{ type: 'bubble', at: 'I killed', text: 'I KILLED HIM.<br>ME!', x: 760, y: 700 }],
      capY: 1290,
    },
    { at: 'One rule', bg: 'persia_palace', bgo: { noColumns: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', ...HERO_RICH, x: 540, y: 1800, s: 1.45, expr: 'worried',
        keys: [{ at: 'mouth shut', pose: 'cover', expr: 'grimace' }, { at: 'shut', fx: 'squash', dur: .3 }] }],
      overlays: [{ type: 'poster', at: 'Keep your', lines: [['KEEP YOUR', 'w'], ['MOUTH SHUT', 'r']], y: 130, sizes: [120, 160] }],
    },
    { at: 'Another soldier brags', bg: 'persia_day_camp', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'carian', x: 540, y: 1780, s: 1.45, expr: 'smug', pose: 'armsUp', talk: true,
        keys: [{ at: 'I killed', expr: 'angry' }, { at: 'I killed', fx: 'hop', dur: .3, amp: 40 }] }],
      overlays: [{ type: 'bubble', at: 'no', text: 'NO, I<br>KILLED HIM!', x: 760, y: 640 }],
    },
    { at: 'Ten days later', bg: 'persia_day_camp', music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => g(path(`M-100,-30 Q-110,-150 0,-150 Q100,-150 110,-30Z`, '#5e6b3a', 'stroke="#3a4424" stroke-width="5"'), 'translate(560,1640) rotate(-20)') + g(spearSvg(420), 'translate(480,1700) rotate(80)'),
      actors: [{ id: 'hero', ...HERO_RICH, x: 900, y: 1500, s: .9, expr: 'scared', z: -1 }],
      particles: [{ kind: 'flies', n: 2, cx: 560, cy: 1500, spread: 200, seed: 2 }],
      overlays: [{ type: 'label', at: 'Ten', text: '10 DAYS LATER', size: 120, y: 170 }],
      sfx: [{ at: 'gone', name: 'sad', gain: -4 }],
    },
    { at: 'You stay quiet', bg: 'persia_palace', bgo: { noColumns: true }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', ...HERO_RICH, x: 540, y: 1780, s: 1.45, expr: 'grimace', pose: 'cover',
        keys: [{ at: "You're rich", pose: 'armsUp', expr: 'happy' }, { at: "You're rich", fx: 'hop', dur: .3, amp: 40 }, { at: "You're alive", fx: 'hop', dur: .3, amp: 40 }] }],
      front: (t, lt, sh) => t > sh.R("You're rich") ? particles(t, 'sparkles', 24, 11) : '',
      sfx: [{ at: "You're rich", name: 'sparkle' }, { at: "You're alive", name: 'pop' }],
    },

    // ---------------- THE DINNER ----------------
    { at: 'Then, a fancy dinner', bg: 'persia_palace', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'guestA', x: 170, y: 1560, s: 1.0, expr: 'happy' },
        { id: 'hero', ...HERO_RICH, x: 540, y: 1560, s: 1.05, expr: 'happy', props: ['cup'], pose: 'hold' },
        { id: 'guestB', x: 910, y: 1560, s: 1.0, expr: 'happy', flip: true }],
      front: (t) => feastTable(1500, t),
      sfx: [{ at: 'dinner', name: 'little_bell', gain: -6 }],
    },
    { at: 'A smiling servant', bg: 'persia_palace', bgo: { noColumns: true },
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [
        { id: 'hero', ...HERO_RICH, x: 330, y: 1680, s: 1.3, expr: 'happy', pose: 'hold', props: ['cup'], hands: [[-90, -125], [150, -190]] },
        { id: 'servant', x: 800, y: 1680, s: 1.3, expr: 'happy', flip: true, props: ['pitcher'], hands: [[-90, -125], [160, -200]], pitcherRot: 0,
          keys: [{ at: 'filling', pitcherRot: -55, dur: .3 }] }],
      front: (t, lt, sh) => { const t0 = sh.R('filling') + .25; if (t < t0) return ''; return stroke('M575,1250 Q560,1330 545,1410', '#7a1f3a', 14) + feastTable(1640, t, { items: [[120, 'bread'], [960, 'grapes']] }); },
      back: () => '',
      sfx: [{ at: 'filling', name: 'squish', gain: -8 }],
    },
    { at: 'Nice robe', bg: 'persia_palace', bgo: { noColumns: true },
      cam: { s0: 1.25, s1: 1.3, oy: 950 },
      actors: [{ id: 'servant', x: 540, y: 1880, s: 1.55, expr: 'smug', talk: true, keys: [{ at: 'he says', talk: false }, { at: 'All that', talk: true }, { at: 'blanket$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'Nice robe', until: 'All that', text: 'NICE ROBE.', x: 540, y: 460 },
                 { type: 'bubble', at: 'All that', text: 'ALL THAT FOR A HORSE BLANKET?', x: 540, y: 460 }],
    },
    { at: 'Everybody laughs', bg: 'persia_palace',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'guestA', x: 160, y: 1560, s: 1.0, expr: 'happy', keys: [{ at: 'laughs', fx: 'hop', dur: .3, amp: 35 }, { at: 'laughs+0.35', fx: 'hop', dur: .3, amp: 35 }] },
        { id: 'hero', ...HERO_RICH, x: 540, y: 1560, s: 1.05, expr: 'grimace', props: ['cup'], pose: 'hold', shiver: 2 },
        { id: 'guestB', x: 920, y: 1560, s: 1.0, expr: 'happy', flip: true, keys: [{ at: 'laughs+0.15', fx: 'hop', dur: .3, amp: 35 }, { at: 'laughs+0.5', fx: 'hop', dur: .3, amp: 35 }] }],
      front: (t) => feastTable(1500, t),
      sfx: [{ at: 'laughs', name: 'pop_hi', gain: -6 }],
    },
    { at: "Don't say it", bg: 'persia_palace', bgo: { noColumns: true, dark: .35 },
      cam: { s0: 1.3, s1: 1.5, oy: 900 },
      actors: [{ id: 'hero', ...HERO_RICH, x: 540, y: 1900, s: 1.6, expr: 'grimace', pose: 'hold', props: ['cup'], shiver: 3, sweat: true }],
      sfx: [{ at: "Don't say it", name: 'tick', gain: -4 }],
      music: null,
    },
    { at: 'I killed him! With', bg: 'sunvoid', bgo: { top: '#7a1a1a', bot: '#2a0808', sunCol: '#e8352b' }, trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', ...HERO_RICH, x: 540, y: 1780, s: 1.45, expr: 'angry', pose: 'armsUp', props: ['cup'], talk: true,
        keys: [{ at: 'I killed', fx: 'shake', dur: .4, amp: 14 }, { at: 'With this hand', pose: 'wave', fx: 'hop', dur: .3, amp: 40 }] }],
      shakes: [{ at: 'I killed', amp: 20, dur: .4 }],
      sfx: [{ at: 'With this hand', name: 'boom', gain: -6 }],
    },
    { at: 'The room goes silent', bg: 'persia_palace', music: null,
      cam: { s0: 1.06, s1: 1.0 },
      actors: [
        { id: 'guestA', x: 160, y: 1560, s: 1.0, expr: 'shocked', look: 1 },
        { id: 'hero', ...HERO_RICH, x: 540, y: 1560, s: 1.05, expr: 'shocked', props: ['cup'], pose: 'wave' },
        { id: 'guestB', x: 920, y: 1560, s: 1.0, expr: 'shocked', flip: true, look: -1 }],
      front: (t) => feastTable(1500, t),
    },
    { at: 'That servant works', bg: 'persia_room', music: 'dark',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'servant', x: 280, y: 1780, s: 1.3, expr: 'smug', look: 1, talk: true },
        { id: 'queen', x: 780, y: 1760, s: 1.4, expr: 'neutral', flip: true, keys: [{ at: "king's mother", fx: 'squash', dur: .3 }] }],
      overlays: [{ type: 'label', at: "king's mother", text: "THE KING'S MOTHER", size: 90, y: 170 }],
    },
    { at: 'And you killed her favorite son', bg: 'persia_room',
      cam: { s0: 1.25, s1: 1.35, oy: 950 },
      actors: [{ id: 'queen', x: 540, y: 1880, s: 1.6, expr: 'sad', keys: [{ at: 'favorite son', expr: 'angry' }, { at: 'favorite son', fx: 'shake', dur: .4, amp: 12 }] }],
      sfx: [{ at: 'favorite son', name: 'boom', gain: -6 }],
    },
    { at: 'So the king picks', bg: 'persia_palace', bgo: { throne: true, dark: .3 },
      cam: { s0: 1.1, s1: 1.2, oy: 1100 },
      actors: [{ id: 'king', x: 540, y: 1700, s: 1.35, expr: 'smug', pose: 'hold' }],
    },
    { at: 'The boats', bg: 'persia_marsh', trans: 'flash',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'boats', custom: BOATS, empty: true, lid: 140, x: 140, y: 1400, s: .95 }],
      sfx: [{ at: 'boats', name: 'gong', gain: -4 }],
      capY: 1700,
    },
    { at: 'They feed you milk', bg: 'persia_marsh', capY: 1720,
      cam: { s0: 1.1, s1: 1.16, oy: 1200 },
      actors: [
        { id: 'boats', custom: BOATS, hero: HERO_BARE, x: 260, y: 1300, s: 1.1, expr: 'worried', look: 1,
          keys: [{ at: 'pour it', honey: true, honeyT: 0 }, { at: 'pour it', expr: 'scared' }] },
        { id: 'servant', x: 800, y: 1700, s: 1.25, pose: 'hold', props: ['honey'], expr: 'happy', look: -1 }],
      sfx: [{ at: 'pour', name: 'squish', gain: -4 }],
    },
    { at: 'And they leave you in the sun', bg: 'persia_marsh',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'boats', custom: BOATS, hero: HERO_BARE, honey: true, x: 240, y: 1450, s: .6, expr: 'worried' },
        { id: 'servant', x: 760, y: 1450, s: .7, flip: true, expr: 'happy', keys: [{ at: 0.1, x: 1300, dur: 1.6, ease: 'linear' }] }],
      capY: 1660,
    },
    { at: 'Then you hear buzzing', bg: 'persia_marsh',
      cam: { s0: 1.0, s1: 1.1, oy: 1000 },
      actors: [{ id: 'boats', custom: BOATS, hero: HERO_BARE, honey: true, x: 380, y: 1000, s: 1.9, expr: 'worried', look: 1,
        keys: [{ at: 'buzzing', look: -1, expr: 'scared' }] }],
      particles: [{ kind: 'flies', n: 4, cx: 700, cy: 700, spread: 500, seed: 6 }],
      sfx: [{ at: 'buzzing', name: 'uhoh', gain: -6 }],
      capY: 1640,
    },
    { at: 'Day one', bg: 'persia_marsh', capY: 1700,
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [{ id: 'boats', custom: BOATS, hero: HERO_BARE, honey: true, x: 240, y: 1300, s: 1.0, expr: 'scared' }],
      particles: [{ kind: 'flies', n: 7, cx: 400, cy: 1200, spread: 600, seed: 7 }],
      overlays: [{ type: 'day', at: 'Day one', from: 1, to: 1, countDur: .2, y: 140 }],
    },
    { at: 'Day five', bg: 'persia_marsh', bgo: { dim: .15 }, capY: 1700,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'boats', custom: BOATS, hero: HERO_BARE, honey: true, x: 300, y: 1420, s: .65, expr: 'sick' }],
      front: (t) => reeds(t, 1700, { n: 12, h: 520, seed: 4 }),
      particles: [{ kind: 'flies', n: 16, cx: 520, cy: 1350, spread: 700, seed: 8 }],
      overlays: [{ type: 'day', at: 'Day five', from: 1, to: 5, countDur: .4, y: 140 }],
    },
    { at: 'Day seventeen', bg: 'persia_marsh', bgo: { sunset: true }, capY: 1290,
      cam: { s0: 1.0, s1: 1.04 },
      front: (t) => reeds(t, 1920, { n: 16, h: 900, seed: 9, col: '#3a2a34' }),
      particles: [{ kind: 'flies', n: 22, cx: 540, cy: 1300, spread: 900, seed: 9 }],
      overlays: [{ type: 'day', at: 'Day seventeen', from: 5, to: 17, countDur: .6, y: 140 }],
      sfx: [{ at: 'seventeen', name: 'sad', gain: -4 }],
    },

    // ---------------- AFTERMATH ----------------
    { at: 'The king wanted you quiet', bg: 'persia_palace', bgo: { throne: true, dark: .3 },
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'king', x: 540, y: 1760, s: 1.5, expr: 'smug', pose: 'cover', hands: [[-90, -125], [20, -230]] }],
    },
    { at: 'And now, you are', bg: 'persia_marsh', bgo: { sunset: true, dim: .4 }, music: null,
      cam: { s0: 1.04, s1: 1.0 },
      front: (t) => reeds(t, 1920, { n: 16, h: 760, seed: 2, col: '#2a1e28' }),
      particles: [{ kind: 'flies', n: 3, cx: 540, cy: 1100, spread: 600, seed: 12 }],
    },
    { at: 'But his own Greek doctor', bg: 'study', music: 'wonder',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'doctor', x: 540, y: 1780, s: 1.45, expr: 'neutral', pose: 'hold', props: ['scroll'], open: .1,
        keys: [{ at: 'wrote', open: 1, dur: .6 }, { at: 'wrote', expr: 'smug' }] }],
      overlays: [{ type: 'label', at: 'Greek doctor', text: 'CTESIAS', size: 120, y: 170 }],
      sfx: [{ at: 'wrote', name: 'whoosh', gain: -6 }, { at: 'down', name: 'ding', gain: -6 }],
    },
    { at: 'years later', bg: 'museum',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1740, phones: true, s: 1.1, seed: 8 }),
      overlays: [{ type: 'label', at: 'years later', text: '2,400 YEARS LATER', size: 100, y: 170 }],
      sfx: [{ at: 'You did it', name: 'reveal_hit', gain: -6 }],
      capY: 1420,
    },
    { at: 'This is based on a true story', bg: 'persia_palace', bgo: { throne: true, dark: .5 },
      cam: { s0: 1.0, s1: 1.15, oy: 1150 },
      actors: [{ id: 'king', x: 540, y: 1700, s: 1.0, expr: 'smug' }],
    },
    { at: 'Just look up', bg: 'persia_marsh', bgo: { sunset: true },
      cam: { s0: 1.1, s1: 1.2, oy: 1100 },
      actors: [{ id: 'boats', custom: BOATS, hero: HERO_BARE, x: 260, y: 1250, s: 1.1, expr: 'worried', look: 1,
        keys: [{ at: 'scaphism$+0.35', expr: 'scared' }] }],
      particles: [{ kind: 'flies', n: 3, cx: 400, cy: 1100, spread: 400, seed: 13 }],
      overlays: [{ type: 'search', at: 'Just look', text: 'SCAPHISM', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'scaphism$+0.35', name: 'boom', gain: -4 }],
      capY: 1700,
    },
  ],
};
