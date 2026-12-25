// Kiruna relocation — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, instBoxes, GABLE, woodenHouse, church, spmt, truckTrailer, crowdInst, snow, liveLabel, overlayGuard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  scene.fog.near = 220; scene.fog.far = 820;

  // ---------------- layout ----------------
  const SNOW = 0xeef2f5, ROADC = 0x8f949b;
  const OC = V(60, 0, -45);          // old church site
  const NC = V(440, 0, -45);         // new church site
  const MH = V(5, 0, 22);            // moving wooden house lot (on the south lane, z = 22)
  const HALL = V(380, 0, 48);        // new city hall
  const MH2 = V(334, 0, 26);         // the wooden house's new lot
  const DG = V(0, 0, 1500);          // cross-section diorama ("studio")
  const ZX0 = -140, ZX1 = -56;       // crack / subsidence strip between mine and town

  // ---------------- ground (snow) with a tiled strip that can sink ----------------
  kit.plane(scene, [1360, 3200], SNOW, [-820, 0, 0]);
  kit.plane(scene, [1556, 3200], SNOW, [722, 0, 0]);
  kit.plane(scene, [ZX1 - ZX0, 1300], SNOW, [(ZX0 + ZX1) / 2, 0, 800]);
  kit.plane(scene, [ZX1 - ZX0, 1300], SNOW, [(ZX0 + ZX1) / 2, 0, -800]);
  kit.plane(scene, [ZX1 - ZX0 + 4, 310], 0x5b5048, [(ZX0 + ZX1) / 2, -5, 0]);
  const tiles = [], rT = rng(31);
  for (let x = ZX0; x < ZX1 - 0.1; x += 7) for (let z = -150; z < 150; z += 7) {
    const m = kit.box(scene, [7, 1.2, 7], SNOW, [x + 3.5, -0.6, z + 3.5], { center: true });
    tiles.push({ m, x: x + 3.5, z: z + 3.5, rx: (rT() - 0.5) * 0.12, rz: (rT() - 0.5) * 0.12, j: rT() });
  }
  // roads
  kit.box(scene, [1400, 0.06, 12], ROADC, [190, 0, 0]);
  kit.box(scene, [240, 0.06, 7], ROADC, [40, 0, MH.z]);
  for (const x of [-25, 100]) kit.box(scene, [7, 0.06, 170], ROADC, [x, 0, 0]);
  kit.box(scene, [10, 0.06, 45], ROADC, [NC.x, 0, -22]);
  for (let x = -130; x < 520; x += 9) kit.box(scene, [4, 0.08, 0.35], 0xf4f1e8, [x, 0, 0]);

  // ---------------- old town (instanced) ----------------
  const WOOD = [0xb2412f, 0xe0b24a, 0xd98c3a, 0x7d9bb0, 0xe9e0cc, 0x6f8f5a, 0xb2412f, 0xa44a3a];
  const rH = rng(12), WL = [], GB = [], RF = [], WN = [], CH = [];
  const skip = (x, z) => Math.abs(z) < 10 || (z > 13 && z < 31 && x > -18 && x < 175) || (x > 26 && x < 96 && z > -80 && z < -13) ||
    (x > -60 && x < 24 && z > -24 && z < -9) || Math.abs(x + 25) < 6 || Math.abs(x - 100) < 6;
  for (let x = -52; x < 125; x += 15) for (let z = -82; z < 85; z += 15) {
    const cx = x + (rH() - 0.5) * 3, cz = z + (rH() - 0.5) * 3;
    if (skip(cx, cz) || rH() > 0.9) continue;
    const apt = rH() < 0.18, r = rH() < 0.5 ? 0 : Math.PI / 2;
    const w = apt ? 13 : 8 + rH() * 3.5, d = apt ? 10 : 6.5 + rH() * 2, h = apt ? 9 + rH() * 4 : 4.5 + rH() * 2;
    const col = apt ? [0xd8d2c4, 0xc9b79c, 0xb9c3cc][Math.floor(rH() * 3)] : WOOD[Math.floor(rH() * WOOD.length)];
    WL.push({ p: [cx, h / 2, cz], s: [w, h, d], r, c: col });
    if (!apt) { GB.push({ p: [cx, h, cz], s: [w, h * 0.55, d], r, c: col }); RF.push({ p: [cx, h - 0.05, cz], s: [w + 1, h * 0.55 + 0.4, d + 1.1], r }); }
    else RF.push({ p: [cx, h, cz], s: [w + 0.4, 1.5, d + 0.4], r });
    const nw = Math.max(2, Math.round(w / 3)), floors = apt ? Math.floor(h / 3) : (h > 5.5 ? 2 : 1);
    for (let k = 0; k < nw; k++) for (let f = 0; f < floors; f++) {
      const u = -w / 2 + (k + 0.5) * w / nw, y = 1.5 + f * (apt ? 3 : 2.6);
      const px = r ? cx : cx + u, pz = r ? cz + u : cz;
      WN.push({ p: [px, y, pz], s: [1.2, 1.3, d + 0.15], r });
    }
    if (!apt) CH.push({ p: [cx + (r ? 0 : w * 0.25), h + h * 0.3, cz + (r ? w * 0.25 : 0)], s: [0.9, 2.2, 0.9] });
  }
  const town = new THREE.Group(); scene.add(town);
  const wallMat = kit.mat(0xffffff, { unique: true });
  const tW = instBoxes(town, wallMat, WL);
  instBoxes(town, wallMat, GB, true, GABLE);
  const roofsG = RF.filter(o => o.s[1] !== 1.5), roofsF = RF.filter(o => o.s[1] === 1.5).map(o => ({ ...o, p: [o.p[0], o.p[1] + 0.75, o.p[2]] }));
  instBoxes(town, kit.mat(0x3d3f45, { unique: true }), roofsG, true, GABLE);
  instBoxes(town, kit.mat(0x7a7f86, { unique: true }), roofsF);
  instBoxes(town, kit.mat(0x2f3e4e, { roughness: 0.3, unique: true }), WN, false);
  instBoxes(town, kit.mat(0x7c5a48, { unique: true }), CH);
  // conifers
  const TR = [], rTr = rng(77);
  for (let n = 0; n < 420; n++) {
    const x = -260 + rTr() * 820, z = -200 + rTr() * 400;
    if (Math.abs(z) < 14 || (x > -62 && x < 128 && Math.abs(z) < 90) || (x > 300 && x < 510 && Math.abs(z) < 110) || (x > -230 && x < -150 && Math.abs(z) < 120) || (x > ZX0 - 4 && x < ZX1 + 4 && Math.abs(z) < 152)) continue;
    const s = 0.8 + rTr() * 0.9; TR.push({ p: [x, 4 * s, z], s: [3 * s, 8 * s, 3 * s] });
  }
  const coneGeo = new THREE.ConeGeometry(0.5, 1, 6);
  instBoxes(scene, kit.mat(0x3f6b4a, { unique: true }), TR, true, coneGeo);
  instBoxes(scene, kit.mat(0xf4f6f8, { unique: true }), TR.map(o => ({ p: [o.p[0], o.p[1] + o.s[1] * 0.22, o.p[2]], s: [o.s[0] * 0.55, o.s[1] * 0.4, o.s[2] * 0.55] })), false, coneGeo);

  // edge houses that tilt when the ground cracks
  const edge = [[-54, -32, 0xb2412f], [-50, 14, 0xe0b24a], [-56, 44, 0x7d9bb0], [-48, -60, 0xd98c3a]].map(([x, z, c]) => {
    const g = woodenHouse(kit, { w: 9, d: 7, h: 5.5, wall: c }); g.position.set(x, 0, z); scene.add(g); return g;
  });

  // ---------------- mine: mountain, headframe, industry, ore train ----------------
  const MT = [];
  for (let k = 0; k < 9; k++) MT.push({ p: [-330 + (k % 2) * 30, 0, -220 + k * 55], s: [150 + (k % 3) * 20, 95 + (k % 4) * 14, 120] });
  const mtGeo = new THREE.ConeGeometry(0.5, 1, 7); mtGeo.translate(0, 0.5, 0);
  instBoxes(scene, kit.mat(0x7f8792, { unique: true }), MT, true, mtGeo);
  instBoxes(scene, kit.mat(0xf3f5f7, { unique: true }), MT.map(o => ({ p: [o.p[0], o.s[1] * 0.62, o.p[2]], s: [o.s[0] * 0.39, o.s[1] * 0.39, o.s[2] * 0.39] })), false, mtGeo);
  const ind = new THREE.Group(); scene.add(ind);
  const lights = [];
  [[-215, -60, 30, 22, 26], [-225, 55, 40, 30, 18], [-190, -110, 26, 16, 20], [-238, 0, 20, 40, 24]].forEach(([x, z, w, h, d]) => {
    kit.box(ind, [w, h, d], 0x6b7178, [x, 0, z]); kit.box(ind, [w + 1, 1, d + 1], 0x50555b, [x, h, z]);
    for (let y = 3; y < h - 2; y += 4) for (let k = 0; k < Math.floor(w / 4); k++) {
      const m = kit.box(ind, [2, 1.6, 0.3], 0xffd27a, [x - w / 2 + 2 + k * 4, y, z + d / 2 + 0.1], { unique: true, emissive: 0xffb84a, emissiveIntensity: 0.9 }); lights.push(m);
    }
  });
  // headframe: four legs + wheel that spins
  const HF = V(-198, 0, 18), HFH = 46;
  for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) kit.rod(ind, [HF.x + dx * 1.6, 0, HF.z + dz * 1.6], [HF.x + dx * 0.4, HFH, HF.z + dz * 0.4], 0.6, 0x9aa2aa);
  for (let y = 8; y < HFH; y += 8) kit.box(ind, [10 - y * 0.12, 0.6, 10 - y * 0.12], 0x9aa2aa, [HF.x, y, HF.z]);
  kit.rod(ind, [HF.x + 14, 0, HF.z], [HF.x + 1, HFH - 2, HF.z], 0.7, 0x9aa2aa);
  const wheel = new THREE.Group(); wheel.position.set(HF.x, HFH + 3, HF.z); ind.add(wheel);
  const wTor = new THREE.Mesh(new THREE.TorusGeometry(4, 0.45, 6, 18), kit.mat(0xc7392b)); wheel.add(wTor);
  for (let k = 0; k < 6; k++) { const sp = kit.box(wheel, [0.35, 8, 0.35], 0xc7392b, [0, 0, 0], { center: true }); sp.rotation.z = k * Math.PI / 6; }
  kit.box(ind, [3, 3, 3], 0x555b61, [HF.x, HFH, HF.z]);
  // railway + ore train along z at x = -165
  const RX = -165;
  kit.box(scene, [5, 0.3, 700], 0x6b5f55, [RX, 0, 0]);
  for (const dz of [-0.8, 0.8]) kit.box(scene, [0.2, 0.25, 700], 0x9aa2aa, [RX + dz, 0.3, 0]);
  const train = new THREE.Group(); scene.add(train);
  kit.box(train, [3.2, 4, 14], 0x2f5e8a, [0, 0.4, 0]); kit.box(train, [3.3, 1, 3], 0x2d3a46, [0, 3.2, 5]);
  for (let k = 1; k <= 10; k++) { kit.box(train, [3, 2.8, 9], 0x6e4b3a, [0, 0.6, -k * 10]); kit.box(train, [2.6, 0.6, 8.4], 0x2b2b30, [0, 3.2, -k * 10]); }
  const trainZ = t => t < T0(3) + 1.2 ? -260 + t * 14 : -260 + (T0(3) + 1.2) * 14 + 7 * (1 - Math.exp(-(t - T0(3) - 1.2) * 2)) * 2;

  // ---------------- people & cars in the old town ----------------
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ g: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), lane: n % 2 ? 3 : -3, x0: n * 23, v: n % 2 ? -11 : 12 });
  const walkers = crowdInst(scene, kit, 70);
  const wk = Array.from({ length: 70 }, (_, n) => ({ x0: -60 + ((n * 37) % 180), z: [7.5, -7.5, 19, 25][n % 4], v: (n % 3 ? 1 : -1) * (1.3 + (n % 5) * 0.2) }));

  // shops along the road (north side) with shutters
  const shops = [];
  for (let k = 0; k < 5; k++) {
    const x = -48 + k * 15;
    kit.box(scene, [13, 8, 9], [0xe0b24a, 0xb2412f, 0xe9e0cc, 0x7d9bb0, 0xd98c3a][k], [x, 0, -16]);
    const r = new THREE.Mesh(GABLE, kit.mat(0x3d3f45)); r.scale.set(14, 4, 10); r.position.set(x, 8, -16); r.castShadow = true; scene.add(r);
    const win = kit.box(scene, [10, 3.2, 0.3], 0xffd27a, [x, 0.6, -11.4], { unique: true, emissive: 0xffb84a, emissiveIntensity: 0.8 });
    const sh = kit.box(scene, [10.4, 3.4, 0.3], 0x8d939b, [x, 0.5, -11.1], { center: false });
    kit.box(scene, [9, 0.9, 0.3], 0xf6f1e6, [x, 4.4, -11.4]);
    for (const dx of [-3.4, 0, 3.4]) kit.box(scene, [1.4, 1.6, 0.2], 0x2f3e4e, [x + dx, 5.5, -11.4]);
    shops.push({ win, sh, k });
  }
  const leavers = [];
  for (let n = 0; n < 18; n++) {
    const p = kit.person(scene, [0, 0, 0], 1);
    kit.box(p, [0.55, 0.45, 0.25], [0xc7392b, 0x2f5e8a, 0xe0b24a][n % 3], [0.45, 0.25, 0.1]);
    leavers.push({ p, x0: 30 - n * 3.2 + (n % 3), z: 5 + (n % 3) * 1.4 - (n % 2 ? 10.5 : 0) });
  }

  // ---------------- cross-section diorama ----------------
  const dg = new THREE.Group(); dg.position.copy(DG); scene.add(dg);
  kit.box(dg, [250, 2, 50], 0x4a4f57, [0, -2, 0]);
  const C = 5, NI = 46, NJ = 24, SURF = NJ * C;
  const oreX = dd => -52 + dd * 0.577, OREW = 9;
  const cells = [], rC = rng(5);
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ + 7; j++) {
    const x = -115 + (i + 0.5) * C, y = (j + 0.5) * C, dd = SURF - y;
    if (j >= NJ) { const prof = SURF + 36 - Math.abs(x + 82) * 0.9; if (x > -55 || y > prof) continue; }
    const ore = j < NJ && Math.abs(x - oreX(dd)) <= OREW, hw = x > oreX(dd) + OREW;
    let col = j >= NJ ? 0x8a8f98 : (ore ? 0x2c3038 : (hw ? 0xa08f7c : 0x8f8478));
    if (j === NJ - 1 || (j >= NJ && y > SURF + 36 - Math.abs(x + 82) * 0.9 - 5)) col = 0xf1f4f6;
    const sh = (rC() - 0.5) * 0.08; const c = new THREE.Color(col); c.offsetHSL(0, 0, sh);
    cells.push({ x, y, dd, ore, hw, e: x - (oreX(dd) + OREW), c, base: c.clone(), sgn: rC() < 0.5 ? -1 : 1, jr: rC() });
  }
  const cellMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(C * 0.96, C * 0.96, 30), kit.mat(0xffffff, { unique: true }), cells.length);
  cellMesh.castShadow = cellMesh.receiveShadow = true; dg.add(cellMesh);
  cells.forEach((c, k) => cellMesh.setColorAt(k, c.c));
  const rubble = new THREE.Color(0x7b6a5a), _o = new THREE.Object3D();
  // surface houses on top of the section
  const dHouses = [];
  for (let k = 0; k < 9; k++) {
    const x = -20 + k * 13.5;
    const g = woodenHouse(kit, { w: 8, d: 7, h: 5, wall: WOOD[k % WOOD.length], chimney: false }); g.scale.setScalar(0.85); g.position.set(x, SURF, 6); dg.add(g);
    dHouses.push({ g, x });
  }
  // mining level slot + loader + blasts
  const slot = kit.box(dg, [36, 3.4, 0.4], 0x15171b, [0, 0, 15.4], { center: true });
  const loader = kit.box(dg, [4, 2.2, 0.6], 0xf2b632, [0, 0, 15.8], { center: true });
  const blast = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 0), kit.mat(0xffa43a, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 1.5, transparent: true }));
  dg.add(blast);
  const depthRod = kit.rod(dg, [108, SURF, 16], [108, SURF - 1, 16], 0.6, 0xe8402f);
  const depthTick = kit.box(dg, [6, 0.8, 0.8], 0xe8402f, [108, 0, 16], { center: true });
  // pillars (6 segments each)
  const pillars = [];
  for (let k = 0; k < 5; k++) {
    const x = -30 + k * 11, segs = [];
    for (let s = 0; s < 8; s++) segs.push(kit.box(dg, [3.2, 9.6, 3.2], 0xb9bec4, [x, 0, 17.5], { center: true, unique: true }));
    pillars.push({ x, segs });
  }
  const boulders = [];
  for (let k = 0; k < 26; k++) boulders.push({ m: (() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + rC() * 1.6, 0), kit.mat(0x7b6a5a)); m.castShadow = true; dg.add(m); return m; })(), x: -40 + rC() * 60, d: rC(), sp: rC() });
  const md = t => lerp(22, 96, prog(t, T0(1) + 0.3, D(1) - 0.4, ease.inOut));   // mining depth (section units)

  // ---------------- cracks in the real ground ----------------
  const cracks = [], rK = rng(19);
  for (let c = 0; c < 9; c++) {
    let x = ZX0 - 6, z = -60 + c * 15 + (rK() - 0.5) * 6;
    while (x < -38) {
      const nx = x + 3 + rK() * 3, nz = z + (rK() - 0.5) * 5;
      const m = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(nx - x, nz - z) + 0.4, 0.08, 0.7 + rK() * 0.5), kit.mat(0x2a2420)); m.position.set((x + nx) / 2, 0.06, (z + nz) / 2); m.rotation.y = -Math.atan2(nz - z, nx - x); scene.add(m); m.visible = false;
      cracks.push({ m, x }); x = nx; z = nz;
    }
  }
  const sinkAt = x => clamp((ZX1 + 10 - x) / (ZX1 + 10 - ZX0)) * 2.6;

  // ---------------- the twist: arrow + route ----------------
  const arrow = new THREE.Group(); scene.add(arrow);
  kit.box(arrow, [60, 5, 7], 0xff6b3d, [0, -2.5, 0], { emissive: 0xff4a1a, emissiveIntensity: 0.25 });
  const head = new THREE.Mesh(new THREE.ConeGeometry(9, 16, 4), kit.mat(0xff6b3d, { emissive: 0xff4a1a, emissiveIntensity: 0.25 })); head.rotation.z = -Math.PI / 2; head.position.x = 38; head.castShadow = true; arrow.add(head);
  arrow.visible = false;
  const dashes = [];
  for (let x = 20; x < 430; x += 12) dashes.push(kit.box(scene, [7, 0.6, 2.2], 0xff6b3d, [x, 0.1, 0], { emissive: 0xff4a1a, emissiveIntensity: 0.4 }));
  dashes.forEach(d => (d.visible = false));

  // ---------------- new town ----------------
  const newB = [], rN = rng(23), NEWC = [0xd7c9b0, 0x9a5b3f, 0x3e4a57, 0xc96f4a, 0xe5e1d8, 0x6c8a9e];
  for (let x = 318; x < 505; x += 24) for (let z = -100; z < 105; z += 24) {
    const cx = x + rN() * 4, cz = z + rN() * 4;
    if (Math.abs(cz) < 17 || (cx > 405 && cx < 478 && cz < -6 && cz > -82) || Math.hypot(cx - HALL.x, cz - HALL.z) < 34 || Math.hypot(cx - MH2.x, cz - MH2.z) < 18 || Math.hypot(cx - HALL.x + 36, cz - HALL.z) < 12 || rN() > 0.85) continue;
    const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
    const w = 13 + rN() * 6, d = 11 + rN() * 5, h = 12 + rN() * 14, col = NEWC[Math.floor(rN() * NEWC.length)];
    kit.box(g, [w, h, d], col, [0, 0, 0]);
    for (let y = 2; y < h - 1.5; y += 3.2) kit.box(g, [w + 0.15, 1.3, d + 0.15], 0x2f3e4e, [0, y, 0], { roughness: 0.3 });
    kit.box(g, [w + 0.6, 0.6, d + 0.6], 0x4a4f57, [0, h, 0]);
    newB.push({ g, at: 0, d: Math.hypot(cx - 400, cz) });
  }
  newB.sort((a, b) => a.d - b.d).forEach((b, k) => (b.at = T0(10) + 0.2 + (k / newB.length) * (D(10) - 1.0)));
  // city hall (12-sided ring, glass band) + clock tower
  const hall = new THREE.Group(); hall.position.copy(HALL); scene.add(hall);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 18, 12, 1, true), kit.mat(0xd9c8a6, { side: THREE.DoubleSide })); ring.position.y = 9; ring.castShadow = true; hall.add(ring);
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(26.3, 26.3, 1.4, 12, 1, true), kit.mat(0x2f3e4e, { roughness: 0.3, side: THREE.DoubleSide })); b.position.y = 3 + k * 4; hall.add(b); }
  const cube = kit.box(hall, [18, 22, 18], 0xa7c7d9, [0, 0, 0], { roughness: 0.25, metalness: 0.2 });
  const clock = new THREE.Group(); clock.position.set(-36, 0, 0); hall.add(clock);
  for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) kit.rod(clock, [dx * 1.4, 0, dz * 1.4], [dx * 0.5, 30, dz * 0.5], 0.3, 0x5a6470);
  for (let y = 5; y < 30; y += 5) kit.box(clock, [4.6 - y * 0.08, 0.4, 4.6 - y * 0.08], 0x5a6470, [0, y, 0]);
  kit.box(clock, [2.6, 3, 2.6], 0xc7392b, [0, 30, 0]);
  const cranes = [kit.crane(scene, [345, -40], 46, 34), kit.crane(scene, [470, 70], 52, 38)];

  // ---------------- the moving wooden house ----------------
  const mh = woodenHouse(kit, { w: 11, d: 8, h: 6, wall: 0xb2412f }); scene.add(mh);
  const rig = truckTrailer(kit, 0x2f6fb3); scene.add(rig);
  const jacksH = []; for (const [dx, dz] of [[-4.5, -3], [4.5, -3], [-4.5, 3], [4.5, 3]]) jacksH.push(kit.box(scene, [1.2, 1, 1.2], 0xf2b632, [MH.x + dx, 0, MH.z + dz]));
  const HOUSE_V = 7.5;
  const rigX = t => {
    const a = T0(11) + 1.0, b = T0(11) + 2.6, c = T0(11) + 3.4;
    if (t < a) return 62; if (t < b) return lerp(62, MH.x + 9, ease.out(prog(t, a, b - a, ease.linear)));
    if (t < c) return MH.x + 9; return MH.x + 9 + HOUSE_V * (t - c) + 0.6 * HOUSE_V * Math.max(0, t - c - 1) ;
  };
  const houseLift = t => t < T0(11) + 0.2 ? 0 : prog(t, T0(11) + 0.2, 0.9, ease.out) * 1.9;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;

  // ---------------- the church + transport ----------------
  const ch = church(kit); scene.add(ch);
  const beams = new THREE.Group(); ch.add(beams);
  for (const x of [-16, -8, 0, 8, 16]) kit.box(beams, [1.4, 1.4, 44], 0x3b4148, [x, -1.4, 0]);
  for (const z of [-10, 10]) kit.box(beams, [44, 1.0, 1.6], 0x3b4148, [0, -2.4, z]);
  beams.visible = false;
  const jacks = []; for (const x of [-16, 0, 16]) for (const z of [-21, 21]) jacks.push(kit.box(scene, [2, 1, 2], 0xf2b632, [0, 0, 0]));
  const trains = [spmt(kit, 36), spmt(kit, 36)]; trains.forEach(g => scene.add(g));
  const foundation = kit.box(scene, [44, 0.8, 44], 0x9aa1a8, [NC.x, 0, NC.z]);
  const CH_LIFT = 3.4;                // beams sit on SPMT decks (deck top ≈ 1.6) -> church base y = 3.4
  const chPos = t => {
    if (t < T0(15)) return [OC.x, 0, OC.z];
    if (t < T0(16)) return [OC.x, CH_LIFT * prog(t, T0(15) + 0.2, 1.6, ease.inOut), OC.z];
    if (t < T0(17)) { const k1 = prog(t, T0(16), 1.4, ease.inOut), k2 = prog(t, T0(16) + 1.4, D(16) - 1.4 + 0.12, ease.linear); return [lerp(OC.x, 210, k2), CH_LIFT, lerp(OC.z, 0, k1)]; }
    if (t < T0(18)) return [210 + (t - T0(17)) * 0.45, CH_LIFT, 0];
    if (t < T0(19)) { const k1 = prog(t, T0(18), 1.9, ease.inOut), k2 = prog(t, T0(18) + 1.9, 1.1, ease.inOut); return [NC.x, lerp(CH_LIFT, 0.8, k2), lerp(-8, NC.z, k1)]; }
    return [NC.x, 0.8, NC.z];
  };
  const trainOff = t => t < T0(15) ? 80 : lerp(70, 0, prog(t, T0(15) + 1.6, 2.4, ease.out)) + (t > T0(18) + 3.1 ? (t - T0(18) - 3.1) * 14 : 0);

  // spectators along the route + at the new site
  const fans = crowdInst(scene, kit, 360);
  const fanPos = []; const rF = rng(41);
  for (let n = 0; n < 360; n++) {
    if (n < 280) { const x = 90 + rF() * 230, side = n % 2 ? 1 : -1; fanPos.push([x, side * (25 + rF() * 9)]); }
    else fanPos.push([NC.x - 40 + rF() * 80, NC.z + 34 + rF() * 12 * (n % 2 ? 1 : -1) - 6]);
  }
  const walker = kit.person(scene, [0, 0, 0], 1); walker.visible = false;
  kit.box(walker, [0.5, 0.5, 0.5], 0xc7392b, [0, 1.0, -0.35]);   // backpack

  // ---------------- overlays ----------------
  const guarded = [];
  const L = (text, pos, h, opts) => { const s = kit.label(scene, text, pos, h, opts); s.userData.anchor = new THREE.Vector3(...pos); s.visible = false; guarded.push(s); return s; };
  const B = (text, pos, h) => { const s = kit.bubble(scene, text, pos, h); s.userData.anchor = new THREE.Vector3(...pos); s.visible = false; guarded.push(s); return s; };
  const lblDepth = L('> 1 KM DOWN', [DG.x + 82, 70, DG.z + 18], 9);
  dg.updateMatrixWorld();
  const lblStop = L('PLAN A: STOP MINING', [HF.x + 8, HFH + 4, HF.z + 6], 5);
  const bubJobs = B('No jobs left…', [0, 0, 0], 2.6);
  const lblPill = L('PLAN B: PILLARS', [DG.x - 10, SURF + 26, DG.z + 18], 9);
  const lbl3 = L('≈ 3 KM EAST', [190, 30, 0], 26);
  const lblNew = L('NEW CITY CENTRE', [400, 46, 10], 9);
  const bubL = B('LEFT!', [0, 0, 0], 1.6), bubR = B('NO, RIGHT!', [0, 0, 0], 1.6);
  const dim = new THREE.Group(); scene.add(dim);
  kit.rod(dim, [OC.x - 20, 1.2, OC.z + 27], [OC.x + 20, 1.2, OC.z + 27], 0.35, 0xe8402f);
  for (const e of [-20, 20]) kit.box(dim, [0.6, 3, 0.6], 0xe8402f, [OC.x + e, 0, OC.z + 27]);
  dim.visible = false;
  const lbl40 = L('40 m', [OC.x, 6, OC.z + 30], 4.5);
  const lbl670 = L('≈ 670 t', [OC.x, 52, OC.z], 9);
  const lblAx = L('2 × 28 AXLE LINES', [OC.x + 20, 10, OC.z + 30], 3.2);
  const lbl5 = L('5 KM IN ONE PIECE', [0, 0, 0], 8);
  const lblSpd = L('0.5 KM/H', [0, 0, 0], 2.6);
  const lblDay = liveLabel(scene, [0, 0, 0], 2.6, { maxChars: 6 }); lblDay.userData.anchor = new THREE.Vector3(); lblDay.visible = false; guarded.push(lblDay);
  const bubNext = B('Next?', [0, 0, 0], 3.0);
  // camera-anchored title card (kept above the caption band)
  const title = kit.label(scene, 'KIRUNA', [0, 0, 0], 2.2); title.userData.hud = [0, 0.66, 20]; title.visible = false; guarded.unshift(title);
  const sub = kit.label(scene, 'The town that moves · Sweden', [0, 0, 0], 1.15); sub.userData.hud = [0, 0.43, 20]; sub.visible = false; guarded.unshift(sub);
  const lblLine = L('MOVED AUG 2025, FULLY INTACT', [NC.x, 50, NC.z], 4.5);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * golden, sun.position.y, z + 140); };
  let golden = 0;
  const sun0 = sun.intensity;

  // ---------------- timeline ----------------
  on(t => {
    golden = prog(t, T0(19) - 0.3, 1.6); setGolden(golden);
    const inDio = (t >= T0(1) && t < T0(2)) || (t >= T0(5) && t < T0(8));
    if (inDio) focusSun(DG.x, DG.z);
    else if (t >= T0(2) && t < T0(3)) focusSun(-90, 0);
    else if (t >= T0(3) && t < T0(4)) focusSun(-190, 0);
    else if (t >= T0(10) && t < T0(11)) focusSun(400, 0);
    else if (t >= T0(16) && t < T0(18)) { const p = chPos(t); focusSun(p[0], p[2]); }
    else if (t >= T0(18)) focusSun(NC.x - 20, 0);
    else if (t >= T0(11) && t < T0(13)) focusSun(rigX(t) - 9, MH.z);
    else focusSun(20, 0);

    // traffic + walkers (old town)
    cars.forEach((c, n) => { const x = -120 + ((((c.x0 + c.v * t) % 260) + 260) % 260); c.g.position.set(x, 0, c.lane); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; c.g.visible = t < T0(8) || t > T0(19); });
    wk.forEach((w, n) => { const x = -60 + ((((w.x0 + 60) + w.v * t) % 190) + 190) % 190; walkers.set(n, x, Math.abs(Math.sin(t * 8 + n)) * 0.12, w.z + (n % 2) * 0.6, t < T0(11) + 0.0 || w.z < 15 ? 1 : 0); });
    walkers.done();

    // ore train + headframe wheel + lights (S3: stop mining)
    train.position.set(RX, 0, trainZ(t));
    const stop = prog(t, T0(3) + 1.0, 1.4, ease.out), off = t >= T0(3) + 1.6 && t < T0(5);
    wheel.rotation.z = -(t < T0(3) + 1.0 ? t * 3 : (T0(3) + 1.0) * 3 + (1 - Math.exp(-(t - T0(3) - 1.0) * 1.5)) * 2);
    lights.forEach((m, k) => (m.material.emissiveIntensity = off && t > T0(3) + 1.6 + (k % 7) * 0.08 ? 0 : 0.9));
    show(lblStop, t, T0(3) + 0.3, T0(4));

    // S4: shutters drop, people leave with suitcases
    shops.forEach(s => { const k = prog(t, T0(4) + 0.6 + s.k * 0.35, 0.5, ease.in); const down = t >= T0(4) && t < T0(8) ? k : 0; s.sh.scale.y = Math.max(0.01, down); s.sh.position.y = 0.5 + 3.4 * (1 - down); s.win.material.emissiveIntensity = 0.8 * (1 - down); });
    leavers.forEach((l, n) => { const on4 = t >= T0(4) - 0.2 && t < T0(5); l.p.visible = on4; if (on4) { l.p.position.set(l.x0 - (t - T0(4)) * (2.6 + (n % 4) * 0.25), Math.abs(Math.sin(t * 9 + n)) * 0.12, l.z); l.p.rotation.y = Math.PI; } });
    const L0 = leavers[10].p.position; bubJobs.userData.anchor.set(L0.x, 2.4, L0.z); show(bubJobs, t, T0(4) + 0.9, T0(5));

    // S2: cracks + sinking strip + tilting edge houses
    const cr = prog(t, T0(2) + 0.2, D(2) - 0.4, ease.linear);
    const crFront = ZX0 - 6 + cr * 110;
    cracks.forEach(c => (c.m.visible = t >= T0(2) && c.x < crFront));
    const sink = prog(t, T0(2) + 0.6, D(2), ease.inOut);
    tiles.forEach(tl => { const s = sinkAt(tl.x) * sink * (0.7 + 0.6 * tl.j); tl.m.position.y = -0.6 - s; tl.m.rotation.set(tl.rx * sink * 3, 0, tl.rz * sink * 3); });
    edge.forEach((g, k) => { const s = prog(t, T0(2) + 2.2 + k * 0.4, 1.6, ease.inOut); g.rotation.z = s * (0.07 + k * 0.012); g.rotation.x = s * 0.03 * (k % 2 ? 1 : -1); g.position.y = -s * 0.6; });

    // diorama: mining + caving + pillars
    if (inDio || t < T0(2) + 0.1) {
      const m = md(t), fallK = 1 + 0.9 * prog(t, T0(7), D(7), ease.in);
      cells.forEach((c, k) => {
        let x = c.x, y = c.y, rz = 0, s = 1;
        const col = c.c.copy(c.base);
        if (c.ore && c.dd < m) { s = 0.001; }
        else if (c.hw && c.dd < m + 4) {
          const cap = 6 + (m - c.dd) * 0.5;
          if (c.e < cap) {
            const f = clamp((m - c.dd) / 26) * (1 - c.e / cap) * fallK;
            x -= f * (4 + c.jr * 4); y -= f * (6 + c.jr * 5); rz = f * 0.5 * c.sgn;
            col.lerp(rubble, clamp(f * 1.4));
          }
        }
        _o.position.set(x, y, 0); _o.rotation.set(0, 0, rz); _o.scale.setScalar(s); _o.updateMatrix(); cellMesh.setMatrixAt(k, _o.matrix); cellMesh.setColorAt(k, col);
      });
      cellMesh.instanceMatrix.needsUpdate = true; cellMesh.instanceColor.needsUpdate = true;
      dHouses.forEach(h => {
        const e = h.x - (oreX(0) + OREW), cap = 6 + m * 0.5;
        const f = e < cap ? clamp(m / 26) * (1 - e / cap) * fallK : 0;
        h.g.position.set(h.x - f * 5, SURF - f * 9, 6); h.g.rotation.z = f * 0.35;
      });
      const ly = SURF - m - 1, lx = oreX(m) + 2;
      slot.position.set(lx + 6, ly, 15.4);
      loader.position.set(lx + 6 + Math.sin(t * 2.2) * 14, ly - 0.4, 15.8);
      const bp = (t * 1.6) % 1; blast.position.set(lx, ly + 1, 16); blast.scale.setScalar(0.4 + bp * 1.6); blast.material.opacity = 1 - bp; blast.visible = t < T0(2);
      depthRod.scale.y = m;
      depthTick.position.set(108, SURF - m, 16);
      // pillars: grow (S5), buckle (S6), crumble (S7)
      pillars.forEach((p, k) => p.segs.forEach((sg, s) => {
        const yb = SURF - m + 4.8 + s * 9.6 * (m / 78), grow = prog(t, T0(5) + 0.4 + k * 0.15 + s * 0.08, 0.35, ease.out);
        sg.visible = t >= T0(5) && t < T0(8) && grow > 0.01 && yb < SURF;
        const buck = prog(t, T0(6), 0.6, ease.out), fall = Math.max(0, t - T0(7) - 0.2 - ((7 - s) * 0.07));
        sg.scale.set(1, Math.max(0.01, grow) * (m / 78), 1);
        sg.position.set(p.x + Math.sin(s * 1.3 + k) * buck * 1.2 + fall * (s % 2 ? 2 : -2), yb - 4.8 * (1 - grow) - 4.9 * fall * fall, 17.5);
        sg.rotation.z = buck * 0.12 * Math.sin(s + k) + fall * 1.5 * (s % 2 ? 1 : -1);
        sg.material.color.setHex(t >= T0(6) ? 0xc98b7a : 0xb9bec4);
      }));
      boulders.forEach(b => { const tt = t - T0(7) - b.d * 1.2; b.m.visible = t >= T0(7) && t < T0(8) && tt > 0; const y = SURF + 8 - 30 * tt * tt * (0.6 + b.sp * 0.6); b.m.position.set(b.x, Math.max(SURF - m + 3, y), 19); b.m.rotation.set(tt * 3, tt * 2, 0); });
    }
    lblDepth.userData.anchor.set(DG.x + 82, SURF - md(t) * 0.5, DG.z + 18);
    show(lblDepth, t, T0(1) + 1.6, T0(2));
    show(lblPill, t, T0(5) + 0.3, T0(6) + 0.2);

    // S8–S9 arrow + route
    arrow.visible = t >= T0(8) && t < T0(10);
    if (arrow.visible) { const k = prog(t, T0(8), 0.6, ease.back); arrow.position.set(lerp(-10, 80, prog(t, T0(8), D(8) + D(9), ease.inOut)), 38 + Math.sin(t * 4) * 1.5, -30); arrow.scale.setScalar(Math.max(0.01, k)); }
    dashes.forEach((d, n) => { d.visible = t >= T0(9) + 0.2 + n * 0.08 && t < T0(10); });
    show(lbl3, t, T0(9) + 1.4, T0(10));

    // S10 new town rises (and stays)
    newB.forEach(b => { const k = t < T0(10) ? 0 : prog(t, b.at, 0.9, ease.out); b.g.visible = k > 0.01; b.g.scale.set(1, Math.max(0.01, k), 1); });
    const hk = t < T0(10) ? 0 : prog(t, T0(10) + 0.4, 1.4, ease.out); hall.visible = hk > 0.01; hall.scale.set(1, Math.max(0.01, hk), 1);
    cranes.forEach((c, k) => { c.group.visible = t >= T0(10) && t < T0(11); if (c.group.visible) c.aim(c.group.position.x + Math.cos(t * 0.9 + k * 2) * 26, 20 + Math.sin(t * 2 + k) * 6, c.group.position.z + Math.sin(t * 0.9 + k * 2) * 26); });
    show(lblNew, t, T0(10) + 0.5, T0(11));

    // S11–S12 the wooden house drive
    const rx = rigX(t), onRig = t >= T0(11) + 2.6;
    rig.position.set(rx, 0, MH.z); rig.visible = t >= T0(11) - 0.1 && t < T0(13);
    const hl = houseLift(t);
    if (t < T0(11)) mh.position.set(MH.x, 0, MH.z);
    else if (!onRig) mh.position.set(MH.x, hl, MH.z);
    else mh.position.set(rx - 9, 1.9 + Math.sin(t * 9) * 0.03, MH.z);
    if (t >= T0(13)) mh.position.set(MH2.x, 0, MH2.z);   // later: settled in the new town
    mh.rotation.z = onRig && t < T0(13) ? Math.sin(t * 3) * 0.008 : 0;
    jacksH.forEach(j => { j.visible = t >= T0(11) && t < T0(11) + 3.4; j.scale.y = Math.max(0.01, hl); });

    // Gus (S12 on the chimney; S20 on the church)
    let gOn = false;
    const cTop = mh.userData.chimneyTop.clone().add(mh.position);
    if (t >= T0(12) - 0.2 && t < T0(13)) {
      gOn = true; const k = prog(t, T0(12) - 0.2, 1.0, ease.out);
      gus.position.set(cTop.x + lerp(-14, 0, k), cTop.y + lerp(9, 0, k), cTop.z + lerp(10, 0, k));
      gus.rotation.y = 0.15 + (t > T0(12) + 2.2 ? Math.sin(t * 6) * 0.5 : 0); gus.userData.flap(t, k < 0.98 || (t > T0(12) + 1.1 && t < T0(12) + 1.5) || (t > T0(12) + 2.4 && t < T0(12) + 2.9));
      gus.rotation.z = t > T0(12) + 1 ? Math.sin(t * 10) * 0.08 : 0;
    } else if (t >= T0(20) - 0.1) {
      gOn = true; const k = prog(t, T0(20) - 0.1, 1.2, ease.out);
      const perch = V(NC.x + 10, 0.8 + 30.2, NC.z);
      gus.position.set(perch.x + lerp(-18, 0, k), perch.y + lerp(12, 0, k), perch.z + lerp(14, 0, k)); gus.rotation.y = 0.6 + (k > 0.98 ? Math.sin(t * 3) * 0.3 : 0); gus.rotation.z = 0; gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    bubL.userData.anchor.set(cTop.x + 0.4, cTop.y + 1.6, cTop.z); bubR.userData.anchor.copy(bubL.userData.anchor);
    show(bubL, t, T0(12) + 1.0, T0(12) + 2.3); show(bubR, t, T0(12) + 2.4, T0(13));
    bubNext.userData.anchor.set(NC.x + 10.4, 0.8 + 33.2, NC.z); show(bubNext, t, T0(20) + 1.2, 1e9);

    // church + jacks + SPMTs
    const [cx, cy, cz] = chPos(t); ch.position.set(cx, cy, cz);
    beams.visible = t >= T0(15);
    jacks.forEach((j, n) => { const x = [-16, 0, 16][n % 3], z = n < 3 ? -21 : 21; j.position.set(cx + x, 0, cz + z); j.visible = t >= T0(15) && t < T0(16); j.scale.y = Math.max(0.01, cy - 2.2); });
    const to = trainOff(t);
    trains.forEach((g, k) => { g.position.set(cx + to, 0, cz + (k ? 10 : -10)); g.visible = t >= T0(15) && t < T0(19); });
    foundation.visible = t >= T0(17);
    show(lbl40, t, T0(14) + 1.0, T0(15)); dim.visible = t >= T0(14) + 0.6 && t < T0(15); if (dim.visible) dim.scale.set(1, 1, 1); lbl40.userData.anchor.set(OC.x, 5, OC.z + 30);
    show(lbl670, t, T0(14) + 2.4, T0(15));
    show(lblAx, t, T0(15) + 3.0, T0(16));
    lbl5.userData.anchor.set(cx, 58, cz); show(lbl5, t, T0(16) + 1.6, T0(17));

    // spectators
    fanPos.forEach(([x, z], n) => fans.set(n, x, Math.abs(Math.sin(t * 6 + n * 1.7)) * 0.25, z, t >= T0(16) || (n >= 280 && t >= T0(18)) ? 1 : 0));
    fans.done();

    // S17: walker overtakes the church
    walker.visible = t >= T0(17) && t < T0(18);
    if (walker.visible) { walker.position.set(cx - 26 + (t - T0(17)) * 4.2, Math.abs(Math.sin(t * 8)) * 0.1, 23); walker.rotation.y = 0; }
    const wp0 = walker.position; lblSpd.userData.anchor.set(cx - 6, 14, 12); show(lblSpd, t, T0(17) + 0.4, T0(18));
    lblDay.userData.anchor.set(cx - 6, 17.5, 12); lblDay.userData.set(t < T0(17) + 2.9 ? 'DAY 1' : 'DAY 2'); show(lblDay, t, T0(17) + 1.0, T0(18));
    if (lblDay.visible && t > T0(17) + 2.9) pop(lblDay, t, T0(17) + 2.9);
    // a quick "night" dip between day 1 and day 2
    const night = Math.sin(clamp((t - (T0(17) + 2.2)) / 1.2) * Math.PI);
    sun.intensity = sun0 * (1 - 0.75 * night); hemi.intensity = (1.5 - 0.5 * golden) * (1 - 0.55 * night);

    show(lblLine, t, T0(18) + 0.4, T0(19));
    show(title, t, T0(19) + 0.5, T0(20)); show(sub, t, T0(19) + 1.0, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  ch.position.copy(OC); mh.position.copy(MH);
  const occ = []; [town, ch, mh, ...edge, ind].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  scene.updateMatrixWorld(true);
  const clear = (pos, look) => { const p = [...pos]; for (let k = 0; k < 12 && !kit.isClear(occ, p, look, 1); k++) p[1] += 3; if (p[1] !== pos[1]) console.error('raised', pos.join(','), '->', p[1], 'hit', (()=>{const r=new THREE.Raycaster(new THREE.Vector3(...pos), new THREE.Vector3(...look).sub(new THREE.Vector3(...pos)).normalize()); const h=r.intersectObjects(occ,false)[0]; return h? h.object.type+' '+h.point.toArray().map(Math.round).join(','):'none';})()); return p; };
  const shot = (t0, from, fl, to, tl, o = {}) => dir.add({ t0, from: { pos: o.raw ? from : clear(from, fl), look: fl }, to: { pos: o.raw ? to : clear(to, tl), look: tl }, ...o });
  const dx = DG.x, dz = DG.z;
  // S0 hook: fly west down the main road toward the mine, low between houses and traffic
  shot(0, [100, 3.6, 7.5], [10, 5, -4], [-18, 7.5, 5], [-160, 22, -6], { ease: ease.linear, push: 0.05, drift: 0.35 });
  // S1 section: mining goes deeper, rock caves in
  shot(T0(1), [dx + 70, 118, dz + 200], [dx + 10, 70, dz], [dx + 20, 92, dz + 150], [dx - 2, 64, dz], { push: 0.08 });
  // S2 cracks race toward town
  shot(T0(2), [-160, 16, 46], [-115, 0, 4], [-74, 9, 34], [-52, 2, 0], { push: 0.05, drift: 0.2 });
  // S3 mine stops
  shot(T0(3), [-140, 10, 60], [-195, 26, 12], [-160, 34, 44], [-200, 40, 0], { push: 0.06 });
  // S4 people leave, shutters drop
  shot(T0(4), [48, 3.2, 14], [10, 2.5, -6], [-4, 4.2, 13], [-40, 3, -5], { push: 0.04, drift: 0.12 });
  // S5–S7 pillars in the section
  shot(T0(5), [dx + 80, 110, dz + 130], [dx - 10, 72, dz], [dx - 40, 96, dz + 88], [dx - 12, 76, dz], { push: 0.08, drift: 0.2 });
  // S8–S9 twist: arrow, then the route east
  shot(T0(8), [-90, 62, 120], [60, 10, -10], [40, 48, 118], [230, 0, -10], { push: 0.05, drift: 0.15 });
  // S10 new centre rises
  dir.add({ t0: T0(10), orbit: { center: [405, 0, 10], radius: 105, radius2: 72, height: 46, height2: 30, a0: 0.2, a1: 1.2, lookY: 14 }, push: 0 });
  // S11 house jacked + trailer + drive (follow)
  dir.follow(T0(11), (t, u) => { const p = mh.position; const a = lerp(0.95, -0.25, u), r = lerp(28, 15, u); return { pos: [p.x + Math.cos(a) * r, 13 - u * 6, p.z + Math.sin(a) * r * 0.45], look: [p.x + 1, 3.5, p.z] }; });
  // S12 Gus on the chimney (follow close)
  dir.follow(T0(12), (t, u) => { const p = mh.position, c = mh.userData.chimneyTop; const a = lerp(0.9, 0.2, u); return { pos: [p.x + c.x + Math.sin(a) * 9, p.y + c.y + 2.2, p.z + c.z + Math.cos(a) * 9], look: [p.x + c.x, p.y + c.y + 0.6, p.z + c.z] }; });
  // S13–S14 the church
  shot(T0(13), [OC.x - 40, 4, OC.z + 70], [OC.x, 20, OC.z], [OC.x + 42, 22, OC.z + 74], [OC.x, 16, OC.z], { push: 0.06, drift: 0.2, raw: true });
  // S15 jacks + SPMTs rolling in (low, near the wheels)
  shot(T0(15), [OC.x + 70, 3, OC.z + 40], [OC.x + 10, 3, OC.z + 4], [OC.x + 34, 4.5, OC.z + 34], [OC.x - 4, 4, OC.z], { push: 0.05, drift: 0.15, raw: true });
  // S16 convoy past the crowd (follow)
  dir.follow(T0(16), (t, u) => { const [x, y, z] = chPos(t); return { pos: [x + 70 - u * 20, 26 - u * 8, z + 78 - u * 10], look: [x, 14, z] }; });
  // S17 walker overtakes (low follow)
  dir.follow(T0(17), (t, u) => { const [x, , z] = chPos(t); return { pos: [x - 30 + u * 22, 3.2 + u * 1.5, 40 - u * 4], look: [x - 16 + u * 20, 6, 12] }; });
  // S18 settles at the new site
  shot(T0(18), [NC.x + 60, 26, NC.z + 80], [NC.x, 14, NC.z], [NC.x + 18, 14, NC.z + 64], [NC.x, 14, NC.z], { push: 0.06, drift: 0.25 });
  // S19 golden-hour hero orbit
  dir.add({ t0: T0(19), orbit: { center: [NC.x - 20, 0, NC.z + 10], radius: 140, radius2: 92, height: 60, height2: 34, a0: 0.9, a1: -0.1, lookY: 16 }, push: 0 });
  // S20 Gus on the church roof, moving last shot
  dir.follow(T0(20), (t, u) => { const p = [NC.x + 10, 0.8 + 30.2, NC.z]; const a = lerp(-1.25, 0.85, u), r = lerp(22, 9, u); return { pos: [p[0] + Math.cos(a) * r, p[1] + 6 - u * 4.6, p[2] + Math.sin(a) * r], look: [p[0] - 1, p[1] + 0.8, p[2]] }; });

  // after the camera is placed: snow + overlay guard
  const fx = snow(scene, 1500, 64);
  const guard = overlayGuard(camera, guarded);
  dir.after.push(t => fx.update(t, camera, (t >= T0(1) && t < T0(2)) || (t >= T0(5) && t < T0(8)) || (t >= T0(8) && t < T0(11)) || (t >= T0(19) && t < T0(20)) ? 2.2 : (t >= T0(20) || (t >= T0(11) && t < T0(12))) ? 0.7 : 1), guard);

  // punch-zooms
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(6), T0(8), T0(13), at(/^3$/), at(/^40/), at(/^670/), at(/^28/), at(/^5$/), at(/^10$/), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.6, T0(3) + 0.3, T0(5) + 0.3, T0(9) + 1.4, T0(10) + 0.5, T0(12) + 1.0, T0(12) + 2.4, T0(14) + 1.0, T0(14) + 2.4, T0(15) + 3.0, T0(16) + 1.6, T0(17) + 0.4, T0(19) + 0.5, T0(20) + 1.2].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 0.3, type: 'thud' }, { t: T0(8), type: 'ding' }, { t: T0(18) + 3.0, type: 'thud' }, { t: T0(11) + 2.6, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`kiruna: ${WL.length} old houses, ${newB.length} new blocks, ${cells.length} section cells`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
