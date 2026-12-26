// Kailasa (Ellora) helpers: low-poly props and the temple model.
// World: 1 unit = 1 m. Hill top y = 32. Excavation pit x -24..24, z -84..0 (front scarp at z = 0, valley at z > 0).
import * as THREE from 'three';

export const H = 32, PX0 = -24, PX1 = 24, PZ0 = -84, PZ1 = 0;
export const ROCK = 0x9a8b7d, ROCK_D = 0x5c524b, HILL = 0x6f645b, DARK = 0x2b2522;

// many boxes in one draw call: list of {p:[x,y,z] (centre), s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length);
  const d = new THREE.Object3D();
  list.forEach((b, i) => { d.position.set(...b.p); d.rotation.set(0, b.r || 0, 0); d.scale.set(...b.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Elephant facing +x, ~3.1 m tall at scale 1. userData.swing(t) swings the trunk.
export function elephant(kit, parent, color = ROCK, s = 1) {
  const g = new THREE.Group(), M = kit.mat(color);
  for (const [dx, dz] of [[1, 0.55], [1, -0.55], [-1, 0.55], [-1, -0.55]]) kit.box(g, [0.55, 1.15, 0.55], 0, [dx, 0, dz], { material: M });
  kit.box(g, [3.0, 1.9, 1.75], 0, [0, 1.1, 0], { material: M });
  kit.box(g, [1.1, 1.2, 1.25], 0, [1.8, 1.9, 0], { material: M });
  for (const z of [0.8, -0.8]) { const e = kit.box(g, [0.18, 1.2, 1.0], 0, [1.55, 1.75, z], { material: M }); e.rotation.y = z > 0 ? 0.35 : -0.35; }
  const tr = new THREE.Group(); tr.position.set(2.3, 2.3, 0); g.add(tr);
  kit.box(tr, [0.42, 1.0, 0.42], 0, [0.05, -1.0, 0], { material: M });
  const tr2 = kit.box(tr, [0.34, 0.9, 0.34], 0, [0.15, -1.85, 0], { material: M }); tr2.rotation.z = 0.25;
  const tuskM = kit.mat(0xe9e0cf);
  for (const z of [0.3, -0.3]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.8, 6), tuskM); t.position.set(2.45, 1.75, z); t.rotation.z = -1.9; g.add(t); }
  kit.box(g, [0.12, 0.9, 0.12], 0, [-1.55, 1.3, 0], { material: M });
  g.scale.setScalar(s); parent.add(g);
  g.userData.swing = t => { tr.rotation.z = Math.sin(t * 2.2) * 0.25; };
  return g;
}

// Ox cart facing +x. userData.walk(t)
export function oxcart(kit, parent, load = true) {
  const g = new THREE.Group(), ox = kit.mat(0xe8e0d0), wood = kit.mat(0x8a6040), legs = [];
  for (const z of [0.55, -0.55]) {
    kit.box(g, [1.8, 0.85, 0.75], 0, [2.6, 0.8, z], { material: ox });
    kit.box(g, [0.55, 0.55, 0.5], 0, [3.65, 1.25, z], { material: ox });
    kit.box(g, [0.1, 0.35, 0.7], 0, [3.6, 1.8, z], { material: kit.mat(0x4a3a2a) });
    for (const dx of [2.0, 3.2]) { const l = kit.box(g, [0.2, 0.8, 0.2], 0, [dx, 0, z], { material: ox }); legs.push(l); }
  }
  kit.box(g, [0.15, 0.15, 1.6], 0, [3.2, 1.45, 0], { material: wood });
  kit.box(g, [2.6, 0.18, 1.7], 0, [0, 0.85, 0], { material: wood });
  kit.box(g, [1.6, 0.12, 0.12], 0, [1.7, 0.95, 0], { material: wood });
  const wheels = [];
  for (const z of [0.95, -0.95]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.15, 10), wood); w.rotation.x = Math.PI / 2; w.position.set(0, 0.75, z); w.castShadow = true; g.add(w); wheels.push(w); }
  if (load) kit.box(g, [1.6, 1.0, 1.3], 0, [-0.1, 1.03, 0], { material: kit.mat(ROCK) });
  parent.add(g);
  g.userData.walk = t => { legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + i * 1.7) * 0.35)); wheels.forEach(w => (w.rotation.y = -t * 2)); };
  return g;
}

