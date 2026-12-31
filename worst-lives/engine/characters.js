// Parametric "wooden peg doll" characters, drawn as SVG.
// Origin = between the feet. Unscaled height ~ 520px (big chibi head).
//
// Char({ ...preset, expr, pose, t, talk, thin, props }) -> svg string
//
// Options:
//  skin       wood colour of head/hands            (default '#d9ae7f')
//  outfit     'kimono' | 'monk' | 'armor' | 'whiterobe' | 'goldrobe' | 'rags' | 'dress' | 'toga' | 'tunic' | 'suit'
//  robe, robe2, belt, collar   colours
//  pattern    'waves' | 'dots' | 'stripes' | null
//  hair       'topknot' | 'long' | 'bald' | 'oldmonk' | 'buns' | 'updo' | 'shaggy' | 'short' | 'curly' | 'bob'
//  hairColor
//  hat        'kabuto' | 'straw' | 'mitre' | 'crown' | 'cap' | null
//  beard      'monk' | 'samurai' | null
//  expr       'neutral' | 'happy' | 'worried' | 'scared' | 'shocked' | 'angry' | 'smug' | 'sleep' | 'sick' | 'dead' | 'sad' | 'serene' | 'grimace' | 'disgust'
//  pose       'stand' | 'armsUp' | 'hold' | 'point' | 'hips' | 'seated' | 'cover' | 'swing' | 'chew'
//  props      ['sprout','flower','log','bucket','sword','bowl','bell','straw','petal','bigflower']
//  thin       0..1 mummification
//  talk       true -> mouth flaps
//  look       -1..1 pupils horizontal

const SKIN = '#d9ae7f', INK = '#3a2416';

function headGrain(r, col, thin) {
  const c = shade(col, -.22);
  let s = '';
  s += stroke(`M${-r * .15},${-r * .95} Q${-r * .32},0 ${-r * .12},${r * .95}`, c, 3, 'opacity=".45"');
  s += stroke(`M${r * .25},${-r * .9} Q${r * .1},${-r * .1} ${r * .3},${r * .85}`, c, 3, 'opacity=".4"');
  s += stroke(`M${-r * .55},${-r * .6} Q${-r * .68},${r * .1} ${-r * .5},${r * .65}`, c, 2.5, 'opacity=".3"');
  s += stroke(`M${r * .6},${-r * .55} Q${r * .72},0 ${r * .58},${r * .5}`, c, 2.5, 'opacity=".3"');
  if (thin > .3) {
    s += stroke(`M${-r * .62},${r * .05} Q${-r * .5},${r * .35} ${-r * .62},${r * .6}`, shade(col, -.45), 4, `opacity="${thin}"`);
    s += stroke(`M${r * .62},${r * .05} Q${r * .5},${r * .35} ${r * .62},${r * .6}`, shade(col, -.45), 4, `opacity="${thin}"`);
    s += stroke(`M${-r * .5},${-r * .78} Q0,${-r * .7} ${r * .5},${-r * .78}`, shade(col, -.4), 3, `opacity="${thin * .7}"`);
  }
  return s;
}

function eyes(o, r) {
  const ex = r * .38, ey = -r * .08;
  const e = o.expr || 'neutral', t = o.t || 0;
  const blink = (o.blink !== false) && (((t + (o.seed || 0) * 1.37) % 3.7) < .12);
  const look = (o.look || 0) * 6, lookY = (o.lookY || 0) * 6;
  let s = '';
  const closedArc = (x, up) => stroke(up ? `M${x - 18},${ey + 4} Q${x},${ey - 14} ${x + 18},${ey + 4}` : `M${x - 18},${ey - 2} Q${x},${ey + 12} ${x + 18},${ey - 2}`, INK, 6);
  if (e === 'dead') {
    for (const x of [-ex, ex]) s += stroke(`M${x - 14},${ey - 14} L${x + 14},${ey + 14} M${x + 14},${ey - 14} L${x - 14},${ey + 14}`, INK, 7);
    return s;
  }
  if (e === 'happy' || e === 'serene' || e === 'smug' && false) { s += closedArc(-ex, e === 'happy') + closedArc(ex, e === 'happy'); return s + brows(o, r, ex, ey); }
  if (e === 'sleep' || blink) { s += closedArc(-ex, false) + closedArc(ex, false); return s + brows(o, r, ex, ey); }
  let er = r * .245, pr = r * .1;
  if (e === 'scared' || e === 'shocked') { er = r * .27; pr = r * .065; }
  if (e === 'angry') { pr = r * .11; }
  for (const x of [-ex, ex]) {
    s += circ(x, ey, er, '#fff', `stroke="${INK}" stroke-width="4.5"`);
    s += circ(x + look, ey + 2 + lookY, pr, '#4a2c19');
    s += circ(x + look + pr * .35, ey - pr * .3 + lookY, pr * .35, '#fff', 'opacity=".9"');
    if (e === 'sick' || e === 'smug' || o.thin > .6) { // heavy lids
      const lid = e === 'smug' ? .45 : .55;
      s += path(`M${x - er - 3},${ey} A${er + 3},${er + 3} 0 0 1 ${x + er + 3},${ey} L${x + er + 3},${ey - er * (1 - lid) + er * .0} Z`, o.skin || SKIN);
      s += `<path d="M${x - er - 3},${ey - er + er * lid * 2 - er * .9} " />`;
      s += rect(x - er - 4, ey - er - 4, 2 * er + 8, er * lid * 2 + 2, o.skin || SKIN);
      s += stroke(`M${x - er},${ey - er + er * lid * 2 - 2} L${x + er},${ey - er + er * lid * 2 - 2}`, INK, 4.5);
    }
  }
  return s + brows(o, r, ex, ey);
}

