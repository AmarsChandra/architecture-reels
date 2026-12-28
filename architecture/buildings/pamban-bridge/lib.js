// Pamban Bridge helpers. 1 unit = 1 m. Bridges run along X, sea level y = 0.
// Old 1914 bridge on z = 0 (deck top OY), new 2025 bridge on z = ZN (deck top NY). Navigation span centred on x = 0.
import * as THREE from 'three';

export const OY = 4.5, NY = 7.5, ZN = -27;
export const XM = -1700, XI = 300;          // mainland shore, island shore (≈ 2 km apart)
export const HC = 5.0, R = 3.2, LEAF = 34, XH = 34;   // Scherzer leaf: heel-circle centre height, radius, leaf length, heel x
export const LIFT = 17, HS = 36.25, TX = 40, TTOP = 36;  // lift height, half lift span, tower x, tower top

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// analytic swell, shared by the wave mesh and everything that floats
export function waveH(x, z, t, amp = 1) {
  return amp * (0.32 * Math.sin(0.21 * x + 1.4 * t) + 0.22 * Math.sin(0.17 * z - 1.1 * t + 0.04 * x) + 0.12 * Math.sin(0.5 * (x + z) + 2.3 * t));
}

// instanced boxes: list of [x, y, z, w, h, d] (y = bottom)
export function boxes(parent, list, color, opts = {}) {
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const material = opts.material || new THREE.MeshStandardMaterial({ color, roughness: opts.roughness ?? 0.85, metalness: opts.metalness ?? 0 });
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const M = new THREE.Matrix4();
  list.forEach(([x, y, z, w, h, d], i) => { M.makeScale(w, h, d); M.setPosition(x, y, z); m.setMatrixAt(i, M); });
  m.count = list.length; m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
}

// instanced beams between points: [[a],[b],thickness]
export function beams(parent, list, color, opts = {}) {
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const material = opts.material || new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: opts.metalness ?? 0.1 });
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  list.forEach(([a, b, th], i) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    Q.setFromUnitVectors(up, d.normalize()); S.set(th, L, th); M.compose(A, Q, S); m.setMatrixAt(i, M);
  });
  m.count = list.length; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// point an existing kit.rod from A to B
export function aimRod(m, A, B) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), L = Math.max(1e-3, d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.scale.set(1, L, 1); m.userData.len = L;
}

// Follow shots: fn(t, u) -> {pos, look}; punches still apply
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = clamp((t - s.t0) / (t1 - s.t0));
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

// Fishing boat along +Z (bow at +z). mastH = height of the mast-top platform above the waterline.
export function fishingBoat(kit, parent, color = 0x2f6fb5, mastH = 6) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 1.1, 8], color, [0, -0.4, 0]);
  kit.box(g, [2.7, 0.25, 8.1], 0xf4f1e8, [0, 0.6, 0]);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.6, 4), kit.mat(color)); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.55); bow.position.set(0, 0.15, 5.2); bow.castShadow = true; g.add(bow);
  kit.box(g, [1.9, 1.5, 2.2], 0xf6f2e8, [0, 0.7, -2.2]);
  kit.box(g, [2.1, 0.2, 2.5], 0xd8553f, [0, 2.2, -2.2]);
  kit.rod(g, [0, 0.7, 1.2], [0, mastH, 1.2], 0.09, 0x6b4a2e);
  kit.box(g, [0.9, 0.12, 0.9], 0x6b4a2e, [0, mastH, 1.2]);
  kit.rod(g, [0, mastH - 0.6, 1.2], [0, 0.8, 4.6], 0.03, 0x333333);
  const flag = kit.box(g, [0.05, 0.4, 0.7], 0xf2c14e, [0, mastH - 1.2, 0.85]);
  g.userData.flag = flag; g.userData.mastTop = new THREE.Vector3(0, mastH + 0.12, 1.2);
  return g;
}

