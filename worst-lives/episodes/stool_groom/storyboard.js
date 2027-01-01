// THE ROYAL WIPER (Sir Henry Norris, Groom of the Stool to Henry VIII, executed 17 May 1536) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts).
// Tone: the toilet job is the cartoon joke; the execution is implied only (block, silent crowd, a raven).

// =====================================================================
// Episode-specific art: Tudor England (Greenwich, the Tower, 1520s-1536)
// =====================================================================
const SG_GOLD = '#f2c230', SG_GOLD_D = '#b88a12', SG_FUR = '#8a5a32', SG_FUR_D = '#5a3820', SG_SHIRT = '#f6f1e4', SG_VELVET = '#24202c', SG_VELVET_L = '#3a3346';
const SG_TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;

// ---------- hats ----------
const _hatSG = hat;
hat = (o, r) => {
  if (o.hat === 'bonnet') { // Tudor flat cap: wide soft brim, little crown, feather, jewels
    const c = o.hatCol || '#1f1a22';
    let s = '';
    if (o.feather !== false) s += path(`M${r * .35},${-r * .98} Q${r * 1.25},${-r * 1.75} ${r * 1.45},${-r * .7} Q${r * 1.2},${-r * 1.18} ${r * .45},${-r * .82}Z`, o.featherCol || '#f8f4ea', 'stroke="#c9c1b0" stroke-width="4"');
    s += g(ell(0, -r * .2, r * .72, r * .32, c, `stroke="${shade(c, .2)}" stroke-width="4"`) + ell(0, 0, r * 1.18, r * .26, c, `stroke="${shade(c, .25)}" stroke-width="5"`), `translate(${r * .04},${-r * .8}) rotate(-6)`);
    for (let i = -3; i <= 3; i++) s += circ(i * r * .3 + r * .04, -r * .8 - i * r * .032, r * .055, o.jewels ? SG_GOLD : shade(c, .35));
    if (o.jewels) s += circ(r * .45, -r * .98, r * .1, '#c9302c', `stroke="${SG_GOLD_D}" stroke-width="3"`);
    return s;
  }
  if (o.hat === 'frenchhood') { // Anne's crescent French hood with pearl biliment
    let s = path(`M${-r * 1.04},${r * .1} Q${-r * 1.12},${-r * 1.38} 0,${-r * 1.38} Q${r * 1.12},${-r * 1.38} ${r * 1.04},${r * .1} L${r * .84},${r * .1} Q${r * .9},${-r * 1.08} 0,${-r * 1.1} Q${-r * .9},${-r * 1.08} ${-r * .84},${r * .1}Z`, o.hoodCol || '#1f1a22');
    s += stroke(`M${-r * .93},${r * .02} Q${-r * 1.0},${-r * 1.22} 0,${-r * 1.24} Q${r * 1.0},${-r * 1.22} ${r * .93},${r * .02}`, SG_GOLD, 11);
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 + i / 12); s += circ(Math.cos(a) * r * .9, -r * .12 + Math.sin(a) * r * 1.02, r * .05, '#fff', 'stroke="#cfc6b2" stroke-width="2"'); }
    return s;
  }
  if (o.hat === 'gable') { // Jane Seymour's pointy gable hood
    const c = o.hoodCol || '#1f1a22';
    const d = `M${-r * .98},${r * .55} L${-r * .98},${-r * .42} L0,${-r * 1.28} L${r * .98},${-r * .42} L${r * .98},${r * .55}`;
    return stroke(d, c, 46) + stroke(d, o.hoodTrim || SG_GOLD, 12) + stroke(`M${-r * .98},${r * .4} L${-r * .98},${r * .55} M${r * .98},${r * .4} L${r * .98},${r * .55}`, c, 46);
  }
  if (o.hat === 'yeoman') { // Yeoman of the Guard's low round hat with ribbons
    return ell(0, -r * .7, r * 1.15, r * .2, '#1f1a22') + path(`M${-r * .78},${-r * .7} L${-r * .7},${-r * 1.2} Q0,${-r * 1.3} ${r * .7},${-r * 1.2} L${r * .78},${-r * .7}Z`, '#1f1a22') + rect(-r * .76, -r * .9, r * 1.52, r * .14, '#c9302c') + rect(-r * .76, -r * .8, r * 1.52, r * .06, '#f8f4ea');
  }
  if (o.hat === 'coif') return path(`M${-r * 1.02},${r * .3} Q${-r * 1.1},${-r * 1.15} 0,${-r * 1.15} Q${r * 1.1},${-r * 1.15} ${r * 1.02},${r * .3} L${r * .86},${r * .3} Q${r * .85},${-r * .9} 0,${-r * .92} Q${-r * .85},${-r * .9} ${-r * .86},${r * .3}Z`, '#f6f1e4', 'stroke="#cfc6b2" stroke-width="4"');
  return _hatSG(o, r);
};

// ---------- hair: hood veil, centre-parted hair, white wig ----------
const _hairBSG = hairBack, _hairFSG = hairFront;
hairBack = (o, r) => {
  if (o.hair === 'veil') return path(`M${-r * 1.06},${-r * .5} Q${-r * 1.25},${r * .9} ${-r * 1.1},${r * 1.7} L${r * 1.1},${r * 1.7} Q${r * 1.25},${r * .9} ${r * 1.06},${-r * .5}Z`, o.veilCol || '#1f1a22');
  if (o.hair === 'wig') { let s = ''; for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) s += circ(sx * r * (1.0 + (k % 2) * .12), r * (-.2 + k * .42), r * .3, '#f4f1ea', 'stroke="#cfc6b2" stroke-width="4"'); return s; }
  return _hairBSG(o, r);
};
hairFront = (o, r) => {
  if (o.hair === 'veil') { const c = o.hairColor || '#2a1a12'; return path(`M${-r * .86},${r * .05} Q${-r * .8},${-r * .72} 0,${-r * .8} Q${r * .8},${-r * .72} ${r * .86},${r * .05} Q${r * .55},${-r * .5} 0,${-r * .55} Q${-r * .55},${-r * .5} ${-r * .86},${r * .05}Z`, c) + stroke(`M0,${-r * .8} L0,${-r * .56}`, shade(c, .3), 4); }
  if (o.hair === 'wig') { let s = path(`M${-r * 1.03},${r * .1} A${r * 1.03},${r * 1.03} 0 0 1 ${r * 1.03},${r * .1} Q0,${-r * .5} ${-r * 1.03},${r * .1}Z`, '#f4f1ea', 'stroke="#cfc6b2" stroke-width="4"'); for (let i = -3; i <= 3; i++) s += circ(i * r * .26, -r * .72 + Math.abs(i) * r * .05, r * .16, '#f4f1ea', 'stroke="#cfc6b2" stroke-width="3"'); return s; }
  return _hairFSG(o, r);
};

// ---------- head extras: stink face tint, tears ----------
const _headSG = head;
head = (o) => {
  let s = _headSG(o);
  if (o.green) s += circ(0, 0, 100, '#7bc043', `opacity="${o.green}"`);
  return s;
};

// ---------- outfits ----------
OUTFITS.tdoublet = { robe: '#2e5d8a', belt: '#1f1a22' };
OUTFITS.kinggown = { robe: '#c9302c', belt: SG_GOLD };
OUTFITS.tgown = { robe: '#2b4a3a', belt: SG_GOLD };
OUTFITS.yeoman = { robe: '#c9302c', belt: '#1f1a22' };
const SG_OUTS = ['tdoublet', 'kinggown', 'tgown', 'yeoman'];
const _bodySG = body;
body = o => {
  const out = o.outfit;
  if (!SG_OUTS.includes(out)) return _bodySG(o);
  const def = OUTFITS[out], robe = o.robe || def.robe, top = -300, bot = -14;
  const k = 1 - (o.thin || 0) * .22, sw = 72 * k, hw = 98 * k;
  const skin = o.skin || SKIN;
  const gown2 = o.gown2 || '#5a1620';
  let pre = '';
  if (out === 'tgown') pre += path(`M${-sw},${top + 150} L${-hw * 1.5},${bot + 4} Q0,${bot + 26} ${hw * 1.5},${bot + 4} L${sw},${top + 150}Z`, shade(robe, -.08), `stroke="${shade(robe, -.3)}" stroke-width="5"`);
  if (out === 'kinggown') pre += path(`M${-sw - 66},${top + 14} Q${-sw - 74},${top - 22} ${-sw - 20},${top - 16} L${sw + 20},${top - 16} Q${sw + 74},${top - 22} ${sw + 66},${top + 14} L${hw + 74},${bot + 4} Q0,${bot + 22} ${-hw - 74},${bot + 4}Z`, gown2, `stroke="${shade(gown2, -.4)}" stroke-width="6"`);
  const sleeve = o.sleeve || (out === 'kinggown' ? gown2 : out === 'tdoublet' ? shade(robe, -.1) : robe);
  let s = pre + _bodySG({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt, sleeve });
  if (out === 'kinggown') {
    for (const sx of [-1, 1]) s += path(`M${sx * (sw + 30)},${top - 10} L${sx * (sw - 20)},${top - 6} L${sx * (hw - 30)},${bot} L${sx * (hw + 40)},${bot}Z`, SG_FUR, `stroke="${SG_FUR_D}" stroke-width="5"`);
    s += ell(0, top + 4, sw + 48, 30, SG_FUR, `stroke="${SG_FUR_D}" stroke-width="5"`);
    s += stroke(`M${-sw + 6},${top + 16} Q0,${top + 120} ${sw - 6},${top + 16}`, SG_GOLD, 12, 'stroke-dasharray="14 8"') + circ(0, top + 74, 20, SG_GOLD, `stroke="${SG_GOLD_D}" stroke-width="4"`) + circ(0, top + 74, 8, '#c9302c');
    for (let i = 0; i < 4; i++) s += stroke(`M${-30 + i * 20},${top + 190} L${-30 + i * 20},${top + 250}`, shade(robe, -.25), 5, 'opacity=".6"');
  }
  if (out === 'tdoublet') {
    s += path(`M-40,${top - 2} L40,${top - 2} L32,${top + 40} L-32,${top + 40}Z`, SG_SHIRT, 'stroke="#cfc6b2" stroke-width="4"') + stroke(`M-30,${top + 6} L30,${top + 6}`, '#cfc6b2', 3);
    for (let i = 0; i < 4; i++) s += circ(0, top + 62 + i * 24, 6, SG_GOLD, `stroke="${SG_GOLD_D}" stroke-width="2"`);
    s += stroke(`M${-hw + 6},${top + 210} Q0,${top + 228} ${hw - 6},${top + 210}`, shade(robe, -.3), 6);
    if (o.chain) s += stroke(`M${-sw + 8},${top + 14} Q0,${top + 110} ${sw - 8},${top + 14}`, SG_GOLD, 8, 'stroke-dasharray="10 7"');
  }
  if (out === 'tgown') {
    s += rect(-54, top - 4, 108, 46, skin) + path(`M-58,${top + 40} L58,${top + 40}`, 'none', `stroke="${SG_GOLD}" stroke-width="10"`);
    for (let i = 0; i < 6; i++) s += circ(-50 + i * 20, top + 40, 5, '#fff');
    s += path(`M-44,${top + 48} L44,${top + 48} L0,${top + 175}Z`, o.stomacher || '#e8d6a8', `stroke="${shade(o.stomacher || '#e8d6a8', -.25)}" stroke-width="4"`);
    if (o.pendant) s += stroke(`M-28,${top - 2} Q0,${top + 22} 28,${top - 2}`, '#fff', 4, 'stroke-dasharray="4 5"') + g(SG_TXT(0, 14, 40, SG_GOLD, o.pendant, `stroke="${SG_GOLD_D}" stroke-width="3"`), `translate(0,${top + 16})`);
  }
  if (out === 'yeoman') {
    for (let i = 0; i < 3; i++) s += stroke(`M${-sw - 4 - i * 6},${top + 70 + i * 60} L${sw + 4 + i * 6},${top + 70 + i * 60}`, SG_GOLD, 7);
    s += circ(0, top + 110, 22, '#c9302c', `stroke="${SG_GOLD}" stroke-width="6"`) + circ(0, top + 110, 8, SG_GOLD);
  }
  return s;
};
const _seatSG = seatedBody;
seatedBody = o => {
  if (!SG_OUTS.includes(o.outfit)) return _seatSG(o);
  let s = _seatSG({ ...o, collar: o.outfit === 'kinggown' ? SG_FUR : (o.collar || SG_SHIRT) });
  if (o.outfit === 'kinggown') s += ell(0, -296, 112, 30, SG_FUR, `stroke="${SG_FUR_D}" stroke-width="5"`) + stroke('M-60,-284 Q0,-200 60,-284', SG_GOLD, 11, 'stroke-dasharray="14 8"');
  return s;
};

