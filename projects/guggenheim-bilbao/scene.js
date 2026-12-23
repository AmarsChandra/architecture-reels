// Guggenheim Museum Bilbao — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { inst, unitBox, roofGeo, blobFn, surfaceGeo, frameSegs, rodsMesh, panelCells, panelsMesh, liveLabel, barcode, airliner, fighter, robotArm, dockCrane } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));

  // ---------------- world: Abandoibarra riverbank, the Nervion, La Salve bridge ----------------
  // x along the river; plot at z -90..24, promenade z 24..34, river z 34..210, north bank beyond.
  // The city sits 16 m up on a terrace (z < -90), level with the bridge deck.
  const CITY_Y = 15;
  kit.plane(scene, [1600, 130], 0xd8cdb6, [0, 0, -25]);                               // plot ground
  kit.box(scene, [1600, CITY_Y, 600], 0xcfc4ad, [0, 0, -390]);                          // city terrace
  kit.box(scene, [1600, CITY_Y + 0.6, 1.2], 0xbfb39b, [0, 0, -89.6]);                   // terrace wall
  kit.box(scene, [1600, 0.1, 10], 0x6c7076, [0, CITY_Y, -100]);                         // upper road
  kit.box(scene, [1600, 0.15, 10], 0xe8e0cf, [0, 0, 29]);                              // promenade
  kit.box(scene, [1600, 2.4, 1.4], 0xb8ad98, [0, -2.3, 34.4]);                          // quay wall
  kit.water(scene, [2400, 176], [0, -1.2, 122]);
  kit.plane(scene, [2400, 1400], 0xd3c9b2, [0, 0, 910]);                                // north bank
  const cityS = kit.city(scene, [-560, -560, 560, -112], { seed: 21, minH: 10, maxH: 46, cell: 22, fill: 0.82 }); cityS.position.y = CITY_Y;
  const cityN = kit.city(scene, [-600, 236, 600, 560], { seed: 8, minH: 8, maxH: 40, cell: 22, fill: 0.78 });
  const rT = rng(5);
  for (let x = -300; x < 300; x += 9) if (Math.abs(x - 85) > 14) kit.tree(scene, [x + rT() * 2, 0.15, 32 + rT() * 1.2], 0.8 + rT() * 0.3);
  for (let x = -300; x < 300; x += 14) kit.tree(scene, [x + rT() * 3, 0, 222 + rT() * 6], 1 + rT() * 0.4);
  // green hills behind the city
  for (let n = 0; n < 7; n++) { const h = new THREE.Mesh(new THREE.SphereGeometry(160, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x8fb873)); h.scale.set(1.6, 0.5 + (n % 3) * 0.12, 1); h.position.set(-700 + n * 230, CITY_Y - 4, -720); scene.add(h); }

  // La Salve bridge (crosses the plot at x = 85)
  const BX = 85, DECK = 16;
  const bridge = new THREE.Group(); scene.add(bridge);
  kit.box(bridge, [20, 1.8, 700], 0xc8c2b6, [BX, DECK - 1.8, 255]);
  kit.box(bridge, [16, 0.08, 700], 0x5d6167, [BX, DECK, 255]);
  for (const s of [-1, 1]) kit.box(bridge, [0.5, 1.1, 700], 0xe3ded3, [BX + 9.6 * s, DECK, 255]);
  for (const z of [-50, 90, 160, 280, 380]) { const wet = z > 34 && z < 210; kit.box(bridge, [12, DECK - 1.8 + (wet ? 1.5 : 0), 5], 0xb8b1a4, [BX, wet ? -1.5 : 0, z]); }
  for (let z = -86; z < 600; z += 8) for (const dx of [-4, 0, 4]) kit.box(bridge, [0.25, 0.06, 3.5], 0xf4f1ea, [BX + dx, DECK + 0.09, z]);
  const bridgeOcc = []; bridge.traverse(o => o.isMesh && bridgeOcc.push(o));
  // red alert rods along the parapets over the plot
  const alertMat = kit.mat(0xff3b2f, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0.8 });
  const alertRods = [-1, 1].map(s => kit.rod(scene, [BX + 9.9 * s, DECK + 1.3, -88], [BX + 9.9 * s, DECK + 1.3, 34], 0.22, 0, { material: alertMat }));
  const lblBang = kit.label(scene, '!', [BX, DECK + 8, 10], 9, { color: '#ff4a2e', stroke: '#ffffff' });

  // ---------------- traffic, people, boats (always moving) ----------------
  const bCars = [];
  for (let n = 0; n < 14; n++) bCars.push({ g: kit.car(scene, [0, DECK, 0], P.cars[n % P.cars.length], 0), x: n % 2 ? BX - 3.5 : BX + 3.5, v: n % 2 ? 13 : -12, z0: n * 50 });
  const uCars = [];
  for (let n = 0; n < 16; n++) uCars.push({ g: kit.car(scene, [0, CITY_Y, n % 2 ? -97.5 : -102.5], P.cars[(n + 2) % P.cars.length], 0), z: n % 2 ? -97.5 : -102.5, v: n % 2 ? 11 : -10, x0: n * 45 - 360 });
  const rW = rng(77), walkers = [];
  for (let n = 0; n < 44; n++) walkers.push({ p: kit.person(scene, [0, 0.15, 25.5 + rW() * 6.5]), v: (rW() < 0.5 ? -1 : 1) * (1.2 + rW() * 0.7), x0: -170 + rW() * 340, ph: rW() * 6 });
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [13, 1.8, 4], [0xffffff, 0x2f5d8a, 0xe8e2d0][n % 3], [0, -1.6, 0]);
    kit.box(g, [6, 2.0, 3.4], 0xf4f1ea, [-1, 0.2, 0]); kit.box(g, [6.2, 0.8, 3.5], 0x2b3440, [-1, 1.2, 0]);
    const wake = kit.box(g, [16, 0.05, 2.6], 0xe8f4fa, [-14, -1.15, 0]); wake.castShadow = false;
    boats.push({ g, z: [62, 96, 140, 80, 120, 175][n], v: [6, -5, 7, -6, 4.5, -7][n], x0: n * 95 });
  }
  // Bilbao's surviving red dock crane, far west
  const carola = dockCrane(kit, scene, [-190, 26], 0xc8302a);
  on(t => {
    bCars.forEach(c => { c.g.position.set(c.x, DECK, wrap(c.z0 + c.v * t, -95, 420)); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    uCars.forEach(c => { c.g.position.set(wrap(c.x0 + c.v * t, -380, 380), CITY_Y, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    walkers.forEach(w => { w.p.position.x = wrap(w.x0 + w.v * t, -170, 170); w.p.position.y = 0.15 + Math.abs(Math.sin(t * 7 + w.ph)) * 0.1; w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    boats.forEach(b => { b.g.position.set(wrap(b.x0 + b.v * t, -320, 320), 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    carola.jib.rotation.y = 0.6 + Math.sin(t * 0.35) * 0.9;
  });

  // ---------------- the dead port (S0-S1) ----------------
  const port = new THREE.Group(); scene.add(port);
  const rP = rng(33), contList = [], shedList = [], roofList = [];
  for (const [x, z, w, d] of [[-150, -40, 44, 22], [-95, -55, 40, 20], [-40, -45, 46, 22], [20, -55, 40, 22], [70, -40, 30, 18], [130, -50, 40, 20], [-10, -12, 34, 16]]) {
    shedList.push({ p: [x, 0, z], s: [w, 9, d], c: [0xa86a4a, 0x8c5a42, 0xb07650][Math.floor(rP() * 3)] });
    roofList.push({ p: [x, 9, z], s: [w, 4, d], c: [0x7d4a36, 0x6f6a62][Math.floor(rP() * 2)] });
  }
  for (let x = -170; x < 140; x += 7) for (const z of [8, 12.5, 17]) {
    if (Math.abs(x - BX) < 14 || rP() < 0.25) continue;
    const hgt = 1 + Math.floor(rP() * 3);
    for (let k = 0; k < hgt; k++) contList.push({ p: [x, k * 2.6, z], s: [6.1, 2.5, 2.4], c: [0x2f6f9e, 0xd9534f, 0x6cc3a0, 0xf2c14e, 0x9b6b4a, 0x8e959c][Math.floor(rP() * 6)] });
  }
  inst(port, unitBox, kit.mat(0xffffff, { unique: true }), shedList);
  inst(port, roofGeo, kit.mat(0xffffff, { unique: true }), roofList);
  inst(port, unitBox, kit.mat(0xffffff, { unique: true }), contList);
  const cranes = [dockCrane(kit, port, [-120, 26]), dockCrane(kit, port, [-60, 26], 0xd98b2b), dockCrane(kit, port, [10, 26]), dockCrane(kit, port, [120, 26], 0xd98b2b)];
  const ship = new THREE.Group(); port.add(ship); ship.position.set(-40, 0, 50);
  kit.box(ship, [80, 7, 14], 0x5a3f36, [0, -4, 0]); kit.box(ship, [80.2, 1.2, 14.2], 0xb04a3a, [0, -2.2, 0]);
  kit.box(ship, [12, 9, 12], 0xe8e2d0, [-30, 3, 0]); kit.box(ship, [3, 5, 3], 0x3a3f47, [-30, 12, 0]);
  for (let x = -18; x < 36; x += 7) kit.box(ship, [6, 2.5, 11], [0x2f6f9e, 0xd9534f, 0x6cc3a0][Math.abs(x) % 3], [x, 3, 0]);
  const trucks = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); port.add(g);
    kit.box(g, [3, 3, 2.6], [0xf2c14e, 0x4f8fd6, 0xe86a5c][n % 3], [4.5, 0.6, 0]); kit.box(g, [8, 2.6, 2.6], [0x2f6f9e, 0xd9534f][n % 2], [-1.5, 1.0, 0]);
    trucks.push({ g, z: n % 2 ? 3 : 21, v: n % 2 ? -9 : 8, x0: n * 60 - 160 });
  }
  const dockers = kit.crowd(port, 26, [-150, 19, 100, 23], 0.15, 12);
  const lblPort = kit.label(scene, 'OLD PORT', [-20, 36, -20], 8, { color: '#ffd23f' });
  const lblBridge = kit.label(scene, 'BRIDGE', [BX, DECK + 4, -30], 6);
  on(t => {
    cranes.forEach((c, n) => { c.jib.rotation.y = Math.PI / 2 + Math.sin(t * 0.9 + n * 1.7) * 0.9; c.cont.position.y = -9 + Math.sin(t * 1.3 + n) * 3; });
    trucks.forEach(k => { k.g.position.set(wrap(k.x0 + k.v * t, -180, 150), 0, k.z); k.g.rotation.y = k.v > 0 ? 0 : Math.PI; });
    dockers.forEach((p, n) => { p.position.x += 0; p.position.y = 0.15 + Math.abs(Math.sin(t * 6 + n)) * 0.12; });
  });

  // ---------------- the tidy stone boxes (10 orthogonal galleries) ----------------
  const stone = kit.mat(0xe3d2ad), joint = kit.mat(0xcbb893), slit = kit.mat(0x3d4f60, { roughness: 0.3 });
  const boxes = [];
  const boxDefs = [[-46, -52, 20, 18, 14, 0], [-23, -54, 20, 18, 16, 0], [0, -56, 22, 18, 14, 0], [23, -54, 20, 18, 15, 0], [46, -52, 20, 18, 13, 0],
    [-23, -57, 16, 12, 10, 16], [23, -57, 16, 12, 9, 15], [-54, -28, 16, 14, 12, 0], [54, -30, 16, 14, 11, 0], [0, -38, 18, 10, 10, 0]];
  boxDefs.forEach(([x, z, w, d, h, y0], n) => {
    const piv = new THREE.Group(); piv.position.set(x, y0, z); scene.add(piv);
    kit.box(piv, [w, h, d], 0, [0, 0, 0], { material: stone });
    for (let y = 2.5; y < h - 0.5; y += 2.5) kit.box(piv, [w + 0.12, 0.18, d + 0.12], 0, [0, y, 0], { material: joint });
    for (let k = 0; k < 3; k++) kit.box(piv, [1.1, h * 0.55, d + 0.2], 0, [-w / 2 + (k + 1) * w / 4, h * 0.2, 0], { material: slit });
    boxes.push({ piv, n, h, y0 });
  });

  // ---------------- titanium forms (9 curvy galleries + long gallery + tower) ----------------
  const ti = kit.mat(0xc7ccd3, { unique: true, metalness: 0.45, roughness: 0.32 });
  ti.flatShading = true; ti.needsUpdate = true;
  const NU = 26, NV = 13;
  const blobDefs = [
    { c: [-34, 4], W: 24, D: 16, H: 21, lean: 0.35, leanZ: 0.1, twist: 0.9, ph: 0.3, ph2: 1.0, lobe: 0.28, tilt: 0.5 },
    { c: [-14, 16], W: 22, D: 15, H: 18, lean: -0.3, leanZ: 0.25, twist: -0.8, ph: 1.4, ph2: 2.1, lobe: 0.3, tilt: -0.4 },
    { c: [9, 15], W: 20, D: 15, H: 23, lean: 0.4, leanZ: 0.15, twist: 1.1, ph: 2.2, ph2: 0.4, lobe: 0.26, tilt: 0.6 },
    { c: [-48, -12], W: 16, D: 15, H: 17, lean: -0.4, twist: 0.6, ph: 0.9, ph2: 2.9, lobe: 0.3, tilt: -0.5 },
    { c: [30, -4], W: 18, D: 15, H: 21, lean: 0.45, leanZ: -0.2, twist: -1.0, ph: 2.8, ph2: 1.6, lobe: 0.28, tilt: 0.6 },
    { c: [-20, -16], W: 13, D: 12, H: 27, lean: -0.6, leanZ: 0.2, twist: 1.4, ph: 0.5, ph2: 0.2, lobe: 0.3, fat: 0.45 },
    { c: [18, -20], W: 13, D: 12, H: 25, lean: 0.6, leanZ: 0.25, twist: -1.3, ph: 1.9, ph2: 2.4, lobe: 0.3, fat: 0.45 },
    { c: [0, -26], W: 18, D: 12, H: 31, lean: 0.3, leanZ: 0.3, twist: 1.2, ph: 1.2, ph2: 1.1, lobe: 0.3, fat: 0.4 },
    { c: [44, -16], W: 14, D: 14, H: 16, lean: 0.45, twist: 0.7, ph: 2.5, ph2: 0.7, lobe: 0.3, tilt: 0.5 },
  ];
  const GAL = { c: [70, 11], W: 110, D: 24, H: 12.5, lean: 0, twist: 0.3, ph: 0.4, ph2: 0.3, lobe: 0.1, pow: 3, fat: 0.3, tilt: 0.35, sq: 0.45 };
  const TOW = { c: [132, 6], W: 11, D: 11, H: 44, lean: -0.3, leanZ: 0.2, twist: 2.0, ph: 1.0, ph2: 0.9, lobe: 0.3, pow: 3, fat: 0.5 };
  const forms = [...blobDefs, GAL, TOW].map((b, k) => {
    const fn = blobFn(b), off = V3(b.c[0], 0, b.c[1]);
    const g = new THREE.Group(); g.position.copy(off); scene.add(g);
    const mesh = new THREE.Mesh(surfaceGeo(fn, NU, NV), ti); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    g.visible = false;
    return { ...b, k, fn, off, g, mesh, kind: k < 9 ? 'blob' : k === 9 ? 'gal' : 'tower' };
  });
  // long gallery grows eastward from its west end: wrap it in a pivot at x = 15
  const galF = forms[9], towF = forms[10];
  const galPiv = new THREE.Group(); galPiv.position.set(15, 0, galF.off.z); scene.add(galPiv);
  scene.remove(galF.g); galPiv.add(galF.g); galF.g.position.set(galF.off.x - 15, 0, 0);
  const lbl130 = kit.label(scene, '130 m', [70, 22, 30], 5, { color: '#ffd23f' });
  const dim130 = kit.rod(scene, [12, 15, 26], [128, 15, 26], 0.3, 0xffd23f, { emissive: 0xffd23f, emissiveIntensity: 0.6 });

  // atrium: glass flower
  const AC = V3(0, 0, -4);
  const atrium = new THREE.Group(); atrium.position.copy(AC); scene.add(atrium);
  const glass = kit.mat(0x8fc3e6, { unique: true, transparent: true, opacity: 0.78, roughness: 0.1, metalness: 0.3 });
  glass.side = THREE.DoubleSide;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7.5, 18, 16), glass); core.position.y = 9; atrium.add(core);
  const petals = [];
  for (let n = 0; n < 9; n++) {
    const a = n / 9 * Math.PI * 2, piv = new THREE.Group(); piv.position.set(Math.sin(a) * 5.5, 17, Math.cos(a) * 5.5); piv.rotation.y = a; atrium.add(piv);
    const pm = kit.box(piv, [6.5, 15, 0.35], 0, [0, 0, 0], { material: glass }); pm.castShadow = false;
    kit.rod(piv, [3.2, 0, 0], [3.2, 15, 0], 0.18, 0x8e959c); kit.rod(piv, [0, 15, 0], [3.2, 15, 0], 0.18, 0x8e959c);
    petals.push(piv);
  }

  // ---------------- steel frame + titanium panels ----------------
  const steel = kit.mat(0xd9653b, { unique: true, emissive: 0xb8441f, emissiveIntensity: 0.35 });
  const allSegs = [], allCells = [];
  forms.forEach(f => { allSegs.push(...frameSegs(f.fn, NU, NV, f.off)); allCells.push(...panelCells(f.fn, NU, NV, f.off)); });
  const frame = rodsMesh(scene, allSegs, 0.16, steel); frame.count = 0;
  const panelMat = kit.mat(0xffffff, { unique: true, metalness: 0.45, roughness: 0.28 });
  const pOrder = allCells.map((c, i) => i).sort((a, b) => (allCells[a].v * 3 + allCells[a].p.x / 60) - (allCells[b].v * 3 + allCells[b].p.x / 60));
  const panelRank = new Array(allCells.length); pOrder.forEach((i, r) => (panelRank[i] = r));
  const panels = panelsMesh(scene, allCells, panelMat, [0xd5d9df, 0xc3c8cf, 0xe1e4e8, 0xb9bfc7, 0xcfd3d9]);
  allCells.forEach((c, i) => panels.userData.place(i, 0)); panels.visible = false;
  const barcodes = [];
  [[-34, 9, 12], [9, 15, 22], [-14, 6, 24], [30, 12, 4], [70, 18, 23], [-20, 21, -10]].forEach(([x, y, z], n) => barcodes.push(barcode(scene, [x, y, z], 2.0, n + 3)));
  const lbl33 = liveLabel(scene, [-5, 38, 10], 6, { color: '#ffd23f', maxChars: 6 });

  // ---------------- people + props for the beats ----------------
  // S3-S4 tourist + airliner
  const tourist = kit.person(scene, [6, 0.15, 27], 1.1); tourist.rotation.y = Math.PI;
  kit.box(tourist, [0.35, 0.25, 0.25], 0x222222, [0.25, 1.1, -0.15]);
  const bubYawn = kit.bubble(scene, 'Yawn…', [6.3, 2.5, 27], 1.3);
  const bubMeh = kit.bubble(scene, 'Meh.', [6.3, 2.5, 27], 1.3);
  const jetliner = airliner(kit, scene); jetliner.visible = false;
  const lbl10 = kit.label(scene, '10 STONE', [0, 13, -48], 6);
  const lbl9 = kit.label(scene, '9 TITANIUM', [-8, 35, 10], 6, { color: '#cfe8ff' });

  // S11 builder with useless paper drawings
  const BLD = V3(-24, 0.15, 27);
  const builder = kit.person(scene, [BLD.x, BLD.y, BLD.z], 1.1); builder.rotation.y = Math.PI;
  kit.box(builder, [0.55, 0.22, 0.55], 0xf2b632, [0, 1.62, 0]);
  const sheet = new THREE.Group(); scene.add(sheet);
  kit.box(sheet, [1.3, 0.95, 0.03], 0xf7f6f0, [0, 0, 0], { center: true });
  for (let k = 0; k < 4; k++) kit.box(sheet, [1.0, 0.04, 0.04], 0x2f5d8a, [0, -0.3 + k * 0.2, 0.02], { center: true });
  const balls = [];
  for (let n = 0; n < 12; n++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), kit.mat(0xf7f6f0)); b.castShadow = true; b.position.set(BLD.x - 0.9 + (n % 4) * 0.45, 0.3 + Math.floor(n / 4) * 0.35, BLD.z + 0.6 + (n % 3) * 0.3); scene.add(b); balls.push(b); }
  const bubHow = kit.bubble(scene, 'How?!', [BLD.x + 0.3, 2.8, BLD.z], 1.5);

  // S12 studio on the far bank: giant paper model, robotic arm, jet
  const SX = 300, SZ = 680;
  const studio = new THREE.Group(); studio.position.set(SX, 0, SZ); scene.add(studio);
  kit.box(studio, [46, 0.3, 34], 0x9fb3c2, [0, 0, 0]);
  kit.box(studio, [16, 1.2, 11], 0x8a6a4a, [0, 0.3, 0]);
  const MS = 0.055, MC = V3(40, 0, -15);
  const model = new THREE.Group(); model.position.set(0, 1.5, 0); model.scale.setScalar(MS); studio.add(model);
  const paper = kit.mat(0xf7f4ee);
  forms.forEach(f => { const m = new THREE.Mesh(f.mesh.geometry, paper); m.position.set(f.off.x - MC.x, 0, f.off.z - MC.z); m.castShadow = true; model.add(m); });
  boxDefs.forEach(([x, z, w, d, h, y0]) => kit.box(model, [w, h, d], 0, [x - MC.x, y0, z - MC.z], { material: paper }));
  const wireMat = kit.mat(0x2ad4ff, { unique: true, emissive: 0x18b8ff, emissiveIntensity: 1.0 });
  const mSegs = []; forms.forEach(f => mSegs.push(...frameSegs(f.fn, NU, NV, V3(f.off.x - MC.x, 0.1, f.off.z - MC.z), { ringStep: 2, merStep: 2 })));
  const wire = rodsMesh(model, mSegs, 0.5, wireMat); wire.count = 0;
  const arm = robotArm(kit, studio, V3(0, 0.15, -9.5));
  const designers = [kit.person(studio, [-9, 0.15, 3], 1), kit.person(studio, [-9.5, 0.15, -2], 1)]; designers.forEach(p => (p.rotation.y = 0));
  const jet = fighter(kit, scene); jet.visible = false;
  const lblJet = kit.label(scene, 'JET SOFTWARE', [SX, 9, SZ - 2], 2.6, { color: '#ffd23f' });
  const toLocal = v => v.clone().multiplyScalar(MS).add(V3(0, 1.5, 0));

  // S16 price tags
  const PT = V3(20, 0.15, 28);
  const sheetTi = kit.box(scene, [2.4, 3.2, 0.12], 0, [PT.x - 2.2, 0.15, PT.z], { material: ti });
  const sheetSt = kit.box(scene, [2.4, 3.2, 0.12], 0x9aa7b3, [PT.x + 2.2, 0.15, PT.z], { metalness: 0.5, roughness: 0.25 });
  const tags = [];
  for (const [dx, col] of [[-2.2, 0x6cc36a], [2.2, 0xe8574a]]) { const piv = new THREE.Group(); piv.position.set(PT.x + dx + 0.9, 3.35, PT.z + 0.2); scene.add(piv); kit.box(piv, [0.9, 0.55, 0.05], col, [0, -0.9, 0], { center: true }); kit.rod(piv, [0, 0, 0], [0, -0.62, 0], 0.02, 0x333333); tags.push(piv); }
  const lblTi = kit.label(scene, 'TITANIUM $', [PT.x - 2.2, 6.2, PT.z], 0.95, { color: '#8df08a' });
  const lblSt = kit.label(scene, 'STEEL $$$', [PT.x + 2.2, 4.2, PT.z], 0.95, { color: '#ff8a7a' });
  const shopper = kit.person(scene, [PT.x, 0.15, PT.z + 2.2], 1); shopper.rotation.y = Math.PI;
  const bubCheap = kit.bubble(scene, 'Cheaper!', [PT.x - 0.3, 2.4, PT.z + 2.2], 1.0);
  [sheetTi, sheetSt, ...tags, lblTi, lblSt, shopper, bubCheap].forEach(o => (o.visible = false));

  // S18 opening day: crowds + confetti
  const fans = [];
  const rF = rng(97);
  for (let n = 0; n < 70; n++) fans.push({ p: kit.person(scene, [0, 0.15, 0]), side: n % 2 ? 1 : -1, z: 25 + rF() * 6, ph: rF(), v: 0.08 + rF() * 0.05 });
  fans.forEach(f => (f.p.visible = false));
  const confMats = [0xff6b3d, 0xffd23f, 0x4f8fd6, 0x6cc3a0, 0xe86a9c].map(c => kit.mat(c));
  const confetti = [];
  for (let n = 0; n < 140; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.3), confMats[n % 5]); m.userData = { x: -26 + rF() * 52, z: 22 + rF() * 18, y0: 10 + rF() * 16, v: 1.5 + rF() * 1.5, s: rF() * 6 }; m.visible = false; scene.add(m); confetti.push(m); }
  const lbl1997 = kit.label(scene, '1997', [-6, 13, 28], 3.2, { color: '#ffd23f' });
  const lbl89 = kit.label(scene, '$89M', [6, 6, 28], 3.2, { color: '#8df08a' });

  // Gus the pigeon (the gag in S17, perched at the end)
  const gus = kit.pigeon(scene, 2.0); gus.visible = false;
  const bubWhoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 1.6);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);
  const splash = [];
  for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), kit.mat(0xeaf6fb)); m.userData = { a: n / 18 * Math.PI * 2, v: 2 + (n % 4) * 0.8 }; m.visible = false; scene.add(m); splash.push(m); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 32), kit.mat(0xeaf6fb, { unique: true, transparent: true })); ring.rotation.x = Math.PI / 2; ring.visible = false; scene.add(ring);
  // slide path down the river face of blob #2 (raycast the finished form)
  forms.forEach(f => (f.g.visible = true)); scene.updateMatrixWorld(true);
  const gusF = forms[1], ray = new THREE.Raycaster(), slide = [];
  for (let k = 0; k <= 24; k++) {
    const z = gusF.off.z + k * 0.6;
    ray.set(V3(gusF.off.x - 2, 60, z), V3(0, -1, 0));
    const hit = ray.intersectObject(gusF.mesh, false)[0];
    if (!hit) break; slide.push(hit.point.clone());
  }
  const topF = towF.fn(0, 1).add(towF.off);           // tower apex
  const occ = [];
  forms.forEach(f => occ.push(f.mesh)); boxes.forEach(b => b.piv.traverse(o => o.isMesh && occ.push(o))); occ.push(...bridgeOcc);
  forms.forEach(f => (f.g.visible = false));
  const SPL = V3(gusF.off.x - 2, -1.1, 44);
  const lip = slide[slide.length - 1] || V3(gusF.off.x, 1, 25);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b, dur) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a, dur); };
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const tTen = at(/^ten$/i, T0(6)) ?? T0(6) + 0.6, tNine = at(/^nine$/i, T0(6)) ?? T0(6) + 2.6;
  const t130 = at(/130|hundred/i, T0(10)) ?? T0(10) + 3, t33 = at(/^33/, T0(15)) ?? T0(15) + 1.3;
  const t1997 = at(/1997/, T0(18)) ?? T0(18) + 2, t89 = at(/89/, T0(18)) ?? T0(18) + 5;
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    const inStudio = t >= T0(12) && t < T0(13);
    focusSun(inStudio ? SX : 20, inStudio ? SZ : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S0-S2 port, then it sinks while the stone boxes rise
    const sink = prog(t, T0(2) + 0.1, 1.2, ease.in);
    port.visible = t < T0(2) + 1.4; port.position.y = -12 * sink;
    show(lblPort, t, T0(1) + 0.3, T0(2));
    show(lblBridge, t, T0(1) + 2.0, T0(2));
    boxes.forEach((b, n) => {
      const k = prog(t, T0(2) + 0.3 + n * 0.17, 0.6, ease.back);
      b.piv.visible = t >= T0(2) + 0.3 + n * 0.17;
      const shake = t >= T0(5) && t < T0(6) + 0.3 ? Math.sin(t * 40 + n) * 0.25 : 0;
      b.piv.scale.set(1, Math.max(1e-3, k), 1); b.piv.position.x = boxDefs[n][0] + shake;
    });

    // S3-S4 tourist, airliner turns away
    tourist.visible = t >= T0(3) - 0.2 && t < T0(5);
    show(bubYawn, t, T0(3) + 0.1, T0(4) + 0.2, 0.3);
    show(bubMeh, t, T0(4) + 1.0, T0(5), 0.3);
    jetliner.visible = t >= T0(4) && t < T0(5);
    if (jetliner.visible) {
      const k = clamp((t - T0(4)) / D(4));
      const a = lerp(0, 1.2, ease.inOut(k));                     // banks and turns away from the city
      jetliner.position.set(lerp(-110, 70, k), 44 + 10 * k, -30 - 70 * k * k);
      jetliner.rotation.set(0, a, -0.5 * Math.sin(k * Math.PI));
    }

    // S6 nine titanium forms burst out
    forms.forEach((f, k) => {
      if (f.kind === 'blob') {
        const t0 = tNine + 0.1 + k * 0.28, s = t < t0 ? 0 : prog(t, t0, 0.55, ease.back);
        f.g.visible = s > 0.001; f.g.scale.set(Math.max(1e-3, s), Math.max(1e-3, s), Math.max(1e-3, s));
        f.g.rotation.y = (1 - clamp(s)) * 0.8;
      }
    });
    show(lbl10, t, tTen, T0(7));
    show(lbl9, t, tNine, T0(7));

    // S7 atrium flower opens
    atrium.visible = t >= T0(7) - 0.4;
    const bloom = prog(t, T0(7) + 0.2, 2.2, ease.out);
    atrium.scale.set(1, Math.max(1e-3, prog(t, T0(7) - 0.4, 0.8, ease.out)), 1);
    petals.forEach((p, n) => { p.rotation.x = lerp(-0.3, 0.6 + 0.1 * Math.sin(n * 2), bloom); });
    atrium.rotation.y = 0.15 * Math.sin(t * 0.6);

    // S8-S9 the bridge is in the way
    const al = t >= T0(8) && t < T0(10);
    alertRods.forEach(r => (r.visible = al)); alertMat.emissiveIntensity = 0.4 + 1.0 * Math.abs(Math.sin(t * 7));
    show(lblBang, t, T0(8) + 0.2, T0(9) + 0.1, 0.3);

    // S10 long gallery slides under the bridge, tower rises on the far side
    const gx = prog(t, T0(10) + 0.3, 3.2, ease.inOut);
    galF.g.visible = t >= T0(10) + 0.3; galPiv.scale.set(Math.max(1e-3, gx), 1, 1);
    const tw = prog(t, T0(10) + 3.6, 1.8, ease.out);
    towF.g.visible = t >= T0(10) + 3.6; towF.g.scale.set(1, Math.max(1e-3, tw), 1);
    show(lbl130, t, t130, T0(11));
    dim130.visible = t >= t130 && t < T0(11); if (dim130.visible) kit.growRod(dim130, prog(t, t130, 0.6));

    // S11 builder
    builder.visible = t >= T0(11) - 0.2 && t < T0(12);
    sheet.visible = builder.visible;
    sheet.position.set(BLD.x + 0.1, 1.35 + Math.sin(t * 3) * 0.05, BLD.z - 0.55); sheet.rotation.set(-0.3, Math.sin(t * 2.3) * 0.5, Math.sin(t * 4) * 0.15);
    builder.rotation.y = Math.PI + Math.sin(t * 2.3) * 0.35;
    balls.forEach((b, n) => { const ta = T0(11) + 0.4 + n * 0.25; b.visible = builder.visible && t > ta; const k = prog(t, ta, 0.4, ease.out); b.position.y = 0.3 + Math.floor(n / 4) * 0.35 + 2.2 * (1 - k); b.rotation.set(t * 2 + n, n, 0); });
    show(bubHow, t, T0(11) + 1.0, T0(12), 0.3);

    // S12 jet + robotic arm traces the paper model into the computer
    jet.visible = inStudio && t < T0(12) + 2.2;
    if (jet.visible) { const k = clamp((t - T0(12)) / 2.2); jet.position.set(SX - 70 + 140 * k, 13 - 3 * Math.sin(k * Math.PI), SZ - 6 + 4 * k); jet.rotation.set(Math.sin(t * 3) * 0.3, 0, 0.05); }
    show(lblJet, t, T0(12) + 0.4, T0(12) + 2.6, 0.4);
    const wk = prog(t, T0(12) + 0.8, D(12) - 1.0, ease.linear);
    wire.count = Math.floor(wire.userData.total * (inStudio ? wk : 0));
    const seg = wire.userData.segs[clamp(wire.count, 1, wire.userData.total) - 1];
    arm.aim(toLocal(seg[1]).add(V3(0, 0.05, 0)));
    designers.forEach((p, n) => (p.rotation.y = Math.sin(t * 1.5 + n) * 0.6));

    // S13 x-ray: titanium goes see-through, steel frame grows, barcodes pop
    const xr = t >= T0(13) && t < T0(15) + 0.6 ? prog(t, T0(13), 0.5) * (1 - prog(t, T0(15) + 0.1, 0.5)) : 0;
    if (ti.transparent !== xr > 0) { ti.transparent = xr > 0; ti.needsUpdate = true; } ti.opacity = 1 - 0.8 * xr; ti.depthWrite = xr < 0.5;
    const fg = prog(t, T0(13) + 0.3, D(13) * 0.6, ease.linear);
    frame.count = t >= T0(13) && t < T0(15) + 2.5 ? Math.floor(frame.userData.total * fg) : 0;
    barcodes.forEach((b, n) => show(b, t, T0(13) + 1.6 + n * 0.45, T0(14), 0.3));

    // S15 titanium panels ripple on
    panels.visible = t >= T0(15);
    if (panels.visible && t < T0(15) + D(15) + 0.6) {
      const N = allCells.length, sweep = prog(t, T0(15) + 0.2, D(15) * 0.8, ease.linear) * (N + 400);
      for (let i = 0; i < N; i++) { const k = clamp((sweep - panelRank[i]) / 400); panels.userData.place(i, k < 1 ? ease.back(k) : 1); }
      panels.instanceMatrix.needsUpdate = true;
    }
    lbl33.visible = t >= t33 - 0.3 && t < T0(16); if (lbl33.visible) { pop(lbl33, t, t33 - 0.3); lbl33.userData.set(Math.round(33000 * prog(t, t33 - 0.3, 1.6, ease.out)).toLocaleString('en-US')); }

    // S16 price tags
    const pOn = t >= T0(16) - 0.1 && t < T0(17);
    [sheetTi, sheetSt, ...tags, shopper].forEach(o => (o.visible = pOn));
    tags.forEach((g, n) => (g.rotation.z = Math.sin(t * 3 + n * 2) * 0.35));
    show(lblSt, t, T0(16) + 0.4, T0(17), 0.35);
    show(lblTi, t, T0(16) + 1.1, T0(17), 0.35);
    show(bubCheap, t, T0(16) + 2.0, T0(17), 0.3);
    shopper.rotation.y = Math.PI + Math.sin(t * 2.5) * 0.4;

    // S17 Gus lands on the roof, skates down, splashes into the river
    let gOn = false;
    const tg = t - T0(17), top = slide[0];
    gus.rotation.set(0, 0, 0);
    if (t >= T0(17) && t < T0(18)) {
      gOn = true;
      if (tg < 1.2) { const k = ease.out(tg / 1.2); gus.position.set(lerp(top.x + 14, top.x, k), lerp(top.y + 10, top.y, k), lerp(top.z - 6, top.z, k)); gus.rotation.y = -Math.PI / 2 + 0.6; gus.userData.flap(t, k < 0.97); }
      else if (tg < 2.6) {
        const k = ease.in(clamp((tg - 1.2) / 1.4)), f = k * (slide.length - 1), i = Math.min(slide.length - 2, Math.floor(f)), r = f - i;
        const p = slide[i].clone().lerp(slide[i + 1], r); gus.position.copy(p); gus.rotation.set(0, -Math.PI / 2, 0); gus.rotation.x = 0; gus.rotation.z = Math.sin(t * 18) * 0.25; gus.userData.flap(t, k > 0.5);
      } else {
        const k = clamp((tg - 2.6) / 0.9);
        gus.position.set(lerp(lip.x, SPL.x, k), lerp(lip.y, SPL.y, k) + 5 * Math.sin(k * Math.PI) * 0.6, lerp(lip.z, SPL.z, k));
        gus.rotation.set(k * 6, -Math.PI / 2, 0); gus.userData.flap(t, true);
        if (k >= 1) { gus.position.y = SPL.y - 0.4 + Math.sin(t * 5) * 0.15; gus.rotation.set(0, -Math.PI / 2 + Math.sin(t * 3) * 0.3, 0); gus.userData.flap(t, false); }
      }
    } else if (t >= T0(19) + 0.4) {
      gOn = true; const k = prog(t, T0(19) + 0.4, 2.0, ease.out);
      gus.position.set(lerp(topF.x - 20, topF.x, k), lerp(topF.y + 16, topF.y + 0.1, k), lerp(topF.z + 20, topF.z, k)); gus.rotation.y = 0.8 + Math.sin(t * 2) * 0.25 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    bubWhoa.position.set(gus.position.x + 0.3, gus.position.y + 2.0, gus.position.z); show(bubWhoa, t, T0(17) + 1.5, T0(18), 0.3);
    const ts = t - (T0(17) + 3.5);
    splash.forEach(m => { const k = clamp(ts / 1.1); m.visible = t < T0(18) && ts > 0 && k < 1; m.position.set(SPL.x + Math.cos(m.userData.a) * k * 2.5, SPL.y + m.userData.v * k * 2.2 - 6 * k * k, SPL.z + Math.sin(m.userData.a) * k * 2.5); });
    ring.visible = t < T0(18) && ts > 0; if (ring.visible) { const k = clamp(ts / 1.2); ring.position.copy(SPL).setY(-1.05); ring.scale.setScalar(0.5 + k * 4); ring.material.opacity = 1 - k; }
    bubNext.position.set(topF.x + 0.4, topF.y + 2.4, topF.z); show(bubNext, t, T0(20) + 0.4, 1e9, 0.4);

    // S18 opening day
    const fOn = t >= T0(18) && t < T0(19);
    fans.forEach((f, n) => { f.p.visible = fOn; const k = wrap(f.ph + (t - T0(18)) * f.v, 0, 1); f.p.position.set(f.side * lerp(60, 2, k), 0.15 + Math.abs(Math.sin(t * 8 + n)) * 0.1, f.z); f.p.rotation.y = f.side > 0 ? Math.PI : 0; });
    confetti.forEach(m => { m.visible = fOn; const u = m.userData, y = wrap(u.y0 - u.v * (t - T0(18)), 0.2, 26); m.position.set(u.x + Math.sin(t * 2 + u.s) * 1.2, y, u.z); m.rotation.set(t * 3 + u.s, t * 2, u.s); });
    show(lbl1997, t, t1997, T0(19));
    show(lbl89, t, t89, T0(19));
    show(title, t, T0(19) + 0.6, T0(20) + 0.2);
    show(sub, t, T0(19) + 1.1, T0(20) + 0.2);
  });
  // forms that exist after their beats (gallery + tower) and the titles
  const title = kit.label(scene, 'GUGGENHEIM BILBAO', [40, 58, -10], 10);
  const sub = kit.label(scene, 'Frank Gehry · 1997', [40, 40, -10], 5);

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const gp = slide[0];
  dir.add({ t0: 0, from: { pos: [-150, 5, 19.8], look: [-110, 6, 10] }, to: { pos: [-30, 7, 19.8], look: [10, 9, 2] }, ease: ease.linear, push: 0, drift: 0.12 })              // S0 hook along the docks
    .add({ t0: T0(1), orbit: { center: [40, 0, -15], radius: 135, radius2: 95, height: 62, height2: 38, a0: 1.25, a1: 0.05, lookY: 6 }, push: 0 })                         // S1 the plot + bridge
    .add({ t0: T0(2), from: { pos: [-75, 12, 45], look: [-10, 8, -45] }, to: { pos: [-35, 20, 22], look: [5, 9, -45] } })                                               // S2 stone boxes rise
    .add({ t0: T0(3), from: { pos: [9.5, 2.3, 32], look: [3, 6, 0] }, to: { pos: [13, 3.2, 37], look: [-4, 22, -40] }, push: 0.05, drift: 0.12 })                     // S3-S4 yawn, plane turns away
    .add({ t0: T0(5), orbit: { center: [0, 0, -18], radius: 90, radius2: 62, height: 44, height2: 30, a0: -0.8, a1: 0.7, lookY: 10 }, push: 0 })                       // S5-S6 twist: forms burst
    .add({ t0: T0(7), orbit: { center: [0, 0, -4], radius: 34, radius2: 26, height: 50, height2: 42, a0: 0.2, a1: 1.2, lookY: 18 }, push: 0 })                            // S7 atrium flower
    .add({ t0: T0(8), from: { pos: [BX + 7, DECK + 2.6, 66], look: [BX, DECK + 1.5, 26] }, to: { pos: [BX + 9, DECK + 6, -4], look: [BX - 16, DECK - 1, -32] }, ease: ease.linear, push: 0, drift: 0.25 })                                     // S8-S9 bridge in the way
    .add({ t0: T0(10), from: { pos: [28, 7, 82], look: [60, 8, 10] }, to: { pos: [160, 15, 68], look: [118, 18, 5] }, ease: ease.inOut, push: 0, drift: 0.1 })          // S10 gallery + tower
    .add({ t0: T0(11), from: { pos: [BLD.x + 5, 2.2, BLD.z + 6], look: [BLD.x, 1.7, BLD.z] }, to: { pos: [BLD.x + 3, 3.2, BLD.z + 7.5], look: [BLD.x - 4, 6, BLD.z - 14] }, push: 0.05 })  // S11 paper drawings
    .add({ t0: T0(12), from: { pos: [SX + 16, 10, SZ + 18], look: [SX, 2.5, SZ] }, to: { pos: [SX + 6, 6.5, SZ + 11], look: [SX, 2, SZ] }, drift: 0.3 })               // S12 jet + robot arm
    .add({ t0: T0(13), orbit: { center: [-6, 0, 0], radius: 62, radius2: 44, height: 34, height2: 24, a0: -0.5, a1: 0.55, lookY: 12 }, push: 0 })                         // S13 steel frame + barcodes
    .add({ t0: T0(14), from: { pos: [-70, 34, 48], look: [-30, 14, 5] }, to: { pos: [45, 30, 46], look: [15, 14, 0] }, ease: ease.linear, push: 0, drift: 0.08 })      // S14-S15 fly over, panels
    .add({ t0: T0(16), from: { pos: [PT.x + 6, 2.6, PT.z + 9], look: [PT.x, 2.4, PT.z] }, to: { pos: [PT.x - 4, 3.0, PT.z + 8.5], look: [PT.x, 2.6, PT.z] }, push: 0.05 })   // S16 price tags
    .add({ t0: T0(17), from: { pos: [gp.x + 3, gp.y + 3, gp.z + 20], look: [gp.x - 1, gp.y - 2, gp.z + 2] }, to: { pos: [gp.x + 9, 3.5, gp.z + 42], look: [gp.x - 2, 1, gp.z + 20] }, ease: ease.inOut, push: 0.05, drift: 0.15 })  // S17 Gus
    .add({ t0: T0(18), from: { pos: [-40, 2.6, 38], look: [-10, 3, 26] }, to: { pos: [12, 4.5, 40], look: [0, 8, 18] }, push: 0, drift: 0.12 })                         // S18 opening day
    .add({ t0: T0(19), from: { pos: [-40, 34, 140], look: [30, 20, -5] }, to: { pos: [95, 24, 80], look: [50, 22, -5] }, ease: ease.inOut, push: 0, drift: 0.2 })      // S19 golden reveal
    .add({ t0: T0(20), orbit: { center: [topF.x, 0, topF.z], radius: 14, radius2: 10, height: topF.y + 5, height2: topF.y + 2.5, a0: 0.3, a1: 2.6, lookY: topF.y + 0.5 }, push: 0 }); // S20 Gus on the tower

  // framing check: warn if anything blocks the look target at the start / end of a shot
  const shots = dir.shots;
  shots.forEach((s, i) => {
    if (s.orbit || i === 9) return;
    for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 2)) console.error(`guggenheim: shot ${i} view blocked`, JSON.stringify(e));
  });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(3), T0(5), T0(9), T0(14), tTen, tNine, t130, t33, t1997, t89, T0(17) + 3.5, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.3, tTen, tNine, t130, T0(13) + 1.6, t33, T0(16) + 0.4, T0(16) + 1.1, t1997, t89, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 10; n++) if (n % 3 === 0) sfx.push({ t: T0(2) + 0.3 + n * 0.17 + 0.3, type: 'thud' });
  sfx.push({ t: T0(8) + 0.2, type: 'ding' }, { t: T0(10) + 3.6, type: 'thud' }, { t: T0(17) + 3.5, type: 'thud' }, { t: T0(20) + 0.4, type: 'pop' });

  // labels and bubbles always draw on top of geometry (coordinator rule)
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`guggenheim: ${allSegs.length} frame rods, ${allCells.length} panels, slide ${slide.length} pts`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
