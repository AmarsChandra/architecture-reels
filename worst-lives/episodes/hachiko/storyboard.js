// THE WAITING DOG — storyboard (Hachikō, Shibuya Station, 1925–1935).
// Episode-only art lives here (WORKFLOW Step 3b): the Akita character (sitting / walking / lying /
// jumping / bronze), fedora + round glasses + moustache, 1920s Shibuya Station, platform + train,
// home, office, cemetery, modern Shibuya, campus backgrounds, and props.

// =====================================================================
// AKITA CHARACTER (flat, thick-outline peg-doll look; head sits where a human head does,
// so the engine's face tracking keeps captions off his face)
// =====================================================================
function hkPal(o) {
  if (o.bronze) return { fur: '#8a6b3e', furD: '#5e4522', light: '#a3844f', patch: '#7a5c32', inner: '#6a4e28', ink: '#3a2812', nose: '#4a3418', bronze: true };
  if (o.old) return { fur: '#eee6d8', furD: '#cfc3ae', light: '#fbf8f2', patch: '#dccdb2', inner: '#e8a8a2', ink: '#3a2416', nose: '#2a1a10' };
  return { fur: '#f4dfb6', furD: '#d9bd8a', light: '#fffaf0', patch: '#eac48c', inner: '#f2a3a0', ink: '#3a2416', nose: '#2a1a10' };
}

function hkEar(side, o, P) {
  const e = o.expr || 'neutral', t = o.t || 0;
  const droop = o.earsDown ?? (['sad', 'worried', 'scared', 'sick', 'sleep', 'grimace'].includes(e) ? 1 : 0);
  let rot = 12 + droop * 26;
  if (o.perk) rot += Math.sin(t * 14) * 4;
  // Hachi's ear flopped down in old age
  const flop = o.flop && side === 1;
  if (flop) rot = 112;
  const shape = path('M-40,8 L-8,-104 Q2,-114 12,-104 L40,8Z', P.fur, `stroke="${P.ink}" stroke-width="7" stroke-linejoin="round"`)
    + path('M-20,0 L-2,-72 Q4,-78 10,-72 L22,0Z', P.inner, P.bronze ? '' : 'opacity=".85"');
  return g(shape, `translate(${side * 56},-58) rotate(${side * rot})`);
}

function hkHead(o, P) {
  const r = 100, e = o.expr || 'neutral', t = o.t || 0;
  let s = hkEar(-1, o, P) + hkEar(1, o, P);
  // fluffy cheek ruff
  s += path('M-96,-10 L-124,14 L-104,28 L-122,52 L-94,60 L-96,82 L-60,84 L60,84 L96,82 L94,60 L122,52 L104,28 L124,14 L96,-10Z', P.fur, `stroke="${P.ink}" stroke-width="6" stroke-linejoin="round"`);
  s += circ(0, 0, r, P.fur, `stroke="${P.ink}" stroke-width="6"`);
  // urajiro: pale cheeks + muzzle, soft tan forehead
  s += ell(0, -62, 56, 34, P.patch, 'opacity=".75"');
  s += ell(-52, 48, 40, 30, P.light, P.bronze ? 'opacity=".25"' : '') + ell(52, 48, 40, 30, P.light, P.bronze ? 'opacity=".25"' : '');
  s += path(`M${-r * .55},${-r * .7} Q${-r * .2},${-r * .92} ${r * .15},${-r * .85}`, 'none', `stroke="#fff" stroke-width="8" opacity=".22" stroke-linecap="round"`);
  if (!P.bronze && e !== 'sleep') s += ell(-70, 26, 16, 10, '#f08a8a', 'opacity=".45"') + ell(70, 26, 16, 10, '#f08a8a', 'opacity=".45"');
  // eyes + brows (shared with the human cast; small Akita eyes)
  s += g(eyes({ ...o, skin: P.fur, browColor: P.ink }, r), 'translate(0,-6) scale(.9)');
  // muzzle
  s += ell(0, 46, 52, 38, P.light, `stroke="${P.furD}" stroke-width="4"`);
  const my = 52;
  if (o.pant || e === 'happy') {
    s += path(`M-28,${my} Q0,${my + 44} 28,${my}Z`, '#5a1f14', `stroke="${P.ink}" stroke-width="4.5"`);
    const tl = o.pant ? 34 + Math.sin(t * 12) * 5 : 18;
    s += path(`M-14,${my + 12} L-14,${my + tl} Q0,${my + tl + 16} 14,${my + tl} L14,${my + 12}Z`, '#e8706a', `stroke="${P.ink}" stroke-width="4"`) + stroke(`M0,${my + 14} L0,${my + tl}`, '#c0504a', 3);
  } else if (e === 'shocked' || e === 'scared') {
    s += stroke(`M0,30 L0,${my - 6}`, P.ink, 4.5) + ell(0, my + 10, 12, 15, '#5a1f14', `stroke="${P.ink}" stroke-width="4.5"`);
  } else if (e === 'sad' || e === 'worried' || e === 'sick' || e === 'grimace') {
    s += stroke(`M0,30 L0,${my - 4}`, P.ink, 4.5) + stroke(`M-22,${my + 12} Q0,${my - 4} 22,${my + 12}`, P.ink, 5);
  } else {
    s += stroke(`M0,30 L0,${my}`, P.ink, 4.5) + stroke(`M-24,${my - 2} Q-12,${my + 12} 0,${my} Q12,${my + 12} 24,${my - 2}`, P.ink, 5);
  }
  s += path('M-20,16 Q0,6 20,16 Q16,34 0,36 Q-16,34 -20,16Z', P.nose) + ell(-6, 18, 6, 3.5, '#fff', 'opacity=".55"');
  if (o.tear) s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(-40,${16 + (t * 40) % 30}) scale(1.2)"`);
  if (o.wet) s += path('M0,-14 Q10,2 0,10 Q-10,2 0,-14Z', '#8fd3ff', `transform="translate(86,-50) scale(1.3)"`);
  return s;
}

function hkTail(P, o) {
  const t = o.t || 0;
  const wag = o.wag ? Math.sin(t * 16) * 14 : Math.sin(t * 2) * 3;
  const d = 'M0,0 C70,-10 110,-90 70,-140 C40,-176 -10,-150 10,-110';
  return g(stroke(d, P.ink, 52) + stroke(d, P.fur, 38) + stroke('M60,-120 C40,-140 20,-130 22,-112', P.light, 10, P.bronze ? 'opacity=".2"' : 'opacity=".8"'), `translate(70,-120) rotate(${wag})`);
}

function hkCollar(o, P, x = 0, y = -284, s = 1) {
  if (!o.collar || P.bronze) return '';
  return g(path('M-64,0 Q0,34 64,0 L62,22 Q0,58 -62,22Z', '#c9302c', `stroke="${P.ink}" stroke-width="4"`) + circ(0, 38, 12, '#f2c230', 'stroke="#b88a12" stroke-width="3"'), `translate(${x},${y}) scale(${s})`);
}

function hkSitBody(o, P) {
  const A = `stroke="${P.ink}" stroke-width="6" stroke-linejoin="round"`;
  let s = hkTail(P, o);
  s += ell(-92, -66, 70, 64, P.fur, A) + ell(92, -66, 70, 64, P.fur, A);
  s += path('M-92,-24 Q-110,-220 -62,-300 L62,-300 Q110,-220 92,-24 Z', P.fur, A);
  s += path('M-40,-290 Q0,-220 40,-290 Q30,-190 0,-176 Q-30,-190 -40,-290Z', P.light, P.bronze ? 'opacity=".2"' : 'opacity=".9"');
  for (const lx of [-60, 18]) s += rect(lx, -196, 42, 188, P.fur, 'rx="18"');
  s += stroke('M-18,-186 L-18,-24 M18,-186 L18,-24', P.furD, 5);
  for (const px of [-40, 40]) s += ell(px, -12, 38, 20, P.fur, A) + stroke(`M${px - 10},-22 L${px - 10},-6 M${px + 10},-22 L${px + 10},-6`, P.ink, 4);
  s += hkCollar(o, P);
  return s;
}

function hkWalkBody(o, P) {
  const A = `stroke="${P.ink}" stroke-width="6" stroke-linejoin="round"`, t = o.t || 0;
  let s = '';
  const leg = (x, ph, back) => { const a = Math.sin(t * 11 + ph) * 22; return g(rect(-20, 0, 40, 150, back ? P.furD : P.fur, `rx="18" stroke="${P.ink}" stroke-width="5"`) + ell(0, 150, 28, 14, back ? P.furD : P.fur, `stroke="${P.ink}" stroke-width="5"`), `translate(${x},-170) rotate(${a})`); };
  s += leg(-70, Math.PI, true) + leg(120, 0, true);
  s += g(hkTail(P, o), 'translate(120,-60)');
  s += ell(30, -200, 180, 82, P.fur, A);
  s += ell(-40, -168, 90, 44, P.light, P.bronze ? 'opacity=".2"' : 'opacity=".9"');
  s += leg(-110, 0, false) + leg(90, Math.PI, false);
  s += path('M-150,-260 Q-120,-330 -60,-290 L-50,-180 L-150,-200Z', P.fur, A);
  s += hkCollar(o, P, -118, -322, .85);
  return s;
}

