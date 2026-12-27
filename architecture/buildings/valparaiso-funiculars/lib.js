// Valparaiso funiculars helpers. withFollow / mergeBoxes / puffs / folk / boat / rockTex copied from cinque-terre/lib.js
// (itself adapted from kampung-admiralty and san-gimignano). corrugatedTex is new.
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

// grey sea-cliff rock
export function rockTex(rng, seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#6d675f'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    const v = (r() - 0.5) * 90, x = r() * 256, y = r() * 256, w = 12 + r() * 46, h = 8 + r() * 26;
    g.fillStyle = `rgb(${128 + v | 0},${121 + v | 0},${110 + v * 0.9 | 0})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + r() * 8); g.lineTo(x + w - r() * 10, y + h); g.lineTo(x - r() * 8, y + h - r() * 6); g.fill();
  }
  for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(30,26,22,0.6)'; g.lineWidth = 2 + r() * 2; g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + r() * 50); g.stroke(); }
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

// Person facing +X with swinging limbs. opts: shirt, pants, skin, hair, basket (wicker basket on the back).
export function folk(kit, parent, { shirt = 0x4f8fd6, pants = 0x3a3f47, skin = 0xd9a27a, hair = 0x2a2420, basket = false, hat = false, scale = 1, seed = 0 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.8, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.76, 0.17], pants, [0, -0.78, 0]); kit.box(piv, [0.26, 0.1, 0.18], 0x2b2b2b, [0.04, -0.8, 0]); legs.push(piv); }
  kit.box(body, [0.4, 0.62, 0.5], shirt, [0, 0.78, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.6, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.185, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), kit.mat(hair)); hairM.position.set(-0.03, 0.02, 0); hairM.rotation.z = 0.4; headG.add(hairM);
  if (hat) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 12), kit.mat(0xe8d08a)); h.position.y = 0.14; headG.add(h); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 10), kit.mat(0xe8d08a)); c.position.y = 0.22; headG.add(c); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.36, 0.3 * s); body.add(piv); kit.box(piv, [0.14, 0.58, 0.14], shirt, [0, -0.58, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  let bk = null;
  if (basket) {
    bk = new THREE.Group(); bk.position.set(-0.42, 0.95, 0); body.add(bk);
    kit.box(bk, [0.5, 0.75, 0.6], 0xa8783e, [0, 0, 0]);
    for (let i = 0; i < 5; i++) { const gr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), kit.mat(0x5a2a6e)); gr.position.set((i % 2 - 0.5) * 0.2, 0.78, (i - 2) * 0.1); bk.add(gr); }
  }
  g.userData = { body, arms, legs, head: headG, basket: bk };
  g.userData.walk = (t, on = true, sp = 7, amp = 0.5) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => { l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * amp; });
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * amp * 0.9; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05; body.rotation.z = basket ? 0.18 : 0;
  };
  g.scale.setScalar(scale);
  return g;
}

// small wooden fishing boat (bow +x). userData.bob(t)
export function boat(kit, parent, color = 0x4f8fd6, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const hull = new THREE.Group(); g.add(hull);
  kit.box(hull, [4.2, 0.8, 1.6], color, [0, 0, 0]);
  kit.box(hull, [4.3, 0.18, 1.7], 0xffffff, [0, 0.8, 0]);
  const bow = kit.box(hull, [1.1, 0.8, 1.1], color, [2.3, 0, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(hull, [1.2, 0.7, 1.0], 0xf2ece0, [-0.8, 0.95, 0]);
  g.userData.bob = t => { hull.position.y = Math.sin(t * 1.6 + seed) * 0.12; hull.rotation.x = Math.sin(t * 1.3 + seed * 2) * 0.05; hull.rotation.z = Math.sin(t * 1.1 + seed) * 0.04; };
  return g;
}


// corrugated metal sheet: vertical ribs, light/dark, white base so instance colours tint it
export function corrugatedTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  for (let x = 0; x < 64; x++) { const v = 0.78 + 0.22 * Math.cos(x / 64 * Math.PI * 2 * 8); const k = Math.round(255 * v); g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x, 0, 1, 8); }
  return canvasTex(c);
}
