// Puente de la Mujer helpers. withFollow / bandGuard / hud / setRod / camAudit adapted from slauerhoff-bridge lib.js;
// instancing helpers, dock warehouses, towers, port cranes, ships and music notes are new.
import * as THREE from 'three';

// ---- world constants (metres). Dock basin runs along X (z = -HW..HW), the bridge crosses along Z.
export const QY = 3.0;        // quay top above the water
export const DY = 3.4;        // bridge deck top
export const HW = 55;         // dock half width
export const PZ = -32;        // pivot z (cone in the water near the south quay)
export const TL = 18;         // tail length behind the pivot
export const AL = 84.5;       // long arm length (TL + AL = 102.5 m moving section)
export const DW = 6.2;        // deck width
export const MAST_TOP = [0, DY + 34, 42];   // mast top in swing-local coords (leans ~39 deg toward the long arm)

// ---------- follow shots: shot.fn(t,u) -> {pos, look} ----------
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
      if (!s.noPunch) for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// Keep a world-anchored sprite out of the caption band (NDC y in [lo, hi] of the half-height)
export function bandGuard(cam, s, lo = -0.22, hi = 0.22) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.02 * half, dyDn = bLo - top - 0.02 * half;
  const fitsUp = top + dyUp < 0.9 * half, fitsDn = bot + dyDn > -0.9 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}
// Place a sprite at a fixed screen spot: ndc (x, y) of its anchor (sprite.center), height = frac of frame height
export function hud(cam, s, nx, ny, frac, dist = 30) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
  const b = s.userData.baseScale; const k = frac * 2 * half / b.y;
  s.scale.set(b.x * k, b.y * k, 1);
}
export function toNDC(cam, p) { return p.clone().project(cam); }

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6))); m.scale.set(1, Math.max(len, 1e-3), 1);
}

// ---------- instancing: one draw call for many boxes / cylinders ----------
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
// items: [w, h, d, x, yBottom, z, rotY]
export function instBoxes(kit, parent, items, color, { shadow = true, center = false, material } = {}) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const im = new THREE.InstancedMesh(geo, material || kit.mat(color), Math.max(1, items.length));
  items.forEach(([w, h, d, x, y, z, ry = 0], i) => {
    _q.setFromEuler(_e.set(0, ry, 0)); _s.set(w, h, d); _p.set(x, center ? y : y + h / 2, z);
    im.setMatrixAt(i, _m4.compose(_p, _q, _s));
  });
  im.count = items.length; im.castShadow = shadow; im.receiveShadow = true; parent.add(im); return im;
}
// items: [r, h, x, yBottom, z]
export function instCyl(kit, parent, items, color, { shadow = true, seg = 8, rTop = 1, material } = {}) {
  const geo = new THREE.CylinderGeometry(rTop, 1, 1, seg);
  const im = new THREE.InstancedMesh(geo, material || kit.mat(color), Math.max(1, items.length));
  items.forEach(([r, h, x, y, z], i) => { _s.set(r, h, r); _p.set(x, y + h / 2, z); _q.identity(); im.setMatrixAt(i, _m4.compose(_p, _q, _s)); });
  im.count = items.length; im.castShadow = shadow; im.receiveShadow = true; parent.add(im); return im;
}
export function instIco(kit, parent, items, color) {   // [r, x, y, z]
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(color), Math.max(1, items.length));
  items.forEach(([r, x, y, z], i) => { _s.set(r, r * 1.05, r); _p.set(x, y, z); _q.identity(); im.setMatrixAt(i, _m4.compose(_p, _q, _s)); });
  im.count = items.length; im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}

// ---------- red-brick dock warehouse: long side faces the dock (face = +1 => windows on +z side) ----------
export function warehouse(kit, parent, [x, z], [w, h, d], face, seed, win) {
  const bricks = [0xa4553f, 0x9a4b38, 0xb0624a, 0x8e4a3a];
  const g = new THREE.Group(); g.position.set(x, QY, z); parent.add(g);
  kit.box(g, [w, h, d], bricks[seed % bricks.length], [0, 0, 0]);
  kit.box(g, [w + 0.6, 0.9, d + 0.6], 0xd9cbb3, [0, h, 0]);               // cornice
  kit.box(g, [w - 2, 2.2, d - 4], 0x6b5a50, [0, h + 0.9, 0]);              // roof house
  const fz = z + face * (d / 2 + 0.05), cols = Math.floor(w / 3.2), rows = Math.floor((h - 2) / 3.6);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x - w / 2 + (c + 0.5) * w / cols, wy = QY + 1.6 + r * 3.6;
    win.frame.push([1.6, 2.4, 0.12, wx, wy - 0.1, fz, 0]);
    win.glass.push([1.2, 2.0, 0.16, wx, wy + 0.1, fz, 0]);
  }
  // ground-floor awnings / cafe tables on the dock side
  if (seed % 2 === 0) kit.box(g, [w * 0.8, 0.2, 2.4], [0xd8563f, 0x2f6f5e, 0xe2b13c][seed % 3], [0, 3.4, face * (d / 2 + 1.2)]);
  return g;
}