function hkLieBody(o, P) {
  const A = `stroke="${P.ink}" stroke-width="6" stroke-linejoin="round"`;
  let s = g(hkTail(P, o), 'translate(120,10) scale(.8)');
  s += ell(60, -80, 210, 82, P.fur, A) + ell(170, -70, 80, 66, P.fur, A);
  s += rect(-230, -46, 190, 40, P.fur, `rx="20" ${A}`) + rect(-210, -26, 170, 40, P.fur, `rx="20" ${A}`);
  return s;
}

function hkJumpBody(o, P) { // up on hind legs, front paws reaching forward-up (to the right)
  const A = `stroke="${P.ink}" stroke-width="6" stroke-linejoin="round"`;
  let s = hkTail(P, o);
  s += rect(-70, -160, 44, 160, P.fur, `rx="18" ${A}`) + rect(20, -160, 44, 160, P.fur, `rx="18" ${A}`);
  s += ell(-48, -6, 34, 16, P.fur, A) + ell(42, -6, 34, 16, P.fur, A);
  s += path('M-86,-130 Q-110,-260 -60,-310 L62,-310 Q110,-260 86,-130 Q0,-100 -86,-130Z', P.fur, A);
  s += path('M-40,-300 Q0,-230 40,-300 Q30,-200 0,-186 Q-30,-200 -40,-300Z', P.light, P.bronze ? 'opacity=".2"' : 'opacity=".9"');
  for (const [x0, x1, y1] of [[-30, 140, -350], [30, 170, -290]]) s += stroke(`M${x0},-250 Q${(x0 + x1) / 2},${y1 + 40} ${x1},${y1}`, P.ink, 50) + stroke(`M${x0},-250 Q${(x0 + x1) / 2},${y1 + 40} ${x1},${y1}`, P.fur, 38) + circ(x1, y1, 24, P.fur, A);
  s += hkCollar(o, P);
  return s;
}

function Akita(o) {
  const P = hkPal(o);
  let s = '';
  if (o.shadow !== false) s += ell(o.lie ? 0 : 0, 0, o.lie || o.walk ? 230 : 160, 18, '#000', 'opacity=".18"');
  let hx = o.headX || 0, hy = -390 + (o.headDY || 0), hs = 1.12, hr = o.headRot || 0;
  if (o.walk) { s += hkWalkBody(o, P); hx += -150; hy = -350 + (o.headDY || 0); hs = 1.0; }
  else if (o.lie) { s += hkLieBody(o, P); hx += -200; hy = -130; hs = .95; hr += -8; }
  else if (o.jump) { s += hkJumpBody(o, P); }
  else s += hkSitBody(o, P);
  if (o.puppy) { hs = 1.4; hy = -370 + (o.headDY || 0); }
  s += g(hkHead(o, P), `translate(${hx},${hy}) rotate(${hr}) scale(${hs})`);
  return s;
}
const _CharHK = Char;
Char = o => o.dog ? Akita(o) : _CharHK(o);

// ---- human extras: fedora, round glasses, moustache, station cap, bronze people
const _hatHK = hat;
hat = (o, r) => {
  let s = '';
  if (o.glasses) s += circ(-r * .38, -r * .08, r * .3, 'none', `stroke="${o.bronzeP ? '#3a2812' : '#2a1a10'}" stroke-width="6"`) + circ(r * .38, -r * .08, r * .3, 'none', `stroke="${o.bronzeP ? '#3a2812' : '#2a1a10'}" stroke-width="6"`) + stroke(`M${-r * .08},${-r * .1} L${r * .08},${-r * .1}`, '#2a1a10', 5);
  if (o.stache) s += path(`M0,${r * .3} Q${-r * .3},${r * .2} ${-r * .46},${r * .42} Q${-r * .22},${r * .36} 0,${r * .42} Q${r * .22},${r * .36} ${r * .46},${r * .42} Q${r * .3},${r * .2} 0,${r * .3}Z`, o.hairColor || '#2a1d17');
  if (o.hat === 'fedora') {
    const c = o.hatCol || '#5b4a3a';
    s += ell(0, -r * .5, r * 1.35, r * .22, c, `stroke="${shade(c, -.35)}" stroke-width="5"`)
      + path(`M${-r * .78},${-r * .5} Q${-r * .85},${-r * 1.35} ${-r * .3},${-r * 1.3} Q0,${-r * 1.15} ${r * .3},${-r * 1.3} Q${r * .85},${-r * 1.35} ${r * .78},${-r * .5}Z`, c, `stroke="${shade(c, -.35)}" stroke-width="5"`)
      + rect(-r * .8, -r * .72, r * 1.6, r * .2, shade(c, -.45));
    return s;
  }
  if (o.hat === 'stationcap') {
    const c = o.capColor || '#2b3550';
    s += path(`M${-r * .9},${-r * .5} L${-r * 1.0},${-r * 1.05} Q0,${-r * 1.3} ${r * 1.0},${-r * 1.05} L${r * .9},${-r * .5}Z`, c, `stroke="${shade(c, -.4)}" stroke-width="5"`)
      + path(`M${-r * .95},${-r * .5} Q0,${-r * .3} ${r * .95},${-r * .5} Q0,${-r * .15} ${-r * .95},${-r * .5}Z`, '#15161f')
      + rect(-r * .9, -r * .62, r * 1.8, r * .12, '#c9a227') + circ(0, -r * .85, r * .12, '#f2c230');
    return s;
  }
  return s + _hatHK(o, r);
};

// bronze human (the 2015 statue of the professor)
const BRONZE_H = { skin: '#8a6b3e', robe: '#7a5c32', belt: '#7a5c32', collar: '#a3844f', hairColor: '#5e4522', hatCol: '#6e5230', noBlush: true, bronzeP: true, pattern: 'none' };

