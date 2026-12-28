// Kandovan helpers. withFollow / placeHud / avoidBand / checkLabels / inst / setInst copied from glenfinnan-viaduct/lib.js.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look}; plus post-apply hooks (run after the camera is placed) ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- HUD: keep an overlay sprite at a fixed screen spot (NDC sx, sy), height = frac of frame height ----------
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// Keep a world-anchored sprite out of the caption band (fraction 0..1 from the top). Moves it along camera-up.
export function avoidBand(cam, s, b0 = 0.39, b1 = 0.61) {
  if (!s.visible) return;
  cam.updateMatrixWorld();
  cam.getWorldDirection(_f); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const v = s.position.clone(); if (s.parent) s.parent.localToWorld(v);
  const d = v.clone().sub(cam.position).dot(_f); if (d <= 0.5) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const p = v.clone().project(cam); const cy = (1 - p.y) / 2;
  const hFrac = s.scale.y / (2 * half);
  const top = cy - (1 - s.center.y) * hFrac, bot = cy + s.center.y * hFrac;
  if (bot < b0 || top > b1) return;
  const mid = (top + bot) / 2;
  const dy = mid < 0.5 ? b0 - bot : b1 - top;
  const wv = _u.clone().multiplyScalar(-dy * 2 * half);
  if (s.parent) { const w = v.add(wv); s.position.copy(s.parent.worldToLocal(w)); } else s.position.add(wv);
}

// Debug: report overlay sprites that enter the caption band (42-58% of frame height) or overlap each other.
export function checkLabels(scene, camera, update, director, t0, t1, step = 0.2) {
  const issues = new Map(), add = (k, t) => { if (!issues.has(k)) issues.set(k, []); issues.get(k).push(Math.round(t * 10) / 10); };
  const v = new THREE.Vector3(), f = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let t = t0; t < t1; t += step) {
    update(t); director.apply(t); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
    camera.getWorldDirection(f);
    const boxes = [];
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      const d = wp.clone().sub(camera.position).dot(f); if (d <= camera.near) { add(`behind:${o.name || '?'}`, t); return; }
      v.copy(wp).project(camera); sc.setFromMatrixScale(o.matrixWorld);
      const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const hN = sc.y / (d * th), wN = sc.x / (d * th);
      const b = v.y - o.center.y * hN, tp = v.y + (1 - o.center.y) * hN, l = v.x - o.center.x * wN, rr = v.x + (1 - o.center.x) * wN;
      if (rr < -1 || l > 1 || tp < -1 || b > 1) { add(`offscreen:${o.name || '?'}`, t); return; }
      if (tp > 1 || b < -1 || l < -1 || rr > 1) add(`edge:${o.name || '?'}`, t);
      const name = o.name || '?';
      if (b < 0.16 && tp > -0.16) add(`band:${name}`, t);
      boxes.push({ name, b, tp, l, rr, h: hN });
    });
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const A = boxes[i], B = boxes[j];
      const xo = A.l < B.rr && B.l < A.rr, gap = Math.max(A.b - B.tp, B.b - A.tp);
      if (xo && gap < Math.min(A.h, B.h)) add(`gap:${A.name}/${B.name}`, t);
    }
  }
  for (const [k, ts] of issues) console.error(`LABELCHECK ${k} at ${ts[0]}..${ts[ts.length - 1]} (${ts.length} samples)`);
  if (!issues.size) console.error('LABELCHECK ok');
}

// ---------- instanced meshes: list of {p, s, r?, rx?, rz?, c?} ----------
const _o = new THREE.Object3D();
export function inst(parent, material, list, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const c = new THREE.Color();
  list.forEach((o, i) => {
    _o.position.set(...o.p); _o.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    if (o.c != null) m.setColorAt(i, c.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function setInst(m, i, p, s, r = 0, rx = 0, rz = 0) {
  _o.position.set(p[0], p[1], p[2]); _o.rotation.set(rx, r, rz); _o.scale.set(s[0], s[1], s[2]); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
}


const rnd = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

// Volcanic tuff: warm grey-tan with horizontal ash bands, pumice speckles and vertical rain runnels.
export function tuffTexture(base = '#b9a48c', seed = 3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const r = rnd(seed);
  for (let y = 0; y < 256; y += 6 + r() * 14) { g.fillStyle = r() > 0.5 ? 'rgba(120,100,82,0.28)' : 'rgba(235,220,195,0.25)'; g.fillRect(0, y, 256, 2 + r() * 6); }
  for (let n = 0; n < 50; n++) { const x = r() * 256, y = r() * 256, l = 20 + r() * 70; g.strokeStyle = 'rgba(90,72,58,0.35)'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + l); g.stroke(); }
  for (let n = 0; n < 900; n++) { g.fillStyle = n % 3 ? 'rgba(80,62,50,0.45)' : 'rgba(250,240,220,0.6)'; const s = 1 + r() * 2.5; g.fillRect(r() * 256, r() * 256, s, s); }
  return texOf(c);
}
// Cut-rock section (lighter, chisel marks)
export function cutTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#d9c7a8'; g.fillRect(0, 0, 128, 128);
  const r = rnd(17);
  for (let n = 0; n < 90; n++) { g.strokeStyle = 'rgba(140,115,90,0.4)'; g.lineWidth = 1.5; const x = r() * 128, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 8, y + 3 + r() * 5); g.stroke(); }
  for (let n = 0; n < 400; n++) { g.fillStyle = n % 2 ? 'rgba(110,90,70,0.4)' : 'rgba(255,248,232,0.5)'; g.fillRect(r() * 128, r() * 128, 2, 2); }
  return texOf(c);
}
// Plastered interior
export function plasterTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#eadcc2'; g.fillRect(0, 0, 64, 64);
  const r = rnd(5); for (let n = 0; n < 80; n++) { g.fillStyle = 'rgba(190,165,130,0.3)'; g.fillRect(r() * 64, r() * 64, 3, 2); }
  return texOf(c);
}
// Valley ground: dry grass and dust
export function groundTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#b7a67e'; g.fillRect(0, 0, 256, 256);
  const r = rnd(9);
  for (let n = 0; n < 80; n++) { const x = r() * 256, y = r() * 256, rr = 10 + r() * 30; g.fillStyle = ['rgba(140,150,90,0.35)', 'rgba(215,200,165,0.35)', 'rgba(150,125,95,0.3)'][n % 3]; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rr, rr * 0.6, r() * 3, 0, 7); g.fill(); } }
  for (let n = 0; n < 1200; n++) { g.fillStyle = n % 2 ? 'rgba(95,100,60,0.5)' : 'rgba(240,228,200,0.5)'; g.fillRect(r() * 256, r() * 256, 2, 2); }
  return texOf(c);
}

