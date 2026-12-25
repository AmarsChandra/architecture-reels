// Alhambra helpers: Darro valley terrain, Acequia Real path, palace parts (arcades, lions, noria, muqarnas),
// Granada filler, follow shots and counters.
import * as THREE from 'three';

// ---------- layout (metres). River Darro flows along -x at z ~ 135 (north); Sabika ridge top y = 70 at z in [-60, 40].
export const Y = 70;                         // palace ground level
export const RZ0 = 128, RZ1 = 142;           // river bed
export const R = x => 20 + 0.12 * x;         // river surface: rises upstream (+x)
export const G = x => {                      // ridge top
  if (x >= 160) return Y + (x - 160) * 0.16;   // Cerro del Sol rising east
  if (x <= -240) return Math.max(R(x) + 4, Y - (-240 - x) * 0.35);
  return Y;
};
const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const noise = (x, z) => Math.sin(x * 0.031 + z * 0.017) * 2.2 + Math.sin(z * 0.045 - x * 0.013) * 1.6 + Math.sin(x * 0.11 + z * 0.09) * 0.7;
export function H(x, z) {
  const g = G(x), r = R(x);
  if (z >= -60 && z <= 40) return g;
  if (z > 40 && z <= RZ0) return g + (r - g) * (z - 40) / (RZ0 - 40);
  if (z > RZ0 && z <= RZ1) { const u = (z - RZ0) / (RZ1 - RZ0); return r - 2.5 * Math.sin(Math.PI * u); }
  if (z > RZ1) { const k = z - RZ1; return r + Math.min(80, k * 0.32) + noise(x, z) * sm((k - 8) / 40); }
  const k = (-60 - z);                              // south slope to the lower city
  const gs = 25 + 0.05 * x;
  return g + (gs - g) * sm(k / 120) + noise(x, z) * sm((k - 20) / 60);
}

// Acequia Real: dam at x = 530, gentle fall to y ~ 70.5 at the palace
export const DAM_X = 530;
export const yc = x => Y + 0.5 + Math.max(0, x - 110) * 0.03;
export function zc(x) { const g = G(x), r = R(x), y = yc(x); return Math.min(RZ0 - 1, Math.max(40, 40 + (g - y) / (g - r) * (RZ0 - 40))); }
export function channelPath() {
  const pts = [];
  for (let x = DAM_X; x >= 170; x -= 10) pts.push(new THREE.Vector3(x, yc(x), zc(x)));
  pts.push(new THREE.Vector3(150, yc(150), 34), new THREE.Vector3(128, yc(128), 18), new THREE.Vector3(108, Y + 0.5, 10), new THREE.Vector3(50, Y + 0.5, 10));
  return pts;
}

// ---------- terrain mesh with per-face colours ----------
export function terrain(parent, [w, d], seg, Hf, colorFn, [ox, oz] = [0, 0]) {
  const g = new THREE.PlaneGeometry(w, d, seg[0], seg[1]); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, z = p.getZ(i) + oz; p.setY(i, Hf(x, z)); }
  const ng = g.toNonIndexed(); const q = ng.attributes.position;
  for (let i = 0; i < q.count; i += 3) {
    const ys = [q.getY(i), q.getY(i + 1), q.getY(i + 2)];
    const cx = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3 + ox, cz = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3 + oz;
    colorFn(c, (ys[0] + ys[1] + ys[2]) / 3, (Math.max(...ys) - Math.min(...ys)), cx, cz);
    const hsh = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1; c.multiplyScalar(0.82 + hsh * 0.3);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  ng.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ng.computeVertexNormals();
  const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.position.set(ox, 0, oz); m.receiveShadow = true; parent.add(m); return m;
}

// instanced boxes / any geometry: list of {p, s, r?, rx?}
export function inst(parent, material, list, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export const unitBox = () => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; };
export const pyrGeo = () => { const g = new THREE.ConeGeometry(0.7071, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); return g; };

// ---------- arcade: wall slab with n round-ish (stilted) arches, extruded. Local: along x, centred, base y=0.
export function arcadeGeo(len, h, n, archW, archH, depth) {
  const s = new THREE.Shape();
  s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, h); s.lineTo(-len / 2, h); s.lineTo(-len / 2, 0);
  const pitch = len / n;
  for (let i = 0; i < n; i++) {
    const cx = -len / 2 + pitch * (i + 0.5), r = archW / 2, hole = new THREE.Path();
    hole.moveTo(cx - r, 0.001); hole.lineTo(cx + r, 0.001); hole.lineTo(cx + r, archH - r);
    hole.absarc(cx, archH - r, r, 0, Math.PI, false); hole.lineTo(cx - r, 0.001);
    s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -depth / 2);
  return g;
}

