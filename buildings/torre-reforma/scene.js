// Torre Reforma — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, prismGeo, inset, city, mansion } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inS = (t, a, b) => t >= T0(a) && t < (b < S.length ? T0(b) : 1e9);
  scene.fog.near = 700; scene.fog.far = 2200;

  // ---------------- tower geometry (metres; front = +z = Paseo de la Reforma) ----------------
  const A = [8, -32], B = [-30, 20], C = [44, 20];          // A = spine where the two concrete walls meet
  const TRI = [A, B, C], H = 246, NF = 57, FH = H / NF, TH = 2.6;
  const TC = V3((A[0] + B[0] + C[0]) / 3, 0, (A[1] + B[1] + C[1]) / 3);
  const HOUSE = { x: -44, z: 28, zAside: 4 };

  // ---------------- ground: two soil halves so the front can be cut away ----------------
  const back = new THREE.Group(), front = new THREE.Group(); scene.add(back, front);
  const soil = (g, zc) => {
    kit.box(g, [900, 4, 450], 0xe3d8c2, [0, -4, zc]);                 // crust / street level
    kit.box(g, [900, 51, 450], 0x9c8a72, [0, -55, zc]);              // soft lakebed clay
    kit.box(g, [900, 95, 450], 0xc2a46e, [0, -150, zc]);             // firm sandy layers
  };
  soil(back, -225); soil(front, 225);
  // Reforma avenue (+ median), side street, sidewalks, plot
  kit.box(front, [900, 0.1, 40], 0x6f7378, [0, 0, 65]);
  kit.box(front, [900, 0.3, 4], 0xbfd49a, [0, 0, 65]);
  for (let x = -440; x < 440; x += 9) for (const z of [51.5, 56.5, 73.5, 78.5]) kit.box(front, [4, 0.14, 0.3], 0xf4f1ea, [x, 0, z]);
  kit.box(front, [900, 0.25, 6], 0xd6d0c4, [0, 0, 42]);
  kit.box(front, [900, 0.25, 6], 0xd6d0c4, [0, 0, 88]);
  for (const [g, zc, len] of [[back, -200, 400], [front, 20, 40]]) kit.box(g, [16, 0.1, len], 0x6f7378, [-66, 0, zc]);
  kit.box(front, [16, 0.1, 300], 0x6f7378, [-66, 0, 241]);
  const plotMat = kit.mat(0xd8cdb6);
  const plotPts = [[-56, 38], [56, 38], [50, -40], [-56, -24]];
  for (const [g, zc0, zc1] of [[back, -45, 0], [front, 0, 39]]) {
    const pts = plotPts.map(([x, z]) => [x, clamp(z, zc0, zc1)]);
    const m = new THREE.Mesh(prismGeo(pts, 0.12), plotMat); m.receiveShadow = true; g.add(m);
  }
  const rT = rng(5);
  for (let x = -430; x < 430; x += 13) { kit.tree(front, [x + rT() * 3, 0.3, 65], 1.4 + rT() * 0.5); if (Math.abs(x) > 64) kit.tree(front, [x, 0.2, 40.5], 1.2 + rT() * 0.4); }
  // the city (kept clear around the plot and over the avenue so cameras have room)
  const blocks = city(scene, kit, rng, {
    x0: -450, z0: -450, x1: 450, z1: 450, cell: 32, seed: 21, minH: 10, maxH: 110, nearMax: 48, groups: { front, back },
    avoid: (x, z, r) => (z + r > 36 && z - r < 94) || (x + r > -76 && x - r < -56) || (x + r > -100 && x - r < 85 && z - r < 40 && z + r > -90),
  });
  // a few low buildings + trees right behind the plot so close shots have detail
  for (let n = 0; n < 14; n++) kit.tree(back, [-90 + n * 13, 0, -60 - (n % 3) * 9], 1.6);
  const parked = []; for (let n = 0; n < 9; n++) parked.push(kit.car(back, [-62 + (n % 2) * 4, 0, -30 - n * 14], P.cars[n % 7], Math.PI / 2));

  // traffic + people
  const cars = [], rC = rng(9);
  for (let n = 0; n < 54; n++) {
    const lane = [49, 54, 59, 71, 76, 81][n % 6], v = (lane < 65 ? 1 : -1) * (11 + rC() * 6);
    cars.push({ g: kit.car(front, [0, 0, lane], P.cars[n % P.cars.length], v > 0 ? 0 : Math.PI), v, x0: rC() * 880, ph: rC() * 6 });
  }
  const sideCars = [];
  for (let n = 0; n < 10; n++) { const x = n % 2 ? -62 : -70, v = (n % 2 ? 1 : -1) * (9 + n); sideCars.push({ g: kit.car(scene, [x, 0, 0], P.cars[(n + 3) % 7], v > 0 ? -Math.PI / 2 : Math.PI / 2), v, z0: n * 47, x }); }
  const walkers = [];
  for (let n = 0; n < 80; n++) walkers.push({ p: kit.person(front, [0, 0.25, 0]), z: n % 2 ? 40.5 + (n % 5) * 0.6 : 86 + (n % 4) * 0.7, v: (n % 3 ? 1 : -1) * (1.1 + (n % 5) * 0.25), x0: (n * 53) % 400 - 200 });

  // ---------------- the mansion ----------------
  const house = mansion(kit, scene); house.position.set(HOUSE.x, 0, HOUSE.z);
  const roofY = house.userData.roofY;
  const rails = new THREE.Group(); scene.add(rails);
  for (const dx of [-4.5, 4.5]) kit.box(rails, [0.6, 0.5, 42], 0x6b7178, [HOUSE.x + dx, 0.1, 14], { metalness: 0.4, roughness: 0.5 });
  for (let z = -6; z <= 34; z += 2.5) kit.box(rails, [11, 0.25, 0.8], 0x8a6a4a, [HOUSE.x, 0.05, z]);
  rails.visible = false;
  const pit = new THREE.Group(); scene.add(pit);
  kit.box(pit, [18, 0.2, 12], 0x4a3f33, [HOUSE.x, 0.13, HOUSE.z]);
  kit.box(pit, [6, 3, 6], 0x8a7356, [HOUSE.x - 14, 0, HOUSE.z + 2]);
  const pitCrew = kit.crowd(pit, 5, [HOUSE.x - 7, HOUSE.z - 4, HOUSE.x + 7, HOUSE.z + 4], 0.3, 4);
  pit.visible = false;
  const lblProt = kit.label(scene, 'PROTECTED', [HOUSE.x, 18, HOUSE.z], 2.6, { color: '#ffd84a' });

  // ---------------- hook: ghost tower ----------------
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x4f9be0, transparent: true, opacity: 0.45, depthWrite: false });
  const ghostGeo = prismGeo(TRI, H);
  const ghost = new THREE.Mesh(ghostGeo, ghostMat); scene.add(ghost);
  const ghostEdge = new THREE.LineSegments(new THREE.EdgesGeometry(ghostGeo), new THREE.LineBasicMaterial({ color: 0x1d4f8a })); ghost.add(ghostEdge);
  const lbl246 = kit.label(scene, '246 m', [TC.x, H + 16, TC.z], 22);

  // ---------------- soil cutaway props ----------------
  const cut = new THREE.Group(); scene.add(cut); cut.visible = false;
  const waves = [];
  for (const [y, c] of [[-10, 0x6f5d48], [-20, 0xc4b096], [-30, 0x6f5d48], [-40, 0xc4b096], [-49, 0x6f5d48]])
    for (let x = -300; x < 300; x += 12) waves.push({ m: kit.box(cut, [12.2, 3.2, 0.6], c, [x + 6, y, 0.3]), x: x + 6, y });
  kit.box(cut, [900, 1.2, 0.8], 0x6e5b43, [0, -56, 0.3]);            // top of firm ground
  kit.box(cut, [900, 1, 450], 0xc2a46e, [0, -57, 225]);               // trench floor in front of the cut
  const lblClay = kit.label(scene, 'SOFT LAKEBED CLAY', [-20, -30, 3], 12);
  const lblFirm = kit.label(scene, 'FIRM GROUND', [100, -80, 3], 12);

  // ---------------- naive tower: glass box with a forest of columns ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const nX0 = -26, nX1 = 40, nZ0 = -26, nZ1 = 18;
  const nGlass = kit.box(naive, [nX1 - nX0, H, nZ1 - nZ0], 0, [(nX0 + nX1) / 2, 0, (nZ0 + nZ1) / 2],
    { material: new THREE.MeshStandardMaterial({ color: 0x9cc8e4, transparent: true, opacity: 0.28, depthWrite: false, roughness: 0.2 }) });
  nGlass.castShadow = false;
  const colMat = kit.mat(0x7c858e, { unique: true, emissive: 0xff2a10, emissiveIntensity: 0 });
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) kit.box(naive, [1.4, H, 1.4], 0, [nX0 + 2 + i * (nX1 - nX0 - 4) / 6, 0, nZ0 + 2 + j * (nZ1 - nZ0 - 4) / 4], { material: colMat });
  for (let f = 4; f < NF; f += 4) kit.box(naive, [nX1 - nX0 - 0.4, 0.5, nZ1 - nZ0 - 0.4], 0xc9ced3, [(nX0 + nX1) / 2, f * FH, (nZ0 + nZ1) / 2]);
  naive.visible = false;
  const beams = [];
  for (let n = 0; n < 28; n++) beams.push(kit.box(scene, [12, 0.9, 0.9], 0x8e959c, [-8 + (n % 2) * 0.3, Math.floor(n / 4) * 0.95, 26 + (n % 4) * 1.05], { metalness: 0.5, roughness: 0.45 }));
  beams.forEach(b => { b.userData.y0 = b.position.y; b.visible = false; });
  const lblCols = kit.label(scene, 'COLUMNS EVERYWHERE', [7, 46, 18], 5, { color: '#ff7a5c' });
  const lblSteel = kit.label(scene, '$$$ STEEL', [-8, 13, 28], 3.2, { color: '#ffd84a' });

  // ---------------- naive tower 2: solid concrete tube + crack ----------------
  const concMat = kit.mat(0xcdc7bd, { unique: true });
  const tube = new THREE.Mesh(prismGeo(TRI, H), concMat); tube.castShadow = tube.receiveShadow = true; scene.add(tube); tube.visible = false;
  const ringGeo = prismGeo(inset(TRI, -0.5), 0.9), ringMat = kit.mat(0xb3aca1);
  for (let f = 2; f < NF; f += 2) { const m = new THREE.Mesh(ringGeo, ringMat); m.position.y = f * FH; tube.add(m); }
  const crack = []; { let x = 9, y = 0; const r = rng(31);
    while (y < 175) { const nx = 9 + (r() - 0.5) * 22, ny = y + 9 + r() * 8; crack.push(kit.rod(scene, [x, y, 20.8], [nx, ny, 20.8], 1.3, 0x2a2622)); x = nx; y = ny; } }
  crack.forEach(c => (c.visible = false));

  // ---------------- the real tower ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const wallMat = kit.mat(0xd2ccc2, { unique: true });
  const openMat = kit.mat(0x34495a, { roughness: 0.25, unique: true });
  const fuseMat = kit.mat(0xff8a2a, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0.6 });
  const crackMat = kit.mat(0x2a2622, { unique: true });
  const walls = [];
  for (const [P1, name] of [[B, 'AB'], [C, 'AC']]) {
    const dx = P1[0] - A[0], dz = P1[1] - A[1], L = Math.hypot(dx, dz);
    const g = new THREE.Group(); g.position.set(A[0], 0, A[1]); tower.add(g);
    const angF = Math.atan2(-dz, dx);
    const main = kit.box(g, [L, H, TH], 0, [L / 2, 0, 0], { material: wallMat });
    const fgeo = new THREE.BoxGeometry(L, 60, TH); fgeo.translate(L / 2, -30, 0);
    const found = new THREE.Mesh(fgeo, wallMat); found.castShadow = true; g.add(found); found.visible = false;
    // outward side: local +z or -z?
    const nrm = V3(Math.sin(angF), 0, Math.cos(angF)), mid = V3(A[0] + dx / 2, 0, A[1] + dz / 2);
    const outSign = nrm.dot(V3(TC.x - mid.x, 0, TC.z - mid.z)) < 0 ? 1 : -1;
    const opens = [], fuses = [], cracks = [];
    const cols = [0.2, 0.4, 0.6, 0.8].map(f => f * L);
    for (let k = 0; k < 14; k++) for (const x of cols) {
      const o = kit.box(g, [9, 3 * FH, TH + 0.3], 0, [x, (4 * k + 1) * FH, 0], { material: openMat }); o.castShadow = false;
      o.userData.row = k; opens.push(o);
      if (k < 13) { const f = kit.box(g, [9, FH, TH + 0.4], 0, [x, (4 * k + 4) * FH, 0], { material: fuseMat }); f.castShadow = false; f.userData.row = k; fuses.push(f); }
    }
    // hairline cracks on a few strips (rows 1-3), on the outward face
    const rc = rng(name === 'AB' ? 7 : 8);
    for (const k of [1, 2, 3]) for (const x of cols) {
      let px = x - 3.5, py = (4 * k + 4.5) * FH + (rc() - 0.5) * 1.5;
      for (let s = 0; s < 4; s++) { const nx = px + 1.8 + rc() * 0.6, ny = py + (rc() - 0.5) * 1.6; cracks.push(kit.rod(g, [px, py, outSign * (TH / 2 + 0.3)], [nx, ny, outSign * (TH / 2 + 0.3)], 0.16, 0, { material: crackMat })); px = nx; py = ny; }
    }
    opens.forEach(o => (o.visible = false)); fuses.forEach(o => (o.visible = false)); cracks.forEach(o => (o.visible = false));
    walls.push({ g, L, angF, main, found, opens, fuses, cracks, outSign, mid });
  }
  walls.forEach(w => { w.outV = V3(Math.sin(w.angF), 0, Math.cos(w.angF)).multiplyScalar(w.outSign); });
  const angBis = Math.atan2(-((B[1] + C[1]) / 2 - A[1]), (B[0] + C[0]) / 2 - A[0]);
  // glass side + floors + diagrid
  const glassGeo = new THREE.BoxGeometry(C[0] - B[0] - 1, H, 0.6); glassGeo.translate(0, H / 2, 0);
  const glass = new THREE.Mesh(glassGeo, new THREE.MeshStandardMaterial({ color: 0x8fc3e2, transparent: true, opacity: 0.45, depthWrite: false, roughness: 0.15, metalness: 0.1 }));
  glass.position.set((B[0] + C[0]) / 2, 0, 20); tower.add(glass);
  const floorGeo = prismGeo(inset(TRI, 3), 0.6), floorMat = kit.mat(0xe6e2da), floors = [];
  for (let f = 1; f < NF; f++) { const m = new THREE.Mesh(floorGeo, floorMat); m.position.y = f * FH; m.receiveShadow = true; tower.add(m); floors.push(m); }
  const people = [];
  for (let f = 3; f < NF; f += 5) for (let n = 0; n < 3; n++) people.push(kit.person(tower, [-5 + n * 9 + (f % 3) * 3, f * FH + 0.6, 14], 1.2));
  const grid = [], gx = [B[0] + 0.5, B[0] + 19, B[0] + 37, B[0] + 55.5, C[0] - 0.5], gy = [0, 1, 2, 3, 4, 5, 6, 7].map(j => j * H / 7);
  const dgMat = kit.mat(0x55606b, { unique: true, metalness: 0.4, roughness: 0.5 });
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) {
    grid.push(kit.rod(tower, [gx[i], gy[j], 21], [gx[i + 1], gy[j + 1], 21], 0.55, 0, { material: dgMat }));
    grid.push(kit.rod(tower, [gx[i + 1], gy[j], 21], [gx[i], gy[j + 1], 21], 0.55, 0, { material: dgMat }));
  }
  for (const y of gy) grid.push(kit.rod(tower, [gx[0], y + 0.3, 21], [gx[4], y + 0.3, 21], 0.4, 0, { material: dgMat }));
  // basement wall under the glass side (seen only in the cutaway)
  const fgeoBC = new THREE.BoxGeometry(C[0] - B[0], 60, TH); fgeoBC.translate(0, -30, 0);
  const foundBC = new THREE.Mesh(fgeoBC, wallMat); foundBC.position.set((B[0] + C[0]) / 2, 0, 20); tower.add(foundBC); foundBC.visible = false;
  const basement = new THREE.Mesh(prismGeo(TRI, 1.5), kit.mat(0xa9a398)); basement.position.y = -14; tower.add(basement); basement.visible = false;
  const dimLine = kit.rod(scene, [56, 0, 22], [56, -60, 22], 0.6, 0xff6b3d);
  const lbl60 = kit.label(scene, '≈ 60 m', [76, -32, 22], 13, { color: '#ffd84a' });
  const fuseLbls = [kit.label(scene, 'FUSE', [0, 0, 0], 4.5, { color: '#ffb35c' }), kit.label(scene, 'FUSE', [0, 0, 0], 4.5, { color: '#ffb35c' })];
  const lblCrack = kit.label(scene, 'HAIRLINE ONLY', [0, 0, 0], 2.4, { color: '#ffffff' });
  const lblM = kit.label(scene, 'M 7.1', [TC.x + 20, 175, TC.z + 30], 22, { color: '#ff5a3c', stroke: '#ffffff' });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const refund = kit.bubble(scene, 'Refund!', [0, 0, 0], 1.6);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.2);
  const title = kit.label(scene, 'TORRE REFORMA', [0, 0, 0], 4);
  const sub = kit.label(scene, 'Mexico City', [0, 0, 0], 2);

  const allLabels = [lblProt, lbl246, lblClay, lblFirm, lblCols, lblSteel, lbl60, ...fuseLbls, lblCrack, lblM, refund, nextB, title, sub];
  allLabels.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const quake = t => {
    let a = 0;
    if (inS(t, 1, 2)) a = 0.5 * Math.min(1, (t - T0(1)) / 0.4);
    if (t >= T0(6) + 0.3 && t < T0(7)) a = 0.9;
    if (inS(t, 11, 12)) a = 0.8;
    if (t >= T0(15) + 0.3 && t < T0(16)) a = 1.3;
    return a;
  };
  const houseZ = t => t < T0(13) + 0.6 ? HOUSE.z : t < T0(14) ? lerp(HOUSE.z, HOUSE.zAside, prog(t, T0(13) + 0.6, 1.8)) : lerp(HOUSE.zAside, HOUSE.z, prog(t, T0(14) + 0.3, 2.6));
  const glassH = t => t < T0(8) ? 0 : H * prog(t, T0(8) + 0.2, D(8) - 0.2, ease.inOut);
  const fold = () => gus.children.forEach(c => { if (c.isGroup && c.userData.side) { c.rotation.x = c.userData.side * 0.3; c.scale.set(0.8, 1, 0.45); } });
  const unfold = () => gus.children.forEach(c => { if (c.isGroup && c.userData.side) c.scale.set(1, 1, 1); });
  const gusSpot = () => V3(house.position.x - 2.6, roofY + 1.15, house.position.z + 5.2);

  // ---------------- timeline ----------------
  on(t => {
    const q = quake(t), cutaway = inS(t, 1, 2) || inS(t, 12, 13);
    setGolden(prog(t, T0(17) - 0.2, 1.4));
    front.visible = !cutaway; cut.visible = cutaway;

    // traffic (bounces during quakes)
    cars.forEach((c, n) => { c.g.position.x = -440 + (((c.x0 + c.v * t) % 880) + 880) % 880; c.g.position.y = q * 0.5 * Math.abs(Math.sin(t * 17 + c.ph)); c.g.rotation.z = q * 0.04 * Math.sin(t * 13 + n); });
    sideCars.forEach(c => { c.g.position.z = -330 + (((c.z0 + c.v * t) % 360) + 360) % 360; c.g.position.y = q * 0.4 * Math.abs(Math.sin(t * 15 + c.z0)); c.g.visible = !(cutaway && c.g.position.z > 0); });
    walkers.forEach((w, n) => { w.p.position.set(-200 + (((w.x0 + 200) + w.v * t) % 400 + 400) % 400, 0.25 + Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z); });
    // city jiggle
    blocks.forEach((b, n) => { b.m.position.x = b.x + q * 0.35 * Math.sin(t * 24 + b.x * 0.07); b.m.scale.y = 1 + (inS(t, 1, 2) ? 0.03 * Math.sin(t * 9 + b.x * 0.05) : 0); b.m.position.y = b.y0 * b.m.scale.y; });
    // clay waves in the cutaway
    waves.forEach(w => { w.m.position.y = w.y + (inS(t, 1, 2) ? 3.2 * Math.sin(w.x * 0.045 - t * 6 + w.y * 0.1) * Math.min(1, (t - T0(1)) / 0.5) : 0); });
    vis(lblClay, t, T0(1) + 0.6, T0(2)); if (lblClay.visible) pop(lblClay, t, T0(1) + 0.6);

    // S0 ghost tower rising
    ghost.visible = t < T0(1); ghost.scale.y = Math.max(0.002, prog(t, 0.6, 2.6, ease.out));
    lbl246.position.y = H * ghost.scale.y + 16; vis(lbl246, t, 2.4, T0(1)); if (lbl246.visible) pop(lbl246, t, 2.4);

    // mansion
    house.position.z = houseZ(t); house.visible = !cutaway;
    house.position.x = HOUSE.x + q * 0.25 * Math.sin(t * 29);
    vis(lblProt, t, T0(2) + 0.5, T0(3)); if (lblProt.visible) pop(lblProt, t, T0(2) + 0.5);
    rails.visible = inS(t, 13, 15); if (rails.visible) rails.scale.x = prog(t, T0(13), 0.5, ease.out) || 0.001;
    pit.visible = t >= T0(13) + 2.4 && t < T0(14) + 1.6; if (pit.visible) pit.scale.y = Math.max(0.01, prog(t, T0(13) + 2.4, 0.5));
    pitCrew.forEach((p, n) => { p.position.x = HOUSE.x - 6 + ((n * 3 + t * 1.5) % 12); });

    // S3-S4 naive glass box
    naive.visible = inS(t, 3, 6) && t < T0(5) + 1.8;
    naive.scale.y = Math.max(0.002, t < T0(5) ? prog(t, T0(3) + 0.1, 1.8, ease.out) : 1 - prog(t, T0(5) + 0.1, 1.6));
    colMat.emissiveIntensity = inS(t, 4, 5) ? 0.5 + 0.5 * Math.sin((t - T0(4)) * 9) : 0;
    beams.forEach((b, n) => { const ta = T0(4) + 1.2 + n * 0.07; b.visible = inS(t, 4, 5) && t > ta; b.position.y = b.userData.y0 + 30 * (1 - prog(t, ta, 0.35, ease.in)); });
    vis(lblCols, t, T0(4) + 0.3, T0(5)); if (lblCols.visible) pop(lblCols, t, T0(4) + 0.3);
    vis(lblSteel, t, T0(4) + 2.0, T0(5)); if (lblSteel.visible) pop(lblSteel, t, T0(4) + 2.0);

    // S5-S6 concrete tube + crack
    tube.visible = inS(t, 5, 7); tube.scale.y = Math.max(0.002, prog(t, T0(5) + 0.1, 1.8, ease.out));
    crack.forEach((c, n) => { const k = clamp(prog(t, T0(6) + 0.5, D(6) * 0.7, ease.linear) * crack.length - n); kit.growRod(c, inS(t, 6, 7) ? k : 0); });

    // S7 the open book
    const open = prog(t, T0(7) + 0.3, 2.2, ease.inOut);
    tower.visible = t >= T0(7);
    walls.forEach(w => { w.g.rotation.y = lerp(angBis, w.angF, open); });
    // S8 glass + floors + diagrid
    const gh = glassH(t);
    glass.visible = gh > 0.5; glass.scale.y = Math.max(0.002, gh / H);
    floors.forEach(f => (f.visible = t >= T0(7) && (t >= T0(8) ? f.position.y < gh : false)));
    people.forEach(p => (p.visible = p.position.y < gh));
    grid.forEach(r => { const y0 = r.position.y, y1 = y0 + r.userData.len * Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(r.quaternion).y); kit.growRod(r, y1 - y0 < 1 ? (gh > y0 + 1 ? 1 : 0) : clamp((gh - y0) / (y1 - y0))); });
    // S9 slots, S10 fuses
    walls.forEach(w => {
      w.opens.forEach(o => { const ta = T0(9) + 0.05 + o.userData.row * (D(9) - 0.6) / 14; o.visible = t >= ta; if (o.visible) { const k = prog(t, ta, 0.35, ease.back); o.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1); } });
      const glow = inS(t, 10, 12) ? (inS(t, 10, 11) ? prog(t, T0(10) + 0.2, 0.5) : 0.6 + 0.4 * Math.sin(t * 14)) : (t >= T0(15) + 0.3 && t < T0(16) ? 0.6 + 0.4 * Math.sin(t * 16) : 0);
      w.fuses.forEach(f => (f.visible = glow > 0.02));
      fuseMat.emissiveIntensity = 0.3 + 1.4 * glow;
      w.found.visible = t >= T0(12); if (w.found.visible) w.found.scale.y = Math.max(0.01, prog(t, T0(12) + 0.3, 2.0, ease.out));
      w.cracks.forEach((c, n) => kit.growRod(c, t >= T0(16) ? clamp(prog(t, T0(16) + 0.4, 1.4, ease.linear) * 4 - (n % 4)) : 0));
    });
    foundBC.visible = basement.visible = t >= T0(12); if (foundBC.visible) foundBC.scale.y = Math.max(0.01, prog(t, T0(12) + 0.3, 2.0, ease.out));
    kit.growRod(dimLine, inS(t, 12, 13) ? prog(t, T0(12) + 0.6, 1.8, ease.out) : 0);
    vis(lbl60, t, T0(12) + 2.2, T0(13)); if (lbl60.visible) pop(lbl60, t, T0(12) + 2.2);
    vis(lblFirm, t, T0(12) + 1.0, T0(13)); if (lblFirm.visible) pop(lblFirm, t, T0(12) + 1.0);
    // sway
    tower.rotation.z = (inS(t, 11, 12) ? 0.012 : t >= T0(15) + 0.3 && t < T0(16) ? 0.018 : 0) * Math.sin(t * 5.5);
    tower.position.x = q * 0.2 * Math.sin(t * 31);
    vis(lblM, t, T0(15) + 0.6, T0(16)); if (lblM.visible) pop(lblM, t, T0(15) + 0.6);

    // Gus: lands on the mansion roof (S13), rides it back (S14), final (S18)
    let gOn = false; const gs = gusSpot();
    if (inS(t, 13, 15)) {
      gOn = true; const k = prog(t, T0(13) + 0.2, 1.3, ease.out);
      gus.position.set(gs.x + lerp(-26, 0, k), gs.y + lerp(16, 0, k), gs.z + lerp(18, 0, k)); gus.rotation.y = -0.4 + (k > 0.98 ? 0.15 * Math.sin(t * 3) : 0); unfold(); gus.userData.flap(t, k < 0.98); if (k >= 0.98) fold();
      if (inS(t, 14, 15) && t > T0(14) + 3.0) { unfold(); gus.rotation.y = -1.1; gus.position.y = gs.y + Math.abs(Math.sin((t - T0(14)) * 10)) * 0.4; gus.userData.flap(t, true); }
    } else if (t >= T0(18)) {
      gOn = true; gus.position.copy(gs); gus.rotation.y = -1.9 + 0.25 * Math.sin(t * 4); gus.userData.flap(t, false); fold();
    }
    gus.visible = gOn;
    vis(refund, t, T0(14) + 3.0, T0(15));
    vis(title, t, T0(17) + 0.5, T0(18)); vis(sub, t, T0(17) + 1.0, T0(18));
    vis(nextB, t, T0(18) + 0.4, 1e9);
    fuseLbls.forEach((l, n) => { vis(l, t, T0(10) + 0.6 + n * 0.5, T0(11)); if (l.visible) pop(l, t, T0(10) + 0.6 + n * 0.5); });
    vis(lblCrack, t, T0(16) + 1.6, T0(17)); if (lblCrack.visible) pop(lblCrack, t, T0(16) + 1.6);
  });

  // screen-anchored overlays + caption-band guard, run after the camera is placed each frame
  const nd = new THREE.Vector3(), camF = new THREE.Vector3();
  const toScreen = (spr, x, y, hN, k, depth = 40) => {   // place sprite so its centre is at NDC (x, y), height hN in NDC
    camera.getWorldDirection(camF);
    const half = depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const p = camera.position.clone().addScaledVector(camF, depth);
    const r = V3().setFromMatrixColumn(camera.matrixWorld, 0), u = V3().setFromMatrixColumn(camera.matrixWorld, 1);
    p.addScaledVector(r, x * half).addScaledVector(u, y * half);
    spr.position.copy(p); const b = spr.userData.baseScale; const s = hN * half / b.y * k;
    spr.scale.set(b.x * s, b.y * s, 1);
  };
  const band = 0.16;
  const guard = () => {
    const u = V3().setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(camF);
    for (const o of allLabels) {
      if (!o.visible || o === title || o === sub || o === nextB) continue;
      nd.copy(o.position).project(camera); if (nd.z > 1) continue;
      const d = o.position.clone().sub(camera.position).dot(camF), half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const hN = o.scale.y / half, cy = nd.y + (0.5 - o.center.y) * hN;
      const top = cy + hN / 2, bot = cy - hN / 2;
      if (top < -band || bot > band) continue;
      const shift = cy >= 0 ? (band + 0.02 - bot) : (-band - 0.02 - top);
      o.position.addScaledVector(u, shift * half);
    }
  };
  const post = t => {
    if (title.visible) toScreen(title, 0, 0.66, 0.16, prog(t, T0(17) + 0.5, 0.45, ease.back));
    if (sub.visible) toScreen(sub, 0, 0.45, 0.09, prog(t, T0(17) + 1.0, 0.45, ease.back));
    if (refund.visible) {
      const head = gus.localToWorld(V3(0.7, 1.35, 0)); nd.copy(head).project(camera);
      camera.getWorldDirection(camF); const depth = head.clone().sub(camera.position).dot(camF);
      toScreen(refund, nd.x + 0.15, nd.y - 0.02, 0.18, prog(t, T0(14) + 3.0, 0.4, ease.back), depth);
    }
    if (nextB.visible) {
      // beside Gus's head (head ≈ local (0.68, 1.2) × 1.6)
      const head = gus.localToWorld(V3(0.7, 1.35, 0)); nd.copy(head).project(camera);
      camera.getWorldDirection(camF); const depth = head.clone().sub(camera.position).dot(camF);
      toScreen(nextB, nd.x + 0.17, Math.min(nd.y - 0.09, -0.32), 0.13, prog(t, T0(18) + 0.4, 0.4, ease.back), depth);
      nextB.position.addScaledVector(V3().setFromMatrixColumn(camera.matrixWorld, 0), 0);
    }
    if (fuseLbls[0].visible) {
      // pin FUSE labels just outside two glowing strips near the camera
      const w = walls[0];
      const r0 = clamp(Math.round((camera.position.y / FH - 4.5) / 4), 0, 11);
      [[1, r0], [2, r0 + 1]].forEach(([ci, row], n) => {
        const f = w.fuses[row * 4 + ci], p = f.getWorldPosition(V3()); p.addScaledVector(w.outV, 4); p.y += n ? 3.5 : -3.5;
        fuseLbls[n].position.copy(p);
      });
    }
    if (lblCrack.visible) { const w = walls[1], p = w.cracks[4].getWorldPosition(V3()); p.addScaledVector(w.outV, 5); p.y += 7; lblCrack.position.copy(p); }
    guard();
  };

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera), t => quake(t) * 0.6, post);
  const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const mv = (t0, p0, l0, p1, l1, e = ease.cruise) => dir.follow(t0, (t, u) => ({ pos: L3(p0, p1, e(u)), look: L3(l0, l1, e(u)) }));
  const wallCam = (w, along, dist, y) => { const a = A[0] + Math.cos(w.angF) * along, z = A[1] - Math.sin(w.angF) * along; return [a + w.outV.x * dist, y, z + w.outV.z * dist]; };
  const wallPt = (w, along, y) => [A[0] + Math.cos(w.angF) * along, y, A[1] - Math.sin(w.angF) * along];
  const W0 = walls[0], W1 = walls[1];
  // S0 hook: low and fast down the avenue between traffic and the median trees, rising to the rising ghost tower
  dir.follow(0, (t, u) => {
    const k = ease.linear(u), kk = ease.inOut(u);
    return { pos: [lerp(-330, -180, k), lerp(4.5, 32, ease.in(u) * 0.5 + kk * 0.5), lerp(61, 90, kk)], look: L3([-230, 4, 56], [7, 132, 0], kk) };
  });
  mv(T0(1), [95, 8, 150], [-5, -32, 0], [-55, 22, 128], [-20, -26, 0]);                                  // S1 clay cutaway
  mv(T0(2), [14, 15, 108], [-44, 6, 28], [-30, 6, 50], [-44, 7, 28]);                                        // S2 mansion
  mv(T0(3), [205, 54, 125], [7, 100, 0], [95, 54, 150], [7, 125, 0]);                                          // S3 glass box rises
  mv(T0(4), [84, 19, 68], [4, 22, 0], [48, 8, 40], [0, 15, 6]);                                              // S4 columns + steel
  mv(T0(5), [235, 53, 155], [7, 100, 10], [55, 53, 215], [7, 112, 12]);                                     // S5-S6 concrete tube, crack
  mv(T0(7), [190, 330, 250], [7, 140, 0], [-150, 310, 250], [7, 150, 0]);                                    // S7 open book
  dir.follow(T0(8), (t, u) => { const g = Math.max(30, glassH(t)); return { pos: [lerp(80, -30, u), g * 0.7 + 62, lerp(185, 170, u)], look: [7, g * 0.85, 20] }; });  // S8
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u), y = lerp(20, 150, k); return { pos: wallCam(W0, lerp(-35, -5, k), lerp(95, 55, k), y), look: wallPt(W0, lerp(40, 36, k), y + 10) }; }); // S9-S10
  mv(T0(11), [250, 56, -70], [7, 115, 0], [215, 56, 110], [7, 125, 0]);                                       // S11 sway
  mv(T0(12), [150, 12, 205], [10, -20, 0], [78, -50, 118], [10, -40, 0]);                                  // S12 foundations
  mv(T0(13), [-128, 42, 98], [-44, 2, 18], [-78, 14, 54], [-44, 4, 14]);                                     // S13 house slides aside
  dir.follow(T0(14), (t, u) => { const g = gusSpot(), d = lerp(14, 8.5, u), a = lerp(1.0, 0.15, ease.cruise(u)); return { pos: [g.x + d * Math.sin(a), g.y + 0.8 + d * 0.12, g.z + d * Math.cos(a)], look: [g.x, g.y + 1.0 - d * 0.466 * 0.42, g.z] }; }); // S14 Gus ride
  mv(T0(15), [-260, 75, 66], [20, 95, 10], [-160, 55, 64], [15, 105, 10]);                                    // S15 quake over the avenue
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: wallCam(W1, lerp(-16, 14, k), lerp(42, 26, k), lerp(22, 42, k)), look: wallPt(W1, lerp(24, 34, k), lerp(34, 40, k)) }; }); // S16 cracks
  mv(T0(17), [-270, 50, 80], [7, 140, 0], [-95, 52, 88], [7, 125, 0], ease.cruise);                          // S17 reveal
  dir.follow(T0(18), (t, u) => {                                                                              // S18 Gus finale: camera moves toward him
    const g = gusSpot().add(V3(0, 1.0, 0)), d = lerp(9, 5.2, ease.cruise(u)), dv = V3(-0.55, 0.12, 0.83).normalize().applyAxisAngle(V3(0, 1, 0), lerp(0.55, -0.2, u));
    return { pos: [g.x + dv.x * d, g.y + dv.y * d, g.z + dv.z * d], look: [g.x, g.y + d * 0.466 * 0.64, g.z] };
  });

  // punches on punchlines and numbers
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([at(/^246/), T0(1) + 0.3, T0(4), T0(6) + 0.5, T0(7), T0(10), at(/^60/), T0(14) + 3.0, at(/^7/), T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.4, T0(1) + 0.6, T0(2) + 0.5, T0(4) + 0.3, T0(4) + 2.0, T0(12) + 2.2, T0(14) + 3.0, T0(15) + 0.6, T0(17) + 0.5, T0(18) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 0.5, type: 'thud' }, { t: T0(10) + 0.3, type: 'ding' }, { t: T0(13) + 2.4, type: 'thud' }, { t: T0(14) + 2.9, type: 'thud' }, { t: T0(15) + 0.3, type: 'thud' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: close shots must see their subject (logs only)
  const occ = []; scene.traverse(o => o.isMesh && o.visible !== false && occ.push(o));
  const checks = [[T0(2) + 0.2, () => [HOUSE.x, 6, HOUSE.z + 5]], [T0(14) + 1, () => gusSpot().toArray()], [T0(18) + 0.5, () => gusSpot().add(V3(0, 1, 0)).toArray()]];
  for (const [t, subj] of checks) {
    updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
    const own = new Set(); [house, gus].forEach(g => g.traverse(x => own.add(x)));
    if (!kit.isClear(occ.filter(o => !own.has(o) && o.visible), camera.position.toArray(), subj(), 1.0)) console.error(`torre-reforma: view blocked at t=${t.toFixed(1)}`);
  }

  console.error(`torre-reforma: ${blocks.length} city blocks, ${walls[0].opens.length * 2} openings, ${grid.length} diagrid rods`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
