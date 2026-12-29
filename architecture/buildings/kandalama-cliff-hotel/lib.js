// Kandalama Cliff Hotel helpers: follow shots, camera-locked HUD, aimAt, terrain, animals, textures
// (adapted from earlier project helpers; copied, not imported).
import * as THREE from 'three';

// ---- world constants (metres) ----
// The cliff line curves gently along x; d = z - zc(x) is the distance out from it (water side +).
export const HALF = 500;        // hotel runs x in [-HALF, HALF] (about 1 km)
export const SITE = 10;         // site ground level
export const FH = 3.3, NF = 6;  // floor height, storeys
export const BH = FH * NF;      // building height (19.8)
export const LIFT = 6;          // column height once lifted
export const GX = 60;           // the gully where the stream and animals come down
export const RK = [250, 0, 1060];   // the ancient rock
export const TP1 = [395, 0.6, 1225]; // naive tower at the foot of the rock
export const zc = x => 18 * Math.sin(x / 170);
export const zcd = x => 18 / 170 * Math.cos(x / 170);
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const gullyK = x => Math.exp(-(((x - GX) / 26) ** 2));
export function groundH(x, z) {
  const d = z - zc(x);
  const n = 0.6 * Math.sin(x * 0.05) * Math.cos(z * 0.07) + 0.4 * Math.sin(x * 0.11 + z * 0.09);
  if (d < -10) {
    const top = 52 + 3 * Math.sin(x * 0.013) + 2 * Math.cos(x * 0.031) + n * 2;
    const cliff = SITE + (top - SITE) * sm(-10, -19, d);
    const ramp = Math.min(top, SITE + (-d - 10) * 0.42);
    return cliff + (ramp - cliff) * gullyK(x);
  }
  if (d < 12) return SITE;
  if (d < 70) return SITE + (-2.5 - SITE) * sm(12, 70, d) + n * 0.5 * (1 - sm(12, 70, d));
  if (d < 740) return -3;
  if (d < 790) return -3 + 3.6 * sm(740, 790, d);
  return 1.3 + n * 0.8;
}
// frame along the cliff: position at (x, y, zc(x) + v*n) with tangent angle
export function along(x, v = 0, y = 0) {
  const s = zcd(x), L = Math.hypot(1, s), tx = 1 / L, tz = s / L, nx = -s / L, nz = 1 / L;
  return { p: new THREE.Vector3(x + nx * v, y, zc(x) + nz * v), ry: -Math.atan2(tz, tx), t: new THREE.Vector3(tx, 0, tz), n: new THREE.Vector3(nx, 0, nz) };
}

const shadow = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Follow shots (camera from a function) and a post-camera hook (HUD overlays).
export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam, i);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// place a sprite at a fixed spot in front of the camera: ox/oy as fractions of the half-frame WIDTH (+oy = up)
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// look target so that `target` lands at square-NDC (ox, oy) when seen from `pos` (fov 50)
const tmpCam = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
export function aimAt(pos, target, ox, oy) {
  const T = new THREE.Vector3(...target), L = T.clone();
  for (let it = 0; it < 6; it++) {
    tmpCam.position.set(...pos); tmpCam.lookAt(L); tmpCam.updateMatrixWorld(); tmpCam.updateProjectionMatrix();
    const p = T.clone().project(tmpCam), half = tmpCam.position.distanceTo(L) * Math.tan(THREE.MathUtils.degToRad(25));
    const rgt = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 1);
    L.addScaledVector(rgt, (p.x - ox) * half).addScaledVector(up, (p.y - oy) * half);
  }
  return [L.x, L.y, L.z];
}


// instanced meshes of any geometry: list of {p, s, rx?, ry?, rz?, c?}
export function instGeo(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---- textures ----
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export function waterTexture(seed = 3) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4f9cb4'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 700; k++) { g.fillStyle = r() < 0.5 ? 'rgba(35,100,130,0.28)' : 'rgba(150,210,225,0.32)'; const x = r() * w, y = r() * h; g.beginPath(); g.ellipse(x, y, 6 + r() * 14, 3 + r() * 5, 0, 0, 6.283); g.fill(); }
    for (let k = 0; k < 120; k++) { g.fillStyle = 'rgba(245,252,255,0.6)'; g.fillRect(r() * w, r() * h, 5 + r() * 10, 2); }
  });
}
// glass tower facade: blue window grid on white
export function towerTexture() {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 20) { g.fillStyle = '#6f9fc4'; g.fillRect(x, y, 14, 10); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x, y, 5, 10); }
  });
}

