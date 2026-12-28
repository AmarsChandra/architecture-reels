// Mousa Broch helpers. withFollow / screenPlace / toScreen / inst copied from isfahan-pigeon-towers/lib.js;
// instBoxes / folk / sheep / grassTexture copied from skara-brae/lib.js. Dry-stone texture, longship,
// roundhouse and storm petrel are new.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in units of the half frame WIDTH (frame top is oy = 16/9).
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y]; }

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// Iron Age islander in a wool tunic; faces +X. userData.walk(t, on), arms, legs, body, head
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
export function sheep(kit, parent, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), kit.mat(0xe8e0d0)); b.scale.set(1.3, 0.9, 0.9); b.position.y = 0.58; b.castShadow = true; g.add(b);
  const head = kit.box(g, [0.26, 0.24, 0.2], 0x3a3028, [0.55, 0.6, 0]);
  const legs = [];
  for (const [dx, dz] of [[0.25, 0.14], [0.25, -0.14], [-0.25, 0.14], [-0.25, -0.14]]) { const p = new THREE.Group(); p.position.set(dx, 0.4, dz); g.add(p); kit.box(p, [0.08, 0.4, 0.08], 0x3a3028, [0, -0.4, 0]); legs.push(p); }
  g.userData.walk = (t, k = 1) => { legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 7 + seed + (i % 2 ? Math.PI : 0)) * 0.4)); head.position.y = 0.6 - (1 - k) * 0.25 + Math.sin(t * 2 + seed) * 0.03; };
  return g;
}

// ---------- canvas textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
export function grassTexture(seed = 3, base = '#7fa25a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${60 + R() * 60},${110 + R() * 50},${40 + R() * 30},${0.2 + R() * 0.25})`; g.beginPath(); g.arc(R() * 256, R() * 256, 6 + R() * 20, 0, 7); g.fill(); }
  for (let k = 0; k < 1400; k++) { g.strokeStyle = `rgba(${40 + R() * 90},${90 + R() * 80},${30 + R() * 40},0.7)`; g.lineWidth = 1; const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 5); g.stroke(); }
  return mkTex(c);
}
// Dry-stone courses of thin flat slabs with dark gaps (one tile ~ 1.2 m wide x 0.9 m high)
export function dryStoneTexture(seed = 7, tone = [138, 128, 114]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = '#2e2924'; g.fillRect(0, 0, 256, 192);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let y = 0;
  while (y < 192) {
    const h = 9 + R() * 14; let x = -R() * 40;
    while (x < 256) {
      const w = 26 + R() * 70, v = (R() - 0.5) * 40;
      const col = `rgb(${tone[0] + v + R() * 12},${tone[1] + v + R() * 10},${tone[2] + v})`;
      for (const dx of [0, 256, -256]) { g.fillStyle = col; g.fillRect(x + dx + 1.5, y + 1.5, w - 3, Math.min(h, 192 - y) - 3); g.fillStyle = 'rgba(255,248,230,0.16)'; g.fillRect(x + dx + 1.5, y + 1.5, w - 3, 2); }
      x += w;
    }
    y += h;
  }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(210,205,120,${0.12 + R() * 0.15})`; g.beginPath(); g.arc(R() * 256, R() * 192, 2 + R() * 6, 0, 7); g.fill(); } // lichen
  return mkTex(c);
}
// shingle / slab beach
export function beachTexture(seed = 11) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#8f877a'; g.fillRect(0, 0, 256, 256);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 500; k++) { const v = 90 + R() * 80; g.fillStyle = `rgb(${v + 10},${v + 4},${v - 8})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 3 + R() * 9, 2 + R() * 5, R() * 3, 0, 7); g.fill(); }
  return mkTex(c);
}

// ---------- props ----------
// Norse ship, bow toward +X. userData.oars, sail
export function longship(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const wood = kit.mat(0x6e4a2c), dark = kit.mat(0x4a3020);
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 11, 14, 1, true, 0, Math.PI), kit.mat(0x6e4a2c, { unique: true }));
  hull.material.side = THREE.DoubleSide; hull.rotation.z = -Math.PI / 2; hull.scale.set(1, 1, 0.75); hull.position.y = 1.05; hull.castShadow = true; g.add(hull);
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 6), wood); p.position.set(s * 5.9, 1.6, 0); p.rotation.z = -s * 0.5; p.castShadow = true; g.add(p); }
  kit.box(g, [10.4, 0.1, 1.5], 0, [0, 0.95, 0], { material: dark });
  const mast = kit.box(g, [0.18, 6, 0.18], 0, [0, 1, 0], { material: dark });
  const sail = new THREE.Group(); sail.position.set(0, 4.6, 0); g.add(sail);
  // vertical stripes (red / cream), no crosses
  for (let k = 0; k < 6; k++) kit.box(sail, [0.06, 3.2, 0.7], k % 2 ? 0xe8dcc0 : 0xb8402e, [0, -1.6, -2.1 + k * 0.7 + 0.35]);
  kit.box(sail, [0.12, 0.12, 4.6], 0, [0, 0.05, 0], { material: dark });
  const shields = [];
  for (let k = 0; k < 7; k++) for (const s of [1, -1]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10), kit.mat(k % 2 ? 0xe2c76a : 0x3f6f9a)); sh.rotation.x = Math.PI / 2; sh.position.set(-3.6 + k * 1.2, 1.3, s * 0.86); g.add(sh); shields.push(sh); }
  const oars = [];
  for (let k = 0; k < 5; k++) for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(-3 + k * 1.5, 1.1, s * 0.8); g.add(piv); const o = kit.box(piv, [0.08, 0.08, 2.6], 0, [0, 0, s * 1.3], { material: wood, center: true }); piv.userData.s = s; oars.push(piv); }
  g.userData = { sail, oars, row(t, on = true) { oars.forEach((o, i) => { o.rotation.y = on ? Math.sin(t * 3) * 0.4 * o.userData.s : 0; o.rotation.x = on ? Math.cos(t * 3) * 0.2 * o.userData.s - 0.25 * o.userData.s : -0.25 * o.userData.s; }); } };
  return g;
}
// Iron Age roundhouse: low stone ring + conical turf/straw roof
export function roundhouse(kit, parent, [x, z], stoneMat, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.1, 1.4, 20), stoneMat); w.position.y = 0.7; w.castShadow = w.receiveShadow = true; g.add(w);
  const r = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.8, 20), kit.mat(0xb89a5a)); r.position.y = 2.8; r.castShadow = true; g.add(r);
  kit.box(g, [0.3, 1.1, 0.8], 0x1e1a16, [3.0, 0, 0]);
  return g;
}
// European storm petrel head peeking from a gap (faces +Z). Tiny white eye-shine for readability.
export function petrelHead(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), kit.mat(0x22201f)); h.castShadow = true; g.add(h);
  const b = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), kit.mat(0x111111)); b.rotation.x = Math.PI / 2; b.position.set(0, -0.02, 0.15); g.add(b);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 })); e.position.set(0.07 * s, 0.04, 0.1); g.add(e); }
  return g;
}
