// MahaNakhon (Bangkok) — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { dynBoxes, train, tuktuk, mixer, palm, bandCity } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const hide = (...os) => os.forEach(o => (o.visible = false));

  // ---------------- world: Silom / Sathorn, beside Chong Nonsi station ----------------
  kit.water(scene, [4000, 4000], [0, -0.8, 0]);
  kit.plane(scene, [1800, 1320], P.ground, [0, 0, 100]);                 // city ground (z -560..760)
  kit.plane(scene, [1800, 900], P.grass, [0, 0, -1220]);                 // far bank of the Chao Phraya
  const ROADZ0 = 48, ROADZ1 = 78, VZ = 63;
  kit.box(scene, [1800, 0.1, ROADZ1 - ROADZ0], 0x5b6068, [0, 0, (ROADZ0 + ROADZ1) / 2]);   // Narathiwat road
  for (let x = -880; x < 880; x += 12) kit.box(scene, [5, 0.12, 0.35], 0xf2f0ea, [x, 0, 56]), kit.box(scene, [5, 0.12, 0.35], 0xf2f0ea, [x, 0, 70]);
  kit.box(scene, [180, 0.25, 27], 0xd8d0c2, [-35, 0, 34.5]);              // plaza paving (MahaNakhon Square)
  for (let x = -120; x <= 50; x += 6) kit.box(scene, [3, 0.27, 27], 0xcfc6b6, [x, 0, 34.5]);
  // filler city (keeps the site, plaza and road clear)
  bandCity(kit, scene, [[-560, -540, 560, -80, 150], [-560, 92, -170, 560, 120], [260, 92, 560, 560, 120], [-170, 440, 260, 560, 90], [-560, -80, -150, 40, 80], [70, -80, 560, 40, 130]], rng(21));
  // park in front (keeps the long camera angles clear)
  kit.box(scene, [430, 0.2, 345], P.grass, [45, 0, 266]);
  const rP = rng(44);
  for (let n = 0; n < 70; n++) kit.tree(scene, [-160 + rP() * 410, 0.2, 100 + rP() * 330], 1.4 + rP() * 1.2);
  // a few tall neighbours with window bands
  const rN = rng(9);
  for (const [x, z, h] of [[-210, -170, 200], [160, -220, 240], [300, 140, 180], [-280, 180, 160], [330, 260, 150], [-140, -320, 190]]) {
    const w = 24 + rN() * 14; kit.box(scene, [w, h, w], P.buildingAlt, [x, 0, z]);
    for (let y = 4; y < h - 2; y += 8) kit.box(scene, [w + 0.3, 2.4, w + 0.3], 0x7f9cb4, [x, y, z], { roughness: 0.35 });
  }
  // river boats (Chao Phraya, z -560..-760)
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [14, 1.6, 3.6], [0xe86a5c, 0xffffff, 0xf2b632, 0x4f8fd6][n % 4], [0, -0.6, 0]);
    kit.box(g, [6, 2.2, 3], 0xf4f1ea, [-1, 1, 0]);
    boats.push({ g, z: -600 - (n % 4) * 40, v: (n % 2 ? -1 : 1) * (8 + n), x0: n * 220 });
  }
  on(t => boats.forEach(b => { const x = -800 + (((b.x0 + b.v * t) % 1600) + 1600) % 1600; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // street palms along the plaza edge
  for (let x = -125; x <= 55; x += 15) palm(kit, scene, [x, 0, 46], 1.1);

  // ---------------- BTS Skytrain viaduct + Chong Nonsi station ----------------
  kit.box(scene, [1800, 1.4, 11], 0xd9d4cb, [0, 10, VZ]);
  kit.box(scene, [1800, 0.6, 0.4], 0xbfb8ac, [0, 11.4, VZ - 5.3]); kit.box(scene, [1800, 0.6, 0.4], 0xbfb8ac, [0, 11.4, VZ + 5.3]);
  for (let x = -880; x < 880; x += 28) kit.box(scene, [2.4, 10, 2.4], 0xc9c3b8, [x, 0, VZ]);
  const STX = -40;
  kit.box(scene, [90, 1.2, 24], 0xd2ccc1, [STX, 9.4, VZ]);                // station platform level
  kit.box(scene, [94, 0.8, 26], 0x7d9db3, [STX, 19, VZ]);                // roof
  for (let x = STX - 44; x <= STX + 44; x += 11) for (const z of [VZ - 12, VZ + 12]) kit.box(scene, [0.8, 8.4, 0.8], 0x9aa1a8, [x, 10.6, z]);
  kit.box(scene, [6, 9.4, 18], 0xc9c3b8, [STX - 20, 0, VZ - 14]);         // stair tower down to the plaza
  const stLbl = kit.label(scene, 'BTS CHONG NONSI', [STX, 25, VZ], 4.2);
  const trains = [train(kit, scene, 4), train(kit, scene, 4)];
  trains[1].rotation.y = Math.PI;

  // road traffic: cars + tuk-tuks
  const traffic = [], rT = rng(31);
  for (let n = 0; n < 30; n++) {
    const lane = [52, 59.5, 66.5, 74][n % 4], dirn = lane < VZ ? 1 : -1;
    const g = n % 3 === 0 ? tuktuk(kit, scene, [0x2f8fd8, 0x46b04a, 0xe8402f][n % 3]) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    traffic.push({ g, z: lane, v: dirn * (9 + rT() * 6), x0: rT() * 900 });
  }
  on(t => traffic.forEach(c => { const x = -450 + (((c.x0 + c.v * t) % 900) + 900) % 900; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  // pedestrians on the plaza and sidewalks
  const peds = kit.crowd(scene, 70, [-120, 24, 50, 46], 0.2, 5);
  peds.forEach((p, n) => (p.userData.v = (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.25)));
  on(t => peds.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -120 + ((((x0 + 120) + p.userData.v * t) % 170) + 170) % 170; p.position.y = 0.2 + Math.abs(Math.sin(t * 8 + n)) * 0.1; }));

  // ---------------- the tower: 6x6 grid of glass "pixels" per floor ----------------
  const N = 6, C = 7, H = 4, F = 77, TOP = F * H, half = N * C / 2;
  const tower = new THREE.Group(); scene.add(tower);
  const perim = [];
  for (let i = 0; i < N; i++) perim.push([i, N - 1]);
  for (let j = N - 2; j >= 0; j--) perim.push([N - 1, j]);
  for (let i = N - 2; i >= 0; i--) perim.push([i, 0]);
  for (let j = 1; j <= N - 2; j++) perim.push([0, j]);
  const NP = perim.length;                                        // 20
  const cellXZ = ([i, j]) => [(i - (N - 1) / 2) * C, (j - (N - 1) / 2) * C];
  const normalOf = ([i, j]) => (j === N - 1 ? [0, 1] : i === N - 1 ? [1, 0] : j === 0 ? [0, -1] : [-1, 0]);
  const r = rng(2016), cells = [];
  for (let f = 0; f < F; f++) {
    const c = (3 + f * NP * 1.35 / F) % NP;
    const w = 1.2 + 1.2 * (0.5 + 0.5 * Math.sin(f * 0.23)) + (r() - 0.5) * 0.9;
    for (let p = 0; p < NP; p++) {
      const d0 = Math.abs(p - c), d = Math.min(d0, NP - d0);
      let st = 'n';
      if (f >= 4) {
        if (d <= w) st = 'c';
        else if (d <= w + 1.3 && r() < 0.55) st = 'o';
        else if (r() < 0.05) st = 'o';
      }
      const [x, z] = cellXZ(perim[p]), nrm = normalOf(perim[p]);
      cells.push({ f, p, st, x, z, nrm, y: f * H + 0.2 + (H - 0.45) / 2, tc: 1e9 });
    }
  }
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.25 });
  const glass = dynBoxes(tower, glassMat, cells.length);
  const shades = [0x9cc4de, 0x7aa6c6, 0xbcdcef, 0x5f8db0].map(h => new THREE.Color(h));
  const red = new THREE.Color(0xff5a3c);
  cells.forEach((c, k) => { c.col = shades[Math.floor(r() * shades.length)]; glass.setColorAt(k, c.col); });
  const innerMat = kit.mat(0x5f7f98, { roughness: 0.3, unique: true });
  const inner = kit.box(tower, [(N - 2) * C - 0.2, TOP, (N - 2) * C - 0.2], 0, [0, 0, 0], { material: innerMat });
  const slabMat = kit.mat(0xf3f0e9, { unique: true });
  const slabs = dynBoxes(tower, slabMat, F + 1);
  for (let f = 0; f <= F; f++) slabs.userData.set(f, 0, f * H, 0, N * C + 0.5, 0.42, N * C + 0.5);
  slabs.userData.done();
  const coreMat = kit.mat(0x9a9ea3, { unique: true });
  const core = kit.box(tower, [14, TOP, 14], 0, [0, 0, 0], { material: coreMat }); core.visible = false;
  // lobby canopy
  kit.box(tower, [N * C + 6, 0.8, 6], 0xe9e5dc, [0, 7.5, half + 3]);

  const carved = cells.filter(c => c.st === 'c'), outs = cells.filter(c => c.st === 'o');
  // bites (S4): six carved cells on the camera-facing sides, floors 18-34
  const bites = carved.filter(c => c.f >= 10 && c.f <= 36 && c.nrm[0] === 1).sort((a, b) => Math.abs(a.f - 20) - Math.abs(b.f - 20)).slice(0, 6);
  const bc = bites.reduce((v, c) => v.add(new THREE.Vector3(c.x, c.y, c.z)), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, bites.length));
  bites.forEach((c, n) => (c.tc = T0(4) + 0.15 + n * 0.22));
  const carveSpan = D(5) + D(6) - 0.8;
  cells.forEach(c => { if (c.st !== 'n' && c.tc > 1e8) c.tc = T0(5) + 0.35 + (c.f / F) * carveSpan; });

  // terrace greenery on carved cells
  const greens = [];
  carved.forEach((c, n) => { if (r() < 0.38) { const tr = kit.tree(tower, [c.x + (r() - 0.5) * 2, c.f * H + 0.2, c.z + (r() - 0.5) * 2], 0.55); tr.visible = false; greens.push({ tr, c }); } });

  // mega columns + transfer floors (x-ray beat)
  const colMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.3 });
  const megas = [];
  for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14], [0, -14], [0, 14], [-14, 0], [14, 0]]) megas.push(kit.rod(tower, [x, 0, z], [x, TOP, z], 2.2, 0, { material: colMat }));
  const trMat = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.4 });
  const transfers = [19, 38, 57].map(f => kit.box(tower, [N * C + 1, 3.2, N * C + 1], 0, [0, f * H - 1.2, 0], { material: trMat }));
  hide(...megas, ...transfers);

  // the "sealed box" residents (S3)
  const stuck = [];
  for (let n = 0; n < 7; n++) stuck.push(kit.person(tower, [-15 + n * 5, 16 * H + 0.2, half - 1.4], 1.15));
  const room = new THREE.Group(); tower.add(room);
  kit.box(room, [4 * C, 3 * H - 0.4, 0.3], 0x3e4a55, [0, 15 * H + 0.2, half - C + 0.4]);          // back wall of the flat
  for (let k = 0; k < 6; k++) kit.box(room, [1.2, 1.6, 0.2], 0xf2c14e, [-12 + k * 5, 16 * H + 1.2, half - C + 0.65], { emissive: 0xf2c14e, emissiveIntensity: 0.4 });
  kit.box(room, [4 * C, 3 * H - 0.4, 0.2], 0, [0, 15 * H + 0.2, half - 0.15], { material: kit.mat(0xbfe3f5, { transparent: true, opacity: 0.28, roughness: 0.05 }) });
  const roomCells = new Set(); cells.forEach((c, k) => { if (c.f >= 15 && c.f <= 17 && perim[c.p][1] === N - 1 && perim[c.p][0] >= 1 && perim[c.p][0] <= 4) roomCells.add(k); });
  room.visible = false;
  hide(...stuck);

  // glowing empty lot (S0)
  const lotMat = kit.mat(0xffa94a, { unique: true, emissive: 0xff8a2b, emissiveIntensity: 0.8 });
  const lot = new THREE.Group(); scene.add(lot);
  kit.box(lot, [N * C, 0.3, N * C], 0xb89f7e, [0, 0, 0]);
  for (const [w, d, x, z] of [[N * C + 2, 1, 0, half + 0.5], [N * C + 2, 1, 0, -half - 0.5], [1, N * C, half + 0.5, 0], [1, N * C, -half - 0.5, 0]]) kit.box(lot, [w, 0.6, d], 0, [x, 0, z], { material: lotMat });
  const lotQ = kit.label(scene, '?', [0, 20, 0], 22, { color: '#ffb347', stroke: '#ffffff' });

  // ---------------- glass tray on the roof (S15-S16) ----------------
  const tray = new THREE.Group(); scene.add(tray); tray.position.set(0, TOP + 0.21, 0);
  const trayGlass = kit.mat(0xa8e4ff, { transparent: true, opacity: 0.42, roughness: 0.05, unique: true });
  kit.box(tray, [14, 0.25, 12], 0, [0, 0, half + 6], { material: trayGlass });
  for (const [w, d, x, z] of [[14.4, 0.4, 0, half + 12], [0.4, 12, 7, half + 6], [0.4, 12, -7, half + 6]]) kit.box(tray, [w, 0.35, d], 0x5a6068, [x, -0.1, z]);
  for (const [w, d, x, z] of [[14.4, 0.12, 0, half + 12], [0.12, 12, 7, half + 6], [0.12, 12, -7, half + 6]]) kit.box(tray, [w, 1.2, d], 0, [x, 0.2, z], { material: trayGlass });
  kit.box(tray, [10, 3.2, 5], 0xe9e5dc, [-10, 0, half - 6]);             // lift lobby on the roof
  kit.box(tray, [3, 2.6, 0.2], 0x2a3440, [-10, 0, half - 3.4]);
  const trayPeople = [];
  for (let n = 0; n < 5; n++) trayPeople.push(kit.person(tray, [-5 + n * 2.5, 0.15, half + 3 + (n % 3) * 3], 1));
  const lbl310 = kit.label(scene, '310 m', [0, TOP + 11, half + 8], 4.5);

  // ---------------- soil diorama (S11-S13), far east ----------------
  const DX = 2600, dio = new THREE.Group(); scene.add(dio); dio.position.set(DX, 0, 0);
  const soilMat = kit.mat(0xa07e5a, { unique: true, transparent: true, opacity: 1 });
  const soil = kit.box(dio, [170, 90, 80], 0, [0, -90, 0], { material: soilMat });
  const bandMat = kit.mat(0x8a6a48, { unique: true, transparent: true, opacity: 1 });
  const bands = [-20, -42, -66].map(y => kit.box(dio, [170.4, 3, 80.4], 0, [0, y, 0], { material: bandMat }));
  kit.box(dio, [170, 0.6, 80], 0xd8d0c2, [0, 0, 0]);
  const stub = new THREE.Group(); dio.add(stub);
  kit.box(stub, [N * C, 22 * H, N * C], 0x8fb7d3, [0, 0.3, 0], { roughness: 0.25, metalness: 0.2 });
  for (let f = 1; f < 22; f++) kit.box(stub, [N * C + 0.5, 0.42, N * C + 0.5], 0xf3f0e9, [0, f * H, 0]);
  const dioPeople = kit.crowd(dio, 14, [-75, 28, 75, 38], 0.6, 12);
  const piles = [];
  const pileMat = kit.mat(0xd8d4cc, { unique: true });
  for (let a = 0; a < 12; a++) for (let b = 0; b < 11; b++) {
    if (piles.length >= 129) break;
    const x = -19 + a * (38 / 11), z = -19 + b * (38 / 10);
    piles.push(kit.rod(dio, [x, -8.75, z], [x, -73.75, z], 0.75, 0, { material: pileMat }));
  }
  piles.forEach(p => (p.visible = false));
  const raftMat = kit.mat(0xeeeae2, { unique: true, emissive: 0x6a6660, emissiveIntensity: 0.4 });
  const raft = kit.box(dio, [46, 8.75, 46], 0, [0, -8.75, 0], { material: raftMat }); raft.visible = false;
  const dimMat = kit.mat(0xff5a3c, { unique: true, emissive: 0xff5a3c, emissiveIntensity: 0.5 });
  const dim65 = kit.rod(dio, [27, -8.75, 30], [27, -73.75, 30], 0.5, 0, { material: dimMat }); dim65.visible = false;
  const rigs = [];
  for (const x of [-30, 30]) {
    const g = new THREE.Group(); g.position.set(x, 0.6, 28); dio.add(g);
    kit.box(g, [5, 2, 4], 0xf2b632, [0, 0, 0]); kit.box(g, [1, 18, 1], 0xf2b632, [1.5, 2, 0]);
    const aug = kit.box(g, [0.7, 16, 0.7], 0x555b61, [1.5, -14, 1.2]); rigs.push({ g, aug });
  }
  const mixers = [mixer(kit, dio), mixer(kit, dio)];
  mixers.forEach(m => (m.g.visible = false));
  const lblClay = kit.label(dio, 'SOFT CLAY', [0, -48, 41], 9);
  const lbl129 = kit.label(dio, '129 PILES', [-40, 16, 41], 8);
  const lbl65 = kit.label(dio, '65 m', [40, -41, 41], 8);
  const lblRaft = kit.label(dio, '8.75 m RAFT', [0, -16, 42], 6);

  // ---------------- base: the Cube + plaza (S17) ----------------
  const cube = new THREE.Group(); cube.position.set(-80, 0, 2); scene.add(cube);
  for (let f = 0; f < 7; f++) {
    kit.box(cube, [34, 4.1, 34], f % 2 ? 0x9cc4de : 0x8fb7d3, [((f * 37) % 5) - 2, f * 4.5, ((f * 23) % 5) - 2], { roughness: 0.25, metalness: 0.2 });
    kit.box(cube, [35, 0.4, 35], 0xf3f0e9, [((f * 37) % 5) - 2, f * 4.5 + 4.1, ((f * 23) % 5) - 2]);
  }
  for (let n = 0; n < 6; n++) kit.tree(cube, [-12 + n * 5, 31.9, -10 + (n % 2) * 8], 0.8);
  const lblCube = kit.label(scene, 'THE CUBE', [-80, 44, 12], 6);
  const lblSquare = kit.label(scene, 'PUBLIC PLAZA', [-15, 4.5, 36], 3.6);
  const plazaTrees = [];
  for (let n = 0; n < 10; n++) plazaTrees.push(kit.tree(scene, [-50 + (n % 5) * 14, 0.2, 27 + Math.floor(n / 5) * 9], 1.1));

  // ---------------- labels / titles ----------------
  const lbl77 = kit.label(scene, '77 FLOORS', [0, 255, half + 10], 26);
  const air = kit.bubble(scene, 'Fresh air?', [-6, 16 * H + 3.6, half + 1.5], 3);
  const lbl30 = kit.label(scene, '30% CANTILEVER', [0, 190, half + 12], 16);
  const lblMega = kit.label(scene, 'MEGA COLUMNS', [0, 222, half + 12], 15);
  const lblTr = kit.label(scene, 'TRANSFER FLOORS', [0, 38 * H + 18, half + 12], 13);
  const title = kit.label(scene, 'MAHANAKHON', [0, 405, 0], 50);
  const sub = kit.label(scene, 'Bangkok · 2016', [0, 342, 0], 24);
  const nope = kit.bubble(scene, 'Nope.', [0, 0, 0], 1.3);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 4);
  hide(lbl77, air, lbl30, lblMega, lblTr, title, sub, nope, next, lbl310, lblClay, lbl129, lbl65, lblRaft, lblCube, lblSquare);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.3); const GS = gus.scale.x; gus.visible = false;

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const xray = (k) => {
    const tr = k > 0.001; [glassMat, innerMat, slabMat].forEach(m => { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } }); glassMat.opacity = 1 - 0.92 * k; glassMat.depthWrite = k < 0.3;
    innerMat.opacity = 1 - k; innerMat.depthWrite = k < 0.3; inner.visible = k < 0.95;
    slabMat.opacity = 1 - 0.55 * k; slabMat.depthWrite = k < 0.3;
  };
  on(t => {
    const inDio = t >= T0(11) && t < T0(14);
    focusSun(inDio ? DX : 0, 0);
    setGolden(prog(t, T0(18) - 0.2, 1.6));

    // S0 lot + trains
    lot.visible = t < T0(1) + 0.6;
    lotMat.emissiveIntensity = 0.5 + 0.6 * Math.abs(Math.sin(t * 4));
    vis(lotQ, t, 1.4, T0(1)); if (lotQ.visible) { pop(lotQ, t, 1.4); lotQ.position.y = 20 + Math.sin(t * 5) * 1.5; }
    // train 0 eastbound on the near track, train 1 westbound on the far track; train 0 pulls into the station in S17
    let x0 = -230 + 45 * t;
    if (t >= T0(17)) x0 = STX + 30 - 70 * (1 - prog(t, T0(17), D(17) * 0.75, ease.out));
    else x0 = -900 + ((x0 + 900) % 1800);
    trains[0].position.set(x0, 11.2, VZ - 2.6);
    trains[1].position.set(900 - (((t * 30 + 500) % 1800)), 11.2, VZ + 2.6);
    vis(stLbl, t, T0(17) + 2.4, T0(18)); if (stLbl.visible) pop(stLbl, t, T0(17) + 2.4);

    // S1 tower rises
    tower.visible = t >= T0(1);
    tower.scale.y = Math.max(0.001, prog(t, T0(1) + 0.15, 2.2, ease.out));
    vis(lbl77, t, T0(1) + 1.9, T0(2)); if (lbl77.visible) pop(lbl77, t, T0(1) + 1.9);

    // S2-S3 sealed box (glass goes see-through to show stuck residents)
    const xrS = 0;
    // S9-S10 structural x-ray
    const xrC = t >= T0(9) && t < T0(11) ? prog(t, T0(9) + 0.1, 0.5) : 0;
    xray(Math.max(xrS, xrC));
    room.visible = t >= T0(2) && t < T0(4);
    stuck.forEach((p, n) => { p.visible = t >= T0(2) && t < T0(4); p.position.y = 16 * H + 0.2 + Math.abs(Math.sin(t * 6 + n)) * 0.25; });
    vis(air, t, T0(3) + 1.0, T0(4)); if (air.visible) pop(air, t, T0(3) + 1.0);

    // pixels: carve (S4-S6), push out cantilevers, highlight (S8)
    const hl = t >= T0(8) && t < T0(9) ? 0.5 + 0.5 * Math.sin((t - T0(8)) * 9) : 0;
    cells.forEach((c, k) => {
      const s = clamp((t - c.tc) / 0.7);
      let x = c.x, z = c.z, y = c.y, sc = 1;
      if (c.st === 'c' && s > 0) {
        if (s >= 1) { glass.userData.set(k, 0, 0, 0, 0, 0, 0); return; }
        const e = ease.in(s); x += c.nrm[0] * 18 * e; z += c.nrm[1] * 18 * e; y += Math.sin(s * Math.PI) * 4; sc = 1 - 0.85 * s;
      } else if (c.st === 'o') { const e = ease.back(s); x += c.nrm[0] * 3.5 * e; z += c.nrm[1] * 3.5 * e; }
      if (room.visible && roomCells.has(k)) sc = 0;
      glass.userData.set(k, x, y, z, (C - 0.2) * sc, (H - 0.45) * sc, (C - 0.2) * sc);
      if (c.st === 'o') glass.setColorAt(k, hl > 0 ? c.col.clone().lerp(red, 0.4 + 0.6 * hl) : c.col);
    });
    glass.userData.done();
    greens.forEach(g => { const tt = g.c.tc + 0.6; g.tr.visible = t >= tt && xrC < 0.5; if (g.tr.visible) kit.popScale(g.tr, prog(t, tt, 0.4, ease.back)); });
    vis(lbl30, t, T0(8) + 1.4, T0(9)); if (lbl30.visible) pop(lbl30, t, T0(8) + 1.4);

    // S9-S10 mega columns + transfer floors
    core.visible = xrC > 0.3;
    megas.forEach((m, n) => kit.growRod(m, t >= T0(10) && t < T0(11) ? clamp(prog(t, T0(10) + 0.2 + n * 0.12, 1.4, ease.out)) : 0));
    transfers.forEach((b, n) => { b.visible = t >= T0(10) + 2.4 + n * 0.3 && t < T0(11); });
    trMat.emissiveIntensity = 0.4 + 1.2 * Math.abs(Math.sin((t - T0(10)) * 5));
    vis(lblMega, t, T0(10) + 0.8, T0(11)); if (lblMega.visible) pop(lblMega, t, T0(10) + 0.8);
    vis(lblTr, t, T0(10) + 2.6, T0(11)); if (lblTr.visible) pop(lblTr, t, T0(10) + 2.6);

    // S11-S13 soil diorama
    dio.visible = inDio;
    const wob = t >= T0(11) && t < T0(12) ? Math.sin((t - T0(11)) * 7) * 0.9 * prog(t, T0(11), 0.6) : 0;
    const sink = t >= T0(11) && t < T0(12) ? -2.5 * prog(t, T0(11) + 0.8, 2.2) : 0;
    stub.position.y = sink + wob * 0.4; stub.rotation.z = wob * 0.012;
    soil.scale.y = 1 + wob * 0.015; dioPeople.forEach((p, n) => (p.position.y = 0.6 + Math.max(0, wob * Math.sin(n)) * 0.6));
    const seeThru = t >= T0(11) + 1.2 ? 0.55 : 0;
    soilMat.opacity = 1 - seeThru; soilMat.depthWrite = seeThru === 0; bandMat.opacity = 1 - seeThru; bandMat.depthWrite = seeThru === 0;
    vis(lblClay, t, T0(11) + 0.8, T0(12)); if (lblClay.visible) pop(lblClay, t, T0(11) + 0.8);
    piles.forEach((p, n) => kit.growRod(p, t >= T0(12) ? prog(t, T0(12) + 0.2 + (n % 43) * 0.045, 1.6, ease.out) : 0));
    rigs.forEach((g, n) => { g.g.visible = t < T0(13); g.aug.rotation.y = t * 9; g.aug.position.y = -14 - 4 * Math.abs(Math.sin(t * 1.5 + n)); });
    kit.growRod(dim65, t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 1.6, 1.2) : 0);
    vis(lbl129, t, T0(12) + 1.3, T0(13)); if (lbl129.visible) pop(lbl129, t, T0(12) + 1.3);
    vis(lbl65, t, T0(12) + 2.4, T0(13)); if (lbl65.visible) pop(lbl65, t, T0(12) + 2.4);
    raft.visible = t >= T0(13); raft.scale.y = Math.max(0.001, prog(t, T0(13) + 0.2, 2.2, ease.out));
    mixers.forEach((m, n) => { m.g.visible = t >= T0(13); m.g.position.set(n ? 60 - (t - T0(13)) * 6 : -70 + (t - T0(13)) * 6, 0.6, 30 + n * 5); m.g.rotation.y = n ? Math.PI : 0; m.drum.rotation.x = t * 4; });
    vis(lblRaft, t, T0(13) + 1.2, T0(14)); if (lblRaft.visible) pop(lblRaft, t, T0(13) + 1.2);

    // S15-S16 glass tray
    trayPeople.forEach((p, n) => { p.position.x = -5 + n * 2.5 + Math.sin(t * 0.9 + n * 2) * 1.6; p.position.z = half + 3 + (n % 3) * 3 + Math.cos(t * 0.7 + n) * 1.2; p.position.y = 0.15 + Math.abs(Math.sin(t * 7 + n)) * 0.08; });
    vis(lbl310, t, T0(15) + 2.2, T0(16)); if (lbl310.visible) pop(lbl310, t, T0(15) + 2.2);

    // Gus: on the glass (S16), flies past the top at the end (S19)
    let gOn = false;
    const gz0 = half + 7;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const u = t - T0(16); gus.scale.setScalar(GS);
      const land = prog(t, T0(16), 0.8, ease.out), back = prog(t, T0(16) + 2.6, 2.2, ease.inOut);
      gus.position.set(2 + lerp(-8, 0, land), TOP + 0.35 + lerp(6, 0, land), lerp(gz0 + 6, gz0, land) - back * 7.5);
      const look = clamp((u - 1.0) / 0.4) * (1 - clamp((u - 2.4) / 0.3));
      gus.rotation.set(0, back > 0.01 ? Math.PI / 2 : -Math.PI / 2, -0.55 * look);   // faces +z (out) then turns back to -z
      gus.position.y += back > 0.01 && back < 0.99 ? Math.abs(Math.sin(u * 14)) * 0.25 : 0;
      gus.userData.flap(t, land < 0.98);
    } else if (t >= T0(19)) {
      gOn = true; const k = prog(t, T0(19), D(19) + 0.8, ease.linear);
      gus.position.set(lerp(-30, 25, k), TOP + 14 + Math.sin(k * Math.PI) * 4, lerp(40, 28, k)); gus.rotation.set(0, 0.2, 0); gus.userData.flap(t, true); gus.scale.setScalar(GS * 2.2);
    }
    gus.visible = gOn;
    nope.position.set(gus.position.x - 0.5, gus.position.y + 2.2, gus.position.z);
    vis(nope, t, T0(16) + 2.4, T0(17)); if (nope.visible) pop(nope, t, T0(16) + 2.4);
    next.position.set(gus.position.x + 1, gus.position.y + 5, gus.position.z);
    vis(next, t, T0(19) + 0.6, 1e9); if (next.visible) pop(next, t, T0(19) + 0.6);

    // S17 base: cube rises, plaza trees pop
    cube.visible = t >= T0(17); cube.scale.y = Math.max(0.001, prog(t, T0(17) + 0.2, 1.6, ease.out));
    plazaTrees.forEach((tr, n) => { const tt = T0(17) + 0.6 + n * 0.12; tr.visible = t >= tt; if (tr.visible) kit.popScale(tr, prog(t, tt, 0.4, ease.back)); });
    vis(lblCube, t, T0(17) + 1.4, T0(18)); if (lblCube.visible) pop(lblCube, t, T0(17) + 1.4);
    vis(lblSquare, t, T0(17) + 3.2, T0(18)); if (lblSquare.visible) pop(lblSquare, t, T0(17) + 3.2);

    // S18 titles
    vis(title, t, T0(18) + 0.6, T0(19)); if (title.visible) pop(title, t, T0(18) + 0.6);
    vis(sub, t, T0(18) + 1.2, T0(19)); if (sub.visible) pop(sub, t, T0(18) + 1.2);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera, { push: 0.2, drift: 0.4 });
  const tc = carved.filter(c => c.nrm[1] === 1 && c.f >= 28 && c.f <= 50).sort((a, b) => Math.abs(a.f - 40) - Math.abs(b.f - 40))[0]
    || carved.filter(c => c.f >= 20).sort((a, b) => Math.abs(a.f - 40) - Math.abs(b.f - 40))[0];
  const tv = new THREE.Vector3(tc.x, tc.f * H + 1.5, tc.z), tn = tc.nrm;
  // people step out onto that terrace
  const terr = [];
  for (let n = 0; n < 3; n++) { const p = kit.person(tower, [tc.x, tc.f * H + 0.2, tc.z], 1); p.visible = false; terr.push(p); }
  on(t => terr.forEach((p, n) => { p.visible = t >= T0(7) && t < T0(8); const k = prog(t, T0(7) + 0.3 + n * 0.5, 1.6, ease.out); const side = [-1.8, 0, 1.8][n];
    p.position.set(tc.x - tn[0] * 3.2 + tn[0] * 5 * k + tn[1] * side, tc.f * H + 0.2, tc.z - tn[1] * 3.2 + tn[1] * 5 * k + tn[0] * side); }));
  const side = (a, b) => [tv.x + tn[0] * a + tn[1] * b, tv.z + tn[1] * a - tn[0] * b];
  const [cA, cAz] = side(30, 18), [cB, cBz] = side(14, 6);

  const settle = k => 0.3 * k + 0.7 * ease.out(k);
  dir.add({ t0: 0, from: { pos: [-235, 15, 82], look: [-170, 12, 60] }, to: { pos: [-80, 50, 104], look: [-5, 8, 5] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(1), from: { pos: [70, 14, 110], look: [0, 60, 0] }, to: { pos: [170, 60, 260], look: [0, 170, 0] }, push: 0, drift: 0.5 })
    .add({ t0: T0(2), from: { pos: [34, 76, 62], look: [0, 66, half] }, to: { pos: [4, 67, 31], look: [-3, 66, half] }, push: 0.05, drift: 0.45 })
    .add({ t0: T0(4), from: { pos: [bc.x + 60, bc.y + 10, bc.z + 82], look: bc.toArray() }, to: { pos: [bc.x + 36, bc.y + 3, bc.z + 42], look: bc.toArray() }, drift: 0.4 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 150, radius2: 200, height: 80, height2: 260, a0: 0.75, a1: 4.2, lookY: 140 }, push: 0, drift: 0 })
    .add({ t0: T0(7), from: { pos: [tv.x + tn[0] * 55 + tn[1] * 30, tv.y + 18, tv.z + tn[1] * 55 - tn[0] * 30], look: tv.toArray() }, to: { pos: [tv.x + tn[0] * 12 + tn[1] * 4, tv.y + 2, tv.z + tn[1] * 12 - tn[0] * 4], look: tv.toArray() }, push: 0, drift: 0.5 })
    .add({ t0: T0(8), from: { pos: [140, 50, 160], look: [0, 120, 0] }, to: { pos: [70, 100, 95], look: [0, 160, 0] }, drift: 0.4 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 200, radius2: 170, height: 110, height2: 160, a0: -0.9, a1: 1.2, lookY: 150 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [DX - 90, 0, 120], look: [DX - 10, -30, 0] }, to: { pos: [DX + 60, -25, 110], look: [DX + 10, -35, 0] }, drift: 0.3 })
    .add({ t0: T0(12), from: { pos: [DX + 80, -5, 85], look: [DX + 5, -40, 0] }, to: { pos: [DX - 70, -55, 70], look: [DX - 5, -45, 0] }, drift: 0.5 })
    .add({ t0: T0(13), from: { pos: [DX - 70, 20, 95], look: [DX, -6, 20] }, to: { pos: [DX + 50, 5, 75], look: [DX, -6, 20] }, drift: 0.3 })
    .add({ t0: T0(14), from: { pos: [30, 25, 80], look: [0, 50, 10] }, to: { pos: [30, 285, 80], look: [0, 310, 10] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(15), orbit: { center: [0, TOP, half + 6], radius: 34, radius2: 20, height: 14, height2: 5, a0: 1.3, a1: -1.0, lookY: 1 }, push: 0, drift: 0 })
    .add({ t0: T0(16), from: { pos: [14, TOP + 7, half + 21], look: [1, TOP + 1, half + 5] }, to: { pos: [-7, TOP + 3, half + 13], look: [1, TOP + 1, half + 3] }, push: 0, drift: 0.7 })
    .add({ t0: T0(17), from: { pos: [45, 22, 30], look: [-80, 10, 28] }, to: { pos: [0, 36, 38], look: [-85, 14, 44] }, drift: 0.35 })
    .add({ t0: T0(18), from: { pos: [-50, 15, 110], look: [0, 120, 0] }, to: { pos: [-150, 150, 450], look: [0, 240, 0] }, ease: settle, push: 0, drift: 0.25 })
    .add({ t0: T0(19), from: { pos: [-58, TOP + 8, 78], look: [-30, TOP + 14, 40] }, to: { pos: [36, TOP + 26, 60], look: [20, TOP + 16, 29] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: timing.duration + 0.05, from: { pos: [36, TOP + 26, 60], look: [20, TOP + 16, 29] }, to: { pos: [36, TOP + 26, 60], look: [20, TOP + 16, 29] } });   // end marker so the last shot spans exactly to the end;

  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(5), T0(9), T0(14), at(/^77/), at(/^30/), at(/^129/), at(/^65/), at(/^310/), T0(16) + 2.4, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && t < timing.duration && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, T0(1) + 1.9, T0(3) + 1.0, T0(8) + 1.4, T0(10) + 0.8, T0(12) + 1.3, T0(12) + 2.4, T0(13) + 1.2, T0(15) + 2.2, T0(16) + 2.4, T0(17) + 1.4, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  bites.forEach(c => sfx.push({ t: c.tc, type: 'pop' }));
  sfx.push({ t: T0(1) + 2.2, type: 'thud' }, { t: T0(10) + 2.4, type: 'ding' }, { t: T0(13) + 2.3, type: 'thud' }, { t: T0(11) + 0.4, type: 'thud' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: is the camera's view of its target blocked?
  {
    const own = new Set(); [tower, dio, tray, cube, lot].forEach(g => g.traverse(o => own.add(o)));
    const occ = []; scene.traverse(o => o.isMesh && !o.isInstancedMesh && !own.has(o) && occ.push(o));
    let bad = 0;
    for (let i = 0; i < S.length; i++) for (let u = 0.05; u < 1; u += 0.3) {
      const tt = T0(i) + u * D(i); dir.apply(tt);
      const s = dir.shots.filter(x => x.t0 <= tt).pop();
      const look = s.orbit ? [s.orbit.center[0], s.orbit.lookY, s.orbit.center[2]] : s.to.look;
      if (!kit.isClear(occ, camera.position.toArray(), look, 3)) { bad++; console.error(`BLOCKED? S${i} @${tt.toFixed(1)}`); }
    }
    console.error(`bites ${bites.length} at ${bc.toArray().map(v=>v.toFixed(0))}`); console.error(`mahanakhon: ${cells.length} pixels, ${carved.length} carved, ${outs.length} cantilevered (${(100 * outs.length / cells.length).toFixed(0)}%), terrace cell f${tc.f}, ${bad} blocked samples`);
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