// ---------- glass tower with floor bands ----------
export function tower(kit, parent, [x, z], [w, d, h], seed, bands) {
  const glass = [0x7fa7c4, 0x8fb8d6, 0x6d93b3, 0x9cc0d8][seed % 4];
  kit.box(parent, [w, h, d], glass, [x, QY, z], { roughness: 0.3, metalness: 0.2 });
  for (let y = QY + 4; y < QY + h - 1; y += 4) bands.push([w + 0.3, 0.5, d + 0.3, x, y, z, 0]);
  kit.box(parent, [w * 0.6, 3, d * 0.6], 0xd9d4cb, [x, QY + h, z]);
}

// ---------- old dockside portal crane (straddles the promenade). Boom points along +z (toward the water) ----------
export function portCrane(kit, parent, [x, z], color = 0xc0392b, boomAng = 0.55) {
  const g = new THREE.Group(); g.position.set(x, QY, z); parent.add(g);
  for (const sx of [-2.6, 2.6]) for (const sz of [-3.5, 3.5]) kit.rod(g, [sx, 0, sz], [sx * 0.6, 9, sz * 0.5], 0.35, color, { shadow: true });
  for (const sx of [-2.6, 2.6]) kit.box(g, [0.6, 0.6, 7.6], 0x3a3f47, [sx, 0, 0]);
  kit.box(g, [4.2, 1.0, 5], color, [0, 8.6, 0]);
  const top = new THREE.Group(); top.position.y = 9.6; g.add(top);
  kit.box(top, [3.6, 3.6, 4.5], color, [0, 0, -0.4]);
  kit.box(top, [3.7, 1.2, 1.4], 0x2d3a46, [0, 1.8, 1.6]);
  kit.box(top, [2.6, 2.0, 1.8], 0x5d656c, [0, 0.3, -3.2]);
  const tip = [0, 3 + Math.sin(boomAng) * 26, Math.cos(boomAng) * 26];
  kit.rod(top, [-0.8, 2, 1.5], tip, 0.3, color, { shadow: true });
  kit.rod(top, [0.8, 2, 1.5], tip, 0.3, color, { shadow: true });
  kit.rod(top, [0, 5.5, -1], tip, 0.06, 0x333333);
  kit.rod(top, [0, 3.6, -0.4], [0, 5.5, -1], 0.25, color);
  kit.rod(top, tip, [tip[0], 2, tip[2]], 0.05, 0x333333);
  kit.box(top, [0.8, 0.8, 0.8], 0x333333, [tip[0], 1.6, tip[2]]);
  return g;
}