// ---------- lace (carved stucco) texture
export function laceTexture(seed = 0, base = '#efe3c6', line = '#b89a6a') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = line; g.lineWidth = 7; g.lineJoin = 'round';
  const star = (cx, cy, r, n, rot) => { g.beginPath(); for (let k = 0; k <= 2 * n; k++) { const a = rot + k * Math.PI / n, rr = k % 2 ? r * 0.55 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.stroke(); };
  const N = [8, 6, 10][seed % 3];
  for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { star(x, y, 52, N, 0.2 * seed); star(x, y, 26, N, Math.PI / N); }
  for (const [x, y] of [[128, 128], [0, 128], [256, 128], [128, 0], [128, 256], [0, 0], [256, 0], [0, 256], [256, 256]]) star(x, y, 34, 4, Math.PI / 4);
  g.strokeStyle = 'rgba(120,90,50,0.55)'; g.lineWidth = 3;
  for (let i = 0; i < 256; i += 32) { g.beginPath(); g.arc(i, 128, 20, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = '#7d6542'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 246);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// tiled dado texture (zellige)
export function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const cols = ['#2f6f8f', '#e9dcc0', '#3b8a5a', '#c9a03c', '#1d3f5e', '#e9dcc0'];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = cols[(i * 3 + j * 5 + ((i ^ j) & 1)) % cols.length]; g.fillRect(i * 16, j * 16, 16, 16); }
  g.strokeStyle = '#f6efe0'; g.lineWidth = 2; for (let i = 0; i <= 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- lion (faces +x), ~1.2 m long
export function lion(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const M = 0xf1ece2, D = 0xd8cfbf;
  kit.box(g, [1.0, 0.55, 0.5], M, [0, 0.35, 0]);
  for (const [x, z] of [[0.35, 0.17], [0.35, -0.17], [-0.35, 0.17], [-0.35, -0.17]]) kit.box(g, [0.16, 0.4, 0.16], D, [x, 0, z]);
  const mane = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 0), kit.mat(D)); mane.position.set(0.55, 0.78, 0); mane.castShadow = true; g.add(mane);
  kit.box(g, [0.3, 0.28, 0.3], M, [0.78, 0.6, 0]);
  kit.box(g, [0.12, 0.08, 0.12], 0x6a5a48, [0.95, 0.66, 0]);    // mouth (spout)
  kit.box(g, [0.5, 0.1, 0.1], D, [-0.65, 0.55, 0]).rotation.z = 0.6;
  return g;
}

// ---------- noria (water wheel) turned by a donkey on a gear platform. Wheel turns about x (in the y-z plane).
export function noria(kit, parent, radius = 4.6) {
  const g = new THREE.Group(); parent.add(g);
  const wood = 0x8a5e3a, dark = 0x5c3d24;
  const wheel = new THREE.Group(); wheel.position.y = radius + 0.4; g.add(wheel);
  const spokes = 8;
  for (let k = 0; k < spokes; k++) { const s = kit.box(wheel, [0.25, radius * 2, 0.25], wood, [0.35, 0, 0], { center: true }); s.rotation.x = k * Math.PI / spokes; }
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.18, 6, 24), kit.mat(dark)); rim.rotation.y = Math.PI / 2; wheel.add(rim);
  const rim2 = rim.clone(); rim2.position.x = 0.7; wheel.add(rim2);
  const pots = [];
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.55, 8), kit.mat(0xc0643c)); p.castShadow = true;
    p.position.set(0.35, Math.cos(a) * radius, Math.sin(a) * radius); wheel.add(p); pots.push(p);
  }
  // axle + stand
  kit.box(g, [2.2, 0.3, 0.3], dark, [0.35, radius + 0.25, 0]);
  for (const x of [-0.6, 1.3]) kit.box(g, [0.35, radius + 0.6, 0.6], dark, [x, 0, 0]);
  // horizontal gear on the platform, donkey walks round it
  const gear = new THREE.Group(); gear.position.set(-4.2, radius + 0.4, 0); g.add(gear);
  const gw = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.3, 12), kit.mat(wood)); gw.castShadow = true; gear.add(gw);
  kit.box(gear, [6.5, 0.25, 0.25], dark, [2.0, 0.6, 0]);  // sweep arm
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; kit.box(gear, [0.25, 0.4, 0.25], dark, [Math.cos(a) * 1.6, 0.1, Math.sin(a) * 1.6]); }
  kit.box(g, [10, 0.4, 10], 0xcdb48c, [-4.2, radius + 0.0, 0]);           // platform
  const donkey = new THREE.Group(); gear.add(donkey);
  kit.box(donkey, [1.6, 0.8, 0.6], 0x8e8579, [0, 0.9, 0]);
  for (const [x, z] of [[0.6, 0.2], [0.6, -0.2], [-0.6, 0.2], [-0.6, -0.2]]) kit.box(donkey, [0.18, 0.8, 0.18], 0x6e665c, [x, 0.15, z]);
  kit.box(donkey, [0.5, 0.5, 0.4], 0x8e8579, [1.0, 1.45, 0]).rotation.z = -0.5;
  kit.box(donkey, [0.15, 0.4, 0.1], 0x5d564d, [0.95, 1.85, 0.12]); kit.box(donkey, [0.15, 0.4, 0.1], 0x5d564d, [0.95, 1.85, -0.12]);
  donkey.position.set(4.6, 0, 0); donkey.rotation.y = -Math.PI / 2;
  return { group: g, wheel, gear, pots, donkey };
}

