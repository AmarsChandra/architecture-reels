// Villa La Rotonda helpers. instBoxes / puffs / folk / withFollow / placeHud / wgeo / wbox copied from caral-peru/lib.js;
// stucco, grass, field, terracotta and mat textures are new.
import * as THREE from 'three';

export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

export function puffs(parent, n, color = 0x9a9a9a, { geo = new THREE.IcosahedronGeometry(0.5, 0), opacity = 1 } = {}) {
  const mt = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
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
  return m;
}

export function folk(kit, parent, tunic = 0x8a6a48, seed = 0, { skin = 0xa8704a, hair = 0x1e1610, legsC = 0x6a5038 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.74, 0.17], skin, [0, -0.76, 0]); kit.box(piv, [0.24, 0.1, 0.18], 0x4a3626, [0.03, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.78, 0.48], tunic, [0, 0.62, 0]);
  kit.box(body, [0.46, 0.08, 0.52], 0x5a3e26, [0, 0.82, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.58, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(hair)); hairM.position.set(-0.02, 0.02, 0); hairM.rotation.z = 0.35; headG.add(hairM);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), kit.mat(0x1a1a1a)); e.position.set(0.145, 0.03, 0.06 * s); headG.add(e); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.32, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.6, 0.14], tunic, [0, -0.3, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  return g;
}

// Follow shots: fn(t, u) -> {pos, look}; fov + punches honoured (from catalhoyuk/lib.js)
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
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    dir.cam.updateMatrixWorld();
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Screen-anchored overlay: nx, ny in units of the horizontal half-width at distance `dist`
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(cam, sprite, nx, ny, hFrac, k = 1, dist = 20) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_f);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  sprite.position.copy(cam.position).addScaledVector(_f, dist).addScaledVector(_r, nx * th).addScaledVector(_u, ny * th);
  const b = sprite.userData.hudBase || (sprite.userData.hudBase = sprite.scale.clone().divideScalar(sprite.scale.y));
  const s = Math.max(0.001, hFrac * 2 * th * k);
  sprite.scale.copy(b).multiplyScalar(s); sprite.visible = k > 0.001;
}

// Box with UVs in world metres / tile (so one shared repeating texture never stretches)
const _bcache = new Map();
export function wgeo(w, h, d, tile = 4) {
  const key = [w, h, d, tile].map(v => v.toFixed(3)).join();
  if (_bcache.has(key)) return _bcache.get(key);
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h];
    uv.setXY(i, uv.getX(i) * a / tile, uv.getY(i) * b / tile);
  }
  _bcache.set(key, g); return g;
}
export function wbox(parent, [w, h, d], material, [x, y, z] = [0, 0, 0], tile = 4) {
  const m = new THREE.Mesh(wgeo(w, h, d, tile), material); m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}


// ---------- canvas textures ----------
const mkTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const R0 = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// pale stucco with faint blotches and fine speckle
export function stuccoTex(seed = 3, base = '#efe6d4') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 70; k++) { g.fillStyle = `rgba(${170 + r() * 50},${150 + r() * 40},${120 + r() * 30},${0.06 + r() * 0.08})`; g.beginPath(); g.arc(r() * 256, r() * 256, 10 + r() * 30, 0, 7); g.fill(); }
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(110,90,60,${0.08 + r() * 0.15})`; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
  return mkTex(c);
}
// rusticated stone courses (basement)
export function ashlarTex(seed = 5, base = [214, 204, 184]) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#8a7e6c'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) { const off = row % 2 ? 32 : 0;
    for (let x = -64; x < 256; x += 64) { const v = (r() - 0.5) * 24;
      g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v | 0})`; g.fillRect(x + off + 3, row * 32 + 3, 58, 26);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + off + 3, row * 32 + 3, 58, 3); } }
  return mkTex(c);
}
// grass with mowing stripes and flowers
export function grassTex(seed = 7, stripes = true) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#86b25a'; g.fillRect(0, 0, 256, 256);
  if (stripes) for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,200,0.08)' : 'rgba(40,70,20,0.08)'; g.fillRect(0, k * 32, 256, 32); }
  for (let k = 0; k < 2600; k++) { const d = r(); g.fillStyle = d < 0.5 ? `rgba(60,100,30,${0.3 + r() * 0.4})` : d < 0.97 ? `rgba(170,210,110,${0.3 + r() * 0.4})` : (r() < 0.5 ? '#fff6d0' : '#f2d04a'); g.fillRect(r() * 256, r() * 256, 2, 2 + r() * 3); }
  return mkTex(c);
}
// patchwork farmland
export function fieldTex(seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = R0(seed);
  const cols = ['#9cbf5e', '#b9c46a', '#7fa64e', '#d6c27a', '#a8b85c', '#8fb15a', '#c9b56e'];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const col = cols[Math.floor(r() * cols.length)]; g.fillStyle = col; g.fillRect(i * 64, j * 64, 64, 64);
    g.strokeStyle = 'rgba(70,90,30,0.3)'; g.lineWidth = 2; const vert = r() < 0.5; for (let k = 0; k < 8; k++) { g.beginPath(); if (vert) { g.moveTo(i * 64 + k * 8, j * 64); g.lineTo(i * 64 + k * 8, j * 64 + 64); } else { g.moveTo(i * 64, j * 64 + k * 8); g.lineTo(i * 64 + 64, j * 64 + k * 8); } g.stroke(); } }
  g.strokeStyle = '#6f8a3a'; g.lineWidth = 4; for (let k = 0; k <= 512; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  return mkTex(c);
}
// gravel path
export function gravelTex(seed = 11) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 3000; k++) { { const v = r(); g.fillStyle = `rgba(${150 + v * 90 | 0},${138 + v * 80 | 0},${112 + v * 70 | 0},0.7)`; } g.fillRect(r() * 256, r() * 256, 2 + r() * 2, 2 + r() * 2); }
  return mkTex(c);
}
// terracotta roof tiles (rows)
export function tileTex(seed = 13) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#b4583a'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 12) { g.fillStyle = 'rgba(70,25,10,0.45)'; g.fillRect(0, y, 128, 3);
    for (let x = (y / 12) % 2 ? 6 : 0; x < 128; x += 12) { g.fillStyle = `rgba(${200 + r() * 40},${100 + r() * 40},${70 + r() * 20},0.55)`; g.fillRect(x + 2, y + 4, 7, 7); } }
  return mkTex(c);
}
// doormat with WELCOME
export function matTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), r = R0(17);
  g.fillStyle = '#7a4a2a'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#f2c14e'; g.lineWidth = 14; g.strokeRect(18, 18, 476, 220);
  for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(40,20,10,${r() * 0.25})`; g.fillRect(r() * 512, r() * 256, 2, 2); }
  g.fillStyle = '#ffe9b0'; g.font = '800 92px "Poppins"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WELCOME', 256, 134);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
