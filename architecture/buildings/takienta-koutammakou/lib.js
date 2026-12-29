// Takienta helpers: follow-camera shots, screen-space overlays, savanna props, people and animals,
// striped earth textures and a simplified tower-house builder. (follow/screenPlace copied from su-nuraxi/lib.js)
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

// Overlay sprite in camera space: ox in -1..1 of half width, oy in the same units (frame top = 16/9), frac = height / frame width.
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

// ---------- savanna props ----------
export function baobab(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const bm = kit.mat(0x8f7b68);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 6, 9), bm); t.position.y = 3; t.castShadow = true; g.add(t);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05, b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 3.2, 6), bm);
    b.position.set(Math.cos(a) * 1.2, 7, Math.sin(a) * 1.2); b.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); b.castShadow = true; g.add(b);
    const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), kit.mat(0x7f9a4a)); l.position.set(Math.cos(a) * 2.4, 8.4, Math.sin(a) * 2.4); l.castShadow = true; g.add(l);
  }
  return g;
}
export function shea(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 3.0, 6), kit.mat(0x5e4a38)); t.position.y = 1.5; t.castShadow = true; g.add(t);
  for (const [dx, dy, dz, r] of [[0, 3.6, 0, 1.8], [1.0, 3.2, 0.4, 1.2], [-0.9, 3.3, -0.5, 1.3]]) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), kit.mat(0x5f8a3c)); c.position.set(dx, dy, dz); c.castShadow = true; g.add(c); }
  return g;
}

// Person in a simple tunic, faces +X. userData.walk(t, on), arms, legs, body
export function folk(kit, parent, tunic = 0x3f6fa8, seed = 0, { skin = 0x6b4630, hair = 0x1c1410, legsC = 0x4a3a2e, wrap = null } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.16, 0.74, 0.16], legsC, [0, -0.76, 0]); kit.box(piv, [0.22, 0.08, 0.16], 0x3a2a1e, [0.03, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.8, 0.48], tunic, [0, 0.6, 0]);
  if (wrap != null) kit.box(body, [0.46, 0.5, 0.52], wrap, [0, 0.42, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.58, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), kit.mat(hair)); headG.add(hairM);
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.32, 0.28 * s); body.add(piv); kit.box(piv, [0.13, 0.6, 0.13], tunic, [0, -0.6, 0]); kit.box(piv, [0.11, 0.11, 0.11], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  // working: both arms forward, pressing / smoothing
  g.userData.work = (t, sp = 6) => {
    legs.forEach(l => (l.rotation.z = 0));
    arms.forEach((a, i) => { a.rotation.z = 1.1 + Math.sin(t * sp + seed + i * 1.6) * 0.35; a.rotation.x = 0; });
    body.position.y = 0;
  };
  return g;
}
export function goat(kit, parent, seed = 0, col = 0xece4d4) {
  const g = new THREE.Group(); parent.add(g);
  const b = kit.box(g, [0.8, 0.38, 0.32], col, [0, 0.42, 0]);
  const head = new THREE.Group(); head.position.set(0.45, 0.72, 0); g.add(head);
  kit.box(head, [0.26, 0.22, 0.2], 0x3a2e24, [0.05, -0.1, 0]);
  for (const s of [1, -1]) { const h = kit.box(head, [0.04, 0.16, 0.04], 0x2a221c, [-0.02, 0.0, 0.06 * s]); h.rotation.z = 0.5; }
  const legs = [];
  for (const [dx, dz] of [[0.3, 0.1], [0.3, -0.1], [-0.3, 0.1], [-0.3, -0.1]]) { const p = new THREE.Group(); p.position.set(dx, 0.42, dz); g.add(p); kit.box(p, [0.07, 0.42, 0.07], 0x3a2e24, [0, -0.42, 0]); legs.push(p); }
  g.userData.walk = (t, k = 1) => { legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 9 + seed + (i % 2 ? Math.PI : 0)) * 0.45)); head.rotation.z = (1 - k) * (-0.5 + Math.sin(t * 2 + seed) * 0.15); };
  g.userData.legs = legs; g.userData.head = head; g.userData.body = b;
  return g;
}
export function cow(kit, parent, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.5, 0.7, 0.62], 0x8a5a3a, [0, 0.75, 0]);
  kit.box(g, [0.4, 0.38, 0.34], 0xe8dcc8, [0.9, 1.0, 0]);
  for (const s of [1, -1]) { const h = kit.box(g, [0.06, 0.3, 0.06], 0xe8dcc8, [0.85, 1.2, 0.18 * s]); h.rotation.x = 0.6 * s; }
  const legs = [];
  for (const [dx, dz] of [[0.55, 0.2], [0.55, -0.2], [-0.55, 0.2], [-0.55, -0.2]]) { const p = new THREE.Group(); p.position.set(dx, 0.75, dz); g.add(p); kit.box(p, [0.12, 0.75, 0.12], 0x5a3a26, [0, -0.75, 0]); legs.push(p); }
  g.userData.walk = (t, k = 1) => legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 5 + seed + (i % 2 ? Math.PI : 0)) * 0.3));
  return g;
}

