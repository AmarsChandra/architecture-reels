// Sigiriya helpers: the rock column (analytic surface, so cameras can be tested against it), instanced jungle,
// ladder, lion gate, small props. World: 1 unit = 1 m. Rock centred on the origin, summit at y = TOP.
import * as THREE from 'three';

export const TOP = 178;
const A0 = 100, B0 = 66;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// radius profile (1 at the base, ~0.8 at the top, slight mid bulge, talus flare at the foot)
export function prof(y) { const k = cl(y / TOP); return 1 - 0.2 * k + 0.06 * Math.sin(Math.PI * k) + (y < 14 ? 0.12 * Math.pow(1 - Math.max(0, y) / 14, 2) : 0); }
export function noise(th, y) { return 0.05 * Math.sin(3 * th + 1.3 + y * 0.004) + 0.035 * Math.sin(7 * th + y * 0.021 + 0.5) + 0.02 * Math.sin(13 * th - y * 0.05 + 2.1) + 0.012 * Math.sin(23 * th + y * 0.11); }
// rock radius at polar angle th (x = r cos th, z = r sin th) and height y
export function R(th, y) { const yy = Math.min(y, TOP), a = A0 * prof(yy), b = B0 * prof(yy); return a * b / Math.hypot(b * Math.cos(th), a * Math.sin(th)) * (1 + noise(th, yy)); }
// surface point, offset `off` metres outward along the horizontal normal
export function sp(th, y, off = 0) {
  const n = nrm(th, y), r = R(th, y);
  return new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).addScaledVector(n, off);
}
export function tan(th, y) { const e = 1e-3, a = sp0(th - e, y), b = sp0(th + e, y); return b.sub(a).setY(0).normalize(); }
export function nrm(th, y) { const t = tan(th, y); return new THREE.Vector3(t.z, 0, -t.x); }
function sp0(th, y) { const r = R(th, y); return new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r); }
// signed distance-ish: how far point p is outside the rock (negative = inside)
export function outside(p) {
  if (p.y > TOP) return p.y - TOP + 50;      // above the summit plane: treated as clear (summit props checked separately)
  if (p.y < -2) return -1;
  const th = Math.atan2(p.z, p.x); return Math.hypot(p.x, p.z) - R(th, p.y);
}

// instanced boxes {p, s, r?, rx?, rz?, c?}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length), d = new THREE.Object3D();
  list.forEach((b, i) => { d.position.set(...b.p); d.rotation.set(b.rx || 0, b.r || 0, b.rz || 0); d.scale.set(...b.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (b.c != null) m.setColorAt(i, new THREE.Color(b.c)); });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// the rock column: faceted mesh with per-face colour, strata and streaks
export function buildRock(scene, rng) {
  const NT = 84, NY = 36, pos = [], col = [], r = rng(202);
  const ys = []; for (let j = 0; j <= NY; j++) ys.push(-2 + j * (TOP + 2) / NY);
  const hsh = (i, j) => { const x = Math.sin((i % NT) * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
  const P = (i, j) => { const th = (i % NT) / NT * Math.PI * 2, y = ys[j]; const jit = j === NY || j === 0 ? 0 : (hsh(i, j) - 0.5) * 2.2 - (j % 4 === 2 ? 1.2 : 0); const rr = R(th, y) + jit; return [Math.cos(th) * rr, y, Math.sin(th) * rr]; };
  const base = new THREE.Color(0x9a6a4c), dark = new THREE.Color(0x4a372d), pale = new THREE.Color(0xc0946c), grey = new THREE.Color(0x8a8278);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NT; i++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    for (const tri of [[a, c, b], [a, d, c]]) {
      const k = r(), cc = base.clone().lerp(k < 0.3 ? dark : k < 0.55 ? grey : pale, 0.2 + 0.45 * r()).multiplyScalar(j % 4 === 2 ? 0.8 : 1);
      if ((i * 7 + 3) % 11 === 0 || (i * 5 + 1) % 13 === 0) cc.lerp(dark, 0.5);            // vertical rain streaks
      tri.forEach(v => { pos.push(...v); col.push(cc.r, cc.g, cc.b); });
    }
  }
  // flat cap
  for (let i = 0; i < NT; i++) { const a = P(i, NY), b = P(i + 1, NY); for (const v of [[0, TOP, 0], b, a]) { pos.push(...v); col.push(0.55, 0.47, 0.38); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.castShadow = m.receiveShadow = true; scene.add(m);
  // detail: chunks, ledges with shrubs, dark streaks
  const chunks = [], shrubs = [], streaks = [];
  for (let n = 0; n < 1500; n++) {
    const th = r() * Math.PI * 2, y = 4 + r() * (TOP - 8), s = 1.0 + r() * 3.0, p = sp(th, y, -0.2 + r() * 0.6), ang = Math.atan2(-Math.sin(th), Math.cos(th));
    chunks.push({ p: p.toArray(), s: [s * (1.2 + r()), s * 0.4, s * 0.7], r: -th + r() * 0.6, rz: (r() - 0.5) * 0.5, c: base.clone().lerp(r() < 0.5 ? dark : pale, 0.3 + 0.4 * r()).getHex() });
    if (r() < 0.16) shrubs.push({ p: sp(th, y + s * 0.4, 0.8).toArray(), s: [1.6 + r() * 2, 1.2 + r() * 1.4, 1.6 + r() * 2], r: r() * 3, c: r() < 0.5 ? 0x5f8f45 : 0x77a356 });
  }
  for (let n = 0; n < 160; n++) { const th = r() * Math.PI * 2, y0 = 20 + r() * 110, h = Math.min(15 + r() * 40, TOP - 6 - y0); streaks.push({ p: sp(th, y0 + h / 2, 0.15).toArray(), s: [1.2 + r() * 2.5, h, 0.4], r: -th + Math.PI / 2, c: 0x4e3d33 }); }
  const chunkM = instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), chunks);
  const shrubM = instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), shrubs);
  const streakM = instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), streaks, false);
  return { mesh: m, detail: [chunkM, shrubM, streakM] };
}

