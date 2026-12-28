// Melnikov House helpers: follow shots, camera-locked HUD, aimAt, polyline helpers (adapted from eltz-castle),
// plus textures: brick, stucco, timber boards, honeycomb interior wall, old Moscow facades, cobbles.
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

// ---------- textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const R0 = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);
// running-bond brick
export function brickTexture(rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), R = R0(9);
  g.fillStyle = '#d9cbb8'; g.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { const v = R(); g.fillStyle = `rgb(${168 + v * 40 | 0},${78 + v * 25 | 0},${58 + v * 15 | 0})`; g.fillRect(k * 32 + (r % 2) * 16 + 1.5, r * 16 + 1.5, 29, 13); }
  return mkTex(c, rx, ry);
}
// pale stucco with faint mottling
export function stuccoTexture(rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), R = R0(5);
  g.fillStyle = '#f1ece2'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(${R() < 0.5 ? '200,190,175' : '255,255,250'},0.25)`; g.fillRect(R() * 128, R() * 128, 2 + R() * 6, 2 + R() * 6); }
  return mkTex(c, rx, ry);
}
// timber boards (floor)
export function boardTexture(rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), R = R0(13);
  for (let k = 0; k < 8; k++) { const v = R(); g.fillStyle = `rgb(${176 + v * 30 | 0},${128 + v * 22 | 0},${80 + v * 15 | 0})`; g.fillRect(0, k * 16, 128, 16); g.fillStyle = 'rgba(70,45,25,0.5)'; g.fillRect(0, k * 16, 128, 1.5); g.fillRect(R() * 128, k * 16, 1.5, 16); }
  return mkTex(c, rx, ry);
}
// interior honeycomb wall: stucco with elongated hexagon windows. Returns {map, emissive} (windows bright in both)
export function honeyWallTextures(cols = 22, rows = 5, open = () => true) {
  const W = 2048, H = 512;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const a = mk(), b = mk(), ga = a.getContext('2d'), gb = b.getContext('2d');
  ga.fillStyle = '#ece5d8'; ga.fillRect(0, 0, W, H); gb.fillStyle = '#000'; gb.fillRect(0, 0, W, H);
  const cw = W / cols, rh = H / rows;
  const hex = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x, y - h / 2); g.lineTo(x + w / 2, y - h / 4); g.lineTo(x + w / 2, y + h / 4); g.lineTo(x, y + h / 2); g.lineTo(x - w / 2, y + h / 4); g.lineTo(x - w / 2, y - h / 4); g.closePath(); };
  for (let r = 0; r < rows; r++) for (let k = 0; k <= cols; k++) {
    const x = (k + (r % 2) * 0.5) * cw, y = (r + 0.5) * rh;
    if (!open(k % cols, r)) continue;
    ga.fillStyle = '#7a5a40'; hex(ga, x, y, cw * 0.62, rh * 0.78); ga.fill();
    ga.fillStyle = '#fff3cf'; hex(ga, x, y, cw * 0.5, rh * 0.66); ga.fill();
    ga.strokeStyle = '#7a5a40'; ga.lineWidth = 4; ga.beginPath(); ga.moveTo(x, y - rh * 0.33); ga.lineTo(x, y + rh * 0.33); ga.moveTo(x - cw * 0.25, y); ga.lineTo(x + cw * 0.25, y); ga.stroke();
    gb.fillStyle = '#fff'; hex(gb, x, y, cw * 0.5, rh * 0.66); gb.fill();
  }
  const ta = mkTex(a), tb = mkTex(b); tb.colorSpace = THREE.SRGBColorSpace;
  return { map: ta, emissive: tb };
}
// old Moscow facade: pastel render, white trims, tall windows in a grid. Returns texture for one bay x floor
export function facadeTexture(base = '#e8c9a0') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#f6f1e6'; g.fillRect(30, 18, 68, 96); g.fillRect(0, 120, 128, 8);
  g.fillStyle = '#3b4a5c'; g.fillRect(38, 26, 52, 80);
  g.fillStyle = '#f6f1e6'; g.fillRect(62, 26, 4, 80); g.fillRect(38, 58, 52, 4);
  return mkTex(c);
}
export function cobbleTexture(rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), R = R0(21);
  g.fillStyle = '#8b8780'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 10) for (let x = (y / 10 % 2) * 6; x < 128; x += 12) { const v = 120 + R() * 50 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(x + 1, y + 1, 10, 8); }
  return mkTex(c, rx, ry);
}
