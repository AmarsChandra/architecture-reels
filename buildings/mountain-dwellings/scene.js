// Mountain Dwellings (Ørestad, Copenhagen) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, path, ridge, dotRadius } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- world: flat Ørestad ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.plane(scene, [230, 150], 0xb9d48f, [15, 0.0, -15]);                    // the empty field (site)
  kit.box(scene, [1400, 0.1, 16], 0x55585e, [0, 0, 52]);                     // boulevard
  for (let x = -600; x < 600; x += 12) kit.box(scene, [5, 0.12, 0.3], 0xf2f2f2, [x, 0, 52]);
  kit.box(scene, [1400, 0.12, 5], 0xd9d4cb, [0, 0, 42]);
  for (let x = -300; x <= 300; x += 18) kit.tree(scene, [x, 0, 38], 1.4);
  kit.city(scene, [-520, -420, 520, -190], { seed: 41, minH: 10, maxH: 34, cell: 34, fill: 0.55 });
  kit.city(scene, [-520, 80, 520, 420], { seed: 42, minH: 10, maxH: 30, cell: 34, fill: 0.5 });
  kit.city(scene, [-520, -150, -210, 80], { seed: 43, minH: 10, maxH: 28, cell: 34, fill: 0.45 });
  kit.city(scene, [150, -150, 520, 80], { seed: 44, minH: 10, maxH: 30, cell: 34, fill: 0.45 });
  const rT = rng(5);
  for (let i = 0; i < 40; i++) kit.tree(scene, [-120 + rT() * 260, 0, 60 + rT() * 30], 1.1 + rT());

  // road traffic
  const roadCars = [];
  for (let n = 0; n < 26; n++) {
    const lane = n % 2, c = kit.car(scene, [0, 0, lane ? 48.5 : 55.5], P.cars[n % P.cars.length], lane ? 0 : Math.PI);
    roadCars.push({ c, x0: (n * 61) % 700, v: (lane ? 1 : -1) * (12 + (n % 4) * 1.5) });
  }
  on(t => roadCars.forEach(k => (k.c.position.x = -350 + (((k.x0 + k.v * t) % 700) + 700) % 700)));

  // elevated metro (north side) + two trains
  const MZ = -100, MY = 8;
  kit.box(scene, [1000, 1.2, 10], 0xd2cec6, [0, MY - 1.2, MZ]);
  for (let x = -500; x <= 500; x += 25) kit.box(scene, [2.2, MY - 1.2, 2.2], 0xc4bfb6, [x, 0, MZ]);
  for (const z of [MZ - 2.2, MZ + 2.2]) kit.box(scene, [1000, 0.25, 1.6], 0x6d6a66, [0, MY, z]);
  const trains = [];
  for (let n = 0; n < 2; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let c = 0; c < 3; c++) {
      const x = (c - 1) * 18.4;
      kit.box(g, [17.6, 3.3, 2.9], 0xe4e7ea, [x, 0, 0]);
      kit.box(g, [17.7, 1.1, 3.0], 0x2d3a46, [x, 1.5, 0], { roughness: 0.3 });
      kit.box(g, [17.7, 0.35, 3.0], 0xd23b3b, [x, 0.6, 0]);
      for (let k = -3; k <= 3; k++) kit.box(g, [0.25, 1.15, 3.05], 0xe4e7ea, [x + k * 2.4, 1.5, 0]);
    }
    trains.push({ g, z: n ? MZ + 2.2 : MZ - 2.2, v: n ? -21 : 22, x0: n ? 520 : 310 });
  }
  on(t => trains.forEach((k, n) => {
    let x = -400 + (((k.x0 + k.v * t) % 800) + 800) % 800;
    if (n === 0 && t >= T0(15) && t < T0(17)) x = lerp(-30, 120, (t - T0(15)) / (T0(17) - T0(15)));   // timed pass for the wall shot
    k.g.position.set(x, MY + 0.2, k.z);
  }));

  // ---------------- the mountain: a 6 m grid over an L-shaped footprint ----------------
  const C = 6, H = 3.2, NL = 10;
  const cells = [];
  for (let i = 0; i < 25; i++) for (let j = 0; j < 15; j++) {
    const x = -57 + C * i, z = -57 + C * j;
    if (x > 0 && z > 0) continue;
    const lz = z < 0 ? Math.floor(-z / C) : -1, lx = x < 0 ? Math.floor(-x / C) : -1;
    const L = Math.max(lz, lx);
    cells.push({ x, z, L, wingA: x > 0, face: lz >= lx ? 'z' : 'x' });
  }
  const N = cells.length;                                               // 300
  const unitMat = kit.mat(P.module, { unique: true });
  const glassMat = kit.mat(0x6d8ea8, { roughness: 0.3, unique: true });
  const woodMat = kit.mat(0xb98a5e, { unique: true });
  const unitGeo = new THREE.BoxGeometry(5.8, H - 0.1, 5.8), glassGeo = new THREE.BoxGeometry(4.6, 1.5, 0.2), finGeo = new THREE.BoxGeometry(0.35, H - 0.3, 0.3);
  const units = new THREE.Group(); scene.add(units);
  cells.forEach(c => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(unitGeo, unitMat); b.position.y = H / 2; b.castShadow = b.receiveShadow = true;
    const w = new THREE.Mesh(glassGeo, glassMat); w.position.set(0, H / 2 + 0.1, 2.85);
    const f1 = new THREE.Mesh(finGeo, woodMat); f1.position.set(-2.55, H / 2, 2.95);
    const f2 = new THREE.Mesh(finGeo, woodMat); f2.position.set(2.55, H / 2, 2.95);
    g.add(b, w, f1, f2); c.g = g; c.rotY = c.face === 'x' ? Math.PI / 2 : 0;
    c.final = V3(c.x, c.L * H, c.z); units.add(g);
  });
  // naive slab slots: 15 bays x 10 floors x 2 deep = 300; lowest floors go to the lowest terraces
  const slots = [];
  for (let f = 0; f < NL; f++) for (let b = 0; b < 15; b++) for (let d = 0; d < 2; d++) slots.push({ f, p: V3(3 + C * b, f * H, 17 + C * d) });
  const order = cells.map((c, k) => k).sort((a, b) => cells[a].L - cells[b].L || cells[a].x - cells[b].x || cells[b].z - cells[a].z);
  order.forEach((k, n) => { cells[k].slot = slots[n].p; cells[k].floor = slots[n].f; cells[k].ord = n; });

  // gardens on every roof (own material so they can wilt), planter rail on the low edge
  const gardenMat = kit.mat(P.garden, { unique: true }), crownMat = kit.mat(P.tree, { unique: true });
  const railMat = kit.mat(0x5f9a4a, { unique: true });
  const gardens = [], rG = rng(80);
  const crownGeo = new THREE.IcosahedronGeometry(1.1, 0), trunkGeo = new THREE.CylinderGeometry(0.15, 0.2, 1.2, 6);
  cells.forEach(c => {
    const g = new THREE.Group(); g.position.set(c.x, (c.L + 1) * H, c.z); g.rotation.y = c.rotY; scene.add(g);
    kit.box(g, [5.6, 0.3, 4.4], 0, [0, 0, 0.6], { material: gardenMat });
    kit.box(g, [5.8, 0.8, 0.45], 0, [0, 0, 2.7], { material: railMat });
    if (rG() < 0.45) {
      const tr = new THREE.Mesh(trunkGeo, kit.mat(P.trunk)); tr.position.set((rG() - 0.5) * 3, 0.8, 0.4); tr.castShadow = true;
      const cr = new THREE.Mesh(crownGeo, crownMat); cr.position.set(tr.position.x, 1.9, 0.4); cr.scale.setScalar(0.8 + rG() * 0.5); cr.castShadow = true;
      g.add(tr, cr);
    }
    g.visible = false; gardens.push({ g, c, d: rG() });
  });
  const terracePeople = [];
  cells.filter((c, k) => k % 11 === 3).forEach(c => { const p = kit.person(scene, [c.x + 1.2, (c.L + 1) * H + 0.3, c.z + (c.face === 'z' ? 1.2 : 0)]); p.visible = false; terracePeople.push(p); });

  // garage body: concrete under wing B, open (cut-away) under wing A with colour-banded ceilings
  const garage = new THREE.Group(); scene.add(garage);
  const concrete = kit.mat(0xc4c6c8, { unique: true });
  cells.filter(c => !c.wingA && c.L > 0).forEach(c => kit.box(garage, [C, c.L * H, C], 0, [c.x, 0, c.z], { material: concrete }));
  const BAND = [0x4fb35a, 0x8cc63f, 0xf2d03b, 0xf5a33a, 0xe8702a, 0xe8418f, 0xc23fae, 0x8e44ad, 0x5a5fd6, 0x3fa9f5];
  const bandMats = BAND.map(() => kit.mat(0x9a9ea3, { unique: true, emissive: 0x000000 }));
  for (let L = 1; L < NL; L++) kit.box(garage, [90, 0.35, C], 0, [45, L * H - 0.36, -C * L - C / 2], { material: bandMats[L] });
  kit.box(garage, [90, 0.05, 60], 0x8d9196, [45, 0.02, -30]);                                     // garage floor
  // decks and zig-zag ramps
  const deckMat = kit.mat(0xa9adb2, { unique: true });
  for (const [y, z0] of [[7, -27], [14, -40], [21, -52]]) kit.box(garage, [60, 0.4, -60 - z0], 0, [60, y - 0.4, (z0 - 60) / 2], { material: deckMat });
  const ramp = (x, y0, z0, y1, z1) => { const len = Math.hypot(y1 - y0, z1 - z0); const m = kit.box(garage, [6, 0.3, len], 0, [x, (y0 + y1) / 2 - 0.3, (z0 + z1) / 2], { material: deckMat, center: true }); m.rotation.x = Math.atan2(y1 - y0, z0 - z1); };
  ramp(63, 0, -12, 7, -27); ramp(43, 7, -28, 14, -40); ramp(63, 14, -41, 21, -52);
  for (const z of [-30, -44, -58]) for (const x of [31, 89]) kit.box(garage, [0.8, 21, 0.8], 0xb9bcc0, [x, 0, z]);
  const rP = rng(9);
  for (let n = 0; n < 34; n++) {
    const lev = n % 4, y = [0, 7, 14, 21][lev], z0 = [-6, -27, -40, -52][lev];
    const x = 34 + (Math.floor(n / 4) % 9) * 6.3; if (Math.abs(x - 63) < 4 || Math.abs(x - 43) < 4) continue;
    kit.car(garage, [x, y, z0 - 4 - rP() * 2], P.cars[n % P.cars.length], Math.PI / 2);
  }
  // cave detail: ceiling light tubes, parked rows either side of an aisle at x = 17, bay lines
  const tubeMat = kit.mat(0xffffff, { unique: true, emissive: 0xfff4d8, emissiveIntensity: 1.2 });
  for (let L = 1; L < NL; L++) for (let x = 3; x < 90; x += 6) kit.box(garage, [2.2, 0.12, 0.4], 0, [x, L * H - 0.5, -C * L - C / 2], { material: tubeMat }).castShadow = false;
  for (let z = -15; z > -57; z -= 2.9) for (const x of [11.5, 22.5]) {
    if (rP() < 0.18) continue;
    kit.car(garage, [x, 0, z], P.cars[Math.floor(rP() * P.cars.length)], 0);
  }
  for (let z = -13.5; z > -58; z -= 2.9) for (const x of [11.5, 22.5]) kit.box(garage, [4.8, 0.06, 0.15], 0xf2f2f2, [x, 0.03, z]).castShadow = false;
  kit.box(garage, [1.2, 0.06, 44], 0xf2c14e, [17, 0.03, -36]).castShadow = false;
  // perforated aluminium walls (north + west), plain until the finale
  const alu = kit.mat(0xc9cdd2, { roughness: 0.45, metalness: 0.35, unique: true });
  const WH = NL * H + 0.4;
  kit.box(garage, [150.8, WH, 0.4], 0, [15, 0, -60.2], { material: alu });
  kit.box(garage, [0.4, WH, 90.8], 0, [-60.2, 0, -15], { material: alu });

  // naive parking box
  const naive = new THREE.Group(); scene.add(naive);
  kit.box(naive, [90, 14, 60], 0x9ea2a7, [45, 0, -30]);
  for (const y of [3.2, 7.4, 11.6]) kit.box(naive, [90.3, 1.1, 60.3], 0x3e4348, [45, y, -30]);
  const balcPeople = [], balconies = [];
  for (let n = 0; n < 9; n++) {
    const x = 9 + n * 9.5, y = (2 + (n * 3) % 8) * H;
    balconies.push(kit.box(scene, [4, 0.25, 1.6], 0xe9e5dc, [x, y, 13.2]));
    const p = kit.person(scene, [x, y + 0.25, 13.2]); balcPeople.push(p);
  }
  const bubView = kit.bubble(scene, 'Nice view…', [9 + 8 * 9.5, (2 + 24 % 8) * H + 2.3, 13.2], 3.2);
  const bubWall = kit.bubble(scene, 'A wall?!', [9 + 7 * 9.5, (2 + 21 % 8) * H + 2.3, 13.2], 3.2);

  // ---------------- props ----------------
  // site outline + hook crowd
  const outline = new THREE.Group(); scene.add(outline);
  const ol = [[-60, -60], [90, -60], [90, 0], [0, 0], [0, 30], [-60, 30], [-60, -60]];
  for (let k = 1; k < ol.length; k++) { const [x0, z0] = ol[k - 1], [x1, z1] = ol[k]; kit.box(outline, [Math.abs(x1 - x0) + 0.6, 0.15, Math.abs(z1 - z0) + 0.6], 0xff6b3d, [(x0 + x1) / 2, 0.05, (z0 + z1) / 2]); }
  const crowd = kit.crowd(scene, 70, [-50, -80, 90, -66], 0, 3);
  const lblHomes = kit.label(scene, '80 HOMES', [10, 26, -45], 13);
  const lblPark = kit.label(scene, '+ 2x PARKING', [10, 13, -45], 10, { color: '#ffd84a' });

  // cars driving up the zig-zag ramps
  const carPath = path([[110, 0, -9], [63, 0, -9], [63, 0, -12], [63, 7, -27], [61, 7, -29], [45, 7, -29], [43, 7, -30], [43, 14, -40], [45, 14, -41], [61, 14, -41], [63, 14, -42], [63, 21, -52], [64, 21, -55], [86, 21, -56]]);
  const driving = [];
  for (let n = 0; n < 12; n++) { const g = new THREE.Group(); scene.add(g); const c = kit.car(g, [0, 0, 0], P.cars[(n * 3) % P.cars.length], -Math.PI / 2); driving.push({ g, off: n * carPath.len / 12 }); }
  const aisleCar = kit.car(scene, [18.3, 0, -55], 0xf2c14e, -Math.PI / 2); aisleCar.visible = false;
  const lbl480 = kit.label(scene, '480 CARS', [72, 10, -33], 4, { depthTest: false });

  // 10 storeys dimension
  const dim10 = kit.rod(scene, [-64, 0, 34], [-64, NL * H, 34], 0.35, 0xff6b3d);
  const lbl10 = kit.label(scene, '10 STOREYS', [-64, NL * H + 5, 34], 6);

  // wilting gag + rain + tank + pipes
  const bucketGuy = kit.person(scene, [0, 0, 0], 1.15); const bucket = kit.box(scene, [0.5, 0.5, 0.5], 0x3fa9f5, [0, 0, 0]);
  const bubBack = kit.bubble(scene, 'My back!', [0, 0, 0], 2.2);
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), kit.mat(0xbfe3ff, { unique: true, transparent: true, opacity: 0.75 }), 900);
  rain.castShadow = false; rain.frustumCulled = false; scene.add(rain);
  const rR = rng(33), drops = []; for (let n = 0; n < 900; n++) drops.push([-50 + rR() * 150, rR() * 70, -70 + rR() * 110, 26 + rR() * 10]);
  const dm = new THREE.Object3D();
  const tank = new THREE.Group(); tank.position.set(104, 0, -40); scene.add(tank);
  const tankM = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 7, 20), kit.mat(0x4f8fd6, { roughness: 0.4 })); tankM.position.y = 3.5; tankM.castShadow = true; tank.add(tankM);
  kit.box(tank, [8.6, 0.6, 8.6], 0xd9d4cb, [0, 0, 0]);
  const lblTank = kit.label(scene, 'RAIN TANK', [104, 12, -40], 3.4);
  const pipeMat = kit.mat(0x3fa9f5, { unique: true, emissive: 0x3fa9f5, emissiveIntensity: 0.2 });
  const riser = kit.rod(scene, [104, 7, -40], [91, NL * H + 0.6, -55], 0.4, 0, { material: pipeMat });
  const pipes = []; for (let L = 0; L < NL; L++) pipes.push(kit.rod(scene, [90.5, (L + 1) * H + 0.6, -C * L - 0.3], [0.5, (L + 1) * H + 0.6, -C * L - 0.3], 0.22, 0, { material: pipeMat }));

  // lost driver + 16 m dimension
  const lost = kit.person(scene, [15.6, 0, -41], 1.1);
  const bubCar = kit.bubble(scene, "Where's my car?", [15.6, 2.3, -41], 1.6);
  const dim16 = kit.rod(scene, [28, 0.1, -33], [28, 5 * H - 0.4, -33], 0.18, 0xff6b3d);
  const lbl16 = kit.label(scene, '16 m', [27, 8.5, -32], 2.6);

  // inclined elevator
  const EA = V3(5, 0.4, -13), EB = V3(5, 24.4, -58);
  kit.rod(garage, [5.9, 0.4, -13], [5.9, 24.4, -58], 0.12, 0x555b61);
  kit.rod(garage, [4.1, 0.4, -13], [4.1, 24.4, -58], 0.12, 0x555b61);
  kit.box(garage, [4, 0.3, 4], 0xe9e5dc, [5, 24.1, -59]);
  const cab = new THREE.Group(); scene.add(cab);
  kit.box(cab, [2.4, 0.25, 3], 0x3a3f47, [0, 0, 0]);
  kit.box(cab, [2.4, 0.25, 3], 0xff6b3d, [0, 2.1, 0]);
  kit.box(cab, [2.3, 1.9, 2.9], 0, [0, 0.22, 0], { material: kit.mat(0xa8d4ee, { transparent: true, opacity: 0.45, roughness: 0.2, unique: true }) });
  for (const [dx, dz] of [[1.1, 1.4], [-1.1, 1.4], [1.1, -1.4], [-1.1, -1.4]]) kit.box(cab, [0.12, 2.1, 0.12], 0xff6b3d, [dx, 0.1, dz]);
  const rider = kit.person(cab, [0.3, 0.25, 0.4]);
  const cabAt = k => EA.clone().lerp(EB, k);
  const lblLift = kit.label(scene, 'INCLINED ELEVATOR', [16, 16, -36], 2.4);

  // facade dots (instanced, punched in during the finale)
  const dotGeo = new THREE.CircleGeometry(1, 10);
  const dotsList = [], SP = 0.9, maxR = 0.43;
  for (let x = 90 - SP / 2; x > -60; x -= SP) for (let y = SP / 2; y < WH - 0.3; y += SP) dotsList.push({ s: 90 - x, v: y / WH, p: [x, y, -60.58], r: Math.PI });
  for (let z = -60 + SP / 2; z < 30; z += SP) for (let y = SP / 2; y < WH - 0.3; y += SP) dotsList.push({ s: 150 + (z + 60), v: y / WH, p: [-60.58, y, z], r: -Math.PI / 2 });
  const dots = new THREE.InstancedMesh(dotGeo, (() => { const m = kit.mat(0x22272d, { roughness: 0.9, unique: true }); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; })(), dotsList.length);
  dots.castShadow = false; dots.frustumCulled = false; scene.add(dots);
  dotsList.forEach((d, n) => { d.rad = dotRadius(d.s, d.v, maxR); d.tr = d.v * 1.0 + ((n * 0.6180339) % 1) * 0.5; });
  let dotsK = -1;
  const setDots = t => {
    const u = t - (T0(17) + 0.5);
    const key = u < 0 ? -1 : u > 4.2 ? 99 : Math.round(u * 30);
    if (key === dotsK) return; dotsK = key;
    dotsList.forEach((d, n) => {
      const k = clamp((u - d.tr) / 0.25);
      dm.position.set(...d.p); dm.rotation.set(0, d.r, 0); dm.scale.setScalar(Math.max(1e-4, d.rad * ease.back(k))); dm.updateMatrix(); dots.setMatrixAt(n, dm.matrix);
    });
    dots.instanceMatrix.needsUpdate = true;
  };
  const lblEverest = kit.label(scene, 'MOUNT EVEREST', [-68, 43, -68], 9);

  // titles + Gus
  const title = kit.label(scene, 'MOUNTAIN DWELLINGS', [10, 58, -20], 11);
  const sub = kit.label(scene, 'Copenhagen · BIG · 2008', [10, 49, -20], 5.5);
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const bubSnow = kit.bubble(scene, 'Snow soon?', [0, 0, 0], 0.9);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.4);
  const top = cells.find(c => c.x === -57 && c.z === -57), TOPY = (top.L + 1) * H + 0.3;

  bubSnow.material.depthTest = false; bubView.material.depthTest = false; bubWall.material.depthTest = false;
  [lblHomes, lblPark, lbl480, lbl10, lblTank, lbl16, lblLift, lblEverest, title, sub, bubView, bubWall, bubBack, bubCar, bubSnow, bubNext].forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, t1 = 1e9, dur = 0.45) => { o.visible = t >= t0 && t < t1; if (o.visible) kit.popScale(o, prog(t, t0, dur, ease.back)); };
  const GREEN = new THREE.Color(P.garden), BROWN = new THREE.Color(0xb59a5a), TGREEN = new THREE.Color(P.tree), TBROWN = new THREE.Color(0xa88b4c);
  const GREY = new THREE.Color(0x9a9ea3);
  const wPark = at(/twice/i) ?? T0(0) + 2.5, w80 = at(/^80/) ?? T0(0) + 1, w480 = at(/480/) ?? T0(5) + 0.3, w10 = at(/^10/, T0(7)) ?? T0(7) + 3.5, w16 = at(/^16/) ?? T0(11) + 2.5;
  const wEv = at(/Everest/i) ?? T0(18) + 1.5;
  const bucketCell = cells.find(c => c.wingA && c.L === 4 && c.x === 45);

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gold);
    const inside = (t >= T0(11) && t < T0(15)) ? (t < T0(12) ? 0.6 : t < T0(13) ? lerp(0.6, 0.8, prog(t, T0(12), 2)) : 0.8) : 1;
    hemi.intensity = (1.5 - 0.5 * gold) * inside;

    // S0 hook: outline, crowd, labels
    outline.visible = t < T0(4); outline.scale.set(1, 1, 1);
    crowd.forEach((p, n) => { p.visible = t < T0(4); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -50 + (((x0 + 50) + t * (2.0 + (n % 5) * 0.4)) % 140); p.position.y = Math.abs(Math.sin(t * 9 + n)) * 0.12; });
    pop(lblHomes, t, w80 - 0.1, T0(1));
    pop(lblPark, t, wPark - 0.1, T0(1));

    // naive phase: garage box + slab of units (S1..S3), then transform (S4)
    const rise = prog(t, T0(1) + 0.2, 1.4, ease.out);
    const grow = prog(t, T0(4) + 0.2, 1.4, ease.inOut);
    naive.visible = t >= T0(1) && grow < 1; naive.scale.y = Math.max(0.001, rise * (1 - grow));
    garage.visible = t >= T0(4); garage.scale.y = Math.max(0.001, grow);
    cells.forEach(c => {
      if (t < T0(1)) { c.g.visible = false; return; }
      c.g.visible = true;
      const d0 = T0(4) + 0.7 + (c.ord / N) * 2.2, k = prog(t, d0, 0.9);
      const fr = clamp(rise * 1.15 - c.floor * 0.012);
      const p = c.slot.clone(); p.y *= fr;
      const pos = p.lerp(c.final, k); pos.y += Math.sin(k * Math.PI) * 8;
      c.g.position.copy(pos); c.g.rotation.y = lerp(0, c.rotY, k);
      c.g.scale.y = Math.max(0.01, t < T0(4) ? fr : 1);
    });
    balconies.forEach(b => (b.visible = t >= T0(2) && t < T0(4)));
    balcPeople.forEach((p, n) => { p.visible = t >= T0(2) && t < T0(4); p.rotation.y = Math.sin(t * 3 + n) * 0.4; });
    pop(bubView, t, T0(3) + 0.4, T0(4)); pop(bubWall, t, T0(3) + 1.6, T0(4));

    // S5 cars driving up
    driving.forEach(dv => {
      const d = ((dv.off + (t - T0(4)) * 9) % carPath.len + carPath.len) % carPath.len;
      const p = carPath.at(d), q = carPath.at(d + 1);
      dv.g.visible = t >= T0(4) + 1.2 && d > 2 && d < carPath.len - 2;
      dv.g.position.copy(p); dv.g.lookAt(q);
    });
    pop(lbl480, t, w480 - 0.1, T0(6));

    // S7 gardens pop by level
    gardens.forEach(gd => { const ta = T0(7) + 0.2 + gd.c.L * 0.32 + gd.d * 0.3; gd.g.visible = t >= ta; if (gd.g.visible) { const s = Math.max(0.01, prog(t, ta, 0.4, ease.back)); gd.g.scale.set(s, s, s); } });
    terracePeople.forEach((p, n) => { p.visible = t >= T0(7) + 1.5; p.rotation.y = t * 0.5 + n; });
    kit.growRod(dim10, t >= T0(7) && t < T0(8) ? prog(t, w10 - 0.6, 0.8, ease.out) : 0);
    pop(lbl10, t, w10 - 0.1, T0(8));

    // S8 wilting -> S10 green again
    const wilt = clamp(prog(t, T0(8) + 0.4, 1.0) - prog(t, T0(10) + 1.4, 1.6));
    gardenMat.color.copy(GREEN).lerp(BROWN, wilt); crownMat.color.copy(TGREEN).lerp(TBROWN, wilt); railMat.color.set(0x5f9a4a).lerp(BROWN, wilt * 0.7);
    const bOn = t >= T0(8) && t < T0(10);
    bucketGuy.visible = bucket.visible = bOn;
    if (bOn) {
      const k = prog(t, T0(8), D(8) + D(9), ease.linear), bc = bucketCell;
      const x = bc.x - 6 + k * 10, y = (bc.L + 1) * H + 0.3;
      bucketGuy.position.set(x, y + Math.abs(Math.sin(t * 7)) * 0.15, bc.z + 1.4); bucketGuy.rotation.z = Math.sin(t * 5) * 0.08;
      bucket.position.set(x + 0.45, y + 0.5, bc.z + 1.4);
      bubBack.position.set(x, y + 2.3, bc.z + 1.4);
    }
    pop(bubBack, t, T0(8) + 2.2, T0(10));
    rain.visible = t >= T0(9) - 0.1 && t < T1(10);
    if (rain.visible) {
      drops.forEach(([x, y0, z, v], n) => { const y = ((y0 - (t * v)) % 70 + 70) % 70; dm.position.set(x, y, z); dm.rotation.set(0, 0, 0.1); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(n, dm.matrix); });
      rain.instanceMatrix.needsUpdate = true;
    }
    tank.visible = t >= T0(10) - 0.05; tank.scale.y = Math.max(0.01, prog(t, T0(10), 0.5, ease.back));
    pop(lblTank, t, T0(10) + 0.4, T0(11));
    kit.growRod(riser, t >= T0(10) ? prog(t, T0(10) + 0.6, 0.8) : 0);
    pipes.forEach((m, L) => kit.growRod(m, t >= T0(10) ? prog(t, T0(10) + 1.2 + L * 0.2, 0.7) : 0));
    pipeMat.emissiveIntensity = 0.2 + 1.2 * Math.max(0, Math.sin((t - T0(10)) * 5)) * (t > T0(10) + 1.2 && t < T0(11));

    // S11 lost driver, 16 m
    lost.visible = t >= T0(11) && t < T0(12); lost.rotation.y = Math.sin(t * 2.5) * 1.2;
    pop(bubCar, t, T0(11) + 0.8, T0(12));
    aisleCar.visible = t >= T0(11) && t < T0(12); aisleCar.position.z = lerp(-56, -20, prog(t, T0(11), D(11), ease.linear));
    kit.growRod(dim16, t >= T0(11) && t < T0(12) ? prog(t, w16 - 0.7, 0.8, ease.out) : 0);
    pop(lbl16, t, w16 - 0.1, T0(12));

    // S12 colour bands, level by level
    bandMats.forEach((m, L) => {
      const k = prog(t, T0(12) + 0.4 + L * 0.33, 0.35);
      m.color.copy(GREY).lerp(new THREE.Color(BAND[L]), k);
      m.emissive.set(BAND[L]); m.emissiveIntensity = k * (0.35 + 0.5 * Math.max(0, 1 - Math.abs(t - (T0(12) + 0.6 + L * 0.33)) * 2));
    });

    // S13-S14 elevator (+ Gus)
    const ek = t < T0(13) ? 0 : t < T0(14) ? prog(t, T0(13), D(13) + 0.12, ease.linear) * 0.62 : 0.62 + 0.38 * prog(t, T0(14), D(14) * 0.85, ease.out);
    const cp = cabAt(ek); cab.position.copy(cp);
    pop(lblLift, t, T0(13) + 0.5, T0(14));
    let gusOn = false;
    if (t >= T0(14) && t < T0(15)) {
      gusOn = true;
      const k = prog(t, T0(14) - 0.2, 0.9, ease.out);
      gus.position.set(cp.x + lerp(6, 0, k), cp.y + 2.35 + lerp(4, 0, k), cp.z + lerp(4, 0.4, k));
      gus.rotation.y = k < 0.98 ? 0.9 : 0.9 + Math.sin(t * 1.7) * 0.5; gus.userData.flap(t, k < 0.98);
      if (t > T0(14) + 2.6) gus.rotation.y = 1.6 + Math.sin(t * 6) * 0.15;   // staring up the slope, waiting
      bubSnow.position.set(gus.position.x, gus.position.y + 0.9, gus.position.z + 1.0);
    } else if (t >= T0(20) - 0.2) {
      gusOn = true; const k = prog(t, T0(20) - 0.2, 1.1, ease.out);
      gus.position.set(top.x + lerp(-14, 0.5, k), TOPY + lerp(10, 0, k), top.z + lerp(-10, 1.4, k)); gus.rotation.y = 0.8 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
      bubNext.position.set(gus.position.x - 0.3, gus.position.y + 1.5, gus.position.z);
    }
    gus.visible = gusOn;
    pop(bubSnow, t, T0(14) + 2.8, T0(15));
    pop(bubNext, t, T0(20) + 1.0);

    // S17-S18 facade dots, Everest
    dots.visible = t >= T0(17);
    if (dots.visible) setDots(t);
    pop(lblEverest, t, wEv - 0.1, T0(19));

    // S19 title
    pop(title, t, T0(19) + 0.6, T0(20));
    pop(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- visibility check for close shots ----------------
  cells.forEach(c => { c.g.position.copy(c.final); c.g.rotation.y = c.rotY; c.g.visible = true; });
  gardens.forEach(gd => (gd.g.visible = true)); garage.visible = true; naive.visible = false;
  scene.updateMatrixWorld(true);
  const occ = []; [units, garage, ...gardens.map(g => g.g)].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const check = (name, from, to) => { if (!kit.isClear(occ, from, to, 1.0)) console.error(`BLOCKED: ${name} ${from.map(v => v.toFixed?.(1) ?? v)} -> ${to}`); };

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const bc = bucketCell, bcy = (bc.L + 1) * H;
  const shots = [
    // S0 hook: skim alongside the speeding metro, site beyond
    { t0: 0, from: { pos: [-112, 12.5, -112], look: [-70, 7, -80] }, to: { pos: [-28, 17, -118], look: [10, 10, -45] }, ease: ease.linear, push: 0, drift: 0.12 },
    // S1 blocks rise
    { t0: T0(1), from: { pos: [150, 22, 70], look: [40, 10, -5] }, to: { pos: [125, 40, 50], look: [45, 12, -5] }, drift: 0.3 },
    // S2-S3 push between the blocks to the balconies
    { t0: T0(2), from: { pos: [140, 8, -8], look: [62, 12, 12] }, to: { pos: [104, 15, -4], look: [80, 15, 13] }, push: 0.05, drift: 0.6 },
    // S4 transform: wide orbit
    { t0: T0(4), orbit: { center: [15, 8, -15], radius: 150, radius2: 120, height: 60, height2: 45, a0: 2.0, a1: 1.1, lookY: 6 }, push: 0 },
    // S5 garage cut-away from the open east end
    { t0: T0(5), from: { pos: [122, 4, -22], look: [60, 5, -36] }, to: { pos: [100, 9, -40], look: [45, 11, -44] }, drift: 0.12 },
    // S6-S7 gardens pop, sweep over the terraces
    { t0: T0(6), orbit: { center: [10, 10, -15], radius: 95, radius2: 70, height: 42, height2: 28, a0: 1.2, a1: -0.5, lookY: 8 }, push: 0 },
    // S8-S9 close on wilting terraces, bucket guy, rain starts
    { t0: T0(8), from: { pos: [bc.x + 32, bcy + 15, bc.z + 34], look: [bc.x, bcy + 1, bc.z] }, to: { pos: [bc.x + 9, bcy + 5, bc.z + 15], look: [bc.x - 1, bcy + 1, bc.z] }, push: 0.05, drift: 0.3 },
    // S10 tank + glowing pipes
    { t0: T0(10), from: { pos: [130, 12, -12], look: [102, 6, -40] }, to: { pos: [108, 34, 12], look: [55, 16, -25] }, drift: 0.15 },
    // S11 inside the dark cave
    { t0: T0(11), from: { pos: [28, 2.0, -13.2], look: [24, 2.5, -41] }, to: { pos: [6, 3.4, -18], look: [12, 4, -41] }, ease: ease.linear, push: 0, drift: 0.1 },
    // S12 colour bands
    { t0: T0(12), from: { pos: [8, 2, -14], look: [40, 14, -40] }, to: { pos: [14, 10, -36], look: [50, 22, -58] }, ease: ease.linear, push: 0, drift: 0.15 },
    // S15-S16 along the blank north wall, train below
    { t0: T0(15), from: { pos: [125, 12.8, -117], look: [85, 13, -60] }, to: { pos: [5, 15, -117], look: [-35, 14, -60] }, ease: ease.linear, push: 0, drift: 0.05 },
    // S17 dots punch in (close, gliding)
    { t0: T0(17), from: { pos: [12, 11, -82], look: [-2, 12, -60] }, to: { pos: [-42, 17, -84], look: [-58, 16, -58] }, ease: ease.linear, push: 0, drift: 0.05 },
    // S18 pull back: Everest
    { t0: T0(18), from: { pos: [-90, 16, -100], look: [-40, 16, -55] }, to: { pos: [-125, 27, -125], look: [-30, 15, -30] }, ease: ease.out, push: 0, drift: 0.1 },
    // S19 golden hero
    { t0: T0(19), orbit: { center: [10, 12, -15], radius: 115, radius2: 85, height: 50, height2: 36, a0: 1.0, a1: -0.2, lookY: 14 }, push: 0 },
  ];
  shots.forEach(s => dir.add(s));
  // S13 elevator follow (camera up-slope, looking back down at the cabin)
  dir.follow(T0(13), (t, u) => { const p = cab.position; return { pos: [p.x + 12 - 2 * u, p.y + 3.2, p.z - 8 + 1.5 * u], look: [p.x, p.y + 1.2, p.z + 1] }; });
  // S14 Gus gag at the top of the elevator
  dir.follow(T0(14), (t, u) => { const p = cab.position; return { pos: [p.x + lerp(12, 7, u), p.y + 2.6, Math.max(-59.3, p.z - 2)], look: [p.x, p.y + 2.5, p.z + 0.3] }; });
  // S20 Gus on the summit terrace
  dir.follow(T0(20), (t, u) => { const a = lerp(-0.7, 1.1, u), r = lerp(11, 6.5, u); return { pos: [top.x + 1 + Math.sin(a) * r, TOPY + lerp(4, 2.2, u), top.z + 1 + Math.cos(a) * r], look: [top.x + 0.5, TOPY + 0.9, top.z + 1.2] }; });

  // visibility of the close shots
  check('S8 from', shots[6].from.pos, [bc.x, bcy + 1, bc.z]); check('S8 to', shots[6].to.pos, [bc.x, bcy + 1, bc.z]);
  check('S11', shots[8].to.pos, [17, 1, -41]); check('S5', shots[4].to.pos, [60, 7, -45]);
  for (const u of [0, 0.5, 1]) {
    const p = cabAt(u * 0.72); check(`S13 u${u}`, [p.x + 12 - 2 * u, p.y + 3.2, p.z - 8 + 1.5 * u], [p.x, p.y + 1.2, p.z]);
    const a2 = lerp(-0.7, 1.1, u), r2 = lerp(11, 6.5, u); check(`S20 u${u}`, [top.x + 1 + Math.sin(a2) * r2, TOPY + lerp(4, 2.2, u), top.z + 1 + Math.cos(a2) * r2], [top.x + 0.5, TOPY + 0.9, top.z + 1.2]);
  }

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(6), T0(9), T0(15), w80, w480, w10, w16, wEv, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w80, wPark, T0(3) + 0.4, w480, w10, T0(10) + 0.4, w16, T0(13) + 0.5, T0(14) + 2.8, wEv, T0(19) + 0.6, T0(20) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let L = 1; L < NL; L += 2) sfx.push({ t: T0(12) + 0.4 + L * 0.33, type: 'ding' });
  sfx.push({ t: T0(4) + 3.6, type: 'thud' }, { t: T0(10) + 1.2, type: 'ding' });

  console.error(`mountain: ${N} units, ${dotsList.length} facade dots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