export function hut(kit, parent, x, z, r = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; parent.add(g);
  kit.box(g, [4, 2.6, 4], 0xd9c3a0, [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.2, 4), kit.mat(0xa1763f)); roof.position.y = 3.7; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  kit.box(g, [1.0, 1.7, 0.1], DARK, [0, 0, 2.02]);
  return g;
}

export function bus(kit, parent, color = 0xf2c14e) {
  const g = new THREE.Group();
  kit.box(g, [10, 2.6, 2.5], color, [0, 0.5, 0]);
  kit.box(g, [9.6, 0.9, 2.55], 0x2d3a46, [0, 1.9, 0]);
  for (const dx of [3.5, -3.5]) for (const dz of [1.1, -1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w); }
  parent.add(g); return g;
}

// Low-poly Parthenon (stylobate ~69.5 x 30.9 m), long axis along z. Returns group.
export function parthenon(kit, parent) {
  const g = new THREE.Group(), M = kit.mat(0xf1eadc);
  kit.box(g, [31, 1.6, 70], 0, [0, 0, 0], { material: M });
  const colGeo = new THREE.CylinderGeometry(0.85, 0.95, 10.4, 10), cols = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 17; j++) {
    if (i > 0 && i < 7 && j > 0 && j < 16) continue;
    const c = new THREE.Mesh(colGeo, M); c.position.set(-13.5 + i * (27 / 7), 1.6 + 5.2, -32.5 + j * (65 / 16)); c.castShadow = true; g.add(c); cols.push(c);
  }
  kit.box(g, [30, 2.2, 69], 0, [0, 12, 0], { material: M });
  kit.box(g, [16, 9, 44], 0xe3dac8, [0, 1.6, 0]);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 17.5, 69, 3, 1), M);
  roof.rotation.x = Math.PI / 2; roof.rotation.y = Math.PI; roof.scale.set(1, 1, 0.28); roof.position.set(0, 14.2 + 4.4, 0); roof.castShadow = true; g.add(roof);
  parent.add(g); return g;
}