// ---------- vessels: bow along +x, origin at the waterline centre. No names or markings. ----------
export function tallShip(kit, parent, hull = 0x2d3a46) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [34, 3.4, 7.5], hull, [0, -1.4, 0]);
  const bow = kit.box(g, [5.2, 3.4, 5.2], hull, [17, -1.4, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [34.2, 0.5, 7.7], 0xf4f1ea, [0, 1.5, 0]);
  kit.box(g, [33.6, 0.2, 7.2], 0xb08a5a, [0, 1.7, 0]);
  kit.box(g, [7, 2.2, 6.6], 0x8a6a4a, [-12.5, 1.9, 0]);
  kit.rod(g, [18, 2, 0], [27, 6, 0], 0.22, 0x8a6a4a);                     // bowsprit
  const sailM = kit.mat(0xf6f1e4); sailM.side = THREE.DoubleSide;
  for (const [mx, mh] of [[9, 30], [-1, 32], [-10, 26]]) {
    kit.rod(g, [mx, 1.8, 0], [mx, mh, 0], 0.32, 0x6b4f35, { shadow: true });
    for (let k = 0; k < 4; k++) {
      const y = 6 + k * (mh - 8) / 4, sw = 13 - k * 2.2, sh = (mh - 8) / 4 - 0.8;
      kit.rod(g, [mx, y + sh + 0.3, -sw / 2], [mx, y + sh + 0.3, sw / 2], 0.12, 0x6b4f35);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), sailM); s.rotation.y = Math.PI / 2; s.position.set(mx + 0.3, y + sh / 2 + 0.2, 0); s.castShadow = true; g.add(s);
    }
    kit.rod(g, [mx, mh, 0], [mx + 9, 2, 0], 0.05, 0x333333);
    kit.rod(g, [mx, mh, 0], [mx - 7, 2, 2.8], 0.05, 0x333333);
    kit.rod(g, [mx, mh, 0], [mx - 7, 2, -2.8], 0.05, 0x333333);
  }
  for (let k = 0; k < 6; k++) kit.person(g, [-14 + k * 5, 1.8, (k % 2 ? 1.8 : -1.8)], 1);
  const wake = kit.box(g, [30, 0.05, 6], 0xe8f4fa, [-30, -0.02, 0]); wake.castShadow = false;
  return g;
}
export function motorboat(kit, parent, hull = 0xf4f1ea, trim = 0x2f63b8) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 1.2, 3.2], hull, [0, -0.5, 0]);
  const bow = kit.box(g, [2.3, 1.2, 2.3], hull, [4.5, -0.5, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [9.1, 0.25, 3.3], trim, [0, 0.55, 0]);
  kit.box(g, [3.6, 1.3, 2.6], 0xe9e2d4, [-0.8, 0.7, 0]);
  kit.box(g, [3.65, 0.6, 2.65], 0x2d3a46, [-0.8, 1.3, 0]);
  kit.person(g, [-3.4, 0.7, 0.6], 0.9); kit.person(g, [2.4, 0.7, -0.5], 0.9);
  const wake = kit.box(g, [12, 0.05, 3], 0xe8f4fa, [-11, -0.02, 0]); wake.castShadow = false;
  return g;
}

// ---------- music note (for Gus's cable concert) ----------
export function note(kit, parent, color = 0x1d2733) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { emissive: 0x000000 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), m); head.scale.set(1.25, 0.9, 0.7); g.add(head);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.3, 0.09), m); stem.position.set(0.34, 0.62, 0); g.add(stem);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.09), m); flag.position.set(0.55, 1.2, 0); flag.rotation.z = -0.5; g.add(flag);
  return g;
}

// ---------- camera audit: logs moments where the camera sits inside / very close to geometry ----------
export function camAudit(THREE, scene, camera, director, update, dur, dynRoots, step = 0.1) {
  const statics = [], dyn = [];
  const isDyn = o => { for (let p = o; p; p = p.parent) if (dynRoots.includes(p)) return true; return false; };
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (!o.isMesh || o.isSprite || o.isInstancedMesh) return; (isDyn(o) ? dyn : statics).push(o); });
  const sb = statics.map(o => ({ o, b: new THREE.Box3().setFromObject(o) }));
  const allMeshes = [...statics, ...dyn];
  const hits = [], ray = new THREE.Raycaster(), f = new THREE.Vector3();
  const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  for (let t = 0; t < dur; t += step) {
    update(t); director.apply(t); scene.updateMatrixWorld(true); camera.updateMatrixWorld();
    const c = camera.position;
    const inside = [];
    for (const { o, b } of sb) if (visible(o) && b.distanceToPoint(c) < 0.35 && !(o.geometry && o.geometry.type === 'PlaneGeometry' && b.max.x - b.min.x > 500)) inside.push(o.name || o.geometry.type);
    for (const o of dyn) { if (!visible(o)) continue; const b = new THREE.Box3().setFromObject(o); if (b.distanceToPoint(c) < 0.35) inside.push('dyn:' + (o.name || o.geometry.type)); }
    camera.getWorldDirection(f); ray.set(c, f); ray.far = 1.2; ray.near = 0;
    const near = ray.intersectObjects(allMeshes, false).filter(h => h.object.isMesh && visible(h.object));
    if (inside.length || near.length) hits.push(`${t.toFixed(1)}@${c.x.toFixed(0)},${c.y.toFixed(0)},${c.z.toFixed(0)}:${inside.slice(0, 3).join('/')}${near.length ? ' near:' + (near[0].object.name || near[0].object.geometry.type) : ''}`);
  }
  return hits;
}
