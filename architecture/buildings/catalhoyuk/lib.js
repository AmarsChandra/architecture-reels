// Catalhoyuk helpers. instBoxes / puffs / folk copied from skara-brae/lib.js; withFollow + placeHud from plougastel-bridge/lib.js;
// mud-brick and plaster textures and the rooftop town generator are new.
import * as THREE from 'three';

export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}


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

export function folk(kit, parent, tunic = 0x8a6a48, seed = 0, { skin = 0xc98d62, hair = 0x4a3020, legsC = 0x5a4a3a } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.74, 0.17], legsC, [0, -0.76, 0]); kit.box(piv, [0.24, 0.1, 0.18], 0x4a3626, [0.03, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.78, 0.48], tunic, [0, 0.62, 0]);
  kit.box(body, [0.46, 0.08, 0.52], 0x5a3e26, [0, 0.82, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.58, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(hair)); hairM.position.set(-0.02, 0.02, 0); hairM.rotation.z = 0.35; headG.add(hairM);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), kit.mat(0x1a1a1a)); e.position.set(0.145, 0.03, 0.06 * s); headG.add(e); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.32, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.6, 0.14], tunic, [0, -0.6, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05; body.rotation.z = 0; body.position.x = 0;
  };
  return g;
}

// Follow shots: fn(t, u) -> {pos, look}; fov + punches honoured (from plougastel-bridge/lib.js)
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

// ---------- canvas textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
const R0 = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// sun-dried mud bricks in running bond with dark mortar
export function brickTexture(seed = 4, base = [176, 136, 94]) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = R0(seed);
  g.fillStyle = '#6a4c32'; g.fillRect(0, 0, 256, 256);
  const bh = 256 / 8, bw = 256 / 4;
  for (let row = 0; row < 8; row++) for (let k = -1; k < 5; k++) {
    const x = k * bw + (row % 2) * bw / 2, y = row * bh, v = (R() - 0.5) * 34;
    g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.9},${base[2] + v * 0.8})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    for (let n = 0; n < 6; n++) { g.fillStyle = `rgba(${90 + R() * 40},${60 + R() * 30},${30 + R() * 20},0.35)`; g.fillRect(x + 4 + R() * (bw - 12), y + 4 + R() * (bh - 10), 2 + R() * 6, 1 + R() * 2); }
    g.fillStyle = 'rgba(255,235,200,0.18)'; g.fillRect(x + 3, y + 3, bw - 6, 3);
  }
  return mkTex(c);
}
// mud plaster with straw flecks (roofs, interior)
export function plasterTexture(seed = 9, base = '#d2b88f', fleck = [120, 90, 50]) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 70; k++) { g.fillStyle = `rgba(${fleck[0] + R() * 60},${fleck[1] + R() * 50},${fleck[2] + R() * 40},${0.1 + R() * 0.15})`; g.beginPath(); g.arc(R() * 256, R() * 256, 8 + R() * 26, 0, 7); g.fill(); }
  for (let k = 0; k < 500; k++) { g.strokeStyle = `rgba(${200 + R() * 50},${170 + R() * 50},${90 + R() * 40},0.7)`; g.lineWidth = 1.2; const x = R() * 256, y = R() * 256, a = R() * 6.28, l = 3 + R() * 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(70,50,30,${0.2 + R() * 0.3})`; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  return mkTex(c);
}
// dry grassland with reed tufts and earth patches
export function plainTexture(seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = R0(seed);
  g.fillStyle = '#a5a467'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 90; k++) { const e = R() > 0.5; g.fillStyle = e ? `rgba(${150 + R() * 40},${120 + R() * 30},${80 + R() * 20},0.35)` : `rgba(${100 + R() * 40},${130 + R() * 40},${60 + R() * 20},0.35)`; g.beginPath(); g.arc(R() * 256, R() * 256, 8 + R() * 24, 0, 7); g.fill(); }
  for (let k = 0; k < 1200; k++) { g.strokeStyle = `rgba(${90 + R() * 90},${100 + R() * 70},${40 + R() * 40},0.75)`; g.lineWidth = 1; const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 5); g.stroke(); }
  return mkTex(c);
}

// ---------- the rooftop town on its mound ----------
export const CELL = 5.6, TOWN_R = 104;
export const moundH = (x, z) => { const r = Math.hypot(x, z) / 122; return r >= 1 ? 0 : 20 * Math.pow(1 - r * r, 1.25); };
const hash = (a, b, s = 0) => { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// cells: {i,j,x,z,roof,open,hx,hz,ladder}
export function townCells(overrides = {}) {
  const cells = new Map();
  for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) {
    const x = i * CELL, z = j * CELL, r = Math.hypot(x, z);
    if (r > TOWN_R + 6 * Math.sin(Math.atan2(z, x) * 3 + 1) + 4 * Math.sin(Math.atan2(z, x) * 7)) continue;
    const H = moundH(x, z), base = Math.round(H / 0.9) * 0.9;
    const c = { i, j, x, z, roof: base + 3.0 + (hash(i, j, 1) < 0.22 ? 0.9 : 0), open: hash(i, j, 2) < 0.06 && r > 12,
      hx: hash(i, j, 3) < 0.5 ? -1.2 : 1.2, hz: hash(i, j, 4) < 0.5 ? -1.2 : 1.2, ladder: hash(i, j, 5) < 0.75, clutter: hash(i, j, 6) };
    Object.assign(c, overrides[i + ',' + j] || {});
    cells.set(i + ',' + j, c);
  }
  return cells;
}
export function cellAt(cells, x, z) { return cells.get(Math.round(x / CELL) + ',' + Math.round(z / CELL)); }
// highest solid point within radius rad of (x,z): roofs, ladder tops, terrain
export function topAt(cells, x, z, rad = 1) {
  let h = moundH(x, z);
  for (const [dx, dz] of [[0, 0], [rad, 0], [-rad, 0], [0, rad], [0, -rad], [rad, rad], [-rad, -rad], [rad, -rad], [-rad, rad]]) {
    const c = cellAt(cells, x + dx, z + dz); if (!c || c.open) continue;
    let y = c.roof + 0.3;
    if (c.ladder && Math.hypot(x + dx - c.x - c.hx, z + dz - c.z - c.hz) < 1.2) y += 1.6;
    if (c.clutter > 0.55 && Math.hypot(x + dx - c.x + c.hx, z + dz - c.z + c.hz) < 1.6) y += 1.3;
    h = Math.max(h, y);
  }
  return h;
}
