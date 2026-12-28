// Eltz Castle helpers: follow shots, camera-locked HUD, aimAt, polyline helpers, frustum roofs and figures
// (adapted from the nijo-castle project), plus castle textures (half-timber, slate, rock, parchment).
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
// half-timbered storey: cream infill with dark oak posts, rails and diagonal braces (one bay per texture)
export function timberTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#5a3a24'; g.lineCap = 'square';
  g.lineWidth = 12; g.strokeRect(6, 6, 116, 116);
  g.lineWidth = 9; g.beginPath(); g.moveTo(64, 6); g.lineTo(64, 122); g.moveTo(6, 64); g.lineTo(122, 64);
  g.moveTo(6, 122); g.lineTo(64, 64); g.moveTo(122, 122); g.lineTo(64, 64); g.stroke();
  return mkTex(c);
}
// slate roof: overlapping grey-blue scales
export function slateTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#414b5a'; g.fillRect(0, 0, 128, 128);
  for (let y = 0, r = 0; y < 128; y += 12, r++) for (let x = (r % 2) * 8 - 8; x < 128; x += 16) {
    const v = 70 + ((x * 7 + y * 13) % 30); g.fillStyle = `rgb(${v - 8},${v},${v + 14})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 15, y); g.lineTo(x + 15, y + 8); g.quadraticCurveTo(x + 7.5, y + 14, x, y + 8); g.closePath(); g.fill();
  }
  return mkTex(c, 3, 3);
}
// rough slate rock face: layered grey-brown strata with cracks
export function rockTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#6e665c'; g.fillRect(0, 0, 256, 256);
  let s = 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < 256; y += 6 + R() * 10) { const v = 90 + R() * 50 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(0, y, 256, 3 + R() * 6); }
  g.strokeStyle = 'rgba(30,26,22,0.6)'; g.lineWidth = 2;
  for (let k = 0; k < 40; k++) { const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 30, y + 10 + R() * 30); g.stroke(); }
  return mkTex(c, 3, 2);
}
// moving-water ripples
export function waterTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#4f93a8'; g.fillRect(0, 0, 128, 128);
  let s = 3; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(220,240,250,${0.25 + R() * 0.4})`; g.fillRect(R() * 128, R() * 128, 6 + R() * 16, 2); }
  return mkTex(c, 1, 1);
}
// parchment list of castles (rows of tower icons + scribbled lines); row `hi` drawn as the many-towered castle
export function listTexture(rows = 9, hi = 4) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 768; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 768); gr.addColorStop(0, '#f1dfb0'); gr.addColorStop(1, '#dcc28a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 768);
  g.strokeStyle = 'rgba(120,80,40,0.35)'; g.lineWidth = 10; g.strokeRect(18, 18, 476, 732);
  let s = 5; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const rowH = 680 / rows;
  for (let r = 0; r < rows; r++) {
    const y = 60 + r * rowH, cy = y + rowH * 0.55;
    g.fillStyle = '#4a3424';
    if (r === hi) { for (const [dx, h] of [[0, 38], [14, 52], [28, 44], [42, 58], [56, 40]]) { g.fillRect(50 + dx, cy + 18 - h, 11, h); g.beginPath(); g.moveTo(48 + dx, cy + 18 - h); g.lineTo(55.5 + dx, cy + 4 - h); g.lineTo(63 + dx, cy + 18 - h); g.fill(); } }
    else { g.fillRect(56, cy - 14, 46, 32); for (let k = 0; k < 4; k++) g.fillRect(56 + k * 13, cy - 22, 7, 8); g.fillRect(70, cy - 34, 16, 20); }
    g.strokeStyle = '#3b2a1c'; g.lineWidth = 4; g.beginPath();
    let x = 140; g.moveTo(x, cy); while (x < 440 - R() * 60) { x += 6; g.lineTo(x, cy + Math.sin(x * 0.4 + r) * 6 * (0.5 + R())); }
    g.stroke();
  }
  return mkTex(c);
}