// ---------- textures ----------
const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
// Earth wall built in courses: `n` horizontal bands per tile (v 0..1), slight wobble, straw flecks.
export function courseTexture(n = 6, base = [176, 112, 72], seed = 3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const h = 256 / n;
  for (let k = 0; k < n; k++) {
    const d = (r() - 0.5) * 18;
    g.fillStyle = `rgb(${base[0] + d},${base[1] + d * 0.7},${base[2] + d * 0.5})`; g.fillRect(0, k * h, 256, h);
    // bulging course edge: darker groove at the bottom of each band, lighter lip at top
    g.fillStyle = 'rgba(60,30,15,0.38)'; g.beginPath(); g.moveTo(0, (k + 1) * h);
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, (k + 1) * h - 4 - Math.sin(x * 0.05 + k) * 2.5);
    g.lineTo(256, (k + 1) * h); g.fill();
    g.fillStyle = 'rgba(255,220,180,0.18)'; g.fillRect(0, k * h, 256, 4);
  }
  for (let q = 0; q < 260; q++) { g.fillStyle = q % 3 ? 'rgba(70,40,20,0.2)' : 'rgba(235,205,130,0.45)'; const x = r() * 256, y = r() * 256; if (q % 3) g.fillRect(x, y, 3, 3); else { g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillRect(0, 0, 8, 1.3); g.restore(); } }
  return texOf(c);
}
// Smooth plaster skin (lighter, faint hand-smoothed arcs)
export function plasterTexture(base = '#b9805a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let q = 0; q < 70; q++) { g.strokeStyle = q % 2 ? 'rgba(255,230,200,0.18)' : 'rgba(110,60,30,0.15)'; g.lineWidth = 6; g.beginPath(); const x = r() * 256, y = r() * 256; g.arc(x, y, 14 + r() * 20, r() * 3, r() * 3 + 1.8); g.stroke(); }
  return texOf(c);
}
export function thatchTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c3a160'; g.fillRect(0, 0, 128, 128);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 380; n++) { const x = r() * 128, y = r() * 128; g.strokeStyle = ['#a8874a', '#d6b878', '#8f7038'][n % 3]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 14 + r() * 18); g.stroke(); }
  return texOf(c);
}
export function groundTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#b98a5a'; g.fillRect(0, 0, 256, 256);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 90; n++) { const x = r() * 256, y = r() * 256, rr = 6 + r() * 26; g.fillStyle = ['rgba(150,110,55,0.35)', 'rgba(150,160,80,0.30)', 'rgba(120,80,40,0.25)'][n % 3]; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rr, rr * 0.7, r() * 3, 0, 7); g.fill(); } }
  for (let n = 0; n < 500; n++) { g.fillStyle = n % 2 ? 'rgba(90,60,30,0.45)' : 'rgba(240,215,170,0.5)'; g.fillRect(r() * 256, r() * 256, 2, 2); }
  return texOf(c);
}

