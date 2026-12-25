// Florence Cathedral dome helpers: dome profile, octagonal shell sides (grow by drawRange), city blocks with
// terracotta roofs, oxen, carts, follow shots and a counter label.
import * as THREE from 'three';

// ---------- layout (metres). Crossing centre at the origin, nave to -x (west), floor y = 0.
export const SP = 52;                 // dome springs 52 m above the floor
export const R = 22;                  // inner half-width of the octagon (44 m across)
export const R2 = 26.4;               // outer shell profile
export const NR = 36;                 // courses (rings) per shell
export const C8 = Math.cos(Math.PI / 8);
// pointed "fifth" arch: inscribed radius at height y above the springing
export const prof = (Rr, y) => Math.sqrt((1.6 * Rr) ** 2 - y * y) - 0.6 * Rr;
const topOf = (Rr, rEnd) => Math.sqrt((1.6 * Rr) ** 2 - (rEnd + 0.6 * Rr) ** 2);
export const YI = topOf(R, 3.2);      // inner shell top (rel. springing)
export const YO = topOf(R2, 7.4);     // outer shell top
export const inner = { rin: y => prof(R, y), rout: y => prof(R, y) + 2.2, ytop: YI };
export const outer = { rin: y => prof(R2, y) - 0.8, rout: y => prof(R2, y), ytop: YO };
export const solid = { rin: y => prof(R, Math.min(y, YI)), rout: y => prof(R2, y), ytop: YO };

// corner point of side k (face centred at angle k*45deg) for an inscribed radius r
export const corner = (r, a) => [Math.cos(a) * r / C8, Math.sin(a) * r / C8];
export const sideAng = k => k * Math.PI / 4;

// one side (web) of an octagonal shell as a closed solid strip, ring by ring (bottom first) -> drawRange growth
export function shellSide(spec, k, n = NR) {
  const a0 = sideAng(k) - Math.PI / 8, a1 = sideAng(k) + Math.PI / 8, pos = [];
  const P = (r, a, y) => { const [x, z] = corner(r, a); return [x, SP + y, -z]; };
  const tri = (A, B, C) => pos.push(...A, ...B, ...C);
  const quad = (A, B, C, D) => { tri(A, B, C); tri(A, C, D); };
  for (let j = 0; j < n; j++) {
    const y0 = spec.ytop * j / n, y1 = spec.ytop * (j + 1) / n;
    const i0a = P(spec.rin(y0), a0, y0), i0b = P(spec.rin(y0), a1, y0), i1a = P(spec.rin(y1), a0, y1), i1b = P(spec.rin(y1), a1, y1);
    const o0a = P(spec.rout(y0), a0, y0), o0b = P(spec.rout(y0), a1, y0), o1a = P(spec.rout(y1), a0, y1), o1b = P(spec.rout(y1), a1, y1);
    quad(o0a, o0b, o1b, o1a);           // outer face
    quad(i0b, i0a, i1a, i1b);           // inner face
    quad(i0a, o0a, o1a, i1a);           // edge a
    quad(o0b, i0b, i1b, o1b);           // edge b
    quad(i1a, o1a, o1b, i1b);           // top cap of this course
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.userData.perRing = pos.length / 3 / n;
  return g;
}
export function buildShell(parent, spec, material, n = NR) {
  const g = new THREE.Group(); parent.add(g);
  const sides = [];
  for (let k = 0; k < 8; k++) {
    const m = new THREE.Mesh(shellSide(spec, k, n), material); m.castShadow = m.receiveShadow = true; g.add(m); sides.push(m);
  }
  g.userData.sides = sides;
  g.userData.grow = f => sides.forEach(m => { const r = Math.round(Math.max(0, Math.min(1, f)) * n); m.geometry.setDrawRange(0, r * m.geometry.userData.perRing); m.visible = r > 0; });
  return g;
}

// ---------- instancing ----------
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.c != null) m.setColorAt(i, col.set(o.c)); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function segBox(parent, A, B, w, h, material) {
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len + 0.05), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), B.clone().sub(A).normalize());
  m.castShadow = true; parent.add(m); return m;
}
// vertical octagonal prism (flat faces), centred at x,z
export function octPrism(parent, material, [x, y, z], r, h, rotate = 0) {
  const geo = new THREE.CylinderGeometry(r / C8, r / C8, h, 8); geo.rotateY(Math.PI / 8 + rotate); geo.translate(0, h / 2, 0);
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
export function octCone(parent, material, [x, y, z], r, h) {
  const geo = new THREE.ConeGeometry(r / C8, h, 8); geo.rotateY(Math.PI / 8); geo.translate(0, h / 2, 0);
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// ---------- Florence filler: plastered blocks with terracotta hip roofs ----------
export function florenceBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 24, seed = 1, skip = () => false }) {
  const r = rng(seed), A = [], Rf = [], Wn = [];
  const walls = [0xead9b8, 0xe3c79a, 0xf0e2c6, 0xd9b48a, 0xe8cfa6, 0xf3e9d6];
  const roofs = [0xc0623e, 0xb5573a, 0xc97049, 0xa94f33];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2 + (r() - 0.5) * 3, cz = z + cell / 2 + (r() - 0.5) * 3;
    if (skip(cx, cz) || r() > 0.93) continue;
    const w = cell * (0.66 + r() * 0.16), d = cell * (0.66 + r() * 0.16), h = 11 + r() * 11;
    A.push({ p: [cx, h / 2, cz], s: [w, h, d], c: walls[Math.floor(r() * walls.length)] });
    Rf.push({ p: [cx, h, cz], s: [w * 1.06, 3 + r() * 1.5, d * 1.06], c: roofs[Math.floor(r() * roofs.length)] });
    for (let y = 3.5; y < h - 2; y += 3.4) Wn.push({ p: [cx, y, cz], s: [w + 0.15, 1.2, d * 0.7] });
  }
  const g = new THREE.Group(); parent.add(g);
  const roofGeo = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); roofGeo.rotateY(Math.PI / 4); roofGeo.translate(0, 0.5, 0);
  instBoxes(g, kit.mat(0xffffff, { unique: true }), A);
  instBoxes(g, kit.mat(0xffffff, { unique: true }), Rf, true, roofGeo);
  instBoxes(g, kit.mat(0x5b4a3c, { unique: true }), Wn, false);
  return g;
}