function brows(o, r, ex, ey) {
  const e = o.expr || 'neutral';
  const col = o.browColor || (o.hair === 'oldmonk' ? '#f4f1ea' : '#2a1a10');
  const y = ey - r * .38, w = o.hair === 'oldmonk' ? 9 : 6;
  const tilt = { worried: 10, sad: 12, scared: 9, angry: -12, smug: -5, disgust: -8, grimace: 8 }[e];
  if (tilt === undefined) return o.hair === 'oldmonk' ? stroke(`M${-ex - 22},${y} Q${-ex},${y - 8} ${-ex + 20},${y}`, col, w) + stroke(`M${ex - 20},${y} Q${ex},${y - 8} ${ex + 22},${y}`, col, w) : '';
  return stroke(`M${-ex - 20},${y + tilt} L${-ex + 18},${y - tilt}`, col, w) + stroke(`M${ex - 18},${y - tilt} L${ex + 20},${y + tilt}`, col, w);
}

function mouth(o, r) {
  let e = o.expr || 'neutral';
  const y = r * .48, t = o.t || 0;
  if (o.talk) {
    const open = Math.abs(Math.sin(t * 13 + (o.seed || 0))) > .45;
    if (open) return ell(0, y, 16, 13, '#5a1f14', `stroke="${INK}" stroke-width="4"`) + ell(0, y + 6, 9, 5, '#d0605a');
  }
  if (o.chew) {
    const k = Math.abs(Math.sin(t * 9));
    return rect(-34, y - 12 - 8 * k, 68, 26 + 16 * k, '#fff', `rx="6" stroke="${INK}" stroke-width="4.5"`) + stroke(`M-34,${y + 1} L34,${y + 1} M-17,${y - 12 - 8 * k} L-17,${y + 14 + 8 * k} M0,${y - 12 - 8 * k} L0,${y + 14 + 8 * k} M17,${y - 12 - 8 * k} L17,${y + 14 + 8 * k}`, INK, 3);
  }
  switch (e) {
    case 'happy': case 'serene': return e === 'serene' ? stroke(`M-16,${y} Q0,${y + 10} 16,${y}`, INK, 5) : path(`M-26,${y - 6} Q0,${y + 30} 26,${y - 6} Z`, '#5a1f14', `stroke="${INK}" stroke-width="4.5"`) + path(`M-16,${y + 8} Q0,${y + 18} 16,${y + 8} Q0,${y + 4} -16,${y + 8}Z`, '#d0605a');
    case 'smug': return stroke(`M-22,${y + 2} Q4,${y + 14} 24,${y - 8}`, INK, 5.5);
    case 'worried': case 'sad': return stroke(`M-20,${y + 8} Q0,${y - 8} 20,${y + 8}`, INK, 5.5);
    case 'scared': case 'grimace': case 'disgust':
      return rect(-34, y - 14, 68, 30, '#fff', `rx="6" stroke="${INK}" stroke-width="4.5"`) + stroke(`M-34,${y + 1} L34,${y + 1} M-17,${y - 14} L-17,${y + 16} M0,${y - 14} L0,${y + 16} M17,${y - 14} L17,${y + 16}`, INK, 3);
    case 'shocked': return ell(0, y + 4, 16, 22, '#5a1f14', `stroke="${INK}" stroke-width="4.5"`);
    case 'angry': return stroke(`M-22,${y + 6} Q0,${y - 6} 22,${y + 6}`, INK, 6);
    case 'sleep': return stroke(`M-12,${y} Q0,${y + 6} 12,${y}`, INK, 4.5);
    case 'sick': return stroke(`M-20,${y + 4} Q-10,${y - 4} 0,${y + 4} Q10,${y + 12} 20,${y + 2}`, INK, 5);
    case 'dead': return stroke(`M-20,${y} L20,${y}`, INK, 5);
    default: return stroke(`M-18,${y + 4} Q0,${y - 2} 18,${y + 4}`, INK, 5);
  }
}

