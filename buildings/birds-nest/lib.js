// Bird's Nest helpers: the saddle-shaped elliptical surface, the steel weave (instanced boxes),
// the stepped concrete bowl, a crackle-glaze texture, a low-poly Eiffel Tower, live labels and follow shots.
import * as THREE from 'three';

// ---------- dimensions (metres) ----------
export const A = 166, B = 147;                 // half-length / half-width of the footprint (333 x 294 m)
export const RIM = th => 55 - 13 * Math.cos(2 * th);   // saddle: ~42 m at the ends, ~68 m along the long sides
export const OPEN = [95, 66];                  // final (enlarged) roof opening, half-axes
export const OPEN_SMALL = [70, 38];            // opening when the sliding roof was still in the brief
const ROOF_DIP = 5;

// point on the nest skin. s in [0,1]: facade (ground -> rim); s in [1,2]: roof (rim -> opening); s in [2,2.35]: infill to the small opening
export function skin(th, s, out = new THREE.Vector3()) {
  const c = Math.cos(th), sn = Math.sin(th);
  if (s <= 1) {
    const r = 1 + 0.035 * Math.sin(Math.PI * s * 0.85);
    return out.set(A * r * c, RIM(th) * s, B * r * sn);
  }
  const u = s - 1, r1 = 1 + 0.035 * Math.sin(Math.PI * 0.85);
  const ax = A * r1 + (OPEN[0] - A * r1) * u, bz = B * r1 + (OPEN[1] - B * r1) * u;
  return out.set(ax * c, RIM(th) - ROOF_DIP * u + 2.5 * Math.sin(Math.PI * Math.min(u, 1)), bz * sn);
}

// instanced boxes from segment list [{a:V3, b:V3, w, h}]
const _o = new THREE.Object3D(), _z = new THREE.Vector3(0, 0, 1);
export function segMatrix(a, b, w, h, out) {
  const len = a.distanceTo(b);
  _o.position.copy(a).add(b).multiplyScalar(0.5);
  _o.quaternion.setFromUnitVectors(_z, b.clone().sub(a).normalize());
  _o.scale.set(w, h, len + w * 0.6); _o.updateMatrix(); return out.copy(_o.matrix);
}
export function instSegs(parent, material, segs, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, segs.length));
  const M = new THREE.Matrix4();
  segs.forEach((s, i) => { s.M = segMatrix(s.a, s.b, s.w, s.h, new THREE.Matrix4()); m.setMatrixAt(i, s.M); });
  m.count = segs.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m);
  m.frustumCulled = false; return m;
}

// the weave: primaries (24 x 2 spirals), secondaries (random zig-zags), inner rings, infill toward the small opening
export function weaveSegs(rng) {
  const prim = [], sec = [], infill = [];
  const ds = 1 / 9;
  const push = (list, th0, s0, th1, s1, w, extra = {}) => list.push({ a: skin(th0, s0), b: skin(th1, s1), w, h: w * 0.9, s: (s0 + s1) / 2, th: th0, ...extra });
  for (let k = 0; k < 24; k++) {
    const th0 = (k / 24) * Math.PI * 2;
    for (const d of [1, -1]) {
      const slope = 0.62 * d;
      for (let s = 0; s < 2 - 1e-6; s += ds) push(prim, th0 + slope * s, s, th0 + slope * (s + ds), s + ds, 3.0, { k, d });
    }
  }
  // secondary members: random zig-zag polylines across facade and roof
  for (let n = 0; n < 150; n++) {
    let th = rng() * Math.PI * 2, s = rng() * 1.6;
    const d = rng() < 0.5 ? 1 : -1, slope = (0.25 + rng() * 1.1) * d, steps = 2 + Math.floor(rng() * 4);
    for (let q = 0; q < steps && s < 1.98; q++) {
      const s1 = Math.min(1.98, s + ds * (0.7 + rng() * 0.8)), th1 = th + slope * (s1 - s) + (rng() - 0.5) * 0.05;
      push(sec, th, s, th1, s1, 1.8); th = th1; s = s1;
    }
  }
  // inner rings at the big opening (u = 1 -> s = 2) and at the small opening (s = 2.35)
  const ring = (list, s, w) => { for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2, b = ((i + 1) / 96) * Math.PI * 2; push(list, a, s, b, s, w); } };
  ring(prim, 1.999, 3.4); ring(prim, 1.0, 2.6);
  // infill between big and small opening (dropped together with the sliding roof)
  for (let k = 0; k < 24; k++) for (const d of [1, -1]) {
    const th0 = (k / 24) * Math.PI * 2, slope = 0.62 * d;
    for (let s = 2; s < 2.35 - 1e-6; s += 0.0875) { const s1 = Math.min(2.35, s + 0.0875); push(infill, th0 + slope * s, s, th0 + slope * s1, s1, 2.6); }
  }
  ring(infill, 2.35, 3.2);
  for (let n = 0; n < 50; n++) { const th = rng() * Math.PI * 2, s = 2 + rng() * 0.3; push(infill, th, s, th + (rng() - 0.5) * 0.25, s + 0.05, 1.6); }
  return { prim, sec, infill };
}