// ---------- held props ----------
function sgTowel(t = 0) { const w = Math.sin(t * 3) * 4; return path(`M-34,-10 L36,-10 L${40 + w},150 Q${4 + w},166 ${-30 + w},150Z`, '#fbf8f0', 'stroke="#c9c1b0" stroke-width="5"') + stroke(`M${-26 + w},120 L${32 + w},120 M${-24 + w},132 L${34 + w},132`, SG_GOLD, 4) + rect(-40, -20, 82, 22, '#fbf8f0', 'rx="8" stroke="#c9c1b0" stroke-width="5"'); }
function sgBasin(t = 0) { return ell(0, 0, 110, 34, '#c9ced6', 'stroke="#7d8a99" stroke-width="6"') + ell(0, -6, 92, 22, '#7fc3ea') + ell(-30 + Math.sin(t * 4) * 10, -8, 24, 6, '#fff', 'opacity=".6"') + path('M-80,8 Q0,70 80,8Z', '#aab3bf', 'stroke="#7d8a99" stroke-width="5"'); }
function sgPurse() { return path('M-50,-40 Q-70,60 0,70 Q70,60 50,-40Z', '#8e1f2e', 'stroke="#4e0f18" stroke-width="6"') + stroke('M-46,-38 Q0,-10 46,-38', SG_GOLD, 8) + circ(0, 20, 14, SG_GOLD) + g(circ(0, 0, 16, 'none', `stroke="${SG_GOLD_D}" stroke-width="6"`) + stroke('M14,0 L70,0 M56,0 L56,16 M66,0 L66,12', SG_GOLD_D, 7), 'translate(50,-60) rotate(30)'); }
function sgQuill(t = 0) { return g(path('M0,0 Q-20,-80 10,-170 Q30,-90 0,0Z', '#f8f4ea', 'stroke="#c9c1b0" stroke-width="4"') + stroke('M0,0 L4,-150', '#c9c1b0', 3), `rotate(${20 + Math.sin(t * 16) * 6})`); }
function sgGoblet() { return path('M-36,-90 L36,-90 Q32,-30 0,-20 Q-32,-30 -36,-90Z', SG_GOLD, `stroke="${SG_GOLD_D}" stroke-width="5"`) + rect(-6, -22, 12, 40, SG_GOLD_D) + ell(0, 18, 30, 10, SG_GOLD, `stroke="${SG_GOLD_D}" stroke-width="4"`) + circ(0, -60, 9, '#c9302c'); }
function sgCandle(t = 0) { const f = 1 + .12 * Math.sin(t * 17); return rect(-14, -100, 28, 100, '#f3ead8', 'rx="5" stroke="#cfc6b2" stroke-width="3"') + ell(0, -118, 12 * f, 24 * f, '#ffb347') + ell(0, -114, 6, 12 * f, '#fff3c4') + circ(0, -118, 90, '#ffcc66', 'opacity=".15"'); }
function sgHalberd() { return stroke('M0,60 L0,-520', '#6b4022', 12) + path('M0,-520 L-10,-600 L0,-640 L10,-600Z', '#cfd8e3', 'stroke="#7d8a99" stroke-width="4"') + path('M4,-500 Q80,-520 90,-450 Q60,-470 4,-460Z', '#cfd8e3', 'stroke="#7d8a99" stroke-width="4"') + path('M-4,-500 L-50,-520 L-44,-480Z', '#cfd8e3', 'stroke="#7d8a99" stroke-width="4"'); }
const _propsSG = propsSvg;
propsSvg = (o, front) => {
  let s = _propsSG(o, front);
  if (!front) return s;
  const P = o.props || [], t = o.t || 0;
  const hp = handPositions(o), [lx, ly] = hp[0], [hx, hy] = hp[1];
  if (P.includes('towel')) s += g(sgTowel(t), `translate(${hx},${hy}) rotate(${o.towelRot ?? 0})`);
  if (P.includes('towelL')) s += g(sgTowel(t), `translate(${lx},${ly}) rotate(${o.towelRot ?? 0})`);
  if (P.includes('basin')) s += g(sgBasin(t), `translate(${(lx + hx) / 2},${(ly + hy) / 2 - 10})`);
  if (P.includes('purse')) s += g(sgPurse(), `translate(${hx},${hy + 30})`);
  if (P.includes('quill')) s += g(sgQuill(t), `translate(${hx},${hy})`);
  if (P.includes('goblet')) s += g(sgGoblet(), `translate(${hx},${hy})`);
  if (P.includes('candle')) s += g(sgCandle(t), `translate(${hx},${hy + 20})`);
  if (P.includes('halberd')) s += g(sgHalberd(), `translate(${hx},${hy})`);
  return s;
};

