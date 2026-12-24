// Harbin Opera House helpers: follow-camera shots (pattern from copenhill/lib.js), the dune height field,
// instancing helpers, crane bird and pine tree.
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
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- massing: two snow-drift mounds (grand theatre west, small theatre east) on a low plinth ----------
export const M1 = { x: -28, z: -6, rx: 62, rz: 48, H: 47 };   // grand theatre mound
export const M2 = { x: 46, z: 8, rx: 42, rz: 34, H: 28 };     // small theatre mound
export const M0 = { x: 8, z: 0, rx: 106, rz: 72, H: 4.5 };    // plinth / skirt
export const CAP = 44;
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };
const bump = (m, x, z, p) => { const r2 = ((x - m.x) / m.rx) ** 2 + ((z - m.z) / m.rz) ** 2; return r2 >= 1 ? 0 : m.H * Math.pow(1 - r2, p); };
export function duneH(x, z) {
  let a = bump(M1, x, z, 0.85);
  const b = bump(M2, x, z, 0.85), c = bump(M0, x, z, 0.5);
  const ang = Math.atan2(z - M1.z, x - M1.x), r = Math.hypot((x - M1.x) / M1.rx, (z - M1.z) / M1.rz);
  a *= 1 + 0.05 * Math.sin(ang * 3 + r * 10) * Math.min(1, r * 3);
  let h = smax(smax(a, b, 10), c, 4);
  if (h > CAP) h = CAP + (h - CAP) * 0.08;
  return h - 0.5;
}
export const BOX = { x: 8, z: 0, hx: 78, hz: 48, H: 30 };
export const boxH = (x, z) => (Math.abs(x - BOX.x) <= BOX.hx + 1e-6 && Math.abs(z - BOX.z) <= BOX.hz + 1e-6 ? BOX.H : -0.5);
// glass lobby: an elliptical patch in the valley between the mounds, facing the river (+z)
export const LOB = { x: 17, z: 31, rx: 15, rz: 21 };
export const inLobby = (x, z) => ((x - LOB.x) / LOB.rx) ** 2 + ((z - LOB.z) / LOB.rz) ** 2 < 1;
// faces between the small theatre's window and the outside (hidden for the interior shots)
export const inWinCut = (x, z) => x > 31 && x < 61 && z > -36 && z < -5;
export function duneN(x, z) {
  const e = 0.5, dx = duneH(x + e, z) - duneH(x - e, z), dz = duneH(x, z + e) - duneH(x, z - e);
  return new THREE.Vector3(-dx, 2 * e, -dz).normalize();
}

// height-field mesh over a grid, three face groups: 0 shell, 1 lobby, 2 window cut
export function shellGeometry(x0, x1, z0, z1, step) {
  const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1;
  const pos = new Float32Array(nx * nz * 3), box = new Float32Array(nx * nz), dun = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = x0 + i * step, z = z0 + j * step;
    pos[k * 3] = x; pos[k * 3 + 2] = z; box[k] = boxH(x, z); dun[k] = duneH(x, z); pos[k * 3 + 1] = box[k];
  }
  const groups = [[], [], []];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    const cx = x0 + (i + 0.5) * step, cz = z0 + (j + 0.5) * step;
    const g = inLobby(cx, cz) ? 1 : inWinCut(cx, cz) ? 2 : 0;
    groups[g].push(a, c, b, b, c, d);
  }
  const idx = [].concat(...groups);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  let o = 0; groups.forEach((g, n) => { geo.addGroup(o, g.length, n); o += g.length; });
  geo.computeVertexNormals();
  const P = geo.attributes.position;
  let last = -1;
  geo.userData.morph = k => {
    if (Math.abs(k - last) < 1e-4) return; last = k;
    for (let n = 0; n < box.length; n++) P.array[n * 3 + 1] = box[n] + (dun[n] - box[n]) * k;
    P.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
  };
  return geo;
}

// one InstancedMesh from a list of {p, q?, s?}
const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
export function instanced(parent, geo, mat, items) {
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  im.castShadow = true; im.receiveShadow = true;
  items.forEach((it, n) => { _m.compose(it.p, it.q || _q.identity(), it.s || _s.set(1, 1, 1)); im.setMatrixAt(n, _m); });
  im.userData.items = items; parent.add(im); return im;
}
// set per-instance scale multiplier k (vec3 or number)
const _v = new THREE.Vector3(), _ident = new THREE.Quaternion();
export function setInst(im, n, p, q, sx, sy, sz) {
  _v.set(Math.max(1e-3, sx), Math.max(1e-3, sy ?? sx), Math.max(1e-3, sz ?? sx));
  _m.compose(p, q || _ident, _v); im.setMatrixAt(n, _m);
}

// Red-crowned crane (white body, black neck/wing tips), faces +x. Returns group with .flap(t)
export function craneBird(kit, parent, s = 1) {
  const g = new THREE.Group();
  const white = kit.mat(0xf7f7f5), black = kit.mat(0x1c1c1c), red = kit.mat(0xd8262e);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), white); body.scale.set(1.6, 0.7, 0.7); g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.4, 6), black); neck.rotation.z = -1.35; neck.position.set(1.4, 0.15, 0); g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), red); head.position.set(2.1, 0.25, 0); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 6), kit.mat(0x9a9a7a)); beak.rotation.z = -Math.PI / 2; beak.position.set(2.45, 0.22, 0); g.add(beak);
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), black); legs.rotation.z = Math.PI / 2 - 0.2; legs.position.set(-1.6, -0.1, 0); g.add(legs);
  const wings = [];
  for (const sd of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0, 0.2, 0.3 * sd);
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 2.2), white); w.position.z = 1.1 * sd; piv.add(w);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.07, 0.9), black); tip.position.set(-0.3, 0, 1.8 * sd); piv.add(tip);
    piv.userData.side = sd; wings.push(piv); g.add(piv);
  }
  g.scale.setScalar(s); parent.add(g);
  g.userData.flap = (t, ph = 0) => wings.forEach(w => (w.rotation.x = Math.sin(t * 5 + ph) * 0.7 * w.userData.side));
  return g;
}

// Dark pine (stacked cones)
export function pine(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2, 6), kit.mat(0x6b4f3a)); tr.position.y = 1; g.add(tr);
  for (let k = 0; k < 3; k++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 - k * 0.55, 2.8, 7), kit.mat(k === 2 ? 0xeef2f5 : 0x2f5a48));
    c.position.y = 2.6 + k * 1.6; c.castShadow = true; g.add(c);
  }
  g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); return g;
}