// Cylinder whose texture shows `courses` bands over its height (course ~0.45 m) and tiles around.
export function towerGeo(r, h, seg = 18, rTop = null, open = false) {
  const geo = new THREE.CylinderGeometry(rTop ?? r * 0.94, r, h, seg, 1, open);
  const uv = geo.attributes.uv, rep = Math.max(1, Math.round(2 * Math.PI * r / 2.5)), vrep = h / 2.7;
  for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * rep); uv.setY(i, uv.getY(i) * vrep); }
  geo.translate(0, h / 2, 0); return geo;
}
export function wallGeo(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * w / 2.5); uv.setY(i, uv.getY(i) * h / 2.7); }
  geo.translate(0, h / 2, 0); return geo;
}

// Granary: cylindrical foot + almost spherical belly + conical thatch cap. Base at y=0. Returns {g, belly, cap}
export function granary(kit, parent, mats, s = 1) {
  const g = new THREE.Group(); parent.add(g); g.scale.setScalar(s);
  const foot = new THREE.Mesh(towerGeo(0.55, 0.5, 14), mats.wall); foot.castShadow = foot.receiveShadow = true; g.add(foot);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), mats.wall); belly.scale.set(1, 1.08, 1); belly.position.y = 1.2; belly.castShadow = belly.receiveShadow = true; g.add(belly);
  const cap = new THREE.Group(); cap.position.y = 1.95; g.add(cap);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.1, 14), mats.thatch); cone.position.y = 0.4; cone.castShadow = true; cap.add(cone);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 6), mats.thatchDark); tip.position.y = 1.05; cap.add(tip);
  return { g, belly, cap };
}
// Sleeping room turret with thatch cone
export function turret(kit, parent, mats, s = 1) {
  const g = new THREE.Group(); parent.add(g); g.scale.setScalar(s);
  const w = new THREE.Mesh(towerGeo(0.85, 1.35, 16), mats.wall); w.castShadow = w.receiveShadow = true; g.add(w);
  const door = kit.box(g, [0.1, 0.7, 0.4], 0, [0.82, 0.05, 0], { material: mats.dark });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.25, 16), mats.thatch); cone.position.y = 1.35 + 0.55; cone.castShadow = true; g.add(cone);
  return g;
}

// Simplified takienta for the village. Faces west (-x) with its single door. Returns the group.
export function takienta(kit, parent, [x, z], mats, r, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const n = r() < 0.5 ? 6 : 8, R = 3.6 + r() * 0.8, H = 2.5 + r() * 0.3;
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k + 0.5) / n * Math.PI * 2 + (r() - 0.5) * 0.2, tr = 1.0 + r() * 0.3, px = Math.cos(a) * R, pz = Math.sin(a) * R;
    pts.push([px, pz]);
    const t = new THREE.Mesh(towerGeo(tr, H + 0.2, 14), mats.wall); t.position.set(px, 0, pz); t.castShadow = t.receiveShadow = true; g.add(t);
    const roll = r();
    if (roll < 0.35) { const gr = granary(kit, g, mats, 0.85); gr.g.position.set(px, H + 0.2, pz); }
    else if (roll < 0.6) { const tu = turret(kit, g, mats, 0.85); tu.position.set(px, H + 0.2, pz); tu.rotation.y = -a; }
  }
  for (let k = 0; k < n; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % n], len = Math.hypot(bx - ax, bz - az);
    const w = new THREE.Mesh(wallGeo(len, H - 0.1, 0.35), mats.wall); w.position.set((ax + bx) / 2, 0, (az + bz) / 2); w.rotation.y = -Math.atan2(bz - az, bx - ax); w.castShadow = w.receiveShadow = true; g.add(w);
  }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.22, n * 3), mats.roof); deck.position.y = H - 0.05; deck.receiveShadow = deck.castShadow = true; g.add(deck);
  kit.box(g, [0.1, 1.1, 0.75], 0, [-R * Math.cos(Math.PI / n) - 0.2, 0, 0], { material: mats.dark });
  return g;
}
