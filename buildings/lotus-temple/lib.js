// Lotus Temple helpers: parametric petal shells, rickshaws, buses, leaf-shaped pools.
import * as THREE from 'three';

export const P = 4;   // podium top (m)

// Petal rings. Local frame of one petal: +x = radial (outward), +y = up, +z = tangential.
// spine(u) -> [r, y] (u: 0 base .. 1 tip), width(u) -> metres, bulge: outward belly as a fraction of width.
const taper = (W, k = 1.2) => u => W * Math.pow(1 - u, k) * (0.8 + u);   // widest low down, sharp point at the tip
export const RINGS = {
  // inner: tall, slender, leaning in; tips stop short around the glass crown
  inner: { n: 9, off: 0, spine: u => [17 - 13 * Math.pow(u, 1.4) + 2 * Math.sin(Math.PI * u), P + 34 * u], width: taper(15.5), bulge: 0.08 },
  // middle: lower pointed petals leaning in over the outer hall
  middle: { n: 9, off: 20, spine: u => [25 - 10 * Math.pow(u, 1.3) + 2.5 * Math.sin(Math.PI * u), P + 22 * u], width: taper(20), bulge: 0.08 },
  // entrance: pointed leaves flaring outward and up over each door
  entrance: { n: 9, off: 20, spine: u => [31 + 13 * Math.pow(u, 1.5), P + 14 * Math.pow(u, 0.8)], width: taper(18, 1.1), bulge: 0.07 },
};

export function petalPoint(def, u, v) {
  const e = 1e-3, [r, y] = def.spine(u), [r2, y2] = def.spine(Math.min(1, u + e)), [r1, y1] = def.spine(Math.max(0, u - e));
  let dx = r2 - r1, dy = y2 - y1; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  const nx = dy, ny = -dx;                     // outward normal in the radial plane
  const w = def.width(u), b = def.bulge * w * (1 - v * v);
  return new THREE.Vector3(r + nx * b, y + ny * b, v * w / 2);
}

export function petalGeo(def, nu = 18, nv = 10) {
  const pos = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = petalPoint(def, i / nu, -1 + 2 * j / nv); pos.push(p.x, p.y, p.z); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const uv = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) uv.push(j / nv, i / nu);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
}

// angle (deg) -> unit direction in plan; orbit-style: x = sin, z = cos
export const dirOf = deg => { const a = deg * Math.PI / 180; return [Math.sin(a), Math.cos(a)]; };
export const yawOf = deg => deg * Math.PI / 180 - Math.PI / 2;   // rotates local +x to dirOf(deg)

// auto-rickshaw: green body, yellow canopy, three wheels
export function rickshaw(kit, parent, color = 0x2f9a5a) {
  const g = new THREE.Group();
  kit.box(g, [2.8, 0.9, 1.4], color, [0, 0.35, 0]);
  kit.box(g, [0.9, 0.9, 1.2], color, [1.25, 0.35, 0]);
  kit.box(g, [2.4, 0.12, 1.45], 0xf2c14e, [-0.1, 2.05, 0]);
  kit.box(g, [0.1, 0.9, 1.3], 0x2d3a46, [0.95, 1.2, 0]);
  for (const [x, z] of [[-0.9, 0.62], [-0.9, -0.62]]) kit.box(g, [0.12, 0.9, 0.12], 0x333333, [x, 1.2, z]);
  for (const [x, z] of [[1.4, 0], [-0.9, 0.7], [-0.9, -0.7]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); g.add(w);
  }
  parent.add(g); return g;
}
export function bus(kit, parent, color = 0xd9483b) {
  const g = new THREE.Group();
  kit.box(g, [11, 2.6, 2.5], color, [0, 0.5, 0]);
  kit.box(g, [10.2, 0.8, 2.56], 0x2d3a46, [0, 1.9, 0]);
  kit.box(g, [11.05, 0.3, 2.52], 0xf4f1ea, [0, 3.1, 0]);
  for (const x of [-3.6, 3.6]) for (const z of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w); }
  parent.add(g); return g;
}

// pointed leaf outline, length L along local x, width W
export function leafShape(L, W) {
  const s = new THREE.Shape(); s.moveTo(-L / 2, 0);
  s.quadraticCurveTo(0, W, L / 2, 0); s.quadraticCurveTo(0, -W, -L / 2, 0); return s;
}

// canvas textures: marble panel joints for the petals, mowing stripes for the lawn
export function panelTexture(nx = 3, ny = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#e2ded7'; g.lineWidth = 2;
  for (let i = 0; i <= ny; i++) { const y = i * 512 / ny; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (let i = 0; i < ny; i++) for (let j = 0; j <= nx; j++) { const x = (j + (i % 2) * 0.5) * 512 / nx, y = i * 512 / ny; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 512 / ny); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function stripeTexture(n = 24) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#93c972' : '#a8d886'; g.fillRect(i * 256 / n, 0, 256 / n + 1, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
