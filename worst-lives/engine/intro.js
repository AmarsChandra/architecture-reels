// "Wheel of worst lives" intro: spins while the hook line plays, lands on the
// episode's character, then the title card. Fully parametric from STORY.intro.

const WHEEL = { cx: 540, cy: 1320, R: 1010, n: 10 };

function wheelAngle(t, land, turns = 3.4) {
  // degrees; at t=land segment 0 sits under the pointer (angle 0), then a small settle wobble
  const T = land, total = turns * 360;
  if (t < T) { const k = clamp(t / T); const e = 1 - Math.pow(1 - k, 3.2); return -total * (1 - e) + 0; }
  const d = t - T; return 7 * Math.exp(-d * 5) * Math.sin(d * 18);
}

function curtain(t) {
  let s = sky([[0, '#5e0d14'], [.6, '#3a070c'], [1, '#12030a']]);
  for (let i = 0; i < 14; i++) { const x = i * 80 - 20; s += rect(x, -100, 40, 2200, '#000', 'opacity=".14"') + rect(x + 40, -100, 12, 2200, '#ff6b6b', 'opacity=".05"'); }
  s += path(`M240,-50 L460,-50 L700,1900 L-200,1900Z`, '#ffd9a0', 'opacity=".05"') + path(`M620,-50 L840,-50 L1300,1900 L380,1900Z`, '#ffd9a0', 'opacity=".05"');
  return s;
}

function marquee(t, text = 'WORST LIVES') {
  let s = rect(250, 70, 580, 130, '#3a0a0f', 'rx="18" stroke="#d9a441" stroke-width="7"') + rect(268, 88, 544, 94, '#6e1119', 'rx="10"');
  const bulbs = []; for (let i = 0; i < 18; i++) bulbs.push([268 + i * 32, 80]), bulbs.push([268 + i * 32, 190]);
  for (let i = 0; i < 3; i++) bulbs.push([260, 110 + i * 28]), bulbs.push([820, 110 + i * 28]);
  bulbs.forEach(([x, y], i) => { const on = (Math.floor(t * 6) + i) % 3 !== 0; s += circ(x, y, 6, on ? '#fff3b0' : '#8a6a2a') + (on ? circ(x, y, 13, '#ffd76b', 'opacity=".3"') : ''); });
  s += `<text x="540" y="164" text-anchor="middle" font-family="Anton" font-size="78" fill="#FFF1D2" stroke="#3a0a0f" stroke-width="3" letter-spacing="3">${text}</text>`;
  s += path('M515,215 L565,215 L540,275Z', '#e8452f', 'stroke="#8e1f1b" stroke-width="4"') + circ(540, 210, 16, '#f2c230');
  s += path('M440,230 L640,230 L760,1100 L320,1100Z', '#fff2c4', 'opacity=".07"');
  return s;
}

