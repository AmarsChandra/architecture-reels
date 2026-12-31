// THE WOMAN WHO CAN'T STOP (the Dancing Plague, Strasbourg, July-September 1518) — storyboard.
// Times are anchored to words in script.txt ("phrase", "phrase+0.2", "phrase$" = end of phrase,
// or a number = seconds after the shot starts). Re-timing the voice never breaks the edit.
// Tone: the absurd part is the city's "cure" (a stage and a band). The dancers are never the joke.

// =====================================================================
// Episode-specific art (late-medieval Holy Roman Empire: Strasbourg, Alsace)
// =====================================================================
const DP = {
  beam: '#4a2e1c', plaster: '#f1e4c6', roof: '#b4533a', roofD: '#7a3222',
  stone: '#cf8f80', stoneD: '#8e554b', stoneL: '#e3ab9c',
  wood: '#b07a42', woodD: '#6b4422', woodL: '#c99257',
  dress: '#2f8f8a', apron: '#f4efe2', red: '#c9302c', gold: '#f2c230',
};
const DPTXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;

// ---------- hats: linen coif, headscarf, beret, doctor's bonnet, feathered cap ----------
const _dpHat = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'coif': case 'kerchief': {
      const c = o.hatCol || (o.hat === 'coif' ? '#f6f1e4' : '#b8402a'), d = shade(c, -.25);
      let s = path(`M${-r * 1.1},${r * .3} Q${-r * 1.22},${-r * 1.12} 0,${-r * 1.2} Q${r * 1.22},${-r * 1.12} ${r * 1.1},${r * .3} Q${r * .98},${-r * .3} 0,${-r * .44} Q${-r * .98},${-r * .3} ${-r * 1.1},${r * .3}Z`, c, `stroke="${d}" stroke-width="6"`);
      s += stroke(`M${-r * .85},${-r * .45} Q0,${-r * .7} ${r * .85},${-r * .45}`, d, 4, 'opacity=".7"');
      if (o.hat === 'kerchief') s += circ(r * 1.0, -r * .55, r * .16, c, `stroke="${d}" stroke-width="5"`) + path(`M${r * 1.05},${-r * .5} Q${r * 1.4},${-r * .2} ${r * 1.3},${r * .15} Q${r * 1.15},${-r * .2} ${r * 1.0},${-r * .45}Z`, c, `stroke="${d}" stroke-width="5"`);
      else s += stroke(`M${-r * 1.0},${r * .25} Q0,${r * 1.35} ${r * 1.0},${r * .25}`, c, 9, 'opacity=".0"');
      return s;
    }
    case 'beret': { // flat floppy cap, tilted
      const c = o.hatCol || '#2b2530', d = shade(c, -.4);
      return ell(r * .12, -r * .82, r * 1.12, r * .34, c, `stroke="${d}" stroke-width="6" transform="rotate(-8)"`) + ell(r * .1, -r * .66, r * .9, r * .14, d, 'transform="rotate(-8)"')
        + (o.feather ? path(`M${r * .5},${-r * .95} Q${r * 1.5},${-r * 1.7} ${r * 1.9},${-r * 1.1} Q${r * 1.3},${-r * 1.25} ${r * .6},${-r * .8}Z`, o.feather, `stroke="${shade(o.feather, -.3)}" stroke-width="4"`) : '');
    }
    case 'docbonnet': { // physician's round red cap
      const c = o.hatCol || '#a8302b', d = shade(c, -.35);
      return path(`M${-r * .95},${-r * .42} Q${-r * 1.05},${-r * 1.45} 0,${-r * 1.42} Q${r * 1.05},${-r * 1.45} ${r * .95},${-r * .42} Q0,${-r * .62} ${-r * .95},${-r * .42}Z`, c, `stroke="${d}" stroke-width="6"`)
        + stroke(`M${-r * .4},${-r * 1.3} Q${-r * .5},${-r * .9} ${-r * .45},${-r * .55} M${r * .35},${-r * 1.32} Q${r * .45},${-r * .9} ${r * .4},${-r * .55}`, d, 4, 'opacity=".6"');
    }
    default: return _dpHat(o, r);
  }
};

// ---------- outfits: peasant frock + apron, physician's gown, councillor's fur robe, priest, jerkin ----------
OUTFITS.frock = { robe: DP.dress, belt: '#5a3a22' };
OUTFITS.docgown = { robe: '#2e2638', belt: '#1c1622' };
OUTFITS.council = { robe: '#9a2a2a', belt: '#3a1a14' };
OUTFITS.priest = { robe: '#f1ece1', belt: '#c9c1b0' };
OUTFITS.jerkin = { robe: '#7a5c3e', belt: '#3e2c1c' };
const _dpBody = body;
body = o => {
  const out = o.outfit;
  if (!['frock', 'docgown', 'council', 'priest', 'jerkin'].includes(out)) return _dpBody(o);
  const def = OUTFITS[out];
  const robe = o.robe || def.robe, top = -300, bot = -14;
  const sw = 72 * (1 - (o.thin || 0) * .22);
  let s = _dpBody({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt, sleeve: o.sleeve || (out === 'frock' ? shade(robe, .12) : robe) });
  if (out === 'frock') {
    s += path(`M-58,${top + 150} L58,${top + 150} L74,${bot - 4} L-74,${bot - 4}Z`, o.apron || DP.apron, `stroke="${shade(o.apron || DP.apron, -.2)}" stroke-width="4"`);
    s += path(`M-36,${top + 4} L36,${top + 4} L30,${top + 130} L-30,${top + 130}Z`, '#f4efe2', 'stroke="#cfc6b2" stroke-width="3"'); // chemise
    s += stroke(`M-24,${top + 30} L24,${top + 50} M-24,${top + 60} L24,${top + 80} M-24,${top + 90} L24,${top + 110} M24,${top + 30} L-24,${top + 50} M24,${top + 60} L-24,${top + 80} M24,${top + 90} L-24,${top + 110}`, '#3a2416', 3); // lacing
  }
  if (out === 'docgown') {
    s += path(`M${-sw - 6},${top + 6} Q0,${top + 70} ${sw + 6},${top + 6} L${sw - 6},${top + 50} Q0,${top + 100} ${-sw + 6},${top + 50}Z`, '#8a6a4a', 'stroke="#5a4028" stroke-width="5"'); // fur collar
    s += stroke(`M0,${top + 80} L0,${bot - 6}`, '#1c1622', 5, 'opacity=".6"');
  }
  if (out === 'council') {
    s += path(`M${-sw - 6},${top + 6} Q0,${top + 70} ${sw + 6},${top + 6} L${sw - 6},${top + 50} Q0,${top + 100} ${-sw + 6},${top + 50}Z`, '#efe6d6', 'stroke="#b8ad98" stroke-width="5"');
    for (const sx of [-1, 1]) s += rect(sx * 30 - 10, top + 60, 20, 250, '#efe6d6', 'stroke="#b8ad98" stroke-width="4"');
    s += stroke(`M-50,${top + 40} Q0,${top + 150} 50,${top + 40}`, DP.gold, 7) + circ(0, top + 140, 16, DP.gold, 'stroke="#b88a12" stroke-width="4"');
  }
  if (out === 'priest') {
    for (const sx of [-1, 1]) s += path(`M${sx * 22},${top + 2} L${sx * 40},${top + 2} L${sx * 44},${bot - 30} L${sx * 22},${bot - 30}Z`, o.stole || '#6a3f9a', `stroke="${shade(o.stole || '#6a3f9a', -.3)}" stroke-width="3"`) + stroke(`M${sx * 33 - 10},${bot - 70} L${sx * 33 + 10},${bot - 70} M${sx * 33},${bot - 80} L${sx * 33},${bot - 56}`, DP.gold, 4);
  }
  if (out === 'jerkin') {
    s += stroke(`M0,${top + 10} L0,${top + 130}`, shade(robe, -.35), 5);
    for (let i = 0; i < 4; i++) s += circ(0, top + 30 + i * 28, 6, '#d9c08a');
  }
  return s;
};

