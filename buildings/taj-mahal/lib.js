// Taj Mahal helpers: dimensions, instanced boxes, octagon prisms, pointed arches, onion domes, chhatris,
// minarets, the mausoleum, mosque/jawab, Agra filler, bazaar stalls, rickshaws, elephants, follow shots, counters.
import * as THREE from 'three';

// ---------- layout (metres). Mausoleum centre at the origin, Yamuna to -z (north), garden to +z (south).
export const PL = 47.75, PLH = 6;        // plinth half-side (95.5 m), plinth height
export const BA = 28.5, BC = 9.5;        // mausoleum half-side, chamfer
export const BODY_TOP = 36;              // top of the main block (plinth top + 30)
export const DRUM_TOP = 42, DOME_TOP = 63, FINIAL_TOP = 73;
export const MIN_XZ = 43, MIN_H = 40;    // minaret corner offset, shaft height
export const RIVER_Z = -60;              // riverbank edge
export const G = { x: 150, z0: 50, z1: 350 }; // garden enclosure (300 m)
export const MOSQUE_X = 108;

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:color}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// vertical prism over a convex polygon in plan [[x,z],...] from y0 to y1
export function prismGeo(pts, y0, y1) {
  const pos = [], n = pts.length;
  const cx = pts.reduce((a, p) => a + p[0], 0) / n, cz = pts.reduce((a, p) => a + p[1], 0) / n;
  for (let i = 0; i < n; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n];
    pos.push(cx, y1, cz, bx, y1, bz, ax, y1, az);
    pos.push(cx, y0, cz, ax, y0, az, bx, y0, bz);
    pos.push(ax, y0, az, ax, y1, az, bx, y1, bz, ax, y0, az, bx, y1, bz, bx, y0, bz);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals(); return g;
}
export const octagon = (a, c) => [[-a + c, -a], [a - c, -a], [a, -a + c], [a, a - c], [a - c, a], [-a + c, a], [-a, a - c], [-a, -a + c]].map(([x, z]) => [x, -z]);

// pointed (four-centred-ish) arch outline, width w, height h, base at y=0, centred on x=0
export function archShape(w, h) {
  const s = new THREE.Shape(), r = w / 2, spring = h - w * 0.62;
  s.moveTo(-r, 0); s.lineTo(-r, spring);
  s.quadraticCurveTo(-r, h - w * 0.12, 0, h);
  s.quadraticCurveTo(r, h - w * 0.12, r, spring);
  s.lineTo(r, 0); s.lineTo(-r, 0); return s;
}
export function archGeo(w, h, depth = 0.4) { const g = new THREE.ExtrudeGeometry(archShape(w, h), { depth, bevelEnabled: false, curveSegments: 6 }); return g; }

// onion dome as a lathe: base radius R at y=0, total height H
export function onionGeo(R, H, seg = 24) {
  const prof = [[1.0, 0], [1.12, 0.09], [1.26, 0.22], [1.31, 0.36], [1.27, 0.5], [1.12, 0.64], [0.86, 0.77], [0.55, 0.87], [0.28, 0.94], [0.12, 0.98], [0.0, 1.0]];
  return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * R, y * H)), seg);
}
// finial: stacked brass bulbs + spike
export function finial(parent, kit, y0, h, mat) {
  const g = new THREE.Group(); g.position.y = y0; parent.add(g);
  const add = (geo, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.25 * h / 10, 0.35 * h / 10, h, 8).translate(0, h / 2, 0), 0);
  for (const [r, y] of [[0.9, 0.12], [0.7, 0.32], [0.55, 0.5], [0.4, 0.66]]) add(new THREE.SphereGeometry(r * h / 10, 12, 8), y * h);
  const cres = new THREE.Mesh(new THREE.TorusGeometry(0.55 * h / 10, 0.1 * h / 10, 6, 16, Math.PI * 1.4), mat); cres.position.y = h * 0.88; cres.rotation.z = Math.PI * 0.8; g.add(cres);
  return g;
}

