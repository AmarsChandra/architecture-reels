// Core helpers: easing, seeded random, tweens, svg utils. Everything is a pure
// function of time so any frame can be rendered independently (parallel render).
const W = 1080, H = 1920;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const Ease = {
  linear: k => k,
  inOut: k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2,
  out: k => 1 - Math.pow(1 - k, 3),
  in: k => k * k * k,
  back: k => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  elastic: k => k === 0 ? 0 : k === 1 ? 1 : Math.pow(2, -10 * k) * Math.sin((k * 10 - .75) * (2 * Math.PI / 3)) + 1,
  bounce: k => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; },
};
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
function hash(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// progress of t inside [t0, t0+dur] with easing
function prog(t, t0, dur, ease = Ease.inOut) { if (dur <= 0) return t >= t0 ? 1 : 0; return ease(clamp((t - t0) / dur)); }

// Keyframe track: [{t, v, ease}] -> value at t (numbers or {x,y,...} objects)
function track(keys, t, def) {
  if (!keys || !keys.length) return def;
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    const t1 = b.t, t0 = b.t0 !== undefined ? b.t0 : Math.max(a.t, b.t - (b.dur ?? .35));
    if (t < t1) {
      if (t < t0) return a.v;
      const k = (b.ease || Ease.inOut)((t - t0) / Math.max(1e-6, t1 - t0));
      if (typeof a.v === 'number') return lerp(a.v, b.v, k);
      return k < .5 ? a.v : b.v;
    }
  }
  return keys[keys.length - 1].v;
}

function shade(hex, amt) { // amt -1..1
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt);
  return '#' + [f(r), f(g), f(b)].map(v => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('');
}
const g = (inner, tf = '', extra = '') => `<g${tf ? ` transform="${tf}"` : ''}${extra ? ' ' + extra : ''}>${inner}</g>`;
const circ = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const ell = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const stroke = (d, col, w, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

// Falling particle field (snow / petals / leaves / embers / flies)
function particles(t, kind, n = 40, seed = 7, opts = {}) {
  const R = rng(seed); let out = '';
  for (let i = 0; i < n; i++) {
    const x0 = R() * W, y0 = R() * H, sp = .4 + R() * .8, sz = .6 + R() * .8, ph = R() * 6.28;
    if (kind === 'flies') {
      const cx = (opts.cx ?? 540) + (R() - .5) * (opts.spread ?? 700), cy = (opts.cy ?? 900) + (R() - .5) * (opts.spread ?? 700);
      const x = cx + Math.sin(t * 2.3 * sp + ph) * 60 + Math.sin(t * 7 + ph) * 10, y = cy + Math.cos(t * 1.9 * sp + ph * 2) * 45;
      const flap = Math.sin(t * 60 + i) * .5 + .5;
      out += g(ell(0, 0, 9, 7, '#1d1a1f') + ell(-6, -7, 7, 4 + 3 * flap, '#e9eef5', 'opacity=".75"') + ell(6, -7, 7, 4 + 3 * flap, '#e9eef5', 'opacity=".75"') + circ(-6, 1, 2, '#c0392b'), `translate(${x},${y})`);
      continue;
    }
    const fall = kind === 'embers' ? -1 : 1;
    const y = ((y0 + fall * t * 120 * sp) % (H + 100) + H + 100) % (H + 100) - 50;
    const x = x0 + Math.sin(t * .9 * sp + ph) * 40 + (kind === 'petals' || kind === 'leaves' ? t * 25 * sp : 0) % W;
    const xx = ((x % W) + W) % W;
    if (kind === 'snow') out += circ(xx, y, 5 * sz, '#fff', 'opacity=".85"');
    else if (kind === 'petals') out += g(ell(0, 0, 11 * sz, 6 * sz, i % 3 ? '#f6b7c8' : '#f9d3dd'), `translate(${xx},${y}) rotate(${(t * 90 * sp + ph * 50) % 360})`);
    else if (kind === 'leaves') out += g(path('M0,-10 Q9,0 0,10 Q-9,0 0,-10Z', ['#d9622b', '#e8a13a', '#b8402a'][i % 3]), `translate(${xx},${y}) rotate(${(t * 120 * sp + ph * 50) % 360}) scale(${sz * 1.4})`);
    else if (kind === 'embers') out += circ(xx, y, 3 * sz, '#ffb347', `opacity="${.4 + .5 * Math.abs(Math.sin(t * 3 + ph))}"`);
    else if (kind === 'sparkles') { const s = Math.abs(Math.sin(t * 2.5 + ph)); out += g(path('M0,-14 L3,-3 L14,0 L3,3 L0,14 L-3,3 L-14,0 L-3,-3Z', '#fff7c2'), `translate(${x0},${y0}) scale(${s * sz})`); }
    else if (kind === 'dust') out += circ(xx, y, 2.5 * sz, '#fff3d6', 'opacity=".35"');
  }
  return out;
}
