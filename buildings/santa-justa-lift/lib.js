// Santa Justa Lift helpers: merged geometry builders, instanced windows, trams, follow shots, caption-band guard.
// 1 unit = 1 m. Baixa (low town) at y = 0, Carmo hilltop at y = HY.
import * as THREE from 'three';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

const _up = new THREE.Vector3(0, 1, 0);

// ---------- geometry accumulators (merge many parts into one mesh) ----------
export class Geo {
  constructor() { this.list = []; }
  box([w, h, d], [x, y, z], rotY = 0) {
    const g = new THREE.BoxGeometry(w, h, d); if (rotY) g.rotateY(rotY); g.translate(x, y, z); this.list.push(g.toNonIndexed()); return this;
  }
  rod(a, b, r = 0.12, seg = 6) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(r, r, len, seg); g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(_up, B.clone().sub(A).normalize());
    g.applyQuaternion(q); g.translate(A.x, A.y, A.z); this.list.push(g.toNonIndexed()); return this;
  }
  cone(r, h, [x, y, z], seg = 6) { const g = new THREE.ConeGeometry(r, h, seg); g.translate(x, y + h / 2, z); this.list.push(g.toNonIndexed()); return this; }
  torus(R, r, [x, y, z], rotY = 0) { const g = new THREE.TorusGeometry(R, r, 5, 14); g.rotateY(rotY); g.translate(x, y, z); this.list.push(g.toNonIndexed()); return this; }
  mesh(parent, material, shadow = true) {
    if (!this.list.length) return null;
    const m = new THREE.Mesh(mergeGeometries(this.list), material); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
}

// ---------- instanced windows ----------
export class Windows {
  constructor() { this.m = []; }
  // windows on the faces of an axis-aligned box. faces: subset of 'xX zZ' (x = -x face, X = +x face ...)
  onBox(x0, x1, z0, z1, y0, y1, faces = 'xXzZ', ok = () => true, sx = 3.1, sy = 3.4) {
    const add = (x, y, z, ry) => { if (ok(x, y, z)) this.m.push([x, y, z, ry]); };
    for (let y = y0 + 2.3; y < y1 - 1.2; y += sy) {
      if (faces.includes('z')) for (let x = x0 + 1.6; x < x1 - 1.2; x += sx) add(x, y, z0 - 0.05, 0);
      if (faces.includes('Z')) for (let x = x0 + 1.6; x < x1 - 1.2; x += sx) add(x, y, z1 + 0.05, 0);
      if (faces.includes('x')) for (let z = z0 + 1.6; z < z1 - 1.2; z += sx) add(x0 - 0.05, y, z, Math.PI / 2);
      if (faces.includes('X')) for (let z = z0 + 1.6; z < z1 - 1.2; z += sx) add(x1 + 0.05, y, z, Math.PI / 2);
    }
  }
  build(parent, color = 0x3b4856) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, 1.7, 0.3), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }), this.m.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
    this.m.forEach(([x, y, z, ry], i) => { Q.setFromAxisAngle(_up, ry); P.set(x, y, z); M.compose(P, Q, S); im.setMatrixAt(i, M); });
    im.receiveShadow = true; parent.add(im); return im;
  }
}

// ---------- Lisbon tram (runs along Z) ----------
export function tram(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [2.3, 2.5, 8.6], 0xf2c230, [0, 0.45, 0]);
  kit.box(g, [2.35, 0.9, 8.65], 0xf5f1e6, [0, 1.85, 0]);
  kit.box(g, [2.4, 0.75, 7.6], 0x2d3a46, [0, 1.95, 0]);
  kit.box(g, [2.1, 0.25, 8.2], 0xe8e2d2, [0, 2.95, 0]);
  const pole = kit.rod(g, [0, 3.2, -2], [0, 5.2, 1.8], 0.05, 0x333333);
  for (const dz of [-2.8, 2.8]) for (const dx of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 10), kit.mat(0x222222)); w.rotation.z = Math.PI / 2; w.position.set(dx, 0.4, dz); g.add(w);
  }
  parent.add(g); return g;
}

// Follow shots: fn(t, u) -> {pos, look}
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

// Keep overlay sprites (labels, bubbles) out of the caption band (42-58 % of frame height, plus a margin).
export function withBandGuard(dir, scene, lo = 0.39, hi = 0.61) {
  const base = dir.apply.bind(dir), cam = dir.cam, moved = new Map();
  const v = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3();
  dir.apply = t => {
    for (const [o, st] of moved) if (o.position.equals(st.shifted)) o.position.copy(st.orig);
    moved.clear();
    const i = base(t);
    cam.updateMatrixWorld(); up.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(f);
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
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
