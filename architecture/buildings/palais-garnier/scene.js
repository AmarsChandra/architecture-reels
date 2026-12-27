// Palais Garnier — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { PIT, TANK, OLD, STUDIO, HALL, EMP, APOLLO, instBoxes, parisBlocks, carriage, buildGarnier, rampPath, apollo, withFollow, alongPath, pathLen } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const wrap = (x, a, b) => a + ((((x - a) % (b - a)) + (b - a)) % (b - a));

  // ---------------- ground with the foundation pit ----------------
  const GX0 = -900, GX1 = 900, GZ0 = -700, GZ1 = 900;
  const groundMat = kit.mat(0xe6dcc8);
  const gp = (x0, x1, z0, z1, m = groundMat, y = 0) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m); g.rotation.x = -Math.PI / 2; g.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); g.receiveShadow = true; scene.add(g); return g; };
  gp(GX0, PIT.x0, GZ0, GZ1); gp(PIT.x1, GX1, GZ0, GZ1); gp(PIT.x0, PIT.x1, PIT.z1, GZ1); gp(PIT.x0, PIT.x1, GZ0, PIT.z0);
  const lid = gp(PIT.x0, PIT.x1, PIT.z0, PIT.z1, kit.mat(0xe6dcc8, { unique: true }), 0.01);
  // paving of the Place de l'Opéra and around the building
  const paveMat = kit.mat(0xefe6d3, { unique: true });
  gp(-120, -PIT.x1, -110, 140, paveMat, 0.02); gp(PIT.x1, 120, -110, 140, paveMat, 0.02); gp(PIT.x0, PIT.x1, PIT.z1, 140, paveMat, 0.02);
  const roadMat = kit.mat(0x8f8f8c, { unique: true }), walkMat = kit.mat(0xd8cdb6, { unique: true });
  gp(-11, 11, 140, GZ1, roadMat, 0.03); gp(-20, -11, 140, GZ1, walkMat, 0.04); gp(11, 20, 140, GZ1, walkMat, 0.04);   // Avenue de l'Opéra (no trees)
  gp(GX0, GX1, 98, 118, roadMat, 0.03);                                                                        // cross boulevard
  gp(GX0, GX1, OLD.streetZ - 9, OLD.streetZ + 9, roadMat, 0.03);                                                // rue Le Peletier stand-in
  gp(GX0, GX1, OLD.streetZ + 9, OLD.streetZ + 16, walkMat, 0.04); gp(GX0, GX1, OLD.streetZ - 16, OLD.streetZ - 9, walkMat, 0.04);
  // lamp posts (instanced)
  const lampPosts = [], lampHeads = [];
  for (let z = 150; z < 700; z += 14) for (const x of [-17, 17]) { lampPosts.push({ p: [x, 2.6, z], s: [0.25, 5.2, 0.25] }); lampHeads.push({ p: [x, 5.5, z], s: [0.8, 1.0, 0.8] }); }
  for (let x = -300; x < 700; x += 14) for (const z of [OLD.streetZ - 13, OLD.streetZ + 13]) { lampPosts.push({ p: [x, 2.6, z], s: [0.25, 5.2, 0.25] }); lampHeads.push({ p: [x, 5.5, z], s: [0.8, 1.0, 0.8] }); }
  for (let x = -100; x <= 100; x += 20) for (const z of [92, 124]) { lampPosts.push({ p: [x, 2.6, z], s: [0.25, 5.2, 0.25] }); lampHeads.push({ p: [x, 5.5, z], s: [0.8, 1.0, 0.8] }); }
  instBoxes(scene, kit.mat(0x2b2f33, { unique: true }), lampPosts);
  instBoxes(scene, kit.mat(0xfff0c0, { unique: true, emissive: 0xffc860, emissiveIntensity: 0.5 }), lampHeads, false);
  // Paris around it
  const skip = (x, z) => (Math.abs(x) < 170 && z > -130 && z < 140) || (Math.abs(x) < 38 && z > 120) || Math.abs(z - 108) < 22 || Math.abs(z - OLD.streetZ) < 30 ||
    (x > 140 && x < 260 && z > -370 && z < -300) || (x > STUDIO.x - 100 && x < STUDIO.x + 100 && z > STUDIO.z - 80 && z < STUDIO.z + 80) || (x > HALL.x - 60 && x < HALL.x + 60 && z > HALL.z - 60 && z < HALL.z + 70);
  parisBlocks(scene, kit, rng, { x0: -720, z0: -620, x1: 720, z1: 820, seed: 4, skip });

  // ---------------- traffic: carriages + pedestrians ----------------
  const traffic = [], rC = rng(21);
  for (let n = 0; n < 10; n++) { const dirn = n % 2 ? 1 : -1; const c = carriage(scene, kit, { body: [0x1f3b33, 0x5a2a2a, 0x2a3550, 0x222222][n % 4], horses: n % 3 ? 1 : 2 }); c.rotation.y = dirn > 0 ? -Math.PI / 2 : Math.PI / 2; traffic.push({ c, kind: 'av', x: dirn > 0 ? -5 : 5, v: dirn * (7 + rC() * 3), z0: rC() * 560 }); }
  for (let n = 0; n < 8; n++) { const dirn = n % 2 ? 1 : -1; const c = carriage(scene, kit, { body: [0x2a3550, 0x1f3b33, 0x5a2a2a][n % 3], horses: n % 2 ? 1 : 2 }); c.rotation.y = dirn > 0 ? 0 : Math.PI; traffic.push({ c, kind: 'cross', z: dirn > 0 ? 104 : 112, v: dirn * (7 + rC() * 3), x0: rC() * 600 }); }
  on(t => traffic.forEach(tr => {
    if (tr.kind === 'av') tr.c.position.set(tr.x, 0, wrap(150 + tr.z0 + tr.v * t, 150, 710));
    else tr.c.position.set(wrap(-300 + tr.x0 + tr.v * t, -300, 300), 0, tr.z);
    tr.c.userData.gallop(t, 0.6);
  }));
  const walkers = [], rW = rng(8);
  for (let n = 0; n < 70; n++) { const side = n % 2 ? 1 : -1; walkers.push({ p: kit.person(scene, [0, 0, 0]), x: side * (13 + rW() * 5), v: (rW() > 0.5 ? 1 : -1) * (1.2 + rW() * 0.6), z0: rW() * 560, ph: rW() * 6 }); }
  on(t => walkers.forEach(w => { w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + w.ph)) * 0.08, wrap(145 + w.z0 + w.v * t, 145, 705)); }));

  // ---------------- S0: the old opera + the bomb attack ----------------
  const old = new THREE.Group(); old.position.set(OLD.x, 0, OLD.streetZ - 18); scene.add(old);
  kit.box(old, [80, 20, 24], 0xe3d3b5, [0, 0, -12]);
  kit.box(old, [82, 1.2, 25], 0xcbb894, [0, 20, -12]);
  kit.box(old, [70, 5, 18], 0x6a7584, [0, 20.6, -12]);
  for (let i = 0; i < 9; i++) { kit.box(old, [5, 8, 0.4], 0x3e4652, [(i - 4) * 8, 0, 0.1]); kit.box(old, [1.4, 9, 1], 0xf1e6d2, [(i - 4) * 8 + 4, 0, 0.4]); kit.box(old, [3, 4.5, 0.4], 0x34495c, [(i - 4) * 8, 11, 0.1]); }
  kit.box(old, [76, 1.2, 3], 0xcbb894, [0, 9.2, 1.2]);
  const oldLbl = null;
  const hookCrowd = [], rH = rng(3);
  for (let n = 0; n < 46; n++) { const side = n % 4 === 0 ? 1 : -1; const x = 110 + rH() * 150, z = OLD.streetZ + side * (10 + rH() * 5); hookCrowd.push({ p: kit.person(scene, [x, 0, z]), x, z, ph: rH() * 6 }); }
  const emp = carriage(scene, kit, { body: 0x1c2b4a, horses: 4, gold: true });
  const empRider = kit.person(emp, [-0.5, 2.9, 0], 0.7); empRider.visible = false;
  const bombs = [0.45, 1.45, 2.5].map((tb, k) => {
    const g = new THREE.Group(); scene.add(g);
    const fm = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 1, depthWrite: false });
    const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), fm); g.add(flash);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffe0, transparent: true, depthWrite: false })); g.add(core);
    const puffs = [];
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x8c8c8c, { unique: true, transparent: true })); m.castShadow = false; g.add(m); puffs.push({ m, a: i / 9 * Math.PI * 2, r: 1.5 + (i % 3), up: 2 + (i % 4) }); }
    const debris = [];
    for (let i = 0; i < 10; i++) { const m = kit.box(g, [0.4, 0.4, 0.4], 0x4a4038, [0, 0, 0], { center: true }); debris.push({ m, vx: Math.cos(i * 2.4) * (5 + i % 3), vz: Math.sin(i * 2.4) * (5 + i % 3), vy: 6 + (i % 4) * 2 }); }
    return { g, tb, flash, fm, core, puffs, debris, x: 0, z: 0 };
  });
  const empX = t => lerp(120, 225, clamp(t / T0(1)));          // carriage on the near lane, galloping +x
  bombs.forEach((b, k) => { b.x = empX(b.tb) + [10, 7, 12][k]; b.z = OLD.streetZ + [-10, -8.5, -11][k]; b.g.position.set(b.x, 0.5, b.z); });

  // ---------------- S1: the competition: 171 models ----------------
  const studio = new THREE.Group(); studio.position.set(STUDIO.x, 0, STUDIO.z); scene.add(studio);
  kit.box(studio, [170, 0.4, 100], 0xb8c4cc, [0, 0, 0]);
  const models = [], rM = rng(171);
  const baseM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xf6f3ec, { unique: true }), 171);
  const bodyM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xe7dcc6, { unique: true }), 171);
  const domeM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x9bc4b4, { unique: true }), 171);
  [baseM, bodyM, domeM].forEach(m => { m.castShadow = m.receiveShadow = true; studio.add(m); });
  const WIN = 85;   // index of Garnier's entry
  for (let i = 0; i < 171; i++) { const c = i % 19, r = Math.floor(i / 19); models.push({ x: (c - 9) * 8, z: (r - 4) * 9, h: 1.2 + rM() * 2.6, w: 3 + rM() * 2, dm: rM() > 0.4 ? 0.8 + rM() * 1.2 : 0, d: Math.hypot(c - 9, r - 4) }); }
  const winner = new THREE.Group(); studio.add(winner);
  const goldM = kit.mat(0xe0b23c, { unique: true, metalness: 0.6, roughness: 0.3, emissive: 0x5a3c00, emissiveIntensity: 0.6 });
  kit.box(winner, [6, 0.4, 5], 0, [0, 0, 0], { material: goldM }); kit.box(winner, [4.6, 2.4, 3.6], 0, [0, 0.4, 0], { material: goldM });
  const wd = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), goldM); wd.position.set(0, 2.8, 0.3); wd.scale.y = 0.6; winner.add(wd);
  kit.box(winner, [4.8, 1.4, 1.2], 0, [0, 2.8, -1.4], { material: goldM });
  winner.position.set(models[WIN].x, 0.2, models[WIN].z);
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 30, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
  glow.position.set(models[WIN].x, 15, models[WIN].z); studio.add(glow);
  const lbl35 = kit.label(scene, 'AGE 35', [STUDIO.x + models[WIN].x, 13, STUDIO.z + models[WIN].z], 3.2);
  const lbl171 = kit.label(scene, '171 ENTRIES', [STUDIO.x + models[WIN].x, 18.5, STUDIO.z + models[WIN].z], 3.6);
  const dd = new THREE.Object3D();
  const setModels = t => {
    const t0 = T0(1);
    models.forEach((m, i) => {
      const k = i === WIN ? 0 : prog(t, t0 - 0.1 + m.d * 0.05, 0.4, ease.back), s = Math.max(0.001, k);
      dd.position.set(m.x, 0.2 + 0.2 * s, m.z); dd.scale.set(5.5 * s, 0.4 * s, 4.5 * s); dd.rotation.set(0, 0, 0); dd.updateMatrix(); baseM.setMatrixAt(i, dd.matrix);
      dd.position.set(m.x, 0.4 + m.h / 2 * s, m.z); dd.scale.set(m.w * s, m.h * s, 3 * s); dd.updateMatrix(); bodyM.setMatrixAt(i, dd.matrix);
      dd.position.set(m.x, 0.4 + m.h * s, m.z); dd.scale.setScalar(Math.max(0.001, m.dm * s)); dd.updateMatrix(); domeM.setMatrixAt(i, dd.matrix);
    });
    [baseM, bodyM, domeM].forEach(m => (m.instanceMatrix.needsUpdate = true));
  };

  // ---------------- S2-S3: the naive box ----------------
  const naive = kit.box(scene, [100, 30, 140], 0xe0d4ba, [0, 0, -6]);
  const naiveWin = new THREE.Group(); scene.add(naiveWin);
  for (let y = 5; y < 28; y += 6) kit.box(naiveWin, [100.4, 2, 140.4], 0x8396a8, [0, y, -6]);

  // ---------------- S4-S8: pit, pumps, tank, firefighters ----------------
  const pit = new THREE.Group(); scene.add(pit);
  const soil = kit.mat(0x9b7a55, { unique: true }), soilD = kit.mat(0x7d6044, { unique: true });
  const PD = -PIT.y, pw = PIT.x1 - PIT.x0, pd = PIT.z1 - PIT.z0, pcx = (PIT.x0 + PIT.x1) / 2, pcz = (PIT.z0 + PIT.z1) / 2;
  kit.box(pit, [pw, 1, pd], 0, [pcx, PIT.y - 1, pcz], { material: soilD });
  kit.box(pit, [pw, PD, 2], 0, [pcx, PIT.y, PIT.z0 - 1], { material: soil }); kit.box(pit, [pw, PD, 2], 0, [pcx, PIT.y, PIT.z1 + 1], { material: soil });
  kit.box(pit, [2, PD, pd], 0, [PIT.x0 - 1, PIT.y, pcz], { material: soil }); kit.box(pit, [2, PD, pd], 0, [PIT.x1 + 1, PIT.y, pcz], { material: soil });
  // strata stripes on the pit walls
  const strata = [];
  for (let y = PIT.y + 2; y < 0; y += 3.5) { strata.push({ p: [pcx, y, PIT.z0 + 0.05], s: [pw, 0.6, 0.2] }, { p: [pcx, y, PIT.z1 - 0.05], s: [pw, 0.6, 0.2] }, { p: [PIT.x0 + 0.05, y, pcz], s: [0.2, 0.6, pd] }, { p: [PIT.x1 - 0.05, y, pcz], s: [0.2, 0.6, pd] }); }
  instBoxes(pit, kit.mat(0xb89268, { unique: true }), strata, false);
  // ladders
  const ladders = [];
  for (let i = 0; i < 8; i++) { const x = PIT.x0 + 10 + i * 14, z = i % 2 ? PIT.z0 + 0.8 : PIT.z1 - 0.8; ladders.push({ x, z });
    for (const d of [-0.5, 0.5]) kit.rod(pit, [x + d, PIT.y, z], [x + d, 1.5, z], 0.08, 0x6b4a2a);
    for (let y = PIT.y + 0.6; y < 1.2; y += 0.8) kit.rod(pit, [x - 0.5, y, z], [x + 0.5, y, z], 0.05, 0x6b4a2a); }
  const workers = [], rK = rng(12);
  for (let n = 0; n < 16; n++) { const L = ladders[(n % 4) * 2]; workers.push({ p: kit.person(pit, [0, 0, 0]), x0: PIT.x0 + 15 + rK() * 90, z0: PIT.z0 + 20 + rK() * 100, L, delay: (n >> 3) * 0.9 + rK() * 0.4 }); }
  // wheelbarrows/heaps on the pit floor
  for (let n = 0; n < 6; n++) { const h = new THREE.Mesh(new THREE.ConeGeometry(4 + n % 3, 3, 7), soil); h.position.set(PIT.x0 + 18 + n * 17, PIT.y + 1.5, -20 + (n % 2) * 40); h.castShadow = true; pit.add(h); }
  const waterMat = kit.mat(0x5e9fbf, { unique: true, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.88 });
  const pitWater = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), waterMat); pitWater.rotation.x = -Math.PI / 2; pitWater.position.set(pcx, PIT.y, pcz); pitWater.receiveShadow = true; pit.add(pitWater);
  const planks = [];
  for (let n = 0; n < 14; n++) planks.push({ m: kit.box(pit, [3, 0.3, 0.7], 0x9a7448, [0, 0, 0], { center: true }), x: PIT.x0 + 8 + (n * 37) % 104, z: PIT.z0 + 10 + (n * 53) % 130, ph: n });
  // steam pumps on the rim
  const pumps = [];
  const pumpSpots = [[-45, PIT.z1 + 7, 0], [-15, PIT.z1 + 7, 0], [15, PIT.z1 + 7, 0], [45, PIT.z1 + 7, 0], [PIT.x0 - 7, 30, Math.PI / 2], [PIT.x0 - 7, -30, Math.PI / 2], [PIT.x1 + 7, 30, -Math.PI / 2], [PIT.x1 + 7, -30, -Math.PI / 2]];
  const smokeMat = () => kit.mat(0xeeeeee, { unique: true, transparent: true, opacity: 0.8 });
  pumpSpots.forEach(([x, z, r], n) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; scene.add(g);
    kit.box(g, [6, 0.6, 4], 0x4a4f55, [0, 0, 0]);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4.6, 14), kit.mat(0x2f5a46)); boiler.rotation.z = Math.PI / 2; boiler.position.set(0, 2.1, 0); boiler.castShadow = true; g.add(boiler);
    kit.box(g, [4.8, 0.3, 3.0], 0xb8893a, [0, 1.1, 0], { metalness: 0.5 });
    kit.rod(g, [1.6, 2.5, 0], [1.6, 7, 0], 0.4, 0x2b2b2b);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.18, 6, 14), kit.mat(0x8a2b22)); wheel.position.set(-1.6, 2.6, 2.1); g.add(wheel);
    const spoke = kit.box(g, [2.3, 0.18, 0.18], 0x8a2b22, [-1.6, 2.6, 2.1], { center: true });
    const piston = kit.box(g, [1.6, 0.35, 0.35], 0xb0b6bb, [-0.2, 3.6, 0], { center: true, metalness: 0.6 });
    const pipe = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.35, 0x333333);
    const puffs = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), smokeMat()); m.castShadow = false; g.add(m); puffs.push(m); }
    pumps.push({ g, wheel, spoke, piston, pipe, puffs, x, z, n });
  });
  pumps.forEach(p => (p.g.visible = false));
  const lblPump = kit.label(scene, 'DAY AND NIGHT', [0, 20, PIT.z1 - 10], 5);
  // the concrete tank (cuve)
  const tank = new THREE.Group(); scene.add(tank);
  const conc = kit.mat(0xc9c5bc, { unique: true });
  const tw = TANK.x1 - TANK.x0, td = TANK.z1 - TANK.z0, tcx = (TANK.x0 + TANK.x1) / 2, tcz = (TANK.z0 + TANK.z1) / 2, TH = TANK.top - TANK.y;
  const tankWalls = [
    kit.box(tank, [tw + 4, TH, 2], 0, [tcx, TANK.y, TANK.z0 - 1], { material: conc }), kit.box(tank, [tw + 4, TH, 2], 0, [tcx, TANK.y, TANK.z1 + 1], { material: conc }),
    kit.box(tank, [2, TH, td], 0, [TANK.x0 - 1, TANK.y, tcz], { material: conc }), kit.box(tank, [2, TH, td], 0, [TANK.x1 + 1, TANK.y, tcz], { material: conc }),
  ];
  tankWalls.forEach(w => { w.userData.y0 = w.position.y; });
  // fill between tank and pit walls
  const fill = new THREE.Group(); scene.add(fill);
  const fillM = kit.mat(0x8f7150, { unique: true });
  for (const [x0, x1, z0, z1] of [[PIT.x0, PIT.x1, PIT.z0, TANK.z0 - 2], [PIT.x0, PIT.x1, TANK.z1 + 2, PIT.z1], [PIT.x0, TANK.x0 - 2, TANK.z0 - 2, TANK.z1 + 2], [TANK.x1 + 2, PIT.x1, TANK.z0 - 2, TANK.z1 + 2]])
    kit.box(fill, [x1 - x0, PD - 1, z1 - z0], 0, [(x0 + x1) / 2, PIT.y, (z0 + z1) / 2], { material: fillM });
  const tankWater = new THREE.Mesh(new THREE.PlaneGeometry(tw, td), kit.mat(0x3f7f9c, { unique: true, roughness: 0.6, metalness: 0.05 })); tankWater.rotation.x = -Math.PI / 2; tankWater.position.set(tcx, TANK.water, tcz); tankWater.receiveShadow = true; tank.add(tankWater);
  // arrows: groundwater pushing in (blue), tank water pushing back (white)
  const arrows = [];
  const arrowGeo = new THREE.ConeGeometry(1.4, 3.6, 8);
  const inM = kit.mat(0x2f7fd8, { unique: true, emissive: 0x1050a0, emissiveIntensity: 0.6 }), outM = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const x = TANK.x0 + 8 + i * 16;
    for (const [mm, dz, k] of [[inM, s * 9, -1], [outM, -s * 6, 1]]) {
      const a = new THREE.Mesh(arrowGeo, mm); const z = (s > 0 ? TANK.z1 : TANK.z0) + dz; a.position.set(x, 1.5, z); a.rotation.x = (k * s > 0 ? 1 : -1) * Math.PI / 2; scene.add(a); arrows.push({ a, z, s, k });
    }
  }
  const lblPush = kit.label(scene, 'PUSHES BACK', [0, 9, -6], 4.4);
  // ceiling + pillars + lamps + firefighters
  const cist = new THREE.Group(); scene.add(cist);
  kit.box(cist, [tw + 4, 1.2, td + 4], 0, [tcx, TANK.top - 0.2, tcz], { material: kit.mat(0xa9a59c, { unique: true }) }).castShadow = true;
  const pillars = [];
  for (let i = 1; i < 5; i++) for (let j = 1; j < 5; j++) pillars.push({ p: [TANK.x0 + i * tw / 5, (TANK.y + TANK.top) / 2, TANK.z0 + j * td / 5], s: [2.2, TH, 2.2] });
  instBoxes(cist, kit.mat(0xb7b1a4, { unique: true }), pillars);
  const arches = [];
  for (let i = 1; i < 5; i++) arches.push({ p: [TANK.x0 + i * tw / 5, TANK.top - 1.6, tcz], s: [1.6, 1.6, td] });
  for (let j = 1; j < 5; j++) arches.push({ p: [tcx, TANK.top - 1.6, TANK.z0 + j * td / 5], s: [tw, 1.6, 1.6] });
  instBoxes(cist, kit.mat(0x9d978b, { unique: true }), arches, false);
  const lamps = [];
  for (let i = 0; i < 6; i++) { const x = TANK.x0 + 12 + i * 11, z = tcz + (i % 2 ? 12 : -12); kit.rod(cist, [x, TANK.top - 0.6, z], [x, TANK.top - 3, z], 0.05, 0x222222); lamps.push(kit.box(cist, [0.9, 0.9, 0.9], 0xfff2c0, [x, TANK.top - 3.6, z], { emissive: 0xffc04a, emissiveIntensity: 1.5, unique: true })); }
  const tankLight = new THREE.PointLight(0xffc87a, 0, 90, 1.2); tankLight.position.set(TANK.x0 + 24, TANK.top - 2.5, TANK.z1 - 12); scene.add(tankLight);
  const swimmers = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); cist.add(g);
    const b = kit.person(g, [0, 0, 0], 1); b.rotation.x = -Math.PI / 2 + 0.2; b.position.y = -0.2;
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xd8322a, { emissive: 0x5a0000, emissiveIntensity: 0.4 })); helm.position.set(0, 0.05, -1.55); g.add(helm);
    const lampH = kit.box(g, [0.18, 0.18, 0.18], 0xfffbe0, [0, 0.25, -1.75], { emissive: 0xffffff, emissiveIntensity: 2, center: true });
    const arms = [-1, 1].map(s => { const a = kit.box(g, [0.15, 0.15, 1.2], 0x161616, [s * 0.35, 0, -1.2], { center: true }); return a; });
    swimmers.push({ g, arms, x0: TANK.x0 + 10 + (n * 17) % 60, z0: TANK.z1 - 9 - (n * 5) % 26, v: (n % 2 ? 1 : -1) * (1.4 + (n % 3) * 0.3), ph: n });
  }
  const lblFire = kit.label(scene, 'FIRE RESERVE', [TANK.x0 + 28, TANK.water + 4.0, TANK.z1 - 22], 1.6);

  // ---------------- the opera house ----------------
  const G = buildGarnier(scene, kit);
  const opera = G.group;
  const apo = apollo(opera, kit, G.mats.gold); apo.group.position.set(...APOLLO);
  const apoBase = apo.group.scale.clone();
  // crowd on the place + emperor
  const placeCrowd = [], rP = rng(31);
  for (let n = 0; n < 44; n++) { const a = rP() * Math.PI * 2, r = 10 + rP() * 16; placeCrowd.push({ p: kit.person(scene, [0, 0, 0]), x0: Math.sin(a) * r, z0: 96 + Math.cos(a) * r * 0.6, ph: rP() * 6 }); }
  const emperor = kit.person(scene, [0, 0, 0], 1.05);
  const empHat = kit.box(emperor, [0.5, 0.35, 0.5], 0xe0b23c, [0, 1.72, 0], { metalness: 0.5 });
  const sash = kit.box(emperor, [0.5, 0.12, 0.62], 0xc0302a, [0, 1.0, 0]); sash.rotation.z = 0.6;
  const bubNot = kit.bubble(scene, 'Not again…', [0, 0, 0], 2.4);
  const lblRamp = kit.label(scene, 'DOUBLE RAMP', [G.PX - 20, 22, 0], 4.2);
  const leaves = [];
  for (let n = 0; n < 26; n++) leaves.push({ m: kit.box(scene, [0.5, 0.06, 0.35], [0xd9822b, 0xc2582a, 0xe2b23a][n % 3], [0, 0, 0], { center: true }), ph: n * 0.71, s: n % 2 ? 1 : -1, off: (n * 0.37) % 1 });
  const lblNever = kit.label(scene, 'NEVER USED', [G.PX - 6, 15.5, 0], 3.0);

  // ---------------- S13-S15: the grand staircase set ----------------
  const hall = new THREE.Group(); hall.position.set(HALL.x, 0, HALL.z); scene.add(hall);
  const HM = { marble: kit.mat(0xf4efe4, { unique: true, roughness: 0.4 }), red: kit.mat(0xb0473f, { unique: true, roughness: 0.35 }), green: kit.mat(0x4f8a72, { unique: true, roughness: 0.35 }), wall: kit.mat(0xe8d6b0, { unique: true }), gold: G.mats.gold, dark: kit.mat(0x5b3b2e, { unique: true }) };
  const HH = 30;
  const tiles = [], tiles2 = [];
  for (let i = -15; i < 15; i++) for (let j = -15; j < 15; j++) ((i + j) % 2 ? tiles : tiles2).push({ p: [i * 2 + 1, 0.1, j * 2 + 1], s: [2, 0.2, 2] });
  instBoxes(hall, HM.marble, tiles, false); instBoxes(hall, kit.mat(0xc9b9a0, { unique: true }), tiles2, false);
  kit.box(hall, [62, HH, 1], 0, [0, 0, -30.5], { material: HM.wall }); kit.box(hall, [1, HH, 62], 0, [-30.5, 0, 0], { material: HM.wall }); kit.box(hall, [1, HH, 62], 0, [30.5, 0, 0], { material: HM.wall });
  const ceil = kit.box(hall, [62, 1, 62], 0, [0, HH, 0], { material: kit.mat(0xf0d9a6, { unique: true }) }); ceil.castShadow = false;
  const hallL = { arch: [], col: [], bal: [], post: [], rail: [], lamp: [], cap: [] };
  for (const y0 of [0, 10, 20]) {
    for (let k = -2; k <= 2; k++) {
      const u = k * 11;
      hallL.arch.push({ p: [u, y0 + 4.4, -29.9], s: [5.5, 7, 0.4] }, { p: [-29.9, y0 + 4.4, u], s: [0.4, 7, 5.5] }, { p: [29.9, y0 + 4.4, u], s: [0.4, 7, 5.5] });
      hallL.col.push({ p: [u + 5.5, y0 + 4.5, -28.8], s: [1.1, 9, 1.1] }, { p: [-28.8, y0 + 4.5, u + 5.5], s: [1.1, 9, 1.1] }, { p: [28.8, y0 + 4.5, u + 5.5], s: [1.1, 9, 1.1] });
    }
  }
  for (const y of [10, 20]) {
    hallL.bal.push({ p: [0, y - 0.4, -26.5], s: [60, 0.8, 7] }, { p: [-26.5, y - 0.4, 0], s: [7, 0.8, 60] }, { p: [26.5, y - 0.4, 0], s: [7, 0.8, 60] });
    hallL.rail.push({ p: [0, y + 1.1, -23], s: [46, 0.35, 0.5] }, { p: [-23, y + 1.1, 4], s: [0.5, 0.35, 54] }, { p: [23, y + 1.1, 4], s: [0.5, 0.35, 54] });
    for (let k = -22; k <= 22; k += 1.4) hallL.post.push({ p: [k, y + 0.5, -23], s: [0.3, 1.1, 0.3] });
    for (let k = -22; k <= 30; k += 1.4) hallL.post.push({ p: [-23, y + 0.5, k], s: [0.3, 1.1, 0.3] }, { p: [23, y + 0.5, k], s: [0.3, 1.1, 0.3] });
    for (const [x, z] of [[-23, -23], [23, -23], [-23, 8], [23, 8], [-23, 28], [23, 28]]) { hallL.cap.push({ p: [x, y + 1.6, z], s: [0.4, 2.2, 0.4] }); hallL.lamp.push({ p: [x, y + 3, z], s: [0.9, 0.9, 0.9] }); }
  }
  instBoxes(hall, kit.mat(0x2a2f36, { unique: true }), hallL.arch, false);
  instBoxes(hall, HM.green, hallL.col, true, new THREE.CylinderGeometry(0.5, 0.5, 1, 10));
  instBoxes(hall, HM.marble, hallL.bal);
  instBoxes(hall, HM.red, hallL.rail);
  instBoxes(hall, HM.marble, hallL.post, false);
  instBoxes(hall, HM.gold, hallL.cap, false);
  instBoxes(hall, kit.mat(0xfff3c8, { unique: true, emissive: 0xffc860, emissiveIntensity: 1.2 }), hallL.lamp, false, new THREE.SphereGeometry(0.6, 10, 8));
  // staircase: main flight (z 22 -> 4, y 0 -> 10), landing, two side flights (x ±9 -> ±23, y 10 -> 20)
  const steps = [];
  const NS = 16;
  for (let k = 0; k < NS; k++) { const y = (k + 1) * 10 / NS; const m = kit.box(hall, [14, y, 1.15], 0, [0, 0, 22 - k * 1.15 - 0.55], { material: HM.marble }); steps.push({ m, ord: k }); }
  const landing = kit.box(hall, [22, 10, 12], 0, [0, 0, -2], { material: HM.marble }); steps.push({ m: landing, ord: NS });
  for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const y = 10 + (k + 1) * 10 / 12; const m = kit.box(hall, [1.15, y, 6], 0, [s * (11.6 + k * 1.15), 0, -3], { material: HM.marble }); steps.push({ m, ord: NS + 1 + k }); }
  const stairRails = [];
  for (const s of [-1, 1]) {
    stairRails.push(kit.rod(hall, [s * 7.2, 1.6, 22], [s * 7.2, 11.6, 4], 0.32, 0, { material: HM.red }));
    stairRails.push(kit.rod(hall, [s * 11, 11.6, 0.2], [s * 25, 21.6, 0.2], 0.32, 0, { material: HM.red }));
    for (let k = 0; k <= 14; k++) { const z = 22 - k * 18 / 14, y = k * 10 / 14; stairRails.push(kit.box(hall, [0.32, 1.4, 0.32], 0, [s * 7.2, y + 0.3, z], { material: HM.marble })); }
    const torch = kit.box(hall, [0.6, 3.6, 0.6], 0, [s * 7.2, 1, 22.4], { material: HM.gold }); stairRails.push(torch);
    const tl = kit.box(hall, [1.2, 1.2, 1.2], 0xfff3c8, [s * 7.2, 4.8, 22.4], { emissive: 0xffc860, emissiveIntensity: 1.2 }); stairRails.push(tl);
  }
  steps.forEach(s => (s.m.userData.base = s.m.scale.clone()));
  const lbl30 = kit.label(scene, '30 m', [HALL.x - 19, 15, HALL.z + 14], 3.6);
  const dim = kit.rod(scene, [HALL.x - 26, 0.2, HALL.z + 14], [HALL.x - 26, HH, HALL.z + 14], 0.18, 0, { material: kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 }) });
  const dimTicks = [0.2, HH].map(y => kit.box(scene, [3, 0.25, 0.25], 0xff6b3d, [HALL.x - 26, y, HALL.z + 14], { center: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 }));
  const guests = [], rG = rng(44);
  const gcols = [0x161616, 0x8a1f3a, 0x1f3a6a, 0x161616, 0x5a2a6a];
  for (let n = 0; n < 34; n++) {
    const lvl = n % 3, side = [-1, 0, 1][n % 3];
    const p = kit.person(hall, [0, 0, 0], 1.05);
    p.children[0].material = kit.mat(gcols[n % gcols.length]);
    if (n % 4 === 0) { const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 10), kit.mat(0xe86a5c)); hat.position.y = 1.72; p.add(hat); }
    guests.push({ p, lvl, side, u0: rG() * 44 - 22, v: (rG() > 0.5 ? 1 : -1) * (0.6 + rG() * 0.6), ph: rG() * 6 });
  }
  const bubLook = kit.bubble(scene, 'Look at me!', [HALL.x - 14, 23.6, HALL.z - 25], 5);
  const bubHat = kit.bubble(scene, 'Nice hat!', [HALL.x + 8, 13.6, HALL.z - 25], 5);
  const usher = kit.person(hall, [0, 10, 3], 1.25); usher.children[0].material = kit.mat(0x101010);
  const bow = kit.box(usher, [0.45, 0.16, 0.1], 0xffffff, [0, 1.22, 0.25]);
  const bubDress = kit.bubble(scene, 'Dress code!', [HALL.x + 1.6, 13.6, HALL.z + 3], 2.2);
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;

  // ---------------- S16-S17: storm, lightning, crown ----------------
  const clouds = [];
  for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0x6d7480, { unique: true, transparent: true, opacity: 0.9 })); m.castShadow = false; m.scale.set(16 + (n % 3) * 5, 6, 12); scene.add(m); clouds.push({ m, x: -70 + n * 15, z: -30 + (n % 3) * 14, y: 86 + (n % 2) * 6 }); }
  const boltMat = new THREE.MeshBasicMaterial({ color: 0xfffbd0 });
  const bolt = new THREE.Group(); scene.add(bolt);
  { const rB = rng(5); let p = V3(-14, 112, -6); const end = V3(APOLLO[0], APOLLO[1] + 10.9, APOLLO[2]);
    for (let k = 1; k <= 7; k++) { const q = k === 7 ? end : p.clone().lerp(end, 1 / (8 - k)).add(V3((rB() - 0.5) * 8, 0, (rB() - 0.5) * 4)); kit.rod(bolt, p.toArray(), q.toArray(), 0.35, 0, { material: boltMat }); p = q; } }
  const spark = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, depthWrite: false })); spark.position.set(APOLLO[0], APOLLO[1] + 10.9, APOLLO[2]); scene.add(spark);
  const lblRod = kit.label(scene, 'LIGHTNING ROD', [APOLLO[0], APOLLO[1] + 20, APOLLO[2] + 2], 3.4);
  const lblDies = kit.label(scene, 'EMPEROR DIES 1873', [-6, 63, 34], 2.2);
  const lblOpens = kit.label(scene, 'OPENS 1875', [-6, 57, 34], 2.2);
  const crownHome = G.crown.position.clone();
  const strike = at(/^lightning/i, T0(16)) ?? T0(16) + 4.5;

  // ---------------- titles ----------------
  const title = kit.label(scene, 'PALAIS GARNIER', [0, 92, 30], 11);
  const sub = kit.label(scene, 'Paris · 1875', [0, 80, 30], 5.5);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const empPath = rampPath(G.PX), empLen = pathLen(empPath);
  const hookEnd = T0(1);
  on(t => {
    // sun follows the action
    const loc = t < T0(1) ? [OLD.x, OLD.streetZ] : t < T0(2) ? [STUDIO.x, STUDIO.z] : (t >= T0(13) && t < T0(16)) ? [HALL.x, HALL.z] : [0, 0];
    focusSun(loc[0], loc[1]);
    const gk = prog(t, T0(19) - 0.3, 1.6); setGolden(gk);
    const inTank = t >= T0(8) && t < T0(9);
    hemi.intensity = inTank ? 0.9 : 1.5 - 0.5 * gk; sun.intensity = inTank ? 0.5 : 2.6;
    tankLight.intensity = inTank ? 6 : 0;

    // S0 hook: emperor's carriage + bombs + scattering crowd
    const hook = t < hookEnd;
    old.visible = hook || t < T0(2);
    const ex = empX(t);
    if (hook) { emp.visible = true; emp.position.set(ex, 0, OLD.streetZ - 4); emp.rotation.y = 0; emp.userData.gallop(t, 1); empRider.visible = false; }
    bombs.forEach((b, k) => {
      const u = t - b.tb; b.g.visible = hook && u >= 0;
      if (!b.g.visible) return;
      const fk = clamp(u / 0.35); b.flash.scale.setScalar(0.5 + 4.5 * ease.out(fk)); b.fm.opacity = 1 - clamp((u - 0.15) / 0.5); b.flash.visible = b.fm.opacity > 0.01;
      b.core.scale.setScalar(1 + 3 * fk); b.core.material.opacity = 1 - clamp(u / 0.3); b.core.visible = u < 0.3;
      b.puffs.forEach((p, i) => { const s = 1 + 2.6 * ease.out(clamp(u / 1.6)); p.m.position.set(Math.cos(p.a) * p.r * s * 0.5, 0.8 + p.up * ease.out(clamp(u / 2.5)) * 1.8, Math.sin(p.a) * p.r * s * 0.35); p.m.scale.setScalar(s * (0.7 + (i % 3) * 0.25)); p.m.material.opacity = 0.85 * (1 - clamp((u - 1.2) / 2)); p.m.rotation.set(u + i, u * 0.7, 0); });
      b.debris.forEach(d => { const tt = Math.min(u, 1.4); d.m.position.set(d.vx * tt, Math.max(0, d.vy * tt - 9.8 * tt * tt), d.vz * tt); d.m.rotation.set(u * 6, u * 4, 0); });
    });
    hookCrowd.forEach((c, n) => {
      let x = c.x, z = c.z;
      for (const b of bombs) { const u = t - b.tb; if (u > 0) { const dx = c.x - b.x, dz = c.z - b.z, d = Math.hypot(dx, dz) + 0.1; if (d < 40) { const k = ease.out(clamp(u / 1.5)) * (40 - d) * 0.35; x += dx / d * k; z += dz / d * k * 0.4; } } }
      c.p.position.set(x, Math.abs(Math.sin(t * 10 + c.ph)) * (t > 0.7 ? 0.25 : 0.06), z); c.p.visible = hook;
    });

    // S1 competition models
    studio.visible = t >= T0(1) - 0.05 && t < T0(2);
    lbl35.visible = lbl171.visible = false;
    if (studio.visible) {
      setModels(t);
      const wk = prog(t, (at(/^35/) ?? T0(1) + 0.3) - 0.1, 1.2, ease.out);
      winner.position.y = 0.2 + 5 * wk; winner.rotation.y = t * 0.8; glow.visible = wk > 0.05; glow.material.opacity = 0.25 * wk;
      vis(lbl35, t, (at(/^35/) ?? T0(1) + 0.3), T0(2)); if (lbl35.visible) pop(lbl35, t, at(/^35/) ?? T0(1) + 0.3);
      vis(lbl171, t, (at(/^170/) ?? T0(1) + 3) - 0.1, T0(2)); if (lbl171.visible) pop(lbl171, t, (at(/^170/) ?? T0(1) + 3) - 0.1);
    }

    // S2-S3 naive box (rises, then wobbles and sinks)
    const nOn = t >= T0(2) && t < T0(4);
    naive.visible = naiveWin.visible = nOn;
    if (nOn) {
      const r = prog(t, T0(2) + 1.0, 1.4, ease.back);
      const sink = prog(t, T0(3) + 0.1, 1.2, ease.in) * 6;
      const wob = t > T0(3) ? Math.sin((t - T0(3)) * 18) * 0.012 * (1 - prog(t, T0(3) + 0.6, 0.6)) : 0;
      naive.scale.y = Math.max(0.001, r); naive.position.y = (30 * r) / 2 - sink; naive.rotation.z = wob;
      naiveWin.scale.y = Math.max(0.001, r); naiveWin.position.y = -sink; naiveWin.rotation.z = wob;
    }
    // pit: open from S4 to the end of S8
    const pitOn = t >= T0(4) && t < T0(9);
    pit.visible = pitOn; lid.visible = !pitOn;
    // water level
    let wl = PIT.y + 0.1;
    if (t >= T0(4)) wl = lerp(PIT.y + 0.1, -6, prog(t, T0(4) + 0.6, D(4), ease.out));
    if (t >= T0(5)) { const down = prog(t, T0(5) + 0.4, 1.4, ease.inOut), back = prog(t, T0(5) + 2.0, 1.6, ease.out); wl = -6 - 6 * down + 5 * back; }
    if (t >= T0(6)) wl = -7 + Math.sin(t * 3) * 0.15;
    pitWater.position.y = wl; pitWater.visible = pitOn && t < T0(7) + 2.8;
    planks.forEach(p => { p.m.visible = pitWater.visible; p.m.position.set(p.x + Math.sin(t * 0.7 + p.ph) * 3, wl + 0.12, p.z + Math.cos(t * 0.5 + p.ph) * 2); p.m.rotation.set(Math.sin(t * 2 + p.ph) * 0.1, t * 0.3 + p.ph, 0); });
    workers.forEach((w, n) => {
      const u = t - T0(4) - w.delay;
      w.p.visible = t >= T0(4) - 0.01 && t < T0(6);
      if (!w.p.visible) return;
      const run = clamp(u / 1.3), climb = clamp((u - 1.3) / 2.0);
      const x = lerp(w.x0, w.L.x + (n % 2 ? 0.9 : -0.9), ease.inOut(run)), z = lerp(w.z0, w.L.z + (w.L.z > 0 ? -0.6 : 0.6), ease.inOut(run));
      const y = climb > 0 ? lerp(PIT.y, 0.2, climb) : PIT.y + Math.abs(Math.sin(t * 10 + n)) * 0.3;
      const off = climb >= 1 ? (w.L.z > 0 ? 3 : -3) : 0;
      w.p.position.set(x, y, z + off);
    });
    // pumps (S5-S6)
    const pumpOn = t >= T0(5) && t < T0(7) + 2.8;
    pumps.forEach(p => {
      p.g.visible = pumpOn; p.pipe.visible = pumpOn;
      if (!pumpOn) return;
      p.wheel.rotation.z = t * 6; p.spoke.rotation.z = t * 6; p.piston.position.x = -0.2 + Math.sin(t * 6) * 0.5;
      const a = new THREE.Vector3(p.x, 1.5, p.z), inside = V3(clamp(p.x, PIT.x0 + 3, PIT.x1 - 3), wl, clamp(p.z, PIT.z0 + 3, PIT.z1 - 3));
      p.pipe.position.copy(a); const dv = inside.clone().sub(a); p.pipe.scale.y = dv.length(); p.pipe.quaternion.setFromUnitVectors(V3(0, 1, 0), dv.normalize());
      p.puffs.forEach((m, i) => { const ph = ((t * 0.9 + i / 4 + p.n * 0.13) % 1); m.position.set(1.6 + ph * 2, 7.5 + ph * 9, 0); m.scale.setScalar(0.8 + ph * 2.6); m.material.opacity = 0.8 * (1 - ph); });
    });
    vis(lblPump, t, T0(5) + 0.4, T0(6)); if (lblPump.visible) pop(lblPump, t, T0(5) + 0.4);
    // tank (S7) + fill + arrows
    const tankOn = t >= T0(7) && t < T0(9);
    tank.visible = tankOn;
    const rise = prog(t, T0(7) + 0.3, 1.6, ease.out);
    tankWalls.forEach(w => { w.scale.y = Math.max(0.01, rise); w.position.y = TANK.y + TH * rise / 2; });
    tankWater.visible = tankOn && t > T0(7) + 2.6;
    const fk = prog(t, T0(7) + 1.8, 1.2, ease.out);
    fill.visible = tankOn && fk > 0.001 && t < T0(8); fill.scale.y = Math.max(0.01, fk); fill.position.y = PIT.y * (1 - fk) - PIT.y * 0;
    const arrOn = t >= T0(7) + 2.4 && t < T0(8);
    arrows.forEach(a => { a.a.visible = arrOn; if (arrOn) { const pulse = Math.sin((t - T0(7)) * 6) * 1.2; a.a.position.z = a.z + a.s * (a.k > 0 ? -1 : 1) * 0 + (a.k > 0 ? a.s * pulse : -a.s * pulse); kit.popScale(a.a, prog(t, T0(7) + 2.4, 0.4, ease.back)); } });
    vis(lblPush, t, T0(7) + 2.6, T0(8)); if (lblPush.visible) pop(lblPush, t, T0(7) + 2.6);
    // cistern interior (S8)
    cist.visible = inTank;
    swimmers.forEach((s, n) => { const x = wrap(s.x0 + s.v * (t - T0(8)) * 1.0 - TANK.x0, 2, tw - 2) + TANK.x0; s.g.position.set(x, TANK.water + 0.15 + Math.sin(t * 4 + s.ph) * 0.08, s.z0); s.g.rotation.y = s.v > 0 ? -Math.PI / 2 : Math.PI / 2; s.arms.forEach((a, i) => (a.rotation.x = Math.sin(t * 6 + s.ph + i * Math.PI) * 0.9)); });
    lamps.forEach((l, i) => (l.material.emissiveIntensity = 1.2 + 0.4 * Math.sin(t * 9 + i * 2)));
    vis(lblFire, t, T0(8) + 0.5, T0(9)); if (lblFire.visible) pop(lblFire, t, T0(8) + 0.5);

    // opera visible once built
    opera.visible = t >= T0(9) - 0.01;
    G.pav.emp.visible = G.ramp.visible = t >= T0(11);
    if (t >= T0(11)) { const pk = prog(t, T0(11) + 0.2, 0.9, ease.back); G.pav.emp.scale.set(1, Math.max(0.01, pk), 1); const rk = prog(t, T0(11) + 0.7, 1.0, ease.out); G.ramp.scale.set(Math.max(0.01, rk), 1, 1); G.ramp.position.x = G.PX * (1 - rk) + 0; }

    // S9 emperor arrives at the front, crowd closes in
    const frontOn = t >= T0(9) && t < T0(11);
    placeCrowd.forEach((c, n) => { c.p.visible = frontOn; if (!frontOn) return; const k = ease.inOut(clamp((t - T0(9) - 0.8) / 2.4)) * 0.55; c.p.position.set(lerp(c.x0, 4, k), Math.abs(Math.sin(t * 7 + c.ph)) * 0.1, lerp(c.z0, 92, k)); });
    emperor.visible = t >= T0(9) + 1.6 && t < T0(10) + 0.4;
    if (frontOn) {
      const ak = prog(t, T0(9), 1.8, ease.out);
      emp.visible = true; emp.rotation.y = Math.PI / 2; emp.position.set(-6, 0, lerp(150, 98, ak)); emp.userData.gallop(t, 1 - ak);
      emperor.position.set(-3.6, 0, lerp(97.5, 95.5, prog(t, T0(9) + 1.6, 0.6)));
    }
    vis(bubNot, t, T0(9) + 2.0, T0(10)); bubNot.position.set(-3.2, 2.4, 95.5); if (bubNot.visible) pop(bubNot, t, T0(9) + 2.0);
    // S11 carriage up the ramp
    if (t >= T0(11) && t < T0(12)) {
      const d = empLen * prog(t, T0(11) + 0.9, D(11) - 0.5, ease.inOut);
      const { p, dir } = alongPath(empPath, d);
      emp.visible = d < empLen - 6; emp.position.copy(p); emp.rotation.y = Math.atan2(-dir.z, dir.x); emp.rotation.z = Math.asin(clamp(dir.y)) * 0.9; emp.userData.gallop(t, 1);
    }
    if (t >= T0(12) || (t >= T0(10) && t < T0(11)) || (t >= hookEnd && t < T0(9))) emp.visible = false;
    vis(lblRamp, t, T0(11) + 1.0, T0(12)); if (lblRamp.visible) pop(lblRamp, t, T0(11) + 1.0);

    // S13-S15 staircase hall
    const hallOn = t >= T0(13) && t < T0(16);
    hall.visible = hallOn;
    const sk = t < T0(14) ? 0 : (t - T0(14) - 0.4) / 2.6;
    steps.forEach(s => { const k = clamp((sk * (NS + 13) - s.ord) / 1.5); const kk = t >= T0(15) ? 1 : ease.back(k); s.m.visible = hallOn && kk > 0.01; s.m.scale.set(s.m.userData.base.x, Math.max(0.01, kk) * s.m.userData.base.y, s.m.userData.base.z); s.m.position.y = s.m.userData.base.y * 0 + (s.m.geometry.parameters.height * Math.max(0.01, kk)) / 2; });
    stairRails.forEach(r => (r.visible = hallOn && (t >= T0(14) + 2.6)));
    guests.forEach((g, n) => {
      const y = g.lvl === 0 ? 0.2 : g.lvl * 10;
      const u = wrap(g.u0 + g.v * t, -22, 22);
      if (g.side === 0) g.p.position.set(u, y, -26); else g.p.position.set(g.side * 26, y, u);
      if (g.lvl === 0) g.p.position.set(g.side ? g.side * 16 : u, 0.2, g.side ? u : 26);
      g.p.position.y += Math.abs(Math.sin(t * 6 + g.ph)) * 0.08; g.p.rotation.y = Math.sin(t * 2 + g.ph) * 0.6;
    });
    vis(bubLook, t, T0(13) + 0.7, T0(14)); if (bubLook.visible) pop(bubLook, t, T0(13) + 0.7);
    vis(bubHat, t, T0(13) + 1.8, T0(14)); if (bubHat.visible) pop(bubHat, t, T0(13) + 1.8);
    vis(lbl30, t, (at(/^30/, T0(14)) ?? T0(14) + 2) - 0.1, T0(15)); if (lbl30.visible) pop(lbl30, t, (at(/^30/, T0(14)) ?? T0(14) + 2) - 0.1);
    const dk = prog(t, T0(14) + 0.3, 1.8, ease.out);
    dim.visible = t >= T0(14) && t < T0(15); kit.growRod(dim, dim.visible ? dk : 0); dimTicks.forEach((m, i) => (m.visible = dim.visible && (i === 0 || dk > 0.98)));
    usher.visible = t >= T0(15) && t < T0(16);
    vis(bubDress, t, T0(15) + 2.0, T0(16)); if (bubDress.visible) pop(bubDress, t, T0(15) + 2.0);

    // Gus: the staircase gag (S15) and the last shot (S20)
    gus.visible = false;
    if (t >= T0(15) && t < T0(16)) {
      gus.visible = true; gus.rotation.y = Math.PI / 2;  // faces -z (up the stairs)
      const hop = Math.min(9, (t - T0(15) - 0.2) * 3.4), k = Math.max(0, Math.floor(hop)), f = Math.max(0, hop - k);
      const fly = prog(t, T0(15) + 3.0, 1.2, ease.in);
      const z0 = 22 - (k + 0.5) * 1.15 - (f * 1.15), y0 = (k + 1) * 10 / NS + Math.sin(f * Math.PI) * 0.7 + (f * 10 / NS);
      gus.position.set(HALL.x + 1.5 + fly * 14, HALL.z * 0 + y0 + fly * 16, HALL.z + z0 + fly * 6);
      if (t > T0(15) + 2.0 && fly === 0) gus.rotation.y = Math.PI / 2 + Math.sin(t * 12) * 0.25;
      if (fly > 0) gus.rotation.y = 0.3;
      gus.userData.flap(t, fly > 0 || f > 0.1);
    }
    if (t >= T0(20) - 0.2) {
      gus.visible = true; const k = prog(t, T0(20) - 0.2, 1.4, ease.out);
      const top = V3(APOLLO[0], APOLLO[1] + 10.9 + 0.1, APOLLO[2]);
      gus.position.set(top.x + lerp(-20, 0, k), top.y + lerp(14, 0, k), top.z + lerp(18, 0, k)); gus.rotation.y = -0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    bubNext.position.set(APOLLO[0] + 0.6, APOLLO[1] + 14.6, APOLLO[2]); vis(bubNext, t, T0(20) + 1.0, 1e9); if (bubNext.visible) pop(bubNext, t, T0(20) + 1.0);

    // S16 Apollo rises, storm, lightning
    const ak = t < T0(16) ? 0 : prog(t, T0(16) + 0.5, 0.8, ease.back);
    apo.group.visible = t >= T0(16) + 0.5; apo.group.scale.copy(apoBase).multiplyScalar(Math.max(0.01, ak));
    const stormK = t >= T0(16) && t < T0(17) ? prog(t, T0(16) + 1.0, 1.5) * (1 - prog(t, strike + 0.8, 0.6)) : 0;
    clouds.forEach((c, i) => { c.m.visible = stormK > 0.01; c.m.position.set(c.x + Math.sin(t * 0.5 + i) * 4 + (t - T0(16)) * 2, c.y + (1 - stormK) * 30, c.z); c.m.material.opacity = 0.9 * stormK; });
    const bu = t - strike;
    bolt.visible = (bu >= 0 && bu < 0.12) || (bu >= 0.22 && bu < 0.34) || (bu >= 0.45 && bu < 0.6);
    spark.visible = bu >= 0 && bu < 1.0 && t < T0(17); if (spark.visible) { spark.scale.setScalar(1 + 2.6 * ease.out(clamp(bu / 0.4))); spark.material.opacity = 1 - clamp(bu / 1.0); }
    G.mats.gold.emissiveIntensity = 0.5 + (bu >= 0 && bu < 1.2 && t < T0(17) ? 2.5 * (1 - bu / 1.2) : 0);
    vis(lblRod, t, strike, T0(17)); if (lblRod.visible) pop(lblRod, t, strike);

    // S17 the crown topples off the dome
    const ck = prog(t, T0(17) + 0.4, 2.6, ease.in);
    if (t >= T0(17) && t < T0(19)) {
      const th = ck * Math.PI / 2;     // slide down the dome meridian towards +z
      const r = 25.2, cy = 36, cz = 18;
      const onDome = V3(0, cy + r * 0.42 * Math.cos(th) + 3.4 * (1 - ck), cz + r * Math.sin(th));
      const fall = clamp((t - (T0(17) + 3.0)) / 1.2);
      G.crown.position.set(onDome.x, onDome.y - fall * fall * 5.0, onDome.z + fall * 8);
      G.crown.rotation.set(ck * 2.2 + fall * 3, 0, Math.sin(ck * 9) * 0.3);
    } else { G.crown.position.copy(crownHome); G.crown.rotation.set(0, 0, 0); }
    G.crown.visible = t < T0(17) + 4.4 || t >= T0(19);
    vis(lblDies, t, (at(/^dies/i, T0(17)) ?? T0(17) + 2.2), T0(18)); if (lblDies.visible) pop(lblDies, t, at(/^dies/i, T0(17)) ?? T0(17) + 2.2);
    vis(lblOpens, t, (at(/^opening/i, T0(17)) ?? T0(17) + 3.6) - 0.1, T0(18)); if (lblOpens.visible) pop(lblOpens, t, (at(/^opening/i, T0(17)) ?? T0(17) + 3.6) - 0.1);

    // S18 empty ramp, leaves blowing
    const rOn = t >= T0(18) && t < T0(19);
    leaves.forEach((l, i) => { l.m.visible = rOn; if (!rOn) return; const u = (t * 0.35 + l.off) % 1; const x = G.PX - 44 + u * 44; l.m.position.set(x + Math.sin(t * 3 + l.ph) * 0.8, 7 * clamp((x - (G.PX - 42)) / 38) + 0.6 + Math.abs(Math.sin(t * 5 + l.ph)) * 1.0, l.s * 12 + Math.sin(t * 2 + l.ph) * 2.4); l.m.rotation.set(t * 4 + l.ph, t * 3, t * 2); });
    vis(lblNever, t, T0(18) + 1.0, T0(19)); if (lblNever.visible) pop(lblNever, t, T0(18) + 1.0);

    // titles
    vis(title, t, T0(19) + 0.6, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const SZ = OLD.streetZ;
  // S0: low tracking shot beside the galloping carriage, crowd and blasts close
  dir.follow(0, (t, u) => { const x = empX(t); return { pos: [x - 10 + 5 * u, 3.4 + 1.2 * u, SZ + 9 - 1.5 * u], look: [x + 5, 2.2, SZ - 7] }; });
  // S1: skim over the competition models to the gold winner
  const wx = STUDIO.x + models[WIN].x, wz = STUDIO.z + models[WIN].z;
  dir.add({ t0: T0(1), from: { pos: [wx - 46, 5, wz + 34], look: [wx - 10, 1, wz + 6] }, to: { pos: [wx - 8, 15, wz + 28], look: [wx, 10, wz] }, push: 0.05, drift: 0.25 });
  // S2-S3: down the avenue (carriages close), box rises, then sinks
  dir.add({ t0: T0(2), from: { pos: [14.5, 2.4, 235], look: [-4, 6, 130] }, to: { pos: [15, 7, 150], look: [0, 14, 60] }, ease: ease.linear, push: 0, drift: 0.06 });
  // S4: over the rim, down into the flooding pit
  dir.follow(T0(4), (t, u) => { const x = lerp(52, -52, u), y = Math.max(lerp(-10, -4, u), pitWater.position.y + 3.5); return { pos: [x, y, PIT.z1 - 12], look: [x - 13, y - 1, PIT.z1 - 1] }; });
  // S5: along the pumps on the rim
  dir.add({ t0: T0(5), from: { pos: [-62, 9, PIT.z1 + 22], look: [-40, 3, PIT.z1 + 4] }, to: { pos: [30, 7, PIT.z1 + 20], look: [45, 1, PIT.z1] }, push: 0, drift: 0.12 });
  // S6-S7: push on the water, then rise to see the tank walls
  dir.add({ t0: T0(6), from: { pos: [-8, 5, PIT.z1 + 16], look: [-15, 2, PIT.z1 + 6] }, to: { pos: [-75, 32, 100], look: [0, -8, -5] }, ease: ease.inOut, push: 0, drift: 0.3 });
  // S8: inside the dark cistern between the pillars
  dir.add({ t0: T0(8), from: { pos: [TANK.x0 + 3, TANK.water + 2.4, TANK.z1 - 11], look: [TANK.x0 + 20, TANK.water + 0.6, TANK.z1 - 24] }, to: { pos: [TANK.x0 + 52, TANK.water + 2.4, TANK.z1 - 11], look: [TANK.x0 + 72, TANK.water + 0.6, TANK.z1 - 26] }, ease: ease.linear, push: 0, drift: 0.05 });
  // S9: low behind the crowd, the carriage pulls up at the steps
  dir.add({ t0: T0(9), from: { pos: [16, 3, 122], look: [-4, 3, 96] }, to: { pos: [8, 2.6, 108], look: [-4, 3.4, 96] }, push: 0, drift: 0.3 });
  // S10-S11: swing to the west side; pavilion and ramp; follow the carriage up
  dir.follow(T0(10), (t, u) => {
    const sw = ease.out(clamp((t - T0(10)) / 1.4)), v = ease.inOut(u);
    const a = lerp(-0.15, -0.85, sw) - 0.45 * v, r = lerp(95, 46, v), h = lerp(34, 15, v);
    const C = V3(G.PX - 14, 0, 6), pos = [C.x + Math.sin(a) * r, h, C.z + Math.cos(a) * r];
    const cp = emp.visible ? emp.position : V3(G.PX, 7, 0), wl = emp.visible ? 0.6 : 0;
    return { pos, look: [lerp(C.x, cp.x, wl), lerp(lerp(14, 7, v), cp.y + 2, wl), lerp(C.z, cp.z, wl)] };
  });
  // S12: fly at the front arcade
  dir.add({ t0: T0(12), from: { pos: [-26, 9, 150], look: [0, 16, 72] }, to: { pos: [-8, 17, 92], look: [4, 18, 72] }, ease: ease.linear, push: 0, drift: 0.2 });
  // S13-S14: inside the stair hall, rising with the staircase
  dir.add({ t0: T0(13), from: { pos: [HALL.x + 14, 3, HALL.z + 40], look: [HALL.x - 4, 12, HALL.z - 10] }, to: { pos: [HALL.x + 22, 22, HALL.z + 40], look: [HALL.x - 4, 10, HALL.z] }, ease: ease.cruise, push: 0.08, drift: 0.25 });
  // S15: Gus on the steps
  dir.follow(T0(15), (t, u) => { const g = gus.position; const gy = Math.min(g.y, 9); const gz = Math.max(g.z, HALL.z + 6); return { pos: [HALL.x + 10 - 2 * u, gy + 4.5, gz + 9 - 2 * u], look: [HALL.x + 0.5, lerp(gy, 11, 0.45) + 1, lerp(gz, HALL.z + 3, 0.45)] }; });
  // S16: orbit Apollo on the stage gable
  dir.add({ t0: T0(16), orbit: { center: APOLLO, radius: 27, radius2: 17, height: 2, height2: 6, a0: 1.15, a1: -0.95, lookY: 5 }, push: 0 });
  // S17: the crown on the dome
  dir.follow(T0(17), (t, u) => {
    const c = G.crown.position, a = lerp(-1.1, 0.7, u), r = 17;
    const look = [c.x, c.y + 3.6, c.z];
    const pos = [c.x + Math.sin(a) * r, c.y + 6, c.z + Math.cos(a) * r];
    lblDies.position.set(c.x, c.y + 8.2, c.z); lblOpens.position.set(c.x, c.y + 5.2, c.z);
    return { pos, look };
  });
  // S18: low on the empty ramp
  dir.add({ t0: T0(18), from: { pos: [G.PX - 47, 2.6, 12.5], look: [G.PX, 9, 2] }, to: { pos: [G.PX - 28, 6.6, 13.5], look: [G.PX + 4, 10, 0] }, push: 0, drift: 0.12 });
  // S19: golden hour, up the avenue
  dir.add({ t0: T0(19), from: { pos: [8, 6, 240], look: [0, 30, 40] }, to: { pos: [30, 40, 150], look: [0, 44, 20] }, ease: ease.cruise, push: 0, drift: 0.2 });
  // S20: orbit Apollo with Gus landing on the lyre
  dir.add({ t0: T0(20), orbit: { center: APOLLO, radius: 20, radius2: 15, height: 8, height2: 12, a0: -0.4, a1: 0.7, lookY: 10 }, push: 0 });

  dir.punch([at(/^three/), T0(3), at(/^35/), at(/^170/), T0(6), at(/^30/, T0(14)), T0(10), strike, at(/^two/, T0(17)), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  bombs.forEach(b => sfx.push({ t: b.tb, type: 'thud' }));
  sfx.push({ t: T0(3) + 0.1, type: 'thud' }, { t: T0(6), type: 'ding' }, { t: strike, type: 'thud' }, { t: T0(11) + 0.2, type: 'pop' }, { t: T0(19) + 0.6, type: 'ding' });
  [at(/^35/), at(/^170/), T0(5) + 0.4, T0(7) + 2.6, T0(8) + 0.5, T0(9) + 2.0, T0(11) + 1.0, T0(13) + 0.7, T0(13) + 1.8, T0(15) + 2.0, T0(18) + 1.0, T0(20) + 1.0].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));

  // framing check: is the subject visible from the camera?
  const occ = []; scene.traverse(o => { if (o.isMesh && !(o.material && o.material.transparent)) occ.push(o); });
  const update = t => updaters.forEach(f => f(t));
  const check = (name, tt, target) => { update(tt); dir.apply(tt); scene.updateMatrixWorld(true); const vis_ = occ.filter(o => { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; }); if (!kit.isClear(vis_, camera.position.toArray(), target, 2.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  check('carriage', 1.5, [empX(1.5) + 2, 1.5, SZ - 4]);
  check('winner', T0(1) + 3, [wx, 6, wz]);
  check('swimmer', T0(8) + 2, swimmers[0].g.position.toArray());
  check('emperor', T0(9) + 2.5, [-3.6, 1.5, 95.5]);
  check('apollo', T0(16) + 3, [APOLLO[0], APOLLO[1] + 6, APOLLO[2]]);
  check('gus', T0(15) + 1.5, gus.position.toArray());
  check('gusEnd', T0(20) + 1.5, [APOLLO[0], APOLLO[1] + 12, APOLLO[2]]);
  update(0);

  return { director: dir, update, sfx };
}
