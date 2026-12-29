// VM Houses helpers: block geometry (straight slab -> V / M), follow shots, people with arms, metro car, bike, cow.
// 1 unit = 1 m. North = -z. Both slabs run along x (-50..50). V block at z = -28, M block at z = +28.
import * as THREE from 'three';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const NS = 20, L = 100, D = 11, NF = 10, FL = 3.0, H = NF * FL, NC = 2;   // slices, length, depth, floors, floor height, columns per slice
const HB = 13;
export const BLOCKS = [
  { name: 'V', z0: -28, xs: [-50, 0, 50], offs: [-HB, HB, -HB] },
  { name: 'M', z0: 28, xs: [-50, -25, 0, 25, 50], offs: [HB, -HB, 0.3 * HB, -HB, HB] },
];
function offAt(b, x) {
  for (let i = 0; i < b.xs.length - 1; i++) if (x <= b.xs[i + 1] + 1e-9) { const k = (x - b.xs[i]) / (b.xs[i + 1] - b.xs[i]); return b.offs[i] + (b.offs[i + 1] - b.offs[i]) * k; }
  return b.offs[b.offs.length - 1];
}
// point on the block's centre-line at s in 0..1 for bend k
export function pathAt(b, s, k) { const x = -L / 2 + L * s; return [x, b.z0 + k * offAt(b, x)]; }
// slice j placement: centre, angle, length, tangent, normal (normal = local +z side)
export function slice(b, j, k) {
  const A = pathAt(b, j / NS, k), B = pathAt(b, (j + 1) / NS, k);
  const dx = B[0] - A[0], dz = B[1] - A[1], len = Math.hypot(dx, dz), tx = dx / len, tz = dz / len;
  return { x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, th: Math.atan2(-tz, tx), len, tx, tz, nx: -tz, nz: tx };
}
// interior kink x positions (joint fillers)
export const kinks = b => b.xs.slice(1, -1);
// world position of a facade cell: slice j, column c (0..NC-1), floor f, side +-1, out = extra distance off the face
export function cellPos(b, j, c, f, side, k, out = 0, yOff = 0.5) {
  const s = slice(b, j, k), u = ((c + 0.5) / NC - 0.5) * s.len, w = side * (D / 2 + out);
  return new THREE.Vector3(s.x + s.tx * u + s.nx * w, f * FL + FL * yOff, s.z + s.tz * u + s.nz * w);
}

export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = clamp((t - s.t0) / (t1 - s.t0));
      const { pos, look, up } = s.fn(t, u);
      dir.cam.position.set(...pos);
      if (up) dir.cam.up.set(...up);
      dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    dir.cam.updateMatrixWorld(); dir.post.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}
export function merged(kit, parent, geos, color, opts = {}) {
  const m = new THREE.Mesh(mergeGeometries(geos), opts.material || kit.mat(color, opts)); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}
export const boxGeo = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);

const SHIRTS = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xffffff, 0xff8a3d, 0x3a3f47];
export function personArms(kit, parent, seed = 0) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const shirt = SHIRTS[seed % SHIRTS.length];
  kit.box(inner, [0.32, 0.8, 0.26], 0x2d3a46, [0, 0, 0]);
  kit.box(inner, [0.42, 0.62, 0.3], shirt, [0, 0.8, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(0xc99a72)); head.position.y = 1.6; head.castShadow = true; inner.add(head);
  const arms = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0, 1.36, 0.27 * s); inner.add(piv);
    kit.box(piv, [0.12, 0.6, 0.12], shirt, [0, -0.6, 0]); arms.push({ piv, s });
  }
  g.userData.pose = (upR = 0, upL = upR) => { arms[0].piv.rotation.x = -upR * 2.7; arms[1].piv.rotation.x = upL * 2.7; };
  g.userData.pose(0);
  parent.add(g); return g;
}

// metro car (~18 m), faces +x
export function metroCar(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [18, 3.0, 2.8], 0xd9dde2, [0, 0.4, 0]);
  kit.box(g, [16.4, 1.0, 2.86], 0x2d3a46, [0, 1.8, 0]);
  kit.box(g, [18.05, 0.35, 2.86], 0x7f8a94, [0, 0.9, 0]);
  kit.box(g, [0.4, 2.2, 2.6], 0x2d3a46, [8.95, 1.0, 0]);
  for (const x of [-6, 6]) kit.box(g, [3, 0.5, 2.2], 0x333333, [x, 0, 0]);
  parent.add(g); return g;
}
// bicycle + rider, faces +x
export function bike(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  const wm = kit.mat(0x1d1d1d), wheels = [];
  for (const x of [-0.55, 0.55]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 14), wm); w.position.set(x, 0.36, 0); g.add(w); wheels.push(w);
    w.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.04), wm));
  }
  kit.rod(g, [-0.55, 0.36, 0], [0.1, 0.85, 0], 0.04, color); kit.rod(g, [0.55, 0.36, 0], [0.1, 0.85, 0], 0.04, color);
  const p = kit.person(g, [-0.05, 0.55, 0], 0.85); p.rotation.z = -0.25;
  kit.box(g, [0.45, 0.42, 0.5], color, [0.0, 1.05, 0]);
  return { g, wheels };
}
// low-poly cow, faces +x. Returns {g, head, leg (front right, for waving)}
export function cow(kit, parent, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const body = [0x8a5a3c, 0xf1ece2, 0x3a3330][seed % 3], spot = seed % 3 === 1 ? 0x3a3330 : 0xf1ece2;
  kit.box(g, [2.2, 1.0, 0.95], body, [0, 0.75, 0]);
  kit.box(g, [0.8, 0.6, 0.97], spot, [-0.3, 1.0, 0]);
  const head = new THREE.Group(); head.position.set(1.15, 1.45, 0); g.add(head);
  kit.box(head, [0.6, 0.5, 0.5], body, [0.2, -0.25, 0]);
  kit.box(head, [0.25, 0.3, 0.45], 0xe7b3a3, [0.5, -0.3, 0]);
  for (const s of [1, -1]) kit.box(head, [0.08, 0.12, 0.35], 0xf5f0e0, [0.05, 0.05, 0.25 * s]);
  const legs = [];
  for (const [x, z] of [[0.85, 0.3], [0.85, -0.3], [-0.85, 0.3], [-0.85, -0.3]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.75, z); g.add(piv);
    kit.box(piv, [0.2, 0.75, 0.2], body, [0, -0.75, 0]); legs.push(piv);
  }
  kit.box(g, [0.08, 0.7, 0.08], body, [-1.12, 0.6, 0]);
  return { g, head, leg: legs[0] };
}
// vertical rod (unit height along +y), oriented by setRod
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function makeRod(material, r = 0.2) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8).translate(0, 0.5, 0), material); m.visible = false; return m;
}
export function setRod(m, a, b, k = 1) {
  _d.copy(b).sub(a); const len = _d.length() * k; m.visible = len > 0.01;
  if (!m.visible) return; m.position.copy(a); m.quaternion.setFromUnitVectors(_up, _d.normalize()); m.scale.set(1, len, 1);
}
