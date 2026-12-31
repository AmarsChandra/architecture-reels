// THE PIE BOY (Jeffrey Hudson, "the Queen's Dwarf", England 1626 - 1682) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).
// Tone note: his height is never the joke. The joke is the court treating a kid like a party prop,
// and him refusing to stay one (captain, duel, survivor).

// =====================================================================
// Episode-specific art (Stuart England, exile in France, Barbary coast)
// =====================================================================
const PB_GOLD = '#f2c230', PB_GOLD_D = '#b88a12', PB_SILVER = '#cfd8e3', PB_SILVER_D = '#7d8a99', PB_LACE = '#f8f4ea', PB_LACE_D = '#cfc6b2';
const PB_CRUST = '#e8b55a', PB_CRUST_D = '#a8702a', PB_CRUST_L = '#f6d28a';
const TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;

// ---------- hats ----------
const _hatPB = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'helm': { // little knight's helmet with open face + red plume
      let s = '';
      s += path(`M${r * .15},${-r * 1.05} Q${-r * .1},${-r * 1.9} ${r * .75},${-r * 2.05} Q${r * .55},${-r * 1.75} ${r * .95},${-r * 1.55} Q${r * .45},${-r * 1.5} ${r * .45},${-r * 1.0}Z`, '#d63a2f', 'stroke="#8e1f1b" stroke-width="5"');
      s += path(`M${-r * 1.1},${r * .55} L${-r * 1.12},${-r * .15} Q${-r * 1.1},${-r * 1.2} 0,${-r * 1.22} Q${r * 1.1},${-r * 1.2} ${r * 1.12},${-r * .15} L${r * 1.1},${r * .55} L${r * .82},${r * .62} L${r * .78},${-r * .32} Q0,${-r * .5} ${-r * .78},${-r * .32} L${-r * .82},${r * .62}Z`, PB_SILVER, `stroke="${PB_SILVER_D}" stroke-width="6"`);
      s += stroke(`M0,${-r * 1.2} L0,${-r * .45}`, PB_SILVER_D, 6) + stroke(`M${-r * .8},${-r * .36} Q0,${-r * .55} ${r * .8},${-r * .36}`, PB_SILVER_D, 7);
      s += path(`M${-r * .7},${-r * .9} Q${-r * .5},${-r * 1.1} ${-r * .2},${-r * 1.12}`, 'none', 'stroke="#fff" stroke-width="10" opacity=".55" stroke-linecap="round"');
      for (const sx of [-1, 1]) s += circ(sx * r * .95, r * .1, r * .07, PB_SILVER_D);
      return s;
    }
    case 'cavalier': { // wide felt hat with a big plume
      const c = o.hatCol || '#2b2a35', d = shade(c, -.4), pl = o.plumeCol || PB_LACE;
      let s = path(`M${-r * .2},${-r * 1.2} Q${-r * 1.4},${-r * 1.9} ${-r * 1.75},${-r * .9} Q${-r * 1.3},${-r * 1.3} ${-r * .4},${-r * .95}Z`, pl, `stroke="${shade(pl, -.25)}" stroke-width="5"`);
      s += path(`M${-r * .72},${-r * .66} Q${-r * .8},${-r * 1.6} 0,${-r * 1.6} Q${r * .8},${-r * 1.6} ${r * .72},${-r * .66}Z`, c, `stroke="${d}" stroke-width="5"`);
      s += rect(-r * .74, -r * .95, r * 1.48, r * .17, o.hatBand || PB_GOLD);
      s += path(`M${-r * 1.55},${-r * .5} Q${-r * 1.2},${-r * .95} 0,${-r * .82} Q${r * 1.2},${-r * .95} ${r * 1.65},${-r * .78} Q${r * 1.3},${-r * .45} 0,${-r * .56} Q${-r * 1.2},${-r * .45} ${-r * 1.55},${-r * .5}Z`, c, `stroke="${d}" stroke-width="5"`);
      return s;
    }
    case 'turban': {
      const c = o.hatCol || '#f4efe4', d = shade(c, -.3);
      return path(`M${-r * 1.02},${-r * .3} Q${-r * 1.15},${-r * 1.55} 0,${-r * 1.55} Q${r * 1.15},${-r * 1.55} ${r * 1.02},${-r * .3} Q0,${-r * .62} ${-r * 1.02},${-r * .3}Z`, c, `stroke="${d}" stroke-width="5"`)
        + stroke(`M${-r * .95},${-r * .55} Q0,${-r * 1.1} ${r * .95},${-r * .7} M${-r * .9},${-r * .9} Q0,${-r * 1.4} ${r * .85},${-r * 1.0}`, d, 5)
        + circ(0, -r * .78, r * .14, o.gem || '#c9302c', `stroke="${PB_GOLD_D}" stroke-width="4"`);
    }
    case 'chef': return rect(-r * .8, -r * .95, r * 1.6, r * .35, '#fff', `rx="8" stroke="#cfc6b2" stroke-width="5"`) + circ(-r * .45, -r * 1.25, r * .42, '#fff', `stroke="#cfc6b2" stroke-width="5"`) + circ(r * .45, -r * 1.25, r * .42, '#fff', `stroke="#cfc6b2" stroke-width="5"`) + circ(0, -r * 1.45, r * .5, '#fff', `stroke="#cfc6b2" stroke-width="5"`) + rect(-r * .76, -r * .9, r * 1.52, r * .2, '#fff');
    default: return _hatPB(o, r);
  }
};

// ---------- hair: cavalier locks, ringlets ----------
const _hairBPB = hairBack, _hairFPB = hairFront;
hairBack = (o, r) => {
  const c = o.hairColor || '#6b4022';
  if (o.hair === 'cavalier') return path(`M${-r * 1.04},${-r * .1} Q${-r * 1.2},${r * .9} ${-r * 1.15},${r * 1.45} Q${-r * .95},${r * 1.65} ${-r * .8},${r * 1.4} L${r * .8},${r * 1.4} Q${r * .95},${r * 1.65} ${r * 1.15},${r * 1.45} Q${r * 1.2},${r * .9} ${r * 1.04},${-r * .1}Z`, c, `stroke="${shade(c, -.3)}" stroke-width="4"`);
  if (o.hair === 'ringlets') return circ(0, -r * .7, r * .55, c) + path(`M${-r * 1.0},0 Q${-r * 1.25},${r * .9} ${-r * .95},${r * 1.3} L${r * .95},${r * 1.3} Q${r * 1.25},${r * .9} ${r * 1.0},0Z`, c);
  return _hairBPB(o, r);
};
hairFront = (o, r) => {
  const c = o.hairColor || '#6b4022';
  if (o.hair === 'cavalier') {
    let s = path(`M${-r * 1.03},${r * .2} A${r * 1.03},${r * 1.03} 0 0 1 ${r * 1.03},${r * .2} Q${r * .9},${-r * .4} ${r * .35},${-r * .55} Q${r * .1},${-r * .4} 0,${-r * .58} Q${-r * .3},${-r * .4} ${-r * .55},${-r * .5} Q${-r * .95},${-r * .35} ${-r * 1.03},${r * .2}Z`, c);
    for (const sx of [-1, 1]) s += ell(sx * r * 1.0, r * .35, r * .2, r * .38, c, `stroke="${shade(c, -.3)}" stroke-width="4"`) + ell(sx * r * 1.02, r * .85, r * .18, r * .3, c, `stroke="${shade(c, -.3)}" stroke-width="4"`);
    return s;
  }
  if (o.hair === 'ringlets') {
    let s = path(`M${-r * 1.02},${r * .05} A${r * 1.02},${r * 1.02} 0 0 1 ${r * 1.02},${r * .05} Q${r * .6},${-r * .5} 0,${-r * .55} Q${-r * .6},${-r * .5} ${-r * 1.02},${r * .05}Z`, c);
    for (let i = -3; i <= 3; i++) s += circ(i * r * .17, -r * .56 + Math.abs(i) * r * .03, r * .1, c);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) s += circ(sx * r * (1.0 + (k % 2) * .06), r * (.15 + k * .32), r * .17, c, `stroke="${shade(c, -.3)}" stroke-width="3"`);
    if (o.pearlsHair !== false) s += circ(r * .55, -r * .7, r * .07, '#fff', 'stroke="#cfc6b2" stroke-width="2"') + circ(r * .7, -r * .55, r * .07, '#fff', 'stroke="#cfc6b2" stroke-width="2"');
    return s;
  }
  return _hairFPB(o, r);
};

// ---------- beard: Van Dyck moustache + pointed beard ----------
const _beardPB = beard;
beard = (o, r) => {
  if (o.beard === 'vandyke') {
    const c = o.beardCol || o.hairColor || '#3b2a1e';
    return path(`M0,${r * .3} Q${-r * .25},${r * .2} ${-r * .48},${r * .3} Q${-r * .62},${r * .3} ${-r * .66},${r * .12} Q${-r * .62},${r * .44} ${-r * .38},${r * .42} Q${-r * .18},${r * .42} 0,${r * .37} Q${r * .18},${r * .42} ${r * .38},${r * .42} Q${r * .62},${r * .44} ${r * .66},${r * .12} Q${r * .62},${r * .3} ${r * .48},${r * .3} Q${r * .25},${r * .2} 0,${r * .3}Z`, c)
      + path(`M${-r * .14},${r * .74} Q0,${r * .7} ${r * .14},${r * .74} L0,${r * 1.12}Z`, c);
  }
  if (o.beard === 'full' && o.beardCol) return _beardPB({ ...o, hairColor: o.beardCol }, r);
  return _beardPB(o, r);
};

// ---------- head extras: tears of laughter ----------
const _headPB = head;
head = (o) => {
  let s = _headPB(o);
  if (o.tears) { const t = o.t || 0; for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) { const q = ((t * 1.5 + i * .5) % 1); s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${sx * 62},${10 + q * 80}) scale(1.4)" opacity="${1 - q}"`); } }
  return s;
};

