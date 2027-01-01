// THE RABBIT MOTHER (rabbit_mother) — storyboard.
// Mary Toft of Godalming, Surrey, 1726. After a miscarriage she "gave birth" to rabbits (and rabbit parts).
// Local surgeon-apothecary John Howard of Guildford attended and spread the news; George I sent his surgeon-anatomist
// Nathaniel St André, who was convinced. Moved to Lacey's Bagnio in London and watched, she produced nothing; a porter
// was caught smuggling a rabbit (asked for by her sister-in-law Margaret). Sir Richard Manningham threatened a painful
// operation and she confessed (Dec 1726). Jailed in Tothill Fields Bridewell as "a vile cheat and impostor", later
// released. St André's reputation was ruined. Hogarth: "Cunicularii, or The Wise Men of Godalming in Consultation".
// All episode-only art lives in this file (WORKFLOW Step 3b). "Births" are strictly cartoon bunnies popping out of a quilt.

// =====================================================================
// EPISODE ART (Georgian England, 1720s)
// =====================================================================
const RM = {
  ink: '#3a2416', wood: '#8a5a2e', woodD: '#4e3018', woodL: '#b07a44',
  plaster: '#efe4cc', plasterD: '#d6c6a4', beam: '#5a3a22',
  brick: '#a8543a', brickD: '#7a3626', grass: '#7fa650', grassD: '#5a7f38',
  bun: '#f4efe6', bunD: '#c9bfae', bunB: '#c99a6a', pink: '#f2a0b0',
  wig: '#efeae0', wigD: '#c4bcac',
};
const RMTXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;

// ---------- hats: mobcap, tricorn ----------
const _rmHat = hat;
hat = (o, r) => {
  if (o.hat === 'mobcap') {
    const c = o.hatCol || '#fbf7ee', d = '#cfc6b2';
    let s = path(`M${-r * 1.12},${-r * .12} Q${-r * 1.25},${-r * 1.35} 0,${-r * 1.38} Q${r * 1.25},${-r * 1.35} ${r * 1.12},${-r * .12} Q0,${-r * .5} ${-r * 1.12},${-r * .12}Z`, c, `stroke="${d}" stroke-width="5"`);
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 + i / 10); s += circ(Math.cos(a) * r * 1.08, -r * .2 + Math.sin(a) * r * .5 * .55, r * .17, c, `stroke="${d}" stroke-width="3"`); }
    s += stroke(`M${-r * .95},${-r * .52} Q0,${-r * .8} ${r * .95},${-r * .52}`, o.ribbon || '#d86a7a', 9);
    return s;
  }
  if (o.hat === 'tricorn') {
    const c = o.hatCol || '#2a2428', d = '#120e10';
    return path(`M${-r * 1.35},${-r * .55} Q${-r * .6},${-r * .75} 0,${-r * .62} Q${r * .6},${-r * .75} ${r * 1.35},${-r * .55} Q${r * 1.0},${-r * 1.0} ${r * .7},${-r * 1.4} Q0,${-r * 1.15} ${-r * .7},${-r * 1.4} Q${-r * 1.0},${-r * 1.0} ${-r * 1.35},${-r * .55}Z`, c, `stroke="${d}" stroke-width="6"`)
      + stroke(`M${-r * 1.25},${-r * .6} Q0,${-r * .8} ${r * 1.25},${-r * .6}`, '#c9a030', 5);
  }
  return _rmHat(o, r);
};

// ---------- hair: full-bottomed periwig ----------
const _rmHairB = hairBack, _rmHairF = hairFront;
hairBack = (o, r) => {
  if (o.hair !== 'wig') return _rmHairB(o, r);
  const c = o.hairColor || RM.wig, d = RM.wigD;
  let s = path(`M${-r * 1.15},${-r * .4} Q${-r * 1.5},${r * .9} ${-r * 1.3},${r * 1.9} L${r * 1.3},${r * 1.9} Q${r * 1.5},${r * .9} ${r * 1.15},${-r * .4}Z`, c, `stroke="${d}" stroke-width="5"`);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) s += circ(sx * (r * 1.18 + (i % 2) * r * .12), -r * .1 + i * r * .36, r * .26, c, `stroke="${d}" stroke-width="4"`);
  return s + circ(0, -r * .2, r * 1.12, c, `stroke="${d}" stroke-width="5"`);
};
hairFront = (o, r) => {
  if (o.hair !== 'wig') return _rmHairF(o, r);
  const c = o.hairColor || RM.wig, d = RM.wigD;
  let s = path(`M${-r * 1.04},${-r * .05} A${r * 1.04},${r * 1.04} 0 0 1 ${r * 1.04},${-r * .05} Q${r * .6},${-r * .55} 0,${-r * .6} Q${-r * .6},${-r * .55} ${-r * 1.04},${-r * .05}Z`, c, `stroke="${d}" stroke-width="4"`);
  for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * .14); s += circ(Math.cos(a) * r * .92, Math.sin(a) * r * .92 + r * .05, r * .2, c, `stroke="${d}" stroke-width="3"`); }
  return s;
};

// ---------- outfits: working gown, frock coat, royal coat, porter ----------
OUTFITS.gown = { robe: '#a2553c', belt: '#7a3a26' };
OUTFITS.frock = { robe: '#3c4a6a', belt: '#3c4a6a' };
OUTFITS.royal = { robe: '#b8302b', belt: '#b8302b' };
const _rmBody = body;
body = o => {
  const out = o.outfit;
  if (!['gown', 'frock', 'royal'].includes(out)) return _rmBody(o);
  const def = OUTFITS[out], robe = o.robe || def.robe, top = -300, bot = -14;
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, hw = 98 * thinK;
  const skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
  let s = _rmBody({ ...o, outfit: 'tunic', robe, belt: o.belt || def.belt, sleeve: o.sleeve || robe });
  const D = shade(robe, -.3);
  if (out === 'gown') {
    if (o.preg) s += ell(0, top + 190, 86, 70, robe, `stroke="${D}" stroke-width="5"`);
    const ap = o.apron || '#f1e9d6';
    s += path(`M-62,${top + 150} L62,${top + 150} Q${o.preg ? 96 : 74},${top + 230} 70,${bot - 12} L-70,${bot - 12} Q${o.preg ? -96 : -74},${top + 230} -62,${top + 150}Z`, ap, `stroke="${shade(ap, -.2)}" stroke-width="4"`);
    s += path(`M${-sw - 4},${top + 8} Q0,${top + 50} ${sw + 4},${top + 8} L0,${top + 118}Z`, o.fichu || '#fbf7ee', `stroke="#cfc6b2" stroke-width="4"`);
  } else {
    s += rect(-sw * 1.06 - 6, top + 128, 2 * sw * 1.06 + 12, 38, robe); // hide belt
    const vest = o.vest || (out === 'royal' ? '#f2c230' : '#e8dcc0');
    s += path(`M-34,${top + 10} L34,${top + 10} L40,${top + 240} L0,${top + 262} L-40,${top + 240}Z`, vest, `stroke="${shade(vest, -.3)}" stroke-width="4"`);
    for (let i = 0; i < 6; i++) s += circ(0, top + 50 + i * 34, 5.5, shade(vest, -.45));
    s += stroke(`M-34,${top + 10} L-46,${bot} M34,${top + 10} L46,${bot}`, D, 5);
    s += rect(-hw + 6, top + 205, 46, 16, D, 'rx="4"') + rect(hw - 52, top + 205, 46, 16, D, 'rx="4"');
    s += path(`M-22,${top - 2} Q0,${top + 8} 22,${top - 2} L14,${top + 50} Q0,${top + 60} -14,${top + 50}Z`, '#fbf7ee', 'stroke="#cfc6b2" stroke-width="3"');
    if (out === 'royal') {
      s += stroke(`M${-sw + 6},${top + 30} L${sw - 10},${top + 210}`, '#2f5fb5', 22);
      s += path(`M${-sw - 14},${top + 4} Q0,${top + 36} ${sw + 14},${top + 4} L${sw + 20},${top + 70} Q0,${top + 100} ${-sw - 20},${top + 70}Z`, '#fbf7ee', 'stroke="#cfc6b2" stroke-width="4"');
      for (const [x, y] of [[-60, 40], [-20, 66], [24, 66], [62, 40], [-84, 20], [86, 22]]) s += path(`M${x},${top + y} l-5,12 l5,-3 l5,3Z`, '#1a1a1a');
    }
  }
  // arms on top of the new layers
  const hands = handPositions(o), sleeve = o.sleeve || robe;
  s += arm([-sw + 8, top + 34], hands[0], sleeve, skin) + arm([sw - 8, top + 34], hands[1], sleeve, skin);
  if (out !== 'gown') for (const h of hands) s += ell(h[0] * .82, h[1] - 18 + (h[1] < top + 100 ? 20 : 0), 24, 14, '#fbf7ee', 'stroke="#cfc6b2" stroke-width="3"');
  return s;
};

