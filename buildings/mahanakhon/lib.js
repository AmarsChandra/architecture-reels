// MahaNakhon helpers: dynamic instanced boxes, Skytrain, tuk-tuk, concrete mixer.
// (dynBoxes / mixer adapted from steinway-tower/lib.js, train from one-vanderbilt/lib.js)
import * as THREE from 'three';

// Dynamic instanced boxes: set(i, x, y, z, sx, sy, sz) each frame, then done().
export function dynBoxes(parent, material, n, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, n);
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false;
  const M = new THREE.Matrix4();
  m.userData.set = (i, x, y, z, sx, sy, sz) => {
    if (sx <= 0.001 || sy <= 0.001 || sz <= 0.001) { M.set(0, 0, 0, 0, 0, 0, 0, -9999, 0, 0, 0, 0, 0, 0, 0, 1); }
    else M.set(sx, 0, 0, x, 0, sy, 0, y, 0, 0, sz, z, 0, 0, 0, 1);
    m.setMatrixAt(i, M);
  };
  m.userData.done = () => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); };
  parent.add(m); return m;
}

// Skytrain of n cars along local +x, origin at the front.
export function train(kit, parent, n, { L = 14, color = 0xeef1f3, stripe = 0x2f9e5a, h = 3.6, w = 3 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  for (let i = 0; i < n; i++) {
    const x = -i * (L + 0.8) - L / 2;
    kit.box(g, [L, h, w], color, [x, 0.5, 0], { roughness: 0.4, metalness: 0.2 });
    kit.box(g, [L - 1.2, 1.1, w + 0.06], 0x2a3440, [x, 0.5 + h * 0.5, 0], { roughness: 0.2 });
    kit.box(g, [L + 0.02, 0.45, w + 0.08], stripe, [x, 0.5 + h * 0.22, 0]);
    kit.box(g, [L + 0.02, 0.2, w + 0.08], 0x1d4f9e, [x, 0.5 + h * 0.36, 0]);
    for (const dx of [-L * 0.32, L * 0.32]) kit.box(g, [2.2, 0.5, w * 0.8], 0x222222, [x + dx, 0, 0]);
  }
  kit.box(g, [0.3, 1.0, 1.6], 0xfff2b0, [0.05, 0.5 + h * 0.5, 0], { emissive: 0xfff2b0, emissiveIntensity: 1.2 });
  g.userData.len = n * (L + 0.8);
  return g;
}

// Tuk-tuk facing +x (about 3 m long)
export function tuktuk(kit, parent, color = 0x2f8fd8) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 0.7, 1.3], color, [-0.2, 0.35, 0]);
  kit.box(g, [0.7, 0.9, 1.1], color, [1.1, 0.35, 0]);
  kit.box(g, [2.8, 0.15, 1.45], 0x1d2530, [-0.1, 2.0, 0]);                  // canopy
  for (const [x, z] of [[1.2, 0.5], [1.2, -0.5], [-1.1, 0.6], [-1.1, -0.6]]) kit.box(g, [0.08, 1.0, 0.08], 0x333333, [x, 1.0, z]);
  kit.box(g, [0.9, 0.35, 1.1], 0xf2c14e, [-0.6, 1.05, 0]);                   // seat
  for (const [x, z] of [[1.25, 0], [-1.0, 0.65], [-1.0, -0.65]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); g.add(w); }
  return g;
}

// Concrete mixer truck facing +x; returns {g, drum}
export function mixer(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 0.8, 2.5], 0x444a50, [0, 0.6, 0]);
  kit.box(g, [2.4, 2.4, 2.5], 0xe86a5c, [3.6, 1.2, 0]);
  kit.box(g, [0.2, 1.0, 2.2], 0x2a3440, [4.85, 2.4, 0]);
  const drum = new THREE.Group(); drum.position.set(-1.2, 3.2, 0); drum.rotation.z = 0.25; g.add(drum);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 5.6, 10), kit.mat(0xf2f0ea)); body.rotation.z = Math.PI / 2; body.castShadow = true; drum.add(body);
  for (let k = 0; k < 4; k++) { const s = kit.box(drum, [5.4, 0.25, 0.4], 0xe86a5c, [0, 0, 0], { center: true }); s.position.set(0, Math.cos(k * 1.57) * 1.4, Math.sin(k * 1.57) * 1.4); s.rotation.x = k * 1.57; }
  for (const x of [-3, -1.6, 3.4]) for (const z of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w); }
  return { g, drum };
}

// Palm-ish tree (Bangkok streets): thin trunk, flat fronds
export function palm(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 6, 6), kit.mat(0x8a6a4a)); tr.position.y = 3; tr.castShadow = true; g.add(tr);
  for (let k = 0; k < 6; k++) {
    const f = kit.box(g, [3.2, 0.12, 0.8], 0x5f9e4a, [0, 0, 0], { center: true });
    const a = k * Math.PI / 3; f.position.set(Math.cos(a) * 1.4, 6.0, Math.sin(a) * 1.4); f.rotation.set(0, -a, -0.35);
  }
  return g;
}

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d]}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Filler city with window bands (instanced). regions: [[x0,z0,x1,z1,maxH], ...]
export function bandCity(kit, parent, regions, rand, { cell = 30, fill = 0.78, minH = 12 } = {}) {
  const A = [], B = [], G = [];
  for (const [x0, z0, x1, z1, maxH] of regions) for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    if (rand() > fill) continue;
    const w = cell * (0.5 + rand() * 0.35), d = cell * (0.5 + rand() * 0.35), h = minH + Math.pow(rand(), 2.0) * (maxH - minH);
    const cx = x + cell / 2, cz = z + cell / 2;
    (rand() > 0.5 ? A : B).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 4; y < h - 2; y += 4.2) G.push({ p: [cx, y, cz], s: [w + 0.4, 1.5, d + 0.4] });
  }
  return [instBoxes(parent, kit.mat(0xd3cdc2), A), instBoxes(parent, kit.mat(0xb7bcc3), B), instBoxes(parent, kit.mat(0x6f8fa8, { roughness: 0.35 }), G, false)];
}
