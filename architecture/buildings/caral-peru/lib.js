// Caral helpers. instBoxes / puffs / folk / withFollow / placeHud copied from catalhoyuk/lib.js;
// dryStoneTex adapted from cinque-terre/lib.js; world-UV boxes, desert, reed-net and plaster textures are new.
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
// irregular fieldstone courses with dark clay joints
export function dryStoneTex(seed = 3, base = [196, 172, 136]) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#4e3e2e'; g.fillRect(0, 0, 256, 256);
  let y = 0;
  while (y < 256) {
    const h = 20 + r() * 18; let x = -r() * 30;
    while (x < 256) {
      const w = 22 + r() * 40, v = (r() - 0.5) * 60;
      g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v * 0.95 | 0},${base[2] + v * 0.8 | 0})`;
      g.beginPath(); g.roundRect(x + 2.5, y + 2.5, w - 5, Math.min(h, 256 - y) - 5, 7); g.fill();
      g.fillStyle = 'rgba(255,250,235,0.22)'; g.fillRect(x + 6, y + 4, w - 14, 3);
      g.fillStyle = 'rgba(40,30,20,0.25)'; g.fillRect(x + 4, y + h - 8, w - 9, 3);
      x += w;
    }
    y += h;
  }
  return mkTex(c);
}
// desert gravel and sand
export function desertTex(seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#d6bd92'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${170 + r() * 50},${135 + r() * 40},${90 + r() * 30},0.3)`; g.beginPath(); g.arc(r() * 512, r() * 512, 20 + r() * 50, 0, 7); g.fill(); }
  for (let i = 0; i < 4200; i++) { const d = r(); g.fillStyle = d < 0.45 ? `rgba(110,84,56,${0.3 + r() * 0.4})` : d < 0.8 ? `rgba(255,246,222,${0.3 + r() * 0.4})` : `rgba(150,140,130,${0.4 + r() * 0.4})`; const z = 1 + r() * 4; g.fillRect(r() * 512, r() * 512, z, z); }
  for (let i = 0; i < 180; i++) { const x = r() * 512, y = r() * 512, s = 3 + r() * 6; g.fillStyle = `rgb(${120 + r() * 60},${105 + r() * 50},${85 + r() * 40})`; g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(60,40,25,0.35)'; g.fillRect(x - s, y + s * 0.5, s * 2, 2); }
  return mkTex(c);
}
// plaster with light streaks (terrace tops, stairs)
export function plasterTex(seed = 9, base = '#e4d2ae') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${150 + r() * 60},${120 + r() * 50},${80 + r() * 40},${0.12 + r() * 0.12})`; g.beginPath(); g.arc(r() * 256, r() * 256, 8 + r() * 24, 0, 7); g.fill(); }
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(90,70,45,${0.15 + r() * 0.25})`; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
  return mkTex(c);
}
// woven reed net with stones showing through (shicra bag skin)
export function netTex(seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#6b6258'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { const x = r() * 256, y = r() * 256, s = 10 + r() * 16; g.fillStyle = `rgb(${130 + r() * 70 | 0},${120 + r() * 60 | 0},${105 + r() * 50 | 0})`; g.beginPath(); g.ellipse(x, y, s, s * 0.75, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = '#c9a45e'; g.lineWidth = 7;
  for (let k = -256; k < 512; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke(); }
  g.strokeStyle = 'rgba(110,80,40,0.8)'; g.lineWidth = 2;
  for (let k = -256; k < 512; k += 32) { g.beginPath(); g.moveTo(k + 3, 0); g.lineTo(k + 259, 256); g.stroke(); }
  return mkTex(c);
}
// green irrigated fields
export function fieldTex(seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#7fa34e', '#94b35a', '#6c9444', '#a9b768', '#86a85a'][Math.floor(r() * 5)]; g.fillRect(i * 64, j * 64, 64, 64);
    g.strokeStyle = 'rgba(60,80,30,0.35)'; g.lineWidth = 2; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(i * 64, j * 64 + k * 8); g.lineTo(i * 64 + 64, j * 64 + k * 8); g.stroke(); } }
  g.strokeStyle = '#5a4a30'; g.lineWidth = 3; for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
  return mkTex(c);
}

// ---------- stepped platform mound ----------
// tiers: list of {w, d, h}; returns {group, tiers:[mesh], top}. Front (stair) faces +z.
export function steppedMound(parent, { w, d, tiers = 5, h = 4, inset = 5, stoneMat, topMat, stairW = 0, stairMat, riserMat }) {
  const g = new THREE.Group(); parent.add(g);
  const meshes = []; let y = 0;
  for (let k = 0; k < tiers; k++) {
    const tw = w - 2 * inset * k, td = d - 2 * inset * k;
    if (tw < 4 || td < 4) break;
    const m = new THREE.Mesh(wgeo(tw, h, td, 4), [stoneMat, stoneMat, topMat, topMat, stoneMat, stoneMat]);
    m.position.set(0, y + h / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m); meshes.push(m); y += h;
  }
  const stairs = [];
  if (stairW > 0) {   // a straight flight up the front whose nosing line touches every terrace edge
    const n = Math.round(y / 0.5), z0 = d / 2 + inset, run = 0.5 * inset / h;
    for (let s = 0; s < n; s++) { const hh = (s + 1) * 0.5, zz = z0 - (s + 0.5) * run;
      const m = new THREE.Mesh(wgeo(stairW, hh, run + 0.02, 4), [stairMat, stairMat, stairMat, stairMat, riserMat || stairMat, stairMat]); m.position.set(0, hh / 2, zz); m.receiveShadow = true; m.castShadow = true; g.add(m); stairs.push(m); }
  }
  g.userData = { meshes, stairs, height: y };
  return g;
}
