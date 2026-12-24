// Leeza SOHO helpers: follow-camera shots, instancing, rods, the split floor-plate geometry, filler city.
import * as THREE from 'three';

// Shots with fn(t, u) -> {pos, look} (punch FOV still applies). (copied from morpheus-hotel/lib.js)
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
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Instanced mesh from {p, s, r} list (copied from morpheus-hotel/lib.js)
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------------- the tower ----------------
// Each floor is an ellipse (A along the slot, B across it) split by a slot of width W along the local x axis.
// Floor frames rotate about y: ROT0 (45 deg) = aligned with the diagonal subway tunnel, 0 = aligned with Lize Road (x axis).
export const NF = 45, FH = 4.4, TOP = NF * FH, A = 34, B = 27, W = 9, ROT0 = Math.PI / 4;
export const sF = f => 0.9 + 0.12 * Math.sin(Math.PI * (Math.min(f, NF - 1) + 0.5) / NF);
export const xEnd = f => A * sF(f) * Math.sqrt(1 - Math.pow((W / 2) / (B * sF(f)), 2));
export const rotFinal = f => ROT0 * (1 - Math.min(1, Math.max(0, f / (NF - 1))));

// ellipse polygon clipped to local z >= zc, as a THREE.Shape in (x, -z)
function halfShape(a, b, zc, n = 72) {
  const pts = [];
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; pts.push([a * Math.cos(t), b * Math.sin(t)]); }
  const out = [];
  for (let i = 0; i < n; i++) {
    const P = pts[i], Q = pts[(i + 1) % n], pin = P[1] >= zc, qin = Q[1] >= zc;
    if (pin) out.push(P);
    if (pin !== qin) { const k = (zc - P[1]) / (Q[1] - P[1]); out.push([P[0] + k * (Q[0] - P[0]), zc]); }
  }
  return new THREE.Shape(out.map(([x, z]) => new THREE.Vector2(x, -z)));
}
export function halfGeo(a, b, zc, depth) {
  const g = new THREE.ExtrudeGeometry(halfShape(a, b, zc), { depth, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g;
}
// local floor-frame point -> world (rotation r about y)
export const toW = (lx, y, lz, r) => [lx * Math.cos(r) + lz * Math.sin(r), y, -lx * Math.sin(r) + lz * Math.cos(r)];

// instanced rod helper (copied from morpheus-hotel/lib.js)
const _o = new THREE.Object3D(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function rodGeo(r, seg = 6) { const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0); return g; }
export function setRodInst(mesh, i, a, b, k = 1) {
  _d.copy(b).sub(a); const len = _d.length();
  _o.position.copy(a); _o.quaternion.setFromUnitVectors(_up, _d.normalize());
  _o.scale.set(k > 0.001 ? 1 : 0.0001, Math.max(1e-3, len * k), k > 0.001 ? 1 : 0.0001); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
}

// bicycle: returns a Group (about 1.7 m long), wheels in userData for spinning
export function bike(parent, kit, color = 0x3a3f47) {
  const g = new THREE.Group();
  const wg = new THREE.TorusGeometry(0.34, 0.05, 6, 14), wm = kit.mat(0x222222);
  const wheels = [-0.55, 0.55].map(x => { const w = new THREE.Mesh(wg, wm); w.position.set(x, 0.38, 0); g.add(w); return w; });
  kit.box(g, [1.1, 0.07, 0.07], color, [0, 0.72, 0]);
  kit.box(g, [0.07, 0.5, 0.07], color, [-0.15, 0.38, 0]);
  kit.box(g, [0.3, 0.06, 0.12], 0x222222, [-0.2, 0.92, 0]);
  kit.box(g, [0.06, 0.06, 0.5], 0x222222, [0.5, 1.0, 0]);
  g.userData.wheels = wheels; parent.add(g); return g;
}

// instanced filler city between radii r0 and r1 (adapted from morpheus-hotel/lib.js)
export function filler(scene, kit, rng, { r0 = 300, r1 = 750, cell = 26, skip = () => false, hMax = 90 } = {}) {
  const r = rng(808), A_ = [], B_ = [];
  for (let x = -r1; x < r1; x += cell) for (let z = -r1; z < r1; z += cell) {
    const d = Math.hypot(x, z); if (d < r0 || d > r1 || skip(x, z) || r() > 0.75) continue;
    const w = cell * (0.5 + r() * 0.35), dd = cell * (0.5 + r() * 0.35), h = 12 + Math.pow(r(), 2) * hMax;
    (r() > 0.5 ? A_ : B_).push({ p: [x, h / 2, z], s: [w, h, dd] });
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  inst(scene, box, kit.mat(0xc3c9d0), A_); inst(scene, box, kit.mat(0xb4bcc6), B_);
}