// small domed kiosk (chhatri): 8 posts, cap, little onion dome
export function chhatri(parent, kit, [x, y, z], r, mat, finMat) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const h = r * 1.3;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const p = new THREE.Mesh(new THREE.BoxGeometry(r * 0.16, h, r * 0.16), mat); p.position.set(Math.sin(a) * r * 0.85, h / 2, Math.cos(a) * r * 0.85); p.castShadow = true; g.add(p); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, r * 0.2, 8), mat); base.position.y = r * 0.1; g.add(base);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.0, r * 0.25, 8), mat); cap.position.y = h; cap.castShadow = true; g.add(cap);
  const d = new THREE.Mesh(onionGeo(r * 0.8, r * 1.2, 16), mat); d.position.y = h + r * 0.12; d.castShadow = true; g.add(d);
  if (finMat) finial(g, kit, h + r * 1.3, r * 0.6, finMat);
  return g;
}

// minaret: tapered shaft with three balconies + chhatri; group origin at its base (pivot for tilting)
export function minaret(parent, kit, mat, finMat, bandMat) {
  const g = new THREE.Group(); parent.add(g);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.3, MIN_H, 12).translate(0, MIN_H / 2, 0), mat); s.castShadow = s.receiveShadow = true; g.add(s);
  for (const y of [13, 26, 36.5]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.4, 1.1, 12), mat); b.position.y = y; b.castShadow = true; g.add(b);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.9, 12, 1, true), bandMat); rail.position.y = y + 1.0; g.add(rail);
  }
  for (const y of [6.5, 19.5, 31.5]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.1, 0.35, 12), bandMat); band.position.y = y; g.add(band); }
  chhatri(g, kit, [0, MIN_H, 0], 3.0, mat, finMat);
  return g;
}

