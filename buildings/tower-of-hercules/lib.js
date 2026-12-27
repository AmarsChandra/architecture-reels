// Tower of Hercules helpers: flat-shaded materials, animated sea, headland, square spiral path,
// Roman galley, cargo ship, fire, porters and mules.
import * as THREE from 'three';

const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };
export const uniq = (kit, c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); m.flatShading = true; return m; };

// ---------- animated low-poly sea (vertex waves + foam colouring), follows a centre point
const wH = (x, z, t) => Math.sin(0.15 * x + 2.4 * t) * 0.55 + Math.sin(0.2 * z - 0.08 * x + 3.0 * t) * 0.45 + Math.sin(0.33 * (x + z) + 4.1 * t) * 0.3 + Math.sin(0.5 * x - 0.37 * z + 5.3 * t) * 0.18;
export function sea(parent, size, seg, color) {
  const g0 = new THREE.PlaneGeometry(size, size, seg, seg); g0.rotateX(-Math.PI / 2);
  const geo = g0.toNonIndexed(), pos = geo.attributes.position, n = pos.count, base = Float32Array.from(pos.array);
  const col = new Float32Array(n * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.45, metalness: 0.05, flatShading: true });
  const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; parent.add(mesh);
  const cD = new THREE.Color(color), cM = new THREE.Color(color).lerp(new THREE.Color(0xa6d8ea), 0.4), cF = new THREE.Color(0xf4f9fb);
  const cell = size / seg;
  mesh.userData.update = (t, cx, cz, level, amp) => {
    const ox = Math.round(cx / cell) * cell, oz = Math.round(cz / cell) * cell; mesh.position.set(ox, 0, oz);
    const a = pos.array;
    for (let i = 0; i < n; i++) {
      const x = base[i * 3] + ox, z = base[i * 3 + 2] + oz, h = wH(x, z, t) * amp;
      a[i * 3 + 1] = level + h;
      const hn = h / Math.max(amp, 0.01), f = Math.min(1, Math.max(0, (hn - 0.7) * 1.8));
      let A = cD, B = cM, k = Math.min(1, Math.max(0, hn * 0.8 + 0.3)); if (f > 0) { A = cM; B = cF; k = f; }
      col[i * 3] = A.r + (B.r - A.r) * k; col[i * 3 + 1] = A.g + (B.g - A.g) * k; col[i * 3 + 2] = A.b + (B.b - A.b) * k;
    }
    pos.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  };
  return mesh;
}

// ---------- land: polygon extruded downward (top at y=0, cliffs to y=-depth)
export function land(kit, parent, pts, depth, grass, rock) {
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); geo.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(geo, [fm(kit, grass), fm(kit, rock)]); m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}
export function rock(kit, parent, [x, y, z], [sx, sy, sz], color = 0x7d7a74, ry = 0) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), fm(kit, color));
  m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(ry * 0.3, ry, ry * 0.2); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// ---------- square spiral around the tower: u in 0..1 -> point at half-width a, height y0..y1, NT turns
const CORN = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
export const SIDE_DIR = [[1, 0], [0, -1], [-1, 0], [0, 1]];
export const SIDE_N = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export function spiral(u, a, y0, y1, NT) {
  const s = u * NT * 4, i = Math.min(Math.floor(s), NT * 4 - 1), f = s - i, side = i % 4;
  const A = CORN[side], B = CORN[(side + 1) % 4];
  return { x: (A[0] + (B[0] - A[0]) * f) * a, z: (A[1] + (B[1] - A[1]) * f) * a, y: y0 + u * (y1 - y0), side };
}
// box pieces along the spiral; returns [{mesh, u0, u1, side}]
export function spiralPieces(parent, a, y0, y1, NT, per, mkGeo, mat, normalOff = 0, yOff = 0) {
  const out = [], N = NT * 4 * per;
  for (let k = 0; k < N; k++) {
    const u0 = k / N, u1 = (k + 1) / N, p0 = spiral(u0 + 1e-6, a, y0, y1, NT), p1 = spiral(u1 - 1e-6, a, y0, y1, NT);
    const n = SIDE_N[p0.side], len = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z);
    const m = new THREE.Mesh(mkGeo(len), mat); m.castShadow = m.receiveShadow = true;
    const ox = n[0] * normalOff, oz = n[1] * normalOff;
    m.position.set((p0.x + p1.x) / 2 + ox, (p0.y + p1.y) / 2 + yOff, (p0.z + p1.z) / 2 + oz);
    m.lookAt(p1.x + ox, p1.y + yOff, p1.z + oz);
    parent.add(m); out.push({ mesh: m, u0, u1, side: p0.side, k });
  }
  return out;
}

