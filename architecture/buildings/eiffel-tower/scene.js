// Eiffel Tower — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, instBoxes, parisBlocks, liveLabel, makeTower, towerPoint, horseCart, creeper, W, LW, LEGS, TOP, SPIRE, F1, F2 } from './lib.js';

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
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const L_ = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B_ = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const IRON = 0x6e4b36;

  // a 300 m tower needs a deeper view than the house default
  scene.fog.near = 700; scene.fog.far = 2600;
  camera.far = 5000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 10, far: 1600 }); sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.9;

  // ---------------- world: Champ de Mars, the Seine, Trocadéro, Paris ----------------
  const SEINE = { z0: -265, z1: -170 };
  const FX = -430, FZ = 120;                                     // the workshop (stand-in for Levallois-Perret)
  kit.plane(scene, [4000, 4000], 0xe4dac6, [0, -0.05, 0]);
  kit.water(scene, [4000, SEINE.z1 - SEINE.z0], [0, -3, (SEINE.z0 + SEINE.z1) / 2]);
  kit.box(scene, [4000, 6, 2], 0xcdbf9f, [0, -6, SEINE.z0]); kit.box(scene, [4000, 6, 2], 0xcdbf9f, [0, -6, SEINE.z1]);
  kit.box(scene, [4000, 0.12, 22], 0x8d8a84, [0, 0, SEINE.z1 + 18]);                       // quai road
  kit.box(scene, [4000, 0.12, 18], 0x8d8a84, [0, 0, SEINE.z0 - 16]);
  kit.box(scene, [36, 3, SEINE.z1 - SEINE.z0 + 30], 0xd8ccb0, [0, -1.8, (SEINE.z0 + SEINE.z1) / 2]);   // Pont d'Iéna
  for (const z of [-245, -218, -192]) kit.box(scene, [38, 8, 5], 0xcdbf9f, [0, -8, z]);
  kit.box(scene, [170, 0.1, 170], 0xd9c9a3, [0, 0.02, 0]);                                  // tower plot (gravel)
  kit.plane(scene, [190, 640], P.grass, [0, 0.06, 420]);                                   // Champ de Mars lawns
  kit.box(scene, [26, 0.1, 640], 0xd9c9a3, [0, 0.05, 420]);                                // central allée
  for (const x of [-140, 140]) kit.box(scene, [20, 0.1, 1200], 0x8d8a84, [x, 0.03, 300]);  // avenues
  const rT = rng(9);
  for (let z = 95; z < 720; z += 15) for (const x of [-108, -84, 84, 108]) kit.tree(scene, [x + (rT() - 0.5) * 2, 0, z], 1.6 + rT() * 0.5);
  // the 1889 fair: Galerie des Machines at the far end, Trocadéro palace across the river
  kit.box(scene, [360, 42, 110], 0xcfd8de, [0, 0, 800]);
  kit.box(scene, [362, 3, 112], 0x9aa7b0, [0, 42, 800]);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(26, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x7f9aa8)); dome.position.set(0, 42, 760); scene.add(dome);
  kit.box(scene, [180, 26, 40], 0xe9dcc2, [0, 0, -420]);
  const rot = new THREE.Mesh(new THREE.CylinderGeometry(26, 28, 44, 20), kit.mat(0xe9dcc2)); rot.position.set(0, 22, -420); scene.add(rot);
  for (const x of [-34, 34]) kit.box(scene, [8, 80, 8], 0xe2d4b6, [x, 0, -415]);
  for (const s of [-1, 1]) kit.box(scene, [120, 18, 26], 0xe9dcc2, [s * 120, 0, -380]).rotation.y = s * 0.5;
  parisBlocks(scene, kit, rng, {
    x0: -1300, z0: -1200, x1: 1300, z1: 1300, cell: 32, seed: 4,
    skip: (x, z) => (Math.abs(x) < 160 && z > -150 && z < 870) || (z > SEINE.z0 - 30 && z < SEINE.z1 + 32) ||
      (Math.abs(x) < 220 && z < SEINE.z0 && z > -520) || (Math.abs(x - FX) < 70 && Math.abs(z - FZ) < 60) || (z > FZ + 18 && z < FZ + 44 && x > FX - 40 && x < -150),
  });
  kit.box(scene, [300, 0.12, 14], 0x8d8a84, [(FX - 30 - 150) / 2 + 60, 0.03, FZ + 30]);      // road from the workshop to the site

  // boats on the Seine, carriages on the quai and avenues, crowd on the Champ de Mars
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [16, 2, 5], [0x3a3f47, 0xe86a5c, 0x4f8fd6, 0xffffff][n % 4], [0, -3.4, 0]);
    kit.box(g, [6, 2.4, 4], 0xf4f1ea, [-2, -1.4, 0]); kit.box(g, [1, 4, 1], 0x333333, [2, -1, 0]);
    boats.push({ g, z: [-245, -228, -205, -190, -238, -214, -198, -250][n], v: [8, -6, 7, -9, 5, -7, 10, -5][n], x0: n * 160 });
  }
  on(t => boats.forEach(b => { const x = -700 + (((b.x0 + b.v * t) % 1400) + 1400) % 1400; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  const carts = [];
  for (let n = 0; n < 14; n++) {
    const c = horseCart(scene, kit, false, [0x7a5a3c, 0x3a2a1f, 0xd8c8b0][n % 3]);
    const lane = n % 4;
    carts.push({ c, lane, v: (lane % 2 ? -1 : 1) * (6 + (n % 3)), o: n * 95 });
  }
  on(t => carts.forEach(k => {
    const d = (((k.o + k.v * t) % 1000) + 1000) % 1000;
    if (k.lane < 2) k.c.position.set(-500 + d, 0, SEINE.z1 + (k.lane ? 24 : 12)), k.c.rotation.y = k.v > 0 ? 0 : Math.PI;
    else k.c.position.set(k.lane === 2 ? -144 : 144, 0, -150 + d), k.c.rotation.y = k.v > 0 ? -Math.PI / 2 : Math.PI / 2;
    k.c.userData.trot(t);
  }));
  const crowd = kit.crowd(scene, 320, [-70, 92, 70, 520], 0, 3);
  crowd.forEach((p, n) => (p.userData.z0 = p.position.z, p.userData.v = (n % 2 ? 1 : -1) * (1.2 + (n % 5) * 0.3)));
  on(t => crowd.forEach((p, n) => { p.position.z = 92 + ((((p.userData.z0 - 92) + p.userData.v * t) % 428) + 428) % 428; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; }));
  const baseCrowd = kit.crowd(scene, 70, [-80, -80, 80, 80], 0, 21).filter(p => {
    const ok = Math.min(...LEGS.map(([sx, sz]) => Math.hypot(p.position.x - sx * 49, p.position.z - sz * 49))) > 22;
    if (!ok) p.visible = false; return ok;
  });

  // ---------------- S0 hook: the 300 m marker pole ----------------
  const pole = new THREE.Group(); scene.add(pole);
  for (let k = 0; k < 10; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 30, 10), kit.mat(k % 2 ? 0xffffff : 0xe8402f)); c.position.y = k * 30 + 15; pole.add(c); }
  const lbl300 = L_('300 m', [0, 0, 0], 26);

  // ---------------- S1-S3 the naive stone column ----------------
  const colPivot = new THREE.Group(); colPivot.position.set(16, 0, 0); scene.add(colPivot);
  const column = new THREE.Group(); column.position.set(-16, 0, 0); colPivot.add(column);
  kit.box(column, [32, SPIRE, 32], 0xd6cbb4, [0, 0, 0]);
  { const courses = [], joints = [];                                               // block courses + staggered joints
    for (let y = 5, c = 0; y < SPIRE; y += 5, c++) {
      courses.push({ p: [0, y, 0], s: [32.5, 0.45, 32.5] });
      for (let x = -13 + (c % 2) * 3; x < 16; x += 6) for (const [px, pz, r] of [[x, 16.15, 0], [x, -16.15, 0], [16.15, x, Math.PI / 2], [-16.15, x, Math.PI / 2]])
        joints.push({ p: [px, y - 2.5, pz], s: [0.4, 5, 0.4], r });
    }
    instBoxes(column, kit.mat(0xb3a588), courses, false); instBoxes(column, kit.mat(0xb3a588), joints, false); }
  const cracks = [];
  const rc = rng(31);
  for (let n = 0; n < 9; n++) {
    const c = kit.box(column, [0.6, 7 + rc() * 7, 0.4], 0x3b3229, [-12 + rc() * 24, 6 + rc() * 40, 16.15], { center: true });
    c.rotation.z = (rc() - 0.5) * 1.4; cracks.push(c);
  }
  const dust = [];
  for (let n = 0; n < 40; n++) dust.push(kit.box(scene, [8, 8, 8], 0xd9ccb2, [0, 0, 0], { center: true, unique: true, transparent: true }));
  dust.forEach(d => (d.visible = false));
  // wind streaks
  const streaks = [], rs = rng(12);
  const streakMat = kit.mat(0x4fa3e0, { unique: true, emissive: 0x2f7fc0, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 });
  for (let n = 0; n < 90; n++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 2.2, 2.2), streakMat); m.castShadow = false; scene.add(m);
    streaks.push({ m, y: 12 + rs() * 270, z: -40 + rs() * 80, o: rs() * 600, len: 30 + rs() * 30, v: 150 + rs() * 60 });
  }
  const lblWind = L_('WIND', [0, 0, 0], 22);

  // ---------------- the tower ----------------
  const tower = makeTower(scene, kit);
  const st = { m: 0, err: 0, s: 0, errDir: [[4.5, 3.5], [-3.5, 4.5], [-4.5, -3], [3, -4.5]] };
  const ironMat = kit.mat(IRON, { unique: true, roughness: 0.7, metalness: 0.2 });
  const deckMat = kit.mat(0x7a5541, { unique: true, roughness: 0.75 });
  // platforms (positioned with the heat stretch)
  const plat1 = new THREE.Group(), plat2 = new THREE.Group(), topG = new THREE.Group(); scene.add(plat1, plat2, topG);
  { const o = W(F1) + 1.5, w = 11;
    for (const [x, z, a, b] of [[0, o - w / 2, 2 * o, w], [0, -o + w / 2, 2 * o, w], [o - w / 2, 0, w, 2 * o - 2 * w], [-o + w / 2, 0, w, 2 * o - 2 * w]]) {
      kit.box(plat1, [a, 3, b], 0, [x, -1.5, z], { material: deckMat });
      kit.box(plat1, [a * 0.98, 4.5, b * 0.98], 0, [x, -6, z], { material: ironMat });
      kit.box(plat1, [a * 0.9, 3.4, b * 0.9], 0xd9cbb0, [x, 1.5, z]);                      // pavilions on the first floor
    } }
  { const o = W(F2) + 2;
    kit.box(plat2, [2 * o, 2.5, 2 * o], 0, [0, -1.5, 0], { material: deckMat });
    kit.box(plat2, [2 * o - 6, 5, 2 * o - 6], 0xd9cbb0, [0, 1, 0]); }
  kit.box(topG, [14, 6, 14], 0, [0, 0, 0], { material: deckMat });
  kit.box(topG, [14.6, 1, 14.6], 0x5a3e2c, [0, 6, 0]);
  kit.box(topG, [5, 5, 5], 0, [0, 7, 0], { material: ironMat });
  const spire = kit.rod(topG, [0, 12, 0], [0, SPIRE - TOP, 0], 0.5, 0x5a3e2c);
  // first-floor arches between the legs (decorative)
  const arches = new THREE.Group(); scene.add(arches);
  for (let f = 0; f < 4; f++) {
    const pts = [];
    for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16, x = -Math.cos(a) * 30, y = 14 + Math.sin(a) * 36; pts.push([x, y]); }
    for (let k = 0; k < 16; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], z0 = W(y0) - 0.6, z1 = W(y1) - 0.6;
      const A = [x0, y0, z0], B = [x1, y1, z1];
      const rA = f % 2 ? [A[2] * (f === 1 ? 1 : -1), A[1], A[0]] : [A[0], A[1], A[2] * (f === 0 ? 1 : -1)];
      const rB = f % 2 ? [B[2] * (f === 1 ? 1 : -1), B[1], B[0]] : [B[0], B[1], B[2] * (f === 0 ? 1 : -1)];
      kit.rod(arches, rA, rB, 0.9, 0, { material: ironMat, shadow: true });
    }
  }
  // masonry foundations under each leg
  const founds = new THREE.Group(); scene.add(founds);
  LEGS.forEach(([sx, sz]) => kit.box(founds, [30, 2.2, 30], 0xc9bca0, [sx * (W(0) - LW(0) / 2), -1.6, sz * (W(0) - LW(0) / 2)]));

  // ---------------- S8 the pile of parts + counters ----------------
  const pile = [], rp = rng(18);
  const pileMat = kit.mat(IRON, { unique: true, roughness: 0.7 });
  for (let n = 0; n < 160; n++) {
    const len = 6 + rp() * 10, m = kit.box(scene, [len, 0.7, 0.7], 0, [0, 0, 0], { material: pileMat, center: true });
    const a = rp() * Math.PI * 2, r = Math.sqrt(rp()) * 22;
    m.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.4 + (1 - r / 22) * 9 * rp(), ry: rp() * Math.PI, rz: (rp() - 0.5) * 0.4, t: rp() };
    m.visible = false; pile.push(m);
  }
  const rivetPts = []; for (let n = 0; n < 400; n++) { const a = rp() * Math.PI * 2, r = Math.sqrt(rp()) * 26; rivetPts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, t: rp(), h: rp() * 4 }); }
  const rivetMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 6, 4), kit.mat(0x3d2c22, { unique: true, metalness: 0.4, roughness: 0.4 }), rivetPts.length);
  rivetMesh.frustumCulled = false; scene.add(rivetMesh);
  const cntParts = liveLabel(scene, [0, 33, 0], 6.5, { maxChars: 12 }); cntParts.visible = false;
  const cntRivets = liveLabel(scene, [0, 21, 0], 6.5, { maxChars: 16, color: '#ffd166' }); cntRivets.visible = false;

  // ---------------- S9-S10 the workshop ----------------
  const shop = new THREE.Group(); shop.position.set(FX, 0, FZ); scene.add(shop);
  kit.box(shop, [90, 0.3, 40], 0x9a958c, [0, 0, 0]);
  kit.box(shop, [90, 13, 0.8], 0xb9a58a, [0, 0, -19.5]);
  for (const x of [-45, 45]) kit.box(shop, [0.8, 13, 40], 0xb9a58a, [x, 0, 0]);
  for (let x = -45; x <= 45; x += 10) kit.box(shop, [0.8, 13, 0.8], 0x6a5a4a, [x, 0, 19.5]);
  for (let x = -40; x <= 40; x += 10) { const r = kit.box(shop, [10, 1, 22], 0x7d6a5a, [x, 15, -8], { center: true }); r.rotation.x = 0.55; }
  kit.box(shop, [92, 0.8, 4], 0x6a5a4a, [0, 13, 19]);
  kit.box(shop, [88, 0.5, 3], 0x3f4347, [0, 0.3, 2]);                                         // line
  const lineParts = []; for (let n = 0; n < 7; n++) lineParts.push(kit.box(shop, [8, 0.7, 0.7], 0, [0, 1.3, 2], { material: pileMat }));
  const presses = [];
  for (let x = -30; x <= 30; x += 15) {
    kit.box(shop, [3, 6, 3], 0x555b61, [x, 0, -4]); kit.box(shop, [3, 1, 6], 0x555b61, [x, 6, -2]);
    presses.push(kit.box(shop, [0.7, 3, 0.7], 0xc0c6cc, [x, 3.6, 1.5], { unique: true }));
  }
  const sparks = []; for (let n = 0; n < 30; n++) sparks.push(kit.box(shop, [0.25, 0.25, 0.25], 0xffc94a, [0, 0, 0], { unique: true, emissive: 0xffa400, emissiveIntensity: 2 }));
  const workers = kit.crowd(shop, 16, [-38, -12, 38, 12], 0, 5);
  const shopCarts = [];
  for (let n = 0; n < 5; n++) shopCarts.push(horseCart(scene, kit, true));
  const lblShop = L_('THE WORKSHOP', [FX, 22, FZ + 5], 4.5);
  const lbl23 = L_('2/3 RIVETED HERE', [FX, 22, FZ + 5], 3.8, { color: '#ffd166' });

  // ---------------- S11-S12 leg alignment ----------------
  const girder = new THREE.Group(); scene.add(girder);
  kit.box(girder, [24, 2.6, 1.4], 0, [0, -1.3, 0], { material: ironMat, center: true });
  for (let x = -11; x <= 11; x += 2.2) { const d = kit.box(girder, [0.4, 2.6, 1.5], 0x5a3e2c, [x, -1.3, 0], { center: true }); d.rotation.z = 0.7; }
  const girderCable = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.12, 0x333333);
  const warn = L_('!', [0, 0, 0], 9, { color: '#ff4a2e', stroke: '#ffffff' });
  const gapMark = []; for (const s of [-1, 1]) gapMark.push(kit.box(scene, [0.5, 6, 0.5], 0xff4a2e, [0, 0, 0], { center: true, unique: true, emissive: 0xff2a10, emissiveIntensity: 1 }));
  const lblMM = L_('± 1 mm', [0, F1 + 6, W(F1) + 1], 3.2, { color: '#ffd166' });
  const jacks = [];
  LEGS.forEach(([sx, sz], L) => {
    const cx = sx * (W(0) - LW(0) / 2), cz = sz * (W(0) - LW(0) / 2);
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = sx * (W(0) - LW(0) * u) + sx * (u ? 2.6 : -2.6) * -1, z = sz * (W(0) - LW(0) * v) + sz * (v ? 2.6 : -2.6) * -1;
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      kit.box(g, [3.6, 1.6, 3.6], 0xd9c08a, [0, 0, 0]);                           // sand box
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2, 12), kit.mat(0x3f4a57, { metalness: 0.5, roughness: 0.4 })); cyl.position.y = 2.6; cyl.castShadow = true; g.add(cyl);
      const pis = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.2, 10), kit.mat(0xd0d6dc, { metalness: 0.7, roughness: 0.25 })); pis.position.y = 4.4; pis.castShadow = true; g.add(pis);
      const lever = kit.rod(g, [1.2, 2.2, 0], [3.2, 3.6, 0], 0.12, 0x222222);
      const w = kit.person(g, [3.8, 0, 0.4]);
      g.visible = false; jacks.push({ g, pis, lever, w, L });
    }
  });

  // ---------------- S13-S14 creeper cranes ----------------
  const creepers = LEGS.map(() => creeper(scene, kit));
  creepers.forEach(c => (c.visible = false));

  // ---------------- S15 Gus gets lifted by the heat ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const GX = 4.6, GZ = 4.6;
  const thermo = new THREE.Group(); scene.add(thermo);
  kit.box(thermo, [0.9, 5, 0.9], 0xf4f1ea, [0, 0, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 8), kit.mat(0xe8402f)); thermo.add(bulb);
  const merc = kit.box(thermo, [0.45, 1, 0.95], 0xe8402f, [0, 0, 0], { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  thermo.visible = false;
  const zzz = B_('zzz', [0, 0, 0], 2.0);
  const huh = B_('Huh?!', [0, 0, 0], 2.2);

  // ---------------- S16 the 20-year permit + wrecking crane ----------------
  const wreck = new THREE.Group(); scene.add(wreck);
  kit.box(wreck, [8, 3, 5], 0x555b61, [0, 0.8, 0]);
  for (const [dx, dz] of [[2.8, 2.6], [-2.8, 2.6], [2.8, -2.6], [-2.8, -2.6]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.6, 12), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 1, dz); wreck.add(w); }
  kit.box(wreck, [3, 3, 4], 0xf2b632, [-2, 3.8, 0]);
  const boom = kit.rod(wreck, [0, 4, 0], [0, 26, -14], 0.6, 0xf2b632, { shadow: true });
  const swing = new THREE.Group(); swing.position.set(0, 26, -14); wreck.add(swing);
  kit.rod(swing, [0, 0, 0], [0, -14, 0], 0.1, 0x333333);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10), kit.mat(0x2f3338, { metalness: 0.5, roughness: 0.4 })); ball.position.y = -15; ball.castShadow = true; swing.add(ball);
  wreck.visible = false;
  const yearLbl = liveLabel(scene, [0, 84, 60], 12, { maxChars: 5 }); yearLbl.visible = false;
  const lblPermit = L_('20-YEAR PERMIT', [0, 64, 60], 7.5);

  // ---------------- S17 radio ----------------
  const wires = [[-34, 250], [34, 250], [-70, 205], [70, 205]].map(([x, z]) => kit.rod(scene, [0, SPIRE - 6, 0], [x, 0.5, z], 0.25, 0x2d2d2d));
  wires.forEach(w => (w.visible = false));
  const waves = [];
  for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.6, 6, 48), kit.mat(0x6fd3ff, { unique: true, transparent: true, emissive: 0x3ab8ff, emissiveIntensity: 1.2 })); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); waves.push(m); }
  const lblRadio = L_('ARMY RADIO', [0, 262, 0], 13, { color: '#6fd3ff' });
  const hut = new THREE.Group(); hut.position.set(40, 0, 150); scene.add(hut);
  kit.box(hut, [10, 4, 7], 0x6b7a56, [0, 0, 0]); kit.box(hut, [11, 0.5, 8], 0x4a5640, [0, 4, 0]);
  const soldiers = kit.crowd(hut, 6, [-6, 5, 6, 9], 0, 77); hut.visible = false;

  // ---------------- S18-S19 titles ----------------
  const title = L_('EIFFEL TOWER', [0, 196, -40], 34);
  const sub = L_('Paris · 1889', [0, 140, -40], 22);
  const next = B_('Next?', [0, 0, 0], 2.2);

  // draw labels on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const focusSun = (x, z, k) => { sun.target.position.set(x, 0, z); sun.position.set(x + (120 + 120 * k) * 2, (200 - 140 * k) * 2, z + 280); };
  const legTop = (L, y) => towerPoint(L, 0.5, 0.5, y, st, new THREE.Vector3());
  const lerpV = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(18) - 0.3, 1.6);
    setGolden(gk);
    focusSun(t >= T0(9) && t < T0(11) ? FX : 0, t >= T0(9) && t < T0(11) ? FZ : 0, gk);

    // S0 pole + 300 m label
    const pk = prog(t, 0.9, 2.6, ease.inOut);
    pole.visible = t < T0(1) + 0.4; pole.scale.y = Math.max(0.001, pk);
    lbl300.position.set(0, SPIRE * pk + 16, 0); show(lbl300, t, 1.0, T0(1));

    // S1-S3 stone column
    const colOn = t >= T0(1) && t < T0(4);
    colPivot.visible = colOn;
    column.scale.y = Math.max(0.001, prog(t, T0(1) + 0.1, 1.8, ease.out));
    cracks.forEach((c, n) => { const k = prog(t, T0(2) + n * 0.07, 0.25, ease.out); c.visible = k > 0.01; c.scale.set(1, Math.max(0.01, k), 1); });
    const fall = prog(t, T0(3) + 2.4, 1.6, ease.in);
    const sway = t >= T0(3) && t < T0(3) + 2.4 ? Math.sin((t - T0(3)) * 5) * 0.025 * prog(t, T0(3), 1.5) : 0;
    colPivot.rotation.z = -(sway + fall * Math.PI / 2 * 0.97);
    const land = T0(3) + 4.0;
    dust.forEach((d, n) => {
      const k = clamp((t - land - n * 0.01) / 1.2); d.visible = colOn && t > land && k < 1;
      if (d.visible) { const x = 20 + (n / 40) * 280, a = n * 2.4; d.position.set(x + Math.cos(a) * 10 * k, 4 + 14 * k, Math.sin(a) * 18 * k); d.scale.setScalar(0.5 + 2 * k); d.material.opacity = 0.9 * (1 - k); }
    });
    // wind streaks: S3 (blocked by the column) and S5 (straight through the lattice)
    const windOn = (t >= T0(3) && t < T0(3) + 3.2) || (t >= T0(5) && t < T0(6) + 0.3);
    streaks.forEach(s => {
      s.m.visible = windOn; if (!windOn) return;
      let x = -320 + ((s.o + s.v * t) % 640);
      let len = s.len;
      const blocked = t < T0(4) && Math.abs(s.z) < 17 && s.y < SPIRE;
      if (blocked && x + len / 2 > -17) { len = Math.max(0.5, len - (x + len / 2 + 17)); x = -17 - len / 2; }
      s.m.position.set(x, s.y, s.z); s.m.scale.set(len, 1, 1);
    });
    lblWind.position.set(-40, 175, 60); show(lblWind, t, T0(3) + 0.3, T0(3) + 2.4);

    // tower state
    let grow = 0;
    if (t >= T0(4) && t < T0(8)) grow = (TOP + 1) * prog(t, T0(4) + 0.2, D(4) * 0.85, ease.inOut) + (t >= T0(5) ? 1e3 : 0);
    else if (t >= T0(11) && t < T0(13)) grow = F1 + 0.5;
    else if (t >= T0(13) && t < T0(15)) grow = lerp(F1 + 0.5, TOP + 1, prog(t, T0(13) + 0.2, T1(14) - T0(13) - 0.7, ease.inOut));
    else if (t >= T0(15)) grow = 1e3;
    st.m = t < T0(7) ? 0 : prog(t, T0(7) + 0.2, D(7) * 0.75, ease.inOut);
    st.err = t >= T0(11) && t < T0(12) ? 1 : t >= T0(12) && t < T0(13) ? 1 - prog(t, T0(12) + 0.9, D(12) * 0.55, ease.inOut) : 0;
    st.s = t >= T0(15) && t < T0(16) ? 0.011 * prog(t, T0(15) + 0.9, 2.6, ease.inOut) : 0;
    tower.pose(st, Math.min(grow, TOP + 1));
    const full = st.m > 0.98;
    plat1.visible = full && grow > F1 + 1; plat1.position.y = F1 * (1 + st.s);
    plat2.visible = full && grow > F2 + 1; plat2.position.y = F2 * (1 + st.s);
    topG.visible = grow > TOP; topG.position.y = TOP * (1 + st.s);
    [plat1, plat2].forEach((p, n) => { if (p.visible && t >= T0(13) && t < T0(15)) { const y = n ? F2 : F1; kit.popScale(p, clamp((grow - y) / 6)); } else p.scale.setScalar(1); });
    topG.scale.set(1, 1, 1);
    arches.visible = full && grow > F1;
    founds.visible = t >= T0(7);
    baseCrowd.forEach((p, n) => { p.visible = t < T0(8) || t >= T0(15); p.position.x += Math.sin(t * 0.7 + n) * 0.02; });

    // S8 pile + counters
    const pileOn = t >= T0(8) && t < T0(9);
    pile.forEach((m, n) => {
      const d = m.userData, ta = T0(8) + 0.1 + d.t * (D(8) - 0.8);
      m.visible = pileOn && t > ta; if (!m.visible) return;
      const k = prog(t, ta, 0.4, ease.in);
      m.position.set(d.x, d.y + 40 * (1 - k), d.z); m.rotation.set(0, d.ry + (1 - k) * 2, d.rz);
    });
    let rn = 0; const _o = new THREE.Object3D();
    if (pileOn) rivetPts.forEach(r => {
      const ta = T0(8) + 1.6 + r.t * (D(8) - 1.8); if (t < ta) return;
      const k = prog(t, ta, 0.35, ease.in); _o.position.set(r.x, 0.5 + r.h + 30 * (1 - k), r.z); _o.updateMatrix(); rivetMesh.setMatrixAt(rn++, _o.matrix);
    });
    rivetMesh.count = rn; rivetMesh.visible = rn > 0; rivetMesh.instanceMatrix.needsUpdate = true;
    show(cntParts, t, T0(8) + 0.9, T0(9));
    if (cntParts.visible) cntParts.userData.set(Math.round(18000 * prog(t, T0(8) + 0.9, 1.2, ease.out)).toLocaleString('en-US') + ' PARTS');
    show(cntRivets, t, T0(8) + 2.5, T0(9));
    if (cntRivets.visible) cntRivets.userData.set(Math.round(2500000 * prog(t, T0(8) + 2.5, 1.2, ease.out)).toLocaleString('en-US') + ' RIVETS');

    // S9-S10 workshop
    lineParts.forEach((b, n) => { const u = ((t - T0(9)) * 0.22 + n / 7) % 1; b.position.x = lerp(-42, 42, u); });
    presses.forEach((p, n) => (p.position.y = 3.6 + Math.abs(Math.sin(t * 6 + n)) * -1.4));
    sparks.forEach((s, n) => { const k = ((t * 2.2 + n * 0.37) % 1), px = presses[n % presses.length].position.x; s.position.set(px + Math.cos(n * 2.1) * 3 * k, 1.6 + Math.sin(k * Math.PI) * 2.5, 1.5 + Math.sin(n * 1.3) * 3 * k); s.visible = t >= T0(9) && t < T0(11); });
    workers.forEach((p, n) => (p.position.x = -38 + ((n * 9 + t * 2.4) % 76)));
    shopCarts.forEach((c, n) => { const d = (t - T0(9)) * 7 + n * 26; c.position.set(FX + 20 + d, 0, FZ + 30 + (n % 2 ? 3 : -3)); c.rotation.y = 0; c.userData.trot(t); c.visible = t >= T0(9) - 0.01 && t < T0(11); });
    show(lblShop, t, T0(10) + 0.2, T0(10) + 3.8);
    show(lbl23, t, T0(10) + 3.9, T0(11));

    // S11-S12 legs meet at the first floor
    const algnOn = t >= T0(11) && t < T0(13);
    const gz = W(F1) - 0.6, sl = prog(t, T0(12) + 0.9 + D(12) * 0.55, 0.9, ease.out);
    girder.visible = algnOn; girderCable.visible = algnOn;
    girder.position.set(0, F1 + lerp(6, 0, sl), gz + (st.err * 4.0));
    girder.rotation.z = st.err * 0.05;
    girderCable.position.set(0, girder.position.y, girder.position.z); girderCable.scale.y = 200;
    const tA = legTop(0, F1), tB = legTop(1, F1);
    gapMark[0].position.set(tA.x - LW(F1) / 2 - 1, F1 + 1, tA.z + 6); gapMark[1].position.set(tB.x + LW(F1) / 2 + 1, F1 + 1, tB.z + 6);
    gapMark.forEach(g => (g.visible = algnOn && st.err > 0.5));
    warn.position.set(0, F1 + 15, gz + 6); show(warn, t, T0(11) + 1.2, T0(12) + 1.0);
    show(lblMM, t, T0(12) + 0.9 + D(12) * 0.55 + 0.6, T0(13));
    jacks.forEach((j, n) => {
      j.g.visible = algnOn; if (!algnOn) return;
      const pump = t >= T0(12) ? Math.sin(t * 10 + n) : 0;
      j.pis.position.y = 4.4 + pump * 0.4 * (st.err > 0.02 ? 1 : 0.1); j.lever.rotation.z = pump * 0.25;
    });

    // S13-S14 creeper cranes ride up with the tower
    creepers.forEach((c, L) => {
      c.visible = t >= T0(13) && t < T0(15); if (!c.visible) return;
      const y = Math.min(grow, TOP) - 3, [sx, sz] = LEGS[L];
      const cu = y < F2 ? 0.5 : 0.75;
      const p = towerPoint(L, cu, cu, Math.max(0, y), st, new THREE.Vector3());
      c.position.set(p.x, p.y, p.z); c.rotation.y = Math.atan2(-sz, sx) + Math.PI;
      c.userData.jib.rotation.y = Math.sin(t * 1.1 + L) * 0.9;
    });

    // S15 Gus nap + heat
    const top = TOP * (1 + st.s) + 7;
    const gusNap = t >= T0(15) && t < T0(16);
    thermo.visible = gusNap; thermo.position.set(GX - 4.5, top, GZ + 0.5);
    const heat = prog(t, T0(15) + 0.4, 2.2);
    bulb.position.set(0, 0.4, 0); merc.scale.y = 0.8 + 3.6 * heat; merc.position.set(0, 0.6, 0);
    show(zzz, t, T0(15) + 0.9, T0(15) + 3.3); zzz.position.set(GX + 0.6, top + 2.4, GZ);
    show(huh, t, T0(15) + 3.5, T0(16)); huh.position.set(GX + 0.6, top + 2.6, GZ);

    // Gus: naps (S15), perches at the end (S18+)
    let gusOn = false;
    if (gusNap) {
      gusOn = true; gus.position.set(GX, top, GZ); gus.rotation.y = -Math.PI * 0.25;
      const awake = t > T0(15) + 3.4;
      gus.rotation.z = awake ? Math.sin((t - T0(15)) * 18) * 0.06 : 0.12; gus.userData.flap(t, awake && t < T0(15) + 4.0);
      gus.scale.setScalar(1.6 * (awake ? 1 : 1 + Math.sin(t * 3) * 0.03));
    } else if (t >= T0(18) + 0.8) {
      gusOn = true; const k = prog(t, T0(18) + 0.8, 1.8, ease.out);
      gus.position.set(GX + lerp(-60, 0, k), TOP + 7 + lerp(40, 0, k), GZ + lerp(70, 0, k)); gus.rotation.y = -Math.PI * 0.25 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.rotation.z = 0;
      gus.userData.flap(t, k < 0.98); gus.scale.setScalar(1.6);
    }
    gus.visible = gusOn;

    // S16 permit + wrecking crane, S17 it backs off
    wreck.visible = t >= T0(16) && t < T0(18);
    const wz = t < T0(17) ? lerp(250, 105, prog(t, T0(16), D(16) * 0.9, ease.out)) : lerp(105, 260, prog(t, T0(17) + 1.6, 3.0, ease.inOut));
    wreck.position.set(22, 0, wz); swing.rotation.x = Math.sin(t * 2.2) * 0.5;
    show(yearLbl, t, T0(16) + 1.6, T0(17));
    if (yearLbl.visible) yearLbl.userData.set(String(1889 + Math.round(20 * prog(t, T0(16) + 1.8, D(16) - 2.2, ease.inOut))));
    show(lblPermit, t, T0(16) + 2.2, T0(17));

    // S17 radio wires + waves
    const radioOn = t >= T0(17);
    wires.forEach((w, n) => kit.growRod(w, radioOn && t < T0(19) ? prog(t, T0(17) + 0.2 + n * 0.15, 1.0, ease.out) : 0));
    waves.forEach((w, n) => { const k = ((t - T0(17) - 0.8) * 0.45 + n / 4) % 1; w.visible = t >= T0(17) + 0.8 && t < T0(18); w.position.set(0, SPIRE - 4, 0); w.scale.set(6 + k * 150, 6 + k * 150, 1 + k * 3); w.material.opacity = 0.85 * (1 - k); });
    show(lblRadio, t, T0(17) + 1.0, T0(18));
    hut.visible = t >= T0(17) && t < T0(18);

    // S18-S19
    show(title, t, T0(18) + 0.6, T0(19));
    show(sub, t, T0(18) + 1.1, T0(19));
    next.position.set(GX + 0.8, TOP + 9.6, GZ); show(next, t, T0(19) + 0.8, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // pick clear camera starts for the close shots
  tower.pose({ m: 1, err: 0, s: 0, errDir: st.errDir }, TOP + 1); scene.updateMatrixWorld(true);
  const occ = [tower.mesh];
  const pick = (cands, to) => cands.find(c => kit.isClear(occ, c, to, 1)) || cands[0];
  const gusCam = pick([[GX + 14, TOP + 12, GZ + 16], [GX + 16, TOP + 13, GZ + 10], [GX + 10, TOP + 12, GZ + 18]], [GX, TOP + 7.5, GZ]);
  const jackCam = pick([[80, 4.5, 84], [84, 5, 76], [76, 5, 88]], [64, 2.5, 62]);
  st.m = 0; tower.pose(st, 0);

  dir.follow(0, (t, u) => {                                                     // S0 low fast fly up the Champ de Mars, tilt up the pole
    const k = ease.inOut(u);
    return { pos: [lerp(-22, -14, k), lerp(2.6, 26, ease.in(u)), lerp(470, 175, u)], look: [lerp(-6, 0, k), lerp(2, 125, ease.inOut(clamp(u * 1.3 - 0.15))), lerp(330, 0, k)] };
  })
    .add({ t0: T0(1), from: { pos: [-115, 3, 175], look: [0, 70, 0] }, to: { pos: [-48, 22, 88], look: [0, 110, 0] }, drift: 0.4, push: 0 })
    .add({ t0: T0(2), from: { pos: [58, 52, 95], look: [0, 36, 16] }, to: { pos: [8, 30, 38], look: [0, 30, 16] }, ease: ease.linear, push: 0, drift: 0.5 })
    .add({ t0: T0(3), from: { pos: [-60, 40, 330], look: [40, 120, 0] }, to: { pos: [20, 60, 300], look: [110, 70, 0] }, drift: 0.12 })
    .follow(T0(4), (t, u) => {                                                    // S4 ride up beside the growing lattice
      const y = (TOP + 1) * prog(t, T0(4) + 0.2, D(4) * 0.85, ease.inOut), a = 0.7 - u * 1.1;
      return { pos: [Math.sin(a) * 52, Math.max(6, y - 6), Math.cos(a) * 52], look: [0, Math.max(4, y - 14), 0] };
    })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 70, radius2: 55, height: 120, height2: 150, a0: -0.4, a1: 0.7, lookY: 135 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [40, 6, 70], look: [0, 30, 0] }, to: { pos: [165, 70, 300], look: [0, 120, 0] }, ease: ease.inOut, drift: 0.3, push: 0 })
    .add({ t0: T0(8), from: { pos: [62, 34, 80], look: [0, 12, 0] }, to: { pos: [44, 24, 56], look: [0, 16, 0] }, drift: 0.35 })
    .add({ t0: T0(9), from: { pos: [FX - 75, 32, FZ + 80], look: [FX, 4, FZ] }, to: { pos: [FX + 15, 9, FZ + 42], look: [FX + 5, 5, FZ] }, ease: ease.inOut, drift: 0.15, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 115, radius2: 92, height: 40, height2: 58, a0: 0.45, a1: -0.25, lookY: 48 }, push: 0 })
    .follow(T0(12), (t, u) => {                                                   // S12 from the jack up to the first-floor beam
      const k = ease.inOut(clamp(u * 1.15));
      return { pos: lerpV(jackCam, [14, 61, 62], k), look: lerpV([64, 2.5, 62], [0, F1 + 1, W(F1)], k) };
    })
    .follow(T0(13), (t, u) => {                                                   // S13-S14 climb with the creeper crane on leg 0
      const g = lerp(F1 + 0.5, TOP + 1, prog(t, T0(13) + 0.2, T1(14) - T0(13) - 0.7, ease.inOut)), y = Math.min(g, TOP) - 3;
      const c = W(y) - (y < F2 ? LW(y) / 2 : LW(y) * 0.75), a = 0.55 + u * 0.5, r = 46 + 10 * u;
      return { pos: [c + Math.sin(a) * r, y + 10 - 4 * u, c + Math.cos(a) * r], look: [c * 0.6, y + 2, c * 0.6] };
    })
    .follow(T0(15), (t, u) => { const a = 0.15 + 1.25 * u, r = 24 - 8 * u; return { pos: [GX + Math.sin(a) * r, TOP + 11 - 2 * u, GZ + Math.cos(a) * r], look: [GX, TOP + 8, GZ] }; })
    .add({ t0: T0(16), from: { pos: [60, 8, 250], look: [10, 40, 60] }, to: { pos: [42, 22, 175], look: [0, 60, 40] }, drift: 0.2 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 170, radius2: 135, height: 225, height2: 265, a0: 0.95, a1: 0.25, lookY: 258 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [-190, 36, -470], look: [0, 150, 0] }, to: { pos: [-85, 18, -280], look: [0, 140, 0] }, ease: ease.inOut, drift: 0.2, push: 0 })
    .add({ t0: T0(19), orbit: { center: [GX, TOP, GZ], radius: 26, radius2: 16, height: 14, height2: 9, a0: 0.2, a1: 2.4, lookY: 8 }, push: 0 });

  const Wd = words || [];
  const at = (re, after = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(3) + 2.4, T0(6), at(/^18/), at(/million/), T0(9), at(/thirds/), at(/millimet/), T0(13), at(/taller/, T0(15)), at(/^20/, T0(16)), at(/radio/), T0(18) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(8) + 0.9, T0(8) + 2.5, T0(10) + 0.2, T0(10) + 3.9, T0(16) + 1.6, T0(17) + 1.0, T0(18) + 0.6, T0(15) + 3.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 4.0, type: 'thud' }, { t: T0(12) + 0.9 + D(12) * 0.55 + 0.9, type: 'thud' }, { t: T0(12) + 0.9 + D(12) * 0.55 + 0.6, type: 'ding' }, { t: T0(11) + 1.2, type: 'ding' });

  console.error(`eiffel: ${tower.bars.length} bars, gusCam ${gusCam}, jackCam ${jackCam}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
