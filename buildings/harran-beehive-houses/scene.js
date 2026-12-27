// Harran beehive houses — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HB, ringR, ringY, ringRad, stoneSet, domeBricks, steppedConeGeo, inst, hud, withFollow, beast, cart, tractor, MUD } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, def = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : def; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const hudPop = (s, t, a, b, nx, ny, h) => { if (a == null || t < a || t >= b) { s.visible = false; return; } hud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); };
  const solids = [], blockers = [];
  const q0 = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), mtx = new THREE.Matrix4(), sclV = new THREE.Vector3();
  const isIn = (t, a, b) => t >= a && t < b;

  // ---------------- layout ----------------
  const N2 = V3(2 * HB.A, 0, 0);                       // the dome built next door (S13)
  const NSITE = V3(-34, 0, 26);                        // naive flat-roof house
  const YARD = { x0: 14, x1: 96, z0: 30, z1: 62 };     // brick-drying yard (hook)
  const RUIN = V3(-78, 0, 52);                         // ancient ruins on the plain
  const ROADZ = 16;                                    // dirt road
  const GF = V3(2.6, 1.45, 8.2);                       // Gus's final perch on the courtyard wall
  const clearZone = (x, z) => (Math.abs(x - 2.4) < 13 && z > -15 && z < 13) || (Math.abs(x - NSITE.x) < 9 && Math.abs(z - NSITE.z) < 8) ||
    (x > YARD.x0 - 2 && x < YARD.x1 + 2 && z > YARD.z0 - 2 && z < YARD.z1 + 2) || (Math.abs(x - RUIN.x) < 16 && Math.abs(z - RUIN.z) < 12) || Math.abs(z - ROADZ) < 4;

  // ---------------- ground ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), kit.mat(0xd8b884, { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // dry patches (texture so moving cameras read motion)
  const rP = rng(3), patches = [];
  for (let n = 0; n < 1400; n++) {
    const x = -260 + rP() * 520, z = -200 + rP() * 330, s = 3 + rP() * 9;
    patches.push({ p: [x, 0.015 + rP() * 0.01, z], s: [s, 0.02, s * (0.5 + rP() * 0.6)], r: rP() * 3, c: [0xcfae78, 0xe2c696, 0xc9a56f, 0xdcc08c, 0xbf9c66][Math.floor(rP() * 5)] });
  }
  inst(scene, new THREE.CylinderGeometry(0.5, 0.5, 1, 7), kit.mat(0xffffff, { unique: true, roughness: 1 }), patches, false);
  // pebbles + clods near the action
  const peb = [], rPb = rng(14);
  for (let n = 0; n < 14000; n++) {
    const x = -95 + rPb() * 200, z = -16 + rPb() * 84;
    if (Math.abs(x) < HB.A + 0.4 && Math.abs(z) < HB.A + 0.4) continue;
    if (Math.abs(x - N2.x) < HB.A + 0.4 && Math.abs(z) < HB.A + 0.4) continue;
    if (x > YARD.x0 && x < YARD.x1 && z > YARD.z0 && z < YARD.z1) continue;
    const sz = 0.1 + rPb() * rPb() * 0.4;
    peb.push({ p: [x, sz * 0.25, z], s: [sz * 1.3, sz * 0.6, sz], r: rPb() * 6, c: [0xb89668, 0xa98559, 0xcdb184, 0x9c7b52, 0xe0c9a0][Math.floor(rPb() * 5)] });
  }
  inst(scene, new THREE.DodecahedronGeometry(0.5, 0), kit.mat(0xffffff, { unique: true }), peb, false);
  // dry scrub tufts and dead stumps (no trees anywhere)
  const tufts = [], rT = rng(19);
  for (let n = 0; n < 2600; n++) {
    const x = -200 + rT() * 400, z = -60 + rT() * 200; if (clearZone(x, z)) continue;
    const s = 0.3 + rT() * 0.5; tufts.push({ p: [x, s * 0.3, z], s: [s, s * 0.6, s], r: rT() * 6, c: [0xa89a5a, 0x9b8c50, 0xb8a868][Math.floor(rT() * 3)] });
  }
  inst(scene, new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0xffffff, { unique: true }), tufts, false);
  const stumps = [];
  for (const [x, z] of [[-24, 34], [-44, 18], [-20, 14], [98, 42], [60, 26], [-52, 40], [30, 24]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [0.5, 0.6, 0.5], 0x6e5a44, [0, 0, 0]).rotation.y = x;
    const br = kit.box(g, [0.14, 1.1, 0.14], 0x5e4c38, [0.2, 0.4, 0]); br.rotation.z = -0.7; stumps.push(g);
  }
  // distant low hills
  const rH = rng(21);
  for (let n = 0; n < 26; n++) {
    const a = n / 26 * Math.PI * 2, R = 800 + rH() * 150;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), kit.mat(rH() > 0.5 ? 0xc8a77a : 0xbfa07a));
    m.scale.set(140 + rH() * 80, 18 + rH() * 18, 90); m.position.set(Math.sin(a) * R, -6, Math.cos(a) * R); m.rotation.y = a; scene.add(m);
  }
  // dirt road with tyre ruts
  kit.box(scene, [700, 0.04, 6], 0xcaa878, [0, 0, ROADZ]);
  for (const dz of [-1.3, 1.3]) kit.box(scene, [700, 0.05, 0.45], 0xb8945f, [0, 0, ROADZ + dz]);

  // ---------------- brick-drying yard (hook) ----------------
  const yardB = [], rY = rng(33);
  for (let z = YARD.z0; z < YARD.z1; z += 0.85) for (let x = YARD.x0; x < YARD.x1; x += 0.46) {
    if (rY() < 0.04) continue;
    const c = MUD[Math.floor(rY() * MUD.length)];
    yardB.push({ p: [x + (rY() - 0.5) * 0.04, 0.07, z + (rY() - 0.5) * 0.06], s: [0.36, 0.14, 0.5], r: (rY() - 0.5) * 0.08, c });
    if (rY() < 0.18) yardB.push({ p: [x, 0.21, z], s: [0.36, 0.14, 0.5], r: 0.3, c: MUD[Math.floor(rY() * MUD.length)] });
  }
  inst(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), yardB);
  // brick stacks
  const stacks = [], rS = rng(34);
  for (let n = 0; n < 40; n++) {
    const x = YARD.x0 + rS() * (YARD.x1 - YARD.x0), z = YARD.z0 - 1.6 - (n % 2) * (YARD.z1 - YARD.z0 + 3.2) * 0 + (n % 2 ? YARD.z1 - YARD.z0 + 3.2 : 0);
    for (let c = 0; c < 6; c++) for (let b = 0; b < 3; b++) stacks.push({ p: [x + (b - 1) * 0.4, 0.07 + c * 0.15, z + ((c % 2) ? 0.12 : -0.12)], s: [0.36, 0.14, 0.5], r: (c % 2) * Math.PI / 2, c: MUD[(b + c + n) % MUD.length] });
  }
  inst(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), stacks);
  const yardWorkers = [];
  for (let n = 0; n < 14; n++) { const p = kit.person(scene, [YARD.x0 + 3 + n * 5.7, 0, YARD.z0 + 3 + ((n * 7) % 26)]); yardWorkers.push({ p, ph: n * 1.3, x: p.position.x, z: p.position.z }); }
  const mudPit = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.06, 18), kit.mat(0x8a6a48, { roughness: 0.5 })); mudPit.position.set(YARD.x0 + 40, 0.03, YARD.z0 - 4.5); scene.add(mudPit);

  // ---------------- the village (hidden until S13) ----------------
  const village = new THREE.Group(); scene.add(village);
  const rV = rng(41), vBase = [], vCone = [], vDoor = [], vHole = [], vWall = [], vDomes = [];
  const rowZs = [];
  for (let p = 0; p < 5; p++) rowZs.push(-21 - p * 21.5, -31.5 - p * 21.5);
  rowZs.push(-6, 4.5);
  const domeAt = (x, z, facing, sc = 1) => {
    const A = HB.A * sc, hw = HB.Hw * (0.95 + rV() * 0.15) * sc, ch = (3.3 + rV() * 0.6) * sc;
    vBase.push({ p: [x, hw / 2, z], s: [2 * A, hw, 2 * A], c: [0xd7b98d, 0xceae80, 0xdcc298, 0xc9a777][Math.floor(rV() * 4)] });
    vCone.push({ p: [x, hw - 0.02, z], s: [A * 0.9, ch, A * 0.9], r: rV() * 6, c: [0xd3b386, 0xc9a677, 0xdcbf92, 0xc29e70][Math.floor(rV() * 4)] });
    vHole.push({ p: [x, hw + ch - 0.01, z], s: [0.32 * sc, 0.04, 0.32 * sc], c: 0x2a1d12 });
    if (facing) vDoor.push({ p: [x, 0.75, z + facing * (A + 0.01)], s: [0.85, 1.5, 0.06], c: 0x4a3322 });
    vDomes.push({ x, z, top: hw + ch });
    solids.push(new THREE.Box3(V3(x - A - 0.3, -1, z - A - 0.3), V3(x + A + 0.3, hw + ch + 0.6, z + A + 0.3)));
  };
  for (const z0 of rowZs) {
    const facing = rowZs.indexOf(z0) % 2 === 0 ? -1 : 1;
    let x = -118 + rV() * 3;
    while (x < 118) {
      const n = 2 + Math.floor(rV() * 4);
      let any = false;
      for (let i = 0; i < n; i++) {
        const cx = x + i * 2 * HB.A, cz = z0 + (rV() - 0.5) * 0.3;
        if (clearZone(cx, cz) || clearZone(cx + HB.A, cz) || clearZone(cx - HB.A, cz)) continue;
        domeAt(cx, cz, i === 0 || rV() < 0.4 ? facing : 0); any = true;
      }
      // courtyard wall in front of the house
      if (any && rV() < 0.7) {
        const zf = z0 + facing * (HB.A + 3.2), x0 = x - HB.A, x1 = x + (n - 1) * 2 * HB.A + HB.A;
        if (!clearZone((x0 + x1) / 2, zf) && !clearZone(x0, zf) && !clearZone(x1, zf)) vWall.push({ p: [(x0 + x1) / 2, 0.6, zf], s: [x1 - x0 - 1.4, 1.2, 0.45], c: 0xc9a777 });
      }
      x += n * 2 * HB.A + 2.2 + rV() * 2.5;
    }
  }
  const vBaseM = inst(village, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), vBase);
  const coneGeo = steppedConeGeo(22);
  const coneMat = kit.mat(0xffffff, { unique: true, roughness: 0.95 }); coneMat.flatShading = true;
  const vConeM = inst(village, coneGeo, coneMat, vCone);
  inst(village, new THREE.CylinderGeometry(1, 1, 1, 10), kit.mat(0xffffff, { unique: true }), vHole, false);
  inst(village, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), vDoor, false);
  inst(village, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), vWall);
  blockers.push(vBaseM, vConeM);
  // villagers and goats in the lanes
  const laneZ = []; for (let p = 0; p < 5; p++) laneZ.push(-26.25 - p * 21.5);
  laneZ.push(-14.5);
  const walkers = [];
  for (let n = 0; n < 90; n++) { const z = laneZ[n % laneZ.length] + ((n % 3) - 1) * 1.4; walkers.push({ g: kit.person(village, [0, 0, 0]), z, x0: -115 + ((n * 53) % 230), v: (n % 2 ? 1 : -1) * (1.0 + (n % 4) * 0.25) }); }
  const goats = [];
  for (let n = 0; n < 14; n++) { const g = beast(kit, village, [0x3b3430, 0xe8e0d4, 0x6b5a48][n % 3], 0.5); goats.push({ g, z: laneZ[0] + (n % 2 ? 1.2 : -0.8), x0: -30 + n * 1.7 + (n % 3) * 0.4 }); }
  village.visible = false;

  // ---------------- ruins ----------------
  const ruin = new THREE.Group(); ruin.position.copy(RUIN); scene.add(ruin);
  const ruinBricks = [], rR = rng(51), RB = [0xb08a62, 0xa47e57, 0xbf9a70, 0x9a7650];
  const ruinWall = (ax, az, bx, bz, h) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 0.42), ang = Math.atan2(bz - az, bx - ax);
    for (let i = 0; i < n; i++) {
      const u = i / n, hh = h * (0.35 + 0.65 * Math.abs(Math.sin(u * 7.3 + ax))) * (0.7 + rR() * 0.3);
      for (let c = 0; c * 0.17 < hh; c++) ruinBricks.push({ p: [ax + (bx - ax) * u + (c % 2) * 0.2 * Math.cos(ang), 0.085 + c * 0.17, az + (bz - az) * u + (c % 2) * 0.2 * Math.sin(ang)], s: [0.4, 0.15, 0.6], r: -ang, c: RB[Math.floor(rR() * 4)] });
    }
  };
  ruinWall(-12, -6, 10, -6, 3.2); ruinWall(-12, -6, -12, 6, 2.4); ruinWall(10, -6, 10, 3, 2.0); ruinWall(-4, 6, 6, 6, 1.4);
  inst(ruin, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), ruinBricks);
  // a lone square brick tower among the ruins
  const tower = new THREE.Group(); tower.position.set(-2, 0, -12); ruin.add(tower);
  kit.box(tower, [4.6, 24, 4.6], 0xb48c62, [0, 0, 0]);
  for (let y = 1; y < 24; y += 1.2) kit.box(tower, [4.7, 0.12, 4.7], 0x9a7650, [0, y, 0]);
  for (let y = 4; y < 22; y += 5) for (const s of [-1, 1]) kit.box(tower, [0.7, 1.4, 0.1], 0x3a2a1c, [0, y, s * 2.31]);
  kit.box(tower, [5.2, 0.6, 5.2], 0xa07a52, [0, 24, 0]);
  const rubble = [];
  for (let n = 0; n < 220; n++) { const a = rR() * 6.3, rr = 4 + rR() * 12; rubble.push({ p: [Math.cos(a) * rr, 0.1, Math.sin(a) * rr], s: [0.4, 0.15, 0.6], r: rR() * 6, rx: (rR() - 0.5) * 0.6, c: RB[n % 4] }); }
  inst(ruin, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), rubble);
  // cart collecting bricks from the ruins
  const rCart = cart(kit, scene), rDonkey = beast(kit, scene, 0x8c8378), rPicker = kit.person(scene, [0, 0, 0]), rPicker2 = kit.person(scene, [0, 0, 0]);
  const RC = V3(RUIN.x + 4, 0, RUIN.z + 10);
  rCart.position.copy(RC); rDonkey.position.set(RC.x + 3.3, 0, RC.z);
  const NHOP = 16, hops = [];
  for (let n = 0; n < NHOP; n++) hops.push({ m: kit.box(scene, [0.4, 0.15, 0.6], RB[n % 4], [0, 0, 0], { center: true, unique: true }), from: V3(RUIN.x - 8 + (n % 8) * 2.2, 1.2 + (n % 3) * 0.6, RUIN.z + 6), to: V3(RC.x - 0.9 + (n % 4) * 0.55, 1.05 + Math.floor(n / 8) * 0.16, RC.z + ((n % 2) ? 0.35 : -0.35)), ph: n / NHOP });

  // ---------------- naive flat-roof house ----------------
  const naive = new THREE.Group(); naive.position.copy(NSITE); scene.add(naive);
  const NB = domeBricks(rng(61), { door: 'pz' });
  const nWall = stoneSet(naive, NB.wall, kit.mat(0xffffff, { unique: true }));
  const nOrder = NB.wall.map((it, i) => i).sort((a, b) => NB.wall[a].course - NB.wall[b].course || a - b), nRank = []; nOrder.forEach((i, n) => (nRank[i] = n));
  const ghostM = kit.mat(0x9a6b42, { unique: true, transparent: true, opacity: 0.45 });
  const ghostBeams = [];
  for (let n = 0; n < 7; n++) { const b = kit.box(naive, [0.22, 0.22, 5.2], 0, [-2.1 + n * 0.7, HB.Hw + 0.6, 0], { material: ghostM }); ghostBeams.push(b); }
  const roofM = kit.mat(0xb07a50, { unique: true, emissive: 0xff3a10, emissiveIntensity: 0 });
  const flatRoof = kit.box(naive, [5.2, 0.25, 5.2], 0, [0, HB.Hw, 0], { material: roofM });
  const resident0 = kit.person(naive, [0.3, 0, -0.6]);
  const rayM = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.9 });
  const nRays = [];
  for (let n = 0; n < 6; n++) { const p = [-1.8 + (n % 3) * 1.8, HB.Hw + 0.25, -1.2 + Math.floor(n / 3) * 2.2]; nRays.push(kit.rod(naive, [p[0] + 7, p[1] + 11, p[2] + 3], p, 0.07, 0, { material: rayM })); }
  const heatM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 6, 4), kit.mat(0xff5a2a, { unique: true, emissive: 0xff3a10, emissiveIntensity: 0.9 }), 80); heatM.frustumCulled = false; naive.add(heatM);
  const eCart = cart(kit, scene), eDonkey = beast(kit, scene, 0x7d756c), eFarmer = kit.person(scene, [0, 0, 0]);
  solids.push(new THREE.Box3(V3(NSITE.x - 3, -1, NSITE.z - 3), V3(NSITE.x + 3, 3.5, NSITE.z + 3)));

  // ---------------- hero house (instanced bricks) + the dome next door ----------------
  const hero = new THREE.Group(); scene.add(hero);
  const HBk = domeBricks(rng(101), { door: 'nx' });
  const brickMat = () => kit.mat(0xffffff, { unique: true, roughness: 0.92 });
  const hWall = stoneSet(hero, HBk.wall, brickMat()), hRing = stoneSet(hero, HBk.ring, brickMat());
  const hwOrder = HBk.wall.map((it, i) => i).sort((a, b) => HBk.wall[a].course - HBk.wall[b].course || a - b), hwRank = []; hwOrder.forEach((i, n) => (hwRank[i] = n));
  const floorM = kit.mat(0xcfb38a);
  const floorG = new THREE.Mesh(new THREE.BoxGeometry(2 * (HB.A - HB.tw), 0.06, 2 * (HB.A - HB.tw)), floorM); floorG.position.y = 0.03; floorG.receiveShadow = true; hero.add(floorG);
  const rug = kit.box(hero, [1.6, 0.03, 1.1], 0xb8402f, [0.3, 0.06, -0.9]);
  kit.box(hero, [1.3, 0.035, 0.8], 0xe0a040, [0.3, 0.065, -0.9]);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.6, 10), kit.mat(0xa0603a)); jar.position.set(-1.2, 0.3, -1.3); jar.castShadow = true; hero.add(jar);
  const cushions = [kit.box(hero, [0.6, 0.18, 0.5], 0x3f6fb0, [-0.6, 0.06, -1.5]), kit.box(hero, [0.6, 0.18, 0.5], 0xd9a23a, [1.3, 0.06, -1.5])];
  const resident = kit.person(hero, [0.2, 0.06, -1.1]);
  const fan = kit.box(resident, [0.35, 0.28, 0.03], 0xf2e2b0, [0.35, 1.05, 0.15], { center: true });
  const n2 = new THREE.Group(); n2.position.copy(N2); scene.add(n2);
  const NBk = domeBricks(rng(202), { noWall: 'nx' });
  const n2Wall = stoneSet(n2, NBk.wall, brickMat()), n2Ring = stoneSet(n2, NBk.ring, brickMat());
  const n2Floor = floorG.clone(); n2.add(n2Floor);
  const HTOP = HB.yTop;
  solids.push(new THREE.Box3(V3(-HB.A - 0.3, -0.1, -HB.A - 0.3), V3(HB.A + 0.3, HTOP + 0.4, HB.A + 0.3)));
  // courtyard wall in front (Gus's final perch) + yard props
  const cWall = [];
  for (let x = -6; x < 11.5; x += 0.46) for (let c = 0; c < 8; c++) cWall.push({ p: [x + (c % 2) * 0.23, 0.09 + c * 0.17, GF.z], s: [0.42, 0.15, 0.5], c: MUD[Math.floor(rng(Math.round(x * 100) + c)() * MUD.length)] });
  const cWallM = inst(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), cWall);
  const tandir = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.9, 12), kit.mat(0xb98e62)); tandir.position.set(-4.4, 0.45, 4.8); tandir.castShadow = true; scene.add(tandir);
  // builders
  const topWorker = kit.person(scene, [0, 0, 0]), groundWorker = kit.person(scene, [0, 0, 0]);
  const flying = []; for (let n = 0; n < 6; n++) flying.push(kit.box(scene, [0.36, 0.1, 0.42], MUD[n % MUD.length], [0, 0, 0], { center: true, unique: true }));
  const pile = []; for (let n = 0; n < 30; n++) pile.push({ p: [-4.6 + (n % 5) * 0.42, 0.07 + Math.floor(n / 10) * 0.15, 3.2 + (Math.floor(n / 5) % 2) * 0.55], s: [0.36, 0.14, 0.5], c: MUD[n % MUD.length] });
  const pileM = inst(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), pile);
  // step-in arrows (S5)
  const arrowM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.45 });
  const stepArrows = [];
  for (let n = 0; n < 3; n++) { const rod = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0, { material: arrowM }); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 8), arrowM); scene.add(tip); stepArrows.push({ rod, tip }); }
  // ghost wooden frame (S6): pops in, then flies off
  const frameM = kit.mat(0x9a6b42, { unique: true, transparent: true, opacity: 0.85 });
  const frame = [];
  { const post = kit.box(scene, [0.22, HTOP - 0.4, 0.22], 0, [0, 0, -0.4], { material: frameM }); frame.push({ m: post, p0: post.position.clone(), v: V3(0, 7, -1), w: V3(1, 0, 1.5) });
    for (let n = 0; n < 9; n++) { const a = Math.PI / 2 + n / 8 * Math.PI, k = 4 + (n % 4) * 7, r = ringR(k) - 0.3;
      const m = kit.rod(scene, [0, ringY(k) + 1.2, -0.4], [Math.sin(a) * r, ringY(k), Math.cos(a) * r - 0.1], 0.09, 0, { material: frameM });
      frame.push({ m, p0: m.position.clone(), q0: m.quaternion.clone(), v: V3(Math.sin(a) * 3, 7 + (n % 3) * 1.5, Math.cos(a) * 2 + 3), w: V3(3 + n, 2, 4 - n) }); } }
  const xMark = new THREE.Group(); scene.add(xMark);
  for (const s of [1, -1]) { const b = kit.box(xMark, [3.2, 0.32, 0.12], 0, [0, 0, 0], { center: true, material: arrowM }); b.rotation.z = s * 0.785; }
  xMark.position.set(0, 3.2, 0.3);
  // dimension line (S7)
  const dimM = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.5 });
  const dimRod = kit.rod(scene, [-HB.A - 0.9, 0.05, 1.4], [-HB.A - 0.9, HTOP - 0.05, 1.4], 0.06, 0, { material: dimM });
  const dimCaps = [0.05, HTOP - 0.05].map(y => kit.box(scene, [0.6, 0.06, 0.06], 0, [-HB.A - 0.9, y, 1.4], { center: true, material: dimM }));
  // cap slab that is NOT used (S8)
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 14), kit.mat(0xb88a5c, { unique: true })); cap.castShadow = true; scene.add(cap);
  const skyDisc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 16), kit.mat(0xfff2c0, { unique: true, emissive: 0xffe9a0, emissiveIntensity: 0.7 })); skyDisc.rotation.x = -Math.PI / 2; skyDisc.position.y = HTOP + 0.005; scene.add(skyDisc);
  // air particles (S9-S10, S16)
  const NHOT = 150, hotM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), kit.mat(0xff7a2a, { unique: true, emissive: 0xff5a10, emissiveIntensity: 0.9 }), NHOT); hotM.frustumCulled = false; scene.add(hotM);
  const NCOOL = 90, coolM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 6, 4), kit.mat(0x5ab8ff, { unique: true, emissive: 0x2a7fd0, emissiveIntensity: 0.8 }), NCOOL); coolM.frustumCulled = false; scene.add(coolM);
  const rA = rng(77), hotP = [], coolP = [];
  for (let n = 0; n < NHOT; n++) hotP.push({ a: rA() * 6.28, r: 0.3 + rA() * 1.3, y0: 0.4 + rA() * 1.0, ph: rA(), z: -rA() });
  for (let n = 0; n < NCOOL; n++) coolP.push({ z: -0.05 - rA() * 0.5, y: 0.15 + rA() * 0.5, ph: rA(), x1: -0.8 + rA() * 1.4 });
  // wall heat (S11)
  const sunRays = [];
  for (let n = 0; n < 5; n++) { const p = [HB.A + 0.02, 0.3 + n * 0.32, -0.3 - n * 0.2]; sunRays.push(kit.rod(scene, [p[0] + 8, p[1] + 9, p[2] - 1], p, 0.07, 0, { material: rayM })); }
  const glowM = kit.mat(0xff6a20, { unique: true, transparent: true, opacity: 0.7, emissive: 0xff4a10, emissiveIntensity: 0.8 });
  const wallGlow = new THREE.Mesh(new THREE.BoxGeometry(1, HB.Hw - 0.1, 0.04), glowM); wallGlow.position.set(HB.A, HB.Hw / 2, 0.08); scene.add(wallGlow);
  const NSH = 70, sunHeat = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 4), kit.mat(0xffb040, { unique: true, emissive: 0xff8a10, emissiveIntensity: 0.9 }), NSH); sunHeat.frustumCulled = false; scene.add(sunHeat);
  const tDim = kit.rod(scene, [HB.A - HB.tw, HB.Hw + 0.25, 0.25], [HB.A, HB.Hw + 0.25, 0.25], 0.04, 0, { material: dimM });
  // thermometers (S12)
  const thermo = (x, z, color) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [0.12, 1.2, 0.12], 0x6b5a48, [0, 0, 0]);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.3, 12), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.55 })); tube.position.y = 1.95; g.add(tube);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), kit.mat(color, { emissive: color, emissiveIntensity: 0.4 })); bulb.position.y = 1.25; g.add(bulb);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1, 10), kit.mat(color, { emissive: color, emissiveIntensity: 0.4 })); fill.geometry.translate(0, 0.5, 0); fill.position.y = 1.3; g.add(fill);
    g.userData.fill = fill; return g;
  };
  const thOut = thermo(HB.A + 1.6, 0.9, 0xe8402f), thIn = thermo(0.9, -0.5, 0x3a8fe0);
  // archway dust (S13)
  const dust = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), kit.mat(0xd8c7a8, { unique: true, transparent: true, opacity: 0.6 })); m.visible = false; scene.add(m); dust.push({ m, a: n / 14 * 6.28, h: (n % 3) * 0.4 }); }
  const ARCH = { z: -1.0, w: 0.55, h: 1.45 };
  const archDust = V3(HB.A - HB.tw / 2, 0.8, ARCH.z);
  const n2Worker = kit.person(scene, [0, 0, 0]);
  // road traffic
  const trac = tractor(kit, scene), car1 = kit.car(scene, [0, 0, 0], 0xf2f0ea, 0), car2 = kit.car(scene, [0, 0, 0], 0x4f8fd6, Math.PI);
  // courtyard life near the hero (S18-S19)
  const yardPeople = [kit.person(scene, [0, 0, 0]), kit.person(scene, [0, 0, 0]), kit.person(scene, [0, 0, 0])];
  const yardGoats = [beast(kit, scene, 0x3b3430, 0.5), beast(kit, scene, 0xe8e0d4, 0.5), beast(kit, scene, 0x6b5a48, 0.5)];

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  let gusBody = null; gus.traverse(o => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.radius === 0.5) gusBody = o; });
  const bodyS0 = gusBody.scale.clone();
  const upB = kit.bubble(scene, 'Going up!', [0, 0, 0], 0.7); upB.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1); nextB.visible = false;

  // ---------------- HUD labels ----------------
  const L = (t, o = {}) => { const s = kit.label(scene, t, [0, 0, 0], 1, o); s.visible = false; return s; };
  const lbl = {
    notimber: L('NO TIMBER', { color: '#ffd34d' }), walls: L('MUD BRICK WALLS'), notrees: L('NO TREES', { color: '#ffd34d' }), oven: L('FLAT ROOF = OVEN', { color: '#ffb04d' }),
    bricks: L('BRICKS ONLY'), stepin: L('EACH RING STEPS IN', { color: '#ffd34d' }), corbel: L('CORBELLING'), noframe: L('NO FRAME NEEDED', { color: '#ffd34d' }),
    rings: L('30–40 RINGS'), five: L('UP TO 5 M INSIDE'), open: L('LEAVE IT OPEN', { color: '#ffd34d' }), hotout: L('HOT AIR OUT', { color: '#ffb04d' }),
    coolin: L('COOL AIR IN', { color: '#8cd0ff' }), chimney: L('CHIMNEY EFFECT'), thick: L('50–60 CM MUD WALL'), soak: L('SOAKS UP HEAT', { color: '#ffb04d' }),
    out35: L('OUTSIDE: 35°C+', { color: '#ffb04d' }), in25: L('INSIDE: 25–28°C', { color: '#8cd0ff' }), arch: L('KNOCK AN ARCH THROUGH'), row: L('ROOM TO ROOM'),
    ruins: L('BRICKS FROM OLD RUINS'), title: L('HARRAN BEEHIVE HOUSES'), sub: L('Turkey'),
  };

  // ---------------- timing anchors ----------------
  const tWalls0 = T0(4) + 0.05, tWalls1 = T0(4) + 1.1;
  const tR0 = T0(4) + 1.0, tR1 = T0(7) + D(7) * 0.55;                          // rings 0..NR-1 laid between these
  const ringKnots = [[tR0, 0], [T0(5), 8], [T0(6), 15], [T0(7), 22], [tR1, HB.NR]];
  const ringsAt = t => { if (t <= tR0) return 0; for (let i = 1; i < ringKnots.length; i++) { const [ta, ka] = ringKnots[i - 1], [tb, kb] = ringKnots[i]; if (t < tb) return lerp(ka, kb, (t - ta) / (tb - ta)); } return HB.NR; };
  const tFrameOut = at(/frame/i, T0(6), T0(6) + D(6) * 0.75);
  const tCap = T0(8) + 0.3, tCapOff = at(/sky/i, T0(8), T0(8) + 2.0);
  const tCool = T0(10);
  const tN2a = T0(13) + 0.1, tN2b = T0(13) + D(13) * 0.62, tArch = at(/archway/i, T0(13), T0(13) + D(13) * 0.7);
  const tGusLand = T0(16) + 0.9, tLift = at(/floats/i, T0(16), T0(16) + 2.4);
  const cutOn = t => isIn(t, T0(6), T0(7)) || isIn(t, T0(9), T0(14));
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * (sun.userData.k || 0), sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(18) - 0.1, 1.3); sun.userData.k = gk; setGolden(gk);
    const fx = t < T0(1) ? 55 : t < T0(4) ? NSITE.x : t >= T0(14) && t < T0(15) ? 10 : t >= T0(15) && t < T0(16) ? RUIN.x : t >= T0(17) && t < T0(18) ? 0 : 2;
    const fz = t < T0(1) ? 46 : t < T0(4) ? NSITE.z : t >= T0(14) && t < T0(15) ? -26 : t >= T0(15) && t < T0(16) ? RUIN.z : t >= T0(17) && t < T0(18) ? -40 : 0;
    focusSun(fx, fz);
    const cut = cutOn(t);

    // ---- yard
    yardWorkers.forEach(w => { w.p.rotation.x = 0.5 + Math.sin(t * 4 + w.ph) * 0.35; w.p.rotation.y = w.ph; w.p.position.y = Math.abs(Math.sin(t * 4 + w.ph)) * 0.05; });

    // ---- naive house (S1-S3)
    naive.visible = t < T0(4);
    if (naive.visible) {
      const tw0 = T0(1) + 0.1, tw1 = T0(1) + D(1) * 0.65;
      NB.wall.forEach((it, i) => {
        const ta = tw0 + nRank[i] / NB.wall.length * (tw1 - tw0);
        if (t < ta || (t >= T0(3) && it.side === 'pz')) { nWall.put(i, null, null, 0); return; }
        const k = prog(t, ta, 0.3, ease.out); tmpV.copy(it.pos); tmpV.y += (1 - k) * 1.2; nWall.put(i, tmpV, it.quat);
      });
      nWall.done();
      const gOn = isIn(t, T0(1) + D(1) * 0.6, T0(2) + D(2) * 0.55);
      ghostBeams.forEach((b, n) => { const k = prog(t, T0(1) + D(1) * 0.6 + n * 0.06, 0.35, ease.back); b.visible = gOn && k > 0.01 && !(t > T0(2) + 1.4 && Math.sin(t * 30 + n) > 0.2); b.scale.setScalar(Math.max(0.01, k)); b.position.y = HB.Hw + 0.6 + Math.sin(t * 3 + n) * 0.08; });
      ghostM.opacity = 0.35 + 0.15 * Math.sin(t * 6);
      const rk = t >= T0(3) ? prog(t, T0(3) + 0.1, 0.5, ease.back) : 0;
      flatRoof.visible = rk > 0.01; flatRoof.scale.set(1, Math.max(0.01, rk), 1);
      roofM.emissiveIntensity = t >= T0(3) ? 0.15 + 0.55 * prog(t, T0(3) + 0.6, 1.8) + 0.1 * Math.sin(t * 9) : 0;
      roofM.color.setHex(t >= T0(3) + 1.2 ? 0xc0603a : 0xb07a50);
      nRays.forEach((r, n) => kit.growRod(r, t >= T0(3) ? prog(t, T0(3) + 0.3 + n * 0.1, 0.4, ease.out) : 0));
      resident0.visible = t >= T0(3); resident0.rotation.z = Math.sin(t * 5) * 0.12; resident0.rotation.y = t * 0.8;
      for (let n = 0; n < 80; n++) {
        const show = t >= T0(3) + 1.0, u = ((t * 0.6 + n / 80) % 1), x = -1.8 + (n % 9) * 0.45, z = -1.6 + Math.floor(n / 9) * 0.38;
        sclV.setScalar(show ? 1 - u * 0.5 : 0); mtx.compose(tmpV.set(x, HB.Hw - 0.1 - u * 1.4, z), q0, sclV); heatM.setMatrixAt(n, mtx);
      }
      heatM.instanceMatrix.needsUpdate = true;
    }
    // empty cart arriving (S2)
    { const on2 = isIn(t, T0(1) + D(1) * 0.6, T0(3)); const x = NSITE.x + 16 - 2.4 * (t - T0(2)); [eCart, eDonkey, eFarmer].forEach(o => (o.visible = on2));
      eCart.position.set(x, 0, NSITE.z + 5.5); eCart.rotation.y = Math.PI; eCart.userData.roll(2.4 * t);
      eDonkey.position.set(x - 3.2, 0, NSITE.z + 5.5); eDonkey.rotation.y = Math.PI; eDonkey.userData.walk(t);
      eFarmer.position.set(x - 1.0, Math.abs(Math.sin(t * 7)) * 0.06, NSITE.z + 6.7); eFarmer.rotation.z = t > T0(2) + 1.8 ? Math.sin(t * 6) * 0.15 : 0; }

    // ---- hero house
    const heroOn = t >= T0(4);
    hero.visible = heroOn;
    const kr = ringsAt(t);
    HBk.wall.forEach((it, i) => {
      const ta = tWalls0 + hwRank[i] / HBk.wall.length * (tWalls1 - tWalls0);
      const arch = t >= tArch && it.side === 'px' && Math.abs(it.s - ARCH.z) < ARCH.w && it.pos.y < ARCH.h;
      if (!heroOn || t < ta || arch || (cut && it.pos.z > 0.05)) { hWall.put(i, null, null, 0); return; }
      const k = prog(t, ta, 0.3, ease.out); if (k >= 1) { hWall.put(i); return; }
      tmpV.copy(it.pos); tmpV.y += (1 - k) * 1.5; hWall.put(i, tmpV, it.quat);
    });
    HBk.ring.forEach((it, i) => {
      const kk = it.course + it.j / it.n;
      if (!heroOn || kr < kk || (cut && it.pos.z > 0.05)) { hRing.put(i, null, null, 0); return; }
      const k = clamp((kr - kk) / 1.2); if (k >= 1) { hRing.put(i); return; }
      tmpV.copy(it.pos); tmpV.y += (1 - ease.out(k)) * 0.9; tmpV.x *= 1 + (1 - k) * 0.25; tmpV.z *= 1 + (1 - k) * 0.25; hRing.put(i, tmpV, it.quat);
    });
    hWall.done(); hRing.done();
    floorG.visible = heroOn;
    const inside = isIn(t, T0(9), T0(14));
    [rug, jar, ...cushions].forEach(o => (o.visible = inside || t >= T0(14)));
    resident.visible = inside; fan.rotation.z = Math.sin(t * 9) * 0.5; resident.rotation.y = 0.3 + Math.sin(t * 0.8) * 0.2;
    // builders (S4-S8, not during the cutaway)
    const bOn = heroOn && t < T0(8) + 0.2 && !cut && kr > 0.5;
    topWorker.visible = bOn; groundWorker.visible = bOn && t < T0(8);
    const kc = Math.max(0, Math.min(HB.NR - 3, kr - 2.5)), wth = 0.9;
    const wr = ringR(kc) + ringRad(kc) / 2 + 0.25;
    topWorker.position.set(Math.sin(wth) * wr, ringY(kc), Math.cos(wth) * wr); topWorker.rotation.set(0, wth + Math.PI, Math.sin(t * 5) * 0.15);
    const gwP = V3(Math.sin(wth) * 6.2, 0, Math.cos(wth) * 6.2);
    groundWorker.position.copy(gwP); groundWorker.lookAt(0, 0, 0); groundWorker.position.y = Math.abs(Math.sin(t * 6)) * 0.05;
    flying.forEach((b, n) => {
      const u = (t * 0.9 + n / flying.length) % 1; b.visible = bOn && t < T0(8);
      tmpV.copy(gwP).setY(1.4).lerp(topWorker.position.clone().add(V3(0, 1.3, 0)), u); tmpV.y += Math.sin(u * Math.PI) * 2.2;
      b.position.copy(tmpV); b.rotation.set(u * 6, n, u * 4);
    });
    pileM.visible = heroOn && t < T0(9);
    // step-in arrows (S5)
    stepArrows.forEach((a, n) => {
      const k = isIn(t, T0(5) + 0.4, T0(6)) ? prog(t, T0(5) + 0.4 + n * 0.25, 0.35, ease.out) : 0;
      const kk = Math.max(0, Math.floor(kr) - 1 - n * 2), th = wth + 1.25, r1 = ringR(kk) - ringRad(kk) / 2, y = ringY(kk) + HB.hr + 0.12;
      const A = [Math.sin(th) * (r1 + 0.9), y, Math.cos(th) * (r1 + 0.9)], B = [Math.sin(th) * (r1 + 0.18), y, Math.cos(th) * (r1 + 0.18)];
      a.rod.position.set(...A); a.rod.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(B[0] - A[0], 0, B[2] - A[2]).normalize()); a.rod.userData.len = 0.72; kit.growRod(a.rod, k);
      a.tip.visible = k > 0.95; a.tip.position.set(...B); a.tip.quaternion.copy(a.rod.quaternion);
    });
    // ghost frame (S6)
    { const tIn = T0(6) + 0.15, onF = isIn(t, tIn, tFrameOut + 1.6);
      frame.forEach((c, n) => { c.m.visible = onF; if (!onF) return;
        const k = prog(t, tIn + n * 0.05, 0.35, ease.back), lt = Math.max(0, t - tFrameOut);
        c.m.position.copy(c.p0).addScaledVector(c.v, lt).add(V3(0, -4.9 * lt * lt, 0));
        c.m.rotation.set(c.w.x * lt, c.w.y * lt, c.w.z * lt);
        if (c.q0) { c.m.quaternion.multiplyQuaternions(c.q0, c.m.quaternion); c.m.scale.set(k, c.m.userData.len * k, k); } else c.m.scale.setScalar(Math.max(0.001, k)); });
      const xk = isIn(t, tFrameOut - 0.35, tFrameOut + 0.5) ? prog(t, tFrameOut - 0.35, 0.25, ease.back) : 0; xMark.visible = xk > 0.01; xMark.scale.setScalar(Math.max(0.01, xk)); }
    // dimension line (S7)
    { const k = isIn(t, T0(7) + 0.4, T0(8)) ? prog(t, T0(7) + 0.4, 1.2, ease.out) : 0; kit.growRod(dimRod, k); dimCaps[0].visible = k > 0.01; dimCaps[1].visible = k > 0.98; }
    // cap slab tried, then flipped away (S8)
    { const onC = isIn(t, tCap, T0(9)); cap.visible = onC;
      const kd = prog(t, tCap, 0.6, ease.out), ko = prog(t, tCapOff, 0.9, ease.in);
      cap.position.set(ko * 2.5, HTOP + 1.6 - 1.35 * kd + 0.3 * Math.sin(ko * Math.PI) - ko * ko * 4.5, ko * 1.2); cap.rotation.set(ko * 2.5, 0, -ko * 3); }
    skyDisc.visible = heroOn && kr >= HB.NR - 0.01 && !cut && t < T0(9) + 0.01;
    // air flow (S9-S10 cutaway, S16 above the hole)
    const hotOn = isIn(t, T0(9), T0(11)) || isIn(t, T0(16), T0(17)), coolOn = isIn(t, tCool, T0(11));
    hotP.forEach((p, n) => {
      const u = (t * 0.32 + p.ph) % 1;
      let pos;
      if (isIn(t, T0(16), T0(17))) { const v = (t * 0.5 + p.ph) % 1; pos = V3(Math.sin(p.a) * (0.12 + v * 1.4 * p.r), HTOP + v * 5.5, Math.cos(p.a) * (0.12 + v * 1.4 * p.r) - 0.6 - v); }
      else if (u < 0.78) { const v = u / 0.78, rr = p.r * (1 - v) + 0.08, y = p.y0 + (HTOP - 0.1 - p.y0) * Math.pow(v, 0.9); pos = V3(Math.sin(p.a) * rr, y, Math.min(-0.05, Math.cos(p.a) * rr * 0.5 - 0.2)); }
      else { const v = (u - 0.78) / 0.22; pos = V3(Math.sin(p.a) * v * 0.8, HTOP + v * 2.4, Math.cos(p.a) * v * 0.8 - 0.2); }
      const fade = isIn(t, T0(16), T0(17)) ? 1 - ((t * 0.5 + p.ph) % 1) : u < 0.78 ? 1 : 1 - (u - 0.78) / 0.22;
      sclV.setScalar(hotOn && !(isIn(t, T0(16), T0(17)) && n % 3) ? 0.5 + 0.6 * fade : 0); mtx.compose(pos, q0, sclV); hotM.setMatrixAt(n, mtx);
    });
    hotM.instanceMatrix.needsUpdate = true;
    coolP.forEach((p, n) => {
      const u = (t * 0.28 + p.ph) % 1, x = lerp(-6.0, p.x1, u);
      sclV.setScalar(coolOn ? prog(t, tCool, 0.6) * (u > 0.85 ? (1 - u) / 0.15 : 1) : 0); mtx.compose(tmpV.set(x, p.y + (u > 0.6 ? (u - 0.6) * 1.5 : 0), p.z), q0, sclV); coolM.setMatrixAt(n, mtx);
    });
    coolM.instanceMatrix.needsUpdate = true;
    // wall heat (S11) and thermometers (S12)
    const wOn = isIn(t, T0(11), T0(12));
    sunRays.forEach((r, n) => kit.growRod(r, isIn(t, T0(11), T0(13)) ? prog(t, T0(11) + 0.2 + n * 0.1, 0.45, ease.out) : 0));
    { const k = prog(t, T0(11) + 0.7, 2.2, ease.out); wallGlow.visible = isIn(t, T0(11), T0(13)) && k > 0.01; const w = HB.tw * (0.15 + 0.5 * k); wallGlow.scale.x = w; wallGlow.position.x = HB.A - w / 2; glowM.opacity = 0.55 + 0.25 * Math.sin(t * 7); }
    for (let n = 0; n < NSH; n++) {
      const r = n % 5, u = (t * 0.7 + n / NSH * 3) % 1, a = V3(HB.A + 0.02 + 8, 0.3 + r * 0.32 + 9, -0.3 - r * 0.2 - 1), b = V3(HB.A + 0.02, 0.3 + r * 0.32, -0.3 - r * 0.2);
      tmpV.copy(a).lerp(b, u); sclV.setScalar(wOn && t > T0(11) + 0.6 ? 1 : 0); mtx.compose(tmpV, q0, sclV); sunHeat.setMatrixAt(n, mtx);
    }
    sunHeat.instanceMatrix.needsUpdate = true;
    kit.growRod(tDim, wOn ? prog(t, T0(11) + 1.2, 0.5, ease.out) : 0);
    const thOn = isIn(t, T0(12), T0(13));
    thOut.visible = thIn.visible = thOn;
    thOut.userData.fill.scale.y = 0.15 + 1.05 * prog(t, T0(12) + 0.3, 1.4, ease.out) + 0.03 * Math.sin(t * 6);
    thIn.userData.fill.scale.y = 0.15 + 0.55 * prog(t, T0(12) + 1.6, 1.4, ease.out);
    // the dome next door (S13 on)
    const n2On = t >= T0(13);
    n2.visible = n2On;
    if (n2On) {
      const kn = clamp((t - tN2a) / (tN2b - tN2a)) * (HB.NR + 8) - 8;   // walls during first part (kn<0), then rings
      NBk.wall.forEach((it, i) => { const show = kn > -8 + it.course * 0.8 && !(cut && it.pos.z > 0.05); n2Wall.put(i, null, null, show ? 1 : 0); });
      NBk.ring.forEach((it, i) => { const kk = it.course + it.j / it.n; n2Ring.put(i, null, null, kn >= kk && !(cut && it.pos.z > 0.05) ? 1 : 0); });
      n2Wall.done(); n2Ring.done();
    }
    n2Worker.visible = isIn(t, T0(13), T0(14)); n2Worker.position.set(N2.x + 0.4, 0.06, -1.2); n2Worker.rotation.y = -Math.PI / 2; n2Worker.rotation.z = t > tArch - 0.6 && t < tArch ? -0.3 * Math.sin((t - tArch) * 12) : 0;
    dust.forEach(d => { const k = clamp((t - tArch) / 1.4); d.m.visible = isIn(t, tArch, T0(14)) && k < 1; const r = 0.3 + k * 1.6; d.m.position.copy(archDust).add(V3(Math.sin(d.a) * r * 0.5, d.h + k * 0.9, Math.cos(d.a) * r)); d.m.scale.setScalar(0.5 + k * 1.5); d.m.material.opacity = 0.65 * (1 - k); });

    // ---- village from S13
    village.visible = t >= T0(13);
    if (village.visible) {
      walkers.forEach(w => { const x = -115 + ((((w.x0 + 115) + w.v * t) % 230) + 230) % 230; w.g.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.06, w.z); w.g.rotation.y = w.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
      goats.forEach((g, n) => { g.g.position.set(g.x0 + 1.1 * (t - T0(14)), 0, g.z); g.g.userData.walk(t + n); });
    }
    // ---- ruins (S15)
    ruin.visible = t < T0(4) || isIn(t, T0(15), T0(16)) || t >= T0(17);
    [rCart, rDonkey, rPicker, rPicker2].forEach(o => (o.visible = isIn(t, T0(15), T0(16))));
    rDonkey.userData.walk(t * 0.3); rPicker.position.set(RUIN.x - 3, 0, RUIN.z + 7.5); rPicker.rotation.x = 0.4 + Math.sin(t * 5) * 0.3;
    rPicker2.position.set(RUIN.x + 2, 0, RUIN.z + 8); rPicker2.rotation.x = 0.4 + Math.sin(t * 5 + 2) * 0.3;
    hops.forEach(h => {
      const lt = t - T0(15) - 0.3 - h.ph * (D(15) - 1.2); h.m.visible = isIn(t, T0(15), T0(16)) && lt > 0;
      const k = clamp(lt / 0.7); tmpV.copy(h.from).lerp(h.to, ease.inOut(k)); tmpV.y += Math.sin(k * Math.PI) * 2.2; h.m.position.copy(tmpV); h.m.rotation.set(k * 5, h.ph * 6, k * 3);
    });
    // ---- road traffic + courtyard life
    { const x = -60 + 4.2 * t; trac.position.set(((x + 200) % 400) - 200, 0, ROADZ - 1.3); trac.userData.roll(4.2 * t);
      car1.position.set(((140 - 11 * t) % 400 + 400) % 400 - 200, 0, ROADZ + 1.4); car1.rotation.y = Math.PI;
      car2.position.set(((9 * t + 50) % 400 + 400) % 400 - 200, 0, ROADZ - 1.4); car2.rotation.y = 0; }
    yardPeople.forEach((p, n) => { p.position.set(-3 + n * 4.2 + Math.sin(t * 0.7 + n) * 2.2, Math.abs(Math.sin(t * 7 + n)) * 0.05, 4.6 + n * 0.6); p.rotation.y = Math.cos(t * 0.7 + n) > 0 ? Math.PI / 2 : -Math.PI / 2; p.visible = t >= T0(4); });
    yardGoats.forEach((g, n) => { g.position.set(-9 + ((t * 0.9 + n * 2.6) % 7.5), 0, 5.6 - n * 0.6); g.rotation.y = 0; g.userData.walk(t + n); g.visible = t >= T0(13); });

    // ---- Gus: balloon gag (S16) and final (S19)
    let gusOn = false;
    gusBody.scale.copy(bodyS0);
    if (isIn(t, T0(16), T0(17))) {
      gusOn = true; gus.scale.setScalar(0.8);
      const kl = prog(t, T0(16), tGusLand - T0(16), ease.out), puff = prog(t, tLift - 0.5, 0.8, ease.back), lift = Math.max(0, t - tLift);
      gusBody.scale.set(bodyS0.x * (1 + 0.3 * puff), bodyS0.y * (1 + 0.5 * puff), bodyS0.z * (1 + 0.55 * puff));
      gus.position.set(-0.45 + (1 - kl) * -5, HTOP + (1 - kl) * 3 + lift * 0.95 + (lift > 0 ? Math.sin(lift * 3) * 0.08 : 0), 0.0 + (1 - kl) * 4);
      gus.rotation.set(0, 0.5 + (lift > 0 ? Math.sin(lift * 2) * 0.25 : 0), lift > 0 ? Math.sin(lift * 2.6) * 0.12 : 0);
      gus.userData.flap(t, kl < 0.98);
      if (lift > 0) gus.children.forEach(c => { if (c.userData.side) c.rotation.x = 0.9 * c.userData.side; });
    }
    upB.visible = false;
    if (isIn(t, tLift + 0.3, T0(17))) { upB.position.copy(gus.position).add(V3(0.6, 1.6, 0.3)); pop(upB, t, tLift + 0.3); }
    if (t >= T0(19)) gusOn = true;
    gus.visible = gusOn;

    // ---- HUD labels (top ny 0.7 / bottom ny -0.7, clear of the caption band)
    const TOP = 0.72, BOT = -0.72, H1 = 0.08;
    hudPop(lbl.notimber, t, 1.2, T0(1), 0, TOP, H1);
    hudPop(lbl.walls, t, T0(1) + 0.5, T0(2), 0, TOP, H1);
    hudPop(lbl.notrees, t, at(/trees/i, T0(2), T0(2) + 1.0), T0(3), 0, TOP, H1);
    hudPop(lbl.oven, t, at(/cook/i, T0(3), T0(3) + 2.2) - 0.3, T0(4), 0, TOP, H1);
    hudPop(lbl.bricks, t, at(/bricks/i, T0(4), T0(4) + 1.6), T0(5), 0, TOP, H1);
    hudPop(lbl.stepin, t, T0(5) + 0.5, T0(6), 0, TOP, H1);
    hudPop(lbl.corbel, t, T0(6) + 0.2, T0(7), 0, TOP, H1);
    hudPop(lbl.noframe, t, tFrameOut - 0.2, T0(7), 0, BOT, H1);
    hudPop(lbl.rings, t, at(/thirty|30/i, T0(7), T0(7) + 0.3), T0(8), 0, TOP, H1);
    hudPop(lbl.five, t, at(/five|^5/i, T0(7), T0(7) + 2.6), T0(8), 0, BOT, H1);
    hudPop(lbl.open, t, at(/hole/i, T0(8), T0(8) + 1.4), T0(9), 0, TOP, H1);
    hudPop(lbl.hotout, t, at(/hot/i, T0(9), T0(9) + 1.0), T0(11), 0, TOP, H1);
    hudPop(lbl.coolin, t, at(/cooler/i, T0(10), T0(10) + 0.2), T0(11), 0, BOT, H1);
    hudPop(lbl.soak, t, T0(11) + 0.8, T0(12), 0, TOP, H1);
    hudPop(lbl.thick, t, at(/fifty|50/i, T0(11), T0(11) + 1.5), T0(12), 0, BOT, H1);
    hudPop(lbl.out35, t, at(/thirty|35/i, T0(12), T0(12) + 1.0), T0(13), 0, TOP, H1);
    hudPop(lbl.in25, t, at(/twenty|25/i, T0(12), T0(12) + 2.4), T0(13), 0, BOT, H1);
    hudPop(lbl.arch, t, tArch, T0(14), 0, TOP, H1);
    hudPop(lbl.row, t, T0(14) + 0.6, T0(15), 0, TOP, H1);
    hudPop(lbl.ruins, t, at(/ruins/i, T0(15), T0(15) + 2.0), T0(16), 0, TOP, H1);
    hudPop(lbl.title, t, T0(18) + 0.5, T0(19), 0, TOP, 0.085);
    hudPop(lbl.sub, t, T0(18) + 1.0, T0(19), 0, BOT, 0.07);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: fast low run across the brick-drying yard
  dir.follow(0, (t, u) => { const x = lerp(18, 66, u), z = 47 + 5 * Math.sin(u * 2.2); return { pos: [x, 1.05 + 0.5 * u, z], look: [x + 5.5, 0.1, z - 3.2 + 2 * u] }; });
  // S1-S2 naive walls rise, then pull back over the empty, treeless plain
  dir.follow(T0(1), (t, u) => {
    const k1 = clamp((t - T0(1)) / D(1)), k2 = clamp((t - T0(2)) / (T0(3) - T0(2)));
    const a = lerp(0.9, 0.2, k1) - 0.9 * ease.inOut(k2), r = lerp(10, 8, k1) + 9 * ease.inOut(k2), h = lerp(3.5, 4.5, k1) + 4 * ease.inOut(k2);
    return { pos: [NSITE.x + Math.sin(a) * r, h, NSITE.z + Math.cos(a) * r], look: [NSITE.x + 3 * k2, 1.3 + 0.6 * k1, NSITE.z + 2 * k2] };
  });
  // S3 roof bakes: open front, camera slides in low
  dir.add({ t0: T0(3), from: { pos: [NSITE.x + 5.5, 3.4, NSITE.z + 9.5], look: [NSITE.x, 1.3, NSITE.z] }, to: { pos: [NSITE.x - 2.0, 2.3, NSITE.z + 6.0], look: [NSITE.x + 0.2, 1.4, NSITE.z] }, ease: ease.linear, push: 0, drift: 0 });
  // S4 walls + first rings
  dir.add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 11, radius2: 8.5, height: 2.6, height2: 4.2, a0: 1.6, a1: 0.55, lookY: 1.8 }, ease: ease.linear, push: 0, drift: 0 });
  // S5 close on the climbing rings with the builder
  dir.follow(T0(5), (t, u) => { const kc = Math.max(0, ringsAt(t) - 2.5), y = ringY(kc), a = 0.9 + 1.25 + lerp(0.55, 0.15, u), r = 4.6 - 0.6 * u;
    return { pos: [Math.sin(a) * r, y + 1.7, Math.cos(a) * r], look: [Math.sin(2.15) * ringR(kc) * 0.8, y + 0.2, Math.cos(2.15) * ringR(kc) * 0.8] }; });
  // S6 cutaway: rings hold themselves, frame thrown away
  dir.add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 9.5, radius2: 8.0, height: 3.0, height2: 4.6, a0: -0.45, a1: 0.35, lookY: 2.8 }, ease: ease.linear, push: 0, drift: 0 });
  // S7-S8 rise up the cone to the open top
  dir.follow(T0(7), (t, u) => { const a = lerp(-0.85, 0.25, u), r = lerp(10.5, 4.0, ease.inOut(u)), h = lerp(2.2, HTOP + 2.6, ease.inOut(u));
    return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [0, lerp(2.6, HTOP + 0.2, ease.inOut(u)), 0] }; });
  // S9-S10 cutaway: hot air up and out, cool air in through the door
  dir.follow(T0(9), (t, u) => { const a = lerp(0.95, -0.75, u), r = lerp(8.4, 6.8, u), h = lerp(4.8, 3.0, u);
    return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [lerp(0.2, -0.8, u), lerp(3.4, 2.2, u), -0.6] }; });
  // S11-S12 thick wall section, then thermometers
  dir.follow(T0(11), (t, u) => { const k = ease.inOut(clamp((t - T0(12)) / 1.2)), k1 = clamp((t - T0(11)) / D(11));
    const a1 = lerp(1.3, 0.25, k1), r1 = lerp(3.9, 3.0, k1);
    const p1 = V3(HB.A - 0.25 + Math.sin(a1) * r1, lerp(2.4, 1.7, k1), Math.cos(a1) * r1), p2 = V3(1.4 + 1.4 * u, 2.6, 6.8 - 0.9 * u);
    const l1 = V3(HB.A - 0.2, 1.0, 0), l2 = V3(1.7, 1.4, -0.2);
    const p = p1.lerp(p2, k), l = l1.lerp(l2, k); return { pos: [p.x, p.y, p.z], look: [l.x, l.y, l.z] }; });
  // S13 dome next door + archway
  dir.follow(T0(13), (t, u) => ({ pos: [lerp(-3.2, -2.0, u), lerp(3.6, 2.6, u), lerp(6.4, 4.4, u)], look: [lerp(3.0, 2.4, u), lerp(2.0, 1.0, u), -1.2] }));
  // S14 track along a village lane
  dir.follow(T0(14), (t, u) => { const x = lerp(-38, -14, u); return { pos: [x, 2.3, -26.25 + 0.6], look: [x + 9, 2.0, -26.25 - 3.2] }; });
  // S15 the ruins: bricks hop onto the cart
  dir.add({ t0: T0(15), orbit: { center: [RUIN.x - 1, 0, RUIN.z + 6], radius: 17, radius2: 12, height: 5.5, height2: 3.6, a0: 0.55, a1: -0.25, lookY: 2.2 }, ease: ease.linear, push: 0, drift: 0 });
  // S16 Gus on the top hole, floats up
  dir.follow(T0(16), (t, u) => { const gy = gus.position.y; const a = lerp(0.85, 0.45, u); const r = lerp(5.6, 4.6, u);
    return { pos: [Math.sin(a) * r - 0.3, gy + 1.3, Math.cos(a) * r], look: [-0.4, gy + 0.55, 0] }; });
  // S17 grand finale flyover
  dir.follow(T0(17), (t, u) => { const k = ease.inOut(u); const p = V3(-70, 18, 24).lerp(V3(34, 30, -8), k), l = V3(-25, 0, -30).lerp(V3(10, 0, -55), k); return { pos: [p.x, p.y, p.z], look: [l.x, l.y, l.z] }; });
  // S18 golden-hour reveal
  dir.add({ t0: T0(18), orbit: { center: [2.4, 0, -6], radius: 30, radius2: 22, height: 10, height2: 6.5, a0: 0.55, a1: 0.05, lookY: 2.2 }, ease: ease.linear, push: 0, drift: 0 });
  // S19 Gus on the courtyard wall: Gus placed at a fixed screen spot, camera dollies toward him
  const FOVR = 25 * Math.PI / 180, GNX = -0.16, GNY = -0.44;
  const finalCam = u => {
    const d = lerp(14.6, 13.4, u), yaw = lerp(0.62, 0.12, u), pitch = -0.26;
    const f = V3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    const right = V3(Math.cos(yaw), 0, -Math.sin(yaw)), up = right.clone().cross(f).normalize();
    const v = f.clone().addScaledVector(right, GNX * Math.tan(FOVR)).addScaledVector(up, GNY * Math.tan(FOVR));
    const gc = GF.clone().add(V3(0, 0.74 * 1.4, 0));
    const pos = gc.clone().addScaledVector(v, -d / v.length() * 1.0);
    return { pos, look: pos.clone().add(f.multiplyScalar(10)), right, f: f.clone().normalize(), yaw };
  };
  dir.follow(T0(19), (t, u) => { const c = finalCam(u); return { pos: [c.pos.x, c.pos.y, c.pos.z], look: [c.look.x, c.look.y, c.look.z] }; });
  on(t => {
    if (t < T0(19)) { nextB.visible = false; return; }
    const u = clamp((t - T0(19)) / (timing.duration - T0(19))), c = finalCam(u), lt = t - T0(19);
    gus.scale.setScalar(1.4);
    gus.position.copy(GF); gus.position.y += Math.abs(Math.sin(lt * 4.5)) * 0.04;
    const toward = V3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), beak = c.right.clone().multiplyScalar(Math.cos(1.0)).addScaledVector(toward, Math.sin(1.0));
    gus.rotation.set(0, Math.atan2(-beak.z, beak.x) + Math.sin(lt * 2.2) * 0.08, 0);
    gus.userData.flap(t, false); const ruff = Math.max(0, Math.sin(lt * 5.5)) * 0.35; gus.children.forEach(c => { if (c.userData.side) c.rotation.x = (0.15 + ruff) * c.userData.side; });
    hud(camera, nextB, GNX + 0.21, GNY + 0.02, 0.105, t < T0(19) + 0.25 ? 0 : prog(t, T0(19) + 0.25, 0.4, ease.back));
  });

  // punch-zooms on punchlines and numbers
  dir.punch([at(/never/i, T0(2)), at(/cook/i, T0(3)), T0(4) + 0.3, tFrameOut, at(/thirty|30/i, T0(7)), at(/five|^5/i, T0(7) + 1), tCapOff, at(/fifty|50/i, T0(11)), at(/thirty|35/i, T0(12)), at(/twenty|25/i, T0(12)), tArch, tLift, T0(18) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // camera self-checks: inside a solid, below ground, or view to the subject blocked by the village
  const bad = [], blocked = [];
  for (let t = 0; t < timing.duration; t += 0.2) {
    updaters.forEach(f => f(t)); dir.apply(t); const p = camera.position;
    if (p.y < 0.6) bad.push(`${t.toFixed(1)} ground`);
    for (const b of solids) if (b.containsPoint(p)) { bad.push(`${t.toFixed(1)} solid`); break; }
    if (t >= T0(13)) {
      village.updateMatrixWorld(true);
      const f = V3(0, 0, -1).applyQuaternion(camera.quaternion);
      const look = p.clone().addScaledVector(f, 6);
      if (!kit.isClear(blockers, [p.x, p.y, p.z], [look.x, look.y, look.z], 0.5)) blocked.push(t.toFixed(1));
    }
  }
  // final-shot Gus framing report (fractions of frame: width, body-centre y from top, head-top y from top)
  { const rep = [], pv = new THREE.Vector3();
    for (const t of [T0(19) + 0.1, T0(19) + 1.5, timing.duration - 0.05]) {
      updaters.forEach(f => f(t)); dir.apply(t); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { pv.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(camera); x0 = Math.min(x0, pv.x); x1 = Math.max(x1, pv.x); y0 = Math.min(y0, pv.y); y1 = Math.max(y1, pv.y); } });
      const hp = gus.localToWorld(V3(0.68, 1.47, 0)).project(camera);
      rep.push(`t${t.toFixed(1)} w=${((x1 - x0) / 2).toFixed(2)} x=[${((x0 + 1) / 2).toFixed(2)},${((x1 + 1) / 2).toFixed(2)}] cy=${(1 - ((y0 + y1) / 2 + 1) / 2).toFixed(2)} top=${(1 - (y1 + 1) / 2).toFixed(2)} bot=${(1 - (y0 + 1) / 2).toFixed(2)} head=${(1 - (hp.y + 1) / 2).toFixed(2)}`);
    }
    console.error('gus final: ' + rep.join(' | ')); }
  if (bad.length) console.error('camera clearance warnings: ' + bad.join(', '));
  if (blocked.length) console.error('view blocked at: ' + blocked.join(', '));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.2, T0(1) + 0.5, T0(2) + 1.0, T0(3) + 1.0, T0(4) + 1.4, T0(5) + 0.5, T0(7) + 0.5, T0(8) + 1.0, T0(9) + 0.6, T0(10) + 0.3, T0(11) + 0.8, T0(12) + 0.6, T0(14) + 0.6, T0(15) + 1.0, tLift + 0.3, T0(18) + 0.5, T0(19) + 0.25]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tArch + 0.05, type: 'thud' }, { t: tFrameOut + 0.6, type: 'thud' }, { t: tCapOff + 0.9, type: 'thud' }, { t: T0(4), type: 'ding' }, { t: tLift, type: 'ding' });

  console.error(`harran: hero ${HBk.wall.length}+${HBk.ring.length} bricks, village ${vBase.length} domes, yard ${yardB.length} bricks`);
  return { director: dir, update: t => { dir.apply(t); updaters.forEach(f => f(t)); }, sfx };
}
