// Kinderdijk helpers. withFollow / placeHud / house adapted from the afsluitdijk lib;
// the drainage mill (sails + scoop wheel + tail pole), cow, prism dikes, arrows and pumping stations are new.
import * as THREE from 'three';

export const sstep = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

// ---------- follow shots: shot.fn(t, u) -> {pos, look} ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- HUD overlay at a fixed screen spot (NDC sx, sy), height = frac of frame height ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 6) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// ---------- prism (trapezoid cross-section) along x or z: dikes and canal banks ----------
export function prism(kit, parent, color, { axis = 'x', from, to, at, base, top, h, y = 0 }) {
  const s = new THREE.Shape([new THREE.Vector2(-base / 2, 0), new THREE.Vector2(base / 2, 0), new THREE.Vector2(top / 2, h), new THREE.Vector2(-top / 2, h)]);
  const len = to - from, geo = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  const m = new THREE.Mesh(geo, kit.mat(color)); m.castShadow = m.receiveShadow = true;
  if (axis === 'z') { m.position.set(at, y, from); }
  else { m.rotation.y = Math.PI / 2; m.position.set(from, y, at); }
  parent.add(m); return m;
}

// ---------- simple Dutch farmhouse (pitched roof along x) ----------
export function house(kit, parent, [x, y, z], w = 7, d = 6, h = 4, rot = 0, wallC = 0xb8553f, roofC = 0x3f4a52) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [w, h, d], wallC, [0, 0, 0]);
  const shape = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.3, 0), new THREE.Vector2(d / 2 + 0.3, 0), new THREE.Vector2(0, h * 0.8)]);
  const rg = new THREE.ExtrudeGeometry(shape, { depth: w + 0.4, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.4) / 2); rg.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(rg, kit.mat(roofC)); roof.position.y = h; roof.castShadow = true; g.add(roof);
  kit.box(g, [w * 0.2, h * 0.3, 0.1], 0xf4f1ea, [-w * 0.22, h * 0.4, d / 2 + 0.02]);
  kit.box(g, [w * 0.2, h * 0.3, 0.1], 0xf4f1ea, [w * 0.22, h * 0.4, d / 2 + 0.02]);
  return g;
}

// ---------- Holstein cow, nose along +x ----------
export function cow(kit, parent, [x, y, z], rot = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [2.2, 1.05, 0.95], 0xf4f1ea, [0, 0.75, 0]);
  kit.box(g, [0.8, 0.6, 0.97], 0x222222, [-0.4, 1.05, 0]);
  kit.box(g, [0.5, 0.5, 0.97], 0x222222, [0.55, 0.85, 0]);
  const head = new THREE.Group(); head.position.set(1.15, 1.3, 0); g.add(head);
  kit.box(head, [0.7, 0.5, 0.5], 0x222222, [0.3, -0.25, 0]);
  kit.box(head, [0.25, 0.25, 0.45], 0xe8b0a0, [0.68, -0.3, 0]);
  for (const [dx, dz] of [[0.8, 0.3], [0.8, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) kit.box(g, [0.18, 0.75, 0.18], 0x333333, [dx, 0, dz]);
  g.userData.head = head; return g;
}

// ---------- arrow (rod + cone) from a to b, grows with k ----------
const UP = new THREE.Vector3(0, 1, 0);
export function arrow(kit, parent, color, r = 0.5) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { emissive: color, emissiveIntensity: 0.35 });
  const shaftG = new THREE.CylinderGeometry(r, r, 1, 8); shaftG.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftG, m), head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, r * 5, 10), m);
  g.add(shaft, head);
  g.userData.set = (a, b, k) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length() * Math.max(0.001, k);
    const n = d.normalize(); g.position.copy(A); g.quaternion.setFromUnitVectors(UP, n);
    shaft.scale.y = Math.max(0.001, L - r * 4); head.position.y = Math.max(0.001, L - r * 2.5); g.visible = k > 0.01;
  };
  return g;
}

