// Notre-Dame helpers: instanced boxes/segments, gable roofs, pointed-arch curves, Paris filler, path follow.
import * as THREE from 'three';

// layout (metres). Cathedral axis along x, west front at -x, apse at +x. Seine arms at |z| 55..105.
export const HV = 33, SP = 24, RIDGE = 43;          // wall top, vault springing, roof ridge
export const NZ = 6.5, NW = 7.3;                     // nave inner wall plane, outer face
export const AZ = 19.5, CZ = 22.5;                   // aisle outer wall, buttress pier centre
export const X0 = -50, X1 = 46, BL = 8;              // nave/choir extent, bay length
export const XB = Array.from({ length: 13 }, (_, k) => X0 + k * BL);   // bay edges
export const TX0 = 4, TX1 = 16, TXC = 10, TZ = 22.5; // transept arms
export const ISL = { x0: -320, x1: 140, z: 55 }, BANK = 105;

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// instanced segments: list of {a:V3, b:V3, w, h}; keep list order (reveal with mesh.count)
export function instSegs(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), Z = new THREE.Vector3(0, 0, 1);
  list.forEach((s, i) => {
    const dir = s.b.clone().sub(s.a), len = dir.length();
    d.position.copy(s.a).add(s.b).multiplyScalar(0.5);
    d.quaternion.setFromUnitVectors(Z, dir.normalize()); d.scale.set(s.w, s.h ?? s.w, len + (s.ext ?? 0.1)); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// unit gable prism: base 1x1 at y 0, ridge along x at y 1 (top narrowed in z)
export function gableGeo(top = 0.03) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setZ(i, p.getZ(i) * top);
  g.computeVertexNormals(); return g;
}
// unit mansard (Paris roofs)
export function mansardGeo(top = 0.42, taperX = 0) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * top); if (taperX) p.setX(i, p.getX(i) * taperX); }
  g.computeVertexNormals(); return g;
}

// pointed arch from springer A to springer B (same y), crown `rise` above. Returns n+1 points per half: [left..apex], [right..apex]
export function archHalves(A, B, rise, n = 5) {
  const a = A.distanceTo(B) / 2, c = Math.max(0.01, (rise * rise - a * a) / (2 * a)), R = a + c;
  const ph0 = Math.PI, ph1 = Math.atan2(rise, -c);
  const map = (u, v) => A.clone().lerp(B, (u + a) / (2 * a)).add(new THREE.Vector3(0, v, 0));
  const L = [], Rr = [];
  for (let k = 0; k <= n; k++) {
    const ph = ph0 + (ph1 - ph0) * k / n, u = c + R * Math.cos(ph), v = R * Math.sin(ph);
    L.push(map(u, v)); Rr.push(map(-u, v));
  }
  return [L, Rr];
}

// Haussmann-ish filler: cream blocks with slate mansards + chimneys + window bands
export function parisBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 30, seed = 1, skip = () => false }) {
  const r = rng(seed), A = [], R = [], C = [], Wn = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.92) continue;
    const w = cell * (0.74 + r() * 0.12), d = cell * (0.74 + r() * 0.12), h = 15 + r() * 7;
    A.push({ p: [cx, h / 2, cz], s: [w, h, d] });
    R.push({ p: [cx, h, cz], s: [w, 4.5, d] });
    for (let k = 0; k < 3; k++) C.push({ p: [cx - w / 3 + r() * w * 0.66, h + 4.5, cz - d / 3 + r() * d * 0.66], s: [1.2, 2.2, 0.8] });
    for (let y = 4; y < h - 2; y += 3.3) Wn.push({ p: [cx, y, cz], s: [w + 0.15, 1.3, d * 0.8] }, { p: [cx, y, cz], s: [w * 0.8, 1.3, d + 0.15] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xe9dcc2, { unique: true }), A);
  instBoxes(g, kit.mat(0x6a7584, { unique: true }), R, true, mansardGeo(0.5, 0.8));
  instBoxes(g, kit.mat(0xc98d6e, { unique: true }), C);
  instBoxes(g, kit.mat(0x8396a8, { unique: true }), Wn, false);
  return g;
}

// position along a polyline (array of Vector3) at fraction f (0..1)
export function alongPath(pts, f) {
  const seg = []; let total = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); total += l; }
  let x = Math.min(1, Math.max(0, f)) * total;
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i]) return pts[i].clone().lerp(pts[i + 1], x / (seg[i] || 1)); x -= seg[i]; }
  return pts[pts.length - 1].clone();
}

// simple arrow along +z (length L), for force arrows
export function arrow(kit, parent, color, L = 6) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { emissive: color, emissiveIntensity: 0.5 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, L * 0.62, 10), m); shaft.rotation.x = Math.PI / 2; shaft.position.z = L * 0.31; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.25, L * 0.38, 12), m); head.rotation.x = Math.PI / 2; head.position.z = L * 0.62 + L * 0.19; g.add(head);
  return g;
}