// ---------- scene props ----------
PROPS.closeStool = (x, y, s = 1, o = {}) => { // Henry's black velvet close stool: origin = bottom centre
  const w = 400, h = 250;
  let p = '';
  if (o.open) p += g(rect(-w / 2, -60, w, 60, SG_VELVET, `stroke="#0e0c12" stroke-width="6" rx="10"`) + ell(0, -30, 110, 18, SG_GOLD), `translate(0,${-h - 10}) skewX(-20) scale(1,-1.6)`);
  p += rect(-w / 2, -h, w, h, SG_VELVET, 'rx="14" stroke="#0e0c12" stroke-width="7"');
  p += path(`M${-w / 2 + 20},${-h + 20} L${-w / 2 + 70},${-h + 20} L${-w / 2 + 40},-20 L${-w / 2 + 20},-20Z`, SG_VELVET_L, 'opacity=".8"');
  for (let i = 0; i <= 12; i++) { p += circ(-w / 2 + 14 + i * (w - 28) / 12, -h + 16, 7, SG_GOLD) + circ(-w / 2 + 14 + i * (w - 28) / 12, -16, 7, SG_GOLD); }
  for (let j = 1; j < 7; j++) p += circ(-w / 2 + 14, -h + 16 + j * (h - 32) / 7, 7, SG_GOLD) + circ(w / 2 - 14, -h + 16 + j * (h - 32) / 7, 7, SG_GOLD);
  p += SG_TXT(0, -h / 2 + 30, 88, SG_GOLD, 'HR', `stroke="${SG_GOLD_D}" stroke-width="3"`);
  for (const sx of [-1, 1]) p += g(stroke('M0,0 Q20,30 0,60 Q-20,90 0,120', '#c9302c', 10) + stroke('M0,0 Q-14,40 6,80', SG_GOLD, 5), `translate(${sx * (w / 2 - 50)},${-h + 30})`);
  p += rect(-w / 2 - 14, -h - 40, w + 28, 46, '#b8302b', 'rx="22" stroke="#7e1a16" stroke-width="6"') + stroke(`M${-w / 2 + 20},${-h - 24} Q0,${-h - 40} ${w / 2 - 20},${-h - 24}`, '#e0594e', 8, 'opacity=".7"');
  if (o.hole) p += ell(0, -h - 20, 90, 16, '#1a0c0a');
  for (const sx of [-1, 1]) p += rect(sx * (w / 2 - 10) - 20, -8, 40, 20, '#1a1620', 'rx="6"');
  return g(p, `translate(${x},${y}) scale(${s})`);
};
PROPS.stink = (x, y, t, s = 1, n = 3, col = '#7bc043') => { let o = ''; for (let i = 0; i < n; i++) { const q = ((t * .7 + i / n) % 1); const xx = (i - (n - 1) / 2) * 90; o += stroke(`M${xx},0 q-30,-50 0,-100 q30,-50 0,-100 q-30,-50 0,-100`, col, 14, `opacity="${Math.sin(q * Math.PI) * .9}" transform="translate(0,${-q * 160})"`); } return g(o, `translate(${x},${y}) scale(${s})`); };
PROPS.curtains = (k, t = 0) => { // red velvet curtains closing from both sides, k = 0 open .. 1 closed
  const cw = 80 + k * 470; let s = '';
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -200 : W + 200, x1 = side < 0 ? cw : W - cw;
    let c = path(`M${x0},-100 L${x1},-100 L${x1 + side * -20},2020 L${x0},2020Z`, '#9e1f2a', 'stroke="#5e0f18" stroke-width="8"');
    for (let i = 1; i < 6; i++) { const xx = lerp(x0, x1, i / 6); c += stroke(`M${xx},-100 Q${xx + Math.sin(t * 2 + i) * 14},1000 ${xx},2020`, '#6e121c', 14, 'opacity=".55"'); }
    c += rect(Math.min(x0, x1), 1880, Math.abs(x1 - x0), 50, SG_GOLD);
    s += c;
  }
  return s + rect(-200, -100, W + 400, 140, '#7e1a22') + rect(-200, 30, W + 400, 26, SG_GOLD);
};
PROPS.report = (x, y, s = 1, k = 0, t = 0) => { // parchment with the daily report; k reveals the doodle
  let p = path('M-300,-380 L300,-380 L300,380 L-300,380Z', '#f3e6c4', 'stroke="#a8823a" stroke-width="8"');
  p += ell(0, -380, 320, 34, '#e6d4a6', 'stroke="#a8823a" stroke-width="8"') + ell(0, 380, 320, 34, '#e6d4a6', 'stroke="#a8823a" stroke-width="8"');
  p += SG_TXT(0, -260, 92, '#5e3517', 'ROYAL REPORT');
  for (let i = 0; i < 4; i++) p += stroke(`M-230,${-180 + i * 50} L${230 - (i % 2) * 90},${-180 + i * 50}`, '#a8823a', 8, 'opacity=".7"');
  if (k > 0) {
    const q = Ease.back(clamp(k));
    p += g(path('M-110,60 Q-120,0 -60,-10 Q-70,-60 -10,-66 Q0,-110 40,-90 Q90,-70 60,-20 Q120,-10 110,50 Q100,90 0,90 Q-100,92 -110,60Z', '#8a5a2e', 'stroke="#4e2e14" stroke-width="8"') + circ(-30, 20, 12, '#fff') + circ(30, 20, 12, '#fff') + circ(-30, 22, 6, '#2a1a10') + circ(30, 22, 6, '#2a1a10') + stroke('M-24,52 Q0,66 24,52', '#2a1a10', 6), `translate(0,110) scale(${q})`);
    p += g(stroke('M-40,0 L-10,30 L50,-40', '#2e8b57', 22), `translate(200,290) scale(${q})`);
  }
  return g(p, `translate(${x},${y}) scale(${s}) rotate(${Math.sin(t * 1.5) * 1.5})`);
};
PROPS.scaffold = (x, y, s = 1, o = {}) => { // draped scaffold with steps and a plain wooden block (implied only)
  let p = rect(-380, -260, 760, 40, '#6b4022', 'stroke="#3a2416" stroke-width="6"') + rect(-380, -220, 760, 220, '#1f1a22', 'stroke="#0e0c12" stroke-width="6"');
  for (let i = 0; i < 7; i++) p += stroke(`M${-350 + i * 116},-220 Q${-330 + i * 116},-110 ${-350 + i * 116},0`, '#35303c', 8);
  for (let i = 0; i < 5; i++) p += rect(380 + i * 50, -220 + i * 44, 60, 44 + i * 0, '#7a4a28', 'stroke="#3a2416" stroke-width="4"');
  if (o.block !== false) p += g(rect(-90, -110, 180, 110, '#8a5a32', 'stroke="#4e2e14" stroke-width="6" rx="6"') + path('M-30,-110 Q0,-80 30,-110Z', '#4e2e14') + stroke('M-70,-70 L70,-70 M-70,-40 L60,-40', '#6b4022', 4), 'translate(0,-260)');
  if (o.straw) for (let i = 0; i < 16; i++) p += stroke(`M${-200 + i * 26},-262 l${(i % 3 - 1) * 14},-16`, '#e0b863', 5);
  return g(p, `translate(${x},${y}) scale(${s})`);
};
PROPS.raven = (x, y, s = 1, t = 0, o = {}) => {
  const hop = o.hop ? Math.abs(Math.sin(t * 4)) * -20 : 0;
  let r = path('M-90,0 Q-60,-90 20,-80 Q80,-70 90,-20 L150,10 L80,10 Q40,40 -40,30 L-130,60Z', '#1c1a22', 'stroke="#0b0a0e" stroke-width="5"');
  r += circ(70, -90, 46, '#1c1a22', 'stroke="#0b0a0e" stroke-width="5"') + path('M108,-100 L170,-82 L108,-72Z', '#3a3640') + circ(84, -98, 9, '#fff') + circ(86, -98, 4, '#0b0a0e');
  r += stroke('M-10,30 L-14,80 M20,30 L22,80', '#3a3640', 7);
  return g(r, `translate(${x},${y + hop}) scale(${o.flip ? -s : s},${s})`);
};
PROPS.tdCrowd = (t, o = {}) => { // Tudor crowd from behind: caps, coifs, hoods
  const R = rng(o.seed || 5); let s = '';
  const rows = o.rows || 2, per = o.per || 5, y0 = o.y ?? 1650;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const x = 60 + (i + (r % 2) * .5) * (W - 120) / (per - 1 + .5) + (R() - .5) * 30;
    const y = y0 + r * 150 + (R() - .5) * 20;
    const sc = (o.s ?? 1) * (1 + r * .18);
    const col = ['#5a3a28', '#2e5d8a', '#6b1a1a', '#3e5a3a', '#7a6a4a', '#4a3a5a'][Math.floor(R() * 6)];
    const hair = ['#2a1d17', '#5a3a1e', '#8a5a2b'][Math.floor(R() * 3)];
    const kind = Math.floor(R() * 3), hy = -70 + (o.bow ? 20 : 0) + Math.sin(t * 1.3 + i) * (o.still ? 0 : 3);
    let p = path('M-120,140 Q-120,10 0,0 Q120,10 120,140Z', col) + stroke('M-30,10 L0,60 L30,10', shade(col, -.25), 6);
    p += circ(0, hy, 78, hair);
    if (kind === 0) p += ell(0, hy - 48, 90, 24, '#1f1a22') + ell(0, hy - 62, 56, 22, '#1f1a22');
    else if (kind === 1) p += path(`M-82,${hy + 30} Q-90,${hy - 90} 0,${hy - 92} Q90,${hy - 90} 82,${hy + 30}Z`, '#f6f1e4', 'stroke="#cfc6b2" stroke-width="5"');
    else p += path(`M-86,${hy + 40} Q-96,${hy - 96} 0,${hy - 98} Q96,${hy - 96} 86,${hy + 40}Z`, '#6b3a2a', 'stroke="#3e1f14" stroke-width="5"');
    s += g(p, `translate(${x},${y}) scale(${sc})`);
  }
  return s;
};
PROPS.horse = (x, y, s = 1, t = 0, o = {}) => { // side view, facing right; origin = hooves; o.col, o.gallop, o.caparison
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
  if (o.caparison) { const cc = o.caparison; h += path('M-250,-330 Q0,-420 250,-330 L240,-150 Q160,-130 120,-170 Q60,-120 0,-160 Q-60,-120 -120,-170 Q-180,-130 -250,-150Z', cc, `stroke="${shade(cc, -.35)}" stroke-width="6"`) + g(circ(0, 0, 44, SG_GOLD, `stroke="${SG_GOLD_D}" stroke-width="5"`) + circ(0, 0, 18, '#c9302c'), 'translate(0,-260)'); }
  h += path('M-90,-400 Q0,-430 90,-400 L80,-330 Q0,-350 -80,-330Z', o.saddle || '#c9302c', 'stroke="#7e1a16" stroke-width="5"');
  return g(h, `translate(${x},${y + (o.gallop ? Math.abs(gal) * -14 : 0)}) scale(${o.flip ? -s : s},${s})`);
};
PROPS.yearCount = (t, t0, dur, from, to, x, y, s = 1) => { // in-scene YEAR counter (the 'day' overlay only says DAY)
  if (t < t0) return '';
  const k = Ease.out(clamp((t - t0) / dur)), n = Math.round(lerp(from, to, k)), sc = s * Ease.back(clamp((t - t0) / .3));
  return g(SG_TXT(0, -170, 64, '#FFD21F', 'YEAR', 'stroke="#2a1a10" stroke-width="16" paint-order="stroke"') + SG_TXT(0, 20, 200, '#fff', n, 'stroke="#2a1a10" stroke-width="22" paint-order="stroke"'), `translate(${x},${y}) scale(${sc})`);
};
PROPS.heart = (x, y, s = 1, k = 1) => k <= 0 ? '' : g(path('M0,30 Q-70,-20 -50,-60 Q-30,-90 0,-60 Q30,-90 50,-60 Q70,-20 0,30Z', '#e8253a', 'stroke="#8e1f1b" stroke-width="6"'), `translate(${x},${y - k * 80}) scale(${s * Ease.back(clamp(k * 3))})`, `opacity="${clamp(2 - k * 2)}"`);
PROPS.zzz = (x, y, t) => { let o = ''; for (let i = 0; i < 3; i++) { const q = ((t * .6 + i / 3) % 1); o += SG_TXT(x + q * 80, y - q * 200, 60 + i * 14, '#f8f4ea', 'Z', `opacity="${Math.sin(q * Math.PI)}" stroke="#2a1a10" stroke-width="6" paint-order="stroke"`); } return o; };
PROPS.question = (x, y, s = 1, k = 1) => k <= 0 ? '' : g(SG_TXT(0, 0, 220, '#FFD21F', '?', 'stroke="#2a1a10" stroke-width="16" paint-order="stroke"'), `translate(${x},${y}) scale(${s * Ease.back(clamp(k))})`);

