// Reusable scene props (pure SVG functions). Storyboards call these from
// shot.back / shot.front hooks, or define their own one-off drawings.

const PROPS = {
  box(x, y, w = 300, h = 420, o = {}) { // open-front wooden box, origin = bottom center
    let s = rect(-w / 2, -h, w, h, '#4a2d1a') + rect(-w / 2 + 16, -h + 16, w - 32, h - 32, '#3a2315');
    for (let i = 1; i < 5; i++) s += rect(-w / 2 + 16 + i * (w - 32) / 5, -h + 16, 4, h - 32, '#2e1b10', 'opacity=".6"');
    if (o.outline) s += path(`M0,${-h + 60} a50,50 0 1 1 0.1,0 M-40,${-h + 160} Q-90,${-h + 200} -90,${-h + 300} L-110,-40 L110,-40 L90,${-h + 300} Q90,${-h + 200} 40,${-h + 160}`, 'none', `stroke="#fff" stroke-width="7" stroke-dasharray="20 14" opacity="${o.outline}"`);
    if (o.measure) s += stroke(`M${-w / 2 - 40},${-h} L${-w / 2 - 40},0 M${-w / 2 - 55},${-h} L${-w / 2 - 25},${-h} M${-w / 2 - 55},0 L${-w / 2 - 25},0`, '#e8253a', 6, `opacity="${o.measure}"`);
    const frame = rect(-w / 2, -h, w, 22, '#c98d52') + rect(-w / 2, -22, w, 22, '#c98d52') + rect(-w / 2, -h, 22, h, '#b47a42') + rect(w / 2 - 22, -h, 22, h, '#b47a42');
    if (o.closed) s += rect(-w / 2, -h, w, h, '#a06a3c') + [1, 2, 3, 4].map(i => stroke(`M${-w / 2 + i * w / 5},${-h} L${-w / 2 + i * w / 5},0`, '#7a4f2b', 4)).join('');
    return g(s + (o.noFrame ? '' : frame), `translate(${x},${y}) scale(${o.s ?? 1})`);
  },
  boxFrame(x, y, w = 300, h = 420, s = 1) { return g(rect(-w / 2, -h, w, 22, '#c98d52') + rect(-w / 2, -22, w, 22, '#c98d52') + rect(-w / 2, -h, 22, h, '#b47a42') + rect(w / 2 - 22, -h, 22, h, '#b47a42'), `translate(${x},${y}) scale(${s})`); },
  bamboo(x1, y1, x2, y2, w = 26) {
    let s = stroke(`M${x1},${y1} L${x2},${y2}`, '#5e9c3a', w + 8) + stroke(`M${x1},${y1} L${x2},${y2}`, '#8bcf5a', w);
    const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 90);
    for (let i = 1; i <= n; i++) { const k = i / (n + 1); s += stroke(`M${lerp(x1, x2, k) - w / 2 - 4},${lerp(y1, y2, k)} L${lerp(x1, x2, k) + w / 2 + 4},${lerp(y1, y2, k)}`, '#4f8a30', 7); }
    return s;
  },
  // crowd seen from behind (heads + shoulders), optionally bowing / with straw hats / phones up
  crowdBacks(t, o = {}) {
    const R = rng(o.seed || 5); let s = '';
    const rows = o.rows || 2, per = o.per || 5, y0 = o.y ?? 1650;
    for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
      const x = 60 + (i + (r % 2) * .5) * (W - 120) / (per - 1 + .5) + (R() - .5) * 30;
      const y = y0 + r * 150 + (R() - .5) * 20;
      const sc = (o.s ?? 1) * (1 + r * .18);
      const bow = o.bow ? Math.max(0, Math.sin((t - (o.bowT || 0)) * 2.2 + i * .4)) * 30 + 30 : 0;
      const col = ['#3f6fb5', '#2e8b57', '#c2342b', '#7e57c2', '#e0a92e', '#4a7c8c'][Math.floor(R() * 6)];
      const hair = ['#1f1a1c', '#2a1d17', '#3b2a1e'][Math.floor(R() * 3)];
      let p = path('M-120,140 Q-120,10 0,0 Q120,10 120,140Z', col) + stroke('M-30,10 L0,70 L30,10', shade(col, -.25), 6);
      const hy = -70 + bow;
      p += circ(0, hy, 78, hair);
      if (o.hats) p += path(`M-140,${hy - 10} L0,${hy - 110} L140,${hy - 10} Q0,${hy + 20} -140,${hy - 10}Z`, '#e0b863', 'stroke="#a8823a" stroke-width="5"');
      else p += ell(0, hy - 70, 22, 26, hair) + rect(-18, hy - 55, 36, 8, '#c9302c', 'rx="3"');
      if (o.phones) { const up = Math.sin(t * 1.5 + i) * 6; p += stroke(`M60,60 L90,${-60 + up}`, col, 30) + g(rect(-34, -60, 68, 110, '#1b1b22', 'rx="10"') + rect(-28, -52, 56, 92, '#8fd3ff', 'rx="5"') + circ(0, -10, 14, '#f2c230') + rect(-14, 4, 28, 26, '#f2c230', 'rx="6"'), `translate(95,${-120 + up}) rotate(8)`); }
      s += g(p, `translate(${x},${y}) scale(${sc})`);
    }
    return s;
  },
  splat(x, y, s = 1, col = '#6b3e1f', op = 1) { return g(path('M0,-40 Q30,-60 40,-20 Q80,-10 50,20 Q60,60 10,45 Q-30,70 -40,30 Q-80,10 -45,-15 Q-50,-55 0,-40Z', col) + circ(70, -40, 12, col) + circ(-70, 40, 9, col) + circ(60, 55, 7, col), `translate(${x},${y}) scale(${s})`, `opacity="${op}"`); },
  vomit(x, y, t, k = 1) { let s = ''; for (let i = 0; i < 5; i++) { const q = ((t * 2.4 + i / 5) % 1); s += circ(x + q * 160 * k, y + q * q * 260, 22 * (1 - q * .4), '#8bd14f', `opacity="${1 - q}"`); } return s + path(`M${x},${y} Q${x + 80 * k},${y - 10} ${x + 150 * k},${y + 200}`, 'none', 'stroke="#9be05a" stroke-width="22" stroke-linecap="round" opacity=".85"'); },
  stones(x, y, s = 1) { return g(ell(0, 0, 90, 30, '#9b9488') + ell(0, -45, 70, 26, '#b0a99c') + ell(0, -85, 50, 22, '#c4bdb0') + ell(0, -118, 32, 16, '#d6d0c4'), `translate(${x},${y}) scale(${s})`); },
  dirtFall(t, x, y, w = 200) { let s = ''; const R = rng(3); for (let i = 0; i < 18; i++) { const q = ((t * 1.8 + R()) % 1); s += circ(x + (R() - .5) * w, y + q * 500, 8 + R() * 8, '#5a3520', `opacity="${1 - q * .7}"`); } return s; },
  shovel(x, y, rot = 0) { return g(stroke('M0,0 L0,-260', '#8a5a2b', 14) + path('M-40,0 L40,0 L30,80 Q0,110 -30,80Z', '#9aa5b1', 'stroke="#6b7682" stroke-width="5"'), `translate(${x},${y}) rotate(${rot})`); },
  flyingBucket(x, y, rot, s = 1) { return g(path('M-38,-40 L38,-40 L30,30 L-30,30Z', '#a0703f', 'stroke="#6b4423" stroke-width="5"') + rect(-40, -22, 80, 9, '#6b4423') + rect(-36, 10, 72, 9, '#6b4423'), `translate(${x},${y}) rotate(${rot}) scale(${s})`); },
  poopBlobs(x, y, t, t0) { let s = ''; for (let i = 0; i < 6; i++) { const q = clamp((t - t0) * 1.6 - i * .05); const px = x + (i - 2.5) * 30 * q * 2, py = y - 200 * q + 420 * q * q; if (q > 0 && q < 1) s += circ(px, py, 18 - i, '#6b3e1f'); } return s; },
  coins(t, n = 20) { return particles(t, 'sparkles', n, 9); },
};
