// Shirakawa-go helpers (adapted from the hanok project): follow shots + camera-locked HUD, villagers, particles,
// puffs, canvas textures (thatch, planks, shoji), conical straw hat, unit triangle geometry.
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

// Follow shots (camera from a function) and a post-camera hook (HUD overlays, particles around the camera).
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

// ---------- props ----------
// villager in hanbok-like clothes: faces +X. opts {skirt, hat}. userData.walk(t, on), userData.arms
export function villager(kit, parent, [x, y, z] = [0, 0, 0], jacket = 0xf1ede2, seed = 0, { skirt = false, hat = false, pants = 0xdcd6c8 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  if (skirt) {
    const sk = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 10, 1, true), kit.mat(pants)); sk.position.y = 0.52; sk.castShadow = true; body.add(sk);
  } else {
    for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.18, 0.78, 0.18], pants, [0, -0.78, 0]); legs.push(piv); }
  }
  kit.box(body, [0.42, 0.55, 0.5], jacket, [0, skirt ? 0.95 : 0.78, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(0xd9a77a)); head.position.y = skirt ? 1.65 : 1.52; head.castShadow = true; body.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(0x1d1a18)); hair.position.copy(head.position); body.add(hair);
  if (hat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 14), kit.mat(0x161616)); brim.position.y = head.position.y + 0.1; body.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 10), kit.mat(0x161616)); crown.position.y = head.position.y + 0.22; body.add(crown);
  }
  const arms = [];
  const ay = skirt ? 1.45 : 1.28;
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, ay, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.55, 0.14], jacket, [0, -0.55, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head };
  g.userData.walk = (t, on = true) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * 7 + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => (a.rotation.z = k * Math.sin(t * 7 + seed + i * Math.PI + Math.PI) * 0.45));
    body.position.y = k * Math.abs(Math.sin(t * 7 + seed)) * 0.05;
  };
  return g;
}
// seated pose helper: fold legs forward, lower body
export function sit(v) {
  v.userData.legs.forEach(l => (l.rotation.z = Math.PI / 2));
  v.userData.body.position.y = -0.62;
}

