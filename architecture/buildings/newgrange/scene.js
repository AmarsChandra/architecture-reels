// Newgrange — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout (metres): mound centre at the origin, passage runs along +z (toward the midwinter sunrise).
// Entrance at z = ZE, chamber starts at z = ZC; passage floor rises 2 m from door to chamber.
import { withFollow, withHud, inst, stoneGeo, boulderGeo, sledge, haulTeam, liveLabel, beam } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const r0 = rng(3200);

  // ---------------- dimensions ----------------
  const ZE = 42, ZC = 23, LEN = ZE - ZC, PW = 1.0;                 // entrance, chamber start, passage half-width
  const floorY = z => (z >= ZE ? 0 : z <= ZC ? 2 : 2 * (ZE - z) / LEN);
  const ceilY = z => 2.75 + 0.5 * floorY(z);
  const LINT = 1.85, SLOT0 = 2.25, SLOT1 = 2.45, CAP1 = 2.95;      // door top, roof-box slot, roof-box top
  const CZ = ZC - 3.1, CR = 3.1, CF = 2;                           // chamber centre z, octagon radius, chamber floor
  const MR = 42;                                                    // mound radius
  const prof = [[MR, 0], [MR, 3.6], [40.5, 4.4], [39, 6], [32, 9.5], [20, 12.3], [9, 13.0], [0, 13.2]];
  const moundH = r => { if (r >= MR) return 0; for (let i = prof.length - 1; i > 0; i--) { const [ra, ya] = prof[i], [rb, yb] = prof[i - 1]; if (r >= ra && r <= rb) return lerp(ya, yb, (r - ra) / Math.max(1e-6, rb - ra)); } return 13.2; };

  stage.renderer.localClippingEnabled = true;

  // ---------------- landscape ----------------
  const RZ0 = 150, RZ1 = 195;                                       // River Boyne, south of the mound
  kit.water(scene, [3000, 3000], [0, -0.6, 0]);
  kit.plane(scene, [3000, 1500], 0x9cc47a, [0, 0, RZ0 - 750]);
  kit.plane(scene, [3000, 1500], 0x93bd73, [0, 0, RZ1 + 750]);
  // banks
  inst(scene, M(0x8aa866), [{ p: [0, -0.25, RZ0 + 1], s: [3000, 0.5, 3] }, { p: [0, -0.25, RZ1 - 1], s: [3000, 0.5, 3] }]);
  // grass tufts + pebbles everywhere near the action (close-up detail = motion)
  const tufts = [], pebbles = [];
  const scatterIn = (n, x0, x1, z0, z1, fn) => { for (let i = 0; i < n; i++) fn(lerp(x0, x1, r0()), lerp(z0, z1, r0())); };
  const offMound = (x, z) => !(Math.abs(x) < 2.6 && z > 40 && z < 140) && !(Math.abs(x) < 3.6 && z > 12 && z < 44.6) && Math.abs(Math.hypot(x, z) - MR - 0.9) > 1.4;
  scatterIn(9000, -140, 140, -120, RZ0 - 2, (x, z) => offMound(x, z) && tufts.push({ p: [x, 0.15, z], s: [0.7 + r0(), 0.5 + r0() * 1.1, 0.7 + r0()], r: r0() * 6 }));
  scatterIn(2500, -140, 140, -120, RZ0 - 2, (x, z) => offMound(x, z) && pebbles.push({ p: [x, 0.08, z], s: [0.3 + r0() * 0.5, 0.25 + r0() * 0.3, 0.3 + r0() * 0.5], r: r0() * 6 }));
  inst(scene, M(0x79b25a), tufts, new THREE.ConeGeometry(0.35, 1, 4), false);
  inst(scene, M(0xb9b2a3), pebbles, new THREE.IcosahedronGeometry(0.5, 0), false);
  // hills on the horizon
  const hills = [];
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2 + r0() * 0.1, rr = 380 + r0() * 260; hills.push({ p: [Math.sin(a) * rr, -8, Math.cos(a) * rr], s: [80 + r0() * 90, 25 + r0() * 35, 70 + r0() * 80], r: r0() * 6 }); }
  inst(scene, M(0x86b46a), hills, new THREE.IcosahedronGeometry(1, 0), false);
  // woods
  const rT = rng(7);
  const woods = [[-110, -60], [95, -70], [-120, 90], [120, 100], [0, -120], [-60, 130], [70, 135]];
  woods.forEach(([cx, cz]) => { for (let i = 0; i < 26; i++) kit.tree(scene, [cx + (rT() - 0.5) * 50, 0, cz + (rT() - 0.5) * 30], 1.3 + rT() * 1.4); });
  for (let i = 0; i < 40; i++) { const s = rT() < 0.5 ? -1 : 1; kit.tree(scene, [s * (7 + rT() * 10), 0, 55 + rT() * 85], 1.0 + rT() * 1.3); }  // along the haul track
  for (let i = 0; i < 40; i++) kit.tree(scene, [(rT() - 0.5) * 400, 0, RZ1 + 8 + rT() * 60], 1.4 + rT() * 1.5);       // far bank

  // settlement: round houses, people, cattle
  const huts = new THREE.Group(); scene.add(huts);
  const hutMat = M(0xa98a5f), thatchMat = M(0xc9a55a);
  for (let i = 0; i < 9; i++) {
    const x = -95 + (i % 3) * 13 + rT() * 4, z = 70 + Math.floor(i / 3) * 14 + rT() * 4;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 2.2, 10), hutMat); w.position.set(x, 1.1, z); w.castShadow = w.receiveShadow = true;
    const c = new THREE.Mesh(new THREE.ConeGeometry(3.7, 3.2, 10), thatchMat); c.position.set(x, 3.8, z); c.castShadow = true;
    huts.add(w, c);
  }
  const villagers = kit.crowd(scene, 26, [-105, 62, -60, 112], 0, 21);
  const cows = [];
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group(); scene.add(g);
    const col = [0x4a3a2c, 0x8a5a3a, 0xeae4d8][i % 3];
    kit.box(g, [2.0, 1.0, 0.9], col, [0, 0.7, 0]); kit.box(g, [0.6, 0.6, 0.6], col, [1.2, 1.2, 0]);
    for (const [dx, dz] of [[0.7, 0.3], [-0.7, 0.3], [0.7, -0.3], [-0.7, -0.3]]) kit.box(g, [0.18, 0.7, 0.18], 0x2b2b2b, [dx, 0, dz]);
    g.position.set(-60 + rT() * 40, 0, 95 + rT() * 30); g.rotation.y = rT() * 6; cows.push(g);
  }
  // log boats on the Boyne (some carrying stones)
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7, 0.7, 1.3], 0x7a5434, [0, -0.5, 0]);
    kit.person(g, [-2, 0, 0]); kit.person(g, [2.2, 0, 0]);
    if (n % 2 === 0) { const s = new THREE.Mesh(boulderGeo(0.9, rng(n + 3)), M(0x6f6a60)); s.position.set(0, -0.1, 0); s.castShadow = true; g.add(s); }
    boats.push({ g, z: RZ0 + 10 + (n % 3) * 12, v: (n % 2 ? -1 : 1) * (2.5 + n * 0.4), x0: n * 60 });
  }
  on(t => boats.forEach(b => { const x = -180 + (((b.x0 + b.v * t) % 360) + 360) % 360; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.position.y = Math.sin(t * 2 + b.x0) * 0.08; }));

  // the midwinter sun, low over the river (only drawn in sunrise shots)
  const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
  sunDisk.position.set(0, 26, 820); scene.add(sunDisk);

  // ---------------- haul teams (hook) ----------------
  const stoneMats = [M(0x7a7368), M(0x6c665d), M(0x85796a), M(0x5f5a52)];
  const teams = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); scene.add(g); g.rotation.y = Math.PI;
    const sl = sledge(kit, g, 5, 2.4); sl.position.y = 0.42;
    const st = new THREE.Mesh(stoneGeo(2.2, 1.3, 3.2, rng(40 + k), 0.18, 0.85), stoneMats[k % 4]); st.position.y = 0.97; st.castShadow = true; g.add(st);
    const logs = [];
    for (let j = 0; j < 4; j++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 2.8, 8), M(0x8a6440)); l.rotation.z = Math.PI / 2; l.position.set(0, 0.21, -2.4 + j * 1.6); l.castShadow = true; g.add(l); logs.push(l); }
    const team = haulTeam(kit, g, 8, 1.2, 1.5, 3.2);
    teams.push({ g, logs, team, z0: 96 + k * 19 });
  }
  const loaders = kit.crowd(scene, 14, [-6, 120, 6, 136], 0, 33);

  // ---------------- the tomb: passage + chamber ----------------
  const tomb = new THREE.Group(); scene.add(tomb);
  const greyMats = [M(0x77716a), M(0x6a655e), M(0x807669), M(0x5d5953), M(0x726c60)];
  const rS = rng(99);
  const stones = [];                                                // {m, z, kind}
  const addStone = (geo, mat, x, y, z, ry, kind, extra = {}) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true;
    tomb.add(m); const o = { m, z, kind, x, ...extra }; stones.push(o); return o;
  };
  // floors
  const rampL = Math.hypot(LEN + 1, 2.1);
  const ramp = kit.box(tomb, [2 * PW + 0.8, 0.3, rampL], 0xa88d68, [0, 0, 0], { center: true });
  ramp.rotation.x = Math.atan2(2, LEN); ramp.position.set(0, 1 - 0.15 - 0.05, (ZE + ZC) / 2 + 0.5);
  const chFloor = kit.box(tomb, [9, 0.3, 9.6], 0x7d6b55, [0, CF - 0.3, CZ - 0.9]);
  // passage orthostats
  for (let z = ZE - 0.55, n = 0; z > ZC + 0.4; z -= 1.12, n++) for (const s of [-1, 1]) {
    const top = z > ZE - 1.25 ? SLOT0 : ceilY(z);
    const h = top - floorY(z) + 0.35, w = 0.6;
    addStone(stoneGeo(w, h, 1.04, rS, 0.08, 0.93), greyMats[(n * 2 + (s > 0)) % 5], s * (PW + w / 2 + 0.04), floorY(z) - 0.2, z, (rS() - 0.5) * 0.06, 'wall', { side: s });
  }
  // door jambs + lintel + roof box
  for (const s of [-1, 1]) addStone(stoneGeo(0.7, LINT + 0.2, 0.9, rS, 0.06, 0.95), greyMats[2], s * (PW + 0.35), -0.15, ZE + 0.1, 0, 'front', { side: s });
  addStone(stoneGeo(3.1, SLOT0 - LINT, 0.9, rS, 0.05, 1), greyMats[1], 0, LINT, ZE + 0.1, 0, 'front');
  for (const s of [-1, 1]) addStone(stoneGeo(0.55, SLOT1 - SLOT0, 1.9, rS, 0.04, 1), greyMats[3], s * 0.72, SLOT0, ZE - 0.35, 0, 'front', { side: s });
  const capGeo = stoneGeo(2.6, CAP1 - SLOT1, 2.1, rS, 0.05, 0.97);
  addStone(capGeo, greyMats[0], 0, SLOT1, ZE - 0.35, 0, 'front');
  // carved crosses on the roof-box front (pale)
  const carveMat = M(0xd6cdb8);
  for (let i = 0; i < 6; i++) { const c = kit.box(tomb, [0.06, 0.55, 0.03], 0, [-1.0 + i * 0.4, SLOT1 + 0.2, ZE + 0.72], { material: carveMat, center: true }); c.rotation.z = 0.7; const c2 = c.clone(); c2.rotation.z = -0.7; tomb.add(c2); }
  // passage roof slabs (capstones)
  for (let z = ZE - 1.25 - 0.66, n = 0; z > ZC - 0.2; z -= 1.3, n++)
    addStone(stoneGeo(2 * PW + 2.0, 0.48, 1.36, rS, 0.06, 0.96), greyMats[(n + 1) % 5], 0, ceilY(z), z, (rS() - 0.5) * 0.05, 'roof');

  // chamber: octagon of orthostats with three recesses, corbelled vault, capstone
  const oct = k => k * Math.PI / 4;                                  // face k normal angle (0 = +z, toward passage)
  const faceLen = 2 * CR * Math.tan(Math.PI / 8);
  const chamberStones = [];
  for (let k = 0; k < 8; k++) {
    const a = oct(k), cx = Math.sin(a) * (CR + 0.3), cz = CZ + Math.cos(a) * (CR + 0.3);
    const tx = Math.cos(a), tz = -Math.sin(a);                       // tangent
    if (k % 2) {                                                     // solid faces: two orthostats
      for (const o of [-0.62, 0.62]) chamberStones.push(addStone(stoneGeo(1.25, 2.4, 0.6, rS, 0.08, 0.93), greyMats[(k + (o > 0)) % 5], cx + tx * o, CF - 0.2, cz + tz * o, a, 'chamber'));
    } else {
      // openings: jambs at both ends
      for (const o of [-1, 1]) chamberStones.push(addStone(stoneGeo(0.45, 2.4, 0.6, rS, 0.06, 0.95), greyMats[k % 5], cx + tx * o * (faceLen / 2 - 0.2), CF - 0.2, cz + tz * o * (faceLen / 2 - 0.2), a, 'chamber'));
      if (k === 0) continue;                                         // passage side
      // recess: three walls and a roof slab, 1.7 m deep
      const dx = Math.sin(a), dz = Math.cos(a), RD = 1.7, R1 = CR + 0.3 + RD;
      chamberStones.push(addStone(stoneGeo(1.9, 2.2, 0.55, rS, 0.08, 0.95), greyMats[(k + 2) % 5], dx * R1, CF - 0.2, CZ + dz * R1, a, 'chamber', { back: k === 4 }));
      for (const o of [-1, 1]) chamberStones.push(addStone(stoneGeo(1.8, 2.2, 0.5, rS, 0.08, 0.95), greyMats[(k + 3) % 5], dx * (CR + 0.3 + RD / 2) + tx * o * 1.1, CF - 0.2, CZ + dz * (CR + 0.3 + RD / 2) + tz * o * 1.1, a + Math.PI / 2, 'chamber'));
      chamberStones.push(addStone(stoneGeo(2.8, 0.45, 2.4, rS, 0.05, 1), greyMats[(k + 1) % 5], dx * (CR + 0.3 + RD / 2), CF + 2.05, CZ + dz * (CR + 0.3 + RD / 2), a, 'chamber'));
    }
  }
  // basin stone in the right recess + triple spiral on the back recess stone
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 0.35, 10), M(0x9a9184)); basin.position.set(CR + 1.3, CF + 0.17, CZ); basin.castShadow = true; tomb.add(basin);
  const spiralMat = M(0xcfc3a8, { emissive: 0x3a2a10, emissiveIntensity: 0.4 });
  const spirals = new THREE.Group(); tomb.add(spirals);
  const addSpiral = (parent, x, y, z, ry, s = 1) => {
    for (const [ox, oy] of [[-0.32, 0], [0.32, 0], [0, 0.48]]) for (const rr of [0.08, 0.15, 0.22]) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(rr * s, 0.022 * s, 4, 18), spiralMat); t.position.set(x + Math.cos(ry) * ox * s, y + oy * s, z - Math.sin(ry) * ox * s); t.rotation.y = ry; parent.add(t);
    }
  };
  addSpiral(spirals, 0, CF + 0.9, CZ - (CR + 0.3 + 1.7) + 0.33, 0, 1.1);
  // corbelled vault: rings stepping inward, closed by one capstone 6 m above the floor
  const vault = [];
  const VL = 9, VH = 0.42, V0 = CF + 2.2;
  for (let L = 0; L < VL; L++) {
    const R = 3.25 - L * 0.3, ring = new THREE.Group(); ring.position.set(0, V0 + L * VH, CZ); tomb.add(ring);
    const n = 8, len = 2 * (R + 0.5) * Math.tan(Math.PI / n) + 0.35;
    for (let k = 0; k < n; k++) {
      const a = k * Math.PI * 2 / n + (L % 2) * Math.PI / n;
      const m = new THREE.Mesh(stoneGeo(len, VH, 1.0, rS, 0.07, 0.97), greyMats[(L + k) % 5]);
      m.position.set(Math.sin(a) * (R + 0.5), 0, Math.cos(a) * (R + 0.5)); m.rotation.y = a; m.castShadow = m.receiveShadow = true; ring.add(m);
    }
    vault.push(ring);
  }
  const capstone = new THREE.Mesh(stoneGeo(2.4, 0.5, 2.4, rS, 0.06, 0.95), greyMats[0]); capstone.position.set(0, V0 + VL * VH, CZ); capstone.castShadow = true; tomb.add(capstone);
  const CAPY = V0 + VL * VH;                                         // = CF + 6

  // grooves on the passage roof slabs + sealant strips in the joints (S15)
  const roofSlabs = stones.filter(s => s.kind === 'roof');
  const grooveMat = M(0x3c3934), soilMat = M(0x9a4a28), sandMat = M(0xe6d3a0);
  const grooves = [], seals = [];
  roofSlabs.forEach(s => {
    const y = s.m.position.y + 0.49;
    for (const dz of [-0.3, 0.3]) grooves.push(kit.box(tomb, [2 * PW + 1.8, 0.04, 0.09], 0, [0, y, s.z + dz], { material: grooveMat, center: true }));
    const soil = kit.box(tomb, [2 * PW + 1.9, 0.12, 0.16], 0, [0, y + 0.02, s.z - 0.68], { material: soilMat, center: true });
    const sand = kit.box(tomb, [2 * PW + 1.9, 0.06, 0.2], 0, [0, y - 0.04, s.z - 0.68], { material: sandMat, center: true });
    seals.push(soil, sand);
  });
  grooves.forEach(g => (g.visible = false)); seals.forEach(g => (g.visible = false));
  const drops = [];
  const dropMat = M(0x7fc4ec, { roughness: 0.2, emissive: 0x2a6f9a, emissiveIntensity: 0.6 });
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), dropMat); m.visible = false; tomb.add(m); drops.push({ m, s: roofSlabs[i % roofSlabs.length], dz: i % 2 ? 0.3 : -0.3, ph: r0(), dir: i % 4 < 2 ? 1 : -1 }); }

  // ---------------- the mound ----------------
  const mound = new THREE.Group(); scene.add(mound);
  const GAP = Math.asin(1.55 / MR);
  const drumMat = M(0xe7e2d6, { side: THREE.DoubleSide }), domeMat = M(0x8fbf6a), fillMat = M(0xd9d2c2);
  const drumPts = prof.slice(0, 3).map(([r, y]) => new THREE.Vector2(r, y));
  const domePts = prof.slice(2).reverse().map(([r, y]) => new THREE.Vector2(r, y));
  const drum = new THREE.Mesh(new THREE.LatheGeometry(drumPts, 64, GAP, Math.PI * 2 - 2 * GAP), drumMat); drum.receiveShadow = true;
  const domeG = new THREE.LatheGeometry(domePts, 48); domeG.computeVertexNormals();
  const dome = new THREE.Mesh(domeG, domeMat); dome.castShadow = dome.receiveShadow = true;
  // dark cobbles dotted in the white wall
  const cobbles = [];
  for (let i = 0; i < 700; i++) { const a = GAP + 0.02 + r0() * (Math.PI * 2 - 2 * GAP - 0.04), y = 0.3 + r0() * 3.1; cobbles.push({ p: [Math.sin(a) * (MR + 0.02), y, Math.cos(a) * (MR + 0.02)], s: [0.35, 0.25, 0.08], r: a }); }
  const cobM = inst(mound, M(0x55524c), cobbles, null, false);
  const domeTufts = [];
  for (let i = 0; i < 3200; i++) { const rr = Math.sqrt(r0()) * 39.5, a = r0() * Math.PI * 2; const sx = 0.6 + r0() * 0.8, sy = 0.5 + r0() * 0.9, sz = 0.6 + r0() * 0.8, ry = r0() * 6; const f = clamp((rr - 4) / 14, 0, 1); if (rr < 4 || (rr < 12 && i % 3)) continue; domeTufts.push({ p: [Math.sin(a) * rr, moundH(rr) + 0.05, Math.cos(a) * rr], s: [sx * (0.35 + 0.65 * f), sy * (0.3 + 0.7 * f), sz * (0.35 + 0.65 * f)], r: ry }); }
  const domeTuftM = inst(mound, M(0x6fa552), domeTufts, new THREE.ConeGeometry(0.35, 1, 4), false);
  const fills = [];
  for (const s of [-1, 1]) fills.push(kit.box(mound, [0.55, 4.4, 1.9], 0, [s * 1.3, 0, ZE - 0.75], { material: fillMat }));
  fills.push(kit.box(mound, [3.2, 1.6, 2.2], 0, [0, CAP1 - 0.02, ZE - 0.9], { material: fillMat }));
  mound.add(drum, dome);
  drumMat.side = THREE.DoubleSide; domeMat.side = THREE.DoubleSide;
  const cutPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 2.0);
  const moundMats = [drumMat, domeMat, fillMat];
  const setXray = k => moundMats.forEach(m => { m.transparent = k > 0; m.opacity = 1 - 0.82 * k; m.depthWrite = k < 0.5; });

  // kerbstones: 97 around the base, the decorated entrance stone first
  const kerb = [];
  for (let i = 0; i < 97; i++) {
    const a = i / 97 * Math.PI * 2;
    const isEntrance = i === 0, rr = isEntrance ? MR + 2.2 : MR + 0.9;
    const m = new THREE.Mesh(stoneGeo(isEntrance ? 3.0 : 2.55, isEntrance ? 1.2 : 1.1 + rS() * 0.25, 0.9, rS, 0.12, 0.85), greyMats[i % 5]);
    m.position.set(Math.sin(a) * rr, 0, Math.cos(a) * rr); m.rotation.y = a; m.castShadow = true; scene.add(m); kerb.push(m);
    if (isEntrance) { const sp = new THREE.Group(); m.add(sp); addSpiral(sp, 0, 0.45, 0.47, 0, 0.75); addSpiral(sp, -0.95, 0.45, 0.47, 0, 0.6); addSpiral(sp, 0.95, 0.45, 0.47, 0, 0.6); }
  }

  // ---------------- light ----------------
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const doorBeamMat = beamMat.clone();
  const roofBeam = beam(scene, beamMat), doorBeam = beam(scene, doorBeamMat);
  const SLOPE = 0.0125, DSLOPE = 0.045;
  // where a ray of height y at z0 meets the floor
  const hitZ = (y0, z0, s) => { let z = z0; while (z > CZ - CR - 2 && y0 - s * (z0 - z) > floorY(z)) z -= 0.02; return z; };
  const RB = { z0: ZE + 0.7, top: SLOT1 - 0.02, bot: SLOT0 + 0.02 };
  const roofTopHit = Math.max(hitZ(RB.top, RB.z0, SLOPE), CZ - CR - 1.4);   // stops at the back recess wall
  const roofBotHit = hitZ(RB.bot, RB.z0, SLOPE);
  const DB = { z0: ZE + 0.7, top: LINT - 0.05, bot: 0.25 };
  const doorTopHit = hitZ(DB.top, DB.z0, DSLOPE);
  const patchMat = new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.95, fog: false });
  const roofPatch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), patchMat); roofPatch.rotation.x = -Math.PI / 2; scene.add(roofPatch);
  const backGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), patchMat); backGlow.position.set(0, CF + 0.25, CZ - CR - 1.4 + 0.05); scene.add(backGlow);
  const doorPatchMat = patchMat.clone();
  const doorPatch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), doorPatchMat); scene.add(doorPatch);
  const motes = [];
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.035), new THREE.MeshBasicMaterial({ color: 0xfff2c0, fog: false })); m.renderOrder = 7; scene.add(m); motes.push({ m, ph: r0(), jx: (r0() - 0.5) * 0.3, jy: r0() }); }
  // interior lighting (only in the dark interior shots)
  const lampPool = new THREE.PointLight(0xffb44a, 0, 14, 1.6); scene.add(lampPool);
  const lampTip = new THREE.PointLight(0xffb44a, 0, 9, 1.6); scene.add(lampTip);
  const lampDoor = new THREE.PointLight(0xffc870, 0, 7, 1.6); lampDoor.position.set(0, 2.2, ZE - 1.5); scene.add(lampDoor);
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x2a2520, roughness: 1, side: THREE.BackSide });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(16, 14, 32), shellMat); shell.position.set(0, 5, 29); scene.add(shell);
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.2), new THREE.MeshBasicMaterial({ color: 0xffe0a0, fog: false })); doorGlow.position.set(0, 1.5, ZE + 1.2); doorGlow.rotation.y = Math.PI; scene.add(doorGlow);
  // outside: the sun's shaft sweeping into line with the slot (S8)
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xffb83a, transparent: true, opacity: 0.32, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const shaftPivot = new THREE.Group(); shaftPivot.position.set(0, (SLOT0 + SLOT1) / 2, ZE + 0.7); scene.add(shaftPivot);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.2, 6), shaftMat); shaft.geometry.translate(0, 0, 3); shaft.rotation.x = -0.012; shaftPivot.add(shaft);
  const slotGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, fog: false })); slotGlow.position.set(0, (SLOT0 + SLOT1) / 2, ZE + 0.66); scene.add(slotGlow);
  const dimMat = M(0xffd24a, { emissive: 0xffa000, emissiveIntensity: 0.6 });
  const slotDim = new THREE.Group(); scene.add(slotDim);
  kit.rod(slotDim, [1.35, SLOT0, ZE + 0.75], [1.35, SLOT1, ZE + 0.75], 0.025, 0, { material: dimMat });
  for (const y of [SLOT0, SLOT1]) kit.rod(slotDim, [1.2, y, ZE + 0.75], [1.5, y, ZE + 0.75], 0.02, 0, { material: dimMat });

  // ---------------- props for later beats ----------------
  // ghosts of later monuments (S1)
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xdde9f5, transparent: true, opacity: 0, depthWrite: false, emissive: 0x9ab8d8, emissiveIntensity: 0.9 });
  const ghostPyr = new THREE.Mesh(new THREE.ConeGeometry(34, 34, 4), ghostMat); ghostPyr.position.set(-70, 17, -95); ghostPyr.rotation.y = Math.PI / 4; scene.add(ghostPyr);
  const ghostRing = new THREE.Group(); ghostRing.position.set(70, 0, -90); scene.add(ghostRing);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8, 1.6), ghostMat); b.position.set(Math.sin(a) * 16, 4, Math.cos(a) * 16); b.rotation.y = a; ghostRing.add(b); }
  for (let i = 0; i < 16; i += 2) { const a = (i + 0.5) / 16 * Math.PI * 2; const b = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.4, 1.6), ghostMat); b.position.set(Math.sin(a) * 16, 8.7, Math.cos(a) * 16); b.rotation.y = a; ghostRing.add(b); }
  // builders at the site
  const gang = [];
  for (let i = 0; i < 14; i++) { const p = kit.person(scene, [0, 0, 0]); gang.push({ p, x: 3.4 + (i % 3) * 1.3, z0: (i * 2.9) % 40, v: (i % 2 ? 1 : -1) * (1.3 + (i % 4) * 0.2) }); }
  const builders = kit.crowd(scene, 22, [-12, 26, 12, 52], 0, 44); builders.forEach(p => { if (Math.abs(p.position.x) < 3) p.position.x = (p.position.x < 0 ? -1 : 1) * (3.5 + Math.abs(p.position.x) * 2); });
  // dimension rod for the 2 m rise (S4)
  const riseDim = new THREE.Group(); scene.add(riseDim);
  kit.rod(riseDim, [1.9, 0, ZC + 0.4], [1.9, 2, ZC + 0.4], 0.07, 0, { material: dimMat });
  kit.rod(riseDim, [1.9, 0.02, ZE], [1.9, 0.02, ZC + 0.4], 0.04, 0, { material: dimMat });
  for (const y of [0, 2]) kit.rod(riseDim, [1.9, y, ZC + 0.9], [1.9, y, ZC - 0.1], 0.05, 0, { material: dimMat });
  // cairn pour (S10): river stones raining onto the growing mound
  const pour = [];
  const pourMats = [M(0x9b968c), M(0x8a8478), M(0xb0aa9c)];
  for (let i = 0; i < 90; i++) {
    const a = r0() * Math.PI * 2, rr = 8 + r0() * 30, m = new THREE.Mesh(boulderGeo(0.9 + r0() * 0.7, rng(i + 500)), pourMats[i % 3]);
    m.castShadow = true; scene.add(m); pour.push({ m, x: Math.sin(a) * rr, z: Math.cos(a) * rr, t: r0(), spin: r0() * 6 });
  }
  const basketCrew = kit.crowd(scene, 30, [-50, -50, 50, 50], 0, 55);
  // load arrows (S11)
  const arrowMat = M(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.35 });
  const arrows = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); scene.add(g);
    const z = ZE - 3 - i * 3.6; g.position.set(0, ceilY(z) + 3.6, z);
    kit.rod(g, [0, 0, 0], [0, 2.4, 0], 0.16, 0, { material: arrowMat });
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 10), arrowMat); c.rotation.x = Math.PI; c.position.y = -0.3; g.add(c);
    arrows.push(g);
  }
  // 6 m dimension (S13)
  const vaultDim = new THREE.Group(); scene.add(vaultDim);
  kit.rod(vaultDim, [5.2, CF, CZ], [5.2, CAPY, CZ], 0.08, 0, { material: dimMat });
  for (const y of [CF, CAPY]) kit.rod(vaultDim, [4.6, y, CZ], [5.8, y, CZ], 0.06, 0, { material: dimMat });
  // rain + clouds (S14–S16)
  const RAIN = 1400, rainMat = new THREE.MeshBasicMaterial({ color: 0xcfe0ee, transparent: true, opacity: 0.7, fog: false });
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), rainMat, RAIN); rain.frustumCulled = false; scene.add(rain);
  const rainD = []; for (let i = 0; i < RAIN; i++) rainD.push([r0(), r0(), r0()]);
  const clouds = new THREE.Group(); scene.add(clouds);
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + r0() * 8, 0), M(0x9aa3ad)); m.position.set((r0() - 0.5) * 160, 42 + r0() * 12, (r0() - 0.5) * 160); m.scale.y = 0.5; clouds.add(m); }
  const rainSky = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#7d8792'); gr.addColorStop(1, '#c3c9cf'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const daySky = scene.background, dayFog = scene.fog.color.clone();

  // Gus the pigeon
  const GT = [0, 13.2, 1.5];
  const gusTop = t => { const k = prog(t, T0(20), 1.0, ease.out); return { k, p: [lerp(-5, GT[0], k), GT[1] + lerp(1.6, 0, k), lerp(-4, GT[2], k)] }; };
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;

  // ---------------- overlays (screen-anchored) ----------------
  const dir = withHud(withFollow(new Director(camera)));
  const L = (text, x, y, h, o = {}) => dir.hud(kit.label(scene, text, [0, 0, 0], 1, o), x, y, h);
  const B = (text, x, y, h) => dir.hud(kit.bubble(scene, text, [0, 0, 0], 1), x, y, h);
  const TOP = 0.72, TOP2 = 0.46, BOT = -0.62;                       // NDC rows (caption band is about -0.16..0.16)
  const hDec = L('21 DECEMBER', 0, TOP, 0.15);
  const hAge = L('≈ 5,000 YEARS AGO', 0, TOP, 0.15);
  const hNotYet = L('PYRAMID + STONEHENGE: NOT YET', 0, BOT, 0.1, { color: '#dbe9ff' });
  const hRise = L('+2 m UPHILL', 0, TOP, 0.15);
  const hDark = L('BACK STAYS DARK', 0, BOT, 0.12, { color: '#ffd9a0' });
  const hRoofBox = L('ROOF BOX', 0, TOP, 0.15, { color: '#ffd24a' });
  const h19 = L('19 m', 0, TOP, 0.17, { color: '#ffd24a' });
  const h20 = L('≈ 20 cm', 0, TOP, 0.16, { color: '#ffd24a' });
  const hMorn = L('A FEW MORNINGS A YEAR', 0, BOT, 0.11);
  const h17s = liveLabel(scene, [0, 0, 0], 1, { color: '#ffd24a', maxChars: 7 }); const h17 = dir.hud(h17s, 0, TOP, 0.17);
  const hTon = L('≈ 200,000 TONNES', 0, TOP, 0.15);
  const hSlabs = L('UPRIGHTS + CAPSTONES', 0, TOP, 0.13);
  const h6 = L('6 m', 0, TOP, 0.17, { color: '#ffd24a' });
  const hRain = L('RAIN', 0, TOP, 0.15, { color: '#cfe6ff' });
  const hGroove = L('GROOVES', 0, TOP, 0.14, { color: '#9fd7ff' });
  const hSeal = L('BURNT SOIL + SEA SAND', 0, BOT, 0.12, { color: '#ffd9a0' });
  const hDry = L('STILL DRY', 0, TOP, 0.16, { color: '#ffd24a' });
  const hHelp = B('Little help?', -0.1, -0.78, 0.22);
  const h97s = liveLabel(scene, [0, 0, 0], 1, { maxChars: 6 }); const h97 = dir.hud(h97s, 0, TOP, 0.17);
  const hAcre = L('≈ 1 ACRE', 0, BOT, 0.13);
  const hTitle = L('NEWGRANGE', 0, TOP, 0.2);
  const hSub = L('Brú na Bóinne · Ireland · c. 3200 BC', 0, TOP2, 0.09);
  const hNext = B('Next?', 0.2, -0.37, 0.15);

  // ---------------- helpers ----------------
  const popK = (t, t0, t1 = 1e9) => (t < t0 || t >= t1 ? 0 : prog(t, t0, 0.4, ease.back));
  const show = (it, t, t0, t1) => { it.k = popK(t, t0, t1); it.on = it.k > 0; };
  const inS = (t, a, b) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + sunOff.x, sunOff.y, z + sunOff.z); };
  const sunOff = { x: 120, y: 200, z: 140 };
  const roofBuilt = t => t >= T0(3) - 0.6;                          // roof slabs appear late in S2
  // build order for S1–S2 (chamber first, then passage toward the sunrise)
  const wallStones = stones.filter(s => s.kind === 'wall').sort((a, b) => a.z - b.z);
  const buildT = new Map();
  stones.forEach(s => {
    if (s.kind === 'chamber') buildT.set(s, -1);
    else if (s.kind === 'wall') { const k = wallStones.indexOf(s) / wallStones.length; buildT.set(s, k < 0.3 ? -1 : T0(2) + 0.1 + (k - 0.3) / 0.7 * (D(2) - 0.9)); }
    else if (s.kind === 'front') buildT.set(s, T0(2) + D(2) - 0.6);
    else buildT.set(s, T0(2) + D(2) - 0.9 + (ZE - s.z) / LEN * -0.0 + (s.z - ZC) / LEN * 0.6);
  });

  // ---------------- timeline ----------------
  on(t => {
    // ---- modes ----
    const interior = inS(t, 7, 7) || inS(t, 9, 9);
    const xrayD = inS(t, 4, 6), xrayI = inS(t, 11, 11), xrayM = inS(t, 16, 16);
    const raining = inS(t, 14, 16);
    const dawn = t < T0(1) || inS(t, 8, 8);
    const gold = prog(t, T0(19) - 0.2, 1.4);
    setGolden(Math.max(gold, dawn ? 0.45 : 0));
    let lightK = 1;
    if (interior) lightK = inS(t, 9, 9) ? 0.24 : 0.2; else if (xrayD) lightK = 0.75; else if (raining) lightK = 0.6;
    hemi.intensity = (1.5 - 0.5 * Math.max(gold, dawn ? 0.45 : 0)) * lightK;
    sun.intensity = interior ? 0 : 2.6 * (raining ? 0.35 : xrayD ? 0.75 : 1);
    if (raining) { scene.background = rainSky; scene.fog.color.set(0xc3c9cf); }
    else if (gold <= 0 && !dawn) { if (scene.background === rainSky) scene.background = daySky; scene.fog.color.copy(dayFog); }
    shell.visible = interior; doorGlow.visible = interior;
    sunDisk.visible = dawn;
    focusSun(0, 20);

    // ---- landscape life ----
    villagers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -105 + (((x0 + 105) + t * (1.2 + (n % 4) * 0.3)) % 45); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    cows.forEach((c, n) => { c.rotation.y += 0; c.position.y = 0; c.children[1].position.y = 1.2 + Math.sin(t * 2 + n) * 0.15; });

    // ---- haul teams (S0) ----
    const haulOn = t < T0(2);
    teams.forEach((tm, k) => {
      tm.g.visible = haulOn; if (!haulOn) return;
      tm.g.position.set(0, 0, tm.z0 - 1.4 * t);
      tm.team.update(t + k, true);
      tm.logs.forEach(l => (l.rotation.x = -t * 6.6));
    });
    loaders.forEach((p, n) => { p.visible = haulOn; p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.15; });

    // ---- tomb build + visibility ----
    const moundGrow = t < T0(10) ? 0 : prog(t, T0(10) + 0.2, D(10) - 0.4, ease.out);
    const corbelShot = inS(t, 12, 13), grooveShot = inS(t, 15, 15);
    stones.forEach(s => {
      let v = true, k = 1;
      const bt = buildT.get(s);
      if (t < T0(1)) v = s.kind === 'chamber' || (s.kind === 'wall' && bt < 0);
      else if (t < T0(4)) { v = bt < 0 || t >= bt; k = bt < 0 ? 1 : prog(t, bt, 0.45, ease.back); }
      if (s.kind === 'roof' && t < T0(4)) v = t >= bt;
      if (xrayD && s.kind === 'wall' && s.side > 0) v = false;     // cutaway: near wall removed
      if (xrayD && s.kind === 'front' && s.side > 0) v = false;
      s.m.visible = v;
      if (v && k < 1) { s.m.scale.set(1, Math.max(0.01, k), 1); } else s.m.scale.set(1, 1, 1);
    });
    // corbel vault grows during S13; complete otherwise (but hidden before the chamber is roofed in S0–S1 for the reveal of layers)
    const vk = t < T0(12) ? 1 : t < T0(14) ? prog(t, T0(13) + 0.1, D(13) - 1.6, ease.linear) : 1;
    vault.forEach((ring, L) => { const a = L / VL; ring.visible = vk > a; const kk = clamp((vk - a) * VL); ring.position.y = V0 + L * VH + (1 - ease.out(kk)) * 2.5; });
    capstone.visible = vk >= 0.999 || t < T0(12) || t >= T0(14);
    const capDrop = corbelShot ? prog(t, T1(13) - 1.5, 0.6, ease.in) : 1;
    capstone.position.y = CAPY + (1 - capDrop) * 6;
    if (corbelShot) capstone.visible = t >= T1(13) - 1.5;

    // mound
    const moundVis = t >= T0(10) && !corbelShot && !grooveShot;
    mound.visible = (moundVis || xrayI) && !interior;
    const mg = Math.max(0.02, moundGrow);
    mound.scale.set(1, mg, 1);
    setXray(xrayM ? 0.78 : 0);
    moundMats.forEach(m => (m.clippingPlanes = xrayI ? [cutPlane] : []));
    drumMat.color.set(xrayM ? 0x8a7a66 : 0xe7e2d6); domeMat.color.set(xrayM ? 0x6e8a55 : 0x8fbf6a);
    cobM.visible = !xrayM; domeTuftM.visible = !xrayM && !xrayI;
    kerb.forEach((m, i) => { const ka = (((i / 97) * Math.PI * 2 - 0.2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2); const ta = T0(18) + 0.25 + ka * (D(18) - 1.2); const kk = t >= T0(18) ? prog(t, ta, 0.35, ease.back) : 0; m.visible = kk > 0.001 && !corbelShot && !grooveShot; m.scale.set(1, Math.max(0.01, kk), 1); });
    const gangOn = inS(t, 4, 6) || inS(t, 8, 8);
    gang.forEach((g, n) => { g.p.visible = gangOn; if (!gangOn) return; const z = 14 + ((((g.z0 + g.v * t) % 40) + 40) % 40); if (inS(t, 8, 8)) { const x = -7 + ((((g.z0 * 0.35 + g.v * 0.9 * t) % 14) + 14) % 14); g.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.12, 43.9 + (n % 3) * 0.45); g.p.visible = n < 6; } else { g.p.position.set(g.x, Math.abs(Math.sin(t * 8 + n)) * 0.12, z); } g.p.rotation.y = g.v > 0 ? 0 : Math.PI; });
    builders.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(4); p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.12; });

    // ---- ghosts (S1) ----
    const gh = inS(t, 1, 1) ? prog(t, T0(1) + 0.5, 0.6) * (1 - prog(t, T1(1) - 1.0, 0.8)) : 0;
    ghostMat.opacity = 0.8 * gh; ghostPyr.visible = ghostRing.visible = gh > 0.01;
    ghostPyr.position.y = 17 - (1 - gh) * 12; ghostRing.position.y = -(1 - gh) * 8;

    // ---- light beams ----
    // S5 door beam (x-ray), S7 roof-box beam racing in, S9 chamber pool, S16 faint pool in x-ray
    const doorOn = inS(t, 5, 6);
    const dk = doorOn ? prog(t, T0(5) + 0.15, 1.0, ease.out) : 0;
    doorBeam.visible = doorPatch.visible = dk > 0;
    if (dk > 0) {
      const zEnd = lerp(DB.z0, doorTopHit, dk);
      doorBeam.userData.set(DB.z0, zEnd, DB.top, DB.bot, DSLOPE, 0.75);
      doorBeamMat.opacity = 0.42 + 0.06 * Math.sin(t * 6);
      const z1 = Math.min(ZE - 0.6, zEnd), zM = (ZE - 0.6 + Math.max(zEnd, doorTopHit)) / 2;
      doorPatch.scale.set(1.5, Math.max(0.01, ZE - 0.6 - z1), 1);
      doorPatch.position.set(0, floorY((ZE - 0.6 + z1) / 2) + 0.03, (ZE - 0.6 + z1) / 2); doorPatch.rotation.set(-Math.PI / 2 + Math.atan2(2, LEN), 0, 0);
    }
    let rk = 0;
    if (inS(t, 6, 6)) rk = 0;
    if (inS(t, 7, 7)) rk = prog(t, T0(7) + 0.5, 2.4, ease.inOut);
    if (inS(t, 9, 9)) rk = 1;
    if (inS(t, 8, 8)) rk = 0;
    const roofOn = rk > 0;
    roofBeam.visible = roofOn;
    const zTip = lerp(RB.z0, roofTopHit, rk);
    if (roofOn) { roofBeam.userData.set(RB.z0, zTip, RB.top, RB.bot, SLOPE, 0.3); beamMat.opacity = 0.55 + 0.08 * Math.sin(t * 5); }
    const poolK = roofOn ? clamp((roofBotHit - zTip) / Math.max(0.01, roofBotHit - roofTopHit) + 0.02) : 0;
    roofPatch.visible = poolK > 0.01;
    if (roofPatch.visible) { const zA = roofBotHit, zB = lerp(roofBotHit, roofTopHit, poolK); roofPatch.scale.set(0.62, zA - zB, 1); roofPatch.position.set(0, CF + 0.03, (zA + zB) / 2); }
    backGlow.visible = roofOn && poolK > 0.97;
    motes.forEach(o => { o.m.visible = roofOn && interior; if (!o.m.visible) return; const u = (o.ph + t * 0.05) % 1; const z = lerp(RB.z0 - 1, zTip, u); if (z < zTip) { o.m.visible = false; return; } const y = lerp(RB.bot, RB.top, o.jy) - SLOPE * (RB.z0 - z); o.m.position.set(o.jx + Math.sin(t * 1.3 + o.ph * 9) * 0.05, y + Math.sin(t * 0.9 + o.ph * 20) * 0.04, z); });
    lampTip.intensity = interior && roofOn ? 9 : 0; lampTip.position.set(0.1, Math.max(floorY(zTip) + 0.5, RB.top - SLOPE * (RB.z0 - zTip) - 0.1), zTip + 0.4);
    lampPool.intensity = interior ? 15 * poolK : 0; lampPool.position.set(0, CF + 0.9, (roofBotHit + roofTopHit) / 2);
    lampDoor.intensity = interior ? 6 : 0;

    // S8 sun shaft sweeping into line with the slot
    const s8 = inS(t, 8, 8);
    shaft.visible = slotGlow.visible = slotDim.visible = s8;
    if (s8) {
      const al = prog(t, T0(8) + 0.4, D(8) * 0.55, ease.inOut);
      shaftPivot.rotation.y = lerp(-0.4, 0, al) + Math.sin(t * 0.8) * 0.004;
      shaftMat.opacity = 0.45 + 0.3 * al;
      slotGlow.material.opacity = al > 0.9 ? 0.7 + 0.3 * Math.sin(t * 9) : 0.12;
    }
    // S4 rise dimension
    riseDim.visible = inS(t, 4, 4);
    // S11 load arrows
    arrows.forEach((g, i) => { g.visible = xrayI; if (g.visible) { const ph = ((t - T0(11)) * 1.2 + i * 0.25) % 1; g.position.y = ceilY(g.position.z) + 1.0 + 2.6 * (1 - ease.out(ph)); g.scale.setScalar(0.8 + 0.4 * (1 - ph)); } });
    // S13 vault dimension
    vaultDim.visible = corbelShot && t >= T1(13) - 1.0;
    // S15 grooves + water + sealant
    const gk = grooveShot ? 1 : 0;
    grooves.forEach(g => (g.visible = gk > 0));
    const sealK = grooveShot ? prog(t, T0(15) + D(15) * 0.5, 1.2, ease.out) : 0;
    seals.forEach((g, i) => { g.visible = sealK > 0.01; g.scale.set(Math.max(0.01, clamp(sealK * 1.3 - (i % 6) * 0.05)), 1, 1); });
    drops.forEach(o => { o.m.visible = grooveShot; if (!o.m.visible) return; const u = (o.ph + (t - T0(15)) * 0.55) % 1; const x = o.dir * lerp(0, PW + 1.6, u); o.m.position.set(x, o.s.m.position.y + 0.5 - (u > 0.92 ? (u - 0.92) * 20 : 0), o.s.z + o.dz); });
    // rain
    rain.visible = raining || grooveShot; clouds.visible = raining;
    if (rain.visible) {
      const fc = camera.position, R = 26, Hh = 30, d = new THREE.Object3D();
      for (let i = 0; i < RAIN; i++) {
        const [a, b, c] = rainD[i];
        const x = fc.x + (a - 0.5) * 2 * R, z = fc.z + (b - 0.5) * 2 * R - 8;
        let y = fc.y + 12 - (((c * Hh + t * 22) % Hh));
        const ground = mound.visible ? moundH(Math.hypot(x, z)) * mound.scale.y : 0;
        if (y < ground) y = -50;
        d.position.set(x, y, z); d.updateMatrix(); rain.setMatrixAt(i, d.matrix);
      }
      rain.instanceMatrix.needsUpdate = true;
      clouds.position.x = Math.sin(t * 0.2) * 6;
    }
    // S10 pour
    pour.forEach(o => {
      const ta = T0(10) + o.t * (D(10) - 0.6);
      o.m.visible = inS(t, 10, 10) && t > ta && t < ta + 1.4;
      if (!o.m.visible) return;
      const k = clamp((t - ta) / 0.9), y = moundH(Math.hypot(o.x, o.z)) * Math.max(0.02, moundGrow);
      o.m.position.set(o.x, y + 26 * (1 - k * k), o.z); o.m.rotation.set(o.spin + t * 3, o.spin, 0);
    });
    basketCrew.forEach((p, n) => { p.visible = inS(t, 10, 11) || inS(t, 14, 14) || inS(t, 18, 19); const a = n * 0.7 + t * 0.06; const rr = MR + 4 + (n % 3) * 2; p.position.set(Math.sin(a) * rr, Math.abs(Math.sin(t * 7 + n)) * 0.12, Math.cos(a) * rr); });

    // ---- Gus ----
    let gOn = false;
    if (inS(t, 3, 3) || (t >= T0(3) - 0.35 && t < T0(3))) {      // lands on a roof slab
      gOn = true; const k = prog(t, T0(3) - 0.35, 0.75, ease.out); const gz = 37.2, gy = ceilY(gz) + 0.48;
      gus.position.set(lerp(6, 0.2, k), gy + lerp(5, 0, k), lerp(gz + 6, gz, k)); gus.rotation.set(0, Math.PI * 0.55, 0); gus.scale.setScalar(0.55); gus.userData.flap(t, k < 0.97);
    } else if (inS(t, 17, 17)) {                                    // stuck in the roof box
      gOn = true; const k = prog(t, T0(17), 1.1, ease.out);
      const stuck = t > T0(17) + 1.1;
      gus.position.set(lerp(2.5, 0, k), lerp(SLOT0 + 1.6, 2.0, k), lerp(ZE + 6, ZE + 0.5, k));
      gus.rotation.set(stuck ? 0 : 0, Math.PI / 2, stuck ? Math.sin(t * 18) * 0.12 : 0);
      gus.rotation.x = stuck ? Math.sin(t * 11) * 0.1 : 0;
      gus.scale.set(0.75, stuck ? 0.57 : 0.75, 0.75);
      gus.userData.flap(t, true);
      if (stuck) { gus.position.y = 2.0 + Math.abs(Math.sin(t * 9)) * 0.02; gus.position.z = ZE + 0.5 + Math.sin(t * 13) * 0.04; }
    } else if (t >= T0(20)) {                                       // lands on top of the mound
      gOn = true; const { k, p } = gusTop(t);
      gus.position.set(...p); gus.rotation.set(0, 0.25 + Math.sin(t * 2) * 0.15 * (k > 0.97), 0); gus.scale.setScalar(1.3); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;

    // ---- overlays ----
    show(hDec, t, 0.5, T0(1));
    show(hAge, t, T0(1) + 0.25, T0(2));
    show(hNotYet, t, T0(1) + 1.4, T0(2));
    show(hRise, t, T0(4) + 1.2, T0(5));
    show(hDark, t, T0(5) + 1.0, T0(6));
    show(hRoofBox, t, T0(6) + 0.15, T0(7));
    show(h19, t, (at(/^19/, T0(7)) ?? T0(7) + 3) - 0.1, T0(8));
    show(h20, t, (at(/^20/, T0(8)) ?? T0(8) + 1) - 0.1, T0(9));
    show(hMorn, t, T0(8) + 2.6, T0(9));
    show(h17, t, T0(9) + 0.3, T0(10)); h17s.userData.set(`${Math.round(17 * prog(t, T0(9) + 0.4, 2.0, ease.out))} MIN`);
    show(hTon, t, (at(/^200/, T0(10)) ?? T0(10) + 2) - 0.15, T0(11));
    show(hSlabs, t, T0(11) + 0.8, T0(12));
    show(h6, t, T1(13) - 0.9, T0(14));
    show(hRain, t, T0(14) + 0.4, T0(15));
    show(hGroove, t, T0(15) + 0.6, T0(16));
    show(hSeal, t, T0(15) + D(15) * 0.5 + 0.3, T0(16));
    show(hDry, t, T0(16) + 0.4, T0(17));
    show(hHelp, t, T0(17) + 1.5, T0(18));
    show(h97, t, T0(18) + 0.2, T0(19)); h97s.userData.set(String(Math.min(97, Math.floor(98 * clamp((t - T0(18) - 0.25) / (D(18) - 1.2))))));
    show(hAcre, t, T0(18) + D(18) - 1.3, T0(19));
    show(hTitle, t, T0(19) + 0.5, 1e9);
    show(hSub, t, T0(19) + 1.0, 1e9);
    show(hNext, t, T0(20) + 0.9, 1e9);
  });

  // ---------------- camera ----------------
  const fz = z => floorY(z);
  dir
    // S0 hook: low and fast past the haul teams, into the midwinter sunrise
    .follow(0, (t, u) => { const z = lerp(76, 102, u); return { pos: [4.4 - u * 0.8, 2.1 + u * 0.8, z], look: [-0.8, 1.2 + u * 0.4, z + 10] }; })
    // S1 orbit over the building site, ghosts of later monuments behind
    .add({ t0: T0(1), orbit: { center: [0, 0, 30], radius: 44, radius2: 34, height: 20, height2: 13, a0: 0.75, a1: -0.15, lookY: 2 }, push: 0, drift: 0 })
    // S2–S3 corridor builds toward the sunrise, Gus lands
    .follow(T0(2), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(7.5, 2.6, k), lerp(10, 5.2, k), lerp(12, 33.5, k)], look: [lerp(0, 0, k), lerp(2.5, 3.6, k), lerp(28, 37.4, k)] }; })
    // S4–S6 cutaway side view, then up to the roof box
    .follow(T0(4), (t, u) => {
      const tA = T0(4), tB = T0(6);
      if (t < tB) { const k = (t - tA) / (tB - tA), a = lerp(2.35, 0.75, k); return { pos: [Math.sin(a) * 10, 1.25, 31 + Math.cos(a) * 10], look: [0, 1.2, lerp(28, 34, k)] }; }
      const k = ease.out(clamp((t - tB) / D(6))); const p0 = [Math.sin(0.75) * 10, 1.25, 31 + Math.cos(0.75) * 10]; return { pos: [lerp(p0[0], 3.6, k), lerp(1.25, 2.7, k), lerp(p0[2], 46.8, k)], look: [0, lerp(1.2, 2.3, k), lerp(33, 42.4, k)] };
    })
    // S7 interior: ride down the passage behind the sunbeam
    .follow(T0(7), (t, u) => { const z = lerp(27.5, 19.6, ease.cruise(u)); return { pos: [-0.55, fz(z) + 1.2 + clamp((23 - z) / 3) * 0.4, z], look: [0.1, lerp(1.9, 2.0, u), z + 9] }; })
    // S8 outside: the slot and the sun sweeping into line
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(4.6, -3.4, k), lerp(2.5, 3.0, k), lerp(46.4, 45.6, k)], look: [lerp(0.8, -0.6, k), 2.3, 42.7] }; })
    // S9 interior chamber: golden pool on the floor
    .follow(T0(9), (t, u) => { const k = u; return { pos: [lerp(1.2, -1.2, k), CF + lerp(2.1, 1.35, k), lerp(22.4, 17.6, k)], look: [lerp(-1.0, 1.0, k), CF + 0.45, 15.2] }; })
    // S10 stones pour onto the growing mound
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 92, radius2: 74, height: 30, height2: 20, a0: 0.45, a1: 1.15, lookY: 5 }, push: 0, drift: 0 })
    // S11 x-ray: uprights and capstones carry the load
    .add({ t0: T0(11), from: { pos: [20, 13, 18], look: [0, 3, 29] }, to: { pos: [5.5, 3.6, 44], look: [0, 2.6, 35] }, ease: ease.linear, push: 0, drift: 0 })
    // S12–S13 the corbelled vault stacks up
    .add({ t0: T0(12), orbit: { center: [0, CF, CZ], radius: 16, radius2: 9.5, height: 7, height2: 11, a0: 2.5, a1: 0.2, lookY: 3.2 }, ease: ease.linear, push: 0, drift: 0 })
    // S14 rain on the mound
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 70, radius2: 58, height: 14, height2: 20, a0: -0.5, a1: 0.25, lookY: 7 }, push: 0, drift: 0 })
    // S15 grooves on the roof slabs
    .add({ t0: T0(15), from: { pos: [4.6, 6.6, 29], look: [0, 3.9, 32.5] }, to: { pos: [2.8, 5.4, 35.5], look: [0, 3.6, 34] }, push: 0, drift: 0 })
    // S16 x-ray: rain outside, dry chamber inside
    .add({ t0: T0(16), orbit: { center: [0, 0, CZ], radius: 46, radius2: 34, height: 18, height2: 12, a0: 0.9, a1: 0.35, lookY: 4 }, push: 0, drift: 0 })
    // S17 Gus stuck in the roof box
    .add({ t0: T0(17), from: { pos: [1.5, 2.1, 44.75], look: [0, 2.0, 42.6] }, to: { pos: [-0.95, 2.0, 44.45], look: [0, 2.05, 42.6] }, push: 0, drift: 0 })
    // S18 97 kerbstones
    .follow(T0(18), (t, u) => {
      const a = lerp(0.05, 0.9, u), k = ease.inOut(clamp((u - 0.5) / 0.5));
      const r = lerp(50, 92, k), y = lerp(2.6, 42, k), la = a + lerp(0.32, 0, k), lr = lerp(MR + 1, 0, k);
      return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [Math.sin(la) * lr, lerp(1.2, 2, k), Math.cos(la) * lr] };
    })
    // S19–S20 golden reveal, ending on Gus on top
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 74, radius2: 56, height: 9, height2: 17, a0: -0.9, a1: 0.15, lookY: 6 }, ease: ease.linear, push: 0, drift: 0 })
    .follow(T0(20), (t, u) => {
      const { p } = gusTop(t), d = lerp(11, 8.2, u), a = lerp(0.35, 1.25, u), hc = 2.2;
      const c = [p[0] + Math.sin(a) * d, p[1] + 0.95 + hc, p[2] + Math.cos(a) * d];
      const pitch = Math.atan2(hc, d) - Math.atan(0.44 * Math.tan(25 * Math.PI / 180));
      return { pos: c, look: [c[0] - Math.sin(a) * Math.cos(pitch), c[1] - Math.sin(pitch), c[2] - Math.cos(a) * Math.cos(pitch)] };
    });

  dir.punch([T0(3), T0(6), at(/^5/), at(/^19/), at(/^20/), at(/^17/), at(/^200/), T1(13) - 0.9, at(/^5/, T0(16)), at(/^97/), T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.25, T0(4) + 1.2, T0(6) + 0.15, T0(10) + 2, T0(11) + 0.8, T0(15) + 0.6, T0(16) + 0.4, T0(18) + 0.2, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 2.9, type: 'ding' }, { t: T0(8) + 0.4 + D(8) * 0.55, type: 'ding' }, { t: T1(13) - 0.9, type: 'thud' }, { t: T0(17) + 1.1, type: 'thud' }, { t: T0(17) + 1.5, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`newgrange: ${stones.length} tomb stones, ${kerb.length} kerbstones, beam lands z=${roofBotHit.toFixed(1)}..${roofTopHit.toFixed(1)}, door beam to z=${doorTopHit.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
