// Seattle Central Library helpers: layout constants, instanced parts, the diamond skin, the book spiral,
// follow shots, live (counter) labels and path helpers.
import * as THREE from 'three';

// ---------- layout (metres). x: west (4th Ave, low) -> east (5th Ave, high). z: north/south.
export const GH = 12.5;                       // ground rise from 4th Ave to 5th Ave (two floors)
export const SX0 = -40, SX1 = 40;             // slope runs between these x
export const groundY = x => GH * Math.min(1, Math.max(0, (x - SX0) / (SX1 - SX0)));
export const AVE4 = -47, AVE5 = 47;            // avenue centre lines
export const NAIVE = { x0: -30, x1: 30, z0: -38, z1: 38, floors: 11, fh: 5 };
// five stable platforms: final (shifted) outlines and the stacked (unshifted) outline
export const PLAT = [
  { name: 'PARKING',  y0: 0,  y1: 7,    color: 0x9aa1a8, fin: [-30, 30, -38, 38] },
  { name: 'STAFF',    y0: 7,  y1: 12.5, color: 0xd8c7a6, fin: [-30, 34, -38, 36] },
  { name: 'MEETINGS', y0: 24, y1: 29,   color: 0xd8443a, fin: [-22, 36, -30, 34] },
  { name: 'BOOKS',    y0: 33, y1: 48,   color: 0xe9e2d4, fin: [-46, 24, -36, 44] },
  { name: 'OFFICES',  y0: 54, y1: 58,   color: 0x6f8fb4, fin: [-24, 32, -28, 30] },
];
export const STACK = [-30, 30, -38, 38];

// ---------- instancing ----------
export function instBoxes(parent, material, list, cast = true, colors = null) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (colors) m.setColorAt(i, new THREE.Color(colors[i])); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
const _o = new THREE.Object3D(), _z = new THREE.Vector3(0, 0, 1);
export function segMatrix(a, b, w, h, out, k = 1) {
  const bb = a.clone().lerp(b, Math.max(1e-3, k)), len = a.distanceTo(bb);
  _o.position.copy(a).add(bb).multiplyScalar(0.5);
  _o.quaternion.setFromUnitVectors(_z, b.clone().sub(a).normalize());
  _o.scale.set(w, h, len + w * 0.6); _o.updateMatrix(); return out.copy(_o.matrix);
}
export function instSegs(parent, material, segs, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, segs.length));
  const M = new THREE.Matrix4();
  segs.forEach((s, i) => m.setMatrixAt(i, segMatrix(s.a, s.b, s.w, s.h, M)));
  m.count = segs.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}
// regrow instanced segments: k(seg) -> 0..1
export function growSegs(m, segs, kf) {
  const M = new THREE.Matrix4(); let n = 0;
  segs.forEach(s => { const k = kf(s); if (k <= 0.001) return; m.setMatrixAt(n++, segMatrix(s.a, s.b, s.w, s.h, M, k)); });
  m.count = n; m.instanceMatrix.needsUpdate = true;
}

// ---------- the skin: outline rings -> faces (quads) with a diamond grid on each ----------
// rings: [{y, r:[x0,x1,z0,z1]}] bottom to top. Returns faces [{P(u,v)->V3, w, h, side, y0, y1}]
export function skinFaces(rings) {
  const faces = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    if (B.y - A.y < 0.01) continue;
    const corners = r => [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]];
    const ca = corners(A.r), cb = corners(B.r);
    for (let s = 0; s < 4; s++) {
      const a0 = new THREE.Vector3(ca[s][0], A.y, ca[s][1]), a1 = new THREE.Vector3(ca[(s + 1) % 4][0], A.y, ca[(s + 1) % 4][1]);
      const b0 = new THREE.Vector3(cb[s][0], B.y, cb[s][1]), b1 = new THREE.Vector3(cb[(s + 1) % 4][0], B.y, cb[(s + 1) % 4][1]);
      const P = (u, v) => a0.clone().lerp(a1, u).lerp(b0.clone().lerp(b1, u), v);
      faces.push({ P, a0, a1, b0, b1, w: Math.max(a0.distanceTo(a1), b0.distanceTo(b1)), h: B.y - A.y, side: s, y0: A.y, y1: B.y });
    }
  }
  return faces;
}
// one BufferGeometry per face list, faces ordered bottom first (drawRange reveals them)
export function facesGeo(faces) {
  const pos = [], cum = [0];
  faces.forEach(f => { for (const v of [f.a0, f.a1, f.b1, f.a0, f.b1, f.b0]) pos.push(v.x, v.y, v.z); cum.push(cum[cum.length - 1] + 6); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return { geo: g, cum };
}
// diamond net segments on each face, cell ~ `cell` metres
export function diamondSegs(faces, cell = 4.5, w = 0.32) {
  const segs = [];
  faces.forEach(f => {
    const nu = Math.max(2, Math.round(f.w / cell)), nv = Math.max(1, Math.round(f.h / (cell * 0.9)));
    // lines u - v*k = c and u + v*k = c in (i/nu, j/nv) lattice: connect lattice points diagonally
    for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) {
      const p = f.P(i / nu, j / nv);
      if (i < nu) segs.push({ a: p, b: f.P((i + 1) / nu, (j + 1) / nv), w, h: w, y: p.y });
      if (i > 0) segs.push({ a: p, b: f.P((i - 1) / nu, (j + 1) / nv), w, h: w, y: p.y });
    }
    // horizontal edges at the top and bottom of the face
    segs.push({ a: f.a0, b: f.a1, w: w * 1.3, h: w * 1.3, y: f.y0 }, { a: f.b0, b: f.b1, w: w * 1.3, h: w * 1.3, y: f.y1 });
  });
  return segs;
}
// silver expanded-metal mesh texture
export function meshTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#9aa6ae'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#e6ecef'; g.lineWidth = 3;
  for (let k = -64; k < 128; k += 12) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); g.beginPath(); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- follow shots ----------
export function withFollow(dir, shake = () => 0) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    const k = shake(t);
    if (k) { dir.cam.position.x += Math.sin(t * 47) * k; dir.cam.position.y += Math.sin(t * 61 + 1) * k * 0.7; }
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

// ---------- paths ----------
export function alongPath(pts, d) {
  let total = 0; const seg = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); total += l; }
  let x = Math.min(Math.max(d, 0), total);
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i]) return pts[i].clone().lerp(pts[i + 1], x / seg[i]); x -= seg[i]; }
  return pts[pts.length - 1].clone();
}
export const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);

// ---------- vehicles ----------
export function bus(kit, parent, color = 0x2f6fb3) {
  const g = new THREE.Group();
  kit.box(g, [12, 2.8, 2.5], color, [0, 0.5, 0]);
  kit.box(g, [12.05, 0.9, 2.55], 0x2d3a46, [0, 1.9, 0]);
  kit.box(g, [11.6, 0.3, 2.2], 0xf2f2f2, [0, 3.3, 0]);
  for (const x of [-4, 4]) for (const z of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w); }
  parent.add(g); return g;
}