// particles wrapped into a box around a moving centre (snow). userData.update(t, centre, size, scale, vel)
export function particleCloud(parent, n, colors, seed = 3, geo = new THREE.BoxGeometry(1, 1, 1)) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), n);
  m.frustumCulled = false; parent.add(m);
  const P = []; for (let i = 0; i < n; i++) P.push({ a: R(), b: R(), c: R(), sp: 0.3 + R(), sz: 0.5 + R() });
  const cs = colors.map(c => new THREE.Color(c));
  P.forEach((p, i) => m.setColorAt(i, cs[i % cs.length])); m.instanceColor.needsUpdate = true;
  const o = new THREE.Object3D();
  const wrap = (v, c, L) => c + ((((v - c) / L + 0.5) % 1 + 1) % 1 - 0.5) * L;
  m.userData.update = (t, c, size = 14, scale = 1, vel = [0.6, -1.2, 0], wob = 0.4) => {
    P.forEach((p, i) => {
      const wx = p.a * 97 + Math.sin(t * p.sp + i) * wob + t * vel[0] * (0.6 + p.sp), wy = p.b * 61 + t * vel[1] * (0.6 + p.sp * 0.6), wz = p.c * 89 + Math.cos(t * p.sp * 0.7 + i) * wob + t * vel[2];
      o.position.set(wrap(wx, c.x, size), wrap(wy, c.y, size * 0.7), wrap(wz, c.z, size));
      o.rotation.set(t * p.sp, t * 0.7, 0); o.scale.setScalar(p.sz * scale); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

// smoke puffs that travel along paths. update(t, fn) where fn(i, t) -> null | [x,y,z,scale]
export function puffs(parent, n, color = 0x9a9a9a, { geo = new THREE.IcosahedronGeometry(0.5, 0), emissive = 0x000000, ei = 0 } = {}) {
  const mt = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, emissive, emissiveIntensity: ei });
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

// position along a polyline (array of [x,y,z]) at fraction f
export function along(pts, f) {
  const L = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); L.push(d); tot += d; }
  let d = Math.min(Math.max(f, 0), 1) * tot;
  for (let i = 0; i < L.length; i++) {
    if (d <= L[i] || i === L.length - 1) { const k = L[i] ? Math.min(1, d / L[i]) : 0; const a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    d -= L[i];
  }
  return pts[pts.length - 1];
}

// ---------- canvas textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
// lattice door (wood grid over paper); paper=false -> dark empty frame
export function latticeTexture({ paper = true } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = paper ? '#f6ecd6' : '#2a2220'; g.fillRect(0, 0, 256, 512);
  if (paper) { let s = 5; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(170,140,95,${0.04 + R() * 0.06})`; g.fillRect(R() * 256, R() * 512, 2 + R() * 8, 1 + R() * 2); } }
  g.strokeStyle = '#6b4426'; g.lineWidth = 8;
  for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, 512); g.stroke(); }
  for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(0, k * 56.9); g.lineTo(256, k * 56.9); g.stroke(); }
  g.lineWidth = 18; g.strokeRect(9, 9, 238, 494);
  return mkTex(c);
}
// roof tile rows (vertical stripes in u)
export function tileTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, '#3e4247'); gr.addColorStop(0.35, '#6a7077'); gr.addColorStop(0.65, '#5d636a'); gr.addColorStop(1, '#2f3236');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 60, 64, 4);
  return mkTex(c);
}
// thatch straw
export function thatchTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c9a463'; g.fillRect(0, 0, 128, 128);
  let s = 9; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 400; k++) { g.strokeStyle = `rgba(${120 + R() * 80},${90 + R() * 60},${40 + R() * 30},0.6)`; g.lineWidth = 1 + R() * 2; const x = R() * 128, y = R() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 6, y + 10 + R() * 14); g.stroke(); }
  return mkTex(c);
}
// wooden planks along u
export function plankTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b88a5a'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#a97b4c' : '#c29563'; g.fillRect(0, k * 16, 128, 15); g.fillStyle = 'rgba(60,35,15,0.5)'; g.fillRect(0, k * 16 + 15, 128, 1); }
  return mkTex(c);
}
// oiled-paper ondol floor (yellow squares)
export function jangpanTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#e0b66a'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(140,95,40,0.45)'; g.lineWidth = 2;
  for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, 128); g.stroke(); g.beginPath(); g.moveTo(0, k * 32); g.lineTo(128, k * 32); g.stroke(); }
  return mkTex(c);
}

// ---------- hip roof heightfield ----------
// centred at (cx, cz); halfLen along x to the hip tips, D = half depth to eave; ridge at ridgeY, eave at eaveY.
// profile p: exponent of the concave curve; lift: corner/eave upturn; returns BufferGeometry
export function hipRoofGeo({ cx = 0, cz = 0, halfLen = 8, D = 4, ridgeY = 6, eaveY = 3.4, p = 1.7, lift = 0, edgeLift = 0, flare = 0, nx = 64, nz = 26, round = 0 }) {
  const H = ridgeY - eaveY, pos = [], uv = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx * 2 - 1, v = j / nz * 2 - 1;           // -1..1
    let x = u * halfLen, z = v * D;
    const ex = Math.max(0, (Math.abs(x) - (halfLen - D)) / D), ez = Math.abs(v);
    const d = Math.min(1, Math.max(ex, ez));
    let y = ridgeY - H * (round ? Math.pow(d, 2) * (1 - round) + d * round : 1 - Math.pow(1 - d, p));
    const cornerU = Math.pow(Math.abs(u), 6), cornerV = Math.pow(ez, 3);
    y += lift * cornerU * Math.max(cornerV, ex * ex) + edgeLift * Math.pow(d, 4);
    const fl = 1 + flare * cornerU;                            // corners reach further out
    z *= fl; x *= 1 + flare * 0.25 * Math.pow(ez, 4) * Math.abs(u);
    pos.push(cx + x, y, cz + z); uv.push(x / 0.32, d * 6);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; idx.push(a, c, b, b, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// conical straw hat on a villager (kit + villager group)
export function strawHat(kit, v) {
  const h = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.26, 12), kit.mat(0xd8b56a));
  h.position.y = v.userData.head.position.y + 0.2; h.castShadow = true; v.userData.body.add(h); return h;
}
// unit triangle geometry: base [-1,1] at y=0, apex (0,1); scale x/y to fit
export function triGeo() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  g.setIndex([0, 1, 2]); g.computeVertexNormals(); return g;
}
// shoji / lattice window texture
export function shojiTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#5a3a22'; g.lineWidth = 5;
  for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, 128); g.stroke(); g.beginPath(); g.moveTo(0, k * 32); g.lineTo(128, k * 32); g.stroke(); }
  g.lineWidth = 12; g.strokeRect(6, 6, 116, 116);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
