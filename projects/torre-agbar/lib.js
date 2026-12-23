// Torre Agbar helpers: follow shots, the morphing skin (glass box -> concrete box -> elliptical bullet),
// window / blind / louvre instancing, Eixample blocks, Barcelona vehicles.
import * as THREE from 'three';

export const HT = 144;            // height (m)
export const RX = 20, RZ = 17;    // elliptical plan half-axes (m)
export const Y0F = 0.6;           // the curve of the bullet starts at this height fraction
export const DOMEF = 0.86;        // glass dome above this fraction
export const DEG = Math.PI / 180;

// Adds support for shots with fn(t, u) -> {pos, look} (punch FOV still applies).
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
// piecewise path through keyframes [[pos, look], ...] at u in 0..1 (smooth between keys, never stops)
export function path(keys, u) {
  const n = keys.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), k0 = x - i;
  const k = 0.3 * k0 + 0.7 * (k0 * k0 * (3 - 2 * k0));
  const L = (a, b) => a.map((v, j) => v + (b[j] - v) * k);
  return { pos: L(keys[i][0], keys[i + 1][0]), look: L(keys[i][1], keys[i + 1][1]) };
}

// bullet profile: straight walls, then an elliptical shoulder closing at the top
export function prof(f) {
  if (f <= Y0F) return 1;
  const u = Math.min(1, (f - Y0F) / (1 - Y0F));
  return Math.sqrt(Math.max(0, 1 - u * u));
}
// plan radius at angle a, height fraction f for form {round, dome}
export function radiusAt(a, f, form) {
  const c = Math.cos(a), s = Math.sin(a);
  const re = 1 / Math.sqrt((c / RX) ** 2 + (s / RZ) ** 2);
  const rb = 1 / Math.max(Math.abs(c) / RX, Math.abs(s) / RZ);
  const base = rb + (re - rb) * form.round;
  return base * (1 + (prof(f) - 1) * form.dome);
}
export const ptAt = (a, f, form, out = 0) => { const r = radiusAt(a, f, form) + out; return [Math.cos(a) * r, f * HT, -Math.sin(a) * r]; };
// yaw that faces a surface element outward (flat faces for the box, radial-ish for the ellipse)
export function yawAt(a, form) {
  const c = Math.cos(a), s = Math.sin(a);
  const boxYaw = Math.abs(c) / RX > Math.abs(s) / RZ ? (c > 0 ? 0 : Math.PI) : (s > 0 ? Math.PI / 2 : -Math.PI / 2);
  const ellYaw = Math.atan2(s / (RZ * RZ), c / (RX * RX));           // gradient of the ellipse
  let d = ellYaw - boxYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  return boxYaw + d * form.round;
}
// slope of the bullet wall (radians from vertical) at height fraction f
export function tiltAt(f, form) {
  const df = 0.004, r0 = prof(Math.max(0, f - df)), r1 = prof(Math.min(1, f + df));
  const dr = (r1 - r0) * 18.5 * form.dome, dy = 2 * df * HT;
  return Math.atan2(-dr, dy);
}