// stepped concrete bowl: tiers between inner ellipse (pitch) and outer ellipse
export function bowlGeo({ tiers = 14, inX = 78, inZ = 52, outX = 151, outZ = 132, h = 44, seg = 96 }) {
  const pos = [], col = [];
  const cTread = new THREE.Color(0xc94a3c), cRiser = new THREE.Color(0x8e2c24), cWall = new THREE.Color(0xa8392f);
  const P = (rx, rz, y, a) => [rx * Math.cos(a), y, rz * Math.sin(a)];
  const quad = (p0, p1, p2, p3, c) => { pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b); };
  for (let i = 0; i < tiers; i++) {
    const k0 = i / tiers, k1 = (i + 1) / tiers;
    const rx0 = inX + (outX - inX) * k0, rz0 = inZ + (outZ - inZ) * k0, rx1 = inX + (outX - inX) * k1, rz1 = inZ + (outZ - inZ) * k1;
    const y0 = h * Math.pow(k0, 1.1) + 1, y1 = h * Math.pow(k1, 1.1) + 1;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2, b = ((j + 1) / seg) * Math.PI * 2;
      quad(P(rx0, rz0, y0, a), P(rx0, rz0, y1, a), P(rx0, rz0, y1, b), P(rx0, rz0, y0, b), cRiser);   // riser
      quad(P(rx0, rz0, y1, a), P(rx1, rz1, y1, a), P(rx1, rz1, y1, b), P(rx0, rz0, y1, b), cTread);   // tread
    }
  }
  for (let j = 0; j < seg; j++) {                                                                  // outer wall
    const a = (j / seg) * Math.PI * 2, b = ((j + 1) / seg) * Math.PI * 2;
    quad(P(outX, outZ, h + 1, a), P(outX, outZ, 0, a), P(outX, outZ, 0, b), P(outX, outZ, h + 1, b), cWall);
    quad(P(inX, inZ, 1, a), P(inX, inZ, 0, a), P(inX, inZ, 0, b), P(inX, inZ, 1, b), cRiser);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}
export const tierPoint = (tiers, i, a, { inX = 78, inZ = 52, outX = 151, outZ = 132, h = 44 } = {}) => {
  const k = (i + 0.55) / tiers, k1 = (i + 1) / tiers;
  const rx = inX + (outX - inX) * k, rz = inZ + (outZ - inZ) * k, y = h * Math.pow(k1, 1.1) + 1;
  return new THREE.Vector3(rx * Math.cos(a), y, rz * Math.sin(a));
};

// crackle-glaze canvas: returns {map, glow}
export function crackleTextures(rng) {
  const mk = () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; return c; };
  const c1 = mk(), c2 = mk(), g1 = c1.getContext('2d'), g2 = c2.getContext('2d');
  g1.fillStyle = '#b9d3c4'; g1.fillRect(0, 0, 1024, 1024);
  g2.fillStyle = '#000'; g2.fillRect(0, 0, 1024, 1024);
  for (let n = 0; n < 260; n++) {
    let x = rng() * 1024, y = rng() * 1024, a = rng() * Math.PI * 2;
    const steps = 3 + Math.floor(rng() * 6), w = 2 + rng() * 5;
    g1.strokeStyle = '#3f4a46'; g2.strokeStyle = '#fff'; g1.lineWidth = w; g2.lineWidth = w + 3;
    g1.beginPath(); g2.beginPath(); g1.moveTo(x, y); g2.moveTo(x, y);
    for (let q = 0; q < steps; q++) { a += (rng() - 0.5) * 1.6; const L = 30 + rng() * 70; x += Math.cos(a) * L; y += Math.sin(a) * L; g1.lineTo(x, y); g2.lineTo(x, y); }
    g1.stroke(); g2.stroke();
  }
  const t1 = new THREE.CanvasTexture(c1), t2 = new THREE.CanvasTexture(c2);
  t1.colorSpace = THREE.SRGBColorSpace; t1.wrapS = t1.wrapT = t2.wrapS = t2.wrapT = THREE.RepeatWrapping;
  return { map: t1, glow: t2 };
}

// low-poly Eiffel Tower, 300 m tall at scale 1
export function eiffel(parent, kit, color = 0x6b5a4a) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color);
  const legGeo = new THREE.CylinderGeometry(4, 9, 60, 4);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const l = new THREE.Mesh(legGeo, m); l.position.set(sx * 30, 30, sz * 30); l.rotation.set(sz * 0.42, Math.PI / 4, -sx * 0.42); l.castShadow = true; g.add(l);
  }
  kit.box(g, [60, 5, 60], color, [0, 57, 0]);
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(9, 27, 60, 4), m); mid.rotation.y = Math.PI / 4; mid.position.y = 90; mid.castShadow = true; g.add(mid);
  kit.box(g, [26, 4, 26], color, [0, 116, 0]);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 9, 160, 4), m); top.rotation.y = Math.PI / 4; top.position.y = 198; top.castShadow = true; g.add(top);
  kit.box(g, [8, 6, 8], color, [0, 274, 0]);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1, 22, 4), m); sp.position.y = 290; g.add(sp);
  return g;
}

// text sprite whose text can change per frame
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

// follow shots (camera from a function) + an additive camera shake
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
    if (k) { dir.cam.position.x += Math.sin(t * 47) * k; dir.cam.position.y += Math.sin(t * 61 + 1) * k * 0.7; dir.cam.rotation.z += Math.sin(t * 39) * k * 0.004; }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}
