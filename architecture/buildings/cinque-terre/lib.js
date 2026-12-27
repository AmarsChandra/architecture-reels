// Cinque Terre helpers. withFollow / mergeBoxes / particleCloud / puffs / folk adapted from kampung-admiralty/lib.js;
// canvas textures adapted from san-gimignano/lib.js (dry-stone, rock, terrace soil, raw slope, pastel plaster).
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

// irregular dry-stone courses with dark gaps (no mortar)
export function dryStoneTex(rng, seed = 3, base = [176, 160, 132]) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#2e261e'; g.fillRect(0, 0, 256, 256);
  let y = 0;
  while (y < 256) {
    const h = 22 + r() * 20; let x = -r() * 30;
    while (x < 256) {
      const w = 26 + r() * 40, v = (r() - 0.5) * 70;
      g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v * 0.95 | 0},${base[2] + v * 0.8 | 0})`;
      g.beginPath(); g.roundRect(x + 2.5, y + 2.5, w - 5, Math.min(h, 256 - y) - 5, 6); g.fill();
      g.fillStyle = 'rgba(255,255,240,0.18)'; g.fillRect(x + 5, y + 4, w - 12, 3);
      x += w;
    }
    y += h;
  }
  return canvasTex(c);
}
// mortared blocks: tidy courses with light mortar lines
export function mortarTex(rng, seed = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#e6e0d2'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 6; row++) for (let b = -1; b < 5; b++) {
    const x = b * 64 + (row % 2 ? 32 : 0), yy = row * 42.7, v = (r() - 0.5) * 30;
    g.fillStyle = `rgb(${150 + v | 0},${146 + v | 0},${140 + v | 0})`; g.fillRect(x + 5, yy + 5, 54, 33);
  }
  return canvasTex(c);
}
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
// terrace soil with vine stripes / grass
export function soilTex(rng, seed = 6) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#a8b86a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 110; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(110,140,60,0.6)' : v < 0.8 ? 'rgba(160,120,80,0.55)' : 'rgba(215,215,150,0.6)'; g.beginPath(); g.ellipse(r() * 256, r() * 256, 5 + r() * 18, 3 + r() * 10, r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,100,40,0.75)' : 'rgba(230,230,180,0.6)'; g.fillRect(r() * 256, r() * 256, 2, 5); }
  return canvasTex(c);
}
// raw scrubby slope: grass with rocks
export function rawTex(rng, seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#8fa860'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const v = r(); g.fillStyle = v < 0.55 ? 'rgba(80,110,50,0.7)' : 'rgba(180,170,120,0.6)'; g.beginPath(); g.ellipse(r() * 256, r() * 256, 6 + r() * 20, 4 + r() * 12, r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 40; i++) { const v = (r() - 0.5) * 60; g.fillStyle = `rgb(${140 + v | 0},${132 + v | 0},${118 + v | 0})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 4 + r() * 9, 3 + r() * 6, r() * 3, 0, Math.PI * 2); g.fill(); }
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

// particles wrapped into a box around a moving centre (rain). userData.update(t, centre, size, scale, vel)
export function particleCloud(parent, n, colors, seed = 3, geo = new THREE.BoxGeometry(1, 1, 1), opts = {}) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: !!opts.opacity, opacity: opts.opacity ?? 1 }), n);
  m.frustumCulled = false; parent.add(m);
  const P = []; for (let i = 0; i < n; i++) P.push({ a: R(), b: R(), c: R(), sp: 0.3 + R(), sz: 0.5 + R() });
  const cs = colors.map(c => new THREE.Color(c));
  P.forEach((p, i) => m.setColorAt(i, cs[i % cs.length])); m.instanceColor.needsUpdate = true;
  const o = new THREE.Object3D();
  const wrap = (v, c, L) => c + ((((v - c) / L + 0.5) % 1 + 1) % 1 - 0.5) * L;
  m.userData.update = (t, c, size = 14, scale = 1, vel = [0.6, -1.2, 0]) => {
    P.forEach((p, i) => {
      const wx = p.a * 97 + t * vel[0] * (0.6 + p.sp), wy = p.b * 61 + t * vel[1] * (0.6 + p.sp * 0.6), wz = p.c * 89 + t * vel[2];
      o.position.set(wrap(wx, c.x, size), wrap(wy, c.y, size * 0.7), wrap(wz, c.z, size));
      o.rotation.set(0, 0, 0); o.scale.setScalar(p.sz * scale); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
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
