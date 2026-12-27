// Hallstatt helpers. withFollow / mergeBoxes / puffs / folk / rockTex / plasterTex adapted from cinque-terre/lib.js.
import * as THREE from 'three';

const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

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

export function mergeBoxes(list) {
  const pos = [], nor = [];
  for (const b of list) {
    const g = new THREE.BoxGeometry(...b.s).toNonIndexed(); g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

const canvasTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
export const texRep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };

// grey limestone
export function rockTex(rng, seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#8a857c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    const v = (r() - 0.5) * 70, x = r() * 256, y = r() * 256, w = 12 + r() * 46, h = 8 + r() * 26;
    g.fillStyle = `rgb(${150 + v | 0},${145 + v | 0},${136 + v * 0.9 | 0})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + r() * 8); g.lineTo(x + w - r() * 10, y + h); g.lineTo(x - r() * 8, y + h - r() * 6); g.fill();
  }
  for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(40,36,32,0.5)'; g.lineWidth = 2 + r() * 2; g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + r() * 50); g.stroke(); }
  return canvasTex(c);
}
// grassy alpine meadow with rocks
export function meadowTex(rng, seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#7fa05a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const v = r(); g.fillStyle = v < 0.55 ? 'rgba(70,105,50,0.7)' : 'rgba(170,165,130,0.6)'; g.beginPath(); g.ellipse(r() * 256, r() * 256, 6 + r() * 20, 4 + r() * 12, r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 40; i++) { const v = (r() - 0.5) * 60; g.fillStyle = `rgb(${150 + v | 0},${145 + v | 0},${135 + v | 0})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 4 + r() * 9, 3 + r() * 6, r() * 3, 0, Math.PI * 2); g.fill(); }
  return canvasTex(c);
}
// rock salt: pink/white crystalline
export function saltTex(rng, seed = 9) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#efd9d0'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { const v = r(); g.fillStyle = v < 0.4 ? 'rgba(255,255,255,0.8)' : v < 0.75 ? 'rgba(220,160,150,0.55)' : 'rgba(170,140,130,0.5)'; const x = r() * 256, y = r() * 256, s = 4 + r() * 16; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.fill(); }
  return canvasTex(c);
}
// plaster facade with faint texture
export function plasterTex(rng, seed = 8) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(120,100,80,${0.05 + r() * 0.08})`; g.fillRect(r() * 128, r() * 128, 6 + r() * 20, 3 + r() * 8); }
  return canvasTex(c);
}
// vertical wood planks
export function plankTex(rng, seed = 10) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) { g.fillStyle = `rgba(60,40,20,${0.1 + r() * 0.15})`; g.fillRect(x, 0, 16, 128); g.fillStyle = 'rgba(30,20,10,0.55)'; g.fillRect(x, 0, 2, 128); }
  return canvasTex(c);
}

// instanced puffs/droplets. update(t, fn) where fn(i, t) -> null | [x,y,z,scale]
export function puffs(parent, n, color = 0x9a9a9a, { geo = new THREE.IcosahedronGeometry(0.5, 0), emissive = 0x000000, ei = 0, opacity = 1 } = {}) {
  const mt = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, emissive, emissiveIntensity: ei, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const m = new THREE.InstancedMesh(geo, mt, n); m.frustumCulled = false; m.castShadow = false; parent.add(m);
  const o = new THREE.Object3D();
  m.userData.update = (t, fn) => {
    let k = 0;
    for (let i = 0; i < n; i++) {
      const r = fn(i, t); if (!r) continue;
      o.position.set(r[0], r[1], r[2]); o.rotation.set(i * 1.7 + t * 0.6, i * 0.9 + t * 0.4, 0); o.scale.setScalar(Math.max(0.001, r[3])); o.updateMatrix(); m.setMatrixAt(k++, o.matrix);
    }
    m.count = k; m.instanceMatrix.needsUpdate = true;
  };
  m.userData.mat = mt;
  return m;
}

// Person facing +X with swinging limbs. opts: shirt, pants, skin, hair, crate (carried box), lamp (miner lamp).
export function folk(kit, parent, { shirt = 0x4f8fd6, pants = 0x3a3f47, skin = 0xd9a27a, hair = 0x2a2420, crate = false, lamp = false, hat = false, scale = 1, seed = 0 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.8, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.76, 0.17], pants, [0, -0.78, 0]); kit.box(piv, [0.26, 0.1, 0.18], 0x2b2b2b, [0.04, -0.8, 0]); legs.push(piv); }
  kit.box(body, [0.4, 0.62, 0.5], shirt, [0, 0.78, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.6, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.185, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), kit.mat(hair)); hairM.position.set(-0.03, 0.02, 0); hairM.rotation.z = 0.4; headG.add(hairM);
  if (hat) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 12), kit.mat(0x3b4a3a)); h.position.y = 0.14; headG.add(h); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.18, 10), kit.mat(0x3b4a3a)); c.position.y = 0.23; headG.add(c); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.36, 0.3 * s); body.add(piv); kit.box(piv, [0.14, 0.58, 0.14], shirt, [0, -0.58, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  let cr = null;
  if (crate) { cr = kit.box(body, [0.6, 0.45, 0.62], 0xb08850, [0.42, 0.95, 0]); }
  if (lamp) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd36b })); l.position.set(0.3, 1.0, 0.3); body.add(l); }
  g.userData = { body, arms, legs, head: headG, crate: cr };
  g.userData.walk = (t, on = true, sp = 7, amp = 0.5) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => { l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * amp; });
    if (cr) arms.forEach(a => { a.rotation.z = 1.3; });
    else arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * amp * 0.9; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  g.scale.setScalar(scale);
  return g;
}

// Traditional flat lake boat (long, narrow, raised pointed bow toward +x). userData.bob(t)
export function flatBoat(kit, parent, color = 0x6b4a2e, seed = 0, len = 8) {
  const g = new THREE.Group(); parent.add(g);
  const hull = new THREE.Group(); g.add(hull);
  kit.box(hull, [len, 0.55, 1.5], color, [0, -0.1, 0]);
  kit.box(hull, [len, 0.12, 1.6], 0xe9e2d2, [0, 0.45, 0]);
  const bow = kit.box(hull, [2.2, 0.35, 1.0], color, [len / 2 + 0.6, 0.35, 0]); bow.rotation.z = 0.35;
  kit.box(hull, [0.9, 0.3, 1.3], 0x4a3420, [-len / 2 + 1.2, 0.45, 0]);
  g.userData.hull = hull;
  g.userData.bob = t => { hull.position.y = Math.sin(t * 1.6 + seed) * 0.1; hull.rotation.x = Math.sin(t * 1.3 + seed * 2) * 0.04; hull.rotation.z = Math.sin(t * 1.1 + seed) * 0.03; };
  return g;
}

// Instanced conifers. trees: [{x,y,z,s}]. setScale(i, k) then commit().
export function forest(parent, trees, { crown = 0x3f6b3f, crown2 = 0x4d7d48, trunk = 0x6a4a32 } = {}) {
  const n = trees.length;
  const mk = (geo, c) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }), n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
  const tG = new THREE.CylinderGeometry(0.25, 0.35, 2, 5); tG.translate(0, 1, 0);
  const c1 = new THREE.ConeGeometry(2.2, 5, 7); c1.translate(0, 4, 0);
  const c2 = new THREE.ConeGeometry(1.5, 3.6, 7); c2.translate(0, 6.6, 0);
  const mt = mk(tG, trunk), m1 = mk(c1, crown), m2 = mk(c2, crown2);
  const o = new THREE.Object3D(), k = new Float32Array(n).fill(1);
  const commit = () => {
    trees.forEach((tr, i) => {
      o.position.set(tr.x, tr.y - (1 - k[i]) * 2, tr.z); o.rotation.set(0, tr.ry || 0, 0); o.scale.setScalar(Math.max(0.001, tr.s * k[i])); o.updateMatrix();
      mt.setMatrixAt(i, o.matrix); m1.setMatrixAt(i, o.matrix); m2.setMatrixAt(i, o.matrix);
    });
    [mt, m1, m2].forEach(m => (m.instanceMatrix.needsUpdate = true));
  };
  commit();
  return { setScale: (i, v) => { k[i] = v; }, get: i => k[i], commit, meshes: [mt, m1, m2] };
}