// held props: bunny in hands, quill/letter, saw, rabbit stew, easel pen
const _rmProps = propsSvg;
propsSvg = (o, front) => {
  let s = _rmProps(o, front);
  if (!front) return s;
  const P = o.props || [], [h0, h1] = handPositions(o);
  if (P.includes('bunny')) s += bunnySvg((h0[0] + h1[0]) / 2, Math.min(h0[1], h1[1]) + 30, .8, { t: o.t, brown: o.bunBrown });
  if (P.includes('bunny2')) s += bunnySvg(h1[0] + 10, h1[1] + 30, .7, { t: o.t, brown: 1 });
  if (P.includes('letter')) s += g(rect(-60, -80, 120, 150, '#fbf3dc', 'stroke="#b8a880" stroke-width="5" rx="4"') + stroke('M-40,-50 L40,-50 M-40,-25 L40,-25 M-40,0 L30,0 M-40,25 L40,25', '#8a7a5a', 5) + circ(30, 50, 14, '#c0302c'), `translate(${(h0[0] + h1[0]) / 2},${Math.min(h0[1], h1[1]) - 40}) rotate(-6)`);
  if (P.includes('quill')) s += g(stroke('M0,0 L70,-150', '#8a7a5a', 5) + path('M40,-80 Q90,-140 76,-200 Q50,-150 30,-100Z', '#fbf7ee', 'stroke="#cfc6b2" stroke-width="3"'), `translate(${h1[0]},${h1[1]})`);
  if (P.includes('saw')) s += g(path('M0,-20 L330,-50 L330,40 L0,20Z', '#dfe6ee', 'stroke="#8a95a1" stroke-width="5"') + (() => { let z = ''; for (let i = 0; i < 11; i++) z += path(`M${20 + i * 29},${22 - i * 1.8} l14,22 l14,-24Z`, '#dfe6ee', 'stroke="#8a95a1" stroke-width="3"'); return z; })() + rect(-70, -34, 80, 68, RM.woodL, `rx="16" stroke="${RM.woodD}" stroke-width="5"`) + ell(-30, 0, 18, 12, RM.woodD), `translate(${h1[0]},${h1[1]}) rotate(${o.sawRot ?? -30})`);
  if (P.includes('stew')) s += g(path('M-80,-10 Q0,90 80,-10Z', '#8a5a2e', `stroke="${RM.woodD}" stroke-width="5"`) + ell(0, -10, 80, 18, '#a8643a', `stroke="${RM.woodD}" stroke-width="4"`) + circ(-20, -14, 10, '#e0a040') + circ(18, -12, 9, '#6aa040') + [0, 1, 2].map(i => stroke(`M${-25 + i * 25},-30 Q${-35 + i * 25 + Math.sin((o.t || 0) * 3 + i) * 10},-70 ${-25 + i * 25},-110`, '#fff', 5, 'opacity=".5"')).join(''), `translate(0,${-180 + 10})`);
  return s;
};
function handPos(o) { return handPositions(o); }

// ---------- the bunny ----------
function bunnySvg(x, y, s = 1, o = {}) { // origin = bottom centre; o.flip, o.brown, o.hop(0..1 squash), o.t, o.eyes('dot'|'x'|'wink'|'glow')
  const c = o.brown ? RM.bunB : RM.bun, d = o.brown ? '#8a5a34' : RM.bunD, ink = RM.ink, t = o.t || 0;
  const w = Math.sin(t * 6 + x * .01) * 5;
  let b = ell(-52, -48, 20, 18, '#fff', `stroke="${d}" stroke-width="4"`); // tail
  b += ell(0, -52, 62, 50, c, `stroke="${ink}" stroke-width="6"`);
  b += ell(-6, -8, 22, 10, c, `stroke="${ink}" stroke-width="5"`) + ell(38, -8, 20, 10, c, `stroke="${ink}" stroke-width="5"`);
  b += g(ell(0, -60, 14, 48, c, `stroke="${ink}" stroke-width="6"`) + ell(0, -60, 6, 34, RM.pink), `translate(14,-140) rotate(${-14 + w})`);
  b += g(ell(0, -60, 14, 48, c, `stroke="${ink}" stroke-width="6"`) + ell(0, -60, 6, 34, RM.pink), `translate(50,-136) rotate(${18 - w})`);
  b += circ(34, -118, 44, c, `stroke="${ink}" stroke-width="6"`);
  const ey = -124;
  if (o.eyes === 'glow') b += circ(20, ey, 9, '#ff3030') + circ(50, ey, 9, '#ff3030') + circ(20, ey, 18, '#ff3030', 'opacity=".25"') + circ(50, ey, 18, '#ff3030', 'opacity=".25"');
  else if (o.eyes === 'wink') b += circ(20, ey, 7, ink) + stroke(`M42,${ey} Q50,${ey - 8} 58,${ey}`, ink, 5);
  else if (o.eyes === 'x') b += stroke(`M14,${ey - 6} l12,12 m0,-12 l-12,12 M44,${ey - 6} l12,12 m0,-12 l-12,12`, ink, 4);
  else b += circ(20, ey, 7, ink) + circ(50, ey, 7, ink) + circ(22, ey - 2, 2.5, '#fff') + circ(52, ey - 2, 2.5, '#fff');
  b += path(`M30,${ey + 18} l10,0 l-5,7Z`, RM.pink, `stroke="${ink}" stroke-width="2"`) + ell(6, ey + 24, 9, 6, '#f08a8a', 'opacity=".55"') + ell(64, ey + 24, 9, 6, '#f08a8a', 'opacity=".55"');
  const hop = o.hop || 0, sy = 1 - hop * .12, sx = 1 + hop * .08;
  return g(b, `translate(${x},${y}) scale(${(o.flip ? -1 : 1) * s * sx},${s * sy})`);
}
// bunny flying along an arc between two points (appears at t0)
function bunnyArc(t, t0, x0, y0, x1, y1, h = 300, dur = .7, s = 1, o = {}) {
  if (t < t0) return '';
  const q = clamp((t - t0) / dur), e = q;
  const x = lerp(x0, x1, e), y = lerp(y0, y1, e) - Math.sin(q * Math.PI) * h;
  const rot = q < 1 ? (q - .5) * 60 * (x1 > x0 ? 1 : -1) : 0;
  return g(bunnySvg(0, 0, s, { ...o, t }), `translate(${x},${y}) rotate(${rot})`);
}
// bunny popping up out of a quilt edge (springs up then sits)
function bunnyPop(t, t0, x, y, s = 1, o = {}) {
  if (t < t0) return '';
  const q = clamp((t - t0) / .35), k = Ease.back(q);
  return g(bunnySvg(0, 0, s * (.3 + .7 * k), { ...o, t }), `translate(${x},${y - Math.sin(q * Math.PI) * 60})`);
}
function hopX(t, t0, x0, x1, y, dur, s = 1, o = {}) { // bunny hopping across
  if (t < t0) return '';
  const q = clamp((t - t0) / dur), x = lerp(x0, x1, q), ph = (q * dur * 3) % 1;
  return bunnySvg(x, y - Math.sin(ph * Math.PI) * 70 * s, s, { ...o, t, flip: x1 < x0, hop: ph < .15 ? 1 : 0 });
}
function envelope(x, y, s = 1, rot = 0) { return g(rect(-60, -40, 120, 80, '#fbf3dc', 'stroke="#b8a880" stroke-width="5" rx="4"') + stroke('M-60,-40 L0,8 L60,-40', '#b8a880', 5) + circ(0, 8, 12, '#c0302c'), `translate(${x},${y}) rotate(${rot}) scale(${s})`); }

