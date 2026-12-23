// Pantheon helpers: dimensions, instanced boxes, ring-sector walls, Rome filler blocks, carts, follow shots, counters.
import * as THREE from 'three';

// ---------- dimensions (metres). Rotunda centre at the origin, portico/piazza to +z.
export const R = 21.65;           // interior radius (43.3 m diameter)
export const WT = 6;              // wall thickness
export const RO = R + WT;         // outer radius of the drum
export const H = R;               // springing of the dome (height = diameter overall)
export const TOP = 2 * R;         // crown of the interior sphere
export const OCR = 4.1;           // oculus radius (~8.2 m)

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:color}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// unit hip roof: base 1 x 1 at y=0, top shrunk, height 1
export function hipGeo(topZ = 0.12, topX = 0.5) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * topZ); p.setX(i, p.getX(i) * topX); }
  g.computeVertexNormals(); return g;
}

// Ring sector solid. Angle b measured from +z toward +x: point = (r sin b, y, r cos b).
export function sectorGeo(r0, r1, b0, b1, y0, y1, n = 8, ends = true) {
  const pos = [];
  const P = (r, b, y) => [r * Math.sin(b), y, r * Math.cos(b)];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let i = 0; i < n; i++) {
    const ba = b0 + (b1 - b0) * i / n, bb = b0 + (b1 - b0) * (i + 1) / n;
    quad(P(r1, ba, y0), P(r1, bb, y0), P(r1, bb, y1), P(r1, ba, y1));          // outer
    quad(P(r0, ba, y0), P(r0, ba, y1), P(r0, bb, y1), P(r0, bb, y0));          // inner
    quad(P(r0, ba, y1), P(r1, ba, y1), P(r1, bb, y1), P(r0, bb, y1));          // top
    quad(P(r0, ba, y0), P(r0, bb, y0), P(r1, bb, y0), P(r1, ba, y0));          // bottom
  }
  if (ends) {
    quad(P(r0, b0, y0), P(r1, b0, y0), P(r1, b0, y1), P(r0, b0, y1));
    quad(P(r0, b1, y0), P(r0, b1, y1), P(r1, b1, y1), P(r1, b1, y0));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}

// Rome filler: ochre blocks with terracotta hip roofs and shutter bands, skipping where skip(x,z) is true.
export function romeBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 26, seed = 1, skip = () => false, minH = 12, maxH = 24 }) {
  const r = rng(seed), A = [], Rf = [], Wn = [];
  const ochres = [0xe7c08e, 0xdca77a, 0xf0d6a8, 0xd9906a, 0xeab98a, 0xf3e2c0, 0xcf8f62];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.93) continue;
    const w = cell * (0.74 + r() * 0.16), d = cell * (0.74 + r() * 0.16), h = minH + r() * (maxH - minH);
    A.push({ p: [cx, h / 2, cz], s: [w, h, d], c: ochres[Math.floor(r() * ochres.length)] });
    Rf.push({ p: [cx, h, cz], s: [w + 0.8, 3.2, d + 0.8] });
    for (let y = 3.5; y < h - 1.5; y += 3.2) {
      Wn.push({ p: [cx, y, cz], s: [w + 0.16, 1.5, d * 0.8] });
      Wn.push({ p: [cx, y, cz], s: [w * 0.8, 1.5, d + 0.16] });
    }
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xffffff, { unique: true }), A);
  instBoxes(g, kit.mat(0xb8603e, { unique: true }), Rf, true, hipGeo(0.15, 0.55));
  instBoxes(g, kit.mat(0x5f6e55, { unique: true }), Wn, false);
  return g;
}

// horse cart (faces +x)
export function cart(parent, kit, color = 0x8a5a3a) {
  const g = new THREE.Group();
  kit.box(g, [3.2, 0.9, 1.8], color, [-1.2, 0.8, 0]);
  kit.box(g, [3.0, 0.5, 1.6], 0xd8c39a, [-1.2, 1.7, 0]);                 // load
  for (const z of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 10), kit.mat(0x5a3d28)); w.rotation.x = Math.PI / 2; w.position.set(-1.2, 0.75, z); w.castShadow = true; g.add(w); }
  const horse = new THREE.Group(); horse.position.set(1.6, 0, 0); g.add(horse);
  kit.box(horse, [2.0, 0.9, 0.7], 0x7a5032, [0, 1.2, 0]);
  kit.box(horse, [0.5, 1.1, 0.45], 0x7a5032, [0.95, 1.6, 0]).rotation.z = -0.5;
  kit.box(horse, [0.8, 0.4, 0.4], 0x6b4429, [1.35, 2.35, 0]);
  const legs = [];
  for (const [x, z] of [[0.75, 0.25], [0.75, -0.25], [-0.75, 0.25], [-0.75, -0.25]]) legs.push(kit.box(horse, [0.2, 1.2, 0.2], 0x5e3c24, [x, 0, z]));
  g.userData.legs = legs;
  parent.add(g); return g;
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

// ---------- text sprite whose text can change (counters) ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 6 } = {}) {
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

// re-aim a kit.rod (unit cylinder along +y from its base) between two points
const _up = new THREE.Vector3(0, 1, 0);
export function aimRod(m, A, B) {
  const a = A.isVector3 ? A : new THREE.Vector3(...A), b = B.isVector3 ? B : new THREE.Vector3(...B);
  const d = b.clone().sub(a), len = d.length();
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, d.normalize()); m.scale.set(1, Math.max(1e-3, len), 1);
}
