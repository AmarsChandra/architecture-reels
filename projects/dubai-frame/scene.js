// Dubai Frame — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: frame at the origin in Zabeel Park, plane of the frame = x/y. North (-z) = old Dubai + the Creek,
// south (+z) = Sheikh Zayed Road and the new skyline.
import { withFollow, glassTexture, texBoxGeo, instBoxes, palm, dhow, oldHouses, train, streak } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  scene.fog.near = 420; scene.fog.far = 1500;

  // ---------------- world ----------------
  kit.plane(scene, [4000, 4000], P.ground, [0, -0.05, 0]);
  kit.plane(scene, [560, 400], P.grass, [0, 0, 0]);                       // Zabeel Park
  const lot = kit.plane(scene, [130, 44], 0xe9d6ad, [0, 0.06, 0]);          // empty site
  // park paths
  kit.box(scene, [560, 0.12, 6], 0xeee4cf, [0, 0, -40]); kit.box(scene, [560, 0.12, 6], 0xeee4cf, [0, 0, 40]);
  kit.box(scene, [6, 0.12, 400], 0xeee4cf, [-110, 0, 0]); kit.box(scene, [6, 0.12, 400], 0xeee4cf, [110, 0, 0]);
  const rP = rng(9), palms = [];
  for (let i = 0; i < 90; i++) {
    const x = -270 + rP() * 540, z = -190 + rP() * 380;
    if (Math.abs(x) < 80 && Math.abs(z) < 45) continue;
    palms.push(palm(kit, scene, [x, 0, z], 1.4 + rP() * 0.8, i));
  }
  for (let x = -160; x <= 160; x += 11) palms.push(palm(kit, scene, [x, 0, -140 + (Math.abs(x) % 3)], 1.5, x));
  const queue = [];
  for (let n = 0; n < 26; n++) queue.push({ p: kit.person(scene, [0, 0, 0], 1.1), o: n * 2.3, x: -32 + (n % 6) * 1.3 });
  on(t => queue.forEach(q => { const d = (q.o + t * 1.4) % 60; q.p.position.set(q.x + (d > 50 ? (d - 50) * 0.8 : 0), Math.abs(Math.sin(t * 8 + q.o)) * 0.1, 70 - Math.min(d, 50)); }));
  // park strollers on the paths
  const strollers = [];
  for (let n = 0; n < 70; n++) {
    const p = kit.person(scene, [0, 0, 0], 1.3);
    strollers.push({ p, path: n % 4, o: rP() * 500, v: (rP() < 0.5 ? -1 : 1) * (1.3 + rP()) });
  }
  on(t => strollers.forEach(s => {
    const d = ((s.o + s.v * t) % 500 + 500) % 500 - 250;
    if (s.path < 2) s.p.position.set(d, Math.abs(Math.sin(t * 8 + s.o)) * 0.15, s.path ? 41.5 : -38.5);
    else s.p.position.set(s.path === 2 ? -108.5 : 111.5, Math.abs(Math.sin(t * 8 + s.o)) * 0.15, d * 0.75);
  }));

  // Sheikh Zayed Road (+z) with metro viaduct and traffic
  const RZ = 250;
  kit.box(scene, [2400, 0.2, 40], 0x4a4f57, [0, 0, RZ]);
  kit.box(scene, [2400, 0.9, 3], 0xd9d4cb, [0, 0, RZ]);                    // median
  const lanes = []; for (let k = 0; k < 8; k++) lanes.push(kit.box(scene, [2400, 0.22, 0.35], 0xf3efe6, [0, 0.01, RZ - 16 + k * 4.6]));
  const pillars = [];
  for (let x = -1200; x <= 1200; x += 30) pillars.push({ p: [x, 7, RZ - 24], s: [2.2, 14, 2.2] });
  instBoxes(scene, kit.mat(0xe4e0d8, { unique: true }), pillars);
  kit.box(scene, [2400, 1.6, 8], 0xe9e5dd, [0, 14, RZ - 24]);
  const trains = [train(kit, scene, 5), train(kit, scene, 5)];
  on(t => { trains[0].position.set(-900 + ((t * 26) % 1800), 17.5, RZ - 26); trains[1].position.set(900 - ((t * 24 + 700) % 1800), 17.5, RZ - 22); trains[1].rotation.y = Math.PI; });
  for (let x = -1200; x <= 1200; x += 22) palm(kit, scene, [x, 0.9, RZ], 1.2, x);
  const cars = [], rC = rng(21);
  for (let n = 0; n < 120; n++) {
    const lane = n % 8, dirn = lane < 4 ? 1 : -1;
    const c = kit.car(scene, [0, 0.2, RZ - 16 + lane * 4.6 + 2.3], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI);
    cars.push({ c, dirn, o: rC() * 1200, v: 16 + rC() * 10 + (lane % 4) * 2 });
  }
  on(t => cars.forEach(k => { k.c.position.x = k.dirn * ((((k.o + k.v * t) % 1200) + 1200) % 1200 - 600); }));

  // new Dubai skyline (south)
  const glassTex = glassTexture();
  const glassMats = [['#c4dcea', '#8fb2c8'], ['#d8e2ea', '#9fb1c2'], ['#bcd6e0', '#7fa3b8'], ['#e3dccf', '#b8ab95']].map(([a, b]) => {
    const tx = glassTexture(a, b); return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.35, metalness: 0.1 });
  });
  const skyline = new THREE.Group(); scene.add(skyline);
  const rS = rng(33);
  const tower = (parent, x, z, w, d, h, m) => {
    const mesh = new THREE.Mesh(texBoxGeo(w, h, d), m); mesh.position.set(x, h / 2, z); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
    kit.box(parent, [w * 0.6, 4, d * 0.6], 0xdde3e8, [x, h, z]);
    return mesh;
  };
  for (let x = -520; x < 520; x += 38) for (let z = 280; z < 560; z += 40) {
    if (rS() > 0.82) continue;
    const near = z < 330 ? 1 : 0.8;
    const h = (70 + Math.pow(rS(), 1.6) * 230) * near;
    tower(skyline, x + rS() * 8, z + rS() * 8, 18 + rS() * 12, 18 + rS() * 12, h, glassMats[Math.floor(rS() * 4)]);
  }
  for (let x = -520; x < 520; x += 40) {                                  // north side of SZR, gap for the park
    if (Math.abs(x) < 300) continue;
    tower(skyline, x, 212, 20, 18, 60 + rS() * 120, glassMats[Math.floor(rS() * 4)]);
  }
  // a needle-like supertall far to the south-east (landmark city)
  const needle = new THREE.Group(); needle.position.set(300, 0, 700); scene.add(needle);
  [[34, 160], [26, 140], [18, 120], [11, 90], [5, 70]].reduce((y, [r, h]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, h, 6), glassMats[0]); m.position.y = y + h / 2; needle.add(m); return y + h;
  }, 0);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.5, 120, 6), kit.mat(0xdfe6ec)); sp.position.y = 640; needle.add(sp);

  // old Dubai (north): low houses with wind towers, the Creek with dhows, Deira beyond
  const rO = rng(44), houses = [];
  for (let x = -600; x < 600; x += 16) for (let z = -230; z > -560; z -= 16) {
    if (rO() > 0.78) continue;
    houses.push({ x: x + rO() * 3, z: z + rO() * 3, w: 9 + rO() * 5, d: 9 + rO() * 5, h: 5 + rO() * 7, wt: rO() < 0.35, r: 0 });
  }
  for (let x = -700; x < 700; x += 18) for (let z = -660; z > -900; z -= 18) {
    if (rO() > 0.75) continue;
    houses.push({ x: x + rO() * 3, z: z + rO() * 3, w: 10 + rO() * 6, d: 10 + rO() * 6, h: 6 + rO() * 18, wt: rO() < 0.2, r: 0 });
  }
  oldHouses(kit, scene, houses);
  kit.water(scene, [2400, 80], [0, 0.08, -610]);
  const dhows = [];
  for (let n = 0; n < 12; n++) { const d = dhow(kit, scene, 1.2); dhows.push({ d, x0: -600 + n * 110, z: -610 + ((n % 3) - 1) * 20, v: n % 2 ? 5 : -4 }); }
  on(t => dhows.forEach((k, n) => { const x = ((k.x0 + k.v * t + 700) % 1400 + 1400) % 1400 - 700; k.d.position.set(x, 0.4 + Math.sin(t * 2 + n) * 0.25, k.z); k.d.rotation.y = k.v > 0 ? 0 : Math.PI; k.d.rotation.x = Math.sin(t * 1.7 + n) * 0.04; }));
  const oldCrowd = kit.crowd(scene, 60, [-120, -260, 120, -240], 0, 12);
  on(t => oldCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -120 + (((x0 + 120) + t * (1.4 + (n % 4) * 0.3)) % 240); }));

  // ---------------- the naive tower + its look-alikes ----------------
  const naive = tower(scene, 0, 0, 32, 32, 130, glassMats[0]); naive.geometry.translate(0, 65, 0); naive.position.y = 0;
  const naiveCap = scene.children[scene.children.length - 1]; naiveCap.visible = false;
  const others = [], rN = rng(77);
  for (let n = 0; n < 12; n++) {
    const a = n / 12 * Math.PI * 2 + 0.3, r = 75 + rN() * 85, h = 90 + rN() * 90;
    const m = new THREE.Mesh(texBoxGeo(24, h, 24), glassMats[n % 4]); m.geometry.translate(0, h / 2, 0);
    m.position.set(Math.sin(a) * r * 1.3, 0, Math.cos(a) * r * 0.8); m.castShadow = true; m.visible = false; scene.add(m);
    others.push(m);
  }

  // ---------------- the frame ----------------
  const FW = 93, FH = 150, LW = 15, FD = 22, BH = 16, BASEH = 10;     // width, height, leg width, depth, bridge height, base height
  const XI = FW / 2 - LW, XO = FW / 2;                                    // inner / outer x of the legs
  const frame = new THREE.Group(); scene.add(frame);
  const concMat = kit.mat(0xcfc8bc, { unique: true, transparent: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe0ac3a, roughness: 0.32, metalness: 0.45, emissive: 0x5a3a08, emissiveIntensity: 0.35 });
  const goldDark = new THREE.MeshStandardMaterial({ color: 0xa8761e, roughness: 0.4, metalness: 0.4, emissive: 0x3a2404, emissiveIntensity: 0.3 });
  const glassBand = kit.mat(0x7fa6bf, { unique: true, roughness: 0.2, transparent: true, opacity: 0.55 });
  const legs = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * (XI + LW / 2), 0, 0); frame.add(g);
    kit.box(g, [LW, FH, FD], 0, [0, 0, 0], { material: concMat });
    // window slits
    for (let y = 14; y < FH - 4; y += 6) for (const z of [-FD / 2 - 0.05, FD / 2 + 0.05]) kit.box(g, [LW * 0.55, 1.2, 0.2], 0x6b8aa0, [0, y, z]);
    return g;
  });
  // base (lower bridge, galleries inside)
  const base = new THREE.Group(); frame.add(base);
  kit.box(base, [2 * XI, 0.6, FD], 0xd8d2c6, [0, 0, 0]);
  const baseRoof = kit.box(base, [2 * XI, 1.2, FD], 0, [0, BASEH - 1.2, 0], { material: concMat });
  kit.box(base, [2 * XI, 0.5, FD - 2], 0xc9c1b2, [0, 3.6, 0]);              // mezzanine
  const baseWallS = kit.box(base, [2 * XI, BASEH - 1.2, 0.4], 0, [0, 0, FD / 2 - 0.2], { material: glassBand });
  const baseWallN = kit.box(base, [2 * XI, BASEH - 1.2, 0.4], 0, [0, 0, -FD / 2 + 0.2], { material: glassBand });
  // bridge (sky deck)
  const bridge = new THREE.Group(); frame.add(bridge);
  const BY = FH - BH;
  const bridgeMat = kit.mat(0xcfc8bc, { unique: true, transparent: true });
  const bFloorSolid = [];
  for (const [x0, x1] of [[-XI, -18], [18, XI]]) bFloorSolid.push(kit.box(bridge, [x1 - x0, 0.8, FD], 0, [(x0 + x1) / 2, 0, 0], { material: bridgeMat }));
  for (const z of [-FD / 2 + 2.5, FD / 2 - 2.5]) bFloorSolid.push(kit.box(bridge, [36, 0.8, 5], 0, [0, 0, z], { material: bridgeMat }));
  const glassPanels = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const m = kit.box(bridge, [5.8, 0.3, 5.8], 0, [-15 + i * 6, 0.3, -3 + j * 6], { material: kit.mat(0xf4f6f8, { unique: true, transparent: true, opacity: 0.94, roughness: 0.2 }) });
    m.castShadow = false; glassPanels.push(m);
  }
  const mull = [];
  for (let i = 0; i <= 6; i++) mull.push({ p: [-18 + i * 6, 0.5, 0], s: [0.25, 0.12, 12] });
  for (let j = 0; j <= 2; j++) mull.push({ p: [0, 0.5, -6 + j * 6], s: [36, 0.12, 0.25] });
  instBoxes(bridge, kit.mat(0x3a3f47), mull, false);
  const bRoof = kit.box(bridge, [2 * XI, 1.0, FD], 0, [0, BH - 1, 0], { material: bridgeMat });
  const bWallS = new THREE.Group(), bWallN = new THREE.Group(); bridge.add(bWallS, bWallN);
  for (const [g, z] of [[bWallS, FD / 2 - 0.3], [bWallN, -FD / 2 + 0.3]]) {
    kit.box(g, [2 * XI, 3.5, 0.6], 0, [0, 0.6, z], { material: bridgeMat });
    kit.box(g, [2 * XI, 2.5, 0.6], 0, [0, BH - 3.5, z], { material: bridgeMat });
    kit.box(g, [2 * XI, BH - 7, 0.3], 0, [0, 4.1, z], { material: glassBand });
  }
  // damper inside the bridge
  const damper = new THREE.Group(); damper.position.set(0, BH - 1, 0); bridge.add(damper);
  kit.box(damper, [0.4, 8, 0.4], 0x333333, [0, -8, 0]);
  const dMass = kit.box(damper, [4.5, 3.5, 4.5], 0xd23c3c, [0, -10.5, 0], { unique: true, emissive: 0xd23c3c, emissiveIntensity: 0.2 });
  damper.visible = false;
  const lblDamper = kit.label(scene, 'DAMPER', [0, BY + 22, 0], 4.5); lblDamper.visible = false;
  // visitors on the sky deck
  const visitors = [];
  for (let n = 0; n < 14; n++) { const p = kit.person(bridge, [0, 0.45, 0], 1); visitors.push({ p, z: -7 + (n % 5) * 3.5, x0: n * 9.7, v: (n % 2 ? 1 : -1) * (1.0 + (n % 3) * 0.25) }); }
  on(t => visitors.forEach(v => { const x = ((v.x0 + v.v * t) % 56 + 56) % 56 - 28; v.p.position.set(x, 0.45, v.z); v.p.rotation.y = v.v > 0 ? 0 : Math.PI; v.p.visible = !(t >= T0(16) && t < T0(17) && v.z > -4); }));
  bridge.position.y = BY;

  // gold skin (grows in S17)
  const goldLegs = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * (XI + LW / 2), 0, 0); frame.add(g);
    kit.box(g, [LW + 0.6, FH + 0.3, FD + 0.6], 0, [0, 0, 0], { material: goldMat });
    const strips = [];
    for (let y = 6; y < FH; y += 9) for (const z of [-1, 1]) strips.push({ p: [0, y, z * (FD / 2 + 0.36)], s: [LW + 0.7, 0.5, 0.15] });
    for (let x = -LW / 2 + 2.5; x < LW / 2; x += 5) for (const z of [-1, 1]) strips.push({ p: [x, FH / 2, z * (FD / 2 + 0.36)], s: [0.5, FH, 0.15] });
    instBoxes(g, goldDark, strips, false);
    g.visible = false; return g;
  });
  const goldBridge = new THREE.Group(); goldBridge.position.y = BY; frame.add(goldBridge);
  for (const z of [-1, 1]) {
    kit.box(goldBridge, [2 * XI, 3.8, 0.7], 0, [0, 0.4, z * (FD / 2 + 0.05)], { material: goldMat });
    kit.box(goldBridge, [2 * XI, 3.0, 0.7], 0, [0, BH - 2.8, z * (FD / 2 + 0.05)], { material: goldMat });
  }
  kit.box(goldBridge, [2 * XI, 0.4, FD + 1.2], 0, [0, BH + 0.05, 0], { material: goldMat });
  kit.box(goldBridge, [2 * XI, 0.4, FD + 1.2], 0, [0, 0, 0], { material: goldMat });
  goldBridge.visible = false;
  const goldBase = new THREE.Group(); frame.add(goldBase);
  for (const z of [-1, 1]) kit.box(goldBase, [2 * XI, 3, 0.7], 0, [0, BASEH - 3, z * (FD / 2 + 0.05)], { material: goldMat });
  goldBase.visible = false;

  // galleries in the base (past / future)
  const past = new THREE.Group(); past.position.set(-16, 3.85, 0); base.add(past);
  kit.box(past, [16, 0.8, 9], 0x6b5a4a, [0, 0, 0]);
  kit.box(past, [15, 0.2, 5], 0xe9d6ad, [0, 0.8, -1.5]);
  const pastWater = kit.box(past, [15, 0.22, 3], 0x6fb3d2, [0, 0.8, 2.6]);
  for (let k = 0; k < 5; k++) kit.box(past, [1.6, 1.2, 1.4], 0xc9ad7b, [-6 + k * 2.8, 1.0, -2 + (k % 2) * 1.2]);
  palm(kit, past, [5.5, 1.0, -3], 0.3, 1); palm(kit, past, [-6.5, 1.0, -3.2], 0.28, 2);
  const miniDhow = dhow(kit, past, 0.22);
  const future = new THREE.Group(); future.position.set(16, 3.85, 0); base.add(future);
  kit.box(future, [16, 0.8, 9], 0x3a3f47, [0, 0, 0]);
  const futTowers = [];
  for (let k = 0; k < 9; k++) {
    const m = kit.box(future, [1.4, 1, 1.4], 0, [-5.5 + (k % 5) * 2.7, 0.8, -2 + Math.floor(k / 5) * 3.4], { unique: true, color: 0, material: new THREE.MeshStandardMaterial({ color: 0x7fd3ff, emissive: 0x2a8fd6, emissiveIntensity: 0.8, roughness: 0.3 }) });
    m.geometry.translate(0, -0.5, 0); futTowers.push(m);
  }
  const pod = kit.box(future, [0.9, 0.4, 0.5], 0xffffff, [0, 4.5, 0], { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const galleryGoers = [];
  for (let n = 0; n < 10; n++) galleryGoers.push(kit.person(base, [-26 + n * 5.3, 4.1, 6 + (n % 2)], 1));
  const lblPast = kit.label(scene, 'PAST', [-16, 8.2, 2], 1.3); lblPast.visible = false;
  const lblFuture = kit.label(scene, 'FUTURE', [16, 8.2, 2], 1.3); lblFuture.visible = false;

  // frame outline (S5)
  const outlineMat = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.9 });
  const outline = [
    kit.rod(scene, [-XO, 0, 0], [-XO, FH, 0], 1.4, 0, { material: outlineMat }),
    kit.rod(scene, [-XO, FH, 0], [XO, FH, 0], 1.4, 0, { material: outlineMat }),
    kit.rod(scene, [XO, FH, 0], [XO, 0, 0], 1.4, 0, { material: outlineMat }),
    kit.rod(scene, [XO, 0.5, 0], [-XO, 0.5, 0], 1.4, 0, { material: outlineMat }),
  ];
  outline.forEach(r => (r.visible = false));

  // jacks + cables (S9)
  const jackMat = kit.mat(P.crane, { unique: true });
  const jacks = [], jcables = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const j = new THREE.Group(); scene.add(j);
    kit.box(j, [LW + 5, 1.6, 2.4], 0, [sx * (XI + LW / 2 - 2.5), FH, sz * (FD / 2 - 2)], { material: jackMat });
    kit.box(j, [3, 3, 3], 0x555b61, [sx * (XI - 2), FH + 1.6, sz * (FD / 2 - 2)]);
    jacks.push(j);
    const c = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.35, 0x333333); c.userData.p = [sx * (XI - 2), sz * (FD / 2 - 2)]; jcables.push(c);
  }
  // dimension line for 150 m
  const dimMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.5 });
  const dim150 = kit.rod(scene, [XO + 14, 0, FD / 2], [XO + 14, FH, FD / 2], 0.6, 0, { material: dimMat });
  const dim132 = kit.rod(scene, [-XO - 14, 10, FD / 2], [-XO - 14, BY, FD / 2], 0.6, 0, { material: dimMat });
  // weight arrows (S8)
  const arrows = [];
  for (const x of [-16, 0, 16]) {
    const a = new THREE.Group(); scene.add(a);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.5, 10), kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 })); cone.rotation.x = Math.PI; a.add(cone);
    kit.box(a, [1.2, 5, 1.2], 0xe8402f, [0, 2.2, 0], { emissive: 0xe8402f, emissiveIntensity: 0.4 });
    a.position.set(x, BY - 7, FD / 2 + 3); a.visible = false; arrows.push(a);
  }
  // wind streaks
  const streaks = [], rW = rng(55);
  for (let n = 0; n < 46; n++) streaks.push({ m: streak(kit, scene, 14 + rW() * 14), y: 15 + rW() * 130, z: -12 + rW() * 24, o: rW(), v: 70 + rW() * 40 });
  streaks.forEach(s => (s.m.visible = false));
  // perforations on the east face of the east leg
  const holes = [];
  for (let y = 20; y < BY - 4; y += 2.6) for (let z = -FD / 2 + 1.5; z < FD / 2 - 1; z += 2.6) holes.push({ p: [XO + 0.36, y, z], s: [0.12, 1.1, 1.1] });
  const holeMesh = instBoxes(scene, kit.mat(0x2c2a26, { unique: true }), holes, false);
  holeMesh.visible = false;

  // labels
  const lblSite = kit.label(scene, 'YOUR SITE', [0, 20, 0], 18); lblSite.visible = false;
  const lbl150 = kit.label(scene, '150 m', [XO + 26, FH / 2, FD / 2 + 8], 14); lbl150.visible = false;
  const lblOld = kit.label(scene, 'OLD DUBAI', [0, 60, -330], 34); lblOld.visible = false;
  const lblNew = kit.label(scene, 'NEW DUBAI', [0, 175, 360], 38); lblNew.visible = false;
  const lbl750 = kit.label(scene, '≈ 750 t', [0, BY - 15, FD / 2 + 4], 7); lbl750.visible = false;
  const lbl132 = kit.label(scene, '132 m', [-XO - 8, 100, FD / 2 + 6], 15); lbl132.visible = false;
  const hours = []; for (let h = 0; h <= 13; h++) { const l = kit.label(scene, `${h} h`, [-XO - 8, 55, FD / 2 + 6], 15, { color: '#ffd166' }); l.visible = false; hours.push(l); }
  const warn = kit.label(scene, '!', [XO + 14, FH - 25, 12], 22, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const lblGlass = kit.label(scene, 'SMART GLASS', [0, BY + 5.5, -2], 1.4); lblGlass.visible = false;
  const lblGold = kit.label(scene, '15,000 m² OF GOLD', [0, FH + 24, 0], 19, { color: '#ffd166' }); lblGold.visible = false;
  const title = kit.label(scene, 'DUBAI FRAME', [0, FH + 30, 0], 22, { color: '#ffe7a8' }); title.visible = false;
  const sub = kit.label(scene, 'Dubai · 2018', [0, 105, 0], 10); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const tooHigh = kit.bubble(scene, 'Too high!', [0, 0, 0], 0.9); tooHigh.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2); nextB.visible = false;
  const stars = []; for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), kit.mat(0xffd166, { unique: true, emissive: 0xffb400, emissiveIntensity: 0.8 })); s.visible = false; scene.add(s); stars.push(s); }
  const GX = 1.5, GZ = 1.0;                                                // Gus's glass panel on the sky deck

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const W = words || [];
  const at = (re, from = 0) => (W.find(w => w.s >= from && re.test(w.w)) || {}).s;
  const tFaint = T0(16) + 3.4;
  let curBy = BY;

  // ---------------- timeline ----------------
  on(t => {
    focusSun(t < T0(1) ? -120 : 0, t < T0(1) ? 160 : 0);
    const gk = prog(t, T0(18) - 0.3, 1.6); setGolden(gk); goldMat.emissiveIntensity = 0.35 + 0.55 * gk; goldDark.emissiveIntensity = 0.3 + 0.4 * gk;
    palms.forEach((p, n) => (p.userData.fronds.rotation.z = Math.sin(t * 1.6 + n) * 0.08));

    // S0 site label; S1 naive tower; S3 look-alikes; S4 they sink
    lot.visible = t < T0(6);
    showPop(lblSite, t, 1.4, T0(1) + 0.6);
    const sink = prog(t, T0(4) + 0.05, 0.75, ease.in);
    const rise = prog(t, T0(1) + 0.15, 1.5, ease.out);
    naive.visible = t >= T0(1) && t < T0(5);
    naive.scale.y = Math.max(0.001, rise * (1 - sink));
    others.forEach((m, n) => { const k = prog(t, T0(3) + 0.5 + n * 0.12, 0.6, ease.back); m.visible = t >= T0(3) + 0.5 + n * 0.12 && t < T0(5); m.scale.y = Math.max(0.001, k * (1 - sink)); });

    // S5 outline draws, S6 frame grows
    const oStart = T0(5) + 0.4;
    outline.forEach((r, n) => kit.growRod(r, t >= T0(4) && t < T0(6) + 0.6 ? prog(t, oStart + n * 0.55, 0.6, ease.inOut) : 0));
    outlineMat.emissiveIntensity = 0.9 + 0.6 * Math.sin(t * 6);
    const fOn = t >= T0(6);
    frame.visible = fOn;
    const legK = prog(t, T0(6) + 0.1, 1.6, ease.out);
    legs.forEach(g => (g.scale.y = Math.max(0.001, legK)));
    base.visible = fOn; base.scale.x = Math.max(0.001, prog(t, T0(6) + 0.6, 0.8, ease.out));
    // bridge: drops in (S6), sits (S7-S8), lifted from the base roof (S9)
    let by = BY;
    curBy = by;
    if (t < T0(9)) by = BY + 50 * (1 - prog(t, T0(6) + 1.6, 1.0, ease.out));
    else if (t < T1(9) + 0.3) by = lerp(BASEH, BY, prog(t, T0(9) + 1.0, D(9) - 1.3, ease.inOut));
    if (t >= T0(8) && t < T0(9)) by += Math.sin((t - T0(8)) * 9) * 0.6 * (1 - prog(t, T0(8), D(8)));
    curBy = by; bridge.position.y = by; lbl132.position.y = by + 24; hours.forEach(l => (l.position.y = by - 6)); bridge.visible = fOn && t >= T0(6) + 1.6;
    showPop(lbl150, t, at(/150/) ?? T0(6) + 1, T0(7));
    kit.growRod(dim150, t >= T0(6) && t < T0(7) ? prog(t, (at(/150/) ?? T0(6) + 1) - 0.3, 0.8) : 0);

    // S7 old / new labels
    const mid7 = T0(7) + D(7) * 0.48;
    showPop(lblOld, t, T0(7) + 0.3, mid7);
    showPop(lblNew, t, mid7 + 0.35, T0(8));

    // S8 weight
    const red = t >= T0(8) && t < T0(9) ? 0.5 + 0.5 * Math.sin((t - T0(8)) * 8) : 0;
    bridgeMat.color.setHex(0xcfc8bc).lerp(new THREE.Color(0xe8402f), red * 0.7);
    arrows.forEach((a, n) => { a.visible = t >= T0(8) + 0.3 && t < T0(9); a.position.y = BY - 8 - ((t * 6 + n) % 3); });
    showPop(lbl750, t, (at(/750/) ?? T0(8) + 1.5) - 0.2, T0(9));

    // S9 jacks lift the bridge
    const jOn = t >= T0(9) && t < T0(10);
    jacks.forEach(j => (j.visible = jOn));
    jcables.forEach(c => { c.visible = jOn; if (jOn) { c.position.set(c.userData.p[0], by + BH, c.userData.p[1]); c.scale.y = Math.max(0.01, FH - by - BH); } });
    kit.growRod(dim132, jOn ? prog(t, (at(/132/) ?? T0(9) + 2.5) - 0.3, 0.8) : 0);
    showPop(lbl132, t, (at(/132/) ?? T0(9) + 2.5) - 0.1, T0(10));
    const hrK = prog(t, T0(9) + 1.0, D(9) - 1.3, ease.inOut), hNow = Math.round(hrK * 13);
    hours.forEach((l, h) => { l.visible = jOn && t >= T0(9) + 0.8 && h === hNow; if (l.visible) l.scale.copy(l.userData.baseScale).multiplyScalar(h === 13 ? 1 + 0.25 * Math.max(0, 1 - (t - (T0(9) + D(9) - 0.3)) * 3) : 1); });

    // S10 wind hits and the frame sways; S12 holes let it through
    const windOn = t >= T0(10) && t < T0(13);
    const sway = t >= T0(10) && t < T0(11) + 0.3 ? Math.sin((t - T0(10)) * 5) * 0.02 * prog(t, T0(10) + 0.3, 0.8) : 0;
    const calm = t >= T0(12) && t < T0(13) ? Math.sin((t - T0(12)) * 5) * 0.004 * (1 - prog(t, T0(12) + 1.5, 2)) : 0;
    frame.rotation.z = sway + calm;
    const through = t >= T0(12) + 0.8;
    streaks.forEach(s => {
      s.m.visible = windOn;
      if (!windOn) return;
      const span = through ? 260 : 120, x = 170 - ((s.o * span + s.v * t) % span);
      s.m.position.set(x, s.y, s.z + (through ? 0 : 14));
      s.m.material.opacity = through ? 0.75 : clamp((x - XO) / 12) * 0.85;
      s.m.visible = windOn && (through || x > XO + 2);
    });
    showPop(warn, t, T0(10) + 0.6, T0(11));
    holeMesh.visible = t >= T0(12) + 0.2;
    if (holeMesh.visible) holeMesh.scale.set(1, Math.max(0.01, prog(t, T0(12) + 0.2, 0.8, ease.out)), 1);
    const xr = t >= T0(12) + 2.2 && t < T0(13) ? prog(t, T0(12) + 2.2, 0.5) : 0;
    bridgeMat.opacity = 1 - 0.75 * xr; bridgeMat.depthWrite = xr < 0.5;
    damper.visible = xr > 0.2; damper.rotation.z = Math.sin((t - T0(12)) * 3) * 0.35 * (1 - 0.6 * prog(t, T0(12) + 3.5, 1.5));
    showPop(lblDamper, t, T0(12) + 2.6, T0(13));

    // S13-S14 galleries
    const galOn = t >= T0(13) && t < T0(15);
    const gx = t >= T0(13) && t < T0(15) ? prog(t, T0(13) + 0.2, 0.5) : 0;
    concMat.opacity = 1; baseWallS.visible = !(gx > 0.3); baseRoof.visible = true;
    miniDhow.position.set(Math.sin(t * 0.8) * 5, 1.15 + Math.sin(t * 3) * 0.08, 2.6); miniDhow.rotation.y = Math.cos(t * 0.8) > 0 ? 0 : Math.PI;
    futTowers.forEach((m, k) => (m.scale.y = 2 + 2.5 * (0.5 + 0.5 * Math.sin(t * 2.2 + k * 0.9))));
    pod.position.set(Math.cos(t * 2) * 5, 4.5 + Math.sin(t * 4) * 0.3, Math.sin(t * 2) * 2.5);
    galleryGoers.forEach((p, n) => { p.position.x = -26 + ((n * 5.3 + t * (0.7 + (n % 3) * 0.2)) % 52); });
    const midG = T0(14) + D(14) * 0.5;
    showPop(lblPast, t, T0(14) + 0.3, midG);
    showPop(lblFuture, t, midG + 0.2, T0(15));

    // S15-S16 sky deck cutaway with smart glass
    const deck = t >= T0(15) && t < T0(17);
    bRoof.visible = !deck; bWallS.visible = !deck;
    goldBridge.children.forEach(c => (c.visible = !(deck && c.position.z > 0)));
    glassPanels.forEach((m, k) => {
      const i = Math.floor(k / 2), tc = T0(15) + 0.8 + i * 0.45 + (k % 2) * 0.2;
      const clear = t >= T0(15) ? prog(t, tc, 0.5) : 0;
      m.material.opacity = 0.94 - 0.78 * clear; m.material.color.setHex(0xf4f6f8).lerp(new THREE.Color(0x9cc6e0), clear); m.material.depthWrite = clear < 0.5;
    });
    showPop(lblGlass, t, T0(15) + 0.4, T0(16));

    // Gus
    let gOn = false; gus.rotation.set(0, 0, 0);
    if (t >= T0(2) - 0.4 && t < T0(3)) {                     // lands on the naive tower
      gOn = true; const k = prog(t, T0(2) - 0.4, 1.0, ease.out);
      gus.scale.setScalar(2.4);
      gus.position.set(lerp(40, 4, k), 130 + lerp(22, 0, k), lerp(30, 6, k)); gus.rotation.y = -0.6; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(16) && t < T0(17)) {                  // walks onto the glass, looks down, faints
      gOn = true; gus.scale.setScalar(0.75);
      const walk = prog(t, T0(16) + 0.1, 1.5, ease.out);
      gus.position.set(GX - 5 + 5 * walk, BY + 0.5 + (walk < 1 ? Math.abs(Math.sin(t * 12)) * 0.15 : 0), GZ);
      gus.rotation.y = 0;
      const look = prog(t, T0(16) + 1.6, 0.5);
      gus.rotation.z = -0.55 * look;
      const faint = prog(t, tFaint, 0.45, ease.in);
      if (faint > 0) { gus.rotation.z = -0.55 * (1 - faint) + 1.45 * faint; gus.position.y = BY + 0.5 + 0.25 * faint; gus.position.x += 0.5 * faint; }
      gus.userData.flap(t, false);
    } else if (t >= T0(19) - 0.2) {                          // perched on the top corner
      gOn = true; gus.scale.setScalar(2.2); const k = prog(t, T0(19) - 0.2, 1.2, ease.out);
      gus.position.set(XO - 3 + lerp(30, 0, k), FH + 0.6 + lerp(18, 0, k), FD / 2 - 3 + lerp(20, 0, k)); gus.rotation.y = -0.4 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    tooHigh.position.set(GX + 0.6, BY + 1.75, GZ); showPop(tooHigh, t, T0(16) + 2.0, tFaint + 0.2);
    stars.forEach((s, k) => { s.visible = t >= tFaint + 0.45 && t < T0(17); const a = t * 5 + k * 2.1; s.position.set(GX + 0.9 + Math.cos(a) * 0.5, BY + 1.3, GZ + Math.sin(a) * 0.5); s.rotation.y = t * 4; });
    nextB.position.set(XO - 2, FH + 3.6, FD / 2 - 3); showPop(nextB, t, T0(19) + 0.7, 1e9);

    // S17 gold sweep
    const gLeg = prog(t, T0(17) + 0.4, 2.4, ease.inOut), gTop = prog(t, T0(17) + 2.6, 1.4, ease.out);
    goldLegs.forEach(g => { g.visible = t >= T0(17) + 0.4; g.scale.y = Math.max(0.001, gLeg); });
    goldBridge.visible = t >= T0(17) + 2.6; goldBridge.scale.x = Math.max(0.001, gTop); goldBridge.position.y = by;
    goldBase.visible = t >= T0(17) + 2.6; goldBase.scale.x = Math.max(0.001, gTop);
    showPop(lblGold, t, (at(/^15/, T0(17)) ?? T0(17) + 2.4) - 0.1, T0(18));

    // S18 title
    showPop(title, t, T0(18) + 0.6, T0(19));
    showPop(sub, t, T0(18) + 1.1, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.add({ t0: 0, from: { pos: [-330, 5, RZ + 6], look: [-220, 6, RZ - 2] }, to: { pos: [-70, 30, 115], look: [0, 12, 0] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), from: { pos: [60, 6, 85], look: [0, 30, 0] }, to: { pos: [92, 26, 120], look: [0, 95, 0] }, push: 0.05 })
    .add({ t0: T0(2) - 0.4, from: { pos: [26, 140, 34], look: [4, 131, 6] }, to: { pos: [16, 134, 22], look: [4, 131, 6] }, push: 0, drift: 0.3 })
    .add({ t0: T0(3), from: { pos: [-70, 30, -330], look: [0, 75, 100] }, to: { pos: [30, 60, -250], look: [0, 80, 100] }, push: 0.06 })
    .add({ t0: T0(4), from: { pos: [-70, 7, -178], look: [0, 80, 60] }, to: { pos: [55, 20, -162], look: [0, 86, 60] }, push: 0.05, drift: 0.35 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 160, radius2: 128, height: 8, height2: 72, a0: 1.6, a1: -0.05, lookY: 70 }, push: 0 })
    .follow(T0(7), (t, u) => {
      const k = ease.cruise(u);
      const pos = [lerp(10, -8, k), lerp(68, 84, k), lerp(70, -115, k)];
      const turn = ease.inOut(clamp((u - 0.42) / 0.3)), a = turn * Math.PI;
      const look = [pos[0] + Math.sin(a) * 40, pos[1] + lerp(-14, 10, turn), pos[2] - Math.cos(a) * 100];
      return { pos, look };
    })
    .add({ t0: T0(8), from: { pos: [-75, 168, 55], look: [-10, BY + 2, 0] }, to: { pos: [45, 140, 42], look: [5, BY + 2, 0] }, push: 0.04, drift: 0.3 })
    .follow(T0(9), (t, u) => ({ pos: [lerp(95, 22, u), curBy + 12 + 6 * Math.sin(u * 3), lerp(85, 58, u)], look: [-15, curBy + 4, 0] }))
    .add({ t0: T0(10), from: { pos: [95, 130, 120], look: [10, 95, 0] }, to: { pos: [20, 75, 95], look: [15, 85, 0] }, push: 0.05, drift: 0.4 })
    .add({ t0: T0(11), from: { pos: [92, 52, 40], look: [XO, 60, 0] }, to: { pos: [44, BY + 8, 52], look: [0, BY + 6, 0] }, push: 0, drift: 0.3 })
    .follow(T0(13), (t, u) => {
      const k1 = ease.out(clamp(u / 0.22)), k2 = ease.cruise(clamp((u - 0.18) / 0.82));
      const x = lerp(-4, -26, k1) + 50 * k2;
      return { pos: [x, lerp(5, 9.5, k1) + Math.sin(u * 9) * 0.6, lerp(85, 16, k1) + Math.sin(u * 6) * 1.5], look: [lerp(-16, x + 3, k1), lerp(7, 4.8, k1), 0] };
    })
    .add({ t0: T0(15), from: { pos: [-24, BY + 8, 17], look: [-8, BY + 0.5, 0] }, to: { pos: [12, BY + 7, 15], look: [6, BY + 0.5, 0] }, push: 0, drift: 0.15 })
    .add({ t0: T0(16), from: { pos: [GX + 9, BY + 5.5, GZ + 7], look: [GX, BY + 1, GZ] }, to: { pos: [GX + 3, BY + 2.0, GZ + 4.2], look: [GX + 0.3, BY + 0.9, GZ] }, push: 0, drift: 1.5 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 200, radius2: 155, height: 20, height2: 95, a0: -1.35, a1: 0.6, lookY: 78 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [-95, 42, -255], look: [0, 85, 0] }, to: { pos: [25, 60, -195], look: [0, 92, 0] }, push: 0.04, drift: 0.35 })
    .add({ t0: T0(19), orbit: { center: [XO - 3, FH + 1, FD / 2 - 3], radius: 28, radius2: 11, height: 16, height2: 4, a0: 2.4, a1: 0.45, lookY: 1.5 }, push: 0 });
  dir.punch([T0(2), T0(4), T0(11), T0(13), tFaint, at(/150/), at(/750/), at(/132/), at(/^13$/), at(/^15/, T0(17)), T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, T0(1) + 0.15, (at(/150/) ?? T0(6) + 1), (at(/750/) ?? T0(8) + 1.5) - 0.2, (at(/132/) ?? T0(9) + 2.5) - 0.1, T0(12) + 2.6, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 2.6, type: 'thud' }, { t: T1(9) - 0.3, type: 'thud' }, { t: T0(12) + 0.8, type: 'ding' }, { t: tFaint + 0.45, type: 'thud' }, { t: T0(17) + 3.9, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: close shots must have a clear line from the camera to their subject
  const occ = []; [...legs, base, bridge, ...goldLegs].forEach(g => g.traverse(x => x.isMesh && occ.push(x)));
  const isShown = o => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; };
  const checks = [[T0(2), T0(3), () => [gus.position.x, gus.position.y + 1, gus.position.z]], [T0(13), T0(15), () => [camLook.x, camLook.y, camLook.z]],
    [T0(16), T0(17), () => [gus.position.x, gus.position.y + 0.6, gus.position.z]], [T0(19), timing.duration, () => [gus.position.x, gus.position.y + 1, gus.position.z]]];
  const camLook = new THREE.Vector3();
  for (const [a, b, tgt] of checks) for (let k = 0; k <= 10; k++) {
    const t = a + (b - a - 0.05) * k / 10;
    updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
    camera.getWorldDirection(camLook); camLook.multiplyScalar(15).add(camera.position);
    if (!kit.isClear(occ.filter(isShown), camera.position.toArray(), tgt(), 0.8)) console.error(`dubai-frame: blocked view at t=${t.toFixed(2)}`);
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
