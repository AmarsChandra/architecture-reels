// Fondation Louis Vuitton helpers: instanced boxes, glass sails built panel by panel (per-cell colours so panels can
// flash), canvas textures (mullion grid, frit dots, Ductal panels), live counter label, park forest, Paris filler,
// a kids' park train, a simple Eiffel Tower and follow shots. Patterns adapted from other projects' lib.js files.
import * as THREE from 'three';

// ---------- layout (metres). Building centre at the origin, long axis along x, water garden to +z (south).
export const BASIN = { x0: -78, x1: 78, z0: 36, z1: 96, y: -3 };
export const WS = new THREE.Vector3(300, 0, 210);     // glass workshop pad (moulds + oven), off in the park

const unitBox = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; })();
// list of {p:[x,y,z] (y = bottom), s:[w,h,d], r:rotY, c:color}
export function instBoxes(parent, material, list, cast = true, geo = unitBox) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- textures ----------
function canvasTex(draw, n = 128) {
  const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// one glass pane with its mullion frame (each sail cell gets uv 0..1)
export const paneTexture = () => canvasTex((g, n) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n); g.strokeStyle = '#5d6872'; g.lineWidth = 9; g.strokeRect(0, 0, n, n); });
// same pane with a white frit dot pattern
export const fritTexture = () => canvasTex((g, n) => {
  g.fillStyle = '#d3dde4'; g.fillRect(0, 0, n, n); g.fillStyle = '#ffffff';
  for (let y = 6; y < n; y += 10) for (let x = 6 + ((y / 10) % 2) * 5; x < n; x += 10) { g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#5d6872'; g.lineWidth = 9; g.strokeRect(0, 0, n, n);
}, 128);
// Ductal panel cladding: white with fine grey joints
export function ductalTexture(cols = 4, rows = 6) {
  const t = canvasTex((g, n) => {
    g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, n, n); g.strokeStyle = '#b9bcbf'; g.lineWidth = 3;
    for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, r * n / rows); g.lineTo(n, r * n / rows); g.stroke(); }
    for (let r = 0; r < rows; r++) for (let k = 0; k <= cols; k++) { const x = k * n / cols + (r % 2 ? n / cols / 2 : 0); g.beginPath(); g.moveTo(x, r * n / rows); g.lineTo(x, (r + 1) * n / rows); g.stroke(); }
  }, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- glass sails ----------
// fn(u,v): local coords, u across 0..1, v up 0..1, local +z = outward. Flares out and curls like a filled sail.
export function sailFn({ w, h, lean = 0.22, bulge = 3, curl = 0.1, twist = 0.15 }) {
  return (u, v) => {
    const x = (u - 0.5) * w * (1 - 0.22 * v) + twist * w * 0.25 * v * v;
    const z = bulge * Math.sin(Math.PI * u) * (0.35 + 0.65 * v) + lean * h * v * v + curl * h * Math.pow(v, 3) * Math.sin(Math.PI * u);
    const y = v * h * (1 - 0.18 * Math.pow(Math.abs(u - 0.5) * 2, 2.2));
    return new THREE.Vector3(x, y, z);
  };
}
// Non-indexed grid with one pane (two triangles, uv 0..1, own vertex colour) per cell. Returns {geo, cells}.
export function sailGeo(fn, nu, nv, rnd) {
  const pos = [], uv = [], col = [], cells = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = fn(i / nu, j / nv), b = fn((i + 1) / nu, j / nv), c = fn(i / nu, (j + 1) / nv), d = fn((i + 1) / nu, (j + 1) / nv);
    for (const p of [a, b, d, a, d, c]) pos.push(p.x, p.y, p.z);
    uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    const k = 0.9 + rnd() * 0.12, base = [0.74 * k, 0.87 * k, 0.95 * k];
    for (let q = 0; q < 6; q++) col.push(...base);
    cells.push({ i, j, base, c: fn((i + 0.5) / nu, (j + 0.5) / nv) });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return { geo: g, cells };
}
export function setCellColor(geo, k, r, g, b) {
  const a = geo.attributes.color.array; for (let q = 0; q < 6; q++) { a[k * 18 + q * 3] = r; a[k * 18 + q * 3 + 1] = g; a[k * 18 + q * 3 + 2] = b; }
}

