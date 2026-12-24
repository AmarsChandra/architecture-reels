// Walkie-Talkie helpers: follow shots, the morphing floor prism (box -> top-heavy, concave south face),
// mullion texture, London bus, giant walkie-talkie prop.
import * as THREE from 'three';

export const NF = 36;            // floors drawn
export const FH = 4.2;           // floor-to-floor (m)
export const HB = NF * FH;       // top of the office floors (151.2 m)
export const CROWN = 9;          // Sky Garden crown height -> ~160 m
export const W = 60;             // east-west width (m)
export const D0 = 32, D1 = 64;   // north-south depth at bottom / top (2x)
export const NC = 14;            // points per curved face

// Floor parameters for floor index i (0..NF-1) at morph k (0 = straight box, 1 = Walkie-Talkie)
export function floorP(i, k) {
  const f = i / (NF - 1), g = Math.pow(f, 1.7);
  const depth = D0 + (D1 - D0) * g * k;
  return { y: i * FH, depth, zc: (depth - D0) * 0.28, wx: W * (1 + 0.07 * f * k) };
}
// Normalized ring (x in [-0.5,0.5], z about [-0.5,0.5]); south (+z) concave by c, north convex by cn.
export function ring(c, cn) {
  const pts = [];
  for (let j = 0; j < NC; j++) { const x = -0.5 + j / (NC - 1); pts.push([x, 0.5 - c * (1 - 4 * x * x)]); }
  for (let j = 0; j < NC; j++) { const x = 0.5 - j / (NC - 1); pts.push([x, -0.5 - cn * (1 - 4 * x * x)]); }
  return pts;
}
// south face z (world) of floor i at x (world)
export function southZ(i, x, k = 1) {
  const p = floorP(i, k), u = x / p.wx; return p.zc + p.depth * (0.5 - 0.13 * k * (1 - 4 * u * u));
}

// Prism geometry (unit height, y 0..1) for a ring; non-indexed, caps fanned from the centre; u along perimeter.
export function prismGeo(rep = 24) {
  const n = NC * 2, nTri = n * 2 + n * 2;   // walls + 2 caps
  const pos = new Float32Array(nTri * 9), uv = new Float32Array(nTri * 6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.userData.set = (c, cn) => {
    const R = ring(c, cn); let o = 0, q = 0;
    const per = []; let acc = 0; per.push(0);
    for (let j = 0; j < n; j++) { const a = R[j], b = R[(j + 1) % n]; acc += Math.hypot(b[0] - a[0], b[1] - a[1]); per.push(acc); }
    const P = (x, y, z, u, v) => { pos[o++] = x; pos[o++] = y; pos[o++] = z; uv[q++] = u; uv[q++] = v; };
    for (let j = 0; j < n; j++) {
      const a = R[j], b = R[(j + 1) % n], ua = per[j] / acc * rep, ub = per[j + 1] / acc * rep;
      P(a[0], 0, a[1], ua, 0); P(b[0], 0, b[1], ub, 0); P(b[0], 1, b[1], ub, 1);
      P(a[0], 0, a[1], ua, 0); P(b[0], 1, b[1], ub, 1); P(a[0], 1, a[1], ua, 1);
    }
    for (let j = 0; j < n; j++) {
      const a = R[j], b = R[(j + 1) % n];
      P(0, 1, 0, 0, 0); P(b[0], 1, b[1], 0, 0); P(a[0], 1, a[1], 0, 0);
      P(0, 0, 0, 0, 0); P(a[0], 0, a[1], 0, 0); P(b[0], 0, b[1], 0, 0);
    }
    g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true;
    g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
  };
  g.userData.set(0, 0);
  return g;
}

// Glass curtain-wall texture: blue glass with light vertical mullions
export function mullionTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#8fb9d6'); gr.addColorStop(1, '#6f9cc0');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(8, 0, 18, 64);
  g.fillStyle = '#e8edf0'; g.fillRect(0, 0, 5, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies).
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}
// piecewise path through keyframes [[pos, look], ...] at u in 0..1 (smooth between keys, never stops)
export function path(keys, u) {
  const n = keys.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), k0 = x - i;
  const k = 0.3 * k0 + 0.7 * (k0 * k0 * (3 - 2 * k0));
  const L = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  return { pos: L(keys[i][0], keys[i + 1][0]), look: L(keys[i][1], keys[i + 1][1]) };
}

// London double-decker bus, facing +x
export function bus(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [11, 2.0, 2.55], 0xd2322b, [0, 0.35, 0]);
  kit.box(g, [11, 1.9, 2.55], 0xd2322b, [0, 2.35, 0]);
  kit.box(g, [11.05, 0.75, 2.6], 0x26313b, [0, 1.25, 0]);
  kit.box(g, [11.05, 0.75, 2.6], 0x26313b, [0, 3.2, 0]);
  kit.box(g, [11, 0.15, 2.55], 0xf4f1ea, [0, 4.25, 0]);
  for (const x of [-3.8, 3.5]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, s * 1.2); g.add(w); }
  return g;
}

// Giant walkie-talkie (height ~ 1 unit * s), front faces +z
export function walkieTalkie(kit, parent, s = 60) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [0.42 * s, 0.8 * s, 0.16 * s], 0x2a2d33, [0, 0, 0]);
  kit.box(g, [0.44 * s, 0.12 * s, 0.17 * s], 0xf2b632, [0, 0.62 * s, 0]);          // yellow band
  kit.box(g, [0.3 * s, 0.13 * s, 0.02 * s], 0xbfe8a0, [0, 0.42 * s, 0.08 * s], { emissive: 0x9fdc6f, emissiveIntensity: 0.6 }); // screen
  for (let k = 0; k < 6; k++) kit.box(g, [0.3 * s, 0.018 * s, 0.02 * s], 0x111214, [0, (0.08 + k * 0.045) * s, 0.08 * s]); // speaker grille
  kit.box(g, [0.04 * s, 0.14 * s, 0.06 * s], 0xe8402f, [-0.23 * s, 0.42 * s, 0]);  // push-to-talk
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * s, 0.035 * s, 0.4 * s, 8), kit.mat(0x1a1b1e)); ant.position.set(0.13 * s, 0.98 * s, 0); ant.castShadow = true; g.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04 * s, 10, 8), kit.mat(0xe8402f, { emissive: 0xff3a1a, emissiveIntensity: 0.6 })); tip.position.set(0.13 * s, 1.19 * s, 0); g.add(tip);
  return g;
}