// ---------- held props: tabor drum + stick, shawm pipe, tiny loaf, red shoes, hammer ----------
function dpDrum() {
  return ell(0, -54, 70, 22, '#f1e4c6', 'stroke="#6b4422" stroke-width="5"') + path('M-70,-54 L-70,40 Q0,64 70,40 L70,-54 Q0,-32 -70,-54Z', '#b8402a', 'stroke="#6b4422" stroke-width="5"')
    + stroke('M-62,-40 L-36,44 L-10,-34 L16,50 L42,-34 L62,40', '#f2e2b8', 4) + ell(0, -54, 70, 22, '#f1e4c6', 'stroke="#6b4422" stroke-width="5"');
}
function dpShoes(red = true) {
  const c = red ? '#d23a2f' : '#5a3a22', d = shade(c, -.35);
  const shoe = x => path(`M${x - 40},0 Q${x - 44},-36 ${x - 14},-40 Q${x + 10},-44 ${x + 40},-20 Q${x + 54},0 ${x + 34},8 L${x - 34},8 Q${x - 44},8 ${x - 40},0Z`, c, `stroke="${d}" stroke-width="5"`)
    + (red ? stroke(`M${x - 4},-34 L${x - 4},-6 M${x - 16},-22 L${x + 8},-22`, '#fff6d8', 5) : '');
  return shoe(-48) + shoe(48);
}
const _dpProps = propsSvg;
propsSvg = (o, front) => {
  let s = _dpProps(o, front);
  if (!front) return s;
  const P = o.props || [], t = o.t || 0;
  const [h0, h1] = handPositions(o);
  if (P.includes('drum')) {
    s += g(dpDrum(), `translate(-40,-200) rotate(-6)`);
    s += g(stroke('M0,0 L-10,-110', '#6b4422', 10) + circ(-10, -114, 12, '#e8d6a8'), `translate(${h1[0]},${h1[1]}) rotate(${-40 + (o.playing ? Math.sin(t * 16) * 22 : 0)})`);
  }
  if (P.includes('pipe')) { // shawm from the mouth down and forward
    s += g(rect(-9, 0, 18, 170, '#7a4a22', 'rx="6" stroke="#4a2a12" stroke-width="4"') + path('M-9,165 L9,165 L34,230 L-34,230Z', '#8a5a2b', 'stroke="#4a2a12" stroke-width="5"') + [40, 80, 120].map(y => circ(0, y, 4, '#2a1608')).join(''), `translate(6,-345) rotate(-18)`);
  }
  if (P.includes('loaf')) s += g(ell(0, 0, 34, 20, '#c98a3e', 'stroke="#7a4a1a" stroke-width="5"') + stroke('M-14,-10 Q-6,2 -12,12 M6,-12 Q14,0 8,12', '#8a5a1a', 4), `translate(${h1[0]},${h1[1] - 10})`);
  if (P.includes('redshoes')) s += g(dpShoes(true), `translate(0,${-170}) scale(.75)`);
  if (P.includes('hammer')) s += g(rect(-6, -10, 12, 120, '#8a5a2b', 'rx="4"') + rect(-30, -34, 60, 28, '#5e6670', 'rx="5" stroke="#3a3f48" stroke-width="4"'), `translate(${h1[0]},${h1[1]}) rotate(${-150 + Math.sin(t * 12) * 30})`);
  if (P.includes('scroll')) s += g(rect(-60, -70, 120, 140, '#f3e4c0', 'stroke="#a8823a" stroke-width="5"') + ell(0, -70, 66, 14, '#e0c89a', 'stroke="#a8823a" stroke-width="5"') + ell(0, 70, 66, 14, '#e0c89a', 'stroke="#a8823a" stroke-width="5"') + [-40, -15, 10, 35].map(y => stroke(`M-40,${y} L40,${y}`, '#8a6a3a', 4)).join(''), `translate(0,-190)`);
  return s;
};

// ---------- dancing: any actor with dance:1 sways, hops and waves its arms (pure fn of t) ----------
const _dpCharSvg = CharSvg;
CharSvg = o => {
  if (o.playing && (o.props || []).includes('drum') && !o.hands) o = { ...o, hands: [[-100, -170], [70, -190 + Math.sin((o.t || 0) * 16) * 18]] };
  if (o.playing && (o.props || []).includes('pipe') && !o.hands) o = { ...o, hands: [[12, -250 + Math.sin((o.t || 0) * 9) * 4], [26, -200]] };
  const amt = o.dance || 0;
  if (!amt) return _dpCharSvg(o);
  const t = o.t || 0, sp = o.danceSpeed || 6.5, ph = t * sp + (o.seed || 0) * 1.3;
  const sw = Math.sin(ph);
  const hands = o.hands || [[-130 - sw * 20, -250 - 90 * Math.max(0, sw) * amt], [130 - sw * 20, -250 - 90 * Math.max(0, -sw) * amt]];
  return _dpCharSvg({ ...o, hands, y: (o.y ?? 1500) - Math.abs(Math.sin(ph)) * 34 * amt * (o.s ?? 1), rot: (o.rot || 0) + sw * 9 * amt, headRot: (o.headRot || 0) - sw * 7 * amt, noBob: true });
};