function hairBack(o, r) {
  const c = o.hairColor || '#1f1a1c';
  switch (o.hair) {
    case 'long': return path(`M${-r * 1.02},${-r * .2} Q${-r * 1.12},${r * 1.6} ${-r * .95},${r * 2.6} L${r * .95},${r * 2.6} Q${r * 1.12},${r * 1.6} ${r * 1.02},${-r * .2} Z`, c);
    case 'oldmonk': return path(`M${-r * 1.18},${-r * .2} Q${-r * 1.3},${r * 1.7} ${-r * 1.0},${r * 2.9} L${r * 1.0},${r * 2.9} Q${r * 1.3},${r * 1.7} ${r * 1.18},${-r * .2} Z`, '#f4f1ea', `stroke="#d9d3c6" stroke-width="5"`) + circ(0, 0, r * 1.2, '#f4f1ea', `stroke="#d9d3c6" stroke-width="5"`);
    case 'updo': return circ(0, -r * 1.05, r * .45, c);
    case 'buns': return circ(-r * .75, -r * .78, r * .33, c) + circ(r * .75, -r * .78, r * .33, c);
    case 'bob': return path(`M${-r * 1.08},${-r * .1} Q${-r * 1.15},${r * .9} ${-r * .8},${r * .95} L${r * .8},${r * .95} Q${r * 1.15},${r * .9} ${r * 1.08},${-r * .1} Z`, c);
    default: return '';
  }
}

function hairFront(o, r) {
  const c = o.hairColor || '#1f1a1c';
  const cap = (depth = .1) => path(`M${-r * 1.02},${r * depth} A${r * 1.02},${r * 1.02} 0 0 1 ${r * 1.02},${r * depth} Q${r * .6},${-r * .45} 0,${-r * .5} Q${-r * .6},${-r * .45} ${-r * 1.02},${r * depth} Z`, c);
  switch (o.hair) {
    case 'topknot': return cap(-.15) + ell(0, -r * 1.12, r * .22, r * .28, c) + rect(-r * .2, -r * .95, r * .4, r * .1, '#c9302c', 'rx="4"');
    case 'long': return path(`M${-r * 1.03},${r * .25} A${r * 1.03},${r * 1.03} 0 0 1 ${r * 1.03},${r * .25} Q${r * .85},${-r * .5} ${r * .12},${-r * .62} L0,${-r * .4} L${-r * .12},${-r * .62} Q${-r * .85},${-r * .5} ${-r * 1.03},${r * .25} Z`, c);
    case 'oldmonk': return stroke(`M${-r * .9},${-r * .55} Q0,${-r * 1.15} ${r * .9},${-r * .55}`, '#d9d3c6', 5) + stroke(`M${-r * .7},${-r * .8} Q0,${-r * 1.25} ${r * .7},${-r * .8}`, '#d9d3c6', 4);
    case 'buns': return cap(-.1) + circ(-r * .75, -r * .78, r * .14, '#f2c94c') + circ(r * .75, -r * .78, r * .14, '#f2c94c');
    case 'updo': return cap(-.05) + rect(-r * .9, -r * .82, r * 1.8, r * .08, '#e2b33c', 'rx="4"') + circ(r * .55, -r * .95, r * .1, '#c9302c');
    case 'shaggy': return path(`M${-r * 1.05},${r * .2} A${r * 1.05},${r * 1.05} 0 0 1 ${r * 1.05},${r * .2} L${r * .8},${-r * .2} L${r * .55},${-r * .05} L${r * .3},${-r * .35} L${r * .05},${-r * .12} L${-r * .25},${-r * .38} L${-r * .5},${-r * .08} L${-r * .78},${-r * .3} Z`, o.hairColor || '#8a5a2b');
    case 'short': return cap(-.25);
    case 'curly': { let s = ''; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * .1); s += circ(Math.cos(a) * r * .9, Math.sin(a) * r * .9, r * .25, c); } return s; }
    case 'bob': return cap(.05);
    default: return '';
  }
}