// ---------- bed (rustic 1720s box bed with patchwork quilt) ----------
PROPS.bedBack = (x, y, s = 1, o = {}) => { // origin = floor centre under the sleeper
  const W2 = 330;
  let h = rect(-W2 - 30, -700, 40, 700, RM.woodD, 'rx="8"') + rect(W2 - 10, -700, 40, 700, RM.woodD, 'rx="8"');
  h += circ(-W2 - 10, -712, 26, RM.woodL, `stroke="${RM.woodD}" stroke-width="5"`) + circ(W2 + 10, -712, 26, RM.woodL, `stroke="${RM.woodD}" stroke-width="5"`);
  h += rect(-W2, -620, 2 * W2, 340, o.fancy ? '#7a3a4a' : RM.wood, `stroke="${RM.woodD}" stroke-width="7" rx="10"`);
  if (o.fancy) h += path(`M${-W2},-620 Q0,-700 ${W2},-620Z`, '#c9a030', `stroke="#8a6a18" stroke-width="5"`);
  else for (let i = 1; i < 5; i++) h += stroke(`M${-W2 + i * W2 * .4},-610 L${-W2 + i * W2 * .4},-290`, RM.woodD, 4, 'opacity=".5"');
  h += ell(-40, -330, 230, 70, '#fbf7ee', 'stroke="#cfc6b2" stroke-width="5"');
  return g(h, `translate(${x},${y}) scale(${s})`);
};
PROPS.bedFront = (x, y, s = 1, o = {}) => {
  const W2 = 360, qt = -200;
  const cols = o.fancy ? ['#c9a030', '#7a3a4a', '#e8d8b0', '#5a3a5a'] : ['#c2342b', '#3f6fb5', '#e8c060', '#4a8a5a', '#efe4cc'];
  let h = rect(-W2, -70, 2 * W2, 90, RM.wood, `stroke="${RM.woodD}" stroke-width="7" rx="8"`);
  h += rect(-W2 + 10, 20, 40, 60, RM.woodD) + rect(W2 - 50, 20, 40, 60, RM.woodD);
  const qd = `M${-W2 - 10},${qt + 20} Q${-W2},${qt - 10} ${-W2 + 60},${qt - 18} Q0,${qt - 40} ${W2 - 60},${qt - 18} Q${W2},${qt - 10} ${W2 + 10},${qt + 20} L${W2 + 24},-40 Q0,-10 ${-W2 - 24},-40Z`;
  const id = 'rmq' + Math.round(x) + '_' + Math.round(y);
  let patch = '';
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) patch += rect(-W2 - 30 + i * 96, qt - 40 + j * 64, 96, 64, cols[(i + j * 3) % cols.length], 'opacity=".9"');
  h += `<clipPath id="${id}"><path d="${qd}"/></clipPath>` + g(patch + (() => { let z = ''; for (let i = 0; i < 9; i++) z += stroke(`M${-W2 - 30 + i * 96},${qt - 40} L${-W2 - 30 + i * 96},0`, '#fff', 3, 'stroke-dasharray="10 8" opacity=".6"'); return z; })(), '', `clip-path="url(#${id})"`);
  h += path(qd, 'none', `stroke="${RM.ink}" stroke-width="7"`);
  if (o.wiggle) h = g(h, `translate(0,${Math.sin((o.t || 0) * 30) * 4 * o.wiggle})`);
  return g(h, `translate(${x},${y}) scale(${s})`);
};
const bedTop = (y, s = 1) => y - 240 * s; // quilt top line in screen coords

// ---------- scenery ----------
function rmSky(tm = 'day') {
  if (tm === 'night') return sky([[0, '#1a2348'], [1, '#3a3a6a']]);
  if (tm === 'dusk') return sky([[0, '#f2a86a'], [1, '#e8d0a0']]);
  if (tm === 'grey') return sky([[0, '#a9b4bf'], [1, '#d8dcdc']]);
  return sky([[0, '#8fc6e8'], [1, '#e6f1e6']]);
}
function rmHills(tm = 'day') {
  const k = tm === 'night' ? -.55 : tm === 'dusk' ? -.2 : 0;
  return path('M-200,1120 Q150,980 480,1080 Q800,960 1300,1060 L1300,1400 L-200,1400Z', shade('#93b46a', k)) + path('M-200,1220 Q300,1120 700,1200 Q1000,1150 1300,1210 L1300,1400 L-200,1400Z', shade('#7fa650', k));
}
function hedge(y, k = 0, seed = 2) { const R = rng(seed); let s = ''; for (let i = 0; i < 14; i++) s += circ(-100 + i * 95, y + (R() - .5) * 14, 56 + R() * 14, shade('#4f7a36', k), `stroke="${shade('#3a5a26', k)}" stroke-width="4"`); return s; }
function tudorHouse(x, y, s = 1, o = {}) { // timber-framed Surrey cottage; origin = ground centre
  const n = o.night, wall = n ? '#8a8070' : RM.plaster, glass = n ? '#ffd56b' : '#8fb4c8';
  let h = rect(-200, -260, 400, 260, wall, `stroke="${RM.beam}" stroke-width="8"`);
  h += stroke('M-200,-130 L200,-130 M-100,-260 L-100,0 M100,-260 L100,0 M-200,-260 L-100,-130 M200,-260 L100,-130', RM.beam, 12);
  h += path('M-240,-250 L0,-440 L240,-250Z', o.roof || '#9a4a32', `stroke="#5a2a1a" stroke-width="7"`);
  for (let i = 0; i < 5; i++) h += stroke(`M${-200 + i * 40},${-250 - i * 38} L${200 - i * 40},${-250 - i * 38}`, '#6a3020', 3, 'opacity=".5"');
  h += rect(110, -450, 50, 130, '#8a5040', `stroke="#5a2a1a" stroke-width="5"`);
  if (o.smoke) h += PROPS.rmSmoke(135, -460, .5, o.t || 0, 3);
  h += rect(-30, -120, 60, 120, RM.woodD, `stroke="${RM.beam}" stroke-width="5"`);
  for (const wx of [-150, 150]) h += rect(wx - 34, -220, 68, 64, glass, `stroke="${RM.beam}" stroke-width="6"`) + stroke(`M${wx - 34},-188 L${wx + 34},-188 M${wx},-220 L${wx},-156 M${wx - 34},-220 L${wx + 34},-156 M${wx + 34},-220 L${wx - 34},-156`, RM.beam, 2.5, 'opacity=".7"');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
PROPS.rmSmoke = (x, y, s = 1, t = 0, seed = 1) => { const R = rng(seed); let o = ''; for (let i = 0; i < 5; i++) { const q = ((t * .25 + R()) % 1); o += circ((R() - .5) * 60 + q * 90, -q * 300, 30 + q * 50, '#ece8e0', `opacity="${.6 * (1 - q)}"`); } return g(o, `translate(${x},${y}) scale(${s})`); };
function townhouse(x, y, s = 1, o = {}) { // Georgian brick terrace house
  const n = o.night, b = o.brick || RM.brick, glass = n ? '#ffd56b' : '#6f8aa0';
  let h = rect(-160, -620, 320, 620, b, `stroke="${RM.brickD}" stroke-width="6"`);
  for (let r = 0; r < 20; r++) h += stroke(`M-160,${-30 - r * 30} L160,${-30 - r * 30}`, RM.brickD, 2, 'opacity=".3"');
  h += rect(-176, -640, 352, 30, '#e8dcc0', `stroke="#b8a880" stroke-width="4"`);
  for (const row of [-540, -380, -220]) for (const wx of [-90, 0, 90]) h += rect(wx - 30, row, 60, 100, glass, `stroke="#f4efe6" stroke-width="8"`) + stroke(`M${wx - 30},${row + 50} L${wx + 30},${row + 50} M${wx},${row} L${wx},${row + 100}`, '#f4efe6', 4);
  h += rect(-40, -120, 80, 120, o.door || '#1e2a3a', `stroke="#f4efe6" stroke-width="6"`) + path('M-50,-120 Q0,-170 50,-120Z', '#e8dcc0', `stroke="#b8a880" stroke-width="4"`) + circ(20, -60, 5, '#c9a030');
  return g(h, `translate(${x},${y}) scale(${s})`);
}
function stPauls(x, y, s = 1, col = '#b8b0a0') {
  return g(rect(-160, -160, 320, 160, col) + rect(-110, -260, 220, 100, col) + path('M-110,-260 Q-110,-420 0,-430 Q110,-420 110,-260Z', shade(col, -.08)) + rect(-14, -490, 28, 70, col) + circ(0, -500, 14, '#c9a030') + stroke('M0,-514 L0,-550', '#c9a030', 6), `translate(${x},${y}) scale(${s})`);
}
function framedPic(x, y, w, h, inner, o = {}) {
  const f = o.frame || '#c9a030';
  return g(rect(-w / 2 - 30, -h / 2 - 30, w + 60, h + 60, f, `stroke="${shade(f, -.4)}" stroke-width="6" rx="6"`) + rect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, shade(f, -.25)) + rect(-w / 2, -h / 2, w, h, o.paper || '#e9dcc0') + inner, `translate(${x},${y})`);
}
// Hogarth's "Cunicularii" as a sepia engraving (our own cartoon version)
function hogarthPrint(t, o = {}) { // drawn in a 600x760 box centred at 0,0
  const sep = 'rmSep' + (o.id || 0);
  let inner = `<filter id="${sep}"><feColorMatrix type="matrix" values="0.36 0.62 0.16 0 0.02  0.30 0.56 0.13 0 0  0.22 0.42 0.10 0 -0.02  0 0 0 1 0"/></filter>`;
  let sc = '';
  sc += rect(-300, -380, 600, 760, '#efe4cc');
  sc += stroke('M-300,120 L300,120', RM.beam, 6);
  sc += PROPS.bedBack(-60, 200, .55);
  sc += CharSvg({ ...MARY_BED, x: -80, y: 165, s: .5, pose: 'seated', expr: 'grimace', t });
  sc += PROPS.bedFront(-60, 200, .55);
  sc += CharSvg({ ...ANDRE, x: 190, y: 300, s: .42, pose: 'armsUp', expr: 'happy', t, rot: Math.sin(t * 6) * 8 });
  sc += CharSvg({ ...HOWARD, x: -230, y: 310, s: .4, pose: 'hold', props: ['bunny'], expr: 'shocked', t });
  sc += CharSvg({ ...MANN, x: 60, y: 330, s: .36, pose: 'point', expr: 'smug', t });
  for (const [bx, by, bs, f] of [[-140, 360, .32, 0], [-10, 370, .28, 1], [110, 350, .3, 0], [250, 370, .26, 1], [-90, 40, .25, 0]]) sc += bunnySvg(bx, by, bs, { t, flip: !!f });
  for (let i = 0; i < 24; i++) sc += stroke(`M${-300 + i * 26},-380 L${-300 + i * 26 + 60},-340`, RM.beam, 1.5, 'opacity=".25"');
  sc += rect(-300, 300 + 80, 600, 0, 'none');
  inner += g(sc, '', `filter="url(#${sep})"`);
  inner += rect(-300, 300, 600, 80, '#e9dcc0') + RMTXT(0, 360, 54, '#4a3a2a', 'CUNICULARII', 'letter-spacing="4"');
  return framedPic(0, 0, 600, 760, inner, { frame: o.frame || '#2a1d17' });
}