// ---------- scenery ----------
function dpWindow(x, y, w, h, glass = '#9fc6e0', shutter = null) {
  let s = '';
  if (shutter) s += rect(x - w / 2 - w * .45, y, w * .45, h, shutter, `stroke="${DP.beam}" stroke-width="5"`) + rect(x + w / 2, y, w * .45, h, shutter, `stroke="${DP.beam}" stroke-width="5"`);
  s += rect(x - w / 2, y, w, h, glass, `stroke="${DP.beam}" stroke-width="8"`);
  s += stroke(`M${x},${y} L${x},${y + h} M${x - w / 2},${y + h / 2} L${x + w / 2},${y + h / 2}`, DP.beam, 5);
  return s;
}
function timberHouse(x, y, s = 1, o = {}) {
  const w = o.w || 300, wall = o.wall || DP.plaster, roof = o.roof || DP.roof, night = o.night;
  const glass = night ? '#ffd56b' : '#9fc6e0';
  let p = '';
  const gh = 150; // ground floor height
  p += rect(-w / 2, -gh, w, gh, o.base || '#d8c4a4', `stroke="${DP.beam}" stroke-width="6"`);
  p += path(`M${-w * .12},0 L${-w * .12},${-gh * .72} Q0,${-gh * .95} ${w * .12},${-gh * .72} L${w * .12},0Z`, '#6b4422', `stroke="${DP.beam}" stroke-width="5"`);
  p += dpWindow(-w * .33, -gh * .8, w * .16, gh * .42, glass) + dpWindow(w * .33, -gh * .8, w * .16, gh * .42, glass);
  const floors = o.floors || 2, fh = 140, uw = w * 1.08;
  for (let f = 0; f < floors; f++) {
    const y0 = -gh - (f + 1) * fh, ww = uw + f * 10;
    p += rect(-ww / 2, y0, ww, fh, wall, `stroke="${DP.beam}" stroke-width="8"`);
    for (let i = 0; i <= 4; i++) p += rect(-ww / 2 + i * ww / 4 - 6, y0, 12, fh, DP.beam);
    p += rect(-ww / 2, y0 + fh - 12, ww, 14, DP.beam);
    for (const i of [0, 3]) p += stroke(`M${-ww / 2 + i * ww / 4},${y0 + fh} L${-ww / 2 + (i + 1) * ww / 4},${y0 + 10} M${-ww / 2 + i * ww / 4},${y0 + 10} L${-ww / 2 + (i + 1) * ww / 4},${y0 + fh}`, DP.beam, 8);
    for (const i of [1, 2]) p += dpWindow(-ww / 2 + (i + .5) * ww / 4, y0 + 30, ww * .15, fh * .55, glass, o.shutter);
  }
  const ty = -gh - floors * fh, tw = uw + floors * 10, rh = tw * .85;
  p += path(`M${-tw / 2},${ty} L0,${ty - rh} L${tw / 2},${ty}Z`, wall);
  p += stroke(`M0,${ty} L0,${ty - rh} M${-tw * .3},${ty - rh * .4} L${tw * .3},${ty - rh * .4} M${-tw / 2 + 20},${ty} L${-tw * .3},${ty - rh * .4} M${tw / 2 - 20},${ty} L${tw * .3},${ty - rh * .4}`, DP.beam, 9);
  p += dpWindow(-tw * .14, ty - rh * .3, tw * .12, rh * .2, glass) + dpWindow(tw * .14, ty - rh * .3, tw * .12, rh * .2, glass);
  p += stroke(`M${-tw / 2 - 30},${ty + 14} L0,${ty - rh - 22} L${tw / 2 + 30},${ty + 14}`, shade(roof, -.35), 50) + stroke(`M${-tw / 2 - 30},${ty + 14} L0,${ty - rh - 22} L${tw / 2 + 30},${ty + 14}`, roof, 36);
  p += stroke(`M${-tw / 2},${ty} L${tw / 2},${ty}`, DP.beam, 12);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function cathedral(x, y, s = 1, o = {}) { // Strasbourg's pink sandstone front, one tall spire on the north tower
  const c = o.col || DP.stone, d = DP.stoneD, l = DP.stoneL;
  let p = '';
  p += rect(-280, -950, 560, 950, c, `stroke="${d}" stroke-width="8"`);
  for (const bx of [-280, -100, 100, 280]) p += rect(bx - 18, -950, 36, 950, l, `stroke="${d}" stroke-width="4"`);
  for (let i = -8; i <= 8; i++) if (Math.abs(i) > 1) p += stroke(`M${i * 30},-880 L${i * 30},-320`, d, 3, 'opacity=".45"');
  for (const [px, pw, ph] of [[-190, 100, 250], [0, 150, 340], [190, 100, 250]]) p += path(`M${px - pw / 2},0 L${px - pw / 2},${-ph + pw / 2} Q${px},${-ph - pw * .3} ${px + pw / 2},${-ph + pw / 2} L${px + pw / 2},0Z`, '#3a2230', `stroke="${d}" stroke-width="8"`) + path(`M${px - pw / 2 - 18},${-ph + pw / 2 - 6} L${px},${-ph - pw * .75} L${px + pw / 2 + 18},${-ph + pw / 2 - 6}`, 'none', `stroke="${l}" stroke-width="10"`);
  p += circ(0, -610, 125, '#4a3266', `stroke="${d}" stroke-width="12"`);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p += stroke(`M0,-610 L${Math.cos(a) * 120},${-610 + Math.sin(a) * 120}`, l, 6) + circ(Math.cos(a + .26) * 80, -610 + Math.sin(a + .26) * 80, 16, ['#e8b04a', '#d9392f', '#5aa6d6'][i % 3]); }
  p += circ(0, -610, 32, '#e8b04a', `stroke="${l}" stroke-width="6"`);
  p += rect(-300, -990, 600, 44, d) + [...Array(12)].map((_, i) => rect(-296 + i * 50, -1016, 26, 30, d)).join('');
  p += rect(-270, -1400, 190, 410, c, `stroke="${d}" stroke-width="8"`);
  for (const wx of [-235, -150]) p += path(`M${wx - 22},-1040 L${wx - 22},-1290 Q${wx + 12},-1330 ${wx + 46},-1290 L${wx + 46},-1040Z`, '#3a2230', `stroke="${l}" stroke-width="5"`);
  p += path('M-280,-1400 L-175,-1960 L-70,-1400Z', c, `stroke="${d}" stroke-width="8"`);
  for (let k = 1; k < 7; k++) { const yy = -1400 - k * 78, hw = 105 * (1 - k / 7.2); p += stroke(`M${-175 - hw},${yy} L${-175 + hw},${yy}`, d, 4) + circ(-175 - hw - 4, yy, 8, l) + circ(-175 + hw + 4, yy, 8, l); }
  p += stroke('M-175,-1960 L-175,-2020 M-192,-1998 L-158,-1998', d, 7);
  p += rect(80, -1080, 190, 90, c, `stroke="${d}" stroke-width="6"`) + path('M100,-1080 L175,-1140 L250,-1080Z', d);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function cobbles(y0, col = '#a89a88', dark = '#7e7264') {
  let s = rect(-200, y0, W + 400, H - y0 + 300, col);
  let row = 0;
  for (let y = y0 + 16, h = 18; y < H + 60; y += h + 6, h *= 1.12, row++) {
    const w = h * 2.4;
    for (let x = -200 + (row % 2) * w * .5; x < W + 200; x += w + 6) s += rect(x, y, w, h, row % 3 ? shade(col, .06) : shade(col, -.04), `rx="${h * .4}" stroke="${dark}" stroke-width="3"`);
  }
  return s;
}
function bunting(x0, x1, y, sag, t, n = 12) {
  let s = stroke(`M${x0},${y} Q${(x0 + x1) / 2},${y + sag * 2} ${x1},${y}`, '#4a2e1c', 4);
  for (let i = 1; i < n; i++) {
    const k = i / n, bx = lerp(x0, x1, k), by = y + 4 * sag * k * (1 - k) + 2, sw = Math.sin(t * 3 + i) * 4;
    s += path(`M${bx - 20},${by} L${bx + 20},${by} L${bx + sw},${by + 46}Z`, ['#d9392f', '#f2c230', '#2f8f8a', '#f4efe2'][i % 4], 'stroke="#4a2e1c" stroke-width="3"');
  }
  return s;
}
function stageDeck(y = 1500, o = {}) { // wooden platform: actors stand at y
  let s = rect(-200, y, W + 400, 240, DP.woodD) + rect(-200, y, W + 400, 26, DP.woodL, `stroke="${DP.woodD}" stroke-width="5"`);
  for (let i = 0; i < 12; i++) s += stroke(`M${-160 + i * 120},${y + 26} L${-160 + i * 120},${y + 240}`, '#4a2e18', 6);
  for (let i = 0; i < 3; i++) s += stroke(`M-200,${y + 90 + i * 60} L${W + 200},${y + 90 + i * 60}`, '#5a3a20', 5, 'opacity=".7"');
  if (o.blood) for (const [bx, r] of [[300, 18], [420, 12], [640, 16], [760, 10], [540, 9]]) s += ell(bx, y + 12, r * 1.8, r * .5, '#a8201c', `opacity="${o.blood * .85}"`);
  return s;
}
function squareScene(t, o = {}) {
  const px = o.px || 0, nk = o.night || 0, dusk = o.dusk;
  let s = sky(dusk ? [[0, '#5a3a7a'], [.5, '#e8865a'], [1, '#f6c27a']] : [[0, '#7fb8e0'], [.6, '#cfe6ef'], [1, '#f2ead6']]);
  s += dusk ? sun(760 + px * .1, 760, 170, '#f6603a') : sun(820 + px * .1, 300, 120, '#ffe27a');
  if (!dusk) s += cloud(240 + px * .15, 380, .9, '#ffffff') + cloud(860 + px * .15, 560, .7, '#ffffff');
  if (nk > 0) {
    s += g(sky([[0, '#0f1633'], [1, '#2c3d6e']]) + moon(820, 320, 90) + [...Array(40)].map((_, i) => circ((i * 211) % W, (i * 137) % 900, 3, '#fff', `opacity="${.4 + .4 * Math.abs(Math.sin(t * 2 + i))}"`)).join(''), '', `opacity="${nk}"`);
  }
  s += cathedral(540 + px * .2, 1180, .56);
  s += timberHouse(-20 + px * .5, 1230, .72, { night: nk > .5, roof: '#a8503a', shutter: '#2e6b5a' }) + timberHouse(1100 + px * .5, 1230, .72, { night: nk > .5, wall: '#efd9b0', roof: '#8e4a32', shutter: '#3f6fb5' });
  s += timberHouse(200 + px * .55, 1290, .62, { night: nk > .5, wall: '#f4e8cf', floors: 1, shutter: '#b8402a' }) + timberHouse(880 + px * .55, 1290, .62, { night: nk > .5, wall: '#e8d2a8', floors: 1, roof: '#b4533a' });
  s += cobbles(1280, nk > .5 ? '#6a6478' : '#b0a08a', nk > .5 ? '#4a4458' : '#8a7a66');
  if (nk > 0 && nk < 1) s += rect(-200, -200, W + 400, H + 400, '#0f1633', `opacity="${nk * .25}"`);
  if (nk >= 1) s += rect(-200, -200, W + 400, H + 400, '#0f1633', 'opacity=".25"');
  if (o.bunting !== false && o.stage) s += bunting(-40, 1120, 1080, 60, t);
  if (o.stage) s += stageDeck(o.stageY ?? 1500, { blood: o.blood });
  return s;
}
BG.blank = () => '';
BG.str_square = (t, o = {}) => squareScene(t, o);
BG.str_street = (t, o = {}) => { // houses face us across a cobbled street; spire peeks over; optional canal
  const px = o.px || 0, night = o.night;
  let s = sky(night ? [[0, '#0f1633'], [1, '#2c3d6e']] : o.dusk ? [[0, '#6a4a8a'], [.55, '#ee9a6a'], [1, '#f8d49a']] : [[0, '#86c0e6'], [.6, '#d6ebf2'], [1, '#f4ecd8']]);
  if (night) s += moon(820, 300, 90); else s += sun(160 + px * .1, 330, 110, o.dusk ? '#f6603a' : '#ffe27a');
  if (!night) s += cloud(760 + px * .15, 300, .8, '#fff');
  s += cathedral(560 + px * .15, 1260, .5, {});
  const cols = [['#f1e4c6', '#b4533a', '#2e6b5a'], ['#efd2a6', '#8e4a32', '#3f6fb5'], ['#f6ead4', '#a8503a', '#b8402a'], ['#e8cfa0', '#b4533a', '#2e6b5a'], ['#f3dcc0', '#7a3a2a', '#3f6fb5']];
  [[-60, 1.0, 2], [230, .9, 3], [800, .9, 3], [1110, 1.0, 2]].forEach(([hx, hs, fl], i) => { const [w, r, sh] = cols[i]; s += timberHouse(hx + px * .5, o.river ? 1180 : 1260, .62 * hs, { wall: w, roof: r, shutter: sh, floors: fl, night }); });
  if (o.river) {
    s += rect(-200, 1180, W + 400, 130, night ? '#2a4a6a' : '#4a8cc2') + [...Array(8)].map((_, i) => stroke(`M${(i * 160 + t * 40) % 1300 - 120},${1215 + (i % 3) * 30} l70,0`, '#cfe6f6', 5, 'opacity=".6"')).join('');
    s += rect(-200, 1300, W + 400, 30, '#8a7a66');
  }
  s += cobbles(o.river ? 1320 : 1260, night ? '#6a6478' : '#b0a08a', night ? '#4a4458' : '#8a7a66');
  if (night) s += rect(-200, -200, W + 400, H + 400, '#0f1633', 'opacity=".22"');
  return s;
};
BG.str_room = (t, o = {}) => { // timber-framed room: window, table, door on the right
  let s = rect(-200, -200, W + 400, H + 400, '#e9d9b8');
  for (let i = 0; i < 6; i++) s += rect(-60 + i * 240, -200, 34, 1500, DP.beam);
  s += rect(-200, 380, W + 400, 30, DP.beam) + rect(-200, 1000, W + 400, 30, DP.beam);
  s += stroke('M-26,410 L206,1000 M206,410 L-26,1000', DP.beam, 22);
  s += rect(360, 520, 300, 360, o.night ? '#24305a' : '#bfe0f0', `stroke="${DP.beam}" stroke-width="18"`);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) s += path(`M${360 + i * 50 + 25},${520 + j * 52} l25,26 l-25,26 l-25,-26z`, 'none', 'stroke="#6a6a6a" stroke-width="3" opacity=".6"');
  if (!o.night) s += path('M360,880 L660,880 L860,1400 L260,1400Z', '#fff6c8', 'opacity=".18"');
  s += rect(800, 560, 240, 740, '#6b4422', `stroke="${DP.beam}" stroke-width="12"`) + [0, 1, 2].map(i => stroke(`M${840 + i * 80},560 L${840 + i * 80},1300`, '#4a2e18', 5)).join('') + circ(830, 940, 12, '#2a1a10');
  if (o.doorOpen) s += rect(812, 572, 216, 716, '#f4d9a0') + path('M812,572 L700,620 L700,1250 L812,1288Z', '#6b4422', `stroke="${DP.beam}" stroke-width="8"`);
  s += ground(1300, '#8a5a32') + stroke('M-200,1300 L1280,1300', '#5e3517', 12);
  for (let i = 0; i < 8; i++) s += stroke(`M${-100 + i * 180},1300 L${-400 + i * 260},1920`, '#6b4422', 5, 'opacity=".6"');
  if (o.table !== false) s += rect(-40, 1180, 300, 26, '#8a5a2b', `stroke="${DP.beam}" stroke-width="5"`) + rect(-20, 1206, 24, 160, '#6b4422') + rect(214, 1206, 24, 160, '#6b4422') + path('M70,1180 Q110,1130 150,1180Z', '#c98a3e', 'stroke="#7a4a1a" stroke-width="4"');
  return s;
};
BG.vosges = (t, o = {}) => { // rolling green hills, a road winding up to a small chapel (Saverne)
  let s = sky([[0, '#8fc3e6'], [.6, '#f2e2c4'], [1, '#f6d8a8']]);
  s += sun(240, 420, 120, '#fff0a8');
  s += path('M-200,900 Q120,640 420,820 Q700,600 1000,780 Q1150,700 1280,760 L1280,1300 L-200,1300Z', '#7fa08a');
  s += path('M-200,1050 Q200,860 560,980 Q860,1080 1280,920 L1280,1400 L-200,1400Z', '#6faa5a');
  s += treeRow(1000, .55, ['#2f6b4f', '#3c7a58'], null, 6, 12);
  const cx = 760, cy = 840;
  s += g(rect(-110, -170, 220, 170, '#efe6d2', `stroke="#8a7a5a" stroke-width="6"`) + path('M-130,-170 L0,-260 L130,-170Z', '#8e4a32', 'stroke="#5e2a1a" stroke-width="6"') + rect(-26, -330, 52, 90, '#efe6d2', 'stroke="#8a7a5a" stroke-width="5"') + path('M-34,-330 L0,-380 L34,-330Z', '#8e4a32') + stroke('M0,-380 L0,-430 M-16,-414 L16,-414', '#5e2a1a', 6) + path('M-26,0 L-26,-70 Q0,-100 26,-70 L26,0Z', '#5e3517') + circ(-60, -110, 18, '#ffd56b', 'stroke="#8a7a5a" stroke-width="4"') + circ(60, -110, 18, '#ffd56b', 'stroke="#8a7a5a" stroke-width="4"'), `translate(${cx},${cy}) scale(.9)`);
  s += path('M760,850 Q600,950 700,1050 Q820,1150 560,1280 Q300,1400 420,1920 L700,1920 Q560,1420 800,1300 Q1000,1180 820,1060 Q740,960 790,850Z', '#e3cf9a');
  s += ground(1300, '#7fbf62', '#93cc74');
  s += path('M420,1300 Q330,1500 380,1920 L760,1920 Q640,1560 720,1300Z', '#e3cf9a');
  return s;
};
BG.chapel = (t, o = {}) => { // stone chapel: stained glass, altar, candles
  let s = rect(-200, -200, W + 400, H + 400, '#a8907a');
  for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) s += rect(i * 160 - 120 + (j % 2) * 80, j * 90 - 40, 150, 82, (i + j) % 3 ? '#b49c84' : '#a08870', 'rx="8" stroke="#7a6450" stroke-width="5"');
  const win = 'M380,1000 L380,520 Q540,300 700,520 L700,1000Z';
  s += path(win, '#2a3a6a', 'stroke="#5e4a3a" stroke-width="22"');
  const panes = ['#d9392f', '#2f6fb5', '#f2c230', '#2e8b57', '#7e4fb0'];
  for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const x = 400 + i * 72, y = 560 + j * 72; if (y < 600 && (i === 0 || i === 3)) continue; s += rect(x, y, 66, 66, panes[(i + j * 2) % 5], 'stroke="#2a1a10" stroke-width="5" opacity=".9"'); }
  s += stroke('M540,470 L540,1000 M380,780 L700,780', '#2a1a10', 10);
  s += path('M380,1000 L700,1000 L900,1500 L180,1500Z', '#fff2c4', 'opacity=".12"');
  s += ground(1320, '#7a6a5a') + stroke('M-200,1320 L1280,1320', '#4a3e34', 10);
  for (let i = 0; i < 6; i++) s += stroke(`M-200,${1400 + i * 110} L1280,${1400 + i * 110}`, '#5e5246', 5);
  s += rect(260, 1080, 560, 240, '#f4efe2', 'stroke="#b8ad98" stroke-width="6"') + rect(260, 1080, 560, 50, DP.red) + stroke('M540,1150 L540,1270 M500,1190 L580,1190', DP.gold, 12);
  s += candle(320, 1080, t) + candle(760, 1080, t);
  return s;
};
BG.boards = (t, o = {}) => { // close-up of the stage boards (feet shots)
  let s = rect(-200, -200, W + 400, H + 400, o.night ? '#4a3626' : '#8a5a32');
  for (let i = 0; i < 16; i++) s += rect(-200, -200 + i * 140, W + 400, 130, i % 2 ? (o.night ? '#56402c' : '#9a6638') : (o.night ? '#4e3a28' : '#94603a'), `stroke="${o.night ? '#2e2016' : '#5e3517'}" stroke-width="6"`);
  for (let i = 0; i < 30; i++) s += circ((i * 173) % W, 40 + (i * 311) % 1880, 7, '#4a2e18');
  if (o.room) s = rect(-200, -200, W + 400, H + 400, '#8a5a32') + [...Array(9)].map((_, i) => stroke(`M${-100 + i * 160},-200 L${-160 + i * 180},2200`, '#6b4422', 6)).join('');
  return s;
};
BG.today = (t, o = {}) => { // Strasbourg today: same cathedral, tram wires, modern street
  let s = sky([[0, '#7fb8e0'], [1, '#e6f1f2']]);
  s += sun(840, 300, 110, '#fff1a0');
  s += cathedral(540, 1240, .56);
  s += timberHouse(40, 1270, .65, { wall: '#f1e4c6', roof: '#b4533a', shutter: '#2e6b5a' }) + timberHouse(1040, 1270, .65, { wall: '#efd2a6', roof: '#8e4a32', shutter: '#3f6fb5' });
  s += stroke('M-200,840 L1280,800 M-200,880 L1280,850', '#3a3a3a', 3);
  s += ground(1260, '#b9b4aa') + rect(-200, 1440, W + 400, 30, '#8a857c');
  return s;
};