PROPS.feast = (x, y, s = 1) => { // a table piled high: roast pig, pies, chicken legs
  let p = rect(-420, 0, 840, 60, '#7a4a28', 'stroke="#3e2210" stroke-width="6"') + rect(-400, 60, 30, 300, '#5e3517') + rect(370, 60, 30, 300, '#5e3517');
  p += ell(0, -10, 230, 40, '#c9ced6', 'stroke="#7d8a99" stroke-width="6"') + ell(0, -80, 180, 80, '#c8743a', 'stroke="#6b3412" stroke-width="6"') + circ(150, -110, 52, '#c8743a', 'stroke="#6b3412" stroke-width="6"') + circ(185, -95, 18, '#c9302c');
  for (const [dx, c] of [[-300, '#e8b55a'], [300, '#e8b55a']]) p += path(`M${dx - 80},0 L${dx + 80},0 L${dx + 64},-70 L${dx - 64},-70Z`, c, 'stroke="#a8702a" stroke-width="5"') + ell(dx, -70, 64, 16, '#f6d28a', 'stroke="#a8702a" stroke-width="4"');
  for (const dx of [-160, 200]) p += g(ell(0, 0, 40, 26, '#c8743a', 'stroke="#6b3412" stroke-width="5"') + stroke('M30,-10 L80,-30', '#f4ece0', 14), `translate(${dx},-60) rotate(-20)`);
  return g(p, `translate(${x},${y}) scale(${s})`);
};

// ---------- background helpers ----------
function sgRose(x, y, s = 1) { let p = ''; for (let i = 0; i < 5; i++) p += g(circ(0, -34, 30, '#c9302c', 'stroke="#7e1a16" stroke-width="4"'), `rotate(${i * 72})`); for (let i = 0; i < 5; i++) p += g(circ(0, -18, 18, '#f8f4ea', 'stroke="#cfc6b2" stroke-width="3"'), `rotate(${i * 72 + 36})`); p += circ(0, 0, 12, SG_GOLD); return g(p, `translate(${x},${y}) scale(${s})`); }
function sgLeaded(x, y, w, h, skyCol = '#9fc6e0') { // mullioned Tudor window with diamond leading
  const id = 'lw' + x + '_' + y;
  let inner = rect(-w / 2, -h, w, h, skyCol);
  for (let i = -8; i <= 8; i++) inner += stroke(`M${i * 40 - h},0 L${i * 40 + h},${-h * 2}`, '#3a2416', 3, 'opacity=".45"') + stroke(`M${i * 40 + h},0 L${i * 40 - h},${-h * 2}`, '#3a2416', 3, 'opacity=".45"');
  let s = `<defs><clipPath id="${id}"><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}"/></clipPath></defs>` + g(inner, '', `clip-path="url(#${id})"`);
  s += rect(-w / 2, -h, w, h, 'none', 'stroke="#cfc4b0" stroke-width="22"') + stroke(`M0,${-h} L0,0 M${-w / 2},${-h * .62} L${w / 2},${-h * .62}`, '#cfc4b0', 16) + rect(-w / 2 - 24, -6, w + 48, 28, '#b8ad98');
  return g(s, `translate(${x},${y})`);
}
function sgPlanks(y, col = '#8a5a32') { let s = rect(-200, y, W + 400, H - y + 300, col); for (let i = 0; i < 12; i++) s += stroke(`M${540 + (i - 6) * 60},${y} L${540 + (i - 6) * 360},${H + 200}`, shade(col, -.25), 5, 'opacity=".7"'); return s + rect(-200, y - 6, W + 400, 14, shade(col, -.4)); }
function sgLinenfold(y0, y1, col = '#7a4a28') {
  let s = rect(-200, y0, W + 400, y1 - y0, col) + rect(-200, y0, W + 400, 20, shade(col, -.3));
  for (let i = 0; i < 9; i++) { const x = -150 + i * 150; s += rect(x, y0 + 40, 120, y1 - y0 - 70, shade(col, .08), `stroke="${shade(col, -.35)}" stroke-width="5" rx="6"`); for (let k = 0; k < 3; k++) s += stroke(`M${x + 24 + k * 36},${y0 + 60} Q${x + 40 + k * 36},${y0 + 80} ${x + 24 + k * 36},${y0 + 100} L${x + 24 + k * 36},${y1 - 70} Q${x + 40 + k * 36},${y1 - 50} ${x + 24 + k * 36},${y1 - 40}`, shade(col, -.3), 5); }
  return s;
}
function sgTapestry(x, y, w, h, t = 0) {
  let s = rect(-w / 2, 0, w, h, '#3e5a3a', `stroke="${SG_GOLD}" stroke-width="16"`) + rect(-w / 2 + 30, 30, w - 60, h - 60, '#4f7048');
  for (let i = 0; i < 6; i++) s += circ(-w / 2 + 60 + i * (w - 120) / 5, h - 60, 26, '#c9302c', 'opacity=".55"');
  s += sgRose(0, h * .42, 1.6) + stroke(`M${-w / 2 - 10},-6 L${w / 2 + 10},-6`, '#5e3517', 14);
  return g(s, `translate(${x},${y}) rotate(${Math.sin(t * .8) * .4})`);
}
function sgTurret(x, y, s = 1, col = '#a8452f') { // red-brick Tudor turret with an onion cupola and a gold vane
  let p = rect(-70, -620, 140, 620, col, `stroke="${shade(col, -.35)}" stroke-width="6"`);
  for (let j = 0; j < 12; j++) p += stroke(`M-70,${-40 - j * 50} L70,${-40 - j * 50}`, shade(col, -.15), 3, 'opacity=".6"');
  p += path('M-86,-620 L86,-620 L86,-660 L-86,-660Z', '#cfc4b0', 'stroke="#8a806c" stroke-width="5"');
  p += path('M-70,-660 Q-90,-740 0,-820 Q90,-740 70,-660Z', '#5a6a7a', 'stroke="#2e3a46" stroke-width="6"') + stroke('M0,-820 L0,-900', '#3a2416', 6) + path('M0,-900 L50,-880 L0,-862Z', SG_GOLD, `stroke="${SG_GOLD_D}" stroke-width="3"`);
  p += rect(-22, -420, 44, 80, '#2e3a46', 'rx="4"') + rect(-22, -240, 44, 80, '#2e3a46', 'rx="4"');
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function sgFlag(x, y, s, t, kind = 'george') { const wv = Math.sin(t * 5) * 10; let f = stroke('M0,0 L0,-200', '#3a2416', 6); const d = `M0,-200 Q60,${-214 + wv} 120,-200 L120,-130 Q60,${-144 + wv} 0,-130Z`; f += path(d, '#f8f4ea', 'stroke="#8a806c" stroke-width="3"'); if (kind === 'george') f += path(`M48,-200 L70,-200 L70,-130 L48,-130Z M0,-176 L120,-176 L120,-154 L0,-154Z`, '#c9302c'); else f += path(`M0,-165 L120,-165 L120,-130 Q60,${-144 + wv} 0,-130Z`, '#2e8b57'); return g(f, `translate(${x},${y}) scale(${s})`); }
function sgCastleWall(y, col = '#cfc4b0', h = 260) { let s = rect(-200, y - h, W + 400, h, col, `stroke="${shade(col, -.3)}" stroke-width="6"`); for (let i = 0; i < 16; i++) s += rect(-200 + i * 100, y - h - 46, 56, 50, col, `stroke="${shade(col, -.3)}" stroke-width="5"`); for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) s += rect(-180 + i * 120 + (j % 2) * 60, y - h + 20 + j * 60, 100, 46, 'none', `stroke="${shade(col, -.2)}" stroke-width="3" opacity=".5"`); return s; }
function sgWhiteTower(x, y, s = 1) {
  const c = '#e8e2d2', d = '#a89e88';
  let p = rect(-300, -620, 600, 620, c, `stroke="${d}" stroke-width="8"`);
  for (let i = 0; i < 8; i++) p += rect(-290 + i * 76, -668, 44, 50, c, `stroke="${d}" stroke-width="5"`);
  for (const sx of [-1, 1]) { p += rect(sx * 300 - 56, -760, 112, 760, c, `stroke="${d}" stroke-width="7"`); p += path(`M${sx * 300 - 66},-760 Q${sx * 300},-900 ${sx * 300 + 66},-760Z`, '#6a7684', 'stroke="#3a4450" stroke-width="6"') + stroke(`M${sx * 300},-880 L${sx * 300},-950`, '#3a2416', 6) + path(`M${sx * 300},-950 L${sx * 300 + 44},-934 L${sx * 300},-918Z`, SG_GOLD); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) p += path(`M${-180 + i * 120 - 20},${-140 - r * 170} L${-180 + i * 120 - 20},${-200 - r * 170} Q${-180 + i * 120},${-226 - r * 170} ${-180 + i * 120 + 20},${-200 - r * 170} L${-180 + i * 120 + 20},${-140 - r * 170}Z`, '#3a3640');
  return g(p, `translate(${x},${y}) scale(${s})`);
}

