// Farnsworth House — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: the Fox River runs along +x between z = 18 and z = 44. The meadow (y = 0) lies north of it (z < 18).
// The house sits at the origin, long axis along x, front (glass + terrace side) facing the river (+z).
import { streakTexture, flowPlane, travertineTexture, leafyTree, cottage, particles, scatter } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wordAt = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90 }); sun.shadow.camera.updateProjectionMatrix();
  scene.fog.near = 110; scene.fog.far = 460;

  // ---------------- terrain: meadow, river, banks ----------------
  const RZ0 = 18, RZ1 = 44, RIVER_Y = -0.7;
  const grassMat = kit.mat(0x9ccf7a, { unique: true });
  const g1 = new THREE.Mesh(new THREE.PlaneGeometry(1400, 800), grassMat); g1.rotation.x = -Math.PI / 2; g1.position.set(0, 0, RZ0 - 400); g1.receiveShadow = true; scene.add(g1);
  const g2 = new THREE.Mesh(new THREE.PlaneGeometry(1400, 800), grassMat); g2.rotation.x = -Math.PI / 2; g2.position.set(0, 0, RZ1 + 400); g2.receiveShadow = true; scene.add(g2);
  kit.box(scene, [1400, 0.6, RZ1 - RZ0 + 2], 0x6e6250, [0, -1.6, (RZ0 + RZ1) / 2]);            // river bed
  for (const z of [RZ0, RZ1]) kit.box(scene, [1400, 1.2, 1.2], 0x8a7a5e, [0, -1.15, z]);       // muddy banks
  const riverTex = streakTexture(3, { base: '#5d9fbd' });
  const river = flowPlane(scene, [1400, RZ1 - RZ0], [0, RIVER_Y, (RZ0 + RZ1) / 2], { tex: riverTex, repeat: [90, 2.5], speed: 0.9 });
  const floodTex = streakTexture(11, { base: '#7a9ea6', streak: 'rgba(236,240,226,' });
  const flood = flowPlane(scene, [900, 700], [0, RIVER_Y, -80], { tex: floodTex, repeat: [60, 46], speed: 1.1 });
  flood.visible = false;

  // grass tufts, wildflowers, reeds
  const r0 = rng(21);
  const tuftMat = kit.mat(0x7fb85f, { unique: true });
  const tufts = scatter(scene, new THREE.ConeGeometry(0.14, 0.55, 4).translate(0, 0.27, 0), tuftMat, 3500, [-110, -70, 110, RZ0 - 0.5], r0,
    { skip: (x, z) => Math.abs(x) < 13 && Math.abs(z) < 5.5 });
  const flowerMats = [0xfafafa, 0xf5d142, 0xb68ad9].map(c => kit.mat(c, { unique: true }));
  flowerMats.forEach((m, n) => scatter(scene, new THREE.SphereGeometry(0.12, 5, 4).translate(0, 0.45, 0), m, 260, [-90, -50, 90, RZ0 - 1], rng(30 + n), { skip: (x, z) => Math.abs(x) < 13 && Math.abs(z) < 5.5 }));
  const reedMat = kit.mat(0x6e8f45, { unique: true });
  for (const z of [RZ0 + 0.6, RZ1 - 0.6]) scatter(scene, new THREE.CylinderGeometry(0.04, 0.06, 1.8, 4).translate(0, 0.9, 0), reedMat, 700, [-200, z - 0.8, 200, z + 0.8], rng(z | 0), { y: -0.9 });

  // trees (season-tinted crowns)
  const crownMats = [kit.mat(0x5f9e4a, { unique: true, flatShading: true }), kit.mat(0x6fae55, { unique: true })];
  crownMats.forEach(m => (m.flatShading = true));
  const trunkMat = kit.mat(0x7a5a40, { unique: true });
  const trees = [];
  const rT = rng(5);
  const addTree = (x, z, s) => trees.push(leafyTree(scene, [x, 0, z], s, crownMats[trees.length % 2], trunkMat, trees.length + 1));
  for (let x = -220; x < 220; x += 7 + rT() * 6) {                      // near bank (house side), gap in front of the house
    if (x > -52 && x < 26) continue;
    addTree(x, 11 + rT() * 5, 1.0 + rT() * 0.6);
  }
  for (let x = -220; x < 220; x += 5 + rT() * 5) addTree(x, RZ1 + 3 + rT() * 6, 1.0 + rT() * 0.7);    // far bank
  for (let n = 0; n < 60; n++) addTree(-220 + rT() * 440, RZ1 + 12 + rT() * 40, 1.1 + rT() * 0.6);
  for (let n = 0; n < 150; n++) {                                        // grove behind the house
    const x = -160 + rT() * 320, z = -22 - rT() * 60;
    addTree(x, z, 1.1 + rT() * 0.7);
  }
  const maple = leafyTree(scene, [17, 0, -10], 1.5, crownMats[0], trunkMat, 99); trees.push(maple);   // the big sugar maple by the house

  // country road behind the grove + cars, farm, water tower
  kit.box(scene, [1400, 0.08, 7], 0x5d5f63, [0, 0, -96]);
  const cars = [];
  for (let n = 0; n < 8; n++) cars.push({ g: kit.car(scene, [0, 0, -96 + (n % 2 ? 1.8 : -1.8)], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x3a3f47][n % 5], n % 2 ? Math.PI : 0), x0: n * 55, v: n % 2 ? -13 : 15 });
  on(t => cars.forEach(c => { c.g.position.x = -250 + (((c.x0 + c.v * t) % 500) + 500) % 500; }));
  const barn = new THREE.Group(); barn.position.set(-120, 0, -125); scene.add(barn);
  kit.box(barn, [14, 7, 10], 0xa8402f, [0, 0, 0]); kit.box(barn, [15, 0.6, 11], 0xf4f1ea, [0, 7, 0]);
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 14, 12), kit.mat(0xd6d8d9)); silo.position.set(-108, 7, -125); silo.castShadow = true; scene.add(silo);
  const tower = new THREE.Group(); tower.position.set(140, 0, -150); scene.add(tower);
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) kit.box(tower, [0.5, 24, 0.5], 0x9aa2aa, [dx, 0, dz]);
  const tank = new THREE.Mesh(new THREE.SphereGeometry(5, 14, 10), kit.mat(0xe8eef2)); tank.position.y = 27; tank.castShadow = true; tower.add(tank);

  // canoe with two paddlers
  const canoe = new THREE.Group(); scene.add(canoe);
  kit.box(canoe, [5, 0.5, 0.9], 0xd8572f, [0, -0.2, 0]);
  const paddlers = [kit.person(canoe, [1.2, -0.3, 0], 0.75), kit.person(canoe, [-1.2, -0.3, 0], 0.75)];
  const paddles = paddlers.map((p, n) => { const pv = new THREE.Group(); pv.position.set(n ? -1.2 : 1.2, 0.8, 0); canoe.add(pv); kit.box(pv, [0.08, 2.0, 0.08], 0x8a6a4a, [0, -1.2, 0.7]); return pv; });
  on(t => {
    canoe.position.set(-140 + ((t * 3.4) % 300), RIVER_Y + 0.25, 29); canoe.rotation.z = Math.sin(t * 2) * 0.03;
    paddles.forEach((p, n) => { p.rotation.z = Math.sin(t * 3.2 + n * 3.1) * 0.6; p.rotation.x = n ? Math.PI : 0; });
  });

  // ---------------- the house ----------------
  const FL = 1.6, SLAB = 0.4, CH = 2.9, L = 23.5, WD = 8.5;   // floor top, slab, clear height, length, width
  const XW = -L / 2, XE = L / 2, ZN = -WD / 2, ZS = WD / 2;
  const RB = FL + CH, RT = RB + 0.38;                           // roof bottom / top
  const house = new THREE.Group(); scene.add(house);
  const trav = travertineTexture(4); trav.repeat.set(L / 2.4, WD / 2.4);
  const travMat = new THREE.MeshStandardMaterial({ map: trav, roughness: 0.7 });
  const primer = kit.mat(0x9b4b3a, { unique: true, roughness: 0.6 });
  const white = kit.mat(0xf6f5f0, { unique: true, roughness: 0.45 });
  const roofMat = kit.mat(0xeeece6, { unique: true });
  const steel = [];                                             // pieces that get painted: {m, x}
  // floor: rises during S4
  const floorG = new THREE.Group(); house.add(floorG);
  kit.box(floorG, [L - 0.1, SLAB, WD - 0.1], 0, [0, FL - SLAB, 0], { material: travMat });
  const roofG = new THREE.Group(); house.add(roofG);
  const roofSlab = kit.box(roofG, [L - 0.1, RT - RB, WD - 0.1], 0, [0, RB, 0], { material: roofMat });
  for (const [g, y0, h] of [[floorG, FL - 0.48, 0.55], [roofG, RB - 0.08, 0.5]]) {
    for (let k = 0; k < 10; k++) {                                // fascia channels in 10 pieces (paint sweep)
      const x = XW + (k + 0.5) * L / 10;
      for (const z of [ZN - 0.06, ZS + 0.06]) steel.push({ m: kit.box(g, [L / 10 + 0.01, h, 0.14], 0, [x, y0, z], { material: primer }), x });
    }
    for (const x of [XW - 0.06, XE + 0.06]) steel.push({ m: kit.box(g, [0.14, h, WD + 0.26], 0, [x, y0, 0], { material: primer }), x });
  }
  // 8 wide-flange columns (two rows of four), welded to the outside of the fascia
  const COLX = [-10.05, -3.35, 3.35, 10.05], CZ = ZS + 0.25, CTOP = RT + 0.02;
  const cols = [], joints = [];
  for (const x of COLX) for (const s of [1, -1]) {
    const g = new THREE.Group(); g.position.set(x, 0, s * CZ); house.add(g);
    for (const dz of [-0.11, 0.11]) steel.push({ m: kit.box(g, [0.26, CTOP, 0.035], 0, [0, 0, dz], { material: primer }), x });
    steel.push({ m: kit.box(g, [0.035, CTOP, 0.22], 0, [0, 0, 0], { material: primer }), x });
    cols.push(g);
    // clunky connection: plate + bolts + lumpy weld beads at floor and roof fascia
    for (const yj of [FL - 0.2, RB + 0.17]) {
      const jg = new THREE.Group(); jg.position.set(x, yj, s * (CZ + 0.13)); jg.rotation.y = s > 0 ? 0 : Math.PI; house.add(jg);
      kit.box(jg, [0.46, 0.62, 0.04], 0x6b6f74, [0, -0.31, 0]);
      const bolts = [];
      for (const bx of [-0.14, 0.14]) for (const by of [-0.17, 0.17]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 6), kit.mat(0x3d4044)); b.rotation.x = Math.PI / 2; b.position.set(bx, by, 0.05); b.castShadow = true; jg.add(b); bolts.push(b);
      }
      const beads = [];
      for (let k = 0; k < 7; k++) for (const bx of [-0.27, 0.27]) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0x8a8d90)); b.position.set(bx, -0.3 + k * 0.1, -0.06); b.scale.set(1, 1.3, 1); jg.add(b); beads.push(b);
      }
      joints.push({ g: jg, bolts, beads, plate: jg.children[0], x, s, y: yj });
    }
  }
  // dimension line for 5 ft 3 in
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dim = new THREE.Group(); dim.position.set(XE + 1.2, 0, ZS + 0.6); scene.add(dim);
  const dimRod = kit.rod(dim, [0, 0, 0], [0, FL, 0], 0.05, 0, { material: dimMat });
  for (const y of [0.02, FL]) kit.box(dim, [0.6, 0.06, 0.06], 0, [0, y, 0], { material: dimMat });

  // glass walls (enclosed from x = -6.5 to the east end), panes grow from the floor
  const GX0 = -6.5, GX1 = XE - 0.25, GZ = ZS - 0.25;
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfdcec, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.32, depthWrite: false });
  const mullMat = white;
  const panes = [];
  const pane = (x, z, len, alongX) => {
    const geo = new THREE.BoxGeometry(alongX ? len - 0.06 : 0.04, CH, alongX ? 0.04 : len - 0.06); geo.translate(0, CH / 2, 0);
    const m = new THREE.Mesh(geo, glassMat); m.position.set(x, FL, z); house.add(m);
    const mg = new THREE.BoxGeometry(0.07, CH, 0.07); mg.translate(0, CH / 2, 0);
    const mu = new THREE.Mesh(mg, mullMat); mu.castShadow = true;
    mu.position.set(alongX ? x - len / 2 : x, FL, alongX ? z : z - len / 2); house.add(mu);
    panes.push({ m, mu, x });
  };
  { const n = 7, len = (GX1 - GX0) / n; for (let k = 0; k < n; k++) for (const z of [GZ, -GZ]) pane(GX0 + (k + 0.5) * len, z, len, true); }
  for (const x of [GX0, GX1]) { const n = 3, len = 2 * GZ / n; for (let k = 0; k < n; k++) pane(x, -GZ + (k + 0.5) * len, len, false); }
  // wooden service core + fireplace + kitchen
  const core = new THREE.Group(); core.position.set(2.5, FL, -0.8); house.add(core);
  const wood = kit.mat(0xc99a62, { unique: true, roughness: 0.6 });
  kit.box(core, [7.0, 2.4, 3.4], 0, [0, 0, 0], { material: wood });
  kit.box(core, [7.2, 0.08, 3.6], 0xe9e4da, [0, 2.4, 0]);
  kit.box(core, [1.6, 1.1, 0.5], 0x2f2a26, [-1.6, 0, 1.92]);                           // fireplace on the living side
  const fire = kit.box(core, [1.1, 0.6, 0.3], 0xff8a2b, [-1.6, 0.12, 1.95], { unique: true, emissive: 0xff6a1a, emissiveIntensity: 1.5 });
  kit.box(core, [3.6, 0.95, 0.7], 0xf1eee8, [1.6, 0, -2.1]);                           // kitchen counter (north side)
  for (const x of [0.8, 2.0, 3.0]) kit.box(core, [0.5, 0.05, 0.4], 0x3b3e42, [x, 0.96, -2.1]);
  for (const x of [-3.2, 3.0]) kit.box(core, [0.6, 2.0, 0.05], 0x8a6a4a, [x * 0.9, 0, 1.73]);   // bathroom doors
  const dwellers = [kit.person(house, [0, FL, 2.2], 1), kit.person(house, [6, FL, 2.4], 1), kit.person(house, [8, FL, -2.4], 1)];
  // furniture
  kit.box(house, [2.2, 0.4, 0.9], 0x3b3f45, [-1.2, FL, 2.9]); kit.box(house, [1.2, 0.45, 1.2], 0x9aa1a8, [7.5, FL, 1.8]);
  kit.box(house, [2.4, 0.5, 1.6], 0xe6e2da, [9.6, FL, -2.4]);

  // hydraulic jacks (hidden until S17)
  const jackMat = kit.mat(0x4a5058, { unique: true, metalness: 0.5, roughness: 0.35 });
  const jacks = [[-6, -2], [6, -2], [-6, 2], [6, 2]].map(([x, z]) => kit.rod(scene, [x, -0.6, z], [x, FL - SLAB + 2.8, z], 0.32, 0, { material: jackMat, shadow: true }));
  const jackLen = FL - SLAB + 2.8 + 0.6;

  // terraces: lower travertine terrace west of the house + floating steps
  const terr = new THREE.Group(); scene.add(terr);
  const TY = 0.85, tx0 = -27, tx1 = -13.2, tz0 = -2.6, tz1 = 5.4;
  const trav2 = travertineTexture(4); trav2.repeat.set((tx1 - tx0) / 2.4, (tz1 - tz0) / 2.4);
  const travMat2 = new THREE.MeshStandardMaterial({ map: trav2, roughness: 0.7 });
  const terrPieces = [];
  { const nx = 4; for (let k = 0; k < nx; k++) {
      const w = (tx1 - tx0) / nx, m = kit.box(terr, [w - 0.04, 0.3, tz1 - tz0], 0, [tx0 + (k + 0.5) * w, TY - 0.3, (tz0 + tz1) / 2], { material: travMat2 });
      terrPieces.push({ m, y: TY - 0.3, k });
    } }
  const tcols = [[-26, -2], [-26, 4.8], [-19.7, -2], [-19.7, 4.8], [-13.8, -2], [-13.8, 4.8]].map(([x, z]) => kit.box(terr, [0.2, TY - 0.3, 0.2], 0, [x, 0, z], { material: white }));
  const steps = [];
  for (let k = 0; k < 4; k++) steps.push({ m: kit.box(terr, [3.2, 0.12, 0.7], 0, [-22, TY - 0.12 - (k + 1) * (TY / 4.5), tz1 + 0.45 + k * 0.62], { material: travMat2 }), k });
  for (let k = 0; k < 4; k++) steps.push({ m: kit.box(terr, [0.62, 0.12, 2.6], 0, [-14.6 + k * 0.62, TY + (k + 0.6) * ((FL - TY) / 4.4) - 0.12, 2.7], { material: travMat2 }), k: k + 4 });
  steps.forEach(s => (s.y = s.m.position.y));
  const guests = [0, 1, 2, 3].map(n => kit.person(scene, [0, 0, 0], 1));

  // the cottage (naive version)
  const cot = cottage(kit, scene); cot.visible = false;
  const smoke = []; for (let n = 0; n < 8; n++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), kit.mat(0xf2f2f2, { unique: true, transparent: true })); scene.add(s); smoke.push(s); }
  const floaters = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    if (n < 3) { kit.box(g, [0.7, 0.12, 0.7], 0xc98c4f, [0, 0, 0]); kit.box(g, [0.7, 0.8, 0.1], 0xc98c4f, [0, 0, -0.3]); }
    else { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 10), kit.mat(0x4f8fd6)); b.rotation.z = Math.PI / 2; g.add(b); }
    floaters.push(g); g.visible = false;
  }
  // drifting logs (flood debris)
  const logs = [];
  for (let n = 0; n < 7; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3 + (n % 3), 7), kit.mat(0x6b4e36)); m.rotation.z = Math.PI / 2; m.castShadow = true; scene.add(m); logs.push(m); m.visible = false; }

  // particles: leaves, snow, sparks, drips
  const leaves = particles(scene, 260, [0.22, 0.03, 0.16], 0xe0782a);
  const snow = particles(scene, 500, [0.09, 0.09, 0.09], 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 });
  const sparks = particles(scene, 60, [0.05, 0.05, 0.05], 0xffc25a, { emissive: 0xffa21a, emissiveIntensity: 3 });
  const drips = particles(scene, 120, [0.05, 0.16, 0.05], 0x9fc9dc);
  [leaves, snow, sparks, drips].forEach(p => (p.visible = false));

  // Gus + his reflection
  const gus = kit.pigeon(scene, 0.62); gus.visible = false;
  const twin = kit.pigeon(scene, 0.62); twin.visible = false;
  const GUSX = -7.7, TWINX = -5.3, GUSZ = 1.6;

  // ---------------- labels ----------------
  const L8 = kit.label(scene, '8 COLUMNS', [0, RT + 2.6, ZS], 1.5);
  const L53 = kit.label(scene, '5 FT 3 IN', [XE + 3.2, FL * 0.6, ZS + 0.6], 0.7);
  const LPLUG = kit.label(scene, 'GROUND SMOOTH', [-3.35, FL + 0.15, CZ + 0.45], 0.22);
  const seasonsL = ['SUMMER', 'AUTUMN', 'WINTER', 'SPRING'].map(s => kit.label(scene, s, [3, RT + 3.0, 0], 1.6));
  const coreL = ['KITCHEN', '2 BATHROOMS', 'FIREPLACE', 'ONE OPEN ROOM'].map(s => kit.label(scene, s, [2.5, RT + 2.2, -0.8], 1.0));
  const LTRAV = kit.label(scene, 'TRAVERTINE', [-20, TY + 2.6, 1.4], 1.3);
  const who = kit.bubble(scene, "Who's HE?!", [GUSX, FL + 1.35, GUSZ], 0.55);
  const L9 = kit.label(scene, '+ 9 FT', [-2, 12.6, 0], 2.0);
  const L2h = kit.label(scene, '≈ 2 HOURS', [-2, 9.2, 0], 1.6);
  const title = kit.label(scene, 'FARNSWORTH HOUSE', [-2, RT + 7.8, 0], 3.0);
  const sub = kit.label(scene, 'Plano, Illinois · 1951', [-2, RT + 3.9, 0], 1.5);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.7);
  const allLabels = [L8, L53, LPLUG, ...seasonsL, ...coreL, LTRAV, who, L9, L2h, title, sub, next];
  allLabels.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const C = (hex) => new THREE.Color(hex);
  const SEAS = {
    crown: [[C(0x5f9e4a), C(0x6fae55)], [C(0xd9782b), C(0xe7b23c)], [C(0xeef2f5), C(0xf6f8fa)], [C(0x8fd06a), C(0xf0a8c8)]],
    grass: [C(0x9ccf7a), C(0xbdb36a), C(0xf1f4f7), C(0xa7dc80)],
    tuft: [C(0x7fb85f), C(0xa58a45), C(0xe6ebef), C(0x8ccf62)],
  };
  const sStart = () => T0(11) + 1.0, sLen = () => (T1(11) - sStart()) / 3.4;
  const seasonAt = t => {                                         // continuous season index 0..3
    if (t < sStart() || t >= T0(12)) return 0;
    const u = (t - sStart()) / sLen(), i = Math.floor(u);
    return Math.min(3, i + clamp((u - i) / 0.35));
  };
  const lerpList = (list, s) => { const i = Math.floor(s), f = s - i; return list[Math.max(0, i)].clone().lerp(list[Math.min(3, i + 1)], i < 0 ? 0 : f); };

  // floodwater height over time
  const floodY = t => {
    let y = RIVER_Y;
    if (t >= T0(2) && t < T0(4) + 0.7) y = lerp(RIVER_Y, 1.4, prog(t, T0(2) + 0.1, D(2) + D(3) * 0.75, ease.inOut)) - (t > T0(4) ? 2.2 * prog(t, T0(4), 0.6) : 0);
    if (t >= T0(5) && t < T0(6)) y = lerp(RIVER_Y, 0.75, prog(t, T0(5), 0.9, ease.out));
    if (t >= T0(16) && t < T0(18)) y = lerp(RIVER_Y, FL + 0.55, prog(t, T0(16) + 0.4, D(16) * 0.85, ease.inOut));
    return Math.max(RIVER_Y, y);
  };

  // ---------------- timeline ----------------
  const w8 = wordAt(/^eight/i, T0(4)) ?? T0(4) + 1.4, w5 = wordAt(/^five/i, T0(4)) ?? T0(4) + 2.5;
  const coreW = [/kitchen/i, /bathroom/i, /fireplace/i, /open/i].map((re, n) => wordAt(re, T0(12)) ?? T0(12) + 1 + n * 1.3);
  const w9 = wordAt(/^nine/i, T0(17)) ?? T0(17) + 4, w2 = wordAt(/^hours/i, T0(17)) ?? T0(17) + 5;
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    river.userData.tick(t); flood.userData.tick(t);

    // seasons
    const s = seasonAt(t);
    crownMats.forEach((m, n) => m.color.copy(lerpList(SEAS.crown.map(c => c[n]), s)));
    grassMat.color.copy(lerpList(SEAS.grass, s)); tuftMat.color.copy(lerpList(SEAS.tuft, s));
    trees.forEach((g, n) => { g.rotation.z = Math.sin(t * 1.4 + g.userData.phase) * 0.035; g.rotation.x = Math.cos(t * 1.1 + g.userData.phase) * 0.025; });

    // flood
    const fy = floodY(t); flood.visible = fy > RIVER_Y + 0.02; flood.position.y = fy;

    // S1-S4 cottage
    const cotOn = t >= T0(1) && t < T0(4) + 0.7;
    cot.visible = cotOn;
    if (cotOn) { kit.popScale(cot, prog(t, T0(1) + 0.15, 0.6, ease.back)); cot.position.y = -4 * prog(t, T0(4), 0.6, ease.in); }
    smoke.forEach((m, n) => {
      m.visible = cotOn && t > T0(1) + 0.6 && t < T0(4); const u = ((t * 0.5 + n / smoke.length) % 1);
      m.position.set(2 + Math.sin(u * 6 + n) * 0.4 + u * 1.5, 5.6 + u * 5, -0.8); m.scale.setScalar(0.5 + u * 1.6); m.material.opacity = 0.85 * (1 - u);
    });
    floaters.forEach((g, n) => {
      const ta = T0(3) + 0.9 + n * 0.35; g.visible = t > ta && t < T0(4) + 0.5;
      if (g.visible) { const u = t - ta; g.position.set(-1 + n * 0.6 + u * (1.0 + n * 0.25), fy + 0.05, 3 + u * 1.3); g.rotation.y = u * 0.8 + n; g.rotation.z = Math.sin(t * 3 + n) * 0.15; }
    });

    // S4 frame grows: columns, floor rises, roof drops
    const frameOn = t >= T0(4) + 0.4;
    house.visible = frameOn;
    const cg = prog(t, T0(4) + 0.4, 1.0, ease.out);
    cols.forEach((g, n) => { g.scale.y = Math.max(0.001, clamp(cg * 1.4 - (n % 4) * 0.12)); });
    floorG.position.y = -FL * (1 - prog(t, T0(4) + 1.2, 1.0, ease.inOut));
    roofG.position.y = 8 * (1 - prog(t, T0(4) + 1.8, 0.9, ease.out));
    roofG.visible = t >= T0(4) + 1.8;
    joints.forEach(j => { j.g.visible = t >= T0(4) + 2.4 && t < T0(9); });
    dim.visible = t >= w5 - 0.2 && t < T0(5); kit.growRod(dimRod, prog(t, w5 - 0.2, 0.5));
    show(L8, t, w8, T0(5)); show(L53, t, w5, T0(5));

    // S5 logs drift under the house; S16 again
    logs.forEach((m, n) => {
      const on5 = t >= T0(5) && t < T0(6), on16 = t >= T0(16) + 1 && t < T0(18);
      m.visible = (on5 || on16) && fy > 0.2;
      const t0 = on5 ? T0(5) : T0(16);
      m.position.set(-40 + ((t - t0) * 3.2 + n * 9) % 80, fy + 0.12, [-2, 1.5, 3.2, -3.5, 0.2, 6, 9][n]); m.rotation.y = 0.3 * Math.sin(t + n);
    });

    // S6-S8 joints: bolts out, sparks, beads ground smooth, label
    joints.forEach((j, n) => {
      const ja = T0(8) + 0.5 + (n % 4) * 0.08 + (j.x === -3.35 && j.s > 0 && j.y < 2 ? 0 : 0.6);
      j.bolts.forEach((b, k) => { const u = prog(t, ja + k * 0.15, 0.35, ease.in); b.position.z = 0.05 + u * 1.2; b.position.y = (k % 2 ? 0.17 : -0.17) - u * u * 1.4; b.visible = u < 0.99; });
      const gk = prog(t, ja + 1.0, 1.6, ease.inOut);
      j.beads.forEach(b => b.scale.set(1 - gk, (1 - gk) * 1.3, 1 - gk));
      j.plate.scale.set(1, 1, 1); j.plate.visible = gk < 0.6; j.plate.position.z = -0.04 * gk;
    });
    const sparkOn = t >= T0(8) + 1.3 && t < T0(9) - 0.2;
    sparks.visible = sparkOn;
    if (sparkOn) {
      for (let i = 0; i < 60; i++) {
        const ph = ((t * 1.7 + i * 0.137) % 1), a = i * 2.39, v = 1.5 + (i % 5) * 0.4;
        sparks.userData.set(i, -3.35 + 0.27 * (i % 2 ? 1 : -1) + Math.cos(a) * v * ph, FL - 0.4 + ph * 1.2 - ph * ph * 3, CZ + 0.15 + Math.abs(Math.sin(a)) * v * ph, ph * 6, 1 - ph);
      }
      sparks.userData.done();
    }
    show(LPLUG, t, T0(8) + 3.0, T0(9));

    // S9 paint sweep (primer -> white), painter walks along
    const sweep = t < T0(9) ? -99 : lerp(XW - 1, XE + 1, prog(t, T0(9) + 0.2, D(9) - 0.3, ease.linear));
    steel.forEach(p => { p.m.material = sweep > p.x ? white : primer; });

    // S10-S11 glass rises
    panes.forEach((p, n) => {
      const k = t < T0(10) ? 0 : prog(t, T0(10) + 0.3 + ((p.x + 7) / 19) * 1.2, 0.6, ease.out);
      p.m.visible = p.mu.visible = k > 0.001; p.m.scale.y = p.mu.scale.y = Math.max(0.001, k);
    });
    // core: appears in S12, x-ray roof
    const coreK = t < T0(12) ? 0 : prog(t, T0(12) + 0.2, 0.8, ease.back);
    core.visible = coreK > 0.001; core.scale.y = Math.max(0.001, coreK);
    if (t >= T0(13)) { core.visible = true; core.scale.y = 1; }
    const xr = t >= T0(12) && t < T0(13) ? 1 : 0;
    roofSlab.visible = !xr;
    fire.material.emissiveIntensity = 1.2 + 0.8 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)); fire.scale.y = 0.8 + 0.3 * Math.abs(Math.sin(t * 7));
    dwellers.forEach((p, n) => { p.visible = t >= T0(12) + 0.6 && t < T0(16); p.position.x = [-3, 6, 7][n] + Math.sin(t * 0.7 + n * 2) * [3, 2.5, 2][n]; p.position.z = [2.6, 2.5, -2.9][n]; });
    coreL.forEach((o, n) => show(o, t, coreW[n], n < 3 ? coreW[n + 1] : T0(13)));

    // seasons: labels + leaves + snow
    seasonsL.forEach((o, n) => show(o, t, n === 0 ? T0(11) + 0.2 : sStart() + (n - 1) * sLen(), n === 3 ? T0(12) : sStart() + n * sLen()));
    const leafOn = t >= sStart() && t < sStart() + sLen() * 1.6;
    leaves.visible = leafOn;
    if (leafOn) {
      for (let i = 0; i < 260; i++) {
        const ph = ((t - sStart()) * 0.45 + (i * 0.618) % 1) % 1, x = -14 + ((i * 7.31) % 34), z = -6 + ((i * 3.77) % 26);
        leaves.userData.set(i, x + Math.sin(t * 2 + i) * 0.8, 9 - ph * 9, z + Math.cos(t * 1.7 + i) * 0.6, t * 3 + i, 1);
      }
      leaves.userData.done();
    }
    const snowOn = t >= sStart() + sLen() * 1.1 && t < sStart() + sLen() * 2.6;
    snow.visible = snowOn;
    if (snowOn) {
      for (let i = 0; i < 500; i++) {
        const ph = ((t * 0.35) + (i * 0.618) % 1) % 1, x = -16 + ((i * 7.31) % 40), z = -6 + ((i * 3.77) % 30);
        snow.userData.set(i, x + Math.sin(t + i) * 0.5, 12 - ph * 12, z, i, 1);
      }
      snow.userData.done();
    }

    // S14 terraces drop in, guests walk up
    const terrOn = t >= T0(14);
    terr.visible = terrOn;
    terrPieces.forEach(p => { const k = prog(t, T0(14) + 0.2 + p.k * 0.25, 0.6, ease.out); p.m.position.y = p.y + 6 * (1 - k); });
    steps.forEach(s => { const k = prog(t, T0(14) + 1.2 + s.k * 0.18, 0.45, ease.back); s.m.position.y = s.y + 3 * (1 - k); s.m.visible = k > 0.01 || t > T0(15); });
    tcols.forEach(c => (c.visible = t > T0(14) + 1.0));
    show(LTRAV, t, T0(14) + 0.9, T0(15));
    guests.forEach((p, n) => {
      p.visible = t >= T0(14) + 2.6 && t < T0(15) || (t >= T0(18) && n < 3);
      const u = ((t - T0(14) - 2.6) * 0.16 + n * 0.22) % 1;
      // path: meadow -> ground steps -> terrace -> porch steps
      let x, y, z;
      if (t >= T0(18)) { x = [-24, -17.5, -21][n] + Math.sin(t * 0.6 + n) * 0.8; y = TY; z = [0.5, 3.5, -1.2][n]; }
      else if (u < 0.3) { const k = u / 0.3; x = -22 + (n - 1.5) * 0.6; y = 0; z = lerp(14, tz1 + 2.8, k); }
      else if (u < 0.45) { const k = (u - 0.3) / 0.15; x = -22 + (n - 1.5) * 0.6; y = lerp(0, TY, k); z = lerp(tz1 + 2.8, tz1 - 0.2, k); }
      else if (u < 0.75) { const k = (u - 0.45) / 0.3; x = lerp(-22, -15, k); y = TY; z = lerp(tz1 - 0.2, 2.7, k); }
      else { const k = (u - 0.75) / 0.25; x = lerp(-15, -10, k); y = lerp(TY, FL, clamp(k * 1.6)); z = 2.7; }
      p.position.set(x, y + Math.abs(Math.sin(t * 8 + n)) * 0.05, z);
    });

    // S15 Gus vs his reflection
    let gusOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gusOn = true; const k = prog(t, T0(15), 1.2, ease.out);
      gus.position.set(lerp(-14, GUSX, k), FL + lerp(5, 0, k), lerp(8, GUSZ, k)); gus.rotation.y = 0; gus.userData.flap(t, k < 0.98);
      const bob = k >= 0.98 ? Math.max(0, Math.sin((t - T0(15)) * 7)) * 0.12 : 0;
      gus.position.y += bob; gus.rotation.z = k >= 0.98 ? Math.sin((t - T0(15)) * 7) * 0.12 : 0;
      twin.visible = true; twin.position.set(2 * -6.5 - gus.position.x, gus.position.y, GUSZ); twin.rotation.y = Math.PI; twin.rotation.z = gus.rotation.z;
      twin.userData.flap(t, k < 0.98);
      const puff = 1 + 0.25 * prog(t, T0(15) + 3.4, 0.4, ease.back); gus.scale.setScalar(0.62 * puff); twin.scale.setScalar(0.62 * puff);
    } else if (t >= T0(19)) {
      gusOn = true; const k = prog(t, T0(19), 1.0, ease.out);
      gus.position.set(lerp(-6, 4, k), RT + lerp(5, 0, k), lerp(9, 2.5, k)); gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98 || Math.sin(t * 5) > 0.6); gus.scale.setScalar(0.62);
      if (k >= 0.98) gus.position.y += Math.max(0, Math.sin(t * 5)) * 0.35;
    }
    gus.visible = gusOn; if (!(t >= T0(15) && t < T0(16))) twin.visible = false;
    show(who, t, T0(15) + 1.7, T0(16));
    next.position.set(4.2, RT + 1.0, 2.5); show(next, t, T0(19) + 0.9, 1e9);

    // S16-S17 flood + hydraulic lift
    const lift = t >= T0(17) && t < T0(18) ? 2.74 * prog(t, T0(17) + 0.5, Math.min(3.2, D(17) - 1.2), ease.inOut) : 0;
    house.position.y = lift;
    jacks.forEach(j => kit.growRod(j, t >= T0(17) && t < T0(18) ? (FL - SLAB + 0.6 + lift) / jackLen : 0));
    show(L9, t, w9, T0(18)); show(L2h, t, w2, T0(18));
    const dripOn = t >= T0(17) + 0.8 && t < T0(18);
    drips.visible = dripOn;
    if (dripOn) {
      for (let i = 0; i < 120; i++) {
        const ph = (t * 1.3 + (i * 0.618) % 1) % 1, x = XW + ((i * 7.31) % L), z = i % 2 ? ZS + 0.1 : ZN - 0.1;
        drips.userData.set(i, x, FL - SLAB + lift - ph * (lift + 0.4), z, 0, 1);
      }
      drips.userData.done();
    }

    // S18-S19 reveal
    show(title, t, T0(18) + 0.6, T0(19)); show(sub, t, T0(18) + 1.1, T0(19));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const JX = -3.35, JY = FL - 0.35, JZ = CZ + 0.13;
  dir.add({ t0: 0, from: { pos: [-120, 1.6, 31], look: [-95, 1.0, 22] }, to: { pos: [-42, 2.6, 29], look: [-8, 1.2, 4] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 19, radius2: 11, height: 3.5, height2: 1.4, a0: 1.5, a1: -0.15, lookY: 2.0 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [17, 1.4, 15], look: [0, 1.0, 1] }, to: { pos: [5, 2.1, 9], look: [-1, 1.2, 1] }, push: 0.05, drift: 0.55 })
    .add({ t0: T0(4), from: { pos: [30, 5, 27], look: [1, 2.6, 0] }, to: { pos: [16, 3.0, 15], look: [2, 2.4, 0] }, drift: 0.5 })
    .add({ t0: T0(5), from: { pos: [-26, 1.05, 10], look: [4, 1.0, 0] }, to: { pos: [-14, 1.0, 6.5], look: [12, 1.0, -1] }, push: 0, drift: 0.2 })
    .add({ t0: T0(6), from: { pos: [11, 2.3, 8], look: [7, 1.5, 4.6] }, to: { pos: [-1.9, 1.8, 6.5], look: [JX, JY, JZ] }, push: 0, drift: 0.2 })
    .add({ t0: T0(8), orbit: { center: [JX, JY, JZ], radius: 2.6, radius2: 1.9, height: 0.55, height2: 0.3, a0: 0.9, a1: -0.7, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [-16, 3.2, 10.5], look: [-11, 2.4, 4.5] }, to: { pos: [12, 3.6, 11.5], look: [10, 2.6, 4.5] }, ease: ease.linear, push: 0, drift: 0.05 })
    .add({ t0: T0(10), from: { pos: [17, 2.4, 12], look: [9, 3.0, 0] }, to: { pos: [-11, 3.0, 11], look: [-3, 3.0, 0] }, ease: ease.linear, push: 0.05, drift: 0.1 })
    .add({ t0: T0(12), orbit: { center: [2.5, FL, -0.4], radius: 10, radius2: 7, height: 10, height2: 6.5, a0: 1.0, a1: -0.95, lookY: 0.6 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [-44, 2.0, 24], look: [-20, 1.2, 2] }, to: { pos: [-27, 3.0, 13], look: [-17, 1.2, 1] }, drift: 0.35 })
    .add({ t0: T0(15), from: { pos: [-5.2, 2.9, 7.4], look: [-6.6, 2.0, 1.4] }, to: { pos: [-6.6, 2.4, 4.6], look: [-6.5, 2.05, 1.6] }, push: 0, drift: 0.45 })
    .add({ t0: T0(16), from: { pos: [-25, 2.8, 16], look: [-9, 1.6, 0] }, to: { pos: [-14, 3.4, 9.5], look: [-4, 2.0, 0] }, drift: 0.4 })
    .add({ t0: T0(17), from: { pos: [28, 3.4, 22], look: [0, 3.6, 0] }, to: { pos: [19, 6.0, 15], look: [0, 5.0, 0] }, drift: 0.45 })
    .add({ t0: T0(18), orbit: { center: [-4, 0, 0], radius: 34, radius2: 25, height: 7, height2: 4.5, a0: 1.35, a1: -0.05, lookY: 4.2 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [4, RT + 0.4, 2.5], radius: 5, radius2: 17, height: 1.2, height2: 7, a0: -0.5, a1: 1.9, lookY: 0.2 }, ease: ease.linear, push: 0, drift: 0 });

  const nums = [T0(2), T0(7), T0(10), T0(13), w8, w5, coreW[1], w9, w2, T0(18) + 0.6, T0(15) + 1.7];
  dir.punch(nums.filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.15, w8, w5, T0(8) + 3.0, T0(14) + 0.9, T0(15) + 1.7, w9, w2, T0(18) + 0.6, T0(19) + 0.9, ...coreW].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 2.6, type: 'thud' }, { t: T0(7), type: 'ding' }, { t: T0(10) + 1.4, type: 'ding' }, { t: T0(17) + 3.5, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`farnsworth: ${trees.length} trees, ${steel.length} steel pieces, ${panes.length} panes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