// ---------- ox (low poly) with walking legs ----------
export function ox(parent, kit, [x, y, z] = [0, 0, 0], color = 0xd8c7a8) {
  const g = new THREE.Group(); parent.add(g); g.position.set(x, y, z);
  kit.box(g, [2.6, 1.3, 1.15], color, [0, 0.9, 0]);
  kit.box(g, [0.8, 0.75, 0.7], color, [1.55, 1.45, 0]);
  kit.box(g, [0.35, 0.35, 0.5], 0x3a2f28, [1.95, 1.35, 0]);
  for (const s of [1, -1]) kit.rod(g, [1.6, 1.85, 0.2 * s], [1.75, 2.35, 0.65 * s], 0.06, 0xf4efe2);
  const legs = [];
  for (const [lx, lz] of [[0.95, 0.4], [0.95, -0.4], [-0.95, 0.4], [-0.95, -0.4]]) {
    const piv = new THREE.Group(); piv.position.set(lx, 0.95, lz); g.add(piv);
    kit.box(piv, [0.28, 0.95, 0.28], color, [0, -0.95, 0]); legs.push(piv);
  }
  g.userData.walk = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + (i % 3 ? Math.PI : 0)) * 0.35));
  return g;
}
// two-wheeled cart, optional load colour; returns group with .roll(t)
export function cart(parent, kit, [x, y, z] = [0, 0, 0], load = 0xb25a3c) {
  const g = new THREE.Group(); parent.add(g); g.position.set(x, y, z);
  kit.box(g, [3.2, 0.25, 1.7], 0x8a6240, [0, 0.9, 0]);
  kit.box(g, [3.2, 0.5, 0.12], 0x7a5434, [0, 1.1, 0.8]); kit.box(g, [3.2, 0.5, 0.12], 0x7a5434, [0, 1.1, -0.8]);
  if (load != null) kit.box(g, [2.6, 0.7, 1.4], load, [0, 1.15, 0]);
  kit.rod(g, [1.6, 1.0, 0.35], [3.6, 1.0, 0.35], 0.06, 0x7a5434); kit.rod(g, [1.6, 1.0, -0.35], [3.6, 1.0, -0.35], 0.06, 0x7a5434);
  const wheels = [];
  for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.15, 10), kit.mat(0x5a4030)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.75, 0.95 * s); g.add(w); wheels.push(w);
  }
  g.userData.roll = d => wheels.forEach(w => (w.rotation.y = d / 0.75));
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
