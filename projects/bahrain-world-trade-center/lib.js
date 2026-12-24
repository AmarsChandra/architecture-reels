// Bahrain World Trade Center helpers: follow-camera shots, instanced palms, sail floor plan,
// turbine rotor, skybridge, wind streaks, dhow, old wind-tower house.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
// (copied from copenhill/lib.js)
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

// instanced palms [x, z, h, rot]  (copied from morpheus-hotel/lib.js)
export function palms(parent, kit, list) {
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const leafGeo = new THREE.BoxGeometry(4.2, 0.14, 1.1); leafGeo.translate(2.1, 0, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, kit.mat(0x9a7b58), list.length);
  const leaves = new THREE.InstancedMesh(leafGeo, kit.mat(0x5f9e47), list.length * 7);
  const o = new THREE.Object3D(), m = new THREE.Matrix4(), r = new THREE.Matrix4();
  list.forEach(([x, z, h, rot], i) => {
    o.position.set(x, 0, z); o.rotation.set(0, 0, 0); o.scale.set(1, h, 1); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    for (let j = 0; j < 7; j++) {
      m.makeTranslation(x, h, z); r.makeRotationY(rot + j / 7 * Math.PI * 2); m.multiply(r); r.makeRotationZ(-0.35 - (j % 2) * 0.25); m.multiply(r);
      leaves.setMatrixAt(i * 7 + j, m);
    }
  });
  for (const q of [trunks, leaves]) { q.castShadow = true; q.receiveShadow = true; parent.add(q); }
  return { trunks, leaves };
}

// ---------------- the towers ----------------
// Gap axis = z (sea / north is +z). Each tower's plan is a sail-like ellipse whose inner edge touches x = ±GAP/2 at z = 0.
export const GAP = 32, FH = 4.8, NF = 50, TOPY = NF * FH, RX = 20, RZ = 34;
export const YB = [60, 110, 160];             // skybridge heights
export const HUBZ = 4.5, ROT_R = 14.5;          // rotor plane z, rotor radius (29 m diameter)
// local plan coordinates relative to the inner-edge pivot: lx >= 0 grows away from the gap
export function planPts(n = 40) {
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const lx = RX + RX * c * (c > 0 ? 0.8 : 1);
    const lz = RZ * s * (s > 0 ? 1 : 0.85) * (1 - 0.12 * Math.max(0, c));   // pointed bow to the sea, flatter stern
    pts.push([lx, lz]);
  }
  return pts;
}
export function planGeo(h, grow = 0) {
  const sh = new THREE.Shape(planPts().map(([x, z]) => new THREE.Vector2(x + Math.sign(x - RX) * grow * 0.3, -(z * (1 + grow / RZ)))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);   // shape (u, v) -> (x = u, z = -v), extrusion along +y
  return g;
}
// taper scale at height y: k = 0 (straight-ish sail) .. 1 (final taper)
export const taperS = (y, k) => { const u = y / TOPY; return (1 - 0.13 * u) * (1 - k) + (1 - 0.58 * Math.pow(u, 1.15)) * k; };

// ---------------- rotor ----------------
export function rotor(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const nac = kit.box(g, [3.2, 3.2, 6], 0xf2f2ee, [0, -1.6, -2.4]);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), kit.mat(0xf2f2ee)); hub.castShadow = true;
  const spin = new THREE.Group(); spin.position.z = 0.8; g.add(spin); spin.add(hub);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2, 12), kit.mat(0xf2f2ee)); nose.rotation.x = Math.PI / 2; nose.position.z = 1.4; spin.add(nose);
  const blades = [];
  const bladeGeo = new THREE.CylinderGeometry(0.35, 0.95, ROT_R - 1, 6); bladeGeo.translate(0, (ROT_R - 1) / 2 + 1, 0); bladeGeo.scale(1, 1, 0.35);
  const tipGeo = new THREE.BoxGeometry(0.75, 1.6, 0.3); tipGeo.translate(0, ROT_R - 0.9, 0);
  for (let k = 0; k < 3; k++) {
    const arm = new THREE.Group(); arm.rotation.z = k * Math.PI * 2 / 3; spin.add(arm);
    const b = new THREE.Mesh(bladeGeo, kit.mat(0xf6f6f2)); b.rotation.y = 0.35; b.castShadow = true; arm.add(b);
    const tip = new THREE.Mesh(tipGeo, kit.mat(0xe8402f)); tip.rotation.y = 0.35; arm.add(tip);
    blades.push(arm);
  }
  return { group: g, spin, blades, nac };
}