// =====================================================================
// BACKGROUNDS
// =====================================================================
function hkSkyFor(tod) {
  if (tod === 'evening') return sky([[0, '#5b4a8a'], [.5, '#e8907a'], [1, '#f6cf9a']]);
  if (tod === 'night') return sky([[0, '#121a3a'], [.6, '#26345e'], [1, '#3a4672']]);
  if (tod === 'rain') return sky([[0, '#5c6678'], [1, '#9aa3b2']]);
  if (tod === 'snow') return sky([[0, '#8a93b8'], [1, '#dfe3ee']]);
  if (tod === 'summer') return sky([[0, '#3fa0e0'], [1, '#bfe6f7']]);
  return sky([[0, '#8fc3e8'], [.6, '#f6e2c4'], [1, '#f9ecd6']]);
}
function hkStationBuilding(x, y, s, o = {}) {
  const night = o.tod === 'night', eve = o.tod === 'evening';
  const wall = '#efe3c8', timber = '#5a3a22', roof = '#4a5568';
  let b = '';
  // low wings
  for (const sd of [-1, 1]) {
    b += rect(sd > 0 ? 240 : -640, -300, 400, 300, wall, `stroke="${timber}" stroke-width="8"`);
    b += path(`M${sd > 0 ? 220 : -660},-300 L${sd > 0 ? 660 : -220},-300 L${sd > 0 ? 620 : -260},-380 L${sd > 0 ? 260 : -620},-380Z`, roof, 'stroke="#2e3645" stroke-width="6"');
    for (let i = 0; i < 3; i++) { const wx = (sd > 0 ? 280 : -600) + i * 120; b += rect(wx, -240, 80, 110, night || eve ? '#ffd56b' : '#8fb2d0', `stroke="${timber}" stroke-width="6"`) + stroke(`M${wx + 40},-240 L${wx + 40},-130 M${wx},-185 L${wx + 80},-185`, timber, 4); }
    for (const px of [sd > 0 ? 240 : -640, sd > 0 ? 640 : -240]) b += rect(px - 8, -300, 16, 300, timber);
  }
  // centre hall with gable
  b += rect(-260, -460, 520, 460, wall, `stroke="${timber}" stroke-width="8"`);
  b += path('M-310,-460 L0,-660 L310,-460Z', roof, 'stroke="#2e3645" stroke-width="7" stroke-linejoin="round"') + path('M-230,-470 L0,-620 L230,-470Z', '#5a6678');
  for (const px of [-260, -130, 130, 260]) b += rect(px - 9, -460, 18, 460, timber);
  b += rect(-260, -470, 520, 18, timber);
  // sign board 渋谷驛 (old form)
  b += rect(-190, -430, 380, 96, '#f8f2e2', `stroke="${timber}" stroke-width="8" rx="6"`) + `<text x="0" y="-360" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="70" fill="#2a1a10">渋谷驛</text>`;
  // clock
  if (o.clock !== false) {
    const hh = o.clockH ?? 4, mm = o.clockM ?? 0;
    const cy = -560, ah = (hh % 12 + mm / 60) * 30 - 90, am = mm * 6 - 90;
    b += circ(0, cy, 48, '#fffaf0', `stroke="${timber}" stroke-width="8"`) + stroke(`M0,${cy} L${Math.cos(ah * Math.PI / 180) * 26},${cy + Math.sin(ah * Math.PI / 180) * 26}`, '#2a1a10', 7) + stroke(`M0,${cy} L${Math.cos(am * Math.PI / 180) * 38},${cy + Math.sin(am * Math.PI / 180) * 38}`, '#2a1a10', 5) + circ(0, cy, 6, '#c9302c');
  }
  // entrance: dark doorway with gate posts
  b += rect(-130, -300, 260, 300, night ? '#2a2030' : '#4a3a30') + rect(-130, -300, 260, 300, 'none', `stroke="${timber}" stroke-width="10"`);
  if (night || eve) b += rect(-120, -290, 240, 290, '#ffd56b', 'opacity=".35"');
  for (const gx of [-90, -30, 30, 90]) b += rect(gx - 10, -110, 20, 110, '#8a5a34', `stroke="${timber}" stroke-width="3"`) + rect(gx - 22, -118, 44, 14, '#6e4428');
  return g(b, `translate(${x},${y}) scale(${s})`);
}
function hkLamp(x, y, s = 1, on = false) {
  return g(rect(-8, -430, 16, 430, '#2b2d42') + rect(-30, -480, 60, 60, on ? '#ffe9a8' : '#f3efe6', 'stroke="#2b2d42" stroke-width="6"') + path('M-40,-480 L40,-480 L0,-510Z', '#2b2d42') + (on ? circ(0, -450, 110, '#ffd56b', 'opacity=".2"') : ''), `translate(${x},${y}) scale(${s})`);
}
BG.station = (t, o = {}) => {
  const tod = o.tod || 'day', px = o.px || 0;
  let s = hkSkyFor(tod);
  if (tod === 'night') { const R = rng(3); for (let i = 0; i < 40; i++) s += circ(R() * W, R() * 700, 1.5 + R() * 2, '#fff', `opacity="${.3 + .5 * Math.abs(Math.sin(t * 2 + i))}"`); s += moon(860, 260, 70); }
  else if (tod === 'evening') s += sun(820, 560, 150, '#f08a5a');
  else if (tod === 'summer') s += sun(850, 300, 150, '#ffd24a', {}) + circ(850, 300, 240, '#fff3a8', 'opacity=".25"');
  else if (tod === 'day') s += sun(200, 330, 120, '#f2a37a') + cloud(820, 300, .8, '#fbeee6');
  // distant low town + trees
  const town = tod === 'night' ? '#2e3454' : tod === 'rain' ? '#7a8294' : '#c9a98a';
  for (let i = 0; i < 9; i++) s += rect(-120 + i * 150 + px * .2, 880 - (i % 3) * 40, 140, 200, town, 'opacity=".75"') + path(`M${-130 + i * 150 + px * .2},${880 - (i % 3) * 40} L${-50 + i * 150 + px * .2},${830 - (i % 3) * 40} L${30 + i * 150 + px * .2},${880 - (i % 3) * 40}Z`, shade(town, -.2), 'opacity=".75"');
  s += hkStationBuilding(540 + px * .5, 1240, 1.0, o);
  s += ground(1230, tod === 'snow' ? '#eef1f8' : tod === 'night' ? '#6a6478' : '#c9ab84', tod === 'snow' ? '#ffffff' : null);
  if (tod !== 'snow') for (let i = 0; i < 14; i++) for (let j = 0; j < 5; j++) s += ell(-40 + i * 90 + (j % 2) * 45, 1290 + j * 120 + j * j * 12, 36 + j * 6, 10 + j * 3, '#000', 'opacity=".06"');
  s += hkLamp(70 + px * .7, 1260, 1, tod === 'night' || tod === 'evening') + hkLamp(1010 + px * .7, 1260, 1, tod === 'night' || tod === 'evening');
  if (tod === 'rain') { const R = rng(8); for (let i = 0; i < 90; i++) { const x = R() * W, y = ((R() * H + t * 1600) % (H + 200)) - 100; s += stroke(`M${x},${y} l-10,50`, '#dfe8f5', 4, 'opacity=".6"'); } s += rect(-200, 1230, W + 400, 700, '#8fa3c0', 'opacity=".25"'); }
  if (tod === 'snow') s += particles(t, 'snow', 70, 4);
  if (tod === 'summer') s += rect(-200, -200, W + 400, H + 400, '#ffb347', 'opacity=".08"');
  if (o.petals) s += particles(t, 'petals', 24, 9);
  return s;
};

function hkTrain(x, y, s = 1, o = {}) {
  const body = '#6e3b2a', trim = '#e0b863', ink = '#2a1a10';
  let tr = '';
  for (let c = 0; c < 2; c++) {
    const cx = c * 900;
    tr += rect(cx, -460, 880, 400, body, `stroke="${ink}" stroke-width="8" rx="26"`) + path(`M${cx + 10},-460 Q${cx + 440},-540 ${cx + 870},-460Z`, '#3a3f4a', `stroke="${ink}" stroke-width="6"`);
    tr += rect(cx, -180, 880, 16, trim);
    for (let i = 0; i < 5; i++) { const wx = cx + 50 + i * 165; tr += rect(wx, -400, 120, 130, o.night ? '#ffd56b' : '#cfe3ef', `stroke="${ink}" stroke-width="6" rx="8"`); if (o.people && (i + c) % 2 === 0) tr += circ(wx + 60, -310, 32, '#2a1d17', 'opacity=".55"') + rect(wx + 30, -290, 60, 20, '#2a1d17', 'opacity=".55"'); }
    tr += rect(cx + 380, -410, 120, 340, o.doorOpen ? '#2a2030' : '#8a4a34', `stroke="${ink}" stroke-width="6"`);
    for (const wx of [cx + 120, cx + 760]) tr += circ(wx, -50, 50, '#2b2d42', `stroke="${ink}" stroke-width="6"`) + circ(wx, -50, 16, '#8a96a2');
  }
  return g(tr, `translate(${x},${y}) scale(${s})`);
}
BG.platform = (t, o = {}) => {
  const tod = o.tod || 'evening';
  let s = hkSkyFor(tod);
  if (tod === 'evening') s += sun(300, 620, 170, '#f08a5a');
  for (let i = 0; i < 8; i++) s += rect(-100 + i * 170, 760 - (i % 3) * 50, 150, 300, tod === 'night' ? '#2e3454' : '#c9a0a0', 'opacity=".6"');
  // track bed
  s += rect(-200, 1040, W + 400, 160, '#6a5a4e') + stroke('M-200,1080 L1280,1080 M-200,1150 L1280,1150', '#9aa3ad', 10);
  for (let i = 0; i < 20; i++) s += rect(-200 + i * 80, 1070, 30, 100, '#4a3a2e');
  // the train
  if (o.trainX !== undefined) s += hkTrain(o.trainX, 1160, 1, { night: tod === 'night', doorOpen: o.doorOpen, people: o.people });
  // platform
  s += rect(-200, 1190, W + 400, 800, '#b9ab94') + rect(-200, 1190, W + 400, 30, '#f2c230') + rect(-200, 1220, W + 400, 10, '#8a7a64');
  // canopy + posts
  s += rect(-200, 180, W + 400, 70, '#5a3a22') + path('M-200,250 L1280,250 L1280,280 L-200,280Z', '#3e2816');
  for (const px of [120, 960]) s += rect(px - 14, 250, 28, 960, '#5a3a22');
  // station name board しぶや
  s += g(rect(-180, -60, 360, 120, '#f8f2e2', 'stroke="#2a1a10" stroke-width="8" rx="10"') + `<text x="0" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="80" fill="#2a1a10">しぶや</text>` + stroke('M-120,-60 L-120,-130 M120,-60 L120,-130', '#2a1a10', 8), 'translate(540,420)');
  return s;
};