// ---------- muqarnas dome: tiers of small cells from the square rim up to a central star.
// Returns an InstancedMesh with cells ordered outer tier first plus per-instance final matrices.
export function muqarnas(kit, parent, { rim = 5.6, tiers = 10, rise = 7.5, y0 = 0 } = {}) {
  const cells = [];
  for (let k = 0; k < tiers; k++) {
    const u = k / tiers, r = rim * (1 - u * 0.93), y = y0 + rise * Math.sin(u * Math.PI / 2) + 0.15;
    const n = Math.max(8, Math.round(16 * Math.ceil((2 * Math.PI * r) / 1.1 / 16)));
    for (let j = 0; j < n; j++) {
      const a = (j + (k % 2) * 0.5) / n * Math.PI * 2;
      const w = 2 * Math.PI * r / n * 0.92;
      cells.push({ k, a, r, y, w, h: rise / tiers * 1.5, tilt: 0.35 + u * 0.9, col: (j + k) % 4 });
    }
  }
  const geo = new THREE.ConeGeometry(0.62, 1, 4, 1, true); geo.rotateX(Math.PI); geo.translate(0, -0.5, 0); geo.scale(1, 1, 0.55);
  const cols = [0xf6efe0, 0xe8d3a6, 0x9cc3d8, 0xd9b35c];
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide, emissive: 0x302414, emissiveIntensity: 0.6 });
  const m = new THREE.InstancedMesh(geo, mat, cells.length);
  const c = new THREE.Color();
  cells.forEach((o, i) => { c.setHex(cols[o.col]); m.setColorAt(i, c); });
  const d = new THREE.Object3D();
  const set = (i, s, drop) => {
    const o = cells[i];
    d.position.set(Math.cos(o.a) * o.r, o.y - drop, Math.sin(o.a) * o.r);
    d.rotation.set(0, -o.a + Math.PI / 2, 0); d.rotateX(-o.tilt);
    d.scale.set(o.w * s, o.h * s, o.w * s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  };
  m.userData.cells = cells; m.userData.set = set; m.castShadow = false; m.receiveShadow = false;
  cells.forEach((o, i) => set(i, 1, 0));
  const cap = new THREE.Mesh(new THREE.CircleGeometry(rim * 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xd9b35c, emissive: 0x6a4a10, side: THREE.DoubleSide }));
  cap.rotation.x = Math.PI / 2; cap.position.y = y0 + rise + 0.2; parent.add(cap); m.userData.cap = cap;
  parent.add(m); return m;
}

// ---------- props
export function jugCarrier(kit, parent, scale = 1.2) {
  const p = kit.person(parent, [0, 0, 0], scale);
  const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.5, 8), kit.mat(0xc0643c)); jug.position.set(0, 1.95, 0); jug.castShadow = true; p.add(jug);
  p.userData.jug = jug; return p;
}
export function donkeyCart(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.6, 0.8, 0.6], 0x8e8579, [0, 0.9, 0]);
  for (const [x, z] of [[0.6, 0.2], [0.6, -0.2], [-0.6, 0.2], [-0.6, -0.2]]) kit.box(g, [0.18, 0.8, 0.18], 0x6e665c, [x, 0.15, z]);
  kit.box(g, [0.5, 0.5, 0.4], 0x8e8579, [1.0, 1.45, 0]).rotation.z = -0.5;
  for (const z of [-0.45, 0.45]) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.6, 8), kit.mat(0xc0643c)); j.position.set(-0.2, 1.45, z); g.add(j); }
  return g;
}

// ---------- follow shots: fn(t,u) -> {pos, look}
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- text sprite whose text can change (counters)
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// position along a polyline at distance d (clamped)
export function alongPath(pts, d) {
  let x = Math.max(0, d);
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); if (x <= l) return pts[i].clone().lerp(pts[i + 1], x / l); x -= l; }
  return pts[pts.length - 1].clone();
}
export const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);