// Skin: L rings x M columns of quads (non-indexed, one colour per quad) + top cap.
// Material group 0 = body (below DOMEF), group 1 = crown.
export function skinMesh(materials, L = 60, M = 72) {
  const quads = [];
  for (let i = 0; i < L; i++) for (let j = 0; j < M; j++) quads.push({ i, j, f: (i + 0.5) / L, a: (j + 0.5) / M * Math.PI * 2 });
  quads.sort((A, B) => (A.f >= DOMEF) - (B.f >= DOMEF));
  const nBody = quads.findIndex(q => q.f >= DOMEF);
  const capN = M;
  const NV = quads.length * 6 + capN * 3;
  const pos = new Float32Array(NV * 3), col = new Float32Array(NV * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.addGroup(0, nBody * 6, 0); g.addGroup(nBody * 6, NV - nBody * 6, 1);
  const mesh = new THREE.Mesh(g, materials); mesh.castShadow = mesh.receiveShadow = true;
  let lastForm = '';
  const set = (o, p) => { pos[o] = p[0]; pos[o + 1] = p[1]; pos[o + 2] = p[2]; };
  mesh.userData.quads = quads;
  mesh.userData.setForm = form => {
    const key = form.round.toFixed(3) + ',' + form.dome.toFixed(3);
    if (key === lastForm) return; lastForm = key;
    quads.forEach((q, n) => {
      const a0 = q.j / M * Math.PI * 2, a1 = (q.j + 1) / M * Math.PI * 2, f0 = q.i / L, f1 = (q.i + 1) / L;
      const A = ptAt(a0, f0, form), B = ptAt(a1, f0, form), C = ptAt(a1, f1, form), D = ptAt(a0, f1, form);
      const o = n * 18; set(o, A); set(o + 3, B); set(o + 6, C); set(o + 9, A); set(o + 12, C); set(o + 15, D);
    });
    for (let j = 0; j < capN; j++) {
      const o = quads.length * 18 + j * 9;
      set(o, ptAt(j / M * Math.PI * 2, 1, form)); set(o + 3, ptAt((j + 1) / M * Math.PI * 2, 1, form)); set(o + 6, [0, HT, 0]);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  // colour every quad with fn(q, out: THREE.Color); cap takes the colour of quad 'capColor'
  const tmp = new THREE.Color();
  mesh.userData.paint = (fn, capColor) => {
    quads.forEach((q, n) => { fn(q, tmp); for (let v = 0; v < 6; v++) { const o = (n * 6 + v) * 3; col[o] = tmp.r; col[o + 1] = tmp.g; col[o + 2] = tmp.b; } });
    for (let v = 0; v < capN * 3; v++) { const o = quads.length * 18 + v * 3; col[o] = capColor.r; col[o + 1] = capColor.g; col[o + 2] = capColor.b; }
    g.attributes.color.needsUpdate = true;
  };
  return mesh;
}

// The 4,500 windows: 60 rows x 75, scattered in 120 slots per row (irregular, like the real facade)
export function windowSites(rng) {
  const out = [];
  for (let r = 0; r < 60; r++) {
    const y = 3 + r * 1.88, slots = [...Array(120).keys()];
    for (let k = slots.length - 1; k > 0; k--) { const m = Math.floor(rng() * (k + 1)); [slots[k], slots[m]] = [slots[m], slots[k]]; }
    for (let n = 0; n < 75; n++) out.push({ a: (slots[n] + 0.5) / 120 * Math.PI * 2, f: y / HT, r, d: rng() });
  }
  return out;
}

// Eixample block: chamfered octagon ring of buildings with a courtyard
export function eixampleBlock(THREE_, half, chamfer, depth, h) {
  const oct = (H, C) => { const s = new THREE.Shape(); const p = [[-H + C, -H], [H - C, -H], [H, -H + C], [H, H - C], [H - C, H], [-H + C, H], [-H, H - C], [-H, -H + C]]; s.moveTo(...p[0]); p.slice(1).forEach(q => s.lineTo(...q)); s.closePath(); return s; };
  const sh = oct(half, chamfer);
  const hole = oct(half - depth, Math.max(2, chamfer - depth * 0.4)); sh.holes.push(new THREE.Path(hole.getPoints()));
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); return g;
}

// Barcelona taxi (black with yellow doors), facing +x
export function taxi(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.2, 0.9, 1.8], 0x1c1c1e, [0, 0.35, 0]);
  kit.box(g, [1.9, 0.9, 1.84], 0xf2c230, [0.1, 0.35, 0]);
  kit.box(g, [2.3, 0.75, 1.6], 0x1c1c1e, [-0.2, 1.25, 0]);
  kit.box(g, [2.35, 0.5, 1.62], 0x2d3a46, [-0.2, 1.35, 0]);
  kit.box(g, [0.5, 0.25, 0.3], 0x7fe07a, [-0.2, 1.95, 0], { emissive: 0x4fd04a, emissiveIntensity: 0.6 });
  for (const [dx, dz] of [[1.3, 0.85], [-1.3, 0.85], [1.3, -0.85], [-1.3, -0.85]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.38, dz); g.add(w);
  }
  return g;
}
// city bus (red), facing +x
export function bus(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [12, 2.6, 2.55], 0xd8352a, [0, 0.35, 0]);
  kit.box(g, [12.05, 0.9, 2.6], 0x26313b, [0, 1.5, 0]);
  kit.box(g, [12, 0.25, 2.4], 0xf4f1ea, [0, 2.95, 0]);
  for (const x of [-3.8, 3.8]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, s * 1.2); g.add(w); }
  return g;
}
// tram (white + green), 3 cars, facing +x, length ~32 m
export function tram(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * 10.8;
    kit.box(g, [10.4, 2.9, 2.65], 0xf4f4f0, [x, 0.4, 0]);
    kit.box(g, [10.45, 1.0, 2.7], 0x2a3440, [x, 1.65, 0]);
    kit.box(g, [10.45, 0.35, 2.7], 0x3fa65a, [x, 0.55, 0]);
  }
  kit.box(g, [2, 0.3, 0.3], 0x333333, [0, 3.3, 0]);
  return g;
}
