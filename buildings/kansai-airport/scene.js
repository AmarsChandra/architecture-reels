// Kansai International Airport — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, jet, house, G, TL, MB, zc, zl, za, zAt, roofY, wingK, shellGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ======================= world =======================
  const sea = kit.water(scene, [5000, 5000], [0, -0.8, 0]);
  const MZ = -470;                                   // mainland airport line
  kit.plane(scene, [5000, 1700], P.ground, [0, 0.02, -380 - 850]);        // mainland (shore at z = -380)
  kit.box(scene, [5000, 1.6, 6], 0xbfb8aa, [0, -0.8, -382]);               // shore edge
  kit.city(scene, [-700, -1100, 700, -600], { seed: 21, minH: 10, maxH: 90, cell: 30, fill: 0.7 });
  const rH = rng(9);
  const winMats = [0, 1, 2].map(n => kit.mat(0x5d7a92, { unique: true, emissive: 0xffd27a, emissiveIntensity: 0 }));
  const houses = [];
  const houseColors = [0xf1ece2, 0xe8dcc6, 0xd9e2e6, 0xf3e3d3, 0xe5e9dc];
  for (const rowZ of [-438, -424, -410, -398, -505, -520, -535, -550]) {
    for (let x = -230; x <= 230; x += 13) {
      if (rowZ === -505 && x > -95 && x < 40) continue;                    // room for terminal + tower
      const w = 7 + rH() * 3, d = 6 + rH() * 2, h = 4 + rH() * 3;
      const hs = house(kit, scene, [x + (rH() - 0.5) * 3, rowZ], w, d, h, houseColors[Math.floor(rH() * 5)], winMats[Math.floor(rH() * 3)]);
      if (rowZ < -500) hs.rotation.y = Math.PI;
      houses.push(hs); hs.userData.x0 = hs.position.x;
      if (rowZ !== -438 && rowZ !== -424 && rH() < 0.35) kit.tree(scene, [x + 6, 0, rowZ + (rowZ < -500 ? -6 : 6)], 1 + rH() * 0.6);
    }
  }
  for (let x = -240; x <= 240; x += 80) kit.box(scene, [70, 0.12, 6], 0x6b7178, [x, 0.02, -431]);     // street
  const streetCars = [];
  for (let n = 0; n < 8; n++) streetCars.push(kit.car(scene, [0, 0, n % 2 ? -429.5 : -432.5], P.cars[n % 7], n % 2 ? Math.PI : 0));
  on(t => streetCars.forEach((c, n) => { const v = (n % 2 ? -1 : 1) * (9 + n); c.position.x = -240 + (((n * 63 + v * t) % 480) + 480) % 480; }));

  // ---------- the naive airport (lands in S1, flies out to sea in S4) ----------
  const naive = new THREE.Group(); scene.add(naive); naive.position.set(0, 0, MZ);
  const runwayN = kit.box(naive, [380, 0.3, 26], 0x4a4f55, [0, 0, 0]);
  for (let x = -180; x <= 180; x += 16) kit.box(naive, [8, 0.32, 0.9], 0xffffff, [x, 0.02, 0]);
  const termN = new THREE.Group(); naive.add(termN);
  kit.box(termN, [56, 9, 14], 0xdfe3e7, [-62, 0, -35]);
  kit.box(termN, [56.2, 2, 14.2], 0x8fb8d6, [-62, 4, -35], { roughness: 0.3 });
  const towerN = new THREE.Group(); naive.add(towerN); towerN.position.set(5, 0, -35);
  kit.box(towerN, [3, 22, 3], 0xe6e6e2, [0, 0, 0]); kit.box(towerN, [7, 4, 7], 0x6d9ec2, [0, 22, 0], { roughness: 0.3 }); kit.box(towerN, [8, 0.8, 8], 0xf0f0ee, [0, 26, 0]);
  const rwGroup = new THREE.Group(); naive.add(rwGroup); naive.children.filter(o => o !== termN && o !== towerN && o !== rwGroup).forEach(o => rwGroup.add(o));
  const naiveParts = [rwGroup, termN, towerN]; void runwayN;
  const jetN = jet(kit, naive, 0.55, 0xd8453a);                         // the plane that taxis + takes off
  const hookJet = jet(kit, scene, 0.9, 0x2f6fd0);                      // S0 low pass
  const bubblesN = [kit.bubble(scene, 'Not again!', [0, 0, 0], 5), kit.bubble(scene, 'ZZZ… WHAT?!', [0, 0, 0], 5)];
  bubblesN.forEach(b => (b.visible = false));
  const lbl5 = kit.label(scene, '5 KM OUT TO SEA', [0, 0, 0], 14); lbl5.visible = false;

  // ======================= the cutaway diorama (S5-S9) =======================
  const DX = 900, DZ = 300, dio = new THREE.Group(); dio.position.set(DX, 0, DZ); scene.add(dio);
  const CL = 24, WY = CL + 1, WT = 18, WD = 30;                       // clay thickness, water bottom y, water depth, tank depth
  kit.box(dio, [116, 1.8, 36], 0x4b4f55, [0, -0.8, 0]);                // plinth
  kit.box(dio, [104, 1, WD], 0x6d6256, [0, 0, 0]);                     // bedrock
  const clayMat = kit.mat(0x9a7a5a, { unique: true });
  const clayL = kit.box(dio, [26, CL, WD], 0, [-39, 1, 0], { material: clayMat });
  const clayR = kit.box(dio, [26, CL, WD], 0, [39, 1, 0], { material: clayMat });
  const clayC = kit.box(dio, [52, CL, WD], 0, [0, 1, 0], { material: clayMat });
  [clayL, clayR, clayC].forEach(c => { c.geometry.translate(0, CL / 2, 0); c.position.y = 1; });   // pivot at the bottom
  const strata = [];
  for (const y of [6, 12, 18]) strata.push(kit.box(dio, [104.2, 0.5, WD + 0.2], 0x86684b, [0, y, 0]));
  const waterMat = kit.mat(0x4fa3d1, { unique: true, transparent: true, opacity: 0.5, roughness: 0.2 });
  waterMat.depthWrite = false;
  const water = kit.box(dio, [104, WT, WD], 0, [0, WY, 0], { material: waterMat }); water.geometry.translate(0, WT / 2, 0); water.position.y = WY; water.castShadow = false;
  const waterTop = kit.box(dio, [104, 0.2, WD], 0x7cc0e2, [0, WY + WT, 0], { roughness: 0.25, unique: true }); waterTop.castShadow = false;
  for (const sx of [-52, 52]) for (const sz of [-WD / 2, WD / 2]) kit.box(dio, [0.5, WT + CL + 6, 0.5], 0xe8eef2, [sx, 0, sz]);   // glass frame posts
  const dimRod = kit.rod(dio, [-50, WY, WD / 2 + 1], [-50, WY + WT, WD / 2 + 1], 0.35, 0xff6b3d);
  const lbl18 = kit.label(dio, '18 m', [-44, WY + WT / 2, WD / 2 + 2], 5.5, { depthTest: false }); lbl18.visible = false;
  const lblClay = kit.label(dio, 'SOFT CLAY', [-10, 13, WD / 2 + 2], 5, { depthTest: false }); lblClay.visible = false;
  // sand drains on the cut face
  const drains = [];
  for (let x = -24; x <= 24; x += 4) drains.push(kit.rod(dio, [x, WY, WD / 2 + 0.3], [x, 4, WD / 2 + 0.3], 0.55, 0xeedfa8));
  drains.forEach(d => (d.visible = false));
  const rP = rng(77);
  for (let n = 0; n < 90; n++) { const b = kit.box(dio, [0.8 + rP() * 1.6, 0.5 + rP() * 0.9, 0.4], [0x6f5640, 0x8a6a4c, 0xb39a78, 0x5a4636][n % 4], [-50 + rP() * 100, 1.5 + rP() * (CL - 3), WD / 2 + 0.15], { center: true }); b.rotation.z = rP() * 3; }
  const fish = [];
  for (let n = 0; n < 40; n++) { const f = new THREE.Group(); kit.box(f, [3, 1.4, 0.8], [0xff8a3d, 0xffd34a, 0xf4f4f2][n % 3], [0, 0, 0], { center: true }); const tl = kit.box(f, [1.2, 1.4, 0.3], [0xff8a3d, 0xffd34a, 0xf4f4f2][n % 3], [-1.9, 0, 0], { center: true }); f.userData.tail = tl; dio.add(f); fish.push(f); }
  const bubbles = [];
  for (let n = 0; n < 56; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), kit.mat(0xffffff, { transparent: true, opacity: 0.85 })); m.visible = false; dio.add(m); bubbles.push(m); }
  // fill (pivot at bottom) + barges + falling rocks
  const fillH = WT + 4;
  const fill = kit.box(dio, [50, fillH, WD - 2], 0xc9b48e, [0, WY, 0]); fill.geometry.translate(0, fillH / 2, 0); fill.position.y = WY;
  const fillTop = new THREE.Group(); dio.add(fillTop);
  kit.box(fillTop, [50, 0.4, WD - 2], 0xbdbdb6, [0, 0, 0]);
  kit.box(fillTop, [44, 0.45, 4], 0x4a4f55, [0, 0, 6]);
  const miniT = kit.box(fillTop, [20, 2.4, 6], 0xe0e5ea, [0, 0, -5]);
  const barges = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); dio.add(g);
    kit.box(g, [12, 1.6, 5], [0x6b4a3a, 0x37526b, 0x6b4a3a, 0x8a3b32, 0x37526b][n], [0, -0.4, 0]);
    kit.box(g, [8, 1.4, 4], 0x8d7b63, [-1, 1.2, 0]);
    kit.box(g, [2.5, 2.4, 3], 0xf4f1ea, [5, 1.2, 0]);
    barges.push(g);
  }
  const rocks = [];
  for (let n = 0; n < 40; n++) { const r = kit.box(dio, [1.4, 1.2, 1.4], [0x8d7b63, 0x9c8d76, 0x7a6a55][n % 3], [0, 0, 0], { center: true }); r.visible = false; rocks.push(r); }
  const lblSink = kit.label(dio, '−13 m', [-8, WY + WT + 8, WD / 2 + 3], 6, { color: '#ffdf6b', depthTest: false }); lblSink.visible = false;
  const sinkArrow = kit.rod(dio, [30, WY + WT + 6, WD / 2 + 2], [30, WY + WT - 10, WD / 2 + 2], 0.6, 0xff4a2e); sinkArrow.visible = false;
  const sinkHead = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 10), kit.mat(0xff4a2e)); sinkHead.rotation.x = Math.PI; dio.add(sinkHead); sinkHead.visible = false;
  const wlLine = kit.box(dio, [106, 0.25, 0.25], 0xff4a2e, [0, WY + WT, WD / 2 + 0.5], { center: true }); wlLine.visible = false;

  // ======================= the island (S10+) =======================
  const isl = new THREE.Group(); scene.add(isl);
  const IZ0 = -135, IZ1 = 150, IX = 300;
  kit.box(isl, [IX * 2, G + 0.8, IZ1 - IZ0], 0xd6d0c2, [0, -0.8, (IZ0 + IZ1) / 2]);
  kit.box(isl, [IX * 2 - 20, 0.1, 60], 0x9ccf7a, [0, G, 115]);                 // grass strip airside
  kit.box(isl, [IX * 2 - 40, 0.15, 22], 0x4a4f55, [0, G, 100]);                // runway
  for (let x = -270; x <= 270; x += 18) kit.box(isl, [9, 0.17, 0.9], 0xffffff, [x, G, 100]);
  kit.box(isl, [IX * 2 - 80, 0.14, 12], 0x5b6168, [0, G, 64]);                  // taxiway
  kit.box(isl, [IX * 2 - 60, 0.13, 36], 0x8a8f96, [0, G, 36]);                  // apron
  kit.box(isl, [IX * 2 - 40, 0.14, 14], 0x5b6168, [0, G, -90]);                 // landside road
  for (let x = -90; x <= 90; x += 60) {                                        // car parks
    kit.box(isl, [50, 0.12, 22], 0x9aa0a6, [x, G, -114]);
    const rp = rng(x + 500); for (let n = 0; n < 18; n++) kit.car(isl, [x - 22 + (n % 9) * 5.4, G, -120 + Math.floor(n / 9) * 11], P.cars[Math.floor(rp() * 7)], Math.PI / 2);
  }
  kit.box(isl, [70, 12, 16], 0xc7cdd3, [0, G, -66]);                           // rail station
  kit.box(isl, [70.2, 3, 16.2], 0x8fb8d6, [0, G + 5, -66], { roughness: 0.3 });
  // seawall around the island edge (grows in S17)
  const wallMat = kit.mat(0xa9a69f, { unique: true });
  const wallSegs = [];
  for (let x = -IX; x < IX; x += 20) for (const z of [IZ0 - 1, IZ1 + 1]) { const w = kit.box(isl, [20.2, 3, 2.4], 0, [x + 10, 0, z], { material: wallMat }); wallSegs.push(w); }
  for (let z = IZ0; z < IZ1; z += 20) for (const x of [-IX - 1, IX + 1]) { const w = kit.box(isl, [2.4, 3, 20.2], 0, [x, 0, z + 10], { material: wallMat }); wallSegs.push(w); }
  wallSegs.forEach(w => { w.geometry.translate(0, 1.5, 0); w.position.y = -0.8; w.scale.y = 1.6; });
  const rT = rng(31), tetra = [];
  for (let n = 0; n < 220; n++) { const x = -IX + 8 + (n >> 1) * (IX * 2 - 16) / 110 + rT() * 2; const b = kit.box(isl, [2.4, 2.4, 2.4], [0xbab6ad, 0x9d998f, 0xcfcac0][n % 3], [x, -0.6 + (n % 2) * 1.2, IZ1 + 3 + (n % 2) * 2.5 + rT() * 2], { center: true }); b.rotation.set(rT() * 3, rT() * 3, rT() * 3); tetra.push(b); }
  // bridge to the mainland
  const bridge = new THREE.Group(); scene.add(bridge);
  const BX = -150;
  kit.box(bridge, [18, 1.2, 250], 0xd5d1c8, [BX, 10, -258]);
  kit.box(bridge, [18, 1, 41], 0xd5d1c8, [BX, 6, -115], { center: true }).rotation.x = 0.2;
  for (let z = -370; z <= -160; z += 26) kit.box(bridge, [3, 11, 3], 0xb8b4ab, [BX, -0.8, z]);
  kit.box(bridge, [0.5, 1, 250], 0xff6b3d, [BX - 9, 11.2, -258]);
  kit.box(bridge, [0.5, 1, 250], 0xff6b3d, [BX + 9, 11.2, -258]);
  const bridgeCars = [];
  for (let n = 0; n < 14; n++) bridgeCars.push(kit.car(bridge, [0, 0, 0], P.cars[n % 7], Math.PI / 2));
  const roadCars = [];
  for (let n = 0; n < 12; n++) roadCars.push(kit.car(isl, [0, G, 0], P.cars[(n + 3) % 7], 0));

  // ---------- the stiff naive terminal (S10) ----------
  const stiff = new THREE.Group(); isl.add(stiff); stiff.position.set(0, G, -15);
  const halfA = new THREE.Group(), halfB = new THREE.Group(); stiff.add(halfA, halfB);
  for (const [h, sgn] of [[halfA, -1], [halfB, 1]]) {
    kit.box(h, [110, 14, 40], 0xeeeeea, [sgn * 55.2, 0, 0]);
    for (let y = 2; y < 14; y += 4) kit.box(h, [110.2, 1.6, 40.2], 0x8fb8d6, [sgn * 55.2, y, 0], { roughness: 0.3 });
    for (let x = 2; x < 110; x += 4) for (const z of [-20.2, 20.2]) kit.box(h, [0.5, 14.2, 0.5], 0x9aa3ab, [sgn * (0.2 + x), 0, z]);
    for (let n = 0; n < 6; n++) kit.box(h, [3, 1.6, 3], 0xb9c0c7, [sgn * (12 + n * 17), 14, (n % 2 ? 8 : -8)]);
  }
  const crack = kit.label(isl, 'CRACK!', [0, G + 26, -15], 9, { color: '#ff4a2e', stroke: '#ffffff' }); crack.visible = false;
  const crackLine = kit.box(stiff, [1.2, 14.4, 40.6], 0xff3a20, [0, 0, 0]); crackLine.visible = false;

  // ---------- the real terminal ----------
  const term = new THREE.Group(); isl.add(term);
  const roofMat = kit.mat(0xc9d0d7, { unique: true, metalness: 0.25, roughness: 0.55 }); roofMat.side = THREE.DoubleSide;
  const wallTMat = kit.mat(0x93bcd8, { unique: true, roughness: 0.25 }); wallTMat.side = THREE.DoubleSide;
  const mkShell = (parent, x0, x1, nx, ox, capS, capE) => {
    const s = shellGeo(x0, x1, nx, 14, ox, capS, capE);
    const r = new THREE.Mesh(s.roof, roofMat), w = new THREE.Mesh(s.walls, wallTMat);
    [r, w].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  };
  const body = new THREE.Group(); term.add(body); mkShell(body, -MB - 2, MB + 2, 24, 0, true, true);
  const wingR = new THREE.Group(), wingL = new THREE.Group(); term.add(wingR, wingL);
  wingR.position.x = MB; wingL.position.x = -MB;
  mkShell(wingR, MB - 2, TL, 40, MB, false, true);
  mkShell(wingL, -TL, -MB + 2, 40, -MB, true, false);
  // inside the main body: floor slab + columns on jacks (x-ray beats)
  const inside = new THREE.Group(); term.add(inside); inside.visible = false;
  kit.box(inside, [MB * 2, 0.6, 50], 0xd8d8d2, [0, G + 10, -14]);
  const cols = [];
  for (let x = -MB + 4; x <= MB - 4; x += 12) for (const v of [0.12, 0.38, 0.64, 0.9]) {
    const g = new THREE.Group(); g.position.set(x, G, zAt(x, v)); inside.add(g);
    kit.box(g, [2.6, 0.6, 2.6], 0x9aa0a6, [0, 0, 0]);                         // pad
    const plate = kit.box(g, [2.2, 0.35, 2.2], 0x5c6670, [0, 0.6, 0], { metalness: 0.5 }); plate.visible = false;
    const lift = new THREE.Group(); g.add(lift); lift.position.y = 0.6;
    const jack = kit.box(lift, [1.8, 1.3, 1.8], 0xffc21a, [0, 0, 0]);
    const piston = kit.box(lift, [0.9, 1, 0.9], 0xdfe4e8, [0, 1.3, 0], { metalness: 0.6, roughness: 0.3 });
    const col = kit.box(lift, [1.1, 7.6, 1.1], 0xf2f2ef, [0, 2.3, 0]);
    cols.push({ g, lift, plate, piston, col });
  }
  const lbl900 = kit.label(isl, '≈ 900 COLUMNS', [0, G + 14, -14], 4.5); lbl900.visible = false;
  const lblJack = kit.label(isl, 'HYDRAULIC JACK', [0, 0, 0], 1.4, { depthTest: false }); lblJack.visible = false;
  const lblPlate = kit.label(isl, '+ STEEL PLATE', [0, 0, 0], 1.4, { color: '#ffdf6b', depthTest: false }); lblPlate.visible = false;
  const JK = cols.find(c => Math.abs(c.g.position.x - (-MB + 40)) < 1 && c.g.position.z < -30) || cols[0];   // the close-up column (landside row)
  // airflow streaks inside the main body (S14)
  const streakMat = kit.mat(0xffffff, { unique: true, emissive: 0xbfe6ff, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 });
  const streaks = [];
  for (let n = 0; n < 48; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 9), streakMat); m.visible = false; term.add(m); streaks.push({ m, x: -MB + 6 + (n * 37 % 104), ph: (n * 0.137) % 1, dy: 2 + (n % 4) * 1.6 }); }
  const blades = [];
  for (let k = 1; k < 6; k++) { const v = k / 6; for (let x = -MB + 6; x <= MB - 6; x += 22) { const b = kit.box(term, [16, 0.25, 3], 0xf4f6f8, [x, roofY(x, v) - 3.2, zAt(x, v)], { center: true }); b.rotation.x = -0.35; b.visible = false; blades.push(b); } }
  const dimRods = [kit.rod(isl, [0, G + 34, -10], [TL, G + 34, zc(TL) - 10], 0.8, 0xff6b3d), kit.rod(isl, [0, G + 34, -10], [-TL, G + 34, zc(TL) - 10], 0.8, 0xff6b3d)];
  const lbl17 = kit.label(isl, '1.7 KM', [0, 0, 0], 24); lbl17.visible = false;
  const lblDuct = kit.label(isl, 'NO DUCTS', [0, G + 38, -10], 7); lblDuct.visible = false;
  const lblCity = kit.label(isl, 'CITY SIDE', [0, 0, 0], 7, { color: '#ffdf6b' }); lblCity.visible = false;
  const lblRunway = kit.label(isl, 'RUNWAY SIDE', [0, 0, 0], 7, { color: '#ffdf6b' }); lblRunway.visible = false;
  // roof panels (instanced)
  const panelList = [];
  for (let x = -TL + 2; x <= TL - 2; x += 4.2) { const nv = Math.max(6, Math.round((za(x) - zl(x)) / 3.2)); for (let j = 0; j < nv; j++) panelList.push({ x, v: (j + 0.5) / nv }); }
  const panelGeo = new THREE.BoxGeometry(3.9, 0.35, 2.9);
  const panels = new THREE.InstancedMesh(panelGeo, kit.mat(0xe9eef2, { unique: true, metalness: 0.55, roughness: 0.35 }), panelList.length);
  panels.castShadow = true; panels.receiveShadow = true; term.add(panels);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = V3(0, 1, 0);
  panelList.forEach(p => {
    const e = 0.02, y = roofY(p.x, p.v), z = zAt(p.x, p.v);
    const tx = V3(2 * 4, roofY(p.x + 4, p.v) - roofY(p.x - 4, p.v), zAt(p.x + 4, p.v) - zAt(p.x - 4, p.v));
    const tv = V3(0, roofY(p.x, p.v + e) - roofY(p.x, p.v - e), zAt(p.x, p.v + e) - zAt(p.x, p.v - e));
    const n = tv.clone().cross(tx).normalize(); if (n.y < 0) n.negate();
    p.pos = V3(p.x, y + 0.25, z); p.q = new THREE.Quaternion().setFromUnitVectors(_up, n);
    const ang = Math.atan2(-(zAt(p.x + 1, p.v) - zAt(p.x - 1, p.v)), 2); p.q.multiply(new THREE.Quaternion().setFromAxisAngle(_up, ang));
  });
  const setPanels = f => { panelList.forEach((p, i) => { const k = f(p); _s.setScalar(Math.max(0.001, k)); _m.compose(p.pos, p.q, _s); panels.setMatrixAt(i, _m); }); panels.instanceMatrix.needsUpdate = true; };
  setPanels(() => 0);
  const lbl82 = kit.label(isl, '82,000 PANELS', [0, G + 48, -10], 11); lbl82.visible = false;
  const lblSame = kit.label(isl, 'ALL IDENTICAL', [0, G + 28, -10], 6, { color: '#ffdf6b' }); lblSame.visible = false;

  // planes: parked at gates, taxiing, taking off
  const gates = [];
  for (const x of [-150, -125, -100, -75, 75, 100, 125, 150]) {
    const j = jet(kit, isl, 0.62, [0x2f6fd0, 0xd8453a, 0x2a9d6f, 0xf2a03d][gates.length % 4]);
    j.position.set(x, G + 2.6, za(x) + 14); j.rotation.y = Math.PI / 2;
    gates.push(j);
    const tug = kit.box(isl, [2.5, 1.2, 4], 0xffc21a, [x + 4, G, za(x) + 26]); tug.userData.x0 = x;
    gates[gates.length - 1].userData.tug = tug;
  }
  const taxi = [0, 1].map(n => jet(kit, isl, 0.62, n ? 0x2a9d6f : 0x8a5fd0));
  const takeoff = jet(kit, scene, 0.7, 0xd8453a);
  const apronCrowd = kit.crowd(isl, 30, [-40, -82, 40, -74], G, 4);
  const buses = [];
  for (let n = 0; n < 6; n++) { const b = new THREE.Group(); kit.box(b, [10, 3, 2.8], [0x3b7dd8, 0xf2f2ef][n % 2], [0, 0.5, 0]); kit.box(b, [10.05, 1, 2.85], 0x2d3a46, [0, 2, 0]); isl.add(b); buses.push(b); }

  // waves + earthquake rings
  const foamMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.9, roughness: 0.6 });
  const waves = [];
  for (let n = 0; n < 16; n++) { const w = new THREE.Mesh(new THREE.BoxGeometry(30, 1.2, 2.5), foamMat); isl.add(w); w.visible = false; waves.push({ w, x: -120 + (n % 8) * 34 + (n > 7 ? 17 : 0), ph: (n * 0.29) % 1 }); }
  const lbl150 = kit.label(isl, '$150M+', [0, 0, 0], 9, { color: '#ffdf6b' }); lbl150.visible = false;
  const rings = [];
  for (let n = 0; n < 4; n++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.9, 6, 48), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.7 })); r.rotation.x = Math.PI / 2; r.visible = false; scene.add(r); rings.push(r); }
  const lbl1995 = kit.label(isl, '1995', [0, G + 52, -14], 14); lbl1995.visible = false;
  const lblOK = kit.label(isl, 'STILL STANDING', [0, G + 27, -14], 8, { color: '#9be37a' }); lblOK.visible = false;

  // Gus + titles
  const warmFill = new THREE.AmbientLight(0xffe0b8, 0); scene.add(warmFill);   // lifts the golden-hour ending
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const gusB = kit.bubble(scene, 'They\'re all the same!', [0, 0, 0], 2.4); gusB.visible = false;
  const gusB2 = kit.bubble(scene, 'I give up.', [0, 0, 0], 2.4); gusB2.visible = false;
  const title = kit.label(isl, 'KANSAI AIRPORT', [0, G + 72, -14], 20); title.visible = false;
  const sub = kit.label(isl, 'Osaka · 1994', [0, G + 36, -14], 9); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.5); next.visible = false;

  // Gus spots on the roof (main body, near the peak)
  const GV = 0.42;
  const gusRoof = x => V3(x, roofY(x, GV) + 0.45, zAt(x, GV));

  // ======================= timeline =======================
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  on(t => {
    const inDio = t >= T0(5) && t < T0(10);
    if (t < T0(5)) focusSun(0, t < T0(4) ? MZ : lerp(MZ, 0, prog(t, T0(4), D(4)))); else if (inDio) focusSun(DX, DZ); else focusSun(0, 0);
    setGolden(prog(t, T0(19) - 0.2, 1.6)); warmFill.intensity = 1.1 * prog(t, T0(19) - 0.2, 1.6);

    // ---- mainland: windows glow when planes pass, houses rattle in S3 ----
    const glow = t < T0(4) ? 0.3 + 0.7 * Math.max(0, Math.sin(t * 6)) * (t < T0(1) || (t > T0(3) && t < T0(4)) ? 1 : 0.3) : 0.2;
    winMats.forEach((m, n) => (m.emissiveIntensity = clamp(glow * (0.6 + 0.4 * Math.sin(t * 9 + n * 2)) * 1.4, 0, 1.4)));
    const rattle = t >= T0(3) && t < T0(4) ? 1 : (t < T0(1) ? 0.4 : 0);
    houses.forEach((h, n) => { h.rotation.z = rattle * Math.sin(t * 40 + n) * 0.025; h.position.x = h.userData.x0 + rattle * Math.sin(t * 33 + n * 1.7) * 0.15; });

    // ---- S0 hook jet: low pass over the rooftops ----
    hookJet.visible = t < T0(1) + 0.4;
    if (hookJet.visible) { const k = t / (T0(1) + 0.4); hookJet.position.set(lerp(-230, 170, k), lerp(14, 26, k * k), -431 + Math.sin(k * 3) * 2); hookJet.rotation.set(0.05, 0, lerp(0.02, 0.12, k)); }

    // ---- S1 naive airport slams down ----
    naive.visible = t >= T0(1) && t < T0(5);
    naiveParts.forEach((o, n) => { const k = prog(t, T0(1) + 0.15 + n * 0.35, 0.55, ease.out); o.position.y = 40 * (1 - k); o.visible = k > 0.001; });
    // jet: taxi in S1-S2, take off over the houses in S3, rides along in S4
    let jx = -150, jy = 0.6 * 2.6 + 0.3, jr = 0;
    if (t < T0(3)) jx = lerp(-150, -110, prog(t, T0(1) + 1.2, T0(3) - T0(1) - 1.2, ease.linear));
    else if (t < T0(4)) { const k = prog(t, T0(3), D(3) + 0.1, ease.in); jx = lerp(-110, 200, k); jy += Math.max(0, (k - 0.45)) * 60; jr = Math.min(0.25, Math.max(0, k - 0.45) * 0.8); }
    else { jx = -90; }
    jetN.position.set(jx, jy, 0); jetN.rotation.z = jr; jetN.visible = t >= T0(1) + 1.1;
    bubblesN[0].position.set(-75, 7, -440); bubblesN[1].position.set(-100, 18, -440);
    showLbl(bubblesN[0], t, T0(3) + 0.5, T0(4)); showLbl(bubblesN[1], t, T0(3) + 1.3, T0(4));
    // ---- S4 lift the whole airport out to sea ----
    const mv = prog(t, T0(4) + 0.2, D(4) + 0.4, ease.inOut);
    naive.position.set(0, Math.sin(mv * Math.PI) * 30 + mv * 4, lerp(MZ, -30, mv));
    lbl5.position.set(0, naive.position.y + 42, naive.position.z + 20);
    showLbl(lbl5, t, T0(4) + 1.2, T0(5));

    // ---- diorama S5-S9 ----
    dio.visible = inDio;
    if (inDio) {
      const wf = prog(t, T0(5) + 0.1, 1.4, ease.out);
      water.scale.y = Math.max(0.001, wf); waterTop.position.y = WY + WT * wf;
      dimRod.scale.y = Math.max(0.001, dimRod.userData.len * wf);
      showLbl(lbl18, t, T0(5) + 1.0, T0(6)); showLbl(lblClay, t, T0(5) + 2.6, T0(7));
      // toothpaste wobble of the clay
      const wob = t < T0(7) ? 0.04 * Math.sin(t * 7) * prog(t, T0(5) + 2.4, 0.4) : 0;
      // sinking (S9)
      const sink = 13 * prog(t, T0(9) + 0.4, D(9) - 0.4, ease.inOut);
      const crushed = (CL - sink) / CL;
      clayC.scale.y = crushed * (1 + wob); clayL.scale.y = clayR.scale.y = 1 + wob;
      strata.forEach(s => (s.visible = sink < 0.5));
      // drains (S7)
      drains.forEach((d, n) => kit.growRod(d, t >= T0(7) ? prog(t, T0(7) + 0.2 + (n % 7) * 0.12 + (n > 6 ? 0.25 : 0), 0.5, ease.out) * crushed : 0));
      drains.forEach(d => { d.position.y = WY - sink; });
      bubbles.forEach((b, n) => { const st = T0(5) + 1.4 + (n % 9) * 0.1; const u = ((t - st) * 0.7 + n * 0.173) % 1; b.visible = t > st && wf > 0.95; if (b.visible) b.position.set(-48 + (n * 37 % 96) + Math.sin(t * 3 + n) * 0.6, WY + u * (WT - 0.6), WD / 2 - 1 - (n % 4) * 2); b.scale.setScalar(0.6 + u); });
      fish.forEach((f, n) => { const sp = (n % 2 ? 1 : -1) * (5 + n % 4 * 1.5), x = ((n * 23 + t * sp) % 96 + 96) % 96 - 48; f.position.set(x, WY + 2 + (n * 7.3 % (WT - 4)) * wf + Math.sin(t * 2 + n) * 0.5, -10 + (n * 5.1 % 24)); f.rotation.y = sp > 0 ? 0 : Math.PI; f.userData.tail.rotation.y = Math.sin(t * 12 + n) * 0.5; f.visible = wf > 0.5 && f.position.y < WY + WT * wf - 0.8; });
      // barges + rocks + fill (S7 second half)
      const f0 = T0(7) + 2.2, fillK = prog(t, f0, T1(7) - f0 + 0.6, ease.out);
      fill.visible = fillK > 0.001; fill.scale.y = Math.max(0.001, fillK); fill.position.y = WY - sink;
      fillTop.visible = fillK > 0.98; fillTop.position.y = WY - sink + fillH; miniT.visible = fillTop.visible;
      barges.forEach((b, n) => { const x = ((n * 40 + (t - T0(5)) * (n % 2 ? -10 - n : 11 + n)) % 140 + 140) % 140 - 70; b.position.set(x, WY + WT * wf + 0.6, -12 + n * 6); b.visible = wf > 0.9; b.rotation.z = Math.sin(t * 3 + n) * 0.03; });
      rocks.forEach((r, n) => {
        const b = barges[n % 3], ph = ((t - f0) * 1.2 + n * 0.11) % 1;
        r.visible = t > f0 - 0.4 && t < T1(7) + 0.4 && Math.abs(b.position.x) < 26;
        if (r.visible) { r.position.set(b.position.x + (n % 5 - 2) * 1.2, WY + WT + 1 - ph * (WT + 1 - fillH * fillK), b.position.z); r.rotation.set(t * 3 + n, t * 2, 0); }
      });
      // sink labels
      sinkArrow.visible = sinkHead.visible = wlLine.visible = t >= T0(9) + 0.3;
      sinkHead.position.set(30, WY + WT - 11, WD / 2 + 2);
      showLbl(lblSink, t, T0(9) + 1.4, T0(10));
    }

    // ---- island + bridge ----
    const islOn = t >= T0(10);
    isl.visible = islOn; bridge.visible = islOn;
    // S18 earthquake: island jitters, terminal parts lag (sliding joints)
    const q = t >= T0(18) + 0.3 && t < T1(18) - 0.6 ? Math.sin(Math.PI * prog(t, T0(18) + 0.3, D(18) - 0.9, ease.linear)) : 0;
    isl.position.set(q * Math.sin(t * 38) * 1.4, 0, q * Math.cos(t * 31) * 1.0);
    body.position.x = -q * Math.sin(t * 38 - 0.5) * 0.9; wingR.position.x = MB + q * Math.sin(t * 38 - 1.2) * 1.2; wingL.position.x = -MB + q * Math.sin(t * 38 - 1.9) * 1.2;
    houses.forEach((h, n) => { if (q > 0) h.rotation.z = q * Math.sin(t * 40 + n) * 0.04; });
    rings.forEach((r, n) => { const u = ((t - T0(18)) * 0.45 + n * 0.25) % 1; r.visible = q > 0.05; r.position.set(-260, -0.5, -330); r.scale.set(20 + u * 520, 20 + u * 520, 1); r.material.opacity = 0.6 * (1 - u); });
    showLbl(lbl1995, t, T0(18) + 2.8, T0(19)); showLbl(lblOK, t, T0(18) + 4.2, T0(19));

    // stiff building S10
    stiff.visible = t >= T0(10) && t < T0(11);
    const dip = prog(t, T0(10) + 0.5, 1.3, ease.inOut), snap = prog(t, T0(10) + 1.6, 0.5, ease.back);
    halfB.position.y = -2.5 * dip; halfB.rotation.z = -0.05 * dip - 0.04 * snap; halfA.rotation.z = 0.03 * snap; halfB.position.x = 0.8 * snap;
    crackLine.visible = snap > 0.05; showLbl(crack, t, T0(10) + 1.7, T0(11));

    // terminal: appears S11 (x-ray), wings stretch S14
    term.visible = t >= T0(11);
    const rise = prog(t, T0(11), 0.9, ease.out);
    body.scale.y = Math.max(0.001, rise);
    const dimK = prog(t, T0(14) + 0.3, 1.6, ease.out);
    dimRods.forEach(r => kit.growRod(r, t >= T0(14) && t < T0(14) + 3.6 ? dimK : 0));
    wingR.scale.y = wingL.scale.y = Math.max(0.001, prog(t, T0(11) + 0.3, 0.9, ease.out));
    const xr = (t >= T0(11) && t < T0(13)) ? prog(t, T0(11), 0.3) : 0;
    const xr2 = (t >= T0(14) + 3.0 && t < T0(15)) ? prog(t, T0(14) + 3.0, 0.6) * 0.75 : 0;
    const op = 1 - 0.8 * Math.max(xr, xr2);
    roofMat.transparent = wallTMat.transparent = op < 1; roofMat.opacity = op; wallTMat.opacity = op * (op < 1 ? 0.8 : 1); roofMat.depthWrite = wallTMat.depthWrite = op > 0.6;
    inside.visible = xr > 0.2 || xr2 > 0.2;
    showLbl(lbl900, t, T0(11) + 1.4, T0(12));
    // jacks S12: the corner drops, jack pushes it back, plate slides under
    cols.forEach((c, n) => {
      if (c === JK) return;
      c.piston.scale.y = 1; c.lift.position.y = 0.6;
    });
    const drop = prog(t, T0(12) + 0.2, 0.8, ease.in) * (1 - prog(t, T0(12) + 1.4, 0.9, ease.inOut));
    const plateK = prog(t, T0(12) + 2.3, 0.8, ease.out);
    JK.g.position.y = G - 1.2 * prog(t, T0(12) + 0.2, 0.8, ease.in) * (t < T0(13) ? 1 : 0);
    JK.piston.scale.y = 1 + 1.2 * prog(t, T0(12) + 1.4, 0.9, ease.inOut);
    JK.lift.position.y = 0.6 + 0.35 * plateK;
    JK.plate.visible = t >= T0(12) + 2.3 && t < T0(13);
    JK.plate.position.set(lerp(-6, 0, plateK), 0.6, 0);
    const jp = JK.g.position;
    lblJack.position.set(jp.x + 3.2, jp.y + 1.2, jp.z + 2.5); showLbl(lblJack, t, T0(12) + 0.3, T0(13));
    lblPlate.position.set(jp.x - 3.5, jp.y + 4.4, jp.z + 2.5); showLbl(lblPlate, t, T0(12) + 2.5, T0(13));
    void drop;

    // airflow S14
    const airOn = t >= T0(14) + 3.2 && t < T0(15);
    blades.forEach(b => (b.visible = airOn));
    streaks.forEach(s => {
      s.m.visible = airOn; if (!airOn) return;
      const v = ((t - T0(14)) * 0.55 + s.ph) % 1, e = 0.02;
      const y = roofY(s.x, v) - s.dy - 1.5, z = zAt(s.x, v);
      const dy = roofY(s.x, v + e) - roofY(s.x, v - e), dz = zAt(s.x, v + e) - zAt(s.x, v - e);
      s.m.position.set(s.x, y, z); s.m.rotation.set(Math.atan2(-dy, dz), 0, 0); s.m.scale.setScalar(Math.sin(v * Math.PI) + 0.05);
    });
    lbl17.position.set(0, G + 48, -6); showLbl(lbl17, t, T0(14) + 1.6, T0(14) + 3.4);
    showLbl(lblDuct, t, T0(14) + 5.6, T0(15));
    lblCity.position.set(-30, G + 6, zl(-30) - 8); lblRunway.position.set(-30, G + 6, za(-30) + 7);
    showLbl(lblCity, t, T0(14) + 3.6, T0(15)); showLbl(lblRunway, t, T0(14) + 4.2, T0(15));

    // panels S15: sweep from the right tip to the left tip
    if (t >= T0(15)) {
      const sweep = prog(t, T0(15) + 0.1, D(15) - 0.6, ease.inOut);
      setPanels(p => prog(sweep * 1.15, (TL - p.x) / (2 * TL), 0.12, ease.back));
    } else setPanels(() => 0);
    { const x = lerp(150, -120, ease.inOut(clamp((t - T0(15)) / (T0(16) - T0(15))))) - 10; lbl82.position.set(x, roofY(x, 0.5) + 29, zAt(x, 0.5)); lblSame.position.set(x, roofY(x, 0.5) + 8, zAt(x, 0.5)); }
    showLbl(lbl82, t, T0(15) + 1.2, T0(16)); showLbl(lblSame, t, T0(15) + 3.2, T0(16));

    // planes, buses, cars
    gates.forEach((j, n) => { const push = n === 2 || n === 6 ? Math.sin(Math.PI * clamp((t - T0(13) - n * 0.5) % 16 / 16)) : 0; j.position.z = za(j.position.x) + 14 + push * 14; j.userData.tug.position.z = j.position.z + 12; });
    taxi.forEach((j, n) => { const u = (((t * (n ? 7 : -8) + n * 260) % 520) + 520) % 520 - 260; j.position.set(u, G + 2.6, 64); j.rotation.y = n ? 0 : Math.PI; });
    { const u = ((t - T0(10)) * 0.11) % 1; const x = lerp(-280, 320, u); takeoff.position.set(x + isl.position.x, G + 2.6 + Math.max(0, x - 40) * 0.22, 100); takeoff.rotation.z = x > 40 ? 0.2 : 0; takeoff.visible = islOn; }
    bridgeCars.forEach((c, n) => { const dirn = n % 2 ? 1 : -1, u = (((t * 14 + n * 37) % 250) + 250) % 250; c.position.set(BX + dirn * 3.5, 11.2, dirn > 0 ? -383 + u : -133 - u); c.rotation.y = dirn > 0 ? -Math.PI / 2 : Math.PI / 2; });
    roadCars.forEach((c, n) => { const dirn = n % 2 ? 1 : -1, u = (((t * 12 * dirn + n * 47) % 560) + 560) % 560 - 280; c.position.set(u, G, -90 + dirn * 3); c.rotation.y = dirn > 0 ? 0 : Math.PI; });
    buses.forEach((b, n) => { const u = (((t * 8 + n * 70) % 400) + 400) % 400 - 200; b.position.set(u, G, n % 2 ? -84 : -96); b.rotation.y = n % 2 ? 0 : Math.PI; });
    apronCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -40 + (((x0 + 40) + t * (1.4 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 80 + 80) % 80; });

    // seawall S17: waves crash, sea rises a touch, wall grows
    const swOn = t >= T0(17) && t < T0(18);
    const grow = prog(t, T0(17) + 1.6, 2.4, ease.out);
    wallSegs.forEach(w => (w.scale.y = 1.6 + 1.6 * grow));
    sea.position.y = -0.8 + (swOn ? 1.0 * prog(t, T0(17), 1.2) : 0);
    waves.forEach(w => { w.w.visible = swOn; if (!swOn) return; const u = ((t - T0(17)) * 0.7 + w.ph) % 1; w.w.position.set(w.x, -0.2 + Math.sin(u * Math.PI) * 1.2 + (u > 0.85 ? (u - 0.85) * 18 : 0), IZ1 + 50 - u * 42); w.w.scale.set(1, 1 + (u > 0.85 ? (u - 0.85) * 12 : 0), 1); });
    lbl150.position.set(lerp(-150, 20, clamp((t - T0(17)) / (T0(18) - T0(17)))) + 34, 11, IZ1 + 1); showLbl(lbl150, t, T0(17) + 3.0, T0(18));

    // Gus: S16 hops along the identical panels, S19-20 perches on the roof
    let gOn = false;
    if (t >= T0(16) - 0.2 && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16) - 0.2, 0.9, ease.out);
      if (k < 1) { const p = gusRoof(-14); gus.position.set(p.x + lerp(-26, 0, k), p.y + lerp(16, 0, k), p.z + lerp(10, 0, k)); gus.userData.flap(t, true); gus.rotation.y = 0; }
      else {
        const tt = t - (T0(16) + 0.7), hop = Math.min(tt, 2.6), x = -14 + hop * 5.5, p = gusRoof(x);
        const giveUp = tt > 2.6;
        gus.position.set(p.x, p.y + (giveUp ? 0 : Math.abs(Math.sin(tt * 8)) * 0.9), p.z);
        gus.rotation.y = giveUp ? 0.6 + Math.sin(tt * 2) * 0.1 : Math.sin(tt * 4) * 0.5;
        gus.rotation.z = giveUp ? -0.25 : 0; gus.userData.flap(t, false);
      }
    } else if (t >= T0(19) + 1.4) {
      gOn = true; const k = prog(t, T0(19) + 1.4, 1.6, ease.out), p = gusRoof(6);
      gus.position.set(p.x + lerp(-40, 0, k), p.y + lerp(26, 0, k), p.z + lerp(30, 0, k)); gus.rotation.set(0, 0.5 + (k > 0.98 ? Math.sin(t * 3) * 0.45 : 0), 0); gus.position.y += k > 0.98 ? Math.abs(Math.sin(t * 5)) * 0.25 : 0; gus.userData.flap(t, k < 0.98 || Math.sin(t * 2.5) > 0.6);
    }
    gus.visible = gOn;
    gusB.position.set(gus.position.x - 0.5, gus.position.y + 3.0, gus.position.z); showLbl(gusB, t, T0(16) + 1.2, T0(16) + 3.4);
    gusB2.position.set(gus.position.x - 0.5, gus.position.y + 3.0, gus.position.z); showLbl(gusB2, t, T0(16) + 3.4, T0(17));

    // titles
    const tHero = T0(19) + 0.42 * (END - T0(19)); showLbl(title, t, T0(19) + 0.5, tHero); showLbl(sub, t, T0(19) + 1.0, tHero);
    next.position.set(gus.position.x - 0.3, gus.position.y + 2.2, gus.position.z); showLbl(next, t, T0(20) + 0.7, 1e9);
  });

  // ======================= camera =======================
  const dir = withFollow(new Director(camera));
  // orbit helper for follow shots: angle a measured from +z, cruise-eased so it never stops
  const orb = (c, r0, r1, h0, h1, a0, a1, u) => { const k = u, a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, k), c[2] + Math.cos(a) * r], look: c }; };
  const D3 = (x, y, z) => [DX + x, y, DZ + z];
  const jpos = () => JK.g.position;
  const jw = [JK.g.position.x, JK.g.position.z];
  dir
    // S0 hook: street-level dolly between rooftops, jet screaming overhead
    .follow(0, (t, u) => { const x = lerp(-150, -40, u); const jx = hookJet.position.x; return { pos: [x, 4.2, -431], look: [x + 50, 8 + 10 * u, -431] }; })
    // S1 runway slams in between the houses
    .add({ t0: T0(1), from: { pos: [-170, 34, -380], look: [-60, 4, MZ - 10] }, to: { pos: [-115, 20, -405], look: [-50, 4, MZ - 10] }, drift: 0.25 })
    // S2-S3 push in on a house; the jet blasts off past it
    .follow(T0(2), (t, u) => { const x = lerp(110, -40, u); return { pos: [x, lerp(5, 7, u), -448], look: [x - 40, 5, -438] }; })
    // S4 follow the airport out to sea
    .follow(T0(4), (t, u) => { const p = naive.position; return { pos: [p.x - 150 + 60 * u, p.y + 70, p.z - 150 + 40 * u], look: [p.x - 20, p.y, p.z + 10] }; })
    // S5 diorama: water fills, clay wobbles
    .follow(T0(5), (t, u) => ({ pos: D3(lerp(-75, 50, u), lerp(34, 26, u), lerp(88, 58, u)), look: D3(lerp(-45, 32, u), 21, 0) }))
    // S6-S7 close on the clay face: drains, bubbles, barges dump fill
    .follow(T0(6), (t, u) => { const k = u; return { pos: D3(lerp(48, -45, k), lerp(16, 40, k), lerp(30, 50, k)), look: D3(lerp(28, -20, k), lerp(14, 30, k), 0) }; })
    // S8-S9 the twist: the island sinks below the waterline
    .follow(T0(8), (t, u) => ({ pos: D3(lerp(70, -55, u), lerp(58, 50, u), lerp(96, 88, u)), look: D3(lerp(35, -25, u), lerp(31, 27, u), 0) }))
    // S10 stiff building snaps
    .follow(T0(10), (t, u) => orb([0, G + 8, -15], 80, 55, 30, 14, 0.2, 1.4, u))
    // S11 x-ray orbit of the columns
    .follow(T0(11), (t, u) => orb([0, G + 5, -14], 34, 24, 1, 0, -1.6, 1.9, u))
    // S12 jack close-up
    .follow(T0(12), (t, u) => { const p = jpos(), o = orb([p.x, G + 1.8, p.z], 10, 6.5, 3.5, 1, -2.3, -0.7, u); return o; })
    // S13 fly low along the roof
    .follow(T0(13), (t, u) => { const x = lerp(150, 90, u); return { pos: [x, G + 26, za(x) + 62], look: [x - 60, G + 8, za(x - 60) + 6] }; })
    // S14 rise wide as the wings stretch, then drop into the section with the airflow
    .follow(T0(14), (t, u) => {
      const a = clamp(u / 0.38), b = clamp((u - 0.38) / 0.62);
      if (u < 0.38) return { pos: [lerp(170, 40, a), lerp(30, 95, a), lerp(110, 200, a)], look: [lerp(60, 0, a), 10, -10] };
      return { pos: [lerp(40, -70, b), lerp(95, 26, b), lerp(200, 48, b)], look: [lerp(0, -40, b), lerp(10, 12, b), lerp(-10, -16, b)] };
    })
    // S15 panels sweep along the roof
    .follow(T0(15), (t, u) => { const x = lerp(150, -120, ease.inOut(u)); return { pos: [x + 40, roofY(x, 0.5) + 34, zAt(x, 0.5) + 70], look: [x - 10, roofY(x, 0.5), zAt(x, 0.5)] }; })
    // S16 Gus hops on the roof
    .follow(T0(16), (t, u) => { const g = gus.position; return { pos: [g.x + lerp(7, 4, u), g.y + lerp(4.5, 2.6, u), g.z + lerp(8, 6.5, u)], look: [g.x, g.y + 0.9, g.z] }; })
    // S17 seawall at sea level
    .follow(T0(17), (t, u) => { const k = u; return { pos: [lerp(-150, 20, k), lerp(4, 9, k), IZ1 + 13], look: [lerp(-110, 60, k), 4, IZ1] }; })
    // S18 earthquake
    .add({ t0: T0(18), from: { pos: [-150, 55, 165], look: [0, 14, -10] }, to: { pos: [-90, 30, 118], look: [0, 16, -10] }, drift: 0.3 })
    // S19-S20 golden-hour hero, ending on Gus
    .follow(T0(19), (t, u) => {
      const g = gusRoof(6);
      if (u < 0.42) { const k = ease.cruise(u / 0.42), a = lerp(1.3, 0.35, k); return { pos: [Math.sin(a) * lerp(280, 200, k), lerp(90, 60, k), Math.cos(a) * lerp(280, 200, k)], look: [0, lerp(20, 30, k), -14] }; }
      const k = ease.out(clamp((u - 0.42) / 0.35)), a = 0.35, s = [Math.sin(a) * 200, 60, Math.cos(a) * 200], a2 = 0.5 + 3.4 * (u - 0.5);
      return { pos: [lerp(s[0], g.x + 6.5 * Math.sin(a2), k), lerp(s[1], g.y + 0.9, k), lerp(s[2], g.z + 6.5 * Math.cos(a2), k)], look: [lerp(0, g.x, k), lerp(30, g.y + 1.9, k), lerp(-14, g.z, k)] };
    });
  dir.shake = t => (t >= T0(18) + 0.3 && t < T1(18) - 0.6 ? 0.8 * Math.sin(Math.PI * prog(t, T0(18) + 0.3, D(18) - 0.9, ease.linear)) : 0) + (t < T0(1) ? 0.18 * Math.max(0, 1 - Math.abs(hookJet.position.x - lerp(-150, -40, t / T0(1))) / 80) : 0);

  // punches on punchlines + numbers
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(8), T0(13), at(/^18/), at(/^13/), at(/^900/), at(/^1\.?7/), at(/^82/), at(/150/), at(/1995/), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.15, T0(1) + 0.5, T0(1) + 0.85].forEach(t => sfx.push({ t: t + 0.5, type: 'thud' }));
  [T0(3) + 0.5, T0(3) + 1.3, T0(4) + 1.2, T0(5) + 1.0, T0(11) + 1.4, T0(12) + 2.5, T0(15) + 1.2, T0(16) + 1.2, T0(17) + 3.0, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 1.4, type: 'ding' }, { t: T0(10) + 1.7, type: 'thud' }, { t: T0(14) + 1.6, type: 'ding' }, { t: T0(18) + 2.8, type: 'ding' }, { t: T0(20) + 0.7, type: 'pop' });

  // labels and bubbles always draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`kansai: ${panelList.length} panels, ${cols.length} columns, ${houses.length} houses`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
