// Therme Vals helpers: follow shots + HUD (adapted from afsluitdijk/lib.js), Alpine terrain with a diggable pit,
// chalets, conifers, cows, soft steam sprites, light blades and a caption-band guard for world-anchored bubbles.
import * as THREE from 'three';

// ---------- layout (metres). Valley runs along x; hillside rises to -z; village and river to +z.
export const PIT = { x0: -35, x1: 35, z0: -25, z1: 20 };   // bath footprint, dug into a terrace at y = TER
export const TER = 6;                                       // terrace (and finished grass roof) height
export const BH = 5.4, SLAB = 0.5;                          // block height, roof slab thickness
export const ROAD_Z = 40, RIVER_Z = 80;

export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// HUD overlay at a fixed screen spot (NDC sx, sy), height = frac of frame height
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 12) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// Keep a world-anchored sprite (bubble) out of the caption band (NDC y in [-band, band]).
const _v = new THREE.Vector3();
export function bandGuard(spr, cam, band = 0.2) {
  if (!spr.visible) return;
  cam.updateMatrixWorld();
  _v.copy(spr.position).applyMatrix4(cam.matrixWorldInverse);
  const d = -_v.z; if (d <= 0.3) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const h = spr.scale.y, cy = spr.center.y;
  const bot = (_v.y - cy * h) / half, top = (_v.y + (1 - cy) * h) / half;
  if (top < -band || bot > band) return;
  const hN = top - bot, upOk = band + 0.02 + hN < 0.9, downOk = -band - 0.02 - hN > -0.9;
  const up = ((bot + top) / 2 >= -0.05 && upOk) || !downOk;
  if (up) _v.y += (band + 0.02 - bot) * half; else _v.y -= (top + band + 0.02) * half;
  spr.position.copy(_v.applyMatrix4(cam.matrixWorld));
}

// ---------- terrain ----------
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const smooth = k => k * k * (3 - 2 * k);
// natural ground height (before digging)
export function ground(x, z) {
  let y;
  if (z >= 30) {
    y = 0;
    const dr = Math.abs(z - RIVER_Z); if (dr < 9) y = -1.6 * (1 - dr / 9);
    if (z > 140) { const s = z - 140; y = s * 0.55 + Math.max(0, s - 60) * 0.7 + (vnoise(x / 40, z / 40) - 0.5) * Math.min(1, s / 30) * 40; }
  } else if (z >= 20) y = TER * smooth((30 - z) / 10);
  else if (z >= -25) y = TER;
  else {
    const s = -25 - z;
    y = TER + s * 0.42 + Math.max(0, s - 70) * 0.55 + Math.max(0, s - 180) * 0.4 + (vnoise(x / 45, z / 45) - 0.5) * Math.min(1, s / 25) * 46;
  }
  return y;
}
export const inPit = (x, z) => x > PIT.x0 && x < PIT.x1 && z > PIT.z0 && z < 30;

export function terrain(parent) {
  const X0 = -600, X1 = 600, Z0 = -420, Z1 = 330, S = 5;
  const nx = (X1 - X0) / S + 1, nz = (Z1 - Z0) / S + 1;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), idx = [];
  const base = new Float32Array(nx * nz), pit = [];
  const cG = new THREE.Color(0x92c56f), cG2 = new THREE.Color(0x76a85a), cR = new THREE.Color(0x9b968c), cS = new THREE.Color(0xf3f5f7), cD = new THREE.Color(0x9c7f5e), tmp = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const n = j * nx + i, x = X0 + i * S, z = Z0 + j * S, y = ground(x, z);
    base[n] = y; pos.set([x, y, z], n * 3);
    const r = hash(i, j);
    if (y > 150 + r * 25) tmp.copy(cS); else if (y > 70 + r * 30) tmp.copy(cR).lerp(cG2, r * 0.3); else tmp.copy(r > 0.5 ? cG : cG2).lerp(cG, 0.5);
    col.set([tmp.r, tmp.g, tmp.b], n * 3);
    if (inPit(x, z)) pit.push(n);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true; m.castShadow = false; parent.add(m);
  let lastDig = -1;
  m.userData.dig = (k, heal = 0) => {  // 0 = natural slope, 1 = pit dug down to y = 0; heal greens the dug earth again
    const key = k + heal * 7; if (Math.abs(key - lastDig) < 1e-4) return; lastDig = key;
    for (const n of pit) { pos[n * 3 + 1] = base[n] * (1 - k); const c = cD.clone().lerp(cG, Math.max(1 - k, heal)); col.set([c.r, c.g, c.b], n * 3); }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// ---------- props ----------
export function chalet(kit, parent, [x, y, z], w = 8, d = 7, h = 5, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [w, 1.4, d], 0xe9e3d6, [0, 0, 0]);
  kit.box(g, [w, h - 1.4, d], 0x9a6a43, [0, 1.4, 0]);
  for (const s of [1, -1]) { const r = kit.box(g, [w + 1.2, 0.35, d * 0.62], 0x4b4f55, [0, 0, 0], { center: true }); r.position.set(0, h + d * 0.18, s * d * 0.26); r.rotation.x = s * 0.55; }
  kit.box(g, [w * 0.18, 0.9, 0.12], 0xf3e9c9, [-w * 0.22, 2.2, d / 2 + 0.02]); kit.box(g, [w * 0.18, 0.9, 0.12], 0xf3e9c9, [w * 0.22, 2.2, d / 2 + 0.02]);
  kit.box(g, [w * 0.7, 0.2, 0.9], 0x7a5434, [0, 3.0, d / 2 + 0.4]);
  return g;
}
export function conifer(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2, 6), kit.mat(0x7a5a3c)); tr.position.y = 1; g.add(tr);
  for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.4 - k * 0.6, 3.2, 7), kit.mat(0x3f7a45)); c.position.y = 2.6 + k * 1.6; c.castShadow = true; g.add(c); }
  return g;
}
export function cow(kit, parent, [x, y, z], rot = 0, spots = true) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [2.2, 1.0, 0.9], spots ? 0xf2eee6 : 0x8a5a3a, [0, 0.75, 0]);
  if (spots) { kit.box(g, [0.8, 0.6, 0.94], 0x3a2e28, [-0.3, 1.0, 0]); kit.box(g, [0.5, 0.4, 0.94], 0x3a2e28, [0.6, 0.85, 0]); }
  const head = new THREE.Group(); head.position.set(1.2, 1.35, 0); g.add(head);
  kit.box(head, [0.7, 0.55, 0.55], spots ? 0xf2eee6 : 0x8a5a3a, [0.2, -0.27, 0]);
  kit.box(head, [0.2, 0.2, 0.9], 0xe9d9b0, [0.1, 0.15, 0]);
  for (const [lx, lz] of [[0.8, 0.3], [0.8, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) kit.box(g, [0.2, 0.75, 0.2], 0x2f2925, [lx, 0, lz]);
  g.userData.head = head; return g;
}
export function truck(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [9, 0.5, 2.4], 0x2b2f33, [0, 0.7, 0]);
  kit.box(g, [2.2, 2.4, 2.4], 0xf2b632, [3.6, 1.0, 0]);
  kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [4.72, 2.2, 0]);
  kit.box(g, [6.2, 0.5, 2.5], 0x6b6f72, [-1.2, 1.1, 0]);
  for (let k = 0; k < 6; k++) kit.box(g, [5.6, 0.16 + (k % 3) * 0.08, 2.0], [0x8d9088, 0x7c8079, 0xa3a59c][k % 3], [-1.2, 1.6 + k * 0.28, 0]);
  for (const x of [3.3, -1.5, -3.2]) for (const z of [1.15, -1.15]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); w.castShadow = true; g.add(w);
  }
  parent.add(g); return g;
}

