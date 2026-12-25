// Panama Canal (Gatun-style locks) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Set A (z ≈ AZ, far away): the naive sea-level ditch through a jungle ridge (S0–S3).
// Set B (origin): coast to the west (-x), lock flight along x from X0 to X0+3L stepping 0 → 26 m,
// Gatun Lake to the east (+x > 168), river gap + Gatun Dam at z ≈ 235. Set C (z ≈ ZC): the newer locks with side basins.
import { vnoise, fbm, sstep, withFollow, movRod, setRod, heightfield, forest, ship, tug, mule, shovel, waveWater } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { if (t >= a && t < b) pop(o, t, a); else o.visible = false; };
  scene.fog.near = 380; scene.fog.far = 1700;

  // ---------------- constants ----------------
  const LAKE = 26, STEP = LAKE / 3;
  const X0 = -165, L = 110, XE = X0 + 3 * L;              // lock flight x range
  const HW = 14, LANES = [-21, 21];                         // chamber half width, lane centres (z)
  const floorK = k => -13 + k * STEP, topK = k => Math.min(k + 1, 3) * STEP + 3;
  const AZ = -2600;                                         // set A offset (z)
  const ZC = -300, HWC = 22, XC0 = -195, LC = 130;          // set C (new locks)
  const GAPZ = 235;

  // ---------------- sea (global) ----------------
  kit.water(scene, [4335, 9000], [X0 - 4335 / 2, 0, 0]);           // west of the locks only (x-ray shows the dry lock footings)

  // =====================================================================
  // SET A: the naive ditch
  // =====================================================================
  const A = new THREE.Group(); A.position.z = AZ; scene.add(A);
  kit.water(A, [6000, 1800], [0, 0, 0]);
  const stA = { front: -9999, slide: 0 };
  const hA0 = (x, z) => {
    const land = sstep((430 - Math.abs(x)) / 150);
    const ridge = 105 * Math.exp(-Math.pow(x / 210, 2)) * (0.75 + 0.35 * vnoise(z / 140, 3.3));
    const hills = 16 * fbm(x / 70, z / 70) + 8;
    return lerp(-16, 3 + ridge + Math.max(-4, hills) * (0.4 + 0.6 * Math.exp(-Math.pow(x / 300, 2))), land);
  };
  const trenchMask = z => sstep((36 - Math.abs(z)) / 16);
  const slideBump = (x, z) => sstep((80 - Math.abs(x + 150)) / 50) * trenchMask(z);
  const hA = (x, z) => {
    const h0 = hA0(x, z);
    const f = sstep((stA.front - x) / 24) * trenchMask(z);
    let h = h0 > -12 ? lerp(h0, -12, f) : h0;
    if (stA.slide > 0) h += stA.slide * slideBump(x, z) * Math.max(0, h0 + 12) * 0.35 * (0.8 + 0.2 * vnoise(x / 9, z / 9));
    return h;
  };
  const colTerrain = (x, z, y, c, mud) => {
    if (mud > 0.35 && y < 30) return c.setHex(y < 2 ? 0x8a6a4a : 0xa9825a);
    if (y < -1) return c.setHex(0xb9a37a);
    if (y < 4) return c.setHex(0xe3d3a0);
    const n = vnoise(x / 30, z / 30);
    return c.setHex(n > 0.3 ? 0x6fa553 : n > -0.2 ? 0x7cb35c : 0x8fbf68);
  };
  const terrA = heightfield(A, [-1300, -800, 1300, 800], 9, hA, (x, z, y, c) => colTerrain(x, z, y, c, trenchMask(z) * sstep((stA.front - x) / 24)));
  const rA = rng(21), treesA = [];
  for (let n = 0; n < 4200; n++) { const x = -430 + rA() * 860, z = -560 + rA() * 1120; if (hA0(x, z) > 5) treesA.push({ x, z, s: 1.4 + rA() * 1.6 }); }
  const forestA = forest(A, treesA, rng);
  const showTreeA = (tr, y) => y > 4.5 && !(trenchMask(tr.z) > 0.05 && stA.front > tr.x - 20);
  forestA.userData.update(hA, showTreeA);
  let lastA = '';
  // ship approaching / in the ditch
  const shipA = ship(kit, A, 92, 22, 0x2f4a6b, 5, rng);
  // waves on the Atlantic approach
  const seaA = waveWater(A, P.water, [1000, 520], [130, 70], (x, z, t) => 0.25 + 0.7 * (Math.sin(x * 0.11 + t * 3.1 + z * 0.05) * 0.5 + Math.sin(z * 0.19 - t * 2.6 + x * 0.04) * 0.35 + Math.sin((x - z) * 0.27 + t * 4.4) * 0.25));
  seaA.position.set(-950, 0, 0);
  // steam shovels at the dig front + dump train
  const shovels = [[0, -30], [6, 30], [-16, -34], [-24, 33]].map(([dx, dz]) => ({ g: shovel(kit, A, [0x3a3f47, 0x4d5560][(dx + 30) % 2]), dx, dz }));
  shovels.forEach(s => s.g.scale.setScalar(2.2));
  const train = []; for (let n = 0; n < 7; n++) { const g = new THREE.Group(); A.add(g); kit.box(g, [7, 1.6, 3], n ? 0x6b4a32 : 0x2b2b2b, [0, 0.6, 0]); if (n) kit.box(g, [6, 1.4, 2.6], 0x9c7a55, [0, 2.2, 0]); else kit.box(g, [3, 3, 2.6], 0x2b2b2b, [-1.5, 2.2, 0]); train.push(g); }
  const workersA = kit.crowd(A, 40, [-30, -30, 30, 30], 0, 4);
  // landslide rocks
  const NR = 160, rR = rng(9), rocks = [];
  const rockIM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), kit.mat(0x8d6e4e, { unique: true }), NR); rockIM.castShadow = true; rockIM.frustumCulled = false; A.add(rockIM);
  for (let n = 0; n < NR; n++) { const sd = rR() < 0.5 ? -1 : 1; rocks.push({ x: -150 + (rR() - 0.5) * 150, sd, d: rR() * 0.9, s: 1 + rR() * 3.2, sp: rR() * 6 }); }
  const rockO = new THREE.Object3D();
  // flood of the Chagres (brown surge in the ditch)
  const flood = waveWater(A, 0x9a7a52, [860, 60], [170, 12], (x, z, t) => stA.flood * (5 + 2.4 * Math.sin(x * 0.045 - t * 5.0) + 1.0 * Math.sin(x * 0.17 + z * 0.3 - t * 7)) - 1.5);
  stA.flood = 0;
  const uhoh = kit.bubble(A, 'Uh oh…', [0, 0, 0], 5); uhoh.visible = false;

  // =====================================================================
  // SET B + C: coast, plateau, lake, locks
  // =====================================================================
  const stB = { kB: 0, kC: 0 };
  const hB0 = (x, z) => {
    const slope = sstep((x + 230) / 400);
    let h = lerp(3, 34, slope) + (6 + 14 * slope) * fbm(x / 110, z / 110) * (1 - 0.6 * sstep((60 - Math.abs(z)) / 40) * (x < 170 ? 1 : 0));
    h = Math.max(h, 2.5);
    h = lerp(-16, h, sstep((x + 470) / 60));                                    // open sea to the west
    // lake basin east of x=150
    const lf = sstep((x - 150) / 50);
    const basin = 4 + 44 * Math.pow(Math.max(0, fbm(x / 150 + 7, z / 150 + 2) + 0.12), 1.5) + 70 * sstep((Math.abs(z) - 750) / 200) + 70 * sstep((x - 1150) / 200);
    h = lerp(h, basin, lf);
    // river valley / dam gap
    const gm = sstep((80 - Math.abs(z - GAPZ)) / 30) * (x < 700 ? 1 : 0);
    h = lerp(h, Math.min(h, 2), gm);
    // keep the lock approaches low in the lake
    if (x > 160) h = lerp(h, Math.min(h, 4), sstep((90 - Math.abs(z)) / 30) * sstep((420 - x) / 60) + sstep((95 - Math.abs(z - ZC)) / 30) * sstep((420 - x) / 60));
    return h;
  };
  const cutBMask = (x, z) => sstep((55 - Math.abs(z)) / 4) * sstep((x + 540) / 20) * sstep((340 - x) / 20);
  const cutCMask = (x, z) => sstep((90 - Math.abs(z - ZC + 22)) / 4) * sstep((x + 560) / 20) * sstep((340 - x) / 20);
  const hB = (x, z) => {
    let h = hB0(x, z);
    const deep = x > XE - 5 ? -2 : -14;
    if (stB.kB > 0) h = lerp(h, Math.min(h, deep), stB.kB * cutBMask(x, z));
    if (stB.kC > 0) h = lerp(h, Math.min(h, x > XC0 + 3 * LC - 5 ? -2 : -14), stB.kC * cutCMask(x, z));
    return h;
  };
  const terrB = heightfield(scene, [-1100, -900, 1500, 900], 8, hB, (x, z, y, c) => colTerrain(x, z, y, c, 0));
  const rB = rng(33), treesB = [];
  for (let n = 0; n < 9000; n++) {
    const x = -460 + rB() * 1700, z = -880 + rB() * 1760, y = hB0(x, z);
    if (y < 5) continue;
    if (x > 160 && y < LAKE + 3 && rB() < 0.6) continue;
    treesB.push({ x, z, s: 1.3 + rB() * 1.6 });
  }
  const forestB = forest(scene, treesB, rng);
  const stLake = { y: 0 };
  const showTreeB = (tr, y) => y > 4 && y > stLake.y + 1.2 && cutBMask(tr.x, tr.z) * stB.kB < 0.05 && cutCMask(tr.x, tr.z) * stB.kC < 0.05 && !(Math.abs(tr.z - GAPZ) < 110 && Math.abs(tr.x - 186) < 34);
  let lastB = '';
  forestB.userData.update(hB0, showTreeB);
  // river + lake
  const river = kit.box(scene, [1100, 0.6, 16], P.water, [150, 2.0, GAPZ], { roughness: 0.35, metalness: 0.1 });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1800), kit.mat(P.water, { roughness: 0.3, metalness: 0.1 }));
  lake.rotation.x = -Math.PI / 2; lake.position.set(168 + 700, 0, 0); lake.receiveShadow = true; scene.add(lake);
  // Gatun Dam (earth embankment, trapezoid section) in the river gap
  const damGeo = new THREE.BoxGeometry(70, 1, 230); damGeo.translate(0, 0.5, 0);
  { const p = damGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setX(i, p.getX(i) * 0.35); damGeo.computeVertexNormals(); }
  const dam = new THREE.Mesh(damGeo, kit.mat(0x9fbf72, { roughness: 0.95 })); dam.position.set(188, 0, GAPZ); dam.scale.y = 0.001; dam.castShadow = dam.receiveShadow = true; scene.add(dam);
  const spill = kit.box(scene, [22, 1, 40], 0xd9d4cb, [150, 0, GAPZ]); spill.visible = false;
  const dimRodMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.4 });
  const dim26 = movRod(scene, dimRodMat, 0.8), dim26a = movRod(scene, dimRodMat, 0.8), dim26b = movRod(scene, dimRodMat, 0.8);
  [dim26, dim26a, dim26b].forEach(r => (r.visible = false));
  const lbl26 = kit.label(scene, '26 m', [134, 37, GAPZ + 45], 9); lbl26.visible = false;
  const lblRecord = kit.label(scene, 'RECORD LAKE', [240, 52, 190], 16); lblRecord.visible = false;

  // ---------- lock flight (set B) ----------
  const locks = new THREE.Group(); scene.add(locks);
  const wallMat = kit.mat(0xd9d4cb, { unique: true, transparent: true, opacity: 1 });
  const wallZ = [[-52, -35], [-7, 7], [35, 52]];
  for (let k = 0; k < 3; k++) {
    const xa = X0 + k * L;
    for (const [z0, z1] of wallZ) {
      kit.box(locks, [L, topK(k) + 14, z1 - z0], 0, [xa + L / 2, -14, (z0 + z1) / 2], { material: wallMat });
      kit.box(locks, [L, 0.4, 0.8], 0x3a3f47, [xa + L / 2, topK(k), (z0 + z1) / 2 - (z1 - z0) / 2 + 3]);   // mule rails
      kit.box(locks, [L, 0.4, 0.8], 0x3a3f47, [xa + L / 2, topK(k), (z0 + z1) / 2 + (z1 - z0) / 2 - 3]);
      for (let x = xa + 6; x < xa + L; x += 22) { kit.box(locks, [0.4, 6, 0.4], 0x50565c, [x, topK(k), (z0 + z1) / 2]); kit.box(locks, [1.6, 0.5, 0.8], 0xfff3c4, [x, topK(k) + 6, (z0 + z1) / 2]); }
    }
    // incline between chambers (mule ramps) at the gate ends
  }
  // approach walls: sea side (top = chamber 0 top) and lake side (top = 29)
  for (const [z0, z1] of wallZ) {
    kit.box(locks, [130, topK(0) + 14, z1 - z0], 0, [X0 - 65, -14, (z0 + z1) / 2], { material: wallMat });
    kit.box(locks, [130, 0.4, 0.8], 0x3a3f47, [X0 - 65, topK(0), (z0 + z1) / 2 - (z1 - z0) / 2 + 3]);
    kit.box(locks, [130, 0.4, 0.8], 0x3a3f47, [X0 - 65, topK(0), (z0 + z1) / 2 + (z1 - z0) / 2 - 3]);
    kit.box(locks, [70, topK(2) + 14, z1 - z0], 0, [XE + 35, -14, (z0 + z1) / 2], { material: wallMat });
  }
  // control house on the centre wall + people
  kit.box(locks, [26, 9, 12], 0xf4f1ea, [X0 + L * 1.5 + 18, topK(1), 0]);
  kit.box(locks, [28, 1.4, 14], 0xc0583f, [X0 + L * 1.5 + 18, topK(1) + 9, 0]);
  kit.box(locks, [24, 2, 12.2], 0x2d3a46, [X0 + L * 1.5 + 18, topK(1) + 5, 0]);
  const wallPeople = [];
  for (let n = 0; n < 30; n++) { const k = n % 3, x = X0 + k * L + 8 + ((n * 37) % 90), z = [-48, 0, 48][(n * 7) % 3] + ((n * 13) % 5) - 2; wallPeople.push({ p: kit.person(locks, [x, topK(k), z]), x0: x, v: (n % 2 ? 1 : -1) * (0.6 + (n % 4) * 0.25) , k }); }
  // chamber water (per lane, per chamber) + sea approach water is the global sea
  const chW = LANES.map(zc => [0, 1, 2].map(k => {
    const m = kit.box(locks, [L, 1, 2 * HW], 0, [X0 + k * L + L / 2, 0, zc], { material: kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true, transparent: true }) });
    m.castShadow = false; m.geometry.translate(0, 0.5, 0); m.position.y = 0; return m;
  }));
  const setLevel = (lane, k, y) => { const m = chW[lane][k], f = floorK(k); m.position.y = f; m.scale.y = Math.max(0.01, y - f); };
  // mitre gates: 4 gate lines x 2 lanes x 2 leaves
  const ALPHA = 18 * Math.PI / 180, LW = HW / Math.cos(ALPHA), PHC = Math.atan2(HW, HW * Math.tan(ALPHA));
  const leafMat = kit.mat(0x5f6872, { unique: true, metalness: 0.3, roughness: 0.6 });
  const gates = LANES.map(zc => [0, 1, 2, 3].map(g => {
    const xg = X0 + g * L, y0 = g === 0 ? -13 : floorK(g - 1), y1 = topK(Math.min(g, 2)) + 0.5;
    return [1, -1].map(s => {
      const piv = new THREE.Group(); piv.position.set(xg, 0, zc + s * HW); locks.add(piv);
      const lf = kit.box(piv, [LW, y1 - y0, 1.8], 0, [LW / 2, y0, -s * 0.9], { material: leafMat });
      for (let y = y0 + 4; y < y1; y += 6) kit.box(piv, [LW, 0.6, 2.2], 0x8e959c, [LW / 2, y, -s * 0.9]);
      kit.box(piv, [LW, 1.2, 2.4], 0xf2b632, [LW / 2, y1 - 1.2, -s * 0.9]);
      piv.userData = { s, set: k => (piv.rotation.y = s * PHC * k) };
      piv.userData.set(1); return piv;
    });
  }));
  // straight (naive) gate for S12, lane A at gate line 2
  const flatGate = kit.box(locks, [2.4, topK(2) + 0.5 - floorK(1), 2 * HW], 0x5f6872, [X0 + 2 * L, floorK(1), LANES[0]]); flatGate.visible = false;
  const arrowMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.5 });
  const arrows = [-8, 0, 8].map(dz => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 10), arrowMat); c.rotation.z = Math.PI / 2; c.position.x = -2.5; const r = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 7, 8), arrowMat); r.rotation.z = Math.PI / 2; r.position.x = 3.5; g.add(c, r); g.userData.dz = dz; scene.add(g); g.visible = false; return g; });
  const warn = kit.label(scene, '!', [X0 + 2 * L - 6, topK(2) + 12, LANES[0]], 12, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const lblSeal = kit.label(scene, 'WATER SEALS IT', [X0 + 2 * L + 6, topK(2) + 9, LANES[0]], 4.5); lblSeal.visible = false;
  // valve + culverts (x-ray beat)
  const valveX = X0 + L + 70, valveZ = -4;
  kit.box(locks, [6, 3.2, 5], 0x7d848b, [valveX, topK(1), valveZ]);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.35, 8, 18), kit.mat(0xe8402f)); wheel.position.set(valveX, topK(1) + 5, valveZ - 2.8); locks.add(wheel);
  const spokes = new THREE.Group(); wheel.add(spokes); for (let a = 0; a < 3; a++) { const sp = kit.box(spokes, [3.6, 0.3, 0.3], 0xe8402f, [0, 0, 0], { center: true }); sp.rotation.z = a * Math.PI / 3; }
  const culMat = kit.mat(0x46d4ff, { unique: true, emissive: 0x2fb6ff, emissiveIntensity: 0.8 });
  const culverts = [];
  for (const z of [-4.5, -43]) culverts.push(kit.rod(scene, [XE + 70, floorK(1) + 2, z], [X0 + L + 4, floorK(1) + 2, z], 2.4, 0, { material: culMat }));
  for (let x = X0 + L + 10; x < X0 + 2 * L; x += 14) culverts.push(kit.rod(scene, [x, floorK(1) - 0.5, -6], [x, floorK(1) - 0.5, -36], 1.1, 0, { material: culMat }));
  culverts.forEach(c => (c.visible = false));
  const NF = 70, flowIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1.2, 8, 6), kit.mat(0xffffff, { unique: true, emissive: 0x9fe8ff, emissiveIntensity: 1 }), NF); flowIM.frustumCulled = false; scene.add(flowIM); flowIM.visible = false;
  const flowO = new THREE.Object3D();
  const lblNoPump = kit.label(scene, 'NO PUMPS', [X0 + 1.5 * L, topK(2) + 26, LANES[0]], 9); lblNoPump.visible = false;
  // 305 m dimension line on the lane A side wall (chamber 0)
  const dim305 = kit.rod(scene, [X0, topK(0) + 1.5, -44], [X0 + L, topK(0) + 1.5, -44], 0.7, 0, { material: dimRodMat }); dim305.visible = false;
  const dimEnds = [X0, X0 + L].map(x => { const m = kit.box(scene, [0.8, 5, 0.8], 0, [x, topK(0) - 1, -44], { material: dimRodMat }); m.visible = false; return m; });
  const lbl305 = kit.label(scene, '305 m', [X0 + L / 2, topK(0) + 8, -44], 6); lbl305.visible = false;
  const stepLbls = [0, 1, 2].map(k => { const s = kit.label(scene, String(k + 1), [X0 + k * L + L / 2, topK(k) + 22, 0], 24); s.visible = false; return s; });

  // ships in the locks
  const shipA0 = ship(kit, scene, 92, 22, 0x7a2f2f, 11, rng); shipA0.position.set(X0 + L / 2, 0, LANES[0]);
  const shipA1 = ship(kit, scene, 92, 22, 0x2f5a4b, 12, rng); shipA1.position.set(X0 + 1.5 * L, 0, LANES[0]);
  const shipB0 = ship(kit, scene, 92, 22, 0x2f4a6b, 13, rng);
  const shipLake = ship(kit, scene, 92, 22, 0x6b3f2f, 14, rng);
  const shipSea = ship(kit, scene, 92, 22, 0x4a4f6b, 15, rng);
  const shipHero = ship(kit, scene, 92, 22, 0x7a2f2f, 16, rng);
  // the sea lift column (S5)
  const colMat = kit.mat(0x5fb0d8, { unique: true, transparent: true, opacity: 0.75, roughness: 0.3 });
  const column = kit.box(scene, [120, 1, 44], 0, [-700, -2, -140], { material: colMat }); column.geometry.translate(0, 0.5, 0); column.position.y = -2; column.visible = false;
  const seaB = waveWater(scene, P.water, [700, 600], [110, 90], (x, z, t) => 0.3 + 0.8 * (Math.sin(x * 0.12 + t * 3.0 + z * 0.05) * 0.5 + Math.sin(z * 0.2 - t * 2.4 + x * 0.04) * 0.35 + Math.sin((x - z) * 0.3 + t * 4.2) * 0.25));
  seaB.position.set(-800, 0, -140); seaB.visible = false;
  const upArrow = new THREE.Group(); { const c = new THREE.Mesh(new THREE.ConeGeometry(6, 10, 12), arrowMat); c.position.y = 16; const r = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 14, 10), arrowMat); r.position.y = 6; upArrow.add(c, r); } scene.add(upArrow); upArrow.visible = false;
  const nowWhat = kit.bubble(scene, 'Now what?', [0, 0, 0], 6); nowWhat.visible = false;
  // mules for lane B (4 per wall: 2 bow, 2 stern)
  const muleTrack = [[4, 1], [38, -1]];       // z of track, side
  const mules = [];
  for (const [z] of muleTrack) for (const dx of [58, 46, -50, -62]) { const m = mule(kit, scene); mules.push({ m, z, dx, cab: movRod(scene, kit.mat(0x222222), 0.18) }); }
  const lbl60 = kit.label(scene, '60 cm', [0, 0, 0], 3.6); lbl60.visible = false;
  // boats for life
  const tugs = [0xe86a5c, 0xf2c14e, 0x6cc3a0, 0x4f8fd6].map((c, n) => ({ g: tug(kit, scene, c), n }));

  // ---------- set C: new locks with water-saving basins ----------
  const C = new THREE.Group(); scene.add(C);
  const wallMatC = kit.mat(0xe6e1d8, { unique: true });
  const BAS = [];
  for (let k = 0; k < 3; k++) {
    const xa = XC0 + k * LC, top = Math.min(k + 1, 3) * STEP + 3;
    kit.box(C, [LC, top + 14, 10], 0, [xa + LC / 2, -14, ZC + HWC + 5], { material: wallMatC });
    kit.box(C, [LC, top + 14, 14], 0, [xa + LC / 2, -14, ZC - HWC - 7], { material: wallMatC });
    // three basins per chamber, terraced
    for (let j = 0; j < 3; j++) {
      const bx = xa + 8 + j * 39 + 18, bf = k * STEP + (j + 0.4) * STEP / 3;
      kit.box(C, [38, bf + 14, 48], 0, [bx, -14, ZC - HWC - 14 - 24], { material: wallMatC });
      const pool = kit.box(C, [34, 1, 42], 0x55a8cc, [bx, bf, ZC - HWC - 14 - 24], { roughness: 0.3, unique: true }); pool.geometry.translate(0, 0.5, 0);
      kit.box(C, [38, 3.5, 2], 0xd0cbc2, [bx, bf, ZC - HWC - 14 - 1]);
      kit.box(C, [38, 3.5, 2], 0xd0cbc2, [bx, bf, ZC - HWC - 14 - 47]);
      const jet = kit.rod(C, [bx, bf + 0.5, ZC - HWC - 14], [bx, k * STEP + 4, ZC - HWC + 2], 1.3, 0, { material: culMat });
      BAS.push({ k, j, pool, bf, jet });
    }
  }
  for (const zz of [ZC + HWC + 5, ZC - HWC - 7]) kit.box(C, [90, 3 * STEP + 3 + 14, zz > ZC ? 10 : 14], 0, [XC0 + 3 * LC + 45, -14, zz], { material: wallMatC });
  const chC = [0, 1, 2].map(k => { const m = kit.box(C, [LC, 1, 2 * HWC], P.water, [XC0 + k * LC + LC / 2, 0, ZC], { roughness: 0.3, metalness: 0.1, unique: true }); m.castShadow = false; m.geometry.translate(0, 0.5, 0); return m; });
  const setLevelC = (k, y) => { const m = chC[k], f = -13 + k * STEP; m.position.y = f; m.scale.y = Math.max(0.01, y - f); };
  const rollGates = [0, 1, 2, 3].map(g => kit.box(C, [5, (Math.min(g, 2) + 1) * STEP + 16, 2 * HWC + 4], 0x5f6872, [XC0 + g * LC, -13, ZC]));
  const shipC = ship(kit, C, 118, 30, 0x2f4a6b, 17, rng); shipC.position.set(XC0 + 1.5 * LC, 0, ZC);
  const tugC = tug(kit, C, 0xe86a5c);
  const lbl60p = kit.label(scene, '60%', [XC0 + 1.5 * LC, 3 * STEP + 34, ZC - 70], 16); lbl60p.visible = false;
  C.visible = false;

  // ---------- titles + Gus ----------
  const title = kit.label(scene, 'PANAMA CANAL', [-60, 74, 0], 30); title.visible = false;
  const sub = kit.label(scene, 'Gatun Locks · 1914', [-60, 50, 0], 13); sub.visible = false;
  const gus = kit.pigeon(scene, 3.2); gus.visible = false;
  const rope = movRod(scene, kit.mat(0xe9dcc0), 0.22); rope.visible = false;
  const nailed = kit.bubble(scene, 'Nailed it!', [0, 0, 0], 4.2); nailed.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.6); next.visible = false;

  // ---------------- state functions ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const shipAX = t => t < T0(2) ? -770 + 19 * t : Math.min(-330 + 14 * (t - T0(2)), -262);
  const frontA = t => lerp(-440, 440, prog(t, T0(1) + 0.1, D(1) - 0.2, ease.linear));
  const shipBX = t => t < T0(14) ? -250 : lerp(-250, -112, clamp((t - T0(14)) / (T0(17) - T0(14))));
  const laneALevels = t => {
    let l0 = STEP, l1 = 2 * STEP;
    if (t >= T0(9) && t < T0(10)) l0 = STEP * (0.5 + 0.5 * Math.cos((t - T0(9)) * 1.25));
    if (t >= T0(10) && t < T0(12)) l1 = lerp(STEP, 2 * STEP, prog(t, T0(11) + 0.8, D(11) - 1.2, ease.inOut));
    if (t >= T0(12) && t < T0(18)) l1 = STEP;
    if (t >= T0(18)) l1 = lerp(STEP, 2 * STEP, prog(t, T0(18) + 0.2, 5, ease.inOut));
    return [l0, l1, 3 * STEP];
  };

  // ---------------- timeline ----------------
  on(t => {
    const inA = t < T0(4);
    A.visible = inA;
    // focus sun on the active set
    if (inA) focusSun(shipAX(t), AZ);
    else if (t < T0(6)) focusSun(-700, -140);
    else if (t < T0(7)) focusSun(220, 200);
    else if (t < T0(8)) focusSun(440, 60);
    else if (t >= T0(17) && t < T0(18)) focusSun(0, ZC - 30);
    else if (t >= T0(14) && t < T0(17)) focusSun(shipBX(t), 21);
    else focusSun(0, 0);
    setGolden(prog(t, T0(18) - 0.3, 1.6));

    // ----- set A -----
    if (inA) {
      stA.front = t < T0(1) ? -9999 : frontA(t);
      stA.slide = prog(t, T0(3) + 0.3, 1.8, ease.out);
      stA.flood = prog(t, T0(3) + 2.0, 1.4, ease.out);
      const key = stA.front.toFixed(1) + '|' + stA.slide.toFixed(3);
      if (key !== lastA) { terrA.userData.update(); forestA.userData.update(hA, showTreeA); lastA = key; }
      seaA.visible = t < T0(2); if (seaA.visible) seaA.userData.update(t);
      flood.visible = stA.flood > 0; if (flood.visible) flood.userData.update(t);
      const sx = shipAX(t);
      shipA.position.set(sx, t < T0(2) ? 0.25 + Math.sin(t * 1.7) * 0.35 : 0, 0); shipA.rotation.z = t < T0(2) ? Math.sin(t * 1.3) * 0.015 : 0;
      shipA.visible = !(t >= T0(1) && t < T0(2));
      const fr = stA.front;
      shovels.forEach((s, n) => { s.g.visible = t >= T0(1) && t < T0(3) + 3; const fx = t < T0(2) ? fr : 440; s.g.position.set(fx - 14 + s.dx, hA0(fx - 14 + s.dx, s.dz) - 1, s.dz); s.g.rotation.y = -Math.sign(s.dz) * 1.2; s.g.userData.dig(t + n); });
      train.forEach((g, n) => { g.visible = t >= T0(1) && t < T0(2); const x = (t < T0(2) ? fr : 440) - 60 - n * 8 - 18 * ((t * 2) % 1); g.position.set(x, hA0(x, 44) > 0 ? -12 : -12, 26); });
      workersA.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(2); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.set(fr - 50 + x0, -12, p.position.z); p.position.y = -12 + Math.abs(Math.sin(t * 8 + n)) * 0.15; });
      // rocks tumble down the ditch walls into the trench
      rockIM.visible = t >= T0(3);
      if (rockIM.visible) rocks.forEach((r, n) => {
        const k = clamp((t - T0(3) - 0.2 - r.d) / 1.4);
        const z = r.sd * lerp(48, 4 + (n % 5) * 2, ease.in(k)), y = lerp(hA0(r.x, r.sd * 48), -10 + r.s, ease.in(k)) + Math.abs(Math.sin(k * 9)) * 2 * (1 - k);
        rockO.position.set(r.x, y, z); rockO.rotation.set(r.sp + t * 3 * (1 - k), r.sp * 2 + t * 2 * (1 - k), 0); rockO.scale.setScalar(k > 0 ? r.s : 1e-4); rockO.updateMatrix(); rockIM.setMatrixAt(n, rockO.matrix);
      });
      rockIM.instanceMatrix.needsUpdate = true;
      uhoh.position.set(shipAX(t) + 10, 26, 0); showPop(uhoh, t, T0(3) + 2.4, T0(4));
    }

    // ----- set B terrain morphs -----
    stB.kB = prog(t, T0(8) + 0.1, 1.5, ease.inOut);
    stB.kC = prog(t, T0(17) + 0.05, 1.3, ease.inOut);
    stLake.y = lerp(0, LAKE, prog(t, T0(6) + 0.7, 3.2, ease.inOut));
    const keyB = stB.kB.toFixed(3) + '|' + stB.kC.toFixed(3) + '|' + stLake.y.toFixed(2);
    if (!inA && keyB !== lastB) { terrB.userData.update(); forestB.userData.update(hB0, showTreeB); lastB = keyB; }
    if (!inA && lastB === '') { /* ensure initial */ }
    lake.position.y = stLake.y - 0.05; lake.visible = stLake.y > 1.5;
    dam.scale.y = Math.max(0.001, 33 * prog(t, T0(6) + 0.1, 1.2, ease.out)); dam.visible = t >= T0(6);
    spill.visible = false;
    // 26 m dimension
    const dimOn = t >= T0(6) + 1.5 && t < T0(7);
    if (dimOn) {
      const k = prog(t, T0(6) + 1.5, 0.8), x = 140, z = GAPZ + 45;
      setRod(dim26, [x, 0.5, z], [x, LAKE, z], k); setRod(dim26a, [x - 6, 0.5, z], [x + 6, 0.5, z]); setRod(dim26b, [x - 6, LAKE, z], [x + 6, LAKE, z], k > 0.98 ? 1 : 0.001);
    } else [dim26, dim26a, dim26b].forEach(r => (r.visible = false));
    const w26 = at(/^26/) ?? T0(6) + 2.2;
    showPop(lbl26, t, w26, T0(7)); showPop(lblRecord, t, Math.max(w26 + 1.2, T1(6) - 2.2), T0(7));

    // locks rise
    const kL = prog(t, T0(8) + 0.2, 1.6, ease.out);
    locks.visible = t >= T0(8); locks.position.y = lerp(-46, 0, kL);
    const lv = laneALevels(t);
    for (let k = 0; k < 3; k++) { setLevel(0, k, lv[k]); setLevel(1, k, k === 0 ? 0 : (k + 1) * STEP); }
    // gates: lane B gate 0 open while the ship comes in (S14–S16), lane A gate 2 animated in S12–S13
    gates[1][0].forEach(p => p.userData.set(t >= T0(14) && t < T0(18) ? 0 : 1));
    const g2 = gates[0][2];
    const gK = t < T0(12) ? 1 : t < T0(13) ? 0 : prog(t, T0(13) + 0.3, 1.9, ease.inOut);
    g2.forEach(p => { p.userData.set(gK); p.visible = !(t >= T0(12) && t < T0(13)); });
    flatGate.visible = t >= T0(12) && t < T0(13);
    if (flatGate.visible) { flatGate.rotation.y = Math.sin(t * 9) * 0.03; flatGate.scale.x = 1 + 0.6 * Math.max(0, Math.sin(t * 9)); }
    const arrOn = t >= T0(12) + 0.4 && t < T0(14);
    arrows.forEach((a, n) => {
      a.visible = arrOn; if (!arrOn) return;
      const gx = X0 + 2 * L, closed = t < T0(13) ? 0 : gK;
      const dz = a.userData.dz, xv = t < T0(13) ? gx + 10 : gx + HW * Math.tan(ALPHA) * (1 - Math.abs(dz) / HW) + 9;
      a.position.set(xv + 2 * Math.abs(Math.sin(t * 6 + n)), LAKE + 3, LANES[0] + dz);
      kit.popScale(a, t < T0(13) ? prog(t, T0(12) + 0.4 + n * 0.15, 0.4, ease.back) : prog(t, T0(13) + 2.2 + n * 0.12, 0.4, ease.back));
      if (t >= T0(13) && closed < 0.98) a.visible = false;
    });
    showPop(warn, t, T0(12) + 0.6, T0(13));
    showPop(lblSeal, t, T0(13) + 3.4, T0(14));
    // ships in lane A
    shipA0.position.y = lv[0]; shipA1.position.y = lv[1];
    shipA0.visible = shipA1.visible = locks.visible && kL > 0.95;
    // valve + culverts + x-ray
    wheel.rotation.z = t >= T0(10) && t < T0(12) ? (t - T0(10)) * 3 : 0;
    const xr = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.2, 0.6) : 0;
    wallMat.opacity = 1 - 0.75 * xr; wallMat.depthWrite = xr < 0.5;
    const wm = chW[0][1].material; wm.transparent = true; wm.opacity = 1 - 0.5 * xr; wm.depthWrite = xr < 0.5;
    culverts.forEach(c => (c.visible = xr > 0.3)); culMat.emissiveIntensity = 0.6 + 0.5 * Math.sin(t * 8);
    flowIM.visible = xr > 0.3;
    if (flowIM.visible) {
      for (let n = 0; n < NF; n++) {
        const u = ((n / NF) + t * 0.45) % 1, z = n % 2 ? -4.5 : -43, x = lerp(XE + 70, X0 + L + 4, u);
        if (n % 5 === 0) { const cx = X0 + L + 10 + 14 * (n % 7), v = (u * 3) % 1; flowO.position.set(cx, floorK(1) - 0.5, lerp(-6, -36, v)); }
        else flowO.position.set(x, floorK(1) + 2, z);
        flowO.scale.setScalar(1); flowO.updateMatrix(); flowIM.setMatrixAt(n, flowO.matrix);
      }
      flowIM.instanceMatrix.needsUpdate = true;
    }
    showPop(lblNoPump, t, T1(11) - 1.9, T0(12));
    // 305 m dimension
    const d305 = t >= T0(9) + 0.4 && t < T0(10);
    kit.growRod(dim305, d305 ? prog(t, T0(9) + 0.4, 1.0) : 0); dim305.position.x = X0; dimEnds.forEach(m => (m.visible = d305));
    showPop(lbl305, t, at(/^305/) ?? T0(9) + 1.4, T0(10));
    stepLbls.forEach((s, k) => showPop(s, t, T0(8) + 2.6 + k * 0.45, T0(9)));
    // people on the walls
    wallPeople.forEach(w => { w.p.position.x = X0 + w.k * L + 4 + (((w.x0 - X0 - w.k * L - 4) + w.v * t) % (L - 8) + (L - 8)) % (L - 8); });

    // sea lift column (S4–S5)
    const colOn = t >= T0(4) && t < T0(6);
    const lift = prog(t, T0(5) + 0.1, D(5) - 0.1, ease.inOut);
    column.visible = colOn && lift > 0.01; column.scale.y = Math.max(0.01, LAKE * lift + 2);
    shipSea.visible = colOn; shipSea.position.set(-700, 0.3 + LAKE * lift + Math.sin(t * 1.6) * 0.3, -140);
    seaB.visible = colOn; if (colOn) seaB.userData.update(t);
    upArrow.visible = colOn && t > T0(5); upArrow.position.set(-700, LAKE * lift + 26, -165); upArrow.rotation.y = t;
    // lake ship (S7)
    shipLake.visible = t >= T0(6) && t < T0(8);
    shipLake.position.set(400 - 18 * (t - T0(7)), stLake.y + 0.2, 0); shipLake.rotation.y = Math.PI;
    nowWhat.position.set(shipLake.position.x - 20, LAKE + 26, 0); showPop(nowWhat, t, T0(7) + 1.2, T0(8));
    // lane B ship + mules
    const bx = shipBX(t);
    shipB0.visible = t >= T0(8); shipB0.position.set(bx, 0.1, LANES[1]);
    const mOn = t >= T0(8) && kL > 0.95;
    mules.forEach((q, n) => {
      q.m.visible = mOn; const mx = bx + q.dx, y = mx < X0 ? topK(0) : topK(clamp(Math.floor((mx - X0) / L), 0, 2));
      q.m.position.set(mx, y, q.z + LANES[1] - 21); q.m.userData.drum.rotation.x = t * 3;
      const sp = [bx + (q.dx > 0 ? 40 : -38), shipB0.position.y + 3.2, LANES[1] + (q.z < 20 ? -9 : 9)];
      q.cab.visible = mOn; if (mOn) setRod(q.cab, [mx, y + 3.4, q.z + LANES[1] - 21], sp);
    });
    lbl60.position.set(bx + 20, shipB0.position.y + 6, LANES[1] - HW + 1.2);
    showPop(lbl60, t, at(/^60$/) ?? T0(15) + 1.4, T0(16));
    // tugs puttering around the sea approach and the lake
    tugs.forEach(({ g, n }) => { const a = t * 0.12 + n * 1.6; if (n < 2) g.position.set(-560 + Math.cos(a) * 90, 0.2, -10 + Math.sin(a) * 120 * (n ? 1 : -1)); else g.position.set(420 + Math.cos(a) * 70, LAKE + 0.2, -20 + Math.sin(a) * 90); g.rotation.y = -a - (n % 2 ? 0 : Math.PI); g.visible = n < 2 || stLake.y > LAKE - 1; });
    // hero ship climbing in lane A chamber 1 at the end
    shipHero.visible = false;

    // set C
    C.visible = t >= T0(17);
    const kCr = prog(t, T0(17) + 0.1, 1.4, ease.out); C.position.y = lerp(-46, 0, kCr);
    // water dance: chamber 1 drains into the 3 basins (top first), then the rest drains down
    const u = clamp((t - T0(17) - 1.4) / Math.max(1, D(17) - 1.6));
    const basinK = j => clamp((u - (2 - j) * 0.18) / 0.18);
    const fallen = (basinK(2) + basinK(1) + basinK(0)) / 3 * 0.6 + clamp((u - 0.6) / 0.3) * 0.4;
    setLevelC(0, STEP); setLevelC(1, 2 * STEP - STEP * fallen); setLevelC(2, 3 * STEP);
    shipC.position.y = 2 * STEP - STEP * fallen + 0.1; tugC.position.set(XC0 + 1.5 * LC - 72, shipC.position.y, ZC + 4);
    BAS.forEach(b => {
      const full = b.k === 1 ? basinK(b.j) * 3.2 : 1.6;
      b.pool.position.y = b.bf + 0.2; b.pool.scale.y = Math.max(0.01, full);
      b.jet.visible = b.k === 1 && basinK(b.j) > 0 && basinK(b.j) < 1; culMat.emissiveIntensity = Math.max(culMat.emissiveIntensity, 0.6);
    });
    showPop(lbl60p, t, atLast(/^60/) ?? T0(17) + 4.4, T0(18));

    // titles
    showPop(title, t, T0(18) + 0.6, T0(19) - 0.3); showPop(sub, t, T0(18) + 1.1, T0(19) - 0.3);

    // Gus: S16 tows the ship (rope from beak to bow), S19 lands on a mule
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const bow = [bx + 52, shipB0.position.y + 4, LANES[1]];
      const k = prog(t, T0(16), 0.8, ease.out), heave = Math.sin(t * 6) * 0.5;
      gus.position.set(bow[0] + lerp(30, 14, k) + heave, bow[1] + lerp(14, 6, k), bow[2] + 1); gus.rotation.set(0, 0, 0.35 + 0.1 * Math.sin(t * 6)); gus.userData.flap(t * 1.4, true);
      const beak = gus.localToWorld(new THREE.Vector3(0.98, 1.17, 0));
      rope.visible = k > 0.5; if (rope.visible) setRod(rope, bow, [beak.x, beak.y, beak.z]);
      nailed.position.set(gus.position.x + 1, gus.position.y + 6, gus.position.z); showPop(nailed, t, T1(16) - 1.6, T0(17));
    } else { rope.visible = false; nailed.visible = false; }
    const tm = mules[1].m.position;
    if (t >= T0(19) - 0.1) {
      gOn = true; const k = prog(t, T0(19) - 0.1, 1.3, ease.out);
      gus.position.set(tm.x + lerp(-24, 0, k), tm.y + 4.6 + lerp(18, 0, k), tm.z + lerp(16, 0, k)); gus.rotation.set(0, -0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    next.position.set(tm.x + 1, tm.y + 10, tm.z); showPop(next, t, T0(19) + 1.1, 1e9);
  });

  // ---------------- word lookups ----------------
  const W = words || [];
  function at(re) { return (W.find(w => re.test(w.w)) || {}).s; }
  function atLast(re) { const m = W.filter(w => re.test(w.w)); return m.length ? m[m.length - 1].s : undefined; }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.15, drift: 0.3 }));
  const a = (x, y, z) => [x, y, z + AZ];
  // S0: hook — slide along the hull of a ship heading for the jungle ridge
  dir.follow(0, (t, u) => { const sx = shipAX(t), rx = lerp(-95, 38, u); return { pos: a(sx + rx, lerp(6, 12, u) + Math.sin(t * 2.2) * 0.8, lerp(17, 20, u)), look: a(sx + rx + 60, lerp(10, 22, u), -6) }; });
  // S1: fly along the dig front
  const ridgeY = x => 3 + 105 * Math.exp(-Math.pow(x / 210, 2)) + 30;
  dir.follow(T0(1), (t, u) => { const f = frontA(t); return { pos: a(f - 70, Math.max(ridgeY(f - 70), ridgeY(f)) + 95, lerp(95, 75, u)), look: a(f + 15, 0, 0) }; });
  // S2–S3: push in on the ditch wall, the slide comes down, the river floods
  dir.follow(T0(2), (t, u) => { const sx = shipAX(t); return { pos: a(sx + lerp(-90, 5, u), lerp(30, 34, u), lerp(-8, 8, u)), look: a(sx + lerp(60, 120, u), 4, 0) }; });
  // S4–S5: rise with the ship on its water column, plateau behind
  dir.add({ t0: T0(4), from: { pos: [-760, 5, -95], look: [-690, 8, -140] }, to: { pos: [-740, 48, -88], look: [-690, 30, -140] }, push: 0.05, drift: 0.9 });
  // S6: the dam rises, the lake fills
  dir.add({ t0: T0(6), orbit: { center: [215, 0, 250], radius: 175, radius2: 140, height: 95, height2: 70, a0: -1.35, a1: 0.1, lookY: 18 }, push: 0 });
  // S7: behind the lake ship, the sea far below
  dir.follow(T0(7), (t, u) => { const s = shipLake.position, an = lerp(0.2, 1.5, u), r = lerp(70, 48, u); return { pos: [s.x + Math.cos(an) * r, LAKE + lerp(22, 15, u), s.z + Math.sin(an) * r], look: [s.x - 50, LAKE + 4, s.z] }; });
  // S8: the lock flight rises out of the hill
  dir.add({ t0: T0(8), from: { pos: [-130, 80, 200], look: [0, 10, 0] }, to: { pos: [40, 78, 215], look: [5, 14, 0] }, push: 0, drift: 0.3 });
  // S9: along chamber 1 (lane A), 305 m line
  dir.add({ t0: T0(9), from: { pos: [X0 - 50, 24, -78], look: [X0 + 40, 6, -30] }, to: { pos: [X0 + 85, 24, -82], look: [X0 + 40, 6, -24] }, push: 0, drift: 0.2 });
  // S10–S11: valve close-up, pull back into the x-ray
  dir.add({ t0: T0(10), from: { pos: [valveX + 16, topK(1) + 9, valveZ - 14], look: [valveX, topK(1) + 4, valveZ - 2] }, to: { pos: [X0 + L - 30, 100, -125], look: [X0 + 1.4 * L, 2, -24] }, ease: ease.inOut, push: 0, drift: 0.25 });
  // S12–S13: the gate between chambers 2 and 3
  const GX = X0 + 2 * L;
  dir.add({ t0: T0(12), from: { pos: [GX - 62, 46, -70], look: [GX + 6, 18, LANES[0]] }, to: { pos: [GX - 38, 50, -40], look: [GX + 8, 16, LANES[0]] }, push: 0.05, drift: 0.4 });
  // S14–S15: along the mule rails with the ship coming in
  dir.follow(T0(14), (t, u) => { const bx = shipBX(t); return { pos: [bx + lerp(95, 40, u), topK(0) + lerp(10, 8, u), lerp(-2, 2, u)], look: [bx - 10, 5, 21] }; });
  // S16: Gus towing
  dir.follow(T0(16), (t, u) => { const g = gus.position; return { pos: [g.x + lerp(16, 10, u), g.y + lerp(3, 1.5, u), g.z + lerp(15, 11, u)], look: [g.x - 9, g.y - 2, g.z - 1] }; });
  // S17: orbit the new locks + basins
  dir.add({ t0: T0(17), orbit: { center: [XC0 + 1.5 * LC, 4, ZC - 30], radius: 210, radius2: 165, height: 105, height2: 80, a0: 2.75, a1: 3.45, lookY: 8 }, push: 0 });
  // S18–S19: golden hero from the sea approach, ending close on Gus on a mule
  dir.follow(T0(18), (t, u) => {
    const m = mules[1].m.position, k = ease.inOut(u);
    const p0 = [-290, 60, 130], p1 = [m.x - 18, m.y + 8, m.z + 20];
    const l0 = [20, 18, 0], l1 = [m.x, m.y + 5, m.z];
    return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], ease.inOut(clamp(u * 1.15)))) };
  });

  // punches on punchlines + numbers
  dir.punch([T0(2), T0(4), T0(10), T0(14), at(/^26/), at(/^305/), at(/^60$/), atLast(/^60/), T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^26/), at(/^305/), at(/^60$/), atLast(/^60/), T0(18) + 0.6, T0(7) + 1.2, T1(16) - 1.6, T1(11) - 1.9, T0(19) + 1.1].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.4, type: 'thud' }, { t: T0(8) + 1.6, type: 'thud' }, { t: T0(13) + 2.2, type: 'thud' }, { t: T0(10), type: 'ding' }, { t: T0(13) + 3.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
