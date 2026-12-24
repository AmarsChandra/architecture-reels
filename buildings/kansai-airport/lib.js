// Kansai Airport helpers: follow-camera shots (copied from copenhill/lib.js), camera shake, jet airliner,
// gabled house, and the terminal geometry (glider plan, wave roof section, curved wings).
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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
    if (dir.shake) { const a = dir.shake(t); if (a > 0) { dir.cam.position.x += Math.sin(t * 53) * a; dir.cam.position.y += Math.sin(t * 61 + 1) * a * 0.7; dir.cam.position.z += Math.cos(t * 47) * a; } }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Jet airliner (~36 m long at s = 1), nose toward +x. Returns group.
export function jet(kit, parent, s = 1, tail = 0x2f6fd0) {
  const g = new THREE.Group();
  const white = kit.mat(0xf6f7f9);
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 30, 12), white); fus.rotation.z = Math.PI / 2; fus.castShadow = true; g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), white); nose.scale.set(2.2, 1, 1); nose.position.x = 15; nose.castShadow = true; g.add(nose);
  const tl = new THREE.Mesh(new THREE.ConeGeometry(2, 7, 12), white); tl.rotation.z = Math.PI / 2; tl.position.x = -18.4; tl.castShadow = true; g.add(tl);
  kit.box(g, [0.3, 0.9, 4.1], 0x2d3a46, [17, 0.2, 0], { center: true });                    // cockpit band
  kit.box(g, [22, 0.35, 0.3], 0x2d3a46, [0, 0.9, 2.0], { center: true });                    // window strips
  kit.box(g, [22, 0.35, 0.3], 0x2d3a46, [0, 0.9, -2.0], { center: true });
  for (const sgn of [1, -1]) {
    const wing = kit.box(g, [5, 0.45, 15], 0xe3e6ea, [-1.5, -0.6, sgn * 9], { center: true }); wing.rotation.y = sgn * 0.35;
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4, 10), kit.mat(0xb9bfc6)); eng.rotation.z = Math.PI / 2; eng.position.set(3, -1.9, sgn * 6.5); eng.castShadow = true; g.add(eng);
  }
  kit.box(g, [5, 0.35, 12], 0xe3e6ea, [-17, 0.8, 0], { center: true });                     // tailplane
  const fin = kit.box(g, [5.5, 7, 0.4], tail, [-17.5, 4.2, 0], { center: true }); fin.rotation.z = -0.35;
  kit.box(g, [12, 0.8, 4.05], tail, [-6, -1.1, 0], { center: true });                         // belly stripe
  g.scale.setScalar(s); parent.add(g); return g;
}

// Small gabled house (w x d), facing +z. Windows use the given material (so they can glow / flicker).
export function house(kit, parent, [x, z], w, d, h, color, winMat) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  kit.box(g, [w, h, d], color, [0, 0, 0]);
  const roof = kit.box(g, [w + 0.6, 0.5, d * 0.62], 0x9c5a48, [0, h + d * 0.08, d * 0.2]); roof.rotation.x = 0.6;
  const roof2 = kit.box(g, [w + 0.6, 0.5, d * 0.62], 0x9c5a48, [0, h + d * 0.08, -d * 0.2]); roof2.rotation.x = -0.6;
  for (const sx of [-w * 0.25, w * 0.25]) kit.box(g, [w * 0.22, h * 0.3, 0.2], 0, [sx, h * 0.45, d / 2 + 0.05], { material: winMat });
  parent.add(g); return g;
}

// ---------------- terminal geometry (island ground at y = G) ----------------
export const G = 3;                         // island ground level
export const TL = 170, MB = 58;             // half length; main-body half length
const R = 1500;
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const wingK = x => sm(MB - 6, MB + 12, Math.abs(x));            // 0 main body -> 1 wing
export const zc = x => -x * x / (2 * R);                               // plan curve (tips bend landside)
export const zl = x => zc(x) - (42 - 32 * wingK(x));                    // landside edge
export const za = x => zc(x) + 14;                                     // airside edge
export const zAt = (x, v) => zl(x) + (za(x) - zl(x)) * v;
export function roofY(x, v) {
  const main = 12 + 8 * (1 - v) + 8 * Math.sin(Math.PI * v);                 // high landside, wave, low airside
  const ax = Math.max(0, Math.abs(x) - MB) / (TL - MB);
  const wing = (15 - 8 * ax) * (0.72 + 0.28 * Math.sin(Math.PI * v));
  const k = wingK(x);
  return G + main * (1 - k) + wing * k;
}

// Shell (roof + walls) for x in [x0, x1]. Returns {roof, walls} BufferGeometries (world coords, minus ox on x).
export function shellGeo(x0, x1, nx, nv, ox = 0, capStart = true, capEnd = true) {
  const roof = [], walls = [];
  const P = (x, v) => [x - ox, roofY(x, v), zAt(x, v)];
  const Q = (x, v) => [x - ox, G, zAt(x, v)];
  const tri = (arr, a, b, c) => arr.push(...a, ...b, ...c);
  const quad = (arr, a, b, c, d) => { tri(arr, a, b, c); tri(arr, a, c, d); };
  for (let i = 0; i < nx; i++) {
    const xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx;
    for (let j = 0; j < nv; j++) { const va = j / nv, vb = (j + 1) / nv; quad(roof, P(xa, va), P(xa, vb), P(xb, vb), P(xb, va)); }
    quad(walls, Q(xa, 0), P(xa, 0), P(xb, 0), Q(xb, 0));
    quad(walls, Q(xb, 1), P(xb, 1), P(xa, 1), Q(xa, 1));
  }
  const cap = (x, flip) => { for (let j = 0; j < nv; j++) { const va = j / nv, vb = (j + 1) / nv; flip ? quad(walls, Q(x, vb), P(x, vb), P(x, va), Q(x, va)) : quad(walls, Q(x, va), P(x, va), P(x, vb), Q(x, vb)); } };
  if (capStart) cap(x0, true); if (capEnd) cap(x1, false);
  const mk = a => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
  return { roof: mk(roof), walls: mk(walls) };
}