// soft round puff texture for steam / dust
let _puff = null;
export function puffTex() {
  if (_puff) return _puff;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _puff = new THREE.CanvasTexture(c); _puff.colorSpace = THREE.SRGBColorSpace; return _puff;
}
// steam emitter: n sprites rising from a rectangle [x0,z0,x1,z1] at height y
export function steam(parent, n, [x0, z0, x1, z1], y, { rise = 6, size = 2.2, speed = 0.35, color = 0xffffff, opacity = 0.55, seed = 1 } = {}) {
  const ps = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color, transparent: true, depthWrite: false, opacity: 0 }));
    const h1 = hash(i + seed, seed * 3.1), h2 = hash(seed * 7.7, i * 1.3), h3 = hash(i * 2.9, seed + 5);
    s.userData = { x: x0 + h1 * (x1 - x0), z: z0 + h2 * (z1 - z0), ph: h3, sp: speed * (0.7 + h1 * 0.6) };
    parent.add(s); ps.push(s);
  }
  return {
    sprites: ps,
    update(t, on = 1) {
      ps.forEach((s, i) => {
        const u = s.userData, p = (t * u.sp + u.ph) % 1;
        s.visible = on > 0.01;
        if (!s.visible) return;
        s.position.set(u.x + Math.sin(t * 0.9 + i) * 0.8 * p, y + p * rise, u.z + Math.cos(t * 0.7 + i) * 0.6 * p);
        const sc = size * (0.6 + p * 1.6); s.scale.set(sc, sc, 1);
        s.material.opacity = opacity * on * Math.sin(p * Math.PI);
      });
    },
  };
}

// light blade: additive translucent slab hanging from a roof gap. Pivot at top; rotate about the gap axis.
export function blade(parent, len, width, axis = 'x') {
  const piv = new THREE.Group(); parent.add(piv);
  const mat = new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const geo = axis === 'x' ? new THREE.BoxGeometry(len, 1, width) : new THREE.BoxGeometry(width, 1, len);
  geo.translate(0, -0.5, 0);
  const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = false; piv.add(m);
  piv.userData = { mesh: m, mat, axis };
  return piv;
}

// ---------- ground clutter: instanced grass tufts / flowers / rocks (adds texture so moving shots read as motion)
export function scatter(parent, n, pick, seed = 1, { geo = null, colors = [0x6ea552, 0x5c9645, 0x7fb860, 0x4f8a3e], sMin = 0.4, sMax = 0.95, yOff = 0 } = {}) {
  const g = geo || new THREE.ConeGeometry(0.45, 1.1, 4); if (!geo) g.translate(0, 0.45, 0);
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), n);
  m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
  const o = new THREE.Object3D(), c = new THREE.Color(); let k = 0, tries = 0, s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const items = [];
  while (k < n && tries < n * 20) {
    tries++;
    const p = pick(rnd); if (!p) continue;
    const [x, y, z] = p, sc = sMin + rnd() * (sMax - sMin);
    o.position.set(x, y + yOff, z); o.rotation.set((rnd() - 0.5) * 0.3, rnd() * 6.3, (rnd() - 0.5) * 0.3); o.scale.set(sc, sc * (0.7 + rnd() * 0.6), sc); o.updateMatrix();
    m.setMatrixAt(k, o.matrix); m.setColorAt(k, c.set(colors[Math.floor(rnd() * colors.length)]));
    items.push({ x, y: y + yOff, z, sc, ry: o.rotation.y }); k++;
  }
  m.count = k; parent.add(m); m.userData.items = items; return m;
}
