// Rainforest cableway helpers (adapted from the factory example libs): vertex-coloured boxes,
// merged chunks, follow shots, caption-band guard, small props.
import * as THREE from 'three';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const _c = new THREE.Color(), _t = new THREE.Color();
export function cbox(x0, x1, y0, y1, z0, z1, col, top = null) {
  const g = new THREE.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, y1 - y0), Math.max(0.01, z1 - z0)).toNonIndexed();
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const n = g.attributes.normal, cols = new Float32Array(n.count * 3);
  _c.set(col); if (top != null) _t.set(top);
  for (let i = 0; i < n.count; i++) { const c = top != null && n.getY(i) > 0.7 ? _t : _c; cols.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.deleteAttribute('uv');
  return g;
}
export const vcMat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, ...o });

export function mergeChunks(parent, geos, mat, chunk = 120, { cast = true, recv = true } = {}) {
  const b = new Map();
  geos.forEach(g => { g.computeBoundingBox(); const bb = g.boundingBox, k = Math.floor((bb.min.x + bb.max.x) / 2 / chunk) + ':' + Math.floor((bb.min.z + bb.max.z) / 2 / chunk); if (!b.has(k)) b.set(k, []); b.get(k).push(g); });
  return [...b.values()].map(l => { const m = new THREE.Mesh(mergeGeometries(l), mat); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; });
}

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(1, Math.max(len, 1e-3), 1);
}

// Follow shots: dir.follow(t0, (t,u) => ({pos, look}), fov)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Keep overlay sprites out of the caption band (fractions of frame height, 0 = top).
// cam.fov here is the logical HORIZONTAL fov; the real vertical half-height uses the camera aspect.
export function withBandGuard(dir, scene, lo = 0.40, hi = 0.60) {
  const base = dir.apply.bind(dir), cam = dir.cam, moved = new Map();
  const v = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3();
  dir.apply = t => {
    for (const [o, st] of moved) if (o.position.equals(st.shifted)) o.position.copy(st.orig);
    moved.clear();
    const i = base(t);
    cam.updateMatrixWorld(); up.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / cam.aspect;
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld();
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      v.copy(wp).sub(cam.position); const d = v.dot(f); if (d <= cam.near) return;
      const half = d * tanH, y = v.dot(up), h = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).y;
      const bot = y - o.center.y * h, top = bot + h;
      const toFrac = yy => (1 - yy / half) / 2;
      const fTop = toFrac(top), fBot = toFrac(bot);
      if (fBot < lo || fTop > hi) return;
      const upGap = fBot - lo, downGap = hi - fTop;
      const dy = (upGap <= downGap ? upGap : -downGap) * 2 * half;
      const st = { orig: o.position.clone() };
      const off = up.clone().multiplyScalar(dy);
      if (o.parent && o.parent !== scene) { const pinv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert(); o.position.copy(wp.clone().add(off).applyMatrix4(pinv)); }
      else o.position.add(off);
      st.shifted = o.position.clone(); moved.set(o, st); o.updateMatrixWorld();
    });
    return i;
  };
  return dir;
}

// Person with an optional helmet / cap colour. Returns group (person at origin, faces +X).
export function walker(kit, parent, { helmet = null, cap = null, pack = null, scale = 1 } = {}) {
  const g = new THREE.Group(); kit.person(g, [0, 0, 0]);
  if (helmet != null) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(helmet)); h.position.y = 1.55; h.castShadow = true; g.add(h); }
  if (cap != null) { kit.box(g, [0.5, 0.08, 0.5], cap, [0, 1.62, 0]); kit.box(g, [0.34, 0.14, 0.34], cap, [0, 1.66, 0]); }
  if (pack != null) kit.box(g, [0.3, 0.5, 0.42], pack, [-0.3, 0.75, 0]);
  g.scale.setScalar(scale); parent.add(g); return g;
}