// ---------- backgrounds ----------
BG.tudor_hall = (t, o = {}) => {
  const night = o.night;
  let s = rect(-200, -200, W + 400, H + 400, night ? '#6e6250' : '#e9dcc0');
  s += rect(-200, -200, W + 400, 330, '#5e3517');
  for (let i = 0; i < 7; i++) s += rect(-160 + i * 200, -200, 50, 340, '#3e2210');
  s += rect(-200, 110, W + 400, 30, '#3e2210');
  if (o.tapestry !== false) s += sgTapestry(540, 220, 520, 560, t);
  if (o.windows !== false) s += sgLeaded(110, 760, 220, 480, night ? '#2c3e6e' : '#a9d2ea') + sgLeaded(970, 760, 220, 480, night ? '#2c3e6e' : '#a9d2ea');
  s += sgLinenfold(820, 1300);
  s += sgPlanks(1300, '#9a6a3a');
  if (night) s += rect(-200, -200, W + 400, H + 400, '#0a1030', 'opacity=".35"');
  return s;
};
BG.privy = (t, o = {}) => { // the king's stool closet: green damask, one little window, velvet drapes
  let s = rect(-200, -200, W + 400, H + 400, '#2f4a3a');
  for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) s += path(`M${i * 110 - 60},${j * 100 + 50} l20,-30 l20,30 l-20,30Z`, SG_GOLD, 'opacity=".22"');
  s += sgLeaded(780, 760, 200, 360, '#a9d2ea');
  s += path('M690,760 L870,760 L1100,1300 L460,1300Z', '#fff3c4', 'opacity=".12"');
  s += rect(-200, 1100, W + 400, 200, '#5e3517') + rect(-200, 1100, W + 400, 20, '#3e2210');
  s += sgPlanks(1300, '#7a4a28');
  for (const side of [-1, 1]) { const x0 = side < 0 ? -200 : W + 200, x1 = side < 0 ? 130 : W - 130; s += path(`M${x0},-100 L${x1},-100 Q${x1 - side * 60},800 ${x1 + side * 30},1500 L${x0},1500Z`, '#9e1f2a', 'stroke="#5e0f18" stroke-width="8"'); s += stroke(`M${x1 - side * 40},-100 Q${x1 - side * 80},700 ${x1},1400`, '#6e121c', 12, 'opacity=".6"'); s += circ(x1 - side * 20, 900, 26, SG_GOLD); }
  s += rect(-200, -200, W + 400, 200, '#7e1a22') + rect(-200, -10, W + 400, 24, SG_GOLD);
  return s;
};
BG.palace_ext = (t, o = {}) => { // Greenwich: red brick, turrets, flags, the Thames
  const px = o.px || 0;
  let s = sky([[0, '#7fb8e0'], [.6, '#cfe6ef'], [1, '#f3ecd6']]);
  s += sun(860 + px * .1, 300, 130, '#ffe27a') + cloud(230 + px * .15, 330, 1, '#ffffff') + cloud(720 + px * .15, 520, .7, '#ffffff');
  const br = '#a8452f';
  s += rect(80 + px * .3, 560, 920, 700, br, `stroke="${shade(br, -.35)}" stroke-width="7"`);
  for (let j = 0; j < 13; j++) s += stroke(`M${80 + px * .3},${600 + j * 50} L${1000 + px * .3},${600 + j * 50}`, shade(br, -.15), 3, 'opacity=".5"');
  for (let i = 0; i < 12; i++) s += rect(86 + px * .3 + i * 80, 520, 44, 44, br, `stroke="${shade(br, -.35)}" stroke-width="5"`);
  for (let i = 0; i < 4; i++) s += sgLeaded(230 + px * .3 + i * 210, 900, 120, 200, '#cfe6ef');
  s += path(`M${440 + px * .3},1260 L${440 + px * .3},1080 Q${540 + px * .3},980 ${640 + px * .3},1080 L${640 + px * .3},1260Z`, '#3e2210', 'stroke="#cfc4b0" stroke-width="14"');
  s += sgTurret(120 + px * .3, 1260, 1.0) + sgTurret(960 + px * .3, 1260, 1.0) + sgTurret(540 + px * .3, 600, .6);
  s += sgFlag(120 + px * .3, 360, 1, t) + sgFlag(960 + px * .3, 360, 1, t, 'tudor') + sgFlag(540 + px * .3, 60, .8, t + 1);
  s += ground(1260, '#8cc66b', '#a3d47e');
  s += rect(-200, 1500, W + 400, 500, '#4a8cc2');
  for (let r = 0; r < 4; r++) s += stroke(`M${-200 + ((t * 40) % 120)},${1560 + r * 90} q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0`, '#cfe6f6', 7, 'opacity=".6"');
  return s;
};
BG.bedchamber = (t, o = {}) => { // night: the king's bed, the door you sleep beside
  let s = rect(-200, -200, W + 400, H + 400, '#2c2440');
  s += sgLinenfold(700, 1300, '#4a3020');
  s += sgLeaded(540, 640, 220, 380, '#1c2a55') + moon(560, 420, 50);
  s += sgPlanks(1300, '#5e3a20');
  // door (left) with a crack of candlelight
  s += rect(-60, 560, 300, 740, '#5e3517', 'stroke="#2a1a10" stroke-width="10"') + stroke('M240,570 L240,1290', '#ffcc66', 10, 'opacity=".8"') + circ(190, 960, 16, SG_GOLD);
  // four-poster (right)
  s += rect(760, 300, 30, 1000, '#3e2210') + rect(1180, 300, 30, 1000, '#3e2210') + rect(740, 280, 520, 80, '#8e1f2e', 'stroke="#4e0f18" stroke-width="6"');
  s += path('M790,360 Q840,800 800,1160 L880,1160 Q860,700 860,360Z', '#8e1f2e');
  s += rect(780, 1060, 520, 160, '#f6f1e4', 'stroke="#cfc6b2" stroke-width="6"') + rect(780, 980, 520, 120, '#8e1f2e', 'stroke="#4e0f18" stroke-width="6"');
  s += rect(-200, -200, W + 400, H + 400, '#0a1030', 'opacity=".25"');
  return s;
};
BG.chapel = (t, o = {}) => { // secret dawn wedding
  let s = rect(-200, -200, W + 400, H + 400, '#4a4458');
  for (let j = 0; j < 20; j++) for (let i = 0; i < 9; i++) s += rect(i * 150 - 120 + (j % 2) * 75, j * 80 - 40, 140, 72, 'none', 'stroke="#3a3446" stroke-width="5"');
  s += path('M380,1000 L380,520 Q540,300 700,520 L700,1000Z', '#2c3e6e', 'stroke="#cfc4b0" stroke-width="20"');
  for (const [cx, cy, c] of [[460, 640, '#c9302c'], [620, 640, '#2e6a8a'], [540, 520, SG_GOLD], [460, 820, '#2e8b57'], [620, 820, '#7e4fb0']]) s += circ(cx, cy, 50, c, 'opacity=".75"');
  s += stroke('M540,380 L540,1000 M380,730 L700,730', '#cfc4b0', 10);
  s += rect(300, 1060, 480, 240, '#f6f1e4', 'stroke="#cfc6b2" stroke-width="6"') + rect(300, 1060, 480, 40, '#8e1f2e') + stroke('M540,1120 L540,1240 M500,1160 L580,1160', SG_GOLD, 12);
  s += candle(360, 1060, t) + candle(720, 1060, t);
  s += sgPlanks(1300, '#5e4a3a');
  s += rect(-200, -200, W + 400, H + 400, '#0a1030', 'opacity=".25"');
  return s;
};
BG.tiltyard = (t, o = {}) => { // May Day joust at Greenwich
  const px = o.px || 0;
  let s = sky([[0, '#8cc4ea'], [.7, '#d8ecf4'], [1, '#f3ecd6']]);
  s += cloud(250 + px * .15, 300, 1, '#ffffff') + cloud(800 + px * .15, 420, .8, '#ffffff');
  // grandstand with striped canopy
  s += rect(-200 + px * .3, 760, W + 400, 360, '#7a4a28', 'stroke="#3e2210" stroke-width="6"');
  for (let i = 0; i < 14; i++) s += path(`M${-200 + px * .3 + i * 110},620 L${-90 + px * .3 + i * 110},620 L${-90 + px * .3 + i * 110},720 Q${-145 + px * .3 + i * 110},760 ${-200 + px * .3 + i * 110},720Z`, i % 2 ? '#2e8b57' : '#f8f4ea', 'stroke="#1e5a3a" stroke-width="4"');
  s += PROPS.tdCrowd(t, { rows: 1, per: 9, y: 880, s: .45, seed: 14 });
  for (let i = 0; i < 5; i++) s += sgFlag(-60 + px * .3 + i * 270, 620, .8, t + i, i % 2 ? 'tudor' : 'george');
  s += ground(1100, '#8cc66b', '#a3d47e');
  // tilt barrier
  s += rect(-200, 1160, W + 400, 30, '#c9302c') + rect(-200, 1190, W + 400, 20, '#f8f4ea');
  for (let i = 0; i < 9; i++) s += rect(-160 + i * 170, 1150, 20, 150, '#7a4a28');
  s += rect(-200, 1280, W + 400, 20, '#5e3517');
  return s;
};
BG.road = (t, o = {}) => { // the ride from Greenwich to London; o.scroll makes the land rush past
  const sc = o.scroll ? (t * o.scroll) : 0;
  let s = sky([[0, '#8a96ad'], [.7, '#c9cfd8'], [1, '#e6e2d6']]);
  s += cloud(((260 - sc * .1) % 1400 + 1400) % 1400 - 200, 300, 1.2, '#eef0f4') + cloud(((900 - sc * .1) % 1400 + 1400) % 1400 - 200, 480, .9, '#eef0f4');
  s += path('M-200,1000 Q200,860 600,960 Q900,1040 1280,900 L1280,1300 L-200,1300Z', '#6f9a52');
  const R = rng(4); for (let i = 0; i < 8; i++) { const x = ((i * 240 - sc * .5) % 1920 + 1920) % 1920 - 300; const col = ['#4f8a4a', '#3e7a3e'][i % 2]; s += g(rect(-18, -140, 36, 140, '#6b4022') + circ(0, -200, 110, col, `stroke="${shade(col, -.3)}" stroke-width="6"`) + circ(-60, -150, 70, col) + circ(60, -150, 70, col), `translate(${x},${1050 + R() * 40}) scale(.8)`); }
  s += ground(1180, '#8cb866', '#9cc676');
  s += rect(-200, 1500, W + 400, 200, '#c9a26b') + rect(-200, 1500, W + 400, 14, '#a8823a');
  for (let i = 0; i < 12; i++) { const x = ((i * 160 - sc) % 1920 + 1920) % 1920 - 300; s += ell(x, 1600, 30, 8, '#a8823a'); }
  return s;
};
BG.tower = (t, o = {}) => { // the Tower of London from the river
  let s = sky([[0, '#5a6478'], [.7, '#9aa2b2'], [1, '#c9c6bc']]);
  s += cloud(240, 300, 1.2, '#b8bcc6') + cloud(820, 420, 1, '#b8bcc6');
  s += sgWhiteTower(540, 1100, 1.0);
  s += sgCastleWall(1300, '#b8ad98', 240);
  s += path('M400,1300 L400,1180 Q540,1080 680,1180 L680,1300Z', '#2a2530', 'stroke="#8a806c" stroke-width="12"');
  for (let i = 0; i < 6; i++) s += stroke(`M${420 + i * 52},1180 L${420 + i * 52},1300`, '#5a5060', 8);
  s += rect(-200, 1300, W + 400, 700, '#4a6a82');
  for (let r = 0; r < 5; r++) s += stroke(`M${-200 + ((t * 30) % 120)},${1360 + r * 100} q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0 q60,-20 120,0 q60,20 120,0`, '#9ab6c8', 7, 'opacity=".5"');
  return s;
};
BG.tower_hill = (t, o = {}) => { // grey dawn, the White Tower behind, a scaffold
  let s = sky([[0, '#6a6478'], [.6, '#b8a8b0'], [1, '#e0cfc4']]);
  s += sgWhiteTower(540, 1050, .55);
  s += sgCastleWall(1120, '#a89e88', 160);
  s += ground(1120, '#7a8a62', '#8a9a72');
  if (o.scaffold !== false) s += PROPS.scaffold(o.sx ?? 540, o.sy ?? 1420, o.ss ?? 1, { straw: true });
  return s;
};
BG.tower_green = (t, o = {}) => { // inside the walls: grass, grey stone, a raven
  let s = sky([[0, '#5a5468'], [1, '#a8a0a8']]);
  s += sgWhiteTower(760, 1150, .8);
  s += sgCastleWall(1250, '#b8ad98', 300);
  s += ground(1250, '#6f8a52', '#7f9a62');
  return s;
};
BG.cell = (t, o = {}) => { // a cell in the Tower: cold stone, one barred window
  let s = rect(-200, -200, W + 400, H + 400, '#5a5664');
  for (let j = 0; j < 20; j++) for (let i = 0; i < 9; i++) s += rect(i * 150 - 120 + (j % 2) * 75, j * 80 - 40, 140, 72, '#63606e', 'stroke="#44414e" stroke-width="5" rx="6"');
  s += rect(700, 360, 220, 260, '#8aa0c0', 'stroke="#2e2c36" stroke-width="14"');
  for (let i = 1; i < 4; i++) s += stroke(`M${700 + i * 55},360 L${700 + i * 55},620`, '#2e2c36', 12);
  s += path('M700,620 L920,620 L760,1300 L420,1300Z', '#c8d6ea', 'opacity=".12"');
  s += ground(1300, '#4a4654') + rect(-200, 1300, W + 400, 14, '#2e2c36');
  s += rect(-200, -200, W + 400, H + 400, '#0a1030', 'opacity=".2"');
  return s;
};
BG.doom = (t, o = {}) => {
  let s = sky([[0, '#2a0508'], [.6, '#5a0d12'], [1, '#12030a']]);
  s += rays(540, 820, '#ff6b5a', 16, .08, t);
  s += circ(540, 820, 470, '#a8161e') + circ(540, 820, 470, '#000', 'opacity=".15"');
  return s;
};
BG.wedding2 = (t, o = {}) => { // bright palace, bunting, the new wedding
  let s = BG.tudor_hall(t, { tapestry: false });
  s += rays(540, 500, '#fff6c8', 18, .14, t);
  for (let i = 0; i < 10; i++) s += path(`M${-60 + i * 130},150 L${10 + i * 130},150 L${-25 + i * 130},220Z`, i % 2 ? '#2e8b57' : '#f8f4ea', 'stroke="#1e5a3a" stroke-width="3"');
  s += stroke('M-100,150 Q540,200 1180,150', '#5e3517', 6);
  s += sgRose(540, 520, 2.2);
  return s;
};
BG.museum = (t, o = {}) => { // dark gallery, one spotlight
  let s = rect(-200, -200, W + 400, H + 400, '#1c1820');
  s += path('M400,-200 L680,-200 L980,1500 L100,1500Z', '#fff3c4', 'opacity=".09"');
  s += rect(-200, 1300, W + 400, 700, '#2a2430') + ell(540, 1500, 420, 70, '#fff3c4', 'opacity=".1"');
  for (const x of [120, 960]) s += rect(x - 10, 1340, 20, 240, SG_GOLD_D) + circ(x, 1340, 18, SG_GOLD);
  s += stroke('M120,1380 Q540,1480 960,1380', '#8e1f2e', 16);
  return s;
};