// ---------------- skybridge (truss) ----------------
export function bridge(kit, parent, len = GAP - 4) {
  const g = new THREE.Group(); parent.add(g);
  const c = 0xdfe3e6;
  kit.box(g, [len, 0.7, 3.2], c, [0, 1.6, 0]);        // top chord / deck
  kit.box(g, [len, 0.9, 3.2], c, [0, -1.9, 0]);       // bottom chord
  const n = 8;
  for (let k = 0; k <= n; k++) {
    const x = -len / 2 + k * len / n;
    for (const z of [-1.4, 1.4]) kit.box(g, [0.4, 3.0, 0.4], 0xc9ced3, [x, -1.3, z]);
    if (k < n) for (const z of [-1.4, 1.4]) {
      const d = kit.rod(g, [x, -1.4, z], [x + len / n, 1.6, z], 0.18, 0xb9bfc5);
    }
  }
  return g;
}

// ---------------- wind streaks (instanced) ----------------
// path(i, z) -> {x, y}; speed(z) multiplies the base speed; table maps time to z (z from z0 down to z1)
export function streaks(parent, n, color = 0xffffff) {
  const geo = new THREE.BoxGeometry(1.1, 1.1, 1);
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, fog: true });
  const mesh = new THREE.InstancedMesh(geo, m, n); mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  parent.add(mesh); return mesh;
}
export function zTable(z0, z1, v0, speed, dt = 0.05) {
  const zs = [z0]; let z = z0;
  while (z > z1) { z -= v0 * speed(z) * dt; zs.push(z); }
  return { zs, dt, T: zs.length * dt };
}
export const zAt = (tab, tau) => { const f = tau / tab.dt, i = Math.min(tab.zs.length - 2, Math.floor(f)); return tab.zs[i] + (tab.zs[i + 1] - tab.zs[i]) * (f - i); };

// ---------------- dhow ----------------
export function dhow(kit, parent, color = 0x9a6b42) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [16, 2.2, 4.2], color, [0, -0.8, 0]);
  kit.box(g, [4, 1.2, 4.4], 0x7d5532, [6, 1.4, 0]);
  kit.box(g, [0.4, 13, 0.4], 0x5c4029, [-1, 1, 0]);
  const sail = new THREE.Mesh(new THREE.ConeGeometry(5, 11, 3, 1), kit.mat(0xf4ecd8)); sail.scale.set(1, 1, 0.08); sail.position.set(0.5, 8.5, 0); sail.rotation.z = -0.25; sail.castShadow = true; g.add(sail);
  return g;
}

// ---------------- old house with a wind tower (barjeel) ----------------
export function windHouse(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const sand = 0xe0c9a0, dark = 0xc9ad80;
  kit.box(g, [16, 7, 13], sand, [0, 0, 0]);
  for (let x = -7.5; x <= 7.5; x += 1.5) kit.box(g, [0.8, 0.8, 0.8], dark, [x, 7, 6.1]);
  for (const x of [-4, 0, 4]) kit.box(g, [1.4, 2.4, 0.3], 0x6b4a2e, [x, 1, 6.55]);
  kit.box(g, [4, 9, 4], sand, [4, 7, -2]);                 // shaft
  for (const [dx, dz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) kit.box(g, [0.5, 4, 0.5], dark, [4 + dx, 16, -2 + dz]);
  kit.box(g, [3.2, 4, 0.2], dark, [4, 16, -2]); kit.box(g, [0.2, 4, 3.2], dark, [4, 16, -2]);   // X-shaped vanes inside
  kit.box(g, [4.6, 0.7, 4.6], sand, [4, 20, -2]);
  return g;
}