// ---------- outfits ----------
OUTFITS.plate = { robe: PB_SILVER, belt: '#c9302c' };
OUTFITS.doublet = { robe: '#3f6fb5', belt: '#2a2530' };
OUTFITS.gown = { robe: '#4a78c2', belt: '#f2e6c8' };
OUTFITS.livery = { robe: '#b8302b', belt: '#2a1a10' };
OUTFITS.apron = { robe: '#7a5c3e', belt: '#3e2c1c' };
function laceCollar(top, w = 70) {
  let s = path(`M${-w},${top + 4} Q0,${top - 10} ${w},${top + 4} Q${w * .9},${top + 64} 0,${top + 78} Q${-w * .9},${top + 64} ${-w},${top + 4}Z`, PB_LACE, `stroke="${PB_LACE_D}" stroke-width="4"`);
  for (let i = 0; i < 7; i++) { const a = Math.PI * (.12 + i * .127); s += circ(-Math.cos(a) * w * .92, top + 6 + Math.sin(a) * 66, 9, PB_LACE, `stroke="${PB_LACE_D}" stroke-width="3"`); }
  return s + stroke(`M${-w * .5},${top + 30} Q0,${top + 50} ${w * .5},${top + 30}`, PB_LACE_D, 3, 'opacity=".7"');
}
const _bodyPB = body;
body = o => {
  const out = o.outfit, top = -300, bot = -14;
  if (!['plate', 'doublet', 'gown', 'livery', 'apron'].includes(out)) return _bodyPB(o);
  const def = OUTFITS[out];
  const robe = o.robe || def.robe;
  const sw = 72 * (1 - (o.thin || 0) * .22), hw = 98 * (1 - (o.thin || 0) * .22);
  let pre = '';
  if (out === 'gown') pre += path(`M${-sw},${top + 150} L${-hw * 1.45},${bot + 4} Q0,${bot + 26} ${hw * 1.45},${bot + 4} L${sw},${top + 150}Z`, shade(robe, -.08), `stroke="${shade(robe, -.3)}" stroke-width="5"`);
  let s = pre + _bodyPB({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt, sleeve: o.sleeve || robe });
  if (out === 'plate') {
    s += path(`M${-sw + 14},${top + 40} Q0,${top + 10} ${sw - 14},${top + 40} L${sw - 18},${top + 128} Q0,${top + 150} ${-sw + 18},${top + 128}Z`, '#e4eaf1', `stroke="${PB_SILVER_D}" stroke-width="5"`);
    s += stroke(`M0,${top + 30} L0,${top + 140}`, PB_SILVER_D, 4) + path(`M${-sw + 26},${top + 50} Q${-sw + 30},${top + 90} ${-sw + 34},${top + 118}`, 'none', 'stroke="#fff" stroke-width="9" opacity=".6" stroke-linecap="round"');
    for (let i = 0; i < 3; i++) s += stroke(`M${-sw - 6 - i * 8},${top + 186 + i * 40} Q0,${top + 200 + i * 40} ${sw + 6 + i * 8},${top + 186 + i * 40}`, PB_SILVER_D, 5);
    for (const sx of [-1, 1]) s += ell(sx * (sw - 4), top + 26, 40, 30, PB_SILVER, `stroke="${PB_SILVER_D}" stroke-width="5"`) + stroke(`M${sx * (sw - 34)},${top + 26} Q${sx * (sw - 4)},${top + 6} ${sx * (sw + 26)},${top + 30}`, PB_SILVER_D, 3);
    s += rect(-40, top - 8, 80, 22, '#c9302c', 'rx="8" stroke="#8e1f1b" stroke-width="4"');
  }
  if (out === 'doublet' || out === 'livery') {
    for (let i = 0; i < 5; i++) s += circ(0, top + 90 + i * 34, 7, PB_GOLD, `stroke="${PB_GOLD_D}" stroke-width="2"`);
    if (out === 'livery') for (const sx of [-1, 1]) s += stroke(`M${sx * 30},${top + 80} L${sx * 42},${bot - 6}`, PB_GOLD, 8);
    if (o.sash) s += stroke(`M${-sw + 8},${top + 30} L${sw - 4},${top + 200}`, o.sash, 22) + circ(sw - 10, top + 196, 16, o.sash);
    s += laceCollar(top, out === 'livery' ? 64 : 74);
  }
  if (out === 'gown') {
    s += path(`M-40,${top + 50} L40,${top + 50} L0,${top + 175}Z`, o.stomacher || '#f2e6c8', `stroke="${shade(o.stomacher || '#f2e6c8', -.25)}" stroke-width="4"`);
    for (let i = 0; i < 4; i++) s += circ(0, top + 70 + i * 24, 5, PB_GOLD);
    s += laceCollar(top, 80);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (.2 + i * .075); s += circ(-Math.cos(a) * 46, top + 22 + Math.sin(a) * 34, 7, '#fff', 'stroke="#cfc6b2" stroke-width="2"'); }
  }
  if (out === 'apron') s += path(`M-56,${top + 150} L56,${top + 150} L70,${bot - 4} L-70,${bot - 4}Z`, '#f1ece1', 'stroke="#c9c1b0" stroke-width="4"') + path(`M-30,${top + 190} q14,20 4,40`, 'none', 'stroke="#c0392b" stroke-width="6" opacity=".5"');
  return s;
};

// ---------- held props ----------
function pbKnife(s = 1) { return g(rect(-10, -30, 20, 90, '#5e3517', 'rx="6" stroke="#3a2010" stroke-width="4"') + rect(-26, -40, 52, 14, PB_GOLD, 'rx="5"') + path('M-14,-40 L-14,-300 Q20,-250 16,-40Z', '#e8edf2', `stroke="${PB_SILVER_D}" stroke-width="5"`) + stroke('M-6,-60 L-6,-260', '#fff', 5, 'opacity=".7"'), `scale(${s})`); }
function pbLoaf(s = 1) { return g(ell(0, 0, 120, 62, '#c98a3e', 'stroke="#7a4a1a" stroke-width="6"') + ell(0, -12, 104, 42, '#e0a858') + [-60, -20, 20, 60].map(x => stroke(`M${x - 14},-36 Q${x},-6 ${x + 14},18`, '#a8682a', 7)).join(''), `scale(${s})`); }
function pbPistol(s = 1) { return g(path('M0,0 Q-20,10 -26,60 L10,64 Q14,30 30,14Z', '#7a4a22', 'stroke="#3a2010" stroke-width="5"') + rect(10, -16, 200, 26, '#3b3f48', 'rx="8" stroke="#1d1f24" stroke-width="5"') + rect(18, -24, 50, 14, PB_GOLD, 'rx="4"') + path('M-6,-6 L20,-30 L28,-22Z', '#3b3f48'), `scale(${s})`); }
function pbSquirt(s = 1, t = 0, spray = 0) { // brass water squirt (a big syringe)
  let q = rect(-10, -24, 180, 48, '#e0b04a', `rx="12" stroke="${PB_GOLD_D}" stroke-width="5"`) + rect(170, -8, 70, 16, PB_GOLD_D, 'rx="5"') + rect(-90, -8, 90, 16, '#a8823a', 'rx="5"') + rect(-110, -30, 26, 60, '#a8823a', 'rx="8"') + rect(30, -20, 90, 10, '#fff', 'opacity=".35" rx="5"');
  if (spray) for (let i = 0; i < 7; i++) { const k = ((t * 3 + i / 7) % 1); q += ell(250 + k * 260, Math.sin(i * 2.3) * 20 * k + k * k * 90, 14 * (1 - k * .4), 10, '#8fd3ff', `opacity="${(1 - k) * spray}" stroke="#4aa0d8" stroke-width="3"`); }
  return g(q, `scale(${s})`);
}
function pbRock(s = 1) { return g(path('M-110,-10 Q-100,-90 -20,-96 Q80,-104 110,-30 Q120,40 40,52 Q-60,62 -104,34Z', '#b8a68a', 'stroke="#6b5a44" stroke-width="7"') + ell(-30, -50, 30, 14, '#d8c9ad'), `scale(${s})`); }
const _propsPB = propsSvg;
propsSvg = (o, front) => {
  let s = _propsPB(o, front);
  if (!front) return s;
  const P = o.props || [], t = o.t || 0;
  const [hx, hy] = handPositions(o)[1], [lx, ly] = handPositions(o)[0];
  if (P.includes('knife')) s += g(pbKnife(1), `translate(${hx},${hy}) rotate(${o.knifeRot ?? 20})`);
  if (P.includes('loaf')) s += g(pbLoaf(.8), `translate(${hx},${hy - 20}) rotate(${o.loafRot ?? -10})`);
  if (P.includes('loafL')) s += g(pbLoaf(.8), `translate(${lx},${ly - 20}) rotate(10)`);
  if (P.includes('pistol')) s += g(pbPistol(1), `translate(${hx},${hy}) rotate(${o.pistolRot ?? 0})`);
  if (P.includes('squirt')) s += g(pbSquirt(.9, t, o.spray || 0), `translate(${hx},${hy}) rotate(${o.squirtRot ?? -6})`);
  if (P.includes('rock')) s += g(pbRock(1.2), 'translate(0,-640)');
  if (P.includes('chains')) s += stroke(`M${lx},${ly + 10} Q${(lx + hx) / 2},${Math.max(ly, hy) + 90} ${hx},${hy + 10}`, '#5a5f68', 10, 'stroke-dasharray="16 8"') + circ(lx, ly + 8, 22, 'none', 'stroke="#5a5f68" stroke-width="9"') + circ(hx, hy + 8, 22, 'none', 'stroke="#5a5f68" stroke-width="9"');
  if (P.includes('rosary')) s += stroke(`M${lx},${ly} Q0,${ly + 120} ${hx},${hy}`, '#6b3a1a', 5, 'stroke-dasharray="4 10"') + g(stroke('M0,0 L0,40 M-14,14 L14,14', '#6b3a1a', 6), `translate(0,${ly + 112})`);
  if (P.includes('fan')) s += g(path('M0,0 L-90,-80 Q0,-130 90,-80Z', '#f6efdc', 'stroke="#b8ad94" stroke-width="4"') + [-60, -30, 0, 30, 60].map(x => stroke(`M0,0 L${x},-100`, '#b8ad94', 3)).join(''), `translate(${hx},${hy}) rotate(-20)`);
  return s;
};