// Low-poly helicopter (no markings). userData.spin(t)
export function helicopter(kit, parent, color = 0xe8eef2) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), kit.mat(color)); body.scale.set(1.6, 1, 1); body.castShadow = true; g.add(body);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), kit.mat(0x2d3a46, { roughness: 0.3 })); glass.position.set(1.4, 0.3, 0); glass.scale.set(0.9, 0.8, 1.05); g.add(glass);
  kit.box(g, [6, 0.5, 0.5], color, [-4.6, 0.2, 0], { center: true });
  kit.box(g, [0.3, 1.8, 0.2], 0xf2b632, [-7.4, 0.7, 0], { center: true });
  for (const s of [1, -1]) kit.box(g, [4.2, 0.12, 0.12], 0x3a3f47, [0, -1.8, 0.9 * s], { center: true });
  kit.box(g, [0.4, 0.8, 0.3], 0x3a3f47, [0, 1.6, 0], { center: true });
  const rotor = new THREE.Group(); rotor.position.y = 2.05; g.add(rotor);
  kit.box(rotor, [11, 0.08, 0.5], 0x22262b, [0, 0, 0], { center: true }); kit.box(rotor, [0.5, 0.08, 11], 0x22262b, [0, 0, 0], { center: true });
  const tr = new THREE.Group(); tr.position.set(-7.4, 0.9, 0.25); g.add(tr);
  kit.box(tr, [2, 0.2, 0.06], 0x22262b, [0, 0, 0], { center: true });
  g.userData.spin = t => { rotor.rotation.y = t * 28; tr.rotation.z = t * 40; };
  parent.add(g); return g;
}

// Vertex-coloured cylinder between two points (for merged lattice towers, stilts).
export function rodGeo(A, B, r, col, seg = 5) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), len = Math.max(1e-3, a.distanceTo(b));
  const g = new THREE.CylinderGeometry(r, r, len, seg).toNonIndexed(); g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q); g.translate(a.x, a.y, a.z); g.deleteAttribute('uv');
  const c = new THREE.Color(col), C = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < C.length; i += 3) C.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
export const merge = mergeGeometries;

// Heavy-lift helicopter with two stacked counter-rotating rotors (no markings). userData.spin(t)
export function liftHeli(kit, parent, color = 0xd9dee2) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 10), kit.mat(color)); body.scale.set(1.9, 1.1, 1.05); body.castShadow = true; g.add(body);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8), kit.mat(0x2d3a46, { roughness: 0.3 })); glass.position.set(2.2, 0.35, 0); glass.scale.set(0.8, 0.85, 1.1); g.add(glass);
  kit.box(g, [4.6, 0.7, 0.7], color, [-4.4, 0.4, 0], { center: true });
  for (const s of [1, -1]) kit.box(g, [0.25, 2.2, 0.9], 0xe8402f, [-6.6, 0.9, 1.1 * s], { center: true });
  kit.box(g, [0.3, 0.2, 2.6], color, [-6.6, 0.3, 0], { center: true });
  for (const [x, z] of [[1.6, 1.3], [1.6, -1.3], [-1.6, 1.4], [-1.6, -1.4]]) kit.box(g, [0.25, 1.2, 0.25], 0x3a3f47, [x, -2.1, z], { center: true });
  kit.box(g, [0.5, 1.8, 0.5], 0x3a3f47, [0, 2.2, 0], { center: true });
  const rotors = [];
  for (const [y, s] of [[2.7, 1], [3.5, -1]]) {
    const r = new THREE.Group(); r.position.y = y; g.add(r); r.userData.s = s;
    for (let k = 0; k < 3; k++) { const b = kit.box(r, [7.5, 0.1, 0.55], 0x22262b, [3.75, 0, 0], { center: true }); const p = new THREE.Group(); p.rotation.y = k * Math.PI * 2 / 3; p.add(b); r.add(p); }
    rotors.push(r);
  }
  g.userData.spin = t => rotors.forEach(r => (r.rotation.y = t * 24 * r.userData.s));
  parent.add(g); return g;
}