function hat(o, r) {
  switch (o.hat) {
    case 'kabuto': return path(`M${-r * 1.1},${-r * .1} Q${-r * 1.1},${-r * 1.15} 0,${-r * 1.18} Q${r * 1.1},${-r * 1.15} ${r * 1.1},${-r * .1} Z`, '#2b2d42', `stroke="#15161f" stroke-width="5"`)
      + rect(-r * 1.15, -r * .3, r * 2.3, r * .2, '#c9302c', 'rx="6"')
      + path(`M${-r * .15},${-r * 1.05} Q${-r * 1.0},${-r * 1.3} ${-r * .85},${-r * 2.05} Q${-r * .65},${-r * 1.45} 0,${-r * 1.2} Q${r * .65},${-r * 1.45} ${r * .85},${-r * 2.05} Q${r * 1.0},${-r * 1.3} ${r * .15},${-r * 1.05}Z`, '#f2c230', `stroke="#b88a12" stroke-width="4"`)
      + circ(0, -r * 1.05, r * .16, '#d63a2f', 'stroke="#b88a12" stroke-width="4"');
    case 'straw': return path(`M${-r * 1.5},${-r * .45} L0,${-r * 1.4} L${r * 1.5},${-r * .45} Q0,${-r * .25} ${-r * 1.5},${-r * .45}Z`, '#e0b863', `stroke="#a8823a" stroke-width="5"`) + stroke(`M${-r * .7},${-r * .8} L${r * .7},${-r * .8}`, '#a8823a', 3);
    case 'mitre': return path(`M${-r * .85},${-r * .45} L${-r * .7},${-r * 1.75} Q0,${-r * 2.45} ${r * .7},${-r * 1.75} L${r * .85},${-r * .45} Z`, '#f2c230', `stroke="#c99512" stroke-width="6"`) + rect(-r * .92, -r * .62, r * 1.84, r * .24, '#d63a2f', 'rx="6"') + ell(0, -r * 1.3, r * .14, r * .2, '#d63a2f') + stroke(`M0,${-r * .62} L0,${-r * 1.08} M0,${-r * 1.52} L0,${-r * 2.0}`, '#c99512', 4);
    case 'crown': return path(`M${-r * .8},${-r * .65} L${-r * .85},${-r * 1.35} L${-r * .42},${-r * 1.0} L0,${-r * 1.5} L${r * .42},${-r * 1.0} L${r * .85},${-r * 1.35} L${r * .8},${-r * .65}Z`, '#f2c230', `stroke="#c99512" stroke-width="5"`) + circ(0, -r * .85, r * .1, '#d63a2f');
    case 'cap': return path(`M${-r * .95},${-r * .35} A${r * .95},${r * .95} 0 0 1 ${r * .95},${-r * .35}Z`, o.capColor || '#3d5a80') + rect(-r * 1.1, -r * .42, r * 2.2, r * .14, shade(o.capColor || '#3d5a80', -.3), 'rx="6"');
    default: return '';
  }
}

function beard(o, r) {
  if (o.beard === 'monk') return path(`M${-r * .7},${r * .35} Q${-r * .4},${r * 2.2} 0,${r * 2.9} Q${r * .4},${r * 2.2} ${r * .7},${r * .35} Q0,${r * .75} ${-r * .7},${r * .35}Z`, '#f4f1ea', `stroke="#d9d3c6" stroke-width="5"`)
    + stroke(`M${-r * .25},${r * .9} L${-r * .15},${r * 2.2} M${r * .2},${r * .9} L${r * .12},${r * 2.1}`, '#d9d3c6', 4)
    + path(`M0,${r * .34} Q${-r * .5},${r * .15} ${-r * .95},${r * .75} Q${-r * .5},${r * .35} 0,${r * .48} Q${r * .5},${r * .35} ${r * .95},${r * .75} Q${r * .5},${r * .15} 0,${r * .34}Z`, '#f4f1ea', `stroke="#d9d3c6" stroke-width="4"`);
  if (o.beard === 'samurai') return path(`M0,${r * .3} Q${-r * .4},${r * .2} ${-r * .62},${r * .55} Q${-r * .35},${r * .35} 0,${r * .4} Q${r * .35},${r * .35} ${r * .62},${r * .55} Q${r * .4},${r * .2} 0,${r * .3}Z`, '#1f1a1c') + path(`M${-r * .12},${r * .78} L0,${r * 1.12} L${r * .12},${r * .78}Z`, '#1f1a1c');
  if (o.beard === 'full') return path(`M${-r * .85},${r * .2} Q${-r * .7},${r * 1.3} 0,${r * 1.35} Q${r * .7},${r * 1.3} ${r * .85},${r * .2} Q${r * .3},${r * .9} 0,${r * .85} Q${-r * .3},${r * .9} ${-r * .85},${r * .2}Z`, o.hairColor || '#3b2a1e');
  return '';
}