// the mausoleum (above the plinth). Returns {group, mats, gems:[instMesh...], parts}
export function buildMausoleum(parent, kit) {
  const g = new THREE.Group(); parent.add(g);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const mats = { marble: M(0xf7f3ea, { roughness: 0.55 }), shade: M(0xe2d9c6, { roughness: 0.7 }), deep: M(0x6f6253), frame: M(0x2b2b2b), gold: M(0xd8b04a, { roughness: 0.35, metalness: 0.6 }) };
  const body = new THREE.Mesh(prismGeo(octagon(BA, BC), PLH, BODY_TOP), mats.marble); body.castShadow = body.receiveShadow = true; g.add(body);
  const cornice = new THREE.Mesh(prismGeo(octagon(BA + 0.5, BC + 0.2), BODY_TOP - 1.2, BODY_TOP), mats.shade); g.add(cornice);
  const plinthBand = new THREE.Mesh(prismGeo(octagon(BA + 0.4, BC + 0.2), PLH, PLH + 1.0), mats.shade); g.add(plinthBand);
  const faceParts = new THREE.Group(); g.add(faceParts);
  const gemLists = [[], [], [], []];
  // main faces: pishtaq frame + big arch + door + calligraphy border; chamfers: two stacked small arches
  for (let k = 0; k < 4; k++) {
    const f = new THREE.Group(); f.rotation.y = k * Math.PI / 2; faceParts.add(f);   // local face at +z = BA
    const pish = kit.box(f, [24, BODY_TOP - PLH + 2.5, 1.0], 0, [0, PLH, BA + 0.3], { material: mats.marble });
    const arch = new THREE.Mesh(archGeo(15, 23, 0.4), mats.shade); arch.position.set(0, PLH + 1, BA + 0.65); f.add(arch);
    const inner = new THREE.Mesh(archGeo(10, 16, 0.4), mats.deep); inner.position.set(0, PLH + 1, BA + 0.75); f.add(inner);
    const door = new THREE.Mesh(archGeo(4.2, 7, 0.4), M(0x3a2e24)); door.position.set(0, PLH + 1, BA + 0.85); f.add(door);
    for (const [w, h, x, y] of [[0.6, 26, -9.6, PLH + 14], [0.6, 26, 9.6, PLH + 14], [19.8, 0.6, 0, PLH + 27]]) kit.box(f, [w, h, 0.2], 0, [x, y - h / 2, BA + 0.85], { material: mats.frame });
    // side bays on the main face: two stacked small arches each side
    for (const sx of [-1, 1]) for (const y of [PLH + 2, PLH + 15]) {
      const a = new THREE.Mesh(archGeo(5.2, 10, 0.4), mats.shade); a.position.set(sx * 15.6, y, BA + 0.05); f.add(a);
      const ai = new THREE.Mesh(archGeo(3.2, 7, 0.4), mats.deep); ai.position.set(sx * 15.6, y, BA + 0.25); f.add(ai);
    }
    // chamfer face (diagonal between this face and the next)
    const cf = new THREE.Group(); cf.rotation.y = Math.PI / 4; f.add(cf);
    const cz = (2 * BA - BC) / Math.SQRT2;
    for (const y of [PLH + 2, PLH + 15]) {
      const a = new THREE.Mesh(archGeo(5.5, 10.5, 0.4), mats.shade); a.position.set(0, y, cz + 0.05); cf.add(a);
      const ai = new THREE.Mesh(archGeo(3.4, 7.4, 0.4), mats.deep); ai.position.set(0, y, cz + 0.25); cf.add(ai);
    }
    // inlay flowers: strips beside the big arch (rotated small boxes)
    const fz = BA + 0.85;
    for (const sx of [-1, 1]) for (let n = 0; n < 9; n++) {
      const v = (k * 7 + n * 3 + (sx > 0 ? 1 : 0)) % 4;
      const lx = sx * 10.9, ly = PLH + 2.2 + n * 2.7;
      const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2);
      gemLists[v].push({ p: [lx * c + fz * s, ly, -lx * s + fz * c], s: [0.95, 0.95, 0.25], r: k * Math.PI / 2, rz: Math.PI / 4 });
    }
    for (let n = 0; n < 7; n++) {
      const v = (k + n) % 4, lx = -7.5 + n * 2.5, ly = PLH + 25.2;
      const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2);
      gemLists[v].push({ p: [lx * c + fz * s, ly, -lx * s + fz * c], s: [0.9, 0.9, 0.25], r: k * Math.PI / 2, rz: Math.PI / 4 });
    }
  }
  const gemCols = [0xd23a3a, 0x2f55c8, 0x2f9a5a, 0x2fb5b5];
  const gems = gemCols.map((c, i) => instBoxes(g, M(c, { emissive: c, emissiveIntensity: 0.15 }), gemLists[i], false));
  // parapet pinnacles at the 8 corners
  octagon(BA, BC).forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 5, 8).translate(0, 2.5, 0), mats.marble); p.position.set(x, BODY_TOP - 1, z); g.add(p); });
  // roof: 4 chhatris + drum + onion dome + finial
  const roof = new THREE.Group(); g.add(roof);
  const chh = [[-17, -17], [17, -17], [17, 17], [-17, 17]].map(([x, z]) => chhatri(roof, kit, [x, BODY_TOP, z], 4.2, mats.marble, mats.gold));
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.4, DRUM_TOP - BODY_TOP, 24).translate(0, (DRUM_TOP - BODY_TOP) / 2, 0), mats.marble); drum.position.y = BODY_TOP; drum.castShadow = true; roof.add(drum);
  const drumBand = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 11.6, 0.8, 24), mats.shade); drumBand.position.y = DRUM_TOP - 0.4; roof.add(drumBand);
  const domeG = new THREE.Group(); domeG.position.y = DRUM_TOP; roof.add(domeG);
  const dome = new THREE.Mesh(onionGeo(11, DOME_TOP - DRUM_TOP, 32), mats.marble); dome.castShadow = true; domeG.add(dome);
  const lotus = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.2, 1.2, 12), mats.shade); lotus.position.y = DOME_TOP - DRUM_TOP - 0.7; domeG.add(lotus);
  const fin = finial(domeG, kit, DOME_TOP - DRUM_TOP - 0.2, FINIAL_TOP - DOME_TOP, mats.gold);
  return { group: g, mats, gems, roof, chh, drum, domeG, fin, body, faceParts };
}