// =====================================================================
// Cast
// =====================================================================
const NORRIS = { outfit: 'tdoublet', robe: '#2e5d8a', hair: 'short', hairColor: '#5a3a1e', beard: 'full', hat: 'bonnet', chain: true };
const KING = { outfit: 'kinggown', robe: '#c9302c', gown2: '#5a1620', hair: 'short', hairColor: '#c8642a', beard: 'full', hat: 'bonnet', jewels: true, sx: 1.12 };
const ANNE = { outfit: 'tgown', robe: '#1f1a22', stomacher: '#c9302c', hair: 'veil', hairColor: '#2a1a12', hat: 'frenchhood', pendant: 'B' };
const JANE = { outfit: 'tgown', robe: '#e8d6a8', stomacher: '#c9a050', hair: 'veil', hairColor: '#c9a050', hat: 'gable', hoodCol: '#1f1a22', veilCol: '#1f1a22' };
const DUKE_A = { outfit: 'tdoublet', robe: '#2e8b57', hair: 'short', hairColor: '#2a1a10', beard: 'full', hat: 'bonnet', hatCol: '#3a1f14', featherCol: '#e0b030' };
const DUKE_B = { outfit: 'tdoublet', robe: '#7e4fb0', hair: 'short', hairColor: '#f0ece0', beard: 'monk', hat: 'bonnet', feather: false };
const DUKE_C = { outfit: 'tdoublet', robe: '#d9822b', hair: 'short', hairColor: '#8a5a2b', hat: 'bonnet', hatCol: '#2e5d8a' };
const GUARD = { outfit: 'yeoman', hair: 'short', hairColor: '#3b2a1e', beard: 'full', hat: 'yeoman', props: ['halberd'], expr: 'neutral' };
const SAD_KING = { ...KING };

