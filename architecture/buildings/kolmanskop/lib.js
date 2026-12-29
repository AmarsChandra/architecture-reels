// Kolmanskop helpers: follow shots, camera-locked HUD, aimAt, figures and textures
// (adapted from earlier project helpers; copied, not imported).
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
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

// Follow shots (camera from a function) and a post-camera hook (HUD overlays).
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

// place a sprite at a fixed spot in front of the camera: ox/oy as fractions of the half-frame (+oy = up)
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export const HUD_D = 12;
export function hudPlace(s, cam, ox, oy, D = HUD_D) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
}

// look target so that `target` lands at NDC (ox, oy) when seen from `pos` (fov 50)
const tmpCam = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
export function aimAt(pos, target, ox, oy) {
  const T = new THREE.Vector3(...target), L = T.clone();
  for (let it = 0; it < 6; it++) {
    tmpCam.position.set(...pos); tmpCam.lookAt(L); tmpCam.updateMatrixWorld(); tmpCam.updateProjectionMatrix();
    const p = T.clone().project(tmpCam), half = tmpCam.position.distanceTo(L) * Math.tan(THREE.MathUtils.degToRad(25));
    const rgt = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(tmpCam.matrixWorld, 1);
    L.addScaledVector(rgt, (p.x - ox) * half).addScaledVector(up, (p.y - oy) * half);
  }
  return [L.x, L.y, L.z];
}

// position along a polyline (array of [x,y,z]) at fraction f; also returns total length via along.len(pts)
export function along(pts, f) {
  const L = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); L.push(d); tot += d; }
  let d = Math.min(Math.max(f, 0), 1) * tot;
  for (let i = 0; i < L.length; i++) {
    if (d <= L[i] || i === L.length - 1) { const k = L[i] ? Math.min(1, d / L[i]) : 0; const a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, Math.atan2(b[2] - a[2], b[0] - a[0])]; }
    d -= L[i];
  }
  return pts[pts.length - 1];
}
export const polyLen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0);
// rectangular frustum (hip roof): bottom half-sizes bx,bz at y=0, top half-sizes tx,tz at y=h. uv in metres/4.
export function frustumGeo(bx, bz, tx, tz, h) {
  const pos = [], uv = [];
  const quad = (a, b, c, d, w) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, w, 0, w, 1, 0, 0, w, 1, 0, 1); };
  quad([-bx, 0, bz], [bx, 0, bz], [tx, h, tz], [-tx, h, tz], bx / 2);
  quad([bx, 0, -bz], [-bx, 0, -bz], [-tx, h, -tz], [tx, h, -tz], bx / 2);
  quad([bx, 0, bz], [bx, 0, -bz], [tx, h, -tz], [tx, h, tz], bz / 2);
  quad([-bx, 0, -bz], [-bx, 0, bz], [-tx, h, tz], [-tx, h, -tz], bz / 2);
  quad([-tx, h, tz], [tx, h, tz], [tx, h, -tz], [-tx, h, -tz], 1);
  quad([-bx, 0, -bz], [bx, 0, -bz], [bx, 0, bz], [-bx, 0, bz], 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}
// ---------- people ----------
// foot soldier / townsperson: faces +X. opts {hat, spear, banner}. userData.walk(t, on), userData.arms
export function soldier(kit, parent, [x, y, z] = [0, 0, 0], jacket = 0x3d4a6b, seed = 0, { hat = true, spear = false, banner = null, pants = 0x2a2a2a, skin = 0xd9a77a } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.18, 0.78, 0.18], pants, [0, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.6, 0.5], jacket, [0, 0.76, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(skin)); head.position.y = 1.52; head.castShadow = true; body.add(head);
  if (hat) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.2, 12), kit.mat(0x2b2622)); h.position.y = 1.7; h.castShadow = true; body.add(h); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.3, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.55, 0.14], jacket, [0, -0.55, 0]); arms.push(piv); }
  if (spear) { const sp = kit.box(body, [0.05, 3.0, 0.05], 0x6b4a2c, [0.18, 0.3, -0.36]); kit.box(sp, [0.06, 0.35, 0.06], 0xcfd3d6, [0, 0.5, 0], { center: true }).position.y = 1.65; }
  if (banner != null) {
    const pole = kit.box(body, [0.06, 3.6, 0.06], 0x4a3420, [-0.22, 0.9, 0]);
    const cloth = new THREE.Group(); cloth.position.set(-0.22, 4.3, 0); body.add(cloth);
    kit.box(cloth, [0.04, 1.8, 0.7], banner, [0, -1.9, 0.38]);
    kit.box(cloth, [0.05, 0.05, 0.8], 0x4a3420, [0, -0.1, 0.38]);
    g.userData.cloth = cloth;
  }
  g.userData = { ...g.userData, body, arms, legs, head };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => (a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45));
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
    if (g.userData.cloth) g.userData.cloth.rotation.x = Math.sin(t * 5 + seed) * 0.12;
  };
  return g;
}

