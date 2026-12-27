// Trellick Tower (London): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: residential slab along x (-27..27), depth z (-7..7), front (balconies) faces +z. Slender service tower
// at x -41..-33, joined to the slab by bridges on every third floor. Road along x at z 16..26, terraces beyond.
import { withFollow, screenPlace, toScreen, mergeBoxes, arrow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= N || t < T0(i + 1));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 0.2) => { const w = W.find(w => w.s >= T0(i) - 0.1 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const pk = (t, t0, dur = 0.4) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));

  // ---------------- dimensions ----------------
  const FL = 3.1, NF = 31, SLAB_H = NF * FL;
  const SX = 27, SZ = 7;                                  // slab half length / half depth
  const TX = -37, TW = 8, TZ = 4;                         // service tower centre x, width, half depth
  const SHAFT_H = SLAB_H + 0.5, BH_H = 9;                 // shaft top, boiler-house height
  const BR = []; for (let L = 2; L < NF; L += 3) BR.push(L);   // corridor / bridge floors
  const BX0 = TX + TW / 2, BX1 = -SX;                     // bridge span x
  const GS = 0.7;                                         // Gus scale

  // merged-box helper (p = bottom centre)
  const MB = () => { const L = []; return { add(s, p) { L.push({ s, p: [p[0], p[1] + s[1] / 2, p[2]] }); return this; }, n: () => L.length,
    mesh(parent, material, cast = true) { const m = new THREE.Mesh(mergeBoxes(L), material); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; } }; };
  const bins = new Map();
  const binAdd = (color, s, p) => { if (!bins.has(color)) bins.set(color, MB()); bins.get(color).add(s, p); };

  // ---------------- materials ----------------
  const conM = kit.mat(0xcdc8bf), conDk = kit.mat(0xb2ada4), glassM = kit.mat(0x5f7a90, { roughness: 0.25, metalness: 0.2 });
  const timberM = kit.mat(0xa8713f), redM = kit.mat(0xe0563c);

  // ---------------- ground, plot, road ----------------
  kit.plane(scene, [3000, 3000], 0xc9c3b4, [0, -0.02, 0]);
  kit.plane(scene, [140, 34], 0xe4dfd4, [5, 0.0, -3]);                       // the plot (paving)
  kit.plane(scene, [3000, 10], 0x5d6166, [0, 0.01, 21]);                     // road
  for (let x = -400; x < 400; x += 8) kit.box(scene, [3.5, 0.02, 0.25], 0xf2efe6, [x, 0.02, 21]); // lane dashes
  kit.plane(scene, [3000, 2.2], 0xd8d2c6, [0, 0.03, 15]); kit.plane(scene, [3000, 2.2], 0xd8d2c6, [0, 0.03, 27]);
  // canal (north) + towpath, railway beyond
  kit.water(scene, [3000, 10], [0, 0.0, -36]);
  kit.plane(scene, [3000, 3], 0xb9ae98, [0, 0.03, -29.5]);
  kit.plane(scene, [3000, 12], 0x8f8a80, [0, 0.03, -53]);
  for (const z of [-55, -51]) for (const dz of [-0.7, 0.7]) kit.box(scene, [3000, 0.2, 0.12], 0x6b6e72, [0, 0.03, z + dz]);

  // terraced houses (merged by colour): rows along x, front at zF facing sgn (-1 = faces -z)
  const bricks = [0xb0634a, 0xa45a44, 0xc4805e, 0x9c6a52, 0xd9cdb6, 0xe9e3d6, 0xb87a5a];
  const doors = [0x2e4c7a, 0xc23b2f, 0x2f6b4f, 0x1d1d1d, 0xe2b13c, 0x6a3d7a];
  const rH = rng(42);
  function terrace(x0, x1, zF, sgn, floors = 2) {
    for (let x = x0; x < x1; x += 5) {
      const h = floors * 3.2 + 1.2, col = bricks[(rH() * bricks.length) | 0];
      const zc = zF - sgn * 5;
      binAdd(col, [4.96, h, 10], [x + 2.5, 0, zc]);
      binAdd(0xe8e2d4, [5, 0.5, 0.3], [x + 2.5, h, zF - sgn * 0.1]);                       // parapet
      binAdd(0x8a5a44, [0.9, 1.6, 2.2], [x, h, zc]);                                        // chimney stack
      for (let k = 0; k < 3; k++) binAdd(0xd07a45, [0.22, 0.5, 0.22], [x, h + 1.6, zc - 0.6 + k * 0.6]);
      binAdd(doors[(rH() * doors.length) | 0], [1.0, 2.2, 0.16], [x + 1.2, 0, zF + sgn * 0.02]);
      binAdd(0xf4f0e6, [1.5, 0.25, 0.4], [x + 1.2, 2.2, zF + sgn * 0.1]);
      for (let f = 0; f < floors; f++) for (const wx of (f === 0 ? [3.4] : [1.3, 3.6])) {
        binAdd(0xf4f0e6, [1.3, 1.7, 0.14], [x + wx, 1.0 + f * 3.2, zF + sgn * 0.03]);
        binAdd(0x34404c, [1.0, 1.4, 0.16], [x + wx, 1.15 + f * 3.2, zF + sgn * 0.05]);
      }
    }
  }
  terrace(-200, 200, 28, -1, 2);      // faces the road
  terrace(-200, 200, 64, 1, 3);
  terrace(-200, 200, 76, -1, 2);
  terrace(-200, 200, 112, 1, 2);
  terrace(-200, -66, -14, 1, 2);      // west of the plot, behind the paving
  terrace(76, 200, -14, 1, 2);
  for (const [c, mb] of bins) mb.mesh(scene, kit.mat(c));
  bins.clear();
  kit.city(scene, [-420, 125, 420, 420], { seed: 5, minH: 6, maxH: 26, cell: 22, fill: 0.75 });
  kit.city(scene, [-420, -420, 420, -70], { seed: 8, minH: 6, maxH: 40, cell: 24, fill: 0.7 });
  // street trees + lamp posts along the plot-side pavement and the house-side pavement
  const rT = rng(7);
  for (let x = -190; x < 190; x += 11) { if (Math.abs(x + 5) > 70) kit.tree(scene, [x + rT() * 2, 0, 14.6], 1.2 + rT() * 0.4); else kit.tree(scene, [x + rT() * 2, 0, 13.6], 1.4); }
  for (let x = -186; x < 190; x += 14) { kit.box(scene, [0.18, 5.2, 0.18], 0x3a3d40, [x, 0, 26.0]); kit.box(scene, [0.9, 0.2, 0.4], 0x3a3d40, [x, 5.2, 25.7]); }
  for (let x = -60; x < 70; x += 9) kit.tree(scene, [x, 0, -18 + rT() * 2], 1.0 + rT() * 0.5);
  // parked cars along both kerbs
  const rC = rng(12);
  for (let x = -180; x < 180; x += 6.5) { if (rC() < 0.25) continue; kit.car(scene, [x, 0, 25 - 0.3 * rC()], P.cars[(rC() * 7) | 0], 0); }
  for (let x = -180; x < 180; x += 7) { if (rC() < 0.45) continue; kit.car(scene, [x, 0, 17.2], P.cars[(rC() * 7) | 0], Math.PI); }

  // moving traffic: buses and cars
  const movers = [];
  const bus = (z, dirn, x0) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [10.5, 4.3, 2.5], 0, [0, 0.35, 0], { material: redM });
    for (const y of [1.6, 3.4]) kit.box(g, [10.0, 0.9, 2.56], 0x2c3640, [0.1, y, 0]);
    kit.box(g, [10.6, 0.12, 2.6], 0xf4f0e6, [0, 2.75, 0]);
    for (const dx of [-3.4, 3.4]) for (const dz of [-1.15, 1.15]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w); }
    movers.push({ g, z, v: dirn * 9, x0 }); return g;
  };
  bus(19, 1, -40); bus(23, -1, 60); bus(19, 1, 150);
  for (let n = 0; n < 10; n++) { const g = kit.car(scene, [0, 0, 0], P.cars[n % 7], 0); movers.push({ g, z: n % 2 ? 23.2 : 18.8, v: (n % 2 ? -1 : 1) * (11 + (n % 3) * 2), x0: n * 41 }); }
  // train
  const train = new THREE.Group(); scene.add(train);
  for (let k = 0; k < 6; k++) { kit.box(train, [19, 3.6, 3], k ? 0xe8e4da : 0xf2c14e, [k * 20, 0.4, 0]); kit.box(train, [18, 0.9, 3.06], 0x2f3a44, [k * 20, 2.2, 0]); }
  // narrowboats
  const boats = [];
  for (let n = 0; n < 4; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [18, 1.2, 2.1], [0x2f5d3a, 0x7a2a2a, 0x23466e, 0x2f5d3a][n], [0, -0.3, 0]); kit.box(g, [12, 1.4, 1.8], 0xe9dcc0, [-1.5, 0.9, 0]); boats.push({ g, x0: n * 110, v: n % 2 ? -1.6 : 1.4, z: n % 2 ? -34 : -38 }); }
  // pedestrians on pavements + plot
  const walkers = [];
  const rP = rng(3);
  for (let n = 0; n < 60; n++) { const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, x0: -150 + rP() * 300, z: [14.8, 15.6, 26.5, 26.6, -28.8, -29.8][n % 6] + rP() * 0.3, v: (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.6) }); }
  const plotCrowd = kit.crowd(scene, 40, [-20, 9, 30, 13], 0, 21);
  on(t => {
    movers.forEach(m => { const x = -260 + ((((m.x0 + 260) + m.v * t) % 520) + 520) % 520; m.g.position.set(x, 0, m.z); m.g.rotation.y = m.v > 0 ? 0 : Math.PI; });
    train.position.set(-400 + ((t * 22) % 800), 0.2, -53);
    boats.forEach(b => { b.g.position.set(-200 + ((((b.x0 + b.v * t) % 400) + 400) % 400), 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    walkers.forEach((w, n) => { w.p.position.set(-150 + ((((w.x0 + 150) + w.v * t) % 300) + 300) % 300, Math.abs(Math.sin(t * 8 + n)) * 0.06, w.z); });
    plotCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -20 + (((x0 + 20) + t * (0.9 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 50 + 50) % 50; });
  });

  // ---------------- naive fat tower (S0-S4) ----------------
  const NW = 34, CUT = 16, CORE = 10;
  const naive = new THREE.Group(); scene.add(naive);
  const naiveLo = new THREE.Group(), naiveHi = new THREE.Group(); naive.add(naiveLo, naiveHi);
  const nGlass = kit.mat(0x7a92a6, { unique: true, transparent: true, roughness: 0.3 });
  const nCon = kit.mat(0xd2cdc4, { unique: true, transparent: true });
  const nFloors = [];
  for (let L = 0; L < NF; L++) {
    const g = new THREE.Group(); g.position.y = L * FL; (L < CUT ? naiveLo : naiveHi).add(g);
    kit.box(g, [NW - 0.8, FL - 0.5, NW - 0.8], 0, [0, 0, 0], { material: nGlass });
    kit.box(g, [NW, 0.5, NW], 0, [0, FL - 0.5, 0], { material: nCon });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(g, [0.9, FL - 0.5, 0.9], 0, [sx * (NW / 2 - 0.45), 0, sz * (NW / 2 - 0.45)], { material: nCon });
    for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) { kit.box(g, [0.25, FL - 0.5, 0.3], 0, [k * 4.6, 0, s * (NW / 2 - 0.3)], { material: nCon }); kit.box(g, [0.3, FL - 0.5, 0.25], 0, [s * (NW / 2 - 0.3), 0, k * 4.6], { material: nCon }); }
    nFloors.push(g);
  }
  const coreM = kit.mat(0xe8573a, { unique: true, emissive: 0xe8573a, emissiveIntensity: 0.15 });
  const coreLo = kit.box(naiveLo, [CORE, CUT * FL, CORE], 0, [0, 0, 0], { material: coreM });
  const coreHi = kit.box(naiveHi, [CORE, (NF - CUT) * FL, CORE], 0, [0, CUT * FL, 0], { material: coreM });
  coreLo.visible = coreHi.visible = false;
  // rooftop machinery + fans
  const plantG = new THREE.Group(); plantG.position.y = SLAB_H; naiveHi.add(plantG);
  kit.box(plantG, [12, 3.5, 12], 0x9aa0a6, [0, 0, 0]);
  const fans = [];
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { const f = new THREE.Group(); f.position.set(x, 3.6, z); plantG.add(f); kit.box(f, [2.2, 0.2, 0.4], 0x50565c, [0, 0, 0]); kit.box(f, [0.4, 0.2, 2.2], 0x50565c, [0, 0, 0]); fans.push(f); }
  // lift cars on the core face (+x and +z)
  const liftM = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.6 });
  const lifts = [[CORE / 2 + 0.35, 2, Math.PI / 2], [CORE / 2 + 0.35, -2, Math.PI / 2], [2, CORE / 2 + 0.35, 0], [-2, CORE / 2 + 0.35, 0]].map(([x, z, r], n) => {
    const m = kit.box(naive, [2.2, 2.6, 0.6], 0, [x, 0, z], { material: liftM }); m.rotation.y = r; m.userData.ph = n * 1.7; m.visible = false; return m; });
  // cutaway floor plan at the cut (S2-S3)
  const plan = new THREE.Group(); plan.position.y = CUT * FL; naiveLo.add(plan); plan.visible = false;
  const ringM = kit.mat(0x3a3e44, { unique: true, emissive: 0x000000 });
  const R0 = CORE / 2, R1 = R0 + 2.6;
  kit.box(plan, [NW - 0.8, 0.12, NW - 0.8], 0xe6d6b8, [0, 0, 0]);
  for (const s of [-1, 1]) { kit.box(plan, [2 * R1, 0.1, R1 - R0], 0, [0, 0.12, s * (R0 + R1) / 2], { material: ringM }); kit.box(plan, [R1 - R0, 0.1, 2 * R0], 0, [s * (R0 + R1) / 2, 0.12, 0], { material: ringM }); }
  const wallsPlan = MB();
  for (const s of [-1, 1]) { wallsPlan.add([2 * R1 + 0.2, 1.4, 0.2], [0, 0.1, s * R1]); wallsPlan.add([0.2, 1.4, 2 * R1], [s * R1, 0.1, 0]); }
  for (const a of [[R1, NW / 2 - 0.4, 'x', -8], [R1, NW / 2 - 0.4, 'x', 8], [R1, NW / 2 - 0.4, 'z', -8], [R1, NW / 2 - 0.4, 'z', 8]])
    for (const s of [-1, 1]) { const len = a[1] - a[0], c = (a[0] + a[1]) / 2 * s; if (a[2] === 'x') wallsPlan.add([len, 1.4, 0.2], [c, 0.1, a[3]]); else wallsPlan.add([0.2, 1.4, len], [a[3], 0.1, c]); }
  wallsPlan.mesh(plan, kit.mat(0xf3efe7));
  // furniture: beds, sofas
  const rF = rng(4);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, r = 11 + rF() * 3; kit.box(plan, [2.0, 0.5, 1.4], [0x7da0c8, 0xd9a35a, 0x8bbf7a][k % 3], [Math.cos(a) * r, 0.1, Math.sin(a) * r]); }
  const BED = V3(R1 + 1.3, 0.1, 2.0);
  kit.box(plan, [2.0, 0.55, 2.2], 0xffffff, [BED.x, 0.1, BED.z]);
  kit.box(plan, [0.5, 0.25, 1.6], 0xe5ecf3, [BED.x - 0.65, 0.65, BED.z]);
  kit.box(plan, [1.3, 0.12, 2.25], 0x6f8fd0, [BED.x + 0.3, 0.62, BED.z]);
  const sleeper = new THREE.Group(); sleeper.position.set(BED.x - 0.75, 0.72, BED.z); plan.add(sleeper); kit.person(sleeper, [0, 0, 0], 0.95);
  const corPeople = []; for (let n = 0; n < 8; n++) corPeople.push(kit.person(plan, [0, 0.12, 0], 1.0));
  // noise rings
  const rings = []; for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 28), kit.mat(0xffd24a, { unique: true, transparent: true, emissive: 0xffb000, emissiveIntensity: 0.8 })); m.rotation.y = Math.PI / 2; naiveLo.add(m); m.visible = false; rings.push(m); }

  // ---------------- the real thing: slab ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const slab = new THREE.Group(); tower.add(slab);
  kit.box(slab, [2 * SX - 1, SLAB_H, 2 * SZ - 1], 0, [0, 0, 0], { material: glassM });
  const sc = MB(), mull = MB();
  for (let L = 0; L < NF; L++) for (const s of [-1, 1]) sc.add([2 * SX + 0.4, 0.5, 0.6], [0, L * FL + FL - 0.5, s * (SZ + 0.05)]);
  for (const s of [-1, 1]) sc.add([0.9, SLAB_H + 0.8, 2 * SZ + 0.8], [s * SX, 0, 0]);
  for (let x = -22.5; x <= 22.5; x += 4.5) sc.add([0.4, SLAB_H, 0.9], [x, 0, SZ + 0.15]);
  for (const L of BR) sc.add([2 * SX + 0.3, 1.8, 0.5], [0, L * FL + 0.3, -SZ - 0.1]);     // corridor floors read on the back face
  for (let x = -24; x <= 24; x += 6) sc.add([0.4, SLAB_H, 0.6], [x, 0, -SZ - 0.05]);
  sc.add([2 * SX + 1.2, 1.0, 2 * SZ + 1.2], [0, SLAB_H, 0]);
  sc.add([2 * SX - 4, 2.5, 2 * SZ - 2], [0, SLAB_H + 1, 0]);
  sc.mesh(slab, conM);
  for (let L = 0; L < NF; L++) for (let b = 0; b < 10; b++) {
    const x = -22.5 + 4.5 * b + 2.25;
    mull.add([0.12, FL - 0.5, 0.2], [x, L * FL, SZ - 0.3]);
    mull.add([4.2, 0.12, 0.2], [x, L * FL + 1.0, SZ - 0.3]);
    if (!BR.includes(L)) mull.add([0.12, FL - 0.5, 0.2], [x - 1.5, L * FL, -SZ + 0.3]);
  }
  mull.mesh(slab, kit.mat(0x2b3139), false);
  // ground floor: pilotis + entrance canopy
  kit.box(slab, [2 * SX - 1, 0.3, 4], 0x9aa0a6, [0, 3.0, SZ + 2]);

  // ---------------- service tower ----------------
  const svc = new THREE.Group(); tower.add(svc);
  const st = MB();
  st.add([TW, SHAFT_H, 0.5], [TX, 0, -TZ + 0.25]);
  for (const s of [-1, 1]) st.add([0.5, SHAFT_H, 2 * TZ], [TX + s * (TW / 2 - 0.25), 0, 0]);
  st.mesh(svc, conM);
  const slits = MB();
  for (let y = 1; y < SHAFT_H - 2; y += FL) { slits.add([0.35, 2.0, 0.1], [TX - TW / 2 - 0.02, y, 0]); slits.add([0.1, 2.0, 0.35], [TX - TW / 2 - 0.02, y, 0]); slits.add([0.35, 2.0, 0.1], [TX - 1.5, y, -TZ - 0.02]); }
  slits.mesh(svc, kit.mat(0x2b3139), false);
  const frontWall = new THREE.Group(); svc.add(frontWall);
  kit.box(frontWall, [TW, SHAFT_H, 0.5], 0, [TX, 0, TZ - 0.25], { material: conM });
  for (let y = 1; y < SHAFT_H - 2; y += FL) kit.box(frontWall, [0.35, 2.0, 0.1], 0x2b3139, [TX + 1.5, y, TZ + 0.02]);
  // shaft interior: rails + back panel (seen in the cutaway gag)
  kit.box(svc, [TW - 1, SHAFT_H, 0.2], 0x9b968e, [TX, 0, -TZ + 0.6]);
  for (const s of [-1, 1]) kit.box(svc, [0.2, SHAFT_H, 0.2], 0x50565c, [TX + s * 1.4, 0, -TZ + 0.9]);
  // shaft roof cap (under the boiler house)
  kit.box(svc, [TW, 0.6, 2 * TZ], 0, [TX, SHAFT_H - 0.6, 0], { material: conDk });

  svc.children.forEach(o => (o.position.x -= TX)); svc.position.x = TX;
  // bridges (pop in during S5)
  const bridges = BR.map(L => {
    const g = new THREE.Group(); g.position.set(BX0, L * FL, 0); tower.add(g);
    const len = BX1 - BX0;
    kit.box(g, [len, 0.45, 3.4], 0, [len / 2, 0, 0], { material: conM });
    kit.box(g, [len, 2.2, 3.0], 0, [len / 2, 0.45, 0], { material: kit.mat(0x8fb1c8, { roughness: 0.2, metalness: 0.2 }) });
    kit.box(g, [len, 0.45, 3.4], 0, [len / 2, 2.65, 0], { material: conM });
    for (const s of [-1, 1]) kit.box(g, [len, 0.12, 0.12], 0x2b3139, [len / 2, 1.4, s * 1.52]);
    g.userData.L = L; return g;
  });

  // boiler house (S10-S11): rides up, then cantilevers out over +z
  const boiler = new THREE.Group(); scene.add(boiler);
  const BD = 14, BOUT = 5.5;
  kit.box(boiler, [TW, 1.0, BD], 0, [0, 0, 0], { material: conM });
  kit.box(boiler, [TW - 0.2, BH_H - 2.4, BD - 0.2], 0, [0, 1.0, 0], { material: kit.mat(0x9cc0d6, { roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.55 }) });
  kit.box(boiler, [TW, 1.4, BD], 0, [0, BH_H - 1.4, 0], { material: conM });
  for (let k = -3; k <= 3; k++) kit.box(boiler, [TW + 0.05, BH_H - 2.4, 0.18], 0x2b3139, [0, 1.0, k * 2]);
  for (const z of [-4, 0.5]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 4.2, 14), kit.mat(0xd9583f)); c.position.set(0, 3.2, z); c.castShadow = true; boiler.add(c); }
  kit.box(boiler, [3.4, 3.0, 2.6], 0x50565c, [0, 1.0, 4.5]);
  const flue = kit.box(boiler, [1.0, 3.5, 1.0], 0x50565c, [1.5, BH_H, -4.5]);
  boiler.position.set(TX, 0, 0); boiler.visible = false;

  // balconies (S14 pop), per floor, timber-clad fronts
  const balcTimber = kit.mat(0xa8713f), balcs = [];
  for (let L = 1; L < NF; L++) {
    const g = new THREE.Group(); g.position.set(0, L * FL, SZ + 0.3); tower.add(g);
    const c = MB(), tb = MB();
    for (let b = 0; b < 10; b++) { if ((b + L) % 2) continue; const x = -22.5 + 4.5 * b + 2.25; c.add([4.0, 0.25, 1.5], [x, 0, 0.75]); tb.add([4.0, 1.05, 0.14], [x, 0.25, 1.45]); }
    c.mesh(g, conM); tb.mesh(g, balcTimber);
    g.visible = false; balcs.push(g);
  }
  const balcPeople = [];
  const rB = rng(17);
  for (let n = 0; n < 16; n++) { const L = 2 + ((rB() * 26) | 0); let b = (rB() * 10) | 0; if ((b + L) % 2) b = (b + 1) % 10; const p = kit.person(tower, [-22.5 + 4.5 * b + 2.25 + (rB() - 0.5) * 2, L * FL + 0.25, SZ + 1.0]); p.userData.L = L; p.visible = false; balcPeople.push(p); }

  // ---------------- section model (S7-S9): a 3-floor slice pulled out of the slab ----------------
  const SEC = V3(44, 0.6, 0), sec = new THREE.Group(); sec.position.copy(SEC); scene.add(sec); sec.visible = false;
  kit.box(sec, [9, 0.6, 15.6], 0x9aa0a6, [0, -0.6, 0]);
  const secFloorA = kit.mat(0xe7c48f), secFloorB = kit.mat(0xb9d7a8), secCor = kit.mat(0x6b7077);
  // slabs: y=0 (L0 floor), 3.1 (L1 floor), 6.2 (L2 floor), 9.3 roof; openings for stairs at x[-3.6,-1.9]
  const SW = 8, X0 = -SW / 2;
  kit.box(sec, [SW, 0.3, 14], 0, [0, -0.3, 0], { material: secFloorB });
  const slabParts = [
    [FL, [[-7, -5.2, null], [-5.2, -2, 'hole'], [-2, -1.25, 'B'], [-1.25, 1.25, 'C'], [1.25, 7, 'A']]],
    [2 * FL, [[-7, 2, 'A'], [2, 5.2, 'hole'], [5.2, 7, 'A']]],
    [3 * FL, [[-7, 7, 'R']]],
  ];
  kit.box(sec, [SW, 0.3, 1.8], 0, [0, FL - 0.3, -6.1], { material: secFloorB });
  for (const [y, parts] of slabParts) for (const [z0, z1, k] of parts) {
    if (k === null) continue;
    const m = k === 'A' ? secFloorA : k === 'B' ? secFloorB : k === 'C' ? secCor : conM;
    if (k === 'hole') { kit.box(sec, [SW - 2.0, 0.3, z1 - z0], 0, [1.0, y - 0.3, (z0 + z1) / 2], { material: y === FL ? secFloorB : secFloorA }); kit.box(sec, [0.4, 0.3, z1 - z0], 0, [X0 + 0.2, y - 0.3, (z0 + z1) / 2], { material: conM }); continue; }
    kit.box(sec, [SW, 0.3, z1 - z0], 0, [0, y - 0.3, (z0 + z1) / 2], { material: m });
  }
  // the hole parts above put floor on x>-3.1 only; stairs occupy x[-3.6,-1.9] -> widen the gap visually with a dark rim
  // back wall (x = -4) with corridor opening at L1
  kit.box(sec, [0.3, FL, 14], 0, [X0 - 0.15, 0, 0], { material: conM });
  kit.box(sec, [0.3, FL, 14], 0, [X0 - 0.15, 2 * FL, 0], { material: conM });
  for (const [z0, z1] of [[-7, -1.25], [1.25, 7]]) kit.box(sec, [0.3, FL, z1 - z0], 0, [X0 - 0.15, FL, (z0 + z1) / 2], { material: conM });
  kit.box(sec, [0.3, 0.6, 2.5], 0, [X0 - 0.15, 2 * FL - 0.6, 0], { material: conM });
  // corridor walls with front doors (door gap x[0,1.1])
  for (const s of [-1, 1]) { kit.box(sec, [X0 * -1 + 0, FL - 0.3, 0.16], 0xf1ece2, [X0 / 2, FL, s * 1.25]); kit.box(sec, [SW / 2 - 1.1, FL - 0.3, 0.16], 0xf1ece2, [(1.1 + SW / 2) / 2, FL, s * 1.25]); kit.box(sec, [1.1, 0.7, 0.16], 0xf1ece2, [0.55, 2 * FL - 1.0, s * 1.25]); }
  // facades: glass both sides with concrete sills
  const winMats = [];
  for (const s of [-1, 1]) for (let f = 0; f < 3; f++) {
    kit.box(sec, [SW, 0.9, 0.3], 0, [0, f * FL, s * 7.15], { material: conM });
    const wm = kit.mat(0xbfe2f5, { unique: true, transparent: true, opacity: 0.45, emissive: 0xfff2c0, emissiveIntensity: 0.0, roughness: 0.1 });
    winMats.push(wm);
    kit.box(sec, [SW, FL - 1.2, 0.12], 0, [0, f * FL + 0.9, s * 7.15], { material: wm });
  }
  // stairs: A up from L1 (z 2 -> 5.2), B down from L1 to L0 (z -2 -> -5.2)
  const stairM = kit.mat(0xb78a5a);
  for (let k = 0; k < 10; k++) {
    kit.box(sec, [1.6, (k + 1) * 0.31, 0.32], 0, [-2.75, FL, 2.0 + k * 0.32 + 0.16], { material: stairM });
    kit.box(sec, [1.6, FL - k * 0.31, 0.32], 0, [-2.75, 0, -2.0 - k * 0.32 - 0.16], { material: stairM });
  }
  // furniture
  const furn = [[2, 2 * FL, 4.8, [1.8, 0.8, 0.9], 0x6f8fd0], [1.5, 2 * FL, -4, [2.0, 0.55, 2.2], 0xffffff], [2.2, 0, -4.8, [1.8, 0.8, 0.9], 0xd9a35a], [1.5, 0, 4, [2.0, 0.55, 2.2], 0xffffff],
    [2.5, FL, 4.5, [1.4, 0.75, 1.0], 0x9b7fd1], [2.5, FL, -4.5, [1.4, 0.75, 1.0], 0x6cc3a0], [-1, 2 * FL, -1, [1.2, 0.75, 1.2], 0x8a6a4a], [-1, 0, 1, [1.2, 0.75, 1.2], 0x8a6a4a]];
  furn.forEach(([x, y, z, s, c]) => kit.box(sec, s, c, [x, y, z]));
  for (const [x, y, z] of [[3.3, 2 * FL, 6.3], [3.3, 0, -6.3], [3.3, 2 * FL, -6.3], [3.3, 0, 6.3]]) kit.tree(sec, [x, y, z], 0.35);
  // curtains (flutter in the breeze)
  const curtains = [];
  for (const s of [-1, 1]) for (const f of [0, 2]) for (const x of [-2.5, 0.5]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), kit.mat(0xf4e2c8, { unique: false })); c.material.side = THREE.DoubleSide; c.geometry.translate(0, -0.85, 0); c.position.set(x, f * FL + 2.7, s * 6.85); sec.add(c); curtains.push({ c, s }); }
  // residents walking the route
  const resA = kit.person(sec, [0, 0, 0]), resB = kit.person(sec, [0, 0, 0]);
  const routeA = [[X0 - 0.2, FL, 0.3], [0.55, FL, 0], [0.55, FL, 1.8], [-2.75, FL, 1.8], [-2.75, 2 * FL, 5.4], [1.6, 2 * FL, 6.0]];
  const routeB = [[X0 - 0.2, FL, -0.3], [0.55, FL, -0.3], [0.55, FL, -1.8], [-2.75, FL, -1.8], [-2.75, 0, -5.4], [1.6, 0, -6.0]];
  const walkRoute = (p, route, k) => {
    const segs = []; let tot = 0; for (let i = 1; i < route.length; i++) { const l = V3(...route[i]).distanceTo(V3(...route[i - 1])); segs.push(l); tot += l; }
    let d = k * tot, i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
    const a = V3(...route[i]), b = V3(...route[i + 1]), u = clamp(d / segs[i]);
    p.position.copy(a.lerp(b, u)); p.position.y += Math.abs(Math.sin(k * 60)) * 0.05;
  };
  // sun beams + breeze arrows
  const beamM = kit.mat(0xffe7a0, { unique: true, transparent: true, opacity: 0.0, emissive: 0xffd070, emissiveIntensity: 0.8 });
  const beams = [];
  for (const s of [-1, 1]) for (const f of [0, 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(6, 1.6, 5), beamM); b.position.set(0, f * FL + 1.4, s * 5.0); b.rotation.x = s * 0.5; sec.add(b); beams.push(b); }
  beamM.depthWrite = false;
  const breeze = [];
  for (let n = 0; n < 8; n++) { const a = arrow(kit, sec, 0xffffff, 0.32); a.rotation.y = Math.PI / 2; a.userData.n = n; a.visible = false; breeze.push(a); }

  // ---------------- lift cab (S12 gag) ----------------
  const cab = new THREE.Group(); scene.add(cab); cab.visible = false;
  const CAB_Z = 0.6;
  kit.box(cab, [3.4, 0.2, 3.0], 0x7d848b, [0, 0, 0]);
  kit.box(cab, [3.4, 0.2, 3.0], 0x7d848b, [0, 2.8, 0]);
  kit.box(cab, [3.4, 2.6, 0.12], 0xd8dde2, [0, 0.2, -1.45]);
  for (const s of [-1, 1]) kit.box(cab, [0.12, 2.6, 3.0], 0xc9ced3, [s * 1.65, 0.2, 0]);
  kit.box(cab, [1.0, 2.0, 0.08], 0x3a3e44, [0.9, 0.5, -1.38]);
  const btns = []; const btnOff = kit.mat(0xe9edf1);
  for (let f = 0; f < 33; f++) { const col = f % 3, row = Math.floor(f / 3); const m = kit.box(cab, [0.2, 0.14, 0.06], 0, [0.6 + col * 0.3, 0.68 + row * 0.165, -1.32], { material: kit.mat(0xe9edf1, { unique: true, emissive: 0x000000 }) }); m.userData.f = f; btns.push(m); }
  const cabLight = kit.box(cab, [1.4, 0.06, 1.0], 0xfffbe8, [0, 2.74, 0], { emissive: 0xfff2c0, emissiveIntensity: 0.6 });

  // ---------------- bush-hammer close-up (S13) ----------------
  const hammer = new THREE.Group(); scene.add(hammer); hammer.visible = false;
  const HW = V3(6, 0, SZ + 3.2);                                           // wall panel at the slab foot
  const speck = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, 256, 256); const r = rng(99);
    for (let i = 0; i < 1600; i++) { const v = r(); g.fillStyle = v < 0.3 ? '#8d8679' : v < 0.55 ? '#d9d2c4' : v < 0.7 ? '#a07f63' : v < 0.85 ? '#6f6a63' : '#ece6da'; g.beginPath(); g.arc(r() * 256, r() * 256, 1.5 + r() * 4, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  kit.box(hammer, [9, 3.6, 0.5], 0, [HW.x, 0, HW.z], { material: kit.mat(0xd3cec6) });
  const roughM = new THREE.MeshStandardMaterial({ map: speck, roughness: 1 });
  const roughGeo = new THREE.PlaneGeometry(1, 3.4); roughGeo.translate(0.5, 1.7, 0);
  const rough = new THREE.Mesh(roughGeo, roughM); rough.position.set(HW.x - 4.5, 0.1, HW.z + 0.26); hammer.add(rough);
  const worker = new THREE.Group(); hammer.add(worker);
  kit.person(worker, [0, 0, 0], 1.0);
  kit.box(worker, [0.5, 0.35, 0.5], 0xf2b632, [0, 1.62, 0]);                       // hard hat
  kit.box(worker, [0.5, 0.6, 0.45], 0xff8a2b, [0, 0.75, 0]);                        // hi-vis
  const arm = new THREE.Group(); arm.position.set(0, 1.25, -0.2); worker.add(arm);
  kit.box(arm, [0.12, 0.12, 0.75], 0x161616, [0, 0, -0.35], { center: true });
  kit.box(arm, [0.3, 0.3, 0.3], 0x50565c, [0, 0, -0.8], { center: true });
  const chips = []; for (let n = 0; n < 36; n++) { const m = kit.box(hammer, [0.09, 0.09, 0.09], [0xb9b2a6, 0x8d8679, 0xd9d2c4][n % 3], [0, 0, 0], { center: true }); chips.push(m); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const flapRest = () => gus.children.filter(o => o.isGroup).forEach(w => (w.rotation.x = 0.15 * (w.userData.side || 1)));
  const GUS_L = 26, GUS_END = V3((BX0 + BX1) / 2 + 0.4, GUS_L * FL + 3.1, 1.0);
  let gusEndRot = 0;

  // ---------------- overlays ----------------
  const L = {
    storeys: kit.label(scene, '31 STOREYS', [0, 0, 0], 1), waste: kit.label(scene, 'WASTED SPACE', [0, 0, 0], 1),
    svc: kit.label(scene, 'SERVICE TOWER', [0, 0, 0], 1), every3: kit.label(scene, 'BRIDGE EVERY 3RD FLOOR', [0, 0, 0], 1),
    up: kit.label(scene, 'UP', [0, 0, 0], 1, { color: '#ffd24a' }), down: kit.label(scene, 'DOWN', [0, 0, 0], 1, { color: '#ffd24a' }),
    both: kit.label(scene, 'WINDOWS BOTH SIDES', [0, 0, 0], 1), breeze: kit.label(scene, 'CROSS BREEZE', [0, 0, 0], 1),
    boiler: kit.label(scene, 'BOILER + WATER TANKS', [0, 0, 0], 1), crown: kit.label(scene, 'THE CROWN', [0, 0, 0], 1),
    bush: kit.label(scene, 'BUSH-HAMMERED', [0, 0, 0], 1), timber: kit.label(scene, 'TIMBER BALCONIES', [0, 0, 0], 1),
    listed: kit.label(scene, 'LISTED 1998', [0, 0, 0], 1), flats: kit.label(scene, '217 FLATS', [0, 0, 0], 1),
    title: kit.label(scene, 'TRELLICK TOWER', [0, 0, 0], 1), sub: kit.label(scene, 'London · 1972', [0, 0, 0], 1),
  };
  const Q = [kit.label(scene, '?', [0, 0, 0], 1, { color: '#ffd24a' }), kit.label(scene, '?', [0, 0, 0], 1, { color: '#ffd24a' })];
  const B = { clank: kit.bubble(scene, 'CLANK!', [0, 0, 0], 1), ugh: kit.bubble(scene, 'Ugh!', [0, 0, 0], 1), srs: kit.bubble(scene, 'Seriously?', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1) };
  Object.values(L).concat(Q, Object.values(B)).forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const SWAP = T0(4) + D(4) * 0.72;
  const liftY = (n, t) => { const span = (t >= T0(2) && t < T0(4) ? CUT - 1 : NF - 1) * FL; const ph = (t * 0.22 + lifts[n].userData.ph * 0.13) % 2; return (ph < 1 ? ph : 2 - ph) * span; };
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));

    // naive tower: stacking (S0), x-ray (S1), cutaway (S2-S3), morph (S4)
    const naiveOn = t < SWAP;
    naive.visible = naiveOn;
    nFloors.forEach((g, L2) => { const ta = 0.2 + L2 * 0.085; const k = prog(t, ta, 0.25, ease.out); g.visible = t >= ta; g.position.y = L2 * FL + (1 - k) * 5 + (L2 >= CUT ? 0 : 0); });
    const xr = t >= T0(1) && t < SWAP ? prog(t, T0(1) + 0.3, 0.6) : 0;
    nGlass.opacity = 1 - 0.8 * xr; nCon.opacity = 1 - 0.55 * xr; nGlass.depthWrite = nCon.depthWrite = xr < 0.3;
    coreLo.visible = coreHi.visible = xr > 0.05 && t < T0(4);
    lifts.forEach((m, n) => { m.visible = xr > 0.05 && t < T0(4); m.position.y = liftY(n, t); });
    fans.forEach((f, n) => (f.rotation.y = t * (6 + n)));
    const lift = t >= T0(2) && t < T0(4) + 0.6 ? prog(t, T0(2) + 0.2, 1.0, ease.inOut) * (1 - prog(t, T0(4), 0.6)) : 0;
    naiveHi.position.y = lift * 24; naiveHi.position.x = lift * -6;
    plan.visible = t >= T0(2) && t < T0(4) + 0.3;
    ringM.emissive.setHex(0x8a1a10); ringM.emissiveIntensity = inS(t, 2) ? 0.5 * (0.5 + 0.5 * Math.sin((t - T0(2)) * 6)) : 0;
    corPeople.forEach((p, n) => { const s = ((n / 8) + (t - T0(2)) * 0.03 * (n % 2 ? 1 : -1)) % 1, a = (s + 1) % 1 * Math.PI * 2, r = (R0 + R1) / 2; const sq = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); p.position.set(Math.cos(a) * r / sq, 0.12, Math.sin(a) * r / sq); });
    // S3: noise rings from the lift by the bed, sleeper sits up
    rings.forEach((m, n) => { const on3 = inS(t, 3); m.visible = on3; if (!on3) return; const u = ((t - T0(3)) * 1.1 + n / 4) % 1; m.position.set(CORE / 2 + 0.8, CUT * FL + 1.4, 2); m.scale.setScalar(0.4 + u * 3.2); m.material.opacity = 1 - u; });
    sleeper.rotation.z = inS(t, 3) ? lerp(-Math.PI / 2, -0.15, prog(t, T0(3) + 1.3, 0.5, ease.back)) : -Math.PI / 2;
    sleeper.position.y = 0.72 + (inS(t, 3) ? Math.max(0, Math.sin((t - T0(3)) * 30)) * 0.04 : 0);
    if (inS(t, 3)) { lifts[0].position.y = CUT * FL + 0.1; lifts[0].position.y += Math.sin(t * 40) * 0.05; }
    // S4 morph: shell squeezes to the slab footprint while the core slides out and becomes the service tower
    if (t >= T0(4) && t < SWAP) {
      const k = prog(t, T0(4) + 0.3, D(4) * 0.5, ease.inOut);
      naive.scale.set(lerp(1, (2 * SX) / NW, k), 1, lerp(1, (2 * SZ) / NW, k));
      nGlass.opacity = lerp(0.3, 1, k); nCon.opacity = lerp(0.45, 1, k); nGlass.depthWrite = nCon.depthWrite = k > 0.6;
    } else naive.scale.set(1, 1, 1);
    // the moving core -> service tower (svc is the target; show it sliding during S4)
    const svcK = t < T0(4) ? 0 : prog(t, T0(4) + 0.3, D(4) * 0.5, ease.inOut);
    tower.visible = t >= T0(4);
    slab.visible = t >= SWAP;
    svc.position.x = lerp(0, TX, svcK); svc.scale.set(lerp(CORE / TW, 1, svcK), lerp(SLAB_H / SHAFT_H, 1, svcK), lerp(CORE / (2 * TZ), 1, svcK));
    svc.visible = t >= T0(4);
    // S5 bridges pop bottom -> top
    bridges.forEach((g, n) => { const ta = T0(5) + 0.3 + n * 0.22; g.visible = t >= ta; g.scale.set(Math.max(0.001, prog(t, ta, 0.35, ease.back)), 1, 1); });
    // S10-S11 boiler rides up, then cantilevers out
    boiler.visible = t >= T0(10);
    const up = prog(t, T0(10) + 0.3, D(10) * 0.8, ease.inOut), out = prog(t, T0(11) + 0.4, D(11) * 0.55, ease.inOut);
    boiler.position.set(TX, lerp(2, SHAFT_H, up), lerp(0, BOUT, out));
    // S7-S9 section model
    sec.visible = t >= T0(7) && t < T0(10);
    if (sec.visible) {
      const kA = prog(t, T0(7) + 0.2, D(7) * 0.95, ease.linear), kB = prog(t, T0(7) + 0.7, D(7) * 0.9, ease.linear);
      walkRoute(resA, routeA, kA); walkRoute(resB, routeB, kB);
      const glow = t >= T0(8) ? 0.5 + 0.5 * prog(t, T0(8) + 0.4, 0.6) * (0.75 + 0.25 * Math.sin(t * 5)) : 0;
      winMats.forEach(m => (m.emissiveIntensity = glow * 0.9));
      beamM.opacity = t >= T0(9) ? 0.35 * prog(t, T0(9), 0.5) : 0;
      breeze.forEach((a, n) => { a.visible = t >= T0(9); const u = ((t - T0(9)) * 0.55 + n / 8) % 1; a.position.set(-2.2 + (n % 4) * 1.4, (n < 4 ? 2 * FL : 0) + 1.3 + Math.sin(t * 3 + n) * 0.2, lerp(-9, 9, u)); a.userData.mat.opacity = Math.sin(u * Math.PI); a.userData.mat.transparent = true; });
      curtains.forEach(({ c, s }, n) => { c.rotation.x = t >= T0(9) ? -0.15 - 0.55 * (0.6 + 0.4 * Math.sin(t * 7 + n)) : 0.0; });
    }
    // S12 lift cab
    const gag = inS(t, 12);
    cab.visible = gag; frontWall.visible = !gag;
    // S13 bush hammer
    hammer.visible = inS(t, 13);
    if (hammer.visible) {
      const k = prog(t, T0(13) + 0.3, D(13) * 0.85, ease.linear), edge = HW.x - 4.5 + 9 * k;
      rough.scale.x = Math.max(0.001, 9 * k); roughM.map.repeat.set(9 * k / 2.5, 1.36); roughM.map.needsUpdate = false;
      worker.position.set(edge + 0.2, 0, HW.z + 1.15); worker.rotation.y = 0;
      arm.rotation.x = -0.2 + Math.sin(t * 26) * 0.35;
      chips.forEach((c, n) => { const u = ((t * 2.2 + n / chips.length) % 1), sd = n * 1.37; c.position.set(edge + Math.sin(sd) * 1.2 * u, 1.2 + Math.cos(sd * 1.7) * 0.6 + 3.2 * u - 6 * u * u, HW.z + 0.35 + 1.6 * u); c.rotation.set(t * 9 + n, t * 7, 0); c.visible = u > 0.02; });
    }
    // S14 balconies pop
    balcs.forEach((g, n) => { const ta = T0(14) + 0.2 + n * 0.075; g.visible = t >= ta; if (g.visible) { const k = prog(t, ta, 0.35, ease.back); g.scale.set(1, Math.max(0.01, k), Math.max(0.01, k)); } });
    balcPeople.forEach(p => { const ta = T0(14) + 0.2 + (p.userData.L - 1) * 0.075 + 0.4; p.visible = t >= ta; });
  });

  // Gus: gag (S12) then final perch (S17)
  const cabBase = V3(TX, 0, CAB_Z);
  const cabY = t => {      // cab climbs during the gag, pausing at bridge floors
    const t0 = T0(12) + D(12) * 0.36, t1 = T0(12) + D(12) * 0.66;
    const stops = [0, 2, 5, 8, 11];
    if (t < t0) return 0.45;
    const u = clamp((t - t0) / (t1 - t0)) * 0.9999, f = u * 4, seg = Math.floor(f), fr = f - seg;
    return 0.45 + lerp(stops[seg], stops[seg + 1], ease.inOut(clamp(fr / 0.6))) * FL;
  };
  on(t => {
    let gp = null, flap = false, rotY = 0, pitch = 0;
    if (inS(t, 12)) {
      const cy = cabY(t); cab.position.set(cabBase.x, cy, cabBase.z);
      const tPeck = T0(12) + D(12) * 0.36, tFly = T0(12) + D(12) * 0.66;
      // pecking: Gus hops up the panel; only bridge-floor buttons light
      const pk2 = clamp((t - T0(12) - 0.2) / (tPeck - T0(12) - 0.2));
      const row = Math.min(10, Math.floor(pk2 * 11));
      btns.forEach(b => { const r = Math.floor(b.userData.f / 3), lit = r < row || (r === row && pk2 > 0); const isStop = BR.includes(b.userData.f); b.material.emissive.setHex(lit ? (isStop ? 0xffb000 : 0x000000) : 0x000000); b.material.color.setHex(lit ? (isStop ? 0xffd24a : 0xd84a3a) : 0xe9edf1); b.material.emissiveIntensity = 0.9; });
      if (t < tFly) {
        const hop = t < tPeck ? 0.68 + row * 0.165 - 1.0 * GS : 0;
        gp = V3(cabBase.x + 0.9, cy + 0.2 + Math.max(0, hop), cabBase.z - 0.5);
        rotY = Math.PI / 2 - 0.3;                      // faces -z (the panel), slightly toward camera
        pitch = t < tPeck ? Math.max(0, Math.sin(t * 22)) * 0.45 : 0;
        flap = t < tPeck && hop > 0.05;
        if (t >= tPeck) { rotY = -Math.PI / 2 + 0.6 + Math.sin(t * 2) * 0.1; gp.x = cabBase.x + 0.2; gp.z = cabBase.z + 0.1; }
      } else {
        const k = prog(t, tFly, T1(12) + 0.12 - tFly, ease.inOut);
        const a = V3(cabBase.x + 0.2, cabY(tFly) + 0.2, cabBase.z + 0.1), c = V3(TX + 2, 60, TZ + 6), b = V3(TX + 1.5, SHAFT_H + BH_H + 0.05, BOUT + 2);
        gp = a.clone().multiplyScalar((1 - k) * (1 - k)).add(c.clone().multiplyScalar(2 * k * (1 - k))).add(b.clone().multiplyScalar(k * k));
        flap = k < 0.98; rotY = -Math.PI / 2 + 0.4;
      }
    }
    if (t >= T0(17) - 0.01) { gp = GUS_END.clone(); flap = false; rotY = gusEndRot + Math.sin(t * 1.8) * 0.1; gp.y += Math.abs(Math.sin(t * 2.4)) * 0.02; }
    gus.visible = !!gp;
    if (gp) { gus.position.copy(gp); gus.rotation.set(0, rotY, 0); gus.rotateZ(-pitch); gus.userData.flap(t, flap); if (!flap) flapRest(); }
  });

  // ---------------- camera ----------------
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1, e = K) => (t, u) => { const k = e(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };

  // final shot: Gus front three-quarter on the bridge roof, camera pushing in from the +z side
  const GUS_NDC = 0.5, GUS_D0 = 6.6, GUS_D1 = 5.2, GA0 = 0.1, GA1 = -0.35;
  const finalCam = (t, u) => {
    const g = GUS_END.clone(); g.y += 0.6 * GS;
    const a = lerp(GA0, GA1, K(u)), d = lerp(GUS_D0, GUS_D1, K(u));
    const back = V3(Math.sin(a), 0, Math.cos(a));
    const pos = g.clone().addScaledVector(back, d); pos.y += 0.25 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(GUS_NDC * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  { const a = (GA0 + GA1) / 2, b = V3(Math.sin(a), 0, Math.cos(a)); const f = b.clone().applyAxisAngle(V3(0, 1, 0), 0.75); gusEndRot = Math.atan2(-f.z, f.x); }

  // post: screen-space labels and bubbles, kept out of the caption band (NDC -0.16..0.16)
  const headW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.2, 0).applyMatrix4(gus.matrixWorld); };
  const headTopW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.5, 0).applyMatrix4(gus.matrixWorld); };
  const DEBUG = false;
  const BAND_LO = -0.2, BAND_HI = 0.2;
  let cam_ = camera;
  const bubbleAt = (b, t, t0, t1, wp, cam, frac = 0.065, xmax = 0.5) => {
    if (t < t0 || t >= t1) { b.visible = false; return; }
    let [x, y, z] = toScreen(wp, cam);
    if (z > 1) { b.visible = false; return; }
    const h = frac * 2;
    if (y > BAND_LO - h && y < BAND_HI) y = (y > -0.1) ? BAND_HI + 0.02 : BAND_LO - h - 0.02;
    y = clamp(y, -0.92, 0.9 - h); x = clamp(x, -0.85, xmax);
    screenPlace(b, cam, x, y, frac, pk(t, t0));
  };
  const top = (o, t, t0, t1, frac = 0.075, oy = 0.76, ox = 0) => { if (t < t0 || t >= t1) { o.visible = false; return; } screenPlace(o, cam_, ox, oy, frac, pk(t, t0)); };
  const worldLbl = (o, t, t0, t1, wp, frac = 0.08) => { if (t < t0 || t >= t1) { o.visible = false; return; } const [x, y, z] = toScreen(wp, cam_); if (z > 1) { o.visible = false; return; } screenPlace(o, cam_, clamp(x, -0.85, 0.85), y, frac, pk(t, t0)); };
  const post = (t, cam) => {
    cam_ = cam;
    top(L.storeys, t, wt(/thirty|31/i, 0, 3.0), T0(1));
    top(L.waste, t, T0(2) + 1.4, T0(3));
    top(L.svc, t, T0(4) + 1.6, T0(5));
    top(L.every3, t, T0(5) + 1.4, T0(6), 0.065);
    worldLbl(Q[0], t, T0(6) + 0.8, T0(7), V3(BX1 + 4, 15.5 * FL, SZ + 1.5)); worldLbl(Q[1], t, T0(6) + 1.3, T0(7), V3(BX1 + 4, 12.5 * FL, SZ + 1.5));
    // keep the two ? marks out of the band
    for (const q of Q) if (q.visible) { const [, y] = toScreen(q.position, cam); if (y > BAND_LO - 0.16 && y < BAND_HI) screenPlace(q, cam, toScreen(q.position, cam)[0], y > 0 ? BAND_HI + 0.02 : BAND_LO - 0.18, 0.08); }
    worldLbl(L.up, t, T0(7) + 1.8, T0(8), SEC.clone().add(V3(-2.75, 2 * FL + 2.2, 3.6)), 0.06);
    worldLbl(L.down, t, T0(7) + 2.3, T0(8), SEC.clone().add(V3(-2.75, -0.2, -3.6)), 0.06);
    for (const o of [L.up, L.down]) if (o.visible) { const [x, y] = toScreen(o.position, cam); if (y > BAND_LO - 0.12 && y < BAND_HI) screenPlace(o, cam, x, o === L.up ? BAND_HI + 0.03 : BAND_LO - 0.15, 0.06, pk(t, o === L.up ? T0(7) + 1.8 : T0(7) + 2.3)); }
    top(L.both, t, T0(8) + 0.9, T0(9), 0.065);
    top(L.breeze, t, T0(9) + 0.6, T0(10));
    top(L.boiler, t, T0(10) + 1.3, T0(11), 0.062);
    top(L.crown, t, T0(11) + 1.6, T0(12));
    top(L.bush, t, T0(13) + 1.0, T0(14));
    top(L.timber, t, T0(14) + 1.2, T0(15), 0.068);
    top(L.listed, t, wt(/nineteen|1998/i, 15, 2.0), T0(16));
    top(L.flats, t, wt(/hundred|217/i, 15, 5.0), T0(16), 0.075, -0.6);
    top(L.title, t, T0(16) + 0.5, T0(17), 0.09, 0.76); top(L.sub, t, T0(16) + 1.0, T0(17), 0.06, -0.55);
    // bubbles
    bubbleAt(B.clank, t, T0(3) + 0.5, T0(4), V3(CORE / 2 + 0.6, CUT * FL + 3.2, 2.0), cam);
    bubbleAt(B.ugh, t, T0(3) + 1.9, T0(4), V3(BED.x - 0.4, CUT * FL + 2.4, BED.z + 0.3), cam);
    const tPeck = T0(12) + D(12) * 0.36;
    if (inS(t, 12) && t >= tPeck + 0.3 && t < T0(12) + D(12) * 0.66) bubbleAt(B.srs, t, tPeck + 0.3, T0(12) + D(12) * 0.66, headTopW().add(V3(0.2, 0.3, 0)), cam); else B.srs.visible = false;
    if (t >= T0(17) + 0.7) {
      const [hx] = toScreen(headW(), cam), [, ty] = toScreen(headTopW(), cam);
      screenPlace(B.next, cam, clamp(hx + 0.08, -0.85, 0.45), Math.min(ty - 0.02, -0.3), 0.065, pk(t, T0(17) + 0.7));
    } else B.next.visible = false;
    if (DEBUG && t >= T0(17)) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; gus.updateMatrixWorld(true); const v = V3(0, 0, 0);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
      const bp = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.x > 1.2); const [, by] = toScreen(bp.getWorldPosition(V3(0, 0, 0)), cam);
      const [, hy] = toScreen(headTopW(), cam);
      console.error(`gus t=${t.toFixed(2)} w=${((x1 - x0) * 50).toFixed(1)}% bodyC=${((1 - by) * 50).toFixed(1)}% top=${((1 - y1) * 50).toFixed(1)}% headTop=${((1 - hy) * 50).toFixed(1)}% bottom=${((1 - y0) * 50).toFixed(1)}% x=${((x0 + 1) * 50).toFixed(0)}-${((x1 + 1) * 50).toFixed(0)}%`); }
  };

  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  // S0 hook: fast run along the far kerb, past parked cars and lamp posts, looking up at the tower stacking
  dir.follow(0, (t, u) => { const x = lerp(-62, 8, u); return { pos: [x, 2.2 + u * 1.2, 27.4], look: [x * 0.4 + 4, lerp(8, 42, ease.inOut(u)), 0] }; });
  // S1 x-ray of the fat tower: orbit, mid height
  dir.follow(T0(1), orbitF(0, 0, 0, 78, 64, 42, 58, 0.9, 0.1, 46));
  // S2 cutaway: high, looking down onto the exposed floor
  dir.follow(T0(2), lin([30, CUT * FL + 26, 34], [16, CUT * FL + 15, 24], [0, CUT * FL - 2, 0], [2, CUT * FL, 2]));
  // S3 close on the bed beside the lifts
  dir.follow(T0(3), lin([BED.x + 6.5, CUT * FL + 4.2, BED.z + 6.5], [BED.x + 4.2, CUT * FL + 2.6, BED.z + 4.4], [BED.x - 1.6, CUT * FL + 0.8, BED.z - 0.2], [BED.x - 1.0, CUT * FL + 1.0, BED.z]));
  // S4 the twist: wide, from the front-left
  dir.follow(T0(4), orbitF(-12, 0, 0, 150, 125, 38, 52, -0.25, 0.25, 40));
  // S5 bridges pop: rising along the gap between the towers
  dir.follow(T0(5), (t, u) => { const k = K(u); return { pos: [BX0 + 10 + 12 * Math.sin(k * 1.2), lerp(4, 92, k), 34 - 8 * k], look: [(BX0 + BX1) / 2, lerp(10, 86, k), 0] }; });
  // S6 at a bridge, floor 14, looking along it toward the slab face
  dir.follow(T0(6), lin([BX0 - 3, 14 * FL + 3.5, 14], [BX0 + 1, 14 * FL + 1.8, 10.5], [BX1 + 6, 14 * FL, 0], [BX1 + 9, 14 * FL + 0.5, 2]));
  // S7-S8 the section slice: from the cut face (+x), drifting
  dir.follow(T0(7), (t, u) => { const k = K(clamp((t - T0(7)) / (T0(9) - T0(7)))); const a = lerp(0.55, -0.35, k), r = lerp(21, 17, k); return { pos: [SEC.x + Math.cos(a) * r, SEC.y + lerp(7.5, 5.0, k), SEC.z + Math.sin(a) * r], look: [SEC.x - 1, SEC.y + 4.2, SEC.z] }; });
  // S9 inside the upper home, low: arrows blowing past the camera
  dir.follow(T0(9), lin([SEC.x + 6.5, SEC.y + 2 * FL + 1.4, SEC.z + 3.5], [SEC.x + 5.0, SEC.y + 2 * FL + 1.2, SEC.z - 2.0], [SEC.x - 2, SEC.y + 2 * FL + 1.2, SEC.z + 1], [SEC.x - 2.5, SEC.y + 2 * FL + 1.3, SEC.z - 2.5]));
  // S10 riding up with the boiler house
  dir.follow(T0(10), (t, u) => { const y = boiler.position.y; return { pos: [TX + 16 + 6 * u, y + 7 - 3 * u, 30 - 6 * u], look: [TX, y + 4, 0] }; });
  // S11 under the crown, looking up as it slides out
  dir.follow(T0(11), lin([TX + 10, SHAFT_H - 26, 26], [TX + 18, SHAFT_H - 16, 20], [TX, SHAFT_H + 4, 4], [TX, SHAFT_H + 4, 5]));
  // S12 the gag: close on the cab (front wall cut away), then up with Gus
  dir.follow(T0(12), (t, u) => {
    const tFly = T0(12) + D(12) * 0.66;
    if (t < tFly) { const cy = cabY(t), k = K(clamp((t - T0(12)) / (tFly - T0(12)))); return { pos: [TX + lerp(3.6, 2.6, k), cy + lerp(1.9, 2.3, k), cabBase.z + lerp(5.6, 4.6, k)], look: [TX + 0.6, cy + 1.2, cabBase.z - 1.0] }; }
    const g = gus.position; return { pos: [g.x + 6, g.y + 1.5, g.z + 9], look: [g.x, g.y + 0.5, g.z] };
  });
  // S13 the bush-hammer close-up
  dir.follow(T0(13), (t, u) => { const k = K(u), x = HW.x - 4.5 + 9 * prog(t, T0(13) + 0.3, D(13) * 0.85, ease.linear); return { pos: [x + lerp(2.4, 1.2, k), 1.9, HW.z + lerp(3.6, 3.0, k)], look: [x - 0.6, 1.4, HW.z] }; });
  // S14 balconies: tilt up the front face
  dir.follow(T0(14), lin([18, 6, 40], [2, 60, 48], [0, 20, 0], [-4, 70, 0]));
  // S15 orbit, high
  dir.follow(T0(15), orbitF(-8, 0, 0, 160, 120, 70, 45, 0.35, 1.25, 52));
  // S16 golden-hour hero
  dir.follow(T0(16), lin([-140, 30, 175], [-95, 58, 140], [-10, 50, 0], [-14, 56, 0]));
  // S17 final: Gus on the bridge roof
  dir.follow(T0(17), finalCam);

  dir.punch([wt(/thirty|31/i, 0, 3.0), T0(2) + 1.4, T0(4) + 1.6, T0(5) + 1.4, T0(7) + 0.5, T0(11) + 1.6, wt(/nineteen|1998/i, 15, 2.0), wt(/hundred|217/i, 15, 5.0), T0(16) + 0.5].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/thirty|31/i, 0, 3.0), T0(2) + 1.4, T0(4) + 1.6, T0(5) + 1.4, T0(6) + 0.8, T0(7) + 1.8, T0(8) + 0.9, T0(9) + 0.6, T0(10) + 1.3, T0(11) + 1.6, T0(13) + 1.0, T0(14) + 1.2,
    wt(/nineteen|1998/i, 15, 2.0), wt(/hundred|217/i, 15, 5.0), T0(16) + 0.5, T0(17) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.5, type: 'thud' }, { t: T0(3) + 1.6, type: 'thud' }, { t: T0(11) + 0.4 + D(11) * 0.55, type: 'thud' }, { t: T0(12) + D(12) * 0.36 + 0.3, type: 'ding' }, { t: T0(5) + 0.3 + 9 * 0.22, type: 'ding' });

  // framing checks
  scene.updateMatrixWorld(true);
  const occ = []; [slab, svc, ...bridges].forEach(g => g.traverse(x => x.isMesh && occ.push(x)));
  const ff = finalCam(T0(17), 0).pos;
  if (!kit.isClear(occ, ff, [GUS_END.x, GUS_END.y + 0.6, GUS_END.z], 0.6)) console.error('trellick-tower: blocked final view');

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