// mosque (and its mirror twin, the jawab): red sandstone hall, three white domes, corner turrets
export function buildMosque(parent, kit, x, faceSign) {
  const g = new THREE.Group(); g.position.set(x, 0, 0); parent.add(g);
  const red = kit.mat(0xb5533c, { unique: true }), white = kit.mat(0xf4efe4, { unique: true }), dark = kit.mat(0x5a2d22, { unique: true });
  kit.box(g, [22, 1.5, 60], 0, [0, 0, 0], { material: red });
  kit.box(g, [18, 15, 56], 0, [0, 1.5, 0], { material: red });
  kit.box(g, [18.6, 1.0, 56.6], 0, [0, 16.5, 0], { material: white });
  // arches on the facade facing the tomb
  for (const z of [-19, -9.5, 9.5, 19]) { const a = new THREE.Mesh(archGeo(6, 10, 0.3), dark); a.rotation.y = faceSign * Math.PI / 2; a.position.set(faceSign * 9.05, 2.5, z); g.add(a); }
  const big = new THREE.Mesh(archGeo(10, 13, 0.3), dark); big.rotation.y = faceSign * Math.PI / 2; big.position.set(faceSign * 9.1, 2.5, 0); g.add(big);
  kit.box(g, [1.2, 19, 15], 0, [faceSign * 8.6, 1.5, 0], { material: red });
  for (const [z, r, h] of [[-17, 4.2, 9], [0, 6, 12], [17, 4.2, 9]]) {
    const dr = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.5, 16).translate(0, 1.25, 0), red); dr.position.set(0, 17.5, z); g.add(dr);
    const d = new THREE.Mesh(onionGeo(r, h, 20), white); d.position.set(0, 20, z); d.castShadow = true; g.add(d);
  }
  for (const [dx, dz] of [[-8, -27], [8, -27], [-8, 27], [8, 27]]) chhatri(g, kit, [dx, 17, dz], 2.0, white, null);
  return g;
}

// Agra filler: pastel flat-roof blocks with rooftop water tanks and window bands
export function agraBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 22, seed = 1, skip = () => false, minH = 6, maxH = 18, fill = 0.9 }) {
  const r = rng(seed), A = [], T = [], Wn = [], P = [];
  const cols = [0xf0c9a0, 0xe8b4a0, 0xf3e6c8, 0xd9e2e8, 0xf2d27a, 0xe9a98c, 0xf6f0e2, 0xc9d8b6];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > fill) continue;
    const w = cell * (0.7 + r() * 0.2), d = cell * (0.7 + r() * 0.2), h = minH + Math.pow(r(), 1.6) * (maxH - minH);
    A.push({ p: [cx, h / 2, cz], s: [w, h, d], c: cols[Math.floor(r() * cols.length)] });
    P.push({ p: [cx, h + 0.4, cz], s: [w + 0.3, 0.8, d + 0.3] });
    if (r() < 0.7) T.push({ p: [cx - w / 4 + r() * w / 2, h + 1.4, cz - d / 4 + r() * d / 2], s: [1.6, 1.6, 1.6] });
    for (let y = 2.2; y < h - 1; y += 3) Wn.push({ p: [cx, y, cz], s: [w + 0.12, 1.1, d * 0.7] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xffffff, { unique: true }), A);
  instBoxes(g, kit.mat(0xefe7d6, { unique: true }), P);
  instBoxes(g, kit.mat(0x2b2f36, { unique: true }), T);
  instBoxes(g, kit.mat(0x5d6b78, { unique: true }), Wn, false);
  return g;
}

// bazaar stall facing +z (local): counter, posts, sloped awning, goods
export function stall(parent, kit, color, r) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.2, 1.1, 2.2], 0x8a6a4a, [0, 0, 0]);
  for (const x of [-2, 2]) for (const z of [-1, 1]) kit.box(g, [0.15, 2.8, 0.15], 0x5a4a3a, [x, 0, z]);
  const aw = kit.box(g, [4.8, 0.15, 3.4], color, [0, 2.9, 0.4]); aw.rotation.x = 0.28;
  const goods = [0xf2a33a, 0xe8402f, 0x7cc35a, 0xf2d13a, 0xb35ac8, 0xffffff];
  for (let i = 0; i < 6; i++) kit.box(g, [0.55, 0.45, 0.55], goods[Math.floor(r() * goods.length)], [-1.6 + i * 0.64, 1.1, 0.3 + (i % 2) * 0.4]);
  return g;
}

