// Sydney Opera House — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { R_SPHERE, PT, makeShell, shellPoint, shellNormal, shellGeometry, revealBelow, shellOutline, ribSegments, tileTextures, liveLabel, ferry, sailboat, harbourBridge } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (...a) => new THREE.Vector3(...a);
  scene.fog.near = 380; scene.fog.far = 1300;

  // ---------------- world: harbour, Bennelong Point, city, bridge ----------------
  kit.water(scene, [4000, 4000], [0, -0.8, 0]);
  const LAND = 0xd9d2bf;
  kit.box(scene, [2400, 3, 900], LAND, [0, -2.5, 545]);                 // south shore (city side)
  kit.box(scene, [140, 3, 240], 0xcfc6b0, [0, -2.5, -30]);               // Bennelong Point
  kit.box(scene, [2400, 3, 900], 0xa9c48a, [0, -2.5, -830]);             // north shore
  kit.plane(scene, [270, 240], P.grass, [195, 0.55, 215]);               // Botanic Garden
  kit.city(scene, [-620, 150, -60, 560], { seed: 21, minH: 20, maxH: 150, cell: 26, fill: 0.85 }); // CBD
  kit.city(scene, [-620, 340, 560, 620], { seed: 22, minH: 10, maxH: 60, cell: 26, fill: 0.7 });
  kit.city(scene, [-700, -720, 600, -420], { seed: 23, minH: 6, maxH: 26, cell: 22, fill: 0.55 }); // north shore houses
  kit.box(scene, [120, 1, 14], 0xb9b2a2, [-125, 0, 88]);                 // Circular Quay wharf
  const rT = rng(9);
  for (let i = 0; i < 90; i++) { const x = 70 + rT() * 260, z = 100 + rT() * 230; if (x > 170 && x < 270 && z > 110 && z < 190) continue; if (x > 90 && x < 180 && z > 235 && z < 300) continue; kit.tree(scene, [x, 0.5, z], 1.6 + rT() * 1.4); }
  const BX = -230;
  const bridge = harbourBridge(kit, scene, BX, 95, -395);
  const bridgeCars = [];
  for (let n = 0; n < 40; n++) bridgeCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI / 2 : -Math.PI / 2), lane: n % 2 ? -5 : 5, v: n % 2 ? -24 : 24, z0: n * 37 });
  on(t => bridgeCars.forEach(b => { const z = -520 + (((b.z0 * 9 + b.v * t) % 760) + 760) % 760; b.c.position.set(BX + b.lane + (b.lane > 0 ? 3 : -3), bridge.deckY, z); }));
  const walkers = [];
  for (let n = 0; n < 14; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1.3), z0: n * 31, v: n % 2 ? 1.6 : -1.4 });
  on(t => walkers.forEach(w => { const z = -300 + (((w.z0 + w.v * t) % 380) + 380) % 380; w.p.position.set(BX + 14.5, bridge.deckY, z); }));
  // bored bridge walkers (S3)
  const bored = [kit.person(scene, [BX + 15, bridge.deckY, -16], 1.3), kit.person(scene, [BX + 15, bridge.deckY, -19], 1.3)];
  bored.forEach(p => (p.rotation.y = Math.PI / 2));
  const bub1 = kit.bubble(scene, 'Boring!', [BX + 15.5, bridge.deckY + 3.2, -17.5], 2.4); bub1.visible = false;

  // boats
  const ferries = [];
  for (let n = 0; n < 7; n++) ferries.push({ g: ferry(kit, scene), z: [-212, -250, -300, -175, -330, -270, -230][n], v: [16, -12, 10, -14, 9, 13, -11][n], x0: [0, 300, 120, 520, 260, 700, 430][n] });
  on(t => ferries.forEach((f, n) => { const x = -700 + (((f.x0 + 40 + f.v * t) % 1400) + 1400) % 1400; f.g.position.set(x, 0, f.z); f.g.rotation.y = f.v > 0 ? 0 : Math.PI; f.g.position.y = Math.sin(t * 2 + n) * 0.12; }));
  const quayFerry = ferry(kit, scene);
  on(t => { const u = ((t * 0.035) % 1); const k = u < 0.5 ? u * 2 : 2 - u * 2; quayFerry.position.set(-110, 0, lerp(70, -160, ease.inOut(k))); quayFerry.rotation.y = u < 0.5 ? Math.PI / 2 : -Math.PI / 2; });
  const boats = [];
  const boatSpots = [[-150, -232], [-122, -206], [-98, -246], [-84, -198], [-165, -190], [-60, -225], [110, -120], [140, -80], [95, -170], [170, -150], [-120, -300], [60, -260], [200, -220], [-30, -190], [30, -200], [150, -40], [-75, -168], [-96, -178], [-58, -186], [-128, -238], [-112, -222], [-200, -272], [-185, -285], [-170, -258], [-140, -262], [-152, -248], [-108, -200], [-130, -212], [-92, -186], [-66, -176]];
  boatSpots.forEach(([x, z], n) => { const b = sailboat(kit, scene, n % 3 ? 0xffffff : 0x2f4f7a); boats.push({ g: b, x, z, v: 2 + (n % 4), ph: n }); });
  on(t => boats.forEach(b => { b.g.position.set(b.x + Math.sin(t * 0.15 + b.ph) * 14 + b.v * t * 0.6, 0, b.z + Math.cos(t * 0.1 + b.ph) * 6); b.g.rotation.set(0.12 + Math.sin(t * 1.3 + b.ph) * 0.06, 0.4 + b.ph, 0); }));

  // ---------------- S0 / S1: empty site, then the naive box ----------------
  const siteLbl = kit.label(scene, 'YOUR SITE', [-10, 30, -90], 16); siteLbl.visible = false;
  const naiveMat = kit.mat(0xbdb8ae, { unique: true, transparent: true });
  const naive = kit.box(scene, [96, 30, 160], 0, [0, 0.5, -40], { material: naiveMat });
  const naiveBands = [6, 13, 20, 27].map(y => { const b = kit.box(scene, [96.4, 2.2, 160.4], 0x6d8ea8, [0, y, -40], { roughness: 0.3 }); b.userData.y = y; return b; });
  const naiveGroup = [naive, ...naiveBands];

  // ---------------- podium + stairs ----------------
  const podMat = kit.mat(0xd8c3a0, { unique: true, transparent: true });
  const podium = new THREE.Group(); scene.add(podium);
  kit.box(podium, [100, PT - 0.5, 170], 0, [0, 0.5, -40], { material: podMat });
  kit.box(podium, [102, 0.8, 172], 0xc8b08a, [0, PT - 0.8, -40]);
  const stairs = new THREE.Group(); podium.add(stairs);
  for (let k = 0; k < 12; k++) kit.box(stairs, [92, (k + 1) * (PT - 0.5) / 12, 3.2], 0xe2d3b6, [0, 0.5, 45 + 38.4 - (k + 0.5) * 3.2]);
  // machinery inside (S5 cut-away)
  const mach = new THREE.Group(); scene.add(mach); mach.visible = false;
  const gears = [], lifts = [];
  for (const x of [-22, 24]) {
    for (let k = 0; k < 3; k++) { const g = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.2, 10), kit.mat(0xe08a3c)); g.rotation.x = Math.PI / 2; g.position.set(x - 8 + k * 8, 5, -30 + k * 6); mach.add(g); gears.push(g); }
    for (let k = 0; k < 3; k++) { const l = kit.box(mach, [10, 1, 10], 0x7a8794, [x - 12 + k * 12, 1, -70]); lifts.push(l); }
    kit.box(mach, [36, 0.4, 60], 0x5b6670, [x, 0.6, -50]);
  }
  const crew = kit.crowd(mach, 14, [-40, -100, 40, -10], 0.8, 5);
  const lblMach = kit.label(scene, 'BACKSTAGE INSIDE', [0, PT + 9, 10], 5.5); lblMach.visible = false;
  const stairCrowd = [];
  for (let n = 0; n < 70; n++) stairCrowd.push({ p: kit.person(scene, [0, 0, 0], 1.2), x: -42 + ((n * 37) % 84), ph: (n * 0.137) % 1, v: 0.05 + (n % 5) * 0.012 });
  const plaza = kit.crowd(scene, 60, [-60, 84, 60, 120], 0.5, 12);

  // ---------------- shells ----------------
  const defs = [
    { x: -22, zb: -100, w: 32, h: 30, dir: -1 }, { x: -22, zb: -74, w: 38, h: 43, dir: -1 }, { x: -22, zb: -44, w: 42, h: 54, dir: -1 }, { x: -22, zb: -30, w: 38, h: 32, dir: 1 },
    { x: 24, zb: -97, w: 28, h: 26, dir: -1 }, { x: 24, zb: -72, w: 33, h: 37, dir: -1 }, { x: 24, zb: -44, w: 36, h: 46, dir: -1 }, { x: 24, zb: -32, w: 34, h: 28, dir: 1 },
    { x: -30, zb: 26, w: 20, h: 16, dir: -1 }, { x: -30, zb: 30, w: 20, h: 12, dir: 1 },
  ];
  const shells = defs.map(makeShell);
  const NS = shells.length;
  const sketchMat = kit.mat(0xfbfbf7, { unique: true }); sketchMat.side = THREE.DoubleSide;
  const lineMat = new THREE.LineBasicMaterial({ color: 0x2a2f36 });
  const glassMat = kit.mat(0x7fa6c4, { unique: true, roughness: 0.2, metalness: 0.2 }); glassMat.side = THREE.DoubleSide;
  const glassGeo = s => { const g = new THREE.BufferGeometry().setFromPoints([s.BL, s.BR, s.T.clone().lerp(V3(s.x, PT, s.zb), 0.04)]); g.computeVertexNormals(); return g; };
  const sketch = shells.map(s => {
    const piv = new THREE.Group(); const base = V3(s.x, PT, s.zb); piv.position.copy(base); scene.add(piv);
    const inner = new THREE.Group(); inner.position.copy(base).multiplyScalar(-1); piv.add(inner);
    const m = new THREE.Mesh(shellGeometry(s, 16, 0), sketchMat); m.castShadow = m.receiveShadow = true; inner.add(m);
    inner.add(new THREE.Line(shellOutline(s, 0.35), lineMat));
    inner.add(new THREE.Mesh(glassGeo(s), glassMat));
    piv.visible = false; return piv;
  });
  // patches on the big sphere (S12-S13)
  const SPH = V3(0, 175, -40);
  const patchMat = kit.mat(0xff8a3d, { unique: true, emissive: 0xff6b1d, emissiveIntensity: 0.25 }); patchMat.side = THREE.DoubleSide;
  const patches = shells.map((s, n) => {
    const g = new THREE.Group(); scene.add(g);
    const m = new THREE.Mesh(shellGeometry(s, 14, 0.6), patchMat); m.position.copy(s.c).multiplyScalar(-1); m.castShadow = true; g.add(m);
    const ol = new THREE.Line(shellOutline(s, 0.9), lineMat); ol.position.copy(s.c).multiplyScalar(-1); g.add(ol);
    g.userData.phi = (n / NS) * Math.PI * 2 + 0.5; g.userData.tilt = (n % 3 - 1) * 0.35; g.visible = false; return g;
  });
  const sphereMat = kit.mat(0x9cc7e6, { unique: true, transparent: true, opacity: 0.22 }); sphereMat.depthWrite = false;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(R_SPHERE, 40, 28), sphereMat); sphere.position.copy(SPH); scene.add(sphere);
  const sphereWire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(R_SPHERE + 0.3, 20, 12)), new THREE.LineBasicMaterial({ color: 0x3f79a8, transparent: true, opacity: 0.45 }));
  sphereWire.position.copy(SPH); scene.add(sphereWire);
  const radiusRod = kit.rod(scene, SPH.toArray(), SPH.clone().add(V3(R_SPHERE * 0.8, R_SPHERE * 0.6, 0)).toArray(), 0.9, 0xe8402f);
  const lblR = kit.label(scene, 'R = 75 m', [70, 140, 10], 18);
  const lblOne = kit.label(scene, 'ONE SPHERE', SPH.clone().add(V3(0, R_SPHERE + 22, 0)).toArray(), 16);
  [sphere, sphereWire, radiusRod, lblR, lblOne].forEach(o => (o.visible = false));

  // concrete shells + ribs (S14-S15), tiles (S16+), grime (S17)
  const concMat = kit.mat(0xb9b4aa, { unique: true }); concMat.side = THREE.DoubleSide;
  const conc = shells.map(s => { const m = new THREE.Mesh(shellGeometry(s, 18, 0), concMat); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return m; });
  const segs = shells.flatMap(s => ribSegments(s, s.w > 30 ? 9 : 6, s.h > 30 ? 9 : 6, 0.45)).sort((a, b) => a.y - b.y);
  const ribMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xd2cdc2), segs.length);
  segs.forEach((sg, n) => ribMesh.setMatrixAt(n, sg.m)); ribMesh.castShadow = ribMesh.receiveShadow = true; ribMesh.count = 0; scene.add(ribMesh);
  const segYs = segs.map(s => s.y);
  const countBelow = y => { let lo = 0, hi = segYs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (segYs[m] < y) lo = m + 1; else hi = m; } return lo; };
  const { map: tileMap, rmap: tileR } = tileTextures();
  const tileMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tileMap, roughnessMap: tileR, roughness: 1, metalness: 0.05, side: THREE.DoubleSide });
  const tiles = shells.map(s => { const m = new THREE.Mesh(shellGeometry(s, 22, 1.0), tileMat); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return m; });
  const glassF = shells.map(s => { const m = new THREE.Mesh(glassGeo(s), glassMat); m.visible = false; scene.add(m); return m; });
  const grimeMat = kit.mat(0x5e5a50, { unique: true, transparent: true, opacity: 0.6 }); grimeMat.depthWrite = false;
  const grime = shells.map(s => { const m = new THREE.Mesh(shellGeometry(s, 14, 1.25), grimeMat); m.visible = false; scene.add(m); return m; });
  const shellMinY = PT, shellMaxY = Math.max(...shells.map(s => s.T.y)) + 1;

  // ---------------- S8: 233 competition entries in the gardens ----------------
  const EC = V3(220, 0.5, 150);
  const entryN = 233, cols = 18;
  const entryMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 0.35, 2.4), kit.mat(0xffffff), entryN);
  const eR = rng(233), em = new THREE.Matrix4(), ec = new THREE.Color();
  const ours = 161;
  for (let n = 0; n < entryN; n++) {
    const i = n % cols, j = Math.floor(n / cols);
    em.makeRotationY((eR() - 0.5) * 0.2); em.setPosition(EC.x + (i - cols / 2) * 4.4, 1.4, EC.z + (j - 6.5) * 3.8);
    entryMesh.setMatrixAt(n, em); entryMesh.setColorAt(n, ec.setHSL(0.08 + eR() * 0.5, 0.15, 0.62 + eR() * 0.25));
  }
  entryMesh.castShadow = true; scene.add(entryMesh);
  const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 1.2, 0.3), kit.mat(0x6b5a48), entryN);
  for (let n = 0; n < entryN; n++) { const i = n % cols, j = Math.floor(n / cols); em.makeTranslation(EC.x + (i - cols / 2) * 4.4, 1.1, EC.z + (j - 6.5) * 3.8); legs.setMatrixAt(n, em); }
  scene.add(legs);
  const oursPos = V3(EC.x + ((ours % cols) - cols / 2) * 4.4, 1.6, EC.z + (Math.floor(ours / cols) - 6.5) * 3.8);
  const oursG = new THREE.Group(); oursG.position.copy(oursPos); scene.add(oursG);
  kit.box(oursG, [3.4, 0.4, 2.6], 0xf2c14e, [0, 0, 0], { emissive: 0xf2a400, emissiveIntensity: 0.35, unique: true });
  const mini = new THREE.Group(); mini.scale.setScalar(0.022); mini.position.set(0, 0.4 - PT * 0.022, 40 * 0.022); oursG.add(mini);
  shells.forEach(s => { const m = new THREE.Mesh(shellGeometry(s, 8, 0), sketchMat); mini.add(m); });
  const judges = [kit.person(scene, [oursPos.x - 3, 0.5, oursPos.z + 4], 1.1), kit.person(scene, [oursPos.x + 1, 0.5, oursPos.z + 4.5], 1.1), kit.person(scene, [oursPos.x + 4, 0.5, oursPos.z + 3], 1.1)];
  const lbl233 = kit.label(scene, '233 ENTRIES', [EC.x - 4, 15, EC.z - 8], 6); lbl233.visible = false;
  const lblWin = kit.label(scene, 'WINNER', [oursPos.x, 6.5, oursPos.z], 2.6, { color: '#ffd84a' }); lblWin.visible = false;

  // ---------------- S9-S11: question marks, custom moulds, failed curves ----------------
  const qms = [[-22, 72, -55], [24, 62, -60], [-22, 56, -95], [24, 48, -90]].map(p => { const l = kit.label(scene, '?', p, 9, { color: '#ffd84a' }); l.visible = false; return l; });
  const YC = V3(135, 0.5, 268);
  const moulds = [], mR = rng(44);
  for (let n = 0; n < 42; n++) {
    const g = new THREE.Group(); g.position.set(YC.x + ((n % 7) - 3) * 9, 0.5, YC.z + (Math.floor(n / 7) - 2.5) * 9); scene.add(g);
    const col = new THREE.Color().setHSL(mR(), 0.45, 0.6).getHex();
    const kind = n % 3;
    if (kind === 0) kit.box(g, [3 + mR() * 4, 1 + mR() * 3, 2 + mR() * 4], col, [0, 0, 0]);
    else if (kind === 1) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1 + mR() * 2, 1.5 + mR() * 2, 1 + mR() * 3, 5 + n % 4), kit.mat(col)); m.position.y = 1.2; m.castShadow = true; g.add(m); }
    else { const m = new THREE.Mesh(new THREE.TorusGeometry(2 + mR(), 0.6 + mR() * 0.5, 6, 10, 1 + mR() * 3), kit.mat(col)); m.position.y = 1.5; m.rotation.x = mR() * 2; m.castShadow = true; g.add(m); }
    g.rotation.y = mR() * 6; g.visible = false; moulds.push(g);
  }
  const yardWorkers = []; for (let n = 0; n < 10; n++) yardWorkers.push(kit.person(scene, [0, 0.5, 0], 1.2));
  const lblMould = kit.label(scene, '1 PIECE = 1 MOULD', [YC.x, 14, YC.z - 4], 5.2); lblMould.visible = false;
  const lblYear = liveLabel(scene, [0, 86, -45], 12, { maxChars: 6 }); lblYear.visible = false;
  const lblX = kit.label(scene, 'X', [0, 70, -40], 20, { color: '#ff4a2e', stroke: '#ffffff' }); lblX.visible = false;

  // ---------------- S14: identical moulds, crane, counter ----------------
  const ML = new THREE.Group(); scene.add(ML);
  const lineSegs = [];
  for (let k = 0; k < 5; k++) { kit.box(ML, [7, 1.6, 9], 0x7d6a55, [60, 0.5, -96 + k * 16]); kit.box(ML, [5.6, 0.4, 7.6], 0x5b4c3e, [60, 2.1, -96 + k * 16]); }
  for (let k = 0; k < 5; k++) lineSegs.push(kit.box(ML, [2, 1, 6.5], 0xd2cdc2, [60, 2.2, -96 + k * 16]));
  const lblSame = kit.label(scene, 'SAME MOULD', [60, 9, -40], 3.6); lblSame.visible = false;
  ML.visible = false;
  const cr = kit.crane(scene, [-66, -20], 92, 70); cr.group.visible = false;
  const lblCount = liveLabel(scene, [34, 46, -40], 6.5, { maxChars: 12 }); lblCount.visible = false;

  // ---------------- S16-S18: tiles counter, rain, Gus ----------------
  const lblTiles = kit.label(scene, '1,056,006 TILES', [-10, 66, -15], 10); lblTiles.visible = false;
  const lblSwe = kit.label(scene, 'MADE IN SWEDEN', [-10, 55, -15], 6, { color: '#ffd84a' }); lblSwe.visible = false;
  const rainN = 1400, rainMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 2.4, 0.07), kit.mat(0xd8eaf6, { transparent: true, opacity: 0.75 }), rainN);
  rainMesh.castShadow = false; scene.add(rainMesh); rainMesh.visible = false;
  const rainR = rng(77), rainSeeds = Array.from({ length: rainN }, () => [rainR(), rainR(), rainR()]);
  const clouds = new THREE.Group(); scene.add(clouds); clouds.visible = false;
  const cR = rng(31);
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + cR() * 7, 0), kit.mat(0x9aa3ad)); m.position.set((cR() - 0.5) * 70, 0, (cR() - 0.5) * 40); m.scale.y = 0.6; clouds.add(m); }
  const lblClean = kit.label(scene, 'RAIN = FREE CLEANING', [0, 0, 0], 1.6, { depthTest: false }); lblClean.visible = false;
  // close-up point on the west hall's tallest shell (S17) and Gus's perch (S18)
  const sW = shells[2], sE = shells[6], sTop = shells[2];
  const tileP = shellPoint(sW, 0.58, 0.17, 0.25, 1.0), tileN = shellNormal(sW, tileP);
  let gusBest = null;
  for (let i = 1; i < 8; i++) for (let j = 1; j < 8 - i; j++) { const wt = i / 10, wr = j / 10, wl = 1 - wt - wr; if (wl < 0.1 || wt > 0.5) continue; const p = shellPoint(sE, wl, wr, wt, 1.0), n = shellNormal(sE, p); const score = n.y + (p.x > sE.x ? 0.2 : 0); if (!gusBest || score > gusBest.score) gusBest = { p, n, score }; }
  const GP = gusBest.p, GN = gusBest.n;
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const splat = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), kit.mat(0xffffff, { roughness: 0.4 })); splat.scale.set(1.3, 0.25, 1.1); scene.add(splat); splat.visible = false;
  const splatPos = GP.clone().add(V3(-2.6, 0, 1.4)); { const d = splatPos.clone().sub(sE.c).normalize(); splatPos.copy(sE.c).addScaledVector(d, R_SPHERE + 1.1); }
  splat.position.copy(splatPos); splat.quaternion.setFromUnitVectors(V3(0, 1, 0), splatPos.clone().sub(sE.c).normalize());
  const gusBub = kit.bubble(scene, 'Hey!', [0, 0, 0], 2.2); gusBub.visible = false;
  const gusProud = kit.bubble(scene, 'Ha!', [0, 0, 0], 2.0); gusProud.visible = false;

  // ---------------- S19: finale props ----------------
  const BAR = V3(-60, 0.5, 62);
  const bar7 = kit.box(scene, [8, 3, 8], 0x6cc3a0, [BAR.x - 8, 0.5, BAR.z]);
  const bar102 = kit.box(scene, [8, 1, 8], 0xe86a5c, [BAR.x + 6, 0.5, BAR.z], { unique: true });
  const lbl7 = kit.label(scene, 'A$7M', [BAR.x - 8, 9, BAR.z + 2], 4.5); const lbl102 = kit.label(scene, 'A$102M', [BAR.x + 6, 52, BAR.z + 2], 5.5);
  const lbl1973 = kit.label(scene, 'OPENED 1973', [0, 92, -40], 13); const lblHer = kit.label(scene, 'WORLD HERITAGE', [0, 92, -40], 13, { color: '#ffd84a' });
  [bar7, bar102, lbl7, lbl102, lbl1973, lblHer].forEach(o => (o.visible = false));
  const fwN = 5, fwP = 46, fwMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), fwN * fwP);
  const fwR = rng(5), fwDirs = [], fwCols = [0xffd84a, 0xff6b3d, 0x7fd3ff, 0xff8ad8, 0xb6ff7a];
  for (let b = 0; b < fwN; b++) for (let k = 0; k < fwP; k++) { const d = V3(fwR() - 0.5, fwR() - 0.5, fwR() - 0.5).normalize(); fwDirs.push(d); fwMesh.setColorAt(b * fwP + k, new THREE.Color(fwCols[b])); }
  const fwOrig = [[-60, 110, -200], [40, 130, -230], [120, 100, -170], [-120, 120, -150], [10, 150, -260]];
  scene.add(fwMesh); fwMesh.visible = false; fwMesh.frustumCulled = false;
  const title = kit.label(scene, 'SYDNEY OPERA HOUSE', [-10, 100, -45], 14); const sub = kit.label(scene, 'Sydney · 1973', [-10, 87, -45], 8);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);
  [title, sub, nextB].forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(1, 1, 1), PV = new THREE.Vector3();
  const qI = new THREE.Quaternion();

  const W_ = words || [];
  function at(re) { return (W_.find(w => re.test(w.w)) || {}).s; }
  const wTiles = at(/006/) ?? T0(16) + 2.6;

  // ---------------- timeline ----------------
  on(t => {
    const inYard = t >= T0(10) && t < T0(11), inEntries = t >= T0(8) && t < T0(9);
    focusSun(inEntries ? EC.x : inYard ? YC.x : 0, inEntries ? EC.z : inYard ? YC.z : -40);
    setGolden(prog(t, T0(20) - 0.2, 1.4));

    // S0 site label
    showPop(siteLbl, t, 1.0, T0(1));
    // S1-S4 naive box
    const rise = prog(t, T0(1) + 0.15, 1.3, ease.out), sink = prog(t, T0(4), 0.7, ease.in);
    const nOn = t >= T0(1) && t < T0(4) + 0.7;
    naiveGroup.forEach(o => (o.visible = nOn));
    naive.scale.y = Math.max(0.001, rise * (1 - sink)); naive.position.y = 0.5 + 15 * rise * (1 - sink);
    naiveBands.forEach(b => { const k = Math.max(0.001, rise * (1 - sink)); b.position.y = 0.5 + b.userData.y * k; b.scale.y = k; });
    vis(bub1, t, T0(3) + 0.5, T0(4)); if (bub1.visible) pop(bub1, t, T0(3) + 0.5);
    bored.forEach((p, n) => (p.position.y = bridge.deckY + Math.abs(Math.sin(t * 3 + n)) * 0.1));

    // podium
    const pod = prog(t, T0(4) + 0.5, 1.4, ease.out);
    podium.visible = t >= T0(4) + 0.5; podium.scale.y = Math.max(0.001, pod);
    const cut = t >= T0(5) && t < T0(6) ? prog(t, T0(5) + 0.2, 0.5) : 0;
    podMat.opacity = 1 - 0.72 * cut; podMat.depthWrite = cut < 0.5;
    mach.visible = cut > 0.2;
    gears.forEach((g, n) => (g.rotation.y = t * (n % 2 ? 2 : -2)));
    lifts.forEach((l, n) => (l.position.y = 1 + (PT - 3) * (0.5 + 0.5 * Math.sin(t * 2.2 + n))));
    crew.forEach((p, n) => (p.position.x = -40 + ((n * 13 + t * 3) % 80)));
    showPop(lblMach, t, T0(5) + 0.6, T0(6));
    stairCrowd.forEach(c => {
      c.p.visible = t >= T0(5);
      const u = (c.ph + (t - T0(5)) * c.v) % 1;
      const z = lerp(92, 20, u), y = 0.5 + clamp((84 - z) / 38.4) * (PT - 0.5);
      c.p.position.set(c.x + Math.sin(u * 9 + c.ph * 30) * 0.6, y, z);
      c.p.position.y += Math.abs(Math.sin(t * 8 + c.ph * 40)) * 0.12;
    });
    plaza.forEach((p, n) => { p.visible = t >= T0(1); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -60 + (((x0 + 60) + t * (1.6 + (n % 4) * 0.4) * (n % 2 ? 1 : -1)) % 120 + 120) % 120; });

    // sketch shells: S7 grow, S9 wobble, S11 morph, hide at S13
    sketch.forEach((g, n) => {
      const a = T0(7) + 0.15 + n * 0.17;
      g.visible = t >= a && t < T0(13) + 0.4;
      if (!g.visible) return;
      const k = prog(t, a, 0.7, ease.back);
      const wob = t >= T0(9) && t < T0(10) ? Math.sin((t - T0(9)) * 9 + n) * 0.06 : 0;
      const mo = t >= T0(11) && t < T0(12) ? Math.sin((t - T0(11)) * 4.2 + n * 0.8) : 0;
      g.scale.set(Math.max(0.001, k * (1 + 0.22 * mo)), Math.max(0.001, k * (1 - 0.25 * mo)), Math.max(0.001, k * (1 + 0.3 * mo)));
      g.rotation.set(0.25 * mo * (n % 2 ? 1 : -1), 0, wob);
      if (t >= T0(13)) { const f = 1 - prog(t, T0(13), 0.4); g.scale.multiplyScalar(Math.max(0.001, f)); }
    });
    qms.forEach((q, n) => { showPop(q, t, T0(9) + 0.4 + n * 0.3, T0(10)); if (q.visible) q.position.y += 0; });
    // S10 moulds
    moulds.forEach((g, n) => { const a = T0(10) + 0.2 + n * 0.06; g.visible = t >= a && t < T0(11); if (g.visible) { kit.popScale(g, prog(t, a, 0.4, ease.back)); g.rotation.y += 0; } });
    yardWorkers.forEach((p, n) => { p.visible = inYard; p.position.set(YC.x - 30 + ((n * 11 + t * 2.4) % 60), 0.5, YC.z - 22 + (n % 5) * 9 + 4.5); });
    showPop(lblMould, t, T0(10) + 1.2, T0(11));
    // S11 years + X
    vis(lblYear, t, T0(11) + 0.1, T0(12)); if (lblYear.visible) { lblYear.userData.set(String(1957 + Math.min(4, Math.floor((t - T0(11)) / D(11) * 5)))); pop(lblYear, t, T0(11) + 0.1); }
    const xPh = (t - T0(11) - 0.5) / 1.0, xOn = t >= T0(11) + 0.5 && t < T0(12) && (xPh % 1) < 0.6;
    lblX.visible = xOn; if (xOn) kit.popScale(lblX, ease.back(clamp((xPh % 1) / 0.25)));

    // S8 entries
    const ourRise = prog(t, T0(8) + 1.4, 0.8, ease.back);
    oursG.position.y = oursPos.y + 3 * ourRise; oursG.rotation.y = ourRise * Math.PI * 2 * 0 + Math.sin(t * 1.5) * 0.15 * ourRise;
    showPop(lbl233, t, T0(8) + 0.3, T0(9)); showPop(lblWin, t, T0(8) + 2.0, T0(9));
    judges.forEach((p, n) => (p.position.x = oursPos.x - 3 + n * 3.5 + Math.sin(t * 2 + n) * 0.6));

    // S12-S13 sphere and patches
    const sphOn = t >= T0(12) && t < T0(14);
    const sk = prog(t, T0(12) + 0.05, 0.6, ease.back);
    [sphere, sphereWire].forEach(o => { o.visible = sphOn; o.scale.setScalar(Math.max(0.001, sk * (1 - prog(t, T1(13) - 0.4, 0.5)))); o.rotation.y = t * 0.3; });
    radiusRod.visible = sphOn && t >= T0(13) + 0.2; kit.growRod(radiusRod, radiusRod.visible ? prog(t, T0(13) + 0.2, 0.6) * (1 - prog(t, T1(13) - 0.4, 0.4)) : 0);
    showPop(lblOne, t, T0(12) + 0.3, T0(13) + 1.2);
    showPop(lblR, t, T0(13) + 1.2, T0(14));
    patches.forEach((g, n) => {
      const a = T0(12) + 0.35 + n * 0.05; g.visible = t >= a && t < T0(14) + 0.3;
      if (!g.visible) return;
      const fly = prog(t, T0(13) + 0.6 + n * 0.12, 1.4, ease.inOut);
      const s = shells[n];
      g.position.copy(SPH).lerp(s.c, fly);
      Q.setFromEuler(new THREE.Euler(g.userData.tilt, g.userData.phi, 0)); g.quaternion.copy(Q).slerp(qI, fly);
      kit.popScale(g, prog(t, a, 0.4, ease.back));
    });

    // S14-S15 ribs + concrete
    const build = t < T0(14) ? -1 : prog(t, T0(14) + 0.3, D(14) - 0.2, ease.linear);
    const yCut = lerp(shellMinY - 0.5, shellMaxY, Math.max(0, build));
    ribMesh.visible = t >= T0(14);
    ribMesh.count = t >= T0(14) ? countBelow(yCut) : 0;
    conc.forEach(m => { m.visible = t >= T0(14) + 0.3; if (m.visible) revealBelow(m.geometry, yCut - 1.5); });
    ML.visible = t >= T0(14) && t < T0(15);
    lineSegs.forEach((b, n) => { const u = ((t - T0(14)) * 0.9 + n * 0.37) % 1; b.position.x = 60 - 10 * ease.inOut(u); b.position.y = 2.2 + Math.sin(u * Math.PI) * 1.5; });
    showPop(lblSame, t, T0(14) + 0.5, T0(15));
    cr.group.visible = t >= T0(14) && t < T0(16);
    if (cr.group.visible) { const idx = Math.max(0, Math.min(segs.length - 1, ribMesh.count - 1)); const p = segs[idx].p; const sw = Math.sin(t * 3) * 2; cr.aim(p.x + sw, p.y + 3, p.z); }
    vis(lblCount, t, T0(14) + 0.3, T0(15)); if (lblCount.visible) { lblCount.userData.set(Math.round(2194 * clamp(build * 1.05)).toLocaleString('en-US') + ' PIECES'); pop(lblCount, t, T0(14) + 0.3); }

    // S16 tiles
    const tileK = t < T0(16) ? -1 : prog(t, T0(16) + 0.1, D(16) - 0.4, ease.inOut);
    const yTile = lerp(shellMinY - 0.5, shellMaxY + 1, Math.max(0, tileK));
    tiles.forEach(m => { m.visible = t >= T0(16); if (m.visible) revealBelow(m.geometry, yTile); });
    glassF.forEach(m => (m.visible = t >= T0(16)));
    if (t >= T0(17)) { ribMesh.visible = false; conc.forEach(m => (m.visible = false)); }
    showPop(lblTiles, t, wTiles, T0(17)); showPop(lblSwe, t, T0(16) + D(16) - 0.9, T0(17));

    // S17 grime + rain ; S18 rain again
    const gOn = t >= T0(17) && t < T0(18);
    const wash = prog(t, T0(17) + 1.6, 2.4);
    grimeMat.opacity = 0.55 * (1 - wash);
    grime.forEach(m => (m.visible = gOn && wash < 1));
    const rain1 = gOn && t > T0(17) + 1.2, rain2 = t >= T0(18) + 2.0 && t < T0(19);
    const rc = rain1 ? tileP : GP;
    rainMesh.visible = rain1 || rain2; clouds.visible = rainMesh.visible;
    if (rainMesh.visible) {
      clouds.position.set(rc.x, rc.y + 44, rc.z);
      rainSeeds.forEach(([a, b, c], n) => { const y = rc.y + 30 - (((c * 34 + t * 34) % 34)); PV.set(rc.x + (a - 0.5) * 40, y, rc.z + (b - 0.5) * 40); M4.compose(PV, Q.set(0.08, 0, 0, 1).normalize(), SC); rainMesh.setMatrixAt(n, M4); });
      rainMesh.instanceMatrix.needsUpdate = true;
    }
    lblClean.position.copy(tileP).addScaledVector(tileN, 3).addScaledVector(sW.T.clone().sub(tileP).normalize(), 7); showPop(lblClean, t, T0(17) + 2.4, T0(18));

    // Gus: S18 gag, S20-21 perch on top
    let gOnB = false;
    const gTop = sTop.T.clone().add(V3(0, 0.3, 0));
    if (t >= T0(18) && t < T0(19)) {
      gOnB = true; const k = prog(t, T0(18), 1.1, ease.out);
      gus.position.copy(GP).add(V3(lerp(18, 0, k), lerp(14, 0, k), lerp(16, 0, k))); gus.rotation.set(0, -2.3 + (t > T0(18) + 3.0 ? Math.sin(t * 6) * 0.3 : 0), 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(20) + 0.4) {
      gOnB = true; const k = prog(t, T0(20) + 0.4, 1.6, ease.out);
      gus.position.copy(gTop).add(V3(lerp(-30, 0, k), lerp(24, 0, k), lerp(-30, 0, k))); gus.rotation.set(0, 2.4 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOnB;
    splat.visible = t >= T0(18) + 1.4 && t < T0(19);
    if (splat.visible) { const s = prog(t, T0(18) + 1.4, 0.3, ease.back) * (1 - prog(t, T0(18) + 2.4, 1.2)); splat.scale.set(1.3 * Math.max(0.001, s), 0.25 * Math.max(0.001, s), 1.1 * Math.max(0.001, s)); }
    gusProud.position.copy(GP).add(V3(0.5, 3.6, 0)); showPop(gusProud, t, T0(18) + 1.5, T0(18) + 2.6);
    gusBub.position.copy(GP).add(V3(0.5, 3.6, 0)); showPop(gusBub, t, T0(18) + 3.0, T0(19));

    // S19 finale
    const fOn = t >= T0(19) && t < T0(20);
    showPop(lbl1973, t, T0(19) + 0.2, T0(19) + 2.2);
    bar7.visible = bar102.visible = fOn;
    const bk = prog(t, T0(19) + 1.6, 1.6, ease.out);
    bar102.scale.y = Math.max(0.001, 3 + 40.7 * bk); bar102.position.y = 0.5 + bar102.scale.y / 2 - 0.5 + 0.5;
    showPop(lbl7, t, T0(19) + 1.5, T0(20)); vis(lbl102, t, T0(19) + 3.0, T0(20)); if (lbl102.visible) { pop(lbl102, t, T0(19) + 3.0); lbl102.position.y = bar102.scale.y + 4; }
    showPop(lblHer, t, T0(19) + 4.3, T0(20));
    fwMesh.visible = t >= T0(19) && t < T0(20) + 1.0;
    if (fwMesh.visible) {
      for (let b = 0; b < fwN; b++) {
        const tb = T0(19) + 0.2 + b * 1.15, u = t - tb, o = fwOrig[b];
        for (let k = 0; k < fwP; k++) {
          const i = b * fwP + k, d = fwDirs[i];
          if (u < 0 || u > 2.2) { M4.makeScale(0.001, 0.001, 0.001); fwMesh.setMatrixAt(i, M4); continue; }
          const r = 42 * (1 - Math.exp(-u * 2.6));
          PV.set(o[0] + d.x * r, o[1] + d.y * r - 4 * u * u, o[2] + d.z * r);
          const s = 2.6 * (1 - u / 2.2); M4.makeScale(s, s, s).setPosition(PV); fwMesh.setMatrixAt(i, M4);
        }
      }
      fwMesh.instanceMatrix.needsUpdate = true;
    }

    // S20-S21 titles
    showPop(title, t, T0(20) + 0.5, T0(21) - 0.3); showPop(sub, t, T0(20) + 1.0, T0(21) - 0.3);
    nextB.position.copy(gTop).add(V3(1.2, 3.6, 0)); showPop(nextB, t, T0(21) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera, { push: 0.22, drift: 0.34 });
  const tN = tileN, tp = tileP;
  const side = V3(0, 1, 0).cross(tN).normalize();
  const upT = sW.T.clone().sub(tp).normalize();
  const gn = GN, gp = GP, gside = V3(0, 1, 0).cross(gn).normalize();
  const tt = sTop.T;
  dir.add({ t0: 0, from: { pos: [-235, 3, -300], look: [-150, 4, -235] }, to: { pos: [-80, 6, -178], look: [-5, 12, -70] }, ease: ease.linear, push: 0, drift: 0.5 })
    .add({ t0: T0(1), from: { pos: [120, 7, 135], look: [0, 14, -40] }, to: { pos: [75, 36, 112], look: [0, 22, -40] }, drift: 0.6 })
    .add({ t0: T0(3), from: { pos: [BX + 4, bridge.deckY + 3.5, 4], look: [BX + 16, bridge.deckY + 1.5, -18] }, to: { pos: [BX + 70, bridge.deckY - 6, -24], look: [0, 15, -40] }, ease: ease.inOut, drift: 0.05, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, -40], radius: 150, radius2: 105, height: 45, height2: 28, a0: 0.3, a1: 1.5, lookY: 8 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [100, 9, 60], look: [20, 5, -20] }, to: { pos: [82, 15, -10], look: [10, 5, -55] } })
    .add({ t0: T0(6), from: { pos: [60, 16, -20], look: [0, 18, -50] }, to: { pos: [120, 40, 40], look: [0, 30, -50] }, ease: ease.out, drift: 0.6 })
    .add({ t0: T0(8), from: { pos: [EC.x - 60, 26, EC.z + 50], look: [EC.x, 0, EC.z] }, to: { pos: [oursPos.x + 4, 9, oursPos.z + 14], look: [oursPos.x, 3, oursPos.z] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(9), from: { pos: [95, 40, 40], look: [0, 38, -55] }, to: { pos: [60, 55, -5], look: [0, 42, -60] } })
    .add({ t0: T0(10), from: { pos: [YC.x - 50, 20, YC.z + 45], look: [YC.x, 1, YC.z] }, to: { pos: [YC.x + 10, 12, YC.z + 30], look: [YC.x + 5, 1, YC.z - 5] }, drift: 0.3 })
    .add({ t0: T0(11), orbit: { center: [0, 0, -45], radius: 140, radius2: 115, height: 70, height2: 50, a0: -0.9, a1: -0.1, lookY: 38 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [250, 60, 200], look: [0, 110, -40] }, to: { pos: [170, 130, 120], look: [0, 85, -40] }, drift: 0.5 })
    .add({ t0: T0(14), from: { pos: [96, 12, -12], look: [40, 20, -55] }, to: { pos: [84, 30, -30], look: [24, 32, -60] } })
    .add({ t0: T0(15), from: { pos: [52, 16, 0], look: [24, 26, -40] }, to: { pos: [-48, 40, 22], look: [-10, 34, -45] }, ease: ease.linear, drift: 0.5 })
    .add({ t0: T0(17), from: { pos: tp.clone().addScaledVector(tN, 16).add(V3(-16, 2, 4)).toArray(), look: tp.clone().addScaledVector(upT, 3).toArray() }, to: { pos: tp.clone().addScaledVector(tN, 6).add(V3(-2, 3, -4)).toArray(), look: tp.clone().addScaledVector(upT, 6).toArray() }, push: 0.05, drift: 0.45 })
    .add({ t0: T0(18), from: { pos: gp.clone().addScaledVector(gn, 16).addScaledVector(gside, 14).add(V3(0, 4, 0)).toArray(), look: gp.clone().add(V3(0, 1.5, 0)).toArray() }, to: { pos: gp.clone().addScaledVector(gn, 7).addScaledVector(gside, -6).add(V3(0, 2, 0)).toArray(), look: gp.clone().add(V3(0, 1.5, 0)).toArray() }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(19), orbit: { center: [-10, 0, -10], radius: 170, radius2: 120, height: 50, height2: 32, a0: 0.0, a1: 1.1, lookY: 38 }, push: 0 })
    .add({ t0: T0(20), from: { pos: [-175, 18, -215], look: [-10, 40, -45] }, to: { pos: [tt.x - 10, tt.y + 4, tt.z - 8], look: [tt.x, tt.y + 1.5, tt.z] }, ease: ease.inOut, push: 0, drift: 0.3 });
  dir.punch([T0(2), T0(6), T0(9), T0(12), T0(15), at(/^233/), at(/^75/), at(/^2$/), at(/^56/), at(/^10$/), at(/^14/), T0(18) + 1.4, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(5) + 0.6, T0(8) + 0.3, T0(8) + 2.0, T0(10) + 1.2, T0(12) + 0.3, T0(13) + 1.2, T0(14) + 0.5, wTiles, T0(17) + 2.4, T0(18) + 1.5, T0(18) + 3.0, T0(19) + 0.2, T0(19) + 4.3, T0(20) + 0.5, T0(21) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.3, type: 'thud' }, { t: T0(4) + 1.6, type: 'thud' }, { t: T0(2), type: 'ding' }, { t: T0(12), type: 'ding' }, { t: T1(13) - 0.3, type: 'thud' }, { t: T0(19) + 3.0, type: 'ding' });

  // visibility checks for close shots
  scene.updateMatrixWorld(true);
  const occ = [...conc, ...tiles];
  occ.forEach(m => (m.visible = true)); tiles.forEach(m => m.geometry.setDrawRange(0, Infinity));
  const chk = (a, b, n) => { if (!kit.isClear(tiles, a, b, 1.0)) console.error('blocked shot', n); };
  chk(tp.clone().addScaledVector(tN, 13).add(V3(-12, 2, 0)).toArray(), tp.clone().addScaledVector(tN, 2).toArray(), 'S17a');
  chk(gp.clone().addScaledVector(gn, 16).addScaledVector(gside, 8).add(V3(0, 4, 0)).toArray(), gp.clone().add(V3(0, 1.5, 0)).toArray(), 'S18a');
  chk([tt.x - 10, tt.y + 4, tt.z - 8], [tt.x, tt.y + 1.5, tt.z], 'S20end');
  occ.forEach(m => (m.visible = false));
  console.error(`sydney: ${segs.length} rib segments, gus normal y ${GN.y.toFixed(2)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