function head(o) {
  const r = 100, skin = o.skin || SKIN, thin = o.thin || 0;
  const hs = shade(skin, -thin * .35);
  const oo = { ...o, skin: hs };
  let s = o.skipHairBack ? '' : hairBack(o, r);
  s += circ(0, 0, r, hs, `stroke="${shade(hs, -.25)}" stroke-width="4"`);
  s += headGrain(r, hs, thin);
  s += path(`M${-r * .55},${-r * .7} Q${-r * .2},${-r * .92} ${r * .15},${-r * .85}`, 'none', `stroke="#fff" stroke-width="8" opacity=".18" stroke-linecap="round"`);
  if (!o.noBlush && thin < .5) s += ell(-r * .62, r * .25, 19, 13, '#f08a8a', 'opacity=".55"') + ell(r * .62, r * .25, 19, 13, '#f08a8a', 'opacity=".55"');
  s += circ(0, r * .18, 8, shade(hs, -.18));
  s += eyes(oo, r);
  s += beard(o, r);
  s += o.beard === 'monk' ? '' : mouth(oo, r);
  if (o.beard === 'monk') s += mouth({ ...oo }, r * .92).replace(/translate/g, 'translate');
  s += hairFront(o, r);
  s += hat(o, r);
  if (o.sweat) s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(${r * .95},${-r * .35})"`);
  return s;
}

function arm(from, to, col, handCol, w = 34) {
  const mx = (from[0] + to[0]) / 2 + (to[0] > from[0] ? -10 : 10), my = (from[1] + to[1]) / 2 + 12;
  return stroke(`M${from[0]},${from[1]} Q${mx},${my} ${to[0]},${to[1]}`, shade(col, -.25), w + 6) + stroke(`M${from[0]},${from[1]} Q${mx},${my} ${to[0]},${to[1]}`, col, w) + circ(to[0], to[1], 21, handCol, `stroke="${shade(handCol, -.25)}" stroke-width="3"`);
}

const OUTFITS = {
  kimono: { robe: '#3f6fb5', belt: '#e4b33d', collar: '#f3efe6' },
  monk: { robe: '#c2342b', robe2: '#e0a92e', belt: '#7a1f1a' },
  armor: { robe: '#b8302b', robe2: '#22232e', belt: '#22232e' },
  whiterobe: { robe: '#efe9dc', belt: '#8c8577', collar: '#d8d0c0' },
  goldrobe: { robe: '#f0c234', robe2: '#c9302c', belt: '#c9302c' },
  rags: { robe: '#9b8466', belt: '#6b5a44' },
  dress: { robe: '#7e57c2', belt: '#f2c94c', collar: '#f2c94c' },
  toga: { robe: '#f1ece1', robe2: '#9c2b2b', belt: '#c9a227' },
  tunic: { robe: '#7a5c3e', belt: '#3e2c1c' },
  suit: { robe: '#2f3240', belt: '#2f3240', collar: '#f5f5f5' },
};

function handPositions(o) {
  const thinK = 1 - (o.thin || 0) * .22, sw = 72 * thinK, top = -300, pose = o.pose || 'stand';
  const handsFor = {
    stand: [[-sw - 18, top + 175], [sw + 18, top + 175]],
    armsUp: [[-sw - 70, top - 90], [sw + 70, top - 90]],
    hold: [[-48, top + 120], [48, top + 120]],
    point: [[-sw - 18, top + 175], [sw + 120, top + 40]],
    hips: [[-sw - 40, top + 120], [sw + 40, top + 120]],
    cover: [[-sw - 18, top + 175], [30, top - 60]],
    swing: [[-sw - 18, top + 175], [sw + 90, top - 110]],
    chew: [[-50, top - 50], [50, top - 50]],
    pray: [[-14, top + 70], [14, top + 70]],
    wave: [[-sw - 18, top + 175], [sw + 80, top - 70]],
  };
  return o.hands || handsFor[pose] || handsFor.stand;
}