// ---------- props ----------
PROPS.cart = (x, y, s = 1, t = 0, o = {}) => { // two-wheeled wooden cart, origin = ground at centre
  const roll = o.roll || 0;
  const wheel = wx => g(circ(0, 0, 90, 'none', `stroke="${DP.woodD}" stroke-width="16"`) + [0, 1, 2, 3, 4, 5].map(i => stroke(`M0,0 L${Math.cos(i * Math.PI / 3) * 86},${Math.sin(i * Math.PI / 3) * 86}`, DP.woodD, 8)).join('') + circ(0, 0, 18, '#4a2e18'), `translate(${wx},-90) rotate(${roll})`);
  let p = rect(-260, -240, 520, 40, DP.wood, `stroke="${DP.woodD}" stroke-width="6"`) + rect(-260, -320, 520, 22, DP.woodL, `stroke="${DP.woodD}" stroke-width="5"`);
  for (const sx of [-250, -80, 80, 240]) p += rect(sx - 8, -320, 16, 100, DP.woodD);
  p += stroke('M260,-220 L470,-170 M260,-250 L470,-200', DP.woodD, 14);
  return g(p + (o.wheelsFront !== false ? wheel(-150) + wheel(150) : ''), `translate(${x},${y}) scale(${s})`);
};
PROPS.cartWheels = (x, y, s = 1, roll = 0) => g([-150, 150].map(wx => g(circ(0, 0, 90, 'none', `stroke="${DP.woodD}" stroke-width="16"`) + [0, 1, 2, 3, 4, 5].map(i => stroke(`M0,0 L${Math.cos(i * Math.PI / 3) * 86},${Math.sin(i * Math.PI / 3) * 86}`, DP.woodD, 8)).join('') + circ(0, 0, 18, '#4a2e18'), `translate(${wx},-90) rotate(${roll})`)).join(''), `translate(${x},${y}) scale(${s})`);
function tinyDancer(x, y, s, t, seed, o = {}) { // far-away dancer: peg body, waving arms
  const R = rng(seed * 7 + 3); const col = ['#2f8f8a', '#b8402a', '#7a5c3e', '#3f6fb5', '#7e4fb0', '#c98a3e', '#5a7a3a'][Math.floor(R() * 7)];
  const ph = t * (5.5 + R() * 2.5) + seed * 1.9, sw = Math.sin(ph), still = o.still;
  const hop = still ? 0 : Math.abs(sw) * 16;
  let p = path('M-32,0 L-20,-96 Q0,-104 20,-96 L32,0Z', col, `stroke="${shade(col, -.35)}" stroke-width="5"`);
  const a1 = still ? 40 : -60 - sw * 50, a2 = still ? 40 : -60 + sw * 50;
  p += stroke(`M-16,-86 L${-16 - Math.cos(a1 * Math.PI / 180) * 46},${-86 + Math.sin(a1 * Math.PI / 180) * 46}`, shade(col, -.1), 11) + stroke(`M16,-86 L${16 + Math.cos(a2 * Math.PI / 180) * 46},${-86 + Math.sin(a2 * Math.PI / 180) * 46}`, shade(col, -.1), 11);
  p += circ(0, -130, 34, '#d9ae7f', 'stroke="#a07850" stroke-width="4"') + circ(-11, -132, 4, '#2a1a10') + circ(11, -132, 4, '#2a1a10');
  const hk = Math.floor(R() * 3);
  if (hk === 0) p += path('M-36,-124 Q-40,-170 0,-172 Q40,-170 36,-124 Q20,-150 0,-152 Q-20,-150 -36,-124Z', '#f6f1e4', 'stroke="#cfc6b2" stroke-width="3"');
  else if (hk === 1) p += ell(4, -160, 38, 12, '#2b2530');
  else p += path('M-34,-126 Q-34,-168 0,-166 Q34,-168 34,-126 Q16,-146 0,-148 Q-16,-146 -34,-126Z', ['#5a3a22', '#c9a050', '#2a1d17'][seed % 3]);
  return g(p, `translate(${x},${y - hop * s}) rotate(${still ? 0 : sw * 8}) scale(${s})`);
}
function dancerField(t, o = {}) { // rows of tiny dancers, back to front
  let s = ''; const rows = o.rows || 5, y0 = o.y0 ?? 1350, y1 = o.y1 ?? 1800, n0 = o.n0 ?? 14, k0 = o.k0 ?? .45, k1 = o.k1 ?? 1.0;
  for (let r = 0; r < rows; r++) {
    const q = rows === 1 ? 1 : r / (rows - 1), y = lerp(y0, y1, q), sc = lerp(k0, k1, q), n = Math.round(n0 * lerp(1.3, .7, q));
    for (let i = 0; i < n; i++) { const seed = r * 31 + i; if (o.fill !== undefined && rng(seed + 99)() > o.fill) continue; s += tinyDancer(-40 + (i + (r % 2) * .5) * (W + 80) / n, y + (rng(seed)() - .5) * 20, sc, t, seed, o); }
  }
  return s;
}
function euroCrowd(t, o = {}) { // backs of heads: coifs, berets, bare heads
  const R = rng(o.seed || 5); let s = '';
  const rows = o.rows || 2, per = o.per || 5, y0 = o.y ?? 1650;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const x = 60 + (i + (r % 2) * .5) * (W - 120) / (per - 1 + .5) + (R() - .5) * 30;
    const y = y0 + r * 150 + (R() - .5) * 20, sc = (o.s ?? 1) * (1 + r * .18);
    const col = ['#2f8f8a', '#7a5c3e', '#b8402a', '#3f6fb5', '#6b5a44', '#c98a3e'][Math.floor(R() * 6)];
    const hair = ['#5a3a22', '#2a1d17', '#c9a050', '#3b2a1e'][Math.floor(R() * 4)];
    const sway = o.dance ? Math.sin(t * 6.5 + i * 1.3 + r) * 10 : 0, hop = o.dance ? Math.abs(Math.sin(t * 6.5 + i * 1.3 + r)) * 26 : 0;
    let p = path('M-120,140 Q-120,10 0,0 Q120,10 120,140Z', col) + stroke('M-30,10 L0,60 L30,10', shade(col, -.25), 6);
    p += circ(0, -70, 78, hair);
    const hk = Math.floor(R() * 3);
    if (hk === 0) p += path('M-84,-40 Q-92,-160 0,-162 Q92,-160 84,-40 Q40,-60 0,-58 Q-40,-60 -84,-40Z', '#f6f1e4', 'stroke="#cfc6b2" stroke-width="5"');
    else if (hk === 1) p += ell(6, -138, 92, 28, '#2b2530', 'transform="rotate(-6)"');
    if (o.dance) p += stroke(`M-100,60 L${-150},${-60 - sway * 4}`, col, 34) + stroke(`M100,60 L150,${-60 + sway * 4}`, col, 34);
    s += g(p, `translate(${x},${y - hop}) rotate(${sway}) scale(${sc})`);
  }
  return s;
}
function feetClose(t, o = {}) { // hem + two wooden peg legs + shoes on boards (cartoon, no gore)
  const mode = o.mode || 'still', k = o.k ?? 1, sp = o.speed || 12;
  let s = '';
  const legs = [[400, 0], [680, Math.PI]];
  if (o.blood) for (const [bx, by, r] of [[300, 1560, 26], [520, 1600, 18], [800, 1570, 24], [660, 1640, 12], [440, 1650, 10]]) s += ell(bx, by, r * 1.7, r * .6, '#a8201c', `opacity="${o.blood * .9}"`);
  legs.forEach(([lx, phs], i) => {
    let lift = 0, rot = 0;
    if (mode === 'tap' && i === 0) { lift = Math.max(0, Math.sin(t * sp)) * 34 * k; rot = -Math.max(0, Math.sin(t * sp)) * 10 * k; }
    if (mode === 'tap' && i === 1) { lift = Math.max(0, Math.sin(t * sp * .5 + 2)) * 18 * k * (o.both ? 1 : 0); }
    if (mode === 'dance') { lift = Math.max(0, Math.sin(t * sp + phs)) * 120 * k; rot = Math.sin(t * sp + phs) * 8 * k; }
    const shoeCol = o.red ? '#d23a2f' : '#5a3a22';
    let L = rect(-36, 700, 72, 820, '#d9ae7f', 'stroke="#a07850" stroke-width="6" rx="30"') + stroke('M-10,760 Q-20,1100 -6,1480', '#b88a5e', 5, 'opacity=".6"');
    L += path('M-80,1480 Q-90,1410 -30,1400 L40,1400 Q120,1420 150,1490 Q160,1540 110,1545 L-70,1545 Q-92,1540 -80,1480Z', shoeCol, `stroke="${shade(shoeCol, -.4)}" stroke-width="8"`);
    if (o.red) L += stroke('M30,1420 L30,1500 M0,1455 L60,1455', '#fff6d8', 9);
    if (o.worn && !o.red) L += ell(100, 1500, 22, 14, '#d9ae7f', 'stroke="#3a2416" stroke-width="5"') + stroke('M-40,1440 L-10,1470', '#3a2416', 5);
    if (o.blood && !o.red) L += ell(60, 1530, 30, 10, '#a8201c', `opacity="${o.blood * .8}"`);
    s += g(L, `translate(${lx},${-lift}) rotate(${rot} 0 1545)`);
  });
  const hemSw = mode === 'dance' ? Math.sin(t * sp) * 20 * k : 0;
  s += path(`M-200,-200 L1280,-200 L1280,760 Q${1040 + hemSw},${820} 900,780 Q${760 + hemSw},840 620,790 Q${480 + hemSw},846 340,790 Q${200 + hemSw},836 60,786 Q-80,820 -200,770Z`, o.dress || DP.dress, `stroke="${shade(o.dress || DP.dress, -.35)}" stroke-width="10"`);
  s += path(`M240,-200 L840,-200 L860,770 Q${700 + hemSw},820 540,800 Q${380 + hemSw},826 220,780Z`, DP.apron, 'stroke="#cfc6b2" stroke-width="8"');
  return s;
}

