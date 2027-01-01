// THE DEAD JOCKEY (dead_jockey) — storyboard.
// Frank Hayes, a stable hand at Belmont Park, rode his first race on June 4, 1923: a steeplechase on the 20-1 mare
// Sweet Kiss (owner Miss A.M. Frayling). He crash-dieted to make the weight, had a heart attack mid-race, stayed in
// the saddle and won by a head. Found dead when the owner came to congratulate him. The stewards waived the weigh-in
// and let the result stand. Buried in his racing silks; Sweet Kiss never raced again ("Sweet Kiss of Death").
// All episode-only art lives in this file (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART (1920s New York racetrack)
// =====================================================================
const DJ = {
  silk: '#1f8a5a', silk2: '#f2c230', horse: '#8a4a2a',
  turf: '#67a84e', turfD: '#4f8e3c', turfL: '#80bd62',
  wood: '#8a5a2e', woodD: '#4e3018', woodL: '#b07a44',
  hay: '#e0b863', hayD: '#a8823a', rail: '#f7f4ec', railD: '#b9b2a2',
  roof: '#2f6b4f', roofD: '#1d4634',
};
const DJTXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;
const HERO_SILKS = { outfit: 'silks', hair: 'short', hairColor: '#6b3a1e', hat: 'jcap', robe: DJ.silk, robe2: DJ.silk2, capCol: DJ.silk, capCol2: DJ.silk2 };
const HERO_STABLE = { outfit: 'overalls', hair: 'short', hairColor: '#6b3a1e', hat: 'cap', capColor: '#7a6a58', robe: '#c98a5a' };
const OWNER = { outfit: 'flapper', hair: 'bob', hairColor: '#2a1d17', hat: 'cloche', hatCol: '#8e2a4a', robe: '#e7a6b8' };
const DOCTOR = { outfit: 'suit', hair: 'short', hairColor: '#8a8a8a', hat: 'bowler', beard: 'full', robe: '#3a3a44' };
const OFFICIAL = { outfit: 'suit', hair: 'short', hat: 'boater', robe: '#5a5048' };

// ---------- hats ----------
const _djHat = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'jcap': { // jockey skull cap with a short peak, in the silks colours
      const c = o.capCol || DJ.silk, c2 = o.capCol2 || DJ.silk2, d = shade(c, -.35);
      return path(`M${-r * 1.04},${-r * .18} Q${-r * 1.08},${-r * 1.2} 0,${-r * 1.22} Q${r * 1.08},${-r * 1.2} ${r * 1.04},${-r * .18}Z`, c, `stroke="${d}" stroke-width="6"`)
        + path(`M${-r * .28},${-r * 1.2} Q${-r * .34},${-r * .6} ${-r * .32},${-r * .2} L${r * .32},${-r * .2} Q${r * .34},${-r * .6} ${r * .28},${-r * 1.2} Q0,${-r * 1.26} ${-r * .28},${-r * 1.2}Z`, c2, `stroke="${d}" stroke-width="4"`)
        + circ(0, -r * 1.2, r * .12, c2, `stroke="${d}" stroke-width="4"`)
        + path(`M${-r * .95},${-r * .2} Q0,${-r * .42} ${r * .95},${-r * .2} Q${r * .6},${r * .02} 0,${r * .0} Q${-r * .6},${r * .02} ${-r * .95},${-r * .2}Z`, shade(c, -.2), `stroke="${d}" stroke-width="5"`);
    }
    case 'cloche': { // 1920s bell hat pulled down to the brows
      const c = o.hatCol || '#8e2a4a', d = shade(c, -.35);
      return path(`M${-r * 1.12},${-r * .05} Q${-r * 1.15},${-r * 1.28} 0,${-r * 1.3} Q${r * 1.15},${-r * 1.28} ${r * 1.12},${-r * .05} Q${r * 1.3},${r * .05} ${r * 1.25},${r * .12} Q0,${-r * .2} ${-r * 1.25},${r * .12} Q${-r * 1.3},${r * .05} ${-r * 1.12},${-r * .05}Z`, c, `stroke="${d}" stroke-width="6"`)
        + path(`M${-r * 1.08},${-r * .3} Q0,${-r * .55} ${r * 1.08},${-r * .3} L${r * 1.06},${-r * .14} Q0,${-r * .4} ${-r * 1.06},${-r * .14}Z`, '#2a1d17')
        + [[-.62, -.5, 0], [-.42, -.55, 1], [-.52, -.35, 2]].map(([x, y, i]) => circ(r * x, r * y, r * .14, i === 1 ? '#f4f1ea' : '#f2c230', `stroke="${d}" stroke-width="3"`)).join('');
    }
    case 'bowler': {
      const c = o.hatCol || '#1f1c22';
      return ell(0, -r * .58, r * 1.3, r * .2, c, 'stroke="#000" stroke-width="5"') + path(`M${-r * .85},${-r * .6} Q${-r * .9},${-r * 1.5} 0,${-r * 1.52} Q${r * .9},${-r * 1.5} ${r * .85},${-r * .6}Z`, c, 'stroke="#000" stroke-width="5"') + rect(-r * .86, -r * .82, r * 1.72, r * .14, '#4a4048');
    }
    case 'boater': {
      return ell(0, -r * .62, r * 1.45, r * .24, '#e9c878', `stroke="${DJ.hayD}" stroke-width="5"`) + rect(-r * .9, -r * 1.15, r * 1.8, r * .55, '#e9c878', `stroke="${DJ.hayD}" stroke-width="5"`) + ell(0, -r * 1.15, r * .9, r * .16, '#f2d98e', `stroke="${DJ.hayD}" stroke-width="5"`) + rect(-r * .9, -r * .84, r * 1.8, r * .18, o.band || '#c2342b');
    }
    case 'fedora': {
      const c = o.hatCol || '#5a4a3a', d = shade(c, -.35);
      return ell(0, -r * .6, r * 1.45, r * .24, c, `stroke="${d}" stroke-width="5"`) + path(`M${-r * .85},${-r * .62} Q${-r * .9},${-r * 1.4} ${-r * .3},${-r * 1.42} Q0,${-r * 1.25} ${r * .3},${-r * 1.42} Q${r * .9},${-r * 1.4} ${r * .85},${-r * .62}Z`, c, `stroke="${d}" stroke-width="5"`) + rect(-r * .86, -r * .86, r * 1.72, r * .16, '#2a1d17');
    }
    default: return _djHat(o, r);
  }
};

// ---------- outfits: silks, overalls, flapper dress, bath towel ----------
OUTFITS.silks = { robe: DJ.silk, robe2: DJ.silk2, belt: '#f4f1ea' };
OUTFITS.overalls = { robe: '#c98a5a', belt: '#3d5a80' };
OUTFITS.flapper = { robe: '#e7a6b8', belt: '#e7a6b8' };
OUTFITS.towel = { robe: SKIN, belt: '#f4f1ea' };
function djArms(o, sleeve) {
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, top = -300;
  const skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
  const hands = handPositions(o);
  return arm([-sw + 8, top + 34], hands[0], sleeve, skin) + arm([sw - 8, top + 34], hands[1], sleeve, skin);
}
const _djBody = body;
body = o => {
  const out = o.outfit;
  if (!['silks', 'overalls', 'flapper', 'towel'].includes(out)) return _djBody(o);
  const def = OUTFITS[out], robe = o.robe || def.robe, robe2 = o.robe2 || def.robe2 || shade(robe, -.2);
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, hw = 98 * thinK, top = -300, bot = -14;
  let s = _djBody({ ...o, outfit: 'tunic', robe, belt: robe, pattern: 'none', sleeve: robe });
  const D = shade(robe, -.3);
  const torso = `M${-sw},${top + 20} Q${-sw},${top} ${-sw + 20},${top} L${sw - 20},${top} Q${sw},${top} ${sw},${top + 20} L${sw + 6},${top + 170} L${-sw - 6},${top + 170}Z`;
  if (out === 'silks') {
    // white breeches + black boots below a shiny silk shirt with diamonds
    s += path(`M${-sw - 6},${top + 160} L${sw + 6},${top + 160} L${hw},${bot} L${-hw},${bot}Z`, '#f4f1ea', 'stroke="#c8c0b0" stroke-width="5"');
    s += rect(-hw + 4, bot - 80, hw - 12, 86, '#1f1c22', 'rx="12"') + rect(8, bot - 80, hw - 12, 86, '#1f1c22', 'rx="12"') + rect(-hw + 4, bot - 84, hw - 12, 16, '#8a5a2e') + rect(8, bot - 84, hw - 12, 16, '#8a5a2e');
    s += path(torso, robe, `stroke="${D}" stroke-width="5"`);
    for (const [dx, dy] of [[0, 60], [-40, 110], [40, 110], [0, 160]]) s += path(`M${dx},${top + dy - 34} L${dx + 26},${top + dy} L${dx},${top + dy + 34} L${dx - 26},${top + dy}Z`, robe2, `stroke="${shade(robe2, -.3)}" stroke-width="3"`);
    s += path(`M-30,${top + 2} L0,${top + 30} L30,${top + 2}Z`, '#f4f1ea', 'stroke="#c8c0b0" stroke-width="3"');
    s += path(`M${-sw + 14},${top + 30} Q${-sw + 24},${top + 90} ${-sw + 18},${top + 140}`, 'none', 'stroke="#fff" stroke-width="8" opacity=".25" stroke-linecap="round"');
    return s + djArms(o, robe);
  }
  if (out === 'overalls') {
    const den = o.denim || '#3d5a80', dD = shade(den, -.3);
    s += path(`M-48,${top + 70} L48,${top + 70} L${sw + 6},${top + 170} L${hw},${bot} L${-hw},${bot} L${-sw - 6},${top + 170}Z`, den, `stroke="${dD}" stroke-width="5"`);
    s += stroke(`M${-sw + 14},${top + 4} L-40,${top + 80} M${sw - 14},${top + 4} L40,${top + 80}`, den, 14) + circ(-40, top + 82, 7, '#e2c05a') + circ(40, top + 82, 7, '#e2c05a');
    s += rect(-30, top + 100, 60, 46, shade(den, .08), `stroke="${dD}" stroke-width="4" rx="4"`) + stroke(`M0,${top + 180} L0,${bot}`, dD, 4, 'opacity=".6"');
    s += path(`M${-hw + 14},${bot - 40} l30,-8 l6,30 l-30,8Z`, '#7a4a2a', 'opacity=".5"');   // muck stain
    return s + djArms(o, robe);
  }
  if (out === 'flapper') {
    s += path(`M${-sw - 6},${top + 190} L${sw + 6},${top + 190} L${sw + 10},${top + 214} L${-sw - 10},${top + 214}Z`, o.sash || '#8e2a4a');
    for (let i = -3; i <= 3; i++) s += stroke(`M${i * 26},${top + 222} L${i * 30},${bot}`, D, 3, 'opacity=".45"');
    s += stroke(`M-36,${top + 6} Q0,${top + 150} 36,${top + 6}`, '#f8f4ea', 7, 'stroke-dasharray="2 12"');
    return s + djArms(o, robe);
  }
  if (out === 'towel') {
    const sk = shade(o.skin || SKIN, -(o.thin || 0) * .35);
    s += path(torso, sk, `stroke="${shade(sk, -.25)}" stroke-width="5"`) + stroke(`M-30,${top + 60} Q-14,${top + 74} 0,${top + 62} Q14,${top + 74} 30,${top + 60}`, shade(sk, -.2), 4);
    if (o.thin) for (let i = 0; i < 3; i++) s += stroke(`M-46,${top + 90 + i * 22} Q-30,${top + 96 + i * 22} -14,${top + 90 + i * 22} M14,${top + 90 + i * 22} Q30,${top + 96 + i * 22} 46,${top + 90 + i * 22}`, shade(sk, -.22), 3, `opacity="${o.thin}"`);
    s += path(`M${-sw - 14},${top + 150} L${sw + 14},${top + 150} L${hw + 8},${bot} L${-hw - 8},${bot}Z`, '#f4f1ea', 'stroke="#c8c0b0" stroke-width="5"') + rect(-hw, bot - 50, 2 * hw, 14, '#5fa3c9', 'opacity=".8"');
    return s + djArms(o, sk);
  }
  return s;
};