// ---- animals ----
function legs(kit, g, color, xs, zs, h, w = 0.22) {
  const out = [];
  for (const x of xs) for (const z of zs) { const piv = new THREE.Group(); piv.position.set(x, h, z); g.add(piv); kit.box(piv, [w, h, w], color, [0, -h, 0]); out.push(piv); }
  return out;
}
// deer facing +x; userData.walk(t)
export function deer(kit, parent) {
  const g = new THREE.Group(), c = 0x9a6a3f; parent.add(g);
  kit.box(g, [1.6, 0.7, 0.55], c, [0, 1.1, 0]);
  kit.box(g, [0.35, 0.8, 0.3], c, [0.75, 1.55, 0]).rotation.z = -0.4;
  kit.box(g, [0.55, 0.3, 0.3], c, [1.05, 1.95, 0]);
  for (const s of [1, -1]) { kit.box(g, [0.08, 0.7, 0.08], 0xeadcc0, [0.9, 2.1, s * 0.2]).rotation.x = s * 0.4; }
  const L = legs(kit, g, c, [0.6, -0.6], [0.18, -0.18], 1.0, 0.13);
  g.userData.walk = (t, on = true) => L.forEach((l, i) => (l.rotation.z = on ? Math.sin(t * 7 + (i % 3 ? 0 : Math.PI)) * 0.45 : 0));
  return g;
}
// elephant facing +x; userData.walk(t)
export function elephant(kit, parent, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s); parent.add(g);
  const m = kit.mat(0x8a8580);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), m); body.scale.set(1.9, 1.3, 1.2); body.position.y = 2.6; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), m); head.position.set(1.9, 3.0, 0); head.castShadow = true; g.add(head);
  for (const sd of [1, -1]) { const e = kit.box(g, [0.15, 1.2, 1.0], 0x7d7873, [1.6, 2.5, 0.85 * sd]); e.rotation.y = 0.3 * sd; }
  const trunk = new THREE.Group(); trunk.position.set(2.6, 2.8, 0); g.add(trunk);
  kit.rod(trunk, [0, 0, 0], [0.4, -2.2, 0], 0.22, 0, { material: m, shadow: true });
  const L = [];
  for (const [dx, dz] of [[1.1, 0.6], [1.1, -0.6], [-1.1, 0.6], [-1.1, -0.6]]) {
    const p = new THREE.Group(); p.position.set(dx, 2.0, dz); g.add(p);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.3, 2.0, 8), m); l.position.y = -1.0; l.castShadow = true; p.add(l); L.push(p);
  }
  g.userData.walk = (t, on = true) => { L.forEach((l, i) => (l.rotation.z = on ? Math.sin(t * 4 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.3 : 0)); trunk.rotation.z = Math.sin(t * 2.2) * 0.2; };
  return g;
}
// small white bird with flapping wings (faces +x)
export function bird(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g); g.scale.setScalar(s);
  const w = kit.mat(0xf6f4ee);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), w); b.scale.set(1.8, 0.8, 0.8); g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), w); h.position.set(0.45, 0.12, 0); g.add(h);
  const wings = [];
  for (const sd of [1, -1]) { const p = new THREE.Group(); g.add(p); const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.9), w); m.position.z = 0.45 * sd; p.add(m); p.userData.sd = sd; wings.push(p); }
  g.userData.flap = t => wings.forEach(p => (p.rotation.x = Math.sin(t * 14) * 0.8 * p.userData.sd));
  return g;
}
// set a unit-height cylinder (made by lineRod) to run from A to B
export function lineRod(material, radius = 0.01) {
  const geo = new THREE.CylinderGeometry(radius, radius, 1, 5); geo.translate(0, 0.5, 0);
  return new THREE.Mesh(geo, material);
}
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setLine(m, A, B) {
  _d.copy(B).sub(A); const L = Math.max(1e-4, _d.length());
  m.position.copy(A); m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / L)); m.scale.set(1, L, 1);
}