// The temple, built at final carved state. Everything lies inside the pit volume (|x| <= 24, -84 <= z <= 0, y <= 31.5).
export function buildTemple(kit, scene) {
  const g = new THREE.Group(); scene.add(g);
  const M = kit.mat(ROCK), Ml = kit.mat(0xa99a8b), Md = kit.mat(DARK);
  const B = (s, p, m = M) => kit.box(g, s, 0, p, { material: m });
  const parts = {};

  // ---- front screen wall + gateway tower (gopura), z -5..-1 ----
  B([21.5, 9, 4], [-13.25, 0, -3]); B([21.5, 9, 4], [13.25, 0, -3]);
  B([5, 3, 4], [0, 6, -3]); B([5, 6, 0.3], [0, 0, -4.9], Md);
  for (let k = 0; k < 4; k++) B([12 - k * 2.4, 1.8, 6 - k * 0.9], [0, 9 + k * 1.8, -3.4]);
  for (let x = -22; x <= 22; x += 4) if (Math.abs(x) > 4) B([1.6, 1.2, 0.6], [x, 9, -1.1], Ml);
  // ---- Nandi mandapa: plinth y 0..7, pavilion y 7..12, roof to ~15 ----
  B([10, 7, 10], [0, 0, -23]); B([8, 5, 8], [0, 7, -23], Ml); B([5, 2.4, 0.3], [0, 7.6, -18.9], Md);
  for (let k = 0; k < 3; k++) B([9 - k * 2.5, 1.1, 9 - k * 2.5], [0, 12 + k * 1.1, -23]);
  // ---- bridges (deck y 7..8) ----
  parts.bridges = [B([3, 1, 13], [0, 7, -11.5], Ml), B([3, 1, 8], [0, 7, -32], Ml)];
  for (const b of parts.bridges) for (const x of [-1.35, 1.35]) kit.box(g, [0.3, 0.6, b.geometry.parameters.depth], 0, [x, 8, b.position.z], { material: Ml });
  // ---- flagstaff pillars and free-standing elephants ----
  parts.flags = [];
  for (const x of [-8.5, 8.5]) {
    B([2.2, 1.6, 2.2], [x, 0, -23]); const sh = B([1.2, 12, 1.2], [x, 1.6, -23], Ml);
    for (let y = 4; y < 13; y += 3) B([1.5, 0.4, 1.5], [x, y, -23]);
    B([2.2, 1.0, 2.2], [x, 13.6, -23]); B([1.0, 1.2, 1.0], [x, 14.6, -23], Ml);
    parts.flags.push(sh);
  }
  parts.elephants = [-13, 13].map(x => { const e = elephant(kit, g, 0xa99a8b, 1.0); e.position.set(x, 0, -31); e.rotation.y = -Math.PI / 2; return e; });
  // ---- main plinth y 0..8 with elephant frieze ----
  B([28, 8, 40], [0, 0, -56]); B([29, 0.8, 41], [0, 7.4, -56], Ml); B([29, 0.8, 41], [0, 0, -56], Ml);
  parts.frieze = [];
  for (const sx of [-1, 1]) for (let z = -39; z >= -74; z -= 4) { const e = elephant(kit, g, ROCK, 0.85); e.position.set(sx * 13.6, 0.8, z); e.rotation.y = sx > 0 ? 0 : Math.PI; parts.frieze.push(e); }
  B([4, 1.0, 2], [0, 7, -35]);   // porch landing where the bridge arrives
  // ---- main hall (mandapa) y 8..16: x -12..12, z -38..-58, split so the right wall can be cut away ----
  const hall = new THREE.Group(); g.add(hall); parts.hall = hall;
  const HB = (s, p, m = M) => kit.box(hall, s, 0, p, { material: m });
  HB([0.8, 8, 20], [-11.6, 8, -48]);                       // left wall
  parts.rightWall = HB([0.8, 8, 20], [11.6, 8, -48]);     // right wall (cut away in S13)
  HB([9.6, 8, 0.8], [-7.2, 8, -38.4]); HB([9.6, 8, 0.8], [7.2, 8, -38.4]); HB([4.8, 3, 0.8], [0, 13, -38.4]);   // front wall with door x -2.4..2.4, y 8..13
  HB([24, 8, 0.8], [0, 8, -57.6]);
  HB([24.6, 1.0, 20.6], [0, 16, -48], Ml); HB([22, 0.6, 18], [0, 17, -48]);
  for (let x = -10; x <= 10; x += 4) for (const z of [-38.6, -57.4]) HB([1.4, 1.0, 1.4], [x, 17.6, z], Ml);
  parts.porchR = [];
  for (const sx of [-1, 1]) { const ps = [HB([3, 6, 5], [sx * 13.5, 8, -48], Ml), HB([3.8, 0.8, 5.8], [sx * 13.5, 14, -48]), HB([0.3, 4, 2.6], [sx * 15.05, 8, -48], Md)]; if (sx > 0) parts.porchR = ps; }
  // carved relief: pilasters and niches on the hall walls (right-wall set kept separate so it hides with the cutaway)
  const relF = [], relR = [];
  for (let x = -11; x <= 11.01; x += 2.2) if (Math.abs(x) > 2.6) { relF.push({ p: [x, 12, -37.85], s: [0.55, 7.4, 0.5] }); relF.push({ p: [x + 1.1, 11.5, -37.95], s: [1.0, 1.6, 0.3] }); }
  relF.push({ p: [0, 13.6, -37.8], s: [24, 0.5, 0.7] }, { p: [0, 8.6, -37.8], s: [24, 0.6, 0.7] });
  for (let z = -39.5; z >= -56.6; z -= 2.2) { relF.push({ p: [-12.15, 12, z], s: [0.5, 7.4, 0.55] }); relR.push({ p: [12.15, 12, z], s: [0.5, 7.4, 0.55] }); relR.push({ p: [12.15, 11.5, z - 1.1], s: [0.3, 1.6, 1.0] }); relF.push({ p: [-12.15, 11.5, z - 1.1], s: [0.3, 1.6, 1.0] }); }
  for (const sx of [-1, 1]) for (let z = -60; z >= -74; z -= 2.2) relF.push({ p: [sx * 9.15, 12, z], s: [0.5, 7.4, 0.55] });
  for (let x = -8; x <= 8; x += 2.2) if (Math.abs(x) > 1.8) relF.push({ p: [x, 12, -58.85], s: [0.55, 7.4, 0.5] });
  for (const sx of [-1, 1]) for (let z = -18.6; z >= -27.4; z -= 2.2) relF.push({ p: [sx * 5.15, 3.5, z], s: [0.5, 6.4, 0.55] });
  for (let x = -4; x <= 4; x += 2) relF.push({ p: [x, 3.5, -17.85], s: [0.55, 6.4, 0.5] });
  instBoxes(hall, Ml, relF); parts.reliefR = instBoxes(hall, Ml, relR);
  parts.pillars = [];
  for (const x of [-7.5, -2.5, 2.5, 7.5]) for (const z of [-41.5, -46, -50.5, -55]) { const p = HB([1.3, 7, 1.3], [x, 8, z], Ml); HB([1.9, 0.8, 1.9], [x, 15.2, z], Ml); parts.pillars.push(p); }
  // ---- shrine tower (vimana) on the plinth: base y 8..16, four tiers, octagonal neck, dome, finial ----
  B([18, 8, 16], [0, 8, -67]); B([18.6, 0.8, 16.6], [0, 15.2, -67], Ml); B([3, 5, 0.3], [0, 8, -58.9], Md);
  for (let k = 0; k < 4; k++) {
    const w = 15 - k * 3, y = 16 + k * 2.4;
    B([w, 2.4, w * 0.9], [0, y, -67]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B([1.6, 1.4, 1.6], [sx * (w / 2 - 0.6), y + 2.4, -67 + sz * (w * 0.45 - 0.6)], Ml);
  }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 1.8, 8), Ml); neck.position.set(0, 26.5, -67); neck.castShadow = true; g.add(neck);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.0, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), M); dome.position.set(0, 27.4, -67); dome.scale.y = 0.9; dome.castShadow = true; g.add(dome);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 8), Ml); fin.position.set(0, 30.9, -67); g.add(fin);
  parts.top = new THREE.Vector3(0, 31.7, -67);
  // ---- five small shrines around the tower ----
  for (const [x, z] of [[-11.6, -62], [11.6, -62], [-11.6, -73], [11.6, -73], [0, -76.5]]) {
    B([3.2, 5, 3.2], [x, 8, z]); for (let k = 0; k < 3; k++) B([3.0 - k * 0.9, 0.8, 3.0 - k * 0.9], [x, 13 + k * 0.8, z], Ml);
  }
  // ---- three-storey galleries cut into the pit walls ----
  const cols = [], recess = [], slabs = [];
  for (const sx of [-1, 1]) for (let s = 0; s < 3; s++) {
    const y0 = 1 + s * 8;
    recess.push({ p: [sx * 23.75, y0 + 2.5, -45], s: [0.5, 5, 72] });
    slabs.push({ p: [sx * 23.3, y0 + 5.4, -45], s: [1.4, 0.8, 72] });
    for (let z = -80; z <= -10; z += 3.5) cols.push({ p: [sx * 23.1, y0 + 2.5, z], s: [0.8, 5, 0.8] });
  }
  for (let s = 0; s < 3; s++) {
    const y0 = 1 + s * 8;
    recess.push({ p: [0, y0 + 2.5, -83.75], s: [44, 5, 0.5] }); slabs.push({ p: [0, y0 + 5.4, -83.3], s: [44, 0.8, 1.4] });
    for (let x = -20; x <= 20; x += 3.5) cols.push({ p: [x, y0 + 2.5, -83.1], s: [0.8, 5, 0.8] });
  }
  parts.gallery = [instBoxes(g, Md, recess, false), instBoxes(g, Ml, slabs), instBoxes(g, M, cols)];
  return { group: g, parts };
}