// ---------- title card: 3-word titles need smaller type (same look as the engine's title) ----------
const _dpTitle = OVERLAY.title;
OVERLAY.title = (o, t) => {
  if (!o.sizes) return _dpTitle(o, t);
  const op = fadeOut(t, o.t1, .2); if (op <= 0 || t < o.t0) return '';
  const k = clamp((t - o.t0) / .25); const s = lerp(2.2, 1, Ease.out(k));
  return `<div class="title" style="top:${o.y ?? 1170}px;transform:translateX(-50%) scale(${s});opacity:${op * clamp(k * 3)}"><div style="font-size:${o.sizes[0]}px">${o.lines[0]}</div><div class="red" style="font-size:${o.sizes[1]}px">${o.lines[1] || ''}</div></div>`;
};

// =====================================================================
// Cast
// =====================================================================
const HERO = { outfit: 'frock', hair: 'bob', hairColor: '#6b4022', hat: 'coif', robe: DP.dress, belt: '#5a3a22' };
const TROFFEA = { outfit: 'frock', hair: 'bob', hairColor: '#a8502a', hat: 'kerchief', hatCol: '#b8402a', robe: '#8a5a8a', apron: '#efe6d2', belt: '#4a2e3a' };
const HUSB = { outfit: 'jerkin', hair: 'short', hairColor: '#4a3020', beard: 'full', hat: 'beret', hatCol: '#5a3a22', robe: '#6b7a3e' };
const DOC = { outfit: 'docgown', hair: 'short', hairColor: '#8a8a8a', beard: 'full', hat: 'docbonnet' };
const STRONG = { outfit: 'jerkin', hair: 'short', hairColor: '#2a1d17', beard: 'full', robe: '#7a5c3e', sx: 1.15 };
const DRUMMER = { outfit: 'jerkin', hair: 'short', hairColor: '#c9a050', hat: 'beret', hatCol: '#b8302b', feather: '#f4efe2', robe: '#f2c230', props: ['drum'], playing: true };
const PIPER = { outfit: 'jerkin', hair: 'curly', hairColor: '#3b2a1e', hat: 'beret', hatCol: '#2f6b5a', feather: '#d9392f', robe: '#c2342b', props: ['pipe'], playing: true };

