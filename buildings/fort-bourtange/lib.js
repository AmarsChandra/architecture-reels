// Fort Bourtange helpers: pure 2D plan geometry (x,z in metres, no THREE import so it runs in node too)
// plus small builders that take THREE/kit as arguments.

const D2R = Math.PI / 180;
export const G = {
  Rv: 51,          // pentagon (curtain corner) radius
  d: 11,           // flank base distance from the corner, along the curtain
  fl: 10,          // flank length
  tip: 34,         // how far the bastion tip sticks out past the corner (radial)
  th: 13,          // rampart thickness (curtain)
  h: 6,            // rampart height (low!)
  isl: 3,          // island margin past the rampart foot
  moat1: 15,       // inner moat outer edge offset from the star
  rOut: 166,       // outer moat outer pentagon radius
  rIn: 138,        // outer moat inner edge radius at the tip directions
  rav: [0, 72],    // ravelins in front of these curtain directions (deg)
};
// direction helpers: angle a (deg, 0 = +z, 90 = +x)
export const dirv = a => [Math.sin(a * D2R), Math.cos(a * D2R)];
export const at = (a, r, lat = 0) => { const [s, c] = dirv(a); return [s * r + c * lat, c * r - s * lat]; };
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const len = p => Math.hypot(p[0], p[1]);
const nrm = p => { const l = len(p) || 1; return [p[0] / l, p[1] / l]; };

export const vertA = i => 36 + 72 * (((i % 5) + 5) % 5);       // pentagon corner angles; curtain 0 faces +z
export const V = i => at(vertA(i), G.Rv);

// Star outline for bastion growth k (0 = plain pentagon, 1 = full bastions). Returns points + named parts.
export function star(k = 1) {
  const kk = Math.max(0.02, k), pts = [], parts = [];
  for (let i = 0; i < 5; i++) {
    const v = V(i), up = nrm(sub(V(i - 1), v)), un = nrm(sub(V(i + 1), v));
    const nPrev = nrm(add(v, V(i - 1)));   // outward normal of curtain i-1..i
    const nNext = nrm(add(v, V(i + 1)));
    const Fp = add(v, up, G.d), Fn = add(v, un, G.d);
    const Sp = add(Fp, nPrev, G.fl * kk), Sn = add(Fn, nNext, G.fl * kk);
    const T = at(vertA(i), G.Rv + G.tip * kk);
    pts.push(Fp, Sp, T, Sn, Fn);
    parts.push({ Fp, Sp, T, Sn, Fn, v });
  }
  return { pts, parts };
}
export function area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; }
// miter offset; dist > 0 grows the polygon
export function offset(p, dist) {
  const s = area(p) > 0 ? 1 : -1, n = p.length, out = [];
  const nor = (a, b) => { const e = nrm(sub(b, a)); return [e[1] * s, -e[0] * s]; };
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
    const n1 = nor(a, b), n2 = nor(b, c);
    const m = nrm(add(n1, n2)), cos = m[0] * n1[0] + m[1] * n1[1];
    out.push(add(b, m, dist / Math.max(cos, 0.2)));
  }
  return out;
}
export const pentagon = (r, a0 = 36) => [0, 1, 2, 3, 4].map(i => at(a0 + 72 * i, r));
// hole of the rampart: pentagon inset by th from the curtains
export const rampHole = () => pentagon((G.Rv * Math.cos(36 * D2R) - G.th) / Math.cos(36 * D2R));
// ravelin island (triangle, apex outward) in front of curtain direction a
export const ravelin = a => [at(a, 88, -17), at(a, 117, -4), at(a, 117, 4), at(a, 88, 17)];
// outer moat inner edge: straight tip to tip, dipping around the ravelins
export function outerInner() {
  const out = [];
  for (let i = 0; i < 5; i++) {
    out.push(at(vertA(i), G.rIn));
    const ca = vertA(i) + 36;                       // curtain direction after this corner
    if (G.rav.some(a => ((a - ca) % 360 + 360) % 360 < 1)) out.push(at(ca, 78, -11), at(ca, 78, 11));
  }
  return out;
}
export function segsCross(P) {   // true if polygon self-intersects
  const n = P.length, X = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = P[i], b = P[(i + 1) % n], c = P[j], d = P[(j + 1) % n];
    if (X(a, b, c) * X(a, b, d) < 0 && X(c, d, a) * X(c, d, b) < 0) return true;
  }
  return false;
}
export const lerp2 = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

// Adds shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} to a Director (punch FOV still applies).
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(look[0], look[1], look[2]);
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}
