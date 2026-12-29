// Kanazawa museum helpers: follow shots, camera-locked HUD, aimAt, instanced boxes, people, textures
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
// mown lawn: stripes + blades + clover dots (high-frequency detail for low shots)
export function lawnTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(17);
  g.fillStyle = '#7fb35a'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 64) { g.fillStyle = 'rgba(255,255,220,0.10)'; g.fillRect(x, 0, 32, 256); }
  for (let k = 0; k < 2600; k++) { const v = R(); g.strokeStyle = v < 0.45 ? `rgba(60,110,40,${0.5 + R() * 0.4})` : v < 0.85 ? `rgba(170,215,110,${0.45 + R() * 0.4})` : 'rgba(230,240,190,0.6)'; g.lineWidth = 1 + R(); const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 5); g.stroke(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(R() * 256, R() * 256, 1.4, 0, 6.3); g.fill(); }
  return mkTex(c);
}
// pale stone paving with joints and speckle
export function pavingTexture(base = '#d9d5cc', seed = 5) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 64) { const v = (R() - 0.5) * 24; g.fillStyle = `rgba(${v > 0 ? '255,255,255' : '90,85,75'},${Math.abs(v) / 60})`; g.fillRect(x + ((y / 32) % 2) * 32, y, 64, 32); }
  for (let k = 0; k < 1500; k++) { const v = 120 + R() * 110 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.45)`; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  g.strokeStyle = 'rgba(80,75,65,0.55)'; g.lineWidth = 2;
  for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); for (let x = ((y / 32) % 2) * 32; x < 256; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
  return mkTex(c);
}
// asphalt with lane dashes along v (texture runs along the road's length on the y axis)
export function roadTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'), R = R0(9);
  g.fillStyle = '#5b5e63'; g.fillRect(0, 0, 128, 256);
  for (let k = 0; k < 1600; k++) { const v = 60 + R() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},0.6)`; g.fillRect(R() * 128, R() * 256, 2, 2); }
  g.fillStyle = '#f4f1e6'; g.fillRect(62, 0, 4, 120); g.fillRect(6, 0, 3, 256); g.fillRect(119, 0, 3, 256);
  return mkTex(c);
}
// white wall / roof panels with faint seams (so white surfaces still show motion)
export function panelTexture(base = '#f6f6f2', seam = 'rgba(120,125,130,0.35)', cols = 4, rows = 2, seed = 3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${R() < 0.5 ? '160,160,150' : '255,255,255'},${0.05 + R() * 0.08})`; g.fillRect(R() * 256, R() * 256, 20 + R() * 60, 10 + R() * 40); }
  g.strokeStyle = seam; g.lineWidth = 3;
  for (let i = 0; i <= cols; i++) { const x = i * 256 / cols; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let j = 0; j <= rows; j++) { const y = j * 256 / rows; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  return mkTex(c);
}
// rippling pool surface seen from below/above (animated by offsetting)
export function rippleTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(21);
  g.fillStyle = '#5fc0e0'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(235,255,255,0.75)'; g.lineWidth = 3;
  for (let k = 0; k < 70; k++) { const x = R() * 256, y = R() * 256, r = 8 + R() * 22; g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r / 2, y - r / 2, x + r / 2, y + r / 2, x + r, y); g.stroke(); }
  for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(20,90,140,0.25)'; g.beginPath(); g.ellipse(R() * 256, R() * 256, 10 + R() * 20, 5 + R() * 9, R() * 3, 0, 6.3); g.fill(); }
  return mkTex(c);
}
// bookshelf front
export function booksTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), R = R0(4);
  g.fillStyle = '#e9e4da'; g.fillRect(0, 0, 256, 128);
  for (let row = 0; row < 4; row++) { let x = 2; while (x < 254) { const w = 4 + R() * 7; g.fillStyle = ['#d45a4a', '#3f6fa8', '#e2b34a', '#4f9a6a', '#7a5aa0', '#2e3440', '#e88a5a'][R() * 7 | 0]; g.fillRect(x, row * 32 + 4 + R() * 5, w - 1, 26); x += w; } g.fillStyle = '#bfb6a6'; g.fillRect(0, row * 32 + 30, 256, 2); }
  return mkTex(c);
}