// ---------- backgrounds ----------
BG.godalming = (t, o = {}) => { // Surrey fields with a timber-framed village
  const tm = o.time || 'day', n = tm === 'night', k = n ? -.5 : tm === 'dusk' ? -.2 : 0;
  let s = rmSky(tm);
  if (n) s += moon(830, 300, 80); else s += sun(820, 330, 90, '#fff2b0') + cloud(220, 360, 1.1, '#fff') + cloud(700, 220, .8, '#fff');
  s += rmHills(tm);
  // church spire (Godalming parish church)
  s += g(rect(-40, -200, 80, 200, shade('#b8b0a0', k)) + path('M-46,-200 L0,-420 L46,-200Z', shade('#8a8a94', k)), 'translate(300,1230) scale(.8)');
  if (!o.noHouses) s += tudorHouse(120, 1290, .6, { night: n, smoke: true, t }) + tudorHouse(930, 1300, .7, { night: n, t, roof: '#8a4a2a' });
  s += ground(1290, shade(RM.grass, k));
  s += hedge(1300, k, 4);
  for (let i = 0; i < 6; i++) s += path(`M${-200 + i * 0},${1420 + i * 90} Q540,${1390 + i * 90} 1300,${1420 + i * 90}`, 'none', `stroke="${shade(i % 2 ? '#6a9440' : '#88b258', k)}" stroke-width="44"`);
  return s;
};
BG.cottage_room = (t, o = {}) => { // whitewashed timber-framed bedroom
  const n = o.night;
  let s = rect(-200, -200, W + 400, H + 400, n ? '#8a806a' : RM.plaster);
  s += stroke('M-200,260 L1300,260', RM.beam, 40) + stroke('M120,-200 L120,1500 M960,-200 L960,1500', RM.beam, 36) + stroke('M120,700 L360,260 M960,700 L720,260', RM.beam, 24);
  const gl = n ? '#27305a' : '#b8d8e6';
  s += rect(420, 430, 240, 260, gl, `stroke="${RM.beam}" stroke-width="16"`);
  for (let i = 1; i < 4; i++) s += stroke(`M${420 + i * 60},430 L${420 + i * 60},690`, RM.beam, 3, 'opacity=".6"');
  s += stroke('M420,430 L660,690 M660,430 L420,690', RM.beam, 3, 'opacity=".4"');
  if (n) s += moon(590, 510, 30);
  s += rect(-200, 1500, W + 400, 700, '#7a5a3a') + stroke('M-200,1500 L1300,1500', RM.woodD, 10);
  for (let i = 0; i < 7; i++) s += stroke(`M${-60 + i * 200},1500 L${-220 + i * 260},1920`, RM.woodD, 5, 'opacity=".45"');
  if (n || o.dim) s += rect(-200, -200, W + 400, H + 400, '#0a0c22', `opacity="${n ? .35 : .2}"`);
  s += rgrad('rmVig', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]) + rect(-200, -200, W + 400, H + 400, 'url(#rmVig)');
  return s;
};
BG.bagnio = (t, o = {}) => { // fancy London room: green damask, panelling, candles
  let s = rect(-200, -200, W + 400, H + 400, '#3f6a5a');
  for (let r = 0; r < 12; r++) for (let c = 0; c < 8; c++) s += path(`M${c * 160 + (r % 2) * 80},${r * 140 + 60} l24,40 l-24,40 l-24,-40Z`, '#4f7a68');
  s += rect(-200, 1180, W + 400, 340, '#6a3a2a') + stroke('M-200,1180 L1300,1180', '#c9a030', 10);
  for (let i = 0; i < 6; i++) s += rect(-60 + i * 220, 1220, 170, 260, 'none', 'stroke="#4a2418" stroke-width="6"');
  s += framedPic(250, 520, 160, 200, rect(-80, -100, 160, 200, '#8a6a4a') + circ(0, -20, 40, '#d9ae7f'));
  s += framedPic(840, 500, 200, 150, rect(-100, -75, 200, 150, '#7a9ab0') + path('M-100,75 L-30,0 L30,50 L100,-20 L100,75Z', '#5a7a48'));
  for (const cx of [110, 970]) s += candle(cx, 1180, t);
  s += rect(-200, 1520, W + 400, 700, '#5a3a2a');
  s += rgrad('rmVig2', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.5)']]) + rect(-200, -200, W + 400, H + 400, 'url(#rmVig2)');
  if (o.night) s += rect(-200, -200, W + 400, H + 400, '#0a0c22', 'opacity=".3"');
  return s;
};
BG.london = (t, o = {}) => {
  const tm = o.time || 'day', n = tm === 'night';
  let s = rmSky(tm === 'day' ? 'grey' : tm);
  s += stPauls(560, 1000, 1.0, n ? '#5a5a70' : '#b8b0a0');
  s += townhouse(140, 1340, .95, { night: n }) + townhouse(470, 1360, 1.0, { night: n, brick: '#9a4a34', door: '#5a1e1e' }) + townhouse(820, 1350, .95, { night: n, brick: '#b0603e', door: '#1e3a2a' }) + townhouse(1150, 1340, .95, { night: n });
  s += ground(1340, n ? '#3a3a40' : '#8a8478');
  for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) s += ell(c * 130 + (r % 2) * 65, 1380 + r * 70, 56, 22, n ? '#44444c' : '#9a9488', `stroke="${n ? '#2a2a30' : '#6a655c'}" stroke-width="3"`);
  if (n) s += rect(-200, -200, W + 400, H + 400, '#0a0c22', 'opacity=".25"');
  return s;
};
BG.palace = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#6a1e24');
  for (let i = 0; i < 9; i++) s += stroke(`M${-100 + i * 150},-200 Q${-60 + i * 150},700 ${-100 + i * 150},1500`, '#501218', 14, 'opacity=".6"');
  s += path('M-200,-200 L1300,-200 L1300,140 Q540,320 -200,140Z', '#8a2a30', 'stroke="#c9a030" stroke-width="10"');
  s += rays(540, 700, '#ffd870', 16, .1, t);
  s += g(path('M-170,0 L-170,-620 Q0,-760 170,-620 L170,0Z', '#c9a030', 'stroke="#8a6a18" stroke-width="10"') + path('M-120,-40 L-120,-560 Q0,-660 120,-560 L120,-40Z', '#a01e2a'), 'translate(540,1420)');
  s += rect(-200, 1420, W + 400, 700, '#3a2a4a') + stroke('M-200,1420 L1300,1420', '#c9a030', 10);
  for (let i = 0; i < 8; i++) s += path(`M${-100 + i * 180},1500 l90,40 l-90,40 l-90,-40Z`, '#4a3a5a');
  return s;
};
BG.bridewell = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#6e675d');
  const R = rng(8);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 7; c++) s += rect(c * 180 - (r % 2) * 90 - 20, r * 110 - 40, 170, 100, shade('#7e776c', (R() - .5) * .2), 'stroke="#4e483f" stroke-width="5" rx="8"');
  s += rect(400, 360, 280, 240, '#2a3050', 'stroke="#3a3630" stroke-width="12"') + moon(560, 440, 30);
  for (let i = 1; i < 5; i++) s += stroke(`M${400 + i * 56},360 L${400 + i * 56},600`, '#2a2624', 12);
  s += rect(-200, 1500, W + 400, 700, '#4a443a');
  for (let i = 0; i < 40; i++) s += stroke(`M${R() * W},${1520 + R() * 380} l${30 + R() * 30},${(R() - .5) * 20}`, '#c9a25a', 5);
  s += rgrad('rmVig3', [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]) + rect(-200, -200, W + 400, H + 400, 'url(#rmVig3)');
  return s;
};
BG.museum = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#e9e4da') + rect(-200, 1420, W + 400, 700, '#b8a48a');
  for (let i = 0; i < 9; i++) s += stroke(`M${-100 + i * 180},1420 L${-300 + i * 240},1920`, '#9a8a70', 4, 'opacity=".5"');
  s += rect(-200, 1380, W + 400, 40, '#d4cec2');
  for (let i = 0; i < 5; i++) s += circ(i * 270, -40, 70, '#fffbe8', 'opacity=".7"');
  s += g(hogarthPrint(t, { id: 1 }), `translate(540,780) scale(${o.printS ?? .9})`);
  s += rect(430, 1250, 220, 50, '#f4efe6', 'stroke="#c4bcac" stroke-width="3"') + stroke('M450,1268 L630,1268 M450,1284 L590,1284', '#8a8070', 4);
  if (!o.noRope) s += stroke('M-100,1460 Q270,1560 540,1460 Q810,1560 1180,1460', '#a01e2a', 16) + [0, 540, 1080].map(x => rect(x - 12, 1440, 24, 200, '#c9a030')).join('');
  return s;
};