function wheel(t, story, ang) {
  const { cx, cy, R, n } = WHEEL, segs = story.intro.segments;
  const step = 360 / n;
  let s = '';
  s += circ(cx, cy, R + 70, '#3a1f12') + circ(cx, cy, R + 58, '#c58a3d') + circ(cx, cy, R + 46, '#7a4a22');
  for (let i = 0; i < n; i++) {
    const seg = segs[i % segs.length];
    const a0 = (i * step - step / 2 + ang - 90) * Math.PI / 180, a1 = (i * step + step / 2 + ang - 90) * Math.PI / 180;
    const col = seg.bg || ['#4a1c3c', '#1d2a4f', '#5a2a12', '#2a1f45', '#4d1414'][i % 5];
    s += path(`M${cx},${cy} L${cx + Math.cos(a0) * R},${cy + Math.sin(a0) * R} A${R},${R} 0 0 1 ${cx + Math.cos(a1) * R},${cy + Math.sin(a1) * R}Z`, col);
    const am = (i * step + ang - 90) * Math.PI / 180;
    // spotlight inside wedge
    s += path(`M${cx + Math.cos(am) * 260},${cy + Math.sin(am) * 260} L${cx + Math.cos(a0 + .06) * R},${cy + Math.sin(a0 + .06) * R} A${R},${R} 0 0 1 ${cx + Math.cos(a1 - .06) * R},${cy + Math.sin(a1 - .06) * R}Z`, '#fff1c4', 'opacity=".07"');
    const rx = cx + Math.cos(am) * (R * .5), ry = cy + Math.sin(am) * (R * .5);
    const rotDeg = i * step + ang;
    let inner = '';
    if (seg.mystery) {
      inner += ell(0, -230, 150, 190, '#0b0508', 'opacity=".85"') + ell(-40, -280, 16, 9, '#ff2a2a') + ell(40, -280, 16, 9, '#ff2a2a') + ell(-40, -280, 34, 20, '#ff2a2a', 'opacity=".25"') + ell(40, -280, 34, 20, '#ff2a2a', 'opacity=".25"');
    } else {
      if (seg.halo) inner += circ(0, -270, 205, '#f6c64a', 'opacity=".95"') + circ(0, -270, 235, '#f6c64a', 'opacity=".25"');
      inner += Char({ ...seg.char, t, shadow: false });
    }
    s += g(inner, `translate(${rx},${ry}) rotate(${rotDeg}) scale(.72)`);
    // label on the rim
    const lx = cx + Math.cos(am) * (R + 22), ly = cy + Math.sin(am) * (R + 22);
    s += `<text x="0" y="0" transform="translate(${lx},${ly}) rotate(${rotDeg})" text-anchor="middle" font-family="Anton" font-size="44" fill="#F6E3B4" opacity=".9" dy="15">${seg.label}</text>`;
  }
  for (let i = 0; i < n; i++) { const a = (i * step - step / 2 + ang - 90) * Math.PI / 180; s += stroke(`M${cx},${cy} L${cx + Math.cos(a) * (R + 46)},${cy + Math.sin(a) * (R + 46)}`, '#d9a441', 10); }
  // rim band
  s += circ(cx, cy, R + 4, 'none', `stroke="#c58a3d" stroke-width="12"`);
  s += circ(cx, cy, 250, '#4a2a14') + circ(cx, cy, 200, '#7a4a22', 'stroke="#d9a441" stroke-width="10"');
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + ang * Math.PI / 180; s += stroke(`M${cx},${cy} L${cx + Math.cos(a) * 195},${cy + Math.sin(a) * 195}`, '#5e3517', 8); }
  s += circ(cx, cy, 60, '#5e3517', 'stroke="#d9a441" stroke-width="8"');
  return s;
}

function renderIntro(t, story, I) {
  // I = resolved times {land, title}
  const ang = wheelAngle(t, I.land, story.intro.turns || 3.4);
  const prevAng = wheelAngle(t - 1 / 30, I.land, story.intro.turns || 3.4);
  const speed = Math.abs(ang - prevAng); // deg per frame
  const blur = Math.min(18, speed * .9);
  // camera push towards landed segment after landing
  const zk = Ease.inOut(clamp((t - I.land - .05) / .45));
  const camS = lerp(1, 1.25, zk), camY = lerp(0, 120, zk);
  let s = curtain(t);
  const wid = 'wb' + Math.round(blur * 10);
  const filt = blur > .4 ? `<defs><filter id="${wid}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${(blur * .5).toFixed(1)} ${(blur * .5).toFixed(1)}"/></filter></defs>` : '';
  s += filt + g(wheel(t, story, ang), `translate(540,${560 + camY}) scale(${camS}) translate(-540,-560)`, blur > .4 ? `filter="url(#${wid})"` : '');
  s += marquee(t, story.intro.marquee);
  s += rect(-10, -10, 1100, 1940, 'url(#vigI)') + rgrad('vigI', [[.55, '#000', 0], [1, '#000', .55]]);
  return s;
}

// Times where the wheel passes a segment boundary (for tick SFX)
function wheelTicks(I, turns = 3.4) {
  const out = []; let prev = wheelAngle(0, I.land, turns);
  for (let t = 1 / 200; t < I.title; t += 1 / 200) {
    const a = wheelAngle(t, I.land, turns);
    if (Math.floor((a + 18) / 36) !== Math.floor((prev + 18) / 36)) out.push(+t.toFixed(3));
    prev = a;
  }
  return out;
}
