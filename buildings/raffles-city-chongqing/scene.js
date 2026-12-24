// Raffles City Chongqing: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { terrain, hillCity, sailTower, crystalSegment, crystalProfile, groundH } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- world: two rivers + hilly city ----------------
  kit.water(scene, [3000, 3000], [0, -0.8, 0]);
  terrain(scene, P);
  const city = hillCity(scene, { rng: rng(29), colors: P });

  // ---------------- podium (stepped up the hill) ----------------
  const podium = new THREE.Group(); scene.add(podium);
  const PODC = 0xe4ddd0;
  const p1 = kit.box(podium, [100, 14, 210], PODC, [-20, 0, 0]);        // x -70..30, top 14
  const p2 = kit.box(podium, [40, 9, 190], 0xdcd4c6, [50, 0, 0]);       // x 30..70, top 9
  // P3 (x 70..95): open-front metro hall with a bus deck on the roof
  const p3 = new THREE.Group(); podium.add(p3);
  kit.box(p3, [25, 0.4, 170], 0xbfb8ac, [82.5, 0, 0]);
  kit.box(p3, [25, 0.5, 170], 0xd6cfc2, [82.5, 4.0, 0]);
  kit.box(p3, [0.6, 4, 170], 0x9e978b, [70.3, 0, 0]);
  for (let z = -80; z <= 80; z += 12) kit.box(p3, [0.8, 4, 0.8], 0xcfc8bb, [94.4, 0, z]);
  kit.box(p3, [4, 0.6, 150], 0xa9a297, [89, 0.4, 0]);                   // platform
  const railTrack = kit.box(p3, [3, 0.15, 170], 0x4a4d52, [81, 0.4, 0]);
  const platformPeople = []; for (let n = 0; n < 18; n++) platformPeople.push(kit.person(p3, [88 + (n % 3) * 0.9, 1.0, -60 + n * 7], 0.6));
  // train
  const train = new THREE.Group(); p3.add(train);
  for (let c = 0; c < 4; c++) {
    kit.box(train, [3.2, 2.6, 13], 0xf4f4f2, [0, 0.55, c * 13.6]);
    kit.box(train, [3.3, 0.9, 12], 0x2d3a46, [0, 1.8, c * 13.6]);
    kit.box(train, [3.3, 0.35, 13], 0xe8402f, [0, 1.0, c * 13.6]);
  }
  train.position.x = 81;
  // buses on the roof deck
  const buses = [];
  for (let n = 0; n < 6; n++) {
    const b = new THREE.Group(); p3.add(b);
    kit.box(b, [2.8, 3, 9], [0x4f8fd6, 0x6cc3a0, 0xf2c14e][n % 3], [0, 0.3, 0]);
    kit.box(b, [2.9, 1.0, 8], 0x2d3a46, [0, 1.9, 0]);
    buses.push({ b, x: n % 2 ? 78 : 87, z0: n * 31, v: n % 2 ? 9 : -9 });
  }
  // doors on every level (emissive)
  const doors = [];
  const doorAt = (x, y, z, w, h) => { const m = kit.box(podium, [0.3, h, w], 0xffc94a, [x, y, z], { unique: true, emissive: 0xffa400, emissiveIntensity: 0 }); doors.push(m); };
  for (let z = -75; z <= 75; z += 25) doorAt(70.2, 5.0, z, 6, 3.2);
  for (let z = -80; z <= 80; z += 20) if (Math.abs(z) > 25 || z === 0) doorAt(30.2, 9.4, z, 6, 3.6);
  for (let z = -90; z <= 90; z += 30) doorAt(-70.2, 14.6 + 0, z, 6, 3.4);
  // rooftop park on P1
  const rT = rng(8);
  for (let n = 0; n < 40; n++) { const x = -66 + rT() * 92, z = -100 + rT() * 200; if (Math.abs(x) < 14 && [-54, -18, 18, 54].some(zz => Math.abs(z - zz) < 12)) continue; if (Math.abs(x + 28) < 14 && Math.abs(Math.abs(z) - 88) < 12) continue; kit.tree(podium, [x, 14, z], 1.0 + rT() * 0.6); }
  const roofPeople = [];
  for (let n = 0; n < 50; n++) roofPeople.push(kit.person(podium, [-60 + rT() * 85, 14, -95 + rT() * 190], 0.6));
  podium.userData.parts = [p1, p2, p3];

  // ferry pier at the tip
  kit.box(scene, [6, 1.4, 30], 0xcfc8bb, [104, -0.8, -78]);
  const pierPeople = []; for (let n = 0; n < 10; n++) pierPeople.push(kit.person(scene, [103 + (n % 2) * 1.6, 0.6, -90 + n * 2.6], 0.6));

  // ---------------- towers ----------------
  const BZ = [-54, -18, 18, 54], CX = 10;
  const towers = [];
  // domino order: outer -> bridge -> tall
  const spec = [
    { x: -28, z: -88, H: 100, dx: 20, dz: 16, curve: 10 },
    ...BZ.map(z => ({ x: 0, z, H: 100, dx: 20, dz: 16, curve: 10, bridge: true })),
    { x: -28, z: 88, H: 100, dx: 20, dz: 16, curve: 10 },
    { x: 55, z: -42, H: 140, dx: 22, dz: 18, curve: 14, glass: 0x9cc2dc },
    { x: 55, z: 42, H: 140, dx: 22, dz: 18, curve: 14, glass: 0x9cc2dc },
  ];
  spec.forEach((sp, i) => { const T = sailTower(scene, kit, { ...sp, N: sp.H > 120 ? 26 : 20 }); T.bridge = !!sp.bridge; T.i = i; T.ph = [0, 1.9, 0.4, 2.6, 1.1, 2.2, 0.8, 3.0][i]; towers.push(T); });
  const bridgeT = towers.filter(T => T.bridge);
  const CB = 101.4;                                   // crystal floor level (roof 100 + cap + bearing)

  // ---------------- the Crystal ----------------
  const glassMat = kit.mat(0xa9d8ee, { unique: true, transparent: true, opacity: 0.5, roughness: 0.15, metalness: 0.3 });
  glassMat.side = THREE.DoubleSide; glassMat.depthWrite = false;
  const ribMat = kit.mat(0xdfe5ea, { unique: true, roughness: 0.5, metalness: 0.3, transparent: true, opacity: 1 });
  ribMat.side = THREE.DoubleSide;
  const segs = [];
  BZ.forEach((z, n) => segs.push({ z0: z - 8, z1: z + 8, top: true, tower: bridgeT[n] }));
  [[-46, -26], [-10, 10], [26, 46]].forEach(([z0, z1], n) => segs.push({ z0, z1, top: false, left: bridgeT[n], right: bridgeT[n + 1] }));
  const crystal = new THREE.Group(); scene.add(crystal);
  segs.forEach(s => {
    s.g = crystalSegment(crystal, kit, s.z1 - s.z0, { glassMat, ribMat });
    s.g.position.set(CX, CB, s.z0); s.g.visible = false;
  });
  const mids = segs.filter(s => !s.top), tops = segs.filter(s => s.top);
  // crack tint material for the rigid-bridge failure
  const redMat = kit.mat(0xff5a3c, { unique: true, transparent: true, opacity: 0.6, emissive: 0xff2a10, emissiveIntensity: 0.6 });
  redMat.side = THREE.DoubleSide; redMat.depthWrite = false;

  // pool, gardens and people inside
  const inside = new THREE.Group(); crystal.add(inside);
  kit.box(inside, [6, 0.55, 19], 0x3fa9d8, [CX - 1.5, CB + 0.25, 0], { roughness: 0.2 });
  kit.box(inside, [7, 0.4, 20], 0xf4f1ea, [CX - 1.5, CB + 0.2, 0]);
  const swimmers = [];
  for (let n = 0; n < 4; n++) { const p = kit.person(inside, [0, 0, 0], 0.5); p.rotation.x = Math.PI / 2; swimmers.push({ p, lane: -3.6 + n * 1.4, z0: n * 4.5, v: n % 2 ? 2.4 : -2.0 }); }
  const rI = rng(41);
  for (let n = 0; n < 22; n++) { const z = -60 + rI() * 120; if (Math.abs(z) < 11) continue; kit.tree(inside, [CX + (rI() < 0.5 ? -4 : 4), CB + 0.25, z], 0.45 + rI() * 0.25); }
  const walkers = [];
  for (let n = 0; n < 24; n++) walkers.push({ p: kit.person(inside, [0, 0, 0], 0.5), x: CX - 2.5 + (n % 4) * 1.6, z0: -60 + n * 5, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3) });
  inside.visible = false;

  // Exploration deck at the +Z end, glass floor over the void
  const deck = new THREE.Group(); scene.add(deck);
  const deckGlass = kit.box(deck, [10, 0.3, 12], 0, [CX, CB - 0.1, 68], { material: kit.mat(0xbfe7f7, { unique: true, transparent: true, opacity: 0.35, roughness: 0.1 }) });
  deckGlass.material.depthWrite = false; deckGlass.castShadow = false;
  kit.box(deck, [10.6, 0.5, 0.6], 0xdfe5ea, [CX, CB - 0.2, 74]);
  for (const sx of [-5.1, 5.1]) kit.box(deck, [0.6, 0.5, 12], 0xdfe5ea, [CX + sx, CB - 0.2, 68]);
  for (let z = 62.5; z <= 74; z += 1.5) for (const sx of [-5.1, 5.1]) kit.box(deck, [0.12, 1.2, 0.12], 0xdfe5ea, [CX + sx, CB, z]);
  for (let x = -5; x <= 5; x += 1.25) kit.box(deck, [0.12, 1.2, 0.12], 0xdfe5ea, [CX + x, CB, 74]);
  for (const sx of [-5.1, 5.1]) kit.box(deck, [0.15, 0.15, 12], 0xdfe5ea, [CX + sx, CB + 1.2, 68]);
  kit.box(deck, [10.3, 0.15, 0.15], 0xdfe5ea, [CX, CB + 1.2, 74]);
  const deckPeople = [kit.person(deck, [CX - 3.5, CB, 72.5], 0.5), kit.person(deck, [CX - 2.6, CB, 73], 0.5), kit.person(deck, [CX + 3.6, CB, 65], 0.5)];
  deck.visible = false;

  // strand jacks + cables (S9)
  const jacks = [], cables = [];
  const cableMat = kit.mat(0x30343a, { unique: true });
  mids.forEach(s => {
    for (const zEnd of [s.z0 - 1.2, s.z1 + 1.2]) for (const sx of [-4, 4]) {
      jacks.push(kit.box(scene, [1.6, 2.2, 1.6], P.crane, [CX + sx, CB + 10.6, zEnd]));
      const r = kit.rod(scene, [CX + sx, 0, zEnd + (zEnd < s.z0 ? 1.2 : -1.2)], [CX + sx, 1, zEnd + (zEnd < s.z0 ? 1.2 : -1.2)], 0.18, 0, { material: cableMat });
      r.userData.seg = s; cables.push(r);
    }
  });
  jacks.forEach(j => (j.visible = false));

  // bearings: under each top segment (lower plate moves with tower, upper stays with bridge)
  const bearings = [];
  bridgeT.forEach(T => {
    for (const sx of [-3.5, 3.5]) for (const sz of [-4.5, 4.5]) {
      const lo = kit.box(scene, [3.2, 0.35, 3.2], 0x5b6168, [0, 0, 0], { center: true });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.35, 16), kit.mat(0xff6b3d, { unique: false, emissive: 0xff6b3d, emissiveIntensity: 0.25 }));
      scene.add(disc);
      const hi = kit.box(scene, [3.2, 0.3, 3.2], 0x8e959c, [0, 0, 0], { center: true });
      bearings.push({ T, sx, sz, lo, disc, hi });
    }
  });

  // ghost outline for the "lay a glass tube" beat
  const ghostMat = kit.mat(0xbfefff, { unique: true, transparent: true, opacity: 0.35, emissive: 0x7fd8ff, emissiveIntensity: 0.6 });
  ghostMat.depthWrite = false; ghostMat.side = THREE.DoubleSide;
  const ghost = new THREE.Mesh(new THREE.ExtrudeGeometry(crystalProfile(1).sh, { depth: 124, bevelEnabled: false }), ghostMat);
  ghost.position.set(CX, CB, -62); ghost.renderOrder = 3; scene.add(ghost); ghost.visible = false;
  const dimRod = kit.rod(scene, [CX - 6, 14, -36], [CX - 6, CB, -36], 0.35, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const lbl300 = kit.label(scene, '300 m', [CX, CB + 22, 0], 10);
  const lbl250 = kit.label(scene, '250 m', [CX - 8, 60, -36], 10);
  [dimRod, lbl300, lbl250].forEach(o => (o.visible = false));

  // stranded rooftop people + gap markers (S5)
  const stranded = [], strandBub = [];
  bridgeT.forEach((T, n) => { for (let q = 0; q < 3; q++) stranded.push({ p: kit.person(scene, [0, 0, 0], 0.6), T, ox: -3 + q * 2.6, oz: (q - 1) * 2 }); });
  strandBub.push(kit.bubble(scene, 'Hello?', [0, 0, 0], 3.4), kit.bubble(scene, 'Over here!', [0, 0, 0], 3.4));
  const gapMat = kit.mat(0xff5a3c, { unique: true, transparent: true, opacity: 0.45, emissive: 0xff3a1c, emissiveIntensity: 0.5 });
  gapMat.depthWrite = false;
  const gaps = mids.map(s => kit.box(scene, [12, 0.6, s.z1 - s.z0 - 1], 0, [CX, CB - 0.8, (s.z0 + s.z1) / 2], { material: gapMat }));
  stranded.forEach(s => (s.p.visible = false)); strandBub.forEach(b => (b.visible = false)); gaps.forEach(g => (g.visible = false));

  // lone welder on a wobbly beam (S8)
  const beamPiv = new THREE.Group(); beamPiv.position.set(CX, 100.8, 10); scene.add(beamPiv);
  kit.box(beamPiv, [1.4, 0.9, 13], P.steel, [0, 0, -6.5]);
  const welder = kit.person(beamPiv, [0, 0.9, -11.5], 0.75);
  kit.box(welder, [0.6, 0.35, 0.6], P.crane, [0, 1.75, 0]);                // hard hat
  const spark = kit.box(beamPiv, [0.5, 0.5, 0.5], 0xffd36a, [0.6, 1.4, -12.2], { emissive: 0xffb020, emissiveIntensity: 1.5 });
  const whoa = kit.bubble(scene, 'Whoa!', [CX - 1, 105, -1], 2.6);
  beamPiv.visible = false; whoa.visible = false;

  // wind streaks (S4, S8)
  const streaks = [];
  const streakMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.4 });
  const rS = rng(77);
  for (let n = 0; n < 40; n++) { const m = kit.box(scene, [9 + rS() * 8, 0.25, 0.25], 0, [0, 0, 0], { material: streakMat, center: true }); m.castShadow = false; streaks.push({ m, y: 20 + rS() * 110, z: -90 + rS() * 180, ph: rS() }); }
  const nearStreaks = [];
  for (let n = 0; n < 14; n++) { const m = kit.box(scene, [3 + rS() * 3, 0.08, 0.08], 0, [0, 0, 0], { material: streakMat, center: true }); m.castShadow = false; nearStreaks.push({ m, y: 99 + rS() * 9, z: -6 + rS() * 16, ph: rS() }); }

  // labels
  const lblJia = kit.label(scene, 'JIALING', [10, 14, -200], 16);
  const lblYan = kit.label(scene, 'YANGTZE', [190, 10, 225], 16);
  const lblSite = kit.label(scene, 'YOUR SITE', [0, 30, -20], 14, { color: '#ffd36a' });
  const siteRing = kit.box(scene, [170, 0.4, 230], 0, [12, 0.7, 0], { material: kit.mat(0xffb020, { unique: true, transparent: true, opacity: 0.35, emissive: 0xffa000, emissiveIntensity: 0.6 }) });
  const lbl1100 = kit.label(scene, '1,100 t', [CX, 0, 0], 4.5);
  const lbl3m = kit.label(scene, '↔ 3 m', [CX - 8, CB + 16, 0], 16, { color: '#ffd36a' });
  const lblBear = kit.label(scene, 'SLIDING BEARINGS', [CX - 2, CB + 4.5, 18], 2.6);
  const lbl30 = kit.label(scene, 'BASE FORCE −30%', [-5, 34, 0], 9, { color: '#9cff8a' });
  const lblPool = kit.label(scene, '50 m POOL', [CX - 1.5, CB + 5, 0], 2.4);
  const lblMetro = kit.label(scene, 'METRO', [97, 2.6, 8], 5);
  const lblBus = kit.label(scene, 'BUSES', [92, 10.5, -14], 5);
  const lblFerry = kit.label(scene, 'FERRY', [114, 10, -74], 6);
  const title = kit.label(scene, 'RAFFLES CITY', [CX + 30, 158, 0], 24, { depthTest: false });
  const sub = kit.label(scene, 'Chongqing · Safdie Architects', [CX + 30, 143, 0], 9, { depthTest: false });
  const boatBub = kit.bubble(scene, 'Filing cabinet?', [0, 0, 0], 3.2);
  const nope = kit.bubble(scene, '…nope.', [0, 0, 0], 1.6);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);
  const bridgeLabels = [lblJia, lblYan, lblSite, lbl1100, lbl3m, lblBear, lbl30, lblPool, lblMetro, lblBus, lblFerry, title, sub, boatBub, nope, next];
  bridgeLabels.forEach(o => (o.visible = false)); siteRing.visible = false;

  // ---------------- boats ----------------
  const mkBoat = (color, len = 14, ferry = false) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [len, 1.8, 4.2], color, [0, -0.7, 0]);
    kit.box(g, [len * 0.45, 2.0, 3.4], 0xf4f1ea, [-len * 0.1, 1.1, 0]);
    if (ferry) kit.box(g, [len * 0.4, 0.4, 3.6], 0x2d3a46, [-len * 0.1, 2.3, 0]);
    const wake = kit.box(g, [len * 1.4, 0.05, 3], 0xe8f4fa, [-len * 1.1, -0.72, 0]); wake.castShadow = false;
    return g;
  };
  const boats = [];
  const lanes = [[-195, 26], [-180, -20], [-205, 18], [205, 22], [225, -26], [195, -18], [240, 30], [40, 24], [90, -22], [-60, 20], [-120, -28], [150, 16]];
  lanes.forEach(([z, v], n) => boats.push({ g: mkBoat([0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 4], 12 + (n % 3) * 4, n % 2 === 0), z, v, x0: n * 97 }));
  on(t => boats.forEach(b => {
    const isMerged = Math.abs(b.z) < 150, lo = isMerged ? 175 : -700, span = isMerged ? 520 : 1300;
    const x = lo + (((b.x0 + b.v * t) % span) + span) % span; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI;
  }));
  // hero ferry for the boat-level shot
  const hero = mkBoat(0xffffff, 22, true); hero.rotation.y = -Math.PI / 2;
  const heroPax = []; for (let n = 0; n < 8; n++) heroPax.push(kit.person(hero, [-1.3 + (n % 2) * 2.6, 2.5, -6 + n * 1.6], 0.7));
  const docked = mkBoat(0xe86a5c, 20, true); docked.position.set(112, 0, -80); docked.rotation.y = Math.PI / 2;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  // choose a Gus close-up camera on the deck that nothing blocks
  const gusSpot = new THREE.Vector3(CX + 1, CB + 0.2, 70);
  towers.forEach(T => T.pose(1, 1, 0, 1)); segs.forEach(s => (s.g.visible = true)); deck.visible = true;
  scene.updateMatrixWorld(true);
  const occ = []; [...towers.map(T => T.g), crystal].forEach(o => o.traverse(x => x.isMesh && x.material !== glassMat && occ.push(x)));
  const gusCams = [[CX + 16, CB + 9, 90], [CX + 12, CB + 6, 84], [CX - 14, CB + 8, 88], [CX + 20, CB + 12, 80], [CX + 4, CB + 7, 92]];
  const okCams = gusCams.filter(c => kit.isClear(occ, c, [gusSpot.x, gusSpot.y + 0.6, gusSpot.z], 0.5));
  if (okCams.length < 2) throw new Error('no clear camera for Gus deck shot');
  const [gc0, gc1] = okCams;
  // bearing close-up camera (inland side), checked against the towers
  const bT = bridgeT[2];
  const bCams = [[-22, CB + 2.5, 30], [-26, CB + 4, 34], [-18, CB + 3, 6], [-30, CB + 6, 40]];
  const bOk = bCams.filter(c => kit.isClear(occ.filter(m => !crystal.getObjectById(m.id)), c, [CX - 3.5, CB - 0.6, bT.z + 4.5], 0.5));
  if (!bOk.length) throw new Error('no clear bearing camera');
  const bc = bOk[0];
  segs.forEach(s => (s.g.visible = false)); deck.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // tower sway (along Z, out of phase): rigid quake in S10-S11, bearing demo in S13
  const quakeA = t => (t >= T0(10) && t < T0(12) ? 4.5 * prog(t, T0(10), 0.6) * (1 - prog(t, T1(11) - 0.3, 0.4)) : 0);
  const calmA = t => (t >= T0(13) && t < T0(14) ? 3.0 * prog(t, T0(13) + 0.3, 0.6) * (1 - prog(t, T1(13) - 0.5, 0.45)) : 0);
  const swayOf = (T, t) => (quakeA(t) + calmA(t)) * Math.sin(t * 6.5 + T.ph);
  const rigid = t => t < T0(12);

  // ---------------- timeline ----------------
  on(t => {
    focusSun(t < T0(1) ? lerp(-260, -20, prog(t, 0, T0(1), ease.linear)) : t >= T0(17) && t < T0(18) ? 70 : 0, 0);
    setGolden(prog(t, T0(18) - 0.3, 1.6));

    // S0 hook labels + site
    show(lblJia, t, 0.9, T0(1)); show(lblYan, t, 1.9, T0(1)); show(lblSite, t, 2.7, T0(1) + 0.5);
    siteRing.visible = t >= 2.5 && t < T0(1) + 0.6; siteRing.material.opacity = 0.25 + 0.2 * Math.sin(t * 9);

    // podium + towers rise (S1), lean into sails (S4)
    const podK = t < T0(1) ? 0.04 : prog(t, T0(1), 0.6, ease.out);
    [p1, p2].forEach(m => (m.scale.y = Math.max(0.04, podK))); p3.scale.y = Math.max(0.1, podK);
    podium.children.forEach(o => { if (o !== p1 && o !== p2 && o !== p3) o.visible = podK > 0.95; });
    towers.forEach((T, i) => {
      const grow = prog(t, T0(1) + 0.45 + i * 0.32, 0.9, ease.out);
      const k = prog(t, T0(4) + 0.3 + i * 0.12, 2.4, ease.inOut);
      const sail = prog(t, T0(4) + 1.2 + i * 0.12, 2.0, ease.out);
      T.pose(grow, k, T.bridge ? swayOf(T, t) : 0.4 * swayOf(T, t), sail);
    });

    // S2-S3 hero ferry passes the camera
    const hk = clamp((t - T0(2) + 0.3) / (T1(3) - T0(2) + 0.5));
    hero.visible = t >= T0(2) - 0.2 && t < T0(4);
    hero.position.set(190, 0, lerp(-17, 11, hk));
    heroPax.forEach((p, n) => (p.position.y = 2.5 + Math.abs(Math.sin(t * 7 + n)) * 0.12));
    boatBub.position.set(189, 6.5, hero.position.z + 5); show(boatBub, t, T0(3) + 0.7, T0(4));

    // S4 / S8 wind
    const windOn = t >= T0(4) && t < T0(5);
    streaks.forEach(s => { s.m.visible = windOn; if (windOn) s.m.position.set(-120 + (((s.ph * 300 + t * 140) % 300)), s.y, s.z); });
    const nWind = t >= T0(8) && t < T0(9);
    nearStreaks.forEach(s => { s.m.visible = nWind; if (nWind) s.m.position.set(CX - 30 + ((s.ph * 60 + t * 45) % 60), s.y, s.z); });

    // S5 stranded rooftop people + gaps
    const sOn = t >= T0(5) && t < T0(6);
    stranded.forEach((s, n) => { s.p.visible = sOn; if (sOn) { s.p.position.set(s.T.top.x + s.ox, 100.8 + Math.abs(Math.sin(t * 8 + n)) * 0.35, s.T.top.z + s.oz); } });
    strandBub[0].position.set(bridgeT[1].top.x - 2, 104.5, bridgeT[1].top.z); show(strandBub[0], t, T0(5) + 0.4, T0(6));
    strandBub[1].position.set(bridgeT[2].top.x - 2, 104.5, bridgeT[2].top.z); show(strandBub[1], t, T0(5) + 1.3, T0(6));
    gaps.forEach((g, n) => { g.visible = sOn && t > T0(5) + 0.8 + n * 0.25; gapMat.opacity = 0.3 + 0.25 * Math.sin(t * 10); });

    // S7 ghost tube draws across + dimensions
    const gk = prog(t, T0(7) + 0.2, 2.2, ease.inOut);
    ghost.visible = t >= T0(7) && t < T0(8); ghost.scale.z = Math.max(0.001, gk);
    const w300 = at(/^300/, T0(7)) ?? T0(7) + 3, w250 = at(/^250/, T0(7)) ?? T0(7) + 4.5;
    show(lbl300, t, w300, T0(8));
    dimRod.visible = t >= w250 - 0.3 && t < T0(8); if (dimRod.visible) kit.growRod(dimRod, prog(t, w250 - 0.3, 0.6, ease.out));
    show(lbl250, t, w250, T0(8));

    // S8 welder on the wobbly beam
    beamPiv.visible = t >= T0(8) && t < T0(9);
    beamPiv.rotation.x = Math.sin(t * 5.3) * 0.06; beamPiv.rotation.z = Math.sin(t * 3.7) * 0.05;
    welder.rotation.z = Math.sin(t * 9) * 0.25; spark.visible = Math.sin(t * 40) > 0; spark.scale.setScalar(0.6 + Math.abs(Math.sin(t * 33)));
    show(whoa, t, T0(8) + 1.4, T0(9));

    // S9 the Crystal is built: top segments in place, mids jacked up from the podium
    const topOn = t >= T0(9);
    const midK = (n) => prog(t, T0(9) + 0.7 + [0.25, 0, 0.5][n] , D(9) - 1.6, ease.inOut);
    // crystal sway behaviour: rigid in the quake (segments follow tower tops), floating once bearings are in
    const qa = quakeA(t);
    segs.forEach(s => {
      s.g.visible = topOn;
      s.g.rotation.set(0, 0, 0);
      s.g.children[0].material = glassMat;
      if (!topOn) return;
      if (s.top) {
        const k = prog(t, T0(9), 0.5, ease.back);
        s.g.scale.set(1, Math.max(0.01, k), 1);
        s.g.position.set(CX, CB, s.z0 + (rigid(t) ? swayOf(s.tower, t) : 0));
      } else {
        const n = mids.indexOf(s), k = midK(n);
        s.g.scale.set(1, 1, 1);
        let y = lerp(14.5, CB, k), z0 = s.z0, sc = 1;
        if (rigid(t) && qa > 0) {
          const a = s.z0 + swayOf(s.left, t), b = s.z1 + swayOf(s.right, t);
          z0 = a; sc = (b - a) / (s.z1 - s.z0);
          if (Math.abs(sc - 1) > 0.08) s.g.children[0].material = redMat;
        }
        // the snap at the end of S11
        if (s === mids[1] && t >= T1(11) - 1.1 && t < T0(12)) { const c = prog(t, T1(11) - 1.1, 0.5, ease.out); s.g.rotation.x = 0.12 * c; y -= 2.5 * c; s.g.children[0].material = redMat; }
        s.g.position.set(CX, y, z0); s.g.scale.z = sc;
      }
    });
    jacks.forEach(j => (j.visible = t >= T0(9) + 0.4 && t < T0(10)));
    cables.forEach(c => {
      const s = c.userData.seg, k = midK(mids.indexOf(s)), y = lerp(14.5, CB, k) + 10.6;
      c.visible = t >= T0(9) + 0.5 && t < T0(10) && CB + 10.6 - y > 0.2;
      c.position.y = y; c.scale.y = Math.max(0.01, CB + 10.6 - y);
    });
    const w1100 = at(/^1/, T0(9) + 2) ?? T0(9) + 4.2;
    lbl1100.position.set(CX + 8, lerp(14.5, CB, midK(0)) + 14, -10); show(lbl1100, t, w1100, T0(10));

    // inside life, deck
    inside.visible = topOn && t >= T0(13);
    deck.visible = t >= T0(14);
    swimmers.forEach(s => { s.p.position.set(CX - 1.5 + s.lane * 0.7, CB + 0.6, -8 + (((s.z0 + s.v * t) % 16) + 16) % 16); });
    walkers.forEach(w => { const z = -60 + (((w.z0 + 60 + w.v * t) % 120) + 120) % 120; w.p.position.set(w.x, CB + 0.25, z); w.p.visible = Math.abs(z) > 11 && Math.abs(w.x - CX) < 5; });
    deckPeople.forEach((p, n) => (p.position.y = CB + Math.abs(Math.sin(t * 3 + n)) * 0.1));

    // S10-S11 quake labels
    const w3 = at(/three/i, T0(11)) ?? at(/^3/, T0(11)) ?? T0(11) + 2.5;
    lbl3m.position.set(CX - 6, CB + 12, bridgeT[1].top.z * 0.5 + bridgeT[2].top.z * 0.5); show(lbl3m, t, w3, T0(12));

    // S12-S13 bearings + x-ray of the crystal
    const xr = t >= T0(12) && t < T0(14) ? 1 : 0;
    ribMat.opacity = xr ? 0.35 : 1; ribMat.depthWrite = !xr; glassMat.opacity = xr ? 0.22 : t >= T0(14) && t < T0(16) ? 0.1 : 0.5;
    bearings.forEach(b => {
      const T = b.T, on = topOn && t >= T0(9) + 0.3; [b.lo, b.disc, b.hi].forEach(m => (m.visible = on)); if (!on) return;
      const bx = CX + b.sx, bz = T.z + b.sz;
      const slide = rigid(t) ? swayOf(T, t) : swayOf(T, t);           // the tower's roof moves either way
      b.lo.position.set(bx, 100.95, bz + slide);
      b.disc.position.set(bx, 101.15, bz + (rigid(t) ? slide : slide * 0.5));
      b.hi.position.set(bx, 101.3, bz + (rigid(t) ? slide : 0));
      b.disc.material.emissiveIntensity = xr ? 0.6 + 0.5 * Math.sin(t * 8) : 0.2;
    });
    show(lblBear, t, T0(12) + 0.15, T0(13) + 1.5);
    const w30 = at(/^30/, T0(13)) ?? T0(13) + 5.5;
    show(lbl30, t, w30, T0(14));

    // S15 pool label
    const w50 = at(/^50/, T0(15)) ?? T0(15) + 1.4;
    show(lblPool, t, w50, T0(15) + 3.2);

    // S16 Gus on the glass floor
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true;
      const land = prog(t, T0(16), 1.2, ease.out), back = prog(t, T0(16) + 3.1, D(16) - 3.0, ease.linear);
      gus.position.set(gusSpot.x + lerp(-14, 0, land), gusSpot.y + lerp(10, 0, land), gusSpot.z + lerp(10, 0, land) - back * 7);
      gus.position.y += back > 0 ? Math.abs(Math.sin(t * 12)) * 0.18 : 0;
      const peer = t > T0(16) + 1.3 && t < T0(16) + 3.1;
      gus.rotation.set(0, back > 0 ? Math.PI / 2 : -Math.PI / 2 + 0.3, peer ? -0.55 + Math.sin(t * 10) * 0.06 : 0);
      gus.userData.flap(t, land < 0.98);
    } else if (t >= T0(18) + 0.6) {
      gusOn = true; const k = prog(t, T0(18) + 0.6, 1.6, ease.out);
      gus.position.set(CX + lerp(-30, 0, k), CB + 10.8 + lerp(22, 0, k), 1 + lerp(26, 0, k));
      gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    nope.position.set(gusSpot.x - 0.5, gusSpot.y + 1.9, gusSpot.z); show(nope, t, T0(16) + 2.0, T0(16) + 3.6);

    // S17 podium: train, buses, doors
    train.position.z = -95 + (((t - T0(17)) * 22) % 190 + 190) % 190 - 20;
    buses.forEach(b => { const z = -80 + (((b.z0 + b.v * t) % 160) + 160) % 160; b.b.position.set(b.x, 4.25, z); b.b.rotation.y = b.v > 0 ? 0 : Math.PI; });
    doors.forEach((d, n) => { d.material.emissiveIntensity = t >= T0(17) + 1.2 + n * 0.12 ? 0.6 + 0.6 * Math.max(0, Math.sin((t - T0(17)) * 4 - n * 0.4)) : 0; });
    platformPeople.forEach((p, n) => (p.position.y = 1.0 + Math.abs(Math.sin(t * 6 + n)) * 0.1));
    pierPeople.forEach((p, n) => (p.position.z = -92 + ((n * 2.6 + t * 1.5) % 26)));
    roofPeople.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -62 + (((x0 + 62) + t * (1 + (n % 4) * 0.3)) % 88); });
    const wm = at(/metro/i, T0(17)) ?? T0(17) + 1.5, wb = at(/^bus/i, T0(17)) ?? T0(17) + 2.5, wf = at(/ferry/i, T0(17)) ?? T0(17) + 3.5;
    show(lblMetro, t, wm, T0(18)); show(lblBus, t, wb, T0(18)); show(lblFerry, t, wf, T0(18));

    // S18-S19 titles
    show(title, t, T0(18) + 0.6, T0(19)); show(sub, t, T0(18) + 1.1, T0(19));
    next.position.set(CX + 1, CB + 13.2, 1.5); show(next, t, T0(19) + 0.8, 1e9);
  });

  // ---------------- camera ----------------
  class QuakeDirector extends Director {
    apply(t) {
      const i = super.apply(t);
      const a = (quakeA(t) / 4.5) * 0.9;
      if (a > 0) { camera.position.x += Math.sin(t * 51) * a; camera.position.y += Math.sin(t * 37 + 1) * a * 0.7; camera.position.z += Math.cos(t * 43) * a; }
      camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      overlays.forEach(keepInFrame);
      return i;
    }
  }
  // keep labels/bubbles fully inside the frame: shrink if too big, slide inward if over an edge
  const overlays = [...bridgeLabels, ...strandBub, whoa, lbl300, lbl250].filter(o => o !== title && o !== sub);
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _c = new THREE.Vector3(), _v = new THREE.Vector3();
  function keepInFrame(o) {
    const U = o.userData;
    if (U.kfPos && o.position.equals(U.kfPos)) o.position.copy(U.kfBase); else U.kfBase = o.position.clone();
    if (U.kfScl && o.scale.equals(U.kfScl)) o.scale.copy(U.kfSBase); else U.kfSBase = o.scale.clone();
    U.kfPos = null; U.kfScl = null;
    if (!o.visible) return;
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(_f);
    const d = _c.copy(o.position).sub(camera.position).dot(_f);
    if (d <= camera.near) return;
    const half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); // world half-extent of frame at depth d
    const M = 0.93;
    const cx = o.center.x, cy = o.center.y;
    let w = o.scale.x, h = o.scale.y;
    const cap = o === title || o === sub ? M : 0.42; // overlays never wider than ~42% of frame
    const k = Math.min(1, (2 * cap * half) / w, (2 * M * half) / h);
    if (k < 1) { o.scale.multiplyScalar(k); w *= k; h *= k; }
    _v.copy(o.position).sub(camera.position);
    const x = _v.dot(_r), y = _v.dot(_u);
    const L = x - cx * w, R = x + (1 - cx) * w, B = y - cy * h, T = y + (1 - cy) * h, lim = M * half;
    let dx = 0, dy = 0;
    if (L < -lim) dx = -lim - L; else if (R > lim) dx = lim - R;
    if (B < -lim) dy = -lim - B; else if (T > lim) dy = lim - T;
    if (dx || dy) o.position.addScaledVector(_r, dx).addScaledVector(_u, dy);
    U.kfPos = o.position.clone(); U.kfScl = o.scale.clone();
  }
  const dir = new QuakeDirector(camera);
  const bz = bT.z;
  dir
    // S0 hook: canyon run down the Jialing between two cities, toward the confluence
    .add({ t0: 0, from: { pos: [-440, 13, -166], look: [-320, 18, -146] }, to: { pos: [-80, 40, -190], look: [40, 8, -25] }, ease: ease.linear, push: 0, drift: 0.05 })
    // S1 towers rise like dominoes
    .add({ t0: T0(1), orbit: { center: [10, 0, 0], radius: 125, radius2: 175, height: 25, height2: 70, a0: 0.6, a1: 1.6, lookY: 45 }, push: 0 })
    // S2-S3 boat level, ferry passes, looking up at the filing cabinet
    .add({ t0: T0(2), from: { pos: [226, 11, 4], look: [40, 12, 0] }, to: { pos: [218, 12, -4], look: [30, 22, 0] }, push: 0.08, drift: 0 })
    // S4 towers bend into sails (side-ish view so the curve reads)
    .add({ t0: T0(4), orbit: { center: [20, 0, 0], radius: 150, radius2: 125, height: 40, height2: 90, a0: 0.0, a1: 0.95, lookY: 62 }, push: 0 })
    // S5 between the rooftops, stranded people
    .add({ t0: T0(5), from: { pos: [42, 116, -44], look: [12, 101, -12] }, to: { pos: [40, 110, 26], look: [12, 101, 14] }, drift: 0.2 })
    // S6-S7 rise past the tops, the tube draws across
    .add({ t0: T0(6), from: { pos: [-75, 78, -85], look: [10, 98, -10] }, to: { pos: [-110, 126, -45], look: [10, 94, 10] }, drift: 0.45 })
    // S8 the welder on the beam
    .add({ t0: T0(8), from: { pos: [CX + 18, 107, -10], look: [CX, 101.5, -1] }, to: { pos: [CX + 9, 103, 5], look: [CX, 101.5, -1] }, push: 0.05, drift: 0.3 })
    // S9 ride up with the middle segment
    .add({ t0: T0(9), from: { pos: [CX + 42, 20, -14], look: [CX, 24, 0] }, to: { pos: [CX + 38, CB + 14, -10], look: [CX, CB + 3, 0] }, ease: ease.inOut, push: 0.05, drift: 0.2 })
    // S10-S11 quake from the inland side
    .add({ t0: T0(10), from: { pos: [-125, 72, 75], look: [5, 72, 0] }, to: { pos: [-110, 92, -25], look: [5, 82, 0] }, drift: 0.15 })
    // S12 close on the bearing
    .add({ t0: T0(12), from: { pos: bc, look: [CX - 3.5, CB - 0.6, bz + 4.5] }, to: { pos: [bc[0] + 4, bc[1] - 1, bc[2] - 4], look: [CX - 3.5, CB - 0.6, bz + 4.5] }, push: 0.05, drift: 0.2 })
    // S13 pull out: towers dance, the bridge floats
    .add({ t0: T0(13), from: { pos: [bc[0] - 6, bc[1] + 2, bc[2] + 6], look: [CX - 3.5, CB - 1, bz + 2] }, to: { pos: [-120, 85, 70], look: [5, 70, 0] }, ease: ease.inOut, push: 0, drift: 0.15 })
    // S14-S15 fly inside the tube to the deck
    .add({ t0: T0(14), from: { pos: [CX + 1.5, CB + 4.8, -62], look: [CX - 0.5, CB + 1.2, -42] }, to: { pos: [CX + 1, CB + 4.2, 50], look: [CX, CB + 1.0, 70] }, ease: ease.linear, push: 0, drift: 0 })
    // S16 Gus on the glass floor
    .add({ t0: T0(16), from: { pos: gc0, look: [gusSpot.x, gusSpot.y + 0.6, gusSpot.z] }, to: { pos: [lerp(gc0[0], gusSpot.x, 0.72), lerp(gc0[1], gusSpot.y, 0.72) + 0.8, lerp(gc0[2], gusSpot.z, 0.72)], look: [gusSpot.x, gusSpot.y + 0.4, gusSpot.z - 2] }, push: 0, drift: 0.55 })
    // S17 podium cut-away from the tip
    .add({ t0: T0(17), from: { pos: [112, 6, 32], look: [74, 12, 4] }, to: { pos: [128, 9, -26], look: [100, 5, -62] }, drift: 0.3 })
    // S18-S19 golden-hour hero, ending on Gus atop the Crystal
    .add({ t0: T0(18), from: { pos: [250, 70, 150], look: [CX + 20, 110, 0] }, to: { pos: [175, 95, 105], look: [CX + 10, 108, 0] }, ease: ease.inOut, push: 0.1, drift: 0.25 })
    // S19 cut to Gus atop the Crystal
    .add({ t0: T0(19), from: { pos: [CX + 16, CB + 17, 18], look: [CX, CB + 11.5, 1] }, to: { pos: [CX + 7, CB + 15, 9], look: [CX, CB + 11.5, 1] }, push: 0, drift: 0.3 });

  dir.punch([T0(2), T0(6), at(/^300/, T0(7)), at(/^250/, T0(7)), at(/^1/, T0(9) + 2), T0(10), at(/three/i, T0(11)), T0(12), at(/^30/, T0(13)), at(/^50/, T0(15)), T0(16) + 2.0, T0(18) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.9, 1.9, 2.7, T0(3) + 0.7, T0(5) + 0.4, T0(5) + 1.3, at(/^300/, T0(7)), at(/^250/, T0(7)), at(/^1/, T0(9) + 2), T0(12) + 0.15, at(/^30/, T0(13)), at(/^50/, T0(15)), T0(16) + 2.0, T0(18) + 0.6]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T1(9) - 0.4, type: 'thud' }, { t: T1(11) - 1.1, type: 'thud' }, { t: T0(13), type: 'ding' }, { t: T0(17) + 1.2, type: 'ding' });

  console.error(`raffles: ${city.count} city blocks, ${towers.length} towers, ${segs.length} crystal segments, gus cams ${okCams.length}, bearing cam ${bc}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
