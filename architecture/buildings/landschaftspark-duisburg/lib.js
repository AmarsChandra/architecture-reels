// Landschaftspark Duisburg-Nord helpers: follow shots, camera-locked HUD, aimAt, figures and textures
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
// lawn: mottled grass with blades and clover specks (high-frequency detail for motion)
export function grassTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(13);
  g.fillStyle = '#6fa04a'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 120; k++) { g.fillStyle = R() < 0.5 ? `rgba(60,110,40,${0.3 + R() * 0.3})` : `rgba(150,195,95,${0.3 + R() * 0.35})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 8 + R() * 26, 5 + R() * 14, R() * 3, 0, 6.3); g.fill(); }
  for (let k = 0; k < 2200; k++) { const v = R(); g.fillStyle = v < 0.45 ? '#4e8636' : v < 0.85 ? '#9acb6a' : '#d8e8a0'; g.fillRect(R() * 256, R() * 256, 1.5, 3 + R() * 4); }
  return mkTex(c, 1, 1);
}
// snow: white with blue-grey drifts and footprints-free speckle
export function snowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(17);
  g.fillStyle = '#eef2f6'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 90; k++) { g.fillStyle = R() < 0.6 ? `rgba(170,185,210,${0.25 + R() * 0.3})` : `rgba(255,255,255,${0.6})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 10 + R() * 30, 4 + R() * 10, R() * 3, 0, 6.3); g.fill(); }
  for (let k = 0; k < 1500; k++) { const v = 160 + R() * 80 | 0; g.fillStyle = `rgb(${v},${v + 8},${Math.min(255, v + 20)})`; g.fillRect(R() * 256, R() * 256, 2, 2); }
  return mkTex(c, 1, 1);
}
// London stock / red brick
export function brickTexture(base = '#b0573a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(19);
  g.fillStyle = '#d8cdb8'; g.fillRect(0, 0, 256, 256);
  const col = new Array(3).fill(0);
  for (let y = 0, r = 0; y < 256; y += 16, r++) for (let x = (r % 2) * 16 - 32; x < 256; x += 32) {
    const v = R(); g.fillStyle = base; g.globalAlpha = 1; g.fillRect(x + 1.5, y + 1.5, 29, 13);
    g.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.08 + R() * 0.2})` : `rgba(255,230,190,${0.06 + R() * 0.15})`; g.fillRect(x + 1.5, y + 1.5, 29, 13);
  }
  return mkTex(c, 1, 1);
}
// glazing: tinted translucent panes with white glazing bars, metres-based UVs (1 repeat = 1.2 m)
export function glassTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(235,250,255,0.42)'; g.fillRect(0, 0, 128, 128);
  const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.2)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(250,250,245,1)'; g.fillRect(0, 0, 128, 7); g.fillRect(0, 0, 9, 128); g.fillRect(0, 62, 128, 4);
  return mkTex(c, 1, 1);
}
// cast-iron floor grating
export function gratingTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#2b2d30'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#6c7076'; for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 5, 128); for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 6);
  return mkTex(c, 1, 1);
}
// gravel path
export function gravelTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(29);
  g.fillStyle = '#d9cbb0'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2600; k++) { const v = 140 + R() * 100 | 0; g.fillStyle = `rgb(${v},${v - 10},${v - 30})`; g.fillRect(R() * 256, R() * 256, 2 + R() * 3, 2 + R() * 3); }
  return mkTex(c, 1, 1);
}
// soil bed with leaf litter
export function soilTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(31);
  g.fillStyle = '#5a4030'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 900; k++) { const v = R(); g.fillStyle = v < 0.4 ? '#3e2c20' : v < 0.75 ? '#7a5a40' : '#5f8a3a'; g.beginPath(); g.ellipse(R() * 256, R() * 256, 2 + R() * 5, 1 + R() * 3, R() * 3, 0, 6.3); g.fill(); }
  return mkTex(c, 1, 1);
}
// water with ripples
export function waterTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(37);
  g.fillStyle = '#5f9fb8'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(220,240,250,0.55)'; g.lineWidth = 2;
  for (let k = 0; k < 120; k++) { const x = R() * 256, y = R() * 256, w = 10 + R() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 3, x + w, y); g.stroke(); }
  return mkTex(c, 1, 1);
}
// rusty steel: orange-brown with streaks and flakes
export function rustTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(41);
  g.fillStyle = '#8a4a2a'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 160; k++) { g.fillStyle = R() < 0.5 ? `rgba(60,30,20,${0.2 + R() * 0.3})` : `rgba(190,100,50,${0.2 + R() * 0.35})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 22, 3 + R() * 10, R() * 3, 0, 6.3); g.fill(); }
  for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(50,25,15,${0.2 + R() * 0.3})`; g.fillRect(R() * 256, R() * 256, 1.5 + R() * 2, 10 + R() * 40); }
  for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(40,20,10,0.5)'; g.fillRect(0, y, 256, 3); }
  for (let k = 0; k < 300; k++) { g.fillStyle = 'rgba(30,15,10,0.7)'; g.beginPath(); g.arc(R() * 256, R() * 256, 1.5, 0, 6.3); g.fill(); }
  return mkTex(c, 1, 1);
}
// weathered concrete with board marks and stains
export function concreteTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(43);
  g.fillStyle = '#a9a49a'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 21) { g.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.08})`; g.fillRect(0, y, 256, 2); }
  for (let k = 0; k < 90; k++) { g.fillStyle = R() < 0.6 ? `rgba(70,60,50,${0.1 + R() * 0.2})` : `rgba(240,235,225,${0.1 + R() * 0.2})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 6 + R() * 26, 4 + R() * 14, R() * 3, 0, 6.3); g.fill(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(120,70,40,${0.15 + R() * 0.2})`; g.fillRect(R() * 256, R() * 256, 2 + R() * 4, 20 + R() * 50); }
  for (let k = 0; k < 1500; k++) { const v = 120 + R() * 90 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  return mkTex(c, 1, 1);
}
// polluted ground: dark slag with purple-brown stains
export function toxicTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(47);
  g.fillStyle = '#3c3030'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 140; k++) { g.fillStyle = R() < 0.5 ? `rgba(110,60,110,${0.2 + R() * 0.3})` : `rgba(150,120,40,${0.15 + R() * 0.25})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 5 + R() * 24, 3 + R() * 12, R() * 3, 0, 6.3); g.fill(); }
  for (let k = 0; k < 1800; k++) { const v = 30 + R() * 70 | 0; g.fillStyle = `rgb(${v + 10},${v},${v + 5})`; g.fillRect(R() * 256, R() * 256, 2, 2); }
  return mkTex(c, 1, 1);
}
// blue-yellow checked picnic blanket
export function checkTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f4d35e'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(40,90,190,0.8)'; for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 16, 128); g.fillRect(0, i, 128, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