// ---------- horse (series style) + jockey ----------
function djHorse(t, o = {}) { // origin = between the hooves, faces right
  const gal = o.gallop, tuck = o.tuck || 0;
  const nod = Math.sin(t * (gal ? 9 : 2)) * (gal ? 7 : 3) + (o.headRot || 0);
  const col = o.col || DJ.horse, dk = shade(col, -.35), mane = o.mane || '#2a1d17';
  const gl = gal ? Math.sin(t * 14) * 24 : 0;
  let h = '';
  // tail
  h += path(`M-225,-290 Q-320,${-250 + Math.sin(t * (gal ? 12 : 3)) * 14} ${-300 - tuck * 30},-110 Q-262,-200 -220,-250Z`, mane, `stroke="${shade(mane, -.3)}" stroke-width="4"`);
  // legs (tucked when jumping)
  [-170, -110, 120, 180].forEach((lx, i) => {
    const front = lx > 0, sw = (i % 2 ? gl : -gl) * (1 - tuck) + (front ? -95 : 55) * tuck;
    h += g(rect(-20, 0, 40, 200 - tuck * 30, shade(col, -.1), `stroke="${dk}" stroke-width="5" rx="12"`) + rect(-24, 174 - tuck * 30, 48, 26, '#2a1d17', 'rx="6"') + (o.socks && i === 3 ? rect(-20, 120 - tuck * 30, 40, 54, '#f4f1ea', 'rx="6"') : ''), `translate(${lx},-200) rotate(${sw})`);
  });
  h += ell(0, -260, 230, 110, col, `stroke="${dk}" stroke-width="6"`) + ell(-60, -300, 120, 30, shade(col, .15), 'opacity=".35"');
  // saddle cloth with number
  if (o.cloth !== false) h += path('M-110,-372 Q-30,-390 60,-372 L70,-230 L-120,-230Z', o.cloth || '#f4f1ea', `stroke="${shade(o.cloth || '#f4f1ea', -.3)}" stroke-width="5"`) + DJTXT(-62, -258, 80, '#2a1d17', o.num || '7');
  h += path('M-80,-376 Q-20,-394 40,-376 L46,-330 L-86,-330Z', '#5a3a22', 'stroke="#2a1d17" stroke-width="5"');
  // neck + head
  let hd = path('M150,-300 Q200,-460 260,-500 Q340,-520 380,-470 Q400,-430 360,-410 Q300,-400 280,-360 Q250,-300 230,-240Z', col, `stroke="${dk}" stroke-width="6"`)
    + path('M250,-500 Q230,-420 190,-330 Q210,-420 210,-480Z', mane) + path('M290,-505 L300,-552 L322,-505Z', shade(col, -.1), `stroke="${dk}" stroke-width="4"`)
    + ell(372, -440, 8, 6, '#3a2416') + path('M300,-486 L316,-470 L300,-460Z', '#f4f1ea', 'opacity=".9"');
  if (o.blinkers !== false) hd += path('M300,-486 Q330,-500 348,-478 Q340,-452 312,-452 Q296,-466 300,-486Z', o.hood || DJ.silk, 'stroke="#1a3a28" stroke-width="4"');
  hd += o.eye === 'closed' ? stroke('M318,-470 Q330,-462 342,-470', '#1d1a1f', 5) : circ(330, -470, 11, '#1d1a1f') + circ(334, -474, 4, '#fff');
  if (o.brow) hd += stroke('M314,-492 L346,-482', '#1d1a1f', 6);
  h += g(hd, `rotate(${nod} 200 -300)`);
  return h;
}
// custom actor: { id, custom: JOCKEY, rider:{...}, gallop, x, y, s, rot, flip, headRot: 0..1 (slump) }
function JOCKEY(st, t) {
  const slump = clamp(st.headRot || 0), gal = !!st.gallop;
  const bob = gal ? -Math.abs(Math.sin(t * 9)) * 18 : 0;
  const tuck = clamp(Math.abs(st.rot || 0) / 12);
  const lean = (st.noRider ? 0 : 16) + slump * 42;
  const rd = { ...HERO_SILKS, ...(st.rider || {}), t, pose: 'hold', shadow: false, noBob: true };
  if (slump > .4) rd.expr = 'sleep';
  rd.headRot = slump * 22;
  const hl = slump > .5 ? [[30, -150], [70, -140]] : [[40, -230], [90, -215]];
  rd.hands = hl;
  let s = '';
  const horseCol = st.horseCol || DJ.horse;
  if (!st.noRider) {
    // rider: origin (feet) buried in the horse's back, leaning forward over the withers
    const rs = .85, ox = -60, oy = -250 + bob;
    const a = lean * Math.PI / 180;
    const hand = ([hx, hy]) => [ox + (hx * Math.cos(a) - hy * Math.sin(a)) * rs, oy + (hx * Math.sin(a) + hy * Math.cos(a)) * rs];
    s += g(CharSvg({ ...rd, x: 0, y: 0, s: rs }), `translate(${ox},${oy}) rotate(${lean})`);
    s += djHorse(t, { gallop: gal, col: horseCol, tuck, cloth: st.cloth, num: st.num, hood: rd.robe, eye: st.horseEye, brow: st.horseBrow, socks: st.socks, headRot: slump * 6 });
    // knee + boot over the horse's side (short stirrups)
    s += stroke(`M${-50},${-350 + bob} Q${0},${-395 + bob} ${30},${-360 + bob}`, '#f4f1ea', 40) + stroke(`M${30},${-360 + bob} L${22},${-300 + bob}`, '#1f1c22', 34) + ell(30, -288 + bob, 30, 14, '#1f1c22');
    // reins
    const hR = hand(hl[1]);
    s += stroke(`M${hR[0]},${hR[1]} Q${(hR[0] + 350) / 2},${Math.max(hR[1], -430) + 40} 355,-445`, '#3a2416', 6);
  } else s += djHorse(t, { gallop: gal, col: horseCol, tuck, cloth: st.cloth, num: st.num, eye: st.horseEye, brow: st.horseBrow, socks: st.socks, blinkers: st.blinkers });
  const sc = st.s ?? 1;
  return g(g(s, `rotate(${-(st.rot || 0)} 0 -200)`), `translate(${st.x},${st.y}) scale(${st.flip ? -sc : sc},${sc})`, st.opacity !== undefined ? `opacity="${st.opacity}"` : '');
}
const SWEET = { custom: JOCKEY, horseCol: DJ.horse, cloth: '#f4f1ea', num: '7', socks: true };