// ---------- merge helper: list of [BoxGeometry-like, matrix] -> one non-indexed geometry ----------
export function mergeGeos(parts) {
  const pos = [], nor = [];
  for (const [geo, m] of parts) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
let SH = null;
function shared() {
  if (SH) return SH;
  const lat = [[new THREE.BoxGeometry(0.18, 10.8, 0.25), M4(2.45, 7.6, 0.1)], [new THREE.BoxGeometry(0.14, 10.8, 0.2), M4(1.2, 7.6, 0.1)]];
  for (let r = 2.4; r <= 13.0; r += 0.95) lat.push([new THREE.BoxGeometry(2.6, 0.12, 0.16), M4(1.3, r, 0.12)]);
  const wheel = [[new THREE.CylinderGeometry(0.5, 0.5, 1.6, 10), M4(0, 0, 0, 0, 0, Math.PI / 2)]];
  for (const sx of [-0.65, 0.65]) wheel.push([new THREE.TorusGeometry(2.3, 0.12, 6, 20), M4(sx, 0, 0, 0, Math.PI / 2, 0)]);
  const pads = [];
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    wheel.push([new THREE.BoxGeometry(0.12, 2.4, 0.12), M4(0, 1.2 * c, 1.2 * s, a, 0, 0)]);
    pads.push([new THREE.BoxGeometry(1.3, 1.3, 0.1), M4(0, 2.9 * c, 2.9 * s, a, 0, 0)]);
  }
  SH = { lattice: mergeGeos(lat), wheel: mergeGeos(wheel), pads: mergeGeos(pads), cloth: new THREE.PlaneGeometry(2.3, 7.4), stock: new THREE.BoxGeometry(0.5, 13.2, 0.5) };
  return SH;
}

// ---------- Kinderdijk drainage mill (sails on +z face, scoop wheel on +x side, tail pole at -z) ----------
const sailCloth = new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.9, side: THREE.DoubleSide });
export function mill(kit, parent, [x, y, z], { type = 'brick', rot = 0, tailZ = -7.5 } = {}) {
  const S = shared();
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  const H = 15;
  const add = (geo, color, px, py, pz, opts) => { const m = new THREE.Mesh(geo, kit.mat(color, opts)); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  if (type === 'brick') {
    add(new THREE.CylinderGeometry(2.8, 4.3, H, 16), 0x8a4a36, 0, H / 2, 0);
    add(new THREE.CylinderGeometry(4.35, 4.45, 0.6, 16), 0x6e3a2b, 0, 0.3, 0);
    add(new THREE.CylinderGeometry(3.25, 3.3, 0.35, 16), 0xe9e2d4, 0, 9.5, 0);
  } else {
    add(new THREE.CylinderGeometry(4.6, 4.8, 2.6, 8), 0x7a4434, 0, 1.3, 0);
    add(new THREE.CylinderGeometry(2.7, 4.4, H - 2.6, 8), 0x6b6655, 0, 2.6 + (H - 2.6) / 2, 0);
  }
  add(new THREE.BoxGeometry(1.4, 2.4, 0.4), 0x2f5d3a, 0, 1.4, type === 'brick' ? 4.15 : 4.55);
  for (const [wy, wr] of [[6.5, 3.75], [11.5, 3.15]]) for (const a of [0.7, -0.7, Math.PI]) {
    const w = add(new THREE.BoxGeometry(0.9, 1.1, 0.3), 0xf4f1ea, Math.sin(a) * wr, wy, Math.cos(a) * wr); w.rotation.y = a;
  }
  const cap = add(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x4e473c, 0, H - 0.1, 0); cap.scale.set(3.1, 2.6, 3.8);
  add(new THREE.CylinderGeometry(3.15, 3.15, 0.5, 14), 0x3b332b, 0, H, 0);
  const shaft = add(new THREE.CylinderGeometry(0.45, 0.45, 2.6, 8), 0x3b332b, 0, H + 0.6, 3.1); shaft.rotation.x = Math.PI / 2;
  const sails = new THREE.Group(); sails.position.set(0, H + 0.6, 4.4); g.add(sails);
  const stockM = kit.mat(0x3d2f24), latM = kit.mat(0x6b4e36);
  const hubM = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 1.4), stockM); sails.add(hubM);
  const arms = [];
  for (let k = 0; k < 4; k++) {
    const a = new THREE.Group(); a.rotation.z = k * Math.PI / 2; sails.add(a); arms.push(a);
    const st = new THREE.Mesh(S.stock, stockM); st.position.y = 6.6; st.castShadow = true; a.add(st);
    const la = new THREE.Mesh(S.lattice, latM); la.castShadow = true; a.add(la);
    const cloth = new THREE.Mesh(S.cloth, sailCloth); cloth.position.set(1.35, 9.2, 0.26); cloth.castShadow = true; a.add(cloth);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1, 6), kit.mat(0x3d2f24)); tail.castShadow = true;
  const A = new THREE.Vector3(0, H - 0.5, -3.2), B = new THREE.Vector3(0, 1.2, tailZ); tail.position.copy(A).lerp(B, 0.5);
  tail.scale.y = A.distanceTo(B); tail.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize()); g.add(tail);
  const kr = add(new THREE.TorusGeometry(1.2, 0.12, 6, 14), 0x3d2f24, 0, 1.6, tailZ - 0.1); kr.rotation.y = Math.PI / 2;
  // scoop wheel on the +x side (axis along x); bottom paddles move toward -z when wheel.rotation.x grows
  const wheel = new THREE.Group(); wheel.position.set(5.6, 0.6, -1.0); g.add(wheel);
  const wm = new THREE.Mesh(S.wheel, kit.mat(0x5a4532)); wm.castShadow = true; wheel.add(wm);
  const pm = new THREE.Mesh(S.pads, kit.mat(0x7b5c40)); pm.castShadow = true; wheel.add(pm);
  add(new THREE.BoxGeometry(1.6, 0.4, 0.4), 0x3b332b, 4.6, 0.6, -1.0);
  // water race under the wheel
  const race = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 7.6), kit.mat(0x6fb3d2, { roughness: 0.35, metalness: 0.1 })); race.position.set(5.6, -0.5, -1.0); g.add(race);
  // spray droplets thrown off the back of the wheel
  const spray = [], dm = kit.mat(0xe8f6ff, { roughness: 0.4 });
  for (let k = 0; k < 14; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), dm); g.add(d); spray.push(d); }
  const setSpray = (t, on) => spray.forEach((d, k) => {
    d.visible = on; if (!on) return;
    const u = (t * 1.6 + k / 14) % 1;
    d.position.set(5.6 + ((k * 37) % 7 - 3) * 0.12, 3.4 + 1.5 * u - 5.0 * u * u, -3.0 - 4.2 * u);
  });
  return { group: g, sails, wheel, arms, H, setSpray };
}

