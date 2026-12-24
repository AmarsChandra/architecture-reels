// Willis Tower (Sears Tower) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south. The tower block is x,z in [-34, 34]; the Chicago River runs north-south at x in [-88, -48],
// Wacker Drive at x = -40. Storey height FH = 2, so 108 floors = 216. Nine tubes, each TW = 12 wide (75 ft), 3x3 grid.
// Tubes stop at floor 50 (NW, SE), 66 (NE, SW), 90 (N, E, S); W and centre run to 108. Skydeck/Ledge: floor 103, west face.
import { withFollow, instBoxes, facadeTex, louvreTex, checkerTex, plankTex, worldBox, lTrain, fist } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  renderer.localClippingEnabled = true;
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const FH = 2, TW = 12, HT = 108 * FH;

  // word cues
  const w108 = at(/^108/, T0(1), T0(1) + 3), w75 = at(/^75/, T0(9), T0(9) + 1.5);
  const c50 = at(/^50/, T0(12), T0(12) + 1.2), c66 = at(/^66/, T0(12), T0(12) + 2), c90 = at(/^90/, T0(12), T0(12) + 3), cTop = at(/^top/, T0(12), T1(12) - 0.4);
  const w6 = at(/^six/i, T0(14), T0(14) + 1.5), w3 = at(/^three/i, T0(14), T0(14) + 3);
  const w2 = at(/^two/i, T0(15), T0(15) + 3);
  const w1450 = at(/^1$/, T0(16), T0(16) + 1.5), w25 = at(/^25/, T0(16), T0(16) + 4);
  const w1353 = at(/^1$/, T0(17), T0(17) + 3);

  // ---------------- streets + river ----------------
  const ASPH = 0x55595e, WALK = 0xd3cfc7;
  const AVES = [-440, -360, -280, -200, -120, -40, 40, 120, 200, 280, 360, 440, 520];
  const STREETS = [-440, -360, -280, -200, -120, -40, 40, 120, 200, 280, 360, 440];
  const SW = 12, RX0 = -88, RX1 = -48;
  const pl = (x0, z0, x1, z1, y, c) => kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  pl(-1400, -1400, 1400, 1400, 0.0, WALK);
  for (const x of AVES) { pl(x - SW / 2, -1400, x + SW / 2, 1400, 0.04, ASPH); pl(x - 0.15, -1400, x + 0.15, 1400, 0.06, 0xf2c14e); }
  for (const z of STREETS) pl(-1400, z - SW / 2, 1400, z + SW / 2, 0.05, ASPH);
  kit.water(scene, [RX1 - RX0, 2800], [(RX0 + RX1) / 2, -0.5, 0]);
  kit.box(scene, [1.2, 1.2, 2800], 0x8d8a83, [RX1 - 0.6, -0.6, 0]); kit.box(scene, [1.2, 1.2, 2800], 0x8d8a83, [RX0 + 0.6, -0.6, 0]);
  for (const z of STREETS) { kit.box(scene, [RX1 - RX0 + 4, 1.0, SW + 2], 0x6f7378, [(RX0 + RX1) / 2, -0.4, z]); kit.box(scene, [RX1 - RX0 + 4, 1.2, 0.5], 0x3d6e8f, [(RX0 + RX1) / 2, 0.6, z + SW / 2 + 0.5]); kit.box(scene, [RX1 - RX0 + 4, 1.2, 0.5], 0x3d6e8f, [(RX0 + RX1) / 2, 0.6, z - SW / 2 - 0.5]); }
  const zebra = [];
  for (const x of AVES) for (const z of STREETS) for (let k = 0; k < 5; k++) {
    zebra.push({ p: [x - SW / 2 + 1.4 + k * 2.2, 0.08, z - SW / 2 - 1.4], s: [1.2, 0.02, 2.4] });
    zebra.push({ p: [x + SW / 2 + 1.4, 0.08, z - SW / 2 + 1.4 + k * 2.2], s: [2.4, 0.02, 1.2] });
  }
  instBoxes(scene, kit.mat(0xffffff), zebra, false);
  // tower plaza
  kit.box(scene, [68, 0.3, 68], 0xc9c1b3, [0, 0, 0]);
  const pav = [];
  for (let x = -32; x <= 32; x += 4) pav.push({ p: [x, 0.32, 0], s: [0.15, 0.02, 68] });
  for (let z = -32; z <= 32; z += 4) pav.push({ p: [0, 0.32, z], s: [68, 0.02, 0.15] });
  instBoxes(scene, kit.mat(0xa59d8f), pav, false);
  const lotDirt = kit.box(scene, [40, 0.4, 40], 0x8b6f52, [0, 0, 0]);
  const fence = new THREE.Group(); scene.add(fence);
  for (let k = -20; k <= 20; k += 2.5) for (const s of [-1, 1]) { kit.box(fence, [0.25, 2.4, 0.25], 0x7d848b, [k, 0, s * 20.5]); kit.box(fence, [0.25, 2.4, 0.25], 0x7d848b, [s * 20.5, 0, k]); }
  for (const s of [-1, 1]) { kit.box(fence, [41, 1.6, 0.1], 0x2f5d8a, [0, 0.6, s * 20.5]); kit.box(fence, [0.1, 1.6, 41], 0x2f5d8a, [s * 20.5, 0.6, 0]); }
  const rT = rng(8);
  for (let k = 0; k < 18; k++) kit.tree(scene, [-28 + (k % 6) * 11 + rT() * 2, 0.3, k < 6 ? 28 : k < 12 ? -28 : (rT() < 0.5 ? -1 : 1) * 28], 1.2 + rT() * 0.6);

  // ---------------- the Loop (instanced blocks with window bands) ----------------
  const cityA = [], cityB = [], cityC = [], cityG = [], parks = [], rC = rng(1973);
  const ax = [-760, ...AVES, 760], sz = [-760, ...STREETS, 760];
  for (let i = 0; i < ax.length - 1; i++) for (let j = 0; j < sz.length - 1; j++) {
    let bx0 = ax[i] + SW / 2 + 5, bx1 = ax[i + 1] - SW / 2 - 5; const bz0 = sz[j] + SW / 2 + 5, bz1 = sz[j + 1] - SW / 2 - 5;
    if (bx0 < RX1 && bx1 > RX0) { if (bx0 > RX0 - 1) continue; bx1 = Math.min(bx1, RX0 - 4); }     // river
    if (bx0 < RX1 + 10 && bx0 > RX1 - 20) bx0 = Math.max(bx0, RX1 + 3);
    if (bx1 - bx0 < 10 || bz1 - bz0 < 10) continue;
    for (let x = bx0; x < bx1 - 6;) {
      const w = Math.min(bx1 - x, 16 + rC() * 22), cx = x + w / 2, d = bz1 - bz0;
      for (const [cz, dd] of d > 50 && rC() < 0.6 ? [[bz0 + d * 0.27, d * 0.5], [bz0 + d * 0.76, d * 0.46]] : [[(bz0 + bz1) / 2, d]]) {
        if (Math.abs(cx) < 40 && Math.abs(cz) < 40) continue;                         // the tower block
        const dist = Math.hypot(cx, cz);
        let h = dist < 220 ? 14 + Math.pow(rC(), 1.6) * 52 : 18 + Math.pow(rC(), 1.8) * 120;
        if (cx < RX0 && dist < 330) h = Math.min(h, 34);                                // west of the river: hero views stay open
        if (Math.abs(cx) < 40 && cz > 40 && cz < 120) { parks.push([cx, cz, w, dd]); continue; }   // south block: a park, the hook looks across it
        if (cx > 40 && cx < 200 && cz > -130 && cz < 150) h = Math.min(h, 44);         // east x-ray shot
        if (dist < 70) h = Math.min(h, 30);
        const col = rC(); (col < 0.4 ? cityA : col < 0.75 ? cityB : cityC).push({ p: [cx, h / 2, cz], s: [w - 1, h, dd - 1] });
        if (h > 12) for (let y = 4; y < h - 2; y += 3.4) cityG.push({ p: [cx, y, cz], s: [w - 0.6, 1.4, dd - 0.6] });
        if (h > 60 && rC() < 0.5) cityA.push({ p: [cx, h + 4, cz], s: [w * 0.55, 8, dd * 0.55] });
      }
      x += w + 1;
    }
  }
  const cityGrp = new THREE.Group(); scene.add(cityGrp);
  parks.forEach(([cx, cz, w, d], n) => { kit.box(scene, [w - 1, 0.3, d - 1], 0x9ccf7a, [cx, 0, cz]); for (let k = 0; k < 6; k++) kit.tree(scene, [cx - w / 3 + (k % 3) * w / 3, 0.3, cz - d / 4 + Math.floor(k / 3) * d / 2], 1.4 + ((n + k) % 3) * 0.4); });
  const cityMeshes = [instBoxes(cityGrp, kit.mat(0xd7cbb5), cityA), instBoxes(cityGrp, kit.mat(0xa9b4bf), cityB), instBoxes(cityGrp, kit.mat(0x9a6e58), cityC)];
  instBoxes(cityGrp, kit.mat(0x46596d, { roughness: 0.35 }), cityG, false);
  // rooftop water tanks
  const rW = rng(77);
  cityA.concat(cityC).filter(o => o.s[1] > 8 && rW() < 0.1).forEach(o => {
    const top = o.p[1] + o.s[1] / 2;
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3, 10), kit.mat(0x8a6a4a)); tw.position.set(o.p[0], top + 3.5, o.p[2]); tw.castShadow = true; scene.add(tw);
    kit.box(scene, [2.2, 2, 2.2], 0x444444, [o.p[0], top, o.p[2]]);
  });

  // ---------------- traffic, people, boats, the L ----------------
  const cars = [], rCar = rng(29);
  const addCar = (axis, lane, dir, v, ph, range) => cars.push({ g: kit.car(scene, [0, 0, 0], style.PALETTE.cars[Math.floor(rCar() * 7)]), axis, lane, dir, v, ph, range });
  for (let n = 0; n < 26; n++) addCar('z', -40 + [-4, -1.4, 1.4, 4][n % 4], n % 4 < 2 ? 1 : -1, 12 + rCar() * 6, n * 31, [-420, 420]);   // Wacker
  for (const x of [40, 200, -120]) for (let n = 0; n < 10; n++) addCar('z', x + [-3, 3][n % 2], n % 2 ? 1 : -1, 10 + rCar() * 5, n * 80, [-420, 420]);
  for (const z of [-40, 40, 120, -120]) for (let n = 0; n < 10; n++) addCar('x', z + [-3, 3][n % 2], n % 2 ? 1 : -1, 10 + rCar() * 5, n * 80, [-420, 420]);
  on(t => cars.forEach(c => {
    const s = wrap(c.ph + c.dir * c.v * t, ...c.range);
    if (c.axis === 'z') { c.g.position.set(c.lane, 0, s); c.g.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { c.g.position.set(s, 0, c.lane); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }
  }));
  const walkers = [], rP = rng(55);
  for (let n = 0; n < 90; n++) {
    const side = n % 4, lane = [-33, 33, -33, 33][side] + (rP() - 0.5) * 2;
    walkers.push({ p: kit.person(scene, [0, 0.3, 0]), axis: side < 2 ? 'z' : 'x', lane, v: (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.7), ph: rP() * 200 });
  }
  on(t => walkers.forEach((w, n) => {
    const s = wrap(w.ph + w.v * t, -100, 100), bob = 0.3 + Math.abs(Math.sin(t * 8 + n)) * 0.08;
    if (w.axis === 'z') w.p.position.set(w.lane, bob, s); else w.p.position.set(s, bob, w.lane);
  }));
  const boats = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3.4, 1.4, 12], [0xffffff, 0x2f5d8a, 0xe86a5c][n % 3], [0, -0.6, 0]);
    kit.box(g, [2.8, 1.4, 7], 0xf4f1ea, [0, 0.8, 0.5]);
    kit.crowd(g, 6, [-1, -2, 1, 3], 2.2, n + 3);
    boats.push({ g, x: [-58, -76, -62, -72, -66][n], v: [7, -6, 8, -7, 5][n], ph: n * 160 });
  }
  on(t => boats.forEach(b => { b.g.position.set(b.x, 0, wrap(b.ph + b.v * t, -500, 500)); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // elevated L: north-south over x = 120 and east-west over z = -120
  const LY = 8, lGrp = new THREE.Group(); scene.add(lGrp);
  kit.box(lGrp, [7, 1, 1100], 0x4a4f55, [120, LY - 1, 0]); kit.box(lGrp, [800, 1, 7], 0x4a4f55, [520, LY - 1, -120]);
  for (let z = -540; z <= 540; z += 14) kit.box(lGrp, [0.8, LY - 1, 0.8], 0x3a3f45, [120 + (z % 28 ? 3 : -3), 0, z]);
  for (let x = 126; x <= 900; x += 14) kit.box(lGrp, [0.8, LY - 1, 0.8], 0x3a3f45, [x, 0, -120 + (x % 28 ? 3 : -3)]);
  const ties = []; for (let z = -540; z <= 540; z += 1.5) ties.push({ p: [120, LY + 0.05, z], s: [6, 0.15, 0.5] });
  instBoxes(lGrp, kit.mat(0x2a2d31), ties, false);
  const trains = [
    { g: lTrain(kit, scene, 5), axis: 'z', lane: 121.6, v: 22, ph: 0 }, { g: lTrain(kit, scene, 4), axis: 'z', lane: 118.4, v: -20, ph: 300 },
    { g: lTrain(kit, scene, 4), axis: 'x', lane: -121.6, v: 18, ph: 100 },
  ];
  on(t => trains.forEach(tr => {
    const s = tr.axis === 'z' ? wrap(tr.ph + tr.v * t, -540, 540) : wrap(tr.ph + tr.v * t, 140, 900);
    if (tr.axis === 'z') { tr.g.position.set(tr.lane, LY, s); tr.g.rotation.y = tr.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { tr.g.position.set(s, LY, tr.lane); tr.g.rotation.y = 0; }
  }));

  // ---------------- the tower: nine tubes ----------------
  const towerRoot = new THREE.Group(); scene.add(towerRoot);
  const ftex = facadeTex(), ltex = louvreTex();
  const TOPF = { '-1,-1': 50, '1,1': 50, '1,-1': 66, '-1,1': 66, '0,-1': 90, '1,0': 90, '0,1': 90, '-1,0': 108, '0,0': 108 };
  const BELTS = [[29, 3], [64, 2], [88, 2], [104, 3]];
  const extPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), intPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const skinGeo = worldBox(TW, HT, TW, TW, 8);
  const tubes = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const top = TOPF[`${i},${j}`] * FH, plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), HT);
    const g = new THREE.Group(); towerRoot.add(g);
    const skinMat = new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.55, metalness: 0.0, transparent: true, opacity: 1 });
    skinMat.clippingPlanes = [plane];
    const skin = new THREE.Mesh(skinGeo, skinMat); skin.castShadow = skin.receiveShadow = true; g.add(skin);
    const beltMat = new THREE.MeshStandardMaterial({ map: ltex, roughness: 0.6 }); beltMat.clippingPlanes = [plane];
    const belts = [];
    for (const [f, n] of BELTS) {
      if ((f + n) * FH > top) continue;
      const b = new THREE.Mesh(worldBox(TW + 0.3, n * FH, TW + 0.3, 3, 3), beltMat); b.position.y = f * FH; b.castShadow = true; g.add(b); belts.push(b);
    }
    const cap = kit.box(g, [TW + 0.2, 0.6, TW + 0.2], 0x24272b, [0, 0, 0], { center: true });
    kit.box(cap, [4, 1.6, 4], 0x3a3f45, [-2, 0.3, 2]);
    // structural columns (x-ray): exterior faces vs interior (shared) walls
    const ext = [], int = [];
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const exterior = Math.abs(i + nx) > 1 || Math.abs(j + nz) > 1, L = exterior ? ext : int;
      for (let k = -6; k <= 6; k += 2.4) {
        const p = nx ? [nx * 6, HT / 2, k] : [k, HT / 2, nz * 6];
        L.push({ p, s: [0.55, HT, 0.55] });
      }
      for (let f = 6; f <= 108; f += 6) L.push({ p: nx ? [nx * 6, f * FH, 0] : [0, f * FH, nz * 6], s: nx ? [0.45, 0.6, TW] : [TW, 0.6, 0.45] });
    }
    const extMat = kit.mat(0xff7a2e, { unique: true, emissive: 0xff5a10, emissiveIntensity: 0.35 }); extMat.clippingPlanes = [plane, extPlane];
    const intMat = kit.mat(0xffd23c, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.5 }); intMat.clippingPlanes = [plane, intPlane];
    const extM = instBoxes(g, extMat, ext, false), intM = instBoxes(g, intMat, int, false);
    tubes.push({ i, j, top, plane, g, skin, skinMat, cap, extM, intM, extMat, intMat, belts, edgeMid: (i === 0) !== (j === 0) });
  }
  const skydeck = kit.box(towerRoot, [0.3, 1.5, TW - 1], 0xffd79a, [-18.1, 103 * FH + 0.3, 0], { emissive: 0xffb050, emissiveIntensity: 0.8 });
  // antennas + roof penthouse
  const antennas = [];
  for (const [x, h] of [[-10, 42], [2, 38]]) {
    const a = new THREE.Group(); a.position.set(x, HT + 0.3, 0); towerRoot.add(a);
    kit.box(a, [1.6, 3, 1.6], 0x3a3f45, [0, 0, 0]);
    for (let k = 0; k < 6; k++) kit.box(a, [0.55, h / 6, 0.55], k % 2 ? 0xd8402f : 0xf2f2f2, [0, 3 + k * h / 6, 0]);
    antennas.push(a); a.userData.h = h;
  }
  // the Ledge: four glass boxes on the west face at floor 103
  const LEDGE_Y = 103 * FH, LX = -18;
  const glassMat = kit.mat(0xbfe3f5, { unique: true, transparent: true, opacity: 0.28, roughness: 0.1 });
  const frameMat = kit.mat(0x1d2024);
  const ledges = [];
  for (const z of [-4.5, -1.5, 1.5, 4.5]) {
    const g = new THREE.Group(); towerRoot.add(g);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.0, 2.6), glassMat); gl.position.set(-1.15, 1.5, 0); g.add(gl);
    for (const [y] of [[0.02], [3.0]]) for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.08), frameMat); e.position.set(-1.15, y, s * 1.3); g.add(e); }
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.08), frameMat); e.position.set(-2.3, 1.5, s * 1.3); g.add(e); }
    g.userData.z = z; ledges.push(g);
  }
  const visitors = [];
  [[0, -0.5, 1], [0, 0.6, 0.85], [1, 0.2, 1], [3, -0.4, 0.9], [3, 0.5, 1]].forEach(([b, dz, s]) => { const p = kit.person(towerRoot, [0, 0, 0], s); visitors.push({ p, b, dz }); });

  // interior floor plates (S10)
  const slabA = new THREE.Group(), slabB = new THREE.Group(); towerRoot.add(slabA, slabB);
  kit.box(slabA, [36, 0.8, 36], 0xe9e4da, [0, 0, 0]); kit.crowd(slabA, 46, [-16, -16, 16, 16], 0.8, 21);
  for (let k = 0; k < 6; k++) kit.box(slabA, [10, 1.1, 1.4], 0x8a6a4a, [-10 + (k % 2) * 20, 0.8, -12 + Math.floor(k / 2) * 12]);
  kit.box(slabB, [36, 0.8, 36], 0xe9e4da, [0, 0, 0]);
  const renter = kit.person(slabB, [6, 0.8, 4], 1.1); kit.person(slabB, [-8, 0.8, -6], 1.1);
  const lblSears = kit.label(scene, 'SEARS', [0, 0, 0], 6), bubBig = kit.bubble(scene, 'Too big!', [0, 0, 0], 8);

  // construction kit (S15): steel band above the clipped skin + crane + workers
  const steel = new THREE.Group(); towerRoot.add(steel);
  const steelL = [];
  tubes.forEach(tb => {
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = -6; k < 6; k += 2.4) {
      const p = nx ? [tb.i * TW + nx * 6, 3, tb.j * TW + k] : [tb.i * TW + k, 3, tb.j * TW + nz * 6];
      steelL.push({ tb, o: { p, s: [0.4, 6, 0.4] } });
    }
    for (const y of [2, 4, 6]) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) steelL.push({ tb, o: { p: nx ? [tb.i * TW + nx * 6, y, tb.j * TW] : [tb.i * TW, y, tb.j * TW + nz * 6], s: nx ? [0.35, 0.35, TW] : [TW, 0.35, 0.35] } });
  });
  const steelMat = kit.mat(0x9c3a24);
  const steelSets = new Map();
  tubes.forEach(tb => { const L = steelL.filter(s => s.tb === tb).map(s => s.o); const m = instBoxes(steel, steelMat, L, true); steelSets.set(tb, m); });
  const crane = kit.crane(scene, [6, -6], 24, 30); crane.group.visible = false;
  const piece = new THREE.Group(); scene.add(piece);
  kit.box(piece, [0.6, 6, 0.6], 0x9c3a24, [0, -6, 0]); kit.box(piece, [7, 0.5, 0.5], 0x9c3a24, [0, -2.5, 0]); kit.box(piece, [7, 0.5, 0.5], 0x9c3a24, [0, -4.8, 0]);
  piece.visible = false;
  const workers = [];
  for (let n = 0; n < 8; n++) workers.push({ p: kit.person(scene, [0, 0, 0], 1.0), x: [-14, -8, -3, 4, 9, 14, -10, 2][n], z: [3, -14, 13, -2, 9, -10, -4, 15][n] });
  const hats = workers.map(w => kit.box(w.p, [0.5, 0.18, 0.5], 0xf2c14e, [0, 1.72, 0]));

  // ---------------- wind streaks ----------------
  const NW = 340, windMat = new THREE.MeshBasicMaterial({ color: 0x3f9ee0, transparent: true, opacity: 0.85 });
  const wind = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), windMat, NW); wind.frustumCulled = false; scene.add(wind);
  const rWd = rng(404), streaks = [];
  for (let n = 0; n < NW; n++) {
    const low = n < 110;
    streaks.push({ y: low ? 2 + rWd() * 22 : 20 + rWd() * 230, z: low ? -60 + rWd() * 240 : -80 + rWd() * 160, v: 70 + rWd() * 50, ph: rWd() * 600, L: 5 + rWd() * 7, sw: rWd() * 6 });
  }
  const wd = new THREE.Object3D();
  const windAt = t => (t < T1(0) ? 1 : 0) + (t >= T0(2) && t < T0(4) ? 1 : 0) + (t >= T0(13) && t < T0(15) ? (t < T0(14) ? 1 : 0.5) : 0);
  on(t => {
    const windK = windAt(t);
    if (windK <= 0) { wind.count = 0; return; }
    wind.count = Math.floor(NW * windK);
    for (let n = 0; n < wind.count; n++) {
      const s = streaks[n], x = wrap(s.ph + s.v * t, -280, 280);
      const near = Math.exp(-Math.pow(x / 26, 2)), inside = Math.abs(s.z) < 26 && s.y < curTop(s.z) + 8 ? 1 : 0.25;
      const after = clamp((x - 18) / 40);
      const z = s.z + Math.sign(s.z || 1) * 16 * near * inside + Math.sin((x - 18) * 0.14 + s.sw) * 7 * after * inside;
      const y = s.y + Math.cos((x - 18) * 0.14 + s.sw) * 5 * after * inside;
      wd.position.set(x, y, z); wd.rotation.set(0, -Math.atan(Math.cos((x - 18) * 0.14 + s.sw) * 0.9 * after * inside), 0);
      wd.scale.set(s.L, 0.6, 0.6); wd.updateMatrix(); wind.setMatrixAt(n, wd.matrix);
    }
    wind.instanceMatrix.needsUpdate = true;
  });

  // ---------------- lunch table (S7-S8), far from the city ----------------
  const LR = new THREE.Vector3(1700, 0, 1700), room = new THREE.Group(); room.position.copy(LR); scene.add(room);
  const plk = plankTex(); const floorM = new THREE.Mesh(worldBox(80, 0.2, 80, 8, 8), new THREE.MeshStandardMaterial({ map: plk, roughness: 0.8 })); room.add(floorM);
  kit.box(room, [80, 30, 1], 0x6d4c3a, [0, 0, -14]);
  for (let k = -3; k <= 3; k++) { kit.box(room, [6, 9, 0.3], 0x9cc4e0, [k * 9, 6, -13.4], { emissive: 0xbfdff2, emissiveIntensity: 0.4 }); kit.box(room, [0.5, 9, 0.5], 0x3a2a20, [k * 9 + 3.2, 6, -13.3]); }
  const cloth = new THREE.Mesh(worldBox(9, 0.25, 6, 1.5, 1.5), new THREE.MeshStandardMaterial({ map: checkerTex(), roughness: 0.8 })); cloth.position.y = 2.9; cloth.castShadow = cloth.receiveShadow = true; room.add(cloth);
  for (const [x, z] of [[-4, -2.6], [4, -2.6], [-4, 2.6], [4, 2.6]]) kit.box(room, [0.3, 2.9, 0.3], 0x3a2a20, [x, 0, z]);
  for (const [x, z] of [[-2.6, 1.6], [2.8, -1.2]]) { const pl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 0.12, 20), kit.mat(0xffffff)); pl2.position.set(x, 3.21, z); pl2.castShadow = true; room.add(pl2); }
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.6, 14), kit.mat(0xf4f1ea)); cup.position.set(2.6, 3.45, 1.2); cup.castShadow = true; room.add(cup);
  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 14), kit.mat(0x4a2a1a)); coffee.position.set(2.6, 3.74, 1.2); room.add(coffee);
  kit.box(room, [1.6, 0.25, 1.0], 0xd9b25a, [-2.6, 3.27, 1.6]);                      // sandwich
  const diner = kit.person(room, [0, 0, -5.5], 2.3);
  kit.box(room, [3, 0.4, 3], 0x3a2a20, [0, 1.6, -5.8]);
  const F = fist(kit, room); F.group.position.set(0.2, 3.05, 0.6); F.group.rotation.y = 0.35;
  const stickTop = { 50: 0.0, 66: 0.55, 90: 1.15, 108: 1.75 };

  // ---------------- Gus ----------------
  const gusW = new THREE.Group(); scene.add(gusW);
  const gus = kit.pigeon(gusW, 0.8);
  const bubStairs = kit.bubble(scene, 'Stairs?', [0, 0, 0], 1.0);

  // ---------------- labels ----------------
  const L = (txt, h, o) => { const s = kit.label(scene, txt, [0, 0, 0], h, o); s.visible = false; return s; };
  const lblTall = L('TALLEST ON EARTH', 10), lblWindy = L('WINDY CITY', 9), lbl108 = L('108 FLOORS', 8);
  const lblTube = L('ONE TUBE', 10), lbl9 = L('9 TUBES', 9), lbl75 = L('75 FT', 6);
  const lbl50 = L('FLOOR 50', 11), lbl66 = L('FLOOR 66', 11), lbl90 = L('FLOOR 90', 11);
  const lbl6 = L('6 IN', 12), lbl3ft = L('3 FT', 12), lblWeek = L('2 FLOORS / WEEK', 6), lbl1450 = L('1,450 FT', 13), lbl25 = L('25 YEARS #1', 11);
  const lbl1353 = L('1,353 FT', 3), title = L('WILLIS TOWER', 16), sub = L('Chicago · 1973', 9);
  const dim75 = kit.rod(scene, [-6, 0, 0], [6, 0, 0], 0.25, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }); dim75.visible = false;
  [lblSears, bubBig, bubStairs].forEach(o => (o.visible = false));

  // ---------------- tower state ----------------
  const chopT = { 50: c50, 66: c66, 90: c90 };
  const riseH = t => HT * prog(t, T0(1) + 0.15, D(1) - 0.5, ease.inOut);
  const buildY = t => lerp(146, 158, prog(t, T0(15), D(15) + 0.1, ease.linear));
  function tubeTop(tb, t) {
    if (t < T0(1)) return 0;
    let h = Math.min(riseH(t), HT);
    if (tb.top < HT) h = Math.min(h, lerp(HT, tb.top, prog(t, chopT[tb.top / FH] - 0.1, 0.55, ease.inOut)));
    if (t >= T0(15) && t < T0(16)) h = Math.min(tb.top, buildY(t));
    return h;
  }
  let curTops = {};
  const curTop = z => { const j = z < -6 ? -1 : z > 6 ? 1 : 0; return Math.max(curTops[`-1,${j}`] || 0, curTops[`0,${j}`] || 0, curTops[`1,${j}`] || 0); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + sun.position.x * 0, sun.position.y, z + 140); };

  on(t => {
    const inRoom = t >= T0(7) && t < T0(9);
    focusSun(inRoom ? LR.x : 0, inRoom ? LR.z : 0);
    sun.shadow.camera.top = 260; sun.shadow.camera.bottom = -230; sun.shadow.camera.updateProjectionMatrix();
    setGolden(prog(t, T0(20) - 0.3, 1.6));

    // wind amount per beat

    // lot / fence before the tower exists
    lotDirt.visible = fence.visible = t < T0(1) + 1.2;

    // sway
    let sway = 0;
    if (t >= T0(3) && t < T0(4)) sway = -0.03 * prog(t, T0(3), 0.6) * (0.6 + 0.4 * Math.sin((t - T0(3)) * 5));
    if (t >= T0(14) && t < T0(15)) sway = (t < w3 - 0.1 ? 0.007 : 0.02) * Math.sin((t - T0(14)) * 4.2);
    towerRoot.rotation.z = sway;

    // x-ray
    const xr = (t >= T0(5) + 0.2 && t < T0(7)) || (t >= T0(9) && t < T0(11));
    const gap = 5 * prog(t, T0(9) + 0.15, 0.7) * (1 - prog(t, T1(9) - 0.8, 0.6));
    const flexEnv = t >= T0(6) && t < T0(7) ? prog(t, T0(6), 0.4) : 0;
    tubes.forEach(tb => {
      const top = tubeTop(tb, t); curTops[`${tb.i},${tb.j}`] = top;
      tb.plane.constant = top;
      tb.g.visible = top > 0.05;
      const f = tb.edgeMid ? 1.8 * flexEnv * Math.sin((t - T0(6)) * 9) : 0;
      tb.g.position.set(tb.i * (TW + gap) + tb.i * f, 0, tb.j * (TW + gap) + tb.j * f);
      tb.cap.position.y = top + 0.3;
      tb.skinMat.opacity = xr ? 0.22 : 1; tb.skinMat.depthWrite = !xr;
      tb.extM.visible = t >= T0(5) && t < T0(7) || (t >= T0(9) && t < T0(10));
      tb.intM.visible = t >= T0(9) && t < T0(10);
      tb.extMat.color.setHex(tb.edgeMid && flexEnv > 0 ? 0xff2d2d : 0xff7a2e);
    });
    extPlane.constant = t < T0(9) ? HT * prog(t, T0(5) + 0.3, D(5) - 0.8, ease.inOut) : HT;
    intPlane.constant = HT * prog(t, T0(9) + 0.4, 1.4, ease.out);
    skydeck.visible = t >= T0(16);

    // antennas
    antennas.forEach((a, n) => { const k = prog(t, T0(16) + 0.6 + n * 0.3, 1.0, ease.out); a.visible = t >= T0(16) && k > 0.01; a.scale.y = Math.max(0.01, k); });

    // labels: hook
    lblTall.position.set(0, 20, 0); vis(lblTall, t, 0.5, 2.5); if (lblTall.visible) pop(lblTall, t, 0.5);
    lblWindy.position.set(0, 20, 0); vis(lblWindy, t, 2.5, T1(0) + 0.1); if (lblWindy.visible) pop(lblWindy, t, 2.5);
    lbl108.position.set(0, Math.min(riseH(t), HT) + 12, 0); vis(lbl108, t, w108, T0(2)); if (lbl108.visible) pop(lbl108, t, w108);
    lblTube.position.set(-30, 120, 30); vis(lblTube, t, T0(5) + 2.4, T0(6)); if (lblTube.visible) pop(lblTube, t, T0(5) + 2.4);
    lbl9.position.set(0, 236, 0); vis(lbl9, t, T0(9) + 0.3, w75 - 0.05); if (lbl9.visible) pop(lbl9, t, T0(9) + 0.3);
    lbl75.position.set(0, HT + 6, 18 + 2 * gap + 2); vis(lbl75, t, w75, T0(10)); if (lbl75.visible) pop(lbl75, t, w75);
    dim75.position.set(-6, HT + 1.5, 18 + 2 * gap + 1); dim75.visible = t >= w75 && t < T0(10);

    // S10 floor plates slide out east
    const sa = prog(t, T0(10) + 0.2, 1.0, ease.out), sb = prog(t, T0(10) + 1.6, 1.0, ease.out);
    slabA.visible = slabB.visible = t >= T0(10) && t < T0(11);
    slabA.position.set(56 * sa, 50, 0); slabB.position.set(56 * sb, 96, 0);
    lblSears.position.set(56 * sa + 4, 59, 0); vis(lblSears, t, T0(10) + 0.9, T0(11)); if (lblSears.visible) pop(lblSears, t, T0(10) + 0.9);
    bubBig.position.set(56 * sb + 6, 99.5, 4); vis(bubBig, t, T0(10) + 2.4, T0(11)); if (bubBig.visible) pop(bubBig, t, T0(10) + 2.4);

    // S12 chop labels (only the newest is shown)
    lbl50.position.set(-20, 110, -24); vis(lbl50, t, c50, c66); if (lbl50.visible) pop(lbl50, t, c50);
    lbl66.position.set(24, 142, -24); vis(lbl66, t, c66, c90); if (lbl66.visible) pop(lbl66, t, c66);
    lbl90.position.set(6, 190, -24); vis(lbl90, t, c90, T0(13)); if (lbl90.visible) pop(lbl90, t, c90);

    // S14 sway labels
    lbl6.position.set(-6, HT + 11, 0); vis(lbl6, t, w6, w3 - 0.1); if (lbl6.visible) pop(lbl6, t, w6);
    lbl3ft.position.set(-6, HT + 11, 0); vis(lbl3ft, t, w3 - 0.1, T0(15)); if (lbl3ft.visible) pop(lbl3ft, t, w3 - 0.1);

    // S15 construction
    const con = t >= T0(15) && t < T0(16), yb = buildY(t);
    steel.visible = con; steel.position.y = yb;
    steelSets.forEach((m, tb) => (m.visible = tb.top > yb + 2));
    crane.group.visible = con; crane.group.position.y = yb + 0.6;
    const lift = ((t - T0(15)) / 2.2) % 1, A = new THREE.Vector3(36, yb - 14, -6), B = new THREE.Vector3(-6, yb + 13, 6);
    const pp = lift < 0.7 ? A.clone().lerp(new THREE.Vector3(B.x, yb + 13, B.z), ease.inOut(lift / 0.7)) : new THREE.Vector3(B.x, lerp(yb + 13, yb + 7, ease.out((lift - 0.7) / 0.3)), B.z);
    piece.visible = con; piece.position.copy(pp); piece.rotation.y = lift * 1.2;
    if (con) crane.aim(pp.x, pp.y - (yb + 0.6), pp.z);
    workers.forEach((w, n) => { w.p.visible = con; w.p.position.set(w.x + Math.sin(t * 1.3 + n) * 1.2, yb + 0.6, w.z); });
    lblWeek.position.set(0, yb + 32, 0); vis(lblWeek, t, w2, T0(16)); if (lblWeek.visible) pop(lblWeek, t, w2);

    // S16 top out
    lbl1450.position.set(-4, HT + 50, 0); vis(lbl1450, t, w1450, w25 - 0.1); if (lbl1450.visible) pop(lbl1450, t, w1450);
    lbl25.position.set(-4, HT + 50, 0); vis(lbl25, t, w25 - 0.1, T0(17)); if (lbl25.visible) pop(lbl25, t, w25 - 0.1);

    // S17+ the Ledge
    ledges.forEach((g, n) => {
      const k = t < T0(17) ? 0 : prog(t, T0(17) + 0.6 + n * 0.35, 0.9, ease.out);
      g.visible = t >= T0(17); g.position.set(LX + 2.3 * (1 - k), LEDGE_Y, g.userData.z);
    });
    visitors.forEach((v, n) => {
      const g = ledges[v.b]; v.p.visible = t >= T0(17) + 2.2 && t < T0(20);
      v.p.position.set(g.position.x - 1.2 + (n % 2) * 0.4, LEDGE_Y + 0.05, g.userData.z + v.dz); v.p.rotation.y = Math.PI / 2;
    });
    lbl1353.position.set(LX - 5, LEDGE_Y + 6, 0); vis(lbl1353, t, w1353, T0(18)); if (lbl1353.visible) pop(lbl1353, t, w1353);

    // Gus: walks onto the glass (S19), flies to the antenna (S20-21)
    let gOn = false;
    if (t >= T0(19) && t < T0(20)) {
      gOn = true; const k = prog(t, T0(19), 1.6, ease.linear), g2 = ledges[2];
      gusW.position.set(LX - 0.1 - 1.6 * k, LEDGE_Y + 0.06 + Math.abs(Math.sin(t * 10)) * 0.08 * (k < 1), g2.userData.z - 0.3);
      gusW.rotation.y = Math.PI; gus.rotation.z = -0.55 * prog(t, T0(19) + 1.7, 0.4) + 0.2 * prog(t, T0(19) + 2.8, 0.3);
      gus.userData.flap(t, false);
    } else if (t >= T0(20)) {
      gOn = true; const k = prog(t, T0(20) + 0.2, D(20) + 0.6, ease.inOut), a = antennas[0];
      const p0 = new THREE.Vector3(LX - 1.8, LEDGE_Y + 0.1, ledges[2].userData.z), p1 = new THREE.Vector3(a.position.x, HT + 0.3 + a.userData.h + 3.1, 0);
      const p = p0.clone().lerp(p1, k); p.y += Math.sin(k * Math.PI) * 12;
      gusW.position.copy(p); gusW.rotation.y = -0.6 + Math.sin(t * 2) * 0.2 * (k >= 1); gus.rotation.z = 0; gus.userData.flap(t, k < 0.99);
    }
    gusW.visible = gOn;
    bubStairs.position.set(gusW.position.x + 0.1, gusW.position.y + 1.4, gusW.position.z + 0.1);
    vis(bubStairs, t, T0(19) + 2.2, T0(20)); if (bubStairs.visible) pop(bubStairs, t, T0(19) + 2.2);

    // lunch: sticks slide up to the tube heights
    F.sticks.forEach(s => {
      const [i, j] = s.userData.ij, fl = TOPF[`${i},${j}`];
      const k = prog(t, T0(8) + 1.0 + (108 - fl) * 0.012, 1.0, ease.back);
      s.position.y = -0.9 + k * (0.3 + stickTop[fl]);
    });
    F.group.position.y = 3.05 + Math.sin(t * 3) * 0.03;

    // titles
    title.position.set(0, 212, 0); vis(title, t, T0(20) + 0.5, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.5);
    sub.position.set(0, 186, 0); vis(sub, t, T0(20) + 1.0, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const V3 = (...a) => new THREE.Vector3(...a);
  // S0 hook: low fast run north up Wacker Drive beside the river, wind streaks, the empty lot ahead
  dir.add({ t0: 0, from: { pos: [-54, 5, 172], look: [-36, 6, 108] }, to: { pos: [-42, 30, 56], look: [0, 6, 0] }, ease: ease.linear, push: 0, drift: 0.25 });
  // S1 the box shoots up; camera rides the top
  dir.follow(T0(1), (t, u) => {
    const h = Math.max(riseH(t), 6), a = 0.55 + u * 0.7, R = 62 - u * 8;
    return { pos: [Math.sin(a) * R, h + 10 + 6 * u, Math.cos(a) * R], look: [0, Math.max(h - 14, 4), 0] };
  });
  // S2-S3 wind on the flat west face
  dir.add({ t0: T0(2), from: { pos: [-120, 96, 96], look: [0, 108, 0] }, to: { pos: [-70, 72, 76], look: [-10, 112, 0] }, push: 0.05, drift: 0.3 });
  // S4-S5 close on the facade, pull back as the tube columns grow
  dir.add({ t0: T0(4), from: { pos: [-30, 10, 38], look: [-18, 24, 14] }, to: { pos: [-118, 150, 130], look: [0, 100, 0] }, ease: ease.inOut, push: 0, drift: 0.3 });
  // S6 orbit: middle of each wall flexes
  dir.add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 125, radius2: 96, height: 150, height2: 120, a0: -0.7, a1: 0.35, lookY: 110 }, push: 0 });
  // S7-S8 lunch table, fist of cigarettes
  dir.add({ t0: T0(7), orbit: { center: [LR.x, 0, LR.z], radius: 7.5, radius2: 4.6, height: 7.2, height2: 6.2, a0: 1.0, a1: -0.35, lookY: 4.6 }, push: 0 });
  // S9 split into nine tubes (high orbit)
  dir.add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 92, radius2: 72, height: 250, height2: 232, a0: 0.25, a1: 1.25, lookY: 180 }, push: 0 });
  // S10 x-ray from the east: floor plates slide out
  dir.add({ t0: T0(10), from: { pos: [160, 88, 112], look: [34, 72, 0] }, to: { pos: [118, 82, 72], look: [40, 76, 0] }, push: 0, drift: 0.35 });
  // S11-S12 climb the corner as the tubes stop
  const climbKeys = [[T0(11), 80], [c50, 122], [c66, 152], [c90, 196], [T1(12) + 0.2, 242]];
  const climbY = t => { for (let k = 1; k < climbKeys.length; k++) if (t < climbKeys[k][0]) return lerp(climbKeys[k - 1][1], climbKeys[k][1], (t - climbKeys[k - 1][0]) / (climbKeys[k][0] - climbKeys[k - 1][0])); return climbKeys[climbKeys.length - 1][1]; };
  dir.follow(T0(11), (t, u) => { const y = climbY(t), a = 2.0 + u * 0.8, R = 150 - u * 25; return { pos: [Math.sin(a) * R, y, Math.cos(a) * R], look: [0, y - 26, 0] }; });
  // S13 wind swirls off the steps
  dir.add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 160, radius2: 130, height: 250, height2: 215, a0: -1.75, a1: -0.7, lookY: 125 }, push: 0 });
  // S14 the top sways
  dir.add({ t0: T0(14), from: { pos: [44, 236, 62], look: [-6, 206, 0] }, to: { pos: [30, 226, 42], look: [-6, 210, 0] }, push: 0, drift: 0.35 });
  // S15 construction at the top of the frame
  dir.add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 66, radius2: 50, height: 182, height2: 172, a0: 0.55, a1: 1.6, lookY: 160 }, push: 0 });
  // S16 fly up past the top
  dir.add({ t0: T0(16), from: { pos: [-78, 160, 104], look: [0, 190, 0] }, to: { pos: [-62, 262, 84], look: [0, 236, 0] }, push: 0, drift: 0.3 });
  // S17 the Ledge slides out
  dir.add({ t0: T0(17), from: { pos: [-78, 232, 58], look: [-18, 207, 0] }, to: { pos: [-34, 212, 20], look: [-20, 207.5, 0] }, push: 0, drift: 0.3 });
  // S18 looking down past the glass floor
  dir.add({ t0: T0(18), from: { pos: [-27.5, 214.5, 7.5], look: [-20.5, 205.5, 0.5] }, to: { pos: [-25.5, 212.5, 4.5], look: [-27, 188, -2] }, push: 0, drift: 0.25 });
  // S19 Gus on the glass
  dir.add({ t0: T0(19), from: { pos: [-25.5, 209.2, 6.2], look: [-19.4, 207.2, 1.2] }, to: { pos: [-23.2, 208.2, 4.2], look: [-19.8, 207, 1.2] }, push: 0, drift: 0.35 });
  // S20-S21 golden hero orbit, then push in to Gus on the antenna
  const heroAt = t => { const k = prog(t, T0(20), D(20) + 0.12, ease.linear), a = lerp(-1.85, -0.75, k);
    const R = lerp(150, 112, k), y = lerp(150, 196, k);
    return { pos: [Math.sin(a) * R, y, Math.cos(a) * R], look: [0, lerp(168, 182, k), 0] }; };
  dir.follow(T0(20), t => {
    const h = heroAt(Math.min(t, T0(21)));
    if (t < T0(21)) return h;
    const k = prog(t, T0(21), D(21) + 0.6, ease.out), ax = antennas[0].position.x, gy = HT + 0.3 + antennas[0].userData.h + 3;
    const a = -0.75 + (t - T0(21)) * 0.35, close = [ax + Math.sin(a) * 16, gy + 3, Math.cos(a) * 16];
    return { pos: h.pos.map((v, n) => lerp(v, close[n], k)), look: h.look.map((v, n) => lerp(v, [ax, gy, 0][n], k)) };
  });

  dir.punch([T0(2), T0(4), T0(7), w108, w75, c50, c66, c90, w1450, w1353, T0(19) + 2.2, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 2.5, w108, T0(5) + 2.4, T0(9) + 0.3, w75, T0(10) + 0.9, T0(10) + 2.4, w6, w3, w2, w1450, w25, w1353, T0(19) + 2.2, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  [c50, c66, c90].forEach(t => sfx.push({ t: t + 0.4, type: 'thud' }));
  sfx.push({ t: T1(1) - 0.3, type: 'thud' }, { t: T0(8) + 1.4, type: 'ding' }, { t: T0(17) + 1.0, type: 'ding' });

  // overlays draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: key close cameras must see their subject past the city
  const occ = [...cityMeshes]; scene.updateMatrixWorld(true);
  [[[-54, 4, 175], [0, 10, 0]], [[-36, 20, 62], [0, 18, 0]], [[-120, 96, 96], [-18, 108, 0]], [[160, 88, 112], [40, 60, 0]], [[-250, 160, 60], [0, 170, 0]]].forEach(([a, b], n) => {
    if (!kit.isClear(occ, a, b, 2)) console.error(`willis: camera check ${n} blocked`);
  });
  console.error(`willis: ${cityA.length + cityB.length + cityC.length} blocks, cuts ${dir.cutTimes().length}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