BG.home = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#6e4a2e');
  s += rect(-200, 0, W + 400, 260, '#7a5232') + rect(-200, 250, W + 400, 30, '#4a2f1a');
  s += shojiWall(280, 1280, '#f3e4bf', '#c9a46a');
  // garden glimpse through open panel
  s += g(rect(0, 0, 300, 700, '#9fd08a') + rect(0, 0, 300, 360, '#cde8f5') + circ(150, 300, 120, '#e58db8') + circ(80, 360, 80, '#f4a6c4') + rect(0, 0, 300, 700, 'none', 'stroke="#5a3a22" stroke-width="16"'), 'translate(700,440)');
  // tatami floor
  s += rect(-200, 1280, W + 400, 700, '#d9c98a') + stroke('M-200,1282 L1280,1282', '#6e4a2e', 12);
  for (let i = 0; i < 4; i++) s += stroke(`M${-60 + i * 400},1290 L${-300 + i * 560},1920`, '#8a7a44', 8);
  s += stroke('M-200,1560 L1280,1560', '#8a7a44', 8);
  // low table
  if (o.table !== false) s += rect(60, 1330, 340, 40, '#8a4a2b', 'rx="8" stroke="#5e2f1a" stroke-width="5"') + rect(80, 1370, 24, 80, '#5e2f1a') + rect(356, 1370, 24, 80, '#5e2f1a') + path('M200,1330 Q200,1300 230,1300 L250,1300 Q260,1300 260,1330Z', '#e8f0ef', 'stroke="#7a8a96" stroke-width="4"');
  return s;
};

BG.office = (t, o = {}) => {
  let s = rect(-200, -200, W + 400, H + 400, '#d9c7a4');
  s += rect(-200, -200, W + 400, 300, '#cbb48a');
  // bookshelf
  s += rect(60, 300, 380, 820, '#6e4428', 'stroke="#4a2a14" stroke-width="8"');
  for (let r = 0; r < 4; r++) { s += rect(76, 480 + r * 190, 348, 14, '#4a2a14'); for (let i = 0; i < 8; i++) s += rect(84 + i * 42, 340 + r * 190 + (i % 3) * 10, 34, 140 - (i % 3) * 10, ['#9c2b2b', '#2e5e8c', '#3f8a5f', '#e0a92e', '#7e4fb0'][(i + r) % 5], 'stroke="#2a1a10" stroke-width="3"'); }
  // window
  s += g(rect(-150, -200, 300, 400, o.dusk ? '#e8907a' : '#9fc6e6') + circ(60, 40, 60, o.dusk ? '#f08a5a' : '#fff3c4') + rect(-150, -200, 300, 400, 'none', 'stroke="#6e4428" stroke-width="18"') + stroke('M0,-200 L0,200 M-150,0 L150,0', '#6e4428', 10), 'translate(800,620)');
  // floor
  s += rect(-200, 1200, W + 400, 800, '#8a5a38') + stroke('M-200,1202 L1280,1202', '#5a3a22', 10);
  for (let i = 0; i < 8; i++) s += stroke(`M-200,${1260 + i * 80} L1280,${1260 + i * 80}`, '#74492c', 4, 'opacity=".6"');
  return s;
};
function hkDesk(x, y, s = 1, o = {}) {
  let d = rect(-300, -200, 600, 40, '#7a4a2a', 'stroke="#4a2a14" stroke-width="6" rx="6"') + rect(-280, -160, 40, 160, '#5e3a20') + rect(240, -160, 40, 160, '#5e3a20') + rect(60, -160, 180, 120, '#6e4428', 'stroke="#4a2a14" stroke-width="5"');
  d += rect(-200, -226, 160, 26, '#f4efe0', 'stroke="#8a7a64" stroke-width="3"') + rect(-180, -246, 130, 22, '#e9e1cc', 'stroke="#8a7a64" stroke-width="3"');
  // lamp (off)
  d += stroke('M180,-200 L180,-330 L230,-380', '#2b2d42', 8) + path('M200,-400 L280,-360 L250,-330 L190,-360Z', '#3f8a5f', 'stroke="#2a5e3e" stroke-width="5"');
  if (o.hat) d += g(ell(0, 0, 90, 16, '#5b4a3a', 'stroke="#3a2e22" stroke-width="4"') + path('M-52,0 Q-56,-70 -20,-68 Q0,-58 20,-68 Q56,-70 52,0Z', '#5b4a3a', 'stroke="#3a2e22" stroke-width="4"') + rect(-54, -20, 108, 14, '#3a2e22'), 'translate(-10,-216)');
  if (o.glasses) d += g(circ(-24, 0, 20, 'none', 'stroke="#2a1a10" stroke-width="5"') + circ(24, 0, 20, 'none', 'stroke="#2a1a10" stroke-width="5"') + stroke('M-4,0 L4,0', '#2a1a10', 4), 'translate(110,-214) rotate(-8)');
  return g(d, `translate(${x},${y}) scale(${s})`);
}

BG.cemetery = (t, o = {}) => {
  let s = sky([[0, '#6a5a9a'], [.5, '#e8a08a'], [1, '#f6d7b0']]);
  s += sun(540, 900, 220, '#e8664a');
  s += treeRow(1020, 1.0, ['#2f6b4f', '#285c45', '#3f7a5a'], null, 14, 10);
  s += ground(1030, '#9bb07a', '#aac28a');
  for (const [x, y, sc] of [[90, 1120, .55], [980, 1110, .6], [250, 1080, .4], [820, 1070, .42]]) s += g(rect(-60, -260, 120, 260, '#9a968e', 'stroke="#5e5a52" stroke-width="6"') + rect(-90, 0, 180, 40, '#7a766e'), `translate(${x},${y}) scale(${sc})`);
  s += particles(t, 'petals', 18, 21);
  return s;
};
function hkGrave(x, y, s = 1, label = '') {
  let gv = rect(-90, -420, 180, 420, '#b0aca3', 'stroke="#5e5a52" stroke-width="8"') + path('M-100,-420 L0,-470 L100,-420Z', '#9a968e', 'stroke="#5e5a52" stroke-width="8"') + rect(-140, 0, 280, 60, '#8a867e', 'stroke="#5e5a52" stroke-width="6"');
  if (label) [...label].forEach((ch, i) => { gv += `<text x="0" y="${-300 + i * 90}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="76" fill="#4a4640">${ch}</text>`; });
  return g(gv, `translate(${x},${y}) scale(${s})`);
}
function hkFlowers(x, y, s = 1) { return g([-50, -18, 16, 48].map((dx, i) => stroke(`M${dx},0 L${dx * .6},-90`, '#4a8f3a', 6) + circ(dx * .6, -96, 18, ['#f2c230', '#f8f4ea', '#e8253a', '#f39ac0'][i], 'stroke="#8e1f1b" stroke-width="2"')).join(''), `translate(${x},${y}) scale(${s})`); }

// modern Shibuya: neon towers, screens, crossing
BG.shibuya_now = (t, o = {}) => {
  let s = sky([[0, '#0b0f2a'], [.6, '#22205a'], [1, '#4a2a6a']]);
  const R = rng(5);
  const towers = [[-120, 380, 700, '#2a2d4a'], [230, 240, 820, '#33365a'], [620, 300, 760, '#2a2d4a'], [900, 320, 880, '#383b60']];
  for (const [x, w, h, c] of towers) {
    s += rect(x, 1180 - h, w, h, c, 'stroke="#15172a" stroke-width="6"');
    for (let r = 0; r < Math.floor(h / 70) - 1; r++) for (let k = 0; k < Math.floor(w / 60); k++) if (R() > .4) s += rect(x + 16 + k * 60, 1180 - h + 30 + r * 70, 34, 40, R() > .5 ? '#ffd56b' : '#8fd3ff', `opacity="${.5 + .4 * R()}"`);
  }
  // giant screens
  const hue = (t * 40) % 360;
  s += rect(250, 420, 300, 200, `hsl(${hue},80%,60%)`, 'stroke="#15172a" stroke-width="10"') + rect(660, 520, 260, 170, `hsl(${(hue + 150) % 360},80%,58%)`, 'stroke="#15172a" stroke-width="10"');
  s += g(Akita({ dog: true, expr: 'happy', t, shadow: false, wag: true }), 'translate(400,610) scale(.38)');
  s += `<text x="790" y="625" text-anchor="middle" font-family="Anton" font-size="70" fill="#fff">SHIBUYA</text>`;
  // street
  s += rect(-200, 1180, W + 400, 800, '#3a3a48');
  for (let i = 0; i < 9; i++) s += path(`M${-100 + i * 150},1240 L${-40 + i * 150},1240 L${-60 + i * 170},1380 L${-140 + i * 170},1380Z`, '#e8e8ee', 'opacity=".85"');
  // plaza trees
  for (const x of [60, 1020]) s += rect(x - 14, 1000, 28, 240, '#4a3020') + circ(x, 980, 110, '#2f6b4f') + circ(x - 60, 1030, 70, '#3f7a5a') + circ(x + 60, 1030, 70, '#285c45');
  s += rect(-200, 1380, W + 400, 600, '#7a7684') + rect(-200, 1380, W + 400, 14, '#5a5664');
  return s;
};
function hkPedestal(x, y, s = 1, o = {}) {
  let p = rect(-200, -300, 400, 300, '#a8a49a', 'stroke="#5e5a52" stroke-width="8"') + rect(-230, -330, 460, 40, '#8a867e', 'stroke="#5e5a52" stroke-width="6"') + rect(-240, -10, 480, 30, '#8a867e');
  p += rect(-100, -220, 200, 120, '#5e5a52', 'rx="6"') + `<text x="0" y="-136" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="60" fill="#e8e0cc">忠犬ハチ公</text>`.replace('font-size="60"', 'font-size="34"');
  return g(p, `translate(${x},${y}) scale(${s})`);
}
function hkStatue(x, y, s = 1, t = 0, o = {}) { // pedestal + bronze Hachi (origin = pedestal base)
  return hkPedestal(x, y, s) + g(Akita({ dog: true, bronze: true, t, expr: o.expr || 'neutral', shadow: false, blink: false, flop: true }), `translate(${x},${y - 330 * s}) scale(${s * .9})`);
}

