// Osanbashi Pier terminal (Yokohama): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: shoreline along z at x = -240, the pier runs out to sea along +x (x -240..240, z -50..50).
// The terminal is 430 m long (x -215..215) and 70 m wide (z -35..35). Metres. Water at y = -3, pier deck at y = 0.
import { withFollow, screenPlace, toScreen, setRod, unitRod, facadeTex, texMat, block, inst, plankTex, shipTex, heightSurf, range, grassTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const W = words || [];
  const wt = (re, i) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : T0(i) + 0.8; };
  if (renderer) renderer.localClippingEnabled = true;
  scene.fog.near = 450; scene.fog.far = 1800;

  // ---------------- roof shape: the folded wooden landscape ----------------
  const BX0 = -215, BX1 = 215, BZ = 35;
  const roofH = (x, z) => {
    const r = sm((x - BX0) / 75);
    const tip = 1 - 0.28 * sm((x - 180) / 35);
    return r * tip * (10.6 + 2.6 * Math.sin((x + 170) / 430 * Math.PI * 4) + 1.3 * Math.cos(z / BZ * Math.PI * 0.9 + x / 55));
  };
  let foldFront = 1e9;                                   // x of the folding wave (S4); everything west of it is up
  const fold = x => sm((foldFront - x) / 70);
  const H = (x, z) => roofH(x, z) * fold(x);
  // highest point (for the 15 m beat), searched west of the ships
  let top = { x: 0, z: 0, h: 0 };
  for (let x = -200; x < -60; x += 1) for (let z = -35; z <= 35; z += 1) { const h = roofH(x, z); if (h > top.h) top = { x, z, h }; }

  // ---------------- sea, pier, shore ----------------
  kit.water(scene, [5000, 5000], [600, -3, 0]);
  kit.box(scene, [480, 3.6, 100], 0xcfc9be, [0, -3.6, 0]);                       // pier deck
  kit.box(scene, [480, 0.8, 0.6], 0x8a8f94, [0, 0, 50]); kit.box(scene, [480, 0.8, 0.6], 0x8a8f94, [0, 0, -50]);
  for (let x = -230; x < 240; x += 14) for (const z of [-48.5, 48.5]) kit.box(scene, [0.9, 0.9, 0.9], 0x3a3f45, [x, 0, z]);   // bollards
  kit.box(scene, [1800, 3.6, 2400], P.ground, [-1140, -3.6, 0]);                 // land
  kit.box(scene, [2, 1.0, 2400], 0x9a948a, [-241, 0, 0]);                        // quay edge
  const solids = [];
  // promenade + park strip along the shore, harbor road behind it
  kit.box(scene, [26, 0.15, 2400], 0xd8cfbd, [-253, 0, 0]);
  kit.box(scene, [34, 0.12, 2400], 0x9ccf7a, [-283, 0, 0]);
  kit.box(scene, [18, 0.14, 2400], 0x4a4f55, [-309, 0, 0]);
  for (let z = -1200; z < 1200; z += 9) kit.box(scene, [0.35, 0.16, 4], 0xf4f1ea, [-309, 0, z]);
  kit.box(scene, [40, 0.16, 100], 0xd8cfbd, [-228, 0, 0]);                       // plaza at the pier root
  const rT = rng(5);
  for (let z = -900; z < 900; z += 11) if (Math.abs(z) > 56) kit.tree(scene, [-275 + rT() * 14, 0, z + rT() * 4], 1.3 + rT() * 0.6);
  // lamp posts, benches, flower boxes along the promenade (close detail for the hook)
  for (let z = -700; z < 700; z += 8) {
    if (Math.abs(z) < 54) continue;
    kit.box(scene, [0.3, 5.5, 0.3], 0x2f3439, [-244.5, 0, z]);
    kit.box(scene, [1.4, 0.35, 0.6], 0xfff1c9, [-244.5, 5.5, z], { emissive: 0xffe2a0, emissiveIntensity: 0.4 });
    if ((z / 8) % 3 === 0) kit.box(scene, [1.2, 0.6, 3.2], 0x7a5638, [-249, 0, z + 3]);
    if ((z / 8) % 4 === 1) { kit.box(scene, [2.4, 0.9, 2.4], 0xb7aa96, [-262, 0, z]); kit.box(scene, [2.0, 0.6, 2.0], [0xe8402f, 0xf2c14e, 0xd96aa8][(z / 8 + 99) % 3], [-262, 0.9, z]); }
  }
  for (let z = -700; z < 700; z += 2.4) if (Math.abs(z) > 54) kit.box(scene, [0.12, 1.1, 0.12], 0x6d7378, [-240.6, 0, z]);   // quay railing
  kit.box(scene, [0.15, 0.12, 1400], 0x6d7378, [-240.6, 1.1, 0]);

  // city: low blocks, a few towers, a big wheel
  const fac = facadeTex({ bays: 4, floors: 5, wall: '#d3d8dc', glass: '#5b7a96', glass2: '#7c9ab3', seed: 3 });
  const facB = facadeTex({ bays: 6, floors: 4, wall: '#e0dbd2', glass: '#61788b', glass2: '#8aa0ae', seed: 9 });
  const rC = rng(11);
  for (let x = -1000; x < -330; x += 26) for (let z = -900; z < 900; z += 26) {
    if (rC() > 0.82) continue;
    const near = x > -420, h = near ? 8 + rC() * 22 : 12 + Math.pow(rC(), 2) * 60;
    const w = 14 + rC() * 8, d = 14 + rC() * 8;
    block(scene, kit, [w, h, d], [x + 13, 0, z + 13], rC() < 0.5 ? fac : facB, { bay: 10, story: 12 });
  }
  [[-470, -520, 300], [-430, -430, 180], [-520, -380, 160], [-470, -640, 140], [-560, -560, 200], [-600, 300, 120], [-640, 420, 150]].forEach(([x, z, h], n) =>
    block(scene, kit, [30, h, 30], [x, 0, z], n % 2 ? fac : facB, { bay: 10, story: 12 }));
  const wheel = new THREE.Group(); wheel.position.set(-380, 58, -300); wheel.rotation.y = Math.PI / 2; scene.add(wheel);
  const wheelSpin = new THREE.Group(); wheel.add(wheelSpin);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(52, 1.2, 6, 48), kit.mat(0xeeeeee)); wheelSpin.add(ring);
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2;
      const sp = unitRod(wheelSpin, 0.35, kit.mat(0xcfd3d6)); setRod(sp, V3(0, 0, 0), V3(Math.cos(a) * 52, Math.sin(a) * 52, 0));
      const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 3.4, 3), kit.mat(P.cars[k % 6])); cab.position.set(Math.cos(a) * 52, Math.sin(a) * 52 - 2, 0); wheelSpin.add(cab); }
    kit.box(scene, [3, 58, 3], 0xcfd3d6, [-380, 0, -312]); kit.box(scene, [3, 58, 3], 0xcfd3d6, [-380, 0, -288]); }
  on(t => (wheelSpin.rotation.z = t * 0.12));

  // ---------------- traffic + promenade people ----------------
  const cars = [];
  for (let n = 0; n < 46; n++) { const d = n % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], d > 0 ? -Math.PI / 2 : Math.PI / 2), x: -309 + d * 4, v: d * (11 + (n % 5) * 1.6), z0: (n * 53) % 1200 }); }
  on(t => cars.forEach(o => o.c.position.set(o.x, 0, -600 + (((o.z0 + o.v * t) % 1200) + 1200) % 1200)));
  const strollers = [];
  for (let n = 0; n < 120; n++) strollers.push({ p: kit.person(scene, [0, 0, 0]), x: -247 - (n % 4) * 2.3, v: (n % 3 ? 1 : -1) * (1.3 + (n % 4) * 0.3), z0: (n * 29) % 700 });
  on(t => strollers.forEach((w, n) => { let z = 60 + (((w.z0 + w.v * t) % 640) + 640) % 640; w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + n)) * 0.07, z); }));

  // ---------------- ships ----------------
  const balc = shipTex('balcony', 5), hullT = shipTex('hull', 7);
  function ship(band) {
    const g = new THREE.Group(); scene.add(g);
    const sh = new THREE.Shape();
    sh.moveTo(-125, -16); sh.lineTo(80, -16); sh.quadraticCurveTo(112, -14, 128, 0); sh.quadraticCurveTo(112, 14, 80, 16); sh.lineTo(-125, 16); sh.quadraticCurveTo(-131, 0, -125, -16);
    const hg = new THREE.ExtrudeGeometry(sh, { depth: 15, bevelEnabled: false }); hg.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(hg, kit.mat(0xf7f7f4)); hull.position.y = -5; hull.castShadow = hull.receiveShadow = true; g.add(hull);
    const bg = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }); bg.rotateX(-Math.PI / 2);
    const bb = new THREE.Mesh(bg, kit.mat(0x1f3a5c)); bb.scale.set(1.004, 1, 1.02); bb.position.y = -3.6; g.add(bb);
    for (const s of [1, -1]) {
      const sk = new THREE.Mesh(new THREE.PlaneGeometry(200, 8), texMat(hullT, 6, 1)); sk.position.set(-20, 4.5, s * 16.05); if (s < 0) sk.rotation.y = Math.PI; g.add(sk);
    }
    const sup = block(g, kit, [175, 26, 29], [-18, 10, 0], balc, { bay: 22, story: 26, roof: 0xe9ecee });
    kit.box(g, [12, 6, 36], 0x24384c, [72, 30, 0]); kit.box(g, [12, 0.6, 36.4], 0xf7f7f4, [72, 36, 0]);
    kit.box(g, [180, 1.2, 30], 0xe2e5e7, [-18, 36, 0]);
    kit.box(g, [26, 0.6, 12], 0x45b6e0, [-30, 36.6, 0]); kit.box(g, [26, 0.3, 14], 0xf2f2ef, [-30, 36.5, 0]);
    const fun = kit.box(g, [16, 15, 10], 0xf7f7f4, [-88, 37, 0]); kit.box(g, [16.2, 3, 10.2], band, [-88, 48, 0]);
    for (const s of [1, -1]) for (let x = -95; x < 65; x += 9) {
      const lb = new THREE.Mesh(new THREE.CapsuleGeometry(1.3, 5, 3, 8), kit.mat(0xff7a1a)); lb.rotation.z = Math.PI / 2; lb.position.set(x, 13, s * 15.6); g.add(lb);
    }
    // deck crowd on top (moving)
    const dc = []; for (let n = 0; n < 26; n++) dc.push(kit.person(g, [0, 37.2, 0]));
    const flags = []; for (let x = -110; x < 120; x += 12) { const f = kit.box(g, [1.6, 1.0, 0.05], P.cars[(x / 12 + 50) % 7 | 0], [x, 46 - Math.abs(x) * 0.08, 0]); flags.push(f); }
    g.userData = { dc, flags, hull };
    solids.push(hull, sup);
    return g;
  }
  const shipN = ship(0x2f63b8), shipS = ship(0xe8402f), shipHook = ship(0x3f9a6b);
  const SHIPX = 75, SHIPZ = 67;
  shipS.rotation.y = Math.PI;              // south ship faces back toward the shore
  const shipAnim = (g, t, n) => {
    g.userData.dc.forEach((p, k) => { const u = ((k * 0.137 + t * 0.03 * (k % 2 ? 1 : -1)) % 1 + 1) % 1; p.position.set(-100 + u * 170, 37.2, ((k * 7) % 22) - 11); });
    g.userData.flags.forEach((f, k) => (f.rotation.x = Math.sin(t * 5 + k) * 0.5));
  };

  // wakes + small harbor boats
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [14, 2.2, 4.6], [0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 4], [0, -3.4, 0]);
    kit.box(g, [6, 2.6, 3.8], 0xf4f1ea, [-1.5, -1.2, 0]); kit.box(g, [6.1, 0.8, 3.9], 0x2d3a46, [-1.5, 0.2, 0]);
    const wk = kit.box(g, [24, 0.05, 3.6], 0xe8f4fa, [-19, -2.95, 0]); wk.castShadow = false;
    boats.push({ g, z: [140, 175, 230, -140, -180, -250, 300, -320][n], v: [9, -7, 6, -8, 7, 5, -10, 8][n], x0: n * 140 });
  }
  on(t => boats.forEach(b => { const x = -200 + (((b.x0 + b.v * t) % 1100) + 1100) % 1100; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // people and shuttle buses on the bare pier (S0-S4)
  const pierCrowd = [];
  for (let n = 0; n < 90; n++) pierCrowd.push({ p: kit.person(scene, [0, 0, 0]), x0: (n * 47) % 420, z: ((n * 13) % 64) - 32, v: (n % 2 ? 1 : -1) * (1.2 + (n % 4) * 0.4) });
  const shuttles = [];
  for (let n = 0; n < 6; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [11, 3.2, 3], [0x4f8fd6, 0x6cc3a0, 0xf2c14e][n % 3], [0, 0.4, 0]); kit.box(g, [10, 1.0, 3.05], 0x2d3a46, [0, 2.0, 0]); shuttles.push({ g, z: n % 2 ? 40 : -40, v: (n % 2 ? 1 : -1) * 9, x0: n * 75 }); }
  on(t => {
    const vis0 = t < T0(4) + 0.9;
    pierCrowd.forEach((o, n) => { const x = -225 + (((o.x0 + o.v * t) % 450) + 450) % 450; const inBox = t >= T0(1) && Math.abs(x) < 182 && Math.abs(o.z) < 31; o.p.visible = vis0 && !inBox; o.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.07, o.z); });
    shuttles.forEach(o => { o.g.visible = t < T0(3) - 0.3; o.g.position.set(-225 + (((o.x0 + o.v * t) % 450) + 450) % 450, 0, o.z); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; });
  });

  // ---------------- naive glass box (S1-S4) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const glassM = kit.mat(0x4f7fa6, { roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.8, unique: true });
  const slabs = [], cols = [];
  for (let l = 0; l < 5; l++) {
    const s = new THREE.Group(); naive.add(s); s.position.y = l * 4.4;
    kit.box(s, [360, 0.6, 60], 0xe9e5dc, [0, 0, 0]);
    kit.box(s, [360, 3.8, 60], 0, [0, 0.6, 0], { material: glassM });
    slabs.push(s);
  }
  for (let x = -170; x <= 170; x += 17) for (const z of [-27, -9, 9, 27]) cols.push(kit.box(naive, [1.2, 22, 1.2], 0xd2cec6, [x, 0, z]));
  kit.box(naive, [362, 0.8, 62], 0xb9b5ad, [0, 22, 0]);
  naive.children[naive.children.length - 1].userData.isRoof = true;

  // ---------------- the terminal ----------------
  const xs = range(BX0, BX1, 64), zs = range(-BZ, BZ, 10);
  const steelM = new THREE.MeshStandardMaterial({ color: 0xc4d0da, roughness: 0.6, metalness: 0.1, flatShading: true, vertexColors: true, side: THREE.DoubleSide });
  const ceilM = new THREE.MeshStandardMaterial({ color: 0xd6d9dc, roughness: 0.8, flatShading: true, vertexColors: true, side: THREE.BackSide, emissive: 0x5a5e63, emissiveIntensity: 0.6 });
  const plank = plankTex(4);
  const woodM = new THREE.MeshStandardMaterial({ map: plank, roughness: 0.8, flatShading: true });
  plank.repeat.set(1, 1);
  // roof in x-segments so a section can be lifted off for the cutaway shots
  const SEG = [[-215, -165], [-165, -100], [-100, 100], [100, 175], [175, 215]].map(([a, b]) => {
    const sx = range(a, b, Math.max(2, Math.round((b - a) / 6.72)));
    const o = { a, b, xs: sx, plain: heightSurf(sx, zs, steelM, 5, true), wood: heightSurf(sx, zs, woodM, 5), ceil: heightSurf(sx, zs, ceilM, 5, true) };
    scene.add(o.plain, o.wood, o.ceil); return o;
  });
  // grass patches on the hills
  const grassM = new THREE.MeshStandardMaterial({ map: grassTex(2), roughness: 0.95, flatShading: true });
  const grassRects = [[-150, -122, 4, 30], [-112, -84, -30, -6], [-70, -42, 8, 30], [-20, 10, -30, -10], [30, 58, 6, 30], [75, 105, -28, -4], [120, 150, 4, 28], [-128, -100, -12, 4]];
  const grass = grassRects.map(([x0, x1, z0, z1]) => { const m = heightSurf(range(x0, x1, 6), range(z0, z1, 5), grassM, 5); scene.add(m); return { m, x0, x1, z0, z1 }; });
  // glass side walls
  const facM = new THREE.MeshStandardMaterial({ color: 0x7fa3bf, roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  const wallGeo = (s, xs) => {
    const NX = xs.length - 1, pos = new Float32Array(NX * 6 * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, facM); m.frustumCulled = false; scene.add(m);
    m.userData.update = () => {
      const p = g.attributes.position.array; let k = 0;
      for (let i = 0; i < NX; i++) { const a = xs[i], b = xs[i + 1], ha = Math.max(0.01, H(a, s * BZ) - 0.4), hb = Math.max(0.01, H(b, s * BZ) - 0.4), z = s * BZ;
        for (const [x, y] of [[a, 0], [b, 0], [b, hb], [a, 0], [b, hb], [a, ha]]) { p[k++] = x; p[k++] = y; p[k++] = z; } }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    };
    return m;
  };
  SEG.forEach(o => (o.walls = [wallGeo(1, o.xs), wallGeo(-1, o.xs)]));
  // mullions on the walls
  const mull = [];
  for (const s of [1, -1]) for (let x = BX0 + 10; x < BX1; x += 8) { const m = kit.box(scene, [0.3, 1, 0.3], 0x5d6670, [x, 0, s * (BZ + 0.1)]); mull.push({ m, x, s }); }
  // edge railings along the roof (posts follow the roof)
  const railPosts = [];
  for (const s of [1, -1]) for (let x = BX0 + 20; x < BX1; x += 4) railPosts.push({ m: kit.box(scene, [0.12, 1.1, 0.12], 0x3a3f45, [x, 0, s * (BZ - 0.4)]), x, s });
  const railTop = [];
  for (const s of [1, -1]) for (let i = 0; i < xs.length - 1; i++) railTop.push({ m: unitRod(scene, 0.07, kit.mat(0x3a3f45)), a: xs[i], b: xs[i + 1], s });
  let lastFold = null;
  const updateRoof = () => {
    const key = foldFront.toFixed(2);
    if (key === lastFold) return; lastFold = key;
    SEG.forEach(o => { o.plain.userData.update(H); o.wood.userData.update((x, z) => H(x, z) + 0.06); o.ceil.userData.update((x, z) => H(x, z) - 0.25); o.walls.forEach(w => w.userData.update()); });
    mull.forEach(o => { const h = Math.max(0.01, H(o.x, o.s * BZ) - 0.4); o.m.scale.y = h; o.m.position.y = 0; });
    railPosts.forEach(o => { o.m.position.y = H(o.x, o.s * (BZ - 0.4)); });
    railTop.forEach(o => { setRod(o.m, V3(o.a, H(o.a, o.s * (BZ - 0.4)) + 1.1, o.s * (BZ - 0.4)), V3(o.b, H(o.b, o.s * (BZ - 0.4)) + 1.1, o.s * (BZ - 0.4))); });
  };
  grass.forEach(g => g.m.userData.update((x, z) => roofH(x, z) + 0.14));

  // hall interior: floor, counters, passengers
  const hall = new THREE.Group(); scene.add(hall);
  kit.box(hall, [340, 0.2, 68], 0xd9d2c4, [20, 0, 0]);
  for (let x = -40; x <= 60; x += 20) { kit.box(hall, [10, 1.2, 2], 0x3d566e, [x, 0.2, -18]); kit.box(hall, [10, 2.2, 0.3], 0xe8e4dc, [x, 0.2, -19.2]); }
  const hallPeople = [];
  for (let n = 0; n < 60; n++) hallPeople.push({ p: kit.person(hall, [0, 0.2, 0]), x0: (n * 41) % 300 - 130, z: ((n * 17) % 50) - 25, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.35) });
  on(t => hallPeople.forEach((o, n) => { o.p.position.set(-130 + (((o.x0 + 130 + o.v * t) % 300) + 300) % 300, 0.2 + Math.abs(Math.sin(t * 7 + n)) * 0.05, o.z); }));

  // interior ramps: looping wooden ribbons
  const rampM = new THREE.MeshStandardMaterial({ map: plank, color: 0xffffff, roughness: 0.8, emissive: 0xffa030, emissiveIntensity: 0, side: THREE.DoubleSide });
  const rampPts = [
    [[-150, 8, -22], [-110, 5, -20], [-70, 0.5, -14], [-45, 0.5, 0], [-70, 0.5, 14], [-110, 5, 20], [-148, 8, 22]],
    [[-10, 0.5, -22], [30, 3, -24], [70, 6, -12], [82, 6, 6], [55, 4, 22], [15, 1.5, 20], [-12, 0.5, 6]],
    [[110, 8, -24], [140, 5, -20], [162, 2, 0], [140, 5, 20], [110, 8, 24]],
  ];
  const ramps = rampPts.map(pts => {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], Math.min(p[1], roofH(p[0], p[2]) - 4.5), p[2])));
    const N = 140, pos = [], idx = [], uvs = [];
    for (let i = 0; i <= N; i++) {
      const p = cv.getPoint(i / N), tg = cv.getTangent(i / N), sd = V3(-tg.z, 0, tg.x).normalize().multiplyScalar(3);
      pos.push(p.x + sd.x, p.y + 0.25, p.z + sd.z, p.x - sd.x, p.y + 0.25, p.z - sd.z); uvs.push(i * 0.4, 0, i * 0.4, 1.2);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, rampM); m.castShadow = m.receiveShadow = true; hall.add(m);
    const walkers = []; for (let n = 0; n < 12; n++) walkers.push({ p: kit.person(hall, [0, 0, 0]), u0: n / 12, v: (n % 2 ? 1 : -1) * 0.025, off: (n % 3 - 1) * 1.4 });
    return { cv, m, walkers };
  });
  on(t => ramps.forEach(r => r.walkers.forEach((w, n) => { const u = ((w.u0 + w.v * t) % 1 + 1) % 1; const p = r.cv.getPoint(u); w.p.position.set(p.x, p.y + 0.25 + Math.abs(Math.sin(t * 8 + n)) * 0.05, p.z + w.off); })));

  // columns (S7) + "normal" flat roof slab, steel sheet that folds (S8), girders + span (S9)
  const colGeo = new THREE.CylinderGeometry(0.7, 0.7, 1, 8); colGeo.translate(0, 0.5, 0);
  const colM = kit.mat(0xe8402f, { unique: true });
  const colList = [];
  for (let x = -96; x <= 96; x += 12) for (let z = -27; z <= 27; z += 9) colList.push([x, z]);
  const colMesh = inst(scene, colGeo, colM, colList.length);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const flatSlab = kit.box(scene, [200, 0.8, 70], 0xbfc3c4, [0, 11, 0]);
  const CUT0 = -100, CUT1 = 100;
  const PNX = 22, PNZ = 8, PX0 = -88, PX1 = 88, PY = 11.4;
  const plateGeo = new THREE.BufferGeometry();
  const platePos = new Float32Array(PNX * PNZ * 6 * 3); plateGeo.setAttribute('position', new THREE.BufferAttribute(platePos, 3));
  { const pc = new Float32Array(platePos.length); for (let k = 0; k < pc.length / 3; k++) { const v = [1, 0.5, 0.8, 0.4][Math.floor(k / 3) % 4]; pc[k * 3] = pc[k * 3 + 1] = pc[k * 3 + 2] = v; } plateGeo.setAttribute('color', new THREE.BufferAttribute(pc, 3)); }
  const plate = new THREE.Mesh(plateGeo, new THREE.MeshStandardMaterial({ color: 0xb4c3d0, roughness: 0.5, metalness: 0.2, flatShading: true, vertexColors: true, emissive: 0x000000, side: THREE.DoubleSide }));
  plate.castShadow = plate.receiveShadow = true; plate.frustumCulled = false; scene.add(plate);
  let lastAmp = -1;
  const setPlate = amp => {
    if (Math.abs(amp - lastAmp) < 1e-3) return; lastAmp = amp;
    const X = i => PX0 + (PX1 - PX0) * i / PNX, Z = j => -BZ + 2 * BZ * j / PNZ, Y = (i, j) => PY + ((i + j) % 2) * amp;
    let k = 0;
    for (let i = 0; i < PNX; i++) for (let j = 0; j < PNZ; j++) {
      const a = [X(i), Y(i, j), Z(j)], b = [X(i + 1), Y(i + 1, j), Z(j)], c = [X(i + 1), Y(i + 1, j + 1), Z(j + 1)], d = [X(i), Y(i, j + 1), Z(j + 1)];
      for (const v of ((i + j) % 2 ? [a, d, b, b, d, c] : [a, d, c, a, c, b])) { platePos[k++] = v[0]; platePos[k++] = v[1]; platePos[k++] = v[2]; }
    }
    plateGeo.attributes.position.needsUpdate = true; plateGeo.computeVertexNormals();
  };
  setPlate(0);
  const underLight = new THREE.DirectionalLight(0xfff4e6, 1.6); underLight.position.set(-60, -40, 50); underLight.target.position.set(0, 12, 0);
  scene.add(underLight, underLight.target);
  const girders = [1, -1].map(s => kit.box(scene, [196, 4.2, 2.2], 0xa7a39b, [0, 8.6, s * 34.6]));
  const span = unitRod(scene, 0.35, kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 }));
  setRod(span, V3(-62, 9.6, -33.4), V3(-62, 9.6, 33.4));
  const spanEnds = [1, -1].map(s => { const m = unitRod(scene, 0.35, kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 })); setRod(m, V3(-62, 8.0, s * 33.4), V3(-62, 11.2, s * 33.4)); return m; });

  // 15 m height line
  const h15 = unitRod(scene, 0.35, kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 }));
  const h15ticks = [0, 1].map(() => unitRod(scene, 0.3, kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 })));
  const topEdgeH = roofH(top.x, BZ);
  setRod(h15ticks[0], V3(top.x - 4, 0.3, BZ + 3), V3(top.x + 4, 0.3, BZ + 3)); setRod(h15ticks[1], V3(top.x - 4, top.h, BZ + 3), V3(top.x + 4, top.h, BZ + 3));

  // 430 m dimension (S0)
  const d430 = unitRod(scene, 0.8, kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 }));

  // roof crowds: walkers along lanes, people coming up from the street, sitters at sunset
  const roofWalk = [];
  for (let n = 0; n < 150; n++) roofWalk.push({ p: kit.person(scene, [0, 0, 0]), x0: (n * 37) % 400, z: ((n * 23) % 60) - 30, v: (n % 3 ? 1 : -1) * (1.2 + (n % 5) * 0.3) });
  const upWalk = [];
  for (let n = 0; n < 40; n++) upWalk.push({ p: kit.person(scene, [0, 0, 0]), x0: (n * 7.3) % 90, z: ((n * 11) % 14) - 7, v: 2.2 + (n % 4) * 0.3 });
  const sitters = [];
  { const r = rng(21); for (let n = 0; n < 200; n++) { const near = n % 3 === 0, x = near ? 95 + r() * 80 : -130 + r() * 300, s = near || n % 2 ? 1 : -1, z = s * ((near ? 16 : 22) + r() * (near ? 17 : 11)); if (s > 0 && Math.abs(x - 62) < 12) continue; const p = kit.person(scene, [0, 0, 0]); p.scale.set(1, 0.62, 1); sitters.push({ p, x, z }); } }
  const apron = [];
  for (let n = 0; n < 50; n++) apron.push({ p: kit.person(scene, [0, 0, 0]), x0: (n * 31) % 300, z: (n % 2 ? 1 : -1) * (38 + (n * 7) % 9), v: (n % 3 ? 1 : -1) * (1.3 + (n % 4) * 0.3) });
  on(t => apron.forEach((o, n) => o.p.position.set(-120 + (((o.x0 + o.v * t) % 300) + 300) % 300, Math.abs(Math.sin(t * 8 + n)) * 0.06, o.z)));

  // gangway (boarding bridge) + crew for the Gus gag
  const GX = 30;
  const gang = new THREE.Group(); scene.add(gang);
  { const a = V3(GX, 3.6, BZ + 0.3), b = V3(GX, 8.2, 51.2), len = a.distanceTo(b);
    const g2 = new THREE.Group(); g2.position.copy(a); g2.lookAt(b); gang.add(g2);
    kit.box(g2, [3.2, 0.3, len], 0xc9c4ba, [0, 0, len / 2]);
    for (const s of [1, -1]) { kit.box(g2, [0.14, 0.14, len], 0xf2f2ef, [s * 1.6, 1.3, len / 2]); for (let z = 0; z < len; z += 2) kit.box(g2, [0.1, 1.1, 0.1], 0x8a8f94, [s * 1.6, 0.3, z]); }
    kit.box(gang, [4, 3.6, 4], 0x8a8f94, [GX, 0, BZ + 2]); }
  const gangY = z => lerp(3.9, 8.5, clamp((z - BZ - 0.3) / (51.2 - BZ - 0.3)));
  const crew = kit.person(scene, [GX, 0, 0], 1.15);
  crew.children.forEach(c => (c.material = kit.mat(0xf4f4f0)));
  const cap = kit.box(crew, [0.5, 0.12, 0.5], 0x1f3a5c, [0, 1.68, 0]);
  const crewArm = kit.box(crew, [0.12, 0.12, 0.8], 0xf4f4f0, [0.2, 1.05, 0.3]);
  // mooring lines
  for (const sg of [1, -1]) for (const x of [-30, 10, 140, 185]) kit.rod(scene, [x, 0.8, sg * 48.5], [x + 10, 10, sg * 51.5], 0.12, 0xe8e0c8);

  // gulls gliding past the ship (background life)
  const gulls = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.1, 0.35, 0.35], 0xffffff, [0, 0, 0], { center: true });
    const wl = [1, -1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.15; g.add(pv); kit.box(pv, [0.5, 0.06, 1.3], 0xeeeeee, [0, 0, s * 0.65], { center: true }); pv.userData.s = s; return pv; });
    gulls.push({ g, wl, x0: n * 37, y: 9 + (n % 4) * 2.2, z: 42 + (n % 3) * 3, v: (n % 2 ? 1 : -1) * (6 + n % 3) });
  }
  on(t => gulls.forEach((o, n) => { const x = -60 + (((o.x0 + o.v * t) % 260) + 260) % 260; o.g.position.set(x, o.y + Math.sin(t * 1.3 + n) * 1.2, o.z); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; o.wl.forEach(w => (w.rotation.x = Math.sin(t * 9 + n) * 0.6 * w.userData.s)); }));

  // Gus
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const GUSF = V3(62, roofH(62, BZ - 0.4) + 1.17, BZ - 0.4);   // final perch on the railing

  // ---------------- overlays ----------------
  const Lb = {
    m430: kit.label(scene, '430 m', [0, 0, 0], 4),
    t70k: kit.label(scene, '70,000 t', [0, 0, 0], 4),
    each: kit.label(scene, 'ONE EACH SIDE', [0, 0, 0], 4),
    h24: kit.label(scene, 'OPEN 24 H', [0, 0, 0], 4),
    m70: kit.label(scene, '70 m', [0, 0, 0], 4),
    nost: kit.label(scene, 'NO STAIRS', [0, 0, 0], 4),
    m15: kit.label(scene, '≈ 15 m', [0, 0, 0], 4),
    whale: kit.label(scene, "WHALE'S BACK", [0, 0, 0], 4),
    title: kit.label(scene, 'OSANBASHI TERMINAL', [0, 0, 0], 4),
    sub: kit.label(scene, 'Yokohama', [0, 0, 0], 4, { weight: 700 }),
  };
  const B = {
    sea: kit.bubble(scene, "Where's the sea?", [0, 0, 0], 3),
    pass: kit.bubble(scene, 'Passengers only?!', [0, 0, 0], 3),
    ticket: kit.bubble(scene, 'Ticket?', [0, 0, 0], 3),
    coo: kit.bubble(scene, 'Coo…?', [0, 0, 0], 3),
    next: kit.bubble(scene, 'Next?', [0, 0, 0], 3),
  };
  Object.values(Lb).concat(Object.values(B)).forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); const k = sun.position.clone(); sun.position.set(x + 120 + 120 * goldK, 200 - 140 * goldK, z + 140); };
  let goldK = 0;
  const sweep = new THREE.Plane(V3(-1, 0, 0), 0);
  let cutA = null, cutB = null;
  const inCut = x => cutA !== null && x > cutA && x < cutB;

  // ---------------- timeline ----------------
  on(t => {
    goldK = prog(t, T0(15) - 0.2, 1.8);
    setGolden(goldK);
    // ships: hook ship cruises along the shore in S0; the two berthing ships glide in during S3
    shipHook.visible = t < T0(1);
    shipHook.position.set(-196, Math.sin(t * 0.9) * 0.15, 190 + t * 9); shipHook.rotation.y = -Math.PI / 2;
    const arr = prog(t, T0(3) - 0.2, D(3) + 0.4, ease.out);
    shipN.visible = shipS.visible = t >= T0(3) - 0.2;
    shipN.position.set(lerp(560, SHIPX, arr), Math.sin(t * 0.7) * 0.15, SHIPZ);
    shipS.position.set(lerp(620, SHIPX, arr), Math.sin(t * 0.8 + 1) * 0.15, -SHIPZ);
    [shipN, shipS, shipHook].forEach((g, n) => g.visible && shipAnim(g, t, n));

    // naive box: floors rise S1, sinks at S4
    const boxOn = t >= T0(1) && t < T0(4) + 1.2;
    naive.visible = boxOn;
    if (boxOn) {
      slabs.forEach((s, l) => { const k = prog(t, T0(1) + 0.2 + l * 0.35, 0.5, ease.back); s.scale.set(1, Math.max(0.001, k), 1); s.visible = k > 0.001; });
      cols.forEach((c, n) => { const k = prog(t, T0(1) + 1.6 + (n % 21) * 0.05, 0.5, ease.out); c.scale.y = Math.max(0.001, k); c.visible = k > 0.001; });
      naive.children[naive.children.length - 1].visible = t > T0(1) + 2.2;
      naive.position.y = -24 * prog(t, T0(4) + 0.2, 1.0, ease.in);
    }

    // the fold
    foldFront = t < T0(4) + 0.9 ? -400 : lerp(-300, 330, prog(t, T0(4) + 0.9, 2.6, ease.inOut));
    const terr = t >= T0(4) + 0.9;
    hall.visible = t >= T0(5);
    if (t >= T0(7) && t < T0(10)) { cutA = CUT0; cutB = CUT1; }
    else if (t >= T0(10) && t < T0(11)) { cutA = -165; cutB = 175; }
    else { cutA = cutB = null; }
    if (terr) updateRoof();
    mull.forEach(o => (o.m.visible = terr && o.m.scale.y > 0.5 && !inCut(o.x)));
    railPosts.forEach(o => (o.m.visible = terr && fold(o.x) > 0.99 && !inCut(o.x)));
    railTop.forEach(o => (o.m.visible = terr && o.a > BX0 + 20 && fold(o.a) > 0.99 && !inCut(o.a)));

    // wood deck sweep (S6) + grass
    const sw = t < T0(6) ? lerp(BX0 - 5, -135, prog(t, T0(5), D(5), ease.linear)) : lerp(-135, BX1 + 5, prog(t, T0(6) + 0.1, 2.2, ease.inOut));
    // cutaway windows (S7-S10)
    SEG.forEach(o => {
      const show = terr && !(cutA !== null && o.a >= cutA - 1 && o.b <= cutB + 1);
      o.plain.visible = o.ceil.visible = show; o.wood.visible = show && t >= T0(5); o.walls.forEach(w => (w.visible = show));
    });
    {
      if (t >= T0(5) && t < T0(7)) { sweep.constant = sw; if (woodM.clippingPlanes?.[0] !== sweep) { woodM.clippingPlanes = [sweep]; woodM.clipIntersection = false; woodM.needsUpdate = true; } }
      else if (woodM.clippingPlanes?.length) { woodM.clippingPlanes = []; woodM.needsUpdate = true; }
    }
    grass.forEach((g, n) => {
      const ta = T0(6) + 0.4 + ((g.x0 + 160) / 330) * 2.0;
      g.m.visible = t >= ta && !(inCut(g.x0) && inCut(g.x1)); g.m.position.y = -0.6 * (1 - prog(t, ta, 0.4, ease.back));
    });

    // street-to-roof walkers (S5 on) and roof walkers (S6 on)
    upWalk.forEach((w, n) => {
      const x = -250 + ((w.x0 + w.v * (t - T0(5) + 2)) % 120 + 120) % 120;
      w.p.visible = t >= T0(5) - 0.2 && t < T0(15) && !inCut(x);
      w.p.position.set(x, (x > BX0 ? H(x, w.z) + 0.06 : 0.1) + Math.abs(Math.sin(t * 8 + n)) * 0.07, w.z);
    });
    roofWalk.forEach((w, n) => {
      const x = -190 + (((w.x0 + w.v * t) % 390) + 390) % 390;
      w.p.visible = t >= T0(6) + 0.6 && !inCut(x) && !(t >= T0(15) && n % 2) && Math.abs(x - GUSF.x) + Math.abs(w.z - GUSF.z) > 6;
      w.p.position.set(x, H(x, w.z) + 0.06 + Math.abs(Math.sin(t * 8 + n)) * 0.06, w.z);
      w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
    });
    sitters.forEach(s => { s.p.visible = t >= T0(14); s.p.position.set(s.x, H(s.x, s.z) + 0.06, s.z); });

    // columns S7 sprout, S9 drop
    const colOn = t >= T0(7) && t < T0(10);
    colMesh.visible = colOn;
    if (colOn) colList.forEach(([x, z], n) => {
      const up = prog(t, T0(7) + 0.3 + (n % 17) * 0.06 + Math.floor(n / 17) * 0.02, 0.5, ease.back);
      const dn = prog(t, T0(9) + 0.9 + ((x + 96) / 192) * 1.4, 0.5, ease.in);
      const h = 11 * up * (1 - dn) < 0.08 ? 0.0001 : 11 * up * (1 - dn);
      _m4.compose(_p.set(x, h < 0.001 ? -5 : 0.2, z), _q, _s.set(1, h, 1)); colMesh.setMatrixAt(n, _m4);
    });
    colMesh.instanceMatrix.needsUpdate = true;
    flatSlab.visible = t >= T0(7) + 1.2 && t < T0(8) + 0.3;
    if (flatSlab.visible) flatSlab.scale.y = Math.max(0.01, prog(t, T0(7) + 1.2, 0.4, ease.back));
    plate.visible = t >= T0(8) + 0.3 && t < T0(10);
    underLight.intensity = plate.visible ? 1.6 : 0;
    setPlate(3.2 * prog(t, T0(8) + 0.8, 2.4, ease.inOut));
    girders.forEach(g => { g.visible = t >= T0(9) && t < T0(10); g.scale.y = Math.max(0.01, prog(t, T0(9) + 0.1, 0.5, ease.back)); });
    const spOn = t >= T0(9) + 0.5 && t < T0(10);
    span.visible = spOn; spanEnds.forEach(m => (m.visible = spOn));
    if (spOn) { const k = prog(t, T0(9) + 0.5, 0.7); setRod(span, V3(-62, 9.6, -33.4), V3(-30, 8.2, -33.4 + 66.8 * Math.max(0.01, k))); }

    // ramps glow (S10)
    rampM.emissiveIntensity = t >= T0(10) && t < T0(11) ? 1.6 * prog(t, T0(10) + 0.3, 0.6) * (0.75 + 0.25 * Math.sin(t * 6)) : 0;

    // 15 m line (S12)
    const hOn = t >= T0(12) && t < T0(13);
    h15.visible = hOn; h15ticks.forEach(m => (m.visible = hOn));
    if (hOn) setRod(h15, V3(top.x, 0.3, BZ + 3), V3(top.x, 0.3 + (top.h - 0.3) * Math.max(0.01, prog(t, T0(12) + 0.4, 0.8)), BZ + 3));
    // 430 m line (S0)
    const dOn = t >= 2.6 && t < T0(1);
    d430.visible = dOn;
    if (dOn) setRod(d430, V3(BX0, 3, -56), V3(BX0 + 430 * Math.max(0.01, prog(t, 2.6, 1.3, ease.out)), 3, -56));

    // gangway + crew (S13)
    gang.visible = t >= T0(3);
    const cK = prog(t, T0(13) + 2.2, 0.4, ease.out);
    crew.position.set(GX + lerp(1.0, 0, cK), gangY(49.5) + 0.15, 49.5); crew.rotation.y = Math.PI;
    crewArm.visible = t >= T0(13) + 2.4 && t < T0(14);
    crew.visible = t >= T0(3);

    // Gus
    let gOn = false;
    if (t >= T0(13) && t < T0(14)) {
      gOn = true;
      const k = prog(t, T0(13), 1.2, ease.out), w = prog(t, T0(13) + 1.2, 1.1, ease.inOut);
      const land = V3(GX, gangY(37.5), 37.5), stop = V3(GX, gangY(45.5), 45.5);
      if (k < 1) { gus.position.set(GX - 16 * (1 - k), land.y + 12 * (1 - k), lerp(22, land.z, k)); gus.userData.flap(t, true); gus.rotation.set(0, -Math.PI / 2, 0); }
      else {
        const p = land.clone().lerp(stop, w); gus.position.copy(p); gus.position.y += Math.abs(Math.sin(t * 9)) * 0.12 * (w < 1);
        gus.userData.flap(t, false); gus.rotation.set(-0.27, -Math.PI / 2, 0);
        if (t > T0(13) + 2.5) { gus.rotation.y = -Math.PI / 2 + Math.sin((t - T0(13) - 2.5) * 3) * 0.35; gus.rotation.x = -0.27; }
      }
    } else if (t >= T0(17) - 0.01) {
      gOn = true; gus.position.copy(GUSF); gus.position.y += Math.abs(Math.sin(t * 2.6)) * 0.05;
      gus.rotation.set(0, Math.PI - 0.32 + Math.sin(t * 1.7) * 0.08, 0);
      gus.userData.flap(t, false);
    }
    gus.visible = gOn;
  });

  // ---------------- overlays in camera space ----------------
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const worldBubble = (o, t, a, b, p, cam, frac, dx = 0.03, dy = 0.04) => {
    if (t < a || t >= b) { o.visible = false; return; }
    const [x, y] = toScreen(p, cam); screenPlace(o, cam, x + dx, y + dy, frac, pk(t, a));
  };
  const post = (t, cam) => {
    shown(Lb.m430, t, wt(/430/, 0), T0(1), 0, 0.72, 0.09, cam);
    shown(Lb.t70k, t, wt(/^70/, 3), T0(4), 0, 0.76, 0.09, cam);
    shown(Lb.each, t, wt(/each/i, 3), T0(4), 0, 0.44, 0.06, cam);
    shown(Lb.h24, t, wt(/^24/, 6), T0(7), 0, 0.74, 0.09, cam);
    shown(Lb.m70, t, wt(/^70/, 9), T0(10), 0, 0.74, 0.09, cam);
    shown(Lb.nost, t, T0(10) + 1.4, T0(11), 0, 0.74, 0.09, cam);
    shown(Lb.m15, t, wt(/^15/, 12), T0(13), 0, 0.74, 0.09, cam);
    shown(Lb.whale, t, wt(/whale/i, 14), T0(15), 0, 0.74, 0.09, cam);
    shown(Lb.title, t, T0(16) + 0.5, T0(17), 0, 0.78, 0.085, cam);
    shown(Lb.sub, t, T0(16) + 1.0, T0(17), 0, 0.46, 0.06, cam);
    shown(B.sea, t, T0(2) + 1.0, T0(3), -0.75, 0.36, 0.075, cam);
    shown(B.pass, t, T0(2) + 2.3, T0(3), 0.05, 0.62, 0.075, cam);
    if (t >= T0(13) + 2.4 && t < T0(14)) { const h = V3(); crew.updateMatrixWorld(); crew.localToWorld(h.set(0, 1.9, 0)); worldBubble(B.ticket, t, T0(13) + 2.4, T0(14), h, cam, 0.085, -0.02, 0.03); } else B.ticket.visible = false;
    if (t >= T0(13) + 3.3 && t < T0(14)) { const h = V3(); gus.updateMatrixWorld(); gus.localToWorld(h.set(0.7, 1.5, 0)); worldBubble(B.coo, t, T0(13) + 3.3, T0(14), h, cam, 0.075, -0.06, 0.03); } else B.coo.visible = false;
    if (t >= T0(17) + 0.3) {
      const h = V3(); gus.updateMatrixWorld(); gus.localToWorld(h.set(0.7, 1.3, 0));
      const [hx, hy] = toScreen(h, cam);
      screenPlace(B.next, cam, hx + 0.1, hy - 0.02, 0.075, pk(t, T0(17) + 0.3));
    } else B.next.visible = false;
  };
  B.next.center.set(0.15, 0.25);

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }), post);
  // S0 hook: low fast run down the harbor promenade toward the pier, then rise to look down the pier
  dir.follow(0, (t, u) => {
    const s = t / T0(1), a = clamp(s / 0.62), b = sm((s - 0.55) / 0.45);
    const z = lerp(330, 95, a), p1 = [-247.5 + Math.sin(t * 2.2) * 0.6, 2.4 + a * 1.5, z], l1 = [-238, 2.6 + a * 2, z - 30];
    const p2 = [-262, 46, 125], l2 = [-40, 0, -20];
    return { pos: [lerp(p1[0], p2[0], b), lerp(p1[1], p2[1], b), lerp(p1[2], p2[2], b)], look: [lerp(l1[0], l2[0], b), lerp(l1[1], l2[1], b), lerp(l1[2], l2[2], b)] };
  });
  dir.add({ t0: T0(1), from: { pos: [-150, 12, 72], look: [-90, 9, 0] }, to: { pos: [40, 20, 66], look: [90, 9, 0] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(2), from: { pos: [-251, 2.3, 100], look: [-150, 12, 10] }, to: { pos: [-249, 2.8, 66], look: [-140, 13, -10] }, ease: ease.linear, push: 0.05, drift: 0.12 })
    .add({ t0: T0(3), from: { pos: [330, 70, 30], look: [60, 8, 0] }, to: { pos: [280, 48, 18], look: [40, 8, 0] }, drift: 0.2 })
    .add({ t0: T0(4), orbit: { center: [-60, 0, 0], radius: 300, radius2: 235, height: 55, height2: 36, a0: 1.42, a1: 1.68, lookY: 6 }, push: 0 });
  dir.follow(T0(5), (t, u) => {
    const x = lerp(-262, -175, ease.cruise(u));
    return { pos: [x, Math.max(0, H(x, 9)) + 4.2, 10], look: [x + 22, Math.max(0, H(x + 22, 0)) + 1.6, -2] };
  });
  dir.follow(T0(6), (t, u) => {
    const x = lerp(-150, -40, ease.cruise(u));
    return { pos: [x, H(x, 32) + 9, 34], look: [x + 30, H(x + 30, 0) + 1, -4] };
  });
  dir.add({ t0: T0(7), from: { pos: [-135, 10, 80], look: [0, 5, 0] }, to: { pos: [-100, 7.5, 58], look: [10, 5, 0] }, drift: 0.2 })
    .add({ t0: T0(10), from: { pos: [-40, 135, 75], look: [0, 0, 0] }, to: { pos: [20, 110, 55], look: [10, 0, 0] }, drift: 0.25 });
  const bez = (a, b, c, d, k) => a.map((_, i) => { const m = 1 - k; return m * m * m * a[i] + 3 * m * m * k * b[i] + 3 * m * k * k * c[i] + k * k * k * d[i]; });
  dir.follow(T0(8), (t, u) => {
    if (t < T0(9)) { const k = ease.cruise((t - T0(8)) / D(8)); return { pos: bez([-60, 26, 66], [-90, 24, 55], [-120, 20, 40], [-138, 18, 30], k), look: bez([-20, 11, 0], [-20, 11, 0], [-20, 11, 0], [-20, 11, 0], k) }; }
    const k = ease.cruise((t - T0(9)) / (T0(10) - T0(9)));
    return { pos: bez([-138, 18, 30], [-96, 22, 18], [-96, 6, 8], [-72, 7.2, 4], k), look: bez([-20, 11, 0], [-10, 9, 0], [10, 6.5, 0], [20, 6, 0], k) };
  });
  dir.follow(T0(11), (t, u) => {
    const cv = ramps[0].cv, k = lerp(0.14, 0.62, u), p = cv.getPoint(k), q = cv.getPoint(Math.min(1, k + 0.06));
    return { pos: [p.x, p.y + 2.8, p.z - 3], look: [q.x, q.y + 1.4, q.z] };
  });
  dir.add({ t0: T0(12), from: { pos: [-190, 4, 72], look: [top.x, 8, 34] }, to: { pos: [-68, 5, 64], look: [top.x, 8, 34] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(13), from: { pos: [GX + 18, 19, 34], look: [GX, 5.5, 43] }, to: { pos: [GX + 5.5, 13.5, 44.5], look: [GX, 6, 46] }, push: 0.04, drift: 0.15 });
  dir.follow(T0(14), (t, u) => {
    const x = lerp(-150, 30, ease.cruise(u));
    return { pos: [x, H(x, -6) + 3.2, -6], look: [x + 25, H(x + 25, 0) + 1.5, 4] };
  });
  dir.add({ t0: T0(15), from: { pos: [85, H(85, 12) + 3.2, 12], look: [125, H(125, 30) + 2, 38] }, to: { pos: [115, H(115, 14) + 2.8, 14], look: [150, H(150, 30) + 2, 40] }, ease: ease.linear, drift: 0.15 })
    .add({ t0: T0(16), from: { pos: [235, 42, 8], look: [-120, 6, 0] }, to: { pos: [120, 30, 4], look: [-200, 6, 0] }, ease: ease.linear, push: 0, drift: 0.08 });
  dir.follow(T0(17), (t, u) => {
    const g = GUSF.clone().add(V3(0, 0.75, 0));
    const d = lerp(13.5, 8.2, ease.cruise(u)), ang = lerp(-0.62, 0.12, u);
    const v = V3(Math.sin(ang), 0.36, -Math.cos(ang)).normalize();
    const pos = g.clone().addScaledVector(v, d);
    const look = g.clone().addScaledVector(v, -d).add(V3(0, 0.44 * d, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wt(/430/, 0), T0(2), wt(/^70/, 3), T0(4), wt(/^24/, 6), T0(8), wt(/^70/, 9), T0(10), wt(/^15/, 12), T0(13) + 2.4, wt(/whale/i, 14), T0(16) + 0.5].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/430/, 0), T0(2) + 1.0, T0(2) + 2.3, wt(/^70/, 3), wt(/^24/, 6), wt(/^70/, 9), T0(10) + 1.4, wt(/^15/, 12), T0(13) + 2.4, T0(13) + 3.3, wt(/whale/i, 14), T0(16) + 0.5, T0(17) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.2, type: 'thud' }, { t: T0(8) + 3.0, type: 'ding' }, { t: T0(9) + 2.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // focus the shadow camera per shot
  const sunAt = [[-240, 200], [-20, 0], [-200, 60], [60, 0], [0, 0], [-200, 0], [-100, 0], [0, 0], [-20, 0], [-20, 0], [0, 0], [-90, 0], [top.x, 20], [GX, 40], [-60, 0], [80, 10], [40, 0], [GUSF.x, 30]];
  on(t => { let i = 0; for (let k = 0; k < S.length; k++) if (T0(k) <= t) i = k; focusSun(...sunAt[i]); });

  // ---------------- camera clipping check ----------------
  scene.updateMatrixWorld(true);
  const bad = [];
  for (let t = 0; t < timing.duration; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const c = camera.position;
    const inRoof = c.x > BX0 && c.x < BX1 && Math.abs(c.z) < BZ && Math.abs(c.y - H(c.x, c.z)) < 0.8 && !inCut(c.x);
    if (inRoof || c.y < -2) bad.push(t.toFixed(1));
  }
  if (bad.length) console.error('osanbashi: CAMERA IN ROOF at', bad.join(','));
  console.error(`osanbashi: top ${top.h.toFixed(1)} m at x=${top.x} z=${top.z}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
