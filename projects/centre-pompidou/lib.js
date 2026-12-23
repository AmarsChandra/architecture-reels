// Centre Pompidou helpers: instanced parts, oriented instanced segments, gerberette geometry,
// Haussmann filler, follow shots, updatable text sprite, polyline helpers.
import * as THREE from 'three';

// ---------- layout (metres). Building centred on x = 0, long axis along z. Piazza to the west (-x).
export const HX = 24;                 // column lines at x = ±24 (48 m clear span)
export const OX = 30.4;               // outer tie-rod line
export const NF = 14, BAY = 12.8;     // 14 portal frames, 12.8 m apart
export const Z0 = -(NF - 1) * BAY / 2; // first frame z (-83.2)
export const LV = 7, NL = 6, TOP = 42; // truss levels at y = 7..42
export const PZ = { x0: -95, x1: -OX };  // piazza / west half of the site
export const SITE = { x0: -95, x1: 31, z0: -86, z1: 86 };
export const fz = k => Z0 + k * BAY;

const _o = new THREE.Object3D();
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  list.forEach((o, i) => { _o.position.set(...o.p); _o.rotation.set(0, o.r || 0, 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced segments from A to B ([x,y,z]) with cross-section w x h (box) or radius (cylinder)
const _up = new THREE.Vector3(0, 1, 0);
export function instSegs(parent, material, list, { round = false, cast = true } = {}) {
  const geo = round ? new THREE.CylinderGeometry(1, 1, 1, 8) : new THREE.BoxGeometry(1, 1, 1);
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  list.forEach((o, i) => {
    A.set(...o.a); B.set(...o.b); const len = A.distanceTo(B);
    _o.position.copy(A).add(B).multiplyScalar(0.5);
    _o.quaternion.setFromUnitVectors(_up, B.clone().sub(A).normalize());
    _o.scale.set(o.w, len + (o.extra ?? 0), o.h ?? o.w); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// generic instanced mesh with full transforms: list of {p, q (Quaternion), s}
export function instAny(parent, material, geo, list, cast = false) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  list.forEach((o, i) => { _o.position.set(...o.p); _o.quaternion.copy(o.q); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
  m.count = list.length; m.castShadow = cast; parent.add(m); return m;
}

// gerberette: pivot at origin (on the column), short inner arm toward -x (1.6 m), long outer arm toward +x (6.4 m).
// Deep at the pivot, tapering to both tips. 8 m overall.
export function gerberetteGeo() {
  const g = new THREE.BoxGeometry(8, 1, 1, 8, 1, 1); g.translate(2.4, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), d = x < 0 ? 1 - (-x / 1.6) * 0.35 : 1 - (x / 6.4) * 0.6;
    p.setY(i, p.getY(i) * 1.5 * d); p.setZ(i, p.getZ(i) * 0.75);
  }
  g.computeVertexNormals(); return g;
}

// unit mansard: base 1 x 1 at y=0, top narrowed
export function mansardGeo(top = 0.42, taperX = 0) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * top); if (taperX) p.setX(i, p.getX(i) * taperX); }
  g.computeVertexNormals(); return g;
}

// Haussmann-ish filler: cream blocks with slate mansards, chimneys, window bands, balconies
export function parisBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 30, seed = 1, skip = () => false }) {
  const r = rng(seed), A = [], R = [], C = [], Wn = [], Bal = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.92) continue;
    const w = cell * (0.74 + r() * 0.12), d = cell * (0.74 + r() * 0.12), h = 15 + r() * 7;
    A.push({ p: [cx, h / 2, cz], s: [w, h, d] });
    R.push({ p: [cx, h, cz], s: [w, 4.5, d] });
    for (let k = 0; k < 4; k++) C.push({ p: [cx - w / 3 + r() * w * 0.66, h + 4.5, cz - d / 3 + r() * d * 0.66], s: [1.2, 2.2, 0.8] });
    for (let y = 4; y < h - 2; y += 3.3) Wn.push({ p: [cx, y, cz], s: [w + 0.15, 1.3, d * 0.82] });
    Bal.push({ p: [cx, h - 3.2, cz], s: [w + 0.5, 0.25, d + 0.5] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xeadcc0, { unique: true }), A);
  instBoxes(g, kit.mat(0x66717f, { unique: true }), R, true, mansardGeo(0.5, 0.8));
  instBoxes(g, kit.mat(0xc98d6e, { unique: true }), C);
  instBoxes(g, kit.mat(0x7f93a6, { unique: true }), Wn, false);
  instBoxes(g, kit.mat(0x3b4048, { unique: true }), Bal, false);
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

export function alongPath(pts, d) {
  let total = 0; const seg = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); total += l; }
  let x = Math.min(Math.max(d, 0), total);
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i]) return pts[i].clone().lerp(pts[i + 1], x / seg[i]); x -= seg[i]; }
  return pts[pts.length - 1].clone();
}
export const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);