BG.campus = (t, o = {}) => {
  let s = sky([[0, '#f0b46a'], [1, '#f9e2b0']]);
  s += sun(820, 420, 150, '#f08a5a');
  // brick hall with clock tower
  const br = '#b0563a', brD = '#7a3420';
  s += rect(80, 600, 920, 500, br, `stroke="${brD}" stroke-width="8"`) + rect(420, 300, 240, 800, br, `stroke="${brD}" stroke-width="8"`) + path('M400,300 L540,200 L680,300Z', '#5a4a44', `stroke="${brD}" stroke-width="6"`);
  s += circ(540, 380, 52, '#f8f2e2', `stroke="${brD}" stroke-width="8"`) + stroke('M540,380 L540,344 M540,380 L566,392', '#2a1a10', 6);
  for (let i = 0; i < 6; i++) s += rect(120 + i * 150 + (i > 2 ? 60 : 0) - (i > 2 ? 0 : 0), 680, 60, 110, '#f3d9a8', `rx="30" stroke="${brD}" stroke-width="5"`);
  s += path('M470,1100 L470,900 Q540,820 610,900 L610,1100Z', '#4a2a20');
  // ginkgo rows (Todai gold)
  for (const [x, sc] of [[30, 1.1], [1050, 1.1], [200, .8], [880, .8]]) s += g(rect(-18, -40, 36, 300, '#5a3a22') + path('M0,-420 Q190,-250 150,-40 Q0,20 -150,-40 Q-190,-250 0,-420Z', '#f2c230', 'stroke="#c99512" stroke-width="6"') + path('M0,-360 Q100,-250 90,-100', 'none', 'stroke="#fff3a8" stroke-width="10" opacity=".5" stroke-linecap="round"'), `translate(${x},${1080}) scale(${sc})`);
  s += ground(1100, '#d9c08a', '#e6cf9a');
  s += particles(t, 'leaves', 26, 17).replace(/#[0-9a-fA-F]{6}/g, m => m);
  return s;
};

// =====================================================================
// PROPS
// =====================================================================
function hkBroom(x, y, rot = 0, s = 1) {
  return g(stroke('M0,0 L0,-300', '#a0703f', 16) + path('M-50,0 L50,0 L80,120 L-80,120Z', '#e0b863', 'stroke="#a8823a" stroke-width="5"') + stroke('M-40,30 L-60,110 M0,30 L0,115 M40,30 L60,110', '#a8823a', 4), `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function hkNewspaper(x, y, s = 1, rot = 0) {
  let n = rect(-190, -250, 380, 500, '#f4efe0', 'stroke="#3a2416" stroke-width="6"') + rect(-170, -230, 340, 70, '#2a1a10');
  n += `<text x="0" y="-176" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="54" fill="#f4efe0">朝日新聞</text>`;
  n += `<text x="0" y="-96" text-anchor="middle" font-family="Anton" font-size="56" fill="#c9302c">LOYAL DOG!</text>`;
  n += `<defs><clipPath id="hkNp"><rect x="-160" y="-70" width="190" height="210"/></clipPath></defs>`;
  n += rect(-160, -70, 190, 210, '#d9d3c6', 'stroke="#3a2416" stroke-width="4"') + g(g(Akita({ dog: true, expr: 'neutral', t: 0, shadow: false, flop: true, old: true }), 'translate(-65,200) scale(.33)'), '', 'clip-path="url(#hkNp)"');
  for (let i = 0; i < 8; i++) n += rect(48, -60 + i * 24, 110, 8, '#b8ad94');
  for (let i = 0; i < 3; i++) n += rect(-160, 160 + i * 24, 320, 8, '#b8ad94');
  return g(n, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function hkSkewer(x, y, s = 1, rot = 0) { // yakitori
  let k = stroke('M0,60 L0,-130', '#d9b27a', 8);
  for (let i = 0; i < 3; i++) k += ell(0, -100 + i * 44, 30, 22, '#a8522a', 'stroke="#6e2a1a" stroke-width="4"') + ell(-8, -106 + i * 44, 10, 5, '#e08a5a', 'opacity=".7"');
  return g(k, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function hkHeart(x, y, s = 1, op = 1) { return g(path('M0,30 C-50,-5 -40,-45 -10,-40 Q0,-38 0,-25 Q0,-38 10,-40 C40,-45 50,-5 0,30Z', '#e8253a', 'stroke="#8e1f1b" stroke-width="4"'), `translate(${x},${y}) scale(${s})`, `opacity="${op}"`); }
function hkHearts(lt, x, y, n = 3) { let s = ''; for (let i = 0; i < n; i++) { const q = ((lt * .8 + i / n) % 1); s += hkHeart(x - 80 + i * 80, y - q * 300, .9 + .3 * Math.sin(i), (1 - q).toFixed(2)); } return s; }
function hkUmbrella(x, y, s = 1) { return g(path('M-170,0 Q-170,-150 0,-160 Q170,-150 170,0 Q128,-20 85,0 Q42,-20 0,0 Q-42,-20 -85,0 Q-128,-20 -170,0Z', '#c9302c', 'stroke="#7a1f1a" stroke-width="6"') + stroke('M0,-160 L0,-190', '#2a1a10', 8), `translate(${x},${y}) scale(${s})`); }

// people walking across (1920s Tokyo commuters)
const HK_COMMUTERS = [
  { outfit: 'suit', hair: 'short', hat: 'fedora', robe: '#3a3f4a', hatCol: '#3a3a3a' },
  { outfit: 'kimono', hair: 'updo', robe: '#7e4fb0', pattern: 'dots', belt: '#f2c94c' },
  { outfit: 'suit', hair: 'short', hat: 'fedora', robe: '#5b4a3a', hatCol: '#7a6a52' },
  { outfit: 'kimono', hair: 'short', robe: '#2e5e8c', pattern: 'none', belt: '#c9a227' },
  { outfit: 'dress', hair: 'bob', robe: '#c2342b', belt: '#f2c94c', pattern: 'none' },
  { outfit: 'kimono', hair: 'topknot', robe: '#3f8a5f', pattern: 'waves', belt: '#e4b33d' },
];
function hkWalkers(t, o = {}) {
  let s = ''; const n = o.n || 6, y = o.y ?? 1700, sc = o.s ?? 1.1, sp = o.speed ?? 260, dir = o.dir || 1;
  for (let i = 0; i < n; i++) {
    const span = W + 600, x0 = ((i / n) * span + t * sp * (1 + (i % 3) * .15)) % span - 300;
    const x = dir > 0 ? x0 : W - x0;
    const yy = y + (i % 2) * (o.rowGap ?? 60);
    const hop = Math.abs(Math.sin(t * 7 + i)) * 10;
    s += CharSvg({ ...HK_COMMUTERS[i % HK_COMMUTERS.length], x, y: yy - hop, s: sc * (1 + (i % 2) * .08), t, seed: i, flip: dir < 0, expr: o.expr || 'neutral', noBob: true });
  }
  return s;
}

// =====================================================================
// CAST
// =====================================================================
const HACHI = { dog: true, collar: true };
const HACHI_OLD = { dog: true, collar: true, old: true, flop: true };
const UENO = { outfit: 'suit', hair: 'short', hat: 'fedora', glasses: true, stache: true, robe: '#5b5348', collar: '#f5f5f5', hairColor: '#2a2420', hatCol: '#4a3e32', pattern: 'none' };
const GARDENER = { outfit: 'kimono', hair: 'short', hat: 'straw', robe: '#6e5a3e', belt: '#3e2c1c', pattern: 'none', hairColor: '#2a2420' };
const WORKER = { outfit: 'suit', hair: 'short', hat: 'stationcap', robe: '#2b3550', collar: '#f5f5f5', pattern: 'none' };

window.STORY = {
  title: 'The Waiting Dog',
  musicFlavor: 'japan',
  tail: 1.4,
  endCard: { text: 'SUBSCRIBE', sub: 'FOR MORE WORST LIVES', delay: .6, dur: 1.8, tapAt: .85 },
  cast: {
    hero: HACHI,
    old: HACHI_OLD,
    ueno: UENO,
    gardener: GARDENER,
    workerA: WORKER,
    workerB: { ...WORKER, beard: 'samurai', hairColor: '#1f1a1c' },
    teacher: { outfit: 'suit', hair: 'short', glasses: true, robe: '#3a3f4a', pattern: 'none' },
    kidA: { ...PRESETS.girl },
    kidB: { outfit: 'kimono', hair: 'short', robe: '#2e5e8c', pattern: 'none', belt: '#c9a227' },
    ladyA: { outfit: 'kimono', hair: 'updo', robe: '#7e4fb0', pattern: 'dots', belt: '#f2c94c' },
    manA: { outfit: 'suit', hair: 'short', hat: 'fedora', robe: '#3a3f4a', hatCol: '#3a3a3a', pattern: 'none' },
    uenoStatue: { ...UENO, ...BRONZE_H },
    statueDog: { dog: true, bronze: true },
  },
  captions: {
    skip: ['The Waiting Dog'],
    red: ['you have to live one', 'so cooked', 'never gets off', 'spoils you rotten', 'always comes back', "he doesn't get off", 'never coming home', 'explain that to a dog', 'brooms', 'Right on time', 'still there', 'loves you', 'bronze statue', 'never stop waiting', "don't get up", 'next to the professor', 'jumping into his arms', { p: 'Hachiko', all: true }],
  },

  intro: {
    marquee: 'WORST LIVES',
    land: 'who you are$+0.5',
    title: 'The Waiting Dog-0.35',
    end: 'Bro',
    turns: 3.3,
    segments: [
      { label: 'THE WAITING DOG', halo: true, bg: '#6e1a1a', char: { ...HACHI, expr: 'sad' } },
      { label: 'THE TREE EATER', char: { outfit: 'whiterobe', hair: 'long', props: ['sprout', 'log'], pose: 'hold', expr: 'scared', thin: .3, pattern: 'none' } },
      { label: '???', mystery: true, bg: '#120808' },
      { label: 'THE DEAD OUTLAW', char: { outfit: 'suit', hair: 'short', hat: 'cap', expr: 'dead' } },
      { label: 'THE PIE BOY', char: { outfit: 'tunic', hair: 'curly', expr: 'shocked', hairColor: '#8a5a2b' } },
      { label: 'THE POOP TASTER', char: { outfit: 'suit', hair: 'short', expr: 'sick' } },
      { label: 'THE ONE-YEAR GOD', char: { ...PRESETS.king, hat: 'crown', outfit: 'goldrobe', expr: 'happy' } },
      { label: 'THE PEE STOMPER', char: { outfit: 'rags', hair: 'shaggy', expr: 'grimace' } },
      { label: 'THE HUMAN STOOL', char: { ...PRESETS.king, expr: 'sad' } },
      { label: 'THE PEARL DIVER', char: { outfit: 'tunic', hair: 'bob', expr: 'worried', skin: '#c08a5a' } },
    ],
  },

  shots: [
    // ---------------- TITLE CARD ----------------
    { at: 'The Waiting Dog-0.35', bg: 'titlecard', trans: 'flash', music: null, autoSfx: false, noPunch: true, capY: 1560,
      cam: { s0: 1.0, s1: 1.04 },
      actors: [{ id: 'hero', x: 540, y: 1200, s: 1.35, expr: 'neutral',
        keys: [{ at: 'cooked', fx: 'shake', dur: .5, amp: 18 }, { at: 'cooked', expr: 'sad' }] }],
      overlays: [{ type: 'title', lines: ['THE WAITING', 'DOG'], y: 1210, sfx: false }],
      shakes: [{ at: 'cooked', amp: 10, dur: .3 }],
      sfx: [{ at: 'cooked$+0.05', name: 'uhoh', gain: -5 }],
    },

    // ---------------- COLD OPEN ----------------
    { at: "You're a big fluffy dog", bg: 'station', bgo: { tod: 'day' }, music: 'wonder',
      cam: { s0: 1.05, s1: 1.12, oy: 1500 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.35, expr: 'neutral', keys: [{ at: 'fluffy', fx: 'squash', dur: .3 }, { at: 'train station', expr: 'happy' }] }],
      overlays: [{ type: 'day', at: 'Every single', from: 1, to: 3587, countDur: 1.1, y: 140 }],
      sfx: [{ at: 'fluffy', name: 'pop_hi', gain: -6 }],
    },
    { at: 'Thousands of people', bg: 'station', bgo: { tod: 'day' },
      cam: { s0: 1.0, s1: 1.05 },
      actors: [{ id: 'hero', x: 540, y: 1640, s: .95, expr: 'neutral', z: 1, keys: [{ at: 'walk past', look: -1, dur: .2 }, { at: 'you love', look: 1, dur: .2 }] }],
      front: (t) => hkWalkers(t, { n: 6, y: 1880, s: 1.05, speed: 300 }),
    },
    { at: 'But the one you love', bg: 'platform', bgo: { tod: 'evening', trainX: 60, doorOpen: true }, music: 'dark',
      cam: { s0: 1.1, s1: 1.18, oy: 1500 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.35, expr: 'neutral', lookY: -1, keys: [{ at: 'never gets', expr: 'sad' }] }],
      sfx: [{ at: 'train', name: 'sad', gain: -7 }],
    },

    // ---------------- PUPPY ----------------
    { at: 'Tokyo', bg: 'japan_spring', trans: 'whip', music: 'mischief',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.0, puppy: true, expr: 'happy', wag: true }],
      overlays: [{ type: 'location', title: 'TOKYO', sub: '1924', y: 170 }],
    },
    { at: "You're an Akita puppy", bg: 'home', cam: { s0: 1.15, s1: 1.22, oy: 1300 },
      actors: [{ id: 'hero', x: 560, y: 1700, s: 1.05, puppy: true, expr: 'neutral', keys: [{ at: 'Hachi', expr: 'happy', wag: true }, { at: 'Hachi', fx: 'hop', dur: .35, amp: 40 }] }],
      overlays: [{ type: 'label', at: 'Hachi', text: 'HACHI', size: 150, y: 170 }],
      sfx: [{ at: 'Hachi', name: 'pop' }],
    },
    { at: 'A professor named Ueno', bg: 'home',
      cam: { s0: 1.05, s1: 1.1, oy: 1300 },
      actors: [
        { id: 'ueno', x: 760, y: 1820, s: 1.45, expr: 'happy', pose: 'hold', hands: [[-90, -140], [-160, -170]] },
        { id: 'hero', x: 350, y: 1760, s: .85, puppy: true, expr: 'neutral', look: 1, keys: [{ at: 'takes you home', expr: 'happy', wag: true }] }],
      sfx: [{ at: 'home', name: 'ding', gain: -8 }],
    },
    { at: 'And he spoils you rotten', bg: 'home', bgo: { table: false },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'ueno', x: 280, y: 1800, s: 1.35, expr: 'happy', hands: [[-90, -125], [160, -160]] },
        { id: 'hero', x: 680, y: 1780, s: 1.0, puppy: true, expr: 'happy', wag: true, keys: [{ at: 'rotten', fx: 'squash', dur: .3 }] }],
      front: (t, lt) => hkHearts(lt, 700, 1000) + hkSkewer(900, 1800, 1, 20),
      sfx: [{ at: 'spoils', name: 'sparkle', gain: -6 }],
    },

    // ---------------- ROUTINE ----------------
    { at: 'Every morning', bg: 'japan_spring', bgo: {}, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'ueno', x: 640, y: 1800, s: 1.35, expr: 'happy', keys: [{ at: 0, x: 900, dur: 2.6, ease: 'linear' }, { at: 0.2, fx: 'hop', dur: .3, amp: 14 }, { at: 0.7, fx: 'hop', dur: .3, amp: 14 }, { at: 1.2, fx: 'hop', dur: .3, amp: 14 }, { at: 1.7, fx: 'hop', dur: .3, amp: 14 }] },
        { id: 'hero', x: 260, y: 1820, s: 1.0, walk: true, flip: true, expr: 'happy', wag: true, keys: [{ at: 0, x: 520, dur: 2.6, ease: 'linear' }] }],
      sfx: [{ at: 'Shibuya', name: 'ding', gain: -8 }],
    },
    { at: 'Every evening', bg: 'station', bgo: { tod: 'evening', clockH: 4, clockM: 0 },
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      actors: [
        { id: 'ueno', x: 540, y: 1400, s: .8, expr: 'happy', opacity: 0, z: 0, keys: [{ at: 'always comes', opacity: 1, dur: .25 }, { at: 'comes back', y: 1520, s: 1.0, dur: .5 }] },
        { id: 'hero', x: 700, y: 1800, s: 1.3, expr: 'neutral', lookY: -1, z: 2, keys: [{ at: 'always comes', expr: 'happy', wag: true }, { at: 'comes back', fx: 'hop', dur: .35, amp: 50 }] }],
      sfx: [{ at: 'back', name: 'pop_hi', gain: -4 }],
    },
    { at: 'Best life ever', bg: 'sunvoid', bgo: { top: '#f2a34a', bot: '#e8664a', sunCol: '#fff0c4' },
      cam: { s0: 1.0, s1: 1.08 },
      actors: [
        { id: 'ueno', x: 330, y: 1780, s: 1.35, expr: 'happy', hands: [[-90, -125], [170, -180]] },
        { id: 'hero', x: 720, y: 1760, s: 1.25, expr: 'happy', wag: true, pant: true }],
      particles: [{ kind: 'petals', n: 30, seed: 4 }],
      overlays: [{ type: 'poster', at: 'Best', lines: [['BEST LIFE', 'w'], ['EVER', 'y']], sizes: [130, 170], y: 130 }],
      sfx: [{ at: 'ever', name: 'fanfare', gain: -8 }],
    },

    // ---------------- MAY 1925 ----------------
    { at: 'One day in May', bg: 'platform', bgo: { tod: 'evening' }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.05 },
      back: (t, lt) => hkTrain(lerp(1300, -200, Ease.out(clamp(lt / 1.8))), 1160, 1, { people: true }),
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.25, expr: 'happy', wag: true }],
      overlays: [{ type: 'label', at: 'May', text: 'MAY 1925', size: 130, y: 170 }],
      sfx: [{ at: 'train', name: 'whoosh_big', gain: -4 }, { at: 'pulls in', name: 'little_bell', gain: -6 }],
    },
    { at: 'You wag your tail', bg: 'station', bgo: { tod: 'evening', clockH: 4, clockM: 30 },
      cam: { s0: 1.05, s1: 1.1, oy: 1400 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.3, expr: 'happy', wag: true, z: 2, keys: [{ at: 'check', expr: 'neutral', look: -1, dur: .2 }, { at: 'every face', look: 1, dur: .3 }] }],
      front: (t) => hkWalkers(t, { n: 5, y: 1520, s: .75, speed: 240, rowGap: 0 }),
    },
    { at: "But he doesn't get off", bg: 'platform', bgo: { tod: 'evening', trainX: 60, doorOpen: true }, music: 'dark',
      cam: { s0: 1.15, s1: 1.25, oy: 1400 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.3, expr: 'neutral', keys: [{ at: 'get off', expr: 'worried' }] }],
      sfx: [{ at: 'get off', name: 'sad', gain: -6 }],
    },
    { at: 'He collapsed at work', bg: 'office', bgo: { dusk: true },
      cam: { s0: 1.0, s1: 1.1, oy: 1400 },
      front: (t) => hkDesk(540, 1500, 1.2, { hat: true, glasses: true }),
    },
    { at: "He's never coming home", bg: 'station', bgo: { tod: 'night', clockH: 9, clockM: 0 },
      cam: { s0: 1.0, s1: 1.1, oy: 1600 },
      actors: [{ id: 'hero', x: 540, y: 1760, s: 1.2, expr: 'worried', keys: [{ at: 'coming home', expr: 'sad' }] }],
    },
    { at: 'Nobody can explain', bg: 'station', bgo: { tod: 'night', clockH: 9, clockM: 30 },
      cam: { s0: 1.35, s1: 1.45, oy: 1350 }, capY: 1790,
      actors: [{ id: 'hero', x: 540, y: 1900, s: 1.5, expr: 'neutral', lookY: -1, keys: [{ at: 'to a dog', headRot: 14, dur: .4 }] }],
    },

    // ---------------- THE WAITING ----------------
    { at: 'So the next day', bg: 'station', bgo: { tod: 'day', clockH: 4 }, music: 'mischief',
      cam: { s0: 1.0, s1: 1.06, oy: 1400 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.3, expr: 'neutral', keys: [{ at: 'And the next', fx: 'hop', dur: .3, amp: 30 }] }],
      overlays: [{ type: 'day', at: 'And the next', from: 1, to: 3, countDur: 1.2, y: 140 }],
      sfx: [{ at: 'And the next', name: 'tick', gain: -4 }],
    },
    { at: 'The station workers', bg: 'station', bgo: { tod: 'day' }, trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      actors: [
        { id: 'workerA', x: 250, y: 1800, s: 1.3, expr: 'angry', pose: 'swing' },
        { id: 'hero', x: 700, y: 1800, s: 1.15, expr: 'neutral', keys: [{ at: 'chase', expr: 'scared' }, { at: 'brooms', x: 900, dur: .4, ease: 'out' }, { at: 'brooms', fx: 'hop', dur: .35, amp: 40 }] }],
      front: (t, lt) => hkBroom(250 + 160, 1800 - 1.3 * 410, -40 + Math.sin(lt * 9) * 30, 1.1),
      sfx: [{ at: 'chase', name: 'whoosh_fast' }, { at: 'brooms', name: 'whoosh', gain: -4 }],
    },
    { at: 'A gardener takes you in', bg: 'japan_spring',
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'gardener', x: 330, y: 1800, s: 1.35, expr: 'happy', keys: [{ at: 'slip out', expr: 'shocked' }] },
        { id: 'hero', ...HACHI, x: 720, y: 1790, s: 1.15, expr: 'neutral', keys: [{ at: 'slip out', x: 1400, dur: .5, ease: 'in' }, { at: 'every afternoon', look: 1, dur: .2 }] }],
      sfx: [{ at: 'slip out', name: 'whoosh_fast' }],
    },
    { at: 'Back to the gate', bg: 'station', bgo: { tod: 'evening', clockH: 4, clockM: 0 },
      cam: { s0: 1.15, s1: 1.2, oy: 700 },
      actors: [{ id: 'hero', x: 540, y: 1790, s: 1.3, expr: 'neutral', x: 1400, keys: [{ at: 0, x: 620, dur: .35, ease: 'out' }, { at: 'on time', fx: 'squash', dur: .3 }] }],
      sfx: [{ at: 'on time', name: 'ding', gain: -4 }],
    },
    { at: 'Rain', bg: 'station', bgo: { tod: 'rain', clock: false }, music: 'dark',
      cam: { s0: 1.05, s1: 1.1, oy: 1500 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.3, expr: 'sad', wet: true, earsDown: 1 }],
    },
    { at: 'Snow', bg: 'station', bgo: { tod: 'snow', clock: false },
      cam: { s0: 1.05, s1: 1.1, oy: 1500 },
      actors: [{ id: 'hero', x: 540, y: 1780, s: 1.3, expr: 'neutral', shiver: 2, keys: [{ at: 'still there', fx: 'nod', dur: .4 }] }],
      front: (t) => ell(540, 1780 - 1.3 * 470, 80, 26, '#fff') + ell(540 - 1.3 * 60, 1780 - 1.3 * 300, 50, 18, '#fff'),
    },
    { at: 'Your ear flops down', bg: 'station', bgo: { tod: 'day', clockH: 4 },
      cam: { s0: 1.3, s1: 1.36, oy: 1250 },
      actors: [{ id: 'old', x: 540, y: 1880, s: 1.4, expr: 'neutral', flop: false, keys: [{ at: 'flops', flop: true }, { at: 'stiff', expr: 'sick' }, { at: 'stiff', fx: 'shiver', dur: .6, amp: 4 }] }],
      sfx: [{ at: 'flops', name: 'pop', gain: -6 }],
    },

    // ---------------- FAME ----------------
    { at: 'Then a newspaper', bg: 'sunvoid', bgo: { top: '#3a1d5c', bot: '#1c0f33' }, music: 'wonder', trans: 'whip',
      cam: { s0: 1.0, s1: 1.05 },
      front: (t, lt) => { const k = Ease.back(clamp(lt / .4)); return hkNewspaper(540, 900, 1.5 * k, lerp(-200, -4, k)); },
      sfx: [{ at: 'newspaper', name: 'whoosh_big', gain: -4 }, { at: 'story', name: 'reveal_hit', gain: -6 }],
      capY: 1560,
    },
    { at: 'And suddenly', bg: 'station', bgo: { tod: 'day', petals: true },
      cam: { s0: 1.0, s1: 1.06 },
      actors: [
        { id: 'kidA', x: 190, y: 1800, s: 1.0, expr: 'happy', pose: 'armsUp' },
        { id: 'ladyA', x: 880, y: 1820, s: 1.2, expr: 'happy', pose: 'pray' },
        { id: 'old', x: 540, y: 1780, s: 1.2, expr: 'neutral', z: 2, keys: [{ at: 'loves you', expr: 'happy' }] }],
      front: (t, lt, sh) => t > sh.R('loves') ? hkHearts(lt, 540, 1000, 4) : '',
      sfx: [{ at: 'loves', name: 'sparkle', gain: -4 }],
    },
    { at: 'Strangers bring you snacks', bg: 'station', bgo: { tod: 'day' },
      cam: { s0: 1.1, s1: 1.16, oy: 1400 },
      actors: [
        { id: 'manA', x: 230, y: 1830, s: 1.3, expr: 'happy', hands: [[-90, -125], [150, -140]] },
        { id: 'old', x: 620, y: 1800, s: 1.25, expr: 'happy', wag: true }],
      front: (t, lt) => hkSkewer(400, 1640, 1, -30 + Math.sin(lt * 4) * 5) + hkSkewer(880, 1830, .9, 15) + hkSkewer(960, 1850, .9, -10),
      sfx: [{ at: 'snacks', name: 'pop' }],
    },
    { at: 'Teachers call you', bg: 'office',
      cam: { s0: 1.0, s1: 1.06 },
      back: () => g(rect(-320, -200, 640, 400, '#2e4a3a', 'stroke="#6e4428" stroke-width="16"') + g(Akita({ dog: true, t: 0, shadow: false, expr: 'happy' }), 'translate(-180,170) scale(.36)').replace(/#[0-9a-fA-F]{6}/g, m => m === '#2e4a3a' ? m : m) + `<text x="90" y="-40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="70" fill="#f4efe0">忠犬</text>` + `<text x="90" y="70" text-anchor="middle" font-family="Anton" font-size="60" fill="#f2c230">HACHI</text>`, 'translate(620,760)'),
      actors: [
        { id: 'teacher', x: 250, y: 1700, s: 1.25, expr: 'happy', pose: 'point', talk: true, keys: [{ at: 'alive$', talk: false }] },
        { id: 'kidA', x: 620, y: 1900, s: 1.0, expr: 'happy', z: 2 },
        { id: 'kidB', x: 900, y: 1900, s: 1.0, expr: 'shocked', z: 2, keys: [{ at: 'loyal', expr: 'happy' }] }],
      overlays: [{ type: 'poster', at: 'most loyal', lines: [['MOST LOYAL', 'w'], ['DOG ALIVE', 'y']], sizes: [120, 140], y: 110 }],
    },
    { at: 'They build you', bg: 'station', bgo: { tod: 'day', petals: true }, trans: 'flash',
      cam: { s0: 1.0, s1: 1.06, oy: 1300 },
      back: (t) => rays(360, 1100, '#fff3c4', 12, .06, t) + hkStatue(360, 1760, .9, t),
      actors: [{ id: 'old', x: 800, y: 1790, s: 1.1, expr: 'neutral', keys: [{ at: 'sit right', look: -1, dur: .2 }, { at: 'next to it', expr: 'happy' }] }],
      sfx: [{ at: 'bronze', name: 'reveal_hit', gain: -4 }, { at: 'sit right', name: 'sparkle', gain: -6 }],
    },

    // ---------------- THE END ----------------
    { at: 'Nine years and ten months', bg: 'station', bgo: { tod: 'night', clockH: 9 }, music: 'dark',
      cam: { s0: 1.0, s1: 1.08, oy: 1500 },
      actors: [{ id: 'old', x: 540, y: 1780, s: 1.25, expr: 'neutral', lookY: -1, keys: [{ at: 'never stop', expr: 'sad' }] }],
      overlays: [{ type: 'label', at: 'Nine years', text: '9 YEARS 10 MONTHS', size: 100, y: 170 }],
      sfx: [{ at: 'waiting', name: 'sad', gain: -8 }],
    },
    { at: 'March', bg: 'station', bgo: { tod: 'night', clock: false, snow: true },
      cam: { s0: 1.0, s1: 1.08, oy: 1600 },
      actors: [{ id: 'old', x: 560, y: 1780, s: 1.2, expr: 'neutral', keys: [{ at: 'You lie down', lie: true, expr: 'sleep' }] }],
      overlays: [{ type: 'label', at: 'March', text: 'MARCH 1935', size: 130, y: 170 }],
      particles: [{ kind: 'snow', n: 30, seed: 3 }],
      capY: 1290,
      music: 'wonder',
    },
    { at: "And you don't get up", bg: 'station', bgo: { tod: 'night', clock: false },
      cam: { s0: 1.25, s1: 1.35, oy: 1650 },
      actors: [{ id: 'old', x: 600, y: 1800, s: 1.2, lie: true, expr: 'sleep' }],
      particles: [{ kind: 'petals', n: 20, seed: 8 }],
      capY: 1050,
    },
    { at: 'They bury you next to', bg: 'cemetery',
      cam: { s0: 1.0, s1: 1.06 },
      front: (t) => hkGrave(360, 1640, 1.15, '上野') + hkGrave(760, 1660, .75, 'ハチ') + hkFlowers(600, 1700, 1) + hkFlowers(900, 1720, .8),
      capY: 1050,
    },
    { at: 'Your statue still sits', bg: 'shibuya_now', trans: 'flash',
      cam: { s0: 1.0, s1: 1.06, oy: 1500 },
      back: (t) => hkStatue(540, 1700, 1.0, t),
      front: (t) => PROPS.crowdBacks(t, { rows: 1, per: 4, y: 1830, phones: true, s: 1.0, seed: 8 }),
      sfx: [{ at: 'today', name: 'pop', gain: -6 }],
    },
    { at: 'Millions of people', bg: 'shibuya_now',
      cam: { s0: 1.0, s1: 1.04 },
      back: (t) => hkStatue(540, 1620, .75, t),
      front: (t) => hkWalkers(t, { n: 7, y: 1880, s: 1.0, speed: 340 }).replace(/fedora/g, 'fedora'),
      sfx: [{ at: 'feet', name: 'pop', gain: -8 }],
    },
    { at: 'And at his university', bg: 'campus', trans: 'whip',
      cam: { s0: 1.0, s1: 1.06 },
      back: (t) => hkPedestal(540, 1800, 1.5),
      actors: [
        { id: 'uenoStatue', x: 680, y: 1305, s: 1.05, expr: 'happy', hands: [[-150, -230], [-100, -180]], blink: false, shadow: false, flip: false },
        { id: 'statueDog', x: 380, y: 1305, s: .95, jump: true, rot: 12, expr: 'happy', blink: false, shadow: false }],
      capY: 1600,
    },
    { at: "He's finally home", bg: 'campus',
      cam: { s0: 1.2, s1: 1.3, oy: 1000 },
      back: (t) => rays(540, 900, '#fff3c4', 12, .08, t) + hkPedestal(540, 1800, 1.5),
      actors: [
        { id: 'ueno', x: 680, y: 1305, s: 1.05, expr: 'happy', hands: [[-150, -230], [-100, -180]], shadow: false },
        { id: 'old', x: 380, y: 1305, s: .95, jump: true, rot: 12, expr: 'happy', wag: true, shadow: false, keys: [{ at: 'jumping', fx: 'hop', dur: .4, amp: 40 }] }],
      front: (t, lt, sh) => t > sh.R('jumping') ? hkHearts(t - sh.R('jumping'), 540, 900, 3) : '',
      particles: [{ kind: 'sparkles', n: 16, seed: 5 }],
      sfx: [{ at: 'home', name: 'sparkle', gain: -4 }, { at: 'jumping', name: 'pop_hi', gain: -4 }],
      capY: 1600,
    },
    { at: 'This is based on a true story', bg: 'shibuya_now',
      cam: { s0: 1.0, s1: 1.2, oy: 1500 },
      back: (t) => hkStatue(540, 1700, .7, t),
    },
    { at: 'Just look up', bg: 'station', bgo: { tod: 'evening', clockH: 4 },
      cam: { s0: 1.15, s1: 1.25, oy: 1300 },
      actors: [{ id: 'hero', x: 540, y: 1800, s: 1.4, expr: 'neutral', lookY: -1,
        keys: [{ at: 'Hachiko$+0.35', expr: 'happy', wag: true }, { at: 'Hachiko$+0.35', fx: 'hop', dur: .35, amp: 40 }] }],
      overlays: [{ type: 'search', at: 'Just look', text: 'HACHIKO', typeDur: .8, y: 140 }],
      sfx: [{ at: 'Hachiko$+0.35', name: 'little_bell', gain: -6 }],
    },
  ],
};