window.STORY = {
  title: "The Woman Who Can't Stop",
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO, troffea: TROFFEA, husb: HUSB, doc: DOC, doc2: { ...DOC, beard: null, hair: 'bald', hatCol: '#2e2638' },
    strongA: STRONG, strongB: { ...STRONG, hairColor: '#6b4022', robe: '#5a6a3a' },
    drummer: DRUMMER, piper: PIPER,
    council: { outfit: 'council', hair: 'short', hairColor: '#e8e2d6', beard: 'full', hairColorB: '#e8e2d6', hat: 'beret', hatCol: '#1d1a22' },
    priest: { outfit: 'priest', hair: 'short', hairColor: '#9a9a9a' },
    villA: { outfit: 'frock', hair: 'bob', hairColor: '#c9a050', hat: 'coif', robe: '#7a5c3e', thin: .35 },
    villB: { outfit: 'jerkin', hair: 'short', hairColor: '#2a1d17', beard: 'full', robe: '#6b5a44', thin: .35 },
    prof: { outfit: 'suit', hair: 'short', hairColor: '#5a5a5a', expr: 'worried' },
    prof2: { outfit: 'dress', hair: 'bob', hairColor: '#2a1d17', robe: '#3f6fb5', pattern: 'none', collar: '#f4efe2' },
  },
  captions: {
    skip: ["The Woman Who Can't Stop"],
    red: ['you have to live one', 'so cooked', 'Nobody can stop', 'starts to dance', "She can't", 'thirty more', "your feet don't care", 'More dancing', 'hold you up', 'never get up', 'keeps playing', 'four hundred', 'ban the music', 'red shoes', 'nobody agrees why', 'check your feet', 'Dancing Plague'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: "The Woman Who Can't Stop-0.35",
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: "THE WOMAN WHO CAN'T STOP", halo: true, bg: '#6e1a1a', char: { ...HERO, pose: 'armsUp', expr: 'scared' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', hat: 'crown', expr: 'smug', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'curly', expr: 'shocked', robe: '#7e57c2' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', expr: 'dead', beard: 'full' } },
      { label: 'THE SNOW EATER', char: { outfit: 'tunic', hair: 'bob', expr: 'happy', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: "The Woman Who Can't Stop-0.35", bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1130, s: 1.1, expr: 'scared', dance: 1, keys: [{ at: 'cooked', expr: 'grimace' }, { at: 'cooked', fx: 'shake', dur: .5, amp: 18 }] }],
      overlays: [{ type: 'title', lines: ['THE WOMAN', "WHO CAN'T STOP"], sizes: [128, 96], y: 1190, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're dancing on a stage", bg: 'str_square', bgo: { stage: true, dusk: true }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.12, oy: 1250 },
      actors: [
        { id: 'drummer', x: 900, y: 1520, s: 1.0, expr: 'happy', z: 1 },
        { id: 'piper', x: 160, y: 1520, s: 1.0, expr: 'happy', z: 1 },
        { id: 'hero', x: 540, y: 1540, s: 1.3, expr: 'worried', dance: 1, z: 3 }],
      sfx: [{ at: 'band', name: 'pop', gain: -8 }],
    },
    { at: 'Hundreds dance with you', bg: 'str_square', bgo: { stage: true, dusk: true, stageY: 1380 },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      front: (t) => dancerField(t, { rows: 4, y0: 1420, y1: 1780, n0: 9, k0: .7, k1: 1.25 }),
      sfx: [{ at: 'Hundreds', name: 'whoosh', gain: -8 }],
    },
    { at: 'Nobody is smiling', bg: 'str_square', bgo: { stage: true, dusk: true },
      cam: { s0: 1.25, s1: 1.32, oy: 1000 },
      actors: [
        { id: 'villA', x: 170, y: 1560, s: 1.2, thin: 0, expr: 'sad', dance: .8, seed: 2, z: 1 },
        { id: 'villB', x: 910, y: 1560, s: 1.2, thin: 0, expr: 'grimace', dance: .8, seed: 5, z: 1 },
        { id: 'hero', x: 540, y: 1600, s: 1.35, expr: 'grimace', dance: 1, z: 3, keys: [{ at: 'can stop', expr: 'scared' }] }],
      sfx: [{ at: 'can stop', name: 'boom', gain: -8 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Strasbourg', bg: 'str_street', bgo: { river: true }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.35, expr: 'neutral', pose: 'hold', props: ['loaf'] }],
      overlays: [{ type: 'location', title: 'STRASBOURG', sub: '1518', y: 170 }],
    },
    { at: 'Bread costs a fortune', bg: 'str_room', cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.5, expr: 'worried', pose: 'hold', props: ['loaf'], keys: [{ at: 'fortune', expr: 'shocked' }] }],
      front: (t, lt, sh) => { const q = clamp((t - sh.R('fortune')) / .8); if (q <= 0) return ''; let s = ''; for (let i = 0; i < 6; i++) { const x = 540 + (i - 2.5) * 70 + q * (i - 2.5) * 140, y = 980 - q * 500 + i * 20; s += circ(x, y, 26, DP.gold, `stroke="#b88a12" stroke-width="5" opacity="${1 - q * .7}"`); } return s; },
      sfx: [{ at: 'fortune', name: 'sad', gain: -8 }],
    },
    { at: "Everyone's starving", bg: 'str_street', cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'villA', x: 250, y: 1740, s: 1.25, expr: 'sick', pose: 'hold', z: 1 },
        { id: 'villB', x: 820, y: 1740, s: 1.25, expr: 'sad', z: 1 }],
      particles: [{ kind: 'leaves', n: 12, seed: 3 }],
    },
    { at: 'One July morning', bg: 'str_street', cam: { s0: 1.0, s1: 1.07, oy: 1300 },
      actors: [
        { id: 'hero', x: 250, y: 1760, s: 1.3, expr: 'neutral', look: 1, z: 2 },
        { id: 'troffea', x: 1300, y: 1700, s: 1.2, expr: 'neutral', keys: [{ at: 'steps', x: 760, dur: .7, ease: 'out' }] }],
    },
    { at: 'Her name is Frau Troffea', bg: 'str_street', cam: { s0: 1.25, s1: 1.3, oy: 1000 },
      actors: [{ id: 'troffea', x: 540, y: 1780, s: 1.5, expr: 'neutral',
        keys: [{ at: 'starts to dance', expr: 'worried' }, { at: 'dance', dance: 1 }] }],
      overlays: [{ type: 'label', at: 'Frau', text: 'FRAU TROFFEA', size: 100, y: 180, until: 'starts' }],
      sfx: [{ at: 'dance', name: 'whoosh_big', gain: -6 }],
    },
    { at: 'No music', bg: 'str_street', music: null,
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'troffea', x: 600, y: 1740, s: 1.3, expr: 'grimace', dance: 1, z: 2 },
        { id: 'husb', x: 240, y: 1760, s: 1.3, expr: 'worried', look: 1, z: 3, keys: [{ at: 'begs', pose: 'pray', expr: 'sad' }] }],
      overlays: [{ type: 'bubble', at: 'begs', text: 'PLEASE<br>STOP!', x: 260, y: 760 }],
    },
    { at: "She can't", bg: 'sunvoid', bgo: { top: '#3a1d5c', bot: '#1c0f33' }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.08, oy: 1100 },
      actors: [{ id: 'troffea', x: 540, y: 1650, s: 1.5, expr: 'scared', dance: 1, danceSpeed: 8 }],
      sfx: [{ at: "can't", name: 'boom', gain: -6 }],
    },
    { at: 'She dances until she faints', bg: 'str_street', music: 'mischief',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'troffea', x: 540, y: 1750, s: 1.35, expr: 'grimace', dance: 1,
        keys: [{ at: 'faints', dance: 0, rot: -88, x: 720, y: 1600, dur: .35, ease: 'bounce' }, { at: 'faints', expr: 'sleep' },
               { at: 'wakes', rot: 0, x: 540, y: 1750, dur: .25 }, { at: 'wakes', expr: 'shocked' }, { at: 'keeps going', dance: 1, expr: 'grimace' }] }],
      sfx: [{ at: 'faints', name: 'thud' }, { at: 'wakes', name: 'pop_hi', gain: -4 }],
    },
    { at: 'After six days', bg: 'str_street', cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt, sh) => { const q = clamp((t - sh.R('haul')) / 1.6); return PROPS.cart(560 + Ease.in(q) * 900, 1720, .95, t, { roll: q * 300 }); },
      actors: [{ id: 'troffea', x: 520, y: 1495, s: .95, expr: 'sleep', dance: .6, z: 1, keys: [{ at: 'haul', x: 1420, dur: 1.6, ease: 'in' }] },
        { id: 'husb', x: 180, y: 1790, s: 1.25, expr: 'sad', z: 3 }],
      overlays: [{ type: 'day', at: 'six days', from: 1, to: 6, countDur: .6, y: 160 }],
      sfx: [{ at: 'haul', name: 'whoosh', gain: -6 }],
    },
    { at: "So it's over, right", bg: 'str_street', cam: { s0: 1.2, s1: 1.25, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.5, expr: 'happy', pose: 'hips' }],
      sfx: [{ at: 'right', name: 'ding', gain: -8 }],
    },
    { at: 'Nope', bg: 'str_square', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1850, s: 1.4, expr: 'shocked', z: 5 }],
      back: (t) => dancerField(t, { rows: 3, y0: 1330, y1: 1520, n0: 8, k0: .55, k1: .8 }),
      overlays: [{ type: 'label', at: 'thirty', text: '30 DANCING', size: 120, y: 170 }],
      sfx: [{ at: 'Nope', name: 'uhoh', gain: -6 }],
    },

    // ---------------- IT GETS YOU ----------------
    { at: 'Then one morning', bg: 'boards', bgo: { room: true }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      front: (t, lt, sh) => feetClose(t, { mode: t > sh.R('tapping') - .2 ? 'tap' : 'still', speed: 14 }),
      sfx: [{ at: 'tapping', name: 'tick', gain: -4 }, { at: 'tapping+0.25', name: 'tick', gain: -6 }, { at: 'tapping+0.5', name: 'tick', gain: -6 }],
    },
    { at: 'You grab your knees', bg: 'str_room', cam: { s0: 1.1, s1: 1.16, oy: 1050 },
      actors: [{ id: 'hero', x: 520, y: 1780, s: 1.5, expr: 'scared', hands: [[-60, -150], [60, -150]],
        keys: [{ at: 'feet', fx: 'hop', dur: .3, amp: 60 }, { at: 'care', fx: 'hop', dur: .3, amp: 60 }, { at: 'care', expr: 'shocked' }] }],
      shakes: [{ at: 'feet', amp: 8, dur: .3 }],
    },
    { at: 'You dance right out the door', bg: 'str_room', bgo: { doorOpen: true }, cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 360, y: 1760, s: 1.3, expr: 'scared', dance: 1, keys: [{ at: 'door', x: 1000, dur: .6, ease: 'in' }] }],
      sfx: [{ at: 'door', name: 'whoosh_fast' }],
    },

    // ---------------- THE "CURE" ----------------
    { at: 'The doctors say', bg: 'str_room', bgo: { table: false }, music: 'mischief',
      cam: { s0: 1.1, s1: 1.16, oy: 1050 },
      actors: [
        { id: 'doc2', x: 250, y: 1780, s: 1.3, expr: 'smug', pose: 'hold', props: ['scroll'], z: 1 },
        { id: 'doc', x: 720, y: 1800, s: 1.45, expr: 'smug', pose: 'point', talk: true, z: 2, keys: [{ at: 'blood$', talk: false }] }],
      overlays: [{ type: 'poster', at: 'hot blood', lines: [['DIAGNOSIS:', 'w'], ['HOT BLOOD', 'r']], sizes: [100, 150], y: 140 }],
    },
    { at: 'And the cure', bg: 'str_room', bgo: { table: false },
      cam: { s0: 1.2, s1: 1.25, oy: 1000 },
      actors: [{ id: 'doc', x: 540, y: 1820, s: 1.55, expr: 'happy', pose: 'armsUp', keys: [{ at: 'More dancing', fx: 'hop', dur: .35, amp: 40 }] }],
      overlays: [{ type: 'poster', at: 'More dancing', lines: [['THE CURE:', 'w'], ['MORE DANCING', 'r']], sizes: [100, 140], y: 140 }],
      sfx: [{ at: 'More dancing', name: 'fanfare', gain: -6 }],
    },
    { at: 'So the city builds a stage', bg: 'str_square', bgo: { stage: true },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'villB', x: 260, y: 1520, s: 1.1, thin: 0, expr: 'happy', pose: 'swing', props: ['hammer'] },
        { id: 'drummer', x: 1300, y: 1520, s: 1.1, expr: 'happy', keys: [{ at: 'hires', x: 820, dur: .4, ease: 'out' }] },
        { id: 'piper', x: 1500, y: 1520, s: 1.1, expr: 'happy', keys: [{ at: 'band', x: 600, dur: .4, ease: 'out' }] }],
      sfx: [{ at: 'builds', name: 'thud', gain: -6 }, { at: 'stage', name: 'thud', gain: -6 }, { at: 'band', name: 'fanfare', gain: -8 }],
    },
    { at: 'They pay strong men', bg: 'str_square', bgo: { stage: true, dusk: true },
      cam: { s0: 1.15, s1: 1.22, oy: 1150 },
      actors: [
        { id: 'strongA', x: 290, y: 1540, s: 1.35, expr: 'angry', z: 1, hands: [[-100, -125], [150, -230]] },
        { id: 'strongB', x: 790, y: 1540, s: 1.35, expr: 'angry', flip: true, z: 1, hands: [[-100, -125], [150, -230]] },
        { id: 'hero', x: 540, y: 1520, s: 1.3, expr: 'sick', headRot: 12, dance: .35, z: 2, hands: [[-150, -230], [150, -230]] }],
      sfx: [{ at: 'hold you up', name: 'squish', gain: -8 }],
    },
    { at: 'Drums play day and night', bg: 'blank',
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      back: (t, lt, sh) => squareScene(t, { stage: true, night: clamp((t - sh.R('night')) / .5) }),
      actors: [
        { id: 'drummer', x: 760, y: 1540, s: 1.25, expr: 'happy', z: 1 },
        { id: 'hero', x: 330, y: 1540, s: 1.25, expr: 'sick', dance: .7, z: 2 }],
      sfx: [{ at: 'night', name: 'whoosh', gain: -8 }],
    },
    { at: 'Your feet bleed', bg: 'boards', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      front: (t, lt, sh) => feetClose(t, { mode: 'dance', speed: 7, k: .6, worn: true, blood: clamp((t - sh.R('bleed')) / .5) }),
      sfx: [{ at: 'bleed', name: 'squish', gain: -8 }],
    },
    { at: 'People drop from exhaustion', bg: 'str_square', bgo: { stage: true, dusk: true, blood: .6 }, music: 'dark',
      cam: { s0: 1.05, s1: 1.1, oy: 1250 },
      actors: [
        { id: 'villB', x: 270, y: 1520, s: 1.1, thin: 0, expr: 'sick', dance: .8, seed: 4, keys: [{ at: 'drop', dance: 0, rot: -86, y: 1500, dur: .3, ease: 'bounce' }, { at: 'drop', expr: 'sleep' }] },
        { id: 'villA', x: 560, y: 1520, s: 1.1, thin: 0, expr: 'sick', dance: .8, seed: 1 },
        { id: 'hero', x: 820, y: 1530, s: 1.15, expr: 'scared', dance: .8, z: 3, keys: [{ at: 'never', look: -1 }] }],
      overlays: [{ type: 'fadeblack', at: 'never get up', dur: 1.2, out: true }],
      sfx: [{ at: 'drop', name: 'thud' }, { at: 'never', name: 'sad', gain: -6 }],
    },
    { at: 'And the band keeps playing', bg: 'str_square', bgo: { stage: true, dusk: true }, music: 'mischief',
      cam: { s0: 1.15, s1: 1.22, oy: 1150 },
      actors: [
        { id: 'piper', x: 330, y: 1540, s: 1.3, expr: 'happy', z: 1 },
        { id: 'drummer', x: 760, y: 1540, s: 1.3, expr: 'happy', z: 1, keys: [{ at: 'playing', fx: 'hop', dur: .3, amp: 30 }] }],
      sfx: [{ at: 'playing', name: 'ding', gain: -8 }],
    },
    { at: 'People come to watch', bg: 'str_square', bgo: { stage: true, dusk: true },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1500, s: .9, expr: 'sick', dance: 1 }],
      front: (t, lt, sh) => euroCrowd(t, { rows: 2, per: 5, y: 1640, s: .95, dance: t > sh.R('join'), seed: 8 }),
      sfx: [{ at: 'join', name: 'whoosh_big', gain: -6 }],
    },
    { at: 'Soon there are four hundred', bg: 'str_square', bgo: { dusk: true },
      cam: { s0: 1.0, s1: 1.1, oy: 1400 },
      front: (t) => dancerField(t, { rows: 7, y0: 1290, y1: 1880, n0: 16, k0: .4, k1: 1.1 }),
      overlays: [{ type: 'label', at: 'four hundred', text: '400', size: 220, y: 170 }],
      sfx: [{ at: 'four hundred', name: 'boom', gain: -4 }],
    },

    // ---------------- THE OTHER CURE ----------------
    { at: 'Finally, the city gets it', bg: 'str_room', bgo: { table: false }, music: null,
      cam: { s0: 1.15, s1: 1.2, oy: 1050 },
      actors: [{ id: 'council', x: 540, y: 1800, s: 1.5, expr: 'worried', keys: [{ at: 'ban', pose: 'point', expr: 'angry' }] }],
      overlays: [{ type: 'poster', at: 'ban the music', lines: [['NO', 'w'], ['MUSIC', 'r']], y: 130 }],
      sfx: [{ at: 'ban', name: 'slash' }],
    },
    { at: 'They cart you to a shrine', bg: 'vosges', music: 'wonder', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt) => PROPS.cart(360 + lt * 80, 1620, .9, t, { roll: lt * 140 }),
      actors: [{ id: 'hero', x: 360, y: 1340, s: .85, expr: 'sick', dance: .5, rel: true, keys: [{ at: 0, x: 360 }, { at: 3, x: 600, dur: 3, ease: 'linear' }] }],
    },
    { at: 'A priest gives you red shoes', bg: 'chapel',
      cam: { s0: 1.15, s1: 1.22, oy: 1050 },
      actors: [{ id: 'priest', x: 540, y: 1800, s: 1.5, expr: 'serene', pose: 'hold', props: ['redshoes'], keys: [{ at: 'crosses', fx: 'nod', dur: .6 }] }],
      sfx: [{ at: 'red shoes', name: 'sparkle', gain: -6 }],
    },
    { at: 'He says a prayer', bg: 'chapel',
      cam: { s0: 1.05, s1: 1.1, oy: 1150 },
      actors: [
        { id: 'priest', x: 250, y: 1760, s: 1.25, expr: 'serene', pose: 'pray', z: 1 },
        { id: 'hero', x: 700, y: 1770, s: 1.3, expr: 'sick', dance: .9, z: 2, keys: [{ at: 'slowly', dance: .3, expr: 'worried' }] }],
      sfx: [{ at: 'prayer', name: 'gong', gain: -10 }],
    },
    { at: 'your feet go still', bg: 'boards', bgo: { night: false },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      front: (t, lt, sh) => feetClose(t, { mode: 'dance', speed: 5, red: true, k: clamp(1 - (t - sh.t0) / 1.4) * .5 }),
      sfx: [{ at: 'still', name: 'ding', gain: -6 }],
    },
    { at: 'You get to go home', bg: 'str_street', bgo: { dusk: true },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 300, y: 1760, s: 1.3, expr: 'serene', keys: [{ at: 'home', x: 620, dur: 1.2, ease: 'linear' }] }],
    },

    // ---------------- TODAY ----------------
    { at: 'Five hundred years later', bg: 'today', music: 'wonder', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      actors: [
        { id: 'prof', x: 300, y: 1760, s: 1.25, expr: 'worried', pose: 'point', talk: true, z: 1, keys: [{ at: 'agrees', talk: false }] },
        { id: 'prof2', x: 780, y: 1760, s: 1.25, expr: 'angry', pose: 'hips', flip: true, z: 1, keys: [{ at: 'agrees', expr: 'worried' }] }],
      overlays: [{ type: 'label', at: 'Five', text: '500 YEARS LATER', size: 110, y: 170 }],
    },
    { at: 'Hunger', bg: 'sunvoid', bgo: { top: '#3a1d5c', bot: '#1c0f33' },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1700, s: 1.4, expr: 'worried', look: -1, keys: [{ at: 'Fear', look: 1, expr: 'scared' }] }],
      overlays: [{ type: 'poster', at: 'Hunger', until: 'Fear', lines: [['HUNGER', 'y']], sizes: [170], y: 160 }, { type: 'poster', at: 'Fear', lines: [['FEAR', 'r']], sizes: [190], y: 160 }],
      sfx: [{ at: 'Hunger', name: 'pop' }, { at: 'Fear', name: 'pop' }],
    },
    { at: 'A whole city that just snapped', bg: 'str_square', bgo: { dusk: true },
      cam: { s0: 1.15, s1: 1.0, oy: 1300 },
      front: (t) => dancerField(t, { rows: 6, y0: 1290, y1: 1850, n0: 14, k0: .4, k1: 1.0 }),
      shakes: [{ at: 'snapped', amp: 22, dur: .4 }],
      sfx: [{ at: 'snapped', name: 'boom', gain: -4 }],
    },
    { at: 'But forever after', bg: 'str_square', music: 'mischief',
      cam: { s0: 1.1, s1: 1.16, oy: 1150 },
      actors: [
        { id: 'drummer', x: 820, y: 1720, s: 1.2, expr: 'happy', z: 1 },
        { id: 'hero', x: 360, y: 1760, s: 1.35, expr: 'happy', z: 2, keys: [{ at: 'drum plays', expr: 'worried', look: 1 }, { at: 'check', lookY: 1, look: 0, expr: 'scared' }] }],
      sfx: [{ at: 'drum plays', name: 'tick', gain: -4 }],
    },
    { at: 'This is based on a true story', bg: 'str_square', bgo: { stage: true, night: 1 }, music: 'wonder',
      capY: 1720, cam: { s0: 1.0, s1: 1.2, oy: 1350 },
      actors: [{ id: 'hero', x: 540, y: 1500, s: .75, expr: 'sleep', dance: .6, danceSpeed: 4 }],
    },
    { at: 'Just look up', bg: 'boards', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1300 },
      front: (t, lt, sh) => feetClose(t, { mode: t > sh.R('Plague$+0.3') ? 'tap' : 'still', speed: 14, red: true }),
      overlays: [{ type: 'search', at: 'Just look', text: 'DANCING PLAGUE', typeDur: 1.0, y: 160 }],
      sfx: [{ at: 'Plague$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