// auto-rickshaw: green body, yellow canopy, three wheels (faces +x)
export function rickshaw(kit, parent, color = 0x2f9a5a) {
  const g = new THREE.Group();
  kit.box(g, [2.8, 0.9, 1.4], color, [0, 0.35, 0]);
  kit.box(g, [0.9, 0.9, 1.2], color, [1.25, 0.35, 0]);
  kit.box(g, [2.4, 0.12, 1.45], 0xf2c14e, [-0.1, 2.05, 0]);
  kit.box(g, [0.1, 0.9, 1.3], 0x2d3a46, [0.95, 1.2, 0]);
  for (const [x, z] of [[-0.9, 0.62], [-0.9, -0.62]]) kit.box(g, [0.12, 0.9, 0.12], 0x333333, [x, 1.2, z]);
  for (const [x, z] of [[1.4, 0], [-0.9, 0.7], [-0.9, -0.7]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); g.add(w);
  }
  parent.add(g); return g;
}

// cow (faces +x)
export function cow(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.2, 1.0, 0.9], 0xf1ece2, [0, 0.8, 0]);
  kit.box(g, [0.7, 0.6, 0.55], 0xf1ece2, [1.3, 1.3, 0]);
  for (const z of [-0.2, 0.2]) kit.box(g, [0.08, 0.35, 0.08], 0x5a4a3a, [1.25, 1.6, z]);
  for (const [x, z] of [[0.8, 0.3], [0.8, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) kit.box(g, [0.18, 0.8, 0.18], 0xe2dccf, [x, 0, z]);
  return g;
}

// elephant (faces +x) with swinging legs + trunk; .walk(t)
export function elephant(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g); g.scale.setScalar(s);
  const grey = kit.mat(0x8f8c8a), dk = kit.mat(0x7a7775);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), grey); body.scale.set(2.3, 1.45, 1.3); body.position.y = 2.6; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 9), grey); head.position.set(2.3, 3.1, 0); head.castShadow = true; g.add(head);
  for (const z of [-1, 1]) { const ear = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 1.2), dk); ear.position.set(2.0, 3.1, z * 0.95); ear.rotation.x = z * 0.25; g.add(ear); }
  for (const z of [-0.4, 0.4]) { const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.0, 6), kit.mat(0xf6f0e0)); tusk.rotation.z = -1.9; tusk.position.set(3.05, 2.5, z); g.add(tusk); }
  const trunk = new THREE.Group(); trunk.position.set(3.05, 2.8, 0); g.add(trunk);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 2.4, 8).translate(0, -1.2, 0), grey); trunk.add(tr);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 2.8), kit.mat(0xc8343a)); blanket.position.set(0, 4.0, 0); g.add(blanket);
  const legs = [];
  for (const [x, z] of [[1.4, 0.7], [1.4, -0.7], [-1.4, 0.7], [-1.4, -0.7]]) {
    const piv = new THREE.Group(); piv.position.set(x, 2.3, z); g.add(piv);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 2.3, 8).translate(0, -1.15, 0), grey); l.castShadow = true; piv.add(l); legs.push(piv);
  }
  g.userData.walk = t => { legs.forEach((p, i) => (p.rotation.z = Math.sin(t * 4 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.3)); trunk.rotation.z = -0.15 + Math.sin(t * 2.2) * 0.25; };
  return g;
}

// cypress (cone tree)
export function cypressList(list, [x, z], h = 7) { list.push({ p: [x, h / 2 + 0.6, z], s: [1.6, h, 1.6] }); }

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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

// ---------- text sprite whose text can change (counters) ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 8 } = {}) {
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