function body(o) {
  const def = OUTFITS[o.outfit || 'kimono'] || OUTFITS.kimono;
  const robe = o.robe || def.robe, robe2 = o.robe2 || def.robe2 || shade(robe, -.2), belt = o.belt || def.belt, collar = o.collar || def.collar || '#f3efe6';
  const thinK = 1 - (o.thin || 0) * .22;
  const sw = 72 * thinK, hw = 98 * thinK, top = -300, bot = -14;
  const skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
  const pose = o.pose || 'stand';
  let s = '';
  // feet
  s += ell(-30, -8, 26, 13, '#2a1d17') + ell(30, -8, 26, 13, '#2a1d17');
  // arms behind body for some poses
  const shL = [-sw + 8, top + 34], shR = [sw - 8, top + 34];
  const hands = handPositions(o);
  const sleeve = o.sleeve || robe;
  // robe
  const robePath = `M${-sw},${top + 20} Q${-sw},${top} ${-sw + 20},${top} L${sw - 20},${top} Q${sw},${top} ${sw},${top + 20} L${hw},${bot} Q${hw},${bot + 6} ${hw - 10},${bot + 6} L${-hw + 10},${bot + 6} Q${-hw},${bot + 6} ${-hw},${bot} Z`;
  s += path(robePath, robe, `stroke="${shade(robe, -.28)}" stroke-width="5"`);
  // shading right half
  s += path(`M${sw * .35},${top} L${sw - 20},${top} Q${sw},${top} ${sw},${top + 20} L${hw},${bot} L${hw * .45},${bot + 6}Z`, '#000', 'opacity=".07"');
  const out = o.outfit || 'kimono';
  if (out === 'armor') {
    for (let i = 0; i < 7; i++) { const y = top + 70 + i * 32; const k = (y - top) / (bot - top); const ww = sw + (hw - sw) * k; s += rect(-ww + 4, y, 2 * ww - 8, 14, robe2, 'rx="3" opacity=".9"'); }
    s += path(`M${-sw},${top + 10} L${sw},${top + 10} L${sw - 10},${top + 64} L${-sw + 10},${top + 64}Z`, '#22232e');
    s += circ(-sw + 4, top + 22, 38, '#22232e') + circ(sw - 4, top + 22, 38, '#22232e');
  }
  if (o.pattern === 'waves' || (out === 'kimono' && o.pattern !== null && o.pattern !== 'none' && !o.pattern)) {
    for (let i = -3; i <= 3; i++) for (const row of [0, 1]) s += stroke(`M${i * 30 - 18},${bot - 20 - row * 26} Q${i * 30},${bot - 46 - row * 26} ${i * 30 + 18},${bot - 20 - row * 26}`, '#fff', 4, 'opacity=".35"');
  }
  if (o.pattern === 'dots') { const R = rng(hash(robe)); for (let i = 0; i < 16; i++) s += circ((R() - .5) * 150, top + 40 + R() * 240, 7, '#fff', 'opacity=".55"'); }
  if (o.pattern === 'stripes') for (let i = 0; i < 6; i++) s += rect(-hw, top + 60 + i * 40, 2 * hw, 10, '#000', 'opacity=".12"');
  if (out === 'monk') s += path(`M${-sw + 6},${top + 10} L${-sw + 50},${top} L${hw - 10},${bot - 10} L${hw - 60},${bot}Z`, robe2, 'opacity=".95"') + stroke(`M${-sw + 30},${top + 40} L${hw - 40},${bot - 40}`, shade(robe2, -.3), 3, 'opacity=".6"');
  if (out === 'goldrobe') s += path(`M-20,${top} L20,${top} L50,${bot} L-50,${bot}Z`, robe2) + stroke(`M-30,${top + 60} L30,${top + 60} M-38,${top + 120} L38,${top + 120}`, '#f2c230', 6);
  if (out === 'toga') s += path(`M${-sw + 10},${top} Q20,${top + 120} ${hw - 10},${bot - 60}`, 'none', `stroke="${robe2}" stroke-width="22"`);
  if (out === 'suit') s += path(`M-26,${top} L0,${top + 120} L26,${top}Z`, collar) + path(`M-8,${top + 20} L8,${top + 20} L12,${top + 110} L0,${top + 126} L-12,${top + 110}Z`, '#b8302b');
  // collar X
  if (['kimono', 'whiterobe', 'dress', 'monk', 'goldrobe'].includes(out)) s += stroke(`M-34,${top + 2} L22,${top + 120} M34,${top + 2} L-22,${top + 120}`, collar, 18);
  // belt
  if (out !== 'suit' && out !== 'armor') s += rect(-sw * 1.06 - 6, top + 130, 2 * sw * 1.06 + 12, 34, belt, `rx="8" stroke="${shade(belt, -.25)}" stroke-width="4"`);
  // arms
  s += arm(shL, hands[0], sleeve, skin) + arm(shR, hands[1], sleeve, skin);
  return s;
}

