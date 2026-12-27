// Sigiriya: a palace on top of a ~180 m rock column. One block per script sentence (T0(i) = start of sentence i).
// World: 1 m units, rock centred on the origin, summit cap at y = TOP. +z is the garden (west) side.
import { TOP, R, sp, tan, nrm, outside, instBoxes, buildRock, jungle, hut, oxcart, bus, trike, porter, jar, lion as buildLion, cliffFrame } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const dm = new THREE.Object3D();

  // ---------------- ground + rock ----------------
  kit.plane(scene, [4000, 4000], 0x8fbf6a, [0, -0.02, 0]);
  const ROCK = buildRock(scene, rng);
  const rockMeshes = [ROCK.mesh, ...ROCK.detail];

  // zones kept free of jungle
  const PX = 95, PZ0 = 88, PZ1 = 402;                    // garden precinct incl. moat (x ±PX, z PZ0..PZ1)
  const inPrecinct = (x, z, m = 0) => Math.abs(x) < PX + m && z > PZ0 - m && z < PZ1 + m;
  const inRes = (x, z, m = 0) => x > -430 - m && x < -150 + m && z > -170 - m && z < 260 + m;
  const roadZ = 470;

  // ---------------- jungle ----------------
  const rT = rng(5), treeList = [];
  for (let n = 0; n < 9000 && treeList.length < 5200; n++) {
    const a = rT() * Math.PI * 2, d = 60 + Math.pow(rT(), 0.8) * 640, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x, z) < R(Math.atan2(z, x), 0) + 8) continue;
    if (inPrecinct(x, z, 6) || inRes(x, z, 6) || Math.abs(z - roadZ) < 10) continue;
    treeList.push({ x, z, s: 2.2 + rT() * 1.6 });
  }
  const JG = jungle(scene, treeList, rng);
  const thLad0 = 1.8, LB0 = sp(thLad0, 0, 24).setY(0), ladN0 = nrm(thLad0, 0), ladT0 = tan(thLad0, 0);
  const rV0 = rng(8), hutPos = [];
  for (let n = 0; n < 12; n++) { const a = rV0() * Math.PI * 2, d = 26 + rV0() * 30; const p = LB0.clone().addScaledVector(ladN0, 12 + Math.abs(Math.sin(a)) * d).addScaledVector(ladT0, Math.cos(a) * d); hutPos.push({ p, r: rV0() * 3 }); }
  const preList = [];
  for (let n = 0; n < 8000 && preList.length < 2600; n++) {
    const x = (rT() - 0.5) * 2 * (PX + 4), z = 55 + rT() * (PZ1 - 51);
    if (Math.hypot(x, z) < R(Math.atan2(z, x), 0) + 5) continue;
    if (Math.hypot(x - LB0.x, z - LB0.z) < 30 || hutPos.some(h => Math.hypot(x - h.p.x, z - h.p.z) < 6)) continue;
    preList.push({ x, z, s: 2.0 + rT() * 1.5 });
  }
  const PJ = jungle(scene, preList, rng);

  // ---------------- early era: camp at the foot of the ladder ----------------
  const thLad = 1.8, LB = sp(thLad, 0, 24).setY(0), LT = sp(thLad, TOP, 0.4).setY(TOP), LL = LB.distanceTo(LT);
  const ladDir = LT.clone().sub(LB).normalize(), ladN = nrm(thLad, 0), ladT = tan(thLad, 0);
  const camp = new THREE.Group(); scene.add(camp);
  const rV = rng(8), huts = [];
  hutPos.forEach(h => huts.push(hut(kit, camp, h.p.x, h.p.z, h.r)));
  const queue = [];
  for (let n = 0; n < 26; n++) { const p = porter(kit, camp); queue.push({ p, k: n }); }
  const carts = [0, 1, 2].map(n => ({ g: oxcart(kit, camp), ph: n * 0.33 }));
  const brickStacks = [];
  for (let n = 0; n < 5; n++) { const p = LB.clone().addScaledVector(ladT, 6 + n * 3.6).addScaledVector(ladN, 4 + (n % 2) * 2.5); for (let k = 0; k < 4; k++) brickStacks.push(kit.box(camp, [2.4, 0.5, 1.2], 0xb5462f, [p.x, k * 0.5, p.z])); }

  // ---------------- the ladder ----------------
  const ladder = new THREE.Group(); scene.add(ladder); ladder.position.copy(LB);
  const ladQ = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), ladDir);
  { // orient so local x runs along the cliff
    const m = new THREE.Matrix4(), yA = ladDir, xA = ladT.clone().sub(yA.clone().multiplyScalar(ladT.dot(yA))).normalize(), zA = xA.clone().cross(yA);
    m.makeBasis(xA, yA, zA); ladQ.setFromRotationMatrix(m);
  }
  const wood = kit.mat(0xa77b4a);
  for (const x of [-1.0, 1.0]) kit.box(ladder, [0.28, LL, 0.28], 0, [x, 0, 0], { material: wood });
  const rungs = []; for (let s = 0.6; s < LL; s += 0.8) rungs.push({ p: [0, s, 0], s: [2.0, 0.14, 0.18] });
  instBoxes(ladder, wood, rungs);
  const climbers = []; for (let n = 0; n < 7; n++) climbers.push(porter(kit, scene));

  // ---------------- the gallery path, grooves and mirror wall ----------------
  const gTh = u => lerp(1.0, 2.2, u), gY = u => lerp(28, 88, u);
  const gal = (u, off = 1.3) => sp(gTh(u), gY(u), off);
  const NG = 56, deck = [], wallSegs = [], grooves = [];
  const deckMat = kit.mat(0xc27d55), wallMat = kit.mat(0xf1e6d0, { unique: true, emissive: 0xffffff, emissiveIntensity: 0 }), grooveMat = kit.mat(0x2e241f);
  for (let k = 0; k < NG; k++) {
    const u0 = k / NG, u1 = (k + 1) / NG, um = (u0 + u1) / 2;
    const seg = (off, w, h, y0, mat) => {
      const A = gal(u0, off), B = gal(u1, off), M = A.clone().add(B).multiplyScalar(0.5);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, A.distanceTo(B) + 0.35), mat); m.castShadow = m.receiveShadow = true;
      const g = new THREE.Group(); g.position.copy(M).add(V(0, y0, 0)); g.lookAt(B.clone().add(V(0, y0, 0))); m.position.y = h / 2; g.add(m); scene.add(g); return g;
    };
    deck.push({ g: seg(1.0, 3.0, 0.6, -0.6, deckMat), u: um });
    wallSegs.push({ g: seg(2.7, 0.55, 3.0, 0, wallMat), u: um });
    const gp = gal(um, 0.05);
    const gr = kit.box(scene, [0.7, 3.2, 0.7], 0, [gp.x, gp.y - 3.6, gp.z], { material: grooveMat }); grooves.push({ m: gr, u: um });
    const niche = seg(0.15, 0.5, 0.45, -1.0, grooveMat); grooves.push({ m: niche, u: um });
  }
  const builders = []; for (let n = 0; n < 4; n++) builders.push(porter(kit, scene));
  const walkers = []; for (let n = 0; n < 14; n++) walkers.push({ p: kit.person(scene), u0: (n * 0.137) % 1, v: (n % 2 ? 1 : -1) * (0.012 + (n % 3) * 0.004) });
  const glint = kit.box(scene, [0.7, 3.2, 1.6], 0xffffff, [0, 0, 0], { unique: true, emissive: 0xffffff, emissiveIntensity: 1.2 }); glint.visible = false;

  // ---------------- lion gate ----------------
  const thL = 2.45, LY = 92;
  const LF = cliffFrame(thL, LY, -2);
  const lionRoot = new THREE.Group(); lionRoot.position.copy(LF.o); lionRoot.quaternion.copy(LF.q); scene.add(lionRoot);
  const platform = kit.box(lionRoot, [32, 14, 34], 0xb9805a, [0, -14, 9]);
  const platTop = kit.box(lionRoot, [32.4, 0.6, 34.4], 0xd8c7a6, [0, -0.5, 9]);
  const LIO = buildLion(kit, lionRoot);
  // stairs from the lion's head up the cliff to the summit
  const upStairs = new THREE.Group(); scene.add(upStairs);
  { let y = LY + 30, k = 0; while (y < TOP - 1) { const y1 = Math.min(TOP - 0.5, y + 12), a = sp(thL + (k % 2 ? 0.05 : -0.05), y, 1.4), b = sp(thL + (k % 2 ? -0.05 : 0.05), y1, 1.4); const m = kit.rod(upStairs, a.toArray(), b.toArray(), 0.9, 0xd8c7a6, { shadow: true }); y = y1; k++; } }
  const lionClimbers = []; for (let n = 0; n < 8; n++) lionClimbers.push(kit.person(lionRoot));
  const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xb08a68), 90); dust.frustumCulled = false; lionRoot.add(dust);
  const rD = rng(31), dustP = []; for (let n = 0; n < 90; n++) dustP.push({ x: (rD() - 0.5) * 16, y: 4 + rD() * 26, z: 8 + rD() * 10, vx: (rD() - 0.5) * 14, vz: 4 + rD() * 10, s: 0.5 + rD() * 1.4 });
  const bodyInfo = LIO.body.map((m, n) => ({ m, p0: m.position.clone(), r: rng(40 + n)() }));

  // ---------------- summit: terraces, halls, gardens, tank ----------------
  const TX0 = -48, TX1 = -21, TZ0 = -9, TZ1 = 12, TC = V((TX0 + TX1) / 2, 0, (TZ0 + TZ1) / 2);
  const lev = x => (x < -55 ? 0 : x < -10 ? 1 : x < 35 ? 2 : 3);
  const cellTopY = x => TOP + 1.0 + lev(x) * 1.6;
  const cells = [], rC = rng(19);
  for (let i = -30; i < 30; i++) for (let j = -22; j < 22; j++) {
    const x = i * 3 + 1.5, z = j * 3 + 1.5; if (Math.hypot(x, z) > R(Math.atan2(z, x), TOP) - 2.5) continue;
    const tank = x > TX0 && x < TX1 && z > TZ0 && z < TZ1;
    const green = !tank && lev(x) === 2 && ((i + 40) % 6 < 3) && ((j + 40) % 6 < 3);
    const jy = tank ? 0 : rC() * 0.4; cells.push({ x, z, top: cellTopY(x) + jy, tank, green, d: Math.hypot(x - 85, z - 20), c: green ? new THREE.Color(0x86c26a).multiplyScalar(0.85 + 0.25 * rC()).getHex() : new THREE.Color((i + j) % 5 === 0 ? 0xa89478 : 0xc8b494).multiplyScalar(0.72 + 0.4 * rC()).getHex() });
  }
  const cellIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), cells.length);
  cells.forEach((c, n) => cellIM.setColorAt(n, new THREE.Color(c.c))); cellIM.instanceColor.needsUpdate = true;
  cellIM.castShadow = cellIM.receiveShadow = true; cellIM.frustumCulled = false; scene.add(cellIM);
  const setCell = (n, h) => { const c = cells[n], y0 = TOP - 0.6; const top = lerp(y0 + 0.01, c.top, h); dm.position.set(c.x, (y0 + top) / 2, c.z); dm.rotation.set(0, 0, 0); dm.scale.set(2.98, Math.max(0.01, top - y0), 2.98); dm.updateMatrix(); cellIM.setMatrixAt(n, dm.matrix); };
  const summitTop = (x, z) => { if (Math.hypot(x, z) > R(Math.atan2(z, x), TOP)) return -1e9; return cellTopY(x) + 0.6; };
  const summitG = new THREE.Group(); scene.add(summitG);
  const halls = [];
  for (const [x, z, w, d] of [[52, -14, 14, 9], [52, 10, 12, 9], [70, -2, 9, 14], [40, 26, 9, 7]]) {
    const g = new THREE.Group(); g.position.set(x, cellTopY(x), z); summitG.add(g);
    kit.box(g, [w, 4.2, d], 0xe2d3b8, [0, 0, 0]); kit.box(g, [w * 0.25, 2.6, 0.2], 0x3a2e26, [0, 0, d / 2 + 0.05]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 3.6, 4), kit.mat(0xa4553a)); roof.position.y = 6; roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); roof.castShadow = true; g.add(roof);
    halls.push({ g, d: Math.hypot(x - 85, z - 20) });
  }
  const sTrees = []; const rS = rng(23);
  cells.filter(c => c.green).forEach((c, n) => { if (n % 3) return; const tr = kit.tree(summitG, [c.x + (rS() - 0.5), c.top, c.z + (rS() - 0.5)], 0.9 + rS() * 0.4); sTrees.push({ g: tr, d: c.d }); });
  // tank water + rain channels
  const tankWater = kit.box(scene, [TX1 - TX0 - 0.1, 1, TZ1 - TZ0 - 0.1], 0, [TC.x, TOP - 0.6, TC.z], { material: kit.mat(0x4f9fc7, { roughness: 0.25, unique: true }) });
  const chanMat = kit.mat(0x6fc3ea, { unique: true, emissive: 0x3aa8e0, emissiveIntensity: 0 });
  const channels = [];
  for (const [x, z] of [[-62, -30], [-70, 10], [-58, 34], [-8, -36], [2, 24], [-30, 40], [-30, -44]]) { const tx = clamp(x, TX0 + 1, TX1 - 1), tz = clamp(z, TZ0 + 1, TZ1 - 1); channels.push(kit.rod(scene, [x, cellTopY(x) + 0.12, z], [tx, cellTopY(tx) + 0.12, tz], 0.16, 0, { material: chanMat })); }
  channels.forEach(c => (c.visible = false));
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), kit.mat(0xdff2ff, { unique: true, transparent: true, opacity: 0.75 }), 420); rain.frustumCulled = false; rain.castShadow = false; scene.add(rain);
  const rR = rng(51), rainP = []; for (let n = 0; n < 420; n++) rainP.push({ x: (rR() - 0.5) * 90, z: (rR() - 0.5) * 70, ph: rR() });
  const sumWorkers = []; for (let n = 0; n < 7; n++) { const p = kit.person(scene); const j = jar(kit, scene); sumWorkers.push({ p, j, x: TX0 + 3 + n * 3.6, z: TZ1 + 2.5 + (n % 2) * 1.6 }); }
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const splash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), kit.mat(0xeaf7ff), 70); splash.frustumCulled = false; scene.add(splash);
  const rSp = rng(61), splashP = []; for (let n = 0; n < 70; n++) splashP.push({ a: rSp() * 6.28, v: 1.5 + rSp() * 2.5, ph: rSp() });
  const owner = kit.person(scene, [0, 0, 0], 1.0); const ownerJar = jar(kit, scene);

  // ---------------- base: water gardens, moats, reservoir ----------------
  const garden = new THREE.Group(); scene.add(garden);
  const gItems = [];   // {o, ta}
  const gAdd = (o, z) => { gItems.push({ o, z }); return o; };
  const waterMat = kit.mat(0x5aa9d0, { roughness: 0.3 }), rimMat = kit.mat(0xd8cfbe), pathMat = kit.mat(0xe0cfa8);
  const pool = (x, z, w, d) => { const g = new THREE.Group(); g.position.set(x, 0, z); garden.add(g); kit.box(g, [w + 2, 0.5, d + 2], 0, [0, 0, 0], { material: rimMat }); kit.box(g, [w, 0.12, d], 0, [0, 0.45, 0], { material: waterMat }); return gAdd(g, z - d / 2); };
  // moat ring
  const MW = 18;
  for (const [x, z, w, d] of [[0, PZ0 + MW / 2, 2 * PX, MW], [0, PZ1 - MW / 2, 2 * PX, MW], [-PX + MW / 2, (PZ0 + PZ1) / 2, MW, PZ1 - PZ0], [PX - MW / 2, (PZ0 + PZ1) / 2, MW, PZ1 - PZ0]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); garden.add(g); kit.box(g, [w, 0.1, d], 0, [0, 0.02, 0], { material: waterMat }); gAdd(g, z - d / 2);
  }
  { const g = new THREE.Group(); g.position.set(0, 0, 245); garden.add(g); kit.box(g, [6, 0.1, 290], 0, [0, 0.04, 0], { material: pathMat }); gAdd(g, 100); }
  for (const z of [150, 205, 260]) for (const sx of [-1, 1]) pool(sx * 34, z, 30, 22);
  { const g = pool(0, 330, 46, 36); const isl = new THREE.Group(); isl.position.set(0, 0.5, 0); g.add(isl); kit.box(isl, [12, 0.6, 12], 0xd8cfbe, [0, 0, 0]); kit.box(isl, [7, 3, 7], 0xe2d3b8, [0, 0.6, 0]); const rf = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3, 4), kit.mat(0xa4553a)); rf.position.y = 5.1; rf.rotation.y = Math.PI / 4; rf.castShadow = true; isl.add(rf); }
  // fountain garden next to the rock: two shallow channels with round limestone plates
  const fountains = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * 11, 0, 120); garden.add(g);
    kit.box(g, [5, 0.4, 34], 0, [0, 0, 0], { material: rimMat }); kit.box(g, [3.6, 0.1, 33], 0, [0, 0.36, 0], { material: waterMat });
    gAdd(g, 104);
    for (let k = 0; k < 7; k++) {
      const z = 120 - 15 + k * 5, plate = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.2, 14), kit.mat(0xf2eee4)); plate.position.set(0, 0.5, z - 120); plate.castShadow = true; g.add(plate);
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 1, 8), kit.mat(0xd9f1ff, { unique: true, transparent: true, opacity: 0.8, emissive: 0x9fd8ff, emissiveIntensity: 0.3 })); jet.geometry.translate(0, 0.5, 0); jet.position.set(0, 0.6, z - 120); g.add(jet);
      fountains.push({ jet, x: sx * 11, z, ph: k * 0.7 + (sx > 0 ? 0.3 : 0) });
    }
  }
  const drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), kit.mat(0xeaf7ff), fountains.length * 6); drops.frustumCulled = false; scene.add(drops);
  // garden trees along the pools
  const gTrees = [];
  for (let z = 108; z < 392; z += 9) for (const x of [-72, -56, -10, 10, 56, 72]) { if (z < 140 && Math.abs(x) < 20) continue; const tr = kit.tree(garden, [x + ((z * 7) % 3 - 1), 0, z], 1.4 + ((z + x) % 5) * 0.08); gTrees.push(tr); gAdd(tr, z); }
  // buried pipes (x-ray in S18): from the moat to the fountains
  const pipeMat = new THREE.MeshBasicMaterial({ color: 0x3fb7ff, transparent: true, opacity: 0.85, depthTest: false });
  const pipes = [];
  for (const sx of [-1, 1]) { pipes.push(kit.rod(scene, [sx * 80, 0.1, 97], [sx * 11, 0.1, 103], 0.35, 0, { material: pipeMat }), kit.rod(scene, [sx * 11, 0.1, 103], [sx * 11, 0.1, 137], 0.3, 0, { material: pipeMat })); }
  pipes.forEach(p => { p.renderOrder = 5; p.visible = false; });
  // reservoir + feeder channel
  const resG = new THREE.Group(); scene.add(resG);
  for (const [x, z, w, d] of [[-290, 40, 260, 360], [-250, -120, 160, 100], [-320, 220, 180, 80]]) kit.box(resG, [w, 0.1, d], 0, [x, 0.03, z], { material: waterMat });
  kit.box(resG, [70, 0.1, 10], 0, [-125, 0.05, 250], { material: waterMat });
  const resItems = resG.children.slice();
  // people in the gardens + modern visitors, road traffic
  const gPeople = []; for (let n = 0; n < 40; n++) gPeople.push({ p: kit.person(garden), n });
  const traffic = [];
  ['bus', 'trike', 'car', 'trike', 'bus', 'car', 'trike', 'car'].forEach((k, n) => { const g = k === 'bus' ? bus(kit, scene, [0xe86a5c, 0x4f8fd6][n % 2]) : k === 'trike' ? trike(kit, scene, [0x2f9e5a, 0xf2c14e, 0x4f8fd6][n % 3]) : kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]); traffic.push({ g, x0: n * 61, dir: n % 2 ? 1 : -1 }); });
  kit.box(scene, [1400, 0.06, 9], 0x6b6b6b, [0, 0.02, roadZ]);

  // ---------------- labels ----------------
  const bar = kit.rod(scene, sp(0.35, 0, 22).setY(0).toArray(), sp(0.35, 0, 22).setY(TOP).toArray(), 0.9, 0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const barTop = sp(0.35, 0, 22).setY(TOP + 14);
  const lbl180 = kit.label(scene, '180 m', barTop.toArray(), 16);
  const lblGroove = kit.label(scene, 'GROOVES = FOOTINGS', [0, 0, 0], 3.2);
  const lblWall = kit.label(scene, '3 m WALL', [0, 0, 0], 2.6);
  const lblMix = kit.label(scene, 'LIME · EGG · HONEY', [0, 0, 0], 2.4);
  const lblLion = kit.label(lionRoot, 'LION GATE', [0, 40, 12], 7);
  const lblHa = kit.label(scene, '1.6 HECTARES', [10, TOP + 38, 0], 13);
  const bubWater = kit.bubble(scene, 'Water?', [0, 0, 0], 1.6);
  const lbl27 = kit.label(scene, '27 × 21 m', [TC.x, TOP + 14, TC.z], 6);
  const bubHey = kit.bubble(scene, 'Drinking water!', [0, 0, 0], 1.4);
  const lblGrav = kit.label(scene, 'GRAVITY + PRESSURE', [0, 0, 0], 3);
  const title = kit.label(scene, 'SIGIRIYA', [0, TOP + 78, 0], 34);
  const sub = kit.label(scene, 'Sri Lanka · 5th century AD', [0, TOP - 6, 40], 14);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0);
  [lbl180, lblGroove, lblWall, lblMix, lblLion, lblHa, bubWater, lbl27, bubHey, lblGrav, title, sub, bubNext].forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const buildU = t => prog(t, T0(4) + 0.4, T1(5) - T0(4) - 0.4, ease.linear);
  const wallU = t => prog(t, T0(8) + 0.1, 3.2, ease.linear);
  let cellMode = '';
  const gusLionPos = () => lionRoot.localToWorld(V(-6.2, 3.25, 18.5));
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const early = t < T0(17), modern = t >= T0(19);
    // focus the shadow camera on the action
    const f = t < T0(4) ? LB : t < T0(9) ? gal(0.5) : t < T0(12) ? LF.o : t < T0(17) ? V(-10, TOP, 0) : t < T0(19) ? V(0, 0, 160) : V(0, 60, 80);
    sun.target.position.copy(f); sun.position.set(f.x + 120 + 120 * prog(t, T0(19) - 0.3, 1.6), f.y + 200 - 140 * prog(t, T0(19) - 0.3, 1.6), f.z + 140);

    // S0 height bar
    bar.visible = t < T0(1); kit.growRod(bar, t < T0(1) ? prog(t, 0.3, 1.6, ease.out) : 0);
    vis(lbl180, t, at(/^180/) ?? 1.6, T0(1)); if (lbl180.visible) pop(lbl180, t, at(/^180/) ?? 1.6);

    // camp
    camp.visible = early; PJ.tr.visible = PJ.cr.visible = t < T0(17);
    queue.forEach(({ p, k }) => { const u = ((k / 26) + t * 0.035) % 1; const q = LB.clone().addScaledVector(ladN, 3 + u * 40).addScaledVector(ladT, Math.sin(u * 9 + k) * 2.2); p.position.set(q.x, Math.abs(Math.sin(t * 8 + k)) * 0.12, q.z); p.rotation.y = Math.atan2(-ladN.x, -ladN.z); });
    carts.forEach(c => { const u = ((c.ph + t * 0.03) % 1); const q = LB.clone().addScaledVector(ladN, 14).addScaledVector(ladT, lerp(-70, 70, u)); c.g.position.set(q.x, 0, q.z); c.g.rotation.y = Math.atan2(-ladT.z, ladT.x); c.g.userData.walk(t); });

    // S1-S3 ladder: grows, wobbles; S4 it tips away and is gone
    const grow = prog(t, T0(1) + 0.3, 2.6, ease.out), fall = prog(t, T0(4), 0.7, ease.in);
    ladder.visible = t >= T0(1) && t < T0(4) + 0.7;
    const wob = Math.sin(t * 2.6) * 0.012 * prog(t, T0(2), 0.4) + fall * 0.5;
    ladder.quaternion.copy(ladQ).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), wob));
    ladder.scale.set(1, Math.max(0.001, grow), 1);
    ladder.updateMatrixWorld();
    climbers.forEach((c, n) => { c.visible = t >= T0(2) - 0.6 && t < T0(4); if (!c.visible) return; const s = 3 + n * 7 + ((t - T0(2)) * 0.6) % 7; c.position.copy(ladder.localToWorld(V(n % 2 ? 0.4 : -0.4, s, 0.45))); c.rotation.y = Math.atan2(-ladN.x, -ladN.z); c.rotation.z = Math.sin(t * 6 + n) * 0.1; });

    // S4-S5 grooves + deck build
    const bu = buildU(t);
    grooves.forEach(g => (g.m.visible = t >= T0(4) && g.u < bu + 0.07));
    deck.forEach(d => { d.g.visible = t >= T0(4) && d.u < bu; if (d.g.visible) { const k = clamp((bu - d.u) * 30); d.g.scale.set(1, Math.max(0.02, k), 1); } });
    builders.forEach((b, n) => { b.visible = t >= T0(4) && t < T0(7); const q = t < T0(6) ? gal(Math.max(0, bu - 0.01 - n * 0.012), 1.2) : gal(0.435 + n * 0.012 + (t - T0(6)) * 0.004, 1.1); b.position.set(q.x, q.y + Math.abs(Math.sin(t * 9 + n)) * 0.12, q.z); b.rotation.y = -gTh(bu) + Math.PI; });
    vis(lblGroove, t, T0(5) + 0.9, T0(6)); if (lblGroove.visible) { lblGroove.position.copy(gal(Math.max(0, bu - 0.06), 0.8)).add(V(0, -8, 0)); pop(lblGroove, t, T0(5) + 0.9); }

    // S8 wall
    const wu = wallU(t);
    wallSegs.forEach(w => { w.g.visible = t >= T0(8) && w.u < wu * 1.15; if (w.g.visible) w.g.scale.set(1, Math.max(0.02, clamp((wu * 1.15 - w.u) * 8)), 1); });
    const aPol = at(/^polished/i, T0(8)) ?? T0(8) + 5.6;
    wallMat.emissiveIntensity = t >= aPol ? 0.25 * prog(t, aPol, 0.8) : 0;
    glint.visible = t >= aPol && t < T0(9); if (glint.visible) { const u = 0.15 + ((t - aPol) * 0.45) % 0.75; const A = gal(u, 2.95), B = gal(u + 0.01, 2.95); glint.position.copy(A); glint.lookAt(B); glint.position.y = A.y + 0.0; }
    walkers.forEach((w, n) => { w.p.visible = t >= T0(8) + 1.2 && t < T0(12) || modern; const u = (((w.u0 + w.v * t) % 1) + 1) % 1; const q = gal(u, 1.2 + (w.v > 0 ? -0.4 : 0.4)); w.p.position.set(q.x, q.y + Math.abs(Math.sin(t * 8 + n)) * 0.08, q.z); });
    const aThree = at(/^three/i, T0(8)) ?? T0(8) + 1.6, aLime = at(/^lime/i, T0(8)) ?? T0(8) + 3.2;
    const camU = 0.24 + 0.42 * clamp((t - T0(7)) / (T0(9) - T0(7)));
    vis(lblWall, t, aThree, aLime); if (lblWall.visible) { lblWall.position.copy(gal(camU + 0.08, 2.8)).add(V(0, 6.2, 0)); pop(lblWall, t, aThree); }
    vis(lblMix, t, aLime, T0(9)); if (lblMix.visible) { lblMix.position.copy(gal(camU + 0.08, 2.8)).add(V(0, 6.2, 0)); pop(lblMix, t, aLime); }

    // S10-S11 lion builds, then crumbles; paws stay
    const lionOn = t >= T0(10);
    platform.visible = platTop.visible = t >= T0(9) + 0.6; if (platform.visible) { const k = prog(t, T0(9) + 0.6, 0.8, ease.back); platform.scale.set(1, Math.max(0.01, k), 1); platTop.position.y = -0.5 - 14 * (1 - Math.min(1, k)); }
    LIO.paws.forEach((p, n) => { p.visible = lionOn; if (lionOn) { const k = prog(t, T0(10) + 0.1 + n * 0.25, 0.5, ease.back); p.scale.set(1, Math.max(0.01, k), 1); } });
    LIO.stairs.visible = lionOn;
    bodyInfo.forEach((b, n) => {
      const ta = T0(10) + 0.5 + n * (D(10) * 0.5 / bodyInfo.length), tc = T0(11) + 0.15 + b.r * 0.5;
      b.m.visible = t >= ta && t < tc + 1.0;
      if (!b.m.visible) return;
      const k = prog(t, ta, 0.4, ease.back), c = clamp((t - tc) / 1.0);
      b.m.scale.set(1, Math.max(0.01, k) * (1 - 0.7 * c), 1);
      b.m.position.set(b.p0.x + (b.r - 0.5) * 8 * c, b.p0.y - 30 * c * c, b.p0.z + 10 * c);
      b.m.rotation.set(c * (1 + b.r) * 2, 0, c * (b.r - 0.5) * 3);
    });
    upStairs.visible = t >= T0(10) + 2;
    lionClimbers.forEach((p, n) => { p.visible = (t >= T0(10) + 3.2 && t < T0(11)) || modern; const u = ((n / 8) + t * 0.12) % 1; p.position.set((n % 2 ? 1 : -1) * 1.0, Math.max(0, (24 - lerp(30, 8, u)) * 0.5) + 0.5, lerp(30, 8, u)); if (modern) p.position.set(((((n * 3.7 + t * (n % 2 ? 1.3 : -1.3)) % 28) + 28) % 28) - 14, Math.abs(Math.sin(t * 8 + n)) * 0.08, 4 + (n % 3) * 1.6); });
    dust.visible = t >= T0(11) && t < T0(12) + 0.3;
    if (dust.visible) { dustP.forEach((d, n) => { const u = clamp((t - T0(11)) / 1.6); dm.position.set(d.x + d.vx * u, d.y - 20 * u * u, d.z + d.vz * u); dm.rotation.set(u * 4, u * 3, 0); dm.scale.setScalar(d.s * (1 - u * 0.6)); dm.updateMatrix(); dust.setMatrixAt(n, dm.matrix); }); dust.instanceMatrix.needsUpdate = true; }
    vis(lblLion, t, T0(10) + 1.8, T0(11)); if (lblLion.visible) pop(lblLion, t, T0(10) + 1.8);

    // S13 summit terraces pop; S15 tank carved
    const aCut = T0(15) + 0.2;
    const mode = t < T0(12) - 0.25 ? 'bare' : t < T0(12) + 4.2 ? 'pop' : t < aCut ? 'full' : t < aCut + 2 ? 'carve' : 'done';
    if (mode === 'pop' || mode === 'carve' || mode !== cellMode) {
      cells.forEach((c, n) => {
        let h = 0;
        if (mode !== 'bare') h = mode === 'pop' ? clamp(prog(t, T0(12) - 0.25 + (c.d / 180) * 3.0, 0.5, ease.back), 0, 1.2) : 1;
        if (c.tank && (mode === 'carve' || mode === 'done')) h = 1 - prog(t, aCut + ((c.x - TX0) / 27) * 1.2, 0.5);
        setCell(n, h);
      });
      cellIM.instanceMatrix.needsUpdate = true; cellMode = mode;
    }
    [...halls, ...sTrees].forEach(h => { h.g.visible = t >= T0(12) - 0.25; if (h.g.visible) pop(h.g, t, T0(12) - 0.25 + (h.d / 180) * 3.0 + 0.3, 0.5); });
    vis(lblHa, t, (at(/^pitches/i, T0(13)) ?? T0(13) + 1.8) - 0.6, T0(14)); if (lblHa.visible) pop(lblHa, t, (at(/^pitches/i, T0(13)) ?? T0(13) + 1.8) - 0.6);
    // water level
    const fill = prog(t, aCut + 1.6, 3.0, ease.out);
    tankWater.visible = t >= aCut + 1.4; tankWater.scale.y = 1; tankWater.position.y = lerp(TOP - 0.5, TOP + 1.6, fill) - 0.5;
    const raining = (t >= aCut + 1.0 && t < T0(16)) || (t >= T0(18) && t < T0(19));
    rain.visible = raining;
    if (raining) { const cx = t < T0(16) ? TC.x : 0, cy = t < T0(16) ? TOP : 0, cz = t < T0(16) ? TC.z : 125; rainP.forEach((r, n) => { const u = (r.ph + t * 1.3) % 1; dm.position.set(cx + r.x * (t < T0(16) ? 1 : 0.7), cy + 2 + 26 * (1 - u), cz + r.z * (t < T0(16) ? 1 : 0.8)); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); rain.setMatrixAt(n, dm.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    channels.forEach(c => (c.visible = t >= aCut + 0.8));
    chanMat.emissiveIntensity = t >= aCut + 0.8 ? 0.6 + 0.6 * Math.sin(t * 6) : 0;
    vis(lbl27, t, at(/^27/, T0(15)) ?? T0(15) + 2.2, T0(16)); if (lbl27.visible) pop(lbl27, t, at(/^27/, T0(15)) ?? T0(15) + 2.2);
    // summit workers
    sumWorkers.forEach((w, n) => {
      const on = t >= T0(14) && t < T0(16); w.p.visible = w.j.visible = on; if (!on) return;
      const y = cellTopY(w.x); w.p.position.set(w.x, y, w.z); w.p.rotation.set(0, 0, Math.sin(t * 3 + n) * 0.08);
      w.j.position.set(w.x + 0.6, y + (n % 3 === 0 ? 1.3 + Math.sin(t * 4 + n) * 0.2 : 0.4), w.z + 0.5); w.j.rotation.z = n % 3 === 0 ? 2.4 + Math.sin(t * 4) * 0.3 : 0;
    });
    vis(bubWater, t, T0(14) + 0.9, T0(15)); if (bubWater.visible) { bubWater.position.set(sumWorkers[2].x, cellTopY(sumWorkers[2].x) + 2.3, sumWorkers[2].z); pop(bubWater, t, T0(14) + 0.9); }

    // S16 Gus in the tank; S20 Gus on a lion paw
    const gp0 = V(TC.x + 6, TOP + 1.6, TZ1 - 3.5);
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; const k = prog(t, T0(16), 1.0, ease.out);
      gus.position.set(gp0.x + lerp(-10, 0, k), gp0.y + lerp(9, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 5)) * 0.15 : 0), gp0.z + lerp(-6, 0, k));
      gus.rotation.set(k > 0.98 ? Math.sin(t * 9) * 0.25 : 0, 0.6 + (k > 0.98 ? Math.sin(t * 3) * 0.4 : 0), 0); gus.userData.flap(t * (k > 0.98 ? 0.8 : 1), true);
    } else if (t >= T0(20) - 0.05) {
      gusOn = true; const p = gusLionPos(), k = prog(t, T0(20) - 0.05, 0.6, ease.out);
      gus.position.copy(p).addScaledVector(LF.t, lerp(5, 0, k)).add(V(0, lerp(1.2, 0, k), 0)); gus.rotation.set(0, -thL + 0.5 + Math.sin(t * 2.2) * 0.25 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    splash.visible = t >= T0(16) + 1.0 && t < T0(17);
    if (splash.visible) { splashP.forEach((s, n) => { const u = (s.ph + t * 1.4) % 1; dm.position.set(gus.position.x + Math.cos(s.a) * s.v * u, gp0.y + 0.2 + Math.sin(u * Math.PI) * 1.4, gus.position.z + Math.sin(s.a) * s.v * u); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1 - u * 0.5); dm.updateMatrix(); splash.setMatrixAt(n, dm.matrix); }); splash.instanceMatrix.needsUpdate = true; }
    owner.visible = ownerJar.visible = t >= T0(16) && t < T0(17);
    const ow = V(TX1 + 1.3, cellTopY(TX1), 7.5); owner.position.copy(ow); owner.rotation.y = -Math.PI / 2; ownerJar.position.copy(ow).add(V(0.55, 0.9, 0.2));
    vis(bubHey, t, T0(16) + 1.6, T0(17)); if (bubHey.visible) { bubHey.position.copy(ow).add(V(0.2, 2.1, 0)); pop(bubHey, t, T0(16) + 1.6); }

    // S17 gardens unfold (from the rock outward); reservoir fills
    const gOn = t >= T0(17);
    garden.visible = gOn;
    gItems.forEach(it => { const ta = T0(17) - 0.1 + clamp((it.z - 95) / 300) * 2.4; it.o.visible = t >= ta; if (it.o.visible) pop(it.o, t, ta, 0.5); });
    resG.visible = gOn; resItems.forEach((m, n) => { const k = prog(t, T0(17) + 0.5 + n * 0.4, 1.2, ease.out); m.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); });
    huts.forEach(h => (h.visible = early));
    const jetsOn = prog(t, T0(17) + 3.5, 1.5);
    fountains.forEach((fo, n) => { const h = jetsOn * (1.6 + 0.9 * Math.sin(t * 4 + fo.ph)); fo.jet.visible = h > 0.05; fo.jet.scale.set(1, Math.max(0.01, h), 1); });
    drops.visible = gOn && jetsOn > 0.2;
    if (drops.visible) { let i = 0; fountains.forEach(fo => { const h = jetsOn * (1.6 + 0.9 * Math.sin(t * 4 + fo.ph)); for (let k = 0; k < 6; k++) { const u = (k / 6 + t * 0.9) % 1, a = k * 1.05 + fo.ph; dm.position.set(fo.x + Math.cos(a) * 0.9 * u, 0.6 + h * (1 - u * u) + 0.1, fo.z + Math.sin(a) * 0.9 * u); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); drops.setMatrixAt(i++, dm.matrix); } }); drops.instanceMatrix.needsUpdate = true; }
    pipes.forEach(p => (p.visible = t >= T0(18) + 0.6 && t < T0(19)));
    pipeMat.opacity = 0.55 + 0.35 * Math.sin(t * 8);
    vis(lblGrav, t, at(/^gravity/i, T0(18)) ?? T0(18) + 0.6, T0(19)); if (lblGrav.visible) { lblGrav.position.set(-4, 15, 100); pop(lblGrav, t, at(/^gravity/i, T0(18)) ?? T0(18) + 0.6); }
    gPeople.forEach(({ p, n }) => { p.visible = gOn && t >= T0(17) + 2; const sp_ = 0.8 + (n % 5) * 0.15, u = ((n * 0.071 + t * sp_ * 0.012) % 1); const x = n < 20 ? (n % 2 ? 1.6 : -1.6) : (n % 4 < 2 ? -1 : 1) * (19 + (n % 3) * 2); p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, lerp(110, 385, n % 2 ? u : 1 - u)); });

    // modern: traffic
    traffic.forEach(c => { c.g.visible = modern; const x = ((c.x0 + c.dir * t * 11) % 480 + 720) % 480 - 240; c.g.position.set(x, 0, roadZ + c.dir * 2.2); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; });

    // S19-S20 titles
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.0);
    vis(bubNext, t, T0(20) + 0.7, 1e9); if (bubNext.visible) { bubNext.position.copy(gus.position).add(LF.t.clone().multiplyScalar(-0.9)).add(V(0, 1.75, 0)); pop(bubNext, t, T0(20) + 0.7); }
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const follow = [];
  const fshot = (t0, fn, extra = {}) => { const s = { t0, from: fn(t0), to: fn(t0), push: 0, drift: 0, ...extra }; s.fn = fn; follow.push(s); return s; };
  const A = v => v.toArray();
  const LP = (x, y, z) => A(LF.P(x, y, z));
  const galCam = t => { const u = (t - T0(4) - 0.4) / (T1(5) - T0(4) - 0.4), uc = Math.max(0, u - 0.1); const n = nrm(gTh(uc), gY(uc)); const ua = Math.min(1.2, u + 0.16), na = nrm(gTh(ua), gY(ua)); return { pos: A(gal(ua, 1.3).addScaledVector(na, 30).add(V(0, 13, 0))), look: A(gal(Math.max(0, u - 0.02), 1.3).addScaledVector(n, 7).add(V(0, -5, 0))) }; };
  const uS6 = 0.42, pd75 = gal(uS6 + 0.02, 1.3).sub(gal(uS6 - 0.02, 1.3)).normalize(), g75 = gal(uS6, 1.3), n75 = nrm(gTh(uS6), gY(uS6)), t75 = tan(gTh(uS6), gY(uS6));
  const wallCam = (u, off, dy) => A(gal(u, 1.3).addScaledVector(nrm(gTh(u), gY(u)), off).add(V(0, dy, 0)));
  dir.add({ t0: 0, from: { pos: [300, 17, 380], look: [40, 55, 0] }, to: { pos: [158, 38, 196], look: [0, 92, 0] }, ease: ease.linear, push: 0, drift: 0.12 })                       // S0 hook
    .add({ t0: T0(1), from: { pos: A(LB.clone().addScaledVector(ladT, 20).addScaledVector(ladN, 26).add(V(0, 3, 0))), look: A(LB.clone().add(V(0, 8, 0))) }, to: { pos: A(LB.clone().addScaledVector(ladT, 15).addScaledVector(ladN, 34).add(V(0, 16, 0))), look: A(LB.clone().addScaledVector(ladDir, 70)) }, push: 0, drift: 0.3 })   // S1 ladder grows
    .add({ t0: T0(2), from: { pos: A(LB.clone().addScaledVector(ladT, -12).addScaledVector(ladN, 12).add(V(0, 2.5, 0))), look: A(LB.clone().addScaledVector(ladDir, 6)) }, to: { pos: A(LB.clone().addScaledVector(ladDir, 46).addScaledVector(ladT, -12).addScaledVector(ladN, 7)), look: A(LB.clone().addScaledVector(ladDir, 56)) }, ease: ease.inOut, push: 0, drift: 0.2 })  // S2-S3 climb
    .add(fshot(T0(4), galCam))                                                                                                     // S4-S5 gallery build
    .add({ t0: T0(6), from: { pos: A(g75.clone().addScaledVector(n75, 3.4).addScaledVector(pd75, -7).add(V(0, 2.6, 0))), look: A(g75.clone().addScaledVector(n75, 2.6).addScaledVector(pd75, 4).add(V(0, 0.8, 0))) }, to: { pos: A(g75.clone().addScaledVector(n75, 12).add(V(0, -8, 0))), look: A(g75.clone().addScaledVector(n75, 14).addScaledVector(pd75, -16).add(V(0, -70, 0))) }, ease: ease.linear, push: 0, drift: 0.6 })   // S6 look down
    .add({ t0: T0(7), from: { pos: wallCam(0.42, 17, 9), look: A(gal(0.2, 4.0).add(V(0, -1.0, 0))) }, to: { pos: wallCam(0.86, 17, 10), look: A(gal(0.62, 4.0).add(V(0, -1.0, 0))) }, ease: ease.linear, push: 0, drift: 0.12 })   // S7-S8 wall
    .add({ t0: T0(9), from: { pos: A(sp(thL + 0.32, 72, 42)), look: A(sp(thL, 108, 0)) }, to: { pos: A(sp(thL + 0.24, 128, 34)), look: A(sp(thL, 166, 0)) }, ease: ease.linear, push: 0, drift: 0.1 })   // S9 steeper
    .add({ t0: T0(10), from: { pos: LP(36, 7, 46), look: LP(0, 12, 12) }, to: { pos: LP(-24, 17, 48), look: LP(0, 14, 12) }, ease: ease.linear, push: 0, drift: 0.2 })        // S10 lion builds
    .add({ t0: T0(11), from: { pos: LP(-16, 6, 38), look: LP(0, 5, 18) }, to: { pos: LP(-9, 4, 31), look: LP(0, 4, 18) }, ease: ease.linear, push: 0, drift: 0.2 })   // S11 paws remain
    .add({ t0: T0(12), from: { pos: A(sp(0.2, TOP + 14, 30)), look: [10, TOP + 2, 4] }, to: { pos: [-20, TOP + 11, 46], look: [-62, TOP + 2, 4] }, ease: ease.linear, push: 0, drift: 0.15 })   // S12-S13 summit
    .add({ t0: T0(14), from: { pos: [TC.x - 18, TOP + 4.6, TZ1 + 10], look: [TC.x + 6, TOP + 3.6, TZ1 - 2] }, to: { pos: [TC.x + 12, TOP + 4.4, TZ1 + 9], look: [TC.x + 34, TOP + 3.8, TZ1 - 8] }, ease: ease.linear, push: 0, drift: 0.2 })   // S14 jars
    .add({ t0: T0(15), orbit: { center: [TC.x, TOP + 2, TC.z], radius: 30, radius2: 20, height: 12, height2: 7, a0: 1.0, a1: -0.9, lookY: 0 }, ease: ease.linear, push: 0, drift: 0 })   // S15 tank
    .add({ t0: T0(16), from: { pos: [TC.x - 5, TOP + 8, TZ1 + 14], look: [TC.x + 8, TOP + 2.8, TZ1 - 4] }, to: { pos: [TC.x + 4, TOP + 4.6, TZ1 + 4.5], look: [TC.x + 9, TOP + 2.8, TZ1 - 4] }, ease: ease.linear, push: 0, drift: 0.6 })   // S16 Gus
    .add({ t0: T0(17), from: { pos: [-22, 13, 96], look: [0, 1, 165] }, to: { pos: [-30, 17, 236], look: [0, 0, 330] }, ease: ease.linear, push: 0, drift: 0.12 })   // S17 gardens
    .add({ t0: T0(18), from: { pos: [17, 2.4, 150], look: [0, 6, 90] }, to: { pos: [6, 1.6, 116], look: [-6, 9, 70] }, ease: ease.linear, push: 0, drift: 0.15 })   // S18 fountains
    .add({ t0: T0(19), from: { pos: [95, 24, 330], look: [0, 100, 0] }, to: { pos: [58, 52, 240], look: [0, 116, 0] }, ease: ease.linear, push: 0, drift: 0.15 })   // S19 hero
    .add({ t0: T0(20), orbit: { center: LP(-6.2, 3.25, 18.5), radius: 14, radius2: 10.5, height: 5.6, height2: 4.6, a0: Math.atan2(Math.cos(thL), Math.sin(thL)) + 0.75, a1: Math.atan2(Math.cos(thL), Math.sin(thL)) - 0.2, lookY: 4.7 }, ease: ease.linear, push: 0, drift: 0 });   // S20 Gus final
  on(t => { for (const s of follow) if (t >= s.t0 - 1e-6) { const r = s.fn(Math.min(t, s.t0 + 30)); s.from = r; s.to = r; } });
  // screen-pinned annotations (kept above the caption band): [label, screen x, screen y, height as fraction of frame]
  const pins = [[lblGroove, 0.5, 0.2, 0.07], [lblWall, 0.5, 0.2, 0.085], [lblMix, 0.5, 0.2, 0.075], [lblHa, 0.5, 0.17, 0.085], [lblGrav, 0.5, 0.18, 0.07], [lbl27, 0.5, 0.17, 0.085], [title, 0.5, 0.11, 0.1], [sub, 0.5, 0.31, 0.05]];
  const cf = V(0, 0, 0), cr = V(0, 0, 0), cu = V(0, 0, 0);
  on(t => {
    dir.apply(t); camera.updateMatrixWorld();
    camera.getWorldDirection(cf); cr.setFromMatrixColumn(camera.matrixWorld, 0); cu.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const [o, sx, sy, h] of pins) {
      if (!o.visible) continue;
      const k = o.scale.y / o.userData.baseScale.y, d = 30, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(cf, d).addScaledVector(cr, (sx - 0.5) * 2 * half).addScaledVector(cu, (0.5 - sy) * 2 * half);
      const wh = h * 2 * half, b = o.userData.baseScale; o.scale.set(wh * b.x / b.y * k, wh * k, 1);
    }
    if (bubNext.visible) { gus.updateMatrixWorld(); bubNext.position.copy(gus.localToWorld(V(0.68, 1.15, 0))).addScaledVector(cr, 0.7).addScaledVector(cu, -0.35); }
  });

  dir.punch([at(/^180/), T0(2), T0(4), T0(7), at(/^three/i, T0(8)), T0(11), at(/^pitches/i, T0(13)), at(/^27/), T0(16) + 1.6, at(/^1/, T0(18) + 3), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sfx
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^180/), T0(5) + 0.9, at(/^three/i, T0(8)), at(/^lime/i, T0(8)), T0(10) + 1.8, at(/^pitches/i, T0(13)), T0(14) + 0.5, at(/^27/), T0(16) + 1.6, at(/^gravity/i, T0(18)), T0(19) + 0.5, T0(20) + 0.7].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 5; i++) sfx.push({ t: T0(10) + 0.5 + i * 0.6, type: 'thud' });
  sfx.push({ t: T0(4), type: 'ding' }, { t: T0(11) + 0.4, type: 'thud' }, { t: T0(4) + 0.6, type: 'thud' }, { t: T0(15) + 0.4, type: 'thud' }, { t: T0(17) + 3.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- automatic checks ----------------
  const update = t => updaters.forEach(f => f(t));
  const rayc = new THREE.Raycaster();
  const sprites = []; scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) sprites.push(o); });
  const solidMeshes = []; [platform, ...LIO.body, ...LIO.paws, LIO.stairs, ...halls.map(h => h.g), ...sTrees.map(h => h.g)].forEach(o => o.traverse(x => x.isMesh && solidMeshes.push(x)));
  const screenBox = o => {
    const c = o.center, up = V(0, 1, 0).applyQuaternion(camera.quaternion), rt = V(1, 0, 0).applyQuaternion(camera.quaternion), p = o.getWorldPosition(V(0, 0, 0));
    const ws = new THREE.Vector3().setFromMatrixScale(o.matrixWorld);
    let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9;
    for (const [sx, sy] of [[-c.x, -c.y], [1 - c.x, -c.y], [-c.x, 1 - c.y], [1 - c.x, 1 - c.y]]) { const q = p.clone().addScaledVector(rt, sx * ws.x).addScaledVector(up, sy * ws.y).project(camera); const fy = (1 - q.y) / 2, fx = (q.x + 1) / 2; y0 = Math.min(y0, fy); y1 = Math.max(y1, fy); x0 = Math.min(x0, fx); x1 = Math.max(x1, fx); }
    return { x0, x1, y0, y1 };
  };
  const issues = [], treeHidden = new Set();
  const flatSet = new Set([ROCK.mesh, cellIM]);
  const rayList = [...rockMeshes, cellIM]; [lionRoot, upStairs, ladder, summitG, ...deck.map(d => d.g), ...wallSegs.map(w => w.g)].forEach(o => o.traverse(x => x.isMesh && rayList.push(x)));
  for (let t = 0; t < timing.duration; t += 0.1) {
    update(t); dir.apply(t); camera.updateMatrixWorld(); scene.updateMatrixWorld();
    const p = camera.position, tt = t.toFixed(1);
    if (p.y < 1.0) issues.push(`t=${tt} camera below ground`);
    const o = outside(p); if (o < 3) issues.push(`t=${tt} camera ${o < 0 ? 'inside' : 'grazing'} rock (${o.toFixed(1)} m)`);
    if (p.y < summitTop(p.x, p.z) + 0.8) issues.push(`t=${tt} camera buried in summit`);
    for (const m of solidMeshes) { let v = m.visible, q = m.parent; while (v && q) { v = q.visible; q = q.parent; } if (v && new THREE.Box3().setFromObject(m).distanceToPoint(p) < 0.6) { issues.push(`t=${tt} camera inside structure`); break; } }
    treeList.forEach((tr, i) => { if (!treeHidden.has(i) && Math.hypot(p.x - tr.x, p.z - tr.z) < 2.2 * tr.s && p.y < 4.6 * tr.s) { treeHidden.add(i); JG.hide(i); } });
    if (t < T0(17)) preList.forEach((tr, i) => { if (Math.hypot(p.x - tr.x, p.z - tr.z) < 2.2 * tr.s && p.y < 4.6 * tr.s) PJ.hide(i); });
    // flat frame: 9 rays, plain rock or bare summit within 60 m
    let flat = 0;
    for (const gx of [-0.7, 0, 0.7]) for (const gy of [-0.7, 0, 0.7]) { rayc.setFromCamera(new THREE.Vector2(gx, gy), camera); rayc.far = 60; const h = rayc.intersectObjects(rayList, false).find(h => { let v = h.object.visible, q = h.object.parent; while (v && q) { v = q.visible; q = q.parent; } return v; }); if (h && flatSet.has(h.object)) flat++; }
    if (flat >= 7) issues.push(`t=${tt} flat frame (${flat}/9 rays on plain rock)`);
    const vs = sprites.filter(o => { let v = o.visible, q = o.parent; while (v && q) { v = q.visible; q = q.parent; } return v && o.scale.x > 0.05; });
    const boxes = vs.map(o => ({ o, b: screenBox(o) })).filter(x => x.b.x1 > 0 && x.b.x0 < 1 && x.b.y1 > 0 && x.b.y0 < 1);
    for (const { o, b } of boxes) if (b.y1 > 0.42 && b.y0 < 0.58) issues.push(`t=${tt} label in caption band y=${b.y0.toFixed(2)}-${b.y1.toFixed(2)} '${o.material.map.image ? o.material.map.image.width : ''}'`);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const A_ = boxes[i].b, B_ = boxes[j].b, gap = Math.max(A_.y1 - A_.y0, B_.y1 - B_.y0); if (A_.x0 < B_.x1 && B_.x0 < A_.x1 && A_.y0 < B_.y1 + gap && B_.y0 < A_.y1 + gap) issues.push(`t=${tt} labels too close`); }
    if (t >= T0(20) && gus.visible) {
      const bb = new THREE.Box3().setFromObject(gus); let y0 = 1, y1 = 0, x0 = 1, x1 = 0;
      for (let k = 0; k < 8; k++) { const q = V(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).project(camera); y0 = Math.min(y0, (1 - q.y) / 2); y1 = Math.max(y1, (1 - q.y) / 2); x0 = Math.min(x0, (q.x + 1) / 2); x1 = Math.max(x1, (q.x + 1) / 2); }
      if (y1 > 0.42 && y0 < 0.58) issues.push(`t=${tt} Gus in caption band ${y0.toFixed(2)}-${y1.toFixed(2)}`);
      if (x1 - x0 < 0.15) issues.push(`t=${tt} Gus small ${(x1 - x0).toFixed(2)}`);
      if (Math.abs(t - T0(20) - 1) < 0.05) console.error(`CHECK-INFO gus box x ${x0.toFixed(2)}-${x1.toFixed(2)} y ${y0.toFixed(2)}-${y1.toFixed(2)}`);
    }
  }
  cellMode = '';
  [...new Set(issues)].forEach(m => console.error('CHECK ' + m));
  console.error(`sigiriya: ${treeList.length} trees (${treeHidden.size} hidden near camera), ${cells.length} summit cells, ${issues.length} check issues`);
  return { director: dir, update, sfx };
}