// =====================================================================
// CAST
// =====================================================================
const MARY = { outfit: 'gown', hat: 'mobcap', hair: 'short', hairColor: '#7a4a2a', robe: '#a2553c', skin: '#e0b88a' };
const MARY_BED = { ...MARY, outfit: 'whiterobe', robe: '#f4efe6', collar: '#e4dccb', belt: '#f4efe6', pattern: 'none' };
const HOWARD = { outfit: 'frock', hair: 'wig', robe: '#3c4a6a', vest: '#e8dcc0' };
const ANDRE = { outfit: 'frock', hair: 'wig', robe: '#7a2a6a', vest: '#f2c230', hat: 'tricorn' };
const MANN = { outfit: 'frock', hair: 'wig', robe: '#26262e', vest: '#8a2a2a' };
const DOUGLAS = { outfit: 'frock', hair: 'wig', robe: '#3a5a3a', vest: '#e8dcc0', hairColor: '#d8d0c0' };
const KING = { outfit: 'royal', hair: 'wig', hat: 'crown', robe: '#b8302b', skin: '#e6c09a' };
const PORTER = { outfit: 'tunic', hair: 'short', hairColor: '#4a3020', robe: '#6b4a2a', belt: '#3e2c1c', hat: 'cap', capColor: '#4a3a2a' };
const SISTER = { ...MARY, robe: '#4a6a5a', hairColor: '#4a3020', ribbon: '#e0a030', skin: '#d9ae7f' };
const HOGARTH = { outfit: 'frock', hair: 'short', hairColor: '#8a6a4a', robe: '#5a3a2a', vest: '#c9a030', hat: 'cap', capColor: '#6a2a4a' };
const TOWN1 = { outfit: 'gown', hat: 'mobcap', hair: 'short', hairColor: '#3a2a1e', robe: '#3f6fb5', ribbon: '#3f6fb5' };
const TOWN2 = { outfit: 'frock', hair: 'short', hairColor: '#5a3a22', robe: '#6a7a3a', hat: 'tricorn', vest: '#e8dcc0' };
const TOWN3 = { outfit: 'gown', hat: 'mobcap', hair: 'short', hairColor: '#c98a4a', robe: '#8a4a8a', ribbon: '#e0a030' };

// Mary in bed: seated actor whose legs hide under the quilt
const BED = (x, y, s, extra = {}) => ({ id: 'mary', ...MARY_BED, x, y, s, pose: 'seated', ...extra });

