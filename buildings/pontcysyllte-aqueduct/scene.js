// Pontcysyllte Aqueduct — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { WL, TB, TT, HW, PT, XA, PIERS, TOW, BOATZ, RIM, RIVER, PADS, H, shiftZ, terrain, forest, masonryTexture, taperGeo, pier, IRON, IRON2,
  troughSpan, towpathSpan, narrowboat, horse, sheep, cottage, dynLabel, hud, qaCheck, screenBox } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after = 0, fb = null) => { const w = Wd.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const setRod = (m, A, B) => { const d = B.clone().sub(A); m.position.copy(A); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); m.scale.set(1, Math.max(0.01, d.length()), 1); };
  const STONE = 0xa8927a;

  // word cues
  const t38 = at(/^38/, 0, 3.84), tHeavy = at(/^heavy/i, T0(5), T0(5) + 5.2), t38b = at(/^38/, T0(6), T0(6) + 0.8), tMon = at(/^monster/i, T0(6), T0(6) + 3.2);
  const tBolt = at(/^bolted/i, T0(8), T0(8) + 2.8), tFlan = at(/^flannel/i, T0(9), T0(9) + 1.4), tLead = at(/^lead/i, T0(9), T0(9) + 2.2);
  const tSlim = at(/^slim/i, T0(10), T0(10) + 2.0), tHol = at(/^hollow/i, T0(10), T0(10) + 2.8), t18 = at(/^18/, T0(11), T0(11));
  const tOx = at(/^ox/i, T0(12), T0(12) + 2.7), tWalk = at(/^walk/i, T0(13), T0(13) + 2.7), tWidth = at(/^width/i, T0(14), T0(14) + 4.0);
  const tRail = at(/^railing/i, T0(15), T0(15) + 2.1), tDrop = at(/^drop/i, T0(15), T0(15) + 4.3), tFig = at(/^figurehead/i, T0(16), T0(16) + 1.8);
  const t307 = at(/^307/, T0(17), T0(17) + 1.4), t1805 = at(/^1805/, T0(17), T0(17) + 3.9), tWait = at(/^waits/i, T0(3), T0(3) + 3.1), tDrain = at(/^drains/i, T0(3), T0(3) + 0.5);

  // ======================= DEE VALLEY =======================
  scene.fog.near = 340; scene.fog.far = 1150;
  const inPadT = (x, z) => PADS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  const fieldC = [0x9cc46a, 0x8fbb5e, 0xa6c872, 0x86b35a];
  const ground = terrain(scene, [1400, 1000], [175, 125], H, (c, y, slope, x, z) => {
    if (y < -0.4) c.set(0x8d8a72);
    else if (slope > 1.3) c.set(((x * 3 + z) | 0) % 3 ? 0x7f8a4c : 0x8f8a62);
    else if (inPadT(x, z)) c.set(((x * 5 + z * 3) | 0) % 2 ? 0xc2b08e : 0xb8a684);
    else c.set(fieldC[(Math.floor(x / 34) * 3 + Math.floor(z / 27) * 7 & 1023) % 4]);
  });
  kit.water(scene, [1400, 1000], [0, -0.6, 0]);

  const inPad = (x, z, m = 0) => PADS.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  const villageA = [], villageB = [];
  const rV = rng(17);
  for (let n = 0; n < 30; n++) villageA.push([62 + rV() * 40, 24 + rV() * 62]);
  for (let n = 0; n < 18; n++) villageB.push([-112 + rV() * 40, -150 + rV() * 70]);
  const nearHouse = (x, z) => villageA.concat(villageB).some(([hx, hz]) => Math.abs(x - hx) < 7 && Math.abs(z - hz) < 7);
  const camLane = (x, z) => (z > 92 && z < 140 && x > -70 && x < 110) || (x > -56 && x < -22 && z > -4 && z < 26) || (x > -178 && x < -108 && z > -44 && z < -4) || (x > -168 && x < -92 && z > 10 && z < 22) || (x > 108 && x < 200 && z > 6 && z < 32) || PIERS.some(px => Math.abs(x - px) < 7 && Math.abs(z) < 10);
  const rT = rng(9), trees = [];
  for (let n = 0; n < 12000 && trees.length < 4800; n++) {
    const x = -640 + rT() * 1280, z = -470 + rT() * 940, y = H(x, z), u = x - shiftZ(z);
    if (y < 0.45) continue;
    if (Math.abs(z) < (y > 30 ? 16 : 6)) continue;
    if (u > RIVER.x0 - 4 && u < RIVER.x1 + 4) continue;
    if (Math.abs(x + 45) < 5) continue;
    if (inPad(x, z, 1) || nearHouse(x, z) || camLane(x, z)) continue;
    trees.push({ x, y: y - 0.2, z, s: 1.7 + rT() * 1.7, tall: rT() < 0.3 });
  }
  forest(scene, trees, 5);
  // hedgerows along the rim canal (detail for the hook)
  { const hg = new THREE.BoxGeometry(2.6, 1.6, 1.6); const hm = new THREE.InstancedMesh(hg, kit.mat(0x4f8a3c), 400); const d = new THREE.Object3D(); let n = 0;
    for (const s of [-1, 1]) for (let x = s * 162; Math.abs(x) < 560 && n < 400; x += s * 2.7) { d.position.set(x, RIM + 0.8, -9.5); d.scale.set(1, 0.8 + 0.4 * Math.abs(Math.sin(x * 1.7)), 1); d.updateMatrix(); hm.setMatrixAt(n++, d.matrix); }
    hm.count = n; hm.castShadow = hm.receiveShadow = true; scene.add(hm); }
  villageA.forEach(([x, z], n) => cottage(kit, scene, [x, H(x, z), z], 7 + (n % 3), 5.5, 4 + (n % 2) * 1.5, (n % 4) * Math.PI / 2 + 0.2, n % 3 ? 0xcfc4b0 : 0xe8e0cf));
  villageB.forEach(([x, z], n) => cottage(kit, scene, [x, H(x, z), z], 7, 5.5, 4.5, (n % 3) * 0.6, n % 2 ? 0xd6ccb8 : 0xbfb4a0));
  const rS = rng(23), sheepL = [];
  for (let n = 0; n < 60; n++) { const x = -78 + rS() * 70, z = (rS() < 0.5 ? -1 : 1) * (16 + rS() * 150); if (Math.abs(x + 45) < 5) continue; sheepL.push(sheep(kit, scene, [x, H(x, z), z], rS() * 6)); }
  // valley road + cars
  for (let z = -480; z < 480; z += 20) kit.box(scene, [6, 0.2, 20.5], 0x6d6f72, [-45, H(-45, z + 10) - 0.05, z + 10]);
  const cars = []; for (let n = 0; n < 10; n++) cars.push(kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]));
  on(t => cars.forEach((c, n) => { const dir = n % 2 ? 1 : -1, z = ((n * 97 + t * 13 * dir) % 900 + 900) % 900 - 450; c.position.set(-45 + dir * 1.5, H(-45, z) + 0.1, z); c.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  // river ripples
  const rR = rng(77), rip = [];
  for (let n = 0; n < 150; n++) { const m = kit.box(scene, [0.5, 0.06, 3 + rR() * 5], 0xd8f0fa, [0, 0, 0]); m.castShadow = false; m.userData = { u: RIVER.x0 + 3 + rR() * (RIVER.x1 - RIVER.x0 - 6), z0: rR() * 700, v: 1.8 + rR() * 1.6 }; rip.push(m); }
  on(t => rip.forEach(m => { const U = m.userData, z = -350 + ((U.z0 + U.v * t) % 700); m.position.set(U.u + shiftZ(z), -0.55, z); }));

  // ======================= RIM CANAL (both sides) =======================
  const waterMat = kit.mat(0x4f97bd, { roughness: 0.2, metalness: 0.1, unique: true, emissive: 0x1f5f7f, emissiveIntensity: 0.22 });
  const stoneTex = masonryTexture(3), stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xffffff, roughness: 0.92 });
  const fencePosts = [];
  for (const s of [-1, 1]) {
    const x0 = s * 160, x1 = s * 700, L = Math.abs(x1 - x0), xc = (x0 + x1) / 2;
    kit.box(scene, [L, 0.3, 6.2], 0x5f6252, [xc, 36.6, 0]);
    kit.box(scene, [L, 0.1, 6.0], 0, [xc, WL - 0.1, 0], { material: waterMat }).castShadow = false;
    kit.box(scene, [L, 1.6, 3.6], 0x86b05a, [xc, RIM, -4.8]);
    kit.box(scene, [L, 1.6, 4.6], 0x86b05a, [xc, RIM, 5.3]);
    kit.box(scene, [L, 0.06, 1.8], 0xb9ab8e, [xc, RIM + 1.6, 4.3]);
    for (let x = x0; Math.abs(x) < 520; x += s * 2.2) fencePosts.push(kit.box(scene, [0.14, 1.0, 0.14], 0x6a5038, [x, RIM + 1.6, -6.3]));
    kit.box(scene, [360, 0.06, 0.08], 0x6a5038, [s * 340, RIM + 2.45, -6.3]);
    // abutment: channel walls, floor, water
    for (const sz of [-1, 1]) kit.box(scene, [8, 16.6, 2.6], 0, [s * 156, 22, sz * (HW + 1.3)], { material: stoneMat });
    kit.box(scene, [8, 14.3, 2 * HW], 0, [s * 156, 22, 0], { material: stoneMat });
    kit.box(scene, [8, 0.1, 2 * HW], 0, [s * 156, WL - 0.1, 0], { material: waterMat }).castShadow = false;
    kit.box(scene, [8.6, 0.4, 2.8], 0x8a7a66, [s * 156, 38.6, HW + 1.3]);
  }
  const endWall = kit.box(scene, [1.0, 2.6, 2 * HW + 0.3], 0, [-152.5, 36.2, 0], { material: stoneMat });
  const endWall2 = kit.box(scene, [1.0, 2.6, 2 * HW + 0.3], 0, [152.5, 36.2, 0], { material: stoneMat });
  // 38 m dimension (hook)
  const dimMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6, unique: true });
  const dimV = kit.rod(scene, [-60, H(-60, 0), 0], [-60, WL, 0], 0.45, 0, { material: dimMat });
  const dimH = kit.rod(scene, [-151, WL, 0], [-60, WL, 0], 0.4, 0, { material: dimMat });
  const dimTicks = [kit.box(scene, [5, 0.5, 0.5], 0, [-60, H(-60, 0), 0], { material: dimMat }), kit.box(scene, [5, 0.5, 0.5], 0, [-60, WL - 0.25, 0], { material: dimMat })];

  // ======================= LOCK STAIRCASE (S1-S4) =======================
  const locks = new THREE.Group(); scene.add(locks);
  const NL = 7, lvl = k => WL - (k + 1) * (WL - 2) / NL, LL = 13.5;
  const chambers = [];
  for (const s of [-1, 1]) for (let k = 0; k < NL; k++) {
    const xa = s * (146 - k * LL), xb = s * (146 - (k + 1) * LL), xc = (xa + xb) / 2;
    const g = new THREE.Group(); locks.add(g);
    const floor = lvl(k) - 2.6, top = lvl(k - 1) + 0.6, gl = Math.min(H(xa, 0), H(xb, 0), floor) - 2;
    for (const sz of [-1, 1]) kit.box(g, [LL, top - gl, 1.4], 0, [xc, gl, sz * 2.7], { material: stoneMat });
    kit.box(g, [LL, floor - gl, 4], 0x6a6a5c, [xc, gl, 0]);
    const gateU = kit.box(g, [0.5, top - 0.2 - floor, 4.0], 0x4a3626, [xa - s * 0.3, floor, 0]);
    const gateL = kit.box(g, [0.5, top - 0.2 - floor, 4.0], 0x4a3626, [xb + s * 0.3, floor, 0]);
    for (const xx of [xa, xb]) kit.box(g, [0.25, 0.25, 6], 0xe8e2d4, [xx - s * 0.6, top + 0.6, 0]);    // balance beams
    const water = kit.box(g, [LL - 1.2, 1, 4], 0, [xc, floor, 0], { material: waterMat }); water.castShadow = false;
    const drops = []; for (let n = 0; n < 10; n++) drops.push(kit.box(g, [0.45, 0.45, 0.8], 0x9fd8f2, [0, 0, 0]));
    chambers.push({ g, s, k, xa, xb, xc, floor, water, drops, full: lvl(k - 1), empty: lvl(k) });
  }
  // low crossing in the valley bottom
  const low = new THREE.Group(); locks.add(low);
  for (const sz of [-1, 1]) kit.box(low, [94, 3.6, 1.4], 0, [0, -1, sz * 2.7], { material: stoneMat });
  kit.box(low, [94, 1.1, 4], 0x6a6a5c, [0, -1, 0]);
  kit.box(low, [94, 0.1, 4], 0, [0, 1.9, 0], { material: waterMat });
  const lockBoat = narrowboat(kit, scene, { hull: 0x7a2a2a, band: 0xf2c14e, cabin: 0x2d6a4f, roof: 0xf2c14e, len: 10 });

  // ======================= THE AQUEDUCT =======================
  const piersG = new THREE.Group(); scene.add(piersG);
  const piers = PIERS.map(x => pier(kit, piersG, x, H(x, 0), stoneMat));
  const edges = [-XA, ...PIERS, XA];
  const troughG = new THREE.Group(); scene.add(troughG);
  const spans = []; for (let i = 0; i < edges.length - 1; i++) spans.push(troughSpan(kit, troughG, edges[i], edges[i + 1], waterMat));
  const towG = new THREE.Group(); scene.add(towG);
  const tows = []; for (let i = 0; i < edges.length - 1; i++) tows.push(towpathSpan(kit, towG, edges[i], edges[i + 1]));
  // towpath on the abutments
  const towAb = [-1, 1].map(s => towpathSpan(kit, scene, s > 0 ? XA : -XA - 8, s > 0 ? XA + 8 : -XA));

  // ======================= FAT PIERS (S6) =======================
  const fatG = new THREE.Group(); scene.add(fatG);
  const fatMat = new THREE.MeshStandardMaterial({ map: masonryTexture(5), color: 0xffffff, roughness: 0.92 });
  const fatX = [-112, -62, -14, 64, 112];
  const fats = fatX.map(x => { const m = new THREE.Mesh(taperGeo(1, 1, 0.8, 0.85, 1), fatMat); m.castShadow = m.receiveShadow = true; m.userData.y0 = H(x, 0) - 1; m.position.set(x, m.userData.y0, 0); fatG.add(m); return m; });
  const heavyCh = new THREE.Group(); fatG.add(heavyCh);
  kit.box(heavyCh, [300, 4.4, 10], 0, [0, 34.2, 0], { material: fatMat });
  kit.box(heavyCh, [300, 0.8, 5.2], 0x8a6a48, [0, 38.6, 0]);
  kit.box(heavyCh, [300, 0.1, 4.0], 0, [0, 38.9, 0], { material: waterMat });

  // ======================= BALANCE SCALE + PIER MODEL (S5, S10) =======================
  const SC = V3(-205, RIM, 48);
  const scaleG = new THREE.Group(); scaleG.position.copy(SC); scene.add(scaleG);
  kit.box(scaleG, [7, 1, 7], 0x6a5038, [0, 0, 0]);
  kit.box(scaleG, [1.8, 12.5, 1.8], 0x8a5a3a, [0, 1, 0]);
  const PIV = 13.4, ARM = 13;
  const beam = new THREE.Group(); beam.position.y = PIV; scaleG.add(beam);
  kit.box(beam, [2 * ARM + 2, 1.0, 1.2], 0x8a5a3a, [0, -0.5, 0]);
  kit.box(beam, [1.2, 3.2, 0.3], 0xe8402f, [0, 0, 0.75]);
  const pans = [-1, 1].map(s => {
    const g = new THREE.Group(); scaleG.add(g);
    kit.box(g, [8, 0.5, 8], 0x6a5038, [0, 0, 0]);
    const ropes = []; for (const [dx, dz] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) ropes.push({ m: kit.rod(scaleG, [0, 0, 0], [0, 1, 0], 0.08, 0x333333), dx, dz });
    return { g, s, ropes };
  });
  const stoneSec = new THREE.Group(); scaleG.add(stoneSec);
  kit.box(stoneSec, [7, 1.3, 8], 0, [0, 0, 0], { material: stoneMat });
  for (const sz of [-1, 1]) { kit.box(stoneSec, [7, 3.0, 1.7], 0, [0, 1.3, sz * 3.15], { material: stoneMat }); kit.box(stoneSec, [7, 2.6, 0.7], 0x8a6a48, [0, 1.3, sz * 1.95]); }
  kit.box(stoneSec, [7, 0.8, 3.2], 0x8a6a48, [0, 1.3, 0]);
  kit.box(stoneSec, [7, 0.12, 3.2], 0, [0, 3.6, 0], { material: waterMat });
  const ironSec = new THREE.Group(); scaleG.add(ironSec);
  { const im = kit.mat(IRON, { roughness: 0.6, metalness: 0.35 }), i2 = kit.mat(IRON2);
    kit.box(ironSec, [7, 0.12, 4.0], 0, [0, 0, 0], { material: im });
    for (const sz of [-1, 1]) { kit.box(ironSec, [7, 2.1, 0.12], 0, [0, 0, sz * 1.94], { material: im }); for (let i = 0; i < 5; i++) kit.box(ironSec, [0.14, 2.15, 0.12], 0, [-2.8 + i * 1.4, 0, sz * 2.04], { material: i2 }); }
    kit.box(ironSec, [7, 0.08, 3.7], 0, [0, 1.7, 0], { material: waterMat }); }
  // slim pier model with a hollow top (cut open toward +z)
  const PM = V3(-180, RIM, 50);
  const pmG = new THREE.Group(); pmG.position.copy(PM); scene.add(pmG);
  { const hT = 15, hS = hT * 0.5;
    const solid = new THREE.Mesh(taperGeo(3.4, 4.6, 2.55, 3.6, hS), stoneMat); solid.castShadow = solid.receiveShadow = true; pmG.add(solid);
    kit.box(pmG, [2.9, 0.3, 4.0], 0x8a7a66, [0, hS, 0]);
    const wU = 2.45, dU = 3.45, hu = hT - hS, tw = 0.35;
    kit.box(pmG, [wU, hu, tw], 0, [0, hS, -dU / 2 + tw / 2], { material: stoneMat });
    for (const sx of [-1, 1]) kit.box(pmG, [tw, hu, dU], 0, [sx * (wU / 2 - tw / 2), hS, 0], { material: stoneMat });
    kit.box(pmG, [wU - 2 * tw, 0.1, dU - tw], 0x2a241e, [0, hS + 0.3, 0.1]);
    kit.box(pmG, [wU - 2 * tw, hu - 0.2, 0.05], 0x3a3128, [0, hS + 0.3, -dU / 2 + tw + 0.03]);
    kit.box(pmG, [wU + 0.3, 0.4, dU + 0.3], 0x8a7a66, [0, hT, 0]).visible = true; }

  // ======================= TROUGH PLATE YARD (S7-S9) =======================
  const YD = V3(-205, RIM, -40);
  const yard = new THREE.Group(); yard.position.copy(YD); scene.add(yard);
  for (const x of [-2.6, 0, 2.6]) for (const z of [-1.4, 1.4]) kit.box(yard, [0.5, 1.15, 0.5], 0x8a6a4a, [x, 0, z]);
  const ironM = kit.mat(IRON, { roughness: 0.55, metalness: 0.35 }), flM = kit.mat(IRON2, { roughness: 0.55, metalness: 0.3 });
  const Y0 = 1.2, PH = 2.1;
  const mkPlate = (kind, i) => {
    const g = new THREE.Group(); yard.add(g); const x = -2 + i * 2;
    if (kind === 'b') { kit.box(g, [1.96, 0.1, 3.9], 0, [0, 0, 0], { material: ironM }); for (const sx of [-1, 1]) kit.box(g, [0.08, 0.22, 3.9], 0, [sx * 0.98, -0.2, 0], { material: flM }); g.userData.home = V3(x, Y0, 0); }
    else { const sz = kind === 'l' ? -1 : 1; kit.box(g, [1.96, PH, 0.1], 0, [0, 0, 0], { material: ironM }); for (const sx of [-1, 1]) kit.box(g, [0.08, PH, 0.24], 0, [sx * 0.98, 0, sz * 0.15], { material: flM }); kit.box(g, [1.96, 0.1, 0.3], 0, [0, PH - 0.05, sz * 0.12], { material: flM }); g.userData.home = V3(x, Y0 + 0.05, sz * 1.95); }
    g.userData.kind = kind; g.userData.i = i; return g;
  };
  const plates = [mkPlate('b', 0), mkPlate('b', 1), mkPlate('b', 2), mkPlate('l', 0), mkPlate('l', 1), mkPlate('l', 2), mkPlate('r', 0), mkPlate('r', 1)];
  const lastPlate = mkPlate('r', 2);
  const rP = rng(41); plates.forEach(p => { p.userData.from = V3((rP() - 0.5) * 22, 9 + rP() * 6, (rP() - 0.5) * 22); p.userData.spin = (rP() - 0.5) * 4; });
  const boltGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.36, 6); boltGeo.rotateZ(Math.PI / 2);
  const boltM = kit.mat(0x9aa0a8, { metalness: 0.5, roughness: 0.4 });
  const bolts = [], lastBolts = [];
  for (const jx of [-1, 1]) {
    for (const sz of [-1, 1]) for (let n = 0; n < 5; n++) { const b = new THREE.Mesh(boltGeo, boltM); b.position.set(jx, Y0 + 0.35 + n * 0.42, sz * 2.12); yard.add(b); (jx === 1 && sz === 1 ? lastBolts : bolts).push(b); }
    for (let n = 0; n < 5; n++) { const b = new THREE.Mesh(boltGeo, boltM); b.position.set(jx, Y0 - 0.2, -1.6 + n * 0.8); yard.add(b); bolts.push(b); }
  }
  const flannel = kit.box(yard, [0.05, PH, 0.22], 0xb5473f, [1.0, Y0 + 0.05, 2.1]);
  const lead = kit.box(yard, [0.07, PH, 0.25], 0xf4f2ec, [1.02, Y0 + 0.05, 2.1]);
  for (let n = 0; n < 7; n++) kit.box(yard, [2.1, 0.12, 2.2], IRON, [-7.5, n * 0.14, -4 + (n % 2) * 0.1]);
  for (let n = 0; n < 5; n++) kit.box(yard, [2.1, 0.12, 2.2], IRON, [-7.5, n * 0.14, 3.5]);
  { const sh = kit.box(yard, [6, 3.2, 4], 0x8a6a4a, [7, 0, -6.5]); const rf = kit.box(yard, [6.8, 0.3, 5], 0x4a5058, [7, 3.3, -6.5]); rf.rotation.x = 0.12;
    kit.box(yard, [1.6, 2.0, 0.1], 0x2a2420, [7, 0, -4.45]); kit.box(yard, [1.2, 1.4, 1.2], 0x555b61, [9.5, 0, -3.5]); }
  for (let n = 0; n < 4; n++) kit.box(yard, [0.6, 0.6, 0.6], 0x7a5a3a, [-4 + n * 0.8, 0, -5.5]);
  const yWorkers = [kit.person(yard, [-4.5, 0, 3]), kit.person(yard, [4.2, 0, -3.2]), kit.person(yard, [3.8, 0, 3.6])];

  // ======================= OX-BLOOD MORTAR (S12) =======================
  const MX = PIERS[6], MG = H(MX, 7);
  const mason = new THREE.Group(); scene.add(mason);
  const tub = kit.box(mason, [1.7, 0.6, 1.1], 0x7a5a3a, [MX + 1.8, MG, 7.4]);
  const mortarM = kit.mat(0xc9c4b6, { unique: true });
  const mortar = kit.box(mason, [1.5, 0.06, 0.9], 0, [MX + 1.8, MG + 0.6, 7.4], { material: mortarM });
  const pourer = kit.person(mason, [MX + 3.1, MG, 7.4]);
  const bucket = new THREE.Group(); bucket.position.set(MX + 2.6, MG + 1.35, 7.4); mason.add(bucket);
  { const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 10), kit.mat(0x8a8f96)); bm.position.x = -0.25; bm.castShadow = true; bucket.add(bm); kit.box(bucket, [0.36, 0.05, 0.36], 0x6a1010, [-0.25, 0.22, 0]); }
  const stream = kit.rod(mason, [0, 0, 0], [0, 1, 0], 0.07, 0x7a1414);
  const trowelMan = kit.person(mason, [MX - 0.6, MG, 6.6]);
  const trowel = kit.box(mason, [0.5, 0.05, 0.25], 0xb8bcc2, [0, 0, 0]);
  const wallStub = []; for (let c = 0; c < 3; c++) for (let n = 0; n < 4; n++) wallStub.push(kit.box(mason, [1.1, 0.48, 0.8], 0, [MX - 2.6 + n * 1.15 + (c % 2) * 0.5, MG + c * 0.5, 5.6], { material: stoneMat }));
  const newBlock = kit.box(mason, [1.1, 0.48, 0.8], 0, [0, 0, 0], { material: stoneMat });
  const mortarBeds = []; for (let n = 0; n < 4; n++) mortarBeds.push(kit.box(mason, [1.05, 0.05, 0.75], 0, [MX - 2.1 + n * 1.15, MG + 1.5, 5.6], { material: mortarM }));

  // ======================= BOATS, HORSE, WALKERS, GUS =======================
  const boat = narrowboat(kit, scene, {});
  const horseM = horse(kit, scene);
  const rope = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.035, 0xe8dcc0);
  const walkers = []; for (let n = 0; n < 6; n++) walkers.push(kit.person(scene, [0, 0, 0], 0.95));
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const bubBow = kit.bubble(scene, 'Hello, little people!', [0, 0, 0], 0.42); bubBow.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); bubNext.visible = false;

  // ======================= HUD LABELS (screen space, never in the caption band) =======================
  const Hd = hud(camera);
  const hudL = (txt, t0, t1, y, frac = 0.08, x = 0, o) => { const s = kit.label(scene, txt, [0, 0, 0], 1, o); s.userData.txt = txt; return Hd.add(s, t0, t1, y, frac, x); };
  hudL('38 m', t38 - 0.05, T1(0) + 0.1, 0.1, 0.11);
  hudL('WASTED WATER', tDrain, T1(3) + 0.1, 0.1, 0.075);
  hudL('WAIT… WAIT…', tWait - 0.1, T1(3) + 0.1, 0.83, 0.07);
  hudL('STAY UP HIGH', T0(4) + 0.9, T1(4) + 0.1, 0.1, 0.08);
  hudL('STONE + CLAY', T0(5) + 1.3, T1(5) + 0.1, 0.1, 0.08);
  hudL('HEAVY!', tHeavy - 0.05, T1(5) + 0.1, 0.83, 0.09, 0, { color: '#ff5a3c', stroke: '#ffffff' });
  hudL('38 m TALL', t38b - 0.05, T1(6) + 0.1, 0.1, 0.085);
  hudL('MONSTERS', tMon - 0.05, T1(6) + 0.1, 0.83, 0.09, 0, { color: '#ff5a3c', stroke: '#ffffff' });
  hudL('CAST IRON', T0(8) + 0.7, T1(8) + 0.1, 0.1, 0.085);
  hudL('BOLTED', tBolt - 0.05, T1(8) + 0.1, 0.83, 0.075);
  hudL('WELSH FLANNEL', tFlan - 0.05, T1(9) + 0.1, 0.1, 0.075);
  hudL('WHITE LEAD', tLead - 0.05, T1(9) + 0.1, 0.83, 0.075);
  hudL('IRON IS LIGHTER', T0(10) + 0.8, T1(10) + 0.1, 0.1, 0.07);
  hudL('SLIM', tSlim - 0.05, T1(10) + 0.1, 0.76, 0.07, -0.45);
  hudL('HOLLOW TOP', tHol - 0.05, T1(10) + 0.1, 0.87, 0.07, 0.25);
  const cnt = dynLabel(scene, 1, '18 PIERS'); cnt.userData.txt = 'count'; Hd.add(cnt, T0(11) + 0.05, T1(11) + 0.1, 0.1, 0.1);
  hudL('LIME MORTAR', T0(12) + 0.8, T1(12) + 0.1, 0.1, 0.075);
  hudL('+ OX BLOOD', tOx - 0.05, T1(12) + 0.1, 0.83, 0.085, 0, { color: '#ff6a5a' });
  hudL('NO PATH?', tWalk - 0.6, T1(13) + 0.1, 0.1, 0.09);
  hudL('TOWPATH', T0(14) + 0.9, T1(14) + 0.1, 0.1, 0.08);
  hudL('FULL WIDTH FOR BOATS', tWidth - 0.4, T1(14) + 0.1, 0.84, 0.06);
  hudL('NO RAILING', tRail - 0.05, T1(15) + 0.1, 0.1, 0.08, 0, { color: '#ffe3a0' });
  hudL('307 m', t307 - 0.05, T1(17) + 0.1, 0.1, 0.1);
  hudL('OPENED 1805', t1805 - 0.05, T1(17) + 0.1, 0.84, 0.075);
  hudL('PONTCYSYLLTE AQUEDUCT', T0(18) + 0.5, T1(18) + 0.1, 0.07, 0.07);
  hudL('River Dee, Wales · 1805', T0(18) + 1.0, T1(18) + 0.1, 0.18, 0.05);
  const popH = (t, t0) => prog(t, t0, 0.4, ease.back);

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * (stage.__k || 0), sun.position.y, z + 140); };
  const pierT = k => T0(11) + 0.02 + k * 0.075;
  const boatPose = (x, z, y = WL, rot = Math.PI) => { boat.position.set(x, y, z); boat.rotation.y = rot; };

  // ---------------- timeline ----------------
  on(t => {
    // sun / light focus per section
    const sec = t < T0(1) ? [-180, 0] : t < T0(5) ? [0, 0] : t < T0(6) ? [SC.x, SC.z] : t < T0(7) ? [0, 0] : t < T0(10) ? [YD.x, YD.z] : t < T0(11) ? [SC.x + 15, SC.z] : t < T0(12) ? [0, 0] : t < T0(13) ? [MX, 8] : t < T0(15) ? [150, 0] : [0, 0];
    const gk = prog(t, T0(18) - 0.2, 1.4); setGolden(gk); stage.__k = gk; focusSun(sec[0], sec[1]);

    // --- hook: boat on the rim canal, 38 m dimension
    const dK = prog(t, t38 - 0.6, 0.7, ease.out), dOn = t < T0(1);
    kit.growRod(dimV, dOn ? dK : 0); kit.growRod(dimH, dOn ? prog(t, t38 - 1.3, 0.7, ease.out) : 0); dimTicks.forEach(d => (d.visible = dOn && dK > 0.05));
    endWall.visible = endWall2.visible = t < T0(11);

    // --- locks (S1-S4)
    locks.visible = t >= T0(1) && t < T0(5);
    if (locks.visible) {
      locks.position.y = -46 * prog(t, T0(4) + 0.15, 1.1, ease.in);
      chambers.forEach((c, n) => {
        const ap = T0(1) + 0.15 + (c.s < 0 ? c.k : 2 * NL - 1 - c.k) * 0.17 + (c.s > 0 ? 0.35 : 0);
        const kk = prog(t, ap, 0.4, ease.back); c.g.visible = kk > 0.001; c.g.scale.y = Math.max(0.001, kk); c.g.position.y = 0;
        // drain cascade (left staircase, top down) during S3
        const td = T0(3) + 0.25 + c.k * 0.55, dk = c.s < 0 ? prog(t, td, 0.65, ease.inOut) : 0;
        const lv = lerp(c.full, c.empty, dk);
        c.water.scale.y = Math.max(0.05, lv - c.floor); c.water.position.y = c.floor + c.water.scale.y / 2;
        const spill = c.s < 0 && t > td - 0.05 && t < td + 0.8;
        c.drops.forEach((d, m) => { d.visible = spill; if (!spill) return; const u = ((t * 1.6 + m / 10) % 1); d.position.set(c.xb + 0.8 + u * 2.5, c.empty + 0.6 - 5 * u * u, (m % 5 - 2) * 0.6); d.rotation.x = t * 4 + m; });
      });
      low.visible = t >= T0(1) + 1.55;
    }
    // boat waiting in lock 1 (left)
    const c1 = chambers[1];
    lockBoat.visible = t >= T0(1) + 0.5 && t < T0(4) + 0.3;
    if (lockBoat.visible) { const lv = lerp(c1.full, c1.empty, t >= T0(3) ? prog(t, T0(3) + 0.25 + 0.55, 0.65, ease.inOut) : 0); lockBoat.position.set(c1.xc, lv + locks.position.y + Math.sin(t * 2) * 0.05, 0); lockBoat.rotation.y = 0; }

    // --- glowing level line (S4)
    // (dimH reused: grows across the whole valley at canal level)
    if (t >= T0(4) && t < T0(5)) { dimH.visible = true; const k = prog(t, T0(4) + 0.7, 1.7, ease.inOut); dimH.scale.y = Math.max(0.01, 302 * k); dimH.position.set(-151, WL + 0.3, 0); dimH.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(1, 0, 0)); dimMat.emissive.setHex(0x8fe0ff); }
    else if (t < T0(1)) { dimMat.emissive.setHex(0xffffff); dimH.position.set(-151, WL, 0); dimH.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(1, 0, 0)); }

    // --- scale (S5, S10)
    scaleG.visible = (t >= T0(5) && t < T0(6)) || (t >= T0(10) && t < T0(11));
    pmG.visible = t >= T0(10) && t < T0(11);
    if (scaleG.visible) {
      const land = T0(5) + 1.1, landI = T0(10) + 0.9;
      const dS = Math.max(0, t - land), dI = Math.max(0, t - landI);
      let a = t < land && t < T0(10) ? 0.02 * Math.sin(t * 2) : 0.3 * (1 - Math.exp(-3.2 * dS) * Math.cos(9 * dS));
      if (t >= T0(10)) a = 0.3 - (t > landI ? 0.05 * (1 - Math.exp(-3 * dI) * Math.cos(10 * dI)) : 0);
      beam.rotation.z = a;
      pans.forEach(p => {
        const ex = p.s * ARM * Math.cos(a), ey = PIV + p.s * ARM * Math.sin(a), py = ey - 7.5;
        p.g.position.set(ex, py, 0);
        p.ropes.forEach(r => setRod(r.m, V3(ex + r.dx, py + 0.5, r.dz), V3(ex, ey - 0.3, 0)));
        p.top = V3(ex, py + 0.5, 0);
      });
      const L = pans[0].top, R = pans[1].top;
      const fall = t < T0(10) ? prog(t, T0(5) + 0.6, 0.5, ease.in) : 1;
      stoneSec.position.set(L.x, L.y + 18 * (1 - fall), 0); stoneSec.rotation.y = (1 - fall) * 0.6;
      ironSec.visible = t >= T0(10);
      const fI = prog(t, T0(10) + 0.4, 0.5, ease.in);
      ironSec.position.set(R.x, R.y + 0.06 + 16 * (1 - fI), 0); ironSec.rotation.y = (1 - fI) * -0.8;
    }

    // --- fat piers (S6)
    fatG.visible = t >= T0(6) && t < T0(7);
    if (fatG.visible) {
      const fatK = prog(t, tMon - 0.6, 0.8, ease.out);
      fats.forEach((m, n) => {
        const r = prog(t, T0(6) + 0.1 + n * 0.12, 0.8, ease.out), h = (PT - m.userData.y0) * r;
        const w = lerp(3.0, 15 + (n % 2) * 3, fatK) * (1 + 0.04 * Math.sin(t * 14 + n) * fatK), d = lerp(4.6, 19, fatK);
        m.scale.set(w, Math.max(0.01, h), d);
      });
      heavyCh.position.y = 40 * (1 - prog(t, T0(6) + 0.7, 0.6, ease.in)) + (t > T0(6) + 1.3 && fatK < 0.5 ? -0.5 * Math.abs(Math.sin((t - T0(6)) * 12)) : 0);
      fatMat.color.setRGB(1, 1 - 0.3 * fatK, 1 - 0.3 * fatK);
    }

    // --- plate yard (S7-S9)
    yard.visible = t >= T0(7) && t < T0(10);
    if (yard.visible) {
      plates.forEach((p, n) => {
        const ta = T0(7) + 0.15 + n * 0.4, k = prog(t, ta, 0.55, ease.out);
        p.visible = t >= ta; const U = p.userData;
        p.position.copy(U.home).addScaledVector(U.from, 1 - k); p.rotation.set((1 - k) * U.spin, (1 - k) * U.spin * 0.7, 0);
      });
      bolts.forEach((b, n) => { const tb = tBolt - 0.25 + n * 0.05; const k = prog(t, tb, 0.25, ease.back); b.visible = t >= tb; b.scale.setScalar(Math.max(0.01, k)); b.rotation.x = t < tb + 0.6 ? (t - tb) * 25 : 15; });
      // S9: flannel, white lead, last plate clamps shut, bolts spin in
      const s9 = t >= T0(9);
      lastPlate.visible = s9;
      const close = prog(t, tLead + 0.55, 0.55, ease.inOut);
      lastPlate.position.copy(lastPlate.userData.home).add(V3(0.5 * (1 - close), 2.6 * (1 - close) + 0.08 * Math.sin(t * 3) * (1 - close), 0.25 * (1 - close)));
      flannel.visible = s9 && t >= tFlan - 0.15; flannel.scale.y = Math.max(0.01, prog(t, tFlan - 0.15, 0.45, ease.out)); flannel.position.y = Y0 + 0.05 + PH - PH * flannel.scale.y / 2;
      lead.visible = s9 && t >= tLead - 0.1; lead.scale.set(1, Math.max(0.01, prog(t, tLead - 0.1, 0.4, ease.out)), 1); lead.position.y = Y0 + 0.05 + PH - PH * lead.scale.y / 2;
      lastBolts.forEach((b, n) => { const tb = tLead + 1.1 + n * 0.1, k = prog(t, tb, 0.2, ease.back); b.visible = s9 && t >= tb; b.scale.setScalar(Math.max(0.01, k)); b.rotation.x = (t - tb) * 20; });
      yWorkers.forEach((p, n) => { p.position.x = [-4.5, 4.2, 3.8][n] + Math.sin(t * 1.3 + n * 2) * 1.2; p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.06; });
    }

    // --- piers + trough rise (S11), stay
    const built = t >= T0(11);
    piersG.visible = troughG.visible = built;
    piers.forEach((p, k) => { const r = prog(t, pierT(k), 0.45, ease.out); p.visible = r > 0.001; p.position.y = -(PT + 10) * (1 - r); });
    spans.forEach((g, i) => { const tk = pierT(Math.min(17, i)) + 0.28; const r = prog(t, tk, 0.35, ease.out); g.visible = r > 0.001; g.position.y = 14 * (1 - r); g.userData.water.visible = t > T0(11) + 1.9; });
    if (built) { const n = Math.min(18, Math.max(1, Math.floor((t - T0(11)) / 0.075) + 1)); cnt.userData.set(n === 1 ? '1 PIER' : `${n} PIERS`); }
    // --- towpath (S14 on)
    tows.forEach((g, i) => { const ts = T0(14) + 0.25 + (18 - i) * 0.11; const r = prog(t, ts, 0.4, ease.out); g.visible = t >= ts; g.position.z = 2.5 * (1 - r); g.position.y = 0.6 * (1 - r); });

    towAb.forEach(g => (g.visible = t >= T0(14) + 0.2));
    // --- mason (S12)
    mason.visible = t >= T0(12) && t < T0(13);
    if (mason.visible) {
      const tilt = prog(t, T0(12) + 1.3, 0.5, ease.inOut); bucket.rotation.z = tilt * 1.9;
      bucket.updateMatrixWorld(true); const lip = bucket.localToWorld(V3(-0.55, 0.2, 0));
      stream.visible = tilt > 0.6; if (stream.visible) setRod(stream, lip, V3(MX + 1.8, MG + 0.63, 7.4));
      const red = prog(t, T0(12) + 1.7, 1.2); mortarM.color.setRGB(lerp(0.79, 0.52, red), lerp(0.77, 0.25, red), lerp(0.71, 0.22, red));
      pourer.position.y = Math.abs(Math.sin(t * 3)) * 0.04;
      const tw = Math.sin(t * 5); trowelMan.rotation.y = tw * 0.25;
      trowel.position.set(MX - 1.2 + tw * 0.5, MG + 1.6 + Math.abs(Math.cos(t * 5)) * 0.25, 6.2); trowel.rotation.y = tw * 0.6;
      const bk = prog(t, T0(12) + 0.2, 1.0, ease.inOut); newBlock.position.set(MX + 0.85, MG + 1.53 + 3 * (1 - bk), 5.6);
    }

    // --- horse, boat, rope (S13-S17)
    const hOn = t >= T0(13) && t < T0(15);
    horseM.visible = rope.visible = hOn;
    let hx = 0, hz = 0, hy = RIM + 1.6, walk = 1;
    if (hOn) {
      if (t < T0(14) + 0.6) { const k = prog(t, T0(13), 1.9, ease.out); hx = lerp(178, 160.5, k); hz = 5.0; walk = 1 - prog(t, T0(13) + 1.5, 0.4); }
      else { const d = (t - T0(14) - 0.6) * 3.4; const p1 = Math.min(d, 9.2); hx = 160.5 - p1; hz = lerp(5.0, 1.32, p1 / 9.2); if (d > 9.2) hx = 151.3 - (d - 9.2); hy = hx < 152 ? TOW.y : RIM + 1.6; walk = 1; }
      horseM.position.set(hx, hy, hz); horseM.rotation.y = Math.PI + (t > T0(14) + 0.6 && hz > 1.4 ? -0.35 : 0); horseM.userData.anim(t, walk);
    }
    let bOn = false;
    if (t < T0(1)) { bOn = true; boatPose(lerp(-236, -178, prog(t, 0, T1(0), ease.linear)), 0.4, WL, 0); }
    else if (hOn) { bOn = true; const bx = Math.max(hx + 16, 168 - prog(t, T0(14) + 0.8, D(14), ease.linear) * 0); boatPose(Math.min(bx, 178), bx < 156 ? BOATZ : lerp(BOATZ, 0.4, clamp((bx - 152) / 8)), WL, Math.PI);
      const bow = V3(boat.position.x - boat.userData.len / 2 + 2.6, WL + 0.6, boat.position.z); setRod(rope, V3(hx + 0.4, hy + 1.85, hz), bow); }
    else if (t >= T0(15) && t < T0(16)) { bOn = true; boatPose(lerp(54, 32, prog(t, T0(15), D(15), ease.linear)), BOATZ); }
    else if (t >= T0(16) && t < T0(17)) { bOn = true; boatPose(lerp(-52, -96, prog(t, T0(15), T0(17) - T0(15), ease.linear)), BOATZ); }
    else if (t >= T0(17) && t < T0(18)) { bOn = true; boatPose(lerp(-4, -22, prog(t, T0(17), D(17), ease.linear)), BOATZ); }
    else if (t >= T0(18) && t < T0(19)) { bOn = true; boatPose(lerp(-24, -40, prog(t, T0(18), D(18), ease.linear)), BOATZ); }
    else if (t >= T0(19)) { bOn = true; boatPose(lerp(GX - 13, GX + 4, prog(t, T0(19), END - T0(19), ease.linear)), BOATZ, WL, 0); }
    boat.visible = bOn;
    if (bOn) { boat.position.y += Math.sin(t * 1.7) * 0.03; boat.userData.tiller.rotation.y = Math.sin(t * 0.8) * 0.2; boat.userData.steerer.rotation.y = Math.sin(t * 0.6) * 0.4; }

    // towpath walkers (S17-S19)
    walkers.forEach((p, n) => { p.visible = t >= T0(15); const x = -140 + ((n * 53 + t * (1.1 + (n % 3) * 0.2) * (n % 2 ? 1 : -1)) % 280 + 280) % 280; p.position.set(x, TOW.y + Math.abs(Math.sin(t * 6 + n)) * 0.05, 1.05 + (n % 2) * 0.55); });
    sheepL.forEach((s, n) => { s.rotation.y += 0; s.position.y = H(s.position.x, s.position.z) + Math.abs(Math.sin(t * 2 + n)) * 0.05; });

    // --- Gus
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16), 0.9, ease.out);
      const home = V3(boat.position.x - (boat.userData.len / 2 - 1.3), boat.position.y + 0.45, boat.position.z);
      gus.position.set(home.x - 3 * (1 - k), home.y + 3 * (1 - k), home.z - 2 * (1 - k));
      gus.rotation.y = Math.PI + Math.sin(t * 2) * 0.15; gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gus.children.forEach(c => { if (c.userData.side) c.rotation.x = c.userData.side * 1.25; });
      const puff = prog(t, tFig - 0.4, 0.4, ease.back); gus.scale.set(0.55, 0.55 * (1 + 0.18 * puff), 0.55 * (1 + 0.22 * puff));
      bubBow.position.set(gus.position.x - 0.5, gus.position.y + 1.35, gus.position.z + 0.3);
    } else if (t >= T0(19) - 0.1) {
      gOn = true; const k = prog(t, T0(19) - 0.1, 1.0, ease.out);
      const perch = V3(GX, TOW.y + 1.1, TOW.z1 - 0.06);
      gus.scale.setScalar(1.2);
      gus.position.set(perch.x - 4 * (1 - k), perch.y + 3 * (1 - k), perch.z - 3 * (1 - k));
      gus.rotation.y = k < 0.98 ? -0.6 : -0.7 + Math.sin(t * 2.2) * 0.12; gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gus.children.forEach(c => { if (c.userData.side) c.rotation.x = c.userData.side * 1.25; });
      bubNext.position.set(gus.position.x + 1.35, gus.position.y + 0.75, gus.position.z - 0.1);
    }
    gus.visible = gOn;
    bubBow.visible = t >= T0(16) + 1.3 && t < T0(17); if (bubBow.visible) kit.popScale(bubBow, prog(t, T0(16) + 1.3, 0.4, ease.back));
    bubNext.visible = t >= T0(19) + 0.9; if (bubNext.visible) kit.popScale(bubNext, prog(t, T0(19) + 0.9, 0.4, ease.back));
  });
  const GX = 24;

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const whip = k => 0.55 * ease.out(k) + 0.45 * k;
  dir.add({ t0: 0, from: { pos: [-246, 40.2, -5.6], look: [-224, 39.4, 0] }, to: { pos: [-150, 53, -27], look: [-80, 16, 0] }, ease: k => 0.3 * k + 0.7 * k * k, push: 0, drift: 0.08 })
    .add({ t0: T0(1), from: { pos: [-150, 66, 105], look: [-80, 16, 0] }, to: { pos: [55, 62, 115], look: [60, 16, 0] }, ease: ease.inOut, push: 0, drift: 0.1 })
    .add({ t0: T0(2), from: { pos: [-142, 53, 24], look: [-132, 35, 0] }, to: { pos: [-100, 45, 38], look: [-104, 18, 0] }, push: 0.04 })
    .add({ t0: T0(4), from: { pos: [-175, 50, 42], look: [-110, 32, 0] }, to: { pos: [-30, 62, 78], look: [50, 36, 0] }, push: 0 })
    .add({ t0: T0(5), from: { pos: [SC.x + 12, RIM + 11, SC.z + 30], look: [SC.x - 5, RIM + 7, SC.z] }, to: { pos: [SC.x - 14, RIM + 8, SC.z + 22], look: [SC.x - 9, RIM + 5, SC.z] }, push: 0.06 })
    .add({ t0: T0(6), from: { pos: [95, 20, 115], look: [0, 24, 0] }, to: { pos: [-35, 38, 100], look: [-10, 24, 0] }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [YD.x, YD.y + 1.6, YD.z], radius: 17, radius2: 9.5, height: 8.5, height2: 3.6, a0: 2.5, a1: 0.7, lookY: 0 }, ease: whip, push: 0, drift: 0 })
    .add({ t0: T0(9), from: { pos: [YD.x + 6.2, YD.y + 5.6, YD.z + 7.6], look: [YD.x + 0.9, YD.y + 2.4, YD.z + 2.0] }, to: { pos: [YD.x + 2.9, YD.y + 3.5, YD.z + 4.4], look: [YD.x + 1.0, YD.y + 2.2, YD.z + 2.0] }, push: 0.04, drift: 0.5 })
    .add({ t0: T0(10), from: { pos: [SC.x - 4, RIM + 13, SC.z + 30], look: [SC.x + 4, RIM + 7, SC.z] }, to: { pos: [PM.x + 4, RIM + 13, PM.z + 15], look: [PM.x - 1, RIM + 10.5, PM.z] }, push: 0.04, drift: 0.12 })
    .add({ t0: T0(11), from: { pos: [-175, 62, 175], look: [-60, 22, 0] }, to: { pos: [95, 70, 205], look: [40, 22, 0] }, ease: ease.inOut, push: 0, drift: 0.05 })
    .add({ t0: T0(12), from: { pos: [MX + 6.5, MG + 3.4, 14.5], look: [MX + 0.8, MG + 1.3, 6.6] }, to: { pos: [MX + 3.6, MG + 2.7, 11.6], look: [MX + 1.0, MG + 1.1, 6.8] }, push: 0.04, drift: 0.3 })
    .add({ t0: T0(13), from: { pos: [182, 45.5, 17], look: [158, 37.5, -3] }, to: { pos: [146, 46, 15], look: [126, 34, -6] }, ease: k => 0.5 * k + 0.5 * ease.out(k), push: 0.04, drift: 0.18 })
    .add({ t0: T0(15), from: { pos: [0, 0, 0], look: [1, 0, 0] }, to: { pos: [0, 0, 0], look: [1, 0, 0] }, push: 0, drift: 0 })
    .add({ t0: T0(16), from: { pos: [0, 0, 0], look: [1, 0, 0] }, to: { pos: [0, 0, 0], look: [1, 0, 0] }, push: 0, drift: 0 })
    .add({ t0: T0(17), from: { pos: [-140, 46, -52], look: [-95, 32, 0] }, to: { pos: [50, 48, -56], look: [95, 30, 0] }, ease: ease.linear, push: 0, drift: 0.05 })
    .add({ t0: T0(18), from: { pos: [95, 7, 128], look: [10, 25, 0] }, to: { pos: [-55, 20, 112], look: [0, 29, 0] }, ease: ease.inOut, push: 0, drift: 0.12 })
    .add({ t0: T0(19), from: { pos: [GX + 11.5, 46.6, TOW.z1 + 9.2], look: [GX + 4.0, 43.7, TOW.z1 + 0.3] }, to: { pos: [GX + 2.5, 43.6, TOW.z1 + 4.9], look: [GX - 1.7, 41.2, TOW.z1 - 3.45] }, ease: k => 0.55 * k + 0.45 * ease.out(k), push: 0, drift: 0.16 });
  dir.punch([t38, T0(2), tHeavy, t38b, tMon, T0(7), tBolt, tFlan, tLead, t18, tOx, tRail, tDrop, t307, t1805, T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // boat-follow shots (S15 vertigo, S16 Gus on the bow)
  const base = dir.apply.bind(dir);
  const inside = p => {
    if (p.y < H(p.x, p.z) + 1.0) return 'below ground';
    if (Math.abs(p.x) < XA + 8 && Math.abs(p.z) < HW + 0.3 && p.y < TT + 0.4 && p.y > 30) return 'in trough';
    if (Math.abs(p.x) > XA && Math.abs(p.z) < 7.5 && p.y < RIM + 2.1 && p.y > 30) return 'in rim canal';
    if (piersG.visible) for (const x of PIERS) if (Math.abs(p.x - x) < 3.2 && Math.abs(p.z) < 4.6 && p.y < PT + 1) return 'in pier';
    return null;
  };
  const qa = qaCheck(scene, camera, inside);
  dir.apply = t => {
    const i = base(t);
    if (t < T0(1)) {
      const u = clamp(t / T1(0)), w = ease.smooth(clamp((u - 0.45) / 0.55));
      camera.lookAt(V3(boat.position.x + 3, 39.2, 0.4).lerp(V3(-80, 16, 0), w));
    } else if (t >= T0(15) && t < T0(16)) {
      // vertigo: boat level along the trough, then slide out over the open rim and tilt down 38 m to the Dee
      const bx = boat.position.x, k = prog(t, T0(15), D(15) + 0.15, ease.cruise);
      const sl = ease.smooth(clamp((k - 0.14) / 0.62)), tl = ease.smooth(clamp((k - 0.2) / 0.66));
      camera.position.set(bx - 10.6 - 2.5 * k, lerp(39.3, 42.6, sl), lerp(-1.5, -7.6, sl));
      const pitch = lerp(-0.16, -1.22, tl), yaw = lerp(0.34, -0.38, tl);
      camera.lookAt(camera.position.clone().add(V3(-Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), -Math.cos(pitch) * Math.sin(yaw)).multiplyScalar(10)));
    } else if (t >= T0(16) && t < T0(17)) {
      const k = prog(t, T0(16), D(16) + 0.3, ease.linear);
      const g = gus.position;
      camera.position.set(g.x - lerp(5.2, 3.3, k), 40.15 + 0.3 * k, lerp(-2.7, -2.4, k));
      camera.lookAt(g.x + 0.6, g.y + 0.55, g.z + 0.25);
    } else if (t >= T0(19)) {
      // final: glide toward Gus, side-on, so he sits large and low (below the caption band)
      const k = prog(t, T0(19), END - T0(19), u => 0.5 * u + 0.5 * ease.out(u));
      const dh = lerp(12.2, 8.2, k), ang = lerp(0.33, 0.12, k), dx = Math.sin(ang), dz = Math.cos(ang), P = -0.235;
      const G = V3(GX, TOW.y + 1.1 + 0.9, TOW.z1 - 0.06);
      camera.position.set(G.x + dx * dh, G.y + dh * 0.5, G.z + dz * dh);
      camera.lookAt(camera.position.clone().add(V3(-dx * Math.cos(P), Math.sin(P), -dz * Math.cos(P)).multiplyScalar(10)));
    }
    Hd.place(t, popH); qa(t);
    if (t >= T0(19) + 0.95 && gus.visible) {
      const b = screenBox(gus, camera);
      if (b.top < 0.58 && b.bottom > 0.42 || b.right - b.left < 0.15) console.error(`QA gus final box top ${b.top.toFixed(2)} bottom ${b.bottom.toFixed(2)} w ${(b.right - b.left).toFixed(2)} @${t.toFixed(2)}`);
    }
    return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t38, tDrain, T0(4) + 0.9, T0(5) + 1.3, t38b, T0(8) + 0.7, tFlan, tLead, T0(10) + 0.8, tSlim, tHol, t18, tOx, tWalk - 0.6, T0(14) + 0.9, tRail, T0(16) + 1.3, t307, t1805, T0(18) + 0.5, T0(19) + 0.9].forEach(t => t != null && sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 8; n++) sfx.push({ t: T0(7) + 0.7 + n * 0.4, type: 'thud' });
  sfx.push({ t: T0(5) + 1.1, type: 'thud' }, { t: T0(6) + 1.3, type: 'thud' }, { t: T0(10) + 0.9, type: 'thud' }, { t: tLead + 1.1, type: 'thud' }, { t: tMon, type: 'ding' }, { t: T0(11) + 1.4, type: 'ding' }, { t: tHeavy, type: 'ding' });

  // labels always on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity: warn if a fixed shot's view is blocked by terrain
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, n) => { if (s.orbit || s.from.pos[0] === 0) return; for (const e of [s.from, s.to]) if (!kit.isClear([ground], e.pos, e.look, 1.5)) console.error(`pontcysyllte: shot ${n} view blocked`, e.pos); });
  console.error(`pontcysyllte: ${trees.length} trees, ${piers.length} piers, ${spans.length} spans`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
