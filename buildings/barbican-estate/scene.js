// Barbican Estate — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, path, instBoxes, setInst, hud, avoidBand, checkLabels, bus, rectMinus, aggregateTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : END + 1);
  const W = words || [];
  const at = (re, i, dflt) => { const w = W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)); return w ? w.s : dflt; };
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- layout (metres) ----------------
  const SITE = [-110, -80, 110, 80];
  const LAKE = [-30, 5, 85, 42];
  const ARTS = [-110, 8, -45, 50];
  const PH = 8, DT = 1.2;                 // podium top, deck thickness
  const RX = 124, RZ = 96, RW = 16;       // perimeter roads
  const BZ = -30;                         // road under the deck
  const YARD = [-45, 106, 45, 175];       // hammering yard south of the site
  const CONC = 0xa9a399, CONC_D = 0x8f8a83, GLASS = 0x4c5761, PAVE = 0xb48b70;
  const inR = (x, z, r, m = 0) => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m;

  // ---------------- ground, roads, city ----------------
  const WORLD = [-1500, -1500, 1500, 1500];
  rectMinus(WORLD, SITE).forEach(r => kit.plane(scene, [r[2] - r[0], r[3] - r[1]], P.ground, [(r[0] + r[2]) / 2, 0, (r[1] + r[3]) / 2]));
  const siteMat = kit.mat(0xb59c78, { unique: true });
  const mkPlane = (r, m, y) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(r[2] - r[0], r[3] - r[1]), m); p.rotation.x = -Math.PI / 2; p.position.set((r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2); p.receiveShadow = true; scene.add(p); return p; };
  rectMinus(SITE, ARTS).forEach(r => mkPlane(r, siteMat, 0.02));
  const artsGround = mkPlane(ARTS, siteMat, 0.02);
  const asph = kit.mat(0x6b6d70, { unique: true });
  for (const x of [-RX, RX]) mkPlane([x - RW / 2, -700, x + RW / 2, 700], asph, 0.06);
  for (const z of [-RZ, RZ]) mkPlane([-700, z - RW / 2, 700, z + RW / 2], asph, 0.07);
  const beech = mkPlane([-RX, BZ - 5, RX, BZ + 5], asph, 0.08); beech.visible = false;
  // lane dashes
  const dash = [];
  for (let s = -690; s < 690; s += 9) { dash.push({ p: [s, 0.1, -RZ], s: [4, 0.05, 0.3] }, { p: [s, 0.1, RZ], s: [4, 0.05, 0.3] }, { p: [-RX, 0.1, s], s: [0.3, 0.05, 4] }, { p: [RX, 0.1, s], s: [0.3, 0.05, 4] }); }
  instBoxes(scene, kit.mat(0xf2f2ee), dash, false);
  // city blocks with window bands
  const rC = rng(21), cA = [], cB = [], cC = [], cW = [], cR = [];
  for (let x = -440; x < 440; x += 30) for (let z = -440; z < 440; z += 30) {
    const cx = x + 15, cz = z + 15;
    if (inR(cx, cz, [-RX - RW / 2 - 14, -RZ - RW / 2 - 14, RX + RW / 2 + 14, RZ + RW / 2 + 14]) || inR(cx, cz, YARD, 14) || rC() > 0.92) continue;
    const far = Math.hypot(cx, cz);
    const w = 30 * (0.66 + rC() * 0.2), d = 30 * (0.66 + rC() * 0.2), h = 12 + Math.pow(rC(), 2) * (far > 260 ? 70 : 34);
    const q = rC(); (q < 0.4 ? cA : q < 0.75 ? cB : cC).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 3.5; y < h - 1.5; y += 3.6) cW.push({ p: [cx, y, cz], s: [w + 0.16, 1.4, d + 0.16] });
    cR.push({ p: [cx - w * 0.15 + rC() * w * 0.3, h + 1.2, cz], s: [w * 0.35, 2.4, d * 0.4] });
  }
  const city = new THREE.Group(); scene.add(city);
  instBoxes(city, kit.mat(0xe4d9c4, { unique: true }), cA);
  instBoxes(city, kit.mat(0xc9a48a, { unique: true }), cB);
  instBoxes(city, kit.mat(0xc3c9d0, { unique: true }), cC);
  instBoxes(city, kit.mat(0x7f97ab, { unique: true, roughness: 0.4 }), cW, false);
  instBoxes(city, kit.mat(0xb8bcc0, { unique: true }), cR);
  // St Paul's-ish dome far south-west for London context
  const dome = new THREE.Group(); dome.position.set(-330, 0, 300); scene.add(dome);
  kit.box(dome, [50, 26, 70], 0xe8e2d4, [0, 0, 0]);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 16, 20), kit.mat(0xe8e2d4)); drum.position.y = 34; dome.add(drum);
  const cup = new THREE.Mesh(new THREE.SphereGeometry(15, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x9aa7a6)); cup.position.y = 42; dome.add(cup);
  kit.box(dome, [3, 12, 3], 0xe8e2d4, [0, 56, 0]);
  // street trees along the sidewalks
  for (let x = -100; x <= 100; x += 20) { kit.tree(scene, [x, 0, RZ - RW / 2 - 3], 1.3); kit.tree(scene, [x + 10, 0, -RZ + RW / 2 + 3], 1.3); }

  // ---------------- traffic ----------------
  const traffic = [], rT = rng(8);
  for (let n = 0; n < 56; n++) {
    const road = n % 4, dirn = (n >> 2) % 2 ? 1 : -1, isBus = n % 9 === 0, cab = n % 3 === 0;
    const g = isBus ? bus(kit, scene) : kit.car(scene, [0, 0, 0], cab ? 0x1f1f22 : P.cars[n % P.cars.length]);
    traffic.push({ g, road, dirn, v: isBus ? 9 : 11 + rT() * 6, s0: rT() * 1400, lane: dirn * 3.2 });
  }
  on(t => traffic.forEach(c => {
    const s = -700 + (((c.s0 + c.dirn * c.v * t) % 1400) + 1400) % 1400;
    if (c.road < 2) { const z = (c.road ? RZ : -RZ) + c.lane; c.g.position.set(s, 0, z); c.g.rotation.y = c.dirn > 0 ? 0 : Math.PI; }
    else { const x = (c.road === 2 ? RX : -RX) + c.lane; c.g.position.set(x, 0, s); c.g.rotation.y = c.dirn > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));

  // ---------------- S0-S1: flattened site, rubble, crowd, bulldozers ----------------
  const rR = rng(3), rub = [];
  for (let n = 0; n < 170; n++) { const x = SITE[0] + 6 + rR() * 208, z = SITE[1] + 6 + rR() * 148, s = 1 + rR() * 3.2; rub.push({ p: [x, s * 0.25, z], s: [s * 1.6, s * 0.7, s * 1.2], r: rR() * 3 }); }
  for (let n = 0; n < 26; n++) { const x = SITE[0] + 10 + rR() * 200, z = SITE[1] + 10 + rR() * 140; rub.push({ p: [x, 1.6, z], s: [6 + rR() * 8, 3.2, 0.8], r: rR() * 3 }); }
  const rubble = new THREE.Group(); scene.add(rubble);
  instBoxes(rubble, kit.mat(0x8d7f70), rub.filter((o, i) => i % 2 === 0), true, new THREE.IcosahedronGeometry(0.7, 0));
  instBoxes(rubble, kit.mat(0xa58a74), rub.filter((o, i) => i % 2 === 1));
  const dozers = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [5, 2, 3], 0xf2b632, [0, 0.6, 0]); kit.box(g, [2, 1.8, 2.6], 0xf2b632, [-0.8, 2.6, 0]);
    kit.box(g, [0.5, 1.8, 4], 0x555b61, [3, 0.2, 0]); kit.box(g, [5.2, 0.8, 3.2], 0x2d2d2d, [0, 0, 0]);
    dozers.push({ g, z: -60 + n * 38, x0: n * 50, v: 9 + n });
  }
  const crowd = kit.crowd(scene, 70, [-95, SITE[3] + 2, 95, SITE[3] + 7], 0, 5);

  // ---------------- S2-S5: naive street grid ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const nb = [], rN = rng(9);
  for (const x of [-88, -44, 0, 44, 88]) for (const z of [-60, -20, 20, 60]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); naive.add(g);
    const h = 13 + rN() * 10;
    kit.box(g, [30, h, 26], rN() > 0.5 ? 0xd9c8ae : 0xc7b29a, [0, 0, 0]);
    for (let y = 3; y < h - 1; y += 3.4) kit.box(g, [30.2, 1.3, 26.2], 0x6d8ea8, [0, y, 0], { roughness: 0.3 });
    kit.box(g, [26, 1.2, 22], 0x9c9488, [0, h, 0]);
    nb.push({ g, d: Math.hypot(x, z), h });
  }
  // resident on a balcony facing the z=0 street
  const resident = kit.person(scene, [44, 7, -6.4], 1);
  const balc = kit.box(scene, [4, 0.4, 1.6], 0xf4f1ea, [44, 6.6, -6.2]);
  const sleepB = kit.bubble(scene, "Can't sleep!", [44.5, 10, -6], 3.4); sleepB.name = 'sleep';
  const flood = [];
  for (let n = 0; n < 48; n++) {
    const along = n % 2 === 0, lanes = along ? [-40, 0, 40] : [-66, -22, 22, 66];
    const L = lanes[n % lanes.length], dirn = n % 4 < 2 ? 1 : -1;
    const g = n % 7 === 0 ? bus(kit, scene) : kit.car(scene, [0, 0, 0], n % 3 === 0 ? 0x1f1f22 : P.cars[n % P.cars.length]);
    flood.push({ g, along, L: L + dirn * 2.4, dirn, v: 10 + (n % 5) * 2, s0: (n * 37) % 240, k: n / 48 });
  }

  // ---------------- S6+: the podium ----------------
  const podium = new THREE.Group(); scene.add(podium);
  const deckMat = kit.mat(PAVE, { unique: true });
  const xs = [SITE[0], ARTS[2], LAKE[0], LAKE[2], SITE[2]], zs = [SITE[1], LAKE[1], ARTS[1], LAKE[3], ARTS[3], SITE[3]];
  let lakeLid = null; const artsDeck = [], artsDeckMat = kit.mat(PAVE, { unique: true, transparent: true });
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const r = [xs[i], zs[j], xs[i + 1], zs[j + 1]], cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2;
    if (inR(cx, cz, LAKE)) { lakeLid = kit.box(podium, [r[2] - r[0], DT, r[3] - r[1]], 0, [cx, PH - DT, cz], { material: kit.mat(PAVE, { unique: true }) }); continue; }
    const isArts = inR(cx, cz, ARTS) || (cx < LAKE[0] && cz > LAKE[1] && cz < ARTS[3]);
    const b = kit.box(podium, [r[2] - r[0], DT, r[3] - r[1]], 0, [cx, PH - DT, cz], { material: isArts ? artsDeckMat : deckMat });
    if (isArts) artsDeck.push(b);
  }
  // paving joints on top (detail)
  const joints = [];
  for (let x = SITE[0] + 8; x < SITE[2]; x += 8) for (let z = SITE[1] + 4; z < SITE[3]; z += 8) if (!inR(x, z, LAKE, 0.5) && !inR(x, z, ARTS, 0.5)) joints.push({ p: [x, PH + 0.03, z], s: [0.25, 0.05, 8] });
  for (let z = SITE[1] + 8; z < SITE[3]; z += 8) for (let x = SITE[0] + 4; x < SITE[2]; x += 8) if (!inR(x, z, LAKE, 0.5) && !inR(x, z, ARTS, 0.5)) joints.push({ p: [x, PH + 0.03, z], s: [8, 0.05, 0.25] });
  const jointM = instBoxes(podium, kit.mat(0x8f6c58), joints, false);
  // parapet around the deck edge + under-deck columns + lights
  const par = [];
  par.push({ p: [0, PH + 0.55, SITE[1]], s: [220, 1.1, 0.6] }, { p: [0, PH + 0.55, SITE[3]], s: [220, 1.1, 0.6] }, { p: [SITE[0], PH + 0.55, 0], s: [0.6, 1.1, 160] }, { p: [SITE[2], PH + 0.55, 0], s: [0.6, 1.1, 160] });
  par.push({ p: [(LAKE[0] + LAKE[2]) / 2, PH + 0.55, LAKE[1]], s: [LAKE[2] - LAKE[0], 1.1, 0.5] }, { p: [(LAKE[0] + LAKE[2]) / 2, PH + 0.55, LAKE[3]], s: [LAKE[2] - LAKE[0], 1.1, 0.5] });
  instBoxes(podium, kit.mat(CONC), par);
  const cols = [], lamps = [];
  for (let x = SITE[0] + 6; x < SITE[2]; x += 14) for (let z = SITE[1] + 6; z < SITE[3]; z += 14) {
    if (inR(x, z, LAKE, 2) || inR(x, z, ARTS, 2) || Math.abs(z - BZ) < 7) continue;
    cols.push({ p: [x, (PH - DT) / 2, z], s: [1.3, PH - DT, 1.3] });
    lamps.push({ p: [x + 7, PH - DT - 0.15, z], s: [2.4, 0.2, 0.5] });
  }
  instBoxes(podium, kit.mat(CONC_D), cols);
  instBoxes(podium, kit.mat(0xfff2c8, { emissive: 0xffe6a0, emissiveIntensity: 0.9 }), lamps, false);
  // lake basin walls (from ground to deck)
  const lakeWalls = new THREE.Group(); scene.add(lakeWalls); lakeWalls.visible = false;
  const lw = LAKE[2] - LAKE[0], ld = LAKE[3] - LAKE[1], lcx = (LAKE[0] + LAKE[2]) / 2, lcz = (LAKE[1] + LAKE[3]) / 2;
  kit.box(lakeWalls, [lw, PH - DT, 0.8], CONC_D, [lcx, 0, LAKE[1]]); kit.box(lakeWalls, [lw, PH - DT, 0.8], CONC_D, [lcx, 0, LAKE[3]]);
  kit.box(lakeWalls, [0.8, PH - DT, ld], CONC_D, [LAKE[0], 0, lcz]); kit.box(lakeWalls, [0.8, PH - DT, ld], CONC_D, [LAKE[2], 0, lcz]);
  const LAKEY = 4.0;
  const lakeFloor = kit.box(lakeWalls, [lw - 1, LAKEY - 0.45, ld - 1], 0x5e6f6c, [lcx, 0, lcz]);
  const waterMat = kit.mat(0x3f6f78, { roughness: 0.25, metalness: 0.15, unique: true });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(lw - 1, ld - 1), waterMat); water.rotation.x = -Math.PI / 2; water.position.set(lcx, LAKEY, lcz); water.receiveShadow = true; scene.add(water); water.visible = false;
  // fountains
  const jets = [];
  for (const x of [-20, -6, 8, 44, 58, 72]) {
    const j = kit.rod(scene, [x, LAKEY, lcz], [x, LAKEY + 1, lcz], 0.28, 0, { material: kit.mat(0xeaf6fb, { emissive: 0xffffff, emissiveIntensity: 0.25 }) });
    const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), kit.mat(0xeaf6fb)); scene.add(cap);
    jets.push({ j, cap, x }); j.visible = cap.visible = false;
  }
  // under-deck traffic and parked cars
  const under = new THREE.Group(); scene.add(under); under.visible = false;
  const uCars = [];
  for (let n = 0; n < 14; n++) { const dirn = n % 2 ? 1 : -1; uCars.push({ g: n % 5 === 0 ? bus(kit, under) : kit.car(under, [0, 0, 0], n % 3 === 0 ? 0x1f1f22 : P.cars[(n + 2) % P.cars.length]), dirn, v: 12 + (n % 4) * 2, s0: n * 21 }); }
  for (let x = SITE[0] + 10; x < SITE[2] - 4; x += 5.2) for (const z of [-58, -52, -12, -6]) { if (inR(x, z, LAKE, 3)) continue; if ((x * 7 + z) % 3 < 1.1) continue; kit.car(under, [x, 0, z], P.cars[Math.abs(Math.round(x + z)) % P.cars.length], Math.PI / 2); }
  // highwalk bridges over the perimeter roads
  const bridges = new THREE.Group(); scene.add(bridges); bridges.visible = false;
  const bridgeSpecs = [[SITE[2], -40, 1], [SITE[2], 30, 1], [SITE[0], -50, -1]];
  bridgeSpecs.forEach(([x, z, s]) => {
    const L = 38, cx = x + s * L / 2;
    kit.box(bridges, [L, 1, 5], CONC, [cx, PH - 1, z]);
    kit.box(bridges, [L, 1.1, 0.3], CONC, [cx, PH, z - 2.4]); kit.box(bridges, [L, 1.1, 0.3], CONC, [cx, PH, z + 2.4]);
    kit.box(bridges, [6, PH, 6], CONC_D, [x + s * (L - 2), 0, z]);
  });
  kit.box(bridges, [5, 1, 38], CONC, [-50, PH - 1, SITE[3] + 19]);
  kit.box(bridges, [0.3, 1.1, 38], CONC, [-52.4, PH, SITE[3] + 19]); kit.box(bridges, [0.3, 1.1, 38], CONC, [-47.6, PH, SITE[3] + 19]);
  // deck walkers (loops on the podium + across the bridges)
  const walkers = [];
  const loops = [[SITE[0] + 1.5, SITE[1] + 1.5, SITE[2] - 1.5, SITE[3] - 1.5], [-90, -76, 90, -22], [-40, 43.5, 94, 45.5]];
  for (let n = 0; n < 70; n++) { const L = loops[n % 3]; walkers.push({ p: kit.person(podium, [0, 0, 0]), L, s0: (n * 53) % 1000, v: (n % 2 ? 1 : -1) * (1.3 + (n % 5) * 0.2) }); }
  const bWalk = []; for (let n = 0; n < 12; n++) bWalk.push({ p: kit.person(bridges, [0, 0, 0]), b: n % 3, s0: n * 7, v: n % 2 ? 1.4 : -1.4 });
  const loopPos = (L, s) => {
    const w = L[2] - L[0], d = L[3] - L[1], per = 2 * (w + d); let q = ((s % per) + per) % per;
    if (q < w) return [L[0] + q, L[1]]; q -= w; if (q < d) return [L[2], L[1] + q]; q -= d; if (q < w) return [L[2] - q, L[3]]; q -= w; return [L[0], L[3] - q];
  };

  // ---------------- S8-S10: 2,000 flats -> three towers ----------------
  const flatsList = [], rF = rng(44);
  for (let x = SITE[0] + 6; x < SITE[2] - 2; x += 9.5) for (let z = SITE[1] + 6; z < SITE[3] - 2; z += 12) flatsList.push({ x, z, h: 3 + rF() * 0.6, j: rF() });
  const NF = flatsList.length;
  const flatMat = kit.mat(0xe9e2d4, { unique: true });
  const flats = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), flatMat, NF); flats.castShadow = flats.receiveShadow = true; scene.add(flats);
  const fCol = new THREE.Color();
  flatsList.forEach((f, i) => { fCol.setHex([0xe9e2d4, 0xd8cfbe, 0xcfc6b5, 0xf1ece2][i % 4]); flats.setColorAt(i, fCol); });
  const flatWin = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x6d8ea8, { roughness: 0.3 }), NF); scene.add(flatWin);

  const TW = [[-72, -52, 0.3], [0, -58, 0], [72, -52, -0.3]];
  const NFL = 43, FH = 2.85, TH = NFL * FH, RC = 11.5, RB = 15;
  const towers = TW.map(([x, z, ry], ti) => {
    const g = new THREE.Group(); g.position.set(x, PH, z); g.rotation.y = ry + Math.PI; scene.add(g);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(RC, RC, TH, 3), kit.mat(0x6f747a)); core.geometry.translate(0, TH / 2, 0); core.castShadow = core.receiveShadow = true; g.add(core);
    const balc = new THREE.InstancedMesh(new THREE.CylinderGeometry(RB, RB, 1.15, 3), kit.mat(CONC), NFL); balc.castShadow = balc.receiveShadow = true; g.add(balc);
    const slab = new THREE.InstancedMesh(new THREE.CylinderGeometry(RB - 0.5, RB - 0.5, 0.3, 3), kit.mat(0xe7e1d6), NFL); g.add(slab);
    for (let f = 0; f < NFL; f++) { setInst(balc, f, [0, f * FH + 0.95, 0], [1, 1, 1]); setInst(slab, f, [0, f * FH + 0.3, 0], [1, 1, 1]); }
    const tips = new THREE.InstancedMesh(new THREE.CylinderGeometry(3.0, 3.0, 1.2, 14), kit.mat(0xe7e1d6), NFL * 3); tips.castShadow = true; g.add(tips);
    const crown = new THREE.Group(); crown.position.y = TH; g.add(crown);
    for (let c = 0; c < 3; c++) { const a = c * Math.PI * 2 / 3; const f = kit.box(crown, [1.2, 3.5, 3.5], CONC, [Math.sin(a) * (RC - 2), 0, Math.cos(a) * (RC - 2)]); f.rotation.y = a; }
    kit.box(crown, [8, 2.5, 8], CONC, [0, 0, 0]);
    const piloti = []; for (let c = 0; c < 3; c++) { const a = c * Math.PI * 2 / 3 + Math.PI / 3; piloti.push(kit.box(g, [2.4, 0.01, 2.4], CONC_D, [Math.sin(a) * 5, 0, Math.cos(a) * 5])); }
    return { g, core, balc, slab, tips, crown, x, z, ti };
  });
  const corner = c => { const a = c * Math.PI * 2 / 3; return [Math.sin(a) * (RB - 0.6), Math.cos(a) * (RB - 0.6)]; };
  const topY = PH + TH + 2.5;   // top of the crown slab

  // wind streaks (S11)
  const wind = [];
  for (let n = 0; n < 26; n++) { const m = kit.box(scene, [14 + (n % 4) * 4, 0.5, 0.5], 0xffffff, [0, 0, 0], { unique: true, transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.4 }); m.castShadow = false; wind.push({ m, y: PH + 50 + (n * 37) % 75, z: -58 + ((n * 13) % 50) - 25, s0: n * 31 }); }

  // ---------------- S12-S13: thirteen terraces + gardens ----------------
  const terrMat = kit.mat(CONC), terrDark = kit.mat(GLASS, { roughness: 0.35 }), terrLight = kit.mat(0xe7e1d6);
  const vaultGeo = new THREE.CylinderGeometry(6.5, 6.5, 1, 14, 1, false, 0, Math.PI); vaultGeo.rotateZ(Math.PI / 2);
  function terrace(cx, cz, len, ry) {
    const g = new THREE.Group(); g.position.set(cx, PH, cz); g.rotation.y = ry; scene.add(g);
    const body = new THREE.Group(); g.add(body);
    const BH = 17;
    kit.box(body, [len, BH, 12], 0, [0, 0, 0], { material: terrMat });
    for (let f = 0; f < 5; f++) {
      kit.box(body, [len + 0.1, 1.5, 12.2], 0, [0, f * 3.3 + 1.0, 0], { material: terrDark });
      kit.box(body, [len + 0.3, 0.9, 12.6], 0, [0, f * 3.3 + 0.1, 0], { material: terrLight });
    }
    const v = new THREE.Mesh(vaultGeo, terrMat); v.scale.set(1, 1, 1); v.scale.set(len / 1, 1, 0.92); v.position.y = BH; v.castShadow = v.receiveShadow = true;
    // vault: cylinder axis along x after rotations; length via scale on axis
    v.rotation.set(0, 0, 0); body.add(v);
    const legs = new THREE.Group(); g.add(legs);
    for (let x = -len / 2 + 3; x <= len / 2 - 3; x += 7) for (const z of [-4.5, 4.5]) kit.box(legs, [1.4, 1, 1.4], 0, [x, 0, z], { material: kit.mat(CONC_D) });
    return { g, body, legs, len, BH };
  }
  const TER = [
    [-55, 70, 90, 0], [47, 70, 84, 0], [102, -22, 76, Math.PI / 2], [-102, -30, 56, Math.PI / 2],
    [-62, -12, 34, 0], [0, -14, 30, 0], [55, -12, 34, 0], [102, 44, 26, Math.PI / 2],
    [-2, 53, 28, 0], [-38, -42, 22, Math.PI / 2], [38, -42, 22, Math.PI / 2], [50, 53, 20, 0],
  ];
  const terraces = TER.map(([x, z, l, r]) => terrace(x, z, l, r));
  const GIL = terrace(25, 23.5, 54, Math.PI / 2);    // Gilbert House, spans the lake
  terraces.forEach(T => T.legs.children.forEach(c => { c.scale.y = 3; c.position.y = 1.5; }));
  terraces.forEach(T => (T.body.position.y = 3));
  // Gilbert legs: 12 pairs of tall columns into the lake
  const gilLegs = [];
  for (let k = 0; k < 12; k++) for (const s of [-1, 1]) {
    const m = kit.box(scene, [1.6, 1, 1.6], CONC_D, [25 + s * 4.5, 0, 23.5 - 25 + k * (50 / 11)]); m.visible = false; gilLegs.push(m);
  }
  GIL.legs.visible = false;
  const gardens = new THREE.Group(); scene.add(gardens); gardens.visible = false;
  const GR = [[-95, 52, -48, 60], [-88, -75, -50, -28], [-20, -72, 22, -26], [52, -75, 92, -28], [-14, 60, 95, 64]];
  const garTrees = [];
  GR.forEach((r, n) => {
    kit.box(gardens, [r[2] - r[0], 0.3, r[3] - r[1]], P.garden, [(r[0] + r[2]) / 2, PH, (r[1] + r[3]) / 2]);
    const rg = rng(60 + n); for (let k = 0; k < 6; k++) garTrees.push(kit.tree(gardens, [r[0] + 3 + rg() * (r[2] - r[0] - 6), PH + 0.3, r[1] + 3 + rg() * (r[3] - r[1] - 6)], 1.1 + rg() * 0.6));
  });

  // ---------------- S15-S16: arts centre sunk into the ground ----------------
  const ax = (ARTS[0] + ARTS[2]) / 2, az = (ARTS[1] + ARTS[3]) / 2, aw = ARTS[2] - ARTS[0], ad = ARTS[3] - ARTS[1];
  const earthMat = kit.mat(0x7a5a3e, { unique: true, transparent: true, opacity: 0.22 }); earthMat.depthWrite = false;
  const earth = new THREE.Mesh(new THREE.BoxGeometry(aw, 30, ad), new THREE.MeshStandardMaterial({ color: 0x6b4d35, roughness: 1, side: THREE.BackSide })); earth.position.set(ax, -15, az); earth.receiveShadow = true; scene.add(earth); earth.visible = false;
  const strata = []; for (let k = 1; k < 5; k++) strata.push({ p: [ax, -k * 6, az], s: [aw - 0.2, 0.5, ad - 0.2] });
  const strataM = new THREE.Group(); scene.add(strataM); strataM.visible = false;
  for (let k = 1; k < 5; k++) { const y = -k * 6; kit.box(strataM, [aw - 0.2, 0.4, 0.3], 0x8a6a4a, [ax, y, ARTS[1] + 0.2]); kit.box(strataM, [aw - 0.2, 0.4, 0.3], 0x8a6a4a, [ax, y, ARTS[3] - 0.2]); kit.box(strataM, [0.3, 0.4, ad - 0.2], 0x8a6a4a, [ARTS[0] + 0.2, y, az]); kit.box(strataM, [0.3, 0.4, ad - 0.2], 0x8a6a4a, [ARTS[2] - 0.2, y, az]); }
  const earthTop = new THREE.Mesh(new THREE.PlaneGeometry(aw, ad), kit.mat(0x6a4a30, { unique: true, transparent: true, opacity: 0.35 })); earthTop.rotation.x = -Math.PI / 2; earthTop.position.set(ax, 0.01, az); scene.add(earthTop); earthTop.visible = false;
  function hall(w, d, h, rows, seatCol, stageCol) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [w, 0.5, d], 0x3b3330, [0, 0, 0]);
    kit.box(g, [w, h, 0.5], 0xf0e6d6, [0, 0, -d / 2], { emissive: 0xffe2b0, emissiveIntensity: 0.25 });
    kit.box(g, [0.5, h, d], 0xd8cfc2, [-w / 2, 0, 0]);
    kit.box(g, [w * 0.8, h * 0.5, 0.3], stageCol, [0, h * 0.25, -d / 2 + 0.5], { emissive: stageCol, emissiveIntensity: 0.35 });
    const seats = [];
    for (let r = 0; r < rows; r++) for (let s = 0; s < Math.floor(w / 1.4) - 1; s++) seats.push({ p: [-w / 2 + 1.4 + s * 1.4, 0.5 + r * 0.55 + 0.4, -d / 2 + 6 + r * 1.6], s: [1.0, 0.8, 0.9] });
    instBoxes(g, kit.mat(seatCol), seats);
    const crowdH = []; for (let k = 0; k < Math.min(40, seats.length); k += 1) { const sp = seats[(k * 7) % seats.length]; crowdH.push(kit.person(g, [sp.p[0], sp.p[1] + 0.2, sp.p[2]], 0.8)); }
    return g;
  }
  const halls = [
    { g: hall(26, 24, 11, 9, 0xb8322f, 0xffd27a), x: -95, z: 36, y: -13 },     // concert hall
    { g: hall(16, 20, 10, 7, 0x8a2b4e, 0x9ad0ff), x: -66, z: 38, y: -16 },     // theatre
    { g: hall(16, 14, 6, 5, 0xd94a3a, 0xbfe3ff), x: -66, z: 16, y: -26 },       // deepest cinema
  ];
  halls.forEach(h => (h.g.visible = false));
  const roofWalk = []; for (let n = 0; n < 14; n++) roofWalk.push({ p: kit.person(scene, [0, 0, 0]), s0: n * 9, v: n % 2 ? 2.6 : -2.6, z: ARTS[1] + 6 + (n % 5) * 8 });
  roofWalk.forEach(w => (w.p.visible = false));

  // ---------------- S17: Gus at the lake ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const G = V3(2, LAKEY, 24);
  const splash = []; for (let n = 0; n < 22; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), kit.mat(0xeaf6fb)); scene.add(m); m.visible = false; splash.push({ m, a: n * 2.4, v: 4 + (n % 5) * 1.3, up: 6 + (n % 4) * 2 }); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 32), kit.mat(0xeaf6fb)); ring.rotation.x = Math.PI / 2; scene.add(ring); ring.visible = false;
  const ankle = kit.bubble(scene, 'Ankle deep?!', [0, 0, 0], 2.4); ankle.name = 'ankle'; ankle.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); nextB.name = 'next'; nextB.visible = false;

  // ---------------- S18-S19: hammering yard ----------------
  const yard = new THREE.Group(); scene.add(yard); yard.visible = false;
  const YX = 0, YZ = 128;
  kit.box(yard, [70, 0.2, 60], 0xc4beb2, [YX, 0, YZ + 14]);
  const aggTex = aggregateTex(7); aggTex.repeat.set(2.2, 1.6);
  const pans = [-6.3, 6.3].map(dx => {
    const g = new THREE.Group(); g.position.set(YX + dx, 0, YZ); yard.add(g);
    kit.box(g, [11.4, 0.6, 2], CONC_D, [0, 0, 0]);
    const face = new THREE.Mesh(new THREE.BoxGeometry(11, 8, 0.8), new THREE.MeshStandardMaterial({ map: aggTex, roughness: 0.95 })); face.position.y = 4.6; face.castShadow = face.receiveShadow = true; g.add(face);
    return g;
  });
  const NTX = 11, NTY = 8;
  const skinMat = kit.mat(0xcfcac2, { unique: true });
  const skins = pans.map(g => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), skinMat, NTX * NTY); m.castShadow = m.receiveShadow = true; g.add(m); return m; });
  const tileTime = [], rH = rng(17);
  for (let i = 0; i < NTX; i++) for (let j = 0; j < NTY; j++) tileTime.push({ i, j, d: i / NTX + rH() * 0.12, spin: rH() - 0.5 });
  // scaffold + workers with pick hammers
  kit.box(yard, [24, 0.3, 1.6], 0xb07a3a, [YX, 3.6, YZ + 2.2]);
  for (const x of [-11.5, 0, 11.5]) kit.box(yard, [0.25, 3.6, 0.25], 0x8e959c, [YX + x, 0, YZ + 2.9]);
  const workers = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); yard.add(g);
    kit.person(g, [0, 0, 0], 1.15);
    kit.box(g, [0.8, 0.5, 0.8], 0xf2b632, [0, 1.9, 0]);                            // hard hat
    const arm = new THREE.Group(); arm.position.set(0, 1.35, -0.2); g.add(arm);
    kit.box(arm, [0.16, 0.16, 1.1], 0x161616, [0, -0.08, -0.55]);
    kit.box(arm, [0.12, 0.12, 0.9], 0x8a6a4a, [0, -0.06, -1.3]);
    kit.box(arm, [0.5, 0.25, 0.25], 0x555b61, [0, -0.12, -1.75]);
    workers.push({ g, arm, up: n % 2 });
  }
  const dust = []; for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), kit.mat(0xd9d4cb, { unique: true, transparent: true, opacity: 0.8 })); yard.add(m); dust.push({ m, a: n * 1.7, v: 1 + (n % 4) * 0.5 }); }
  const streaks = []; for (let n = 0; n < 9; n++) { const m = kit.box(pans[1], [0.35 + (n % 3) * 0.15, 1, 0.1], 0x4f4a45, [-4.8 + n * 1.2 + (n % 2) * 0.3, 0, 0.47], { unique: true }); m.castShadow = false; streaks.push(m); }
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.4, 0.06), kit.mat(0xbfd9ea, { emissive: 0x9fc4dd, emissiveIntensity: 0.4 }), 260); yard.add(rain);
  const rainP = []; for (let n = 0; n < 260; n++) rainP.push([YX - 20 + rH() * 40, rH() * 16, YZ - 2 + rH() * 18]);

  // ---------------- labels (screen anchored, outside the caption band) ----------------
  const mk = (txt, name, opts) => { const l = kit.label(scene, txt, [0, 0, 0], 4, opts); l.name = name; l.visible = false; return l; };
  const L4000 = mk('4,000 PEOPLE', 'l4000');
  const Lhigh = mk('HIGHWALKS', 'lhigh'), Lcars = mk('CARS BELOW', 'lcars');
  const L2000 = mk('2,000 FLATS', 'l2000');
  const L43 = mk('43 STOREYS', 'l43'), Leu = mk("EUROPE'S TALLEST", 'leu', { color: '#ffd27a' });
  const Ltips = mk('CURVED TIPS', 'ltips');
  const L13 = mk('13 TERRACES', 'l13');
  const Lsea = mk('17 FT BELOW SEA LEVEL', 'lsea', { color: '#bfe3ff' });
  const Lpick = mk('PICK HAMMERS', 'lpick');
  const Lsm = mk('SMOOTH', 'lsm'), Lham = mk('HAMMERED', 'lham', { color: '#ffd27a' });
  const title = mk('BARBICAN ESTATE', 'title'), sub = mk('London · 1965–1976', 'sub', { color: '#fff3dc' });

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  let dir = null;
  const tFlood = T0(3), tSink = T0(5) + 0.1, tDeck = T0(6) + 0.15;
  const tTower = T0(10) + 0.2, dTower = D(10) * 0.8;
  const tTer = T0(12) + 0.2, tGil = T0(13) + 0.2;
  const tImpact = T0(17) + 1.5;

  // ---------------- timeline ----------------
  on(t => {
    const ty = inS(t, 18, 19);
    focusSun(ty ? 0 : 0, ty ? YZ : 0);
    setGolden(prog(t, T0(20) - 0.3, 1.6));

    // site ground: dirt -> paving grey
    siteMat.color.setHex(0xb59c78).lerp(new THREE.Color(0x9a9894), prog(t, T0(1) + 1.0, 1.6));
    // rubble sinks / bulldozers (S0-S1)
    rubble.visible = t < T0(2); rubble.position.y = -4.5 * prog(t, T0(1) + 0.5, D(1) - 0.6, ease.in);
    dozers.forEach(d => { d.g.visible = t < T0(2); const x = -105 + (((d.x0 + d.v * t) % 210) + 210) % 210; d.g.position.set(x, 0, d.z); });
    crowd.forEach((p, n) => { p.visible = t < T0(5); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.15; });

    // naive blocks
    nb.forEach((b, n) => {
      const kIn = prog(t, T0(2) + 0.15 + (b.d / 120) * 1.0, 0.6, ease.back), kOut = prog(t, tSink + (n % 5) * 0.08, 0.7, ease.in);
      const k = kIn * (1 - kOut); b.g.visible = k > 0.002; b.g.scale.set(1, Math.max(0.002, k), 1);
    });
    resident.visible = balc.visible = t >= T0(2) + 1.2 && t < tSink;
    flood.forEach(c => {
      const on = t >= tFlood + c.k * 2.4 && t < tSink + 0.4; c.g.visible = on; if (!on) return;
      const s = -110 + (((c.s0 + c.dirn * c.v * t) % 220) + 220) % 220;
      if (c.along) { c.g.position.set(s, 0, c.L); c.g.rotation.y = c.dirn > 0 ? 0 : Math.PI; }
      else { c.g.position.set(c.L, 0, s * 0.72); c.g.rotation.y = c.dirn > 0 ? -Math.PI / 2 : Math.PI / 2; }
    });

    // podium rises (S6)
    const kDeck = prog(t, tDeck, 1.6, ease.out);
    podium.visible = t >= tDeck; podium.scale.y = Math.max(0.01, kDeck);
    under.visible = beech.visible = t >= tDeck;
    lakeWalls.visible = t >= tGil;
    uCars.forEach(c => { const s = -150 + (((c.s0 + c.dirn * c.v * t) % 300) + 300) % 300; c.g.position.set(s, 0, BZ + c.dirn * 2.2); c.g.rotation.y = c.dirn > 0 ? 0 : Math.PI; });
    bridges.visible = t >= T0(7); bridges.scale.y = Math.max(0.01, prog(t, T0(7), 0.6, ease.back));
    walkers.forEach(w => { const [x, z] = loopPos(w.L, w.s0 + w.v * t); w.p.position.set(x, PH, z); w.p.visible = t >= T0(7) && kDeck > 0.99; if (w.p.visible && (inR(x, z, LAKE, 1) && t >= tGil)) w.p.visible = false; });
    bWalk.forEach(w => {
      w.p.visible = t >= T0(7) + 0.3; const u = (((w.s0 + w.v * t) % 36) + 36) % 36;
      if (w.b < 2) { const [x, z] = bridgeSpecs[w.b]; w.p.position.set(x + 1 + u, PH - 0.05, z + (w.v > 0 ? -1 : 1)); } else w.p.position.set(-50 + (w.v > 0 ? -1 : 1), PH - 0.05, SITE[3] + 1 + u);
    });

    // flats carpet (S8) -> lift (S9) -> into towers (S10)
    const fOn = t >= T0(8) && t < tTower + 3.2;
    flats.visible = flatWin.visible = fOn;
    if (fOn) {
      flatsList.forEach((f, i) => {
        const k = popK(t, T0(8) + 0.2 + ((f.x - SITE[0]) / 220) * 2.0 + f.j * 0.2, 0.45);
        const lift = prog(t, T0(9) + f.j * 0.3, 0.7, ease.out) * (8 + f.j * 10);
        const tw = towers[i % 3], fly = prog(t, tTower + (i / NF) * 1.4, 1.2, ease.inOut);
        const ty0 = PH + 10 + f.j * (TH * 0.6);
        const x = lerp(f.x, tw.x, fly), z = lerp(f.z, tw.z, fly), y = lerp(PH + f.h / 2 + lift, ty0, fly) + Math.sin(fly * Math.PI) * 25;
        const s = Math.max(0.001, k * (1 - fly));
        setInst(flats, i, [x, y, z], [8.5 * s, f.h * s, 10.5 * s]);
        setInst(flatWin, i, [x, y + 0.1 * s, z], [8.6 * s, 1.0 * s, 10.6 * s]);
      });
      flats.instanceMatrix.needsUpdate = true; flatWin.instanceMatrix.needsUpdate = true;
    }

    // towers grow (S10), curved tips (S11)
    const kT = prog(t, tTower, dTower, ease.out);
    towers.forEach(T => {
      T.g.visible = t >= tTower;
      const nf = Math.ceil(kT * NFL);
      T.core.scale.y = Math.max(0.01, kT); T.balc.count = nf; T.slab.count = nf; T.crown.visible = kT > 0.99;
      let c = 0;
      for (let f = 0; f < NFL; f++) for (let q = 0; q < 3; q++) {
        const k = popK(t, T0(11) + 0.5 + (1 - f / NFL) * 1.6 + q * 0.05, 0.4);
        const [cx, cz] = corner(q); setInst(T.tips, c++, [cx, f * FH + 0.95, cz], [Math.max(0.001, k), 1, Math.max(0.001, k)]);
      }
      T.tips.count = t >= T0(11) + 0.4 ? nf * 3 : 0; T.tips.instanceMatrix.needsUpdate = true;
    });
    wind.forEach(w => { w.m.visible = inS(t, 11); if (!w.m.visible) return; const x = -90 + (((w.s0 + 70 * t) % 180) + 180) % 180; w.m.position.set(x, w.y + Math.sin(x * 0.08 + w.s0) * 3, w.z + (Math.abs(x) < 20 ? Math.sign(w.z + 58) * (20 - Math.abs(x)) * 0.6 : 0)); });

    // terraces (S12), Gilbert on legs + lake (S13)
    terraces.forEach((T, n) => {
      const k = prog(t, tTer + n * 0.18, 0.7, ease.out);
      T.g.visible = k > 0.001; T.g.position.y = PH - (1 - k) * 22; T.g.scale.y = Math.max(0.01, k);
    });
    gardens.visible = t >= tTer; gardens.scale.y = Math.max(0.01, prog(t, tTer, 0.8, ease.out));
    garTrees.forEach((tr, n) => kit.popScale(tr, popK(t, tTer + 0.8 + (n % 10) * 0.12)));
    {
      const k = prog(t, tTer + 12 * 0.18, 0.7, ease.out), kg = prog(t, tGil, 1.8, ease.inOut);
      GIL.g.visible = k > 0.001; GIL.g.position.y = PH - (1 - k) * 22; GIL.g.scale.y = Math.max(0.01, k);
      GIL.body.position.y = lerp(0.6, 14 - PH, kg);
      const bodyBottom = PH + GIL.body.position.y;
      gilLegs.forEach(m => { m.visible = t >= tGil; const h = Math.max(0.01, bodyBottom - 3.4); m.scale.y = h; m.position.y = 3.4 + h / 2; });
      lakeLid.visible = t < tGil + 0.6; lakeLid.position.y = PH - DT / 2 - DT / 2 - 7 * prog(t, tGil, 0.6, ease.in) + DT / 2;
      water.visible = t >= tGil + 0.4; water.position.y = lerp(1.0, LAKEY, prog(t, tGil + 0.4, 1.6, ease.out));
      lakeFloor.visible = t >= tGil;
    }
    jets.forEach((J, n) => { const onJ = t >= T0(14) - 0.6; J.j.visible = J.cap.visible = onJ; if (!onJ) return; const h = 4 + 3 * Math.abs(Math.sin(t * 2.2 + n * 1.3)); kit.growRod(J.j, h); J.j.scale.y = h; J.cap.position.set(J.x, LAKEY + h + 0.3, lcz); J.cap.rotation.y = t * 3; });

    // arts centre (S15-S16)
    const xa = inS(t, 15, 16) ? prog(t, T0(15), 0.5) : 0;
    earth.visible = strataM.visible = xa > 0.01; earthTop.visible = false; artsGround.visible = xa < 0.5;
    artsDeckMat.opacity = 1 - 0.88 * xa; artsDeckMat.depthWrite = xa < 0.5;
    halls.forEach((h, n) => {
      h.g.visible = xa > 0.01;
      const k = prog(t, T0(15) + 0.6 + n * 0.5, 1.6, ease.inOut);
      h.g.position.set(h.x, lerp(PH + 30, h.y, k), h.z);
    });
    roofWalk.forEach(w => { w.p.visible = inS(t, 16); const x = ARTS[0] + 4 + (((w.s0 + w.v * t) % (aw - 8)) + (aw - 8)) % (aw - 8); w.p.position.set(x, PH, w.z); });

    // Gus: dives into the lake (S17), perches on the tower (S21)
    let gOn = false;
    if (inS(t, 17)) {
      gOn = true; gus.scale.setScalar(2.2);
      if (t < tImpact) {
        const k = prog(t, T0(17), tImpact - T0(17), ease.in);
        gus.position.set(G.x + lerp(-26, 0, k), G.y + lerp(22, 0, k), G.z + lerp(18, 0, k)); gus.rotation.set(0, -0.6, -0.6 * k); gus.userData.flap(t, k < 0.6);
      } else {
        const k = prog(t, tImpact, 0.5, ease.out);
        gus.position.set(G.x, G.y - 0.45 + Math.sin(k * Math.PI) * 0.8, G.z); gus.rotation.set(0, -0.6 + 0.25 * Math.sin(t * 3), 0); gus.userData.flap(t, t < tImpact + 0.6);
      }
    } else if (t >= T0(21) - 0.3) {
      gOn = true; gus.scale.setScalar(2.2);
      const k = prog(t, T0(21) - 0.3, 1.3, ease.out), tp = towers[1];
      gus.position.set(tp.x + lerp(-30, 0, k), topY + lerp(18, 0, k), tp.z + lerp(26, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    splash.forEach(s => { const u = t - tImpact; s.m.visible = inS(t, 17) && u > 0 && u < 1.2; if (!s.m.visible) return; s.m.position.set(G.x + Math.cos(s.a) * s.v * u, G.y + s.up * u - 9.8 * u * u, G.z + Math.sin(s.a) * s.v * u); });
    { const u = t - tImpact; ring.visible = inS(t, 17) && u > 0; if (ring.visible) { const r = 0.5 + ((u * 3) % 5); ring.scale.setScalar(r); ring.position.set(G.x, LAKEY + 0.05, G.z); } }

    // hammering yard (S18-S19)
    yard.visible = ty;
    if (ty) {
      const sweep = clamp((t - T0(18) - 0.3) / (D(18) - 0.6));
      skins.forEach((m, pi) => {
        tileTime.forEach((tt, c) => {
          const x = -5 + tt.i, y = 1.1 + tt.j, z = 0.45;
          let u = -1; if (pi === 0) u = (t - (T0(18) + 0.3 + tt.d * (D(18) - 0.6))) / 0.7;
          if (u < 0) setInst(m, c, [x, y, z], [0.98, 0.98, 0.16]);
          else if (u < 1) setInst(m, c, [x, y - 4 * u * u, z + 1.2 * u], [0.9, 0.9, 0.16], 0, tt.spin * 6 * u, tt.spin * 4 * u);
          else setInst(m, c, [x, y, z], [0.001, 0.001, 0.001]);
        });
        m.instanceMatrix.needsUpdate = true;
      });
      const fx = -5 + Math.min(1, sweep + 0.04) * 11;
      workers.forEach((w, n) => {
        const lvl = n % 2, wx = clamp(fx - 1 + (n >> 1) * 2.2, -5, 5);
        w.g.position.set(YX - 6.3 + wx, lvl ? 3.75 : 0.1, YZ + 2.0); w.g.rotation.y = 0;
        w.arm.rotation.x = 0.5 + 0.55 * Math.sin(t * 15 + n * 1.7);
        w.g.visible = inS(t, 18) || (inS(t, 19) && false);
      });
      dust.forEach((d, n) => { const u = ((t * d.v + n * 0.13) % 1); d.m.visible = inS(t, 18) && sweep > 0 && sweep < 1; d.m.position.set(YX - 6.3 + fx + Math.cos(d.a) * u * 1.8, 1.5 + (n % 8) + u * 1.5, YZ + 1 + u * 1.5); d.m.scale.setScalar(0.6 + u * 1.6); d.m.material.opacity = 0.8 * (1 - u); });
      const kr = inS(t, 19) ? prog(t, T0(19) + 0.3, D(19) - 0.6, ease.out) : 0;
      streaks.forEach((m, n) => { const h = Math.max(0.01, (2 + (n % 4) * 1.4) * clamp(kr * 1.3 - (n % 3) * 0.12)); m.scale.y = h; m.position.y = 8.6 + 0.3 - h / 2 - 0.5; m.visible = kr > 0.02; });
      rain.visible = inS(t, 19);
      if (rain.visible) { rainP.forEach((p, n) => setInst(rain, n, [p[0], ((p[1] - 22 * t) % 16 + 16) % 16, p[2]], [1, 1, 1])); rain.instanceMatrix.needsUpdate = true; }
    }

    // ---- overlays (need this frame's camera) ----
    if (!dir) return;
    dir.apply(t);
    const H2 = (s, t0, t1, fx, fy, fh) => { if (t >= t0 && t < t1) hud(camera, s, fx, fy, fh, popK(t, t0)); else s.visible = false; };
    H2(L4000, at(/^4/, 0, T0(0) + 3.2), T0(1), 0.5, 0.15, 0.085);
    H2(Lhigh, T0(7) + 1.6, T0(8), 0.5, 0.14, 0.075);
    H2(Lcars, T0(7) + 0.5, T0(8), 0.5, 0.86, 0.065);
    H2(L2000, at(/^2/, 8, T0(8) + 1.2), T0(9), 0.5, 0.15, 0.085);
    H2(L43, at(/^43|^forty/i, 10, T0(10) + 2.2), T0(11), 0.5, 0.14, 0.08);
    H2(Leu, at(/^Europe/i, 10, T0(10) + 3.6), T0(11), 0.5, 0.86, 0.065);
    H2(Ltips, T0(11) + 1.2, T0(12), 0.5, 0.14, 0.075);
    H2(L13, at(/^13|^thirteen/i, 12, T0(12) + 1.2), T0(13), 0.5, 0.14, 0.085);
    H2(Lsea, at(/^17|^seventeen/i, 16, T0(16) + 1.2), T0(17), 0.5, 0.13, 0.06);
    H2(Lpick, at(/^pick/i, 18, T0(18) + 3), T0(19), 0.5, 0.14, 0.075);
    H2(Lham, T0(19) + 0.8, T0(20), 0.27, 0.86, 0.06);
    H2(Lsm, T0(19) + 0.8, T0(20), 0.73, 0.86, 0.06);
    H2(title, T0(20) + 0.6, T0(21), 0.5, 0.13, 0.085);
    H2(sub, T0(20) + 1.1, T0(21), 0.5, 0.25, 0.05);
    // bubbles anchored in the world, kept above or below the caption band
    if (t >= T0(4) + 0.8 && t < tSink) { kit.popScale(sleepB, popK(t, T0(4) + 0.8)); sleepB.position.set(44.6, 9.4, -6.2); avoidBand(camera, sleepB); } else sleepB.visible = false;
    if (inS(t, 17) && t >= tImpact + 0.9) { kit.popScale(ankle, popK(t, tImpact + 0.9)); ankle.position.copy(gus.position).add(V3(0.8, 4.2, 0)); avoidBand(camera, ankle); } else ankle.visible = false;
    if (t >= T0(21) + 0.9) { kit.popScale(nextB, popK(t, T0(21) + 0.9)); nextB.position.copy(gus.position).add(V3(0.8, 4.4, 0)); avoidBand(camera, nextB); } else nextB.visible = false;
  });

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  const T1t = towers[1];
  dir.follow(0, (t, u) => path([[[-260, 3.2, RZ + 6], [-200, 3, RZ - 3]], [[-150, 5, RZ + 9], [-60, 4, 40]], [[-95, 22, RZ + 36], [-10, 2, 30]]], u))
    .add({ t0: T0(1), orbit: { center: [0, 0, 20], radius: 82, radius2: 58, height: 16, height2: 11, a0: 1.25, a1: 0.15, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [170, 70, 150], look: [10, 8, 0] }, to: { pos: [125, 40, 105], look: [0, 10, 0] } })
    .follow(T0(3), (t, u) => path([[[-100, 5.5, 4], [-30, 5, 0]], [[-48, 6, 4.5], [30, 7, -2]], [[8, 7, 4.5], [70, 8, -4]]], u))
    .add({ t0: T0(5), from: { pos: [30, 5, 79.5], look: [8, 6, 40] }, to: { pos: [66, 15, 104], look: [30, 6, 48] }, drift: 0.3 })
    .follow(T0(7), (t, u) => path([[[RX + 10, 9, 66], [SITE[2] - 8, 5, 30]], [[RX + 9, 8, 10], [SITE[2] - 10, 5, -30]], [[RX + 8, 10, -48], [SITE[2] - 14, 6, -80]]], u))
    .add({ t0: T0(8), from: { pos: [-175, 70, 135], look: [0, 8, 0] }, to: { pos: [-130, 48, 95], look: [10, 12, -10] } })
    .follow(T0(10), (t, u) => path([[[110, 45, 70], [0, 30, -50]], [[75, 60, 20], [0, 60, -55]], [[36, 112, -16], [T1t.x, 112, T1t.z]]], u))
    .add({ t0: T0(11), orbit: { center: [T1t.x, 0, T1t.z], radius: 42, radius2: 36, height: 102, height2: 80, a0: 0.9, a1: -0.1, lookY: 88 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 210, radius2: 175, height: 140, height2: 100, a0: -0.6, a1: 0.25, lookY: 10 }, push: 0 })
    .follow(T0(13), (t, u) => path([[[-25, 26, 0], [25, 12, 24]], [[-22, 9, 34], [25, 10, 24]], [[5, 7, 38], [30, 9, 20]]], u))
    .add({ t0: T0(15), from: { pos: [-28, 44, 62], look: [ax, -12, az] }, to: { pos: [-40, 32, 54], look: [ax, -14, az] }, drift: 0.25 })
    .add({ t0: T0(16), orbit: { center: [-68, -10, 24], radius: 46, radius2: 32, height: 44, height2: 30, a0: 1.65, a1: 0.45, lookY: -12 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [G.x + 14, G.y + 7, G.z + 20], look: [G.x - 2, G.y + 2, G.z] }, to: { pos: [G.x + 7, G.y + 3, G.z + 11], look: [G.x, G.y + 1.6, G.z] }, push: 0, drift: 0.25 })
    .add({ t0: T0(18), from: { pos: [YX - 1, 5, YZ + 15], look: [YX - 6, 4.5, YZ] }, to: { pos: [YX - 4, 4.5, YZ + 10], look: [YX - 6, 4.4, YZ] }, drift: 0.3 })
    .add({ t0: T0(19), from: { pos: [YX, 6, YZ + 26], look: [YX, 5, YZ] }, to: { pos: [YX, 5.2, YZ + 19], look: [YX, 4.8, YZ] }, drift: 0.2 })
    .follow(T0(20), (t, u) => path([[[-240, 95, 230], [0, 50, -10]], [[-110, 120, 110], [0, 90, -40]], [[-26, topY + 14, -20], [T1t.x, topY - 4, T1t.z]], [[-9, topY + 4, -46], [T1t.x, topY + 1.5, T1t.z]]], u));
  dir.punch([T0(3), T0(5), T0(9), T0(14), at(/^4/, 0), at(/^2/, 8), at(/^43|^forty/i, 10), at(/^13|^thirteen/i, 12), at(/^17|^seventeen/i, 16), tImpact, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^4/, 0, 3), T0(2) + 0.3, T0(4) + 0.8, at(/^2/, 8, T0(8) + 1), at(/^43|^forty/i, 10, T0(10) + 2), T0(11) + 1.2, at(/^13|^thirteen/i, 12, T0(12) + 1), T0(16) + 1, tImpact + 0.9, T0(19) + 0.8, T0(20) + 0.6, T0(21) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tDeck + 1.2, type: 'thud' }, { t: T0(13) + 1.8, type: 'ding' }, { t: tImpact, type: 'thud' }, { t: T0(15) + 2.2, type: 'thud' }, { t: T0(18) + 0.5, type: 'thud' }, { t: T0(19) + 3, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`barbican: ${NF} flats, ${terraces.length + 1} terraces, ${cols.length} columns`);
  return { director: dir, update, sfx };
}