// instanced jungle: list of {x, z, s}. Returns {trunks, crowns, hide(i)}
export function jungle(scene, list, rng) {
  const r = rng(77), trunkG = new THREE.CylinderGeometry(0.18, 0.28, 1.6, 6); trunkG.translate(0, 0.8, 0);
  const crownG = new THREE.IcosahedronGeometry(1.3, 0); crownG.translate(0, 2.5, 0);
  const tr = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x7a5c40, roughness: 1 }), list.length);
  const cr = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), list.length);
  const d = new THREE.Object3D(), greens = [0x4f8a3c, 0x5f9a45, 0x6faa55, 0x3f7a35, 0x7fb25a];
  list.forEach((t, i) => {
    d.position.set(t.x, 0, t.z); d.rotation.set(0, r() * 6, 0); d.scale.set(t.s * (0.9 + r() * 0.3), t.s, t.s * (0.9 + r() * 0.3)); d.updateMatrix();
    tr.setMatrixAt(i, d.matrix); cr.setMatrixAt(i, d.matrix); cr.setColorAt(i, new THREE.Color(greens[Math.floor(r() * greens.length)]));
  });
  cr.instanceColor.needsUpdate = true;
  tr.castShadow = cr.castShadow = true; tr.receiveShadow = cr.receiveShadow = true; scene.add(tr, cr);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  return { tr, cr, hide(i) { tr.setMatrixAt(i, zero); cr.setMatrixAt(i, zero); tr.instanceMatrix.needsUpdate = cr.instanceMatrix.needsUpdate = true; } };
}

export function hut(kit, parent, x, z, r = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; parent.add(g);
  kit.box(g, [4, 2.6, 4], 0xd9c3a0, [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.2, 4), kit.mat(0xa1763f)); roof.position.y = 3.7; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  kit.box(g, [1.0, 1.7, 0.1], 0x2b2522, [0, 0, 2.02]);
  return g;
}

// Ox cart facing +x. userData.walk(t)
export function oxcart(kit, parent, load = 0xb5462f) {
  const g = new THREE.Group(), ox = kit.mat(0xe8e0d0), wood = kit.mat(0x8a6040), legs = [];
  for (const z of [0.55, -0.55]) {
    kit.box(g, [1.8, 0.85, 0.75], 0, [2.6, 0.8, z], { material: ox });
    kit.box(g, [0.55, 0.55, 0.5], 0, [3.65, 1.25, z], { material: ox });
    for (const dx of [2.0, 3.2]) legs.push(kit.box(g, [0.2, 0.8, 0.2], 0, [dx, 0, z], { material: ox }));
  }
  kit.box(g, [2.6, 0.18, 1.7], 0, [0, 0.85, 0], { material: wood });
  kit.box(g, [1.6, 0.12, 0.12], 0, [1.7, 0.95, 0], { material: wood });
  const wheels = [];
  for (const z of [0.95, -0.95]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.15, 10), wood); w.rotation.x = Math.PI / 2; w.position.set(0, 0.75, z); w.castShadow = true; g.add(w); wheels.push(w); }
  if (load) for (let k = 0; k < 6; k++) kit.box(g, [0.7, 0.35, 0.35], load, [-0.8 + (k % 3) * 0.75, 1.03 + Math.floor(k / 3) * 0.36, (k % 2 ? 0.3 : -0.3)]);   // bricks
  parent.add(g);
  g.userData.walk = t => { legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + i * 1.7) * 0.35)); wheels.forEach(w => (w.rotation.y = -t * 2)); };
  return g;
}

