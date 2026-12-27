// Qeswachaka helpers: analytic gorge terrain, growable grass-rope strands, helix bundles, villagers, llamas, huts.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const segGeo = new THREE.CylinderGeometry(1, 1, 1, 6); segGeo.translate(0, 0.5, 0);

// ---------- terrain ----------
export const n2 = (x, z) => Math.sin(x * 0.37 + z * 0.21) * 0.5 + Math.sin(x * 0.13 - z * 0.29 + 1.3) * 0.35 + Math.sin(x * 0.71 + z * 0.53 + 2.1) * 0.15;
export const XC = z => 4 * Math.sin(z / 50);                      // river centre line (gentle meander, 0 at the bridge)
export const RIM = 15;                                            // bank height above the riverbed datum (water at 0.3)
export function H(x, z) {
  const ax = Math.abs(x - XC(z));
  const W = 15 + 2 * Math.sin(z / 23 + 1) * Math.min(1, Math.abs(z) / 20);
  const wb = 4.5 + 0.8 * Math.sin(z / 17);
  if (ax < wb) return -1.5 + 0.3 * n2(x, z);
  if (ax < W) {
    const s = (ax - wb) / (W - wb);
    return -1.5 + 16.5 * Math.pow(s, 0.75) + 1.8 * n2(x * 1.7, z * 1.7) * s * (1 - s) * 4;
  }
  const d = ax - W;
  const flat = Math.min(1, Math.max(0, (Math.abs(z) - 7) / 6) + Math.max(0, (d - 12) / 6));   // flat apron at the abutments
  return RIM + 0.7 * n2(x * 0.5, z * 0.5) * Math.min(1, d / 4) * flat + Math.max(0, d - 25) * 0.35 + Math.max(0, d - 60) * 0.6;
}

function terrainMesh(x0, x1, z0, z1, step, hf) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hf(p.getX(i), p.getZ(i)));
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  const P = ng.attributes.position, N = ng.attributes.normal, col = new Float32Array(P.count * 3), c = new THREE.Color();
  const grassA = new THREE.Color(0xcdb46a), grassB = new THREE.Color(0xb99f55), grassC = new THREE.Color(0xa7a05a);
  const rockA = new THREE.Color(0x8e7f6c), rockB = new THREE.Color(0x7a6d5e), bed = new THREE.Color(0x5f5a52), snow = new THREE.Color(0xf4f6f8), hiRock = new THREE.Color(0x8d8a86);
  for (let i = 0; i < P.count; i += 3) {
    const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
    const ny = N.getY(i), r = (Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, rr = Math.abs(r);
    if (y > 150) c.copy(snow);
    else if (y > 95) c.copy(hiRock).lerp(rockB, rr * 0.5);
    else if (y < 0.6) c.copy(bed).lerp(rockB, rr * 0.4);
    else if (ny < 0.72) c.copy(rr > 0.5 ? rockA : rockB).lerp(bed, rr * 0.25);
    else c.copy(rr < 0.33 ? grassA : rr < 0.66 ? grassB : grassC);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true; return m;
}
export function terrain(parent) {
  const near = terrainMesh(-62, 62, -165, 165, 1.25, H);
  const far = terrainMesh(-520, 520, -520, 520, 13, (x, z) => (Math.abs(x - XC(z)) < 52 && Math.abs(z) < 158 ? -30 : H(x, z)));
  far.castShadow = false;
  parent.add(near, far);
  return { near, far };
}

// ---------- growable strand (cylinder segments along a curve) ----------
export function strand(parent, pts, r, material, n = 24) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => (p.isVector3 ? p : new THREE.Vector3(...p))));
  const P = curve.getSpacedPoints(n), g = new THREE.Group(); parent.add(g);
  const segs = []; let L = 0;
  for (let i = 0; i < n; i++) {
    const A = P[i], B = P[i + 1], len = A.distanceTo(B);
    const m = new THREE.Mesh(segGeo, material); m.castShadow = true;
    m.position.copy(A); m.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    m.userData = { len, c0: L }; L += len; segs.push(m); g.add(m);
  }
  let kk = 1;
  const apply = () => segs.forEach(m => {
    const vis = kk * L - m.userData.c0; m.visible = vis > 1e-3;
    const tip = Math.min(1, Math.max(0, vis / m.userData.len));
    m.scale.set(r, Math.max(1e-3, m.userData.len * tip * 1.02), r);
  });
  apply();
  return { group: g, curve, L, points: P, grow(k) { kk = Math.min(1, Math.max(0, k)); apply(); } };
}

// ---------- helix bundle: n tubes twisted around the x axis (length len) ----------
export function helixBundle(parent, { n, len, radii, k, tubeR, material, seg = 48 }) {
  const g = new THREE.Group(); parent.add(g);
  for (let i = 0; i < n; i++) {
    const R = radii(i), ph = (i / n) * Math.PI * 2 * (n > 6 ? 2.618 : 1);
    const pts = [];
    for (let s = 0; s <= seg; s++) { const x = -len / 2 + (len * s) / seg, a = ph + k * x; pts.push(new THREE.Vector3(x, Math.cos(a) * R, Math.sin(a) * R)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, tubeR, 5, false), material);
    tube.castShadow = true; g.add(tube);
  }
  return g;
}

// ---------- people, animals, buildings ----------
const ponchoGeo = new THREE.ConeGeometry(0.46, 0.8, 6), hatGeo = new THREE.CylinderGeometry(0.17, 0.26, 0.2, 8);
export function villager(kit, parent, [x, y, z], color) {
  const g = kit.person(parent, [x, y, z]);
  const p = new THREE.Mesh(ponchoGeo, kit.mat(color)); p.position.y = 1.0; p.castShadow = true; g.add(p);
  const h = new THREE.Mesh(hatGeo, kit.mat(0x3b2f2a)); h.position.y = 1.72; g.add(h);
  return g;
}
export function llama(kit, parent, [x, y, z], rotY = 0, color = 0xeee3cf) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [1.3, 0.6, 0.5], color, [0, 0.8, 0]);
  kit.box(g, [0.25, 0.85, 0.25], color, [0.55, 1.2, 0]);
  kit.box(g, [0.42, 0.24, 0.24], color, [0.68, 2.05, 0]);
  for (const s of [-1, 1]) kit.box(g, [0.06, 0.2, 0.06], color, [0.55, 2.25, s * 0.08]);
  for (const [lx, lz] of [[0.5, 0.17], [0.5, -0.17], [-0.5, 0.17], [-0.5, -0.17]]) kit.box(g, [0.12, 0.8, 0.12], color, [lx, 0, lz]);
  return g;
}
export function hut(kit, parent, [x, y, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [4.4, 2.3, 3.4], 0x9a8a76, [0, -0.3, 0]);
  kit.box(g, [0.9, 1.5, 0.1], 0x3e3128, [0.6, 0, 1.72]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.4, 4), kit.mat(0xc9a95c)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.0, 1, 0.8); roof.position.y = 3.2; roof.castShadow = true; g.add(roof);
  return g;
}
