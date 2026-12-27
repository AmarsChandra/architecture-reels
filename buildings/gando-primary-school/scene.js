// Gando Primary School — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, hutTexture, brickTexture, thatchTexture, strawTexture, tileU, hut, granary, baobab, acacia, donkeyCart, bike, instCrowd } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();

  // ---------------- materials ----------------
  const hutTex = [0, 1, 2, 3, 4, 5].map(hutTexture);
  const hutMats = hutTex.map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
  const thTex = thatchTexture(); thTex.repeat.set(3, 1);
  const thatchMat = new THREE.MeshStandardMaterial({ map: thTex, roughness: 0.95 });
  const strawMat = new THREE.MeshStandardMaterial({ map: strawTexture(), roughness: 0.95 });
  const bTex = brickTexture();
  const roomMats = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.92, emissive: 0xffb347, emissiveIntensity: 0 }));
  const brickMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.92 });
  const ceilMat = kit.mat(0xb9825a, { roughness: 0.95 });
  const tinMat = kit.mat(0xc3c9ce, { metalness: 0.55, roughness: 0.4, unique: true, emissive: 0xff3a10, emissiveIntensity: 0 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc8ced3, metalness: 0.5, roughness: 0.42, side: THREE.DoubleSide });
  const steelMat = kit.mat(0x4f565d, { metalness: 0.5, roughness: 0.5 });
  const concreteMat = kit.mat(0xa9a59c);
  const shutterMat = kit.mat(0x5d7f9c, { metalness: 0.3, roughness: 0.6 });
  const mudMat = kit.mat(0x8f5f3c, { unique: true });

  // ---------------- world: Sahel village on red laterite ----------------
  kit.plane(scene, [3000, 3000], 0xc68f5e, [0, 0, 0]);
  kit.plane(scene, [70, 46], 0xd4a676, [0, 0.02, 6]);                       // school yard
  kit.plane(scene, [3000, 8], 0xb0764a, [0, 0.03, 34]);                      // dirt road
  kit.plane(scene, [200, 4.5], 0xb98052, [-205, 0.03, 0]);                   // hook alley
  const rv = rng(31);
  const huts = [];
  const free = (x, z) => !(Math.abs(x) < 52 && z > -40 && z < 30) && Math.abs(z - 34) > 6 && !(x < -95 && x > -310 && Math.abs(z) < 3.6) && Math.hypot(x + 100, z) > 13;
  const compound = (cx, cz, seed) => {
    const r = rng(seed), n = 3 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + r(), rr = 4 + r() * 2.5, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      if (!free(x, z)) continue;
      const h = hut(kit, scene, [x, z], 1.6 + r() * 0.9, hutMats[Math.floor(r() * 6)], thatchMat, 0.9 + r() * 0.25); h.rotation.y = r() * 6.28; huts.push(h);
    }
    if (r() < 0.6 && free(cx, cz)) granary(kit, scene, [cx + (r() - 0.5) * 2, cz + (r() - 0.5) * 2], thatchMat);
    if (r() < 0.7) { const fx = cx + (r() - 0.5) * 6, fz = cz + 7.5; if (free(fx, fz)) { const f = kit.box(scene, [7, 1.6, 0.15], 0, [fx, 0, fz], { material: strawMat }); f.rotation.y = r() * 0.6; } }
  };
  let seed = 100;
  for (let x = -310; x < 310; x += 25) for (let z = -140; z < 125; z += 25) { if (rv() < 0.7) compound(x + (rv() - 0.5) * 7, z + (rv() - 0.5) * 7, seed++); }
  // the alley: dense huts and straw fences either side
  for (let x = -305; x < -112; x += 4.2) for (const sd of [1, -1]) {
    if (rv() < 0.62) { const h = hut(kit, scene, [x + rv() * 1.5, sd * (5.2 + rv() * 1.6)], 1.7 + rv() * 0.6, hutMats[Math.floor(rv() * 6)], thatchMat, 1); h.rotation.y = rv() * 6.28; }
    else { const f = kit.box(scene, [4.2, 1.7, 0.15], 0, [x + 2, 0, sd * 3.2], { material: strawMat }); }
  }
  const tr = rng(5);
  for (let i = 0; i < 26; i++) { const x = -320 + tr() * 640, z = -140 + tr() * 270; if (free(x, z)) baobab(kit, scene, [x, z], 0.9 + tr() * 0.6); }
  for (let i = 0; i < 160; i++) { const x = -320 + tr() * 640, z = -140 + tr() * 270; if (free(x, z)) acacia(kit, scene, [x, z], 0.9 + tr() * 0.7); }
  baobab(kit, scene, [-44, -30], 1.3); acacia(kit, scene, [40, -34], 1.2); acacia(kit, scene, [-50, 22], 1.1); baobab(kit, scene, [50, 20], 1.1);
  // millet stalks along the alley (instanced, sway)
  const MIL = [];
  for (let x = -315; x < -112; x += 0.4) for (const sd of [1, -1]) if (tr() < 0.7) MIL.push({ x: x + tr() * 0.4, z: sd * (2.25 + tr() * 0.7), h: 1.4 + tr() * 1.1, ph: tr() * 6 });
  const milMesh = inst(scene, new THREE.BoxGeometry(0.05, 1, 0.05).translate(0, 0.5, 0), kit.mat(0xb9a14e), MIL.length, false);
  const milHead = inst(scene, new THREE.SphereGeometry(0.09, 6, 4), kit.mat(0x8d6a33), MIL.length, false);
  const setMillet = t => { MIL.forEach((m, n) => { const sw = Math.sin(t * 2.1 + m.ph) * 0.12; dm.position.set(m.x, 0, m.z); dm.rotation.set(sw, 0, sw * 0.6); dm.scale.set(1, m.h, 1); dm.updateMatrix(); milMesh.setMatrixAt(n, dm.matrix); dm.position.set(m.x + sw * 0.6 * -m.h, m.h, m.z + sw * m.h); dm.scale.set(1, 2.2, 1); dm.rotation.set(0, 0, 0); dm.updateMatrix(); milHead.setMatrixAt(n, dm.matrix); }); milMesh.instanceMatrix.needsUpdate = true; milHead.instanceMatrix.needsUpdate = true; };
  setMillet(0);
  // alley people + goats + kids running
  const alley = [];
  for (let n = 0; n < 50; n++) { const kid = n % 3 === 0; alley.push({ p: kit.person(scene, [0, 0, 0], kid ? 0.6 : 0.95), x0: -300 + n * 3.0 + rv() * 2, z: (n % 2 ? 1 : -1) * (1.35 + rv() * 0.5), v: kid ? 3.2 : -1.1, kid, jar: null }); }
  alley.forEach((a, n) => { if (!a.kid && n % 2) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), kit.mat(0xb8643a)); j.position.y = 1.95; a.p.add(j); } });
  const goats = [];
  for (let n = 0; n < 8; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.8, 0.4, 0.3], 0xeae2d2, [0, 0.4, 0]); kit.box(g, [0.25, 0.25, 0.22], 0x3a2e24, [0.48, 0.75, 0]); for (const [dx, dz] of [[0.3, 0.1], [0.3, -0.1], [-0.3, 0.1], [-0.3, -0.1]]) kit.box(g, [0.07, 0.4, 0.07], 0x3a2e24, [dx, 0, dz]); goats.push({ g, x0: -290 + n * 22, z: (n % 2 ? 1.6 : -1.7) }); }
  // road traffic
  const traffic = [];
  for (let n = 0; n < 16; n++) {
    const kind = n % 4, g = kind === 0 ? donkeyCart(kit, scene) : kind === 3 ? kit.person(scene, [0, 0, 0]) : bike(kit, scene, P.cars[n % 7]);
    traffic.push({ g, v: (n % 2 ? 1 : -1) * (kind === 0 ? 1.6 : kind === 3 ? 1.2 : 4 + (n % 3)), x0: n * 41, z: 34 + (n % 2 ? -2 : 2) });
  }
  on(t => traffic.forEach(c => { const x = -330 + (((c.x0 + c.v * t) % 660) + 660) % 660; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));

  // ---------------- S1-S2 naive mud house with a tin roof ----------------
  const NV = V3(-100, 0, 0);
  const naive = new THREE.Group(); naive.position.copy(NV); scene.add(naive);
  const nWalls = [];
  for (const [w, d, x, z] of [[6, 0.35, 0, 2.4], [6, 0.35, 0, -2.4], [0.35, 4.8, 2.9, 0], [0.35, 4.8, -2.9, 0]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0, z); naive.add(piv);
    const m = kit.box(piv, [w, 2.7, d], 0, [0, 0, 0], { material: mudMat });
    nWalls.push({ piv, m, out: V3(Math.sign(x), 0, Math.sign(z)) });
  }
  const nDoor = kit.box(naive, [0.9, 1.7, 0.1], 0x3b2a1e, [0.8, 0, 2.6]);
  const nRoof = new THREE.Group(); naive.add(nRoof);
  kit.box(nRoof, [6.8, 0.08, 5.6], 0, [0, 0, 0], { material: tinMat });
  for (let k = 0; k < 14; k++) kit.box(nRoof, [0.06, 0.06, 5.6], 0, [-3.25 + k * 0.5, 0.06, 0], { material: tinMat });
  nRoof.rotation.x = 0.06;
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 32), kit.mat(0x5a3720, { roughness: 0.25 })); puddle.rotation.x = -Math.PI / 2; puddle.position.set(NV.x, 0.05, NV.z); scene.add(puddle);

  // ---------------- tin-roof shed (S3 oven, S14 comparison) ----------------
  const TS = V3(-36, 0, 17);
  const shed = new THREE.Group(); shed.position.copy(TS); scene.add(shed);
  kit.box(shed, [7, 2.8, 0.3], 0, [0, 0, -2.6], { material: mudMat });
  kit.box(shed, [0.3, 2.8, 5.5], 0, [-3.4, 0, 0], { material: mudMat });
  kit.box(shed, [0.3, 2.8, 5.5], 0, [3.4, 0, 0], { material: mudMat });
  const shedFront = [kit.box(shed, [2.2, 2.8, 0.3], 0, [-2.4, 0, 2.6], { material: mudMat }), kit.box(shed, [2.2, 2.8, 0.3], 0, [2.4, 0, 2.6], { material: mudMat }), kit.box(shed, [2.6, 0.7, 0.3], 0, [0, 2.1, 2.6], { material: mudMat })];
  const shedRoof = new THREE.Group(); shedRoof.position.y = 2.85; shed.add(shedRoof);
  kit.box(shedRoof, [7.6, 0.08, 6.2], 0, [0, 0, 0], { material: tinMat });
  for (let k = 0; k < 15; k++) kit.box(shedRoof, [0.06, 0.06, 6.2], 0, [-3.6 + k * 0.52, 0.06, 0], { material: tinMat });
  const shedKids = [], fans = [];
  for (let k = 0; k < 8; k++) {
    const x = -2.4 + (k % 4) * 1.6, z = -1.2 + Math.floor(k / 4) * 1.5;
    kit.box(shed, [1.2, 0.45, 0.4], 0x8a6a48, [x, 0, z + 0.45]);
    const p = kit.person(shed, [x, 0, z], 0.62); shedKids.push(p);
    const f = kit.box(shed, [0.28, 0.3, 0.03], 0xf2efe6, [x + 0.25, 1.05, z + 0.25]); fans.push(f);
  }
  const heatWaves = [];
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.18, 8, 1), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0.6, side: THREE.DoubleSide, fog: false, depthWrite: false })); scene.add(m); heatWaves.push({ m, x: TS.x - 3 + (n % 5) * 1.5, z: TS.z - 2 + Math.floor(n / 5) * 2, ph: n * 0.23 }); }
  // thermometers (S14)
  const thermo = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [0.12, 0.9, 0.12], 0x6b5440, [0, 0, 0]);
    kit.box(g, [0.75, 3.0, 0.12], 0xf4f1ea, [0, 0.9, 0]);
    for (let k = 0; k < 9; k++) kit.box(g, [0.22, 0.03, 0.03], 0x333333, [-0.2, 1.3 + k * 0.28, 0.07]);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), kit.mat(0xe8402f)); bulb.position.set(0.12, 1.15, 0.1); g.add(bulb);
    const fluid = kit.box(g, [0.1, 1, 0.05], 0xe8402f, [0.12, 0, 0.1]); fluid.geometry.translate(0, 0.5, 0); fluid.position.y = 1.15;
    g.userData.fluid = fluid; g.visible = false; return g;
  };
  const thA = thermo(TS.x + 4.6, TS.z + 3.2), thB = thermo(-21.5, 8.2);
  const lblTin = kit.label(scene, 'BARE TIN', [TS.x + 4.6, 0.35, TS.z + 3.5], 0.5), lblGando = kit.label(scene, 'DOUBLE ROOF', [-21.5, 0.35, 8.5], 0.5);

  const playKids = []; for (let n = 0; n < 12; n++) playKids.push(kit.person(scene, [0, 0, 0], 0.6));
  on(t => playKids.forEach((p, n) => { const on14 = t >= T0(14) - 0.05 && t < T0(15); p.visible = on14; if (!on14) return; const a = t * (1.6 + (n % 3) * 0.3) + n * 0.52, r = 1.6 + (n % 4) * 0.7; p.position.set(-26.5 + Math.cos(a) * r * 1.6, Math.abs(Math.sin(t * 9 + n)) * 0.12, 21 + Math.sin(a) * r); }));
  // ---------------- brick workshop (S4-S5) ----------------
  const WK = V3(30, 0, 22);
  const clay = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.7, 12), kit.mat(0x9c5a34)); clay.position.set(WK.x - 3.2, 0.85, WK.z - 0.5); clay.castShadow = true; scene.add(clay);
  const sack = new THREE.Group(); sack.position.set(WK.x - 0.2, 1.25, WK.z + 1.0); scene.add(sack);
  kit.box(sack, [0.55, 0.85, 0.32], 0xe9e6df, [0, -0.42, 0]); kit.box(sack, [0.57, 0.12, 0.34], 0x8a9096, [0, -0.1, 0]);
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.85, 0.7, 16, 1, true), kit.mat(0x5a6168, { metalness: 0.4 })); tub.material.side = THREE.DoubleSide; tub.position.set(WK.x - 0.6, 0.35, WK.z); scene.add(tub);
  const mix = new THREE.Group(); mix.position.set(WK.x - 0.6, 0.55, WK.z); scene.add(mix);
  for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), kit.mat(k % 3 ? 0xa0623a : 0xb08e72)); b.position.set(Math.cos(k * 0.7) * 0.55 * (k % 2 ? 1 : 0.5), 0.05, Math.sin(k * 0.7) * 0.55 * (k % 2 ? 1 : 0.5)); mix.add(b); }
  const mixer = kit.person(scene, [WK.x - 0.6, 0, WK.z - 1.35]);
  const hoe = kit.rod(scene, [0, 0, 0], [0, 1.6, 0], 0.035, 0x6b5440); hoe.visible = true;
  const shoveler = kit.person(scene, [WK.x - 2.0, 0, WK.z + 0.9]);
  const shovel = kit.rod(scene, [0, 0, 0], [0, 1.4, 0], 0.03, 0x6b5440);
  const clumps = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), kit.mat(0x9c5a34)); scene.add(m); clumps.push(m); }
  const dust = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0xc9cbcc)); scene.add(m); dust.push(m); }
  // hand press
  const PR = V3(WK.x + 3.2, 0, WK.z + 0.2);
  const press = new THREE.Group(); press.position.copy(PR); scene.add(press);
  kit.box(press, [1.4, 0.15, 0.9], 0x3f6a8a, [0, 0, 0]);
  for (const [x, z] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) kit.box(press, [0.1, 0.9, 0.1], 0x3f6a8a, [x, 0.15, z]);
  kit.box(press, [0.7, 0.35, 0.6], 0x2f5470, [0, 0.75, 0]);
  const lever = new THREE.Group(); lever.position.set(-0.2, 1.1, 0); press.add(lever);
  kit.box(lever, [2.4, 0.08, 0.08], 0x2a2f34, [-1.1, 0, 0]);
  const pressers = [kit.person(press, [-2.0, 0, 0.45]), kit.person(press, [-2.0, 0, -0.45])];
  const pallet = V3(PR.x + 1.8, 0, PR.z);
  kit.box(scene, [1.6, 0.12, 1.1], 0x8a6a48, [pallet.x, 0, pallet.z]);
  const pBricks = []; for (let n = 0; n < 24; n++) { const b = kit.box(scene, [0.3, 0.14, 0.15], 0, [0, 0, 0], { material: brickMat }); pBricks.push(b); }
  const eject = kit.box(scene, [0.3, 0.14, 0.15], 0, [0, 0, 0], { material: brickMat });
  // chain of villagers passing bricks toward the school
  const chainA = V3(PR.x + 1.6, 0, PR.z - 1.6), chainB = V3(6, 0, 5.6);
  const chain = []; for (let n = 0; n < 9; n++) { const k = n / 8; chain.push(kit.person(scene, [lerp(chainA.x, chainB.x, k) + (n % 2 ? 0.5 : -0.5), 0, lerp(chainA.z, chainB.z, k)])); }
  const flyBricks = []; for (let n = 0; n < 10; n++) flyBricks.push(kit.box(scene, [0.3, 0.14, 0.15], 0, [0, 0, 0], { material: brickMat }));
  // leftover stack where Gus perches at the end
  const GP = V3(7.5, 0, 11.5);
  const stack = kit.box(scene, [1.3, 1.05, 0.9], 0, [GP.x, 0, GP.z], { material: brickMat }); tileU(stack.geometry, 2.2);
  const stack2 = kit.box(scene, [0.9, 0.7, 0.9], 0, [GP.x - 1.4, 0, GP.z - 0.4], { material: brickMat });

  // ---------------- the school ----------------
  const ROOMX = [-13, 0, 13], WH = 0.3, NC = 11, PL = 0.4, WALL_T = 0.4;
  const WTOP = PL + NC * WH;                       // 3.7
  const school = new THREE.Group(); scene.add(school);
  kit.box(school, [36, PL, 8.4], 0, [0, 0, 0], { material: concreteMat });   // plinth / terraces floor
  const courses = [];                             // {m, c, room, front}
  const shutters = [];
  const openingsLong = [[-2.6, 1.3], [0, 1.3], [2.6, 1.3]];
  const segs = (L, ops) => { const out = []; let a = -L / 2; ops.slice().sort((p, q) => p[0] - q[0]).forEach(([c, w]) => { if (c - w / 2 > a) out.push([a, c - w / 2]); a = c + w / 2; }); if (a < L / 2) out.push([a, L / 2]); return out; };
  ROOMX.forEach((cx, ri) => {
    const walls = [
      { L: 8.4, pos: [cx, 3.5], rot: 0, front: true, win: true },
      { L: 8.4, pos: [cx, -3.5], rot: 0, front: false, win: true },
      { L: 6.6, pos: [cx - 4.0, 0], rot: Math.PI / 2, front: false, win: false },
      { L: 6.6, pos: [cx + 4.0, 0], rot: Math.PI / 2, front: false, win: false, door: true },
    ];
    walls.forEach(w => {
      for (let c = 0; c < NC; c++) {
        let ops = [];
        if (w.win && c >= 3 && c <= 6) ops = openingsLong;
        if (w.door && c <= 6) ops = [[1.6, 1.1]];
        segs(w.L, ops).forEach(([a, b]) => {
          const len = b - a, geo = tileU(new THREE.BoxGeometry(len, WH, WALL_T), len / 0.6, (c % 2) * 0.5 + a / 0.6);
          const m = new THREE.Mesh(geo, roomMats[ri]); m.castShadow = m.receiveShadow = true;
          const lx = (a + b) / 2;
          m.position.set(w.pos[0] + Math.cos(w.rot) * lx, PL + c * WH + WH / 2, w.pos[1] - Math.sin(w.rot) * lx);
          m.rotation.y = w.rot; school.add(m);
          courses.push({ m, c, room: ri, front: w.front });
        });
      }
      if (w.win) openingsLong.forEach(([c0, ww]) => {
        for (const s of [1, -1]) {
          const piv = new THREE.Group(); piv.position.set(w.pos[0] + c0 + s * ww / 2, PL + 3 * WH, w.pos[1] + Math.sign(w.pos[1]) * 0.22); school.add(piv);
          const leaf = kit.box(piv, [ww / 2, 1.2, 0.05], 0, [s * ww / 4, 0, 0], { material: shutterMat });
          piv.rotation.y = s * Math.sign(w.pos[1]) * -1.25; shutters.push({ piv, room: ri, front: w.front });
        }
      });
    });
  });
  // door leaves
  ROOMX.forEach(cx => { const d = kit.box(school, [0.05, 2.1, 1.0], 0, [cx + 4.25, PL, 1.6 + 0.5], { material: shutterMat }); d.rotation.y = 0.9; });
  // interiors: desks, benches, kids, blackboard
  const desks = new THREE.Group(); school.add(desks);
  const classKids = [];
  ROOMX.forEach((cx, ri) => {
    kit.box(desks, [0.1, 1.2, 2.6], 0x2f4a3a, [cx - 3.75, PL + 1.0, 0]);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
      const x = cx - 1.9 + row * 1.5, z = -2.1 + col * 2.1;
      kit.box(desks, [0.45, 0.75, 1.5], 0x7a5a3a, [x - 0.15, PL, z]);
      kit.box(desks, [0.3, 0.42, 1.5], 0x6a4c30, [x + 0.45, PL, z]);
      for (const dz of [-0.4, 0.4]) { const p = kit.person(school, [x + 0.45, PL + 0.05, z + dz], 0.62); classKids.push({ p, ri, ph: x * 1.3 + z }); }
    }
    kit.person(school, [cx - 3.0, PL, -1.4], 1.0);
  });
  // concrete beams + clay-brick ceiling (instanced, with gaps)
  const CY = WTOP;                                  // beams sit on the wall tops
  const beams = [];
  ROOMX.forEach(cx => [-3, -1, 1, 3].forEach(dx => beams.push(kit.box(school, [0.25, 0.22, 7.4], 0, [cx + dx, CY, 0], { material: concreteMat }))));
  const CB = [];
  ROOMX.forEach((cx, ri) => { let n = 0; for (let ix = 0; ix < 13; ix++) for (let iz = 0; iz < 23; iz++) { n++; if ((ix * 7 + iz * 3) % 5 === 0) continue; CB.push({ x: cx - 3.95 + ix * 0.62 + 0.25, z: -3.6 + iz * 0.32 + 0.14, ri, ord: ri * 0.12 + (ix / 13) * 0.75 + (iz / 23) * 0.13 }); } });
  const holes = [];
  ROOMX.forEach(cx => { for (let ix = 0; ix < 13; ix++) for (let iz = 0; iz < 23; iz++) if ((ix * 7 + iz * 3) % 5 === 0) holes.push({ x: cx - 3.95 + ix * 0.62 + 0.25, z: -3.6 + iz * 0.32 + 0.14 }); });
  const ceilY = CY + 0.22;
  const ceilMesh = inst(school, new THREE.BoxGeometry(0.56, 0.14, 0.28), ceilMat, CB.length);
  const setCeil = t => {
    CB.forEach((b, n) => {
      const ta = T0(7) + 0.25 + b.ord * (D(7) - 0.9), k = t < T0(7) ? 0 : prog(t, ta, 0.4, ease.out);
      dm.position.set(b.x, ceilY + 0.07 + (1 - k) * 2.5, b.z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(k < 0.01 ? 1e-4 : 1); dm.updateMatrix(); ceilMesh.setMatrixAt(n, dm.matrix);
    });
    ceilMesh.instanceMatrix.needsUpdate = true;
  };
  setCeil(0); let ceilState = 'anim';
  // roof: light steel trusses + corrugated sheet, all in a group that can grow its overhang (S12)
  const roofG = new THREE.Group(); roofG.position.y = 0; school.add(roofG);
  const RZ = 6.6, RX = 20.5, EY = 4.75, RY = 6.0;
  const trusses = [];
  for (let k = 0; k < 16; k++) {
    const x = -19.5 + k * 2.6, g = new THREE.Group(); g.position.set(x, ceilY + 0.15, 0); roofG.add(g);
    const yb = 0, eave = EY - (ceilY + 0.15), ridge = RY - (ceilY + 0.15) - 0.12;
    const rods = [[[0, yb, -RZ + 0.3], [0, yb, RZ - 0.3]], [[0, yb, -RZ + 0.3], [0, eave, -RZ]], [[0, yb, RZ - 0.3], [0, eave, RZ]], [[0, eave, -RZ], [0, ridge, 0]], [[0, eave, RZ], [0, ridge, 0]]];
    for (const zz of [1.6, 3.3, 5.0]) for (const s of [1, -1]) { const yy = ridge - (ridge - eave) * zz / RZ; rods.push([[0, yb, s * zz], [0, yy, s * zz]]); rods.push([[0, yb, s * zz], [0, ridge - (ridge - eave) * (zz - 1.6) / RZ, s * (zz - 1.6)]]); }
    rods.forEach(([a, b]) => kit.rod(g, a, b, 0.032, 0, { material: steelMat, shadow: true }));
    trusses.push(g);
  }
  const sheetGeo = side => {
    const NX = 520, pos = [], idx = [];
    for (let i = 0; i <= NX; i++) { const x = -RX + (2 * RX) * i / NX, cy = 0.05 * Math.sin(i * Math.PI / 2); pos.push(x, RY + cy, 0, x, EY + cy, side * RZ); if (i < NX) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.NX = NX; return g;
  };
  const sheets = [1, -1].map(s => { const m = new THREE.Mesh(sheetGeo(s), roofMat); m.castShadow = m.receiveShadow = true; roofG.add(m); return m; });
  const ridgeCap = kit.box(roofG, [2 * RX, 0.1, 0.5], 0x9aa2a8, [0, RY - 0.02, 0]);
  // ghost "two roofs" (S6)
  const ghostMat1 = new THREE.MeshBasicMaterial({ color: 0xff9a55, transparent: true, opacity: 0.75, depthWrite: false });
  const ghostMat2 = new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide });
  const ghostCeil = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 7.6), ghostMat1); school.add(ghostCeil);
  const ghostRoof = new THREE.Mesh(sheetGeo(1), ghostMat2), ghostRoof2 = new THREE.Mesh(sheetGeo(-1), ghostMat2); school.add(ghostRoof, ghostRoof2);
  // roof workers (S8)
  const roofWorkers = []; for (let n = 0; n < 8; n++) roofWorkers.push(kit.person(school, [-17 + n * 4.7, ceilY + 0.14, (n % 2 ? 1.2 : -1.6)], 0.95));
  const wallWorkers = []; for (let n = 0; n < 6; n++) wallWorkers.push(kit.person(scene, [ROOMX[n % 3] + (n < 3 ? -2 : 2), 0, n < 3 ? 5.2 : -5.4]));

  // airflow (S9-S10): hot puffs rise through the ceiling holes, breeze streaks run through the roof gap, cool air enters low
  const NP = 90, puffs = [];
  const puffMesh = inst(school, new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff7a3d, transparent: true, opacity: 0.75, fog: false, depthWrite: false }), NP, false);
  const hr = rng(44);
  for (let n = 0; n < NP; n++) { const h = holes[Math.floor(hr() * holes.length)]; puffs.push({ h, ph: hr(), v: 0.55 + hr() * 0.3 }); }
  const NS = 60, streaks = [];
  const streakMesh = inst(school, new THREE.BoxGeometry(2.4, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false }), NS, false);
  for (let n = 0; n < NS; n++) streaks.push({ y: ceilY + 0.45 + (n % 5) * 0.22, z: -3.8 + ((n * 7) % 23) * 0.34, ph: hr(), v: 7 + hr() * 4 });
  const NCOOL = 110, cool = [];
  const coolMesh = inst(school, new THREE.BoxGeometry(0.06, 0.06, 1.6), new THREE.MeshBasicMaterial({ color: 0x8fd6ff, transparent: true, opacity: 0.9, fog: false }), NCOOL, false);
  for (let n = 0; n < NCOOL; n++) { const r = Math.floor(hr() * 3), o = openingsLong[n % 3]; cool.push({ x: ROOMX[r] + o[0] + (hr() - 0.5) * 1.0, y: PL + 1.0 + hr() * 1.1, ph: hr(), v: 5 + hr() * 3 }); }
  const setAir = (t, hot, brz, cl, onlyRoom = -1) => {
    puffs.forEach((p, n) => {
      const ok = hot > 0 && (onlyRoom < 0 || Math.abs(p.h.x - ROOMX[onlyRoom]) < 4.5);
      const s = (t * p.v * 0.45 + p.ph) % 1, y = PL + 1.6 + s * 2.6, drift = s > 0.62 ? (s - 0.62) * 9 : 0;
      dm.position.set(p.h.x + drift, y, p.h.z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(ok ? (0.6 + s * 0.8) * hot * (s > 0.92 ? (1 - s) * 12 : 1) : 1e-4); dm.updateMatrix(); puffMesh.setMatrixAt(n, dm.matrix);
    });
    puffMesh.instanceMatrix.needsUpdate = true;
    streaks.forEach((s, n) => { const x = -24 + ((t * s.v / 48 + s.ph) % 1) * 48; dm.position.set(x, s.y + Math.sin(x * 0.4 + n) * 0.05, s.z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(brz > 0 ? brz : 1e-4); dm.updateMatrix(); streakMesh.setMatrixAt(n, dm.matrix); });
    streakMesh.instanceMatrix.needsUpdate = true;
    cool.forEach((c, n) => { const z = -6 + ((t * c.v / 12 + c.ph) % 1) * 12; dm.position.set(c.x, c.y, z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(cl > 0 ? cl : 1e-4); dm.updateMatrix(); coolMesh.setMatrixAt(n, dm.matrix); });
    coolMesh.instanceMatrix.needsUpdate = true;
  };
  setAir(0, 0, 0, 0);

  // rain (S2 at the naive house, S11-S12 at the school)
  const NR = 1400, rainMesh = inst(scene, new THREE.BoxGeometry(0.06, 0.9, 0.06), new THREE.MeshBasicMaterial({ color: 0xf2f7fb, transparent: true, opacity: 0.85, fog: false }), NR, false);
  const RD = []; const rr = rng(21); for (let n = 0; n < NR; n++) RD.push({ x: rr(), z: rr(), ph: rr(), v: 0.9 + rr() * 0.3 });
  const setRain = (t, cx, cz, w, d, slant, blockFn) => {
    RD.forEach((r, n) => {
      const H = 14, fall = (t * 15 * r.v + r.ph * H) % H, y = H - fall;
      const x = cx + (r.x - 0.5) * w, z = cz + (r.z - 0.5) * d - slant * (y - 0);
      const hidden = blockFn && blockFn(x, y, z);
      dm.position.set(x, y, z); dm.rotation.set(slant ? -Math.atan(slant) : 0, 0, 0); dm.scale.setScalar(hidden ? 1e-4 : 1); dm.updateMatrix(); rainMesh.setMatrixAt(n, dm.matrix);
    });
    rainMesh.instanceMatrix.needsUpdate = true;
  };
  rainMesh.visible = false;
  const wetMat = new THREE.MeshBasicMaterial({ color: 0x3a2210, transparent: true, opacity: 0, depthWrite: false });
  const wet = ROOMX.map(cx => { const m = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 3.2), wetMat); m.position.set(cx, PL + 1.6, 3.72); school.add(m); return m; });
  const splashes = []; for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 4, 16), new THREE.MeshBasicMaterial({ color: 0xe9eef2, transparent: true, fog: false })); m.rotation.x = Math.PI / 2; scene.add(m); splashes.push({ m, x: -17 + (n % 15) * 2.4 + rr(), ph: rr(), row: Math.floor(n / 15) }); }

  // yard crowd (instanced kids) and villagers
  const NK = 300, kids = instCrowd(kit, scene, NK);
  const KD = []; const kr = rng(88);
  for (let n = 0; n < NK; n++) KD.push({ x0: -30 + kr() * 60, z0: 8 + kr() * 16, ph: kr() * 6, sp: 0.6 + kr() * 0.8, s: 0.55 + kr() * 0.12, arr: n < 120 ? 0 : 1, rx: kr(), rz: kr() });
  const villagers = []; for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, 0, 0], 1); villagers.push({ p, a: n / 26 * Math.PI * 2, r: 9 + (n % 3) * 2.0, v: (n % 2 ? 1 : -1) * 0.25 }); if (n % 2) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), kit.mat(0xb8643a)); j.position.y = 1.95; p.add(j); } else kit.box(p, [0.32, 0.15, 0.16], 0, [0, 1.75, 0], { material: brickMat }); }

  // extensions that pop up as the school grows (S16)
  const exts = [];
  const extBlock = (x, z, len, rot) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    kit.box(g, [len, 0.4, 7.6], 0, [0, 0, 0], { material: concreteMat });
    const w = kit.box(g, [len - 2, 3.3, 6.6], 0, [0, 0.4, 0], { material: brickMat }); tileU(w.geometry, len / 0.6);
    for (let k = 0; k < Math.floor(len / 3); k++) for (const s of [1, -1]) kit.box(g, [1.1, 1.2, 0.06], 0, [-len / 2 + 2 + k * 3, 1.3, s * 3.33], { material: shutterMat });
    const r = new THREE.Mesh(new THREE.BoxGeometry(len + 4, 0.12, 11), roofMat); r.position.y = 5.0; r.castShadow = true; g.add(r);
    for (let k = 0; k <= len / 3; k++) kit.box(g, [0.08, 1.1, 0.08], 0, [-len / 2 + k * 3, 3.75, 0], { material: steelMat });
    exts.push(g); return g;
  };
  extBlock(0, -26, 30, 0); extBlock(42, -4, 22, Math.PI / 2); extBlock(-40, -14, 14, 0.4);
  exts.forEach(g => (g.visible = false));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const crest = new THREE.Group(); crest.position.set(0.62, 1.38, 0); gus.add(crest);
  const crestFs = []; for (let k = 0; k < 6; k++) { const piv = new THREE.Group(); piv.position.set(-0.2 + k * 0.08, 0, 0); crest.add(piv); const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.05), kit.mat(k % 2 ? 0xff6b3d : 0xffb03a)); f.position.y = 0.25; piv.add(f); crestFs.push(piv); }
  const GUS10 = V3(0, ceilY + 0.14, 2.9);

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    hot: lab('40°C'), mud: lab('MUD + TIN'), wash: lab('WASHING AWAY', { color: '#ff9a7a' }), oven: lab('OVEN!', { color: '#ff7a4a' }),
    mix: lab('CLAY + A LITTLE CEMENT'), press: lab('PRESSED BY HAND'), two: lab('TWO ROOFS'), ceil: lab('CLAY CEILING WITH GAPS'),
    steel: lab('LIGHT STEEL FRAME'), hotout: lab('HOT AIR OUT', { color: '#ffb27a' }), storm: lab('STORM!', { color: '#bfe3ff' }), over: lab('BIG OVERHANG'),
    breeze: lab('CROSS BREEZE', { color: '#bfe9ff' }), cooler: lab('UP TO 6° COOLER', { color: '#9fe3ff' }), k120: lab('3 CLASSROOMS · 120 KIDS'), k300: lab('300+ KIDS'),
    title: lab('GANDO PRIMARY SCHOOL'), sub: lab('Gando · Burkina Faso'),
  };
  const B = { hair: kit.bubble(scene, 'New look!', [0, 0, 0], 3), phew: kit.bubble(scene, 'So hot…', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));
  // screen-space sun with rays (S0, S3)
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xffd34d, fog: false })); scene.add(sunDisc);
  const sunRays = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 5), new THREE.MeshBasicMaterial({ color: 0xffc23a, fog: false, side: THREE.DoubleSide })); scene.add(m); sunRays.push(m); }

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + (sun.position.x - sun.target.position.x - 120) * 0, sun.position.y, z + 140); };
  const station = t => t < T0(1) ? [-200, 0] : t < T0(3) ? [NV.x, NV.z] : [0, 0];
  const iCourse = c => T0(5) + 0.2 + (c / NC) * (D(5) + 0.4);
  const trussT = k => T0(8) + 0.15 + (k / 15) * 1.5;
  const sheetT0 = T0(8) + 1.9;
  const overT = T0(12) + 0.25;
  const walls0 = T0(5);

  let skyTex = null; const stormCol = new THREE.Color(), skyCol = new THREE.Color(P.skyHorizon), stormDark = new THREE.Color(0x6f7a86);
  on(t => {
    const [sx, sz] = station(t); sun.target.position.set(sx, 0, sz);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(prog(t, T0(17) - 0.3, 1.4));
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    sun.position.set(sx + 120 + 120 * prog(t, T0(17) - 0.3, 1.4), sun.position.y, sz + 140);
    const storm = t >= T0(11) && t < T0(13) ? 1 - prog(t, T1(12) - 0.4, 0.5) : 0;
    if (t < T0(17) - 0.3) {
      if (storm > 0.01) { scene.background = stormCol.copy(skyCol).lerp(stormDark, storm); scene.fog.color.copy(scene.background); }
      else { scene.background = skyTex; scene.fog.color.set(P.skyHorizon); }
    }
    const flash = t > T0(11) + 1.2 && t < T0(11) + 1.45 ? 1 : 0;
    hemi.intensity = (1.5 - 0.5 * prog(t, T0(17) - 0.3, 1.4)) * (1 - 0.45 * storm) + flash * 1.5;
    sun.intensity = 2.6 * (1 - 0.6 * storm) + flash * 2;

    // alley life (hook)
    if (t < T0(1) + 0.2) {
      setMillet(t);
      alley.forEach((a, n) => { a.p.position.set(a.x0 + a.v * t, a.kid ? Math.abs(Math.sin(t * 10 + n)) * 0.12 : 0, a.z); });
      goats.forEach((g, n) => { g.g.position.set(g.x0 + Math.sin(t * 0.8 + n) * 1.2, 0, g.z); g.g.rotation.y = Math.sin(t * 0.8 + n) > 0 ? 0 : Math.PI; });
    }

    // S1-S2 naive house
    const nk = prog(t, T0(1) + 0.15, 0.7, ease.back), rk = prog(t, T0(1) + 1.1, 0.55, ease.in);
    const slump = prog(t, T0(2) + 0.7, D(2) - 0.9, ease.inOut);
    nWalls.forEach((w, i) => { w.piv.scale.set(1 + 0.9 * slump, Math.max(0.01, nk * (1 - 0.8 * slump)), 1 + 0.9 * slump); w.piv.rotation.set(w.out.z * 0.35 * slump, 0, -w.out.x * 0.35 * slump); w.piv.visible = t >= T0(1) && t < T0(3); });
    nDoor.visible = t >= T0(1) + 0.5 && t < T0(2) + 1.5; nDoor.scale.y = Math.max(0.01, 1 - slump);
    nRoof.visible = t >= T0(1) + 1.1 && t < T0(3);
    nRoof.position.set(0, 2.7 * Math.max(0.01, 1 - 0.8 * slump) + 0.05 + 12 * (1 - rk) + (rk >= 1 ? Math.max(0, Math.sin((t - T0(1) - 1.65) * 14)) * 0.12 * (1 - prog(t, T0(1) + 1.65, 0.6)) : 0), 0);
    nRoof.rotation.z = 0.08 * slump; nRoof.rotation.x = 0.06 + 0.1 * slump;
    puddle.visible = t >= T0(2) && t < T0(3); puddle.scale.setScalar(3 + 5 * slump);

    // rain
    const rainNV = t >= T0(2) && t < T0(3), rainSc = t >= T0(11) && t < T0(13);
    rainMesh.visible = rainNV || rainSc;
    if (rainNV) setRain(t, NV.x, NV.z, 17, 17, 0.12, null);
    if (rainSc) {
      const ov = prog(t, overT, 1.2, ease.out);
      const ez = lerp(4.25, RZ, ov), ex = lerp(18.3, RX, ov);
      setRain(t, 0, 3, 46, 20, 0.42, (x, y, z) => Math.abs(x) < ex && z < ez && z > -ez && y < EY + 0.6 && y > PL);
    }
    wetMat.opacity = t >= T0(11) && t < T0(13) ? 0.6 * prog(t, T0(11) + 0.4, 2.0) * (1 - prog(t, overT + 0.6, 1.6)) : 0;
    splashes.forEach(s => { const k = (t * 1.6 + s.ph) % 1, ov = prog(t, overT, 1.2, ease.out); s.m.visible = rainSc; s.m.position.set(s.x, 0.45, lerp(3.9, RZ + 0.5, ov) + s.row * 0.9); s.m.scale.setScalar(0.15 + k * 0.7); s.m.material.opacity = 1 - k; });

    // S3 / S14 the tin shed
    const ovenK = t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 0.5, 2.0) : t >= T0(14) && t < T0(15) ? 0.8 : 0;
    tinMat.emissiveIntensity = ovenK * (0.55 + 0.25 * Math.sin(t * 7));
    shedFront.forEach(m => (m.visible = !(t >= T0(3) && t < T0(4))));
    fans.forEach((f, n) => { f.rotation.y = Math.sin(t * 16 + n) * 0.9; f.visible = t >= T0(3) && t < T0(4); });
    shedKids.forEach((p, n) => { p.rotation.z = Math.sin(t * 3 + n) * 0.06; });
    heatWaves.forEach(h => { const k = ((t * 0.9 + h.ph) % 1); h.m.visible = ovenK > 0.05; h.m.position.set(h.x + Math.sin(t * 3 + h.ph * 9) * 0.3, 3.2 + k * 3.5, h.z); h.m.rotation.set(0, Math.sin(t + h.ph) * 0.5, Math.sin(t * 4 + h.ph * 7) * 0.2); h.m.material.opacity = 0.65 * (1 - k) * ovenK; });

    // S4 workshop: shovel clay, pour cement, mix
    const shov = (t * 1.3) % 1;
    shovel.position.set(WK.x - 1.75, 1.0, WK.z + 0.75); shovel.rotation.set(0, 0, 0.9 - 0.8 * Math.sin(shov * Math.PI));
    clumps.forEach((c, n) => { const s = ((t * 1.3 + n / 10) % 1); c.visible = t > T0(4) - 0.2 && t < T0(6); c.position.set(lerp(WK.x - 2.0, WK.x - 0.7, s), 1.2 + Math.sin(s * Math.PI) * 0.9 - s * 0.6, lerp(WK.z + 0.5, WK.z, s)); c.rotation.set(t * 3 + n, t * 2, 0); });
    const pour = t >= T0(4) + 0.6 && t < T0(4) + 2.6;
    sack.rotation.z = pour ? 1.1 : 0.15;
    dust.forEach((d, n) => { const s = ((t * 2.2 + n / 24) % 1); d.visible = pour; d.position.set(WK.x - 0.45 + Math.sin(n * 1.7) * 0.05, 1.05 - s * 0.6, WK.z + 0.85 - s * 0.5 + Math.cos(n * 2.3) * 0.05); });
    mix.rotation.y = t * 2.4; mix.position.y = 0.55 + Math.sin(t * 6) * 0.03;
    hoe.position.set(WK.x - 0.6 + Math.sin(t * 2.4) * 0.5, 0.4, WK.z - 0.8 + Math.cos(t * 2.4) * 0.3); hoe.rotation.set(-0.5, 0, Math.sin(t * 2.4) * 0.4);
    mixer.position.x = WK.x - 0.6 + Math.sin(t * 2.4) * 0.25;

    // S5 hand press: lever pumps, bricks eject and stack, chain passes bricks
    const cyc = Math.max(0, t - (T0(4) - 1)) * 0.9, ph = cyc % 1, nDone = Math.floor(cyc);
    lever.rotation.z = -0.55 * Math.sin(ph * Math.PI);
    pressers.forEach((p, n) => { p.position.y = -0.18 * Math.sin(ph * Math.PI); p.rotation.z = -0.2 * Math.sin(ph * Math.PI); });
    eject.visible = ph > 0.55; eject.position.set(PR.x + 0.4 + (ph - 0.55) * 2.6, 0.6, PR.z);
    pBricks.forEach((b, n) => { b.visible = n < Math.min(24, 6 + nDone); b.position.set(pallet.x - 0.6 + (n % 4) * 0.34, 0.12 + Math.floor(n / 8) * 0.15, pallet.z - 0.35 + (Math.floor(n / 4) % 2) * 0.4 + (n % 8 >= 4 ? 0.3 : 0)); });
    chain.forEach((p, n) => { p.rotation.y = Math.sin(t * 5 + n) * 0.6; p.visible = t < T0(6); });
    flyBricks.forEach((b, n) => { const s = ((t * 0.55 + n / 10) % 1); b.visible = t >= T0(4) && t < T0(6) + 0.5; b.position.set(lerp(chainA.x, chainB.x, s), 1.2 + Math.abs(Math.sin(s * 8 * Math.PI)) * 0.35, lerp(chainA.z, chainB.z, s)); b.rotation.y = s * 6; });
    wallWorkers.forEach((p, n) => { p.visible = t >= walls0 - 1 && t < T0(6); p.rotation.y = Math.sin(t * 3 + n) * 0.5; });

    // school walls rise course by course (S5), ceiling (S7), trusses + sheets (S8), overhang (S12)
    courses.forEach(c => {
      const ta = iCourse(c.c), k = prog(t, ta, 0.3, ease.out);
      const hideFront = c.front && ((t >= T0(9) && t < T0(10) && c.room === 1) || (t >= T0(3) - 99 && false));
      c.m.visible = t >= ta && !hideFront;
      c.m.scale.y = Math.max(0.01, k);
    });
    shutters.forEach(s => { s.piv.visible = t >= iCourse(7) && !(s.front && s.room === 1 && t >= T0(9) && t < T0(10)); });
    desks.visible = t >= T0(6);
    classKids.forEach((c, n) => { c.p.visible = (t >= T0(9) && t < T0(11)) || (t >= T0(13) && t < T0(14)) || t >= T0(15); c.p.position.y = PL + 0.05 + Math.max(0, Math.sin(t * 2.3 + c.ph)) * 0.05; c.p.rotation.z = Math.sin(t * 1.7 + c.ph) * 0.08; });
    beams.forEach((b, n) => { b.visible = t >= T0(7) - 0.05 + (n % 4) * 0.08; });
    { const done = t >= T0(8) + 0.5; if (!done || ceilState !== 'done') { setCeil(t); ceilState = done ? 'done' : 'anim'; } }
    ceilMesh.visible = t >= T0(7);
    trusses.forEach((g, k) => { const kk = prog(t, trussT(k), 0.55, ease.out); g.visible = t >= trussT(k) - 0.2; g.rotation.z = -Math.PI / 2 * (1 - kk); });
    sheets.forEach(m => { const k = prog(t, sheetT0, D(8) - 2.0, ease.inOut); m.visible = t >= sheetT0; m.geometry.setDrawRange(0, Math.floor(k * m.geometry.userData.NX) * 6); });
    ridgeCap.visible = t >= T1(8) - 0.1;
    roofWorkers.forEach((p, n) => { p.visible = t >= T0(8) && t < T0(9); p.position.x = -17 + n * 4.7 + Math.sin(t * 2 + n) * 0.6; });
    const ov = prog(t, overT, 1.2, ease.out);
    const sz0 = 4.25 / RZ, sx0 = 18.3 / RX;
    roofG.scale.set(lerp(sx0, 1, ov), 1, lerp(sz0, 1, ov));
    // ghosts (S6)
    const gOn = t >= T0(6) && t < T0(7) + 0.4, gk = pk(t, T0(6) + 0.6, 0.6) * (1 - prog(t, T0(7), 0.4));
    ghostCeil.visible = ghostRoof.visible = ghostRoof2.visible = gOn && gk > 0.01;
    ghostCeil.position.set(0, ceilY + 0.1 + 0.9 * gk + Math.sin(t * 3) * 0.12, 0); ghostCeil.scale.set(1, 1, Math.max(0.01, gk));
    [ghostRoof, ghostRoof2].forEach(g => { g.position.y = 2.6 * gk + Math.sin(t * 3 + 1) * 0.2; g.scale.set(11 / (2 * RX), 1, Math.max(0.01, gk) * sz0); });

    // airflow
    const hotK = t >= T0(9) && t < T0(11) ? prog(t, T0(9) + 0.3, 0.6) : 0;
    const brzK = t >= T0(9) && t < T0(11) ? prog(t, wt(/breeze/i, 9, 2.4) - 0.2, 0.5) : 0;
    const coolK = t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.3, 0.6) : (t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.3, 0.6) : 0);
    puffMesh.visible = hotK > 0; streakMesh.visible = brzK > 0; coolMesh.visible = coolK > 0;
    if (hotK > 0 || brzK > 0 || coolK > 0) setAir(t, hotK, brzK, coolK, t >= T0(10) ? -1 : 1);

    // S14 thermometers
    thA.visible = thB.visible = t >= T0(14) && t < T0(15);
    lblTin.visible = lblGando.visible = thA.visible;
    const cool6 = prog(t, wt(/six/i, 14, 1.2), 1.4, ease.inOut);
    thA.userData.fluid.scale.y = 2.3 + 0.05 * Math.sin(t * 6); thA.userData.fluid.position.y = 1.15;
    thB.userData.fluid.scale.y = 2.3 - 1.25 * cool6; thB.userData.fluid.material = kit.mat(cool6 > 0.5 ? 0x4fa8e0 : 0xe8402f);

    // S15-S16 villagers, classrooms light up, kids arrive, extensions grow
    const vOn = t >= T0(15) && t < T0(17);
    villagers.forEach((v, n) => { v.p.visible = vOn; const a = v.a + v.v * t; v.p.position.set(Math.cos(a) * v.r * 1.6, Math.abs(Math.sin(t * 6 + n)) * 0.05, 2 + Math.sin(a) * v.r); v.p.rotation.y = -a; });
    roomMats.forEach((m, i) => { const ta = wt(/three/i, 15, 2.6) + i * 0.45; m.emissiveIntensity = t >= ta && t < T0(16) ? 0.35 * (1 - prog(t, ta + 0.4, 1.4)) + 0.12 : 0; });
    const kidsOn = t >= T0(15);
    kids.visible = kidsOn;
    if (kidsOn) {
      const a120 = T0(15) + 0.5, a300 = wt(/300|three/i, 16, 1.4) - 0.8;
      KD.forEach((k, n) => {
        const at = k.arr ? a300 + k.rx * 2.4 : a120 + k.rx * 2.2;
        const e = prog(t, at, k.arr ? 2.2 : 3.4, ease.out);
        const fx = k.x0 + Math.sin(t * k.sp + k.ph) * 2.2, fz = k.z0 + Math.cos(t * k.sp * 0.8 + k.ph) * 1.4;
        const x = lerp(-50 + k.rx * 100, fx, e), z = lerp(34 + (k.rz - 0.5) * 3, fz, e);
        const show = t >= at;
        kids.set(n, x, Math.abs(Math.sin(t * 9 + k.ph)) * 0.08, z, show ? k.s : 1e-4);
      });
      kids.commit();
    }
    exts.forEach((g, i) => { const ta = wt(/growing/i, 16, 2.6) - 0.9 + i * 0.35; const k = pk(t, ta, 0.7); g.visible = k > 0.001; g.scale.set(1, Math.max(0.01, k), 1); });

    // Gus: gap gag (S10) and finale (S18)
    let gOnG = false;
    gus.scale.setScalar(0.55);
    if (t >= T0(10) && t < T0(11)) {
      gOnG = true;
      const k = prog(t, T0(10), 1.1, ease.out), up = wt(/updraft/i, 10, 2.0);
      gus.position.set(GUS10.x + lerp(-2.5, 0, k), GUS10.y + lerp(1.0, 0, k) + (t > up ? Math.abs(Math.sin((t - up) * 9)) * 0.06 : 0), GUS10.z + lerp(4, 0, k));
      gus.rotation.set(0, -1.0 + Math.sin(t * 1.7) * 0.1, 0);
      gus.userData.flap(t, k < 0.98 || (t > up && t < up + 0.5));
      const ck = prog(t, up + 0.1, 0.5, ease.back);
      crestFs.forEach((f, n) => { f.rotation.z = lerp(1.45, (n - 2.5) * 0.16, ck) + (ck > 0.9 ? Math.sin(t * 22 + n) * 0.12 : 0); f.scale.y = lerp(0.5, 1.3, ck); });
    }
    if (t >= T0(18)) {
      gOnG = true;
      const k = prog(t, T0(18), 0.75, ease.out), G = GP.clone(); G.y = 1.05;
      gus.position.set(G.x + lerp(-3, 0, k), G.y + lerp(1.6, 0, k), G.z + lerp(-1.5, 0, k));
      gus.rotation.set(0, FIN_YAW + Math.sin(t * 2.1) * 0.12 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(18) + 1.2 && ((t - T0(18) - 1.2) % 1.4) < 0.45;
      gus.userData.flap(t, k < 0.98 || burst);
      crestFs.forEach((f, n) => { f.rotation.z = (n - 2.5) * 0.16 + Math.sin(t * 6 + n) * 0.08; f.scale.y = 1.15; });
    }
    gus.visible = gOnG;
  });

  // ---------------- screen-space overlays (after the camera is placed) ----------------
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const _f = V3(), _r = V3(), _u = V3(), sunPos = V3();
  const post = (t, cam) => {
    const sunOn = t < T0(1) || (t >= T0(3) && t < T0(4));
    sunDisc.visible = sunOn; sunRays.forEach(m => (m.visible = sunOn));
    if (sunOn) {
      cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
      sunPos.copy(cam.position).addScaledVector(_f, 120).addScaledVector(_u, 36).addScaledVector(_r, 34);
      const pulse = 1 + 0.1 * Math.sin(t * 7);
      sunDisc.position.copy(sunPos); sunDisc.quaternion.copy(cam.quaternion); sunDisc.scale.setScalar(pulse);
      sunRays.forEach((m, n) => { const a = n / 12 * Math.PI * 2 + t * 0.9; m.position.copy(sunPos).addScaledVector(_r, Math.cos(a) * 14 * pulse).addScaledVector(_u, Math.sin(a) * 14 * pulse).addScaledVector(_f, 0.5); m.quaternion.copy(cam.quaternion); m.rotateZ(a - Math.PI / 2); });
    }
    const TOP = 0.74;
    shown(Lb.hot, t, wt(/forty|40/i, 0, 2.0) - 0.1, T0(1), -0.25, TOP, 0.11, cam);
    shown(Lb.mud, t, T0(1) + 0.4, T0(2), 0, TOP, 0.08, cam);
    shown(Lb.wash, t, wt(/wash/i, 2, 2.6) - 0.1, T0(3), 0, TOP, 0.08, cam);
    shown(Lb.oven, t, wt(/ovens?/i, 3, 3.4) - 0.1, T0(4), 0, TOP, 0.1, cam);
    if (t >= T0(3) + 0.9 && t < T0(4)) {
      const hd = V3(); shedKids[1].updateMatrixWorld(); shedKids[1].localToWorld(hd.set(0, 1.8, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.phew, cam, clamp(hx, -0.7, 0.4), clamp(hy + 0.08, -0.85, -0.38), 0.085, pk(t, T0(3) + 0.9));
    } else B.phew.visible = false;
    shown(Lb.mix, t, wt(/cement/i, 4, 2.0) - 0.15, T0(5), 0, TOP, 0.07, cam);
    shown(Lb.press, t, wt(/press/i, 5, 0.8) - 0.1, T0(6), 0, TOP, 0.08, cam);
    shown(Lb.two, t, T0(6) + 0.7, T0(7), 0, TOP, 0.09, cam);
    shown(Lb.ceil, t, wt(/ceiling/i, 7, 0.8) - 0.05, T0(8), 0, TOP, 0.07, cam);
    shown(Lb.steel, t, wt(/steel/i, 8, 2.0) - 0.1, T0(9), 0, TOP, 0.075, cam);
    shown(Lb.hotout, t, T0(9) + 0.5, T0(10), 0, TOP, 0.08, cam);
    if (t >= wt(/mohawk/i, 10, 3.0) - 0.2 && t < T0(11)) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.7, 1.6, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.hair, cam, clamp(hx + 0.08, -0.75, 0.45), clamp(hy + 0.12, 0.25, 0.68), 0.09, pk(t, wt(/mohawk/i, 10, 3.0) - 0.2));
    } else B.hair.visible = false;
    shown(Lb.storm, t, T0(11) + 0.4, T0(12), 0, TOP, 0.08, cam);
    shown(Lb.over, t, overT + 0.3, T0(13), 0, TOP, 0.08, cam);
    shown(Lb.breeze, t, wt(/breeze/i, 13, 2.0) - 0.1, T0(14), 0, TOP, 0.08, cam);
    shown(Lb.cooler, t, wt(/six/i, 14, 1.2) - 0.05, T0(15), 0, TOP, 0.085, cam);
    shown(Lb.k120, t, wt(/three/i, 15, 2.6) - 0.1, T0(16), 0, TOP, 0.065, cam);
    shown(Lb.k300, t, wt(/300|three/i, 16, 1.4) - 0.05, T0(17), 0, TOP, 0.09, cam);
    shown(Lb.title, t, T0(17) + 0.5, T0(18), 0, 0.80, 0.075, cam);
    shown(Lb.sub, t, T0(17) + 1.0, T0(18), 0, 0.47, 0.055, cam);
    if (t >= T0(18) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      const [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam);
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, hx + side * 0.13 - (side < 0 ? 0.25 : 0), Math.min(hy - 0.06, -0.37), 0.09, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => { const k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  // S0 hook: fast low run down the village alley
  dir.follow(0, (t, u) => { const x = lerp(-302, -172, u); return { pos: [x, 1.45 + Math.sin(t * 2.6) * 0.2, Math.sin(t * 1.9) * 0.6], look: [x + 12, 2.0, Math.sin(t * 1.9 + 0.6) * 1.1] }; });
  // S1 naive house builds
  dir.follow(T0(1), orbitF(NV.x, 0, NV.z, 13, 10, 3.4, 4.2, 0.5, 1.15, 1.5));
  // S2 rain melts it
  dir.follow(T0(2), orbitF(NV.x, 0, NV.z, 12, 9.5, 5.0, 3.4, -0.6, 0.15, 0.6));
  // S3 tin shed oven (front wall cut away)
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [TS.x + lerp(5, 1.5, k), lerp(3.6, 2.2, k), TS.z + lerp(10, 7.0, k)], look: [TS.x + lerp(0.5, -0.4, k), lerp(2.2, 1.3, k), TS.z] }; });
  // S4 clay + cement mixing
  dir.follow(T0(4), orbitF(WK.x - 1.2, 0, WK.z + 0.2, 5.2, 4.0, 2.6, 2.0, 0.2, 1.2, 0.8));
  // S5 the press, then along the brick chain to the rising walls
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(PR.x + 3.2, 12, k), lerp(2.4, 4.2, k), lerp(PR.z + 4.2, 15, k)], look: [lerp(PR.x + 0.4, 0, k), lerp(0.9, 1.8, k), lerp(PR.z, 2, k)] }; });
  // S6-S7 rise past the new walls, ghosts of two roofs, then the ceiling bricks slot in
  dir.follow(T0(6), (t, u) => {
    const tt = t - T0(6), Dd = T0(8) - T0(6), k = ease.cruise(clamp(tt / Dd));
    const a = lerp(0.75, -0.3, k), r = lerp(21, 12.5, k), y = lerp(3.2, 10.5, ease.inOut(clamp(tt / Dd)));
    return { pos: [Math.sin(a) * r + 2, y, Math.cos(a) * r + 1], look: [lerp(1, 0.5, k), lerp(5.4, 3.6, k), 0] };
  });
  // S8 trusses rise, sheets slide on
  dir.follow(T0(8), orbitF(-4, 0, 0, 19, 14, 6.5, 5.5, -1.15, -0.1, 4.2));
  // S9 x-ray side view of the middle classroom: hot air out, breeze through the gap
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-4.5, 4.0, k), lerp(3.1, 3.7, k), lerp(11.5, 10.0, k)], look: [lerp(-1.5, 1.8, k), 3.1, 0] }; });
  // S10 Gus in the gap
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(-0.45, 0.2, k), d = lerp(4.2, 3.0, k), g = GUS10; return { pos: [g.x + Math.sin(a) * d, g.y + lerp(0.6, 0.5, k), g.z + Math.cos(a) * d], look: [g.x, g.y + 0.45, g.z - 0.3] }; });
  // S11-S12 storm, then the overhang grows
  dir.follow(T0(11), (t, u) => { const tt = t - T0(11), Dd = T0(13) - T0(11), k = ease.cruise(clamp(tt / Dd)); return { pos: [lerp(-7, 7, k), lerp(2.0, 4.6, k), lerp(11, 17, k)], look: [lerp(-12, -1, k), lerp(2.0, 3.2, k), lerp(3.7, 2.5, k)] }; });
  // S13 inside a classroom, breeze through both sides
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u), cx = ROOMX[0]; return { pos: [cx + lerp(3.55, 2.0, k), lerp(2.2, 2.0, k), lerp(1.9, -1.7, k)], look: [cx - 3.8, 1.3, lerp(-1.2, 1.2, k)] }; });
  // S14 the tin shed vs the school, thermometers
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-30, -22.5, k), lerp(2.6, 2.3, k), lerp(27, 15.5, k)], look: [lerp(-31.4, -21.8, k), 1.9, lerp(20, 8.2, k)] }; });
  // S15-S16 orbit: villagers, classrooms glow, kids pour in, the school grows
  dir.follow(T0(15), (t, u) => { const tt = t - T0(15), Dd = T0(17) - T0(15), k = ease.cruise(clamp(tt / Dd)); const a = lerp(0.7, -1.0, k), r = lerp(20, 42, k); return { pos: [Math.sin(a) * r, lerp(6, 22, k), 4 + Math.cos(a) * r], look: [0, lerp(2.0, 0, k), lerp(5, -6, k)] }; });
  // S17 golden hero
  dir.follow(T0(17), orbitF(0, 0, 0, 34, 27, 8, 6, 1.0, 0.25, 3.2));
  // S18 Gus on the brick stack, camera pushes toward him (front three-quarter), yard + school behind
  const FIN_A0 = 0.5, FIN_A1 = 0.44, FIN_E = 0.33;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.8; return Math.atan2(-Math.cos(a), Math.sin(a)); })();
  dir.follow(T0(18), (t, u) => {
    const G = GP.clone(); G.y = 1.05 + 0.33;
    const k = ease.linear(u), d = lerp(6.2, 4.8, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    const pos = G.clone().addScaledVector(fw, d);
    const toG = G.clone().sub(pos).normalize();
    const right = toG.clone().cross(V3(0, 1, 0)).normalize();
    const look = pos.clone().addScaledVector(toG.applyAxisAngle(right, 0.25), 10);
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wt(/forty|40/i, 0, 2), T0(2) + 0.1, wt(/ovens?/i, 3, 3.4), T0(4) + 0.1, wt(/press/i, 5, 0.8), T0(6) + 0.1, wt(/steel/i, 8, 2), wt(/mohawk/i, 10, 3), T0(11) + 0.1, overT, wt(/six/i, 14, 1.2), wt(/120|hundred/i, 15, 3.4), wt(/300|three/i, 16, 1.4), T0(17) + 0.5].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/forty|40/i, 0, 2), T0(1) + 0.4, wt(/wash/i, 2, 2.6), wt(/ovens?/i, 3, 3.4), wt(/cement/i, 4, 2), wt(/press/i, 5, 0.8), T0(6) + 0.7, wt(/ceiling/i, 7, 0.8), wt(/steel/i, 8, 2), T0(9) + 0.5, wt(/mohawk/i, 10, 3), overT + 0.3, wt(/breeze/i, 13, 2), wt(/six/i, 14, 1.2), wt(/three/i, 15, 2.6), wt(/300|three/i, 16, 1.4), T0(17) + 0.5, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.65, type: 'thud' }, { t: T0(6), type: 'ding' }, { t: T0(11) + 1.2, type: 'thud' }, { t: T1(8) - 0.2, type: 'thud' }, { t: wt(/six/i, 14, 1.2) + 1.2, type: 'ding' });
  for (let i = 0; i < 4; i++) sfx.push({ t: T0(5) + 0.4 + i * 1.1, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; school.traverse(o => o.isMesh && !o.isInstancedMesh && o.material !== wetMat && occ.push(o));
  const c10 = [GUS10.x + Math.sin(-0.45) * 4.2, GUS10.y + 0.6, GUS10.z + Math.cos(-0.45) * 4.2];
  if (!kit.isClear(occ, c10, [GUS10.x, GUS10.y + 0.4, GUS10.z], 0.5)) console.error('gando: Gus gap shot blocked');
  console.error(`gando: ${huts.length} huts, ${courses.length} wall courses, ${CB.length} ceiling bricks, ${MIL.length} millet`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