// ---------- steam pumping station (brick hall + chimney) and modern pumping station ----------
export function steamStation(kit, parent, [x, y, z], rot = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  house(kit, g, [0, 0, 0], 22, 12, 9, 0, 0x9a4b35, 0x3f4a52);
  for (let k = -3; k <= 3; k++) { kit.box(g, [1.6, 4, 0.2], 0xf4f1ea, [k * 2.9, 3, 6.05]); kit.box(g, [1.6, 4, 0.2], 0xf4f1ea, [k * 2.9, 3, -6.05]); }
  for (const sx of [-1, 1]) for (let k = -1; k <= 1; k++) kit.box(g, [0.2, 3.4, 1.5], 0xf4f1ea, [sx * 11.05, 3.2, k * 3.2]);
  for (let k = -5; k <= 5; k++) kit.box(g, [0.5, 9, 0.4], 0x7e3a28, [k * 2.1, 0, 6.15]);
  kit.box(g, [3, 4.5, 0.3], 0x2f5d3a, [-9.2, 0, 6.2]);
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 26, 10), kit.mat(0x8a4130)); ch.position.set(8, 13, -3); ch.castShadow = true; g.add(ch);
  const puffs = [];
  for (let k = 0; k < 16; k++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 1), kit.mat(0xe9edf0, { transparent: true, opacity: 0.85, unique: true })); g.add(p); puffs.push(p); }
  g.userData.update = t => puffs.forEach((p, k) => {
    const u = ((t * 0.45 + k / puffs.length) % 1);
    p.position.set(8 + u * 10, 26 + u * 16, -3 + Math.sin(u * 5 + k) * 1.5); p.scale.setScalar(0.6 + u * 2.6); p.material.opacity = 0.85 * (1 - u);
  });
  return g;
}
export function modernStation(kit, parent, [x, y, z], rot = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [26, 9, 14], 0xcfd4d8, [0, 0, 0]);
  kit.box(g, [26.2, 2.0, 14.2], 0x5f7d95, [0, 5.5, 0], { roughness: 0.3 });
  kit.box(g, [27, 0.8, 15], 0x6d747b, [0, 9, 0]);
  for (let k = -12; k <= 12; k += 2) for (const sz of [-7.15, 7.15]) kit.box(g, [0.35, 9, 0.35], 0x8a939b, [k, 0, sz]);
  for (let k = -2; k <= 2; k++) for (const sz of [-1, 1]) kit.box(g, [0.35, 9, 0.35], 0x8a939b, [sz * 13.15, 0, k * 2.8]);
  for (let k = -1; k <= 1; k++) { kit.box(g, [4, 1.8, 4], 0x9aa1a8, [k * 8, 9.8, 1]); kit.box(g, [3, 0.3, 3], 0x3a4148, [k * 8, 11.6, 1]); }
  kit.box(g, [6, 5, 0.3], 0x5a6670, [6, 0, 7.2]);
  for (let k = -1; k <= 1; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 8, 12), kit.mat(0x4a5560)); p.rotation.x = Math.PI / 2; p.position.set(k * 7, 1.8, -10); p.castShadow = true; g.add(p); }
  return g;
}