// Coastal ship along +Z, ~42 m long, about 18 m air draught
export function ship(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 3.2, 38], 0x2b3a4a, [0, -1.6, 0]);
  kit.box(g, [9.1, 1.2, 38.2], 0xc0392b, [0, -1.8, 0]);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(4.6, 7, 4), kit.mat(0x2b3a4a)); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.45); bow.position.set(0, 0, 21.5); g.add(bow);
  kit.box(g, [9, 0.3, 38], 0xe9e4d8, [0, 1.6, 0]);
  kit.box(g, [7, 5, 8], 0xf6f4ee, [0, 1.9, -11]);
  kit.box(g, [6, 3, 6], 0xf6f4ee, [0, 6.9, -11]);
  kit.box(g, [6.1, 0.8, 6.1], 0x2d3a46, [0, 8.6, -11]);
  kit.box(g, [1.6, 4, 1.6], 0xf2b632, [0, 9.9, -15]);
  kit.rod(g, [0, 9.9, -10], [0, 17.5, -10], 0.16, 0xdddddd);
  kit.box(g, [3.4, 0.2, 0.2], 0xdddddd, [0, 15.5, -10]);
  for (let k = 0; k < 4; k++) kit.box(g, [6.5, 2.2, 5], [0x4f8fd6, 0xe86a5c, 0x6cc3a0, 0xf2c14e][k], [0, 1.9, -2 + k * 5.6]);
  return g;
}

// Train along +X: loco + n coaches. Returns {g, len}
export function train(kit, parent, n = 4, livery = [0x2f5fa8, 0xf1ead8]) {
  const g = new THREE.Group(); parent.add(g);
  const wheel = (gg, x, z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.45, z); gg.add(w); };
  let x = 0;
  const loco = new THREE.Group(); g.add(loco); loco.position.x = x;
  kit.box(loco, [15, 2.8, 2.9], livery[0], [0, 0.9, 0]);
  kit.box(loco, [15.1, 0.5, 3.0], livery[1], [0, 2.2, 0]);
  kit.box(loco, [2.2, 1.0, 2.6], 0x2d3a46, [6.2, 2.6, 0]);
  kit.box(loco, [15, 0.35, 2.95], 0xf2c14e, [0, 1.15, 0]);
  for (const dx of [-5.5, -4, 4, 5.5]) for (const dz of [1, -1]) wheel(loco, dx, dz);
  x -= 15.6;
  for (let k = 0; k < n; k++) {
    const c = new THREE.Group(); g.add(c); c.position.x = x;
    kit.box(c, [14.4, 2.9, 2.9], livery[0], [0, 0.9, 0]);
    kit.box(c, [14.5, 0.8, 2.95], livery[1], [0, 2.2, 0]);
    kit.box(c, [14.4, 0.3, 2.7], 0x5b6168, [0, 3.8, 0]);
    for (let w = -5.5; w <= 5.5; w += 1.9) kit.box(c, [1.1, 0.55, 2.96], 0x2d3a46, [w, 2.32, 0]);
    for (const dx of [-5.2, -4, 4, 5.2]) for (const dz of [1, -1]) wheel(c, dx, dz);
    x -= 15;
  }
  return { g, len: -x };
}

export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = seed * 2.4; parent.add(g);
  const lean = 0.18 + 0.1 * Math.sin(seed * 7);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 7, 6), kit.mat(0x9a7b55)); tr.position.set(7 * Math.sin(lean) / 2, 3.5, 0); tr.rotation.z = -lean; tr.castShadow = true; g.add(tr);
  const top = new THREE.Group(); top.position.set(7 * Math.sin(lean), 7 * Math.cos(lean), 0); g.add(top);
  for (let k = 0; k < 7; k++) { const p = new THREE.Group(); p.rotation.y = k * 0.9; top.add(p); const f = kit.box(p, [3.4, 0.08, 0.9], 0x4f9a4a, [1.6, -0.5, 0], { center: true }); f.rotation.z = -0.45; }
  return g;
}
