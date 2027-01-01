// MISS UNSINKABLE (miss_unsinkable) — storyboard.
// Violet Jessop: stewardess on RMS Olympic (HMS Hawke collision, 1911), survivor of Titanic (1912, lifeboat 16, the baby)
// and of the hospital ship Britannic (1916, lifeboat pulled toward the propellers, head injury).
// Deaths are implied only (lights going under). Episode-only art lives at the top (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const VJ_TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
const VJ_NAVY = '#26304f', VJ_BUFF = '#e0a041', VJ_HULL = '#1d1d24';

// ---------- outfits: stewardess (navy dress + white apron), nurse (blue dress + red-cross apron), labcoat ----------
OUTFITS.stewardess = { robe: VJ_NAVY, belt: '#f4f1ea', collar: '#f4f1ea' };
OUTFITS.nurse = { robe: '#5a86c4', belt: '#f4f1ea', collar: '#f4f1ea' };
OUTFITS.gown = { robe: '#8a4a6a', belt: '#5a2a44', collar: '#f4f1ea' };
function vjRobePath(o) {
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, hw = 98 * thinK, top = -300, bot = -14;
  return `M${-sw},${top + 20} Q${-sw},${top} ${-sw + 20},${top} L${sw - 20},${top} Q${sw},${top} ${sw},${top + 20} L${hw},${bot} Q${hw},${bot + 6} ${hw - 10},${bot + 6} L${-hw + 10},${bot + 6} Q${-hw},${bot + 6} ${-hw},${bot} Z`;
}
const _vjBody = body;
body = o => {
  const out = o.outfit;
  if (out !== 'stewardess' && out !== 'nurse' && out !== 'gown') return _vjBody(o);
  const def = OUTFITS[out], robe = o.robe || def.robe;
  let s = _vjBody({ ...o, outfit: 'dress', robe, belt: o.belt || def.belt, collar: o.collar || def.collar, pattern: 'none' });
  const rp = path(vjRobePath(o), robe, `stroke="${shade(robe, -.28)}" stroke-width="5"`);
  let deco = '';
  if (out === 'stewardess' || out === 'nurse') {
    deco += path('M-52,-150 L52,-150 L70,-10 L-70,-10Z', '#fbf9f2', 'stroke="#cfc8b8" stroke-width="4"');       // apron
    deco += path('M-40,-250 L40,-250 L46,-150 L-46,-150Z', '#fbf9f2', 'stroke="#cfc8b8" stroke-width="4"');      // bib
    if (out === 'nurse') deco += rect(-12, -232, 24, 64, '#d8262e') + rect(-32, -212, 64, 24, '#d8262e');
    else deco += circ(0, -200, 7, '#cfc8b8') + circ(0, -175, 7, '#cfc8b8');
  }
  if (out === 'gown') deco += stroke('M-80,-90 Q0,-70 80,-90', shade(robe, .25), 10) + stroke('M-88,-50 Q0,-30 88,-50', shade(robe, .25), 10);
  s = s.replace(rp, rp + deco);
  return s;
};

// ---------- hats ----------
const _vjHat = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'stewcap': // small white frilled cap
      return path(`M${-r * .8},${-r * .62} Q0,${-r * 1.15} ${r * .8},${-r * .62} Q0,${-r * .78} ${-r * .8},${-r * .62}Z`, '#fbf9f2', 'stroke="#cfc8b8" stroke-width="5"')
        + stroke(`M${-r * .75},${-r * .66} Q${-r * .5},${-r * .8} ${-r * .3},${-r * .7} Q${-r * .1},${-r * .88} ${r * .1},${-r * .72} Q${r * .3},${-r * .88} ${r * .5},${-r * .72} Q${r * .65},${-r * .82} ${r * .75},${-r * .66}`, '#e4ded0', 4);
    case 'nursecap': { // white veil with a red cross
      let s = path(`M${-r * 1.08},${r * .9} Q${-r * 1.22},${-r * .4} ${-r * .9},${-r * .8} Q0,${-r * 1.3} ${r * .9},${-r * .8} Q${r * 1.22},${-r * .4} ${r * 1.08},${r * .9} L${r * .95},${r * .2} Q${r * .9},${-r * .52} 0,${-r * .6} Q${-r * .9},${-r * .52} ${-r * .95},${r * .2}Z`, '#fbf9f2', 'stroke="#cfc8b8" stroke-width="5"');
      s += rect(-r * .08, -r * 1.08, r * .16, r * .36, '#d8262e') + rect(-r * .18, -r * .98, r * .36, r * .16, '#d8262e');
      return s;
    }
    case 'officercap': {
      const c = VJ_NAVY;
      return path(`M${-r * 1.0},${-r * .45} Q${-r * 1.2},${-r * 1.2} 0,${-r * 1.22} Q${r * 1.2},${-r * 1.2} ${r * 1.0},${-r * .45}Z`, '#f4f1ea', 'stroke="#bcb6a8" stroke-width="5"')
        + rect(-r * 1.02, -r * .64, r * 2.04, r * .24, c, 'rx="6"')
        + path(`M${-r * .95},${-r * .42} Q0,${-r * .1} ${r * .95},${-r * .42} L${r * .9},${-r * .36} Q0,${-r * .02} ${-r * .9},${-r * .36}Z`, '#141c30')
        + circ(0, -r * .52, r * .13, '#e4b33d', 'stroke="#a87a10" stroke-width="4"');
    }
    case 'bighat': { // Edwardian wide hat with a feather
      const c = o.hatCol || '#5a2a44';
      return path(`M${-r * 1.7},${-r * .55} Q0,${-r * .9} ${r * 1.7},${-r * .55} Q${r * 1.5},${-r * .35} 0,${-r * .42} Q${-r * 1.5},${-r * .35} ${-r * 1.7},${-r * .55}Z`, c, `stroke="${shade(c, -.3)}" stroke-width="5"`)
        + path(`M${-r * .85},${-r * .62} Q${-r * .8},${-r * 1.35} 0,${-r * 1.35} Q${r * .8},${-r * 1.35} ${r * .85},${-r * .62}Z`, c, `stroke="${shade(c, -.3)}" stroke-width="5"`)
        + rect(-r * .86, -r * .82, r * 1.72, r * .18, '#f0d9a0')
        + path(`M${r * .4},${-r * .9} Q${r * 1.3},${-r * 1.9} ${r * 1.5},${-r * 1.3} Q${r * 1.1},${-r * 1.2} ${r * .55},${-r * .85}Z`, '#f4f1ea', 'stroke="#cfc8b8" stroke-width="4"');
    }
    case 'headmirror':
      return rect(-r * 1.0, -r * .72, r * 2.0, r * .14, '#3a3a44', 'rx="5"') + circ(0, -r * .72, r * .3, '#dfe6ee', 'stroke="#7f8a95" stroke-width="6"') + circ(-r * .08, -r * .8, r * .09, '#fff');
    default: return _vjHat(o, r);
  }
};

