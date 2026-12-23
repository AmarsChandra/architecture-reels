// Hagia Sophia helpers: dimensions, instanced boxes, pendentive / arch / dome geometry, Constantinople filler,
// carts, ships, minarets, follow shots, counters.
import * as THREE from 'three';

// ---------- dimensions (metres). Nave centre at the origin; long axis east-west along x (semi-domes at +-x).
export const R = 15.5;            // dome radius (about 31 m across)
export const AY = 24.5;           // springing line of the four great arches
export const BY = AY + R;         // top of the pendentive ring (40 m)
export const WH = 3.2;            // window ring (drum) height
export const DY = BY + WH;        // base of the dome shell
export const H1 = 8;              // first, shallow dome rise
export const H2 = 12;             // rebuilt, steeper dome rise (crown about 55 m)
export const PW = 6;              // pier size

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

// unit hip roof: base 1 x 1 at y=0, height 1
export function hipGeo(topZ = 0.12, topX = 0.5) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * topZ); p.setX(i, p.getX(i) * topX); }
  g.computeVertexNormals(); return g;
}

// Pendentive surface: the part of a sphere (radius R*sqrt2, centred at the springing line) that lies
// inside the square bay but outside the dome ring. Seen from above these are the four "corner gaps" filled in.
export function pendentiveGeo(nTheta = 96, nR = 8) {
  const Rp = R * Math.SQRT2, pos = [], idx = [];
  for (let i = 0; i <= nTheta; i++) {
    const th = i / nTheta * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    const rmax = R / Math.max(Math.abs(c), Math.abs(s));
    for (let j = 0; j <= nR; j++) {
      const r = R + (rmax - R) * j / nR;
      pos.push(r * c, AY + Math.sqrt(Math.max(0, Rp * Rp - r * r)), r * s);
    }
  }
  for (let i = 0; i < nTheta; i++) for (let j = 0; j < nR; j++) {
    const a = i * (nR + 1) + j, b = (i + 1) * (nR + 1) + j;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}

// Flat corner triangle between the dome circle and the square corner (the "gap"), at height 0, corner quadrant (sx, sz)
export function cornerGapGeo(sx, sz, n = 12) {
  const pos = [];
  const C = [sx * R, 0, sz * R];
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI / 2, a1 = ((k + 1) / n) * Math.PI / 2;
    const p0 = [sx * R * Math.cos(a0), 0, sz * R * Math.sin(a0)], p1 = [sx * R * Math.cos(a1), 0, sz * R * Math.sin(a1)];
    pos.push(...C, ...p0, ...p1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

// Semicircular arch (half annulus) in the XY plane, extruded along +z by depth. Springing at y=0.
export function archRingGeo(r0, r1, depth, seg = 16) {
  const s = new THREE.Shape();
  s.moveTo(r1, 0); s.absarc(0, 0, r1, 0, Math.PI, false); s.lineTo(-r0, 0); s.absarc(0, 0, r0, Math.PI, 0, true); s.lineTo(r1, 0);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
}
// Semicircular tympanum (filled half disc) with radius r, extruded depth
export function tympanumGeo(r, depth) {
  const s = new THREE.Shape(); s.moveTo(r, 0); s.absarc(0, 0, r, 0, Math.PI, false); s.lineTo(r, 0);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
}

// spherical cap of base radius R and rise h, base at y=0. Optional sector [phi0, phiLen].
export function capGeo(h, rOff = 0, phi0 = 0, phiLen = Math.PI * 2, wSeg = 40) {
  const Rs = (R * R + h * h) / (2 * h), thc = Math.acos((Rs - h) / Rs);
  const g = new THREE.SphereGeometry(Rs + rOff, wSeg, 10, phi0, phiLen, 0, thc);
  g.translate(0, h - Rs, 0); return g;
}
export const capRadius = h => (R * R + h * h) / (2 * h);

// Constantinople filler: whitewashed / ochre houses with terracotta hip roofs and window bands
export function cityBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 18, seed = 1, skip = () => false, minH = 6, maxH = 14 }) {
  const r = rng(seed), A = [], Rf = [], Wn = [];
  const cols = [0xf1e6d0, 0xe7c896, 0xdcae82, 0xf3ede0, 0xd99a74, 0xe9d3a8, 0xc9b49a];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.94) continue;
    const w = cell * (0.68 + r() * 0.2), d = cell * (0.68 + r() * 0.2), h = minH + r() * (maxH - minH);
    A.push({ p: [cx, h / 2, cz], s: [w, h, d], c: cols[Math.floor(r() * cols.length)] });
    Rf.push({ p: [cx, h, cz], s: [w + 0.8, 2.6, d + 0.8] });
    for (let y = 2.2; y < h - 1.2; y += 3) {
      Wn.push({ p: [cx, y, cz], s: [w + 0.14, 1.2, d * 0.7] });
      Wn.push({ p: [cx, y, cz], s: [w * 0.7, 1.2, d + 0.14] });
    }
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xffffff, { unique: true }), A);
  instBoxes(g, kit.mat(0xb65a3a, { unique: true }), Rf, true, hipGeo(0.15, 0.55));
  instBoxes(g, kit.mat(0x4f5d6b, { unique: true }), Wn, false);
  return g;
}

