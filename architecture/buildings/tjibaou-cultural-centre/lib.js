// Tjibaou Cultural Centre helpers: instanced rods, the peninsula outline, the "case" (double-skin hut),
// the traditional great hut, palms and columnar pines.
import * as THREE from 'three';

const _o = new THREE.Object3D(), _y = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- layout (metres). Ridge path along x, ocean to -z (north), lagoon to +z (south).
export const zPath = x => 14 * (x / 125) ** 2 - 4;                 // the 250 m spine, x in [-125, 125]
export const slope = x => 28 * x / (125 * 125);
export const zNorth = x => -62 - 8 * Math.sin(x / 38);
export const zSouth = x => 74 + 9 * Math.sin(x / 52 + 1);
export const zGarden = x => zSouth(x) - 18 + 4 * Math.sin(x / 20);  // the Kanak path through the garden
export const X0 = -420, XTIP = 200;

// instanced rods: segs = [{a:Vector3, b:Vector3, r?}]
export function instRods(parent, material, segs, radius, cast = false, sides = 4) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, sides); geo.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, segs.length));
  segs.forEach((s, i) => {
    const d = s.b.clone().sub(s.a), len = d.length();
    _o.position.copy(s.a); _o.quaternion.setFromUnitVectors(_y, d.normalize()); _o.scale.set(s.r ?? radius, len, s.r ?? radius); _o.updateMatrix();
    m.setMatrixAt(i, _o.matrix);
  });
  m.count = segs.length; m.userData.n = segs.length; m.castShadow = cast; m.receiveShadow = false; parent.add(m); return m;
}

// peninsula outline as a THREE.Shape in (x, -z) plane coordinates (Shape is rotated -PI/2 about x)
export function peninsulaGeo(off = 0) {
  const s = new THREE.Shape(), pts = [];
  for (let x = X0; x <= XTIP - 30; x += 8) pts.push([x, zNorth(x) - off]);
  const xa = XTIP - 30, za = zNorth(xa) - off, zb = zSouth(xa) + off, cz = (za + zb) / 2, rz = (zb - za) / 2;
  for (let k = 1; k < 16; k++) { const a = -Math.PI / 2 + k / 16 * Math.PI; pts.push([xa + Math.cos(a) * 40, cz + Math.sin(a) * rz]); }
  for (let x = XTIP - 30; x >= X0; x -= 8) pts.push([x, zSouth(x) + off]);
  pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g;
}

// ---------- the case: curved iroko ribs + slats (outer skin), inner wall with louvres, roof, steel ties.
// Opening (flat back) faces local +z (the path). Returns parts for animation.
export function buildCase(parent, kit, c, M, opts = {}) {
  const { R, H } = c, N = opts.ribs ?? 11;
  const g = new THREE.Group(); g.position.set(c.x, 0, c.z); g.rotation.y = c.rot || 0; parent.add(g);
  const ribsG = new THREE.Group(); g.add(ribsG);
  const steelG = new THREE.Group(); g.add(steelG);
  const ribs = [], slats = [], tubes = [], ties = [], tips = [], hs = [], ths = [];
  for (let i = 0; i < N; i++) {
    const th = -1.95 + 3.9 * i / (N - 1);
    hs.push(H * (0.58 + 0.42 * Math.pow(Math.cos(th / 2.3), 3)) * (i % 2 ? 0.93 : 1)); ths.push(th);
  }
  const pt = (i, s, k = 1) => { const r = R * k * (1 + 0.05 * Math.sin(Math.PI * s) - 0.42 * Math.pow(s, 2.6)); return V(r * Math.sin(ths[i]), s * hs[i], -r * Math.cos(ths[i])); };
  const ptY = (i, y, k = 1) => pt(i, Math.min(1, y / hs[i]), k);
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 6; k++) ribs.push({ a: pt(i, k / 6), b: pt(i, (k + 1) / 6) });
    tips.push(pt(i, 1));
  }
  const sl = opts.slat ?? 1.1;
  for (let i = 0; i < N - 1; i++) {
    const ymax = Math.min(hs[i], hs[i + 1]) * 0.62;
    for (let y = sl * 0.7; y < ymax; y += sl) slats.push({ a: ptY(i, y), b: ptY(i + 1, y) });
    for (const f of [0.3, 0.5, 0.7]) { const y = f * H; if (y < Math.min(hs[i], hs[i + 1]) * 0.9) tubes.push({ a: ptY(i, y, 0.93), b: ptY(i + 1, y, 0.93) }); }
    const [y1, y2] = i % 2 ? [0.3 * H, 0.5 * H] : [0.5 * H, 0.7 * H];
    if (y2 < Math.min(hs[i], hs[i + 1]) * 0.9) { ties.push({ a: ptY(i, y1, 0.93), b: ptY(i + 1, y2, 0.93) }); ties.push({ a: ptY(i + 1, y1, 0.93), b: ptY(i, y2, 0.93) }); }
  }
  const sc = R / 7;
  const ribMesh = instRods(ribsG, M.rib, ribs, (opts.ribR ?? 0.3) * (opts.small ? sc : 1), true);
  const slatMesh = instRods(ribsG, M.rib, slats, (opts.slatR ?? 0.09) * (opts.small ? sc : 1), !opts.small);
  const tubeMesh = instRods(steelG, M.steel, tubes, 0.16 * (opts.small ? sc : 1));
  const tieMesh = instRods(steelG, M.steel, ties, 0.07 * (opts.small ? sc : 1));
  // inner skin, roof
  const ri = R * 0.7, Hi = H * 0.5;
  const innerMat = opts.innerMat || M.inner;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(ri, ri, Hi, 22, 1, true), innerMat);
  inner.position.y = Hi / 2; inner.castShadow = inner.receiveShadow = true; g.add(inner);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(ri * 1.12, ri * 1.12, H * 0.02, 22), M.roof); cap.position.y = Hi + H * 0.01; cap.castShadow = true; g.add(cap);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(ri * 0.95, H * 0.12, 22), M.roof); roof.position.y = Hi + H * 0.08; roof.castShadow = true; g.add(roof);
  // louvre bands: static dark rings, or animated flaps
  const flaps = [];
  const bandYs = [0.9, 1.5, 2.1, Hi - 1.9, Hi - 1.3, Hi - 0.7].map(y => (opts.small ? y * sc * 0.6 : y));
  if (opts.flaps) {
    const n = 18, w = 2 * Math.PI * ri / n * 0.97, fh = opts.small ? 0.25 * sc : 0.55;
    const fg = new THREE.BoxGeometry(w, fh, opts.small ? 0.03 : 0.07);
    for (const y of bandYs) for (let j = 0; j < n; j++) {
      const a = (j + 0.5) / n * Math.PI * 2, piv = new THREE.Group();
      piv.position.set((ri + 0.05) * Math.sin(a), y, -(ri + 0.05) * Math.cos(a)); piv.rotation.y = -a;
      const f = new THREE.Mesh(fg, M.flap); f.castShadow = !opts.small; piv.add(f); g.add(piv); flaps.push(f);
    }
  } else {
    for (const y of [1.5, Hi - 1.3]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(ri + 0.04, ri + 0.04, 1.8, 22, 1, true), M.band); b.position.y = y; g.add(b); }
  }
  // door on the path side
  kit.box(g, [ri * 0.6, Math.min(3.2, Hi * 0.4), 0.3], 0x3b3530, [0, 0, ri - 0.1]);
  g.updateMatrixWorld(true);
  const world = tips.map(p => g.localToWorld(p.clone()));
  const top = world.reduce((a, b) => (b.y > a.y ? b : a));
  return { g, ribsG, steelG, ribMesh, slatMesh, tubeMesh, tieMesh, inner, cap, roof, flaps, tips: world, top, ri, Hi, R, H, pt, ptY, hs, ths };
}