window.STORY = {
  title: 'The Royal Wiper',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: NORRIS, king: KING, anne: ANNE, jane: JANE, dukeA: DUKE_A, dukeB: DUKE_B, dukeC: DUKE_C, guard: GUARD,
    guard2: { ...GUARD, beard: null, hairColor: '#8a5a2b' },
  },
  captions: { skip: ['The Royal Wiper'], red: ['you have to live one', 'so cooked', 'velvet box', 'your head', { p: 'Groom of the Stool', all: true }, 'Gold nails', 'Day or night', 'you help', 'his poop', 'five men', 'never leaves', 'on the floor', 'three in the morning', 'No days off', 'his butt', 'marry me', 'goes quiet', 'storms off', 'my wife', 'Over and over', "I'll forgive you", 'still say no', 'the Tower', 'your thank you', 'the block', 'goes silent', "queen's turn", 'someone new', 'next morning'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Royal Wiper-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE ROYAL WIPER', halo: true, bg: '#6e1a1a', char: { ...NORRIS, expr: 'grimace', props: ['towel'] } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', pose: 'armsUp' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE POOP TASTER', char: { outfit: 'tunic', hair: 'short', expr: 'sick', pose: 'hold', props: ['bowl'] } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'dead' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'shaggy', expr: 'shocked' } },
      { label: 'THE SIN EATER', char: { outfit: 'rags', hair: 'shaggy', expr: 'worried', pose: 'hold', props: ['bowl'] } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Royal Wiper-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1600,
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => PROPS.closeStool(540, 1660, 1.5),
      actors: [{ id: 'hero', x: 540, y: 1250, s: 1.2, expr: 'grimace', pose: 'hold', props: ['towel'],
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'sick' }] }],
      front: (t) => PROPS.stink(540, 1250 - 1.2 * 560, t, 1.1),
      overlays: [{ type: 'title', lines: ['THE ROYAL', 'WIPER'], y: 1230, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're holding a towel", bg: 'privy', music: 'mischief',
      cam: { s0: 1.25, s1: 1.35, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'worried', pose: 'hold', props: ['towel'], look: 1,
        keys: [{ at: 'towel', fx: 'hop', dur: .3, amp: 20 }] }],
      sfx: [{ at: 'towel', name: 'whoosh', gain: -8 }],
    },
    { at: 'And the king of England', bg: 'privy',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => PROPS.closeStool(600, 1700, 1.05),
      actors: [
        { id: 'king', x: 600, y: 1470, s: 1.2, pose: 'seated', expr: 'smug', keys: [{ at: 'velvet box', expr: 'grimace' }, { at: 'velvet box', fx: 'shake', dur: .5, amp: 6 }] },
        { id: 'hero', x: 150, y: 1860, s: 1.3, expr: 'worried', pose: 'hold', props: ['towel'], look: 1, z: 3, keys: [{ at: 'velvet box$', expr: 'grimace' }] }],
      front: (t, lt, sh) => t > sh.R('velvet box') ? PROPS.stink(600, 1300, t, 1.1) : '',
      sfx: [{ at: 'velvet box$', name: 'squish', gain: -4 }],
    },
    { at: 'Every lord wants your job', bg: 'tudor_hall',
      cam: { s0: 1.0, s1: 1.07 },
      actors: [
        { id: 'dukeA', x: 220, y: 1800, s: 1.3, expr: 'angry', pose: 'point', hands: [[-90, -125], [180, -300]] },
        { id: 'dukeB', x: 540, y: 1760, s: 1.2, expr: 'angry', pose: 'hips', z: -1 },
        { id: 'dukeC', x: 860, y: 1800, s: 1.3, expr: 'angry', flip: true, pose: 'point', hands: [[-90, -125], [180, -300]] }],
      overlays: [{ type: 'poster', at: 'wants', lines: [['WANTED:', 'w'], ['YOUR JOB', 'r']], sizes: [110, 150], y: 110 }],
    },
    { at: 'But soon', bg: 'doom', music: 'dark',
      cam: { s0: 1.15, s1: 1.25, oy: 1000 },
      actors: [{ id: 'king', x: 540, y: 1860, s: 1.55, expr: 'smug', keys: [{ at: 'your head', expr: 'angry' }, { at: 'your head', fx: 'shake', dur: .4, amp: 10 }] }],
      shakes: [{ at: 'your head', amp: 14, dur: .3 }],
      sfx: [{ at: 'your head', name: 'boom', gain: -3 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'England, five hundred', bg: 'palace_ext', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.25, expr: 'happy', pose: 'wave' }],
      overlays: [{ type: 'location', title: 'ENGLAND', sub: '500 YEARS AGO', y: 170 }],
    },
    { at: "You're Henry Norris", bg: 'tudor_hall',
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'happy', pose: 'hips', keys: [{ at: 'Norris', fx: 'hop', dur: .35, amp: 26 }] }],
      overlays: [{ type: 'label', at: 'Henry', text: 'HENRY NORRIS', size: 110, y: 160 }],
    },
    { at: 'Groom of the Stool', bg: 'tudor_hall',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.45, expr: 'smug', pose: 'hips', keys: [{ at: 'Stool', expr: 'grimace' }, { at: 'Stool', pose: 'hold', props: ['towel'] }] }],
      overlays: [{ type: 'poster', at: 'Groom', lines: [['GROOM OF', 'w'], ['THE STOOL', 'r']], sizes: [120, 160], y: 110 }],
      sfx: [{ at: 'Stool', name: 'squish', gain: -6 }],
    },
    { at: "The king's toilet", bg: 'privy',
      cam: { s0: 1.0, s1: 1.08, oy: 1400 },
      back: (t) => rays(540, 1400, '#fff6c8', 16, .12, t),
      front: (t, lt, sh) => PROPS.closeStool(540, 1720, 1.6, { open: t > sh.R('padded') }),
      sfx: [{ at: 'padded', name: 'pop' }],
    },
    { at: 'Black velvet', bg: 'privy',
      cam: { s0: 1.5, s1: 1.62, oy: 1500 },
      front: (t) => PROPS.closeStool(540, 1720, 1.6),
      particles: [{ kind: 'sparkles', n: 18, seed: 5 }],
      sfx: [{ at: 'velvet', name: 'whoosh', gain: -8 }, { at: 'Gold nails', name: 'sparkle' }, { at: 'nails', name: 'ding', gain: -6 }],
    },
    { at: 'When he goes', bg: 'tudor_hall', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'king', x: 620, y: 1800, s: 1.35, expr: 'grimace', keys: [{ at: 0, x: 620 }, { at: 'goes', x: 1400, dur: 1.4, ease: 'in' }] },
        { id: 'hero', x: 120, y: 1840, s: 1.3, expr: 'worried', pose: 'hold', props: ['towel'], keys: [{ at: 'you go', x: 1300, dur: 1.2, ease: 'in' }, { at: 'you go', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'you go', name: 'whoosh_fast' }],
    },
    { at: 'You bring the water', bg: 'privy',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.45, expr: 'worried', pose: 'hold', props: ['basin'],
        keys: [{ at: 'the towel', props: ['towel'], pose: 'wave' }, { at: 'the towel', fx: 'hop', dur: .3, amp: 24 }] }],
      sfx: [{ at: 'water', name: 'pop', gain: -6 }, { at: 'the towel', name: 'pop_hi', gain: -6 }],
    },
    { at: 'And yes', bg: 'privy',
      cam: { s0: 1.2, s1: 1.3, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.5, expr: 'worried', pose: 'hold', props: ['towel'], keys: [{ at: 'help', expr: 'grimace' }, { at: 'help', green: .25 }] }],
      front: (t, lt, sh) => PROPS.curtains(Ease.inOut(clamp((t - sh.R('help')) / .35)), t),
      sfx: [{ at: 'help', name: 'whoosh' }, { at: 'help$+0.3', name: 'squish', gain: -2 }],
    },
    { at: 'Then you write', bg: 'tudor_hall', bgo: { tapestry: false },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 240, y: 1860, s: 1.2, expr: 'worried', pose: 'point', props: ['quill'], hands: [[-90, -125], [170, -240]], keys: [{ at: 'poop', expr: 'grimace' }] }],
      front: (t, lt, sh) => PROPS.report(690, 1060, .82, (t - sh.R('poop')) / .35, t),
      sfx: [{ at: 'write', name: 'typing', gain: -10 }, { at: 'poop', name: 'squish' }],
    },
    { at: 'The king eats like', bg: 'tudor_hall',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'king', x: 540, y: 1540, s: 1.2, expr: 'happy', chew: true, pose: 'chew', keys: [{ at: 'five men', fx: 'squash', dur: .3 }] }],
      front: (t) => PROPS.feast(540, 1660, 1.0),
      overlays: [{ type: 'label', at: 'five men', text: 'x5', size: 160, y: 170 }],
      sfx: [{ at: 'eats', name: 'squish', gain: -8 }, { at: 'men', name: 'squish', gain: -6 }],
    },
    { at: 'The smell never', bg: 'privy',
      cam: { s0: 1.35, s1: 1.45, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.55, expr: 'sick', green: .25, pose: 'cover', hands: [[-90, -125], [30, -350]], keys: [{ at: 'clothes', fx: 'shiver', dur: .6 }] }],
      front: (t) => PROPS.stink(540, 1200, t, .9) + PROPS.stink(330, 1700, t + .4, .6) + PROPS.stink(760, 1700, t + .2, .6),
      particles: [{ kind: 'flies', n: 6, cx: 540, cy: 1000, spread: 900, seed: 4 }],
      sfx: [{ at: 'smell', name: 'uhoh', gain: -8 }],
    },
    { at: 'You sleep on the floor', bg: 'bedchamber',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 360, y: 1760, s: 1.15, pose: 'seated', expr: 'sleep', hat: null, shiver: 2 }],
      front: (t) => PROPS.zzz(420, 1100, t),
      sfx: [{ at: 'floor', name: 'thud', gain: -10 }],
    },
    { at: 'If he groans', bg: 'bedchamber',
      cam: { s0: 1.15, s1: 1.2, oy: 1200 },
      actors: [{ id: 'hero', x: 360, y: 1760, s: 1.15, pose: 'seated', expr: 'sleep', hat: null,
        keys: [{ at: 'groans', expr: 'shocked' }, { at: 'you run', pose: 'armsUp', expr: 'scared' }, { at: 'you run', x: 1400, dur: .5, ease: 'in' }, { at: 'groans', fx: 'hop', dur: .3, amp: 40 }] }],
      overlays: [{ type: 'label', at: 'three', text: '3:00 AM', size: 130, y: 170 }, { type: 'bubble', at: 'groans', until: 'you run', text: 'UUUGH...', x: 820, y: 900 }],
      sfx: [{ at: 'groans', name: 'uhoh', gain: -4 }, { at: 'you run', name: 'whoosh_fast' }],
    },
    { at: 'No days off', bg: 'tudor_hall',
      cam: { s0: 1.0, s1: 1.07 },
      actors: [
        { id: 'dukeA', x: 170, y: 1780, s: 1.15, expr: 'angry', pose: 'hips', look: 1 },
        { id: 'dukeC', x: 910, y: 1780, s: 1.15, expr: 'angry', pose: 'hips', flip: true, look: -1 },
        { id: 'hero', x: 540, y: 1840, s: 1.4, expr: 'worried', pose: 'hold', props: ['towel'], thin: .2, z: 3, keys: [{ at: 'watching', look: -1, dur: .2 }, { at: 'watching', expr: 'scared' }] }],
      overlays: [{ type: 'poster', at: 'No days', lines: [['NO DAYS', 'w'], ['OFF', 'r']], y: 110 }],
      sfx: [{ at: 'watching', name: 'tick', gain: -6 }],
    },
    { at: 'Dukes bring you gifts', bg: 'tudor_hall',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'dukeA', x: 180, y: 1800, s: 1.2, expr: 'happy', pose: 'wave', props: ['goblet'], keys: [{ at: 'gifts', fx: 'hop', dur: .3, amp: 20 }] },
        { id: 'dukeB', x: 900, y: 1800, s: 1.2, expr: 'happy', flip: true, pose: 'wave', props: ['purse'], keys: [{ at: 'gifts', fx: 'hop', dur: .3, amp: 20 }] },
        { id: 'hero', x: 540, y: 1760, s: 1.3, expr: 'smug', z: -1 }],
      sfx: [{ at: 'gifts', name: 'sparkle', gain: -6 }],
    },
    { at: "You have the king's", bg: 'tudor_hall',
      cam: { s0: 1.35, s1: 1.42, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.55, expr: 'smug', pose: 'point', hands: [[-90, -125], [110, -470]], keys: [{ at: 'ear', fx: 'nod', dur: .4 }] }],
      sfx: [{ at: 'ear', name: 'pop', gain: -6 }],
    },
    { at: 'And his butt', bg: 'privy',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => PROPS.closeStool(540, 1700, 1.05),
      actors: [{ id: 'king', x: 540, y: 1470, s: 1.2, pose: 'seated', expr: 'grimace', keys: [{ at: 'butt', fx: 'shake', dur: .5, amp: 8 }] }],
      front: (t) => PROPS.stink(540, 1300, t, 1.2),
      sfx: [{ at: 'butt', name: 'squish' }],
    },
    { at: 'Then one day', bg: 'tudor_hall', music: 'mischief',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'anne', x: 330, y: 1800, s: 1.35, expr: 'happy', talk: true, look: 1, keys: [{ at: 'marry me$', talk: false }, { at: 'marry me$', expr: 'smug' }] },
        { id: 'hero', x: 780, y: 1820, s: 1.35, expr: 'neutral', look: -1, keys: [{ at: 'marry me', expr: 'shocked' }] }],
      overlays: [{ type: 'label', at: 'Anne', text: 'QUEEN ANNE', size: 110, y: 160, until: 'jokes$' }, { type: 'bubble', at: 'if the king', until: 'Everyone', text: "IF THE KING DIES,<br>YOU'D WANT ME!", x: 380, y: 820 }],
    },
    { at: 'Everyone goes quiet', bg: 'tudor_hall', music: null,
      cam: { s0: 1.1, s1: 1.14 },
      actors: [
        { id: 'dukeA', x: 180, y: 1780, s: 1.15, expr: 'shocked' },
        { id: 'dukeB', x: 900, y: 1780, s: 1.15, expr: 'shocked', flip: true },
        { id: 'hero', x: 540, y: 1840, s: 1.35, expr: 'scared', sweat: true, z: 2 }],
      sfx: [{ at: 'quiet', name: 'tick', gain: -6 }],
    },
    { at: 'At the May Day joust', bg: 'tiltyard', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'king', x: 300, y: 1780, s: 1.3, expr: 'happy', pose: 'wave', keys: [{ at: 'storms', expr: 'angry' }, { at: 'storms', pose: 'stand', flip: true }, { at: 'storms', x: -400, dur: .9, ease: 'in' }] },
        { id: 'hero', x: 780, y: 1800, s: 1.3, expr: 'happy', keys: [{ at: 'storms', expr: 'shocked' }] }],
      overlays: [{ type: 'label', at: 'May Day', text: 'MAY 1, 1536', size: 110, y: 160 }],
      sfx: [{ at: 'joust', name: 'fanfare', gain: -8 }, { at: 'storms', name: 'whoosh_fast' }],
    },
    { at: 'And he takes you', bg: 'tiltyard',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'king', x: 420, y: 1800, s: 1.3, expr: 'angry', flip: true, pose: 'point', hands: [[-90, -125], [220, -200]], keys: [{ at: 'with him', x: -300, dur: .7, ease: 'in' }] },
        { id: 'hero', x: 760, y: 1810, s: 1.3, expr: 'scared', rot: -10, keys: [{ at: 'with him', x: -100, rot: -25, dur: .7, ease: 'in' }] }],
      sfx: [{ at: 'takes', name: 'whoosh' }],
    },
    { at: 'The whole ride', bg: 'road', bgo: { scroll: 900 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'king', x: 300, y: 1450, s: .8, expr: 'angry', talk: true, look: 1 },
        { id: 'hero', x: 720, y: 1510, s: .8, expr: 'scared', look: -1 }],
      front: (t) => PROPS.horse(300, 1700, .9, t, { gallop: true, col: '#f0ece0', caparison: '#c9302c' }) + PROPS.horse(720, 1760, .9, t + .3, { gallop: true, col: '#6b3a1a', caparison: '#2e5d8a' }),
      sfx: [{ at: 'ride', name: 'dig', gain: -8 }],
    },
    { at: 'Did you sleep', bg: 'doom',
      cam: { s0: 1.25, s1: 1.38, oy: 950 },
      actors: [{ id: 'king', x: 540, y: 1880, s: 1.6, expr: 'angry', talk: true, keys: [{ at: 'wife$', talk: false }, { at: 'wife', fx: 'shake', dur: .4, amp: 8 }] }],
      overlays: [{ type: 'bubble', at: 'Did you', text: 'DID YOU SLEEP<br>WITH MY WIFE?', x: 540, y: 560 }],
      shakes: [{ at: 'wife', amp: 12, dur: .3 }],
      sfx: [{ at: 'wife', name: 'boom', gain: -4 }],
    },
    { at: 'You say no', bg: 'road', bgo: { scroll: 500 },
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1860, s: 1.5, expr: 'scared', pose: 'armsUp', keys: [{ at: 'no', fx: 'shake', dur: .5, amp: 12 }, { at: 'Over and over', fx: 'shake', dur: .9, amp: 14 }] }],
      overlays: [{ type: 'bubble', at: 'no', until: 'Over', text: 'NO!', x: 300, y: 700 }, { type: 'bubble', at: 'Over', text: 'NO! NO! NO!', x: 700, y: 640 }],
    },
    { at: 'He says, confess', bg: 'road', bgo: { scroll: 300 },
      cam: { s0: 1.3, s1: 1.4, oy: 950 },
      actors: [{ id: 'king', x: 540, y: 1880, s: 1.55, expr: 'smug', talk: true, keys: [{ at: 'forgive you$', talk: false }] }],
      overlays: [{ type: 'poster', at: 'confess', lines: [['CONFESS', 'w'], ['= FORGIVEN', 'y']], sizes: [130, 130], y: 110 }],
    },
    { at: 'You still say no', bg: 'road',
      cam: { s0: 1.35, s1: 1.45, oy: 950 },
      actors: [{ id: 'hero', x: 540, y: 1880, s: 1.55, expr: 'angry', keys: [{ at: 'no', fx: 'shake', dur: .4, amp: 10 }] }],
      sfx: [{ at: 'no', name: 'thud', gain: -4 }],
    },
    { at: 'So they take you to the Tower', bg: 'tower', trans: 'whip', music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [
        { id: 'guard', x: 250, y: 1820, s: 1.1, expr: 'neutral' },
        { id: 'hero', x: 540, y: 1840, s: 1.15, expr: 'sad', hat: null },
        { id: 'guard2', x: 830, y: 1820, s: 1.1, expr: 'neutral', flip: true }],
      front: (t) => PROPS.raven(900, 1120, .8, t, { flip: true }),
      sfx: [{ at: 'Tower', name: 'gong', gain: -6 }],
    },
    { at: 'Ten years of wiping', bg: 'cell',
      cam: { s0: 1.05, s1: 1.15, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.25, pose: 'seated', expr: 'sad', hat: null, props: [], shiver: 1 }],
      front: (t) => g(sgTowel(t), 'translate(700,1560) rotate(-70) scale(1.2)'),
      overlays: [{ type: 'label', at: 'Ten years', text: '10 YEARS', size: 130, y: 170 }],
      sfx: [{ at: 'thank you', name: 'sad', gain: -6 }],
    },
    { at: 'Two weeks later', bg: 'tower_hill',
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      actors: [{ id: 'hero', x: 1040, y: 1500, s: .7, expr: 'sad', hat: null, flip: true, keys: [{ at: 'walk', x: 820, y: 1170, dur: 1.6, ease: 'linear' }] }],
      front: (t) => PROPS.tdCrowd(t, { rows: 2, per: 5, y: 1660, s: 1.0, still: true, seed: 3 }),
      overlays: [{ type: 'label', at: 'Two weeks', text: 'MAY 17, 1536', size: 110, y: 160 }],
      sfx: [{ at: 'block', name: 'thud', gain: -6 }],
    },
    { at: 'And the crowd goes silent', bg: 'tower_hill', bgo: { scaffold: false }, music: null,
      cam: { s0: 1.0, s1: 1.1, oy: 1100 },
      front: (t) => PROPS.tdCrowd(t, { rows: 3, per: 5, y: 1300, s: 1.05, still: true, bow: true, seed: 9 }),
      back: (t) => PROPS.raven(760, 1100, .9, t, {}) ,
      sfx: [{ at: 'silent', name: 'sad', gain: -6 }],
    },
    { at: 'Two days after that', bg: 'tower_green', music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'anne', x: 380, y: 1800, s: 1.3, expr: 'sad', pose: 'pray' }],
      front: (t) => PROPS.raven(860, 1780, 1.2, t, { hop: true, flip: true }),
      sfx: [{ at: "queen's turn", name: 'gong', gain: -8 }],
    },
    { at: 'Eleven days later', bg: 'wedding2', trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'king', x: 360, y: 1800, s: 1.35, expr: 'happy', pose: 'armsUp', keys: [{ at: 'someone new', fx: 'hop', dur: .4, amp: 30 }] },
        { id: 'jane', x: 740, y: 1800, s: 1.3, expr: 'worried', look: -1, keys: [{ at: 'someone new', fx: 'hop', dur: .4, amp: 20 }] }],
      particles: [{ kind: 'petals', n: 36, seed: 12 }],
      overlays: [{ type: 'label', at: 'Eleven', text: '11 DAYS LATER', size: 110, y: 160 }],
      sfx: [{ at: 'marries', name: 'fanfare', gain: -4 }],
    },
    { at: 'And your towel', bg: 'privy',
      cam: { s0: 1.05, s1: 1.12, oy: 1400 },
      back: (t, lt, sh) => PROPS.question(540, 760, 1, (t - sh.R('towel')) / .3),
      front: (t) => PROPS.closeStool(540, 1660, 1.3) + g(sgTowel(t), 'translate(560,1760) rotate(-84) scale(1.3)'),
      sfx: [{ at: 'towel', name: 'pop' }],
    },
    { at: 'Someone else picks', bg: 'privy', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => PROPS.closeStool(700, 1760, 1.0),
      actors: [
        { id: 'king', x: 700, y: 1540, s: 1.1, pose: 'seated', expr: 'smug', keys: [{ at: 'morning', fx: 'shake', dur: .4, amp: 6 }] },
        { id: 'dukeC', x: 220, y: 1860, s: 1.25, expr: 'happy', pose: 'hold', props: ['towel'], keys: [{ at: 'picks', fx: 'hop', dur: .3, amp: 26 }, { at: 'morning', expr: 'grimace' }] }],
      front: (t, lt, sh) => t > sh.R('morning') ? PROPS.stink(700, 1370, t, .9) : '',
      overlays: [{ type: 'label', at: 'next morning', text: 'NEXT!', size: 150, y: 170 }],
      sfx: [{ at: 'picks', name: 'pop_hi' }, { at: 'morning', name: 'squish' }],
    },
    { at: 'This is based on a true story', bg: 'museum', music: 'wonder',
      cam: { s0: 1.0, s1: 1.15, oy: 1300 },
      front: (t) => PROPS.closeStool(540, 1740, 1.5),
    },
    { at: 'Just look up', bg: 'museum',
      cam: { s0: 1.2, s1: 1.35, oy: 1300 },
      front: (t, lt, sh) => PROPS.closeStool(540, 1740, 1.5, { open: t > sh.R('Stool$+0.35') }) + (t > sh.R('Stool$+0.35') ? PROPS.stink(540, 1300, t, 1) : '') + g(sgTowel(t), `translate(${lerp(820, 760, clamp((t - sh.t0) / 2))},1330) rotate(-10) scale(1.4)`),
      capY: 1050,
      overlays: [{ type: 'search', at: 'Just look', text: 'GROOM OF THE STOOL', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Stool$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