// ---------- held props ----------
function vjBaby(s = 1) {
  return g(ell(0, 0, 70, 48, '#f6f2ea', 'stroke="#cfc8b8" stroke-width="5"') + path('M-70,0 Q-40,40 40,40 Q70,30 70,0', '#e8dcc8', 'stroke="#cfc8b8" stroke-width="4"')
    + circ(-28, -8, 34, '#e8bf94', 'stroke="#b8926a" stroke-width="4"') + stroke('M-40,-10 Q-36,-6 -32,-10 M-24,-10 Q-20,-6 -16,-10', INK, 3) + ell(-38, 2, 6, 4, '#f08a8a', 'opacity=".6"') + ell(-14, 2, 6, 4, '#f08a8a', 'opacity=".6"'), `scale(${s})`);
}
function vjBook() { return rect(-60, -44, 120, 88, '#8a2a2a', 'rx="6" stroke="#4e1616" stroke-width="5"') + rect(-52, -38, 50, 76, '#f4efe0') + rect(2, -38, 50, 76, '#f4efe0') + stroke('M-44,-20 L-10,-20 M-44,-4 L-10,-4 M-44,12 L-10,12 M10,-20 L44,-20 M10,-4 L44,-4', '#b9ad92', 3); }
function vjToothbrush() { return g(rect(-8, -120, 16, 150, '#4fb0d9', 'rx="8" stroke="#2a6f8f" stroke-width="4"') + rect(-14, -160, 28, 50, '#fff', 'rx="6" stroke="#9aa5b1" stroke-width="4"') + stroke('M-10,-150 L10,-150 M-10,-136 L10,-136 M-10,-122 L10,-122', '#9aa5b1', 3)); }
function vjHandset() { return g(stroke('M0,-70 Q-20,0 0,70', '#1b1b20', 26) + ell(0, -76, 24, 20, '#1b1b20') + ell(0, 76, 24, 20, '#1b1b20')); }
function vjTray() { return g(ell(0, 0, 110, 18, '#cfd6de', 'stroke="#7f8a95" stroke-width="5"') + path('M-40,-10 L-30,-70 L-10,-70 L0,-10Z', '#f4f1ea', 'stroke="#9aa5b1" stroke-width="4"') + path('M20,-10 Q20,-50 45,-50 Q70,-50 70,-10Z', '#f4f1ea', 'stroke="#9aa5b1" stroke-width="4"') + ell(45, -44, 20, 5, '#8a5a32')); }
function vjRing(s = 1) { // life ring
  let p = circ(0, 0, 90, 'none', 'stroke="#f4f1ea" stroke-width="44"');
  for (let i = 0; i < 4; i++) p += path(`M${Math.cos(i * Math.PI / 2 + .3) * 68},${Math.sin(i * Math.PI / 2 + .3) * 68} A68,68 0 0 1 ${Math.cos(i * Math.PI / 2 + .75) * 68},${Math.sin(i * Math.PI / 2 + .75) * 68} L${Math.cos(i * Math.PI / 2 + .75) * 112},${Math.sin(i * Math.PI / 2 + .75) * 112} A112,112 0 0 0 ${Math.cos(i * Math.PI / 2 + .3) * 112},${Math.sin(i * Math.PI / 2 + .3) * 112}Z`, '#d8262e');
  p += circ(0, 0, 112, 'none', 'stroke="#3a2416" stroke-width="5"') + circ(0, 0, 68, 'none', 'stroke="#3a2416" stroke-width="5"');
  return g(p, `scale(${s})`);
}
function vjSuitcase() { return rect(-70, -50, 140, 100, '#8a5a32', 'rx="10" stroke="#4e2f17" stroke-width="6"') + stroke('M-25,-50 Q-25,-80 0,-80 Q25,-80 25,-50', '#4e2f17', 8) + rect(-70, -8, 140, 12, '#4e2f17'); }
const _vjProps = propsSvg;
propsSvg = (o, front) => {
  let s = _vjProps(o, front);
  if (!front) return s;
  const P = o.props || [];
  const [lx, ly] = handPositions(o)[0], [hx, hy] = handPositions(o)[1];
  const mx = (lx + hx) / 2, my = (ly + hy) / 2;
  if (P.includes('baby')) s += g(vjBaby(1), `translate(${mx},${my - 20}) rotate(${o.babyRot ?? -8})`) + circ(lx, ly, 21, o.skin || SKIN) + circ(hx, hy, 21, o.skin || SKIN);
  if (P.includes('book')) s += g(vjBook(), `translate(${mx},${my - 30})`) + circ(lx, ly, 21, o.skin || SKIN) + circ(hx, hy, 21, o.skin || SKIN);
  if (P.includes('toothbrush')) s += g(vjToothbrush(), `translate(${hx},${hy + 20}) rotate(${o.tbRot ?? 12})`) + circ(hx, hy, 21, o.skin || SKIN);
  if (P.includes('handset')) s += g(vjHandset(), `translate(${hx - 10},${hy - 10}) rotate(${o.hsRot ?? 20})`) + circ(hx, hy, 21, o.skin || SKIN);
  if (P.includes('tray')) s += g(vjTray(), `translate(${hx + 10},${hy - 16})`) + circ(hx, hy, 21, o.skin || SKIN);
  if (P.includes('ring')) s += g(vjRing(.9), `translate(${mx},${my - 20})`) + circ(lx, ly, 21, o.skin || SKIN) + circ(hx, hy, 21, o.skin || SKIN);
  if (P.includes('suitcase')) s += g(vjSuitcase(), `translate(${hx},${hy + 60})`) + circ(hx, hy, 21, o.skin || SKIN);
  return s;
};

// ---------- scenery helpers ----------
function vjSea(t, y, col = '#2f6f98', col2 = '#7cb8d8', h = H) {
  let s = rect(-200, y, W + 400, h + 400, col) + rect(-200, y, W + 400, 10, col2, 'opacity=".6"');
  for (let i = 0; i < 9; i++) { const yy = y + 30 + i * (40 + i * 6), ph = t * 30 * (1 + i * .1); for (let j = -1; j < 7; j++) s += stroke(`M${j * 200 + (ph + i * 70) % 200 - 100},${yy} q25,-12 50,0`, col2, 5 + i * .6, 'opacity=".6"'); }
  return s;
}
function vjWaterFront(t, y, col = '#2f6f98', col2 = '#7cb8d8') { // choppy water band in front of actors
  let s = path(`M-200,${y} ` + Array.from({ length: 16 }, (_, i) => `Q${-150 + i * 100},${y - 26 + Math.sin(t * 3 + i) * 10} ${-100 + i * 100},${y}`).join(' ') + ` L1300,${H + 200} L-200,${H + 200}Z`, col, `stroke="${col2}" stroke-width="8"`);
  for (let i = 0; i < 5; i++) s += stroke(`M${(i * 250 + t * 40) % 1300 - 120},${y + 70 + i * 40} q30,-14 60,0`, col2, 6, 'opacity=".6"');
  return s;
}
function vjStars(t, n = 50, yMax = 900, seed = 2) { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += circ(R() * W, R() * yMax, 2 + R() * 2.5, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); return s; }
function vjSmoke(x, y, t, s = 1, col = '#5a5660') { let p = ''; for (let i = 0; i < 4; i++) { const q = ((t * .35 + i / 4) % 1); p += circ(x - q * 220 * s, y - q * 260 * s, (30 + q * 60) * s, col, `opacity="${.55 * (1 - q)}"`); } return p; }

const VJ_SKIES = {
  day: [[0, '#79b4dc'], [.7, '#d6ecf2'], [1, '#f4efe0']],
  night: [[0, '#070b1e'], [1, '#1e2c55']],
  grey: [[0, '#5e6b7c'], [1, '#b9c2cc']],
  aegean: [[0, '#4f9ad6'], [.7, '#bfe3f2'], [1, '#f6f0da']],
  dawn: [[0, '#5a6ea8'], [.6, '#f0a890'], [1, '#f8dcb0']],
};
const VJ_SEAS = { day: ['#2f6f98', '#7cb8d8'], night: ['#0e1a38', '#2f4a7a'], grey: ['#3f5468', '#8a9cb0'], aegean: ['#1f7fb0', '#7fd0ea'], dawn: ['#4a5f8a', '#b0a0b8'] };