// ---------- props ----------
function brushFence(x, y, s = 1) { // steeplechase hedge with white wings
  let b = rect(-260, -40, 520, 40, DJ.wood, `stroke="${DJ.woodD}" stroke-width="5"`);
  let br = ''; for (let i = 0; i < 22; i++) { const bx = -250 + i * 24; br += path(`M${bx - 14},-30 L${bx},-${190 + (i % 3) * 18} L${bx + 14},-30Z`, i % 2 ? '#3f7a3a' : '#2f6a30', 'stroke="#1f4a22" stroke-width="3"'); }
  b += br + path('M-250,-160 Q0,-210 250,-160 L250,-40 L-250,-40Z', '#356f34', 'opacity=".5"');
  for (const wx of [-300, 300]) b += path(`M${wx - 40},0 L${wx - 40},-150 L${wx + 40},-230 L${wx + 40},0Z`, DJ.rail, `stroke="${DJ.railD}" stroke-width="6"`) + stroke(`M${wx - 40},-80 L${wx + 40},-130`, DJ.railD, 5);
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function railFence(y, t = 0, speed = 0, o = {}) { // white racetrack rail, scrolls with speed
  const sp = o.sp || 160, off = ((t * speed) % sp + sp) % sp, h = o.h || 60, pw = o.pw || 14, col = o.col || DJ.rail, cd = o.cd || DJ.railD;
  let s = '';
  for (let x = -sp - off; x < W + sp; x += sp) s += rect(x, y - h, pw, h + 10, col, `stroke="${cd}" stroke-width="3"`);
  return s + rect(-200, y - h - 6, W + 400, o.th || 16, col, `stroke="${cd}" stroke-width="4"`);
}
function scaleSvg(x, y, s = 1, needle = 0, over = false) { // platform weighing scale with a big dial; needle 0..1
  let b = rect(-180, -40, 360, 40, '#6e6a62', 'stroke="#3a3630" stroke-width="6" rx="6"') + rect(-160, -70, 320, 34, '#a8a298', 'stroke="#3a3630" stroke-width="6" rx="6"');
  b += rect(120, -560, 40, 500, '#2f3240', 'stroke="#15161f" stroke-width="5"');
  b += circ(140, -620, 120, '#f7f1dc', 'stroke="#2f3240" stroke-width="16"');
  b += path(`M140,-620 L${140 + Math.cos(-Math.PI * .85) * 100},${-620 + Math.sin(-Math.PI * .85) * 100} A100,100 0 0 1 ${140 + Math.cos(-Math.PI * .15) * 100},${-620 + Math.sin(-Math.PI * .15) * 100}Z`, 'none');
  b += path(`M${140 + Math.cos(-Math.PI * .3) * 104},${-620 + Math.sin(-Math.PI * .3) * 104} A104,104 0 0 1 ${140 + Math.cos(-Math.PI * .12) * 104},${-620 + Math.sin(-Math.PI * .12) * 104} L140,-620Z`, '#e8253a', 'opacity=".75"');
  for (let i = 0; i <= 8; i++) { const a = -Math.PI * (.9 - i * .1); b += stroke(`M${140 + Math.cos(a) * 80},${-620 + Math.sin(a) * 80} L${140 + Math.cos(a) * 100},${-620 + Math.sin(a) * 100}`, '#2f3240', 5); }
  const na = -Math.PI * (.9 - clamp(needle, 0, 1.05) * .8);
  b += stroke(`M140,-620 L${140 + Math.cos(na) * 92},${-620 + Math.sin(na) * 92}`, over ? '#e8253a' : '#1f1c22', 9) + circ(140, -620, 14, '#1f1c22');
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function manure(x, y, s = 1, steam = 0, t = 0) {
  let b = ell(0, 0, 90, 26, '#5a3a1e') + ell(-20, -22, 52, 26, '#6b4423', 'stroke="#3e2410" stroke-width="4"') + ell(26, -26, 46, 24, '#7a4e2a', 'stroke="#3e2410" stroke-width="4"') + ell(4, -50, 36, 20, '#6b4423', 'stroke="#3e2410" stroke-width="4"');
  if (steam) for (let i = 0; i < 3; i++) b += stroke(`M${-24 + i * 24},-74 Q${-34 + i * 24 + Math.sin(t * 4 + i) * 12},-110 ${-24 + i * 24},-150`, '#ffffff', 6, `opacity="${.5 * steam}"`);
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function heartSvg(x, y, s = 1, t = 0, rate = 2, col = '#e8253a', still = false) {
  const k = still ? 1 : 1 + .16 * Math.pow(Math.max(0, Math.sin(t * rate * Math.PI)), 6);
  return g(path('M0,70 Q-130,-20 -90,-80 Q-50,-130 0,-70 Q50,-130 90,-80 Q130,-20 0,70Z', col, `stroke="${shade(col, -.4)}" stroke-width="10" stroke-linejoin="round"`) + ell(-50, -62, 22, 14, '#fff', 'opacity=".4" transform="rotate(-30 -50 -62)"'), `translate(${x},${y}) scale(${s * k})`);
}
function flagSvg(x, y, s = 1, rot = 0, t = 0) { // starter's flag
  const w = Math.sin(t * 8) * 10;
  return g(stroke('M0,0 L0,-300', '#6b4423', 12) + path(`M0,-300 Q80,${-320 + w} 160,-300 L160,-190 Q80,${-210 + w} 0,-190Z`, '#e8253a', 'stroke="#8e1f1b" stroke-width="5"'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function finishPost(x, y, s = 1) {
  let b = rect(-16, -620, 32, 620, '#f4f1ea', 'stroke="#2a1d17" stroke-width="5"');
  for (let i = 0; i < 6; i++) b += rect(-16, -600 + i * 100, 32, 50, '#c2342b');
  b += circ(0, -650, 80, '#f4f1ea', 'stroke="#2a1d17" stroke-width="8"') + circ(0, -650, 50, '#c2342b') + circ(0, -650, 20, '#f4f1ea');
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function oddsBoard(x, y, s = 1, lit = 1) {
  let b = rect(-300, -380, 600, 380, '#24382c', 'stroke="#6b4423" stroke-width="18" rx="8"');
  b += DJTXT(0, -300, 58, '#f4f1ea', 'BELMONT PARK · RACE 3', 'opacity=".85"');
  const rows = [['LAST EFFORT', '3-1'], ['GENTLE SAM', '5-2'], ['SWEET KISS', '20-1']];
  rows.forEach(([n, o], i) => { const yy = -210 + i * 80, hot = i === 2; b += `<text x="-260" y="${yy}" font-family="Anton" font-size="56" fill="${hot ? '#ffd21f' : '#e6e2d6'}">${n}</text>` + `<text x="260" y="${yy}" text-anchor="end" font-family="Anton" font-size="60" fill="${hot ? '#ff5a5a' : '#e6e2d6'}" opacity="${hot ? lit : 1}">${o}</text>`; });
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function tombstone(x, y, s = 1, o = {}) {
  let b = ell(0, 10, 250, 36, '#4a5a3a', 'opacity=".5"');
  b += path('M-170,0 L-170,-330 Q-170,-460 0,-460 Q170,-460 170,-330 L170,0Z', '#b8b2a6', 'stroke="#6e685e" stroke-width="8"');
  b += path('M-130,-40 L-130,-320 Q-130,-420 0,-420 Q130,-420 130,-320 L130,-40Z', '#c8c2b6', 'opacity=".6"');
  b += DJTXT(0, -300, 62, '#5a544a', 'FRANK') + DJTXT(0, -230, 62, '#5a544a', 'HAYES') + DJTXT(0, -150, 52, '#5a544a', '1923');
  if (o.flowers) b += [[-100, '#f39ac0'], [-60, '#f7d046'], [90, '#f4f1ea'], [120, '#f39ac0']].map(([fx, c]) => stroke(`M${fx},0 L${fx + 6},-50`, '#4a8f3a', 6) + circ(fx + 6, -58, 16, c, `stroke="${shade(c, -.3)}" stroke-width="3"`)).join('');
  if (o.cap) b += g(hat({ hat: 'jcap', capCol: DJ.silk, capCol2: DJ.silk2 }, 100), 'translate(0,-420) scale(.55)');
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function coffin(x, y, s = 1) { // closed lid, his silks folded on top with the cap
  let c = path('M-380,-40 L-300,-130 L300,-130 L380,-40 L300,40 L-300,40Z', '#7a4a28', 'stroke="#3e2410" stroke-width="10"') + path('M-340,-40 L-280,-100 L280,-100 L340,-40 L280,14 L-280,14Z', '#8e5a34');
  c += path('M-150,-96 L70,-96 L90,8 L-170,8Z', DJ.silk, 'stroke="#145a3a" stroke-width="5"') + [[-90, -46], [10, -46]].map(([dx, dy]) => path(`M${dx},${dy - 30} L${dx + 24},${dy} L${dx},${dy + 30} L${dx - 24},${dy}Z`, DJ.silk2)).join('');
  c += g(hat({ hat: 'jcap', capCol: DJ.silk, capCol2: DJ.silk2 }, 100), 'translate(200,-10) scale(.7)');
  c += [[-300, '#f39ac0'], [-260, '#f4f1ea'], [300, '#f7d046'], [260, '#f39ac0']].map(([fx, col]) => circ(fx, -70, 22, col, `stroke="${shade(col, -.3)}" stroke-width="4"`)).join('');
  return g(c, `translate(${x},${y}) scale(${s})`);
}
function plateSvg(x, y, s = 1) {
  return g(ell(0, 0, 160, 46, '#f4f1ea', 'stroke="#b8b2a6" stroke-width="6"') + ell(0, -4, 110, 28, '#e6e2d6') + circ(20, -10, 12, '#6ac04f', 'stroke="#3b7a2e" stroke-width="3"') + rect(-260, -30, 14, 70, '#9aa5b1', 'rx="6"') + rect(246, -30, 14, 70, '#9aa5b1', 'rx="6"'), `translate(${x},${y}) scale(${s})`);
}
function glassSvg(x, y, s = 1, t = 0, drop = 0) {
  let b = path('M-50,-160 L50,-160 L40,0 L-40,0Z', '#dff2fa', 'stroke="#8fb8c8" stroke-width="6" opacity=".9"') + rect(-42, -14, 84, 10, '#8fd3ff', 'opacity=".9"');
  if (drop) { const q = (t * .8) % 1; b += path(`M0,${-220 + q * 200} q12,18 0,26 q-12,-8 0,-26Z`, '#5fb7e8'); }
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function tableSvg(x, y, w = 800) { return rect(x - w / 2, y, w, 40, DJ.woodL, `stroke="${DJ.woodD}" stroke-width="6" rx="6"`) + rect(x - w / 2 + 30, y + 40, 30, 400, DJ.wood) + rect(x + w / 2 - 60, y + 40, 30, 400, DJ.wood); }
function steamPuffs(t, n = 8, op = .55, seed = 3) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const x = R() * W, sp = .3 + R() * .5, y = H - ((R() * H + t * 160 * sp) % (H + 300)); s += circ(x + Math.sin(t + i) * 40, y, 110 + R() * 90, '#ffffff', `opacity="${op * (.4 + .6 * R())}"`); }
  return s;
}
function hatDrop(x, y, s = 1, kind = 'boater', rot = 0) { return g(hat({ hat: kind, hatCol: '#5a4a3a' }, 100), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }
function speedLines(t, y0 = 700, y1 = 1500, n = 10, seed = 4, col = '#ffffff') {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const y = y0 + R() * (y1 - y0), len = 160 + R() * 260, x = W + 300 - ((t * 2600 * (.7 + R() * .6) + R() * 2000) % (W + 800)); s += stroke(`M${x},${y} l${len},0`, col, 6 + R() * 6, 'opacity=".55"'); }
  return s;
}

// mourners seen from behind: dark coats, bowlers and cloches
function mournerBacks(t, y) {
  let s = '';
  [[120, 'bowler', '#2a2630'], [400, 'cloche', '#3a3040'], [680, 'bowler', '#22222a'], [960, 'cloche', '#2e2a36']].forEach(([x, hk, col], i) => {
    const sway = Math.sin(t * 1.5 + i) * 3;
    let p = path('M-130,200 Q-130,10 0,0 Q130,10 130,200Z', col, `stroke="${shade(col, -.4)}" stroke-width="5"`);
    p += circ(0, -70, 80, hk === 'cloche' ? '#2a1d17' : '#3b2a1e');
    p += g(hat({ hat: hk, hatCol: hk === 'cloche' ? '#1f1c22' : '#15141a' }, 80), 'translate(0,-70)');
    s += g(p, `translate(${x},${y + sway}) scale(1.05)`);
  });
  return s;
}
// crowd facing camera (1920s hats), o.cheer = arms up and waving
function crowdFront(t, o = {}) {
  const R = rng(o.seed || 21); let s = '';
  const rows = o.rows || 3, y0 = o.y ?? 1400;
  const hats = ['boater', 'fedora', 'cloche', 'boater', 'bowler', 'fedora'];
  for (let r = 0; r < rows; r++) {
    const per = (o.per || 6) - (r > 0 ? 1 : 0), sc = (o.s ?? .7) * (1 + r * .28), y = y0 + r * 170 * (1 + r * .25);
    for (let i = 0; i < per; i++) {
      const x = (i + .5) * W / per + (r % 2 ? 40 : -20) + (R() - .5) * 40;
      const col = ['#3f6fb5', '#2e8b57', '#c2342b', '#7e57c2', '#e0a92e', '#4a7c8c', '#8a6a4a', '#d6334a'][Math.floor(R() * 8)];
      const hk = hats[Math.floor(R() * hats.length)];
      const cheer = o.cheer ? clamp((t - (o.cheerT || 0)) * 3) : 0;
      const jump = cheer ? -Math.abs(Math.sin(t * 7 + i * 1.3 + r)) * 30 : Math.sin(t * 2 + i) * 3;
      const wave = Math.sin(t * 10 + i * 2 + r) * 14;
      let p = '';
      const armU = (side) => { const sx = side * 70, hx = side * (110 + wave * side * .3), hy = lerp(40, -200, cheer) + (cheer ? wave : 0); return stroke(`M${sx},-20 Q${side * 120},${lerp(20, -80, cheer)} ${hx},${hy}`, shade(col, -.2), 36) + circ(hx, hy, 22, SKIN, `stroke="${shade(SKIN, -.25)}" stroke-width="3"`); };
      p += armU(-1) + armU(1);
      p += path('M-110,160 Q-110,-30 0,-40 Q110,-30 110,160Z', col, `stroke="${shade(col, -.3)}" stroke-width="5"`) + path('M-20,-38 L0,10 L20,-38Z', '#f4f1ea');
      const hy = -130;
      const ho = { expr: o.expr || (cheer ? 'happy' : 'neutral'), talk: cheer > 0, t: t + i, hat: o.hatsOff && (i + r) % 2 ? null : hk, hatCol: ['#5a4a3a', '#3a3a44', '#8e2a4a'][i % 3], hair: hk === 'cloche' ? 'bob' : 'short', hairColor: ['#2a1d17', '#6b3a1e', '#1f1a1c'][i % 3], band: ['#c2342b', '#1f1c22', '#3f6fb5'][r % 3] };
      p += g(head(ho), `translate(0,${hy}) scale(.82)`);
      s += g(p, `translate(${x},${y + jump}) scale(${sc})`);
    }
  }
  return s;
}

// ---------- backgrounds ----------
function djTrees(y, n, s, seed, cols, px = 0) {
  const R = rng(seed); let o = '';
  for (let i = 0; i < n; i++) { const x = (i + .5) * (W + 200) / n - 100 + (R() - .5) * 40 + px, r = (60 + R() * 40) * s, c = cols[i % cols.length]; o += rect(x - 8 * s, y - r * .3, 16 * s, r * .9, '#5e3a22') + circ(x, y - r * .8, r, c, `stroke="${shade(c, -.25)}" stroke-width="5"`) + circ(x - r * .45, y - r * .55, r * .7, c) + circ(x + r * .5, y - r * .6, r * .65, c); }
  return o;
}
function grandstand(x, y, s = 1, t = 0) {
  let b = path('M-520,-300 L520,-300 L560,-380 L-560,-380Z', DJ.roof, `stroke="${DJ.roofD}" stroke-width="8"`);
  b += rect(-520, -300, 1040, 300, '#efe6d2', 'stroke="#a89a80" stroke-width="6"');
  const R = rng(7);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 46; i++) b += circ(-500 + i * 22 + (r % 2) * 11, -250 + r * 44, 9, ['#3f6fb5', '#c2342b', '#2a1d17', '#e0a92e', '#f4f1ea', '#5a4a3a'][Math.floor(R() * 6)]);
  for (let i = 0; i <= 10; i++) b += rect(-520 + i * 104 - 7, -300, 14, 300, '#f7f4ec', 'stroke="#a89a80" stroke-width="3"');
  for (let i = 0; i < 7; i++) { const fx = -480 + i * 160, w = Math.sin(t * 5 + i) * 8; b += stroke(`M${fx},-380 L${fx},-470`, '#5a544a', 5) + path(`M${fx},-470 L${fx + 60},${-455 + w} L${fx},-440Z`, i % 2 ? '#c2342b' : '#f4f1ea', 'stroke="#5a544a" stroke-width="2"'); }
  b += path('M-60,-380 L0,-440 L60,-380Z', DJ.roof, `stroke="${DJ.roofD}" stroke-width="6"`);
  return g(b, `translate(${x},${y}) scale(${s})`);
}
BG.track = (t, o = {}) => {
  const px = o.px || 0, sp = o.scroll || 0, hz = o.hz ?? 1150;
  let s = sky(o.dusk ? [[0, '#5b4a8a'], [.6, '#e98a6a'], [1, '#f6cf8e']] : [[0, '#69b3e0'], [.6, '#bfe3f0'], [1, '#f6ecd0']]);
  s += cloud(220 + px * .1 - (sp ? (t * 20) % 1400 : 0), 300, 1, '#ffffff') + cloud(860 + px * .1 - (sp ? (t * 20) % 1400 : 0), 470, .75, '#ffffff');
  s += djTrees(hz - 10, 9, .8, 3, ['#4f8e3c', '#5e9e48', '#3f7a32'], px * .2 - (sp * t * .08) % 200);
  if (o.stand !== false) s += grandstand(540 + px * .3 + (o.standX || 0) - (sp ? (t * sp * .12) % 3000 : 0), hz, o.standS ?? .9, t);
  s += ground(hz, DJ.turfD);
  // mow stripes
  const off = (t * sp) % 240;
  for (let i = -2; i < 8; i++) { const x = i * 240 - off; s += path(`M${x},${hz} L${x + 120},${hz} L${x + 120 - 300},${H + 200} L${x - 300},${H + 200}Z`, DJ.turf, 'opacity=".7"'); }
  s += railFence(hz + 60, t, sp * .5, { sp: 140, h: 46, pw: 12, th: 12 });
  if (o.nearRail) s += railFence(o.nearRail, t, sp * 1.4, { sp: 260, h: 110, pw: 24, th: 24 });
  return s;
};
BG.stands = (t, o = {}) => { // close-up of the grandstand
  let s = sky([[0, '#69b3e0'], [1, '#bfe3f0']]);
  s += path('M-200,0 L1280,0 L1280,260 Q540,330 -200,260Z', DJ.roof, `stroke="${DJ.roofD}" stroke-width="10"`);
  for (let i = 0; i < 12; i++) s += path(`M${-40 + i * 100},255 q50,50 100,0`, '#f4f1ea', 'stroke="#a89a80" stroke-width="4"');
  s += rect(-200, 300, W + 400, H, '#d9ccb0');
  for (let r = 0; r < 8; r++) s += rect(-200, 420 + r * 120, W + 400, 14, '#b8a888');
  const R = rng(9);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const x = i * 84 + (r % 2) * 42, y = 470 + r * 120, c = ['#3f6fb5', '#c2342b', '#5a4a3a', '#e0a92e', '#2e8b57'][Math.floor(R() * 5)]; s += path(`M${x - 34},${y + 70} Q${x - 34},${y + 10} ${x},${y + 6} Q${x + 34},${y + 10} ${x + 34},${y + 70}Z`, c) + circ(x, y - 18, 26, '#d9ae7f') + ell(x, y - 38, 36, 10, R() > .5 ? '#e9c878' : '#4a3a2a'); }
  for (let i = 0; i < 6; i++) s += rect(60 + i * 200, 300, 24, 1700, '#f7f4ec', 'stroke="#a89a80" stroke-width="4"');
  return s;
};
BG.stable = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#7a4e2a');
  for (let i = 0; i < 16; i++) s += rect(-200 + i * 100, -200, 100, H + 400, i % 2 ? '#835530' : '#744a28', `stroke="${DJ.woodD}" stroke-width="4"`);
  s += rect(-200, 160, W + 400, 70, '#5e3a1e', `stroke="${DJ.woodD}" stroke-width="6"`);
  // window with light
  s += rect(640, 330, 300, 260, '#fff2c0', `stroke="${DJ.woodD}" stroke-width="16"`) + stroke('M790,330 L790,590 M640,460 L940,460', DJ.woodD, 12);
  s += path('M640,590 L940,590 L760,1500 L200,1500Z', '#fff2c0', 'opacity=".12"');
  s += lantern(200, 420, .9, t);
  // stall doors
  for (const sx of [-60, 540 - 180 + 0, 780]) {
    if (o.noStalls) break;
    s += rect(sx, 900, 360, 560, DJ.woodL, `stroke="${DJ.woodD}" stroke-width="8"`) + stroke(`M${sx},900 L${sx + 360},1460 M${sx + 360},900 L${sx},1460`, DJ.woodD, 10) + rect(sx - 10, 880, 380, 30, DJ.wood, `stroke="${DJ.woodD}" stroke-width="6"`);
  }
  s += ground(1450, DJ.hay, '#eccb7a');
  const R = rng(5); for (let i = 0; i < 60; i++) { const x = R() * W, y = 1470 + R() * 450; s += stroke(`M${x},${y} l${(R() - .5) * 60},${(R() - .5) * 20}`, DJ.hayD, 4, 'opacity=".7"'); }
  return s;
};
BG.steam = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#d8e6e6');
  for (let y = 0; y < 1500; y += 90) for (let x = -100; x < W + 100; x += 90) s += rect(x + ((y / 90) % 2) * 45, y, 86, 86, (x + y) % 180 ? '#e6f0ee' : '#cfe0de', 'stroke="#a8c4c0" stroke-width="4"');
  s += rect(-200, 1250, W + 400, 80, DJ.woodL, `stroke="${DJ.woodD}" stroke-width="6"`) + rect(-200, 1330, W + 400, 30, DJ.wood);
  s += rect(-200, 1500, W + 400, H, '#9fb8b4');
  for (let x = -100; x < W + 100; x += 120) s += stroke(`M${x},1500 L${x - 160},1920`, '#8aa6a2', 5);
  s += circ(900, 300, 70, '#e8253a', 'opacity=".0"');
  return s;
};
BG.room = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#e8dcbc');
  for (let i = 0; i < 14; i++) s += rect(-200 + i * 110, -200, 40, 1700, '#cfbf96', 'opacity=".6"');
  s += rect(120, 280, 340, 420, '#2a3a5c', `stroke="${DJ.woodD}" stroke-width="18"`) + stroke('M290,280 L290,700 M120,490 L460,490', DJ.woodD, 12) + moon(360, 380, 40);
  // wall clock
  s += circ(800, 420, 110, '#f7f1dc', `stroke="${DJ.woodD}" stroke-width="16"`) + stroke(`M800,420 L${800 + Math.cos(t * 3) * 70},${420 + Math.sin(t * 3) * 70} M800,420 L800,360`, '#1f1c22', 8) + circ(800, 420, 10, '#1f1c22');
  s += rect(-200, 1480, W + 400, H, '#7a5a3a') + rect(-200, 1470, W + 400, 20, DJ.woodD);
  return s;
};
BG.cemetery = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky(o.dusk ? [[0, '#2a2246'], [.6, '#7a5a7a'], [1, '#e0a07a']] : [[0, '#9aa4b4'], [1, '#d9d4cc']]);
  if (o.dusk) s += moon(800, 330, 80);
  s += path('M-200,1050 Q300,880 700,1000 T1300,960 L1300,1920 L-200,1920Z', o.dusk ? '#3e4a3a' : '#7a8a5a');
  s += djTrees(1040, 7, .95, 8, o.dusk ? ['#5a3a3a', '#6a4430', '#4a3a3a'] : ['#d9622b', '#e8a13a', '#b8402a'], px * .2);
  s += ground(1180, o.dusk ? '#34402e' : '#6e7e4a', o.dusk ? '#3e4a36' : '#7e8e56');
  const R = rng(4);
  for (let i = 0; i < 8; i++) { const x = 60 + i * 140 + (R() - .5) * 40, y = 1230 + (i % 2) * 40, sc = .35 + R() * .1; s += g(path('M-100,0 L-100,-200 Q-100,-280 0,-280 Q100,-280 100,-200 L100,0Z', o.dusk ? '#7a7870' : '#aaa498', 'stroke="#5a564e" stroke-width="8"'), `translate(${x},${y}) scale(${sc})`); }
  return s;
};
BG.paddock = (t, o = {}) => {
  const night = o.night;
  let s = sky(night ? [[0, '#141a3a'], [.7, '#2e3468'], [1, '#4a4a7a']] : [[0, '#e98a6a'], [.55, '#f6b77a'], [1, '#fde3b0']]);
  if (night) { s += moon(780, 420, 150); const R = rng(2); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 900, 2 + R() * 3, '#fff8d8', `opacity="${.4 + .6 * Math.abs(Math.sin(t * 2 + i))}"`); }
  else s += sun(540, 980, 260, '#ffcf6a');
  s += path('M-200,1100 Q300,960 700,1060 T1300,1020 L1300,1920 L-200,1920Z', night ? '#243a30' : '#8aa85a');
  s += ground(1240, night ? '#1e3028' : '#79a050', night ? '#2a4034' : '#8ab460');
  s += rect(880, 760, 30, 480, '#4e3018') + circ(895, 740, 170, night ? '#1a2a22' : '#4f8e3c', `stroke="${night ? '#101a14' : '#3a6a2c'}" stroke-width="6"`) + circ(810, 800, 110, night ? '#1a2a22' : '#5e9e48') + circ(990, 790, 110, night ? '#1a2a22' : '#5e9e48');
  // 3-rail wooden fence
  const fc = night ? '#3a2a1e' : DJ.wood;
  for (let x = -40; x < W + 100; x += 220) s += rect(x, 1180, 24, 180, fc);
  for (const y of [1200, 1250, 1300]) s += rect(-200, y, W + 400, 16, fc);
  return s;
};

// =====================================================================
// STORY
// =====================================================================
window.STORY = {
  title: 'The Dead Jockey',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO_SILKS,
    frank: HERO_STABLE,
    owner: OWNER,
    doctor: DOCTOR,
    off1: OFFICIAL,
    off2: { ...OFFICIAL, hat: 'bowler', beard: 'full', hairColor: '#5a4a3a', robe: '#3a3a44' },
    starter: { ...OFFICIAL, robe: '#2f3240', hat: 'fedora' },
    rival: { outfit: 'silks', hair: 'short', hat: 'jcap', robe: '#c2342b', robe2: '#f4f1ea', capCol: '#c2342b', capCol2: '#f4f1ea' },
    punterA: { outfit: 'suit', hair: 'short', hat: 'boater', robe: '#6a5a4a', band: '#1f1c22' },
    punterB: { outfit: 'suit', hair: 'short', hat: 'fedora', beard: 'full', robe: '#3a4a5a' },
  },
  captions: {
    skip: ['The Dead Jockey'],
    red: ['you have to live one', 'so cooked', 'nobody knows why', 'horse poop', 'Twenty to one', 'too heavy', 'starve', 'twelve pounds', 'heart just stops', 'stay in the saddle', 'keeps running', 'wins by a head', 'slide gently off', 'died in the middle', 'The win counts', 'after dying', 'racing silks', 'never races again', 'Sweet Kiss of Death', 'Frank Hayes jockey'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Dead Jockey-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE DEAD JOCKEY', halo: true, bg: '#6e1a1a', char: { ...HERO_SILKS, pose: 'hold', expr: 'sleep' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout'], pattern: 'none', expr: 'worried', thin: .3 } },
      { label: 'THE SIN EATER', char: { outfit: 'rags', hair: 'shaggy', expr: 'sad' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'tunic', hair: 'curly', expr: 'grimace' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'short', expr: 'happy', skin: '#e3b98f' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'fedora', beard: 'full', expr: 'dead' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE ONE-YEAR GOD', char: { ...PRESETS.king, hat: 'crown', expr: 'smug', robe: '#d9a441' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Dead Jockey-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, pose: 'hold', expr: 'worried',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      overlays: [{ type: 'title', lines: ['THE DEAD', 'JOCKEY'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: 'You just won', bg: 'track', bgo: { scroll: 900, stand: true, standX: 200 }, music: 'mischief', capY: 1700,
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      back: (t) => finishPost(780, 1500, 1.0),
      actors: [{ id: 'sk', ...SWEET, gallop: true, x: 380, y: 1640, s: .95, headRot: .55,
        keys: [{ at: 'first', x: 520, dur: 1.2, ease: 'out' }] }],
      front: (t) => speedLines(t, 900, 1500, 7, 3),
      sfx: [{ at: 'race', name: 'fanfare', gain: -6 }],
    },
    { at: 'The whole crowd', bg: 'stands', capY: 560,
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      front: (t, lt, sh) => crowdFront(t, { rows: 3, per: 5, y: 1060, s: .95, cheer: true, cheerT: sh.t0 }),
      particles: [{ kind: 'petals', n: 30, seed: 5 }],
      overlays: [{ type: 'bubble', at: 'screaming', text: 'FRANK!', x: 540, y: 560 }],
      sfx: [{ at: 'screaming', name: 'reveal_hit', gain: -6 }],
    },
    { at: "But you can't hear them", bg: 'sunvoid', bgo: { sunCol: '#e8a04a', top: '#2e5a8a', bot: '#1b2e4a' }, music: 'wonder', capY: 1640,
      cam: { s0: 1.35, s1: 1.45, oy: 900 },
      actors: [{ id: 'sk', ...SWEET, x: 420, y: 1500, s: 1.15, headRot: .6 }],
      particles: [{ kind: 'dust', n: 40, seed: 2 }],
    },
    { at: 'And nobody knows why', bg: 'track', bgo: { stand: true }, capY: 1700,
      cam: { s0: 1.0, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'owner', x: 820, y: 1760, s: 1.1, expr: 'happy', pose: 'armsUp', keys: [{ at: 'nobody', fx: 'hop', dur: .35, amp: 40 }, { at: 'why', expr: 'worried', pose: 'stand' }] },
        { id: 'sk', ...SWEET, x: 320, y: 1640, s: .85, headRot: .6 }],
      overlays: [{ type: 'bubble', at: 'knows', text: '?', x: 640, y: 760 }],
      sfx: [{ at: 'why', name: 'uhoh', gain: -8 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'New York', bg: 'track', bgo: { stand: true, standS: 1.05 }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'punterA', x: 250, y: 1760, s: 1.05, expr: 'happy', pose: 'point' },
        { id: 'punterB', x: 820, y: 1760, s: 1.05, expr: 'smug', pose: 'hips' }],
      overlays: [{ type: 'location', title: 'NEW YORK', sub: '1923', y: 170 }],
    },
    { at: "You're Frank Hayes", bg: 'stable',
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [{ id: 'frank', x: 540, y: 1780, s: 1.45, expr: 'happy', pose: 'wave', keys: [{ at: 'twenty-two', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'twenty-two', text: 'AGE 22', size: 120, y: 170 }],
    },
    { at: 'and you shovel horse poop', bg: 'stable',
      cam: { s0: 1.05, s1: 1.12, x1: 20 },
      actors: [
        { id: 'sk', ...SWEET, noRider: true, cloth: false, blinkers: false, x: -40, y: 1620, s: .9 },
        { id: 'frank', x: 760, y: 1780, s: 1.3, expr: 'grimace', pose: 'swing', hands: [[-90, -125], [120, -60]],
          keys: [{ at: 'poop', fx: 'tilt', dur: .4, amp: -14 }] }],
      front: (t, lt, sh) => manure(520, 1760, 1.3, 1, t) + PROPS.shovel(930, 1300, -150 + Math.sin(t * 5) * 8),
      particles: [{ kind: 'flies', n: 5, cx: 520, cy: 1600, spread: 300, seed: 3 }],
      sfx: [{ at: 'poop', name: 'squish' }],
    },
    { at: 'For years', bg: 'stable',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'frank', x: 760, y: 1790, s: 1.2, expr: 'neutral', pose: 'hold', thin: 0 },
        { id: 'sk', ...SWEET, noRider: true, cloth: false, blinkers: false, x: 260, y: 1640, s: .75 }],
      overlays: [{ type: 'label', at: 'Belmont', text: 'BELMONT PARK', size: 120, y: 170 }],
      sfx: [{ at: 'clean', name: 'whoosh', gain: -8 }],
    },
    { at: 'Every day, you watch', bg: 'track', bgo: { scroll: 700, nearRail: 1880, stand: false }, capY: 560,
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'r1', ...SWEET, gallop: true, rider: { ...HERO_SILKS, robe: '#c2342b', robe2: '#f4f1ea', capCol: '#c2342b', capCol2: '#f4f1ea', expr: 'smug' }, horseCol: '#5a3a2a', cloth: '#f4f1ea', num: '2', x: -400, y: 1450, s: .6, keys: [{ at: 0, x: 1500, dur: 2.2, ease: 'linear' }] },
        { id: 'frank', x: 540, y: 1960, s: 1.35, expr: 'happy', pose: 'hold', look: -1, z: 9, keys: [{ at: 'jockeys', look: 1, dur: 1.2 }] }],
    },
    { at: 'And you dream', bg: 'sunvoid', bgo: { sunCol: '#e8a04a', top: '#5a3a8a', bot: '#2a1a4a' },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'frank', x: 540, y: 1800, s: 1.3, expr: 'serene', pose: 'pray' }],
      back: (t) => g(JOCKEY({ ...SWEET, x: 0, y: 0, s: .7, gallop: true, rider: { ...HERO_SILKS, expr: 'happy' } }, t), 'translate(540,880)') + circ(540, 640, 420, '#fff', 'opacity=".0"'),
      particles: [{ kind: 'sparkles', n: 24, seed: 6 }],
      sfx: [{ at: 'dream', name: 'sparkle' }],
    },
    { at: 'Then one day', bg: 'stable',
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [
        { id: 'frank', x: 250, y: 1860, s: 1.3, expr: 'neutral', look: 1, keys: [{ at: 'you can ride', expr: 'shocked' }, { at: 'you can ride', fx: 'hop', dur: .3, amp: 40 }] },
        { id: 'owner', x: 760, y: 1840, s: 1.4, expr: 'smug', pose: 'point', look: -1, talk: true, keys: [{ at: 'Kiss$', talk: false }] }],
      sfx: [{ at: 'you can ride', name: 'pop_hi' }],
    },
    { at: 'my horse', bg: 'paddock', capY: 1700,
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [{ id: 'sk', ...SWEET, noRider: true, x: 470, y: 1640, s: 1.05, keys: [{ at: 'Sweet', fx: 'hop', dur: .3, amp: 30 }] }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('Kiss')) / .35); return q ? heartSvg(760, 900, .5 * Ease.back(q), t, 2) : ''; },
      overlays: [{ type: 'label', at: 'Sweet', text: 'SWEET KISS', size: 130, y: 170 }],
      sfx: [{ at: 'Kiss', name: 'ding', gain: -6 }],
    },
    { at: "It's a jumping race", bg: 'track', bgo: { scroll: 600, stand: true }, capY: 1760,
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t, lt) => brushFence(1100 - lt * 600, 1580, 1.0),
      actors: [{ id: 'sk', ...SWEET, gallop: true, rider: { ...HERO_SILKS, expr: 'shocked' }, x: 300, y: 1620, s: .75,
        keys: [{ at: 'jumping', y: 1400, rot: 14, dur: .35, ease: 'out' }, { at: 'jumping+0.35', y: 1620, rot: -6, dur: .35, ease: 'in' }, { at: 'race', rot: 0, dur: .2 }] }],
      sfx: [{ at: 'jumping', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'Nobody thinks', bg: 'track', bgo: { stand: true },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => oddsBoard(540, 1100, 1.35, t > sh.R('Twenty') ? 1 : 0),
      actors: [
        { id: 'punterA', x: 200, y: 1880, s: 1.05, expr: 'happy', keys: [{ at: 'Twenty', fx: 'hop', dur: .3, amp: 40 }] },
        { id: 'punterB', x: 880, y: 1880, s: 1.05, expr: 'smug', pose: 'point', flip: true, keys: [{ at: 'Twenty', fx: 'shake', dur: .4 }] }],
      sfx: [{ at: 'Twenty', name: 'boom', gain: -6 }],
    },

    // ---------------- THE DIET ----------------
    { at: "But there's one problem", bg: 'room', music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => scaleSvg(560, 1700, 1.35, t > sh.R('heavy') ? 1.02 : .5 + Math.sin(t * 9) * .05, t > sh.R('heavy')),
      actors: [{ id: 'frank', x: 470, y: 1610, s: 1.15, expr: 'worried', lookY: 1, keys: [{ at: 'heavy', expr: 'shocked' }, { at: 'heavy', fx: 'squash', dur: .3 }] }],
      overlays: [{ type: 'poster', at: 'heavy', lines: [['TOO', 'w'], ['HEAVY', 'r']], y: 120 }],
      sfx: [{ at: 'heavy', name: 'thud' }],
    },
    { at: 'So you starve', bg: 'room',
      cam: { s0: 1.2, s1: 1.3, oy: 1100 },
      actors: [{ id: 'frank', x: 540, y: 1700, s: 1.2, expr: 'sad', lookY: 1, pose: 'hold' }],
      front: (t) => tableSvg(540, 1420, 900) + plateSvg(540, 1430, 1.2),
      sfx: [{ at: 'starve', name: 'sad', gain: -6 }],
    },
    { at: 'You sweat in hot rooms', bg: 'steam',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'frank', outfit: 'towel', hat: null, hair: 'short', hairColor: '#6b3a1e', x: 540, y: 1560, s: 1.3, expr: 'sick', sweat: true, shiver: 2 }],
      front: (t) => steamPuffs(t, 9, .45, 3),
      sfx: [{ at: 'sweat', name: 'whoosh', gain: -8 }],
    },
    { at: 'You barely drink', bg: 'room',
      cam: { s0: 1.25, s1: 1.35, oy: 1100 },
      actors: [{ id: 'frank', hat: null, x: 540, y: 1720, s: 1.2, expr: 'sad', lookY: 1, thin: .25, pose: 'hold' }],
      front: (t) => tableSvg(540, 1420, 900) + glassSvg(540, 1430, 1.2, t, 1),
      sfx: [{ at: 'drink', name: 'pop', gain: -8 }],
    },
    { at: 'You drop twelve pounds', bg: 'room',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => scaleSvg(560, 1700, 1.35, lerp(1.02, .5, Ease.out(clamp((t - sh.R('twelve')) / .8))), false),
      actors: [{ id: 'frank', x: 470, y: 1610, s: 1.15, expr: 'sick', thin: .1, lookY: 1, keys: [{ at: 'twelve', thin: .55, sx: .85, dur: .8 }] }],
      overlays: [{ type: 'label', at: 'twelve', text: '-12 LBS', size: 150, y: 170 }],
      sfx: [{ at: 'twelve', name: 'whoosh_fast' }, { at: 'fast', name: 'ding', gain: -6 }],
    },
    { at: 'Your heart is pounding', bg: 'sunvoid', bgo: { sunCol: '#c2342b', top: '#3a1020', bot: '#1a0810' },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.4, thin: .5, expr: 'sick', pose: 'stand', keys: [{ at: 'dizzy', rot: -8, dur: .4 }, { at: 'dizzy+0.4', rot: 7, dur: .5 }] }],
      front: (t) => heartSvg(540, 1380, .55, t, 3.2),
      sfx: [{ at: 'pounding', name: 'thud', gain: -4 }, { at: 'pounding$+0.3', name: 'thud', gain: -6 }, { at: 'dizzy', name: 'uhoh', gain: -8 }],
    },
    { at: 'But you climb on anyway', bg: 'paddock', capY: 1720,
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [{ id: 'sk', ...SWEET, rider: { ...HERO_SILKS, expr: 'grimace', thin: .5 }, x: 470, y: 1640, s: 1.0, y: 1640, keys: [{ at: 'climb', fx: 'hop', dur: .35, amp: 30 }] }],
      sfx: [{ at: 'climb', name: 'whoosh' }],
    },

    // ---------------- THE RACE ----------------
    { at: 'The flag drops', bg: 'track', bgo: { stand: true }, music: 'mischief', trans: 'whip',
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [{ id: 'starter', x: 420, y: 1800, s: 1.4, expr: 'angry', pose: 'swing', hands: [[-90, -125], [150, -360]] }],
      front: (t, lt, sh) => { const q = Ease.out(clamp((t - sh.R('drops')) / .25)); return flagSvg(420 + 150 * 1.4 * (1 - q) + 0, 1800 - 1.4 * (360 - q * 200), 1.3, lerp(-10, 120, q), t); },
      sfx: [{ at: 'drops', name: 'slash' }],
    },
    { at: 'And Sweet Kiss flies', bg: 'track', bgo: { scroll: 1400, nearRail: 1880 }, capY: 560,
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'r1', ...SWEET, gallop: true, rider: { ...HERO_SILKS, robe: '#c2342b', robe2: '#f4f1ea', capCol: '#c2342b', capCol2: '#f4f1ea', expr: 'angry' }, horseCol: '#5a3a2a', num: '2', x: 700, y: 1500, s: .6, z: 1 },
        { id: 'sk', ...SWEET, gallop: true, rider: { ...HERO_SILKS, expr: 'grimace', thin: .5 }, x: 150, y: 1660, s: .75, z: 2, keys: [{ at: 'flies', x: 380, dur: 1, ease: 'out' }] }],
      front: (t) => speedLines(t, 800, 1400, 8, 5),
      sfx: [{ at: 'flies', name: 'whoosh_big' }],
    },
    { at: 'Fence after fence', bg: 'track', bgo: { scroll: 900 }, capY: 1760,
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      back: (t, lt) => brushFence(1200 - lt * 900, 1580, 1.0) + brushFence(2300 - lt * 900, 1580, 1.0),
      actors: [{ id: 'sk', ...SWEET, gallop: true, rider: { ...HERO_SILKS, expr: 'grimace', thin: .5 }, x: 330, y: 1620, s: .75,
        keys: [{ at: 0.45, y: 1420, rot: 14, dur: .3, ease: 'out' }, { at: 0.75, y: 1620, rot: -6, dur: .3, ease: 'in' }, { at: 1.05, rot: 0, dur: .2 }] }],
      sfx: [{ at: 'Fence', name: 'whoosh' }, { at: 'after fence', name: 'whoosh' }],
    },
    { at: "She's passing everyone", bg: 'track', bgo: { scroll: 1400, nearRail: 1880 }, capY: 560,
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'r1', ...SWEET, gallop: true, rider: { ...HERO_SILKS, robe: '#c2342b', robe2: '#f4f1ea', capCol: '#c2342b', capCol2: '#f4f1ea', expr: 'shocked' }, horseCol: '#5a3a2a', num: '2', x: 620, y: 1500, s: .6, z: 1, keys: [{ at: 0, x: 240, dur: 1.5 }] },
        { id: 'r2', ...SWEET, gallop: true, rider: { ...HERO_SILKS, robe: '#3f6fb5', robe2: '#f2c230', capCol: '#3f6fb5', capCol2: '#f2c230', expr: 'shocked' }, horseCol: '#2a2020', num: '4', x: 900, y: 1560, s: .65, z: 2, keys: [{ at: 0, x: 420, dur: 1.5 }] },
        { id: 'sk', ...SWEET, gallop: true, rider: { ...HERO_SILKS, expr: 'happy', thin: .5 }, x: 60, y: 1680, s: .75, z: 3, keys: [{ at: 0, x: 700, dur: 1.5, ease: 'out' }] }],
      front: (t) => speedLines(t, 800, 1400, 8, 7),
      sfx: [{ at: 'passing', name: 'whoosh_fast' }],
    },
    { at: 'Then, halfway around', bg: 'sunvoid', bgo: { sunCol: '#8a9ab4', top: '#243044', bot: '#121826' }, music: null, capY: 1700,
      cam: { s0: 1.0, s1: 1.1, oy: 1100 },
      actors: [{ id: 'sk', ...SWEET, rider: { ...HERO_SILKS, expr: 'sick', thin: .5 }, x: 430, y: 1560, s: 1.0 }],
      front: (t, lt, sh) => { const st = t > sh.R('stops'); const k = clamp((t - sh.R('stops')) / .6); return g(heartSvg(0, 0, .4, t, 4.5, st ? '#b8b2c6' : '#e8253a', st), `translate(780,720)`, `opacity="${1 - k * .4}"`); },
      sfx: [{ at: 'heart', name: 'thud', gain: -6 }, { at: 'just', name: 'thud', gain: -6 }, { at: 'stops', name: 'sad', gain: -6 }],
    },
    { at: 'Your eyes close', bg: 'sunvoid', bgo: { sunCol: '#f0c890', top: '#3a5a8a', bot: '#1b2e4a' }, music: 'wonder', trans: 'fade', capY: 1800,
      cam: { s0: 1.2, s1: 1.28, oy: 1100 },
      actors: [{ id: 'sk', ...SWEET, rider: { ...HERO_SILKS, thin: .5, expr: 'serene' }, x: 330, y: 1700, s: 1.0, headRot: 0, keys: [{ at: 'close', headRot: .2, dur: .5 }, { at: 'stay', headRot: .75, dur: 1.2 }] }],
      particles: [{ kind: 'dust', n: 40, seed: 8 }],
    },
    { at: "Sweet Kiss doesn't know", bg: 'track', bgo: { scroll: 1300, nearRail: 1880, dusk: false }, capY: 560,
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'sk', ...SWEET, gallop: true, horseBrow: true, rider: { ...HERO_SILKS, thin: .5 }, headRot: .75, x: 480, y: 1620, s: .85 }],
      front: (t) => speedLines(t, 800, 1400, 8, 9),
      sfx: [{ at: 'running', name: 'whoosh_fast' }],
    },
    { at: 'She takes the last fence', bg: 'track', bgo: { scroll: 900 }, capY: 1760,
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      back: (t, lt) => brushFence(1000 - lt * 900, 1580, 1.0),
      actors: [{ id: 'sk', ...SWEET, gallop: true, horseBrow: true, rider: { ...HERO_SILKS, thin: .5 }, headRot: .75, x: 320, y: 1620, s: .75,
        keys: [{ at: 'last fence-0.1', y: 1420, rot: 14, dur: .3, ease: 'out' }, { at: 'last fence+0.2', y: 1620, rot: -6, dur: .3, ease: 'in' }, { at: 'fence$+0.2', rot: 0, dur: .2 }] }],
      sfx: [{ at: 'last fence', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'And she wins by a head', bg: 'track', bgo: { scroll: 1200, standX: 100 }, capY: 1760,
      cam: { s0: 1.05, s1: 1.15, oy: 1250 },
      back: (t, lt, sh) => finishPost(900 - clamp((t - sh.t0) / 1.2) * 250, 1560, 1.0),
      actors: [
        { id: 'r1', ...SWEET, gallop: true, rider: { ...HERO_SILKS, robe: '#c2342b', robe2: '#f4f1ea', capCol: '#c2342b', capCol2: '#f4f1ea', expr: 'angry' }, horseCol: '#5a3a2a', num: '2', x: 280, y: 1560, s: .68, z: 1 },
        { id: 'sk', ...SWEET, gallop: true, rider: { ...HERO_SILKS, thin: .5 }, headRot: .75, x: 420, y: 1650, s: .72, z: 2 }],
      overlays: [{ type: 'flash', at: 'head', dur: .25, color: '#fff' }, { type: 'label', at: 'head', text: 'BY A HEAD!', size: 130, y: 170 }],
      sfx: [{ at: 'wins', name: 'reveal_hit', gain: -4 }, { at: 'head', name: 'fanfare', gain: -4 }],
    },

    // ---------------- AFTER ----------------
    { at: 'The crowd goes wild', bg: 'stands', music: 'mischief', capY: 560,
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      front: (t, lt, sh) => crowdFront(t, { rows: 3, per: 5, y: 1060, s: .95, cheer: true, cheerT: sh.t0, seed: 33 }) + [0, 1, 2].map(i => { const q = clamp((t - sh.t0 - .2 - i * .15) / 1.2); return q > 0 && q < 1 ? hatDrop(200 + i * 330, 1100 - Math.sin(q * Math.PI) * 700, .8, i % 2 ? 'fedora' : 'boater', q * 360) : ''; }).join(''),
      particles: [{ kind: 'petals', n: 40, seed: 12 }],
      sfx: [{ at: 'wild', name: 'fanfare', gain: -6 }],
    },
    { at: 'The owner runs over', bg: 'track', bgo: { stand: true }, capY: 1760,
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'sk', ...SWEET, rider: { ...HERO_SILKS, thin: .5 }, headRot: .75, x: 340, y: 1640, s: .82 },
        { id: 'owner', x: 1300, y: 1780, s: 1.15, expr: 'happy', pose: 'armsUp', keys: [{ at: 0, x: 820, dur: 1.0, ease: 'out' }, { at: 'hug', fx: 'hop', dur: .3, amp: 40 }] }],
      sfx: [{ at: 'runs', name: 'whoosh_fast' }],
    },
    { at: 'And you slide gently', bg: 'track', bgo: { stand: true }, music: 'dark', capY: 560,
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      actors: [
        { id: 'sk', ...SWEET, noRider: true, x: 300, y: 1640, s: .82 },
        { id: 'hero', x: 420, y: 1400, s: .85, thin: .5, expr: 'sleep', rot: 10, z: 3, keys: [{ at: 'slide', x: 720, y: 1760, rot: -84, dur: 1.1, ease: 'inOut' }] },
        { id: 'owner', x: 900, y: 1780, s: 1.15, expr: 'happy', pose: 'armsUp', keys: [{ at: 'off', expr: 'shocked', pose: 'cover', hands: [[-90, -125], [-10, -330]] }] }],
      sfx: [{ at: 'off', name: 'sad', gain: -6 }],
    },
    { at: 'The doctor says', bg: 'track', bgo: { stand: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1050 },
      actors: [{ id: 'doctor', x: 540, y: 1840, s: 1.5, expr: 'sad', pose: 'hold', talk: true, keys: [{ at: 'race$', talk: false }] }],
      front: (t) => rect(640, 1540, 150, 110, '#2a1d17', 'rx="14" stroke="#000" stroke-width="5"') + stroke('M680,1540 Q715,1500 750,1540', '#2a1d17', 12),
      sfx: [{ at: 'died', name: 'sad', gain: -8 }],
    },
    { at: 'So the officials skip', bg: 'room',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => scaleSvg(560, 1700, 1.35, .2, false) + (t > sh.R('skip') ? g(stroke('M-200,-200 L200,200 M200,-200 L-200,200', '#e8253a', 40), 'translate(700,1100)') : ''),
      actors: [
        { id: 'off1', x: 200, y: 1820, s: 1.15, expr: 'neutral', pose: 'hips' },
        { id: 'off2', x: 880, y: 1820, s: 1.15, expr: 'neutral', keys: [{ at: 'counts', fx: 'nod', dur: .6 }] }],
      overlays: [{ type: 'poster', at: 'The win', lines: [['THE WIN', 'w'], ['COUNTS', 'r']], y: 120 }],
      sfx: [{ at: 'skip', name: 'slash' }, { at: 'counts', name: 'boom', gain: -6 }],
    },
    { at: "You're the only jockey", bg: 'sunvoid', music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => rays(540, 820, '#fff3c4', 18, .12, t),
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.4, thin: .4, expr: 'serene', pose: 'hold' }],
      front: (t) => g(ell(0, 0, 150, 36, 'none', 'stroke="#ffe27a" stroke-width="18"'), `translate(540,${1700 - 1.4 * 560 + Math.sin(t * 2) * 6})`),
      overlays: [{ type: 'label', at: 'only', text: 'THE ONLY ONE', size: 130, y: 170 }],
      particles: [{ kind: 'sparkles', n: 20, seed: 4 }],
      sfx: [{ at: 'only', name: 'sparkle' }],
    },
    { at: 'Three days later', bg: 'cemetery', music: 'dark', capY: 560,
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      back: (t) => coffin(540, 1560, 1.15),
      actors: [{ id: 'owner', hatCol: '#2a2428', robe: '#2a2630', x: 860, y: 1500, s: .8, expr: 'sad', pose: 'pray', z: -1 }],
      front: (t, lt, sh) => mournerBacks(t, 1800),
      particles: [{ kind: 'leaves', n: 18, seed: 5 }],
      sfx: [{ at: 'silks', name: 'little_bell', gain: -6 }],
    },
    { at: 'And Sweet Kiss never races', bg: 'paddock',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [{ id: 'sk', ...SWEET, noRider: true, cloth: false, blinkers: false, x: 420, y: 1640, s: 1.0, horseEye: 'closed' }],
      sfx: [{ at: 'never', name: 'sad', gain: -8 }],
    },
    { at: 'People give her a new name', bg: 'paddock', bgo: { night: true }, capY: 1760,
      cam: { s0: 1.05, s1: 1.15, oy: 1100 },
      actors: [{ id: 'sk', ...SWEET, noRider: true, cloth: false, blinkers: false, x: 420, y: 1640, s: 1.0 }],
      overlays: [{ type: 'poster', at: 'Sweet Kiss of', lines: [['SWEET KISS', 'w'], ['OF DEATH', 'r']], y: 120 }],
      sfx: [{ at: 'Death', name: 'gong', gain: -4 }],
    },
    { at: 'This is based on a true story', bg: 'cemetery', bgo: { dusk: true }, music: 'wonder',
      cam: { s0: 1.0, s1: 1.15, oy: 1300 },
      back: (t) => tombstone(540, 1650, 1.3, { flowers: true, cap: true }),
      particles: [{ kind: 'leaves', n: 14, seed: 9 }],
    },
    { at: 'Just look up', bg: 'paddock', bgo: { night: true }, capY: 1700,
      cam: { s0: 1.0, s1: 1.1, oy: 1100 },
      actors: [{ id: 'ghost', ...SWEET, gallop: true, rider: { ...HERO_SILKS, expr: 'serene' }, x: -100, y: 1100, s: .55, opacity: .6, keys: [{ at: 0, x: 1400, dur: 3.6, ease: 'linear' }, { at: 'jockey$+0.3', opacity: 0, dur: .6 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'FRANK HAYES JOCKEY', typeDur: 1.2, y: 140 }],
      sfx: [{ at: 'jockey$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
