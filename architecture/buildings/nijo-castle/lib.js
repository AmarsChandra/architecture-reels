// Nijo Castle helpers: follow shots, camera-locked HUD, aimAt, polyline helpers, frustum roofs and soldiers
// adapted from the himeji-castle project, plus palace textures (stone, tiles, tatami, shoji, gold screens).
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
// ---------- geometry ----------
// stone base with a fan-curved (concave) profile: bottom half-sizes bx,bz, top half-sizes tx,tz, height h.
// inset follows 1-(1-f)^p: leans back gently at the foot, near-vertical at the top.
export function fanBaseGeo(bx, bz, tx, tz, h, n = 12, p = 2.2) {
  const pos = [], uv = [];
  const ring = j => { const f = j / n, k = 1 - Math.pow(1 - f, p); return { y: f * h, x: bx + (tx - bx) * k, z: bz + (tz - bz) * k }; };
  const quad = (a, b, c, d, ua, ub, va, vb) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(ua, va, ub, va, ub, vb, ua, va, ub, vb, ua, vb); };
  for (let j = 0; j < n; j++) {
    const A = ring(j), B = ring(j + 1), va = A.y / 4, vb = B.y / 4;
    quad([-A.x, A.y, A.z], [A.x, A.y, A.z], [B.x, B.y, B.z], [-B.x, B.y, B.z], 0, A.x / 2, va, vb);       // south (+z)
    quad([A.x, A.y, -A.z], [-A.x, A.y, -A.z], [-B.x, B.y, -B.z], [B.x, B.y, -B.z], 0, A.x / 2, va, vb);   // north
    quad([A.x, A.y, A.z], [A.x, A.y, -A.z], [B.x, B.y, -B.z], [B.x, B.y, B.z], 0, A.z / 2, va, vb);       // east
    quad([-A.x, A.y, -A.z], [-A.x, A.y, A.z], [-B.x, B.y, B.z], [-B.x, B.y, -B.z], 0, A.z / 2, va, vb);   // west
  }
  const T = ring(n);
  quad([-T.x, h, T.z], [T.x, h, T.z], [T.x, h, -T.z], [-T.x, h, -T.z], 0, 1, 0, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}
// surface half-depth of the fan base at height y (for climbers)
export function fanAt(b, t, h, y, p = 2.2) { const f = Math.min(1, Math.max(0, y / h)); return b + (t - b) * (1 - Math.pow(1 - f, p)); }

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
// unit triangle geometry: base [-1,1] at y=0, apex (0,1)
export function triGeo() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  g.setIndex([0, 1, 2]); g.computeVertexNormals(); return g;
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
// irregular dressed-stone blocks (ishigaki)
export function stoneTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#5d5a55'; g.fillRect(0, 0, 256, 256);
  let s = 11; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let row = 0, y = 0; y < 256; row++) {
    const h = 26 + R() * 18; let x = -R() * 40;
    while (x < 256) {
      const w = 34 + R() * 40, v = 150 + R() * 60 | 0;
      g.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
      g.beginPath(); g.moveTo(x + 3, y + 3 + R() * 3); g.lineTo(x + w - 3, y + 2 + R() * 3); g.lineTo(x + w - 2 - R() * 3, y + h - 3); g.lineTo(x + 2 + R() * 3, y + h - 2); g.closePath(); g.fill();
      x += w;
    }
    y += h;
  }
  return mkTex(c);
}
// grey roof tiles (rows of rounded tiles)
export function tileTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#58606b'; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) { g.fillStyle = '#6c7480'; g.fillRect(x + 2, 0, 9, 128); g.fillStyle = '#4a515b'; g.fillRect(x + 11, 0, 3, 128); }
  for (let y = 0; y < 128; y += 32) { g.fillStyle = 'rgba(30,34,40,0.5)'; g.fillRect(0, y, 128, 3); }
  return mkTex(c, 4, 1);
}
// tatami mats: 2:1 rush mats with dark cloth borders, laid in a classic pattern
export function tatamiTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#2f3a2a'; g.fillRect(0, 0, 256, 256);
  const mat = (x, y, w, h) => {
    g.fillStyle = '#c9c48a'; g.fillRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle = 'rgba(120,120,60,0.25)'; for (let k = 0; k < (w > h ? h : w); k += 4) (w > h) ? g.fillRect(x + 3, y + 3 + k, w - 6, 1) : g.fillRect(x + 3 + k, y + 3, 1, h - 6);
  };
  mat(0, 0, 128, 64); mat(128, 0, 64, 128); mat(192, 0, 64, 128); mat(0, 64, 128, 64);
  mat(0, 128, 64, 128); mat(64, 128, 64, 128); mat(128, 128, 128, 64); mat(128, 192, 128, 64);
  return mkTex(c);
}
// shoji: white paper panes on a dark wood lattice, wooden kickboard at the bottom
export function shojiTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#5b3d25'; g.fillRect(0, 0, 128, 256);
  g.fillStyle = '#f6f1e2'; g.fillRect(8, 8, 112, 196);
  g.fillStyle = '#6b4a2e'; for (let x = 8; x < 120; x += 28) g.fillRect(x, 8, 3, 196); for (let y = 8; y < 204; y += 28) g.fillRect(8, y, 112, 3);
  g.fillStyle = '#4a311d'; g.fillRect(0, 210, 128, 46);
  return mkTex(c);
}
// gold-leaf sliding screen with a stylised pine and clouds
export function goldScreenTexture(seed = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#e8c35a'); gr.addColorStop(1, '#c99a32'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(140,100,30,0.35)'; g.lineWidth = 1; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  let s = seed * 97 + 5; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#fff3c8'; for (let k = 0; k < 3; k++) { const y = 30 + R() * 80; g.beginPath(); g.ellipse(40 + R() * 180, y, 50, 12, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#5a3a22'; g.lineWidth = 14; g.lineCap = 'round'; const bx = 60 + R() * 120;
  g.beginPath(); g.moveTo(bx, 256); g.quadraticCurveTo(bx - 30, 170, bx + 20, 110); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(bx - 5, 180); g.lineTo(bx - 70, 150); g.moveTo(bx + 10, 130); g.lineTo(bx + 80, 100); g.stroke();
  g.fillStyle = '#2f6b3a'; for (const [x, y, r] of [[bx - 70, 145, 30], [bx + 80, 95, 34], [bx + 20, 100, 28], [bx - 30, 175, 22]]) { g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.6, 0, 0, Math.PI * 2); g.fill(); }
  return mkTex(c);
}