// Cone radius profile: f(v) for v = y/H in 0..1, with gentle bulges and a rounded tip.
export function coneProfile(seed = 1, pow = 0.8) {
  const r = rnd(seed * 97 + 13), a = r() * 6, b = 0.03 + r() * 0.05;
  return v => { const base = Math.pow(Math.max(0, 1 - v), pow); const tip = v > 0.9 ? Math.sqrt(Math.max(0, 1 - ((v - 0.9) / 0.1) ** 2)) * 0.12 : 0; return Math.max(base * (1 + b * Math.sin(v * 11 + a)), tip * (v > 0.9 ? 1 : 0)); };
}
export function coneGeometry(prof, R, H, seg = 20, rows = 18, jit = 0.06) {
  const pts = [new THREE.Vector2(R * 1.08, -1.0)];
  for (let k = 0; k <= rows; k++) { const v = k / rows * 0.985; pts.push(new THREE.Vector2(Math.max(0.05, R * prof(v)), v * H)); }
  pts.push(new THREE.Vector2(0.001, H));
  const g = new THREE.LatheGeometry(pts, seg);
  // per-vertex angular jitter for a rough, eroded look (kept small so carved details sit on the surface)
  const p = g.attributes.position, r = rnd(Math.round(R * 100 + H * 7));
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0.1 || y > H * 0.97) continue; const k = 1 + (r() - 0.5) * jit; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals();
  return g;
}

export function sheep(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const wool = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), kit.mat(0xf2ede2)); wool.scale.set(1.35, 0.9, 0.95); wool.position.y = 0.62; wool.castShadow = true; g.add(wool);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.24), kit.mat(0x3a302a)); head.position.set(0.58, 0.78, 0); g.add(head);
  for (const [dx, dz] of [[0.3, 0.18], [0.3, -0.18], [-0.3, 0.18], [-0.3, -0.18]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.08), kit.mat(0x3a302a)); l.position.set(dx, 0.19, dz); g.add(l); }
  g.userData.head = head; g.scale.setScalar(s); return g;
}
export function donkey(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const grey = kit.mat(0x8b8078), dark = kit.mat(0x3a302a);
  kit.box(g, [1.2, 0.55, 0.5], 0, [0, 0.75, 0], { material: grey });
  const neck = kit.box(g, [0.3, 0.6, 0.28], 0, [0.6, 1.05, 0], { material: grey }); neck.rotation.z = -0.5;
  kit.box(g, [0.5, 0.28, 0.3], 0, [0.9, 1.3, 0], { material: grey });
  for (const s of [1, -1]) { const e = kit.box(g, [0.08, 0.32, 0.08], 0, [0.78, 1.5, 0.1 * s], { material: dark }); e.rotation.x = 0.2 * s; }
  kit.box(g, [0.7, 0.35, 0.8], 0, [-0.1, 1.0, 0], { material: kit.mat(0xb04a3a) });
  const legs = [];
  for (const [dx, dz] of [[0.45, 0.18], [0.45, -0.18], [-0.45, 0.18], [-0.45, -0.18]]) { const l = new THREE.Group(); l.position.set(dx, 0.5, dz); g.add(l); kit.box(l, [0.1, 0.5, 0.1], 0, [0, -0.5, 0], { material: dark }); legs.push(l); }
  g.userData.walk = (t, on = true) => legs.forEach((l, k) => (l.rotation.z = on ? Math.sin(t * 9 + k * 1.6) * 0.45 : 0));
  return g;
}
export function poplar(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 5), kit.mat(0x7a5e44)); t.position.y = 0.8; g.add(t);
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 6, 7), kit.mat(0x7f9f4a)); c.position.y = 4.4; c.castShadow = true; g.add(c);
  return g;
}