// ---------- updatable counter sprite ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 8 } = {}) {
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

// ---------- context ----------
// instanced forest: list of [x,z,scale]
export function forest(parent, kit, list) {
  const g = new THREE.Group(); parent.add(g);
  const trunk = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); trunk.translate(0, 0.8, 0);
  const crown = new THREE.IcosahedronGeometry(1.3, 0); crown.translate(0, 2.4, 0);
  const cols = [0x6faa55, 0x5f9d4c, 0x7db85e, 0x6a9f48];
  const T = list.map(([x, z, s]) => ({ p: [x, 0, z], s: [s, s, s] }));
  const C = list.map(([x, z, s], i) => ({ p: [x, 0, z], s: [s * 1.25, s * 1.15, s * 1.25], r: i, c: cols[i % 4] }));
  instBoxes(g, kit.mat(0x8a6a4a), T, true, trunk);
  instBoxes(g, kit.mat(0xffffff), C, true, crown);
  return g;
}
const mansard = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * 0.5); p.setX(i, p.getX(i) * 0.8); } g.computeVertexNormals(); return g; })();
export function parisBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 30, seed = 1 }) {
  const r = rng(seed), A = [], R = [], Wn = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    if (r() > 0.85) continue;
    const cx = x + cell / 2, cz = z + cell / 2, w = cell * (0.72 + r() * 0.12), d = cell * (0.72 + r() * 0.12), h = 15 + r() * 7;
    A.push({ p: [cx, 0, cz], s: [w, h, d] }); R.push({ p: [cx, h, cz], s: [w, 4.5, d] });
    for (let y = 4; y < h - 2; y += 3.3) Wn.push({ p: [cx, y, cz], s: [w + 0.15, 1.3, d * 0.82] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xe9dcc2, { unique: true }), A);
  instBoxes(g, kit.mat(0x6a7584, { unique: true }), R, true, mansard);
  instBoxes(g, kit.mat(0x8396a8, { unique: true }), Wn, false);
  return g;
}
export function eiffel(parent, kit, color = 0x7a6450) {
  const g = new THREE.Group(); parent.add(g); const m = kit.mat(color);
  const legGeo = new THREE.CylinderGeometry(4, 9, 60, 4);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const l = new THREE.Mesh(legGeo, m); l.position.set(sx * 30, 30, sz * 30); l.rotation.set(sz * 0.42, Math.PI / 4, -sx * 0.42); g.add(l); }
  kit.box(g, [60, 5, 60], color, [0, 57, 0]);
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(9, 27, 60, 4), m); mid.rotation.y = Math.PI / 4; mid.position.y = 90; g.add(mid);
  kit.box(g, [26, 4, 26], color, [0, 116, 0]);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 9, 160, 4), m); top.rotation.y = Math.PI / 4; top.position.y = 198; g.add(top);
  return g;
}
// kids' park train: loco + carriages; returns {parts:[group...]} each placed along a path by the scene
export function parkTrain(kit, parent, n = 3) {
  const parts = [];
  const loco = new THREE.Group(); parent.add(loco);
  kit.box(loco, [3.2, 1.6, 1.6], 0xd8473a, [0, 0.5, 0]); kit.box(loco, [1.2, 1.4, 1.6], 0x2f3a46, [-1.0, 2.1, 0]);
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.0, 8), kit.mat(0x2f3a46)); ch.position.set(1.0, 2.5, 0); loco.add(ch);
  for (const dx of [-1, 1]) for (const dz of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.4, dz); loco.add(w); }
  parts.push(loco);
  for (let i = 0; i < n; i++) {
    const c = new THREE.Group(); parent.add(c);
    kit.box(c, [3.0, 1.0, 1.6], [0x4f8fd6, 0xf2c14e, 0x6cc3a0][i % 3], [0, 0.5, 0]);
    kit.box(c, [3.0, 0.15, 1.8], 0xf4f1ea, [0, 2.6, 0]);
    for (const dx of [-1.3, 1.3]) for (const dz of [-0.7, 0.7]) kit.box(c, [0.12, 1.1, 0.12], 0xf4f1ea, [dx, 1.5, dz]);
    kit.person(c, [0, 1.0, 0], 0.55);
    parts.push(c);
  }
  return parts;
}

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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
