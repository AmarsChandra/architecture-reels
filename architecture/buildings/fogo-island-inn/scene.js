// Fogo Island Inn (Newfoundland, Canada) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: a hotel on a bare North Atlantic rock borrows the island's fishing-stage trick: lift it on stilts, cross it into an X
// so the rooms face the sea, harvest rain and sun, and fill it with island-made chairs and quilts.
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, setInst, headPivot, local, gable, quiltTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wAt = (re, i) => (W.find(w => re.test(w.w.replace(/^[^\w]+/, '')) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xd8362f, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const DEBUG_LABELS = false;

  // ---------------- island terrain: land at z < zs(x), sea beyond ----------------
  const zs = x => 5 * Math.sin(x * 0.021) + 2.5 * Math.sin(x * 0.067 + 1);
  const INN = { x: 0, z: -6 };                       // centre of the X
  const noise = (x, z) => 0.9 * Math.sin(x * 0.13 + z * 0.07) * Math.sin(z * 0.11 - x * 0.05) + 0.5 * Math.sin(x * 0.31 + 1) * Math.cos(z * 0.27);
  const H = (x, z) => {
    const d = zs(x) - z;
    if (d < 0) return Math.max(-14, -1.2 + d * 0.14 + 0.3 * noise(x, z));
    let y = -1.2 + 3.6 * (1 - Math.exp(-d / 5)) + 0.07 * Math.max(0, d - 25) + 10 * sm((d - 120) / 80) + noise(x, z) * Math.min(1, 0.3 + d / 6);
    // keep the inn site low and gently rocky
    const m = sm(1 - Math.max(Math.abs(x - INN.x) - 34, Math.abs(z - INN.z + 4) - 34, 0) / 12);
    y = lerp(y, Math.min(y, 1.6 + 0.4 * noise(x * 2, z * 2)), m);
    return y;
  };
  const ter = terrain(scene, [-420, -330, 420, 90], 3, H, (c, y, st, x, z) => {
    const n = noise(x * 0.7, z * 0.7);
    if (y < 0.25) c.set(0x55504a);
    else if (st > 0.9) c.set(0x8d877d);
    else if (n > 0.45) c.set(0x7c8a4e);
    else if (n > -0.2) c.set(0x9a8d62);
    else c.set(0xa29c90);
  });
  const sea = kit.water(scene, [6000, 6000], [0, 0, 0]);
  const rP = rng(2013);
  const ico = new THREE.IcosahedronGeometry(1, 0);
  // shore boulders
  const boulders = [];
  for (let n = 0; n < 900; n++) {
    const x = -260 + rP() * 520, z = zs(x) + (rP() - 0.7) * 14, s = 0.5 + rP() * 2.2;
    if (Math.abs(x - INN.x) < 30 && Math.abs(z - INN.z) < 30 && rP() < 0.6) continue;
    boulders.push({ p: [x, Math.max(-0.5, H(x, z)) + s * 0.2, z], s: [s * 1.3, s, s * 1.1], r: rP() * 6, c: [0x7a746b, 0x6b655d, 0x8c867c, 0x5e5953][n % 4] });
  }
  for (let n = 0; n < 700; n++) {   // extra boulders along the hook run (east shore)
    const x = 30 + rP() * 240, z = zs(x) - 5 + rP() * 8, s = 0.4 + rP() * 1.8;
    boulders.push({ p: [x, Math.max(-0.5, H(x, z)) + s * 0.2, z], s: [s * 1.3, s, s * 1.1], r: rP() * 6, c: [0x7a746b, 0x6b655d, 0x8c867c, 0x5e5953, 0x7c8a4e][n % 5] });
  }
  inst(scene, kit.mat(0xffffff, { flatShading: true }), boulders, ico);
  // moss + heath clumps all round the inn site
  const mossL = [];
  for (let n = 0; n < 700; n++) {
    const x = INN.x + (rP() - 0.5) * 110, z = INN.z + (rP() - 0.5) * 80; if (H(x, z) < 0.3) continue;
    const s = 0.5 + rP() * 1.4; mossL.push({ x, z, s, y: H(x, z), c: [0x6f8a3e, 0x8a9a4a, 0x5f7a3a, 0xa08f4f, 0x9a5a4a][n % 5] });
  }
  const moss = inst(scene, kit.mat(0xffffff, { flatShading: true }), mossL.map(m => ({ p: [m.x, m.y + 0.1, m.z], s: [m.s * 1.4, m.s * 0.4, m.s], c: m.c })), ico, false);

  // dense rocks + moss right under the inn footprint (seen from below in S6)
  { const ul = [];
    for (let n = 0; n < 420; n++) { const x = INN.x + (rP() - 0.5) * 16, z = INN.z - 30 + rP() * 54; const y = H(x, z); const s = 0.25 + rP() * 0.9; if (y < 0.2) continue;
      ul.push({ p: [x, Math.max(y, -0.4) + s * 0.15, z], s: [s * 1.4, s * (n % 3 ? 0.35 : 0.8), s], r: rP() * 6, c: [0x6f8a3e, 0x8a9a4a, 0x7a746b, 0x8c867c, 0xa08f4f, 0x9a5a4a, 0x5f7a3a][n % 7] }); }
    inst(scene, kit.mat(0xffffff, { flatShading: true }), ul, ico); }
  // wave caps + shore foam (animated)
  const capL = [];
  for (let n = 0; n < 3600; n++) {
    const hook = n < 2000;
    const x = hook ? 14 + (rP() - 0.5) * 70 : -400 + rP() * 800, z = hook ? 25 + rP() * 230 : zs(0) + 4 + rP() * 400;
    if (H(x, z) > -0.8) continue;
    capL.push({ x, z, ph: rP() * 6, s: 0.6 + rP() * 1.5, r: rP() * 0.6 });
  }
  const caps = inst(scene, kit.mat(0xeef6f9, { roughness: 0.6 }), capL.map(c => ({ p: [c.x, 0.08, c.z], s: [c.s, 0.1, c.s * 0.4] })), null, false);
  const foamL = [];
  for (let x = -260; x < 260; x += 1.3) for (let k = 0; k < 2; k++) foamL.push({ x: x + rP(), z: zs(x) + 0.8 + rP() * 3.5, ph: rP() * 6, s: 0.8 + rP() * 1.4 });
  const foam = inst(scene, kit.mat(0xffffff, { roughness: 0.6 }), foamL.map(f => ({ p: [f.x, 0.06, f.z], s: [f.s, 0.08, f.s * 0.5] })), null, false);
  // swell bars across the hook corridor
  const swellL = []; for (let z = 30; z < 260; z += 3.2) for (let k = 0; k < 3; k++) swellL.push({ z: z + rP() * 2, x: 14 + (rP() - 0.5) * 60, w: 3 + rP() * 6 });
  const swell = inst(scene, kit.mat(0xeaf4f8, { roughness: 0.5 }), swellL.map(s => ({ p: [s.x, 0.12, s.z], s: [s.w, 0.06, 0.35] })), null, false);
  const _o = new THREE.Object3D();
  on(t => {
    capL.forEach((c, i) => { const k = Math.max(0.05, Math.sin(t * 1.4 + c.ph)); setInst(caps, i, [c.x - ((t * 2.2 + c.ph * 3) % 10), 0.08, c.z], [c.s * 0.8 * k, 0.05, c.s * 0.5 * k], c.r); });
    caps.instanceMatrix.needsUpdate = true;
    foamL.forEach((f, i) => { const k = 0.5 + 0.5 * Math.sin(t * 2.1 + f.ph); setInst(foam, i, [f.x, 0.06, f.z - k * 0.8], [f.s * (0.4 + k), 0.08, f.s * 0.5], f.ph); });
    foam.instanceMatrix.needsUpdate = true;
    swellL.forEach((s, i) => { const k = 0.6 + 0.4 * Math.sin(t * 2 + s.z * 0.3); setInst(swell, i, [s.x, 0.1, s.z - ((t * 3) % 3.2)], [s.w * k, 0.06, 0.35]); });
    swell.instanceMatrix.needsUpdate = true;
  });

  // icebergs
  const bergs = [];
  for (const [x, z, s] of [[-4, 150, 7], [60, 95, 11], [-70, 210, 16], [120, 260, 22], [-150, 120, 12], [200, 160, 18], [36, 330, 26]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const m1 = new THREE.Mesh(ico, kit.mat(0xf4f9fc, { flatShading: true, roughness: 0.5 })); m1.scale.set(s * 1.3, s * 0.9, s); m1.castShadow = true; g.add(m1);
    const m2 = new THREE.Mesh(ico, kit.mat(0xd6ebf5, { flatShading: true, roughness: 0.5 })); m2.scale.set(s * 0.7, s * 1.4, s * 0.6); m2.position.set(s * 0.4, 0, -s * 0.2); m2.rotation.y = 1; g.add(m2);
    bergs.push({ g, ph: x });
  }
  on(t => bergs.forEach(b => { b.g.rotation.y = 0.05 * t + b.ph; b.g.position.y = 0.3 * Math.sin(t * 0.8 + b.ph); }));

  // ferry
  const ferry = new THREE.Group(); scene.add(ferry);
  kit.box(ferry, [34, 3.4, 10], 0x1d3557, [0, -1, 0]);
  kit.box(ferry, [34.2, 0.5, 10.2], 0xd8362f, [0, 2.0, 0]);
  kit.box(ferry, [22, 4.2, 9], 0xf4f2ec, [-2, 2.4, 0]);
  for (let x = -12; x < 9; x += 2.2) for (const sz of [-1, 1]) kit.box(ferry, [1.3, 0.9, 0.1], 0x2b3a4a, [x, 4.6, sz * 4.55]);
  kit.box(ferry, [8, 2.2, 8], 0xf4f2ec, [4, 6.6, 0]);
  kit.box(ferry, [8.1, 0.9, 8.1], 0x2b3a4a, [4, 7.6, 0]);
  kit.box(ferry, [2, 3.6, 2], 0xf2c14e, [-6, 6.6, 0]);
  for (let n = 0; n < 4; n++) kit.car(ferry, [-14 + n * 5, 2.25, 0], style.PALETTE.cars[n % 7], 0).scale.setScalar(0.85);
  const wake = []; for (let n = 0; n < 24; n++) { const m = kit.box(scene, [2, 0.1, 1.2], 0xffffff, [0, 0.1, 0]); m.castShadow = false; wake.push(m); }

  // fishing boats (dories with outboards)
  const boats = [];
  const boat = (c) => { const g = new THREE.Group(); scene.add(g); kit.box(g, [6, 1.1, 2.2], c, [0, -0.3, 0]); kit.box(g, [6.1, 0.2, 2.3], 0xf4f2ec, [0, 0.8, 0]); kit.box(g, [1.6, 1.2, 1.4], 0xf4f2ec, [-0.8, 0.8, 0]); const p = local(kit, g, [1.4, 0.8, 0], 0xf2c14e, 0.9); return g; };
  for (let n = 0; n < 7; n++) boats.push({ g: boat([0x2f6fb3, 0xd8362f, 0x3a9a6a, 0xf2c14e][n % 4]), n });
  on(t => boats.forEach(({ g, n }) => {
    if (n < 4) { const x = -150 + n * 22 + Math.sin(t * 0.3 + n) * 2; g.position.set(x, 0.1 * Math.sin(t * 2 + n), zs(x) + 30 + n % 2 * 6); g.rotation.set(0.05 * Math.sin(t * 1.7 + n), 0.4 * n, 0.06 * Math.sin(t * 2.1 + n)); }
    else { const x = -120 + ((t * (5 + n) + n * 90) % 260); g.position.set(x, 0.1 * Math.sin(t * 2 + n), 30 + (n - 4) * 14); g.rotation.set(0, 0, 0.06 * Math.sin(t * 2.4 + n)); }
  }));

  // ---------------- fishing stages cove ----------------
  const stageList = [];
  const postL = [], plankL = [], codL = [];
  for (const [x, col] of [[-150, 0x9e3b2b], [-133, 0xefe9dd], [-116, 0x9e3b2b], [-99, 0x9e3b2b], [-84, 0xefe9dd]]) {
    const z0 = zs(x) + 1, zc = z0 + 5;
    for (let a = -1; a <= 1; a++) for (let b = 0; b < 4; b++) { const px = x + a * 3.2, pz = z0 + b * 3.2, base = Math.min(0, H(px, pz)) - 1; postL.push({ p: [px, (base + 2.2) / 2, pz], s: [0.32, 2.2 - base, 0.32] }); }
    plankL.push({ p: [x, 2.3, zc], s: [8, 0.3, 11.5] });
    plankL.push({ p: [x, 2.3, z0 - 5], s: [1.6, 0.3, 9] });           // walkway to land
    gable(kit, scene, [x, 2.45, zc + 1.2], [6, 3.0, 6.5], col, 0x2b2b2b);
    kit.box(scene, [1.4, 2.0, 0.1], 0x3a2a1f, [x, 2.45, zc + 4.5]);
    for (let k = 0; k < 6; k++) codL.push({ p: [x - 3.2 + (k % 3) * 0.9, 2.5, zc - 4 + Math.floor(k / 3) * 0.7], s: [0.7, 0.08, 0.3] });
    stageList.push({ x, zc });
  }
  inst(scene, kit.mat(0x6b5440), postL); inst(scene, kit.mat(0x8a6e52), plankL);
  inst(scene, kit.mat(0xe3d7b8), codL, null, false);
  // drying flakes (low racks) behind the stages
  { const fl = [], legs = [];
    for (let n = 0; n < 4; n++) { const x = -160 + n * 22, z = zs(x) - 9; fl.push({ p: [x, H(x, z) + 1.0, z], s: [10, 0.12, 4] }); for (const [dx, dz] of [[-4.5, -1.8], [4.5, -1.8], [-4.5, 1.8], [4.5, 1.8]]) legs.push({ p: [x + dx, H(x, z) + 0.5, z + dz], s: [0.15, 1, 0.15] }); }
    inst(scene, kit.mat(0x9b8466), fl); inst(scene, kit.mat(0x6b5440), legs); }
  const fishers = stageList.map((s, n) => ({ p: local(kit, scene, [0, 0, 0], [0xf2c14e, 0xe8762e, 0x2f6fb3][n % 3]), s, n }));
  fishers.forEach(f => { const cod = kit.box(f.p, [0.9, 0.12, 0.3], 0xcfd6db, [0.35, 1.0, 0]); });
  on(t => fishers.forEach(f => { const u = (Math.sin(t * 0.9 + f.n * 1.7) + 1) / 2; f.p.position.set(f.s.x + 1.5 * Math.sin(f.n), 2.45 + Math.abs(Math.sin(t * 7 + f.n)) * 0.05, f.s.zc - 4 + u * 6); f.p.rotation.y = Math.cos(t * 0.9 + f.n * 1.7) > 0 ? -Math.PI / 2 : Math.PI / 2; }));

  // gulls circling
  const gulls = [];
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.7, 0.22, 0.22], 0xffffff, [0, 0, 0], { center: true });
    const wl = kit.box(g, [0.3, 0.05, 1.0], 0xe6e9ec, [0, 0, 0.5], { center: true }), wr = kit.box(g, [0.3, 0.05, 1.0], 0xe6e9ec, [0, 0, -0.5], { center: true });
    g.scale.setScalar(1.4); gulls.push({ g, wl, wr, n, c: n < 8 ? V3(-118, 12, zs(-118) + 4) : V3(10, 44, 10), r: 10 + (n % 4) * 5 });
  }
  on(t => gulls.forEach(q => { const a = t * (0.45 + (q.n % 3) * 0.1) + q.n * 0.8; q.g.position.set(q.c.x + Math.cos(a) * q.r, q.c.y + Math.sin(a * 2) * 2, q.c.z + Math.sin(a) * q.r); q.g.rotation.y = -a; const f = Math.sin(t * 9 + q.n) * 0.5; q.wl.rotation.x = f; q.wr.rotation.x = -f; q.wl.position.y = 0.2 * f; q.wr.position.y = 0.2 * f; }));

  // ---------------- village (saltbox houses) ----------------
  const HOUSE = [0xb8402f, 0xf3efe6, 0xe9c46a, 0x5f7f96, 0x3a7a5a, 0xf6f1e3, 0x8a3b6a, 0xd97a3a];
  const villageSpots = [];
  for (let n = 0; n < 120; n++) {
    const west = n < 30;
    const x = west ? -200 + rP() * 110 : 60 + rP() * 230, z = west ? zs(x) - 18 - rP() * 70 : zs(x) - 30 - rP() * 140;
    if (!west && x < 140 && z > -80 && z < -25 && x > 70 && x < 150) continue;   // workshop yard
    const y = H(x, z), w = 5 + rP() * 3;
    gable(kit, scene, [x, y - 0.4, z], [w, 4 + rP() * 2, 5 + rP() * 2], HOUSE[n % HOUSE.length], [0x2b2b2b, 0x4a4a4a, 0x6b2b22][n % 3], rP() * 0.6 - 0.3);
    if (!west) villageSpots.push(V3(x, y + 6, z));
  }
  // gravel road from the village to the inn
  { const rd = []; for (let x = 20; x < 220; x += 3) { const z = -32 - 6 * Math.sin(x * 0.03); rd.push({ p: [x, H(x, z) + 0.06, z], s: [3.4, 0.12, 6], r: 0.2 * Math.cos(x * 0.03) }); } inst(scene, kit.mat(0xb7ab92), rd, null, false); }
  const cars = []; for (let n = 0; n < 4; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n + 1], 0), ph: n * 0.25 });
  on(t => cars.forEach(c => { c.c.visible = !(t >= T0(12) && t < T0(14)); const x = 30 + ((t * 0.05 + c.ph) % 1) * 180, z = -32 - 6 * Math.sin(x * 0.03); c.c.position.set(x, H(x, z), z + (c.ph * 4 % 2 ? 1 : -1)); c.c.rotation.y = Math.PI + 0.2 * Math.cos(x * 0.03); }));

  // ---------------- the naive concrete box (S1-S2) ----------------
  const naive = new THREE.Group(); scene.add(naive); naive.visible = false;
  kit.box(naive, [44, 18, 18], 0xa9aaa8, [0, -3, 0]);
  for (let x = -19; x <= 19; x += 4.2) for (let y = 2; y < 14; y += 3.4) { kit.box(naive, [2.4, 1.6, 0.1], 0x3f4852, [x, y, 9.02]); kit.box(naive, [2.4, 1.6, 0.1], 0x3f4852, [x, y, -9.02]); }
  const NB = V3(0, 1.2, -12);
  const debris = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(ico, kit.mat(0x7a746b, { flatShading: true })); m.scale.setScalar(0.4 + rP() * 0.9); m.castShadow = true; m.visible = false; scene.add(m); debris.push({ m, a: rP() * 6.28, v: 6 + rP() * 9, up: 8 + rP() * 10 }); }
  const cracks = []; for (let n = 0; n < 14; n++) { const a = n / 14 * 6.28, len = 6 + rP() * 8; const x = NB.x + Math.cos(a) * (14 + len / 2), z = NB.z + Math.sin(a) * (11 + len / 2); const m = kit.box(scene, [len, 0.12, 0.35], 0x1e1c1a, [x, H(x, z) + 0.15, z]); m.rotation.y = -a; m.visible = false; cracks.push(m); }
  // car park behind the box
  const park = new THREE.Group(); scene.add(park); park.visible = false;
  kit.box(park, [56, 0.3, 22], 0x55585c, [0, H(0, -40) + 0.2, -40]);
  for (let x = -26; x <= 26; x += 3.6) kit.box(park, [0.15, 0.32, 5], 0xf2f2f2, [x, H(0, -40) + 0.22, -36]), kit.box(park, [0.15, 0.32, 5], 0xf2f2f2, [x, H(0, -40) + 0.22, -44]);
  for (let n = 0; n < 18; n++) kit.car(park, [-24 + (n % 9) * 6, H(0, -40) + 0.5, n < 9 ? -36 : -44], style.PALETTE.cars[n % 7], Math.PI / 2);

  // ---------------- the inn ----------------
  const BY = 6, SH = 3.4, LA = 56, WA = 11, LB = 40, WB = 10;
  const white = kit.mat(0xf1eee7), dark = kit.mat(0x2e3238);
  const wA = new THREE.Group(); wA.position.set(INN.x, BY, INN.z); scene.add(wA);
  const storeys = [], windows = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); g.position.y = k * SH; wA.add(g); storeys.push(g);
    kit.box(g, [LA, SH, WA], 0, [0, 0, 0], { material: white });
    for (let x = -LA / 2 + 0.3; x <= LA / 2; x += 1.4) kit.box(g, [0.12, SH, 0.1], 0xd9d4ca, [x, 0, -WA / 2 - 0.05]);
    const nW = k === 0 ? 8 : 7;
    for (let n = 0; n < nW; n++) {
      const x = -LA / 2 + 4 + n * ((LA - 8) / (nW - 1));
      const m = kit.box(g, [4.4, SH - 0.6, 0.12], 0, [x, 0.3, WA / 2 + 0.05], { material: kit.mat(0x2b3a4a, { unique: true, roughness: 0.15, emissive: 0xffd98a, emissiveIntensity: 0 }) });
      windows.push(m);
    }
    kit.box(g, [LA, 0.18, WA + 0.3], 0xdcd7ce, [0, SH - 0.18, 0]);
  }
  // end walls of the sea tip: big glass
  const tipGlass = kit.box(wA, [0.12, 2 * SH - 0.8, WA - 1.6], 0x2b3a4a, [LA / 2 + 0.05, 0.4, 0], { roughness: 0.15 });
  const roofA = new THREE.Group(); wA.add(roofA);
  kit.box(roofA, [LA + 0.6, 0.45, WA + 0.6], 0x3a3d42, [0, 0, 0]);
  const chimneys = [];
  for (let n = 0; n < 6; n++) chimneys.push(kit.box(roofA, [0.5, 2.2, 0.5], 0x1f2226, [-20 + n * 7, 0.4, -3]));
  // prow deck + ship's wheel at the east end
  const deck = new THREE.Group(); roofA.add(deck); deck.position.set(LA / 2 - 3, 0.45, 0);
  kit.box(deck, [5, 0.15, WA - 1], 0x8a6e52, [0, 0, 0]);
  for (let z = -4.5; z <= 4.5; z += 0.9) kit.box(deck, [0.07, 1.1, 0.07], 0x2e3238, [2.4, 0, z]);
  kit.box(deck, [0.1, 0.08, WA - 1], 0x2e3238, [2.4, 1.1, 0]);
  kit.box(deck, [0.25, 1.2, 0.25], 0x6b4f36, [1.2, 0, 0]);
  const wheel = new THREE.Group(); wheel.position.set(1.35, 1.35, 0); deck.add(wheel);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 18), kit.mat(0x8a5a2b)); ring.rotation.y = Math.PI / 2; wheel.add(ring);
    for (let k = 0; k < 8; k++) { const s = kit.box(wheel, [0.05, 1.5, 0.05], 0x8a5a2b, [0, 0, 0], { center: true }); s.rotation.x = k * Math.PI / 8 * 2 / 2; }
    kit.box(wheel, [0.18, 0.18, 0.18], 0xf2c14e, [0, 0, 0], { center: true }); }
  // stilts under wing A: two rows
  const stiltMat = kit.mat(0x3a3d42, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 0 });
  const stiltsA = [], bits = [];
  for (let x = -LA / 2 + 1.5; x <= LA / 2; x += 3.65) for (const z of [-WA / 2 + 1.2, WA / 2 - 1.2]) {
    const r = kit.rod(wA, [x, 0, z], [x, -22, z], 0.2, 0, { material: stiltMat }); stiltsA.push(r);
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 6), kit.mat(0xc9ccd0, { metalness: 0.5 })); b.rotation.x = Math.PI; b.visible = false; wA.add(b); bits.push({ b, x, z });
  }
  // guests on the roof terrace at the sea tip (S7)
  const guests = []; for (let n = 0; n < 14; n++) { const p = local(kit, roofA, [0, 0.22, 0], CLOTH[n % 8], 1); p.visible = false; guests.push({ p, n }); }
  // wing B (two storeys, solar panels)
  const wB = new THREE.Group(); wB.position.set(INN.x - 4, BY, INN.z - 9); scene.add(wB); wB.visible = false;
  for (let k = 0; k < 2; k++) {
    kit.box(wB, [LB, SH, WB], 0, [0, k * SH, 0], { material: white });
    for (let x = -LB / 2 + 3; x < LB / 2; x += 4.2) for (const sz of [-1, 1]) kit.box(wB, [2.6, SH - 1.2, 0.1], 0x2b3a4a, [x, k * SH + 0.6, sz * (WB / 2 + 0.05)]);
  }
  kit.box(wB, [LB + 0.6, 0.4, WB + 0.6], 0x3a3d42, [0, 2 * SH, 0]);
  const panelMat = kit.mat(0x1f3a6a, { unique: true, roughness: 0.2, metalness: 0.3, emissive: 0xffa040, emissiveIntensity: 0 });
  for (let x = -LB / 2 + 3; x < LB / 2 - 2; x += 3.2) for (const z of [-2.2, 2.2]) { const p = kit.box(wB, [2.6, 0.12, 3.4], 0, [x, 2 * SH + 0.9, z], { material: panelMat }); p.rotation.x = -0.45; }
  for (let x = -LB / 2 + 1.5; x <= LB / 2; x += 3.8) for (const z of [-WB / 2 + 1.2, WB / 2 - 1.2]) kit.rod(wB, [x, 0, z], [x, -22, z], 0.2, 0, { material: stiltMat });
  // rain tank + downpipe (S11)
  const TK = V3(9, H(9, 4), 4);
  const tankG = new THREE.Group(); tankG.position.copy(TK); scene.add(tankG); tankG.visible = false;
  const tankMat = kit.mat(0xbfd8e6, { unique: true, transparent: true, roughness: 0.2 }); tankMat.opacity = 0.45; tankMat.depthWrite = false;
  const tankShell = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 4.2, 18), tankMat); tankShell.position.y = 2.1; tankG.add(tankShell);
  const tankWater = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 1, 18), kit.mat(0x3a8fd0, { emissive: 0x1a5fa0, emissiveIntensity: 0.4 })); tankG.add(tankWater);
  const pipe = kit.rod(scene, [9, BY + 4 * SH, INN.z + WA / 2 + 0.4], [9, TK.y + 4.4, 4], 0.2, 0x8a9096); pipe.visible = false;
  const drops = []; for (let n = 0; n < 160; n++) { const m = kit.box(scene, [0.06, 0.9, 0.06], 0x9fd0f0, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; drops.push({ m, x: -30 + rP() * 60, z: INN.z - 14 + rP() * 28, ph: rP() }); }
  const pipeDots = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), kit.mat(0x6fc0ff, { emissive: 0x3aa8ff, emissiveIntensity: 0.9 })); m.visible = false; scene.add(m); pipeDots.push(m); }
  const smoke = []; for (let n = 0; n < 36; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 7, 5), kit.mat(0xe8e8e8, { unique: true, transparent: true })); m.visible = false; scene.add(m); smoke.push({ m, c: n % 6, ph: rP() }); }
  // snow (S10)
  const snowL = []; for (let n = 0; n < 900; n++) snowL.push({ x: -60 + rP() * 120, y: rP() * 40, z: -50 + rP() * 90, ph: rP() * 6 });
  const snow = inst(scene, kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 }), snowL.map(s => ({ p: [s.x, s.y, s.z], s: [0.18, 0.18, 0.18] })), null, false);
  snow.visible = false;

  // ---------------- workshop + quilts (S12-S13) ----------------
  const WS = V3(95, 0, -48); WS.y = H(WS.x, WS.z);
  gable(kit, scene, [WS.x, WS.y - 0.5, WS.z], [16, 5.5, 10], 0x5f7f96, 0x2b2b2b);
  kit.box(scene, [6, 4, 0.1], 0x2a211a, [WS.x - 2, WS.y - 0.5, WS.z + 5.02]);
  const yardY = WS.y;
  kit.box(scene, [44, 3.05, 18], 0xa99a7e, [WS.x + 14, yardY - 3, WS.z + 12]);
  const benches = [], saws = [], makers = [];
  for (let n = 0; n < 3; n++) {
    const bx = WS.x - 6 + n * 6, bz = WS.z + 9;
    kit.box(scene, [3.4, 0.9, 1.4], 0x8a6e52, [bx, yardY, bz]);
    kit.box(scene, [2.4, 0.18, 0.8], 0xd9a86c, [bx, yardY + 0.9, bz]);
    const sw = kit.box(scene, [1.2, 0.08, 0.3], 0xc9ccd0, [bx, yardY + 1.15, bz + 0.3]); saws.push({ sw, bx, bz, n });
    makers.push(local(kit, scene, [bx, yardY, bz + 1.2], [0x3a7a5a, 0xb8402f, 0x2f6fb3][n]));
  }
  const chairs = [];
  const chairGeo = () => { const g = new THREE.Group(); kit.box(g, [0.9, 0.12, 0.9], 0xd9a86c, [0, 0.8, 0]); kit.box(g, [0.12, 1.0, 0.9], 0xd9a86c, [-0.4, 0.9, 0]); for (const [dx, dz] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) kit.box(g, [0.1, 0.8, 0.1], 0xb8895a, [dx, 0, dz]); return g; };
  for (let n = 0; n < 8; n++) { const c = chairGeo(); c.position.set(WS.x - 8 + n * 2.0, yardY, WS.z + 14); c.rotation.y = -Math.PI / 2; c.visible = false; scene.add(c); chairs.push(c); }
  const QC = [['#d8362f', '#f2c14e', '#f3efe6', '#2f6fb3'], ['#3a9a6a', '#f3efe6', '#e8762e', '#8a4fb0'], ['#1d3557', '#e9c46a', '#f6f1e3', '#b8402f'], ['#f2c14e', '#5f7f96', '#f3efe6', '#3a7a5a']];
  const quilts = [];
  const LX0 = WS.x + 12, LZ = WS.z + 10;
  for (let n = 0; n < 9; n++) {
    const geo = new THREE.PlaneGeometry(2.2, 2.7, 6, 1); geo.translate(0, -1.35, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: quiltTexture(n + 3, QC[n % 4]), side: THREE.DoubleSide, roughness: 0.9 }));
    m.position.set(LX0 + n * 2.5, yardY + 3.6, LZ); m.castShadow = true; scene.add(m);
    quilts.push({ m, base: geo.attributes.position.array.slice(), n });
  }
  for (const x of [LX0 - 1.5, LX0 + 11, LX0 + 22.5]) kit.box(scene, [0.18, 3.9, 0.18], 0x6b4f36, [x, yardY - 0.2, LZ]);
  kit.rod(scene, [LX0 - 1.5, yardY + 3.62, LZ], [LX0 + 22.5, yardY + 3.62, LZ], 0.025, 0xeeeeee);
  const quilters = []; for (let n = 0; n < 4; n++) quilters.push(local(kit, scene, [LX0 + 2 + n * 5.5, yardY, LZ + 2.4], [0x8a3b6a, 0xd8362f, 0x2f6fb3, 0xe8762e][n]));
  on(t => {
    const wind = 1 + (t >= T0(10) && t < T0(12) ? 1.5 : 0);
    quilts.forEach(q => { const p = q.m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = q.base[i * 3], y = q.base[i * 3 + 1]; p.setZ(i, Math.sin(t * 3.2 + x * 1.8 + q.n) * 0.28 * wind * (-y / 2.7)); } p.needsUpdate = true; q.m.geometry.computeVertexNormals(); });
    saws.forEach(s => { s.sw.position.x = s.bx + 0.5 * Math.sin(t * 9 + s.n); });
    makers.forEach((m, n) => { m.rotation.z = 0.08 * Math.sin(t * 9 + n); });
    quilters.forEach((q, n) => { q.position.x = LX0 + 2 + n * 5.5 + Math.sin(t * 0.7 + n) * 1.2; });
  });

  // ---------------- coins (S15) ----------------
  const coins = []; for (let n = 0; n < 46; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.4, 14), kit.mat(0xf2c14e, { metalness: 0.6, roughness: 0.3, emissive: 0xb07a10, emissiveIntensity: 0.4 })); m.visible = false; scene.add(m); coins.push({ m, to: villageSpots[(n * 7) % villageSpots.length], t0: n * 0.055 }); }

  // ---------------- visiting guests on the path (S16-S17) ----------------
  const visitors = []; for (let n = 0; n < 14; n++) { const p = local(kit, scene, [0, 0, 0], CLOTH[(n + 2) % 8]); p.visible = false; visitors.push({ p, ph: n / 14 }); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wingPivots = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wingPivots.forEach(w => (w.rotation.x = w.userData.side * 1.45));
  const GSG = 1.2;
  const GUSF = V3(-6, 0, -1.5), GSF = 3.4;
  GUSF.y = Math.max(H(GUSF.x, GUSF.z), 0) + 2.2;
  const rockF = new THREE.Mesh(ico, kit.mat(0x8c867c, { flatShading: true })); rockF.scale.set(3.4, GUSF.y + 0.4, 3.0); rockF.position.set(GUSF.x, -0.4, GUSF.z); rockF.castShadow = true; scene.add(rockF);
  const rockTop = kit.box(scene, [3.6, 0.3, 3.2], 0x9a948a, [GUSF.x, GUSF.y - 0.3, GUSF.z]);

  // ---------------- overlays ----------------
  const hud = [];
  const H_ = (s, a, b, sx, sy, frac, name) => { s.visible = false; s.name = name || 'hud'; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.02, Y2 = 0.72;
  const YEL = { color: '#ffd34a' }, RED = { color: '#ff7a5c' }, BLU = { color: '#8fd6ff' };
  const wn = {
    ferry: wAt(/^ferry/i, 0), concrete: wAt(/^concrete/i, 1), blast: wAt(/^blast/i, 2), car: wAt(/^car/i, 2), stages: wAt(/^stages/i, 3), legs: wAt(/^legs/i, 4),
    steel: wAt(/^steel/i, 5), bedrock: wAt(/^bedrock/i, 5), touched: wAt(/^touched/i, 6), ocean: wAt(/^ocean/i, 7), x: wAt(/^(x|ex)/i, 8), shore: wAt(/^shore/i, 8),
    four: wAt(/^(four|4)/i, 9), n29: wAt(/^(twenty|29)/i, 9), sea: wAt(/^sea/i, 9), heat: wAt(/^heat/i, 10), forty: wAt(/^(forty|40)/i, 11), sun: wAt(/^sun/i, 11), stoves: wAt(/^stoves/i, 11),
    hire: wAt(/^hire/i, 12), chairs: wAt(/^chairs/i, 13), quilt: wAt(/^quilt/i, 13), full: wAt(/^full/i, 14), stilts: wAt(/^stilts/i, 14), sail: wAt(/^sail/i, 14),
    profits: wAt(/^profits/i, 15), island: wAt(/^island/i, 15), y2013: wAt(/^(two|2013)/i, 16), arch: wAt(/^architect/i, 16),
  };
  const at = (w, i, d) => w ?? T0(i) + d;
  H_(lbl('FOGO ISLAND'), 0.25, T0(1), 0, Y1, 0.09);
  H_(lbl('CANADA', BLU), 0.9, T0(1), 0, Y2, 0.07);
  H_(lbl('CONCRETE BOX'), at(wn.concrete, 1, 1.4) - 0.1, T0(2), 0, Y1, 0.085);
  H_(lbl('BLASTED ROCK', RED), at(wn.blast, 2, 1.0), T0(3), 0, Y1, 0.085);
  H_(lbl('CAR PARK VIEW', RED), at(wn.car, 2, 2.8), T0(3), 0, Y2, 0.075);
  H_(lbl('FISHING STAGES', YEL), at(wn.stages, 3, 2.4) - 0.2, T0(4), 0, Y1, 0.08);
  H_(lbl('SHEDS ON LEGS', YEL), at(wn.legs, 4, 2.6) - 0.2, T0(5), 0, Y1, 0.08);
  H_(lbl('STEEL STILTS', YEL), at(wn.steel, 5, 1.5), T0(6), 0, Y1, 0.085);
  H_(lbl('INTO BEDROCK'), at(wn.bedrock, 5, 3.0), T0(6), 0, Y2, 0.075);
  H_(lbl('ROCK UNTOUCHED', { color: '#9be37a' }), at(wn.touched, 6, 2.0) - 0.4, T0(7), 0, Y1, 0.08);
  H_(kit.bubble(scene, 'Sea view?', [0, 0, 0], 1), T0(7) + 0.4, T0(8), -0.35, 1.0, 0.11, 'bub');
  H_(lbl('ONE SEA END', RED), at(wn.ocean, 7, 1.8), T0(8), 0.1, 0.62, 0.075);
  H_(lbl('X PLAN', YEL), at(wn.x, 8, 2.0), T0(9), 0, Y1, 0.1);
  H_(lbl('ROOMS ALONG SEA'), at(wn.shore, 8, 3.6) - 0.3, T0(9), 0, Y2, 0.07);
  H_(lbl('4 STOREYS', YEL), at(wn.four, 9, 1.0), T0(10), 0, Y1, 0.09);
  const roomCount = H_(liveLabelOf('#ffd34a', 9), at(wn.n29, 9, 2.0), T0(10), 0, Y2, 0.08, 'count');
  H_(lbl('WATER + HEAT', BLU), at(wn.heat, 10, 2.0) - 0.8, T0(11), 0, Y1, 0.085);
  H_(lbl('40,000 L TANK', BLU), at(wn.forty, 11, 1.4), at(wn.sun, 11, 3.2) - 0.05, 0, Y1, 0.085);
  H_(lbl('SOLAR HOT WATER', YEL), at(wn.sun, 11, 3.2), T0(12), 0, Y1, 0.075);
  H_(lbl('WOOD STOVES', { color: '#ffb057' }), at(wn.stoves, 11, 5.0), T0(12), 0, Y2, 0.075);
  H_(lbl('HIRE THE ISLAND', YEL), at(wn.hire, 12, 2.2), T0(13), 0, Y1, 0.075);
  H_(lbl('ISLAND-MADE CHAIRS'), at(wn.chairs, 13, 1.4), T0(14), 0, Y1, 0.065);
  H_(lbl('HANDMADE QUILTS', YEL), at(wn.quilt, 13, 3.6), T0(14), 0, Y2, 0.07);
  H_(lbl('BOLTED TO BEDROCK', RED), at(wn.stilts, 14, 3.5), T0(15), 0, Y1, 0.065);
  H_(lbl('PROFITS STAY', YEL), at(wn.profits, 15, 1.2), T0(16), 0, Y1, 0.085);
  H_(lbl('BACK TO THE ISLAND'), at(wn.island, 15, 3.0) - 0.3, T0(16), 0, Y2, 0.065);
  H_(lbl('OPENED 2013', YEL), at(wn.y2013, 16, 1.0), T0(17), 0, Y1, 0.09);
  H_(lbl('FOGO ISLAND'), T0(17) + 0.2, END + 1, 0, 1.24, 0.11);
  H_(lbl('INN'), T0(17) + 0.4, END + 1, 0, 0.98, 0.1);
  H_(lbl('Newfoundland · Canada', { color: '#ffe9c2' }), T0(17) + 0.9, T0(18), 0, 0.72, 0.06);
  H_(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.5, END + 1, 0.46, -0.42, 0.11, 'next');
  const bubFull = kit.bubble(scene, 'Full speed ahead!', [0, 0, 0], 1.0); bubFull.visible = false; bubFull.name = 'full';
  const bubHuh = kit.bubble(scene, '...?', [0, 0, 0], 0.9); bubHuh.visible = false; bubHuh.name = 'huh';
  function liveLabelOf(color, maxChars) {
    const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
    const g = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
    s.scale.set(c.width / c.height, 1, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone(); scene.add(s);
    let last = null;
    s.userData.set = text => { if (text === last) return; last = text; if (text.length > maxChars) console.error(`liveLabel overflow: "${text}"`);
      g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(text, c.width / 2, c.height / 2); g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true; };
    return s;
  }

  // ---------------- timeline ----------------
  const winOn = n => at(wn.n29, 9, 2.0) - 0.9 + n * (1.6 / 28);
  const rotAt = T0(8) + 0.9, wBAt = (wn.x ?? T0(8) + 2.0) - 0.3;
  on(t => {
    setGolden(prog(t, T0(16) - 0.1, 1.4));
    // hook ferry + wake
    const fx = t < T0(16) ? -34 + t * 4.5 : -150 + (t - T0(16)) * 6;
    ferry.position.set(fx, 0.15 * Math.sin(t * 1.3), t < T0(16) ? 100 : 70); ferry.rotation.z = 0.02 * Math.sin(t * 1.1);
    wake.forEach((w, n) => { const k = ((t * 2 + n / 24 * 6) % 6) / 6; w.position.set(ferry.position.x - 18 - k * 40, 0.1, ferry.position.z + (n % 2 ? 1 : -1) * (2 + k * 8)); w.scale.set(1 + k * 2, 1, 1 - 0.7 * k); });

    // naive box S1-S2
    naive.visible = t >= T0(1) && t < T0(3);
    park.visible = naive.visible;
    if (naive.visible) { const k = prog(t, T0(1) + 0.2, 0.6, ease.in); naive.position.set(NB.x, NB.y + 40 * (1 - k), NB.z); }
    const bl = at(wn.blast, 2, 1.0);
    debris.forEach(d => { d.m.visible = t >= bl - 0.1 && t < T0(3); if (!d.m.visible) return; const u = t - bl + 0.1; const r = 14 + d.v * u; d.m.position.set(NB.x + Math.cos(d.a) * r, Math.max(H(NB.x + Math.cos(d.a) * r, NB.z + Math.sin(d.a) * r * 0.8) + 0.4, 1 + d.up * u - 9 * u * u), NB.z + Math.sin(d.a) * r * 0.8); d.m.rotation.set(u * 4, u * 3, 0); });
    cracks.forEach((c, n) => { c.visible = t >= bl + n * 0.04 && t < T0(3); if (c.visible) c.scale.x = prog(t, bl + n * 0.04, 0.4, ease.out) + 0.01; });
    // moss under the naive box disappears; comes back for the stilts
    const mossGone = t >= T0(1) + 0.8 && t < T0(3);
    if (t >= T0(1) && t < T0(3) + 0.2) {
      mossL.forEach((m, i) => { const inside = Math.abs(m.x - NB.x) < 24 && Math.abs(m.z - NB.z) < 11; const k = inside && mossGone ? 0.01 : 1; setInst(moss, i, [m.x, m.y + 0.1, m.z], [m.s * 1.4 * k, m.s * 0.4 * k, m.s * k]); });
      moss.instanceMatrix.needsUpdate = true;
    }

    // the inn
    const innOn = t >= T0(5);
    wA.visible = innOn; tipGlass.visible = true;
    const nSt = t < at(wn.four, 9, 1.0) - 0.6 ? 2 : 4;
    storeys.forEach((g, k) => { g.visible = k < 2 || (t >= at(wn.four, 9, 1.0) - 0.6 + (k - 2) * 0.35); if (k >= 2 && g.visible) { const s = t < T0(10) ? prog(t, at(wn.four, 9, 1.0) - 0.6 + (k - 2) * 0.35, 0.4, ease.back) : 1; g.scale.set(1, Math.max(0.01, s), 1); } });
    const topY = storeys.reduce((a, g, k) => g.visible ? (k + g.scale.y) * SH : a, 0);
    roofA.position.y = Math.max(2 * SH, topY);
    tipGlass.scale.set(1, 1, 1);
    deck.visible = t >= T0(9);
    chimneys.forEach(c => (c.visible = t >= T0(9)));
    // S5: stilts drill down into the rock
    const dk = t < T0(6) ? prog(t, T0(5) + 0.3, 2.4, ease.inOut) : 1;
    stiltsA.forEach(r => kit.growRod(r, 0.02 + 0.98 * dk));
    bits.forEach(b => { b.b.visible = t >= T0(5) && t < T0(6) && dk < 1; if (b.b.visible) { b.b.position.set(b.x, -22 * (0.02 + 0.98 * dk) - 0.4, b.z); b.b.rotation.y = t * 20; } });
    wA.position.y = BY + (t < T0(6) ? 1.2 * Math.sin(t * 25) * 0.02 * (1 - dk) : 0);
    // S8: wing A swings parallel to the shore; wing B crosses in
    const rk = prog(t, rotAt, 1.4, ease.inOut);
    wA.rotation.y = lerp(-Math.PI / 2, 0, rk);
    wB.visible = t >= wBAt;
    if (wB.visible) { const k = prog(t, wBAt, 1.0, ease.back); wB.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); wB.rotation.y = lerp(0, -1.05, prog(t, wBAt, 1.2, ease.out)); }
    // windows light (S9 onward)
    windows.forEach((w, n) => { const lit = t >= winOn(n); w.material.emissiveIntensity = lit ? (t < T0(10) ? 0.9 + 0.5 * Math.max(0, 1 - (t - winOn(n)) * 3) : (t >= T0(16) ? 0.9 : 0.25)) : 0; });
    roomCount.userData.set(`${windows.filter((w, n) => t >= winOn(n)).length} ROOMS`.slice(0, 9));
    // guests crowd the sea tip (S7)
    guests.forEach(({ p, n }) => {
      p.visible = t >= T0(7) && t < T0(8) + 0.5;
      if (!p.visible) return;
      const k = prog(t, T0(7) + n * 0.08, 1.4, ease.out);
      p.position.set(lerp(-18 + n * 1.5, LA / 2 - 1.2 - (n % 3) * 0.8, k) + Math.sin(t * 9 + n) * 0.12, 0.22, -3.5 + (n % 5) * 1.6 + Math.sin(t * 7 + n) * 0.1);
      p.rotation.y = 0;
    });
    // snow S10
    snow.visible = t >= T0(10) && t < T0(11) + 0.3;
    if (snow.visible) { snowL.forEach((s, i) => { const y = ((s.y - t * 6) % 40 + 40) % 40, x = ((s.x + t * 14 + 60) % 120) - 60; setInst(snow, i, [x, y, s.z + Math.sin(t * 2 + s.ph)], [0.18, 0.18, 0.18]); }); snow.instanceMatrix.needsUpdate = true; }
    // S11 rain, tank, sun, stoves
    const s11 = t >= T0(11) && t < T0(12);
    tankG.visible = t >= T0(11) && t < T0(12); pipe.visible = tankG.visible;
    tankWater.scale.y = 0.2 + 3.6 * (s11 ? prog(t, T0(11) + 0.4, 2.4) : 1); tankWater.position.y = tankWater.scale.y / 2 + 0.1;
    drops.forEach(d => { d.m.visible = s11; if (!s11) return; const u = ((t * 1.6 + d.ph) % 1); d.m.position.set(d.x, lerp(42, BY + 4 * SH + 0.6, u), d.z); });
    pipeDots.forEach((m, n) => { m.visible = s11; if (!s11) return; const u = ((t * 0.9 + n / 14) % 1); m.position.set(9, lerp(BY + 4 * SH, TK.y + 4.4, u), lerp(INN.z + WA / 2 + 0.4, 4, u)); });
    panelMat.emissiveIntensity = t >= at(wn.sun, 11, 3.2) && t < T0(12) ? 0.5 + 0.4 * Math.sin(t * 6) : 0;
    const smokeOn = t >= at(wn.stoves, 11, 5.0) - 0.6 && t < T0(12) || t >= T0(16);
    smoke.forEach(s => { s.m.visible = smokeOn; if (!smokeOn) return; const u = ((t * 0.5 + s.ph) % 1); const c = chimneys[s.c]; const wp = c.getWorldPosition(V3(0, 0, 0)); s.m.position.set(wp.x + u * 3, wp.y + 1.4 + u * 5, wp.z); s.m.scale.setScalar(0.4 + u * 1.6); s.m.material.opacity = 0.75 * (1 - u); });
    // workshop chairs pop in
    chairs.forEach((c, n) => { const ta = at(wn.chairs, 13, 1.4) - 0.8 + n * 0.22; c.visible = t >= Math.min(ta, T0(12) + 1.2 + n * 0.3); if (c.visible) { const k = prog(t, Math.min(ta, T0(12) + 1.2 + n * 0.3), 0.35, ease.back); c.scale.setScalar(Math.max(0.01, k)); } });
    // coins S15
    coins.forEach(c => { const ta = T0(15) + 0.4 + c.t0; c.m.visible = t >= ta && t < T0(16); if (!c.m.visible) return; const u = prog(t, ta, 1.6, ease.inOut); const a = V3(INN.x, BY + 4 * SH + 1, INN.z); c.m.position.lerpVectors(a, c.to, u); c.m.position.y += Math.sin(u * Math.PI) * 14; c.m.rotation.set(t * 5, 0, t * 3); if (u >= 1) c.m.visible = t < ta + 1.8; });
    // visitors walk up the path at golden hour
    visitors.forEach(v => { v.p.visible = t >= T0(16); if (!v.p.visible) return; const u = (t * 0.035 + v.ph) % 1; const x = lerp(70, 14, u), z = -32 - 6 * Math.sin(x * 0.03) + (v.ph * 10 % 2 > 1 ? 1 : -1); v.p.position.set(x, H(x, z) + Math.abs(Math.sin(t * 8 + v.ph * 20)) * 0.06, z); v.p.rotation.y = Math.PI; });
    // stilts glow in the gag
    stiltMat.emissiveIntensity = t >= at(wn.stilts, 14, 3.5) - 0.2 && t < T0(15) ? 0.6 + 0.4 * Math.sin(t * 10) : 0;

    // Gus
    let gOn = false;
    head.rotation.set(0, 0, 0); bubFull.visible = false; bubHuh.visible = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(GSG);
      const dw = deck.getWorldPosition(V3(0, 0, 0));
      const lt = t - T0(14);
      const hop = prog(t, T0(14), 0.5, ease.out);
      gus.position.set(dw.x + 0.05, dw.y + 0.08 + 2.5 * (1 - hop), dw.z);
      gus.rotation.y = 0;
      const spin = lt > 0.5 && t < at(wn.stilts, 14, 3.5);
      wheel.rotation.x = -Math.max(0, Math.min(lt, at(wn.stilts, 14, 3.5) - T0(14)) - 0.5) * 7;
      gus.userData.flap(t, hop < 0.98 || spin && Math.sin(t * 3) > 0.3); if (!(hop < 0.98 || spin && Math.sin(t * 3) > 0.3)) fold();
      head.rotation.z = spin ? 0.25 + 0.1 * Math.sin(t * 12) : -0.2;
      if (!spin && lt > 1) head.rotation.y = 0.6 * Math.sin((t - at(wn.stilts, 14, 3.5)) * 3);
      gus.position.y += spin ? Math.abs(Math.sin(t * 10)) * 0.1 : 0;
      bubFull.visible = lt > 0.6 && t < at(wn.stilts, 14, 3.5) - 0.2;
      if (bubFull.visible) { bubFull.position.set(gus.position.x - 1.0, gus.position.y + 2.2, gus.position.z + 0.4); kit.popScale(bubFull, prog(t, T0(14) + 0.6, 0.3, ease.back)); }
      bubHuh.visible = t >= at(wn.sail, 14, 4.6) - 0.3;
      if (bubHuh.visible) { bubHuh.position.set(gus.position.x - 0.8, gus.position.y + 2.0, gus.position.z + 0.4); kit.popScale(bubHuh, prog(t, at(wn.sail, 14, 4.6) - 0.3, 0.3, ease.back)); }
    } else if (t >= T0(18) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(18), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(0, 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      const ac = finalAng(clamp((t - T0(18)) / Math.max(1, END - T0(18)))), faceAng = Math.atan2(-Math.cos(ac), Math.sin(ac));
      gus.rotation.y = faceAng + 0.55;
      head.rotation.y = -0.35 + 0.25 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.05 * (land >= 0.98);
    }
    gus.visible = gOn;
  });
  function finalAng(u) { return lerp(-0.45, 0.2, u); }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => {
    hud.forEach(h => { const onn = t >= h.a && t < h.b; if (!onn) { h.s.visible = false; return; } placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35))); });
    avoidBand(cam, bubFull, 0.40, 0.60); avoidBand(cam, bubHuh, 0.40, 0.60);
  });
  const roofTop = BY + 4 * SH;
  dir
    // S0 hook: fast low run along the boulder shore toward the empty site
    .follow(0, (t, u) => {
      const x = lerp(250, 34, u), z = zs(x) + lerp(4.5, 14, sm((u - 0.6) / 0.4));
      return { pos: [x, 4.2 + 0.3 * Math.sin(u * 17) + 4 * sm((u - 0.7) / 0.3), z], look: [x - 15, lerp(0.8, 2.5, u), zs(x - 15) - lerp(4, 12, u)] };
    }, { fov: 56 })
    // S1 the box slams down onto the shore
    .add({ t0: T0(1), orbit: { center: [0, 4, -12], radius: 62, radius2: 46, height: 10, height2: 7, a0: 0.55, a1: 0.15, lookY: 4 }, push: 0, drift: 0, fov: 50 })
    // S2 crawl along the foot of the box (cracks, flying rock), then up and over to the car park behind
    .follow(T0(2), (t, u) => {
      const r = sm((u - 0.45) / 0.55);
      const ry = sm(r * 2.2), rz = sm((r - 0.3) / 0.7);
      return { pos: [lerp(-30, 10, u), lerp(3.2, 26, ry), lerp(8, -27, rz)], look: [lerp(-18, 2, u), lerp(2, 0, r), lerp(-8, -48, r)] };
    })
    // S3-S4 glide along the fishing stages, closing in on their legs
    .follow(T0(3), (t, u) => {
      const x = lerp(-175, -80, u), z = zs(x) + lerp(24, 15, u);
      return { pos: [x, lerp(7, 2.6, sm(u * 1.3)), z], look: [x + 9, lerp(2.5, 1.6, u), zs(x + 9) + 4] };
    })
    // S5 stilts drill down: low orbit beside the hovering wing
    .follow(T0(5), (t, u) => {
      const z = lerp(30, -14, u);
      return { pos: [INN.x + lerp(15, 11, u), lerp(3.2, 5.5, u), z], look: [INN.x, lerp(3.5, 4.5, u), z - 9] };
    }, { fov: 56 })
    // S6 low crawl under the building between the stilt rows
    .follow(T0(6), (t, u) => {
      const z = lerp(26, -22, u), x = INN.x + 0.6 + Math.sin(u * 4) * 0.8;
      return { pos: [x, Math.min(BY - 1.0, Math.max(H(x, z), 0) + 1.7), z], look: [x - 1.5, Math.max(H(x, z - 10), 0) + 0.4, z - 10] };
    }, { fov: 58 })
    // S7 guests crowd the one sea end
    .follow(T0(7), (t, u) => {
      return { pos: [INN.x + lerp(9, 5, u), BY + 2 * SH + lerp(6, 4.5, u), INN.z + 22 + lerp(14, 9, u)], look: [INN.x, BY + 2 * SH + 0.5, INN.z + 19] };
    })
    // S8 high orbit: the wing swings along the shore, the second wing crosses into an X
    .add({ t0: T0(8), orbit: { center: [INN.x, 0, INN.z - 4], radius: 50, radius2: 40, height: 74, height2: 62, a0: 0.5, a1: -0.2, lookY: 4 }, push: 0, drift: 0 })
    // S9 rise up the sea facade as storeys stack and rooms light
    .follow(T0(9), (t, u) => {
      const x = lerp(-22, 14, u);
      return { pos: [x, lerp(BY + 1, roofTop + 9, ease.inOut(u)), INN.z + lerp(24, 30, u)], look: [x * 0.4, lerp(BY + 2, roofTop - 2, ease.inOut(u)), INN.z] };
    })
    // S10 snow blows across the inn
    .add({ t0: T0(10), orbit: { center: [INN.x, BY, INN.z], radius: 44, radius2: 34, height: 8, height2: 12, a0: -0.7, a1: -0.15, lookY: 6 }, push: 0, drift: 0 })
    // S11 rain down the pipe into the tank, then up to the solar roof and chimneys
    .follow(T0(11), (t, u) => {
      const a = sm(u / 0.5), b = sm((u - 0.5) / 0.5);
      const pos = [lerp(lerp(20, 18, a), 8, b), lerp(lerp(roofTop + 6, 5, a), roofTop + 12, b), lerp(lerp(22, 18, a), 16, b)];
      const look = [lerp(9, -2, b), lerp(lerp(roofTop, 3, a), BY + 2 * SH, b), lerp(lerp(2, 4, a), INN.z - 9, b)];
      return { pos, look };
    })
    // S12-S13 workshop yard: benches, chairs, then the quilts on the line
    .follow(T0(12), (t, u) => {
      const x = lerp(WS.x - 16, LX0 + 20, u);
      return { pos: [x, yardY + lerp(2.0, 2.4, u), WS.z + 17.6 - 2.5 * sm((u - 0.5) / 0.5)], look: [x + 5, yardY + lerp(1.0, 2.2, u), WS.z + lerp(10, 9, u)] };
    })
    // S14 Gus at the wheel on the prow, then swing out to show the inn going nowhere
    .follow(T0(14), (t, u) => {
      const k = sm((u - 0.55) / 0.45);
      const g = V3(INN.x + LA / 2 - 3, roofTop, INN.z);
      const near = [g.x + 2.2, g.y + 2.3, g.z + 6.2], far = [g.x + 44, g.y + 3, g.z + 56];
      return { pos: [lerp(near[0], far[0], k), lerp(near[1], far[1], k), lerp(near[2], far[2], k)], look: [lerp(g.x + 0.6, g.x - 16, k), lerp(g.y + 1.3, g.y - 9, k), lerp(g.z, g.z, k)] };
    }, { fov: 50 })
    // S15 profits fly back to the village
    .follow(T0(15), (t, u) => {
      return { pos: [lerp(30, 120, u), lerp(34, 44, u), lerp(30, -10, u)], look: [lerp(20, 170, u), lerp(14, 4, u), lerp(-10, -110, u)] };
    })
    // S16-S17 golden hour: orbit the X from the sea, rising
    .add({ t0: T0(16), orbit: { center: [INN.x, BY + 4, INN.z], radius: 44, radius2: 30, height: -2, height2: 7, a0: -1.0, a1: 1.0, lookY: 3 }, push: 0, drift: 0 })
    // S18 Gus on his rock in front of the stilts, camera gliding alongside
    .follow(T0(18), (t, u) => {
      const d = 30, a = finalAng(u), cy = GUSF.y + 0.75 * GSF;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + 0.163 * d, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + 0.163 * d, GUSF.z] };
    }, { fov: 34 });
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });
  // the S16 orbit spans two sentences; give it a smooth ease that never stops
  dir.shots[dir.shots.length - 2].ease = x => x;

  dir.punch([wn.ferry, T0(1) + 0.8, wn.blast, wn.car, wn.stages, wn.legs, wn.bedrock, wn.touched, wn.ocean, wn.x, wn.four, wn.n29, wn.forty, wn.sun, wn.hire, wn.quilt, wn.full, wn.stilts, wn.profits, wn.y2013, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.8, type: 'thud' }, { t: at(wn.blast, 2, 1.0), type: 'thud' }, { t: T0(5) + 2.7, type: 'thud' }, { t: rotAt + 1.4, type: 'thud' },
    { t: winOn(28), type: 'ding' }, { t: at(wn.stilts, 14, 3.5), type: 'thud' }, { t: T0(15) + 1.8, type: 'ding' });

  scene.updateMatrixWorld(true);
  if (DEBUG_LABELS) checkLabels(scene, camera, t => updaters.forEach(f => f(t)), dir, 0, END, 0.25);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
