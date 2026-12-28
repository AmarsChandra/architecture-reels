// The Kelpies — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Canal along X (water between z = -6 and 6), lock in the middle.
// Head-up horse at (0,0,-16), head-down horse at (0,0,16); both face roughly +X.
import { withFollow, hud, setRod, mergedRods, mergedBoxes, speckleTexture, rippleTexture, SPECS, headModel, buildHead, narrowboat, truck, heavyHorse } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const tw = (re, i, fb) => { const w = W.find(x => x.s >= T0(i) - 0.05 && x.s < T1(i) && re.test(x.w)); return w ? w.s : fb; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  renderer.localClippingEnabled = true;
  scene.fog.near = 260; scene.fog.far = 950;

  const world = new THREE.Group(); scene.add(world);

  // ---------------- world: park, canal, lock, towpaths ----------------
  const grassTex = speckleTexture('#93c46e', ['#7fb45c', '#a9d27f', '#6fa651', '#b9da8f'], 420, 7, 260, [5, 14]);
  const grassM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: grassTex, roughness: 0.95 });
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(3000, 4, 1500), grassM); g.position.set(0, -2, s * (6 + 750)); g.receiveShadow = true; world.add(g); }
  kit.box(world, [3000, 0.5, 14], 0x6d7c80, [0, -3.2, 0]);
  const ripTex = rippleTexture(40);
  const waterM = new THREE.MeshStandardMaterial({ color: 0x5f8f9e, map: ripTex, roughness: 0.3, metalness: 0.1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 12.2), waterM); water.rotation.x = -Math.PI / 2; water.position.y = -0.8; world.add(water);
  const stoneM = kit.mat(0xcfc7b6);
  for (const s of [-1, 1]) kit.box(world, [3000, 0.35, 1.1], 0, [0, -0.15, s * 6.5], { material: stoneM });
  // towpaths (gravel)
  const gravTex = speckleTexture('#d8ccb0', ['#bfae8c', '#efe5cf', '#a99a7c'], 500, 13, 400, [3, 8]);
  const gravM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: gravTex, roughness: 1 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(3000, 0.06, 3), gravM); m.position.set(0, 0.02, s * 8.6); m.receiveShadow = true; world.add(m); }
  // fences, lamps, benches along the towpaths (rich detail close to the hook camera)
  { const posts = [], rails = [];
    for (const s of [-1, 1]) for (let x = -300; x <= 300; x += 2.5) { if (Math.abs(x) < 12) continue; posts.push([[0.16, 1.15, 0.16], [x, 0.57, s * 10.6]]); }
    for (const s of [-1, 1]) for (const y of [0.55, 1.05]) { rails.push([[288, 0.09, 0.07], [-156, y, s * 10.6]]); rails.push([[288, 0.09, 0.07], [156, y, s * 10.6]]); }
    world.add(mergedBoxes(posts, kit.mat(0x5a4632)), mergedBoxes(rails, kit.mat(0x6d5840)));
    const lamps = []; for (const s of [-1, 1]) for (let x = -300; x <= 300; x += 17) { if (Math.abs(x) < 14) continue; lamps.push([[0.14, 4.2, 0.14], [x + 1.2, 2.1, s * 7.4]], [[0.5, 0.3, 0.5], [x + 1.2, 4.3, s * 7.4]]); }
    world.add(mergedBoxes(lamps, kit.mat(0x2e3338)));
    const ben = []; for (const s of [-1, 1]) for (let x = -290; x <= 290; x += 23) { if (Math.abs(x) < 16) continue; ben.push([[1.8, 0.1, 0.5], [x + 6, 0.5, s * 10.0]], [[1.8, 0.5, 0.08], [x + 6, 0.8, s * 10.25]]); }
    world.add(mergedBoxes(ben, kit.mat(0x8a6a4a))); }
  // lock: gates + copings + bollards; plinth pools for the heads
  const gates = [];
  for (const x of [-13, 13]) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(x, 0, s * 6); world.add(piv);
    kit.box(piv, [0.6, 2.6, 6.1], 0x3b3026, [0, -2.2, -s * 3.05]);
    kit.box(piv, [0.25, 0.25, 6.0], 0x5a4a3a, [0.5 * Math.sign(-x), 0.4, -s * 3]);
    const beam = kit.box(piv, [0.35, 0.35, 5.5], 0x2b2b2b, [0, 0.4, s * 2.7]); beam.castShadow = true;
    piv.userData = { s, x }; gates.push(piv);
  }
  const lockWater = new THREE.Mesh(new THREE.PlaneGeometry(26, 12.15), waterM.clone()); lockWater.rotation.x = -Math.PI / 2; lockWater.position.set(0, -0.79, 0); world.add(lockWater);
  for (const [x, z] of [[-11, 6.6], [11, 6.6], [-11, -6.6], [11, -6.6], [17, 6.8], [-17, 6.8], [17, -6.8], [-17, -6.8]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.7, 10), kit.mat(0x22262a)); b.position.set(x, 0.35, z); b.castShadow = true; world.add(b); }
  const BOLL = V(17, 0.7, 6.8);
  for (const s of [-1, 1]) { const pool = new THREE.Mesh(new THREE.CylinderGeometry(10, 10.4, 0.45, 40), kit.mat(0xd6d0c4)); pool.position.set(0, 0.2, s * 16); pool.receiveShadow = true; world.add(pool);
    const pw = new THREE.Mesh(new THREE.CylinderGeometry(9.3, 9.3, 0.1, 40), waterM); pw.position.set(0, 0.42, s * 16); world.add(pw); }
  // trees, park hills, motorway, town
  const rT = rng(9), trees = [];
  for (let n = 0; n < 340; n++) {
    const x = (rT() - 0.5) * 700, z = (rT() < 0.5 ? -1 : 1) * (16 + rT() * 260);
    if (Math.abs(z) < 14 || Math.hypot(x, Math.abs(z) - 16) < 15 || Math.abs(z + 32) < 4 || Math.abs(z + 90) < 8) continue;
    trees.push(kit.tree(world, [x, 0, z], 1.3 + rT() * 1.6));
  }
  for (let n = 0; n < 30; n++) { const x = -140 + n * 9.5; if (Math.abs(x) < 24) continue; trees.push(kit.tree(world, [x, 0, 13.5 + (n % 3)], 1.2 + (n % 4) * 0.25)); }
  const hillM = kit.mat(0x8fae74);
  for (let n = 0; n < 14; n++) { const a = n / 14 * Math.PI * 2, r = 700 + (n % 3) * 90; const h = new THREE.Mesh(new THREE.IcosahedronGeometry(150 + (n % 4) * 40, 1), hillM); h.position.set(Math.cos(a) * r, -60, Math.sin(a) * r); h.scale.set(1.6, 0.6, 1); world.add(h); }
  kit.box(world, [3000, 0.12, 16], 0x5e6268, [0, 0.02, -90]);
  kit.box(world, [3000, 0.12, 6], 0x7a7e84, [0, 0.03, -32]);
  for (const [x0, x1, z0, z1, sd] of [[-400, 400, 130, 330, 3], [-400, 400, -330, -120, 5]]) kit.city(world, [x0, z0, x1, z1], { seed: sd, minH: 5, maxH: 14, cell: 14, fill: 0.55 });
  const cars = []; for (let n = 0; n < 30; n++) { const c = kit.car(world, [0, 0, 0], P.cars[n % P.cars.length]); cars.push({ c, lane: [-94, -91, -88, -85][n % 4], dir: n % 4 < 2 ? 1 : -1, x0: n * 47, v: 22 + (n % 5) * 2 }); }
  // walkers on the towpaths
  const walkers = []; for (let n = 0; n < 44; n++) walkers.push({ p: kit.person(world, [0, 0, 0], 1), x0: (n * 41) % 400 - 200, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3), z: (n % 4 < 2 ? 1 : -1) * (7.9 + (n % 2) * 0.7) });
  const crowd = []; for (const s of [-1, 1]) crowd.push(...kit.crowd(world, 40, [6, s * 26, 30, s * 9], 0, s > 0 ? 3 : 4));
  // boats on the canal
  const boats = [narrowboat(kit, world, 0x2f5a3a), narrowboat(kit, world, 0x7a2f2f, 0xf3e6c8), narrowboat(kit, world, 0x2f4f7c, 0xf2c14e)];

  // ---------------- the heads ----------------
  const modelU = headModel(SPECS.up, { seed: 5 }), modelD = headModel(SPECS.down, { seed: 9 });
  const skinM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, metalness: 0.25, roughness: 0.42 });
  const finM = kit.mat(0xb3bcc4, { metalness: 0.3, roughness: 0.45 });
  const framePlane = new THREE.Plane(V(0, -1, 0), 999);
  const frameM = new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.7, clippingPlanes: [framePlane], clipShadows: true });
  const pourPlane = new THREE.Plane(V(0, -1, 0), 999);
  const castM = new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.5, metalness: 0.3, emissive: 0xff7a1a, emissiveIntensity: 0, transparent: true, opacity: 1, clippingPlanes: [pourPlane], clipShadows: true, flatShading: true });
  const HU = new THREE.Group(); HU.position.set(0, 0.4, -16); HU.rotation.y = -0.35; world.add(HU);
  const HD = new THREE.Group(); HD.position.set(0, 0.4, 16); HD.rotation.y = 0.35; world.add(HD);
  const hu = buildHead(kit, HU, modelU, { skinMat: skinM, frameMat: frameM, finMat: finM });
  const hd = buildHead(kit, HD, modelD, { skinMat: skinM, frameMat: frameM, finMat: finM });
  hd.frames.forEach(m => (m.visible = false));
  const castGeo = modelU.skin.clone();
  const huCast = buildHead(kit, HU, { ...modelU, skin: castGeo }, { skinMat: castM, frameMat: frameM, finMat: castM });
  huCast.frames.forEach(m => (m.visible = false));
  const HUref = new THREE.Object3D(); HUref.position.copy(HU.position); HUref.rotation.copy(HU.rotation); HUref.updateMatrixWorld();
  const HDref = new THREE.Object3D(); HDref.position.copy(HD.position); HDref.rotation.copy(HD.rotation); HDref.updateMatrixWorld();
  const huW = (x, y, z) => V(x, y, z).applyMatrix4(HUref.matrixWorld);
  const hdW = (x, y, z) => V(x, y, z).applyMatrix4(HDref.matrixWorld);
  const HUC = huW(6, 0, 0);       // footprint centre of head-up
  const HDC = hdW(5, 0, 0);
  // bucket centres (for the crane lift)
  const bucketCtr = modelU.buckets.map(l => { const c = V(0, 0, 0); l.forEach(([A, B]) => c.add(A).add(B)); return c.multiplyScalar(1 / (2 * l.length)); });

  // ---------------- S1-S2: the naive cast head ----------------
  const crucible = new THREE.Group(); world.add(crucible);
  kit.box(crucible, [4, 3.2, 4], 0x3a3f47, [0, -1.6, 0]); kit.box(crucible, [3.4, 0.3, 3.4], 0xff8a2b, [0, 1.5, 0], { emissive: 0xff7a1a, emissiveIntensity: 1.2 });
  const gantry = []; for (const [dx, dz] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) gantry.push([V(dx, 0, dz), V(dx * 0.4, 40, dz * 0.4), 0.35]);
  const gantryM = mergedRods(gantry, 0.35, kit.mat(0xf2b632)); gantryM.position.copy(HUC); world.add(gantryM);
  const streamM = kit.mat(0xffa040, { emissive: 0xff8a20, emissiveIntensity: 1.6 });
  const stream = kit.rod(world, [0, 0, 0], [0, 1, 0], 0.55, 0, { material: streamM });
  const glowL = new THREE.PointLight(0xff8a3a, 0, 60); world.add(glowL);
  const cracks = []; { const rc = rng(4); for (let n = 0; n < 26; n++) { const a = rc() * Math.PI * 2, r0 = 6 + rc() * 3, len = 3 + rc() * 6; const m = kit.box(world, [len, 0.12, 0.5], 0x3a2f25, [HUC.x + Math.cos(a) * (r0 + len / 2), 0.06, HUC.z + Math.sin(a) * (r0 + len / 2)], { center: true }); m.rotation.y = -a; m.visible = false; cracks.push(m); } }
  const coins = []; { const rc = rng(12); const g = new THREE.CylinderGeometry(0.55, 0.55, 0.12, 12), cm = kit.mat(0xf2c14e, { metalness: 0.5, roughness: 0.3, emissive: 0x6a4a00 });
    for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(g, cm); m.castShadow = true; world.add(m); m.visible = false; coins.push({ m, vx: (rc() - 0.5) * 18, vy: 10 + rc() * 14, vz: (rc() - 0.5) * 18, sp: rc() * 9, d: rc() * 0.6 }); } }

  // ---------------- S4: flat sheet that won't curve ----------------
  const sheet = new THREE.Group(); world.add(sheet);
  const sheetM = kit.mat(0xd5dbe0, { metalness: 0.3, roughness: 0.35 });
  const panels = []; { let parent = sheet; for (let k = 0; k < 4; k++) { const piv = new THREE.Group(); piv.position.x = k ? 1.6 : 0; parent.add(piv); kit.box(piv, [1.6, 3.6, 0.08], 0, [0.8, -1.8, 0], { material: sheetM }); panels.push(piv); parent = piv; } }
  sheet.visible = false;

  // ---------------- S5: flying plates ----------------
  const flyers = []; { const g = new THREE.BoxGeometry(1.7, 0.08, 1.4), m = kit.mat(0xdfe4e8, { metalness: 0.3, roughness: 0.35 });
    for (let n = 0; n < 26; n++) { const f = new THREE.Mesh(g, m); f.castShadow = true; HU.add(f); f.visible = false; flyers.push(f); } }
  const stackM = mergedBoxes(Array.from({ length: 14 }, (_, k) => [[2.2, 0.1, 1.8], [0, 0.05 + k * 0.12, 0], k * 0.2]), kit.mat(0xcdd3d8, { metalness: 0.3 }));
  world.add(stackM); const STACK = huW(-6, 0, 9); stackM.position.copy(STACK); stackM.visible = false;
  scene.updateMatrixWorld(true); const STACKL = HU.worldToLocal(STACK.clone());

  // ---------------- S8: laser scan + scale-up on site ----------------
  const laser = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 40), kit.mat(0xff2a2a, { emissive: 0xff2a2a, emissiveIntensity: 2 })); laser.rotation.x = Math.PI / 2; world.add(laser); laser.visible = false;
  const tripod = new THREE.Group(); world.add(tripod); kit.box(tripod, [0.1, 1.5, 0.1], 0x333333, [0, 0, 0]); kit.box(tripod, [0.4, 0.3, 0.3], 0x2b2b2b, [0, 1.5, 0]);
  const beam = kit.rod(world, [0, 0, 0], [0, 1, 0], 0.03, 0, { material: kit.mat(0xff3030, { emissive: 0xff2020, emissiveIntensity: 2 }) });
  const scanMan = kit.person(world, [0, 0, 0], 1);
  { const p = huW(4, 0, 5); tripod.position.set(p.x, 0, p.z); const q = huW(2, 0, 3.2); scanMan.position.set(q.x, 0, q.z); }
  tripod.visible = false; beam.visible = false; scanMan.visible = false;

  // ---------------- S9: wind streaks ----------------
  const streaks = []; for (let n = 0; n < 70; n++) { const m = kit.box(world, [0.12, 0.12, 7], 0xffffff, [0, 0, 0], { center: true, unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 }); m.castShadow = false; m.visible = false; streaks.push({ m, x: -20 + (n * 37) % 44, y: 2 + (n * 13) % 30, ph: (n * 0.137) % 1 }); }
  const flag = new THREE.Group(); world.add(flag); { const p = huW(-6, 0, -9); flag.position.set(p.x, 0, p.z); }
  kit.box(flag, [0.18, 9, 0.18], 0xdddddd, [0, 0, 0]);
  const flagCloth = []; for (let k = 0; k < 5; k++) { const piv = new THREE.Group(); piv.position.set(0, 8.3, 0); flag.add(piv); kit.box(piv, [0.04, 1.4, 0.7], [0x2f5d9e, 0xffffff][k % 2], [0, -0.7, 0.35 + k * 0.7]); flagCloth.push(piv); }

  // ---------------- S12: crane + trucks ----------------
  const crane = kit.crane(world, [-30, -24], 46, 40); crane.group.visible = false;
  const bedPos = V(-14, 1.6, -31);
  const trk = truck(kit, world, 0x4f8fd6); trk.position.set(-18, 0, -31); trk.visible = false;
  const trk2 = truck(kit, world, 0xe86a5c); trk2.visible = false;
  const cargo2 = mergedRods(modelU.buckets[3].map(([A, B]) => [A.clone().sub(bucketCtr[3]).multiplyScalar(0.45), B.clone().sub(bucketCtr[3]).multiplyScalar(0.45), 0.09]), 0.09, kit.mat(0x8b5a3c));
  trk2.add(cargo2); cargo2.position.set(-0.6, 3.2, 0); cargo2.rotation.z = Math.PI / 2;
  const liftRope = kit.rod(world, [0, 0, 0], [0, 1, 0], 0.08, 0x333333); liftRope.visible = false;
  const workers = []; for (let n = 0; n < 4; n++) { const p = kit.person(HU, [0, 0, 0], 1); p.visible = false; workers.push(p); }

  // ---------------- Gus (S14 on the head-down mane, S18 on a bollard) ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const scissors = new THREE.Group(); gus.add(scissors); scissors.position.set(1.15, 1.05, 0);
  const blades = [1, -1].map(s => { const piv = new THREE.Group(); scissors.add(piv); kit.box(piv, [0.75, 0.05, 0.07], 0xdfe4e8, [0.36, 0, 0], { center: true, metalness: 0.4 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), kit.mat(0xe8402f)); ring.position.set(-0.12, 0, 0); piv.add(ring); piv.userData.s = s; return piv; });
  const sparks = []; for (let n = 0; n < 24; n++) { const m = kit.box(scene, [0.07, 0.07, 0.07], 0xffd35a, [0, 0, 0], { center: true, unique: true, emissive: 0xffb020, emissiveIntensity: 2 }); m.castShadow = false; m.visible = false; sparks.push({ m, vx: (n * 0.37 % 1 - 0.5) * 3, vy: 1 + (n * 0.61 % 1) * 2.5, vz: (n * 0.73 % 1 - 0.5) * 3, ph: (n * 0.29) % 1 }); }
  const GS = 0.585, gR = modelD.ring(GS);
  const gusLocal = gR.c.clone().addScaledVector(gR.n, gR.a - 0.15);
  const GUS14 = gusLocal.clone().applyMatrix4(HDref.matrixWorld);
  const gusFace = (() => { const d = gR.t.clone().negate(); d.y = 0; const w = d.applyMatrix3(new THREE.Matrix3().setFromMatrix4(HDref.matrixWorld)); return Math.atan2(-w.z, w.x); })();

  // final framing: camera looks past Gus at the head-down horse; Gus side-on, turned a little toward camera
  const FA = Math.atan2(-(HDC.z - BOLL.z), -(HDC.x - BOLL.x));
  const GUSF = (() => { const h = V(-Math.cos(FA), 0, -Math.sin(FA)), p = V(-h.z, 0, h.x), tp = Math.atan2(-p.z, p.x);
    const toCam = th => -(Math.cos(th) * h.x - Math.sin(th) * h.z); return toCam(tp + 0.7) > 0 ? tp + 0.7 : tp - 0.7; })();
  // ---------------- final horse + barge (S16) ----------------
  const horse = heavyHorse(kit, world); horse.g.visible = false;
  const towRope = kit.rod(world, [0, 0, 0], [0, 1, 0], 0.04, 0xe9dcc0); towRope.visible = false;
  const horseX = t => lerp(-74, -46, clamp((t - T0(16)) / (D(16) + 0.2)));

  // ---------------- studio: sculptor's workshop (S7) ----------------
  const WSX = 3000, WS = new THREE.Group(); WS.position.set(WSX, 0, 0); scene.add(WS);
  { const fl = new THREE.Mesh(new THREE.BoxGeometry(80, 0.4, 80), new THREE.MeshStandardMaterial({ color: 0xffffff, map: speckleTexture('#b9b3a8', ['#a39d92', '#cfc9be', '#8f8a80'], 500, 31, 10, [3, 9]), roughness: 0.9 })); fl.position.y = -0.2; fl.receiveShadow = true; WS.add(fl);
    kit.box(WS, [40, 9, 0.5], 0xe3d9c6, [0, 0, -9]); kit.box(WS, [0.5, 9, 40], 0xd9cfbb, [-12, 0, 0]);
    for (let x = -10; x < 18; x += 5) kit.box(WS, [3, 2.4, 0.1], 0x9cc4dc, [x, 4.5, -8.7], { emissive: 0x6f9ab4, emissiveIntensity: 0.4 });
    kit.box(WS, [6, 0.9, 2], 0x8a6a4a, [-6, 0, -6]); for (let k = 0; k < 6; k++) kit.box(WS, [0.6, 0.15, 0.4], [0x555b61, 0xe8402f, 0xf2b632][k % 3], [-8.4 + k * 0.9, 0.9, -6]);
    for (let y = 1; y < 7; y += 1.5) kit.box(WS, [0.6, 0.08, 7], 0x6d5840, [-11.4, y, 0]);
    for (let y = 1; y < 7; y += 1.5) for (let k = 0; k < 6; k++) kit.box(WS, [0.4, 0.6, 0.5], [0xc0392b, 0x4f8fd6, 0x9aa3ab, 0xf2c14e][(k + y) % 4], [-11.2, y + 0.05, -3 + k * 1.1]);
    kit.box(WS, [3, 0.5, 2.5], 0x9aa3ab, [5, 0, -5.5]); for (let k = 0; k < 8; k++) kit.box(WS, [1.4, 0.04, 1.1], 0xd0d6db, [5 + (k % 3 - 1) * 0.6, 0.5 + k * 0.05, -5.5]);
    for (const [x, z] of [[0, 0], [5.5, 1.2]]) kit.box(WS, [2.4, 0.5, 2.4], 0x6b5136, [x + 0.6, 0, z]); }
  const makeMaq = (parent, model, x, z, ry, s = 0.1) => { const g = new THREE.Group(); g.position.set(x, 0.5, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g); const h = buildHead(kit, g, model, { skinMat: skinM, frameMat: frameM, finMat: finM }); h.frames.forEach(m => (m.visible = false)); return g; };
  makeMaq(WS, modelU, 0, 0, 0.3); makeMaq(WS, modelD, 5.5, 1.2, 0.1);
  const sculptor = kit.person(WS, [2.6, 0, 2.2], 1); const torch = kit.box(sculptor, [0.5, 0.06, 0.06], 0x333333, [0.35, 1.05, 0], { center: true });
  const wsSparks = []; for (let n = 0; n < 20; n++) { const m = kit.box(WS, [0.05, 0.05, 0.05], 0xffe07a, [0, 0, 0], { center: true, unique: true, emissive: 0xffc040, emissiveIntensity: 2 }); m.castShadow = false; wsSparks.push({ m, vx: ((n * 0.37) % 1 - 0.5) * 2, vy: 0.5 + ((n * 0.61) % 1) * 1.6, vz: ((n * 0.73) % 1 - 0.5) * 2, ph: (n * 0.29) % 1 }); }

  // ---------------- studio: wind tunnel (S10) ----------------
  const WTX = -3000, WT = new THREE.Group(); WT.position.set(WTX, 0, 0); scene.add(WT);
  kit.box(WT, [400, 1, 400], 0xa9b8c4, [0, -1, 0]);
  { const fl = []; for (let x = -24; x <= 24; x += 3) fl.push([[0.4, 0.4, 14], [x, 9, 0]], [[0.4, 9, 0.4], [x, 4.5, -7]], [[0.4, 9, 0.4], [x, 4.5, 7]]); WT.add(mergedBoxes(fl, kit.mat(0x7d8a96))); }
  kit.box(WT, [50, 0.1, 14], 0x8796a3, [0, 0, 0]);
  const fan = new THREE.Group(); fan.position.set(-22, 4.5, 0); WT.add(fan);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.4, 8, 32), kit.mat(0x4a5560)); ring.rotation.y = Math.PI / 2; fan.add(ring);
    for (let k = 0; k < 5; k++) { const b = kit.box(fan, [0.2, 3.6, 0.9], 0x2e3338, [0, 1.8, 0], { center: true }); b.geometry = b.geometry.clone().translate(0, 1.8, 0); b.position.set(0, 0, 0); b.rotation.x = k * Math.PI * 2 / 5; b.userData.blade = true; } }
  kit.box(WT, [0.4, 1.2, 0.4], 0x59626b, [0.8, 0, 0]);
  const tunnelMaq = makeMaq(WT, modelU, 0, 0, 0, 0.12); tunnelMaq.position.y = 1.2;
  const tStreaks = []; for (let n = 0; n < 80; n++) { const m = kit.box(WT, [2.4, 0.07, 0.07], 0xffffff, [0, 0, 0], { center: true, unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 }); m.castShadow = false; tStreaks.push({ m, y0: 1.4 + ((n * 7) % 17) * 0.24, z: ((n * 11) % 13 - 6) * 0.42, ph: (n * 0.137) % 1 }); }

  // ---------------- studio: foundations cutaway (S11) ----------------
  const FZ = 3000, FD = new THREE.Group(); FD.position.set(0, 0, FZ); scene.add(FD);
  { const clayT = speckleTexture('#9b7b58', ['#86684a', '#b08e68', '#6f5439'], 520, 21, 6, [6, 18]);
    const rockT = speckleTexture('#7f8389', ['#6a6e74', '#9a9ea4', '#585c61'], 460, 8, 6, [8, 22]);
    kit.box(FD, [160, 31.5, 60], 0, [0, -33, -30], { material: new THREE.MeshStandardMaterial({ color: 0xffffff, map: clayT, roughness: 0.95 }) });
    kit.box(FD, [160, 1.5, 60], 0x5f7f3f, [0, -1.5, -30]);
    kit.box(FD, [160, 60, 60], 0, [0, -93, -30], { material: new THREE.MeshStandardMaterial({ color: 0xffffff, map: rockT, roughness: 0.95 }) });
    for (let n = 0; n < 7; n++) kit.box(FD, [160, 0.4, 0.3], [0x7a5d40, 0xb49470][n % 2], [0, -6 - n * 3.8, 0.05]);
    const bg = new THREE.Mesh(new THREE.BoxGeometry(1200, 4, 600), grassM); bg.position.set(0, -2, -360); bg.receiveShadow = true; FD.add(bg);
    for (let n = 0; n < 60; n++) kit.tree(FD, [-120 + (n * 37) % 240, 0, -14 - (n * 23) % 120], 1.4 + (n % 3) * 0.5);
    kit.box(FD, [16, 1.5, 9], 0xc4bdb0, [0, -1.5, -8]); }
  const fdHead = new THREE.Group(); fdHead.position.set(-5, 0, -8); FD.add(fdHead);
  { const h = buildHead(kit, fdHead, modelU, { skinMat: skinM, frameMat: frameM, finMat: finM }); h.frames.forEach(m => (m.visible = false)); }
  const piles = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1, 10), kit.mat(0xb8b1a4)); m.geometry.translate(0, -0.5, 0); m.position.set(-6 + k * 2.4, -1.5, 0.7); m.castShadow = true; FD.add(m); piles.push(m); }
  const dimM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  const dims = [kit.rod(FD, [11, -1.5, 1], [11, -33.5, 1], 0.25, 0, { material: dimM }), kit.rod(FD, [9.5, -1.5, 1], [12.5, -1.5, 1], 0.25, 0, { material: dimM }), kit.rod(FD, [9.5, -33.5, 1], [12.5, -33.5, 1], 0.25, 0, { material: dimM })];

  // ---------------- labels (screen-space) ----------------
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.2 }));
  const H = hud(dir, 1080 / 1920);
  const L = (text, a, b, y, h = 0.05, opts) => H(kit.label(scene, text, [0, 0, 0], 1, opts), a, b, y, h);
  const tThirty = tw(/30|thirty/i, 0, 1.7);
  L('30 m TALL', Math.max(tThirty, 2.6), T0(1), 0.16, 0.065);
  L('TOO HEAVY!', tw(/ship/i, 2, T0(2) + 2), T0(3), 0.16, 0.06, { color: '#ffdddd' });
  L('£££££', tw(/fortune/i, 2, T0(2) + 3), T0(3), 0.27, 0.06, { color: '#ffd23f' });
  L('HOLLOW', tw(/hollow/i, 3, T0(3) + 4.2), T0(4), 0.17, 0.065);
  L('ALL CURVES', tw(/curves/i, 4, T0(4) + 1.4), T0(5), 0.15, 0.055);
  L('FLAT STEEL', tw(/flat/i, 4, T0(4) + 2.8), T0(5), 0.27, 0.055);
  L('900+ PLATES', tw(/900|nine/i, 5, T0(5) + 1.6), T0(6), 0.15, 0.06);
  L('EACH ONE UNIQUE', tw(/unique/i, 5, T0(5) + 3.4), T0(6), 0.26, 0.045);
  L('1 : 10', tw(/tenth/i, 7, T0(7) + 2.4), T0(8), 0.16, 0.065);
  L('3 m', tw(/three/i, 7, T0(7) + 3.2), T0(8), 0.28, 0.05);
  L('SCAN', T0(8) + 0.4, tw(/10|ten/i, 8, T0(8) + 2.6), 0.17, 0.055);
  L('× 10', tw(/10|ten/i, 8, T0(8) + 2.6), T0(9), 0.17, 0.07);
  L('GUSTS!', tw(/sail/i, 9, T0(9) + 2.4), T0(10), 0.17, 0.065);
  L('WIND TUNNEL', T0(10) + 0.5, T0(11), 0.16, 0.055);
  L('SOFT GROUND', tw(/soft/i, 11, T0(11) + 1.0), T0(12), 0.15, 0.05);
  L('32 m PILES', tw(/32|thirty/i, 11, T0(11) + 2.8), T0(12), 0.26, 0.06);
  L('BUILT IN SECTIONS', tw(/sections/i, 12, T0(12) + 2.6), T0(13), 0.16, 0.045);
  L('≈ 300 t EACH', tw(/300|three/i, 13, T0(13) + 1.5), T0(14), 0.16, 0.06);
  L('2013', tw(/2013|twenty/i, 15, T0(15) + 1.8), T0(16), 0.15, 0.06);
  L('NEW CANAL LOCK', tw(/lock/i, 15, T0(15) + 3.2), T0(16), 0.25, 0.045);
  L('OPEN 2014', tw(/2014/i, 15, T0(15) + 4.6), T0(16), 0.33, 0.05);
  L('HEAVY HORSES', tw(/heavy/i, 16, T0(16) + 2.6), T0(17), 0.17, 0.05);
  L('THE KELPIES', T0(17) + 0.4, T0(18), 0.16, 0.08);
  L('Falkirk · Scotland · 2014', T0(17) + 0.9, T0(18), 0.27, 0.035);
  const bubTrim = H(kit.bubble(scene, 'Tough mane!', [0, 0, 0], 1), tw(/bends/i, 14, T0(14) + 2.6) + 0.2, T0(15), 0.27, 0.05);
  bubTrim.center.set(0.5, 0.5);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.75); bubNext.visible = false;

  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const cladK = t => prog(t, T0(5) + 0.2, D(5) + 0.4, ease.linear);
  const clad = t => t < T0(5) ? 0 : t < T0(12) ? cladK(t) : t < T0(13) ? 0 : 1;
  const frontierY = k => { const i = Math.min(modelU.M - 1, Math.floor(k * (modelU.M - 1))); return modelU.ring(i / (modelU.M - 1)).c.y; };
  const growK = t => prog(t, T0(8) + 1.5, 1.6, ease.inOut);
  const tSink = T0(2) + 0.6;
  const tBend = tw(/bends/i, 14, T0(14) + 2.6);

  // ---------------- timeline ----------------
  on(t => {
    const inWS = t >= T0(7) && t < T0(8), inWT = t >= T0(10) && t < T0(11), inFD = t >= T0(11) && t < T0(12);
    const studio = inWS || inWT || inFD;
    world.visible = !studio; WS.visible = inWS; WT.visible = inWT; FD.visible = inFD;
    setGolden(prog(t, T0(17) - 0.3, 1.4));
    focusSun(...(inWS ? [WSX, 0] : inWT ? [WTX, 0] : inFD ? [0, FZ] : t >= T0(14) && t < T0(15) ? [GUS14.x, GUS14.z] : [0, 0]));
    ripTex.offset.set(t * 0.02, -t * 0.05);

    // ambient life
    walkers.forEach(w => { const x = ((w.x0 + w.v * t + 200) % 400 + 400) % 400 - 200; w.p.position.set(x, 0.05 + Math.abs(Math.sin(t * 7 + w.x0)) * 0.06, w.z); });
    cars.forEach(o => { const s = ((o.x0 + o.dir * o.v * t) % 800 + 800) % 800 - 400; o.c.position.set(s, 0.05, o.lane); o.c.rotation.y = o.dir > 0 ? 0 : Math.PI; });
    const windy = t >= T0(9) && t < T0(10) ? 1 : 0.25;
    trees.forEach((tr, n) => (tr.rotation.z = (0.03 + 0.09 * windy) * Math.sin(t * (2 + windy * 3) + n)));
    flagCloth.forEach((p, k) => (p.rotation.y = (0.2 + 0.6 * windy) * Math.sin(t * (4 + 6 * windy) - k * 0.9) + (windy > 0.5 ? 0.4 : 0)));
    crowd.forEach((p, n) => { p.visible = t >= T0(15); p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.08; });
    // boats: default cruising; lock transit in S15; horse tow in S16
    boats.forEach((b, n) => { const x = ((n * 260 + t * 2.2 * (n % 2 ? -1 : 1)) % 600 + 600) % 600 - 300; b.position.set(x, -0.25, n % 2 ? 3 : -3); b.rotation.y = n % 2 ? Math.PI : 0; if (Math.abs(x) < 20) b.position.x += 40; });
    if (t >= T0(15) && t < T0(16)) { const u = clamp((t - T0(15)) / D(15)); boats[0].position.set(lerp(9, -4, u), lerp(-0.6, -0.1, u), 0); boats[0].rotation.y = Math.PI; }
    lockWater.position.y = t >= T0(15) && t < T0(16) ? lerp(-1.4, -0.79, clamp((t - T0(15)) / D(15))) : -0.79;
    gates.forEach(g => { const open = t >= T0(15) && t < T0(16) ? (g.userData.x > 0 ? prog(t, T0(15) + 0.1, 1.4) : 0) : 0; g.rotation.y = -g.userData.s * open * 1.35 * Math.sign(g.userData.x); });

    // ---- head-up states ----
    const preCast = t >= T0(1) && t < T0(5);
    HU.scale.setScalar(t >= T0(8) && t < T0(9) ? lerp(0.1, 1, growK(t)) : 1);
    const frameOn = t < T0(1) || (t >= T0(3) && t < T0(6)) || (t >= T0(12) && t < T0(13));
    hu.frames.forEach((m, b) => { m.visible = frameOn && !(t >= T0(12) && t < T0(13) && b === 4 && false); m.position.set(0, 0, 0); });
    framePlane.constant = t < T0(1) ? lerp(0.4, 32, prog(t, 0.2, 4.6, ease.out)) : 999;
    const ck = clad(t);
    const skinOn = t >= T0(5) && !(t >= T0(12) && t < T0(13));
    hu.skin.visible = skinOn && ck > 0;
    const rings = Math.floor(ck * (modelU.M - 1));
    modelU.skin.setDrawRange(0, ck >= 1 ? Infinity : rings * modelU.trisPerRing * 3);
    hu.fins.visible = hu.extras.visible = skinOn && ck >= 1;
    // cast head
    const castOn = preCast; huCast.skin.visible = huCast.fins.visible = huCast.extras.visible = castOn;
    if (castOn) {
      const pourH = t < T0(2) ? lerp(0.4, 31, prog(t, T0(1) + 0.3, D(1) - 0.2, ease.inOut)) : 999;
      pourPlane.constant = pourH;
      const sink = t >= T0(2) && t < T0(3) ? prog(t, tSink, 1.6, ease.in) : 0;
      huCast.skin.position.y = huCast.fins.position.y = huCast.extras.position.y = -5 * sink;
      HU.rotation.z = t >= T0(2) && t < T0(3) ? 0.04 * sink : 0;
      const hot = t < T0(2) ? 1 : t < T0(3) ? 1 - prog(t, T0(2), 1.2) : 0;
      castM.emissiveIntensity = 0.9 * hot;
      const ghost = t >= T0(3) ? prog(t, T0(3) + 0.7, 1.3, ease.inOut) : 0;
      castM.opacity = 1 - 0.86 * ghost; castM.depthWrite = castM.opacity > 0.99;
      huCast.fins.visible = huCast.extras.visible = castOn && ghost < 0.5;
      crucible.visible = gantryM.visible = t < T0(2);
      const cp = HUC.clone(); crucible.position.set(cp.x + 2.2, 39 + 0.3 * Math.sin(t * 3), cp.z); crucible.rotation.z = -0.5 * prog(t, T0(1) + 0.1, 0.4);
      stream.visible = t < T0(2) - 0.15; if (stream.visible) setRod(stream, V(cp.x + 0.6, 38.2, cp.z), V(cp.x + 0.6, Math.min(pourH, 31), cp.z));
      glowL.intensity = 60 * hot; glowL.position.set(cp.x + 6, Math.min(pourH, 30) + 3, cp.z + 8);
    } else { crucible.visible = gantryM.visible = stream.visible = false; glowL.intensity = 0; HU.rotation.z = 0; }
    cracks.forEach((m, n) => (m.visible = t >= tSink + 0.3 + n * 0.02 && t < T0(3)));
    { const tc = tw(/fortune/i, 2, T0(2) + 3) - 0.25; coins.forEach(c => { const d = t - tc - c.d; c.m.visible = d > 0 && t < T0(3); if (!c.m.visible) return; c.m.position.set(HUC.x + c.vx * d, 1 + c.vy * d - 9.8 * d * d, HUC.z + c.vz * d); c.m.rotation.set(c.sp * d, 0, c.sp * d * 0.7); }); }

    // flat sheet (S4)
    sheet.visible = t >= T0(4) && t < T0(5);
    if (sheet.visible) { const p = huW(9.2, 23.6, 4.6); sheet.position.copy(p); sheet.rotation.set(0, HU.rotation.y, 0);
      const u = t - T0(4), push = 0.32 * Math.max(0, Math.sin(u * 3.2)) * (1 - prog(t, T0(4) + 2.2, 1.0));
      panels.forEach((pv, k) => (pv.rotation.y = k ? push + 0.05 * Math.sin(t * 14) * push * 4 : 0)); }

    // flying plates (S5)
    stackM.visible = t >= T0(5) && t < T0(6);
    flyers.forEach((f, n) => {
      const on5 = t >= T0(5) && t < T0(6) - 0.3 && ck < 1; f.visible = on5; if (!on5) return;
      const cyc = 0.75, ph = ((t - T0(5)) / cyc + n / flyers.length) % 1;
      const ring = Math.min(modelU.M - 2, rings + 1), pi = ring * modelU.N + (n * 5) % modelU.N, pl = modelU.plates[pi];
      const k = ease.inOut(ph), A = STACKL.clone().add(V(0, 0.6 + n * 0.02, 0)), Bp = pl.ctr.clone().addScaledVector(pl.nrm, 0.05);
      f.position.copy(A.clone().lerp(Bp, k)); f.position.y += Math.sin(k * Math.PI) * 6;
      f.quaternion.setFromUnitVectors(V(0, 1, 0), pl.nrm); f.rotateY(t * 3 * (1 - k));
    });

    // laser + scale (S8)
    const in8 = t >= T0(8) && t < T0(9);
    tripod.visible = scanMan.visible = in8; laser.visible = beam.visible = in8 && growK(t) < 0.02;
    if (laser.visible) { const sc = prog(t, T0(8) + 0.1, 1.4, ease.inOut), y = 0.5 + 3.0 * (0.5 - 0.5 * Math.cos(sc * Math.PI * 2)); const c = huW(0.6, 0, 0).lerp(HU.position, 0.9); laser.position.set(HUC.x * 0.1 + HU.position.x * 0.9, y, HUC.z * 0.1 + HU.position.z * 0.9); laser.scale.setScalar(0.75 + 0.2 * Math.sin(y)); setRod(beam, V(tripod.position.x, 1.65, tripod.position.z), laser.position.clone()); }

    // wind streaks (S9)
    streaks.forEach((s, n) => { const on9 = t >= T0(9) && t < T0(10); s.m.visible = on9; if (!on9) return;
      const u = (t * 1.1 + s.ph) % 1, z = 30 - u * 70, hc = huW(6, s.y, 0); let x = hc.x + s.x;
      const dz = z - hc.z; const near = Math.exp(-(dz * dz) / 40) * (Math.abs(s.x) < 8 ? 1 : 0); x += Math.sign(s.x || 1) * near * 5;
      s.m.position.set(x, s.y + 0.6 * Math.sin(t * 6 + n), z); s.m.rotation.y = Math.sign(s.x || 1) * near * 0.5; });

    // construction (S12)
    const in12 = t >= T0(12) && t < T0(13);
    crane.group.visible = trk.visible = trk2.visible = liftRope.visible = in12;
    workers.forEach(w => (w.visible = in12));
    if (in12) {
      const lk = prog(t, T0(12) + 0.3, D(12) - 0.4, ease.inOut);
      const fin = huW(...bucketCtr[4].toArray());
      const start = bedPos.clone().add(V(0, 2, 0));
      const up = Math.sin(lk * Math.PI) * 10;
      const cur = start.clone().lerp(fin, ease.inOut(lk)); cur.y += up;
      const offL = HU.worldToLocal(cur.clone()).sub(bucketCtr[4]);
      hu.frames[4].position.copy(offL);
      crane.aim(cur.x, cur.y + 4.5, cur.z); setRod(liftRope, cur.clone().add(V(0, 0.5, 0)), cur.clone().add(V(0, 4.5, 0)));
      const tx = lerp(-130, -40, clamp((t - T0(12)) / D(12))); trk2.position.set(tx, 0, -31.6);
      workers.forEach((w, k) => { const p = bucketCtr[3].clone().add(V(-2 + k * 1.2, 2.5, k % 2 ? 1.2 : -1.2)); w.position.copy(p); w.scale.setScalar(1); });
    }

    // head-down horse appears from S14 on
    HD.visible = t >= T0(14);

    // Gus
    let gOn = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(1.5); scissors.visible = true;
      gus.position.copy(GUS14); gus.rotation.set(0, gusFace + 0.15 * Math.sin(t * 2), 0); gus.userData.flap(t, false);
      const bent = prog(t, tBend, 0.5, ease.back);
      const snip = t < tBend ? 0.35 * (0.5 + 0.5 * Math.sin((t - T0(14)) * 16)) : 0.05;
      blades.forEach(b => { b.rotation.y = b.userData.s * snip; b.rotation.z = -1.1 * bent * (b.userData.s > 0 ? 1 : 0.8); });
      scissors.position.set(1.15, 1.05 - 0.15 * Math.abs(Math.sin((t - T0(14)) * 8)) * (t < tBend ? 1 : 0), 0);
    } else if (t >= T0(18) - 0.15) {
      gOn = true; gus.scale.setScalar(1.3); scissors.visible = false;
      const k = prog(t, T0(18) - 0.15, 0.6, ease.out);
      gus.position.set(BOLL.x, BOLL.y + lerp(3, 0, k), BOLL.z + lerp(-2, 0, k));
      gus.rotation.set(0, GUSF + Math.sin(t * 2.2) * 0.12 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    sparks.forEach(s => { const on14 = t >= T0(14) + 0.3 && t < tBend + 0.25; s.m.visible = on14; if (!on14) return;
      const u = ((t - T0(14)) * 2.2 + s.ph) % 1; const tip = gus.localToWorld(V(1.9, 1.05, 0)); s.m.position.set(tip.x + s.vx * u, tip.y + s.vy * u - 4 * u * u, tip.z + s.vz * u); });

    // horse + barge (S16)
    const in16 = t >= T0(16) && t < T0(17);
    horse.g.visible = towRope.visible = in16;
    if (in16) { const hx = horseX(t); horse.g.position.set(hx, 0.05, 8.2); horse.set(t); boats[1].position.set(hx - 20, -0.25, 3.2); boats[1].rotation.y = 0;
      setRod(towRope, V(hx + 0.4, 1.8, 8.2), V(hx - 12.6, 0.9, 3.2)); }

    // workshop life
    if (inWS) { torch.rotation.z = 0.2 * Math.sin(t * 3); wsSparks.forEach(s => { const u = (t * 1.8 + s.ph) % 1; s.m.position.set(1.4 + s.vx * u, 1.4 + s.vy * u - 2.5 * u * u, 1.3 + s.vz * u); }); }
    // tunnel
    if (inWT) {
      fan.children.forEach(c => { if (c.userData.blade) c.rotation.x += 0; });
      fan.rotation.x = t * 9;
      tStreaks.forEach(s => { const u = (t * 0.8 + s.ph) % 1, x = -20 + u * 40; const r = Math.hypot(x - 0.8, s.z) ; const inside = s.y0 < 4.6 ? Math.exp(-(r * r) / 1.4) : 0;
        s.m.position.set(x, s.y0 + inside * 1.1 * Math.sign(s.y0 - 2.6 || 1), s.z + inside * 1.4 * Math.sign(s.z || 1)); });
    }
    // foundations
    if (inFD) {
      const pk = prog(t, T0(11) + 1.2, tw(/32|thirty/i, 11, T0(11) + 2.8) - T0(11) - 0.9, ease.inOut);
      piles.forEach((m, k) => { const kk = clamp(pk * 1.15 - k * 0.03); m.scale.y = Math.max(0.01, 32 * kk); m.visible = kk > 0.01; });
      const wob = 1 - pk; fdHead.rotation.z = 0.035 * wob * Math.sin(t * 5); fdHead.position.y = -0.6 * wob * (0.5 + 0.5 * Math.sin(t * 3));
      dims.forEach(m => (m.visible = pk > 0.98));
    }

  });

  // ---------------- camera ----------------
  const huCam = (a, r, y, ly, c = HUC) => ({ pos: [c.x + Math.sin(a) * r, y, c.z + Math.cos(a) * r], look: [c.x, ly, c.z] });
  // S0 hook: fast and low along the north towpath, past fence posts, then up to the growing frame
  dir.follow(0, (t, u) => { const k = ease.in(clamp(u * 1.05)); const x = lerp(-128, -36, u * (2 - u) * 0.65 + u * 0.35);
    const p = [x, lerp(1.6, 7.5, u * u), 9.9 - 0.4 * Math.sin(u * 9)];
    const lookA = V(x + 20, 1.6, 9.0), lookB = V(HUC.x, 15, HUC.z);
    return { pos: p, look: lookA.lerp(lookB, k).toArray() }; })
  // S1-S2: orbit while the cast head fills, then sinks
    .follow(T0(1), (t, u) => huCam(lerp(-1.5, 1.0, u), lerp(44, 30, u), lerp(8, 18, u), lerp(16, 12, u)))
  // S3: closer, rising, the solid head goes see-through
    .follow(T0(3), (t, u) => huCam(lerp(2.6, 1.6, u), lerp(30, 26, u), lerp(5, 21, u), lerp(10, 18, u)))
  // S4: close on the cheek with the flat sheet
    .follow(T0(4), (t, u) => { const p = huW(lerp(-1, 10, u), lerp(28, 21.5, u), lerp(14, 9.5, u)), l = huW(lerp(8.5, 10.5, u), 22.5, 2.5); return { pos: p.toArray(), look: l.toArray() }; })
  // S5-S6: orbit with the cladding front, then dive to the facets and pull out to the towpath
    .follow(T0(5), (t, u) => {
      if (t < T0(6)) { const k = cladK(t), fy = frontierY(k); return huCam(lerp(0.9, 2.4, clamp((t - T0(5)) / D(5))), 27, fy + 6, fy); }
      const v = clamp((t - T0(6)) / (D(6) + 0.1)), skinP = huW(...modelU.P(0.34, Math.PI / 2, 1.0).toArray());
      const near = huW(...modelU.P(0.34, Math.PI / 2, 1.0).add(V(-0.5, 0.6, 3.6)).toArray()), far = V(-38, 2.4, 8.8);
      const k = ease.inOut(clamp((v - 0.15) / 0.85));
      return { pos: near.clone().lerp(far, k).toArray(), look: skinP.clone().lerp(V(HUC.x, 15, HUC.z), k).toArray() }; })
  // S7: workshop orbit
    .follow(T0(7), (t, u) => { const a = lerp(-0.6, 1.7, u), r = lerp(6.2, 3.9, u); return { pos: [WSX + 1.4 + Math.sin(a) * r, lerp(3.6, 1.7, u), Math.cos(a) * r], look: [WSX + 1.4, lerp(2.0, 1.5, u), 0.4] }; })
  // S8: scan close, then pull up and back as it grows tenfold
    .follow(T0(8), (t, u) => { const g = growK(t), c = HU.position.clone().lerp(HUC, g); const a = lerp(1.9, 1.5, u), r = lerp(6, 44, g) + 1.5 * u;
      return { pos: [c.x + Math.sin(a) * r, lerp(2.2, 16, g), c.z + Math.cos(a) * r], look: [c.x, lerp(1.8, 14, g), c.z] }; })
  // S9: low worm's-eye under the head with wind streaks
    .follow(T0(9), (t, u) => ({ pos: [lerp(-26, -8, u), lerp(1.8, 4.5, u), lerp(-4, 4, u)], look: [HUC.x + 2, lerp(15, 22, u), HUC.z] }))
  // S10: wind tunnel orbit
    .follow(T0(10), (t, u) => { const a = lerp(0.5, 1.4, u), r = lerp(7.5, 6.2, u); return { pos: [WTX + 0.8 + Math.sin(a) * r, lerp(3.6, 3.0, u), Math.cos(a) * r], look: [WTX + 0.8, 2.6, 0] }; })
  // S11: tall cutaway, head above, piles below
    .follow(T0(11), (t, u) => ({ pos: [lerp(-30, 18, u), lerp(8, -10, u), FZ + lerp(78, 62, u)], look: [lerp(-4, 2, u), lerp(-4, -8, u), FZ - 4] }))
  // S12: crane lifting the top section
    .follow(T0(12), (t, u) => huCam(lerp(-1.2, -0.3, u), lerp(42, 36, u), lerp(22, 26, u), lerp(17, 19, u)))
  // S13: orbit the finished head, boat passing
    .follow(T0(13), (t, u) => huCam(lerp(-1.4, 0.5, u), lerp(30, 22, u), lerp(6, 14, u), lerp(14, 16, u)))
  // S14: Gus trimming the mane, side-on
    .follow(T0(14), (t, u) => { const f = V(Math.cos(gusFace), 0, -Math.sin(gusFace)), side = V(-f.z, 0, f.x); const c = GUS14.clone().add(V(0, 1.2, 0)).addScaledVector(f, 0.8);
      const a = lerp(-0.7, 0.7, u), r = lerp(6.0, 4.0, u); const p = c.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(f, Math.sin(a) * r).add(V(0, lerp(2.8, 1.6, u), 0));
      return { pos: p.toArray(), look: c.clone().add(V(0, 0.9, 0)).toArray() }; })
  // S15: crane up over the lock between the two heads
    .follow(T0(15), (t, u) => ({ pos: [lerp(34, 50, u), lerp(2.0, 22, ease.inOut(u)), lerp(-4, 3, u)], look: [0, lerp(8, 15, u), 0] }))
  // S16: track alongside the towing horse
    .follow(T0(16), t => { const hx = horseX(t); return { pos: [hx - 1.5, 2.5, 0.6], look: [hx + 1.8, 2.0, 8.2] }; })
  // S17: golden reveal, both heads
    .follow(T0(17), (t, u) => ({ pos: [lerp(84, 56, u), lerp(7, 16, u), lerp(40, 14, u)], look: [0, lerp(14, 17, u), 0] }))
  // S18: Gus on the bollard, camera creeping toward him (he sits low in frame, head below the caption band)
    .follow(T0(18), (t, u) => { const a = FA + lerp(0.3, -0.2, u), d = lerp(12.8, 11.2, u), C = V(BOLL.x, BOLL.y + 1.04, BOLL.z);
      const hdir = V(-Math.cos(a), 0, -Math.sin(a)); const pos = C.clone().addScaledVector(hdir, -d).add(V(0, 1.4, 0));
      const look = pos.clone().addScaledVector(hdir, d).add(V(0, d * Math.tan(THREE.MathUtils.degToRad(7)), 0));
      return { pos: pos.toArray(), look: look.toArray() }; });

  { const base = dir.apply.bind(dir); dir.apply = t => { const i = base(t);
      if (t >= T0(18)) { camera.updateMatrixWorld(); const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.set(BOLL.x, BOLL.y + 0.95, BOLL.z).addScaledVector(r, 1.15); kit.popScale(bubNext, prog(t, T0(18) + 0.5, 0.45, ease.back)); }
      else bubNext.visible = false;
      return i; }; }
  // punch-zooms on punchlines and numbers
  dir.punch([tThirty, tw(/ship/i, 2), tw(/fortune/i, 2), tw(/hollow/i, 3), tw(/flat/i, 4), tw(/900|nine/i, 5), tw(/tenth/i, 7), tw(/10|ten/i, 8), tw(/sail/i, 9), tw(/32|thirty/i, 11), tw(/300|three/i, 13), tBend, tw(/2013|twenty/i, 15), tw(/2014/i, 15), T0(17) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [Math.max(tThirty, 2.6), tw(/ship/i, 2, T0(2) + 2), tw(/hollow/i, 3, T0(3) + 4), tw(/curves/i, 4, T0(4) + 1.4), tw(/900|nine/i, 5, T0(5) + 1.6), tw(/tenth/i, 7, T0(7) + 2.4), tw(/10|ten/i, 8, T0(8) + 2.6),
    tw(/sail/i, 9, T0(9) + 2.4), T0(10) + 0.5, tw(/32|thirty/i, 11, T0(11) + 2.8), tw(/300|three/i, 13, T0(13) + 1.5), tBend + 0.2, tw(/2013|twenty/i, 15, T0(15) + 1.8), tw(/2014/i, 15, T0(15) + 4.6), T0(17) + 0.4, T0(18) + 0.5]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tSink + 0.4, type: 'thud' }, { t: T1(12) - 0.3, type: 'thud' }, { t: tw(/32|thirty/i, 11, T0(11) + 2.8) - 0.1, type: 'thud' }, { t: T0(17) + 0.4, type: 'ding' }, { t: tBend, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  if (DEBUG) console.error(`kelpies: ${modelU.totalTris} tris per head, ${modelU.plates.length} plates`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
