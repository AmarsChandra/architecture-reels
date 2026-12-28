// Balancing Barn helpers (adapted from the factory's example libs): vertex-coloured boxes,
// merged chunks, follow shots, caption-band guard, small countryside props.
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

// Low-poly sheep (faces +X). userData.graze(t)
export function sheep(kit, parent, s = 1) {
  const g = new THREE.Group();
  const wool = kit.mat(0xf3efe6), dark = kit.mat(0x2b2724);
  kit.box(g, [1.15, 0.62, 0.68], 0, [0, 0.42, 0], { material: wool });
  kit.box(g, [0.5, 0.42, 0.6], 0, [-0.35, 0.86, 0], { material: wool });
  const head = new THREE.Group(); head.position.set(0.6, 0.78, 0); g.add(head);
  kit.box(head, [0.36, 0.3, 0.3], 0, [0.12, -0.15, 0], { material: dark });
  kit.box(head, [0.12, 0.08, 0.5], 0, [0.0, 0.05, 0], { material: dark });
  for (const [dx, dz] of [[0.38, 0.22], [0.38, -0.22], [-0.38, 0.22], [-0.38, -0.22]]) kit.box(g, [0.12, 0.42, 0.12], 0, [dx, 0, dz], { material: dark });
  g.userData.head = head;
  g.userData.graze = (t, ph = 0) => { head.rotation.z = -0.5 - 0.35 * Math.max(0, Math.sin(t * 1.7 + ph)); };
  g.scale.setScalar(s); parent.add(g); return g;
}

// Concrete mixer truck (faces +X). userData.spin(t)
export function mixer(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [7.5, 0.5, 2.3], 0x3a3f47, [0, 0.7, 0]);
  kit.box(g, [2.0, 2.0, 2.4], 0xf2b632, [3.1, 1.2, 0]);
  kit.box(g, [0.1, 0.8, 2.0], 0x2d3a46, [4.12, 2.2, 0]);
  for (const x of [-2.6, -1.2, 2.9]) for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 12), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, 1.1 * s); w.castShadow = true; g.add(w);
  }
  const drum = new THREE.Group(); drum.position.set(-0.8, 2.3, 0); drum.rotation.z = 0.25; g.add(drum);
  const dm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 4.4, 10), kit.mat(0xe8e4dc)); dm.rotation.z = Math.PI / 2; dm.castShadow = true; drum.add(dm);
  for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.12, 0.3), kit.mat(0xe8402f)); st.position.set(0, Math.cos(k * Math.PI / 2) * 1.13, Math.sin(k * Math.PI / 2) * 1.13); st.rotation.x = k * Math.PI / 2; drum.add(st); }
  const chute = kit.box(g, [2.4, 0.15, 0.5], 0x7d848b, [-3.9, 1.3, 0]); chute.rotation.z = 0.45;
  g.userData.spin = t => { drum.rotation.x = t * 3; };
  parent.add(g); return g;
}