// ---------- textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const R0 = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// desert sand / gravel: mottled with pebbles and ripples (high-frequency detail so low shots register motion)
export function sandTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(11);
  g.fillStyle = '#d2a96e'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 90; k++) { g.fillStyle = R() < 0.5 ? `rgba(120,78,42,${0.3 + R() * 0.35})` : `rgba(250,228,185,${0.4 + R() * 0.4})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 10 + R() * 34, 5 + R() * 14, R() * 3, 0, 6.3); g.fill(); }
  g.strokeStyle = 'rgba(110,70,35,0.55)'; g.lineWidth = 3;
  for (let y = 4; y < 256; y += 9 + R() * 6) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3); g.stroke(); }
  for (let k = 0; k < 900; k++) { const v = 50 + R() * 150 | 0; g.fillStyle = `rgb(${v + 40},${v + 15},${v - 10})`; g.fillRect(R() * 256, R() * 256, 2 + R() * 4, 2 + R() * 3); }
  return mkTex(c, 1, 1);
}
// mud plaster over rubble stone: blotchy beige with stone shapes showing through
export function plasterTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(23);
  g.fillStyle = '#e2c597'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 110; k++) { const v = R(); g.fillStyle = v < 0.5 ? `rgba(150,100,60,${0.28 + R() * 0.3})` : `rgba(255,240,210,${0.35 + R() * 0.4})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 6 + R() * 26, 4 + R() * 14, R() * 3, 0, 6.3); g.fill(); }
  g.strokeStyle = 'rgba(95,62,35,0.65)'; g.lineWidth = 3;
  for (let k = 0; k < 55; k++) { const x = R() * 256, y = R() * 256, w = 14 + R() * 22, h = 9 + R() * 12; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, (R() - 0.5) * 0.6, 0, 6.3); g.stroke(); }
  g.strokeStyle = 'rgba(90,60,35,0.5)'; g.lineWidth = 1.5;
  for (let k = 0; k < 20; k++) { const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 20, y + 8 + R() * 20); g.stroke(); }
  return mkTex(c, 1, 1);
}
// rough rubble stone wall (unplastered, for the construction set)
export function rubbleTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(31);
  g.fillStyle = '#8a6a48'; g.fillRect(0, 0, 256, 256);
  for (let y = 0, r = 0; y < 256; y += 22, r++) for (let x = (r % 2) * 14 - 20; x < 256; x += 28 + R() * 10) {
    const v = 150 + R() * 60 | 0; g.fillStyle = `rgb(${v},${v - 25 - (R() * 15 | 0)},${v - 60 - (R() * 15 | 0)})`;
    g.beginPath(); g.ellipse(x + 13, y + 11, 12 + R() * 4, 8 + R() * 3, (R() - 0.5) * 0.5, 0, 6.3); g.fill();
  }
  return mkTex(c, 1, 1);
}
// layered rock for mesas and the hill
export function rockTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(7);
  g.fillStyle = '#b58a5c'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6 + R() * 12) { const v = 150 + R() * 60 | 0; g.fillStyle = `rgb(${v},${v - 35},${v - 75})`; g.fillRect(0, y, 256, 3 + R() * 7); }
  g.strokeStyle = 'rgba(70,45,25,0.5)'; g.lineWidth = 2;
  for (let k = 0; k < 40; k++) { const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 30, y + 10 + R() * 30); g.stroke(); }
  return mkTex(c, 2, 2);
}
// golden barley field (top-down stripes and ears)
export function barleyTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), R = R0(5);
  g.fillStyle = '#d6b45a'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 500; k++) { const v = R(); g.fillStyle = v < 0.4 ? 'rgba(150,115,40,0.6)' : v < 0.8 ? 'rgba(245,220,130,0.7)' : 'rgba(120,130,50,0.5)'; g.fillRect(R() * 128, R() * 128, 1.5, 4 + R() * 6); }
  return mkTex(c, 1, 1);
}