// ox cart (faces +x), legs animate via userData.legs
export function cart(parent, kit, color = 0x8a5a3a) {
  const g = new THREE.Group();
  kit.box(g, [3.2, 0.9, 1.8], color, [-1.2, 0.8, 0]);
  kit.box(g, [3.0, 0.6, 1.6], [0xd8c39a, 0xc96f4a, 0x9fb36a][Math.abs(color) % 3], [-1.2, 1.7, 0]);
  for (const z of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 10), kit.mat(0x5a3d28)); w.rotation.x = Math.PI / 2; w.position.set(-1.2, 0.75, z); w.castShadow = true; g.add(w); }
  const ox = new THREE.Group(); ox.position.set(1.7, 0, 0); g.add(ox);
  kit.box(ox, [2.1, 1.0, 0.9], 0x7a5032, [0, 1.0, 0]);
  kit.box(ox, [0.7, 0.7, 0.7], 0x6b4429, [1.25, 1.4, 0]);
  kit.box(ox, [0.1, 0.4, 0.9], 0xe8dcc0, [1.2, 2.0, 0]);
  const legs = [];
  for (const [x, z] of [[0.75, 0.3], [0.75, -0.3], [-0.75, 0.3], [-0.75, -0.3]]) legs.push(kit.box(ox, [0.22, 1.0, 0.22], 0x5e3c24, [x, 0, z]));
  g.userData.legs = legs;
  parent.add(g); return g;
}

// sailing ship (faces +x)
export function ship(parent, kit, hull = 0x6b4a2f, sail = 0xf4ecd8) {
  const g = new THREE.Group();
  kit.box(g, [16, 2.4, 4.6], hull, [0, -0.8, 0]);
  kit.box(g, [4, 1.6, 4.2], hull, [-6, 1.6, 0]);
  for (const [x, h] of [[-1, 12], [4, 9]]) {
    kit.box(g, [0.4, h, 0.4], 0x4a3524, [x, 1.4, 0]);
    const s = kit.box(g, [0.25, h * 0.6, 4.4], sail, [x + 0.4, 1.4 + h * 0.3, 0]); s.castShadow = true;
  }
  parent.add(g); return g;
}

// minaret: pencil shaft with balconies and a cone cap; origin at its base
export function minaret(parent, kit, H = 58) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(0xefe6d6), cap = kit.mat(0x6f7c86);
  const add = (geo, y, mm = m) => { const o = new THREE.Mesh(geo, mm); o.position.y = y; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(2.6, 2.8, 6, 12), 3);
  add(new THREE.CylinderGeometry(1.7, 2.0, H - 10, 12), (H - 10) / 2 + 6);
  for (const y of [H * 0.55, H * 0.8]) add(new THREE.CylinderGeometry(2.6, 2.1, 1.2, 12), y);
  add(new THREE.CylinderGeometry(1.4, 1.5, 4, 12), H - 2);
  add(new THREE.ConeGeometry(1.75, 9, 12), H + 4.5, cap);
  return g;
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
