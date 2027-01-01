// THE MOLASSES MAN (molasses_flood) — storyboard.
// The Great Molasses Flood, North End, Boston, 15 January 1919. Told by a North End dock worker.
// Deaths are implied only. All episode-only art lives at the top (WORKFLOW Step 3b).

// =====================================================================
// EPISODE ART
// =====================================================================
const MF_GOO = '#4a2610', MF_GOO2 = '#6e3a18', MF_GLOSS = '#b9743a', MF_BRICK = '#a4493a', MF_STEEL = '#8f969e';
const MF_TXT = (x, y, s, col, txt, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anton" font-size="${s}" fill="${col}" ${extra}>${txt}</text>`;

// ---------- hats: bowler (boss), sailor cap (rescuers) ----------
const _mfHat = hat;
hat = (o, r) => {
  switch (o.hat) {
    case 'bowler': {
      const c = o.hatCol || '#2a2420';
      return ell(0, -r * .72, r * 1.12, r * .17, c) + path(`M${-r * .78},${-r * .72} Q${-r * .82},${-r * 1.62} 0,${-r * 1.62} Q${r * .82},${-r * 1.62} ${r * .78},${-r * .72}Z`, c, `stroke="${shade(c, -.4)}" stroke-width="5"`) + rect(-r * .78, -r * .92, r * 1.56, r * .14, '#6b2a22');
    }
    case 'sailor':
      return path(`M${-r * .95},${-r * .55} Q${-r * .9},${-r * 1.25} 0,${-r * 1.28} Q${r * .9},${-r * 1.25} ${r * .95},${-r * .55}Z`, '#f6f4ee', 'stroke="#bdb8ac" stroke-width="5"')
        + path(`M${-r * 1.1},${-r * .5} Q0,${-r * .75} ${r * 1.1},${-r * .5} L${r * 1.05},${-r * .72} Q0,${-r * .95} ${-r * 1.05},${-r * .72}Z`, '#f6f4ee', 'stroke="#bdb8ac" stroke-width="5"');
    default: return _mfHat(o, r);
  }
};

// ---------- mustache ----------
const _mfBeard = beard;
beard = (o, r) => {
  if (o.beard === 'stache') {
    const hc = o.hairColor || '#3b2a1e';
    return path(`M0,${r * .3} Q${-r * .25},${r * .18} ${-r * .5},${r * .32} Q${-r * .72},${r * .42} ${-r * .66},${r * .2} Q${-r * .74},${r * .5} ${-r * .4},${r * .44} Q${-r * .2},${r * .42} 0,${r * .38} Q${r * .2},${r * .42} ${r * .4},${r * .44} Q${r * .74},${r * .5} ${r * .66},${r * .2} Q${r * .72},${r * .42} ${r * .5},${r * .32} Q${r * .25},${r * .18} 0,${r * .3}Z`, hc);
  }
  return _mfBeard(o, r);
};

// ---------- work coat with suspenders + goo-covered characters ----------
const _mfBody = body;
body = o => {
  let s = _mfBody(o);
  if (o.suspenders) s += stroke('M-42,-298 L-34,-150 M42,-298 L34,-150', o.suspenders, 12);
  return s;
};
function mfGooChar(o) { // molasses dripping from the head and shoulders (after the flood)
  const k = o.goo;
  let s = '';
  // head cap (head centre is (0,-390), radius 112)
  s += path('M-116,-420 Q-110,-530 0,-536 Q110,-530 116,-420 L112,-372 Q104,-340 96,-372 L84,-420 Q60,-400 40,-424 L30,-350 Q22,-318 14,-350 L4,-430 Q-30,-404 -52,-428 L-62,-392 Q-70,-366 -78,-392 L-92,-430 Q-104,-410 -116,-420Z', MF_GOO, `opacity="${k}"`);
  s += stroke('M-70,-500 Q-20,-522 30,-512', MF_GLOSS, 9, `opacity="${.7 * k}"`);
  // shoulders + streaks
  s += path('M-76,-296 Q0,-316 76,-296 L80,-250 Q74,-226 68,-250 L56,-272 L48,-200 Q40,-176 32,-200 L22,-276 Q0,-268 -20,-276 L-30,-220 Q-38,-196 -46,-220 L-56,-274 L-66,-240 Q-74,-218 -80,-244Z', MF_GOO, `opacity="${k}"`);
  s += path('M-98,-120 L98,-120 L98,-14 L-98,-14Z', MF_GOO, `opacity="${.85 * k}"`);
  s += path('M-98,-120 Q-60,-150 -30,-122 Q0,-160 30,-124 Q64,-150 98,-120Z', MF_GOO, `opacity="${.85 * k}"`);
  return s;
}
const _mfChar = Char;
Char = o => _mfChar(o) + (o.goo ? mfGooChar(o) : '');

// ---------- the tank ----------
// origin = bottom centre; 500 wide, 760 tall (+ roof). o.paint 0..1 (brown paint, top-down), o.leaks 0..1,
// o.burst 0..1 (halves peel apart), o.rivets (t since popping started), o.shake (px)
function mfTankHalf(side, o, t) {
  const w = 250, h = 760;
  const x0 = side < 0 ? -w : 0;
  let s = rect(x0, -h, w, h, MF_STEEL);
  s += rect(side < 0 ? -w : w * .35, -h, w * .65, h, '#000', `opacity="${side < 0 ? .0 : .1}"`);
  s += rect(side < 0 ? -w + 20 : 20, -h, 40, h, '#fff', 'opacity=".12"');
  // paint
  const pk = clamp(o.paint || 0);
  if (pk > 0) s += rect(x0, -h, w, h * pk, '#6a4328') + rect(side < 0 ? -w + 20 : 20, -h, 40, h * pk, '#fff', 'opacity=".08"');
  if (pk > 0 && pk < 1) s += stroke(`M${x0},${-h + h * pk} L${x0 + w},${-h + h * pk}`, '#4d2e18', 8);
  // seams + rivets
  for (let i = 1; i < 6; i++) {
    const y = -h + i * h / 6;
    s += stroke(`M${x0},${y} L${x0 + w},${y}`, '#00000033', 5);
    for (let k = 0; k < 9; k++) s += circ(x0 + 14 + k * (w - 28) / 8, y + 10, 6, pk * h > h - (y + h) * -1 ? '#00000040' : '#c7ccd2', 'opacity=".9"');
  }
  s += rect(x0, -h, w, h, 'none', 'stroke="#3d4248" stroke-width="8"');
  return s;
}
function mfTank(x, y, s = 1, t = 0, o = {}) {
  const w = 250, h = 760, b = clamp(o.burst || 0);
  let p = '';
  const sh = o.shake ? Math.sin(t * 70) * o.shake : 0;
  // roof (cone)
  const roof = path(`M${-w - 10},${-h} L0,${-h - 120} L${w + 10},${-h}Z`, o.paint >= .02 ? '#5a3822' : '#7b838c', 'stroke="#3d4248" stroke-width="8"');
  if (b <= 0) {
    p += mfTankHalf(-1, o, t) + mfTankHalf(1, o, t) + roof;
    p += stroke(`M-70,${-h} L-70,0`, '#00000022', 5);
  } else {
    // gush first (behind the peeling halves)
    const gh = h * (1.1 - b * .25), gw = 180 + b * 700;
    p += path(`M${-gw},0 Q${-gw * .6},${-gh * .9} 0,${-gh} Q${gw * .6},${-gh * .9} ${gw},0Z`, MF_GOO, `stroke="#2e1608" stroke-width="8"`);
    p += stroke(`M${-gw * .5},${-gh * .55} Q0,${-gh * 1.02} ${gw * .45},${-gh * .6}`, MF_GLOSS, 14, 'opacity=".6"');
    p += g(mfTankHalf(-1, o, t) + g(roof, 'translate(-60,0)'), `rotate(${-b * 55},${-w},0) translate(${-b * 120},0)`);
    p += g(mfTankHalf(1, o, t), `rotate(${b * 55},${w},0) translate(${b * 120},0)`);
  }
  // leak streaks (seen through the paint only faintly)
  const lk = clamp(o.leaks || 0);
  if (lk > 0 && b <= 0) {
    const R = rng(21), col = (o.paint || 0) >= .99 ? '#5c3a22' : MF_GOO;
    for (let i = 0; i < 9; i++) {
      if (i / 9 > lk) break;
      const lx = -w + 30 + R() * (2 * w - 60), ly = -h + 80 + R() * 420, len = 120 + R() * 240 + Math.sin(t * 2 + i) * 10;
      p += path(`M${lx - 7},${ly} L${lx + 7},${ly} L${lx + 5},${ly + len} Q${lx},${ly + len + 22} ${lx - 5},${ly + len}Z`, col);
      if ((o.paint || 0) < .99) p += circ(lx, ly + len + 10 + ((t * 160 + i * 40) % 200), 9, MF_GOO);
    }
    if ((o.paint || 0) < .99) p += ell(0, 4, w * .9, 24, MF_GOO, 'opacity=".9"');
  }
  // popping rivets
  if (o.rivets !== undefined && o.rivets > 0) {
    const R = rng(44);
    for (let i = 0; i < 14; i++) {
      const t0 = i * .09, q = o.rivets - t0; if (q < 0) continue;
      const a = -Math.PI * (.15 + R() * .7), sp = 900 + R() * 600;
      const rx = (R() - .5) * 2 * w, ry = -h + (1 + Math.floor(R() * 5)) * h / 6;
      const xx = rx + Math.cos(a) * sp * q * (rx < 0 ? -1 : 1), yy = ry + Math.sin(a) * sp * q + 1400 * q * q;
      p += circ(xx, yy, 14, '#dfe3e8', 'stroke="#3d4248" stroke-width="4"');
      if (q < .15) p += circ(rx, ry, 40 * (1 - q / .15), '#fff6c8', 'opacity=".8"');
    }
  }
  return g(p, `translate(${x + sh},${y}) scale(${s})`);
}

// ---------- the wave ----------
function mfWave(x, y, s = 1, t = 0, o = {}) { // cresting to the right; origin = bottom centre, ~700 tall
  const wob = Math.sin(t * 5) * 12;
  let p = path(`M-900,0 Q-700,-220 -420,-420 Q-160,-700 60,-720 Q300,-${730 + wob} 380,-560 Q400,-470 320,-470 Q260,-540 200,-470 Q150,-300 420,0Z`, MF_GOO, 'stroke="#2a1406" stroke-width="10"');
  p += path(`M-560,-300 Q-250,-620 40,-650 Q200,-660 280,-560 Q160,-590 60,-560 Q-200,-480 -560,-300Z`, MF_GOO2, 'opacity=".9"');
  p += stroke(`M-420,-380 Q-160,-640 80,-680`, MF_GLOSS, 16, 'opacity=".75"');
  p += stroke(`M-200,-220 Q-60,-360 120,-400`, MF_GLOSS, 10, 'opacity=".45"');
  p += stroke(`M160,-300 Q200,-160 300,-60`, MF_GLOSS, 8, 'opacity=".4"');
  // drips off the curl
  for (let i = 0; i < 4; i++) { const dx = 250 + i * 30, q = (t * 1.6 + i * .27) % 1; p += ell(dx, -470 + q * 260, 12, 18, MF_GOO); }
  if (o.debris) {
    p += g(rect(-60, -40, 120, 80, '#8b5a2b', 'rx="12" stroke="#4a2d14" stroke-width="6"') + stroke('M-60,-14 L60,-14 M-60,14 L60,14', '#4a2d14', 5), `translate(-260,-420) rotate(${t * 90})`);
    p += g(circ(0, 0, 60, 'none', 'stroke="#5e3517" stroke-width="12"') + stroke('M-60,0 L60,0 M0,-60 L0,60 M-42,-42 L42,42 M-42,42 L42,-42', '#5e3517', 7), `translate(-40,-560) rotate(${-t * 120})`);
  }
  return g(p, `translate(${x},${y}) scale(${s})`);
}

// ---------- molasses band in front of the actors (top edge at y) ----------
function mfGoo(t, y, o = {}) {
  const x0 = -200, x1 = W + 200;
  let d = `M${x0},${H + 200} L${x0},${y}`;
  for (let x = x0; x <= x1; x += 60) d += ` L${x},${(y + Math.sin(x * .012 + t * 1.3) * 14 + Math.sin(x * .031 - t * .9) * 6).toFixed(1)}`;
  d += ` L${x1},${H + 200}Z`;
  let s = path(d, o.col || MF_GOO, 'stroke="#2a1406" stroke-width="8"');
  for (let i = 0; i < 6; i++) { const xx = ((i * 230 + t * 30) % (W + 200)) - 100; s += stroke(`M${xx},${y + 40 + (i % 3) * 50} q60,-14 120,0`, MF_GLOSS, 7, 'opacity=".55"'); }
  return s;
}

// ---------- city bits ----------
function mfTenement(x, y, s = 1, o = {}) { // origin = bottom-left corner, 300 x 520
  const c = o.col || MF_BRICK, w = 300, h = o.h || 520;
  let b = rect(0, -h, w, h, c, `stroke="${shade(c, -.35)}" stroke-width="6"`);
  for (let i = 1; i < h / 40; i++) b += stroke(`M0,${-i * 40} L${w},${-i * 40}`, shade(c, -.15), 2, 'opacity=".5"');
  b += rect(-10, -h - 30, w + 20, 34, shade(c, -.3));
  const rows = Math.floor((h - 160) / 120);
  for (let r = 0; r < rows; r++) for (let k = 0; k < 3; k++) {
    const wx = 34 + k * 88, wy = -h + 40 + r * 120;
    b += rect(wx - 6, wy - 6, 64, 92, '#efe4cf') + rect(wx, wy, 52, 80, o.night ? '#ffd56b' : '#5b7f98') + stroke(`M${wx},${wy + 40} L${wx + 52},${wy + 40}`, '#efe4cf', 5);
  }
  b += rect(w / 2 - 40, -130, 80, 130, '#3a2a22', 'stroke="#22160f" stroke-width="5"') + rect(w / 2 - 60, -20, 120, 20, '#9a9a9a');
  return g(b, `translate(${x},${y}) rotate(${o.rot || 0}) scale(${s})`);
}

function mfEl(y, t, o = {}) { // elevated railway across the frame; o.bend 0..1 sags the middle
  const bend = o.bend || 0, gy = o.ground || 1500;
  const yy = x => y + bend * 320 * Math.max(0, 1 - Math.pow((x - 540) / 620, 2));
  let s = '';
  // columns
  for (const cx of [60, 420, 780, 1140]) {
    const top = yy(cx) + 70, lean = bend * (cx - 540) * -.12;
    s += path(`M${cx - 22},${top} L${cx + 22},${top} L${cx + 22 + lean},${gy} L${cx - 22 + lean},${gy}Z`, '#4a5560', 'stroke="#2a3038" stroke-width="5"');
  }
  let top = '', bot = '';
  const pts = []; for (let x = -200; x <= W + 200; x += 40) pts.push([x, yy(x)]);
  top = pts.map(([x, v], i) => `${i ? 'L' : 'M'}${x},${v.toFixed(1)}`).join(' ');
  bot = pts.slice().reverse().map(([x, v]) => `L${x},${(v + 70).toFixed(1)}`).join(' ');
  s += path(top + ' ' + bot + 'Z', '#5c6873', 'stroke="#2a3038" stroke-width="6"');
  let lat = ''; for (let i = 0; i < pts.length - 1; i++) { const [xa, ya] = pts[i], [xb, yb] = pts[i + 1]; lat += `M${xa},${(ya + 8).toFixed(1)} L${xb},${(yb + 62).toFixed(1)} `; }
  s += stroke(lat, '#38424c', 5);
  s += stroke(top.replace(/M/, 'M'), '#2a3038', 10, `transform="translate(0,-6)"`);
  if (o.train !== undefined) { // a little el car
    const tx = o.train;
    s += g(rect(-170, -120, 340, 120, '#8a2a22', 'rx="14" stroke="#4e1612" stroke-width="6"') + [0, 1, 2, 3].map(i => rect(-140 + i * 75, -100, 50, 46, '#ffe9a8')).join('') + rect(-180, -132, 360, 18, '#4e1612', 'rx="6"') + circ(-110, 6, 18, '#222') + circ(110, 6, 18, '#222'), `translate(${tx},${yy(tx) - 10})`);
  }
  return s;
}

function mfTruck(x, y, s = 1, rot = 0) { // 1919 flatbed truck, origin = wheel-base centre
  let p = rect(-200, -90, 300, 40, '#6b4a2a', 'stroke="#3a2614" stroke-width="6"');
  p += path('M100,-160 L190,-160 L200,-50 L100,-50Z', '#2f5a3a', 'stroke="#1b3322" stroke-width="6"') + rect(112, -148, 60, 44, '#bfe0ee');
  p += rect(190, -100, 50, 50, '#2f5a3a', 'stroke="#1b3322" stroke-width="6"');
  for (const wx of [-130, 160]) p += circ(wx, -20, 46, '#222', 'stroke="#111" stroke-width="5"') + circ(wx, -20, 20, '#c9a227');
  return g(p, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}

function mfSmell(x, y, t, s = 1, col = '#8a5228') { // wavy "smell" lines rising
  let p = '';
  for (let i = 0; i < 3; i++) {
    const q = ((t * .5 + i / 3) % 1), op = Math.sin(q * Math.PI);
    const dx = (i - 1) * 70;
    p += stroke(`M${dx},${-q * 260} q-24,-40 0,-80 q24,-40 0,-80`, col, 12, `opacity="${(op * .85).toFixed(2)}"`);
  }
  return g(p, `translate(${x},${y}) scale(${s})`);
}

function mfBucket(x, y, s = 1, fill = 0) {
  let p = path('M-44,-50 L44,-50 L34,30 L-34,30Z', '#a0703f', 'stroke="#6b4423" stroke-width="5"') + rect(-46, -30, 92, 9, '#6b4423') + stroke('M-44,-50 Q0,-100 44,-50', '#6b4423', 5);
  if (fill > 0) p += ell(0, -50, 42, 11, MF_GOO);
  return g(p, `translate(${x},${y}) scale(${s})`);
}

function mfSandwich(x, y, s = 1, bite = 0) {
  let p = rect(-70, -22, 140, 22, '#e7b566', 'rx="10" stroke="#a9762e" stroke-width="4"') + rect(-74, -34, 148, 14, '#7fbf4f', 'rx="6"') + rect(-72, -44, 144, 14, '#d9534f', 'rx="6"') + rect(-70, -68, 140, 26, '#e7b566', 'rx="12" stroke="#a9762e" stroke-width="4"');
  if (bite) p += circ(70, -34, 30, '#000', 'opacity="0"') + circ(72, -40, 26, o_bg);
  return g(p, `translate(${x},${y}) scale(${s})`);
}
const o_bg = '#c9d6df';

function mfBrush(x, y, s = 1, rot = 0) {
  return g(rect(-10, -200, 20, 170, '#a0703f', 'rx="6" stroke="#6b4423" stroke-width="4"') + rect(-34, -40, 68, 28, '#9aa0a6') + path('M-36,-14 L36,-14 L32,50 Q0,62 -32,50Z', '#6a4328', 'stroke="#3e2414" stroke-width="4"'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}

function mfBomb(x, y, s = 1, t = 0) {
  const sp = Math.abs(Math.sin(t * 12));
  return g(circ(0, 0, 70, '#1d1b22', 'stroke="#000" stroke-width="5"') + circ(-24, -24, 16, '#fff', 'opacity=".25"') + rect(-20, -86, 40, 22, '#3a3a44') + stroke('M0,-86 Q20,-120 48,-118', '#c9a27a', 7) + circ(50, -120, 12 + sp * 10, '#ffb347') + circ(50, -120, 6, '#fff6c8'), `translate(${x},${y}) scale(${s})`);
}

function mfGavel(x, y, s = 1, rot = 0) {
  return g(rect(-8, -10, 16, 190, '#8b5a2b', 'rx="6" stroke="#4a2d14" stroke-width="4"') + rect(-60, -52, 120, 52, '#a0703f', 'rx="12" stroke="#4a2d14" stroke-width="5"') + rect(-66, -50, 14, 48, '#c9a227') + rect(52, -50, 14, 48, '#c9a227'), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}

function mfNewspaper(x, y, s = 1, rot = 0, o = {}) { // 300 x 380, origin = centre
  let p = rect(-150, -190, 300, 380, '#f4eedc', 'stroke="#a8997a" stroke-width="6"');
  p += MF_TXT(0, -142, 36, '#2a2530', o.mast || 'BOSTON POST');
  p += stroke('M-130,-128 L130,-128 M-130,-120 L130,-120', '#2a2530', 3);
  p += MF_TXT(0, -50, 78, '#b8302b', o.l1 || 'BOOZE');
  p += MF_TXT(0, 30, 78, '#b8302b', o.l2 || 'BANNED!');
  for (let i = 0; i < 6; i++) p += rect(-120, 64 + i * 18, 240, 8, '#b8ad94');
  return g(p, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}

function mfBarrel(x, y, s = 1, label = 'ALCOHOL') {
  let p = path('M-90,-140 Q-115,0 -90,140 L90,140 Q115,0 90,-140Z', '#a0703f', 'stroke="#5e3517" stroke-width="7"');
  p += ell(0, -140, 90, 22, '#c98a5a', 'stroke="#5e3517" stroke-width="6"');
  for (const yy of [-90, 90]) p += stroke(`M-104,${yy} Q0,${yy + 14} 104,${yy}`, '#4a4a52', 14);
  p += rect(-80, -34, 160, 64, '#f4eedc', 'rx="6" stroke="#5e3517" stroke-width="4"') + MF_TXT(0, 18, label.length > 7 ? 38 : 48, '#b8302b', label);
  return g(p, `translate(${x},${y}) scale(${s})`);
}

function mfPlaque(x, y, s = 1) {
  let p = rect(-230, -150, 460, 300, '#6b5a2a', 'rx="16" stroke="#3e3214" stroke-width="8"') + rect(-210, -130, 420, 260, '#8d7a3a', 'rx="10"');
  p += MF_TXT(0, -60, 52, '#f2e2a0', 'GREAT MOLASSES') + MF_TXT(0, 10, 52, '#f2e2a0', 'FLOOD') + MF_TXT(0, 70, 40, '#e6d08a', 'JANUARY 15, 1919');
  return g(p, `translate(${x},${y}) scale(${s})`);
}

function mfFloatCap(x, y, t, s = 1, col = '#4a4038', ph = 0) {
  const bob = Math.sin(t * 1.4 + ph) * 6, rot = Math.sin(t * .9 + ph) * 6;
  return g(path('M-60,0 A60,60 0 0 1 60,0Z', col) + rect(-72, -6, 144, 14, shade(col, -.3), 'rx="6"'), `translate(${x},${y + bob}) rotate(${rot}) scale(${s})`);
}

function mfSplash(x, y, t, t0, s = 1) {
  const q = clamp((t - t0) / .7); if (t < t0 || q >= 1) return '';
  let p = '';
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (.1 + i * .1), r = 40 + q * 260; p += circ(Math.cos(a) * r, Math.sin(a) * r + q * q * 200, 22 * (1 - q) + 6, '#cfe8f5', 'opacity=".9"'); }
  return g(p, `translate(${x},${y}) scale(${s})`);
}

// ---------- backgrounds ----------
// North End street, 1919: brick tenements, the el, optional tank. o = { night, tank: {x,s,paint,leaks}, el, goo (flood level y) }
BG.mf_street = (t, o = {}) => {
  let s = o.night ? sky([[0, '#141a33'], [1, '#3a3a5c']]) : sky([[0, '#8fa6bd'], [.6, '#c9d6df'], [1, '#e6e0d2']]);
  if (o.night) s += moon(180, 300, 80);
  else if (o.warm) s += circ(180, 320, 150, '#f5d27a', 'opacity=".9"') + circ(180, 320, 240, '#f5d27a', 'opacity=".18"');
  else s += cloud(220, 340, 1.1, '#eef2f5') + cloud(860, 240, .9, '#eef2f5');
  // harbour strip + far city
  s += rect(-200, 1000, W + 400, 80, '#5b7f98');
  for (let i = 0; i < 8; i++) s += rect(-60 + i * 160, 880 - (i % 3) * 60, 120, 140 + (i % 3) * 60, '#9aa7b3');
  if (o.tank) s += mfTank(o.tank.x ?? 820, 1380, o.tank.s ?? .95, t, o.tank);
  s += mfTenement(-120, 1400, 1, { night: o.night, col: '#9a4436' }) + mfTenement(190, 1420, .85, { night: o.night, col: '#b0603e', h: 600 });
  if (!o.tank) s += mfTenement(470, 1400, .95, { night: o.night, col: '#8e3e32' }) + mfTenement(760, 1420, 1.05, { night: o.night, col: '#a85a40', h: 480 });
  if (o.el !== false) s += mfEl(o.elY ?? 1040, t, { bend: o.bend || 0, ground: 1420, train: o.train });
  s += ground(1400, '#8a8580', '#9d9892');
  for (let r = 0; r < 7; r++) for (let i = 0; i < 14; i++) s += rect(-40 + i * 90 + (r % 2) * 45, 1440 + r * 70, 80, 60, '#7a7570', 'rx="10" opacity=".6"');
  if (o.goo) s += mfGoo(t, o.goo);
  if (o.night) s += rect(-200, -200, W + 400, H + 400, '#0a0e22', 'opacity=".25"');
  return s;
};

// Harbour pier. o = { brown 0..1 (water colour), pier: false (water only), boats }
BG.mf_harbor = (t, o = {}) => {
  let s = o.summer ? sky([[0, '#7ec3e8'], [1, '#e8f1d8']]) : sky([[0, '#9fb3c6'], [1, '#e4e0d4']]);
  if (o.summer) s += circ(850, 300, 130, '#fbd24e') + circ(850, 300, 200, '#fbd24e', 'opacity=".2"');
  s += cloud(260, 300, 1, '#f1f3f5') + cloud(820, 420, .8, '#f1f3f5');
  const wy = o.waterY ?? 1000;
  const wc = o.brown ? (o.brown >= 1 ? '#6a3c1c' : '#5b6a72') : '#4f7d9a';
  // far shore + ship
  s += path(`M-200,${wy} L150,${wy - 90} L420,${wy - 60} L700,${wy - 120} L1280,${wy - 70} L1280,${wy} Z`, '#7f8d88');
  s += g(rect(-220, -70, 440, 70, '#3a3f48') + rect(-100, -160, 180, 90, '#e4e0d4') + rect(-20, -250, 40, 90, '#8a2a22') + circ(0, -290, 30, '#c9c9c9', 'opacity=".6"'), `translate(720,${wy + 10}) scale(.7)`);
  s += rect(-200, wy, W + 400, H, wc);
  for (let i = 0; i < 9; i++) { const yy = wy + 40 + i * 60, ph = t * 30 * (1 + i * .1); for (let j = -1; j < 7; j++) s += stroke(`M${j * 200 + (ph + i * 70) % 200 - 100},${yy} q25,-12 50,0`, o.brown ? '#9a6a3a' : '#8fbad3', 5, 'opacity=".7"'); }
  if (o.pier !== false) {
    const py = o.pierY ?? 1450;
    for (let i = 0; i < 7; i++) s += rect(20 + i * 170, py + 40, 34, 500, '#4a2d1a');
    s += rect(-200, py, W + 400, 70, '#8b5a2b', 'stroke="#4a2d14" stroke-width="6"');
    s += rect(-200, py + 70, W + 400, H, '#6b4423');
    for (let i = 0; i < 12; i++) s += stroke(`M${-100 + i * 110},${py + 70} L${-100 + i * 110},${H}`, '#4a2d14', 4, 'opacity=".5"');
    s += g(rect(-30, -70, 60, 70, '#2a2a30', 'rx="10"') + ell(0, -70, 42, 14, '#3a3a44'), `translate(920,${py + 10})`);
  }
  return s;
};

// Office / courtroom wood panelling. o = { court }
BG.mf_office = (t, o = {}) => {
  let s = sky([[0, '#6b4a30'], [1, '#4a3020']]);
  for (let i = 0; i < 7; i++) s += rect(-40 + i * 180, 300, 150, 900, '#000', 'opacity=".08" rx="8"');
  s += rect(-200, 1180, W + 400, 30, '#3a2414');
  s += rect(380, 250, 320, 420, '#c9d6df', 'stroke="#3a2414" stroke-width="16"') + stroke('M540,250 L540,670 M380,460 L700,460', '#3a2414', 10);
  if (o.court) {
    s += g(rect(-30, -10, 60, 240, '#8a7a5a') + rect(-6, -220, 12, 220, '#c9a227') + rect(0, -210, 130, 80, '#f4f1ea') + rect(0, -210, 130, 26, '#b8302b') + rect(0, -160, 130, 16, '#2c4a8c'), 'translate(880,760)');
  }
  s += ground(1400, '#5a3a22', '#6b4a30');
  return s;
};

// Today: North End park on the old tank site, hot summer day.
BG.mf_today = (t, o = {}) => {
  let s = sky([[0, '#5fb0e6'], [1, '#d8f0f5']]);
  s += circ(860, 300, 140, '#fbd24e') + circ(860, 300, 230, '#fbd24e', 'opacity=".2"');
  s += rect(-200, 1000, W + 400, 80, '#4f8fb8');
  s += mfTenement(-100, 1200, .9, { col: '#a85a40' }) + mfTenement(220, 1200, .8, { col: '#9a4436', h: 600 }) + mfTenement(500, 1200, .9, { col: '#b0603e' });
  s += ground(1180, '#6fbf5a', '#85cf6a');
  // chain-link fence + a little playground slide
  s += stroke('M-200,1230 L1280,1230', '#9aa0a6', 8);
  for (let i = 0; i < 24; i++) s += stroke(`M${-100 + i * 60},1230 L${-60 + i * 60},1330 M${-60 + i * 60},1230 L${-100 + i * 60},1330`, '#b7bcc2', 3, 'opacity=".8"');
  s += stroke('M-200,1330 L1280,1330', '#9aa0a6', 6);
  s += g(stroke('M0,0 L0,-260 M80,0 L80,-260', '#e0443e', 14) + path('M80,-240 Q200,-200 280,0 L250,0 Q180,-180 80,-210Z', '#f2c230', 'stroke="#b88a12" stroke-width="5"') + rect(-10, -270, 100, 20, '#e0443e'), 'translate(720,1420)');
  // heat shimmer
  for (let i = 0; i < 5; i++) { const x = 100 + i * 220, q = (t * .4 + i * .2) % 1; s += stroke(`M${x},${1400 - q * 200} q20,-30 0,-60 q-20,-30 0,-60`, '#fff', 5, `opacity="${(.35 * Math.sin(q * Math.PI)).toFixed(2)}"`); }
  return s;
};

// =====================================================================
// CAST
// =====================================================================
const HERO = { outfit: 'tunic', robe: '#4f6a86', belt: '#3a2a1e', hair: 'short', hairColor: '#3b2a1e', hat: 'cap', capColor: '#5a4a3c', beard: 'stache', suspenders: '#8a2a22', pattern: 'none' };
const BOSS = { outfit: 'suit', robe: '#3a3340', hair: 'short', hat: 'bowler', beard: 'stache', hairColor: '#2a1d17' };

window.STORY = {
  title: 'The Molasses Man',
  musicFlavor: 'generic',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HERO,
    boss: BOSS,
    kidA: { outfit: 'rags', hair: 'shaggy', hairColor: '#5a3a22', hat: 'cap', capColor: '#7a3b2a', pattern: 'none' },
    kidB: { outfit: 'dress', hair: 'bob', hairColor: '#2a1d17', robe: '#5b8fa8', pattern: 'none', belt: '#f2c94c', collar: '#f4f1ea' },
    sailorA: { outfit: 'tunic', robe: '#22305a', belt: '#111a33', hair: 'short', hat: 'sailor', pattern: 'none' },
    sailorB: { outfit: 'tunic', robe: '#22305a', belt: '#111a33', hair: 'short', hat: 'sailor', pattern: 'none', skin: '#c99a6a' },
    judge: { outfit: 'suit', robe: '#1d1b22', collar: '#f5f5f5', hair: 'short', hairColor: '#e8e4da', beard: 'full' },
  },
  captions: { skip: ['The Molasses Man'], red: ['you have to live one', 'so cooked', 'freezing', 'come from', 'Pennies', 'stinks', 'molasses', 'million gallons', 'only sweet thing', 'paint the tank brown', "that's normal", 'machine gun', 'opens', 'Twenty-five feet', 'glue', 'chest', "can't even scream", 'stuck too', 'never come home', 'Barely', 'six years', 'anarchists', 'junk', 'bans alcohol', 'smells like molasses', 'Molasses Flood'] },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Molasses Man-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE MOLASSES MAN', halo: true, bg: '#6e1a1a', char: { ...HERO, goo: 1, expr: 'scared', pose: 'armsUp' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'toga', hair: 'curly', expr: 'grimace', robe2: '#3f6fb5' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'shocked', skin: '#c08a5a' } },
      { label: 'THE PIE BOY', char: { outfit: 'rags', hair: 'shaggy', expr: 'shocked', hat: 'cap' } },
      { label: 'THE ONE-YEAR GOD', char: { outfit: 'goldrobe', hair: 'long', expr: 'happy', skin: '#b98a5e' } },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', beard: 'full', expr: 'sleep' } },
      { label: 'THE POOP TASTER', char: { ...PRESETS.king, hat: null, outfit: 'tunic', expr: 'sick' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Molasses Man-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1150, s: 1.15, goo: 1, pose: 'armsUp', expr: 'scared',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'grimace' }] }],
      front: (t) => { let s = ''; for (let i = 0; i < 5; i++) { const q = (t * .7 + i * .2) % 1; s += ell(380 + i * 80, 420 + q * 700, 10, 16, MF_GOO, `opacity="${(1 - q).toFixed(2)}"`); } return s; },
      overlays: [{ type: 'title', lines: ['THE MOLASSES', 'MAN'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're stuck in a brown wave", bg: 'mf_street', bgo: { el: true }, music: 'mischief',
      cam: { s0: 1.05, s1: 1.12, oy: 1300 },
      back: (t) => mfWave(300, 1500, 1.1, t, { debris: true }),
      actors: [{ id: 'hero', x: 560, y: 1820, s: 1.45, pose: 'armsUp', expr: 'scared', shiver: 2,
        keys: [{ at: 'sticky', expr: 'grimace' }, { at: 'freezing', expr: 'shocked' }] }],
      front: (t) => mfGoo(t, 1560),
      sfx: [{ at: 'brown wave', name: 'squish', gain: -4 }, { at: 'freezing', name: 'pop', gain: -8 }],
    },
    { at: "It's going", bg: 'mf_street', bgo: { el: true },
      cam: { s0: 1.0, s1: 1.06 },
      front: (t, lt) => mfWave(-400 + lt * 380, 1560, 1.0, t, { debris: true }) + mfGoo(t, 1700 - 0 * lt),
      overlays: [{ type: 'label', at: 'miles', text: '35 MPH', size: 150, y: 220 }],
      sfx: [{ at: 'going', name: 'whoosh_big', gain: -4 }],
    },
    { at: 'So where did it come from', bg: 'mf_street', bgo: { tank: { x: 760, s: .8, burst: 1 }, el: false, goo: 1500 },
      cam: { s0: 1.0, s1: 1.08, oy: 1250 },
      actors: [{ id: 'hero', x: 360, y: 1860, s: 1.35, goo: 1, expr: 'worried', look: 1, lookY: -1,
        keys: [{ at: 'come from', expr: 'scared' }] }],
      front: (t) => mfGoo(t, 1680),
    },

    // ---------------- BACKSTORY ----------------
    { at: 'Boston', bg: 'mf_street', bgo: { tank: { x: 820, s: .9, leaks: .4 } }, trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt) => mfEl(1040, t, { ground: 1420, train: -200 + lt * 700 }),
      actors: [{ id: 'hero', x: 360, y: 1780, s: 1.45, expr: 'happy', pose: 'wave' }],
      overlays: [{ type: 'location', title: 'BOSTON', sub: '1919', y: 170 }],
    },
    { at: "You're a dock worker", bg: 'mf_harbor',
      cam: { s0: 1.05, s1: 1.1, x1: 30 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.45, expr: 'grimace', pose: 'armsUp', hands: [[-150, -440], [150, -440]],
        keys: [{ at: 'Frozen', shiver: 4 }, { at: 'Frozen', expr: 'worried' }, { at: 'Pennies', expr: 'sad' }] }],
      particles: [{ kind: 'snow', n: 40, seed: 6 }],
      front: (t) => g(rect(-170, -110, 340, 110, '#a0703f', 'stroke="#5e3517" stroke-width="7"') + stroke('M-170,-55 L170,-55 M-60,-110 L-60,0 M60,-110 L60,0', '#5e3517', 6) + MF_TXT(0, -30, 44, '#4a2d14', 'SUGAR'), `translate(540,${1800 - 1.45 * 440 + Math.sin(t * 2.2) * 3}) scale(1.2)`),
      overlays: [{ type: 'label', at: 'North End', until: 'Twelve', text: 'NORTH END', size: 110, y: 170 }, { type: 'label', at: 'Twelve', text: '12 HRS / DAY', size: 110, y: 170 }],
      sfx: [{ at: 'Pennies', name: 'sad', gain: -8 }],
    },
    { at: 'Your street stinks', bg: 'mf_street', bgo: { tank: { x: 880, s: .8, leaks: .4 } },
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'hero', x: 480, y: 1860, s: 1.55, expr: 'neutral', look: 1,
        keys: [{ at: 'stinks', expr: 'sick' }, { at: 'bread', expr: 'grimace' }, { at: 'bread', fx: 'shake', dur: .3, amp: 8 }] }],
      front: (t) => mfSmell(820, 1050, t, 1.2) + mfSmell(300, 1250, t + .7, .9),
      particles: [{ kind: 'flies', n: 6, cx: 540, cy: 900, spread: 900, seed: 5 }],
      sfx: [{ at: 'stinks', name: 'squish', gain: -6 }],
    },
    { at: 'Next door is a giant tank', bg: 'mf_street', bgo: { tank: { x: 620, s: 1.55, leaks: .4 }, el: false },
      cam: { s0: 1.0, s1: 1.1, y1: 80, oy: 700 },
      actors: [{ id: 'hero', x: 220, y: 1820, s: .8, expr: 'shocked', lookY: -1, look: 1 }],
      overlays: [{ type: 'label', at: 'Fifty feet', text: '50 FEET TALL', size: 120, y: 160 }],
      sfx: [{ at: 'giant tank', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'Full of molasses', bg: 'mf_street', bgo: { el: false },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => {
        let s = mfTank(540, 1500, 1.15, t, {});
        // cut-away window showing the sloshing molasses
        const lvl = 1500 - 1.15 * 700 + Math.sin(t * 2) * 10;
        s += rect(300, 1500 - 1.15 * 740, 480, 1.15 * 720, '#2a3038') + path(`M300,${lvl} Q420,${lvl - 30} 540,${lvl} Q660,${lvl + 30} 780,${lvl} L780,${1500 - 20} L300,${1500 - 20}Z`, MF_GOO) + stroke(`M320,${lvl + 40} Q420,${lvl + 10} 520,${lvl + 40}`, MF_GLOSS, 10, 'opacity=".6"');
        return s;
      },
      sfx: [{ at: 'molasses', name: 'squish', gain: -4 }],
    },
    { at: 'Two point three million gallons', bg: 'mf_street', bgo: { tank: { x: 540, s: 1.0, leaks: .4 }, el: false },
      cam: { s0: 1.08, s1: 1.14 },
      overlays: [{ type: 'poster', at: 'Two', lines: [['2,300,000', 'w'], ['GALLONS', 'r']], y: 130 }],
      sfx: [{ at: 'gallons', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'And it leaks', bg: 'mf_street', bgo: { el: false },
      cam: { s0: 1.35, s1: 1.45, oy: 1100 },
      back: (t, lt, sh) => mfTank(540, 1500, 1.3, t, { leaks: .3 + .7 * prog(t, sh.R('A lot'), .4) }),
      sfx: [{ at: 'leaks', name: 'squish', gain: -6 }, { at: 'A lot', name: 'squish', gain: -3 }],
    },
    { at: 'Your kids fill buckets', bg: 'mf_street', bgo: { tank: { x: 540, s: 1.2, leaks: 1 }, el: false },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'kidA', x: 300, y: 1800, s: 1.05, expr: 'happy', pose: 'hold', props: ['bucket'], hands: [[-60, -180], [60, -180]], keys: [{ at: 'only sweet', fx: 'hop', dur: .35, amp: 30 }] },
        { id: 'kidB', x: 780, y: 1800, s: 1.0, expr: 'happy', pose: 'armsUp', keys: [{ at: 'only sweet', fx: 'hop', dur: .35, amp: 30 }] }],
      front: (t) => mfBucket(780, 1350 + Math.sin(t * 3) * 4, 1.0, 1),
      sfx: [{ at: 'only sweet', name: 'little_bell', gain: -8 }],
    },
    { at: "The company's fix", bg: 'mf_office',
      cam: { s0: 1.2, s1: 1.28, oy: 1000 },
      actors: [{ id: 'boss', x: 540, y: 1860, s: 1.55, expr: 'smug', pose: 'point', talk: true, keys: [{ at: 'fix$', talk: false }] }],
      sfx: [{ at: 'fix', name: 'ding', gain: -6 }],
    },
    { at: 'Paint the tank brown', bg: 'mf_street', bgo: { el: false },
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => {
        const k = prog(t, sh.R('paint'), 1.1, Ease.linear);
        return mfTank(540, 1500, 1.15, t, { leaks: 1, paint: k }) + mfBrush(540 + Math.sin(t * 9) * 160, 1500 - 1.15 * 760 + k * 1.15 * 760, 1.3, Math.sin(t * 9) * 20);
      },
      sfx: [{ at: 'paint', name: 'whoosh' }, { at: 'brown', name: 'whoosh', gain: -4 }],
    },
    { at: "Now you can't see the leaks", bg: 'mf_street', bgo: { tank: { x: 600, s: 1.15, leaks: 1, paint: 1 }, el: false },
      cam: { s0: 1.05, s1: 1.1, oy: 1200 },
      actors: [
        { id: 'boss', x: 250, y: 1820, s: 1.3, expr: 'smug', pose: 'hips', keys: [{ at: 'leaks', fx: 'nod', dur: .4 }] },
        { id: 'hero', x: 860, y: 1840, s: 1.3, expr: 'worried', look: -1, flip: true }],
      sfx: [{ at: 'leaks', name: 'sparkle', gain: -6 }],
    },
    { at: 'At night, the tank groans', bg: 'mf_street', bgo: { tank: { x: 620, s: 1.2, paint: 1, leaks: 1, shake: 3 }, night: true, el: false }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      actors: [{ id: 'hero', x: 250, y: 1840, s: 1.2, expr: 'scared', shiver: 2, look: 1 }],
      shakes: [{ at: 'groans', amp: 6, dur: .8 }],
      sfx: [{ at: 'groans', name: 'gong', gain: -6 }],
    },
    { at: 'Your boss says', bg: 'mf_street', bgo: { night: true, el: false, tank: { x: 900, s: .9, paint: 1, leaks: 1 } },
      cam: { s0: 1.2, s1: 1.26, oy: 1000 },
      actors: [{ id: 'boss', x: 480, y: 1860, s: 1.55, expr: 'happy', talk: true, pose: 'hips', keys: [{ at: 'normal$', talk: false }] }],
      overlays: [{ type: 'bubble', at: "that's normal", text: "THAT'S<br>NORMAL.", x: 760, y: 700 }],
    },
    { at: 'January fifteenth', bg: 'mf_street', bgo: { warm: true, tank: { x: 820, s: .9, paint: 1, leaks: 1 } }, trans: 'flash', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 380, y: 1800, s: 1.45, expr: 'neutral', keys: [{ at: 'warm', expr: 'happy', sweat: true }, { at: 'warm', fx: 'hop', dur: .3, amp: 20 }] }],
      overlays: [{ type: 'label', at: 'January', text: 'JAN 15, 1919', size: 130, y: 170 }],
    },
    { at: 'Lunch is stale bread', bg: 'mf_harbor',
      cam: { s0: 1.15, s1: 1.22, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.5, expr: 'sad', pose: 'chew', chew: true }],
      front: (t) => mfSandwich(540, 1820 - 1.5 * 340, 1.2),
    },
    { at: 'Then a sound', bg: 'mf_harbor',
      cam: { s0: 1.15, s1: 1.2, oy: 1100 },
      actors: [{ id: 'hero', x: 540, y: 1820, s: 1.5, expr: 'neutral', pose: 'chew',
        keys: [{ at: 'machine', expr: 'shocked', pose: 'stand' }, { at: 'machine', fx: 'shake', dur: .4, amp: 10 }, { at: 'machine', look: 1, dur: .15 }] }],
      front: (t, lt, sh) => t < sh.R('machine') ? mfSandwich(540, 1820 - 1.5 * 340, 1.2) : mfSandwich(700, 1820 - 1.5 * 340 + (t - sh.R('machine')) * 900, 1.2),
      sfx: [{ at: 'machine', name: 'pop_hi', gain: -8 }, { at: 'machine+0.12', name: 'pop_hi', gain: -8 }, { at: 'machine+0.24', name: 'pop_hi', gain: -8 }, { at: 'gun', name: 'pop_hi', gain: -8 }, { at: 'gun+0.12', name: 'pop_hi', gain: -8 }],
    },
    { at: 'The rivets are popping', bg: 'mf_street', bgo: { el: false }, music: 'dark',
      cam: { s0: 1.3, s1: 1.4, oy: 900 },
      back: (t, lt, sh) => mfTank(540, 1500, 1.2, t, { paint: 1, leaks: 1, shake: 6, rivets: t - sh.R('rivets') }),
      shakes: [{ at: 'popping', amp: 8, dur: .6 }],
      sfx: [{ at: 'rivets', name: 'pop' }, { at: 'rivets+0.15', name: 'pop' }, { at: 'popping', name: 'pop_hi' }, { at: 'popping+0.15', name: 'pop' }],
    },
    { at: 'And the tank just', bg: 'mf_street', bgo: { el: false }, music: null,
      cam: { s0: 1.05, s1: 1.15, oy: 1200 },
      back: (t, lt, sh) => mfTank(540, 1500, 1.1, t, { paint: 1, leaks: 1, shake: t < sh.R('opens') ? 4 : 0, burst: prog(t, sh.R('opens'), .6, Ease.out) }),
      overlays: [{ type: 'flash', at: 'opens', dur: .25, color: '#fff' }],
      shakes: [{ at: 'opens', amp: 30, dur: .6 }],
      sfx: [{ at: 'opens', name: 'boom' }],
    },

    // ---------------- THE WAVE ----------------
    { at: 'A wave of molasses', bg: 'mf_street', bgo: { el: true }, trans: 'flash', music: 'dark',
      cam: { s0: 1.0, s1: 1.1, oy: 1700 },
      back: (t, lt) => mfWave(100 + lt * 80, 1520, 1.7, t, { debris: true }),
      actors: [{ id: 'hero', x: 800, y: 1860, s: .9, expr: 'shocked', lookY: -1, look: -1, flip: true, keys: [{ at: 'feet', expr: 'scared' }] }],
      front: (t) => mfGoo(t, 1880),
      overlays: [{ type: 'label', at: 'feet high', text: '25 FEET', size: 150, y: 180 }],
      sfx: [{ at: 'wave', name: 'whoosh_big' }, { at: 'feet', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'It flattens houses', bg: 'mf_street', bgo: { el: false },
      cam: { s0: 1.05, s1: 1.1 },
      back: (t, lt, sh) => { const q = prog(t, sh.R('flattens'), .6, Ease.in); return mfTenement(300, 1400 + q * 80, 1.2, { col: '#9a4436', rot: q * 80 }); },
      front: (t, lt, sh) => mfGoo(t, 1480 - 120 * prog(t, sh.R('flattens'), .6)),
      sfx: [{ at: 'flattens', name: 'thud' }, { at: 'houses', name: 'boom', gain: -6 }],
    },
    { at: 'It throws a truck', bg: 'mf_harbor', bgo: { pier: false, waterY: 1200 },
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt, sh) => {
        const t0 = sh.R('throws'), q = clamp((t - t0) / 1.0);
        const x = lerp(-150, 700, q), y = lerp(900, 1300, q) - 500 * Math.sin(q * Math.PI);
        return (q < 1 ? mfTruck(x, y, 1.2, q * 400) : '') + mfSplash(700, 1300, t, t0 + 1.0, 1.4);
      },
      sfx: [{ at: 'throws', name: 'whoosh_big' }, { at: 'harbor', name: 'thud', gain: -2 }],
    },
    { at: 'You run', bg: 'mf_street', bgo: { el: true }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt) => mfWave(-300 + lt * 200, 1560, 1.2, t),
      actors: [{ id: 'hero', x: 700, y: 1800, s: 1.35, expr: 'scared', pose: 'armsUp',
        keys: [{ at: 0, fx: 'hop', dur: .3, amp: 40 }, { at: .35, fx: 'hop', dur: .3, amp: 40 }, { at: 'glue', expr: 'grimace' }] }],
      front: (t, lt) => mfGoo(t, 1760),
      sfx: [{ at: 'run', name: 'whoosh_fast' }, { at: 'glue', name: 'squish', gain: -3 }],
    },
    { at: "It's up to your knees", bg: 'mf_street', bgo: { el: false },
      cam: { s0: 1.05, s1: 1.15, oy: 1200 },
      actors: [{ id: 'hero', x: 540, y: 1840, s: 1.5, expr: 'worried', pose: 'armsUp',
        keys: [{ at: 'waist', expr: 'scared' }, { at: 'chest', expr: 'shocked' }, { at: 'chest', shiver: 3 }] }],
      front: (t, lt, sh) => {
        let y = 1840 - 1.5 * 70;
        y -= 1.5 * 110 * prog(t, sh.R('waist'), .4);
        y -= 1.5 * 100 * prog(t, sh.R('chest'), .4);
        return mfGoo(t, y);
      },
      sfx: [{ at: 'knees', name: 'squish', gain: -5 }, { at: 'waist', name: 'squish', gain: -4 }, { at: 'chest', name: 'squish', gain: -2 }],
    },
    { at: "It's so thick", bg: 'mf_street', bgo: { el: false }, music: null, capY: 760,
      cam: { s0: 1.3, s1: 1.45, oy: 1000 },
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.5, expr: 'shocked', pose: 'armsUp', shiver: 3 }],
      front: (t, lt) => mfGoo(t, 1900 - 1.5 * 300 - 40 * clamp(lt / 1.5)),
      sfx: [{ at: 'scream', name: 'squish', gain: -4 }],
    },
    { at: "Rescuers can't reach you", bg: 'mf_street', bgo: { el: false }, music: 'dark',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'sailorA', x: 220, y: 1740, s: 1.2, expr: 'worried', pose: 'point', keys: [{ at: 'stuck', expr: 'shocked' }, { at: 'stuck', fx: 'shake', dur: .4 }] },
        { id: 'sailorB', x: 470, y: 1760, s: 1.2, expr: 'worried', pose: 'armsUp', keys: [{ at: 'stuck', expr: 'scared' }] },
        { id: 'hero', x: 860, y: 1860, s: 1.2, expr: 'scared', pose: 'armsUp', flip: true }],
      front: (t) => mfGoo(t, 1640),
      sfx: [{ at: 'stuck', name: 'squish', gain: -3 }],
    },
    { at: 'Twenty-one people', bg: 'mf_street', bgo: { el: false, goo: 1380 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08 },
      front: (t) => mfGoo(t, 1380) + mfFloatCap(240, 1440, t, 1.1, '#4a4038', 0) + mfFloatCap(560, 1500, t, 1.0, '#3d5a80', 1.5) + mfFloatCap(860, 1460, t, 1.1, '#7a3b2a', 3) + mfBucket(420, 1700, 1.2, 1),
      overlays: [{ type: 'label', at: 'people', text: '21', size: 200, y: 200 }],
      sfx: [{ at: 'never', name: 'sad', gain: -6 }],
    },
    { at: 'You get pulled out', bg: 'mf_street', bgo: { el: false, goo: 1500, night: true }, music: 'wonder',
      cam: { s0: 1.05, s1: 1.1 },
      actors: [
        { id: 'sailorA', x: 220, y: 1760, s: 1.2, expr: 'happy', pose: 'swing' },
        { id: 'hero', x: 700, y: 1900, s: 1.35, goo: 1, expr: 'sick', pose: 'armsUp',
          keys: [{ at: 'pulled', y: 1800, dur: .6, ease: 'out' }, { at: 'Alive', expr: 'grimace' }, { at: 'Barely', expr: 'sick' }, { at: 'Barely', shiver: 4 }] }],
      front: (t) => mfGoo(t, 1740) + stroke('M300,1290 Q480,1300 640,1270', '#c9a27a', 14),
      sfx: [{ at: 'pulled', name: 'squish' }, { at: 'Barely', name: 'sad', gain: -6 }],
    },

    // ---------------- AFTERMATH ----------------
    { at: 'The company says', bg: 'mf_office', music: 'mischief',
      cam: { s0: 1.15, s1: 1.22, oy: 1000 },
      actors: [{ id: 'boss', x: 480, y: 1860, s: 1.55, expr: 'angry', pose: 'point', talk: true, keys: [{ at: 'up$', talk: false }] }],
      front: (t, lt, sh) => t >= sh.R('anarchists') ? mfBomb(840, 1040, 1.2, t) : '',
      overlays: [{ type: 'bubble', at: 'anarchists', text: 'ANARCHISTS<br>DID IT!', x: 540, y: 560 }],
      sfx: [{ at: 'anarchists', name: 'pop' }, { at: 'blew', name: 'boom', gain: -8 }],
    },
    { at: 'You wait six years', bg: 'mf_street', bgo: { el: false, night: true },
      cam: { s0: 1.05, s1: 1.12 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.45, goo: .5, expr: 'sad', pose: 'hold', hands: [[-40, -220], [40, -220]] }],
      front: (t) => circ(540, 1800 - 1.45 * 220, 22, '#c98a3a', 'stroke="#8a5a1a" stroke-width="5" opacity="0"'),
      particles: [{ kind: 'snow', n: 40, seed: 9 }],
      overlays: [{ type: 'day', at: 'six years', from: 1, to: 2190, countDur: 1.0, y: 170 }],
      sfx: [{ at: 'cent', name: 'sad', gain: -6 }],
    },
    { at: 'A judge finally says', bg: 'mf_office', bgo: { court: true },
      cam: { s0: 1.15, s1: 1.2, oy: 1000 },
      actors: [{ id: 'judge', x: 540, y: 1860, s: 1.55, expr: 'angry', pose: 'swing', talk: true, keys: [{ at: 'junk$', talk: false }] }],
      front: (t, lt, sh) => { const k = prog(t, sh.R('no'), .15, Ease.in); return rect(-200, 1560, W + 400, 400, '#5a3a22', 'stroke="#3a2414" stroke-width="8"') + mfGavel(540 + 1.55 * 162, 1860 - 1.55 * 410, 1.4, -70 + k * 70); },
      sfx: [{ at: 'no', name: 'thud' }, { at: 'junk', name: 'thud' }],
    },
    { at: 'And the twist', bg: 'sunvoid', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t, lt, sh) => { const k = prog(t, sh.R('alcohol'), .4, Ease.out); return mfBarrel(540, 1300, 1.6 + k * .2, k > .5 ? 'ALCOHOL' : 'MOLASSES'); },
      actors: [{ id: 'hero', x: 220, y: 1840, s: 1.2, expr: 'neutral', look: 1, keys: [{ at: 'alcohol', expr: 'shocked' }] }],
      sfx: [{ at: 'twist', name: 'riser', gain: -6 }, { at: 'alcohol', name: 'reveal_hit' }],
    },
    { at: 'The next day', bg: 'mf_street', bgo: { el: false, goo: 1560 },
      cam: { s0: 1.05, s1: 1.1 },
      actors: [{ id: 'hero', x: 800, y: 1860, s: 1.35, goo: .8, expr: 'shocked', look: -1, flip: true, keys: [{ at: 'bans', expr: 'grimace' }] }],
      front: (t, lt, sh) => { const k = prog(t, sh.R('America'), .4, Ease.out); return mfNewspaper(360, 1000, .4 + k * 1.2, -8 + k * 14); },
      sfx: [{ at: 'America', name: 'whoosh' }, { at: 'bans', name: 'reveal_hit', gain: -4 }],
    },
    { at: 'And on hot days', bg: 'mf_today', music: 'wonder',
      cam: { s0: 1.05, s1: 1.12 },
      actors: [
        { id: 'kidA', x: 220, y: 1760, s: 1.0, expr: 'happy', hat: null, outfit: 'tunic', robe: '#e0443e', keys: [{ at: 'smells', expr: 'shocked' }] },
        { id: 'kidB', x: 860, y: 1760, s: 1.0, expr: 'happy', robe: '#f2c230', keys: [{ at: 'smells', expr: 'worried' }] }],
      front: (t) => mfSmell(540, 1760, t, 1.5),
      sfx: [{ at: 'smells', name: 'sparkle', gain: -6 }],
    },
    { at: 'This is based on a true story', bg: 'mf_today',
      cam: { s0: 1.0, s1: 1.15, oy: 1300 },
      front: (t) => mfPlaque(540, 1500, 1.1),
    },
    { at: 'Just look up', bg: 'mf_today',
      cam: { s0: 1.3, s1: 1.42, oy: 1300 },
      front: (t, lt, sh) => {
        let s = mfPlaque(540, 1500, 1.1);
        const t0 = sh.R('Flood$+0.3');
        if (t > t0) { const q = clamp((t - t0) / .5); s += path(`M-200,-200 L${W + 200},-200 L${W + 200},${-200 + q * 700} ` + [...Array(12)].map((_, i) => `L${W + 100 - i * 110},${-200 + q * (700 + (i % 2) * 180)}`).join(' ') + 'Z', MF_GOO); }
        return s;
      },
      overlays: [{ type: 'search', at: 'Just look', text: 'MOLASSES FLOOD', typeDur: 1.0, y: 140 }],
      sfx: [{ at: 'Flood$+0.3', name: 'squish', gain: -2 }],
    },
  ],
};