// ---------- scene props ----------
PROPS.pieBack = (x, y, s = 1) => g(ell(0, 0, 340, 70, '#c9d2dc', `stroke="${PB_SILVER_D}" stroke-width="7"`) + ell(0, -6, 300, 52, '#e4eaf1') + ell(0, -260, 266, 62, PB_CRUST, `stroke="${PB_CRUST_D}" stroke-width="7"`) + ell(0, -258, 236, 46, '#6a3418') + ell(0, -250, 220, 36, '#4a2412'), `translate(${x},${y}) scale(${s})`);
PROPS.pieFront = (x, y, s = 1) => {
  let p = path('M-266,-260 L-246,-30 Q0,24 246,-30 L266,-260 A266,62 0 0 1 -266,-260Z', PB_CRUST, `stroke="${PB_CRUST_D}" stroke-width="7"`);
  p += path('M-250,-140 Q0,-80 250,-140 L246,-30 Q0,24 -246,-30Z', '#000', 'opacity=".08"');
  for (let i = -2; i <= 2; i++) p += g(path('M0,-40 Q30,0 0,40 Q-30,0 0,-40Z', PB_CRUST_L, `stroke="${PB_CRUST_D}" stroke-width="4"`) + stroke('M0,-30 L0,30', PB_CRUST_D, 3), `translate(${i * 95},${-120 + Math.abs(i) * -6}) scale(${1 - Math.abs(i) * .08},1)`);
  for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); p += circ(-Math.cos(a) * 262, -260 + Math.sin(a) * 60, 20, PB_CRUST_L, `stroke="${PB_CRUST_D}" stroke-width="4"`); }
  return g(p, `translate(${x},${y}) scale(${s})`);
};
PROPS.pieLid = (x, y, s = 1, o = {}) => { // closed lattice lid sitting on the pie; o.hole -> peep hole with eyes
  let p = path('M-270,-262 Q-262,-430 0,-440 Q262,-430 270,-262 A270,62 0 0 1 -270,-262Z', PB_CRUST, `stroke="${PB_CRUST_D}" stroke-width="7"`);
  for (let i = -3; i <= 3; i++) p += stroke(`M${i * 70 - 30},-${430 - Math.abs(i) * 18} Q${i * 70},-330 ${i * 76 + 20},-215`, PB_CRUST_D, 12) + stroke(`M${i * 70 - 30},-${430 - Math.abs(i) * 18} Q${i * 70},-330 ${i * 76 + 20},-215`, PB_CRUST_L, 6);
  for (let j = 0; j < 3; j++) p += stroke(`M-${250 - j * 30},${-300 - j * 50} Q0,${-330 - j * 55} ${250 - j * 30},${-300 - j * 50}`, PB_CRUST_D, 12) + stroke(`M-${250 - j * 30},${-300 - j * 50} Q0,${-330 - j * 55} ${250 - j * 30},${-300 - j * 50}`, PB_CRUST_L, 6);
  for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); p += circ(-Math.cos(a) * 266, -262 + Math.sin(a) * 60, 20, PB_CRUST_L, `stroke="${PB_CRUST_D}" stroke-width="4"`); }
  if (o.hole) {
    const lk = o.look || 0, bl = o.blink ? 1 : 0;
    p += ell(0, -330, 120, 60, '#2a1208', `stroke="${PB_CRUST_D}" stroke-width="8"`);
    for (const sx of [-1, 1]) p += bl ? stroke(`M${sx * 48 - 26},-330 L${sx * 48 + 26},-330`, '#fff', 8) : circ(sx * 48, -330, 30, '#fff', 'stroke="#2a1208" stroke-width="4"') + circ(sx * 48 + lk * 10, -326, 13, '#2a1208');
  }
  return g(p, `translate(${x},${y}) scale(${s})`);
};
PROPS.crustBits = (x, y, t, t0, s = 1) => { // shards flying when the lid bursts
  if (t < t0) return ''; let o = ''; const R = rng(41);
  for (let i = 0; i < 14; i++) { const a = -Math.PI * (.1 + R() * .8), v = 500 + R() * 500, q = t - t0; const px = Math.cos(a) * v * q, py = Math.sin(a) * v * q + 900 * q * q; if (q > 1.4) continue; o += g(path('M-30,-16 L28,-22 L36,14 L-24,20Z', PB_CRUST, `stroke="${PB_CRUST_D}" stroke-width="5"`) + stroke('M-20,-4 L24,-8', PB_CRUST_L, 6), `translate(${px},${py}) rotate(${q * 400 * (R() - .5) * 2}) scale(${.7 + R() * .8})`); }
  return g(o, `translate(${x},${y}) scale(${s})`);
};
PROPS.table = (x, y, w = 900, o = {}) => {
  let s = rect(-w / 2, 0, w, 300, '#f6f1e4', 'stroke="#cfc6b2" stroke-width="6"') + rect(-w / 2, 0, w, 26, '#e8e0cc');
  for (let i = 1; i < 6; i++) s += stroke(`M${-w / 2 + i * w / 6},30 Q${-w / 2 + i * w / 6 + 10},160 ${-w / 2 + i * w / 6},300`, '#d8d0bc', 5);
  s += rect(-110, 0, 220, 300, '#b8302b') + rect(-110, 260, 220, 40, PB_GOLD) + stroke('M-110,0 L-110,300 M110,0 L110,300', '#8e1f1b', 6);
  if (o.goblets) for (const gx of [-w / 2 + 90, w / 2 - 90]) s += g(path('M-30,-110 L30,-110 Q28,-60 0,-50 Q-28,-60 -30,-110Z', PB_GOLD, `stroke="${PB_GOLD_D}" stroke-width="5"`) + rect(-5, -52, 10, 40, PB_GOLD_D) + ell(0, -8, 26, 9, PB_GOLD, `stroke="${PB_GOLD_D}" stroke-width="4"`), `translate(${gx},0)`);
  return g(s, `translate(${x},${y})`);
};
PROPS.dog = (x, y, s = 1, t = 0, flip = false) => {
  const wag = Math.sin(t * 14) * 18;
  let d = g(stroke('M0,0 Q20,-40 10,-70', '#e8dcc8', 18), `translate(-120,-100) rotate(${wag})`);
  d += ell(0, -90, 130, 62, '#f4ece0', 'stroke="#6b4a2a" stroke-width="6"') + ell(-30, -100, 50, 40, '#a0603a');
  for (const lx of [-80, -40, 50, 90]) d += rect(lx - 14, -50, 28, 52, '#f4ece0', 'rx="12" stroke="#6b4a2a" stroke-width="5"');
  d += circ(120, -150, 62, '#f4ece0', 'stroke="#6b4a2a" stroke-width="6"') + ell(160, -128, 30, 22, '#f4ece0', 'stroke="#6b4a2a" stroke-width="5"') + circ(186, -132, 11, '#2a1a10');
  d += ell(78, -128, 30, 56, '#a0603a', `stroke="#6b4a2a" stroke-width="5" transform="rotate(${15 + Math.sin(t * 5) * 6} 78 -170)"`);
  d += circ(132, -160, 9, '#2a1a10') + circ(135, -163, 3, '#fff');
  return g(d, `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
};
PROPS.monkey = (x, y, s = 1, t = 0, o = {}) => {
  let m = stroke(`M60,-40 Q170,-40 150,-150 Q140,-200 ${110 + Math.sin(t * 3) * 10},-190`, '#6b4022', 14);
  m += ell(0, -90, 70, 90, '#8a5a2e', 'stroke="#4a2a14" stroke-width="6"') + path('M-62,-150 L62,-150 L70,-40 L-70,-40Z', o.vest || '#c9302c', 'stroke="#7e1a16" stroke-width="5"') + stroke('M0,-150 L0,-40', PB_GOLD, 6);
  m += ell(-40, -10, 34, 20, '#8a5a2e', 'stroke="#4a2a14" stroke-width="5"') + ell(40, -10, 34, 20, '#8a5a2e', 'stroke="#4a2a14" stroke-width="5"');
  const hb = Math.sin(t * 4) * 4;
  m += g(circ(-78, -10, 30, '#8a5a2e', 'stroke="#4a2a14" stroke-width="5"') + circ(78, -10, 30, '#8a5a2e', 'stroke="#4a2a14" stroke-width="5"') + circ(-78, -10, 15, '#e8b98a') + circ(78, -10, 15, '#e8b98a') + circ(0, 0, 80, '#8a5a2e', 'stroke="#4a2a14" stroke-width="6"') + path('M-56,-8 Q-50,-56 0,-40 Q50,-56 56,-8 Q60,54 0,60 Q-60,54 -56,-8Z', '#e8b98a') + (o.wink ? stroke('M-38,-10 L-12,-10', '#2a1a10', 7) : circ(-25, -12, 11, '#2a1a10')) + circ(25, -12, 11, '#2a1a10') + circ(-10, 18, 4, '#6b4022') + circ(10, 18, 4, '#6b4022') + (o.grin ? path('M-26,32 Q0,56 26,32Z', '#5a1f14') : stroke('M-18,36 Q0,46 18,36', '#4a2a14', 5)), `translate(0,${-230 + hb})`);
  if (o.hat) m += g(path('M-50,-40 L0,-110 L50,-40Z', PB_GOLD, `stroke="${PB_GOLD_D}" stroke-width="5"`) + circ(0, -112, 12, '#c9302c'), `translate(0,${-260 + hb})`);
  return g(m, `translate(${x},${y}) scale(${s})`);
};
PROPS.horse = (x, y, s = 1, t = 0, o = {}) => { // side view, facing right; origin = hooves; o.col, o.gallop
  const c = o.col || '#8a4a22', d = shade(c, -.35), gal = o.gallop ? Math.sin(t * 14) : 0;
  let h = '';
  h += stroke(`M-210,-300 Q-290,${-240 + gal * 20} -270,-130`, '#2a1a10', 34);
  const leg = (lx, ph) => g(rect(-18, 0, 36, 220, c, `rx="14" stroke="${d}" stroke-width="5"`) + rect(-22, 196, 44, 28, '#2a1a10', 'rx="6"'), `translate(${lx},-230) rotate(${o.gallop ? Math.sin(t * 14 + ph) * 22 : 0})`);
  h += leg(-150, 0) + leg(130, 1.5);
  h += ell(0, -300, 240, 110, c, `stroke="${d}" stroke-width="7"`);
  h += leg(-110, 3) + leg(170, 4.5);
  h += path('M150,-360 Q230,-470 270,-560 L350,-520 Q300,-420 260,-300Z', c, `stroke="${d}" stroke-width="7"`);
  h += g(ell(0, 0, 90, 52, c, `stroke="${d}" stroke-width="7"`) + ell(62, 12, 34, 30, shade(c, -.15)) + circ(-10, -14, 10, '#2a1a10') + path('M-40,-46 L-30,-92 L-10,-48Z', c, `stroke="${d}" stroke-width="5"`), `translate(320,-560) rotate(28)`);
  h += path('M262,-560 Q200,-480 160,-370 L200,-360 Q240,-470 290,-540Z', '#2a1a10');
  h += path('M-90,-400 Q0,-430 90,-400 L80,-330 Q0,-350 -80,-330Z', o.saddle || '#c9302c', 'stroke="#7e1a16" stroke-width="5"');
  return g(h, `translate(${x},${y + (o.gallop ? Math.abs(gal) * -14 : 0)}) scale(${o.flip ? -s : s},${s})`);
};
PROPS.boot = (x, y, s = 1) => g(path('M-20,-90 L20,-90 L22,0 L60,6 Q66,30 40,30 L-24,30Z', '#2a1a10'), `translate(${x},${y}) scale(${s})`);
PROPS.smoke = (x, y, s = 1, t = 0, seed = 1) => { const R = rng(seed); let o = ''; for (let i = 0; i < 6; i++) { const q = ((t * .3 + R()) % 1); o += circ((R() - .5) * 200 + q * 60, -q * 260, 60 + q * 60, '#e8e4dc', `opacity="${.75 * (1 - q)}"`); } return g(o, `translate(${x},${y}) scale(${s})`); };
PROPS.bang = (x, y, s = 1, k = 1) => k <= 0 || k >= 1 ? '' : g(path('M0,-120 L30,-40 L120,-60 L50,10 L110,90 L20,50 L-10,130 L-30,50 L-120,80 L-60,0 L-130,-70 L-40,-40Z', '#ffd84a', 'stroke="#e8352b" stroke-width="10"') + circ(0, 0, 40, '#fff6c8'), `translate(${x},${y}) scale(${s * (0.6 + Ease.out(k) * .6)})`, `opacity="${1 - k * k}"`);
PROPS.ship = (x, y, s = 1, t = 0, o = {}) => {
  const bob = Math.sin(t * 1.6) * 10, rk = Math.sin(t * 1.3) * 2.5, sail = o.sail || '#f4efe4', sd = shade(sail, -.3);
  let p = path('M-380,-60 L380,-60 Q360,60 250,90 L-260,90 Q-360,60 -380,-60Z', '#7a4a22', 'stroke="#3a2010" stroke-width="8"') + rect(-370, -70, 740, 24, '#5e3517') + stroke('M-330,0 L330,0', '#5e3517', 6);
  for (let i = -3; i <= 3; i++) p += circ(i * 85, 30, 14, '#2a1a10');
  p += path('M260,-60 L460,-120 L470,-104 L290,-40Z', '#5e3517');
  for (const [mx, h, w] of [[-130, 520, 170], [120, 600, 190]]) {
    p += rect(mx - 10, -60 - h, 20, h, '#5e3517');
    p += path(`M${mx - w},${-h + 40} Q${mx},${-h + 70} ${mx + w},${-h + 40} Q${mx + w + 30},${-h / 2} ${mx + w},${-200} Q${mx},${-170} ${mx - w},${-200} Q${mx - w + 30},${-h / 2} ${mx - w},${-h + 40}Z`, sail, `stroke="${sd}" stroke-width="6"`);
  }
  p += path(`M120,-660 L${250 + Math.sin(t * 6) * 8},-630 L120,-600Z`, o.flag || '#c9302c');
  if (o.skull) p += g(circ(0, 0, 50, '#f4efe4') + rect(-30, 30, 60, 30, '#f4efe4', 'rx="8"') + circ(-18, -4, 14, '#1d1b22') + circ(18, -4, 14, '#1d1b22') + stroke('M-80,80 L80,140 M80,80 L-80,140', '#f4efe4', 18), `translate(120,-440) scale(.9)`);
  return g(p, `translate(${x},${y + bob}) rotate(${rk}) scale(${o.flip ? -s : s},${s})`);
};
PROPS.waves = (y, t, col = '#2f6fa8', col2 = '#4a8cc2') => { let s = rect(-200, y, W + 400, H - y + 300, col); for (let r = 0; r < 4; r++) { let d = `M-200,${y + r * 90}`; for (let i = 0; i <= 14; i++) d += ` q45,${-30 + Math.sin(t * 2 + i + r) * 8} 90,0`; s += stroke(d, r % 2 ? col2 : '#cfe6f6', 8, `opacity="${.8 - r * .15}" transform="translate(${(t * 40 * (r % 2 ? 1 : -1)) % 90},0)"`); } return s; };
PROPS.ruler = (x, y, u = 12, maxIn = 50, mark = 0) => { // wall height chart, u = px per inch; marks at 18 and 45 inches
  let r = rect(-40, -maxIn * u - 20, 80, maxIn * u + 40, '#f6efdc', 'stroke="#8a6a3a" stroke-width="6"');
  for (let i = 0; i <= maxIn; i += 3) r += stroke(`M-40,${-i * u} L${i % 9 === 0 ? 14 : -12},${-i * u}`, '#8a6a3a', i % 9 === 0 ? 5 : 3);
  if (mark >= 1) r += stroke(`M-80,${-18 * u} L90,${-18 * u}`, '#e8253a', 10) + TXT(-130, -18 * u + 26, 80, '#e8253a', '18', 'stroke="#fff" stroke-width="8" paint-order="stroke"');
  if (mark >= 2 && maxIn >= 45) r += stroke(`M-80,${-45 * u} L90,${-45 * u}`, '#2e8b57', 10) + TXT(-130, -45 * u + 26, 80, '#2e8b57', '45', 'stroke="#fff" stroke-width="8" paint-order="stroke"');
  return g(r, `translate(${x},${y})`);
};
PROPS.bars = (x0, x1, y0, y1, n = 7) => { let s = rect(x0 - 20, y0 - 30, x1 - x0 + 40, 40, '#3a3f4a', 'rx="6"') + rect(x0 - 20, y1 - 10, x1 - x0 + 40, 40, '#3a3f4a', 'rx="6"'); for (let i = 0; i < n; i++) { const x = x0 + i * (x1 - x0) / (n - 1); s += rect(x - 14, y0, 28, y1 - y0, '#4a505c', 'stroke="#23262d" stroke-width="5"') + rect(x - 6, y0, 6, y1 - y0, '#fff', 'opacity=".15"'); } return s; };
PROPS.mound = (x, y, s = 1) => g(path('M-240,0 Q-200,-120 0,-130 Q200,-120 240,0Z', '#6b4a2a', 'stroke="#3e2a16" stroke-width="7"') + [-150, -60, 40, 130].map(gx => path(`M${gx},${-100 + Math.abs(gx) * .25} l10,-30 l8,28 l10,-24 l6,26`, 'none', 'stroke="#4f8a3a" stroke-width="6"')).join(''), `translate(${x},${y}) scale(${s})`);
PROPS.question = (x, y, s = 1, k = 1) => k <= 0 ? '' : g(TXT(0, 0, 220, '#FFD21F', '?', 'stroke="#2a1a10" stroke-width="16" paint-order="stroke"'), `translate(${x},${y}) scale(${s * Ease.back(clamp(k))})`);
PROPS.painting = (x, y, s = 1, t = 0, o = {}) => { // the Van Dyck portrait: queen, Jeffrey, the monkey. origin = frame bottom centre
  const w = 640, h = 800, id = 'pbpaint' + Math.round(x) + Math.round(y);
  let inner = rect(-w / 2, -h, w, h, '#2f4a3e') + rect(-w / 2, -h, w, h * .45, '#5a7a8a') + path(`M${-w / 2},${-h * .55} Q0,${-h * .62} ${w / 2},${-h * .5} L${w / 2},0 L${-w / 2},0Z`, '#3e5a3a') + path(`M${w * .1},${-h} Q${w * .3},${-h * .6} ${w / 2},${-h * .7} L${w / 2},${-h}Z`, '#8a2a2a', 'opacity=".85"');
  inner += CharSvg({ ...QUEEN, x: -70, y: -20, s: 1.25, t: o.still ? 0 : t, noBob: true, blink: false, expr: 'serene', pose: 'hold', hands: [[-60, -170], [150, -230]] });
  inner += PROPS.monkey(70, -300, .42, o.still ? 0 : t, { vest: '#c9302c', wink: o.wink });
  inner += CharSvg({ ...HERO_COURT, x: 215, y: -20, s: .62, t: o.still ? 0 : t, noBob: true, blink: false, expr: o.heroExpr || 'neutral', pose: 'stand', look: o.look || 0 });
  let f = `<defs><clipPath id="${id}"><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}"/></clipPath></defs>` + g(inner, '', `clip-path="url(#${id})"`);
  f += rect(-w / 2 - 40, -h - 40, w + 80, h + 80, 'none', `stroke="${PB_GOLD}" stroke-width="56"`) + rect(-w / 2 - 66, -h - 66, w + 132, h + 132, 'none', `stroke="${PB_GOLD_D}" stroke-width="8"`) + rect(-w / 2 - 14, -h - 14, w + 28, h + 28, 'none', `stroke="${PB_GOLD_D}" stroke-width="6"`);
  for (const [cx, cy] of [[-w / 2 - 40, -h - 40], [w / 2 + 40, -h - 40], [-w / 2 - 40, 40], [w / 2 + 40, 40]]) f += circ(cx, cy, 30, PB_GOLD, `stroke="${PB_GOLD_D}" stroke-width="6"`);
  return g(f, `translate(${x},${y}) scale(${s})`);
};
PROPS.yearCount = (t, t0, dur, from, to, x, y, s = 1) => { // in-scene YEAR counter (the 'day' overlay only says DAY)
  if (t < t0) return '';
  const k = Ease.out(clamp((t - t0) / dur)), n = Math.round(lerp(from, to, k)), sc = s * Ease.back(clamp((t - t0) / .3));
  return g(TXT(0, -170, 64, '#FFD21F', 'YEAR', 'stroke="#2a1a10" stroke-width="16" paint-order="stroke"') + TXT(0, 20, 200, '#fff', n, 'stroke="#2a1a10" stroke-width="22" paint-order="stroke"'), `translate(${x},${y}) scale(${sc})`);
};

// ---------- backgrounds ----------
function tudor(x, y, s = 1, o = {}) {
  let h = rect(-170, -260, 340, 260, '#f6efdc', 'stroke="#3a2416" stroke-width="7"');
  h += stroke('M-170,-130 L170,-130 M-90,-260 L-90,0 M0,-260 L0,-130 M90,-260 L90,0 M-170,-260 L-90,-130 M170,-260 L90,-130', '#3a2416', 12);
  h += rect(-140, -110, 70, 70, '#9fc6e0', 'stroke="#3a2416" stroke-width="6"') + stroke('M-140,-110 L-70,-40 M-70,-110 L-140,-40', '#3a2416', 3);
  h += path('M20,0 L20,-90 Q55,-120 80,-90 L80,0Z', '#6b4022', 'stroke="#3a2416" stroke-width="6"');
  h += path('M-210,-250 Q-200,-280 -160,-290 L0,-420 L160,-290 Q200,-280 210,-250 Q0,-270 -210,-250Z', o.roof || '#d9b25a', `stroke="${shade(o.roof || '#d9b25a', -.35)}" stroke-width="7"`);
  for (let i = -3; i <= 3; i++) h += stroke(`M${i * 30},-405 L${i * 58},-262`, shade(o.roof || '#d9b25a', -.25), 4, 'opacity=".6"');
  h += rect(90, -440, 44, 110, '#9a4a32', 'stroke="#5e2a1a" stroke-width="5"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function roundTree(x, y, s = 1, col = '#4f9a4a') { return g(rect(-18, -140, 36, 140, '#6b4022') + circ(0, -200, 110, col, `stroke="${shade(col, -.3)}" stroke-width="6"`) + circ(-60, -150, 70, col) + circ(60, -150, 70, col) + circ(-30, -240, 40, shade(col, .2), 'opacity=".6"'), `translate(${x},${y}) scale(${s})`); }
function archWindow(x, y, w, h, skyCol = '#9fc6e0') {
  let s = path(`M${-w / 2},0 L${-w / 2},${-h + w / 2} A${w / 2},${w / 2} 0 0 1 ${w / 2},${-h + w / 2} L${w / 2},0Z`, skyCol, 'stroke="#5e3517" stroke-width="16"');
  for (let i = -4; i <= 4; i++) s += stroke(`M${i * 40 - h / 2},0 L${i * 40 + h / 2},${-h}`, '#3a2416', 3, 'opacity=".45"') + stroke(`M${i * 40 + h / 2},0 L${i * 40 - h / 2},${-h}`, '#3a2416', 3, 'opacity=".45"');
  return g(`<defs><clipPath id="aw${x}${y}"><path d="M${-w / 2},0 L${-w / 2},${-h + w / 2} A${w / 2},${w / 2} 0 0 1 ${w / 2},${-h + w / 2} L${w / 2},0Z"/></clipPath></defs>` + g(s, '', `clip-path="url(#aw${x}${y})"`) + path(`M${-w / 2},0 L${-w / 2},${-h + w / 2} A${w / 2},${w / 2} 0 0 1 ${w / 2},${-h + w / 2} L${w / 2},0Z`, 'none', 'stroke="#5e3517" stroke-width="16"') + rect(-w / 2 - 20, -8, w + 40, 26, '#5e3517'), `translate(${x},${y})`);
}
function crownBanner(x, y, s = 1) { return g(path('M-120,0 L120,0 L120,380 L0,320 L-120,380Z', '#b8302b', 'stroke="#7e1a16" stroke-width="8"') + rect(-130, -16, 260, 24, PB_GOLD, 'rx="8"') + path('M-70,210 L-80,110 L-38,150 L0,90 L38,150 L80,110 L70,210Z', PB_GOLD, `stroke="${PB_GOLD_D}" stroke-width="6"`) + circ(0, 175, 12, '#3f6fb5'), `translate(${x},${y}) scale(${s})`); }
function sconce(x, y, t) { return g(stroke('M0,0 L0,60 M-50,30 Q0,70 50,30', PB_GOLD_D, 8) + [-50, 0, 50].map(cx => rect(cx - 9, -10 + (cx ? 40 : 0) - 40, 18, 50, '#f6efdc') + ell(cx, -60 + (cx ? 40 : 0) - 4, 10 * (1 + .1 * Math.sin(t * 17 + cx)), 18, '#ffb347') + circ(cx, -64 + (cx ? 40 : 0), 60, '#ffcc66', 'opacity=".12"')).join(''), `translate(${x},${y})`); }
function checkerFloor(y, c1 = '#efe6d2', c2 = '#2f2a33') {
  let s = rect(-200, y, W + 400, H - y + 300, c1);
  const vx = 540, vy = y - 700; let ys = [y]; let step = 40; while (ys[ys.length - 1] < H + 100) { ys.push(ys[ys.length - 1] + step); step *= 1.35; }
  for (let r = 0; r < ys.length - 1; r++) for (let c = -10; c < 10; c++) { if ((r + c) % 2 === 0) continue; const xa = (yy, cc) => vx + (cc * 160) * (yy - vy) / (y + 700 - vy) * 1; const y0 = ys[r], y1 = ys[r + 1]; s += path(`M${xa(y0, c)},${y0} L${xa(y0, c + 1)},${y0} L${xa(y1, c + 1)},${y1} L${xa(y1, c)},${y1}Z`, c2, 'opacity=".85"'); }
  return s + rect(-200, y - 6, W + 400, 14, '#5e3517');
}
BG.eng_village = (t, o = {}) => {
  const px = o.px || 0;
  let s = sky([[0, '#7fb8e0'], [.6, '#cfe6ef'], [1, '#eef3e0']]);
  s += sun(860 + px * .1, 300, 150, '#ffe27a', { rays: true, t, rayCol: '#fff6c8', rayOp: .12 });
  s += cloud(260 + px * .15, 360, 1, '#ffffff') + cloud(760 + px * .15, 560, .8, '#ffffff');
  s += path('M-200,1050 Q200,880 600,1000 Q900,1080 1280,940 L1280,1300 L-200,1300Z', '#7fb35a');
  s += path('M-200,1120 Q300,1020 700,1100 Q1000,1150 1280,1060 L1280,1400 L-200,1400Z', '#93c66a');
  s += roundTree(60 + px * .5, 1130, .8) + roundTree(1010 + px * .5, 1110, .9, '#5aa64e');
  s += tudor(250 + px * .6, 1180, .95) + tudor(820 + px * .6, 1170, .8, { roof: '#c9a04a' });
  s += ground(1180, '#9ccf6e', '#b0dc84');
  s += path('M440,1180 L640,1180 L980,1920 L100,1920Z', '#e3cf9a');
  for (let i = 0; i < 6; i++) s += rect(-160 + i * 90, 1220, 16, 110, '#8a5a2b') + (i < 5 ? rect(-160 + i * 90, 1240, 106, 14, '#a8743a') + rect(-160 + i * 90, 1290, 106, 14, '#a8743a') : '');
  return s;
};
BG.palace = (t, o = {}) => {
  const wall = o.wall || '#7b2340';
  let s = rect(-200, -200, W + 400, H + 400, wall);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) s += path(`M${i * 110 - 60},${j * 100 + 50} l20,-30 l20,30 l-20,30Z`, shade(wall, .12), 'opacity=".5"');
  s += rect(-200, 0, W + 400, 110, shade(wall, -.3)) + rect(-200, 100, W + 400, 18, PB_GOLD);
  if (o.windows !== false) s += archWindow(150, 1060, 220, 620, o.night ? '#2c3e6e' : '#9fc6e0') + archWindow(930, 1060, 220, 620, o.night ? '#2c3e6e' : '#9fc6e0');
  if (o.banner !== false) s += crownBanner(540, 260, 1.0);
  for (const cx of [330, 750]) s += rect(cx - 26, 120, 52, 1180, '#e8d6a8', 'stroke="#a8823a" stroke-width="6"') + rect(cx - 40, 120, 80, 40, PB_GOLD, 'stroke="#b88a12" stroke-width="4"') + rect(cx - 40, 1260, 80, 40, PB_GOLD, 'stroke="#b88a12" stroke-width="4"');
  s += sconce(330, 640, t) + sconce(750, 640, t);
  s += rect(-200, 1080, W + 400, 220, '#efe2c2', 'stroke="#a8823a" stroke-width="6"');
  for (let i = 0; i < 8; i++) s += rect(-160 + i * 170, 1110, 140, 160, 'none', 'stroke="#c9a96a" stroke-width="6"');
  s += checkerFloor(1300);
  return s;
};
BG.kitchen = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#8a7a68');
  for (let j = 0; j < 14; j++) for (let i = 0; i < 9; i++) s += rect(i * 160 - 100 + (j % 2) * 80, j * 95, 150, 85, j % 3 ? '#9a8a76' : '#a8987f', 'rx="10" stroke="#6b5e4e" stroke-width="5"');
  s += path('M240,1300 L240,700 Q540,520 840,700 L840,1300Z', '#2a1a14', 'stroke="#5e4a3a" stroke-width="22"');
  s += PROPS_fire(540, 1250, 1.4, t);
  s += stroke('M80,300 L1000,300', '#5e3517', 16);
  for (const [px, r] of [[170, 70], [330, 55], [760, 60], [920, 75]]) s += stroke(`M${px},300 L${px},${360}`, '#3a2416', 5) + path(`M${px - r},360 L${px + r},360 Q${px + r},${360 + r * 1.3} ${px},${360 + r * 1.3} Q${px - r},${360 + r * 1.3} ${px - r},360Z`, '#c8743a', 'stroke="#6b3412" stroke-width="6"') + rect(px - r * .6, 368, r * .3, r * .9, '#fff', 'opacity=".2" rx="6"');
  s += ground(1300, '#6b5e4e') + stroke('M-200,1300 L1280,1300', '#4a4034', 10);
  for (let i = 0; i < 5; i++) s += stroke(`M-200,${1380 + i * 120} L1280,${1380 + i * 120}`, '#5a4e40', 5);
  return s;
};
function PROPS_fire(x, y, s, t) { let f = ''; for (let i = 0; i < 5; i++) { const fl = 1 + .15 * Math.sin(t * 13 + i * 2); f += path(`M${-120 + i * 60},0 Q${-150 + i * 60},${-120 * fl} ${-110 + i * 60},${-220 * fl} Q${-80 + i * 60},${-110 * fl} ${-60 + i * 60},0Z`, i % 2 ? '#ffb347' : '#e8552b'); } return g(rect(-160, -30, 320, 40, '#5e3517', 'rx="10"') + f + circ(0, -100, 220, '#ffb347', 'opacity=".12"'), `translate(${x},${y}) scale(${s})`); }
BG.field = (t, o = {}) => {
  const px = o.px || 0, war = o.war;
  let s = sky(war ? [[0, '#6e7a8a'], [.6, '#c9a88a'], [1, '#e8cfa8']] : [[0, '#7fb8e0'], [1, '#e6f1e8']]);
  s += sun(war ? 300 : 820, war ? 520 : 320, war ? 180 : 140, war ? '#e8743a' : '#ffe27a');
  if (!war) s += cloud(300, 420, 1, '#fff') + cloud(820, 640, .7, '#fff');
  s += path('M-200,1000 Q300,860 700,980 Q1000,1050 1280,920 L1280,1300 L-200,1300Z', war ? '#6a8a4a' : '#7fb35a');
  if (war) {
    for (const [tx, c] of [[120, '#f4efe4'], [880, '#f4efe4'], [700, '#e8d6a8']]) s += path(`M${tx - 80},1010 L${tx},900 L${tx + 80},1010Z`, c, 'stroke="#8a7a5a" stroke-width="5"');
    for (const [fx, c] of [[300, '#c9302c'], [980, '#f2c230']]) s += rect(fx, 760, 8, 260, '#5e3517') + path(`M${fx + 8},770 Q${fx + 70},${760 + Math.sin(t * 4 + fx) * 10} ${fx + 140},780 L${fx + 140},860 Q${fx + 70},${850 + Math.sin(t * 4 + fx) * 10} ${fx + 8},860Z`, c, `stroke="${shade(c, -.3)}" stroke-width="4"`);
    s += PROPS.smoke(200, 1000, 1, t, 3) + PROPS.smoke(840, 990, .8, t, 7);
  } else s += roundTree(120 + px * .5, 1040, .7) + roundTree(960 + px * .5, 1020, .6, '#5aa64e');
  s += ground(1040, war ? '#7a9a52' : '#93c66a', war ? '#8aaa5e' : '#a8d47e');
  return s;
};
BG.fr_garden = (t, o = {}) => {
  let s = sky([[0, '#e78a7a'], [.5, '#f6c08a'], [1, '#fbe6c2']]);
  s += sun(540, 900, 260, '#fff0b0');
  s += rect(140, 640, 800, 380, '#e8dcc4', 'stroke="#8a7a5a" stroke-width="6"') + path('M120,650 L220,500 L860,500 L960,650Z', '#5a6a8a', 'stroke="#3a4560" stroke-width="6"') + rect(470, 420, 140, 230, '#e8dcc4', 'stroke="#8a7a5a" stroke-width="6"') + path('M450,430 L540,330 L630,430Z', '#5a6a8a', 'stroke="#3a4560" stroke-width="6"');
  for (let i = 0; i < 7; i++) s += path(`M${190 + i * 110},1000 L${190 + i * 110},800 Q${220 + i * 110},760 ${250 + i * 110},800 L${250 + i * 110},1000Z`, '#8fb0d0', 'stroke="#8a7a5a" stroke-width="5"');
  s += rect(-200, 960, W + 400, 80, '#3e7a46');
  for (const cx of [60, 300, 780, 1020]) s += path(`M${cx - 50},1010 L${cx},780 L${cx + 50},1010Z`, '#2f6a3e', 'stroke="#1f4a2a" stroke-width="5"') + rect(cx - 40, 1000, 80, 50, '#b8a68a');
  s += ground(1040, '#e3d6b4', '#d6c8a2');
  return s;
};
BG.sea = (t, o = {}) => {
  let s = sky(o.storm ? [[0, '#3a4a6a'], [1, '#8a9ab0']] : [[0, '#f6a86a'], [.55, '#f8d39a'], [1, '#fbe8c8']]);
  if (!o.storm) s += sun(800, 820, 200, '#f6603a');
  else for (let i = 0; i < 3; i++) s += cloud(200 + i * 340, 300 + i * 90, 1.4, '#5a6a88');
  if (o.ship) s += PROPS.ship(o.ship.x ?? 540, o.ship.y ?? 1080, o.ship.s ?? 1, t, o.ship);
  s += PROPS.waves(1050, t, o.storm ? '#2a4a6a' : '#2f6fa8', o.storm ? '#3e6a8a' : '#4a8cc2');
  return s;
};
BG.barbary = (t, o = {}) => {
  let s = sky([[0, '#f2a64a'], [.5, '#f8cf7a'], [1, '#fbe6b0']]);
  s += sun(780, 520, 230, '#fff2b8') + circ(780, 520, 320, '#fff2b8', 'opacity=".25"');
  const town = [[100, 820, 180, 200], [260, 760, 150, 260], [420, 800, 200, 220], [640, 740, 160, 280], [800, 790, 200, 230], [980, 770, 160, 250]];
  for (const [x, y, w, h] of town) s += rect(x - w / 2, y, w, h, '#f6efe0', 'stroke="#c9b48a" stroke-width="5"') + rect(x - 18, y + 50, 36, 50, '#c9a06a', 'rx="16"');
  s += path('M380,800 Q420,690 460,800Z', '#f6efe0', 'stroke="#c9b48a" stroke-width="5"') + path('M760,790 Q800,670 840,790Z', '#f6efe0', 'stroke="#c9b48a" stroke-width="5"');
  s += rect(-200, 980, W + 400, 120, '#d9a45a', 'stroke="#a8743a" stroke-width="6"');
  for (let i = 0; i < 14; i++) s += rect(-200 + i * 100, 950, 60, 40, '#d9a45a', 'stroke="#a8743a" stroke-width="5"');
  for (const px of [140, 950]) s += g(stroke('M0,0 Q20,-200 -10,-380', '#8a5a2b', 26) + [0, 60, 120, 180, 240].map(a => path('M0,0 Q80,-30 160,30 Q80,0 0,10Z', '#4f8a3a', `transform="rotate(${a - 120})"`)).join(''), `translate(${px},1100)`) ;
  s += ground(1100, '#e8c27a', '#f0d08e');
  const R = rng(5); for (let i = 0; i < 10; i++) s += ell(R() * W, 1200 + R() * 650, 30 + R() * 30, 16 + R() * 10, '#c9a060', 'stroke="#a8743a" stroke-width="4"');
  return s;
};
BG.jail = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#3c4250');
  for (let j = 0; j < 14; j++) for (let i = 0; i < 9; i++) s += rect(i * 160 - 100 + (j % 2) * 80, j * 95, 150, 85, (i + j) % 3 ? '#4a5060' : '#525a6a', 'rx="8" stroke="#2c3038" stroke-width="5"');
  s += rect(620, 300, 260, 260, '#1c2a4a', 'stroke="#23262d" stroke-width="14"') + moon(760, 400, 50);
  for (let i = 0; i < 4; i++) s += rect(640 + i * 70, 300, 16, 260, '#23262d');
  s += path('M620,560 L880,560 L1100,1500 L380,1500Z', '#cfe0ff', 'opacity=".08"');
  s += ground(1320, '#4a4438') + stroke('M-200,1320 L1280,1320', '#2c2a24', 10);
  for (let i = 0; i < 26; i++) s += stroke(`M${(i * 97) % 1080},${1400 + (i * 53) % 400} l${(i % 5 - 2) * 14},-36`, '#c9a85a', 5);
  return s;
};
BG.churchyard = (t, o = {}) => {
  let s = sky([[0, '#141a33'], [1, '#34406a']]);
  s += moon(820, 300, 100);
  const R = rng(3); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 800, 2 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`);
  s += path('M60,1060 L60,700 L160,620 L260,700 L260,1060Z', '#222842') + path('M130,620 L160,360 L190,620Z', '#222842') + rect(140, 760, 40, 70, '#e8c86a', 'rx="20" opacity=".7"');
  s += ground(1060, '#2f4a3a', '#3a5a46');
  for (const [gx, gy, sc] of [[420, 1120, .7], [700, 1100, .6], [940, 1140, .75], [560, 1180, .5]]) s += g(path('M-50,0 L-50,-110 Q0,-160 50,-110 L50,0Z', '#8a90a0', 'stroke="#4a5060" stroke-width="6"') + stroke('M0,-120 L0,-40 M-26,-90 L26,-90', '#4a5060', 8), `translate(${gx},${gy}) scale(${sc})`);
  return s;
};
BG.gallery = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#6e2c34');
  s += rect(-200, 0, W + 400, 60, '#4a1c22') + rect(-200, 1240, W + 400, 30, PB_GOLD_D);
  for (const lx of [300, 780]) s += path(`M${lx},80 L${lx - 260},1200 L${lx + 260},1200Z`, '#fff6d0', 'opacity=".07"') + rect(lx - 30, 60, 60, 36, '#2a2a30', 'rx="8"');
  s += ground(1270, '#8a5a32') + stroke('M-200,1270 L1280,1270', '#5e3517', 10);
  for (let i = 0; i < 8; i++) s += stroke(`M${-100 + i * 180},1270 L${-400 + i * 260},1920`, '#6b4422', 5, 'opacity=".6"');
  return s;
};
BG.pie_in = (t, o = {}) => { // inside the pie: crust dome, light leaking through the lattice
  let s = rect(-200, -200, W + 400, H + 400, '#3a1c0c');
  s += path('M-200,700 Q540,-150 1280,700 L1280,-200 L-200,-200Z', '#5a2e14');
  const holes = [[260, 420], [540, 300], [820, 420], [400, 620], [680, 620]];
  for (const [hx, hy] of holes) s += path(`M${hx - 40},${hy} L${hx + 40},${hy} L${hx + 200},1900 L${hx - 200},1900Z`, '#ffe2a0', `opacity="${.08 + .03 * Math.sin(t * 2 + hx)}"`);
  for (const [hx, hy] of holes) s += path(`M${hx - 60},${hy} L${hx},${hy - 50} L${hx + 60},${hy} L${hx},${hy + 50}Z`, '#ffe9b0', 'stroke="#8a4a1a" stroke-width="10"');
  s += stroke('M-200,700 Q540,-150 1280,700', PB_CRUST_D, 30);
  s += path('M-200,1500 Q540,1380 1280,1500 L1280,2200 L-200,2200Z', '#8a3a1a') + path('M-200,1500 Q540,1380 1280,1500', 'none', `stroke="${PB_CRUST_D}" stroke-width="14"`);
  for (let i = 0; i < 9; i++) s += circ(80 + i * 120, 1560 + (i % 3) * 40, 26, '#b8402a', 'opacity=".7"');
  s += particles(t, 'dust', 30, 4);
  return s;
};

// ---------- YEAR overlay (HTML, like the DAY counter) ----------
OVERLAY.years = (o, t) => OVERLAY.day(o, t).replace('>DAY<', `>${o.word || 'YEAR'}<`);

// ---------- cast ----------
const HAIR_J = '#b8742a';
const HERO_ARMOR = { outfit: 'plate', hair: 'cavalier', hairColor: HAIR_J, hat: 'helm' };
const HERO_KID = { hat: null, outfit: 'tunic', robe: '#6f8a4a', belt: '#3e2c1c', hair: 'cavalier', hairColor: HAIR_J };
const HERO_COURT = { hat: null, outfit: 'doublet', robe: '#3f6fb5', hair: 'cavalier', hairColor: HAIR_J };
const HERO_CAPT = { outfit: 'doublet', robe: '#2f4a7a', sash: '#c9302c', hair: 'cavalier', hairColor: HAIR_J, hat: 'cavalier', hatCol: '#2b2a35', plumeCol: '#c9302c', beard: 'vandyke' };
const HERO_SLAVE = { hat: null, outfit: 'rags', robe: '#a89070', hair: 'cavalier', hairColor: HAIR_J, beard: 'full', beardCol: '#8a5a22' };
const HERO_OLD = { hat: null, outfit: 'doublet', robe: '#5a4a3a', hair: 'cavalier', hairColor: '#d8d4cc', beard: 'vandyke', sash: null };
const QUEEN = { outfit: 'gown', robe: '#4a78c2', hair: 'ringlets', hairColor: '#3a2418', hat: 'crown' };
const KING = { outfit: 'doublet', robe: '#2a2a3a', sash: '#4a78c2', hair: 'cavalier', hairColor: '#4a2a18', beard: 'vandyke', hat: 'crown' };
const DUCHESS = { outfit: 'gown', robe: '#c0397a', stomacher: '#f6d6e4', hair: 'ringlets', hairColor: '#8a4a22' };
const DAD = { outfit: 'apron', robe: '#7a5c3e', hair: 'short', hairColor: '#4a3020', beard: 'full' };
const GIANT = { outfit: 'livery', robe: '#b8302b', hair: 'short', hairColor: '#2a1a10', beard: 'vandyke' };
const CROFTS = { outfit: 'doublet', robe: '#7a3a8a', sash: PB_GOLD, hair: 'cavalier', hairColor: '#e0c070', hat: 'cavalier', hatCol: '#3a2a50', plumeCol: '#f6efdc', beard: 'vandyke', beardCol: '#c9a050' };
const COOK = { outfit: 'apron', robe: '#efe6d2', hair: 'short', hat: 'chef' };
const PIRATE = { outfit: 'tunic', robe: '#c9302c', belt: PB_GOLD, hair: 'short', hat: 'turban', beard: 'full', skin: '#b98a5e' };
const LORD_A = { outfit: 'doublet', robe: '#2e8b57', hair: 'cavalier', hairColor: '#2a1a10', beard: 'vandyke' };
const LORD_B = { outfit: 'doublet', robe: '#d9822b', hair: 'cavalier', hairColor: '#c9a050', hat: 'cavalier', hatCol: '#5a2a2a' };
const LADY_A = { outfit: 'gown', robe: '#e0b030', hair: 'ringlets', hairColor: '#6b3a1a' };
const SALUTE = { hands: [[-90, -125], [92, -455]] };

window.STORY = {
  title: 'The Pie Boy',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO_ARMOR, queen: QUEEN, king: KING, duchess: DUCHESS, dad: DAD, giant: GIANT, crofts: CROFTS, cook: COOK,
    pirate: PIRATE, pirate2: { ...PIRATE, robe: '#2e6a8a', hatCol: '#e8d8b0', skin: '#a87a50', beard: 'vandyke', hairColor: '#1f1a1c' },
    lordA: LORD_A, lordB: LORD_B, ladyA: LADY_A,
  },
  captions: { skip: ['The Pie Boy'], red: ['you have to live one', 'so cooked', 'inside a pie', 'a knife', 'Like a puppy', 'into a pie', 'keeping him', 'Like a sandwich', 'a captain', 'fight me', 'water squirter', 'pistol', "he's dead", 'pirates', 'twenty-five years', 'start growing', 'twice as tall', 'wrong way', 'marks your grave', 'her monkey', 'Jeffrey Hudson'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Pie Boy-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE PIE BOY', halo: true, bg: '#6e1a1a', char: { ...HERO_ARMOR, expr: 'shocked', ...SALUTE } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', pose: 'armsUp' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick', pose: 'hold', props: ['bowl'] } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
      { label: 'THE POOP SPY', char: { outfit: 'tunic', hair: 'shaggy', robe: '#6a8a3e', expr: 'grimace' } },
      { label: 'THE BROKE EMPEROR', char: { outfit: 'suit', hair: 'short', beard: 'full', hat: 'crown', expr: 'smug' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Pie Boy-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1600,
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => PROPS.pieBack(540, 1560, 1.6),
      actors: [{ id: 'hero', x: 540, y: 1330, s: 1.45, expr: 'shocked', ...SALUTE,
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      front: (t) => PROPS.pieFront(540, 1560, 1.6),
      overlays: [{ type: 'title', lines: ['THE PIE', 'BOY'], y: 1250, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're seven years old", bg: 'pie_in', music: 'mischief',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: 1.35, expr: 'worried', look: -1, keys: [{ at: 'old', look: 1, dur: .3 }] }],
      overlays: [{ type: 'label', at: 'seven', text: 'AGE 7', size: 150, y: 180 }],
    },
    { at: "You're wearing tiny armor", bg: 'pie_in',
      cam: { s0: 1.35, s1: 1.45, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1560, s: 1.35, expr: 'grimace', keys: [{ at: 'armor', fx: 'squash', dur: .3 }] }],
      particles: [{ kind: 'sparkles', n: 12, seed: 6 }],
      sfx: [{ at: 'armor', name: 'ding', gain: -6 }],
    },
    { at: "And you're inside a pie", bg: 'palace', bgo: { windows: false },
      cam: { s0: 1.25, s1: 1.1, oy: 1250 },
      back: (t) => PROPS.table(540, 1500, 1300, { goblets: true }) + PROPS.pieBack(540, 1520, 1.2),
      front: (t, lt, sh) => PROPS.pieFront(540, 1520, 1.2) + PROPS.pieLid(540, 1520, 1.2, { hole: true, look: Math.sin(t * 3), blink: ((t % 2.3) < .12) }),
      sfx: [{ at: 'pie', name: 'pop', gain: -4 }],
    },
    { at: 'Outside, the king and queen', bg: 'palace',
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [
        { id: 'king', x: 300, y: 1620, s: 1.15, expr: 'happy', pose: 'hold' },
        { id: 'queen', x: 780, y: 1620, s: 1.15, expr: 'happy', pose: 'pray', keys: [{ at: 'wait', fx: 'hop', dur: .3, amp: 20 }] }],
      front: (t) => PROPS.table(540, 1480, 1400, { goblets: true }),
      capY: 1700,
    },
    { at: 'And somebody picks up a knife', bg: 'kitchen',
      cam: { s0: 1.15, s1: 1.25, oy: 1000 },
      actors: [{ id: 'cook', x: 560, y: 1820, s: 1.55, expr: 'smug', pose: 'swing', props: ['knife'], knifeRot: -10,
        keys: [{ at: 'knife', fx: 'tilt', dur: .4, amp: 8 }] }],
      front: (t, lt, sh) => { const k = clamp((t - sh.R('knife')) / .4); return k > 0 && k < 1 ? g(path('M0,-40 L10,-10 L40,0 L10,10 L0,40 L-10,10 L-40,0 L-10,-10Z', '#fff'), `translate(${560 + 1.55 * 150},${1820 - 1.55 * 560}) scale(${1.5 * Math.sin(k * Math.PI)})`) : ''; },
      sfx: [{ at: 'knife', name: 'slash', gain: -2 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'England', bg: 'eng_village', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'dad', x: 380, y: 1700, s: 1.35, expr: 'neutral' },
        { id: 'hero', ...HERO_KID, x: 700, y: 1720, s: .8, expr: 'happy', keys: [{ at: 'hundred', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'location', title: 'ENGLAND', sub: '400 YEARS AGO', y: 170 }],
    },
    { at: "You're only eighteen inches tall", bg: 'eng_village',
      cam: { s0: 1.1, s1: 1.16, oy: 1300 },
      back: (t, lt, sh) => PROPS.ruler(800, 1760, 28.3, 22, t >= sh.R('eighteen') ? 1 : 0),
      actors: [{ id: 'hero', ...HERO_KID, x: 520, y: 1760, s: 1.0, expr: 'smug', pose: 'hips' }],
      overlays: [{ type: 'label', at: 'eighteen', text: '18 INCHES', size: 130, y: 220 }],
    },
    { at: 'So your dad gives you to a duchess', bg: 'eng_village',
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'dad', x: 250, y: 1760, s: 1.3, expr: 'happy', pose: 'point' },
        { id: 'hero', ...HERO_KID, x: 470, y: 1760, s: .75, expr: 'worried', look: 1, keys: [{ at: 'duchess', x: 600, dur: .5 }] },
        { id: 'duchess', x: 830, y: 1760, s: 1.3, expr: 'happy', pose: 'hold', flip: true }],
      sfx: [{ at: 'duchess', name: 'sparkle', gain: -8 }],
    },
    { at: 'Like a puppy', bg: 'palace', bgo: { banner: false },
      cam: { s0: 1.2, s1: 1.26, oy: 1050 },
      actors: [
        { id: 'duchess', x: 380, y: 1820, s: 1.45, expr: 'happy', pose: 'point', hands: [[-90, -125], [170, -330]] },
        { id: 'hero', ...HERO_KID, x: 740, y: 1820, s: .9, expr: 'grimace', keys: [{ at: 'puppy', fx: 'squash', dur: .3 }] }],
      front: (t, lt, sh) => t < sh.R('puppy') ? '' : g(path('M0,0 L-60,-40 L-60,40Z M0,0 L60,-40 L60,40Z', '#e8253a', 'stroke="#8e1f1b" stroke-width="6"') + circ(0, 0, 18, '#e8253a', 'stroke="#8e1f1b" stroke-width="6"'), `translate(740,${1820 - .9 * 300}) scale(${Ease.back(clamp((t - sh.R('puppy')) / .3))})`),
      sfx: [{ at: 'puppy', name: 'pop_hi', gain: -4 }],
    },
    { at: 'And the duchess needs a gift', bg: 'palace', bgo: { banner: false },
      cam: { s0: 1.05, s1: 1.12, oy: 1100 },
      actors: [{ id: 'duchess', x: 600, y: 1800, s: 1.45, expr: 'worried', pose: 'cover', hands: [[-90, -125], [40, -280]], keys: [{ at: 'queen', expr: 'smug' }] }],
      overlays: [{ type: 'bubble', at: 'gift', text: 'A GIFT FOR<br>THE QUEEN?', x: 330, y: 760 }],
    },
    { at: 'So they bake you into a pie', bg: 'kitchen', trans: 'whip',
      cam: { s0: 1.05, s1: 1.12, oy: 1150 },
      back: (t) => PROPS.pieBack(540, 1700, 1.15),
      actors: [
        { id: 'hero', ...HERO_ARMOR, x: 540, y: 1560, s: .95, expr: 'scared', keys: [{ at: 'pie', y: 1700, dur: .35 }] },
        { id: 'cook', x: 180, y: 1820, s: 1.3, expr: 'happy', pose: 'armsUp', z: 3 }],
      front: (t, lt, sh) => { const k = Ease.out(clamp((t - sh.R('pie')) / .35)); return PROPS.pieFront(540, 1700, 1.15) + (k > 0 ? g(PROPS.pieLid(0, 0, 1.15), `translate(540,${1700 - 500 * (1 - k)})`) : ''); },
      sfx: [{ at: 'bake', name: 'whoosh', gain: -6 }, { at: 'pie$', name: 'thud', gain: -2 }],
    },
    { at: 'The crust cracks', bg: 'palace', music: null,
      cam: { s0: 1.15, s1: 1.22, oy: 1200 },
      actors: [
        { id: 'lordA', x: 160, y: 1600, s: .95, expr: 'happy', z: -1 },
        { id: 'ladyA', x: 920, y: 1600, s: .95, expr: 'happy', pose: 'pray', z: -1 }],
      back: (t) => PROPS.table(540, 1480, 1400, {}) + PROPS.pieBack(540, 1500, 1.2),
      front: (t, lt, sh) => PROPS.pieFront(540, 1500, 1.2) + g(PROPS.pieLid(0, 0, 1.2), `translate(540,1500) rotate(${Math.sin(t * 50) * 3 * clamp((t - sh.R('cracks')) / .1)})`) + (t > sh.R('cracks') ? stroke('M440,1060 L500,1000 L470,960 L560,920 L600,980 L660,940', '#2a1208', 10) : ''),
      shakes: [{ at: 'cracks', amp: 12, dur: .4 }],
      sfx: [{ at: 'cracks', name: 'thud' }, { at: 'cracks+0.2', name: 'riser', gain: -8 }],
    },
    { at: 'You pop out and salute', bg: 'palace', music: 'mischief',
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      back: (t) => rays(540, 900, '#fff3c4', 18, .14, t) + PROPS.table(540, 1480, 1400, {}) + PROPS.pieBack(540, 1500, 1.2),
      actors: [{ id: 'hero', x: 540, y: 1640, s: 1.0, expr: 'shocked',
        keys: [{ at: 'pop', y: 1350, dur: .25, ease: 'back' }, { at: 'salute', ...SALUTE, expr: 'smug' }, { at: 'salute', fx: 'squash', dur: .3 }] }],
      front: (t, lt, sh) => PROPS.pieFront(540, 1500, 1.2) + PROPS.crustBits(540, 1000, t, sh.R('pop'), 1.2),
      particles: [{ kind: 'sparkles', n: 18, seed: 2 }],
      sfx: [{ at: 'pop', name: 'boom', gain: -4 }, { at: 'salute', name: 'fanfare', gain: -6 }],
    },
    { at: 'The queen claps', bg: 'palace',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'queen', x: 540, y: 1840, s: 1.5, expr: 'happy', pose: 'pray',
        keys: [{ at: 'claps', fx: 'squash', dur: .2 }, { at: 'claps+0.25', fx: 'squash', dur: .2 }, { at: 'says', talk: true }, { at: 'keeping', fx: 'hop', dur: .3, amp: 30 }, { at: 'him$', talk: false }] }],
      overlays: [{ type: 'bubble', at: "I'm keeping", text: "I'M KEEPING<br>HIM!", x: 760, y: 560 }],
      sfx: [{ at: 'claps', name: 'pop', gain: -8 }, { at: 'claps+0.25', name: 'pop', gain: -8 }],
    },
    { at: 'Now you live with her dog', bg: 'palace', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05, oy: 1200 },
      actors: [{ id: 'hero', ...HERO_COURT, x: 540, y: 1760, s: .95, expr: 'neutral', keys: [{ at: 'dog', look: -1 }, { at: 'monkey', look: 1, expr: 'worried' }] }],
      front: (t, lt, sh) => { const kd = Ease.back(clamp((t - sh.R('dog')) / .3)), km = Ease.back(clamp((t - sh.R('monkey')) / .3)); return (kd > 0 ? g(PROPS.dog(0, 0, 1.0, t, true), `translate(230,1740) scale(${kd})`) : '') + (km > 0 ? g(PROPS.monkey(0, 0, 1.0, t, { grin: true }), `translate(850,1740) scale(${km})`) : ''); },
      sfx: [{ at: 'dog', name: 'pop', gain: -4 }, { at: 'monkey', name: 'pop_hi', gain: -4 }],
    },
    { at: 'They call you Lord Minimus', bg: 'palace',
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      actors: [
        { id: 'lordA', x: 200, y: 1760, s: 1.2, expr: 'happy', pose: 'point', z: 1 },
        { id: 'ladyA', x: 880, y: 1760, s: 1.2, expr: 'happy', pose: 'cover', flip: true, z: 1 },
        { id: 'hero', ...HERO_COURT, x: 540, y: 1780, s: .9, expr: 'angry', pose: 'hips', z: 2 }],
      overlays: [{ type: 'poster', at: 'Lord', lines: [['LORD', 'w'], ['MINIMUS', 'r']], y: 150 }],
    },
    { at: 'At a party', bg: 'palace',
      cam: { s0: 1.0, s1: 1.06, oy: 1050 },
      actors: [{ id: 'giant', x: 540, y: 1900, s: 2.1, expr: 'happy', pose: 'stand',
        keys: [{ at: 'pulls', pose: 'swing', props: ['loaf'], loafRot: -20 }, { at: 'pulls', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'bread', name: 'pop', gain: -3 }],
    },
    { at: 'Then he pulls out you', bg: 'palace',
      cam: { s0: 1.05, s1: 1.1, oy: 1050 },
      actors: [
        { id: 'giant', x: 540, y: 1900, s: 2.1, expr: 'happy', pose: 'swing', props: ['loafL'], hands: [[-200, -400], [190, -420]], z: 1 },
        { id: 'hero', ...HERO_COURT, x: 760, y: 1500, s: .6, expr: 'shocked', opacity: 0, z: 2,
          keys: [{ at: 'out', opacity: 1, y: 1130, dur: .3, ease: 'back' }, { at: 'sandwich', expr: 'angry' }, { at: 'sandwich', fx: 'shake', dur: .4 }] }],
      front: (t, lt, sh) => t < sh.R('sandwich') ? '' : g(pbLoaf(.75), `translate(760,${830 - 40 * Ease.out(clamp((t - sh.R('sandwich')) / .3))})`) ,
      sfx: [{ at: 'out', name: 'whoosh_fast' }, { at: 'sandwich', name: 'squish', gain: -2 }],
    },
    { at: 'The court laughs', bg: 'palace',
      cam: { s0: 1.0, s1: 1.06, oy: 1150 },
      actors: [
        { id: 'lordB', x: 150, y: 1740, s: 1.1, expr: 'happy', tears: true, keys: [{ at: 'laughs', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'queen', x: 400, y: 1700, s: 1.0, expr: 'happy', tears: true, pose: 'cover', z: -1 },
        { id: 'king', x: 680, y: 1700, s: 1.0, expr: 'happy', tears: true, z: -1 },
        { id: 'ladyA', x: 930, y: 1740, s: 1.1, expr: 'happy', tears: true, keys: [{ at: 'cry', fx: 'hop', dur: .3, amp: 30 }] },
        { id: 'hero', ...HERO_COURT, x: 540, y: 1840, s: .8, expr: 'angry', z: 3 }],
      sfx: [{ at: 'laughs', name: 'pop', gain: -8 }, { at: 'cry', name: 'sad', gain: -8 }],
    },
    { at: 'But you learn to ride', bg: 'field', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06, x1: -30 },
      actors: [{ id: 'hero', ...HERO_COURT, x: 520, y: 1480, s: .7, expr: 'smug', pose: 'hold' }],
      front: (t) => PROPS.horse(520, 1800, .95, t, { gallop: true }) + PROPS.boot(500, 1530, 1),
      sfx: [{ at: 'ride', name: 'whoosh', gain: -6 }],
    },
    { at: 'You learn to shoot', bg: 'field',
      cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      actors: [{ id: 'hero', ...HERO_COURT, x: 420, y: 1780, s: 1.15, expr: 'angry', pose: 'point', props: ['pistol'], hands: [[-90, -125], [150, -300]] }],
      front: (t, lt, sh) => PROPS.bang(420 + 1.15 * 380, 1780 - 1.15 * 306, 1, (t - sh.R('shoot')) / .35),
      shakes: [{ at: 'shoot', amp: 12, dur: .3 }],
      sfx: [{ at: 'shoot', name: 'boom', gain: -3 }],
    },
    { at: 'And when the war starts', bg: 'field', bgo: { war: true }, music: 'dark', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', ...HERO_CAPT, x: 520, y: 1450, s: .72, expr: 'angry', pose: 'swing', props: ['sword'], swordRot: 20, keys: [{ at: 'captain', expr: 'smug' }] }],
      front: (t) => PROPS.horse(520, 1780, .98, t, { saddle: '#2f4a7a' }) + PROPS.boot(500, 1500, 1),
      overlays: [{ type: 'label', at: 'captain', text: 'CAPTAIN', size: 150, y: 200 }],
      sfx: [{ at: 'war', name: 'gong', gain: -6 }, { at: 'captain', name: 'fanfare', gain: -6 }],
    },
    { at: 'Then the queen flees to France', bg: 'sea', bgo: { ship: { x: 540, y: 1180, s: .9 } }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'queen', x: 470, y: 1115, s: .5, expr: 'worried', z: -1 },
        { id: 'hero', ...HERO_CAPT, x: 640, y: 1115, s: .32, expr: 'neutral', z: -1 }],
      back: (t) => '',
      overlays: [{ type: 'location', at: 'France', title: 'FRANCE', sub: 'IN EXILE', y: 170 }],
      sfx: [{ at: 'flees', name: 'whoosh', gain: -6 }],
    },
    { at: 'One rich guy keeps mocking you', bg: 'fr_garden',
      cam: { s0: 1.1, s1: 1.16, oy: 1100 },
      actors: [
        { id: 'crofts', x: 360, y: 1800, s: 1.45, expr: 'happy', pose: 'point', talk: true, keys: [{ at: 'mocking', fx: 'hop', dur: .3, amp: 20 }, { at: 'you$', talk: false }] },
        { id: 'hero', ...HERO_CAPT, x: 840, y: 1800, s: .9, expr: 'neutral', flip: true, keys: [{ at: 'mocking', expr: 'angry' }] }],
    },
    { at: 'So you say, fight me', bg: 'fr_garden',
      cam: { s0: 1.35, s1: 1.42, oy: 950 },
      actors: [{ id: 'hero', ...HERO_CAPT, x: 540, y: 1820, s: 1.35, expr: 'angry', pose: 'point', talk: true, keys: [{ at: 'fight', fx: 'shake', dur: .4, amp: 10 }, { at: 'me$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'fight', text: 'FIGHT ME.', x: 300, y: 760 }],
      sfx: [{ at: 'fight', name: 'thud', gain: -4 }],
    },
    { at: 'He shows up to the duel', bg: 'fr_garden',
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      actors: [{ id: 'crofts', x: 340, y: 1780, s: 1.4, expr: 'smug', pose: 'point', props: ['squirt'], hands: [[-90, -125], [130, -300]], squirtRot: 0, spray: 0, keys: [{ at: 'water', spray: 1 }, { at: 'squirter', fx: 'tilt', dur: .4, amp: 6 }] }],
      sfx: [{ at: 'water', name: 'squish', gain: -4 }],
    },
    { at: 'You show up with a pistol', bg: 'fr_garden',
      cam: { s0: 1.15, s1: 1.22, oy: 1050 },
      actors: [{ id: 'hero', ...HERO_CAPT, x: 700, y: 1800, s: 1.3, flip: true, expr: 'angry', pose: 'point', props: ['pistol'], hands: [[-90, -125], [150, -300]] }],
      sfx: [{ at: 'pistol', name: 'tick', gain: -2 }],
    },
    { at: "And now he's dead", bg: 'fr_garden', music: null,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [
        { id: 'crofts', x: 260, y: 1760, s: 1.15, expr: 'shocked', pose: 'point', props: ['squirt'], hands: [[-90, -125], [130, -300]], spray: 1,
          keys: [{ at: 'dead', rot: -86, x: 330, y: 1790, dur: .35, ease: 'bounce' }, { at: 'dead', expr: 'dead', spray: 0 }] },
        { id: 'hero', ...HERO_CAPT, x: 820, y: 1760, s: .85, flip: true, expr: 'angry', pose: 'point', props: ['pistol'], hands: [[-90, -125], [150, -300]] }],
      front: (t, lt, sh) => PROPS.bang(820 - .85 * 380, 1760 - .85 * 306, .8, (t - sh.R('now')) / .3),
      shakes: [{ at: 'now', amp: 20, dur: .4 }],
      overlays: [{ type: 'flash', at: 'now', dur: .2, color: '#fff' }],
      sfx: [{ at: 'now', name: 'boom' }, { at: 'dead', name: 'sad', gain: -5 }],
    },
    { at: 'So the queen kicks you out', bg: 'palace', music: 'dark',
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      actors: [
        { id: 'queen', x: 300, y: 1780, s: 1.35, expr: 'angry', pose: 'point' },
        { id: 'hero', ...HERO_CAPT, hat: null, x: 760, y: 1780, s: .85, expr: 'sad', flip: true, keys: [{ at: 'out', x: 1300, dur: 1.2, ease: 'in' }] }],
    },
    { at: 'And then, pirates', bg: 'sea', bgo: { storm: true, ship: { x: 540, y: 1120, s: 1.15, sail: '#2a2530', flag: '#1d1b22', skull: true } }, trans: 'flash',
      cam: { s0: 1.1, s1: 1.2 },
      shakes: [{ at: 'pirates', amp: 14, dur: .35 }],
      sfx: [{ at: 'pirates', name: 'boom', gain: -3 }],
    },
    { at: 'They sell you as a slave', bg: 'barbary',
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      actors: [
        { id: 'pirate', x: 280, y: 1800, s: 1.35, expr: 'smug', pose: 'point' },
        { id: 'hero', ...HERO_SLAVE, beard: null, x: 760, y: 1800, s: .85, expr: 'scared', pose: 'hold', props: ['chains'], flip: true }],
      overlays: [{ type: 'location', at: 'North Africa', title: 'NORTH AFRICA', sub: 'BARBARY COAST', y: 170 }],
      sfx: [{ at: 'slave', name: 'thud', gain: -4 }],
    },
    { at: 'For twenty-five years', bg: 'barbary',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', ...HERO_SLAVE, x: 540, y: 1780, s: 1.0, expr: 'grimace', pose: 'armsUp', hands: [[-90, -560], [90, -560]], props: ['rock'], shiver: 2 }],
      overlays: [{ type: 'years', at: 'twenty-five', from: 1, to: 25, countDur: 1.1, y: 170 }],
      sfx: [{ at: 'twenty-five', name: 'pop', gain: -4 }, { at: 'years', name: 'thud', gain: -6 }],
    },
    { at: 'Then something weird happens', bg: 'barbary', music: 'wonder',
      cam: { s0: 1.0, s1: 1.05, oy: 1100 },
      back: (t, lt, sh) => PROPS.ruler(300, 1800, 17, 50, t >= sh.R('growing') ? 2 : 1),
      actors: [{ id: 'hero', ...HERO_SLAVE, x: 560, y: 1800, s: .6, expr: 'worried', keys: [{ at: 'growing', s: 1.5, dur: 1.2, ease: 'out' }, { at: 'growing', expr: 'shocked' }] }],
      sfx: [{ at: 'weird', name: 'sparkle', gain: -6 }, { at: 'growing', name: 'riser', gain: -6 }],
    },
    { at: 'Nobody knows why', bg: 'barbary',
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      actors: [
        { id: 'pirate', x: 280, y: 1800, s: 1.3, expr: 'shocked', pose: 'cover', hands: [[-90, -125], [60, -500]] },
        { id: 'pirate2', x: 800, y: 1800, s: 1.3, expr: 'worried', pose: 'cover', hands: [[-90, -125], [60, -500]], flip: true }],
      front: (t, lt, sh) => PROPS.question(280, 1800 - 1.3 * 640, .9, (t - sh.R('knows')) / .3) + PROPS.question(800, 1800 - 1.3 * 640, .9, (t - sh.R('why')) / .3),
      sfx: [{ at: 'knows', name: 'pop_hi', gain: -6 }, { at: 'why', name: 'pop_hi', gain: -6 }],
    },
    { at: 'When you finally get home', bg: 'eng_village', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      back: (t, lt, sh) => PROPS.ruler(820, 1780, 12.5, 50, 2),
      actors: [{ id: 'hero', ...HERO_OLD, x: 480, y: 1780, s: 1.1, expr: 'neutral', keys: [{ at: 'old', expr: 'sad' }, { at: 'twice', expr: 'shocked' }, { at: 'twice', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'twice', text: '2X TALLER', size: 130, y: 200 }],
    },
    { at: 'Then they throw you in jail', bg: 'jail', music: 'dark', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      actors: [{ id: 'hero', ...HERO_OLD, x: 540, y: 1760, s: 1.2, expr: 'sad', pose: 'pray', props: ['rosary'], keys: [{ at: 'wrong', expr: 'worried' }] }],
      front: (t) => PROPS.bars(40, 1040, 820, 1920, 6),
      sfx: [{ at: 'jail', name: 'thud' }],
    },
    { at: 'You die poor', bg: 'churchyard',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t) => PROPS.mound(540, 1500, 1.4),
      particles: [{ kind: 'snow', n: 20, seed: 4 }],
      sfx: [{ at: 'grave', name: 'sad', gain: -6 }],
    },

    // ---------------- TWIST / TODAY ----------------
    { at: "But you're still standing", bg: 'gallery', music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => PROPS.painting(540, 1100, .95, t, { heroExpr: 'neutral' }),
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1780, phones: true, s: 1.1, seed: 8 }),
      sfx: [{ at: 'today', name: 'sparkle', gain: -4 }],
    },
    { at: 'In a painting', bg: 'gallery',
      cam: { s0: 1.55, s1: 1.7, oy: 820, x1: 120 },
      back: (t, lt, sh) => PROPS.painting(540, 1100, .95, t, { wink: t > sh.R('monkey'), heroExpr: t > sh.R('monkey') ? 'smug' : 'neutral' }),
      sfx: [{ at: 'monkey', name: 'pop_hi', gain: -4 }],
    },
    { at: 'This is based on a true story', bg: 'palace', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.15, oy: 1250 },
      back: (t) => PROPS.table(540, 1480, 1400, { goblets: true }) + PROPS.pieBack(540, 1500, 1.0),
      front: (t) => PROPS.pieFront(540, 1500, 1.0) + PROPS.pieLid(540, 1500, 1.0),
    },
    { at: 'Just look up', bg: 'palace', bgo: { night: true },
      cam: { s0: 1.15, s1: 1.25, oy: 1150 },
      back: (t) => rays(540, 1100, '#fff3c4', 18, .1, t) + PROPS.table(540, 1480, 1400, { goblets: true }) + PROPS.pieBack(540, 1500, 1.0),
      actors: [{ id: 'hero', x: 540, y: 1650, s: .9, expr: 'neutral', look: 0,
        keys: [{ at: 'Just', y: 1380, dur: .3, ease: 'back' }, { at: 'Hudson$+0.3', ...SALUTE, expr: 'smug' }, { at: 'Hudson$+0.3', fx: 'squash', dur: .3 }] }],
      front: (t, lt, sh) => PROPS.pieFront(540, 1500, 1.0) + PROPS.crustBits(540, 1060, t, sh.R('Just'), 1.0),
      overlays: [{ type: 'search', at: 'Just look', text: 'JEFFREY HUDSON', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Just', name: 'pop', gain: -4 }, { at: 'Hudson$+0.3', name: 'fanfare', gain: -6 }],
    },
  ],
};
