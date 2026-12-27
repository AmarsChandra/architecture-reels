// Abu Simbel relocation — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, instBoxes, truckTrailer, crowdInst, liveLabel, overlayGuard, greatTempleVoxels, smallTempleVoxels, voxelMesh, palm, felucca } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  scene.fog.near = 300; scene.fog.far = 1100;

  // ---------------- layout (metres). Temples face +z (east, toward the river) ----------------
  const GX = -30, SX = 45;                 // old Great Temple / Small Temple facade centres (x)
  const MOVE = V3(0, 65, -200);            // 65 m up, 200 m back
  const YARD = V3(112, 0, 13);             // block-handling yard on the riverbank
  const SANDC = 0xe4c792, PLATC = 0xe9d2a0;

  // ---------------- ground, plateau, water ----------------
  kit.box(scene, [1600, 2, 190], SANDC, [0, -2, -60]);                      // riverbank terrace (top y=0, z -155..35)
  kit.box(scene, [1800, 66, 1100], PLATC, [0, -1, -700]);                   // high desert plateau (top y=65, z < -150)
  const waterMat = kit.mat(style.PALETTE.water, { roughness: 0.3, metalness: 0.1, unique: true });
  const mkWater = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), waterMat); m.rotation.x = -Math.PI / 2; m.position.set(x, -1, z); m.receiveShadow = true; scene.add(m); return m; };
  const lake = mkWater(4000, 3000, 0, 1350);                                // z -150..2850
  // outer lake used only for the "dam around the temples" beat
  const outer = [mkWater(4000, 2000, 0, 1042), mkWater(1800, 300, -1025, -108), mkWater(1800, 300, 1025, -108)];
  outer.forEach(o => (o.visible = false));
  const puddle = mkWater(240, 40, 0, 22); puddle.visible = false;

  // ---------------- the original cliff (instanced rock columns + boulders) ----------------
  const rC = rng(21), keepCols = [], digCols = [], bould = [], digBould = [];
  const ROCK = [0xc68d55, 0xb98049, 0xcf9a62, 0xab7442, 0xd4a46c];
  const inGT = (x, z) => Math.abs(x - GX) < 24 && z > -14, inST = (x, z) => Math.abs(x - SX) < 17 && z > -9;
  const dug = (x, z) => (Math.abs(x - GX) < 36 || Math.abs(x - SX) < 28) && z > -64;
  for (let x = -220; x < 220; x += 8) for (let z = -150; z < -1; z += 8) {
    const cx = x + 4 + (rC() - 0.5) * 1.5, cz = z + 4 + (rC() - 0.5) * 1.5;
    if (inGT(cx, cz)) continue;
    let h = cz > -112 ? 33 + rC() * 6 + Math.sin(cx * 0.05) * 3 : lerp(36, 66, clamp((-112 - cz) / 38));
    let y0 = 0;
    if (inST(cx, cz)) y0 = 15;
    const list = dug(cx, cz) ? digCols : keepCols;
    list.push({ p: [cx, (y0 + h) / 2, cz], s: [8.6 + rC() * 1.4, h - y0, 8.6 + rC() * 1.4], c: ROCK[Math.floor(rC() * ROCK.length)] });
    for (let k = 0; k < 2; k++) {
      const s = 2 + rC() * 4;
      (dug(cx, cz) ? digBould : bould).push({ p: [cx + (rC() - 0.5) * 7, h + s * 0.2, cz + (rC() - 0.5) * 7], s: [s * 1.3, s, s], r: rC() * 3, c: ROCK[Math.floor(rC() * ROCK.length)] });
    }
    if (z > -10) for (let k = 0; k < 3; k++) {       // rugged front face
      const s = 2.5 + rC() * 3, y = y0 + rC() * (h - y0);
      (dug(cx, cz) ? digBould : bould).push({ p: [cx + (rC() - 0.5) * 7, y, cz + 4 + rC() * 1.5], s: [s, s * 1.2, s], r: rC() * 3, c: ROCK[Math.floor(rC() * ROCK.length)] });
    }
  }
  const rockMat = kit.mat(0xffffff, { unique: true }), rockMatDig = kit.mat(0xffffff, { unique: true });
  const cliffKeep = instBoxes(scene, rockMat, keepCols), cliffDig = instBoxes(scene, rockMatDig, digCols);
  const bKeep = instBoxes(scene, rockMat, bould, true, new THREE.IcosahedronGeometry(0.62, 0)), bDig = instBoxes(scene, rockMatDig, digBould, true, new THREE.IcosahedronGeometry(0.62, 0));

  // hollow halls inside the cliff (seen in the x-ray beat)
  const hallMat = kit.mat(0x5a3020, { unique: true, emissive: 0xff8a3a, emissiveIntensity: 0.0 });
  const oldHalls = new THREE.Group(); scene.add(oldHalls); oldHalls.visible = false;
  kit.box(oldHalls, [16, 10, 34], 0, [GX, 0, -31], { material: hallMat });
  kit.box(oldHalls, [9, 7, 14], 0, [GX, 0, -55], { material: hallMat });
  kit.box(oldHalls, [5, 4, 6], 0, [GX, 0, -65], { material: hallMat });
  kit.box(oldHalls, [11, 7, 16], 0, [SX, 0, -17], { material: hallMat });

  // ---------------- the temples as voxel blocks ----------------
  const vMat = kit.mat(0xffffff, { unique: true });
  const gtG = new THREE.Group(); gtG.position.set(GX, 0, 0); scene.add(gtG);
  const stG = new THREE.Group(); stG.position.set(SX, 0, 0); scene.add(stG);
  const GT = voxelMesh(gtG, vMat, greatTempleVoxels(), 5);
  const ST = voxelMesh(stG, vMat, smallTempleVoxels(), 4);
  const temples = [{ c: GT, g: gtG, base: V3(GX, 0, 0), cen: V3(0, 15, -4) }, { c: ST, g: stG, base: V3(SX, 0, 0), cen: V3(0, 7, -3) }];
  // move order: top blocks first (like the real dismantling), both temples interleaved
  const moveList = [];
  temples.forEach((T, ti) => T.c.centers.forEach((c, b) => moveList.push({ ti, b, y: c.c.y, x: c.c.x })));
  moveList.sort((a, b) => b.y - a.y || a.x - b.x);
  moveList.forEach((m, r) => { temples[m.ti].rank = temples[m.ti].rank || []; temples[m.ti].rank[m.b] = r; });
  const NMOVE = moveList.length;
  const MV0 = T0(14) + 0.25, MV1 = T1(15) - 0.15, TRAVEL = 1.5, STAG = (MV1 - MV0 - TRAVEL) / NMOVE;

  // rock that fills the recess before the carving (S1)
  const fillList = [], rF = rng(4);
  for (let x = -20; x < 20; x += 2.5) for (let y = 0; y < 31; y += 2.5) for (let z = -5; z < 4; z += 2.5) fillList.push({ p: [GX + x + 1.25, y + 1.25, z + 1.25], s: [2.6, 2.6, 2.6], c: ROCK[Math.floor(rF() * 5)], d: rF() });
  const fillMesh = instBoxes(scene, kit.mat(0xffffff, { unique: true }), fillList);
  const dust = [], dustMat = kit.mat(0xf1dcb4, { unique: true, transparent: true, opacity: 0.8 });
  for (let k = 0; k < 60; k++) { const m = kit.box(scene, [0.5, 0.5, 0.5], 0, [0, 0, 0], { material: dustMat, center: true }); m.castShadow = false; m.visible = false; dust.push({ m, a: rF() * 6.28, sp: 2 + rF() * 5, ph: rF() }); }

  // ---------------- context: palms, village, workers, trucks, boats ----------------
  const rP = rng(8), bankPalms = new THREE.Group(); scene.add(bankPalms);
  for (let k = 0; k < 34; k++) { const x = -200 + rP() * 400; if (Math.abs(x - GX) < 30 || Math.abs(x - SX) < 22 || Math.abs(x - YARD.x) < 14) continue; palm(kit, bankPalms, [x, 0, 28 + rP() * 5], 0.9 + rP() * 0.5, k); }
  for (let k = 0; k < 26; k++) palm(kit, scene, [-160 + rP() * 360, 65, -150 - rP() * 30 - (k % 2) * 120], 1 + rP() * 0.5, k + 50);
  // village on the plateau
  const houses = [], hr = rng(17);
  for (let k = 0; k < 70; k++) { const x = 130 + hr() * 260, z = -260 - hr() * 200, w = 7 + hr() * 6, h = 4 + hr() * 3; houses.push({ p: [x, 65 + h / 2, z], s: [w, h, w * (0.7 + hr() * 0.5)], c: [0xf1e6d0, 0xe8d5b5, 0xd9c6a5, 0xf5efe2][k % 4] }); }
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), houses);
  // workers on the terrace
  const NW = 70, crowd = crowdInst(scene, kit, NW);
  const wk = []; for (let k = 0; k < NW; k++) wk.push({ x0: -150 + rP() * 300, z: 6 + rP() * 16, v: (rP() < 0.5 ? -1 : 1) * (1.2 + rP() * 1.4) });
  // tourists on the new forecourt (reveal)
  const NT = 60, tour = crowdInst(scene, kit, NT, 0x2a2a2e);
  const tr = []; for (let k = 0; k < NT; k++) tr.push({ x: GX - 30 + rP() * 110, z: -150 - rP() * 40, v: (rP() - 0.5) * 2 });
  // trucks hauling blocks along the bank
  const trucks = [0, 1, 2].map(n => { const g = truckTrailer(kit, [0x2f6fb3, 0xd8573c, 0x3d8a5a][n]); scene.add(g); kit.box(g, [3.6, 2.4, 2.4], 0xd9a466, [-9, 1.05, 0]); return { g, x0: n * 140, v: n % 2 ? -9 : 11 }; });
  // boats on the river
  const boats = []; for (let n = 0; n < 9; n++) { const g = felucca(kit, scene, n % 3 ? 0xf4f1ea : 0xf0d9a8); boats.push({ g, z: 50 + n * 13, v: (n % 2 ? -1 : 1) * (4 + (n % 4) * 1.5), x0: n * 61 }); }

  // ground clutter: pebbles + scrub on the terrace and plateau, stacks of numbered blocks in the yards
  const rG = rng(77), peb = [], skipNew = (x, z) => (Math.abs(x - GX) < 34 && z < -188) || (Math.abs(x - SX) < 24 && z < -190);
  for (let k = 0; k < 700; k++) { const x = -220 + rG() * 440, z = 2 + rG() * 31; if ((Math.abs(x - GX) < 26 || Math.abs(x - SX) < 19) && z < 6) continue; const s = 0.4 + rG() * 1.4; peb.push({ p: [x, s * 0.2, z], s: [s * 1.4, s * 0.7, s], r: rG() * 3, c: ROCK[Math.floor(rG() * 5)] }); }
  for (let k = 0; k < 1600; k++) { const x = -190 + rG() * 400, z = -152 - rG() * 200; if (skipNew(x, z)) continue; const s = 0.5 + rG() * 1.8; peb.push({ p: [x, 65 + s * 0.2, z], s: [s * 1.4, s * 0.7, s], r: rG() * 3, c: [0xd8b37c, 0xc99d62, 0xe2c08a, 0xb98b55][k % 4] }); }
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), peb, true, new THREE.IcosahedronGeometry(0.62, 0));
  const stackList = [];
  for (let k = 0; k < 44; k++) { const row = Math.floor(k / 11), col = k % 11; const x = YARD.x - 26 + col * 5.2, z = YARD.z - 8 + row * 5.5; if (Math.abs(x - YARD.x) < 6 && Math.abs(z - YARD.z) < 5) continue; stackList.push({ p: [x, 1.2, z], s: [3.6, 2.4, 2.4], c: [0xd9a466, 0xd09a5c, 0xe0ae70, 0xc98f52][k % 4] }); if (k % 3 === 0) stackList.push({ p: [x, 3.6, z], s: [3.6, 2.4, 2.4], c: 0xe6b97c }); }
  const yardStacks = instBoxes(scene, kit.mat(0xffffff, { unique: true }), stackList);
  const plStack = [];
  for (let k = 0; k < 60; k++) { const x = GX - 70 + (k % 15) * 5.2, z = -165 - Math.floor(k / 15) * 5.4; plStack.push({ p: [x, 66.2, z], s: [3.6, 2.4, 2.4], c: [0xd9a466, 0xd09a5c, 0xe0ae70, 0xc98f52][k % 4] }); }
  for (let k = 0; k < 40; k++) { const x = SX + 30 + (k % 8) * 5.2, z = -175 - Math.floor(k / 8) * 5.4; plStack.push({ p: [x, 66.2, z], s: [3.6, 2.4, 2.4], c: [0xd9a466, 0xd09a5c, 0xe0ae70, 0xc98f52][k % 4] }); }
  const plateStacks = instBoxes(scene, kit.mat(0xffffff, { unique: true }), plStack);
  const crew2 = crowdInst(scene, kit, 40);
  const cw2 = []; for (let k = 0; k < 40; k++) cw2.push({ x: GX - 60 + rG() * 150, z: -158 - rG() * 40, v: (rG() < 0.5 ? -1 : 1) * (1.3 + rG()) });
  const cr2 = kit.crane(scene, [SX + 70, -285], 62, 50); cr2.group.position.y = 65;

  // ---------------- props for each beat ----------------
  // S4 dam around the temples (U-shape) + S5 leaks + pumps
  const DAMZ = 42, damMat = kit.mat(0xc9c3b6, { unique: true });
  const dam = new THREE.Group(); scene.add(dam);
  kit.box(dam, [254, 20, 5], 0, [0, 0, DAMZ], { material: damMat });
  kit.box(dam, [5, 20, 46], 0, [-125, 0, DAMZ - 22], { material: damMat });
  kit.box(dam, [5, 20, 46], 0, [125, 0, DAMZ - 22], { material: damMat });
  for (let x = -120; x <= 120; x += 10) kit.box(dam, [1.2, 20.6, 5.4], 0xb3ad9f, [x, 0, DAMZ]);
  dam.visible = false;
  const jetMat = kit.mat(0x9fd3ea, { unique: true, emissive: 0x6fb3d2, emissiveIntensity: 0.4 });
  const jets = []; for (let j = 0; j < 9; j++) { const x = -80 + j * 20 + (j % 2) * 4, y = 5 + (j % 3) * 3; for (let d = 0; d < 9; d++) { const m = kit.box(scene, [0.7, 0.7, 0.7], 0, [0, 0, 0], { material: jetMat, center: true }); m.castShadow = false; m.visible = false; jets.push({ m, x, y, d, sp: 6 + (j % 3) }); } }
  const pumps = []; for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); g.position.set(-45 + k * 32, 0, 33); scene.add(g);
    kit.box(g, [3.4, 2.2, 2.4], 0x4f8fd6, [0, 0, 0]); kit.box(g, [1.2, 1.2, 1.2], 0x333333, [1.2, 2.2, 0]);
    const piston = kit.box(g, [0.6, 2.2, 0.6], 0xc0c4c8, [-0.8, 2.2, 0]);
    kit.rod(g, [0, 1.6, 0.8], [0, 22, 0.8 + (DAMZ - 33 - 0.8)], 0.3, 0x555b61);
    kit.rod(g, [0, 22, DAMZ - 33], [0, 21, DAMZ - 33 + 6], 0.3, 0x555b61);
    const spout = []; for (let d = 0; d < 6; d++) { const m = kit.box(g, [0.6, 0.6, 0.6], 0, [0, 0, 0], { material: jetMat, center: true }); m.castShadow = false; spout.push(m); }
    g.visible = false; pumps.push({ g, piston, spout });
  }

  // S6 jacks under the Great Temple + cut lines; S7 crack
  const jackMat = kit.mat(0x5a6068, { unique: true, metalness: 0.4, roughness: 0.5 }), ramMat = kit.mat(0xdfe3e7, { unique: true, metalness: 0.7, roughness: 0.25 });
  const jacks = [];
  for (let ix = -4; ix <= 4; ix++) for (const z of [-9, -4, 1]) {
    const base = kit.box(scene, [1.8, 1.6, 1.8], 0, [GX + ix * 4.6, 0, z], { material: jackMat });
    const ram = kit.box(scene, [1.0, 1, 1.0], 0, [GX + ix * 4.6, 0, z], { material: ramMat }); ram.geometry.translate(0, 0.5, 0);
    base.visible = ram.visible = false; jacks.push({ base, ram });
  }
  const cutMat = kit.mat(0xff6a2a, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 1.2 });
  const cutLines = [[[-23.5, 0, 3.5], [-23.5, 34, 3.5]], [[23.5, 0, 3.5], [23.5, 34, 3.5]], [[-23.5, 34, 3.5], [-23.5, 34, -12]], [[23.5, 34, 3.5], [23.5, 34, -12]], [[-23.5, 34, -12], [23.5, 34, -12]]]
    .map(([a, b]) => kit.rod(scene, [GX + a[0], a[1], a[2]], [GX + b[0], b[1], b[2]], 0.4, 0, { material: cutMat }));
  cutLines.forEach(c => (c.visible = false));
  const crackMat = kit.mat(0xff2a1a, { unique: true, emissive: 0xff1a00, emissiveIntensity: 1.4 });
  const crackPts = [[-17, 31, 4], [-11, 25, 4], [-13, 19, 4.5], [-5, 15, 4.5], [-7, 9, 4.5], [2, 6, 4.5], [0, 1, 4.5]];
  const crack = []; for (let k = 0; k < crackPts.length - 1; k++) crack.push(kit.rod(gtG, crackPts[k], crackPts[k + 1], 0.45, 0, { material: crackMat }));
  crack.forEach(c => (c.visible = false));

  // S10 hand-saw crew at a statue head + a rejected power saw
  const HEAD = V3(-6.2, 16.5, -0.8);             // Great Temple, second colossus' face (local)
  const sawCrew = new THREE.Group(); gtG.add(sawCrew); sawCrew.visible = false;
  kit.box(sawCrew, [8, 0.4, 2.6], 0x8a6a4a, [HEAD.x, 13.2, 1.4]);
  for (const dx of [-3.8, 3.8]) for (const dz of [0.3, 2.5]) kit.rod(sawCrew, [HEAD.x + dx, 0, dz], [HEAD.x + dx, 13.4, dz], 0.12, 0x6d5a45);
  const sawyers = [], saws = [];
  for (const [dx, dz] of [[-2.2, 1.6], [2.0, 1.9], [0, 2.4]]) {
    const p = kit.person(sawCrew, [HEAD.x + dx, 13.4, dz], 1); sawyers.push(p);
    const s = kit.box(sawCrew, [0.1, 1.5, 1.6], 0xc9ced3, [HEAD.x + dx * 0.55, 14.6, dz - 0.9], { metalness: 0.6 }); saws.push(s);
  }
  const pSaw = new THREE.Group(); scene.add(pSaw); pSaw.visible = false; pSaw.position.set(GX + 12.5, 6, 6);
  kit.box(pSaw, [2.4, 1.6, 2.4], 0xd8573c, [0, -1.6, 0]);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.15, 16), kit.mat(0xb8bec4, { metalness: 0.7, roughness: 0.3 })); disc.rotation.z = Math.PI / 2; disc.position.set(0, 0.6, -1.2); pSaw.add(disc);
  const discTeeth = kit.box(pSaw, [0.2, 3.4, 0.3], 0x444444, [0, -1.1, -1.2]);
  const xMark = new THREE.Group(); pSaw.add(xMark); xMark.position.set(0, 1, 1.6);
  for (const s of [1, -1]) { const b = kit.box(xMark, [6, 0.8, 0.4], 0xff2a1a, [0, 0, 0], { center: true, emissive: 0xff1a00, emissiveIntensity: 0.8 }); b.rotation.z = s * 0.785; }
  const chips = []; for (let k = 0; k < 24; k++) { const m = kit.box(scene, [0.35, 0.35, 0.35], 0, [0, 0, 0], { material: dustMat, center: true }); m.castShadow = false; m.visible = false; chips.push({ m, a: rF(), b: rF() }); }

  // S11–S13 a single block in the yard: 6x4x4 sub-cubes (crumble, resin, Gus)
  const SUB = 0.55, subs = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) {
    const p = V3(YARD.x + (i - 2.5) * SUB, (j + 0.5) * SUB + 0.4, YARD.z + (k - 1.5) * SUB);
    const crum = (i >= 4 && j >= 2 && k >= 2) || (i === 5 && j === 3) || (i >= 3 && j === 3 && k === 3);
    subs.push({ p, i, j, k, crum, c: new THREE.Color([0xd9a466, 0xd09a5c, 0xe0ae70, 0xc98f52][(i * 7 + j * 3 + k) % 4]), v: V3((i - 2.5) * 0.8 + rF() - 0.5, 1.5 + rF() * 2, (k - 1.5) * 0.8 + rF() - 0.5), spin: rF() * 6 });
  }
  const subMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(SUB * 0.96, SUB * 0.96, SUB * 0.96), kit.mat(0xffffff, { unique: true }), subs.length);
  subMesh.castShadow = subMesh.receiveShadow = true; subMesh.frustumCulled = false; scene.add(subMesh);
  subs.forEach((s, n) => subMesh.setColorAt(n, s.c));
  kit.box(scene, [4.6, 0.4, 3.2], 0x6d5a45, [YARD.x, 0, YARD.z]);           // timber skid
  const lift = new THREE.Group(); scene.add(lift);                           // lifting frame on the block
  for (const dx of [-1.4, 1.4]) kit.rod(lift, [YARD.x + dx, 2.6, YARD.z - 1.3], [YARD.x + dx, 2.6, YARD.z + 1.3], 0.08, 0x333333);
  const amber = new THREE.Color(0xf0a020), amberHot = new THREE.Color(0xffc040);
  const needles = [], resinTank = new THREE.Group(); scene.add(resinTank); resinTank.position.set(YARD.x + 4, 0, YARD.z - 5);
  kit.box(resinTank, [2.4, 2.4, 2.4], 0xe8a62a, [0, 0, 0]); kit.box(resinTank, [3, 0.4, 3], 0x555b61, [0, 0, 0]);
  const resinMat = kit.mat(0xf0a020, { unique: true, emissive: 0xffa000, emissiveIntensity: 0.6 });
  for (const [dx, dz] of [[-1.0, -0.5], [0.2, 0.5], [1.2, -0.3]]) {
    const g = new THREE.Group(); scene.add(g);
    kit.rod(g, [0, 0, 0], [0, 2.2, 0], 0.07, 0, { material: resinMat }); kit.box(g, [0.35, 0.5, 0.35], 0x555b61, [0, 2.2, 0]);
    g.userData.home = V3(YARD.x + dx, 0, YARD.z + dz); needles.push(g);
  }
  const hoses = needles.map(n => kit.rod(scene, [resinTank.position.x, 2.4, resinTank.position.z], [n.userData.home.x, 4.6, n.userData.home.z], 0.045, 0x2b2b2b));
  resinTank.visible = false; needles.forEach(n => (n.visible = false)); hoses.forEach(h => (h.visible = false));
  const crumbs = []; for (let k = 0; k < 30; k++) { const m = kit.box(scene, [0.18, 0.18, 0.18], 0, [0, 0, 0], { material: dustMat, center: true }); m.castShadow = false; m.visible = false; crumbs.push({ m, a: rF() * 6.28, r: rF(), h: rF() }); }
  const blockTop = 0.4 + 4 * SUB;

  // S14–S15 crane + dimension rods
  const cr = kit.crane(scene, [GX + 34, 18], 78, 60); cr.group.visible = false;
  const dimMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 });
  const dimUp = kit.rod(scene, [GX - 30, 0, 12], [GX - 30, 65, 12], 1.2, 0, { material: dimMat });
  const dimBack = kit.rod(scene, [GX - 30, 66, 12], [GX - 30, 66, -188], 1.2, 0, { material: dimMat });
  dimUp.visible = dimBack.visible = false;

  // S17 concrete domes + artificial hill at the new site; new halls inside (S18–S19 x-ray)
  const NG = V3(GX, 65, -200), NS = V3(SX, 65, -200);
  const domeMat = kit.mat(0xbfbab0, { unique: true, transparent: true, opacity: 1 });
  const ribMat = kit.mat(0x8e959c, { unique: true, transparent: false });
  const domes = [{ c: V3(GX, 65, -238), R: 27 }, { c: V3(SX, 65, -226), R: 17 }].map(({ c, R }) => {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); shell.position.copy(c); shell.castShadow = shell.receiveShadow = true; scene.add(shell);
    const ribs = [];
    for (let k = 0; k < 8; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(R + 0.4, 0.7, 6, 28, Math.PI), ribMat); r.position.copy(c); r.rotation.y = k / 8 * Math.PI; r.castShadow = true; scene.add(r); ribs.push(r); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.4, 0.9, 6, 36), ribMat); ring.rotation.x = Math.PI / 2; ring.position.copy(c).setY(c.y + 0.6); scene.add(ring); ribs.push(ring);
    return { c, R, shell, ribs };
  });
  const hillList = [], rH = rng(33);
  domes.forEach(({ c, R }, di) => {
    for (let k = 0; k < (di ? 170 : 330); k++) {
      const a = rH() * Math.PI * 2, el = Math.asin(rH()), rr = R + 1.5 + rH() * 3;
      const p = V3(c.x + Math.cos(a) * Math.cos(el) * rr * 1.1, c.y + Math.sin(el) * rr, c.z + Math.sin(a) * Math.cos(el) * rr);
      const front = di ? -210.5 : -212;
      if (p.z > front) p.z = front - rH() * 2;
      const s = 3 + rH() * 4;
      hillList.push({ p: p.toArray(), s: [s * 1.3, s, s * 1.1], r: rH() * 3, c: ROCK[Math.floor(rH() * 5)], ord: (p.y - 65) / (R + 5) + rH() * 0.15 });
    }
  });
  const hillMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 1 });
  const hill = instBoxes(scene, hillMat, hillList, true, new THREE.IcosahedronGeometry(0.62, 0));
  hill.frustumCulled = false;
  const _o = new THREE.Object3D();
  let hillK0 = 0;
  const setHill = (k, cam) => { hillK0 = k; hillList.forEach((h, i) => { let s = clamp((k * 1.25 - h.ord) * 4); if (cam && Math.hypot(h.p[0] - cam.x, h.p[1] - cam.y, h.p[2] - cam.z) < 15) s = 0; _o.position.set(h.p[0], h.p[1] - (1 - s) * 4, h.p[2]); _o.rotation.set(0, h.r, 0); _o.scale.set(h.s[0] * s + 1e-3, h.s[1] * s + 1e-3, h.s[2] * s + 1e-3); _o.updateMatrix(); hill.setMatrixAt(i, _o.matrix); }); hill.instanceMatrix.needsUpdate = true; };
  const newHalls = new THREE.Group(); scene.add(newHalls); newHalls.visible = false;
  const nHallMat = kit.mat(0x3a2418, { unique: true, emissive: 0x6a3a1a, emissiveIntensity: 0.3, transparent: true, opacity: 0.45 }); nHallMat.depthWrite = false;
  kit.box(newHalls, [16, 10, 34], 0, [GX, 65, -227], { material: nHallMat });
  kit.box(newHalls, [9, 7, 14], 0, [GX, 65, -250], { material: nHallMat });
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) kit.box(newHalls, [1.6, 10, 1.6], 0xd9a466, [GX + s * 4.4, 65, -215 - k * 7]);
  const backWall = kit.box(newHalls, [5, 5, 0.6], 0, [GX, 65, -262.5], { material: kit.mat(0xd9a466, { unique: true, emissive: 0xffd060, emissiveIntensity: 0 }) });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.9, fog: false });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 1), beamMat); beam.geometry.translate(0, 0, -0.5); scene.add(beam); beam.visible = false; beam.renderOrder = 6;
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.25, fog: false, depthWrite: false });
  const SUNP = V3(GX, 120, 700);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 14, 1, 10, 1, true), shaftMat); shaft.geometry.translate(0, 0.5, 0); scene.add(shaft); shaft.visible = false; shaft.renderOrder = 5;
  const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(34, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false })); scene.add(sunDisk); sunDisk.visible = false;

  const motes = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false })); m.visible = false; m.renderOrder = 7; scene.add(m); motes.push({ m, ph: k / 40, j: [(rF() - 0.5) * 1.6, (rF() - 0.5) * 1.6] }); }
  // Gus + gag bubbles
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;

  // ---------------- overlays ----------------
  const guarded = [];
  const L = (text, pos, h, opts) => { const s = kit.label(scene, text, pos, h, opts); s.userData.anchor = V3(...pos); s.visible = false; guarded.push(s); return s; };
  const B = (text, pos, h) => { const s = kit.bubble(scene, text, pos, h); s.userData.anchor = V3(...pos); s.visible = false; guarded.push(s); return s; };
  const lblYears = L('3,000+ YEARS AGO', [GX, 44, 0], 5.2);
  const lblRock = L('ONE SOLID ROCK', [GX + 25, 44, -20], 6);
  const lblDam = L('PLAN A: DAM', [-10, 30, DAMZ], 6);
  const lblPump = L('PUMP FOREVER', [20, 15, DAMZ - 4], 3.6);
  const lblJack = L('PLAN B: JACKS', [GX, 52, 2], 7);
  const warn = L('!', [GX + 14, 40, 6], 8, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblCount = liveLabel(scene, [0, 0, 0], 4.2, { maxChars: 12 }); lblCount.userData.anchor = V3(GX + 14, 37, 6); lblCount.visible = false; guarded.push(lblCount);
  const lblTon = L('20–30 t EACH', [GX + 14, 29, 10], 4.4);
  const lblHand = L('HAND SAWS', [GX + HEAD.x, 22.5, 2], 2.2);
  const lblCrumb = L('CRUMBLY!', [YARD.x, 4.2, YARD.z], 1.0);
  const lblResin = L('RESIN', [YARD.x, 5.2, YARD.z], 1.0);
  const bubHn = B('Hnnngh!', [0, 0, 0], 0.9), bubNope = B('Nope.', [0, 0, 0], 0.9);
  const lbl65 = L('65 m UP', [GX - 30, 40, 14], 4.5);
  const lbl200 = L('200 m BACK', [GX, 106, -205], 6);
  const lblNo = L('NO CLIFF?', [GX + 10, 101, -212], 6);
  const lblDome = L('CONCRETE DOMES', [GX + 10, 112, -232], 5.5);
  const lblWall = L('BACK WALL', [GX, 74, -262], 4);
  const lblDate = liveLabel(scene, [0, 0, 0], 2.8, { maxChars: 8 }); lblDate.userData.anchor = V3(GX, 77, -258); lblDate.visible = false; guarded.push(lblDate);
  const lblDay = L('+1 DAY', [GX, 70.5, -258], 2.2, { color: '#ffd34a' });
  const title = kit.label(scene, 'ABU SIMBEL', [0, 0, 0], 2.2); title.userData.hud = [0, 0.7, 20]; title.visible = false; guarded.unshift(title);
  const sub = kit.label(scene, 'Moved 1964–68 · Egypt', [0, 0, 0], 1.1); sub.userData.hud = [0, 0.46, 20]; sub.visible = false; guarded.unshift(sub);
  const bubNext = B('Next?', [0, 0, 0], 3.2);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const setT = (m, on, op) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } m.opacity = on ? op : 1; m.depthWrite = !on || op > 0.6; };
  const gapAt = t => (t < T0(8) ? 0 : t < T0(8) + 0.9 ? 0.75 * ease.back(clamp((t - T0(8)) / 0.9)) : 0.75);
  const tmpV = V3(0, 0, 0);
  // where a moving block (temple ti, block b) is at time t, as an offset from its rest position
  function blockOffset(ti, b, t, out) {
    const T = temples[ti], c = T.c.centers[b].c, g = gapAt(t);
    const gapV = tmpV.set((c.x - T.cen.x) * g, (c.y - T.cen.y) * g * 0.6, (c.z - T.cen.z) * g * 0.8);
    const r = T.rank[b], s0 = MV0 + r * STAG, k = clamp((t - s0) / TRAVEL), e = ease.inOut(k);
    out.copy(gapV).multiplyScalar(1 - e).addScaledVector(MOVE, e); out.y += Math.sin(k * Math.PI) * 38;
    if (t > T0(9) && t < T0(10) + 0.5) { const ts = T0(9) + 0.25 + ((T.base.x + c.x + 55) / 120) * 2.2 + (c.y / 34) * 0.35; const d = (t - ts) / 0.22; out.y += 2.2 * Math.exp(-d * d); }
    return out;
  }
  const headWorld = (t, out) => { const b = GT.blockOf(HEAD.toArray()); blockOffset(0, b, t, out); return out.add(HEAD).add(gtG.position); };

  let heroAtT = () => V3(0, 0, 0);
  // ---------------- timeline ----------------
  let golden = 0;
  on(t => {
    const sunrise = t >= T0(18) && t < T0(20) ? 0.55 : 0;
    golden = Math.max(sunrise, prog(t, T0(20) - 0.3, 1.6)); setGolden(golden);
    if (t >= T0(16) && t < T0(20)) focusSun(GX + 20, -215); else if (t >= T0(20)) focusSun(GX + 30, -190);
    else if (t >= T0(11) && t < T0(14)) focusSun(YARD.x, YARD.z); else if (t >= T0(14)) focusSun(GX, -100); else focusSun(GX + 30, 10);

    // water level: hook rises a little; dam beat keeps the inside dry; lake fills after the move
    const lvl = t < T0(1) ? lerp(-1, 1.4, prog(t, 0, T1(0), ease.linear)) : t < T0(16) ? -1 : lerp(-1, 58, prog(t, T0(16), D(16) + D(17), ease.inOut));
    lake.position.y = lvl;
    const damOn = t >= T0(4) && t < T0(6);
    bankPalms.visible = !(t >= T0(5) && t < T0(6)) && t < T0(16);
    dam.visible = damOn; dam.scale.y = Math.max(0.01, prog(t, T0(4) + 0.2, 1.3, ease.out));
    const olvl = damOn ? lerp(-1, 15, prog(t, T0(4) + 1.2, 2.4)) : -1;
    outer.forEach(o => { o.visible = damOn; o.position.y = olvl; });
    puddle.visible = t >= T0(5) && t < T0(6); puddle.position.y = lerp(-0.3, 0.5, prog(t, T0(5), D(5)));
    jets.forEach(j => { j.m.visible = t >= T0(5) + 0.2 && t < T0(6); if (!j.m.visible) return; const u = ((t - T0(5)) * 1.6 + j.d / 9) % 1; j.m.position.set(j.x, Math.max(0.3, j.y - u * u * j.y), DAMZ - 2.8 - u * j.sp); });
    pumps.forEach((p, n) => { p.g.visible = t >= T0(5) && t < T0(6); p.piston.position.y = 2.2 + Math.abs(Math.sin(t * 9 + n)) * 0.9;
      p.spout.forEach((m, d) => { const u = ((t * 1.8 + d / 6) % 1); m.position.set(0, 21 - u * u * 18, DAMZ - 33 + 6 + u * 4); }); });

    // boats ride the water
    boats.forEach(b => { const x = -260 + (((b.x0 + b.v * t) % 520) + 520) % 520; b.g.position.set(x, lvl + 0.2, b.z + (t >= T0(16) ? -120 : 0) + (damOn ? 20 : 0)); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    // trucks + workers (before the lake), tourists (reveal)
    trucks.forEach(k => { const x = -170 + (((k.x0 + k.v * t) % 340) + 340) % 340; k.g.position.set(x, 0, 26); k.g.rotation.y = k.v > 0 ? 0 : Math.PI; k.g.visible = t < T0(16) && !damOn; });
    for (let i = 0; i < NW; i++) { const w = wk[i]; const x = -150 + ((((w.x0 + 150) + w.v * t) % 300) + 300) % 300; const hide = t >= T0(16) || (Math.abs(x - YARD.x) < 7 && Math.abs(w.z - YARD.z) < 6); crowd.set(i, x, Math.abs(Math.sin(t * 8 + i)) * 0.1, w.z, hide ? 0 : 1); }
    crowd.done();
    for (let i = 0; i < NT; i++) { const p = tr[i]; tour.set(i, p.x + Math.sin(t * 0.6 + i) * 3 + p.v * (t - T0(20)), 65, p.z + Math.cos(t * 0.5 + i) * 1.5, t >= T0(20) - 0.05 ? 1 : 0); }
    tour.done();
    yardStacks.visible = t < T0(16); plateStacks.visible = t < T0(18);
    for (let i = 0; i < 40; i++) { const w = cw2[i]; const x = GX - 60 + ((((w.x - GX + 60) + w.v * t) % 150) + 150) % 150; crew2.set(i, x, 65 + Math.abs(Math.sin(t * 8 + i)) * 0.1, w.z, t >= T0(15) && t < T0(20) ? 1 : 0); }
    crew2.done();
    cr2.group.visible = t >= T0(15) && t < T0(18); if (cr2.group.visible) { const a = t * 0.6; cr2.aim(SX + 70 + Math.cos(a) * 40, 15 + Math.sin(t * 1.3) * 6, -285 + Math.sin(a) * 40); }

    // S1 carving: rock in front of the facade disappears top-down, with chips
    const carve = t < T0(1) ? 1 : prog(t, T0(1) + 0.2, D(1) - 0.6, ease.linear);
    fillMesh.visible = t >= T0(1) && t < T0(2);
    if (fillMesh.visible) { fillList.forEach((f, i) => { const thr = 1 - (f.p[1] / 33) * 0.85 - f.d * 0.15; const s = clamp((thr - carve) * 6); _o.position.set(f.p[0], f.p[1], f.p[2]); _o.rotation.set(0, 0, 0); _o.scale.set(2.6 * s + 1e-3, 2.6 * s + 1e-3, 2.6 * s + 1e-3); _o.updateMatrix(); fillMesh.setMatrixAt(i, _o.matrix); }); fillMesh.instanceMatrix.needsUpdate = true; }
    const yCarve = 33 * (1 - carve / 0.95);
    dust.forEach((d, n) => { d.m.visible = t >= T0(1) && t < T0(2) && carve < 0.98; if (!d.m.visible) return; const u = ((t * 1.3 + d.ph) % 1); d.m.position.set(GX - 18 + (n * 0.67) % 36, Math.max(0.3, yCarve + 2 - u * 10), 4 + u * d.sp); });

    // S3 x-ray
    const xr = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.6) : 0;
    setT(rockMat, xr > 0, 1 - 0.8 * xr); setT(rockMatDig, xr > 0, 1 - 0.8 * xr);
    oldHalls.visible = xr > 0.2; hallMat.emissiveIntensity = 1.8 * xr * (0.8 + 0.2 * Math.sin(t * 6));
    // excavation: rock above/behind the temples is removed once the cutting starts
    cliffDig.visible = bDig.visible = t < T0(8);

    // S6–S7 jacks lift the whole Great Temple, it wobbles and cracks
    const jl = t >= T0(6) && t < T0(8) ? 13 * prog(t, T0(6) + 0.6, D(6) + D(7) - 0.8, ease.inOut) : 0;
    const wob = t >= T0(7) && t < T0(8) ? Math.sin((t - T0(7)) * 9) * 0.02 * prog(t, T0(7), 0.6) : 0;
    gtG.position.y = jl; gtG.rotation.z = wob;
    jacks.forEach((j, n) => { const v = t >= T0(6) && t < T0(8); j.base.visible = j.ram.visible = v; if (!v) return; j.base.scale.y = 1; j.ram.position.y = 1.4; j.ram.scale.y = Math.max(0.01, jl - 1.4); });
    cutLines.forEach((c, n) => { c.visible = t >= T0(6) && t < T0(8); if (c.visible) kit.growRod(c, prog(t, T0(6) + n * 0.12, 0.5, ease.out)); });
    crack.forEach((c, n) => { c.visible = t >= T0(7) + 0.4 + n * 0.22 && t < T0(8); if (c.visible) kit.growRod(c, prog(t, T0(7) + 0.4 + n * 0.22, 0.22, ease.linear)); });
    show(lblJack, t, T0(6) + 0.5, T0(7)); show(warn, t, T0(7) + 0.5, T0(8)); warn.userData.anchor.set(GX + 14, 38 + jl, 6);

    // block positions (S8 gap + S14–S15 move)
    temples.forEach((T, ti) => T.c.update((b, out) => blockOffset(ti, b, t, out)));

    // S9 counter + tonnage
    show(lblCount, t, T0(9) + 0.2, T0(10));
    if (lblCount.visible) { const k = prog(t, T0(9) + 0.2, 2.0, ease.out); lblCount.userData.set(k < 1 ? Math.round(1035 * k).toLocaleString('en-US') : '1,035 BLOCKS'); }
    show(lblTon, t, T0(9) + 2.6, T0(10));

    // S10 hand saws vs power saw
    sawCrew.visible = t >= T0(10) && t < T0(11);
    if (sawCrew.visible) { const o = blockOffset(0, GT.blockOf(HEAD.toArray()), t, V3(0, 0, 0)); sawCrew.position.copy(o); saws.forEach((s, n) => { s.position.y = 14.6 + Math.sin(t * 14 + n * 2) * 0.55; }); sawyers.forEach((p, n) => (p.rotation.z = Math.sin(t * 14 + n * 2) * 0.08)); }
    pSaw.visible = t >= T0(10) && t < T0(11); disc.rotation.x = t * 30; xMark.visible = t > T0(10) + 1.0; if (xMark.visible) { const k = prog(t, T0(10) + 1.0, 0.4, ease.back); xMark.scale.setScalar(Math.max(0.01, k)); }
    chips.forEach((c, n) => { c.m.visible = pSaw.visible && t < T0(10) + 2.2; if (!c.m.visible) return; const u = ((t * 2.2 + c.a) % 1); c.m.position.set(pSaw.position.x - 2 + u * 4 * (c.b - 0.5), pSaw.position.y + 0.6 + u * 4 - u * u * 6, pSaw.position.z - 1.2 + u * 6); });
    show(lblHand, t, T0(10) + 1.8, T0(11)); if (lblHand.visible) { const hw = headWorld(t, V3(0, 0, 0)); lblHand.userData.anchor.set(hw.x, hw.y + 3.6, hw.z + 2); }

    // S11–S13 the yard block: crumble, resin, Gus
    const yardOn = t >= T0(11) - 0.05 && t < T0(14);
    subMesh.visible = yardOn; lift.visible = yardOn && t >= T0(13);
    if (yardOn) {
      const rs = prog(t, T0(12) + 1.0, D(12) - 1.2, ease.linear);
      subs.forEach((s, n) => {
        let p = s.p.clone(), rot = 0;
        if (s.crum) { const tc = t - (T0(11) + 0.5 + ((s.i + s.k) % 3) * 0.25); if (tc > 0) { p.addScaledVector(s.v, tc); p.y += -6 * tc * tc; if (p.y < SUB / 2) p.y = SUB / 2; rot = tc * s.spin; } }
        _o.position.copy(p); _o.rotation.set(rot, rot * 0.7, 0); _o.scale.setScalar(1); _o.updateMatrix(); subMesh.setMatrixAt(n, _o.matrix);
        if (!s.crum) { const d = Math.hypot(s.i - 2.5, s.k - 1.5, (3 - s.j) * 0.8) / 4; const k = clamp((rs - d * 0.6) * 3); subMesh.setColorAt(n, s.c.clone().lerp(k > 0.95 && t < T0(13) ? amberHot : amber, k * 0.75)); }
      });
      subMesh.instanceMatrix.needsUpdate = true; subMesh.instanceColor.needsUpdate = true;
    }
    crumbs.forEach((c, n) => { c.m.visible = t >= T0(11) + 0.4 && t < T0(12); if (!c.m.visible) return; const u = ((t - T0(11)) * 0.9 + c.h) % 1; c.m.position.set(YARD.x + 1.1 + Math.cos(c.a) * (0.5 + u * 1.5 * c.r), blockTop - u * u * 2.6, YARD.z + 0.6 + Math.sin(c.a) * (0.5 + u * 1.5 * c.r)); });
    show(lblCrumb, t, T0(11) + 0.6, T0(12));
    const resinOn = t >= T0(12) && t < T0(13);
    resinTank.visible = resinOn; hoses.forEach(h => (h.visible = resinOn));
    needles.forEach((g, n) => { g.visible = resinOn; if (!resinOn) return; const k = prog(t, T0(12) + 0.2 + n * 0.15, 0.7, ease.out); g.position.copy(g.userData.home).setY(blockTop + 2.6 - k * 2.4); });
    show(lblResin, t, T0(12) + 0.4, T0(13));

    // Gus
    let gusOn = false;
    const crown = V3(GX - 6.2, 20.8, -2.6);
    if (t >= T0(2) - 0.1 && t < T0(3)) {
      gusOn = true; gus.scale.setScalar(1.6); const k = prog(t, T0(2) - 0.1, 0.85, ease.out);
      gus.position.set(crown.x + lerp(14, 0, k), crown.y + lerp(9, 0, k), crown.z + lerp(10, 0, k)); gus.rotation.set(0, -1.9, 0); gus.userData.flap(t, k < 0.97);
    } else if (t >= T0(13) && t < T0(14)) {
      gusOn = true; gus.scale.setScalar(0.85); const k = prog(t, T0(13), 0.9, ease.out), strain = t > T0(13) + 0.9 && t < T0(13) + 2.6, flop = prog(t, T0(13) + 2.6, 0.35, ease.out);
      gus.position.set(YARD.x + lerp(-8, 0, k), blockTop + 0.02 + lerp(6, 0, k) + (strain ? Math.abs(Math.sin(t * 30)) * 0.12 : 0), YARD.z + lerp(5, 0, k));
      gus.rotation.set(flop * 1.35, -0.5, 0); gus.userData.flap(t * (strain ? 1.8 : 1), k < 0.97 || strain);
    } else if (t >= T0(21) - 0.1) {
      gusOn = true; gus.scale.setScalar(1.6); const top = V3(GX, 65 + 27 + 7, -236); const k = prog(t, T0(21) - 0.1, 1.1, ease.out);
      gus.position.set(top.x + lerp(-20, 0, k), top.y + lerp(14, 0, k), top.z + lerp(16, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.15, 0); gus.userData.flap(t, k < 0.97);
      bubNext.userData.anchor.set(top.x + 1.5, top.y + 3.8, top.z);
    }
    gus.visible = gusOn;
    bubHn.userData.anchor.set(YARD.x + 0.4, blockTop + 2.6, YARD.z); bubNope.userData.anchor.set(YARD.x + 0.4, blockTop + 2.0, YARD.z);
    show(bubHn, t, T0(13) + 1.0, T0(13) + 2.6); show(bubNope, t, T0(13) + 2.75, T0(14));
    show(bubNext, t, T0(21) + 0.7, 1e9);

    // S14–S15 crane follows an in-flight block, dimension rods
    cr.group.visible = t >= T0(14) && t < T0(16);
    if (cr.group.visible) { const r = clamp(Math.floor((t - MV0 - 0.2) / STAG), 0, NMOVE - 1), m = moveList[r]; const o = blockOffset(m.ti, m.b, Math.min(t, MV0 + r * STAG + 0.25), V3(0, 0, 0)); const c = temples[m.ti].c.centers[m.b].c; cr.aim(temples[m.ti].base.x + c.x + o.x, c.y + o.y + 3, c.z + o.z); }
    dimUp.visible = t >= T0(15) + 0.3 && t < T0(16); if (dimUp.visible) kit.growRod(dimUp, prog(t, T0(15) + 0.3, 0.8, ease.out));
    dimBack.visible = t >= T0(15) + 1.8 && t < T0(16); if (dimBack.visible) kit.growRod(dimBack, prog(t, T0(15) + 1.8, 0.9, ease.out));
    show(lbl65, t, T0(15) + 0.6, T0(15) + 2.4); if (lbl65.visible) { const ht = Math.min(t, T0(15) + 0.6); lbl65.userData.anchor.copy(heroAtT(t)).add(V3(0, 6, 0)); } show(lbl200, t, T0(15) + 2.0, T0(16));

    // S16–S17 empty back, domes and the artificial hill
    const domeK = prog(t, T0(17) + 0.2, 1.6, ease.out), hillK = prog(t, T0(17) + 1.6, D(17) - 1.4, ease.inOut);
    domes.forEach(d => {
      d.ribs.forEach((r, n) => { r.visible = t >= T0(17) + 0.1; r.scale.setScalar(Math.max(0.01, clamp(domeK * 1.4 - n * 0.04))); });
      d.shell.visible = t >= T0(17) + 0.9; d.shell.scale.set(1, Math.max(0.01, prog(t, T0(17) + 0.9, 0.8, ease.out)), 1);
    });
    hill.visible = t >= T0(17) + 1.6 && !(t >= T0(18) && t < T0(20)); if (hill.visible) setHill(t >= T0(18) ? 1 : hillK);
    show(lblNo, t, T0(16) + 0.5, T0(17)); show(lblDome, t, T0(17) + 0.5, T0(18));

    // S18–S19 sunrise beam to the back wall (x-ray through the hill)
    const sx = t >= T0(18) && t < T0(20);
    newHalls.visible = sx; sunDisk.visible = t >= T0(18) - 0.1; shaft.visible = sx; beam.visible = sx;
    setT(domeMat, sx, sx ? 0.25 : 1); setT(ribMat, sx, sx ? 0.3 : 1);
    setT(vMat, sx || xr > 0, sx ? 0.5 : 1 - 0.6 * xr);
    sunDisk.position.set(SUNP.x, lerp(70, 120, prog(t, T0(18), 2.5, ease.out)), SUNP.z);
    const door = V3(GX, 68.5, -205);
    if (!sx) motes.forEach(o => (o.m.visible = false));
    if (sx) {
      shaft.position.copy(door); const dv = sunDisk.position.clone().sub(door); shaft.scale.set(1, dv.length(), 1); shaft.quaternion.setFromUnitVectors(V3(0, 1, 0), dv.normalize());
      const bk = prog(t, T0(18) + 0.8, 2.6, ease.inOut); beam.position.copy(door); beam.scale.set(1, 1, Math.max(0.01, bk * 57));
      beamMat.opacity = 0.75 + 0.2 * Math.sin(t * 7);
      motes.forEach(o => { const u = (t * 0.9 + o.ph) % 1, zz = lerp(-120, -205 - bk * 57, u); o.m.visible = true; o.m.position.set(GX + o.j[0], lerp(lerp(70, 100, 0), 68.5, 0) + o.j[1] + (zz > -205 ? (zz + 205) * 0.05 : 0), zz); });
      backWall.material.emissiveIntensity = bk > 0.98 ? 1.2 + 0.4 * Math.sin(t * 8) : 0;
    }
    show(lblWall, t, T0(18) + 3.3, T0(19));
    show(lblDate, t, T0(19) + 0.3, T0(20)); if (lblDate.visible) lblDate.userData.set(t < T0(19) + 1.6 ? '21 OCT' : '22 OCT');
    show(lblDay, t, T0(19) + 1.8, T0(20));

    // labels with simple pops
    show(lblYears, t, T0(1) + 1.2, T0(2)); show(lblRock, t, T0(3) + 0.8, T0(4));
    show(lblDam, t, T0(4) + 0.6, T0(5)); show(lblPump, t, T0(5) + 0.8, T0(6));
    show(title, t, T0(20) + 0.5, T0(21)); show(sub, t, T0(20) + 1.0, T0(21));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  scene.updateMatrixWorld(true);
  const occ = [cliffKeep, cliffDig, GT.mesh, ST.mesh];
  const clear = (pos, look) => { const p = [...pos]; for (let k = 0; k < 12 && !kit.isClear(occ, p, look, 1); k++) p[1] += 2.5; if (p[1] !== pos[1]) console.error('camera raised', pos.map(Math.round).join(','), '->', p[1].toFixed(1)); return p; };
  const shot = (t0, from, fl, to, tl, o = {}) => dir.add({ t0, from: { pos: o.raw ? from : clear(from, fl), look: fl }, to: { pos: o.raw ? to : clear(to, tl), look: tl }, ...o });
  const cx2 = GX - 6.2;
  // S0 hook: fast low fly along the colossi, water creeping up
  shot(0, [GX + 50, 8, 31], [GX + 14, 14, 0], [GX - 34, 10, 26], [GX - 4, 15, 0], { ease: ease.linear, push: 0.05, drift: 0.1, raw: true });
  // S1 carving the facade out of the cliff
  shot(T0(1), [GX + 44, 24, 72], [GX, 16, 0], [GX + 14, 19, 40], [GX - 4, 15, 0], { push: 0.08, drift: 0.2 });
  // S2 Gus lands on a colossus' crown
  shot(T0(2), [cx2 + 12, 26, 13], [cx2, 21.5, -2.6], [cx2 + 6, 23, 8], [cx2, 21.5, -2.6], { push: 0.04, drift: 0.3 });
  // S3 x-ray: the temple is hollowed out of solid rock
  dir.add({ t0: T0(3), orbit: { center: [GX + 20, 0, -25], radius: 88, radius2: 66, height: 56, height2: 44, a0: 1.0, a1: -0.2, lookY: 8 }, push: 0, drift: 0.1 });
  // S4 the dam rises around the temples
  shot(T0(4), [-72, 30, 88], [-22, 10, 18], [52, 26, 80], [28, 10, 18], { ease: ease.linear, push: 0.05, drift: 0.15 });
  // S5 leaks + pumps (low, inside the dam)
  shot(T0(5), [-30, 6, 14], [-10, 7, DAMZ], [22, 5, 18], [30, 7, DAMZ], { push: 0.05, drift: 0.15 });
  // S6–S7 jacks lift the whole temple, then it cracks
  dir.add({ t0: T0(6), orbit: { center: [GX, 6, 0], radius: 52, radius2: 40, height: 5, height2: 20, a0: 1.05, a1: -0.85, lookY: 14 }, push: 0, drift: 0.1 });
  // S8–S9 the twist: it splits into blocks
  shot(T0(8), [GX + 62, 30, 66], [GX + 12, 14, 0], [GX + 8, 20, 38], [GX - 2, 16, 0], { push: 0.06, drift: 0.3 });
  // S10 hand saws at a colossus' face (follows the block)
  dir.follow(T0(10), (t, u) => { const h = headWorld(t, V3(0, 0, 0)), ps = pSaw.position, k = ease.inOut(clamp((u - 0.25) / 0.4)); const L = ps.clone().add(V3(0, 0.5, 0)).lerp(V3(h.x + 1, h.y - 1.2, h.z), k); const a = lerp(0.6, -0.15, u), r = lerp(18, 11, u); return { pos: [L.x + Math.sin(a) * r, L.y + 3 - u * 1.5, L.z + Math.cos(a) * r], look: L.toArray() }; });
  // S11–S12 crumbling block, resin injection
  dir.add({ t0: T0(11), orbit: { center: [YARD.x, 1.2, YARD.z], radius: 7.5, radius2: 5.5, height: 3.2, height2: 4.4, a0: -0.3, a1: 2.4, lookY: 0.6 }, push: 0, drift: 0.2 });
  // S13 Gus vs the block
  dir.add({ t0: T0(13), orbit: { center: [YARD.x, blockTop, YARD.z], radius: 6, radius2: 3.6, height: 1.8, height2: 1.0, a0: -0.9, a1: 0.9, lookY: 0.5 }, push: 0, drift: 0.2 });
  // S14–S15 the blocks fly up and back
  // follow one hero block from the old cliff to the new site, then watch the rest arrive
  const hero = moveList.find(m => m.ti === 0 && temples[0].rank[m.b] >= Math.max(0, Math.round((T0(14) + 0.7 - MV0) / STAG))) || moveList[0];
  const heroAt = t => { const c = temples[0].c.centers[hero.b].c; return blockOffset(0, hero.b, t, V3(0, 0, 0)).add(c).add(temples[0].base); };
  heroAtT = heroAt;
  const heroLand = MV0 + temples[0].rank[hero.b] * STAG + TRAVEL;
  dir.follow(T0(14), (t, u) => {
    const H = heroAt(t), after = Math.max(0, t - heroLand);
    const fly = clamp(after / 1.4);
    const off = V3(lerp(-26, -42, fly), lerp(8, 14, fly) + after * 2, lerp(26, 40, fly)).applyAxisAngle(V3(0, 1, 0), -after * 0.12 - (t - T0(14)) * 0.05);
    const look = H.clone().lerp(V3(GX + 10, 78, -205), lerp(0.3, 1, fly));
    const P = H.clone().add(off), pz = clamp((-60 - P.z) / 60); P.y = Math.max(P.y, lerp(P.y, 96, pz)); look.y = Math.max(look.y, lerp(look.y, 74, pz));
    return { pos: P.toArray(), look: look.toArray() };
  });
  // S16–S17 the new site from behind: no cliff, then domes + hill
  dir.add({ t0: T0(16), orbit: { center: [GX + 25, 65, -225], radius: 74, radius2: 64, height: 30, height2: 30, a0: Math.PI - 1.1, a1: Math.PI - 0.35, lookY: 12 }, push: 0, drift: 0.1 });
  // S17: high behind-side view, well outside the rubble, facade + sky in frame
  dir.add({ t0: T0(17), orbit: { center: [GX + 10, 65, -230], radius: 92, radius2: 84, height: 58, height2: 52, a0: Math.PI - 1.15, a1: Math.PI + 0.45, lookY: 18 }, ease: ease.linear, push: 0, drift: 0 });
  // S18–S19 sunrise beam: from the lake into the halls
  dir.follow(T0(18), (t, u) => { const k = 0.5 * u + 0.5 * ease.inOut(u), a = lerp(1.0, 0.3, k), r = lerp(58, 24, k); const L = V3(GX, lerp(72, 68, k), lerp(-208, -250, k)); return { pos: [L.x + Math.sin(a) * r, lerp(84, 73, k), L.z + Math.cos(a) * r], look: L.toArray() }; });
  // S20 golden reveal
  dir.add({ t0: T0(20), orbit: { center: [GX + 32, 65, -215], radius: 96, radius2: 70, height: 26, height2: 17, a0: 1.15, a1: -0.85, lookY: 14 }, push: 0, drift: 0.1 });
  // S21 Gus on top of the artificial hill
  dir.follow(T0(21), (t, u) => { const p = [GX, 65 + 27 + 7, -236]; const a = lerp(-0.6, 1.6, u), r = lerp(13, 7.5, u); return { pos: [p[0] + Math.sin(a) * r, p[1] + 4 - u * 2, p[2] + Math.cos(a) * r], look: [p[0], p[1] + 1.5, p[2]] }; });

  const guard = overlayGuard(camera, guarded);
  dir.after.push(t => { if (hill.visible) setHill(hillK0, camera.position); }, guard);

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(8), T0(11), at(/^3$/), at(/^1$/), at(/^20/), at(/^65/), at(/^200/), T0(16) + 0.4, T0(19) + 1.6, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.2, T0(3) + 0.8, T0(4) + 0.6, T0(6) + 0.5, T0(9) + 2.6, T0(10) + 1.8, T0(11) + 0.6, T0(12) + 0.4, T0(13) + 1.0, T0(15) + 0.6, T0(15) + 2.0, T0(17) + 0.5, T0(19) + 0.3, T0(20) + 0.5, T0(21) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 0.5, type: 'ding' }, { t: T0(8) + 0.1, type: 'thud' }, { t: T0(13) + 2.65, type: 'thud' }, { t: T0(18) + 3.4, type: 'ding' }, { t: T0(10) + 1.0, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`abu-simbel: GT ${GT.vox.length} voxels/${GT.nb} blocks, ST ${ST.vox.length}/${ST.nb}, cliff ${keepCols.length + digCols.length}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
