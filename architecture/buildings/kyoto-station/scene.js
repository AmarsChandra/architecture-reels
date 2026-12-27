// Kyoto Station: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east-west along the station (east = +x), z = north (+z, city side) / south (-z, tracks). Metres.
import { withFollow, screenPlace, toScreen, setRod, unitRod, facadeTex, texMat, block, inst, counterLabel } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  scene.fog.near = 420; scene.fog.far = 1700;

  // ---------------- dimensions ----------------
  const L2 = 235, H = 60, DZ = 35;           // station: 470 m long, ~60 m tall, 70 m deep
  const AX = 25;                             // atrium half width (x -25..25)
  const SX0 = -AX, SX1 = -95, SY0 = 12, SY1 = 47, NS = 171, SW = 13;   // grand staircase
  const TR = (SX0 - SX1) / NS, RH = (SY1 - SY0) / NS;
  const stepTop = k => SY0 + (k + 1) * RH;
  const stairY = x => SY0 + clamp((SX0 - x) / (SX0 - SX1)) * (SY1 - SY0);
  const roofY = x => 52 + (x + AX) / (2 * AX) * 6;    // sloped Matrix roof, 52 m (west) -> 58 m (east)
  const ST = 40;                             // street (north-south avenue) centre x

  // ---------------- ground, roads, plaza ----------------
  kit.plane(scene, [4000, 4000], P.ground, [0, -0.05, 0]);
  const road = (w, d, x, z) => kit.box(scene, [w, 0.12, d], 0x4a4f55, [x, 0, z]);
  road(1600, 16, 0, 95); road(14, 1200, ST, 700);
  for (let x = -760; x < 760; x += 9) kit.box(scene, [4, 0.14, 0.35], 0xf4f1ea, [x, 0, 95]);
  for (let z = 105; z < 1300; z += 9) kit.box(scene, [0.35, 0.14, 4], 0xf4f1ea, [ST, 0, z]);
  kit.box(scene, [500, 0.2, 52], 0xd9d4cb, [0, -0.08, 61]);            // station plaza
  for (let x = -230; x < 240; x += 12) kit.box(scene, [10, 0.22, 0.3], 0xbab2a4, [x, 0, 61]);
  kit.box(scene, [600, 0.25, 70], 0x9b958b, [0, -0.1, -75]);           // track bed
  const tracksZ = [-50, -60, -70, -80, -90, -100];
  for (const z of tracksZ) for (const dz of [-0.75, 0.75]) kit.box(scene, [1400, 0.25, 0.15], 0x6d6f73, [0, 0.1, z + dz]);
  for (let x = -600; x < 600; x += 3) kit.box(scene, [0.4, 0.12, 6 * 10 + 4], 0x7a6a58, [x, 0, -75]);
  for (const z of [-55, -75, -95]) kit.box(scene, [300, 1.0, 5], 0xcfc8bc, [-20, 0, z]);   // platforms
  for (const z of [-55, -75, -95]) for (let x = -160; x < 130; x += 14) kit.box(scene, [0.4, 4.5, 0.4], 0x9aa0a6, [x, 1, z]);
  for (const z of [-55, -75, -95]) kit.box(scene, [300, 0.4, 6.5], 0x5d6670, [-20, 5.5, z]);

  // ---------------- old-city fabric: low blocks, a pagoda and a temple hall ----------------
  const solids = [];
  const temple = { x: -170, z: 175 }, hall = { x: -215, z: 210 };
  const okCity = (x, z) => !(Math.abs(x - ST) < 20) && Math.hypot(x - temple.x, z - temple.z) > 30 && Math.hypot(x - hall.x, z - hall.z) > 38;
  const cityCols = [0xd8cfc0, 0xc7bba8, 0xbfc5cb, 0xe1d9cb, 0xb3a996];
  function lowCity([x0, z0, x1, z1], seed, cell = 16, minH = 5, maxH = 18, fill = 0.85) {
    const r = rng(seed), g = new THREE.Group(); scene.add(g);
    for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
      if (r() > fill || !okCity(x + cell / 2, z + cell / 2)) continue;
      const w = cell * (0.55 + r() * 0.3), d = cell * (0.55 + r() * 0.3), h = minH + Math.pow(r(), 2.4) * (maxH - minH);
      const m = kit.box(g, [w, h, d], cityCols[Math.floor(r() * cityCols.length)], [x + cell / 2, 0, z + cell / 2]);
      if (r() < 0.45) { const rf = new THREE.Mesh(roofGeo, kit.mat(0x4f5459)); rf.scale.set(w + 1, 2.2, d + 1); rf.position.set(x + cell / 2, h, z + cell / 2); rf.castShadow = true; g.add(rf); }
      solids.push(m);
    }
    return g;
  }
  // gable roof prism (unit), ridge along x
  const roofGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1); roofGeo.rotateZ(Math.PI / 2); roofGeo.rotateX(Math.PI / 6);
  { const p = roofGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) + 0.25) * 1.333); roofGeo.computeVertexNormals(); }
  lowCity([-760, 112, ST - 24, 760], 11); lowCity([ST + 24, 112, 760, 760], 12);
  lowCity([-760, -560, 760, -122], 13, 18, 6, 24);
  lowCity([-760, -40, -258, 85], 14); lowCity([258, -40, 760, 85], 15);

  // machiya townhouses lining the avenue (the hook street)
  const woodCols = [0x6b4a33, 0x5a3e2b, 0x7a5638, 0x4e3a2c], rH = rng(41);
  for (const s of [-1, 1]) for (let z = 112; z < 760;) {
    const w = 7 + rH() * 4, h = 5 + rH() * 3.5, d = 12, x = ST + s * (11 + d / 2);
    const m = kit.box(scene, [d, h, w - 0.6], woodCols[Math.floor(rH() * 4)], [x, 0, z + w / 2]); solids.push(m);
    kit.box(scene, [0.3, h * 0.45, w - 1.6], 0xe9dcc0, [x - s * (d / 2 + 0.1), 0.6, z + w / 2]);         // paper screens
    const rf = new THREE.Mesh(roofGeo, kit.mat(0x3e4247)); rf.rotation.y = Math.PI / 2; rf.scale.set(w + 0.4, 2.4, d + 1.6); rf.position.set(x, h, z + w / 2); rf.castShadow = true; scene.add(rf);
    kit.box(scene, [1.4, 0.25, w - 0.6], 0x3e4247, [x - s * (d / 2 + 0.6), h * 0.55, z + w / 2]);        // eave
    if (rH() < 0.35) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 8), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 })); l.position.set(x - s * (d / 2 + 1.0), h * 0.55 - 0.8, z + w / 2); scene.add(l); }
    z += w;
  }
  // utility poles + wires along the avenue
  for (const s of [-1, 1]) {
    let prev = null;
    for (let z = 110; z < 760; z += 17) {
      const x = ST + s * 8.2; kit.box(scene, [0.45, 10, 0.45], 0x8d8a84, [x, 0, z]); kit.box(scene, [2.6, 0.25, 0.25], 0x8d8a84, [x, 9.2, z]);
      if (prev) for (const dx of [-1.1, 0, 1.1]) kit.rod(scene, [prev[0] + dx, 9.3, prev[1]], [x + dx, 9.3, z], 0.04, 0x2b2f33);
      prev = [x, z];
    }
  }
  // pagoda (five roofs)
  const pagoda = new THREE.Group(); pagoda.position.set(temple.x, 0, temple.z); scene.add(pagoda);
  kit.box(pagoda, [14, 1.5, 14], 0xcfc6b5, [0, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const y = 1.5 + i * 9.2, w = 10 - i * 1.1;
    kit.box(pagoda, [w, 6.5, w], 0x8a3b2a, [0, y, 0]);
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.45, w * 1.05, 2.4, 4, 1), kit.mat(0x34383d)); rf.rotation.y = Math.PI / 4; rf.position.y = y + 6.5 + 1.2; rf.castShadow = true; pagoda.add(rf);
  }
  kit.box(pagoda, [0.6, 9, 0.6], 0xc9a227, [0, 50, 0]);
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.15, 5, 12), kit.mat(0xc9a227)); r.rotation.x = Math.PI / 2; r.position.y = 51 + i * 1.2; pagoda.add(r); }
  const hallG = new THREE.Group(); hallG.position.set(hall.x, 0, hall.z); scene.add(hallG);
  kit.box(hallG, [44, 2, 30], 0xcfc6b5, [0, 0, 0]); kit.box(hallG, [36, 11, 22], 0x8a3b2a, [0, 2, 0]);
  { const rf = new THREE.Mesh(new THREE.CylinderGeometry(12, 30, 10, 4, 1), kit.mat(0x34383d)); rf.rotation.y = Math.PI / 4; rf.scale.set(1.15, 1, 0.75); rf.position.y = 18; rf.castShadow = true; hallG.add(rf); }
  for (let x = -16; x <= 16; x += 4) kit.box(hallG, [0.8, 11, 0.8], 0x5a2a1e, [x, 2, 11.5]);
  const rT = rng(5);
  for (let n = 0; n < 40; n++) { const a = rT() * Math.PI * 2, r = 24 + rT() * 26; kit.tree(scene, [temple.x - 20 + Math.cos(a) * r, 0, temple.z + 15 + Math.sin(a) * r], 1.6 + rT()); }
  for (let x = -230; x < 240; x += 14) kit.tree(scene, [x, 0, 86], 1.2 + rT() * 0.4);

  // ---------------- moving traffic, people, trains ----------------
  const cars = [];
  for (let n = 0; n < 40; n++) { const d = n % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], d > 0 ? Math.PI / 2 : -Math.PI / 2); cars.push({ c, x: ST + (d > 0 ? -3.5 : 3.5), v: d * -(9 + (n % 5) * 1.5), z0: (n * 47) % 640 }); }
  const buses = [];
  for (let n = 0; n < 4; n++) { const g = new THREE.Group(); kit.box(g, [3, 3.2, 11], [0x4f8fd6, 0x6cc3a0, 0xf2c14e, 0xe86a5c][n], [0, 0.4, 0]); kit.box(g, [3.05, 1.0, 10], 0x2d3a46, [0, 2.0, 0]); scene.add(g); buses.push({ g, x: ST + (n % 2 ? 3.5 : -3.5), v: (n % 2 ? 1 : -1) * 7, z0: n * 160 }); }
  const xcars = [];
  for (let n = 0; n < 30; n++) { const d = n % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length], d > 0 ? 0 : Math.PI); xcars.push({ c, z: 95 + (d > 0 ? 4 : -4), v: d * (10 + (n % 4) * 2), x0: (n * 61) % 1200 }); }
  on(t => {
    cars.forEach(o => { const z = 100 + (((o.z0 + o.v * t) % 640) + 640) % 640; o.c.position.set(o.x, 0, z); });
    buses.forEach(o => { const z = 100 + (((o.z0 + o.v * t) % 640) + 640) % 640; o.g.position.set(o.x, 0, z); });
    xcars.forEach(o => { const x = -600 + (((o.x0 + o.v * t) % 1200) + 1200) % 1200; o.c.position.set(x, 0, o.z); });
  });
  const walkers = [];
  for (let n = 0; n < 110; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x: ST + (n % 2 ? 1 : -1) * (5.6 + (n % 3) * 0.5), v: (n % 3 ? 1 : -1) * (1.2 + (n % 4) * 0.3), z0: (n * 37) % 640 });
  on(t => walkers.forEach((w, n) => { const z = 100 + (((w.z0 + w.v * t) % 640) + 640) % 640; w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + n)) * 0.06, z); }));
  // plaza crowd milling + parked buses
  const plaza = [];
  for (let n = 0; n < 70; n++) plaza.push({ p: kit.person(scene, [0, 0, 0]), x0: -200 + (n * 53) % 400, z: 40 + (n * 13) % 40, v: (n % 2 ? 1 : -1) * (0.8 + (n % 5) * 0.25) });
  on(t => plaza.forEach((o, n) => { const x = -200 + (((o.x0 + 200 + o.v * t) % 400) + 400) % 400; o.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.05, o.z); }));
  for (let n = 0; n < 8; n++) kit.box(scene, [11, 3.2, 3], [0x4f8fd6, 0x6cc3a0][n % 2], [-140 + n * 15 + (n > 3 ? 160 : 0), 0.4, 70]);
  // trains
  const trains = [];
  tracksZ.forEach((z, n) => {
    const g = new THREE.Group(); scene.add(g);
    for (let c = 0; c < 10; c++) { kit.box(g, [23, 3.6, 3.2], 0xf2f4f5, [c * 24, 0.5, 0]); kit.box(g, [23.1, 0.5, 3.25], n % 2 ? 0x2f63b8 : 0x3f9a6b, [c * 24, 1.6, 0]); kit.box(g, [21, 0.9, 3.3], 0x2d3a46, [c * 24, 2.4, 0]); }
    trains.push({ g, z, v: (n % 2 ? 1 : -1) * (14 + n * 3), x0: n * 230 });
  });
  on(t => trains.forEach(o => { const x = -900 + (((o.x0 + o.v * t) % 1800) + 1800) % 1800; o.g.position.set(x, 0, o.z); }));

  // ---------------- textures ----------------
  const fac = facadeTex({ bays: 4, floors: 4, wall: '#cfd5da', glass: '#5b7a96', glass2: '#7c9ab3', seed: 3 });
  const facB = facadeTex({ bays: 6, floors: 3, wall: '#dcd8d0', glass: '#61788b', glass2: '#8aa0ae', seed: 9 });

  // ---------------- S1-S4 the naive tower (pivots on its east foot and falls east) ----------------
  const pivot = new THREE.Group(); pivot.position.set(-L2, 0, 0); scene.add(pivot);
  const towerBody = block(pivot, kit, [H, 470, 2 * DZ], [-H / 2, 0, 0], fac, { bay: 15, story: 16 });
  towerBody.userData.bs = 1;
  const towerRed = new THREE.Mesh(new THREE.BoxGeometry(H + 1.5, 470 - 31, 2 * DZ + 1.5), kit.mat(0xff3b30, { transparent: true, opacity: 0.5, unique: true, emissive: 0xff3b30, emissiveIntensity: 0.5 }));
  towerRed.position.set(-H / 2, 31 + (470 - 31) / 2, 0); pivot.add(towerRed);
  const towerBands = [];
  [[0xe86a5c, 0], [0x4f8fd6, 1], [0xf2c14e, 2]].forEach(([c, i]) => { const m = kit.box(pivot, [H + 0.8, 3, 2 * DZ + 0.8], c, [-H / 2, 20 + i * 60, 0]); towerBands.push(m); });
  // dust puffs on landing
  const dustMat = kit.mat(0xf3eee4, { transparent: true, opacity: 0.8, unique: true });
  const dust = []; const rD = rng(77);
  for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), dustMat); m.userData = { x: -L2 + rD() * 2 * L2, z: (rD() < 0.5 ? -1 : 1) * (DZ + rD() * 6), s: 4 + rD() * 6, dz: (rD() - 0.5) * 2 }; scene.add(m); dust.push(m); }
  // 31 m height plane
  const limitPlane = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  limitPlane.rotation.x = -Math.PI / 2; limitPlane.position.y = 31; scene.add(limitPlane);
  const limitGrid = new THREE.GridHelper(1400, 70, 0xffc400, 0xffc400); limitGrid.position.y = 31.05; limitGrid.material.transparent = true; limitGrid.material.opacity = 0.55; scene.add(limitGrid);

  // ---------------- the station (final massing) ----------------
  const slabFull = block(scene, kit, [2 * L2, H, 2 * DZ], [0, 0, 0], fac, { bay: 15, story: 16 });   // plain slab right after landing
  const station = new THREE.Group(); scene.add(station);
  const west = new THREE.Group(), east = new THREE.Group(); station.add(west, east);
  const wA = block(west, kit, [65, H, 2 * DZ], [-L2 + 32.5, 0, 0], fac, { bay: 15, story: 16 });
  const wB = block(west, kit, [75, SY1, 2 * DZ], [-132.5, 0, 0], facB, { bay: 15, story: 15 });
  const wN = block(west, kit, [70, 52, DZ - SW], [-60, 0, (DZ + SW) / 2], facB, { bay: 14, story: 15 });
  const wS = block(west, kit, [70, 52, DZ - SW], [-60, 0, -(DZ + SW) / 2], facB, { bay: 14, story: 15 });
  const eA = block(east, kit, [L2 - AX, H, 2 * DZ], [(L2 + AX) / 2, 0, 0], fac, { bay: 15, story: 16 });
  [wA, wB, wN, wS, eA].forEach(m => (m.userData.solid = true));
  for (let x = 40; x < 220; x += 26) kit.box(east, [9, 3, 7], 0x9aa0a6, [x, H, -12 + (x % 3) * 8]);
  // hotel / theater stripe accents on the east block's north face
  for (let x = 30; x < 230; x += 5) kit.box(east, [0.5, H - 4, 0.6], 0xe7ebee, [x, 2, DZ + 0.3]);
  const filler = block(scene, kit, [SX0 - SX1, 52, 2 * SW], [(SX0 + SX1) / 2, 0, 0], facB, { bay: 14, story: 15 });
  const middle = block(scene, kit, [2 * AX, H, 2 * DZ], [0, 0, 0], fac, { bay: 15, story: 16 });
  // roof garden on the west terrace
  kit.box(west, [73, 0.4, 2 * DZ - 2], 0x86c26a, [-132.5, SY1, 0]);
  for (let x = -166; x < -100; x += 7) for (let z = -28; z <= 28; z += 9) if ((x + z) % 2 === 0 || Math.abs(z) > 20) kit.tree(west, [x, SY1 + 0.4, z + ((x * 7) % 3)], 1.3);
  kit.box(west, [75, 1.1, 0.3], 0xe9edf0, [-132.5, SY1, DZ - 0.2]);
  { const r = rng(23), fc = [0xff7fa8, 0xffd23f, 0xffffff, 0xe8402f, 0xb57cff];
    for (let n = 0; n < 160; n++) kit.box(west, [0.25 + r() * 0.2, 0.25 + r() * 0.3, 0.25 + r() * 0.2], fc[n % 5], [-160 + r() * 60, SY1 + 0.4, 18 + r() * 8]);
    for (let x = -158; x < -100; x += 6) { kit.box(west, [2.4, 0.5, 0.7], 0x8a6a4a, [x, SY1 + 0.8, 24]); kit.box(west, [2.4, 0.7, 0.15], 0x8a6a4a, [x, SY1 + 1.3, 23.7]); }
    for (let x = -162; x < -98; x += 4.5) kit.tree(west, [x + r() * 2, SY1 + 0.4, 30 + r() * 2], 0.7 + r() * 0.3); }
  // concourse floor + 4F plaza deck at the staircase foot
  kit.box(scene, [2 * AX, 0.25, 2 * DZ + 6], 0xe4ddd0, [0, 0, 0]);
  const deck = kit.box(scene, [13, 1, 2 * SW], 0xd8d2c6, [SX0 + 6.5, SY0 - 1, 0]);
  for (const z of [-10, 0, 10]) kit.box(scene, [1, SY0 - 1, 1], 0xbfc3c4, [SX0 + 11, 0, z]);
  // ledges on both sides of the atrium (S11)
  kit.box(scene, [3, 0.6, 18], 0xe9edf0, [-AX - 1.5 + 3, 40, 24]); kit.box(scene, [3, 0.6, 18], 0xe9edf0, [AX - 1.5, 40, 24]);
  const ledgeL = [], ledgeR = [];
  for (let n = 0; n < 5; n++) { ledgeL.push(kit.person(scene, [-AX + 2.2, 40.3, 17 + n * 3.2])); ledgeR.push(kit.person(scene, [AX - 2.2, 40.3, 17 + n * 3.2])); }

  // ---------------- grand staircase (instanced steps) + LED risers ----------------
  const stepMat = kit.mat(0xd9d2c4, { unique: true });
  const steps = inst(scene, new THREE.BoxGeometry(1, 1, 1), stepMat, NS);
  const _o = new THREE.Object3D();
  let stepsK = -1;
  const setSteps = n => {
    if (n === stepsK) return; stepsK = n;
    for (let k = 0; k < NS; k++) {
      const top = stepTop(k), on_ = k < n;
      _o.rotation.set(0, 0, 0); _o.position.set(SX0 - (k + 0.5) * TR, on_ ? top / 2 : -50, 0); _o.scale.set(TR + 0.02, on_ ? top : 0.01, 2 * SW); _o.updateMatrix(); steps.setMatrixAt(k, _o.matrix);
    }
    steps.instanceMatrix.needsUpdate = true;
  };
  const NCOL = 16, LK0 = 23, LK1 = 148;                    // 125 lit steps
  const NL = (LK1 - LK0) * NCOL;
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const leds = inst(scene, new THREE.PlaneGeometry(1, 1), ledMat, NL, false); leds.receiveShadow = false;
  for (let k = LK0, n = 0; k < LK1; k++) for (let c = 0; c < NCOL; c++, n++) {
    const zc = -SW + (c + 0.5) * (2 * SW / NCOL);
    _o.position.set(SX0 - k * TR + 0.03, SY0 + (k + 0.5) * RH, zc); _o.rotation.set(0, Math.PI / 2, 0); _o.scale.set(2 * SW / NCOL - 0.12, RH * 0.8, 1); _o.updateMatrix(); leds.setMatrixAt(n, _o.matrix);
    leds.setColorAt(n, new THREE.Color(0x222222));
  }
  const hsl = new THREE.Color();
  const heart = (u, v) => { const x = u * 1.25, y = v * 1.25 + 0.25; return Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y < 0; };
  const ledColor = (k, c, t) => {
    const a = T0(16), b = T0(17);
    if (t < 0) return hsl.setRGB(0.42, 0.40, 0.37);
    const kk = k - LK0, row = kk / (LK1 - LK0);
    const on_ = clamp((t - a - 0.2) * 1.4 - row * 1.2);          // sweep switches on bottom -> top
    if (on_ <= 0) return hsl.setRGB(0.12, 0.12, 0.13);
    if (t < b) {
      const hue = ((kk / 38 - (t - a) * 0.7) % 1 + 1) % 1, band = 0.55 + 0.45 * Math.sin((kk / 6 - (t - a) * 5));
      hsl.setHSL(hue, 0.95, 0.35 + 0.25 * band);
      if (on_ < 1) hsl.lerp(new THREE.Color(1, 1, 1), 1 - on_);
      return hsl;
    }
    // pictures: a pink field with a white heart and petals drifting up the stairs
    const sc = (t - b) * 22, u = (c - (NCOL - 1) / 2) / 7, v = ((kk - sc) % 60 + 60) % 60 / 12 - 2.5;
    if (heart(u, -v)) return hsl.setRGB(1, 0.15, 0.35);
    const pet = Math.sin(c * 12.9898 + Math.floor((kk - sc * 0.6) / 3) * 78.233) * 43758.5453;
    if ((pet - Math.floor(pet)) > 0.9) return hsl.setRGB(1, 1, 1);
    return hsl.setHSL(0.93, 0.8, 0.62 + 0.1 * Math.sin(kk / 5 - t * 3));
  };
  let ledT = -1;
  const setLeds = t => {
    if (Math.abs(t - ledT) < 1e-4) return; ledT = t;
    for (let k = LK0, n = 0; k < LK1; k++) for (let c = 0; c < NCOL; c++, n++) leds.setColorAt(n, ledColor(k, c, t));
    leds.instanceColor.needsUpdate = true;
  };
  // climbers (S14-S15) and the seated audience (S16-S17)
  const climbers = [];
  for (let n = 0; n < 34; n++) climbers.push({ p: kit.person(scene, [0, 0, 0]), z: (n % 2 ? 1 : -1) * (3 + (n * 7) % 9), s0: (n * 29) % 70, v: 0.9 + (n % 4) * 0.2 });
  const seated = [];
  { const r = rng(9); for (let k = 26; k < 150; k += 5) for (let n = 0; n < 4; n++) { if (r() < 0.25) continue; const p = kit.person(scene, [SX0 - (k + 0.5) * TR, stepTop(k) - 0.35, -SW + 1 + r() * (2 * SW - 2)], 0.82); seated.push(p); } }

  // ---------------- Matrix roof (S10) ----------------
  const roofG = new THREE.Group(); scene.add(roofG);
  const steel = kit.mat(0x8e959c, { unique: true, metalness: 0.4, roughness: 0.5 });
  const beams = [];
  for (let x = -AX; x <= AX + 0.01; x += 5) {           // beams along z (cross the atrium width-wise)
    const y = roofY(x); const m = kit.box(roofG, [0.7, 0.9, 2 * DZ + 2], 0, [x, y, 0], { material: steel, center: true }); beams.push(m);
    const m2 = kit.box(roofG, [0.5, 0.5, 2 * DZ + 2], 0, [x, y - 2.6, 0], { material: steel, center: true }); beams.push(m2);
  }
  for (let z = -DZ; z <= DZ + 0.01; z += 5) {           // beams along x (follow the slope)
    const r = kit.rod(roofG, [-AX, roofY(-AX), z], [AX, roofY(AX), z], 0.35, 0, { material: steel }); beams.push(r);
    for (let x = -AX; x < AX; x += 5) { const d = kit.rod(roofG, [x, roofY(x) - 2.6, z], [x + 5, roofY(x + 5), z], 0.16, 0, { material: steel }); beams.push(d); }
  }
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe0f2, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const roofGlass = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(2 * AX, 6), 2 * DZ + 2), glassMat);
  roofGlass.rotation.set(-Math.PI / 2, Math.atan2(6, 2 * AX), 0, 'YXZ'); roofGlass.rotation.set(-Math.PI / 2 + 0, 0, 0); roofGlass.position.set(0, 55.5, 0);
  roofGlass.rotation.y = 0; roofGlass.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), Math.atan2(6, 2 * AX)); roofG.add(roofGlass);

  // ---------------- skyway (S12) ----------------
  const sky = new THREE.Group(); sky.position.set(-AX, 45, -22); scene.add(sky);
  const skyIn = new THREE.Group(); sky.add(skyIn);
  kit.box(skyIn, [2 * AX, 0.5, 4], 0x9aa3ab, [AX, -0.25, 0]);
  const skyGlassM = new THREE.MeshStandardMaterial({ color: 0xcfe6f3, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  kit.box(skyIn, [2 * AX, 3, 0.1], 0, [AX, 0, 2], { material: skyGlassM }); kit.box(skyIn, [2 * AX, 3, 0.1], 0, [AX, 0, -2], { material: skyGlassM });
  kit.box(skyIn, [2 * AX, 0.3, 4.2], 0xe9edf0, [AX, 3, 0]);
  for (let x = 0; x <= 2 * AX; x += 2.5) for (const z of [-2, 2]) kit.box(skyIn, [0.2, 3, 0.2], 0xe9edf0, [x, 0, z]);
  const skyPeople = []; for (let n = 0; n < 10; n++) skyPeople.push({ p: kit.person(scene, [0, 0, 0]), s0: n * 5, v: n % 2 ? 1.6 : -1.6, z: n % 2 ? 0.8 : -0.8 });

  // ---------------- S6 eight 60x60 squares; S5 dimension bars ----------------
  const yel = kit.mat(0xffc94a, { emissive: 0xffa400, emissiveIntensity: 0.6, unique: true });
  const squares = [];
  for (let k = 0; k < 8; k++) {
    const g = new THREE.Group(); g.position.set(-L2 + H * k + H / 2, H / 2, DZ + 1.5); scene.add(g);
    for (const [w, h, x, y] of [[H, 4, 0, H / 2 - 2], [H, 4, 0, -H / 2 + 2], [4, H, H / 2 - 2, 0], [4, H, -H / 2 + 2, 0]]) kit.box(g, [w - 2, h, 0.8], 0, [x, y - h / 2, 0], { material: yel });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(H - 8, H - 8), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffb02e : 0xffe066, transparent: true, opacity: 0.45, depthWrite: false })); g.add(pm);
    g.visible = false; squares.push(g);
  }
  const dimG = new THREE.Group(); scene.add(dimG);
  const dimH = unitRod(dimG, 0.9, yel); setRod(dimH, V3(L2 + 6, 0, DZ + 4), V3(L2 + 6, H, DZ + 4));
  const dimL = unitRod(dimG, 0.9, yel);

  // ---------------- S7-S8 programme blocks ----------------
  const prog3 = [
    { c: 0xe8402f, x0: 0, x1: 150, name: 'HOTEL' }, { c: 0x4f8fd6, x0: -45, x1: -205, name: 'STORE' }, { c: 0x9b7fd1, x0: 45, x1: 70, name: 'THEATER' },
  ].map(o => { const m = kit.box(scene, [36, 14, 44], o.c, [0, 0, 0]); m.visible = false; return { ...o, m }; });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.6); gus.visible = false;

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    lim: lab('31 m LIMIT'), m60: lab('≈ 60 m TALL'), m470: lab('470 m LONG'), x8: lab('≈ 8× LONGER'),
    hotel: lab('HOTEL', { color: '#ff8a7a' }), store: lab('STORE', { color: '#8fc0ff' }), theater: lab('THEATER', { color: '#cdb6ff' }),
    matrix: lab('THE MATRIX'), m45: lab('45 m UP'), m35: lab('↑ 35 m'), f4: lab('4F → ROOF'), led: lab('≈ 15,000 LEDs'),
    title: lab('KYOTO STATION'), sub: lab('Kyoto · 470 m long'),
  };
  const counter = counterLabel(scene, '171 STEPS');
  const B = {
    ugh: kit.bubble(scene, 'My view!', [0, 0, 0], 3), hey: kit.bubble(scene, 'Hey!', [0, 0, 0], 3), over: kit.bubble(scene, 'Over here!', [0, 0, 0], 3),
    c1: kit.bubble(scene, 'One!', [0, 0, 0], 3), c2: kit.bubble(scene, 'Two!', [0, 0, 0], 3), c3: kit.bubble(scene, 'Three!', [0, 0, 0], 3),
    lots: kit.bubble(scene, 'Uh... lots?', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3),
  };
  [...Object.values(Lb), ...Object.values(B), counter].forEach(o => (o.visible = false));

  // ---------------- night mode for the light show ----------------
  const nightBg = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0b1230'); gr.addColorStop(0.6, '#2a2c58'); gr.addColorStop(1, '#4a3a63'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  let nightOn = false;
  const setNight = (night, gold) => {
    if (night) {
      if (!nightOn) { nightOn = true; scene.background = nightBg; }
      scene.fog.color.set(0x2a2c58); hemi.intensity = 0.45; sun.intensity = 0.35;
    } else {
      if (nightOn) { nightOn = false; scene.background = nightBg.clone(); setGolden(gold > 0.5 ? 0 : 1); }
      sun.intensity = 2.6; setGolden(gold);
    }
  };

  // ---------------- timeline ----------------
  const W = words || [];
  const atIn = (re, i) => (W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) && re.test(w.w)) || {}).s;
  const wt = (re, i, d = 0.5) => atIn(re, i) ?? (T0(i) + d);
  const fallA = T0(4) + 0.5, fallB = T0(4) + 2.4;
  const tLand = fallB;
  const stepsA = T0(13) + 0.35, stepsB = T0(13) + 3.6;
  const gusPath = t => {                       // S15: flutters up the stairs in little flying hops, then loses count
    const s = t - T0(15);
    const hop = Math.min(3, Math.floor(s / 0.72)), f = clamp((s - hop * 0.72) / 0.6);
    const k = 18 + hop * 5 + (hop < 3 ? 5 * ease.inOut(f) : 0);
    const x = SX0 - (k + 0.5) * TR, y = stepTop(Math.floor(k)) + (hop < 3 ? Math.sin(f * Math.PI) * 0.9 : 0);
    const conf = clamp((s - 2.25) / 0.5);
    return { x, y: y + conf * (1.1 + Math.sin(s * 3) * 0.15), conf, flying: hop < 3 ? f < 1 : true };
  };
  on(t => {
    const night = t >= T0(16) && t < T0(18);
    setNight(night, prog(t, T0(18) - 0.2, 1.4));
    const sx = t >= T0(18) ? 40 : 0; sun.target.position.set(sx, 0, 0);

    // tower: S1 grows floor by floor, S3 red above 31 m, S4 falls
    const grow = t < T0(1) ? 0 : Math.ceil(prog(t, T0(1) + 0.05, D(1) - 0.4, ease.inOut) * 60) / 60;
    pivot.visible = t >= T0(1) && t < tLand + 0.05;
    pivot.scale.y = Math.max(0.002, grow);
    pivot.rotation.z = -Math.PI / 2 * prog(t, fallA, fallB - fallA, ease.in);
    towerBands.forEach((m, n) => (m.visible = grow > (n * 60 + 23) / 470));
    towerRed.visible = t >= T0(3) + 0.5 && t < T0(4) + 0.3;
    towerRed.material.opacity = 0.35 + 0.25 * Math.abs(Math.sin((t - T0(3)) * 6));
    limitPlane.visible = limitGrid.visible = t >= T0(3) + 0.15 && t < T0(4) + 0.3;
    limitPlane.material.opacity = 0.28 * prog(t, T0(3) + 0.15, 0.4);
    // dust
    const dk = clamp((t - tLand) / 2.2);
    dust.forEach(m => { m.visible = t >= tLand && dk < 1; if (m.visible) { const u = m.userData; m.position.set(u.x, 2 + dk * 8, u.z + Math.sign(u.z) * dk * 14); m.scale.setScalar(u.s * (0.4 + dk)); } });
    dustMat.opacity = 0.85 * (1 - dk);

    // station states
    const finalOn = t >= T0(8) + 0.15;
    slabFull.visible = t >= tLand && !finalOn;
    station.visible = finalOn; filler.visible = finalOn && t < stepsA;
    middle.visible = finalOn && t < T0(8) + 2.2; middle.position.y = H / 2 - (H + 2) * prog(t, T0(8) + 0.5, 1.6, ease.in);
    deck.visible = finalOn;
    setSteps(t < stepsA ? 0 : Math.min(NS, Math.floor(NS * prog(t, stepsA, stepsB - stepsA, ease.smooth)) + 1));
    steps.visible = t >= stepsA;
    leds.visible = t >= stepsA;
    if (t >= T0(16) - 0.05 && t < T0(18)) setLeds(t); else if (leds.visible) setLeds(-5);
    // squares + dim bars
    squares.forEach((g, k) => { const kk = pk(t, T0(6) + 0.3 + k * 0.28, 0.35); g.visible = kk > 0.001 && t < T0(7); g.scale.setScalar(Math.max(0.01, kk)); });
    dimG.visible = t >= T0(5) && t < T0(6);
    const dl = prog(t, wt(/^470/, 5) - 0.2, 1.2, ease.out); setRod(dimL, V3(-L2, H + 4, DZ + 4), V3(lerp(-L2 + 0.1, L2, dl), H + 4, DZ + 4)); dimL.visible = dl > 0.01;
    // programme blocks
    prog3.forEach((o, n) => {
      const a = T0(7) + 0.35 + n * 0.55, kk = prog(t, a, 0.6, ease.out);
      const sl = prog(t, T0(8) + 0.3, 1.6, ease.inOut), sink = prog(t, T0(9) + 0.2, 1.6, ease.in);
      o.m.visible = t >= a && t < T0(9) + 1.9;
      o.m.position.set(lerp(o.x0, o.x1, sl), H + lerp(90, 0, kk) - 14.5 * sink, 0);
      o.m.scale.set(1, 1 + 0.25 * Math.sin(clamp((t - a - 0.6) / 0.3) * Math.PI) * (kk >= 1 ? 1 : 0), 1);
    });
    // atrium crowd: plaza walkers flow into the atrium during S9
    plaza.forEach((o, n) => { if (t >= T0(9) && t < T0(10) && n < 50) { const z = 85 - ((n * 7.3 + (t - T0(9)) * (1.6 + (n % 4) * 0.3)) % 105); o.p.position.set(-18 + (n * 11) % 36, Math.abs(Math.sin(t * 8 + n)) * 0.06, z); } });
    // roof
    const rb = prog(t, T0(10) + 0.3, 2.4, ease.linear);
    beams.forEach((m, n) => { const kk = pk(t, T0(10) + 0.3 + (n / beams.length) * 2.4, 0.35); m.visible = t >= T0(10) && kk > 0.001; if (m.visible) { const b = m.userData.bs0 || (m.userData.bs0 = m.scale.clone()); m.scale.copy(b).multiplyScalar(Math.max(0.01, kk)); } });
    roofG.visible = t >= T0(10);
    roofGlass.visible = rb > 0.6; glassMat.opacity = 0.32 * prog(t, T0(10) + 2.0, 1.0);
    // ledges wave
    [...ledgeL, ...ledgeR].forEach((p, n) => { p.visible = t >= T0(11) && t < T0(13); p.rotation.z = Math.sin(t * 9 + n) * 0.25; p.position.y = 40.3 + Math.abs(Math.sin(t * 6 + n)) * 0.25; });
    // skyway
    const sg = prog(t, T0(12) + 0.3, 1.6, ease.out); sky.visible = sg > 0.001; skyIn.scale.set(Math.max(0.001, sg), 1, 1);
    skyPeople.forEach(o => { const s = ((o.s0 + o.v * (t - T0(12))) % 48 + 48) % 48 + 1; o.p.visible = sg > 0.99 && t < T0(13) + 1; o.p.position.set(-AX + s, 45, -22 + o.z); });
    // climbers
    climbers.forEach((o, n) => { o.p.visible = t >= T0(14) && t < T0(16); if (o.p.visible) { const d = (o.s0 + (t - T0(14)) * o.v) % 68 + 1, x = SX0 - d; o.p.position.set(x, stepTop(Math.floor(d / TR)) + Math.abs(Math.sin(t * 7 + n)) * 0.12, o.z); } });
    seated.forEach((p, n) => { p.visible = t >= T0(16) && t < T0(18); p.rotation.z = Math.sin(t * 2 + n) * 0.06; });

    // Gus
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const g = gusPath(t);
      gus.position.set(g.x, g.y, 0);
      gus.rotation.set(g.conf * Math.sin(t * 9) * 0.2, Math.PI + g.conf * (t - T0(15) - 2.25) * 4.2, 0);
      gus.userData.flap(t, g.flying);
    }
    if (t >= T0(19) - 0.7) {
      gOn = true;
      const k = prog(t, T0(19) - 0.7, 1.0, ease.out);
      const perch = gusPerch;
      gus.position.set(perch.x + lerp(-6, 0, k), perch.y + lerp(4, 0, k), perch.z + lerp(3, 0, k));
      gus.rotation.set(0, (k > 0.98 ? Math.sin(t * 2.4) * 0.12 : 0), k > 0.98 ? Math.max(0, Math.sin(t * 4.2)) * 0.12 : 0);
      gus.userData.flap(t, k < 0.98 || Math.sin((t - T0(19)) * 2.6) > 0.55);
      if (k >= 0.98) gus.position.y = perch.y + Math.abs(Math.sin(t * 3.1)) * 0.04;
    }
    gus.visible = gOn;
  });
  const gusPerch = V3(-128, SY1 + 1.1, DZ - 0.2);
  const strollers = [];
  for (let n = 0; n < 40; n++) strollers.push({ p: kit.person(scene, [0, 0, 0]), z: 6 + (n * 5.3) % 24, x0: (n * 17) % 66, v: (n % 2 ? 1 : -1) * (1.0 + (n % 3) * 0.35) });
  on(t => strollers.forEach((o, n) => { o.p.visible = t >= T0(18); const x = -166 + (((o.x0 + o.v * t) % 66) + 66) % 66; o.p.position.set(x, SY1 + 0.4 + Math.abs(Math.sin(t * 7 + n)) * 0.06, o.z); }));

  // ---------------- overlays in camera space ----------------
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const post = (t, cam) => {
    shown(Lb.lim, t, T0(3) + 0.45, T0(4), 0, 0.72, 0.085, cam);
    shown(Lb.m60, t, wt(/^60/, 5), T0(6), 0, 0.76, 0.085, cam);
    shown(Lb.m470, t, wt(/^470/, 5), T0(6), 0, 0.42, 0.07, cam);
    shown(Lb.x8, t, wt(/eight/i, 6), T0(7), 0, 0.72, 0.085, cam);
    shown(Lb.hotel, t, T0(7) + 0.5, T0(9), 0, 0.84, 0.065, cam);
    shown(Lb.store, t, T0(7) + 1.05, T0(9), 0, 0.56, 0.065, cam);
    shown(Lb.theater, t, T0(7) + 1.6, T0(9), 0, 0.28, 0.065, cam);
    shown(Lb.matrix, t, wt(/matrix/i, 10), T0(11), 0, 0.72, 0.085, cam);
    shown(Lb.m45, t, wt(/^45/, 12), T0(13), 0, 0.72, 0.085, cam);
    shown(counter, t, stepsA, T0(14), 0, 0.72, 0.085, cam);
    if (counter.visible) counter.userData.setText(`${Math.min(NS, Math.floor(NS * prog(t, stepsA, stepsB - stepsA, ease.smooth)) + 1)} STEPS`);
    shown(Lb.m35, t, wt(/^35/, 14), T0(15), 0, 0.74, 0.085, cam);
    shown(Lb.f4, t, wt(/fourth/i, 14), T0(15), 0, -0.62, 0.07, cam);
    shown(Lb.led, t, wt(/^15/, 16), T0(17), 0, 0.74, 0.085, cam);
    shown(Lb.title, t, T0(18) + 0.5, T0(19), 0, 0.80, 0.09, cam);
    shown(Lb.sub, t, T0(18) + 1.0, T0(19), 0, 0.50, 0.06, cam);
    shown(B.ugh, t, T0(2) + 0.9, T0(3), -0.55, 0.42, 0.09, cam);
    shown(B.hey, t, T0(11) + 0.4, T0(12), -0.8, 0.3, 0.09, cam);
    shown(B.over, t, T0(11) + 1.1, T0(12), 0.05, 0.66, 0.09, cam);
    shown(B.c1, t, T0(15) + 0.25, T0(15) + 0.95, -0.15, 0.3, 0.09, cam);
    shown(B.c2, t, T0(15) + 0.97, T0(15) + 1.67, -0.15, 0.3, 0.09, cam);
    shown(B.c3, t, T0(15) + 1.69, T0(15) + 2.35, -0.15, 0.3, 0.09, cam);
    shown(B.lots, t, T0(15) + 2.4, T0(16), -0.3, 0.3, 0.09, cam);
    if (t >= T0(19) + 0.35) {
      const head = V3(); gus.updateMatrixWorld(); gus.localToWorld(head.set(0.8, 1.4, 0));
      const [hx, hy] = toScreen(head, cam);
      screenPlace(B.next, cam, hx + 0.12, hy - 0.1, 0.075, pk(t, T0(19) + 0.35));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }), post);
  // S0 hook: fast low run down the avenue toward the station
  dir.follow(0, (t, u) => {
    const z = lerp(470, 170, ease.cruise(u) * 0.3 + u * 0.7), y = lerp(4.2, 9, u * u);
    return { pos: [ST + Math.sin(u * 3) * 1.0, y, z], look: [ST - 4 - u * 30, y + lerp(-0.5, 10, u * u), z - 60] };
  });
  dir.add({ t0: T0(1), from: { pos: [-100, 16, 330], look: [-265, 30, 0] }, to: { pos: [-150, 30, 285], look: [-265, 185, 0] }, ease: ease.linear, drift: 0.2 })
    .add({ t0: T0(2), from: { pos: [-122, 24, 226], look: [-245, 120, 0] }, to: { pos: [-205, 28, 220], look: [-262, 140, 0] }, ease: ease.linear, push: 0.02, drift: 0.05 })
    .add({ t0: T0(3), from: { pos: [30, 48, 250], look: [-220, 70, 20] }, to: { pos: [-40, 42, 205], look: [-240, 80, 20] }, ease: ease.linear, drift: 0.12 })
    .add({ t0: T0(4), from: { pos: [-40, 140, 680], look: [-265, 230, 0] }, to: { pos: [60, 75, 500], look: [0, 25, 0] }, push: 0, drift: 0.1 });
  dir.follow(T0(5), (t, u) => {
    const s = (t - T0(5)) / (T0(7) - T0(5)), a = clamp(s / 0.55), b = clamp((s - 0.55) / 0.45);
    const x = lerp(-300, 120, ease.cruise(a)), p1 = [x, lerp(22, 40, a), lerp(105, 125, a)], l1 = [x + 90, 32, 0];
    const p2 = [0, 105, 410], l2 = [0, 34, 0], e = ease.inOut(b);
    return { pos: [lerp(p1[0], p2[0], e), lerp(p1[1], p2[1], e), lerp(p1[2], p2[2], e)], look: [lerp(l1[0], l2[0], e), lerp(l1[1], l2[1], e), lerp(l1[2], l2[2], e)] };
  });
  dir.add({ t0: T0(7), from: { pos: [100, 120, 210], look: [0, 62, 0] }, to: { pos: [70, 100, 160], look: [0, 66, 0] }, drift: 0.2 })
    .add({ t0: T0(8), from: { pos: [40, 190, 430], look: [0, 30, 0] }, to: { pos: [20, 140, 340], look: [0, 30, 0] }, drift: 0.15 })
    .add({ t0: T0(9), from: { pos: [1, 3.6, 100], look: [0, 22, -20] }, to: { pos: [0.5, 5, 52], look: [0, 26, -30] }, push: 0.05, drift: 0.12 })
    .add({ t0: T0(10), from: { pos: [10, 22, 64], look: [0, 54, -20] }, to: { pos: [-4, 33, 24], look: [0, 55, -24] }, push: 0.04, drift: 0.2 })
    .add({ t0: T0(11), from: { pos: [0, 37, 78], look: [0, 43, -22] }, to: { pos: [0, 45, 34], look: [0, 44, -22] }, push: 0.05, drift: 0.1 })
    .add({ t0: T0(13), from: { pos: [14, 46, 9], look: [-62, 24, 0] }, to: { pos: [0, 42, 6], look: [-64, 28, 0] }, push: 0.04, drift: 0.15 });
  dir.follow(T0(14), (t, u) => {
    const x = lerp(-22, -80, ease.cruise(u));
    return { pos: [x + 7, stairY(x) + 7.5, 8], look: [x - 18, stairY(x - 18) + 2.5, -2] };
  });
  dir.follow(T0(15), (t, u) => {
    const g = gusPath(t);
    const by = stairY(g.x) + g.conf * 1.1;
    return { pos: [g.x + 0.7, by + 0.75, lerp(4.6, 3.9, u)], look: [g.x - 0.5, by + 1.6, 0] };
  });
  dir.follow(T0(16), (t, u) => {
    const x = lerp(-4, -52, ease.cruise(u));
    return { pos: [x + 6, stairY(x) + lerp(7, 4.5, u), lerp(9, 6, u)], look: [x - 36, stairY(x - 36) + 2, -1] };
  });
  dir.add({ t0: T0(18), from: { pos: [300, 105, 320], look: [-40, 26, 0] }, to: { pos: [225, 72, 240], look: [-40, 32, 0] }, drift: 0.12 });
  dir.follow(T0(19), (t, u) => {
    const g = gusPerch.clone(); g.y += 0.4;
    const d = lerp(6.4, 3.6, ease.cruise(u));
    const v = V3(lerp(-0.3, 1.2, u), 0.28, 1).normalize();
    const pos = g.clone().addScaledVector(v, d);
    const look = g.clone().addScaledVector(v, -d).add(V3(0, 0.42 * d, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wt(/^31/, 3), tLand, wt(/^60/, 5), wt(/^470/, 5), wt(/eight/i, 6), T0(8) + 0.4, wt(/matrix/i, 10), wt(/^45/, 12), wt(/^171/, 13), wt(/^35/, 14), T0(15) + 2.4, wt(/^15/, 16), T0(18) + 0.5].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/^31/, 3), wt(/^60/, 5), wt(/^470/, 5), wt(/eight/i, 6), T0(7) + 0.5, T0(7) + 1.05, T0(7) + 1.6, wt(/matrix/i, 10), T0(11) + 0.4, T0(11) + 1.1, wt(/^45/, 12), wt(/^35/, 14), T0(15) + 0.25, T0(15) + 0.97, T0(15) + 1.69, T0(15) + 2.4, wt(/^15/, 16), T0(18) + 0.5, T0(19) + 0.35].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tLand, type: 'thud' }, { t: T0(8) + 1.9, type: 'thud' }, { t: stepsB, type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera clipping check ----------------
  scene.updateMatrixWorld(true);
  const boxes = solids.map(m => new THREE.Box3().setFromObject(m).expandByScalar(0.3));
  const bad = [];
  for (let t = 0; t < timing.duration; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const c = camera.position;
    const inStation = (station.visible || slabFull.visible) && Math.abs(c.x) < L2 && Math.abs(c.z) < DZ && !(Math.abs(c.x) < AX && c.y < 52) && !(c.x < SX0 && c.x > SX1 && Math.abs(c.z) < SW && c.y > stairY(c.x)) && c.y < H;
    if (boxes.some(b => b.containsPoint(c)) || inStation || c.y < 0.8) bad.push(t.toFixed(1));
  }
  if (bad.length) console.error('kyoto: CAMERA INSIDE GEOMETRY at', bad.join(','));
  console.error(`kyoto-station: ${solids.length} solids, ${beams.length} roof beams, ${NL} LEDs`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