// traditional Kanak great hut: round wall, tall conical roof, central spire
export function greatHut(parent, kit, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.2, 2.6, 18), kit.mat(0x6b4a32)); wall.position.y = 1.3; wall.castShadow = true; g.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 11, 18), kit.mat(0xb08f5c)); roof.position.y = 2.6 + 5.5; roof.castShadow = true; g.add(roof);
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; kit.rod(g, [Math.sin(a) * 6.3, 2.7, Math.cos(a) * 6.3], [0, 13.4, 0], 0.07, 0x8a6a40); }
  kit.rod(g, [0, 12, 0], [0, 17.5, 0], 0.22, 0x3a2a1e, { shadow: true });
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), kit.mat(0x3a2a1e)); top.scale.set(1, 1.5, 1); top.position.y = 16.2; g.add(top);
  kit.box(g, [1.6, 1.8, 0.4], 0x2b2018, [0, 0, 5]);
  return g;
}

// coconut palm: curved trunk + drooping fronds. g.userData.crown for wind sway
export function palm(parent, kit, [x, z], h = 9, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const lean = 0.12 + (seed % 5) * 0.03, dir = seed * 1.7;
  const pts = [0, 0.33, 0.66, 1].map(s => V(Math.cos(dir) * lean * h * s * s, s * h, Math.sin(dir) * lean * h * s * s));
  for (let k = 0; k < 3; k++) kit.rod(g, pts[k].toArray(), pts[k + 1].toArray(), 0.22 - k * 0.04, 0x8f7a62, { shadow: true });
  const crown = new THREE.Group(); crown.position.copy(pts[3]); g.add(crown);
  const lf = kit.mat(0x5f9a48);
  for (let k = 0; k < 8; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 8 * Math.PI * 2 + seed; crown.add(piv);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.7), lf); leaf.position.x = 1.7; leaf.rotation.z = -0.35; leaf.castShadow = true;
    piv.add(leaf);
  }
  g.userData.crown = crown; return g;
}

// columnar (Cook) pine: tall thin trunk with short stacked tiers
const pineGeo = new THREE.CylinderGeometry(0.6, 1.2, 1.6, 7);
export function pine(parent, kit, [x, z], h = 16) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.rod(g, [0, 0, 0], [0, h, 0], 0.2, 0x7a5f48);
  const m = kit.mat(0x3f7a4a);
  const n = Math.round(h / 2.1);
  for (let k = 0; k < n; k++) { const t = new THREE.Mesh(pineGeo, m); const s = 1.2 - 0.6 * k / n; t.scale.set(s, 1, s); t.position.y = 3 + k * (h - 3) / n; t.castShadow = true; g.add(t); }
  return g;
}