// ---------- ships ----------
// Olympic-class liner, side view, bow to the right. Origin = waterline centre. Hull ~1700 long at s=1.
PROPS.liner = (x, y, sc = 1, t = 0, o = {}) => {
  const hosp = o.hospital, hull = hosp ? '#f4f2ea' : VJ_HULL, lit = o.lights;
  let p = '';
  // masts + rigging
  p += stroke('M-700,-200 L-690,-820 M690,-200 L680,-820', '#5a4030', 10) + stroke('M-690,-800 L-420,-560 M-690,-800 L-160,-560 M680,-800 L360,-560 M680,-800 L900,-40 M-690,-800 L-900,-40', '#5a4030', 3, 'opacity=".6"');
  // funnels (raked)
  [-440, -170, 100, 370].forEach((fx, i) => {
    const off = o.funnels === 3 && i === 3 ? 1 : 0;
    p += path(`M${fx - 55},-330 L${fx + 55},-330 L${fx + 20},-600 L${fx - 90},-600Z`, VJ_BUFF, `stroke="${shade(VJ_BUFF, -.35)}" stroke-width="6"`);
    p += path(`M${fx + 20},-600 L${fx - 90},-600 L${fx - 80},-550 L${fx + 28},-550Z`, '#1a1a1a');
    if (o.smoke && !off) p += vjSmoke(fx - 35, -600, t + i * .7, .9);
  });
  // superstructure
  p += rect(-640, -340, 1220, 60, '#f4f2ea', 'stroke="#bcb6a8" stroke-width="5"') + rect(-600, -290, 1240, 110, '#f4f2ea', 'stroke="#bcb6a8" stroke-width="5"');
  for (let i = 0; i < 30; i++) { const wx = -580 + i * 41; p += rect(wx, -270, 22, 26, lit ? '#ffd66b' : '#2f3a52', 'rx="4"') + rect(wx, -228, 22, 26, lit ? '#ffd66b' : '#2f3a52', 'rx="4"'); }
  for (let i = 0; i < 20; i++) p += rect(-600 + i * 62, -330, 30, 20, lit ? '#ffe08a' : '#2f3a52', 'rx="3"');
  // lifeboats on top deck
  for (let i = 0; i < 6; i++) p += ell(-600 + i * 60, -352, 26, 12, '#f4f2ea', 'stroke="#8a857a" stroke-width="3"');
  for (let i = 0; i < 6; i++) p += ell(250 + i * 60, -352, 26, 12, '#f4f2ea', 'stroke="#8a857a" stroke-width="3"');
  // hull
  p += path('M-820,-185 L840,-185 Q860,-185 870,-175 L800,40 L-760,40 Q-830,-60 -820,-185Z', hull, `stroke="${hosp ? '#bcb6a8' : '#0c0c10'}" stroke-width="8"`);
  p += rect(-820, -190, 1680, 14, hosp ? '#2e8b57' : '#f4f2ea');       // sheer line
  if (hosp) { p += rect(-800, -95, 1640, 26, '#2e8b57'); [-420, 0, 420].forEach(cx => { p += circ(cx, -135, 38, '#fff') + rect(cx - 10, -165, 20, 60, '#d8262e') + rect(cx - 30, -145, 60, 20, '#d8262e'); }); }
  for (let i = 0; i < 38; i++) { const px = -760 + i * 42; if (hosp && [-420, 0, 420].some(c => Math.abs(px - c) < 50)) continue; p += circ(px, -140, 7, lit ? '#ffd66b' : (hosp ? '#5a6270' : '#8a8f9a')); }
  if (o.gash) p += path('M-640,-150 L-600,-60 L-560,-130 L-520,-20 L-480,-110 L-460,10 L-600,20 L-660,-40Z', '#050507', 'stroke="#8a8f9a" stroke-width="5"') + (o.patch ? rect(-660, -160, 220, 180, '#6a6f7a', 'rx="6" stroke="#3a3e46" stroke-width="6" opacity=".95"') + stroke('M-640,-140 L-460,-140 M-640,-70 L-460,-70 M-640,0 L-460,0', '#3a3e46', 4) : '');
  if (o.name) p += VJ_TXT(700, -200, 40, hosp ? '#2e8b57' : '#e8d9a8', o.name, 'letter-spacing="4"');
  p += rect(-820, 40, 1700, 30, '#8a2a22');
  return g(p, `translate(${x},${y + (o.dy || 0)}) rotate(${o.tilt || 0}) scale(${sc})`);
};
// HMS Hawke: low grey cruiser with a ram bow, bow to the right. Origin = waterline centre.
PROPS.warship = (x, y, sc = 1, t = 0, o = {}) => {
  let p = '';
  p += stroke('M-260,-140 L-250,-520 M200,-140 L210,-480', '#4a4e56', 10);
  p += path('M-110,-140 L-30,-140 L-40,-360 L-120,-360Z', '#7d838c', 'stroke="#4a4e56" stroke-width="6"') + path('M40,-140 L120,-140 L110,-360 L30,-360Z', '#7d838c', 'stroke="#4a4e56" stroke-width="6"');
  p += rect(-120, -375, 80, 20, '#2a2a2e') + rect(30, -375, 80, 20, '#2a2a2e');
  if (o.smoke) p += vjSmoke(-80, -370, t, .8, '#444') + vjSmoke(70, -370, t + .5, .8, '#444');
  p += rect(-320, -210, 560, 80, '#8a9099', 'stroke="#4a4e56" stroke-width="6"');
  p += stroke('M-300,-175 L-420,-200 M240,-175 L380,-200', '#3a3e46', 18);   // guns
  p += path('M-520,-130 L430,-130 L520,-110 L560,40 L420,30 L-470,30 Q-540,-40 -520,-130Z', '#9aa1aa', 'stroke="#4a4e56" stroke-width="8"');
  for (let i = 0; i < 14; i++) p += circ(-420 + i * 60, -70, 8, '#4a4e56');
  return g(p, `translate(${x},${y}) scale(${o.flip ? -sc : sc},${sc})`);
};
// wooden lifeboat, side view. Origin = waterline centre.
PROPS.lifeboat = (x, y, sc = 1, t = 0, o = {}) => {
  const bob = o.still ? 0 : Math.sin(t * 1.7 + x) * 6;
  let p = path('M-330,-110 L330,-110 Q360,-110 350,-80 Q300,40 200,50 L-200,50 Q-300,40 -350,-80 Q-360,-110 -330,-110Z', '#f4f2ea', 'stroke="#6b5a44" stroke-width="8"');
  p += stroke('M-340,-100 L340,-100', '#8a5a32', 14) + stroke('M-320,-60 Q0,-50 320,-60', '#d9d3c6', 4);
  if (o.num) p += VJ_TXT(-220, -20, 64, '#222', o.num);
  return g(p, `translate(${x},${y + bob}) rotate(${(o.rot || 0) + (o.still ? 0 : Math.sin(t * 1.3 + x) * 1.5)}) scale(${sc})`);
};
// bronze three-blade propeller, face-on. ang in degrees.
PROPS.propeller = (x, y, sc = 1, ang = 0, blur = 0) => {
  let p = '';
  if (blur) p += circ(0, 0, 330, '#c9974a', `opacity="${.25 * blur}"`) + circ(0, 0, 330, 'none', `stroke="#e8c27a" stroke-width="10" opacity="${.5 * blur}"`);
  for (let i = 0; i < 3; i++) p += g(path('M-30,-40 Q-170,-200 -60,-330 Q60,-360 90,-250 Q70,-120 30,-40Z', '#c98d3e', 'stroke="#6b4a1a" stroke-width="8"') + stroke('M-10,-70 Q-70,-200 -20,-300', '#e8c27a', 8, 'opacity=".6"'), `rotate(${ang + i * 120})`);
  p += circ(0, 0, 70, '#a8763a', 'stroke="#6b4a1a" stroke-width="8"') + circ(0, 0, 26, '#6b4a1a');
  return g(p, `translate(${x},${y}) scale(${sc})`);
};
PROPS.splash = (x, y, s = 1, k = 1) => {
  let p = ''; for (let i = 0; i < 9; i++) { const a = -Math.PI * (.1 + i * .1); p += ell(Math.cos(a) * 120 * k, Math.sin(a) * 160 * k, 30 * (1 - k * .4), 50 * (1 - k * .4), '#eaf6ff', `transform="rotate(${i * 20 - 80})" opacity="${1 - k * .6}"`); }
  return g(p + ell(0, 0, 200 * k, 40, '#eaf6ff', 'opacity=".8"'), `translate(${x},${y}) scale(${s})`);
};
PROPS.boom = (x, y, s = 1, k = 1) => { // explosion burst
  let p = ''; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p += path(`M0,0 L${Math.cos(a - .18) * 160},${Math.sin(a - .18) * 160} L${Math.cos(a) * 300},${Math.sin(a) * 300} L${Math.cos(a + .18) * 160},${Math.sin(a + .18) * 160}Z`, i % 2 ? '#ffd23f' : '#ff6a2a'); }
  p += circ(0, 0, 150, '#fff4b0') + circ(-180, -200, 90, '#5a5660', 'opacity=".7"') + circ(160, -260, 110, '#5a5660', 'opacity=".6"');
  return g(p, `translate(${x},${y}) scale(${s * Ease.back(clamp(k))})`, `opacity="${clamp(2 - k)}"`);
};
PROPS.chicken = (x, y, s = 1, t = 0, flip = false, ph = 0) => {
  const peck = Math.max(0, Math.sin(t * 3 + ph)) * 30;
  let p = stroke('M-14,0 L-14,-50 M14,0 L14,-50', '#e0a92e', 7);
  p += ell(0, -100, 80, 60, '#fbf9f2', 'stroke="#bcb6a8" stroke-width="5"') + path('M-70,-110 Q-120,-170 -100,-90Z', '#fbf9f2', 'stroke="#bcb6a8" stroke-width="5"') + ell(-10, -95, 36, 22, '#ece6d8');
  p += g(circ(60, -150, 36, '#fbf9f2', 'stroke="#bcb6a8" stroke-width="5"') + path('M50,-186 Q58,-206 66,-186 Q74,-204 82,-180Z', '#d8262e') + path('M92,-154 L118,-146 L92,-138Z', '#e0a92e') + ell(84, -124, 8, 12, '#d8262e') + circ(70, -156, 6, INK), `rotate(${peck} 40 -120)`);
  return g(p, `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
};
PROPS.phone = (x, y, s = 1, t = 0, ring = false) => { // black bakelite phone on a little table
  const sh = ring ? Math.sin(t * 60) * 5 : 0;
  let p = rect(-170, 0, 340, 30, '#6b4423', 'rx="6"') + rect(-140, 30, 24, 260, '#5e3517') + rect(116, 30, 24, 260, '#5e3517');
  p += g(path('M-100,0 L-80,-90 L80,-90 L100,0Z', '#1b1b20') + circ(0, -50, 34, '#ece6d8', 'stroke="#1b1b20" stroke-width="6"') + circ(0, -50, 8, '#1b1b20')
    + (ring ? '' : stroke('M-110,-110 Q0,-150 110,-110', '#1b1b20', 30) + ell(-110, -104, 28, 20, '#1b1b20') + ell(110, -104, 28, 20, '#1b1b20')), `translate(${sh},0)`);
  if (ring) { for (let i = 0; i < 2; i++) { const q = ((t * 2 + i * .5) % 1); p += stroke(`M-150,-160 Q-190,-90 -150,-20 M150,-160 Q190,-90 150,-20`, '#ffd23f', 10, `opacity="${1 - q}" transform="scale(${1 + q * .3})"`); } }
  return g(p, `translate(${x},${y}) scale(${s})`);
};
PROPS.xray = (x, y, s = 1, k = 1) => {
  let p = rect(-230, -280, 460, 520, '#e8eef2', 'rx="12" stroke="#7f8a95" stroke-width="10"') + rect(-205, -255, 410, 470, '#0f1a24', 'rx="6"');
  p += path('M-130,20 Q-150,-200 0,-210 Q150,-200 130,20 L90,60 L90,120 L-90,120 L-90,60Z', '#d6e4ec', 'opacity=".9"') + ell(-55, -40, 38, 44, '#0f1a24') + ell(55, -40, 38, 44, '#0f1a24') + path('M0,20 L-16,56 L16,56Z', '#0f1a24');
  p += stroke('M-20,-205 L-5,-160 L-35,-120 L-10,-80', '#e8253a', 9, `stroke-dasharray="200" stroke-dashoffset="${200 * (1 - k)}"`);
  return g(p, `translate(${x},${y}) scale(${s})`);
};

// ---------- backgrounds ----------
BG.vj_sea = (t, o = {}) => { // open ocean; o.mood day|night|grey|aegean|dawn; o.hz horizon
  const m = o.mood || 'day', hz = o.hz ?? 1100;
  let s = sky(VJ_SKIES[m]);
  if (m === 'night') { s += vjStars(t, 60, hz - 60); if (!o.noMoon) s += moon(840, 300, 60); }
  else if (m === 'day' || m === 'aegean') s += sun(o.sunX ?? 820, o.sunY ?? 320, 120, '#fbe7a6') + cloud(260 + (o.px || 0) * .1, 420, .9, '#fff') + cloud(800, 640, .6, '#fff');
  else if (m === 'dawn') s += sun(o.sunX ?? 300, hz - 30, 150, '#f8b070');
  if (m === 'grey') s += cloud(300, 300, 1.4, '#9aa6b5') + cloud(800, 520, 1.1, '#a8b3c1');
  if (o.islands) s += path(`M-200,${hz + 4} Q60,${hz - 120} 300,${hz - 60} Q420,${hz - 110} 520,${hz + 4}Z`, '#8aa0a0') + path(`M700,${hz + 4} Q860,${hz - 90} 1300,${hz + 4}Z`, '#9ab0ae');
  const [c1, c2] = VJ_SEAS[m];
  if (o.back) s += o.back(t);
  s += vjSea(t, hz, c1, c2);
  return s;
};
BG.vj_deck = (t, o = {}) => { // liner boat deck: sea behind, white rail, planks; o.night
  const n = o.night;
  let s = sky(n ? VJ_SKIES.night : VJ_SKIES.day);
  if (n) s += vjStars(t, 50, 700);
  else s += cloud(260, 380, .9, '#fff') + cloud(820, 560, .7, '#fff');
  s += vjSea(t, 960, ...(n ? VJ_SEAS.night : VJ_SEAS.day));
  // funnel + ventilators behind
  s += path('M720,1180 L900,1180 L860,200 L680,200Z', VJ_BUFF, `stroke="${shade(VJ_BUFF, -.35)}" stroke-width="8"`) + path('M680,200 L860,200 L864,300 L684,300Z', '#1a1a1a');
  if (!n) s += vjSmoke(770, 200, t, 1.3);
  s += g(path('M0,0 L0,-160 Q0,-220 70,-230 L90,-180 Q40,-176 40,-140 L40,0Z', '#f4f2ea', 'stroke="#bcb6a8" stroke-width="6"'), 'translate(160,1180)');
  // davits + rail
  s += stroke('M60,1180 L60,760 Q60,700 160,700 M1000,1180 L1000,760', '#f4f2ea', 22);
  s += rect(-200, 1180, W + 400, 30, '#f4f2ea', 'stroke="#bcb6a8" stroke-width="5"') + rect(-200, 1300, W + 400, 14, '#f4f2ea');
  for (let x = -180; x < W + 200; x += 70) s += rect(x, 1180, 12, 180, '#f4f2ea');
  s += rect(-200, 1360, W + 400, 700, n ? '#6b5640' : '#c9a06a');
  for (let y = 1380; y < 2000; y += 46) s += rect(-200, y, W + 400, 4, n ? '#4e3e2e' : '#a8824e', 'opacity=".7"');
  if (n) s += rect(-200, -200, W + 400, H + 400, '#0a1030', 'opacity=".25"');
  return s;
};
BG.vj_cabin = (t, o = {}) => { // crew cabin: wood panels, porthole, bunk; o.night, o.water = level y (or null)
  const n = o.night;
  let s = rect(-200, -200, W + 400, H + 400, n ? '#5a3a22' : '#b07a48');
  for (let x = -200; x < W + 200; x += 180) s += rect(x, -200, 10, 1500, '#6b4423', 'opacity=".6"');
  s += rect(-200, 700, W + 400, 20, '#6b4423');
  const port = (px, py) => roundWindow(px, py, 110, sky(n ? VJ_SKIES.night : VJ_SKIES.day) + (n ? vjStars(t, 12, 400, 5) : '') + vjSea(t, py + 20, ...(n ? VJ_SEAS.night : VJ_SEAS.day)));
  s += port(300, 480) + port(780, 480);
  s += circ(300, 480, 124, 'none', 'stroke="#c9974a" stroke-width="10"') + circ(780, 480, 124, 'none', 'stroke="#c9974a" stroke-width="10"');
  s += rect(-200, 1300, W + 400, 700, n ? '#3a2a40' : '#7a2a2a');
  for (let x = -160; x < W + 200; x += 120) s += circ(x, 1500, 14, n ? '#5a4a60' : '#a8453a');
  if (n) s += ell(540, 900, 700, 700, '#ffd66b', 'opacity=".06"');
  if (o.water !== undefined && o.water !== null) s += vjWaterFront(t, o.water, '#2f6f98cc', '#9ad0ea');
  return s;
};
BG.vj_under = (t, o = {}) => { // underwater; o.keel = dark hull bottom across the top
  let s = sky([[0, '#2f86b8'], [.5, '#1a4f7a'], [1, '#0a1f38']]);
  for (let i = 0; i < 6; i++) s += path(`M${100 + i * 180},-100 L${60 + i * 180 + Math.sin(t + i) * 30},1900 L${140 + i * 180 + Math.sin(t + i) * 30},1900 L${180 + i * 180},-100Z`, '#bfe8ff', 'opacity=".06"');
  if (o.keel) s += path(`M-200,-200 L1300,-200 L1300,${o.keel} Q540,${o.keel + 120} -200,${o.keel}Z`, '#1a1a22', 'stroke="#0a0a10" stroke-width="10"') + rect(-200, o.keel - 30, 1500, 30, '#7a2a22', 'opacity=".8"');
  const R = rng(4); for (let i = 0; i < 26; i++) { const x = R() * W, sp = 80 + R() * 140, y = H - ((t * sp + R() * H) % (H + 100)); s += circ(x + Math.sin(t * 2 + i) * 12, y, 6 + R() * 14, 'none', 'stroke="#cfeeff" stroke-width="4" opacity=".6"'); }
  return s;
};
BG.vj_cottage = (t, o = {}) => { // English country cottage with a garden
  let s = sky([[0, '#8ec5e8'], [.7, '#dff0f0'], [1, '#f6f0da']]);
  s += sun(850, 300, 110, '#fbe7a6') + cloud(250, 380, .9, '#fff');
  s += path('M-200,1050 Q300,880 700,1000 Q1000,920 1300,1000 L1300,1300 L-200,1300Z', '#7fb069') + ground(1150, '#8cc66b', '#a3d47e');
  // cottage
  let c = rect(-260, -320, 520, 320, '#f3ead8', 'stroke="#c9b997" stroke-width="6"') + path('M-320,-300 L-220,-560 L220,-560 L320,-300Z', '#c9a24a', 'stroke="#8a6a2a" stroke-width="6"');
  for (let i = -5; i <= 5; i++) c += stroke(`M${i * 52},-305 L${i * 38},-555`, '#8a6a2a', 3, 'opacity=".5"');
  c += rect(-40, -200, 100, 200, '#2e6b4f', 'stroke="#1e4a36" stroke-width="5"') + circ(40, -100, 7, '#e0a92e');
  c += rect(-210, -230, 120, 100, '#bfe3f2', 'stroke="#6b4423" stroke-width="8"') + rect(110, -230, 120, 100, '#bfe3f2', 'stroke="#6b4423" stroke-width="8"') + rect(170, -620, 50, 110, '#8a5a3a');
  s += g(c, 'translate(560,1200) scale(1.1)');
  s += circ(140, 1150, 90, '#4f8a5b') + circ(970, 1150, 80, '#4f8a5b') + circ(120, 1120, 14, '#f39ac0') + circ(170, 1160, 14, '#f7d046') + circ(960, 1130, 14, '#f39ac0');
  for (let x = -180; x < W + 200; x += 60) s += path(`M${x},1500 L${x},1380 L${x + 20},1355 L${x + 40},1380 L${x + 40},1500Z`, '#fbf9f2', 'stroke="#cfc8b8" stroke-width="4"');
  s += rect(-200, 1410, W + 400, 16, '#fbf9f2');
  return s;
};
BG.vj_room = (t, o = {}) => { // cottage sitting room at night: rain on the window, lightning
  const flash = o.storm ? Math.max(0, 1 - ((t * .45) % 1) * 7) : 0;
  let s = rect(-200, -200, W + 400, H + 400, '#4a3a5a');
  for (let x = -200; x < W + 200; x += 90) s += rect(x, -200, 40, 1500, '#554468', 'opacity=".7"');
  s += rect(-200, 1250, W + 400, 800, '#5a3a22');
  // window
  let wv = sky([[0, '#0b0f24'], [1, '#2a3050']]) + rect(-300, -300, 600, 600, '#cfe0ff', `opacity="${flash * .8}"`);
  if (flash > .2) wv += stroke('M60,-300 L10,-120 L60,-100 L-20,120', '#fff', 10);
  for (let i = 0; i < 30; i++) { const R = rng(i + 1), x = R() * 600 - 300, y = ((R() * 600 + t * 900) % 600) - 300; wv += stroke(`M${x},${y} l-10,40`, '#9ab4e0', 3, 'opacity=".7"'); }
  s += g(`<defs><clipPath id="vjwin"><rect x="-220" y="-270" width="440" height="540"/></clipPath></defs>` + g(wv, '', 'clip-path="url(#vjwin)"') + rect(-220, -270, 440, 540, 'none', 'stroke="#f3ead8" stroke-width="24"') + stroke('M0,-270 L0,270 M-220,0 L220,0', '#f3ead8', 14), `translate(${o.winX ?? 760},620)`);
  // lamp glow
  s += ell(200, 900, 420, 420, '#ffcf6b', 'opacity=".09"');
  s += rect(-200, -200, W + 400, H + 400, '#dfe8ff', `opacity="${flash * .18}"`);
  return s;
};
BG.vj_clinic = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#cfe3d6');
  for (let y = -200; y < 1300; y += 80) s += rect(-200, y, W + 400, 4, '#b8d0c2');
  s += rect(-200, 1250, W + 400, 800, '#9aa6a0');
  for (let x = -200; x < W + 200; x += 120) s += rect(x, 1250, 4, 800, '#85918b');
  return s;
};
BG.vj_dock = (t, o = {}) => { // Southampton quay: grey sky, big black hull wall, bollards
  let s = sky(VJ_SKIES.grey);
  s += rect(-200, 300, W + 400, 1000, VJ_HULL) + rect(-200, 300, W + 400, 20, '#f4f2ea');
  for (let i = 0; i < 12; i++) s += circ(-60 + i * 110, 520, 16, '#8a8f9a') + circ(-60 + i * 110, 820, 16, '#8a8f9a');
  s += rect(-200, 1280, W + 400, 800, '#8a8478');
  for (let x = -200; x < W + 200; x += 160) s += rect(x, 1280, 6, 800, '#6f6a60');
  s += g(rect(-40, -80, 80, 80, '#2a2a2e', 'rx="10"') + ell(0, -80, 56, 16, '#2a2a2e'), 'translate(150,1400)');
  return s;
};

// ---------- cast ----------
const VIOLET = { outfit: 'stewardess', hair: 'updo', hairColor: '#5a2e1c', hat: 'stewcap', expr: 'neutral' };
const NURSE = { ...VIOLET, outfit: 'nurse', hat: 'nursecap' };
const OLDV = { outfit: 'dress', robe: '#6a8a5a', pattern: 'none', belt: '#4a6a3a', collar: '#f4f1ea', hair: 'updo', hairColor: '#cfcac2', expr: 'happy' };
const OFFICER = { outfit: 'suit', robe: VJ_NAVY, hair: 'short', hat: 'officercap', beard: 'full', hairColor: '#3b2a1e', expr: 'angry' };
const WOMAN = { outfit: 'gown', hair: 'updo', hairColor: '#2a1d17', hat: 'bighat', hatCol: '#3a3a52', expr: 'worried' };
const DOCTOR = { outfit: 'suit', robe: '#f4f4f0', hair: 'short', hairColor: '#8a8a8a', beard: 'full', hat: 'headmirror', expr: 'shocked' };
const RESCUER = { outfit: 'tunic', robe: '#4f6a8a', hair: 'short', hairColor: '#3b2a1e', hat: 'cap', capColor: '#26304f', expr: 'worried' };

const SEA_Y = 1380; // waterline for "in the water" shots

window.STORY = {
  title: 'Miss Unsinkable',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: VIOLET, nurse: NURSE, old: OLDV, officer: OFFICER, woman: WOMAN, doctor: DOCTOR, rescuer: RESCUER,
  },
  captions: {
    skip: ['Miss Unsinkable'],
    red: ['you have to live one', 'so cooked', "can't swim", 'third shipwreck', 'biggest ship in the world', 'two pounds', 'warship', 'Nobody dies', 'The Titanic', 'engines stop', 'baby', 'lights go under', 'Without a word', 'Nope', 'A mine', 'toothbrush', 'propellers', 'still spinning', 'So you jump', 'skull was cracked', 'forty more years', 'chickens', 'phone rings', 'that was me', 'hangs up', 'Violet Jessop'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'Miss Unsinkable-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'MISS UNSINKABLE', halo: true, bg: '#6e1a1a', char: { ...VIOLET, pose: 'hold', props: ['ring'], expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE SIN EATER', char: { outfit: 'tunic', hair: 'shaggy', expr: 'grimace', robe: '#5a4a3a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'Miss Unsinkable-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['ring'], expr: 'scared',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['MISS', 'UNSINKABLE'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're in the sea", bg: 'vj_sea', bgo: { mood: 'aegean', hz: 1000 }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.08, x1: 20 },
      back: (t) => { // stern of the hospital ship above, propeller churning at the surface
        let s = path('M600,-200 L1300,-200 L1300,760 Q1000,860 760,700Z', '#f4f2ea', 'stroke="#bcb6a8" stroke-width="8"') + path('M700,420 L1300,380 L1300,420 L720,460Z', '#2e8b57');
        s += PROPS.propeller(820, 980, .95, -t * 400, 1);
        s += ell(820, 1040, 380, 70, '#eaf6ff', 'opacity=".8"');
        return s;
      },
      actors: [{ id: 'hero', ...NURSE, x: 330, y: 1790, s: 1.35, pose: 'armsUp', expr: 'scared',
        keys: [{ at: 0, x: 420, dur: 4, ease: 'linear' }, { at: "can't swim", expr: 'shocked' }, { at: "can't swim", fx: 'shake', dur: .5, amp: 14 }] }],
      front: (t) => vjWaterFront(t, SEA_Y + 20, '#1f7fb0', '#7fd0ea') + PROPS.splash(330, SEA_Y + 10, .7, .3 + .2 * Math.sin(t * 6)),
      sfx: [{ at: 'propeller', name: 'whoosh_big', gain: -6 }, { at: "can't swim", name: 'uhoh', gain: -6 }],
    },
    { at: "It's your third shipwreck", bg: 'vj_sea', bgo: { mood: 'grey', hz: 1100 },
      cam: { s0: 1.05, s1: 1.1 },
      back: (t, lt) => {
        const k = clamp(lt / 1.4);
        return PROPS.liner(210, 1130 + k * 60, .17, t, { tilt: 14 }) + PROPS.liner(540, 1120 + k * 40, .2, t, { tilt: 10, lights: true }) + PROPS.liner(880, 1130 + k * 60, .17, t, { tilt: 16, hospital: true });
      },
      actors: [{ id: 'hero', ...NURSE, x: 540, y: 1940, s: 1.2, expr: 'worried', pose: 'stand', keys: [{ at: 'coming back', expr: 'happy', pose: 'wave' }] }],
      front: (t) => vjWaterFront(t, 1700, '#3f5468', '#8a9cb0'),
      overlays: [{ type: 'label', at: 'third', text: 'SHIPWRECK #3', size: 120, y: 200 }],
    },

    // ---------------- 1911: OLYMPIC ----------------
    { at: 'The Atlantic Ocean', bg: 'vj_sea', bgo: { mood: 'day', hz: 1150 }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt) => PROPS.liner(620 - lt * 20, 1190, .58, t, { smoke: true, name: 'OLYMPIC' }),
      overlays: [{ type: 'location', title: 'ATLANTIC OCEAN', sub: '1911', y: 170 }],
    },
    { at: "You're Violet Jessop", bg: 'vj_deck',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.5, expr: 'happy', pose: 'wave', keys: [{ at: 'Jessop', fx: 'hop', dur: .35, amp: 40 }] }],
    },
    { at: 'The biggest ship in the world', bg: 'vj_dock', cam: { s0: 1.0, s1: 1.12, oy: 1500 },
      actors: [{ id: 'hero', x: 540, y: 1720, s: .55, expr: 'shocked', lookY: -1, pose: 'stand' }],
      back: (t) => VJ_TXT(540, 700, 120, '#e8d9a8', 'OLYMPIC', 'letter-spacing="14" opacity=".9"'),
      sfx: [{ at: 'biggest', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'You work seventeen hours', bg: 'vj_cabin',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, expr: 'worried', pose: 'swing', props: ['tray'], shiver: 1.5,
        keys: [{ at: 'two pounds', expr: 'sad' }] }],
      overlays: [{ type: 'poster', at: 'seventeen', lines: [['17 HOURS', 'w'], ['£2 A MONTH', 'r']], sizes: [130, 150], y: 110 }],
      sfx: [{ at: 'pounds', name: 'sad', gain: -8 }],
    },
    { at: 'Then a warship rams', bg: 'vj_sea', bgo: { mood: 'day', hz: 1150 }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt, sh) => {
        const hit = sh.R('straight into');
        const q = Ease.out(clamp((t - (hit - .8)) / .8));
        return PROPS.liner(700, 1190, .55, t, { smoke: true, gash: t > hit }) + PROPS.warship(lerp(-600, 110, q), 1230, .5, t, { smoke: true });
      },
      front: (t, lt, sh) => t > sh.R('straight into') ? PROPS.boom(300, 1120, .6, (t - sh.R('straight into')) / .5) : '',
      shakes: [{ at: 'straight into', amp: 30, dur: .5 }],
      overlays: [{ type: 'flash', at: 'straight into', dur: .2 }],
      sfx: [{ at: 'warship', name: 'whoosh_big', gain: -4 }, { at: 'straight into', name: 'boom' }],
    },
    { at: 'Water pours in', bg: 'vj_cabin', bgo: { water: 1600 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.35, expr: 'scared', pose: 'armsUp', shiver: 2 }],
      front: (t) => vjWaterFront(t, 1660, '#2f6f98', '#9ad0ea'),
      sfx: [{ at: 'pours', name: 'squish', gain: -6 }],
    },
    { at: 'But you limp home', bg: 'vj_sea', bgo: { mood: 'day', hz: 1150 },
      cam: { s0: 1.05, s1: 1.1 },
      back: (t, lt) => PROPS.liner(560 - lt * 30, 1200, .5, t, { smoke: true, gash: true, patch: true, tilt: -2 + Math.sin(t * 2) * 1.5 }),
      front: (t) => vjWaterFront(t, 1640),
      sfx: [{ at: 'Nobody dies', name: 'ding', gain: -4 }],
    },
    { at: 'So they move you', bg: 'vj_sea', bgo: { mood: 'day', hz: 1150 },
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt, sh) => PROPS.liner(300, 1110, .3, t, { name: 'OLYMPIC' }) + (t > sh.R('twin') ? PROPS.liner(760, 1230, .34 * Ease.back(clamp((t - sh.R('twin')) / .4)), t, { smoke: true }) : ''),
      sfx: [{ at: 'twin', name: 'pop' }],
    },
    { at: 'The Titanic', bg: 'vj_sea', bgo: { mood: 'day', hz: 1150 }, trans: 'flash', music: 'wonder',
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      back: (t) => rays(540, 1000, '#fff6c8', 16, .16, t) + PROPS.liner(540, 1220, .6, t, { smoke: true, name: 'TITANIC' }),
      overlays: [{ type: 'label', at: 'Titanic', text: 'TITANIC', size: 170, y: 200 }],
      sfx: [{ at: 'Titanic', name: 'fanfare', gain: -6 }],
    },

    // ---------------- 1912: TITANIC ----------------
    { at: 'Four days in', bg: 'vj_cabin', bgo: { night: true }, music: 'mischief',
      cam: { s0: 1.1, s1: 1.16, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1600, s: 1.25, pose: 'seated', props: ['book'], hat: null, expr: 'happy', keys: [{ at: 'engines stop', expr: 'shocked', props: [] }, { at: 'engines stop', fx: 'shake', dur: .4 }] }],
      front: (t) => rect(-100, 1500, 1280, 60, '#8a5a32', 'rx="10"') + path('M-100,1470 Q540,1420 1180,1470 L1180,1560 L-100,1560Z', '#e8dcc8', 'stroke="#b8a888" stroke-width="6"') + rect(-100, 1560, 1280, 400, '#5e3517'),
      overlays: [{ type: 'label', at: 'Four days', text: 'APRIL 1912', size: 110, y: 170 }],
    },
    { at: 'And the engines stop', bg: 'vj_sea', bgo: { mood: 'night', hz: 1150, noMoon: true }, music: null,
      cam: { s0: 1.0, s1: 1.1 },
      back: (t) => PROPS.liner(540, 1210, .6, t, { lights: true }) + path('M-200,1210 L200,1050 L300,1210Z', '#eaf2ff', 'opacity=".85"'),
      sfx: [{ at: 'stop', name: 'thud', gain: -2 }],
    },
    { at: 'They shove you', bg: 'vj_deck', bgo: { night: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'officer', x: 880, y: 1800, s: 1.3, pose: 'point', flip: true, expr: 'angry', talk: true },
        { id: 'hero', x: 420, y: 1800, s: 1.3, expr: 'scared', keys: [{ at: 'shove', x: 340, rot: -10, dur: .3, ease: 'out' }] }],
      back: (t) => PROPS.lifeboat(200, 1170, .8, t, { still: true, num: '16' }),
      overlays: [{ type: 'label', at: 'sixteen', text: 'LIFEBOAT 16', size: 110, y: 200 }],
      sfx: [{ at: 'shove', name: 'whoosh_fast' }],
    },
    { at: 'Then somebody drops a baby', bg: 'vj_sea', bgo: { mood: 'night', hz: 900 },
      cam: { s0: 1.15, s1: 1.22, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: 1.25, pose: 'seated', hat: null, expr: 'worried', props: [], keys: [{ at: 'baby', props: ['baby'], expr: 'shocked' }, { at: 'baby', fx: 'squash', dur: .3 }] }],
      front: (t) => PROPS.lifeboat(540, 1640, 1.7, t, { num: '16' }),
      sfx: [{ at: 'drops', name: 'whoosh' }, { at: 'baby', name: 'pop_hi' }],
    },
    { at: 'You hold it all night', bg: 'vj_sea', bgo: { mood: 'night', hz: 900 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: 1.1, pose: 'seated', hat: null, expr: 'sad', props: ['baby'], shiver: 2.5 }],
      front: (t) => PROPS.lifeboat(540, 1640, 1.5, t, { num: '16' }),
      particles: [{ kind: 'snow', n: 30, seed: 7 }],
    },
    { at: 'You watch the lights go under', bg: 'vj_sea', bgo: { mood: 'night', hz: 1100, noMoon: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      back: (t, lt, sh) => {
        const k = clamp((t - sh.t0) / Math.max(.5, sh.t1 - sh.t0 - .2));
        return `<defs><clipPath id="vjsink"><rect x="-300" y="-300" width="1700" height="1400"/></clipPath></defs>` + g(PROPS.liner(560, 1110 + k * 340, .5, t, { lights: k < .75, tilt: 6 + k * 14 }), '', 'clip-path="url(#vjsink)"');
      },
      front: (t) => g(PROPS.lifeboat(0, 0, 1, t, { num: '' }) + circ(-120, -200, 90, '#0e1424') + circ(120, -190, 80, '#0e1424') + circ(0, -210, 85, '#0e1424'), 'translate(540,1900) scale(1.5)'),
      sfx: [{ at: 'lights', name: 'sad', gain: -4 }],
    },
    { at: 'On the rescue ship', bg: 'vj_deck', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'hero', x: 340, y: 1800, s: 1.3, hat: null, pose: 'hold', props: ['baby'], expr: 'happy',
          keys: [{ at: 'grabs', props: [], pose: 'stand', expr: 'shocked' }, { at: 'Without', expr: 'neutral' }] },
        { id: 'woman', x: 1250, y: 1800, s: 1.3, flip: true, pose: 'stand',
          keys: [{ at: 'a woman', x: 620, dur: .35, ease: 'out' }, { at: 'grabs', pose: 'hold', props: ['baby'], expr: 'worried' }, { at: 'runs', x: 1400, dur: .5, ease: 'in' }] }],
      overlays: [{ type: 'label', at: 'Without', text: '. . .', size: 160, y: 200, sfx: false }],
      sfx: [{ at: 'grabs', name: 'whoosh_fast' }, { at: 'runs', name: 'whoosh' }],
    },

    // ---------------- 1916: BRITANNIC ----------------
    { at: 'So you quit ships forever', bg: 'vj_dock',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.45, hat: null, pose: 'stand', props: ['suitcase'], expr: 'smug', look: -1, keys: [{ at: 'Right', expr: 'worried', look: 1 }] }],
      overlays: [{ type: 'bubble', at: 'forever', until: 'Nope', text: 'NEVER<br>AGAIN.', x: 300, y: 860 }],
    },
    { at: 'Nope', bg: 'vj_sea', bgo: { mood: 'aegean', hz: 1150, islands: true }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt) => PROPS.liner(560 - lt * 20, 1200, .52, t, { hospital: true, smoke: true, name: 'BRITANNIC' }),
      front: (t) => vjWaterFront(t, 1680, '#1f7fb0', '#7fd0ea'),
      overlays: [{ type: 'location', at: 'World War', title: 'WORLD WAR I', sub: '1916', y: 170 }],
    },
    { at: 'The third sister', bg: 'vj_deck',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'nurse', x: 330, y: 1790, s: 1.35, expr: 'happy', pose: 'hold', props: ['tray'] },
        { id: 'rescuer', x: 780, y: 1790, s: 1.35, expr: 'sick', pose: 'stand', outfit: 'tunic', robe: '#c9bfa8', hat: null, beard: 'full' }],
      back: (t) => rect(-200, 1050, 1500, 300, '#000', 'opacity="0"'),
      front: (t) => g(rect(-60, -60, 120, 120, '#fff', 'rx="12" stroke="#cfc8b8" stroke-width="6"') + rect(-16, -46, 32, 92, '#d8262e') + rect(-46, -16, 92, 32, '#d8262e'), 'translate(880,520) scale(1.4)'),
      overlays: [{ type: 'label', at: 'floating hospital', text: 'HOSPITAL SHIP', size: 120, y: 190 }],
    },
    { at: 'Then, boom', bg: 'vj_sea', bgo: { mood: 'aegean', hz: 1150, islands: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt, sh) => PROPS.liner(520, 1200, .52, t, { hospital: true, tilt: t > sh.R('boom') ? 2 : 0 }),
      front: (t, lt, sh) => t > sh.R('boom') ? PROPS.boom(900, 1150, .9, (t - sh.R('boom')) / .5) + PROPS.splash(900, 1180, 1.2, clamp((t - sh.R('boom')) / 1)) : '',
      shakes: [{ at: 'boom', amp: 34, dur: .6 }],
      overlays: [{ type: 'flash', at: 'boom', dur: .25 }, { type: 'label', at: 'A mine', text: 'MINE!', size: 170, y: 220 }],
      sfx: [{ at: 'boom', name: 'boom' }],
    },
    { at: 'So you run back to your cabin', bg: 'vj_cabin', trans: 'whip', music: 'mischief',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'nurse', x: 540, y: 1790, s: 1.45, expr: 'scared', pose: 'stand',
        keys: [{ at: 'toothbrush', pose: 'wave', props: ['toothbrush'], expr: 'happy' }, { at: 'toothbrush', fx: 'hop', dur: .35, amp: 50 }] }],
      particles: [],
      sfx: [{ at: 'run', name: 'whoosh_fast' }, { at: 'toothbrush', name: 'sparkle', gain: -2 }],
    },
    { at: 'Your lifeboat drops into the sea', bg: 'vj_sea', bgo: { mood: 'aegean', hz: 900 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => path('M-200,-200 L1300,-200 L1300,1250 L-200,1250Z', '#f4f2ea', 'stroke="#bcb6a8" stroke-width="8"') + rect(-200, 780, 1500, 40, '#2e8b57') + [120, 360, 600, 840].map(x => circ(x, 650, 24, '#5a6270')).join(''),
      actors: [{ id: 'nurse', x: 540, y: 1200, s: .9, pose: 'seated', expr: 'scared', keys: [{ at: 0, y: 1250, dur: 0.01 }, { at: 'drops', y: 1500, dur: .5, ease: 'in' }] }],
      front: (t, lt, sh) => { const y = lt < sh.R('drops') - sh.t0 ? 1300 : lerp(1300, 1560, Ease.in(clamp((t - sh.R('drops')) / .5))); return PROPS.lifeboat(540, y, 1.2, t, { still: true }) + vjWaterFront(t, 1600, '#1f7fb0', '#7fd0ea') + stroke(`M240,-100 L240,${y - 130} M840,-100 L840,${y - 130}`, '#d9d3c6', 6); },
      sfx: [{ at: 'drops', name: 'whoosh' }, { at: 'sea', name: 'squish', gain: -2 }],
    },
    { at: 'Right next to the propellers', bg: 'vj_sea', bgo: { mood: 'aegean', hz: 1250 },
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      back: (t) => path('M-200,-200 L1300,-200 L1300,500 Q700,760 -200,640Z', '#f4f2ea', 'stroke="#bcb6a8" stroke-width="8"') + rect(-200, 560, 1500, 30, '#8a2a22', 'transform="rotate(8 540 560)"')
        + stroke('M300,700 L300,900 M800,760 L800,960', '#6b6f7a', 30) + PROPS.propeller(300, 1000, .62, -t * 360, 1) + PROPS.propeller(800, 1060, .62, t * 360, 1),
      front: (t) => vjWaterFront(t, 1300, '#1f7fb0', '#7fd0ea') + PROPS.lifeboat(540, 1520, .6, t, {}),
      sfx: [{ at: 'propellers', name: 'whoosh_big', gain: -3 }],
    },
    { at: "They're still spinning", bg: 'vj_sea', bgo: { mood: 'aegean', hz: 1500 },
      cam: { s0: 1.1, s1: 1.25, oy: 900 },
      back: (t) => PROPS.propeller(540, 900, 1.5, -t * 540, 1.2) + ell(540, 1500, 600, 60, '#eaf6ff', 'opacity=".6"'),
      shakes: [{ at: 'spinning', amp: 8, dur: 1 }],
      sfx: [{ at: 'spinning', name: 'riser', gain: -4 }],
    },
    { at: 'The boat gets sucked in', bg: 'vj_sea', bgo: { mood: 'aegean', hz: 1100 },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => PROPS.propeller(900, 1050, .7, -t * 420, 1),
      actors: [{ id: 'nurse', x: 400, y: 1600, s: 1.1, pose: 'armsUp', expr: 'scared',
        keys: [{ at: 'sucked', x: 540, dur: .8 }, { at: 'jump', x: 240, y: 1400, rot: -25, dur: .35, ease: 'out' }, { at: 'jump', fx: 'hop', dur: .5, amp: 200 }] }],
      front: (t, lt, sh) => { const x = lerp(400, 700, Ease.in(clamp((t - sh.R('sucked')) / 1.6))); return PROPS.lifeboat(x, 1660, 1.2, t, { rot: (x - 400) * .04 }) + vjWaterFront(t, 1720, '#1f7fb0', '#7fd0ea'); },
      sfx: [{ at: 'sucked', name: 'whoosh_big', gain: -4 }, { at: 'jump', name: 'whoosh_fast' }],
    },
    { at: 'You go under', bg: 'vj_under', bgo: { keel: 520 },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'nurse', x: 540, y: 1500, s: 1.2, pose: 'armsUp', expr: 'scared', rot: 0,
        keys: [{ at: 'smack', y: 1130, dur: .3, ease: 'out' }, { at: 'head', expr: 'dead', rot: 12, y: 1300, dur: .4 }, { at: 'head', fx: 'shake', dur: .4 }] }],
      front: (t, lt, sh) => t > sh.R('head') ? [0, 1, 2].map(i => { const a = t * 4 + i * 2.1; return path('M0,-22 L6,-6 L22,0 L6,6 L0,22 L-6,6 L-22,0 L-6,-6Z', '#ffd23f', `transform="translate(${540 + Math.cos(a) * 140},${700 + Math.sin(a) * 40})"`); }).join('') : '',
      shakes: [{ at: 'head', amp: 26, dur: .4 }],
      sfx: [{ at: 'under', name: 'squish', gain: -4 }, { at: 'head', name: 'thud' }],
    },
    { at: 'Somebody pulls you out', bg: 'vj_sea', bgo: { mood: 'aegean', hz: 900 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'rescuer', x: 760, y: 1500, s: 1.2, pose: 'armsUp', flip: true, hands: [[-90, -125], [-200, -80]], expr: 'worried' },
        { id: 'nurse', x: 380, y: 1950, s: 1.2, pose: 'armsUp', expr: 'sick', keys: [{ at: 'pulls', y: 1700, dur: .6, ease: 'out' }] }],
      front: (t) => PROPS.lifeboat(760, 1600, 1.1, t, {}) + vjWaterFront(t, 1640, '#1f7fb0', '#7fd0ea'),
      sfx: [{ at: 'pulls', name: 'whoosh' }],
    },

    // ---------------- AFTER ----------------
    { at: 'Years later', bg: 'vj_clinic', music: 'mischief',
      cam: { s0: 1.05, s1: 1.1 },
      back: (t, lt, sh) => PROPS.xray(700, 820, 1.1, clamp((t - sh.R('cracked')) / .4)),
      actors: [
        { id: 'doctor', x: 300, y: 1800, s: 1.3, pose: 'point', expr: 'neutral', keys: [{ at: 'cracked', expr: 'shocked' }, { at: 'cracked', fx: 'hop', dur: .3 }] },
        { id: 'nurse', hat: null, x: 820, y: 1820, s: 1.15, expr: 'happy', pose: 'stand' }],
      sfx: [{ at: 'skull', name: 'pop' }, { at: 'cracked', name: 'slash', gain: -2 }],
    },
    { at: 'And you go back to sea', bg: 'vj_sea', bgo: { mood: 'day', hz: 1150 },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt) => PROPS.liner(580 - lt * 25, 1190, .5, t, { smoke: true }),
      front: (t) => vjWaterFront(t, 1660),
      overlays: [{ type: 'label', at: 'forty', text: '+40 YEARS', size: 150, y: 200 }],
    },
    { at: 'Then you retire to a cottage', bg: 'vj_cottage',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'old', x: 540, y: 1800, s: 1.3, pose: 'hold', expr: 'happy', keys: [{ at: 'chickens', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t, lt, sh) => t > sh.R('chickens') ? PROPS.chicken(200, 1880, .9, t) + PROPS.chicken(880, 1860, .8, t, true, 1.5) + PROPS.chicken(720, 1940, .7, t, false, 3) : '',
      sfx: [{ at: 'chickens', name: 'pop_hi' }],
    },
    { at: 'One stormy night', bg: 'vj_room', bgo: { storm: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      front: (t, lt, sh) => PROPS.phone(420, 1450, 1.6, t, t > sh.R('phone rings')),
      sfx: [{ at: 'stormy', name: 'boom', gain: -8 }, { at: 'rings', name: 'little_bell' }, { at: 'rings+0.4', name: 'little_bell' }],
    },
    { at: 'A woman asks', bg: 'vj_room', bgo: { winX: 820 },
      cam: { s0: 1.1, s1: 1.16, oy: 1300 },
      actors: [{ id: 'old', x: 380, y: 1850, s: 1.4, pose: 'stand', hands: [[-90, -125], [118, -372]], props: ['handset'], hsRot: 8, expr: 'neutral', keys: [{ at: 'baby', expr: 'shocked' }] }],
      overlays: [{ type: 'bubble', at: 'did you save', until: 'You say', text: 'DID YOU SAVE<br>A BABY?', x: 740, y: 760 }],
    },
    { at: 'You say, yes', bg: 'vj_room', bgo: { winX: 820, storm: true },
      cam: { s0: 1.2, s1: 1.3, oy: 1100 },
      actors: [{ id: 'old', x: 420, y: 1850, s: 1.4, pose: 'stand', hands: [[-90, -125], [118, -372]], props: ['handset'], hsRot: 8, expr: 'worried', keys: [{ at: 'hangs up', expr: 'shocked' }, { at: 'hangs up', fx: 'shake', dur: .4 }] }],
      overlays: [{ type: 'bubble', at: 'that was me', until: 'hangs', text: 'THAT<br>WAS ME.', x: 780, y: 700 }],
      sfx: [{ at: 'that was me', name: 'uhoh', gain: -6 }, { at: 'hangs up', name: 'thud', gain: -2 }],
    },
    { at: 'This is based on a true story', bg: 'vj_sea', bgo: { mood: 'night', hz: 1250, noMoon: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.15, oy: 1250 },
      back: (t) => PROPS.liner(540, 1260, .42, t, { lights: true, smoke: false }),
    },
    { at: 'Just look up', bg: 'vj_room', bgo: { storm: true, winX: 760 },
      cam: { s0: 1.2, s1: 1.32, oy: 1250 },
      actors: [{ id: 'old', x: 360, y: 1850, s: 1.35, pose: 'stand', expr: 'neutral', keys: [{ at: 'Jessop$+0.35', expr: 'scared' }] }],
      front: (t, lt, sh) => PROPS.phone(820, 1500, 1.2, t, t > sh.R('Jessop$+0.3')),
      overlays: [{ type: 'search', at: 'Just look', text: 'VIOLET JESSOP', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Jessop$+0.3', name: 'little_bell' }, { at: 'Jessop$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
