// Forbidden City helpers: instanced boxes, concave hip roofs, instanced dougong bracket sets, the hall, the terrace.
import * as THREE from 'three';

// ---------- hall dimensions (metres, hall-local: y=0 is the floor the stone bases sit on) ----------
export const HALL = {
  nx: 12, nz: 6, W: 64, D: 37,            // 12 x 6 = 72 columns, 11 x 5 bays
  baseH: 0.5, colH: 10, colR: 0.62,       // column from 0.5 to 10.5
  beamY: 10.5, beamH: 1.0,                // beams 10.5..11.5
  brY: 11.5,                              // lower dougong 11.5..13.6
  eaveY: 13.5, eaveH: 4.5, eaveW: 80, eaveD: 53,
  upWallY: 17, upWallH: 3.5, upW: 52, upD: 25,
  upBrY: 20.5,
  roofY: 22.5, roofH: 10, roofW: 68, roofD: 42,
};
export const colX = i => -HALL.W / 2 + i * HALL.W / (HALL.nx - 1);
export const colZ = j => -HALL.D / 2 + j * HALL.D / (HALL.nz - 1);

// terrace tiers (centred at TZ in hall-local z)
export const TER = { h: 8, tiers: [[118, 86], [104, 74], [90, 62]], z: 4 };

export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Concave hip roof. Unit coords (x,z in [-.5,.5], y in [0,1]) -> world point.
export function roofPoint(o, x, y, z) {
  const f = 1 - Math.pow(1 - y, o.power ?? 2.2);
  const sx = 1 - (1 - o.ridge) * f, sz = 1 - (1 - o.ridgeD) * f;
  const cx = Math.abs(x) * 2, cz = Math.abs(z) * 2;
  const corner = Math.pow(Math.min(cx, cz), 5) * Math.pow(1 - y, 2);
  return new THREE.Vector3(x * o.W * sx, y * o.H + (o.up ?? 1.4) * corner, z * o.D * sz);
}
export function hipRoofGeo(o, seg = 16) {
  const g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = roofPoint(o, p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
// tile ribs running down the slopes: list of [A, B] segments (gives the roof texture + motion up close)
export function roofRibs(o, step = 1.7, segs = 5) {
  const L = [], up = new THREE.Vector3(0, 0.14, 0);
  const run = (fx) => { for (let k = 0; k < segs; k++) L.push([fx(k / segs).add(up), fx((k + 1) / segs).add(up)]); };
  for (const s of [1, -1]) {
    for (let x = -0.5 + step / o.W / 2; x < 0.5; x += step / o.W) run(y => roofPoint(o, x, y * 0.97, s * 0.5));
    for (let z = -0.5 + step / o.D / 2; z < 0.5; z += step / o.D) run(y => roofPoint(o, s * 0.5, y * 0.97, z));
  }
  return L;
}

// ---------- dougong bracket sets (instanced; every set can pop / squeeze / shear independently) ----------
const BR_PARTS = [
  { s: [1.0, 0.45, 1.0], p: [0, 0.22, 0], c: 0x2f6f8f },
  { s: [2.6, 0.38, 0.45], p: [0, 0.64, 0], c: 0x3f9a82 },
  { s: [0.45, 0.38, 1.9], p: [0, 0.64, 0.3], c: 0x2f6f8f },
  { s: [0.55, 0.3, 0.55], p: [-1.05, 0.98, 0], c: 0xd9b24a },
  { s: [0.55, 0.3, 0.55], p: [1.05, 0.98, 0], c: 0xd9b24a },
  { s: [0.55, 0.3, 0.55], p: [0, 0.98, 1.05], c: 0xd9b24a },
  { s: [3.4, 0.38, 0.45], p: [0, 1.32, 0.45], c: 0x3f9a82 },
  { s: [0.45, 0.38, 2.9], p: [0, 1.32, 0.8], c: 0x2f6f8f },
  { s: [4.2, 0.4, 0.5], p: [0, 1.85, 1.2], c: 0x3f9a82 },
  { s: [0.5, 0.42, 3.8], p: [0, 1.85, 1.4], c: 0x2f6f8f },
];
export function bracketSets(parent, kit, sets) {
  const meshes = BR_PARTS.map(pt => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(...pt.s), kit.mat(pt.c, { unique: true, roughness: 0.7 }), sets.length);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
  });
  const d = new THREE.Object3D(), M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  function update(fn) {
    sets.forEach((s, i) => {
      const { pop = 1, squeeze = 0, shear = 0, dy = 0 } = fn(s, i);
      BR_PARTS.forEach((pt, k) => {
        if (pop <= 0.001) { meshes[k].setMatrixAt(i, Z); return; }
        const h = pt.p[1];
        d.position.set(pt.p[0] + shear * h, h * (1 - squeeze), pt.p[2]);
        d.rotation.set(0, 0, 0); d.scale.set(1, 1 - squeeze * 0.5, 1); d.updateMatrix();
        M.makeRotationY(s.r); M.premultiply(new THREE.Matrix4().makeTranslation(s.p[0], s.p[1] + dy, s.p[2]));
        M.multiply(new THREE.Matrix4().makeScale(pop, pop, pop)); M.multiply(d.matrix);
        meshes[k].setMatrixAt(i, M);
      });
    });
    meshes.forEach(m => (m.instanceMatrix.needsUpdate = true));
  }
  return { meshes, update };
}
// bracket positions around a rectangle W x D at height y (outward-facing)
export function rectSets(W, D, y, step) {
  const out = [], nx = Math.round(W / step), nz = Math.round(D / step);
  for (let i = 0; i <= nx; i++) { const x = -W / 2 + i * W / nx; out.push({ p: [x, y, D / 2], r: 0, u: i / nx, side: 'S' }, { p: [x, y, -D / 2], r: Math.PI, u: i / nx, side: 'N' }); }
  for (let j = 1; j < nz; j++) { const z = -D / 2 + j * D / nz; out.push({ p: [W / 2, y, z], r: Math.PI / 2, u: j / nz, side: 'E' }, { p: [-W / 2, y, z], r: -Math.PI / 2, u: j / nz, side: 'W' }); }
  return out;
}

// instanced thin boxes along segments [[A,B],...]
export function segInst(parent, material, segs, w = 0.25, h = 0.25, cast = false) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, segs.length));
  const d = new THREE.Object3D(), Zp = new THREE.Vector3(0, 0, 1);
  segs.forEach(([A, B], i) => {
    d.position.copy(A).add(B).multiplyScalar(0.5);
    d.quaternion.setFromUnitVectors(Zp, B.clone().sub(A).normalize());
    d.scale.set(w, h, A.distanceTo(B) + 0.05); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  });
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// low-poly dragon head spout (local +z = outward)
export function dragonList(edges, spacing) {
  // edges: [{a:[x,z], b:[x,z], y, out:[nx,nz], skip:(x,z)=>bool}]
  const out = [];
  for (const e of edges) {
    const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), n = Math.round(len / spacing);
    for (let k = 0; k <= n; k++) {
      const x = e.a[0] + (e.b[0] - e.a[0]) * k / n, z = e.a[1] + (e.b[1] - e.a[1]) * k / n;
      if (e.skip && e.skip(x, z)) continue;
      out.push({ x, z, y: e.y, nx: e.out[0], nz: e.out[1], r: Math.atan2(e.out[0], e.out[1]), tier: e.tier, face: e.face });
    }
  }
  return out;
}