function seatedBody(o) {
  const def = OUTFITS[o.outfit || 'whiterobe'] || OUTFITS.whiterobe;
  const robe = o.robe || def.robe, belt = o.belt || def.belt, collar = o.collar || def.collar || '#d8d0c0';
  const skin = shade(o.skin || SKIN, -(o.thin || 0) * .35);
  const thinK = 1 - (o.thin || 0) * .2;
  let s = '';
  s += path(`M-190,-10 Q-200,-90 -110,-110 Q0,-130 110,-110 Q200,-90 190,-10 Q0,20 -190,-10Z`, robe, `stroke="${shade(robe, -.25)}" stroke-width="5"`);
  s += stroke(`M-150,-40 Q-60,-75 0,-50 Q60,-75 150,-40`, shade(robe, -.18), 5);
  const sw = 70 * thinK;
  s += path(`M${-sw},-280 Q${-sw},-300 ${-sw + 20},-300 L${sw - 20},-300 Q${sw},-300 ${sw},-280 L${sw + 25},-80 L${-sw - 25},-80Z`, robe, `stroke="${shade(robe, -.25)}" stroke-width="5"`);
  if ((o.outfit || 'whiterobe') === 'goldrobe') s += path(`M-20,-300 L20,-300 L40,-80 L-40,-80Z`, def.robe2 || '#c9302c');
  s += stroke(`M-34,-298 L20,-180 M34,-298 L-20,-180`, collar, 16);
  s += rect(-sw - 10, -175, 2 * sw + 20, 30, belt, `rx="8"`);
  s += arm([-sw + 8, -266], [-26, -112], robe, skin) + arm([sw - 8, -266], [26, -112], robe, skin);
  return s;
}

function propsSvg(o, front) {
  let s = '';
  const P = o.props || [];
  const t = o.t || 0;
  if (!front) {
    if (P.includes('sprout')) s += g(stroke('M0,0 Q-6,-40 4,-80', '#4a8f3a', 7) + path('M4,-62 Q40,-90 56,-64 Q30,-48 4,-62Z', '#6ac04f', 'stroke="#3b7a2e" stroke-width="3"') + path('M2,-74 Q-34,-104 -50,-78 Q-24,-60 2,-74Z', '#6ac04f', 'stroke="#3b7a2e" stroke-width="3"'), `translate(0,-480) rotate(${Math.sin(t * 2) * 4})`);
    if (P.includes('flower')) s += g(stroke('M0,0 Q-6,-60 4,-120', '#4a8f3a', 7) + [[-30, -120], [0, -150], [30, -125], [-14, -100], [18, -100]].map(([x, y]) => g([0, 72, 144, 216, 288].map(a => ell(0, -11, 8, 11, '#f39ac0', `transform="rotate(${a})"`)).join('') + circ(0, 0, 6, '#f7d046'), `translate(${x},${y})`)).join('') + path('M2,-60 Q30,-80 40,-60 Q22,-48 2,-60Z', '#6ac04f'), `translate(0,-480) rotate(${Math.sin(t * 2) * 3})`);
    return s;
  }
  const H0 = o.pose === 'seated' ? -112 : -180;
  if (P.includes('log')) s += g(rect(-120, -24, 240, 48, '#8b4a2b', 'rx="12" stroke="#5e2f1a" stroke-width="5"') + ell(-120, 0, 14, 24, '#c98a5a', 'stroke="#5e2f1a" stroke-width="4"') + ell(120, 0, 14, 24, '#c98a5a', 'stroke="#5e2f1a" stroke-width="4"') + stroke('M-90,-8 L40,-8 M-40,8 L90,8', '#5e2f1a', 4) + (o.chew ? rect(-30, -28, 50, 22, '#c98a5a', 'rx="4"') : ''), `translate(0,${o.pose === 'chew' ? -390 : H0})`);
  if (P.includes('bucket')) { const hx = handPositions(o)[1][0], hy = handPositions(o)[1][1]; s += g(path('M-38,-40 L38,-40 L30,30 L-30,30Z', '#a0703f', 'stroke="#6b4423" stroke-width="5"') + rect(-40, -22, 80, 9, '#6b4423') + rect(-36, 10, 72, 9, '#6b4423') + stroke('M-38,-40 Q0,-90 38,-40', '#6b4423', 5) + (o.poop ? ell(0, -42, 30, 10, '#6b3e1f') : ''), `translate(${hx},${hy + 30}) rotate(${o.bucketRot || 0})`); }
  if (P.includes('sword')) { const hx = handPositions(o)[1][0], hy = handPositions(o)[1][1]; s += g(rect(-6, -250, 12, 230, '#dfe6ee', 'rx="5" stroke="#9aa5b1" stroke-width="3"') + rect(-22, -24, 44, 12, '#c9a227', 'rx="4"') + rect(-8, -14, 16, 60, '#2b2d42', 'rx="4"'), `translate(${hx},${hy}) rotate(${o.swordRot ?? 20})`); }
  if (P.includes('bowl')) s += g(path('M-70,-10 Q0,80 70,-10Z', '#c9302c', 'stroke="#8e1f1b" stroke-width="5"') + ell(0, -10, 70, 16, '#6ad14f', 'stroke="#8e1f1b" stroke-width="4"') + [0, 1, 2].map(i => stroke(`M${-25 + i * 25},-30 Q${-35 + i * 25 + Math.sin(t * 3 + i) * 10},-70 ${-25 + i * 25},-110`, '#9be27e', 5, 'opacity=".6"')).join(''), `translate(0,${H0 + 10})`);
  if (P.includes('bell')) s += g(path('M-22,10 Q-22,-30 0,-32 Q22,-30 22,10Z', '#f2c230', 'stroke="#b88a12" stroke-width="4"') + circ(0, 14, 7, '#b88a12'), `translate(60,${H0 + 20}) rotate(${o.ring ? Math.sin(t * 30) * 25 : 0})`);
  return s;
}

