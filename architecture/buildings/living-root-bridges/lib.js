// Living root bridges helpers: growable root strands, rubber fig, areca palm, Khasi-style hut, rain, foam.
import * as THREE from 'three';

// Shared unit cylinder, base at origin, length 1 along +y.
const segGeo = new THREE.CylinderGeometry(1, 1, 1, 6); segGeo.translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0);

// A root strand made of short cylinder segments along a Catmull-Rom curve.
// .grow(k) shows the first k (0..1) of its length; .thick(f) multiplies its radius.
export function strand(parent, pts, r, material, n = 18) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => (p.isVector3 ? p : new THREE.Vector3(...p))));
  const P = curve.getSpacedPoints(n), g = new THREE.Group(); parent.add(g);
  const segs = []; let L = 0;
  for (let i = 0; i < n; i++) {
    const A = P[i], B = P[i + 1], len = A.distanceTo(B);
    const m = new THREE.Mesh(segGeo, material); m.castShadow = true;
    m.position.copy(A); m.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    m.userData = { len, c0: L }; L += len; segs.push(m); g.add(m);
  }
  let th = 1, kk = 1;
  const apply = () => segs.forEach(m => {
    const vis = kk * L - m.userData.c0;
    m.visible = vis > 1e-3;
    const tip = Math.min(1, Math.max(0, vis / m.userData.len));
    // taper the last ~25% so growing tips look like root tips
    const s = r * th * (0.55 + 0.45 * Math.min(1, (L - m.userData.c0) / (L * 0.25 + 1e-6)));
    m.scale.set(s, Math.max(1e-3, m.userData.len * tip), s);
  });
  apply();
  return { group: g, curve, L, points: P, grow(k) { kk = Math.min(1, Math.max(0, k)); apply(); }, thick(f) { th = f; apply(); }, tipAt(k) { return curve.getPointAt(Math.min(1, Math.max(0, k))); } };
}

export function figTree(kit, parent, [x, y, z], P) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const bark = kit.mat(0x7d6b58), leaf = kit.mat(0x3f7f3a), leaf2 = kit.mat(0x4f9444);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.3, 17, 9), bark); tr.position.y = 8.5; tr.castShadow = tr.receiveShadow = true; g.add(tr);
  // buttress roots
  for (let a = 0; a < 7; a++) {
    const ang = a / 7 * Math.PI * 2, b = kit.box(g, [3.6, 2.2, 0.5], 0x75634f, [Math.cos(ang) * 1.9, 0, Math.sin(ang) * 1.9]);
    b.rotation.y = -ang;
  }
  const branches = [];
  const bdefs = [[0.0, 13, 7], [1.2, 14, 6], [2.4, 15, 7], [3.5, 13.5, 6.5], [4.6, 15, 6], [5.6, 14, 7]];
  for (const [ang, h, len] of bdefs) {
    const A = new THREE.Vector3(0, h, 0), B = new THREE.Vector3(Math.cos(ang) * len, h + 3.5, Math.sin(ang) * len);
    const m = new THREE.Mesh(segGeo, bark); m.position.copy(A); m.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize()); m.scale.set(0.45, A.distanceTo(B), 0.45); m.castShadow = true; g.add(m);
    branches.push(B.clone().add(g.position));
  }
  const crowns = [];
  const cdefs = [[0, 22, 0, 7.5], [5, 20, 3, 5.5], [-5, 20.5, -2, 5.5], [3, 21, -5, 5.2], [-3, 21, 5, 5.2], [6, 19.5, -3, 4.5], [-6, 19, 3, 4.5], [0, 25, 1, 5]];
  cdefs.forEach(([cx, cy, cz, r], i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), i % 2 ? leaf : leaf2); m.position.set(cx, cy, cz); m.castShadow = true; g.add(m); crowns.push(m);
  });
  return { group: g, branches, crowns, trunkR: 1.6 };
}

export function palm(kit, parent, [x, y, z], h = 12, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, h, 6), kit.mat(0x9c8d72)); t.position.y = h / 2; t.castShadow = true; g.add(t);
  const lf = kit.mat(0x5a9a45);
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Group(); p.position.y = h; p.rotation.y = i / 7 * Math.PI * 2 + seed; g.add(p);
    const l = kit.box(p, [3.2, 0.08, 0.7], 0x5a9a45, [1.5, 0, 0]); l.material = lf; p.rotation.z = -0.45;
  }
  kit.box(g, [0.6, 0.6, 0.6], 0xc98a2e, [0.25, h - 0.9, 0]);   // betel nut bunch
  return g;
}

export function hut(kit, parent, [x, y, z], rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  for (const [px, pz] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) kit.box(g, [0.25, 1.2, 0.25], 0x6b5642, [px, 0, pz]);
  kit.box(g, [4.6, 0.3, 3.6], 0x8a6d4f, [0, 1.2, 0]);
  kit.box(g, [4.2, 2.2, 3.2], 0xc9a77c, [0, 1.5, 0]);
  kit.box(g, [0.9, 1.5, 0.1], 0x4a3a2c, [0.8, 1.5, 1.62]);
  for (const s of [1, -1]) { const r = kit.box(g, [5.2, 0.25, 2.7], 0x8f7a4e, [0, 0, 0]); r.position.set(0, 4.25, s * 1.0); r.rotation.x = s * 0.62; }
  return g;
}

// Rain streaks that follow a centre point; .update(t, cx, cz, amount 0..1)
export function rain(parent, n = 900, seed = 3) {
  const m = new THREE.MeshBasicMaterial({ color: 0xdfeaf2, transparent: true, opacity: 0.55, fog: false });
  const geo = new THREE.BoxGeometry(0.05, 1.5, 0.05);
  const im = new THREE.InstancedMesh(geo, m, n); im.frustumCulled = false; parent.add(im);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const d = []; for (let i = 0; i < n; i++) d.push([R() * 70 - 35, R() * 70 - 35, R() * 40, 18 + R() * 8]);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.12), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  return {
    mesh: im,
    update(t, cx, cy, cz, amount) {
      const nOn = Math.floor(n * amount); im.count = nOn; im.visible = nOn > 0;
      for (let i = 0; i < nOn; i++) {
        const [dx, dz, y0, v] = d[i];
        const y = cy - 12 + (((y0 - t * v) % 40) + 40) % 40;
        p.set(cx + dx + (y - cy) * 0.12, y, cz + dz); M.compose(p, q, sc); im.setMatrixAt(i, M);
      }
      im.instanceMatrix.needsUpdate = true;
    },
  };
}