// ---------- fire: logs + flickering flame cones. g.userData.flick(t, k)
export function fire(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  for (let i = 0; i < 4; i++) { const l = kit.box(g, [2.2, 0.35, 0.35], 0x6b4a2e, [0, 0.1 + (i > 1 ? 0.3 : 0), 0]); l.rotation.y = i * Math.PI / 4; }
  const fl = [];
  const mk = (r, h, c, x, z) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), kit.mat(c, { unique: true, emissive: c, emissiveIntensity: 1.2, roughness: 1 })); m.position.set(x, h / 2 + 0.3, z); m.userData.h = h; g.add(m); fl.push(m); return m; };
  mk(1.0, 2.6, 0xff6a1a, 0, 0); mk(0.65, 1.9, 0xff9a2a, 0.45, 0.3); mk(0.6, 1.7, 0xff8a22, -0.4, -0.25); mk(0.45, 1.5, 0xffd23a, 0.05, 0.05);
  g.scale.setScalar(s);
  g.userData.flick = (t, k = 1) => fl.forEach((m, i) => { const q = 0.75 + 0.3 * Math.sin(t * (13 + i * 3) + i * 1.7) + 0.12 * Math.sin(t * 29 + i); m.scale.set(k * (0.9 + 0.15 * Math.sin(t * 17 + i)), Math.max(0.01, k * q), k * (0.9 + 0.15 * Math.cos(t * 15 + i))); m.position.y = (m.userData.h * Math.max(0.01, k * q)) / 2 + 0.3; m.rotation.y = t * (2 + i); });
  return g;
}

// ---------- Roman galley (faces +x). userData.row(t)
export function galley(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [16, 1.8, 3.8], 0x6d4a2c, [0, -0.6, 0]);
  kit.box(g, [16.4, 0.4, 4.1], 0x8a6038, [0, 1.0, 0]);
  const prow = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4, 4), fm(kit, 0x5e3f25)); prow.rotation.z = -Math.PI / 2; prow.rotation.x = Math.PI / 4; prow.position.set(9.6, 0.2, 0); prow.scale.set(1, 1, 0.7); g.add(prow);
  const stern = kit.box(g, [2.4, 2.4, 3.2], 0x5e3f25, [-7.6, 0.2, 0]); stern.rotation.z = -0.35;
  kit.box(g, [0.35, 11, 0.35], 0x5a3d22, [0.5, 1, 0]);
  kit.box(g, [0.25, 0.25, 7.5], 0x5a3d22, [0.5, 10.6, 0]);
  const sail = kit.box(g, [0.15, 7, 7], 0xf3ead6, [0.6, 3.6, 0]);
  for (const y of [4.6, 7.4]) kit.box(g, [0.2, 1.1, 7.05], 0xc0462f, [0.62, y, 0]);
  const oars = [];
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) {
    const piv = new THREE.Group(); piv.position.set(-5 + i * 1.6, 0.6, 2 * s); g.add(piv);
    const o = kit.box(piv, [0.18, 0.18, 4.2], 0xcaa77a, [0, 0, 2.1 * s], { center: true }); oars.push({ piv, s });
  }
  for (let i = 0; i < 5; i++) kit.person(g, [-4 + i * 2, 1.2, 0], 0.9);
  g.userData.row = t => oars.forEach(({ piv, s }) => { const ph = t * 4.2; piv.rotation.y = Math.sin(ph) * 0.35 * s; piv.rotation.x = (0.35 + Math.cos(ph) * 0.25) * s; });
  return g;
}