export function bus(kit, parent, color = 0xe86a5c) {
  const g = new THREE.Group();
  kit.box(g, [10, 2.6, 2.5], color, [0, 0.5, 0]);
  kit.box(g, [9.6, 0.9, 2.55], 0x2d3a46, [0, 1.9, 0]);
  for (const dx of [3.5, -3.5]) for (const dz of [1.1, -1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w); }
  parent.add(g); return g;
}
// three-wheeler taxi facing +x
export function trike(kit, parent, color = 0x2f9e5a) {
  const g = new THREE.Group();
  kit.box(g, [2.6, 1.1, 1.3], color, [0, 0.35, 0]);
  kit.box(g, [2.0, 0.12, 1.4], 0x222222, [-0.2, 1.75, 0]);
  for (const [dx, dz] of [[1.1, 0], [-0.9, 0.6], [-0.9, -0.6]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 8), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.3, dz); g.add(w); }
  for (const [dx, dz] of [[0.8, 0.6], [0.8, -0.6], [-1.1, 0.6], [-1.1, -0.6]]) kit.box(g, [0.08, 0.5, 0.08], 0x222222, [dx, 1.25, dz]);
  parent.add(g); return g;
}
// person carrying a basket on the head
export function porter(kit, parent, scale = 1) {
  const p = kit.person(parent, [0, 0, 0], scale);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.3, 8), kit.mat(0xc79a52)); b.position.y = 1.85; b.castShadow = true; p.add(b);
  return p;
}
export function jar(kit, parent) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), kit.mat(0xb5603a)); m.scale.y = 1.2; m.castShadow = true; parent.add(m);
  const n = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.25, 8), kit.mat(0xb5603a)); n.position.y = 0.45; m.add(n);
  return m;
}

// The lion gate, local frame: +x along the cliff, +y up, +z out of the cliff. Platform top at y = 0.
// Returns {group, paws:[...], body:[...] (parts that crumble), stairs, mouth}
export function lion(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const brick = kit.mat(0xc98a5e), plaster = kit.mat(0xe9dcc4), dark = kit.mat(0x2b2522), claw = kit.mat(0xf6f0e2);
  const B = (arr, s, p, m) => { const b = kit.box(g, s, 0, p, { material: m }); arr.push(b); return b; };
  const body = [], paws = [], stairs = [];
  // paws (survive)
  for (const sx of [-1, 1]) {
    const pg = new THREE.Group(); g.add(pg); pg.position.set(sx * 6.2, 0, 0); paws.push(pg);
    kit.box(pg, [4.2, 3.2, 8], 0, [0, 0, 18], { material: plaster });
    kit.box(pg, [4.6, 1.2, 8.4], 0, [0, 0, 18], { material: brick });
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.6, 6), claw); c.rotation.x = Math.PI / 2; c.position.set(-1.3 + k * 1.3, 0.8, 22.6); c.castShadow = true; pg.add(c); }
    kit.box(pg, [4.2, 4, 4], 0, [0, 0, 13.5], { material: plaster });
  }
  // body parts (crumble later): legs, chest, haunches, mane, head, jaw
  for (const sx of [-1, 1]) B(body, [4.4, 11, 4.4], [sx * 6.2, 2, 12.5], plaster);
  B(body, [17, 16, 9], [0, 0, 6], brick);              // chest block against the rock
  B(body, [12, 10, 6], [0, 13, 10], plaster);         // breast
  const ochre = kit.mat(0xc4823f);
  B(body, [17, 15, 6], [0, 15, 7], ochre);                                   // mane
  for (const sx of [-1, 1]) B(body, [2.6, 2.6, 2], [sx * 5, 29.5, 8], ochre); // ears
  B(body, [10, 9, 6], [0, 17.5, 12.5], plaster);                              // head
  B(body, [5.5, 4, 3.2], [0, 18.5, 16.6], plaster);                           // snout
  B(body, [2.2, 1.4, 0.6], [0, 21.6, 18.3], dark);                            // nose
  B(body, [4.6, 1.3, 0.5], [0, 18.8, 18.3], dark);                            // open mouth
  for (const sx of [-1, 1]) B(body, [1.4, 1.1, 0.5], [sx * 2.7, 23.6, 15.6], dark);  // eyes
  // stairs between the paws up into the chest (part of the survivors), and on into the mouth
  const st = new THREE.Group(); g.add(st);
  for (let k = 0; k < 16; k++) kit.box(st, [5, 0.5 + k * 0.45, 0.9], 0, [0, 0, 21.8 - k * 0.9], { material: kit.mat(0xd8c7a6) });
  stairs.push(st);
  return { group: g, paws, body, stairs: st };
}

// local->world frame for a point on the cliff at angle th, height y (x along cliff, z outward)
export function cliffFrame(th, y, off = 0) {
  const o = sp(th, y, off), t = tan(th, y).negate(), n = nrm(th, y);   // x = -tangent so (x, up, n) is right-handed
  const m = new THREE.Matrix4().makeBasis(t, new THREE.Vector3(0, 1, 0), n).setPosition(o);
  return { o, t, n, m, q: new THREE.Quaternion().setFromRotationMatrix(m), P: (x, yy, z) => o.clone().addScaledVector(t, x).add(new THREE.Vector3(0, yy, 0)).addScaledVector(n, z) };
}