// ---------- Kolmanskop extras ----------
// X-ray screen: a glowing little dinosaur skeleton on a dark teal plate
export function dinoTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  const gr = g.createRadialGradient(256, 256, 40, 256, 256, 340); gr.addColorStop(0, '#1f6a70'); gr.addColorStop(1, '#0a2226');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#d8fbff'; g.fillStyle = '#d8fbff'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = '#7ff4ff'; g.shadowBlur = 18;
  // spine + tail (curve from skull to tail tip)
  g.lineWidth = 14; g.beginPath(); g.moveTo(350, 150); g.quadraticCurveTo(300, 230, 230, 250); g.quadraticCurveTo(140, 265, 60, 330); g.stroke();
  // skull
  g.beginPath(); g.moveTo(330, 120); g.lineTo(430, 118); g.lineTo(445, 150); g.lineTo(400, 165); g.lineTo(345, 170); g.closePath(); g.lineWidth = 10; g.stroke();
  g.beginPath(); g.arc(365, 135, 11, 0, 6.3); g.fill();
  for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(390 + k * 11, 160); g.lineTo(393 + k * 11, 174); g.lineWidth = 5; g.stroke(); }
  // ribs
  g.lineWidth = 7; for (let k = 0; k < 6; k++) { const x = 315 - k * 17, y = 205 + k * 9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + 45, x - 6, y + 70 - k * 4); g.stroke(); }
  // tiny arms
  g.lineWidth = 7; g.beginPath(); g.moveTo(320, 220); g.lineTo(345, 250); g.lineTo(360, 244); g.stroke();
  // legs
  g.lineWidth = 12; for (const [x, s] of [[215, 0], [245, 1]]) { g.beginPath(); g.moveTo(x, 262); g.lineTo(x - 18 + s * 10, 340); g.lineTo(x + 8 + s * 10, 410); g.lineTo(x + 40 + s * 10, 418); g.stroke(); }
  // tail vertebrae ticks
  g.lineWidth = 5; for (let k = 0; k < 7; k++) { const x = 190 - k * 19, y = 262 + k * 10; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 3, y + 10); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// faded pastel wallpaper with a stencilled motif
export function wallpaperTexture(base = '#9fc7d6', motif = 'rgba(255,255,255,0.45)', seed = 3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = motif;
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32 % 2) * 16; x < 256; x += 32) { g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 6, y); g.lineTo(x, y + 7); g.lineTo(x - 6, y); g.closePath(); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; for (let x = 0; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${R() < 0.5 ? '90,70,50' : '255,250,240'},${0.08 + R() * 0.18})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 8 + R() * 40, 6 + R() * 30, R() * 3, 0, 6.3); g.fill(); }
  // peeling patches showing plaster
  for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(230,214,186,0.85)'; g.beginPath(); g.ellipse(R() * 256, R() * 256, 6 + R() * 18, 4 + R() * 12, R() * 3, 0, 6.3); g.fill(); }
  return mkTex(c, 1, 1);
}
// corrugated tin
export function tinTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  for (let x = 0; x < 64; x++) { const v = 150 + Math.sin(x / 64 * Math.PI * 8) * 45 | 0; g.fillStyle = `rgb(${v},${v + 4},${v + 10})`; g.fillRect(x, 0, 1, 64); }
  g.fillStyle = 'rgba(150,80,40,0.35)'; g.fillRect(0, 50, 64, 14);
  return mkTex(c, 2, 1);
}
// glint star sprite texture
export function glintTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(220,245,255,0.9)'); gr.addColorStop(1, 'rgba(200,240,255,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 64, 0, 6.3); g.fill();
  g.fillStyle = '#ffffff'; for (const r of [0, Math.PI / 2]) { g.save(); g.translate(64, 64); g.rotate(r); g.beginPath(); g.moveTo(-62, 0); g.lineTo(0, -5); g.lineTo(62, 0); g.lineTo(0, 5); g.closePath(); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// white stucco (tint it with a pastel colour via material.color)
export function stuccoTexture(seed = 13) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(seed);
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 120; k++) { g.fillStyle = R() < 0.6 ? `rgba(120,100,80,${0.06 + R() * 0.14})` : `rgba(255,255,255,${0.3 + R() * 0.4})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 24, 3 + R() * 14, R() * 3, 0, 6.3); g.fill(); }
  g.strokeStyle = 'rgba(90,70,50,0.35)'; g.lineWidth = 1.5;
  for (let k = 0; k < 16; k++) { const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 24, y + 8 + R() * 24); g.stroke(); }
  g.fillStyle = 'rgba(160,120,80,0.35)'; g.fillRect(0, 236, 256, 20);
  return mkTex(c, 1, 1);
}