function Char(o) {
  o = { ...o };
  let s = '';
  const seated = o.pose === 'seated';
  const headY = seated ? -380 : -390, HS = 1.12;
  const headTf = `translate(${o.headX || 0},${headY + (o.headDY || 0)}) rotate(${o.headRot || 0}) scale(${HS})`;
  if (o.shadow !== false) s += ell(0, 0, seated ? 200 : 110, 18, '#000', 'opacity=".18"');
  s += g(hairBack(o, 100), headTf);
  s += seated ? seatedBody(o) : body(o);
  s += g(head({ ...o, skipHairBack: true }), headTf);
  // plant grows out of the top of the head (or the hat)
  const topY = o.hat === 'mitre' ? -232 : o.hat === 'kabuto' ? -200 : -92;
  s += g(propsSvg(o, false).replace('translate(0,-480)', `translate(0,${topY})`), headTf);
  s += propsSvg(o, true);
  return s;
}

function CharSvg(o) {
  const t = o.t || 0;
  const bob = o.noBob ? 0 : Math.sin(t * 2.2 + (o.seed || 0)) * 3;
  const sx = (o.flip ? -1 : 1) * (o.sx ?? 1), sy = o.sy ?? 1;
  return g(g(Char(o), `translate(0,${bob}) scale(${sx},${sy})`), `translate(${o.x ?? 540},${o.y ?? 1500}) rotate(${o.rot || 0}) scale(${o.s ?? 1})`, o.opacity !== undefined ? `opacity="${o.opacity}"` : '');
}

// Presets: reusable cast archetypes. Episodes add their own.
const PRESETS = {
  peasant: { outfit: 'kimono', hair: 'topknot', robe: '#3f6fb5', belt: '#e4b33d' },
  samurai: { outfit: 'armor', hair: 'shaggy', hat: 'kabuto', beard: 'samurai', expr: 'angry' },
  oldmonk: { outfit: 'monk', hair: 'oldmonk', beard: 'monk' },
  monk: { outfit: 'monk', hair: 'bald', robe: '#d97a1e', robe2: '#c2342b' },
  girl: { outfit: 'dress', hair: 'buns', robe: '#d6334a', pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c' },
  mom: { outfit: 'dress', hair: 'updo', robe: '#7e4fb0', pattern: 'dots', belt: '#f2c94c', collar: '#f2c94c' },
  villager: { outfit: 'kimono', hair: 'topknot', pattern: 'none' },
  king: { outfit: 'toga', hair: 'short', hat: 'crown', robe: '#b8302b', robe2: '#f2c230' },
};