window.STORY = {
  title: 'The Rabbit Mother',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    mary: MARY, howard: HOWARD, andre: ANDRE, mann: MANN, douglas: DOUGLAS, king: KING,
    porter: PORTER, sister: SISTER, hogarth: HOGARTH, t1: TOWN1, t2: TOWN2, t3: TOWN3,
  },
  captions: {
    skip: ['The Rabbit Mother'],
    red: ['you have to live one', 'so cooked', 'To rabbits', 'But how', "can't stop dreaming", 'catches a rabbit', 'Nine baby rabbits', 'medical miracle', 'no rabbits', 'sister-in-law', 'open you up', 'all a trick', 'vile cheat', 'career is over', 'rabbit stew', 'as clowns', 'Mary Toft'],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Rabbit Mother-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE RABBIT MOTHER', halo: true, bg: '#6e1a1a', char: { ...MARY, pose: 'hold', props: ['bunny'], expr: 'grimace' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE SIN EATER', char: { outfit: 'rags', hair: 'shaggy', expr: 'grimace', robe: '#5a5048' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Rabbit Mother-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'mary', x: 540, y: 1150, s: 1.15, pose: 'hold', props: ['bunny'], expr: 'grimace',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'shocked' }] }],
      overlays: [{ type: 'title', lines: ['THE RABBIT', 'MOTHER'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're in bed", bg: 'cottage_room', music: 'mischief',
      cam: { s0: 1.05, s1: 1.12 },
      back: () => PROPS.bedBack(540, 1660, 1.1),
      actors: [BED(560, 1500, 1.2, { expr: 'worried', look: -1, keys: [{ at: 'To rabbits', expr: 'shocked', look: 0 }, { at: 'To rabbits', fx: 'shake', dur: .4, amp: 10 }] })],
      front: (t, lt, sh) => PROPS.bedFront(540, 1660, 1.1, { t, wiggle: t > sh.R('giving') && t < sh.R('To rabbits') ? 1 : 0 })
        + bunnyPop(t, sh.R('rabbits'), 380, bedTop(1660, 1.1) + 20, 1.0) + bunnyPop(t, sh.R('rabbits+0.25'), 720, bedTop(1660, 1.1) + 20, .9, { brown: 1, flip: true }),
      sfx: [{ at: 'giving', name: 'riser', gain: -10 }, { at: 'rabbits', name: 'pop_hi' }, { at: 'rabbits+0.25', name: 'pop' }],
    },
    { at: "The king's own surgeon", bg: 'cottage_room',
      cam: { s0: 1.0, s1: 1.06, x1: 20 },
      back: () => PROPS.bedBack(300, 1700, .8),
      actors: [BED(310, 1580, .85, { expr: 'grimace' }),
        { id: 'andre', x: 820, y: 1800, s: 1.3, flip: true, pose: 'hold', expr: 'shocked', keys: [{ at: 'catching', expr: 'happy' }] }],
      front: (t, lt, sh) => PROPS.bedFront(300, 1700, .8) + bunnyArc(t, sh.R('surgeon'), 300, 1500, 760, 1430, 320, .6, .7) + bunnyArc(t, sh.R('catching'), 300, 1500, 780, 1380, 360, .6, .6, { brown: 1 }),
      sfx: [{ at: 'surgeon', name: 'whoosh' }, { at: 'catching', name: 'whoosh' }, { at: 'catching+0.6', name: 'pop' }],
    },
    { at: 'And all of London is talking', bg: 'london',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      actors: [
        { id: 't1', x: 200, y: 1800, s: 1.15, expr: 'shocked', talk: true, keys: [{ at: 'talking$', talk: false }] },
        { id: 't2', x: 540, y: 1840, s: 1.2, expr: 'shocked', pose: 'hold', props: ['letter'] },
        { id: 't3', x: 880, y: 1800, s: 1.15, expr: 'happy', talk: true, flip: true, keys: [{ at: 'talking$', talk: false }] }],
      overlays: [{ type: 'bubble', at: 'London', text: 'RABBITS?!', x: 250, y: 860 }, { type: 'bubble', at: 'talking', text: 'FROM A<br>WOMAN?!', x: 840, y: 780 }],
    },
    { at: 'But how', bg: 'cottage_room', bgo: { night: true },
      cam: { s0: 1.25, s1: 1.35, oy: 1000 },
      back: () => PROPS.bedBack(540, 1800, 1.2),
      actors: [BED(560, 1640, 1.3, { expr: 'worried', look: 1 })],
      front: (t) => PROPS.bedFront(540, 1800, 1.2) + bunnySvg(760, bedTop(1800, 1.2) + 30, 1.0, { t, eyes: 'wink' }),
      sfx: [{ at: 'how', name: 'uhoh', gain: -6 }],
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Godalming', bg: 'godalming', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'mary', x: 540, y: 1760, s: 1.45, expr: 'happy', preg: true }],
      overlays: [{ type: 'location', title: 'GODALMING', sub: 'ENGLAND, 1726', y: 170 }],
    },
    { at: "You're Mary", bg: 'godalming', bgo: { noHouses: true },
      cam: { s0: 1.05, s1: 1.1, x1: -30 },
      actors: [{ id: 'mary', x: 540, y: 1800, s: 1.5, expr: 'neutral', preg: true, keys: [{ at: 'poor', expr: 'sad' }, { at: 'pregnant', fx: 'hop', dur: .3, amp: 20 }, { at: 'weed', pose: 'hold', expr: 'grimace' }] }],
      front: (t, lt, sh) => { let s = ''; const t0 = sh.R('pennies'); for (let i = 0; i < 3; i++) if (t > t0 + i * .12) s += g(circ(0, 0, 30, '#c0733a', 'stroke="#7a3f1a" stroke-width="5"') + ell(-8, -8, 7, 4, '#f2b27a'), `translate(${760 + i * 70},${1000 - 20 * Math.sin(clamp((t - t0 - i * .12) / .3) * Math.PI)}) scale(${Ease.back(clamp((t - t0 - i * .12) / .3))})`); return s; },
      overlays: [{ type: 'label', at: 'pennies', text: '1 PENNY / DAY', size: 100, y: 180 }],
      sfx: [{ at: 'pennies', name: 'ding', gain: -6 }],
    },
    { at: 'One day, a rabbit hops past', bg: 'godalming', bgo: { noHouses: true },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'mary', x: 260, y: 1760, s: 1.25, preg: true, expr: 'neutral', look: 1,
        keys: [{ at: 'hops', expr: 'happy' }, { at: 'You chase', x: 620, dur: .6, ease: 'inOut' }, { at: 'You chase', pose: 'armsUp' }, { at: 'You miss', rot: 84, y: 1790, dur: .25, ease: 'out' }, { at: 'You miss', expr: 'dead' }] }],
      front: (t, lt, sh) => hopX(t, sh.R('rabbit'), 1200, 760, 1780, .9, .9, { brown: 1 }) + hopX(t, sh.R('You chase'), 760, 1250, 1780, .9, .9, { brown: 1 }),
      shakes: [{ at: 'You miss', amp: 18, dur: .3 }],
      sfx: [{ at: 'rabbit', name: 'pop' }, { at: 'You chase', name: 'whoosh_fast' }, { at: 'miss', name: 'thud' }],
    },
    { at: "Now you can't stop dreaming", bg: 'cottage_room', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.08 },
      back: () => PROPS.bedBack(540, 1800, 1.0),
      actors: [BED(560, 1660, 1.05, { expr: 'sleep', preg: true })],
      front: (t) => {
        let s = PROPS.bedFront(540, 1800, 1.0);
        s += circ(660, 1120, 22, '#fff', 'stroke="#c4bcac" stroke-width="4"') + circ(710, 1040, 32, '#fff', 'stroke="#c4bcac" stroke-width="4"');
        s += path('M380,900 Q300,760 430,690 Q480,540 640,580 Q780,480 880,600 Q1010,640 960,790 Q1000,940 840,950 Q720,1010 600,950 Q440,1000 380,900Z', '#fff', 'stroke="#c4bcac" stroke-width="6"');
        for (const [x, y, s2, f] of [[520, 880, .6, 0], [700, 870, .65, 1], [860, 880, .5, 0], [620, 720, .5, 1], [780, 700, .45, 0]]) s += bunnySvg(x, y + Math.sin(t * 5 + x) * 10, s2, { t, flip: !!f, brown: x > 700 });
        return s;
      },
      sfx: [{ at: 'dreaming', name: 'sparkle', gain: -6 }],
    },
    { at: 'Then you lose the baby', bg: 'cottage_room', bgo: { dim: true }, music: 'dark',
      cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      back: () => PROPS.bedBack(540, 1800, 1.1),
      actors: [BED(560, 1650, 1.2, { expr: 'sad', pose: 'seated' })],
      front: () => PROPS.bedFront(540, 1800, 1.1),
      sfx: [{ at: 'baby', name: 'sad', gain: -8 }],
    },
    { at: 'A few weeks later', bg: 'cottage_room', bgo: { night: true }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.1 },
      back: () => PROPS.bedBack(540, 1760, 1.1),
      actors: [BED(560, 1610, 1.2, { expr: 'worried', keys: [{ at: 'labor', expr: 'grimace' }, { at: 'labor', fx: 'shake', dur: .6, amp: 12 }] })],
      front: (t, lt, sh) => PROPS.bedFront(540, 1760, 1.1, { t, wiggle: t > sh.R('labor') ? 1 : 0 }),
      overlays: [{ type: 'label', at: 'A few', text: 'WEEKS LATER', size: 110, y: 180 }],
      sfx: [{ at: 'labor', name: 'riser', gain: -8 }],
    },

    // ---------------- DR HOWARD ----------------
    { at: 'The local doctor', bg: 'godalming', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'howard', x: 200, y: 1800, s: 1.3, expr: 'worried', pose: 'armsUp',
        keys: [{ at: 'rushes', x: 880, dur: 1.0, ease: 'linear' }, { at: 'rushes', fx: 'hop', dur: .3, amp: 40 }, { at: 'rushes+0.35', fx: 'hop', dur: .3, amp: 40 }, { at: 'rushes+0.7', fx: 'hop', dur: .3, amp: 40 }] }],
      overlays: [{ type: 'label', at: 'John', text: 'DR. JOHN HOWARD', size: 100, y: 180 }],
      sfx: [{ at: 'rushes', name: 'whoosh_fast' }],
    },
    { at: 'And he catches a rabbit', bg: 'cottage_room',
      cam: { s0: 1.05, s1: 1.1 },
      back: () => PROPS.bedBack(300, 1700, .8),
      actors: [BED(310, 1580, .85, { expr: 'grimace' }),
        { id: 'howard', x: 820, y: 1800, s: 1.3, flip: true, pose: 'hold', expr: 'neutral', keys: [{ at: 'rabbit+0.2', expr: 'shocked' }, { at: 'rabbit+0.2', props: ['bunny'] }] }],
      front: (t, lt, sh) => PROPS.bedFront(300, 1700, .8) + (t < sh.R('rabbit+0.2') ? bunnyArc(t, sh.R('catches'), 300, 1500, 820, 1520, 300, .5, .6) : ''),
      sfx: [{ at: 'catches', name: 'whoosh' }, { at: 'rabbit+0.2', name: 'pop_hi' }],
    },
    { at: 'Then another', bg: 'sunvoid',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'howard', x: 540, y: 1780, s: 1.45, pose: 'hold', props: ['bunny'], expr: 'shocked', keys: [{ at: 'Then another$', fx: 'shake', dur: .3, amp: 8 }] }],
      front: (t, lt, sh) => {
        let s = '';
        const pile = [[380, 1230, .65, 0], [700, 1230, .65, 1], [540, 1050, .6, 0], [420, 900, .55, 1], [650, 880, .55, 0]];
        const t0s = [sh.R('Then another'), sh.R('Then another$'), sh.R('Then another$+0.4'), sh.R('Then another$+0.7'), sh.R('Then another$+0.9')];
        pile.forEach(([x, y, sc, f], i) => { s += bunnyArc(t, t0s[i] - .3, 540 + (i % 2 ? 600 : -600), 400, x, y, 200, .3, sc, { flip: !!f, brown: i % 2 }); });
        return s;
      },
      sfx: [{ at: 'Then another', name: 'pop' }, { at: 'Then another$', name: 'pop_hi' }],
    },
    { at: 'Nine baby rabbits', bg: 'sunvoid', trans: 'flash',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t) => rays(540, 900, '#fff3c4', 18, .12, t),
      front: (t, lt, sh) => {
        let s = ''; const t0 = sh.R('Nine');
        for (let i = 0; i < 9; i++) { const k = clamp((t - t0 - i * .07) / .25); if (k > 0) s += g(bunnySvg(0, 0, .8 * Ease.back(k), { t, brown: i % 3 === 1, flip: i % 2 }), `translate(${180 + (i % 3) * 360},${820 + Math.floor(i / 3) * 300})`); }
        return s;
      },
      overlays: [{ type: 'label', at: 'Nine', text: '9 RABBITS', size: 150, y: 190 }],
      sfx: [{ at: 'Nine', name: 'fanfare', gain: -6 }],
    },
    { at: 'He writes to everyone', bg: 'cottage_room',
      cam: { s0: 1.1, s1: 1.18, oy: 1100 },
      actors: [{ id: 'howard', x: 540, y: 1800, s: 1.5, pose: 'hold', props: ['letter', 'quill'], expr: 'happy' }],
      front: (t, lt, sh) => { let s = ''; const t0 = sh.R('everyone'); for (let i = 0; i < 5; i++) { const q = clamp((t - t0 - i * .12) / .8); if (q > 0 && q < 1) s += envelope(540 + (i - 2) * 240 * q, 1000 - 800 * q, .8, (i - 2) * 30 * q); } return s; },
      sfx: [{ at: 'writes', name: 'typing', gain: -8 }, { at: 'everyone', name: 'whoosh_big', gain: -6 }],
    },

    // ---------------- THE KING ----------------
    { at: 'Even King George', bg: 'palace', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1, oy: 1100 },
      actors: [{ id: 'king', x: 540, y: 1700, s: 1.35, pose: 'hold', props: ['letter'], expr: 'neutral', keys: [{ at: 'hears', expr: 'shocked' }, { at: 'hears', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'label', at: 'King', text: 'KING GEORGE I', size: 110, y: 180 }],
      sfx: [{ at: 'King', name: 'fanfare', gain: -8 }],
    },
    { at: 'So he sends his own surgeon', bg: 'palace',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'king', x: 260, y: 1760, s: 1.15, pose: 'point', expr: 'angry' },
        { id: 'andre', x: 800, y: 1780, s: 1.2, flip: true, pose: 'stand', expr: 'happy', keys: [{ at: 'surgeon', fx: 'nod', dur: .5 }] }],
      sfx: [{ at: 'sends', name: 'whoosh' }],
    },
    { at: 'Nathaniel', bg: 'sunvoid', trans: 'flash',
      cam: { s0: 1.0, s1: 1.08 },
      back: (t) => rays(540, 900, '#fff3c4', 18, .15, t),
      actors: [{ id: 'andre', x: 540, y: 1760, s: 1.5, pose: 'hips', expr: 'smug', keys: [{ at: 'Nathaniel', fx: 'squash', dur: .3 }] }],
      overlays: [{ type: 'label', at: 'Nathaniel', text: 'ST. ANDRÉ', size: 130, y: 190 }],
      particles: [{ kind: 'sparkles', n: 20, seed: 3 }],
      sfx: [{ at: 'Nathaniel', name: 'sparkle' }],
    },
    { at: 'He sees it with his own eyes', bg: 'cottage_room',
      cam: { s0: 1.0, s1: 1.06 },
      back: () => PROPS.bedBack(300, 1700, .8),
      actors: [BED(310, 1580, .85, { expr: 'grimace' }),
        { id: 'andre', x: 820, y: 1800, s: 1.3, flip: true, pose: 'stand', expr: 'shocked', keys: [{ at: 'More rabbits', pose: 'armsUp', expr: 'happy' }, { at: 'More rabbits', fx: 'hop', dur: .35, amp: 40 }] }],
      front: (t, lt, sh) => PROPS.bedFront(300, 1700, .8) + bunnyArc(t, sh.R('More'), 300, 1500, 620, 1790, 380, .6, .55) + bunnyArc(t, sh.R('More+0.2'), 300, 1500, 980, 1800, 480, .7, .55, { brown: 1 }) + bunnyArc(t, sh.R('More+0.4'), 300, 1500, 480, 1820, 300, .55, .5),
      sfx: [{ at: 'eyes', name: 'ding', gain: -8 }, { at: 'More', name: 'pop' }, { at: 'rabbits', name: 'pop_hi' }],
    },
    { at: 'He calls it a medical miracle', bg: 'sunvoid',
      cam: { s0: 1.05, s1: 1.12 },
      back: (t) => rays(540, 900, '#fff3c4', 18, .15, t),
      actors: [{ id: 'andre', x: 540, y: 1780, s: 1.45, pose: 'armsUp', props: ['bunny'], expr: 'happy', keys: [{ at: 'miracle', fx: 'hop', dur: .4, amp: 50 }] }],
      overlays: [{ type: 'poster', at: 'medical', lines: [['MEDICAL', 'w'], ['MIRACLE', 'r']], y: 130 }],
      sfx: [{ at: 'miracle', name: 'fanfare', gain: -6 }],
    },

    // ---------------- FAME / LONDON ----------------
    { at: "Now you're famous", bg: 'godalming',
      cam: { s0: 1.0, s1: 1.08, oy: 1200 },
      back: (t) => tudorHouse(540, 1480, 1.15, { t, smoke: true }),
      front: (t) => PROPS.crowdBacks(t, { rows: 2, per: 5, y: 1640, s: .95, seed: 6 }),
      overlays: [{ type: 'bubble', at: 'Crowds', text: 'BUNNIES!', x: 540, y: 760 }],
      sfx: [{ at: 'famous', name: 'sparkle', gain: -6 }, { at: 'Crowds', name: 'pop' }],
    },
    { at: 'They move you to London', bg: 'london', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'mary', x: 300, y: 1800, s: 1.2, expr: 'worried', look: 1 },
        { id: 'douglas', x: 620, y: 1820, s: 1.15, flip: true, expr: 'smug' },
        { id: 'mann', x: 880, y: 1820, s: 1.2, flip: true, expr: 'smug', keys: [{ at: 'watch', fx: 'nod', dur: .4 }] }],
      overlays: [{ type: 'location', at: 'London', title: 'LONDON', sub: 'DECEMBER 1726', y: 170 }],
    },
    { at: 'Day and night', bg: 'bagnio',
      cam: { s0: 1.0, s1: 1.08, oy: 1150 },
      back: () => PROPS.bedBack(540, 1380, .8, { fancy: 1 }),
      actors: [BED(560, 1265, .85, { expr: 'worried', look: -1, keys: [{ at: 'suddenly', look: 1, dur: .3 }] }),
        { id: 'mann', x: 170, y: 1840, s: 1.0, expr: 'angry', z: 5 },
        { id: 'douglas', x: 910, y: 1840, s: 1.0, flip: true, expr: 'angry', z: 5, keys: [{ at: 'no rabbits', expr: 'shocked' }] }],
      front: () => PROPS.bedFront(540, 1380, .8, { fancy: 1 }),
      overlays: [{ type: 'label', at: 'no rabbits', text: 'NO RABBITS', size: 120, y: 190 }],
      sfx: [{ at: 'stare', name: 'tick', gain: -4 }, { at: 'no rabbits', name: 'uhoh', gain: -4 }],
    },

    // ---------------- THE PORTER ----------------
    { at: 'Then a porter gets caught', bg: 'bagnio', music: 'dark', trans: 'whip',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'porter', x: 420, y: 1800, s: 1.35, pose: 'hold', props: ['bunny2'], expr: 'grimace', keys: [{ at: 'caught', expr: 'scared' }, { at: 'caught', fx: 'shake', dur: .4, amp: 10 }] },
        { id: 'mann', x: 1350, y: 1800, s: 1.35, flip: true, pose: 'point', expr: 'angry', keys: [{ at: 'caught', x: 850, dur: .25, ease: 'out' }] }],
      overlays: [{ type: 'flash', at: 'caught', dur: .2, color: '#fff' }],
      sfx: [{ at: 'caught', name: 'boom', gain: -4 }],
    },
    { at: 'Who ordered it', bg: 'bagnio',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'sister', x: 540, y: 1850, s: 1.5, pose: 'hold', expr: 'worried', keys: [{ at: 'sister-in-law', expr: 'grimace' }, { at: 'sister-in-law', fx: 'tilt', dur: .4, amp: 10 }] }],
      overlays: [{ type: 'bubble', at: 'sister-in-law', text: 'THE SMALLEST<br>ONE, PLEASE', x: 540, y: 720 }],
      sfx: [{ at: 'sister-in-law', name: 'uhoh', gain: -4 }],
    },
    { at: 'One smiles and says', bg: 'bagnio', bgo: { night: true },
      cam: { s0: 1.0, s1: 1.1, oy: 1100 },
      actors: [{ id: 'mann', x: 540, y: 1820, s: 1.45, pose: 'swing', props: ['saw'], sawRot: -40, expr: 'smug', talk: true, keys: [{ at: 'check$', talk: false }, { at: 'open', fx: 'shake', dur: .3, amp: 6 }] }],
      front: (t, lt, sh) => t > sh.R('open') ? g(path('M0,-40 L10,-10 L40,0 L10,10 L0,40 L-10,10 L-40,0 L-10,-10Z', '#fff'), `translate(860,760) scale(${1 + Math.sin(t * 12) * .3})`) : '',
      sfx: [{ at: 'open', name: 'slash', gain: -6 }, { at: 'check', name: 'sparkle', gain: -6 }],
    },
    { at: 'You confess instantly', bg: 'sunvoid', trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'mary', x: 540, y: 1780, s: 1.5, pose: 'armsUp', expr: 'shocked', keys: [{ at: 'confess', fx: 'hop', dur: .3, amp: 40 }, { at: 'trick', expr: 'grimace' }] }],
      overlays: [{ type: 'bubble', at: 'confess', until: 'It was', text: 'OKAY OKAY<br>OKAY!', x: 540, y: 760 }, { type: 'poster', at: 'It was all', lines: [['IT WAS ALL', 'w'], ['A TRICK', 'r']], y: 130 }],
      sfx: [{ at: 'confess', name: 'boom', gain: -4 }, { at: 'trick', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'Every rabbit was smuggled in', bg: 'cottage_room',
      cam: { s0: 1.05, s1: 1.1 },
      back: () => PROPS.bedBack(540, 1500, 1.0),
      actors: [BED(560, 1360, 1.05, { expr: 'grimace', keys: [{ at: 'smuggled', expr: 'smug' }] })],
      front: (t, lt, sh) => {
        let s = PROPS.bedFront(540, 1500, 1.0);
        // lift the quilt edge: a row of bunnies hiding underneath
        const k = Ease.out(clamp((t - sh.R('smuggled')) / .4));
        s += rect(160, 1520, 760, 220 * k, '#3a2418', 'opacity=".8"');
        for (let i = 0; i < 6; i++) if (k > .3) s += bunnySvg(230 + i * 125, 1520 + 210 * k, .6, { t, brown: i % 2, flip: i % 2 });
        return s;
      },
      sfx: [{ at: 'smuggled', name: 'reveal_hit', gain: -6 }],
    },

    // ---------------- JAIL ----------------
    { at: 'They throw you in jail', bg: 'bridewell', music: 'dark', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'mary', x: 540, y: 1800, s: 1.4, expr: 'sad', pose: 'stand' }],
      front: () => { let s = rect(-200, 820, W + 400, 40, '#2a2624'); for (let i = 0; i < 9; i++) s += rect(-40 + i * 150, 820, 30, 1200, '#2a2624', 'stroke="#111" stroke-width="4"'); return s; },
      overlays: [{ type: 'poster', at: 'vile', lines: [['A VILE', 'w'], ['CHEAT', 'r']], y: 130 }],
      sfx: [{ at: 'jail', name: 'thud' }, { at: 'cheat', name: 'gong', gain: -8 }],
    },
    { at: 'But London laughs harder', bg: 'london', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1100 },
      actors: [
        { id: 'andre', x: 330, y: 1550, s: .95, expr: 'grimace' },
        { id: 'howard', x: 740, y: 1560, s: .95, expr: 'sad', flip: true }],
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 5, y: 1800, s: 1.05, seed: 11 }) + g(bunnySvg(0, 0, .4, { t }), 'translate(300,1050)') + g(bunnySvg(0, 0, .4, { t, brown: 1 }), 'translate(700,1060)'),
      overlays: [{ type: 'bubble', at: 'laughs', text: 'HA HA HA!', x: 820, y: 860 }],
      sfx: [{ at: 'laughs', name: 'pop' }],
    },
    { at: "Saint Andre's career is over", bg: 'sunvoid',
      cam: { s0: 1.1, s1: 1.16, oy: 1050 },
      actors: [{ id: 'andre', x: 540, y: 1800, s: 1.5, expr: 'sad', hat: null, keys: [{ at: 'over', hair: 'bald' }, { at: 'over', expr: 'shocked' }] }],
      front: (t, lt, sh) => { const t0 = sh.R('over'); if (t < t0) return ''; const q = clamp((t - t0) / .6); return g(hairBack({ hair: 'wig' }, 100) + hairFront({ hair: 'wig' }, 100), `translate(${540 + 80 * q},${1800 - 1.5 * 390 * 1.12 + 900 * q * q}) rotate(${q * 140}) scale(${1.5 * 1.12})`); },
      sfx: [{ at: 'over', name: 'sad', gain: -4 }, { at: 'over+0.5', name: 'thud', gain: -6 }],
    },
    { at: 'Nobody wants rabbit stew', bg: 'godalming', bgo: { time: 'dusk' },
      cam: { s0: 1.15, s1: 1.2, oy: 1050 },
      actors: [{ id: 't2', x: 540, y: 1820, s: 1.45, pose: 'hold', props: ['stew'], expr: 'disgust', hat: null }],
      front: (t, lt, sh) => t > sh.R('stew') ? g(circ(0, 0, 150, 'none', 'stroke="#e8253a" stroke-width="26"') + stroke('M-105,-105 L105,105', '#e8253a', 26), `translate(540,${1820 - 1.45 * 180}) scale(${Ease.back(clamp((t - sh.R('stew')) / .25))})`) : '',
      sfx: [{ at: 'stew', name: 'pop_hi' }],
    },

    // ---------------- HOGARTH ----------------
    { at: 'And William Hogarth draws a cartoon', bg: 'cottage_room', music: 'wonder',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hogarth', x: 300, y: 1800, s: 1.3, pose: 'point', expr: 'smug', props: ['quill'] }],
      back: (t, lt, sh) => g(stroke('M-150,380 L0,-420 L150,380 M0,-420 L0,380', RM.woodD, 18), 'translate(760,1400)') + g(hogarthPrint(t, { id: 2 }), `translate(760,1130) scale(.55)`) + (t < sh.R('cartoon') ? rect(590, 900, 340, 460, '#efe4cc') : ''),
      overlays: [{ type: 'label', at: 'William', text: 'WILLIAM HOGARTH', size: 100, y: 180 }],
      sfx: [{ at: 'draws', name: 'typing', gain: -8 }, { at: 'cartoon', name: 'reveal_hit', gain: -6 }],
    },
    { at: 'You, surrounded by bunnies', bg: 'sunvoid',
      cam: { s0: 1.0, s1: 1.15, oy: 1000 },
      back: (t) => g(hogarthPrint(t, { id: 3 }), 'translate(540,980) scale(1.35)'),
      sfx: [{ at: 'bunnies', name: 'pop' }, { at: 'clowns', name: 'little_bell', gain: -4 }],
    },
    { at: 'That cartoon is still hanging', bg: 'museum',
      cam: { s0: 1.0, s1: 1.06, oy: 1200 },
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1740, phones: true, s: 1.1, seed: 8 }),
      sfx: [{ at: 'today', name: 'pop', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'museum', bgo: { noRope: true },
      cam: { s0: 1.2, s1: 1.45, oy: 820 },
    },
    { at: 'Just look up', bg: 'cottage_room', bgo: { night: true },
      cam: { s0: 1.2, s1: 1.32, oy: 1250 },
      back: () => PROPS.bedBack(540, 1800, 1.1),
      actors: [BED(560, 1650, 1.15, { expr: 'sleep', keys: [{ at: 'Toft$+0.35', expr: 'shocked' }] })],
      front: (t, lt, sh) => PROPS.bedFront(540, 1800, 1.1) + bunnyPop(t, sh.R('Toft$+0.35'), 800, bedTop(1800, 1.1) + 30, 1.1, { eyes: 'glow' }),
      overlays: [{ type: 'search', at: 'Just look', text: 'MARY TOFT', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Toft$+0.35', name: 'boom', gain: -4 }],
    },
  ],
};