// ---------- modern cargo ship (faces +x)
export function cargoShip(kit, parent, P) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [46, 4.5, 10], 0x2f3d4c, [0, -2.5, 0]); kit.box(g, [46.2, 1.2, 10.2], 0xb8402f, [0, -3.2, 0]);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(5, 7, 4), fm(kit, 0x2f3d4c)); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.position.set(26, -0.3, 0); bow.scale.set(1, 0.65, 1); g.add(bow);
  kit.box(g, [7, 8, 9], 0xf2f2ee, [-18, 2, 0]); kit.box(g, [7.2, 1.2, 9.2], 0x30404e, [-18, 8.4, 0]); kit.box(g, [1.6, 4, 1.6], 0xd04a33, [-20, 10, 0]);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) for (let h = 0; h < 2; h++) kit.box(g, [4.6, 2.4, 4.2], P.cars[(i * 3 + j + h * 2) % 6], [-11 + i * 5, 2 + h * 2.45, (j - 0.5) * 4.4]);
  return g;
}
export function boat(kit, parent, color) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [8, 1.6, 3], color, [0, -0.8, 0]); kit.box(g, [3, 2, 2.4], 0xf4f1ea, [-0.8, 0.6, 0]);
  kit.box(g, [0.2, 4, 0.2], 0x444444, [1.5, 0.6, 0]);
  return g;
}

// ---------- porter (person carrying a bundle) and mule; both face +x. userData.step(t)
export function porter(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const p = kit.person(g, [0, 0, 0], 1); kit.box(g, [0.7, 0.55, 1.1], 0x8a5e34, [-0.1, 1.85, 0]);
  g.userData.step = t => { p.position.y = Math.abs(Math.sin(t * 8)) * 0.12; p.rotation.z = Math.sin(t * 8) * 0.06; };
  return g;
}
export function mule(kit, parent) {
  const g = new THREE.Group(); parent.add(g); const c = 0x6e5a48;
  kit.box(g, [1.9, 0.9, 0.75], c, [0, 0.95, 0]);
  const neck = kit.box(g, [0.5, 0.9, 0.45], c, [1.05, 1.35, 0]); neck.rotation.z = -0.5;
  kit.box(g, [0.75, 0.4, 0.4], c, [1.45, 1.75, 0]);
  for (const s of [1, -1]) kit.box(g, [0.1, 0.35, 0.12], c, [1.2, 2.05, 0.12 * s]);
  const legs = [];
  for (const [x, z] of [[0.7, 0.25], [0.7, -0.25], [-0.7, 0.25], [-0.7, -0.25]]) legs.push(kit.box(g, [0.18, 0.95, 0.18], 0x4e3e30, [x, 0, z]));
  for (const s of [1, -1]) kit.box(g, [1.1, 0.6, 0.35], 0x8a5e34, [0, 1.1, 0.55 * s]);
  g.userData.step = t => legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 7 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.35; });
  return g;
}

// ---------- canvas textures (ashlar stone, grass) so camera moves read as motion
export function stoneTex(rng, base, mortar, seed = 3, rows = 4, cols = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed), bh = 256 / rows, bw = 256 / cols;
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < rows; row++) for (let b = -1; b <= cols; b++) {
    const x = b * bw + (row % 2 ? bw / 2 : 0) + (r() - 0.5) * 6, y = row * bh, v = (r() - 0.5) * 46;
    g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v | 0})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    for (let s = 0; s < 4; s++) { g.fillStyle = `rgba(60,50,40,${0.08 + r() * 0.12})`; g.fillRect(x + 6 + r() * (bw - 20), y + 6 + r() * (bh - 16), 4 + r() * 10, 3 + r() * 6); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export function grassTex(rng, seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#93c472'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(98,150,72,0.55)' : v < 0.85 ? 'rgba(178,214,140,0.55)' : 'rgba(150,140,110,0.5)'; g.beginPath(); g.ellipse(r() * 256, r() * 256, 6 + r() * 22, 4 + r() * 12, r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,120,50,0.7)' : 'rgba(210,230,170,0.7)'; g.fillRect(r() * 256, r() * 256, 2, 5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export const texRep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };

// ---------- gull (white V that flaps)
export function gull(kit, parent) {
  const g = new THREE.Group(); parent.add(g); const m = kit.mat(0xffffff, { roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 0.3), m); g.add(body);
  const wings = [];
  for (const s of [1, -1]) { const p = new THREE.Group(); g.add(p); const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.4), kit.mat(0xe9edf0, { roughness: 0.7 })); w.position.z = 0.7 * s; p.add(w); p.userData.s = s; wings.push(p); }
  g.userData.flap = t => wings.forEach(p => (p.rotation.x = Math.sin(t * 9) * 0.6 * p.userData.s));
  return g;
}
