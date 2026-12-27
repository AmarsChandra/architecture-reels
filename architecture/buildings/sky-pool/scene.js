// Sky Pool (Embassy Gardens, London) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Frame: towers either side of x = 0, pool spans along x at z = 2, south (front) is +z, Thames to the north (-z).
import { POOL, ROOF, tower, acrylicPool, mobileCrane, lowLoader, cargoShip, mesa, beam, setRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after = 0, fb = null) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const PY = POOL.y, PZ = POOL.z, GX = POOL.gapX, RIM = PY + POOL.H;

  // ---------------- London world ----------------
  kit.plane(scene, [2200, 1200], P.ground, [0, -0.05, 500]);
  kit.water(scene, [2200, 250], [0, -0.6, -225]);
  kit.plane(scene, [2200, 800], P.ground, [0, -0.05, -750]);
  kit.box(scene, [2200, 1.2, 3], 0xb9b2a4, [0, -0.6, -101]);                  // embankment wall
  kit.plane(scene, [130, 150], P.concrete, [0, 0.02, -5]);                     // Embassy Gardens plaza
  for (const z of [34, -88]) {
    kit.plane(scene, [2200, 12], 0x8e8c88, [0, 0.04, z]);
    for (let x = -1000; x < 1000; x += 9) kit.box(scene, [4, 0.05, 0.3], 0xffffff, [x, 0.05, z]);
  }
  kit.city(scene, [-520, 90, -150, 420], { seed: 4, minH: 10, maxH: 45, cell: 22, fill: 0.8 });
  kit.city(scene, [140, -70, 520, 420], { seed: 5, minH: 10, maxH: 70, cell: 22, fill: 0.75 });
  kit.city(scene, [-130, 95, 130, 420], { seed: 6, minH: 8, maxH: 35, cell: 22, fill: 0.8 });
  kit.city(scene, [-600, -720, 600, -390], { seed: 7, minH: 12, maxH: 95, cell: 26, fill: 0.8 });
  // neighbouring Embassy Gardens blocks
  for (const [x, z, w, h, d] of [[-62, -28, 26, 30, 30], [60, -50, 24, 42, 26], [-110, -40, 30, 22, 34]]) {
    kit.box(scene, [w, h, d], P.building, [x, 0, z]);
    for (let y = 3.2; y < h; y += 3.2) kit.box(scene, [w + 0.3, 1.1, d + 0.3], 0x7d9db6, [x, y - 1.8, z], { roughness: 0.3 });
  }
  // US Embassy cube with its veil + pond
  kit.box(scene, [36, 40, 36], 0x86a9c4, [100, 0, -20], { roughness: 0.25 });
  kit.box(scene, [38, 41, 38], 0xf1f4f6, [100, 0, -20], { transparent: true, opacity: 0.35 });
  kit.water(scene, [60, 18], [100, 0.05, 12]);
  // Battersea Power Station
  kit.box(scene, [120, 34, 50], 0xa45b3d, [-250, 0, -30]);
  kit.box(scene, [100, 8, 44], 0x9a5236, [-250, 34, -30]);
  for (const x of [-55, 55]) for (const z of [-22, 22]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.6, 66, 12), kit.mat(0xf2efe8)); c.position.set(-250 + x, 33, -30 + z); c.castShadow = true; scene.add(c);
  }
  // trees along the road
  const rt = rng(5);
  for (let x = -220; x <= 220; x += 11) for (const z of [25, 43]) { if (Math.abs(x) < 16 && z === 43) continue; if (Math.abs(x) < 9) continue; kit.tree(scene, [x + rt() * 3, 0, z], 1.1 + rt() * 0.5); }
  for (const z of [-16, -2, 12]) for (const x of [-40, 40]) kit.tree(scene, [x, 0, z], 1.3);

  // towers
  const towerA = tower(kit, scene, { cx: -18.5, setH: 15, innerSign: 1 });
  const towerB = tower(kit, scene, { cx: 18.5, setH: 9, innerSign: -1 });

  // bearings (5 per end) sit on the roofs; steel tubs sit on the bearings
  const bearM = kit.mat(0xff8a2b, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0 });
  const bearings = [];
  for (const [tw, sx] of [[towerA, -1], [towerB, 1]]) for (let k = 0; k < 5; k++) {
    const bx = sx * (GX + 2.5) - tw.position.x, bz = PZ - 2 + k;
    const b = kit.box(tw, [1.3, 0.6, 0.7], 0, [bx, ROOF + 0.6, bz], { material: bearM }); bearings.push(b);
    kit.box(tw, [1.4, 0.12, 0.9], 0x555b61, [bx, ROOF + 0.6, bz]);
  }
  const tubs = new THREE.Group(); scene.add(tubs);
  const steel = kit.mat(0xc9d0d6, { metalness: 0.55, roughness: 0.3 });
  for (const sx of [-1, 1]) {
    const cx = sx * (GX + 2.5);
    kit.box(tubs, [5, 0.4, POOL.W + 0.4], 0, [cx, PY, PZ], { material: steel });
    for (const sz of [-1, 1]) kit.box(tubs, [5, POOL.H, 0.2], 0, [cx, PY, PZ + sz * (POOL.W / 2 + 0.1)], { material: steel });
    kit.box(tubs, [0.2, POOL.H, POOL.W + 0.4], 0, [cx + sx * 2.4, PY, PZ], { material: steel });
    for (let s = 0; s < 4; s++) kit.box(tubs, [0.8, 0.5 + s * 0.6, POOL.W - 0.2], 0x9aa4ad, [cx + sx * (1.9 - s * 0.8), PY + 0.4, PZ], {});
  }
  // external stair from tower B roof up to the tub rim (Gus's way down)
  const stairs = [];
  for (let s = 0; s < 6; s++) { const y = ROOF + 0.6 + 0.6 * s; stairs.push([GX + 5.4 + (5 - s) * 0.75, y + 0.6, PZ + 3.5]); kit.box(scene, [0.75, 0.6 * (s + 1), 1.4], 0x8e959c, [GX + 5.4 + (5 - s) * 0.75, ROOF + 0.6, PZ + 3.5]); }

  // the acrylic pool (moves between factory, truck, ship and London)
  const pool = acrylicPool(kit, scene);
  const swimmers = [];
  for (let n = 0; n < 3; n++) {
    const p = kit.person(pool.group, [0, 0, 0], 1); p.rotation.z = -Math.PI / 2;
    swimmers.push({ p, z: -1.4 + n * 1.4, ph: n * 2.1, v: 1.2 + n * 0.25 });
  }
  // water (spans tubs too) — London only
  const waterM = kit.mat(0x3fb0e0, { unique: true, transparent: true, opacity: 0.55, roughness: 0.15 });
  waterM.depthWrite = false;
  const water = kit.box(scene, [24.4, 1.2, POOL.W - 0.4], 0, [0, PY + 0.36, PZ], { material: waterM }); water.castShadow = false;
  const pour = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1, 10), kit.mat(0x8fd3f0, { transparent: true, opacity: 0.7 }));
  scene.add(pour);
  const hose = beam(scene, 0.3, 0x2f5d8a, kit); setRod(hose, [-GX - 4, ROOF + 0.2, PZ - 4], [-GX - 4, RIM + 1.2, PZ - 1.5]);
  const hoseB = beam(scene, 0.3, 0x2f5d8a, kit); setRod(hoseB, [-GX - 4, RIM + 1.2, PZ - 1.5], [-GX - 4, RIM + 1.2, PZ]);

  // concrete trough (naive version)
  const trough = new THREE.Group(); scene.add(trough);
  const conc = kit.mat(0x9a9993);
  kit.box(trough, [27, 1.4, POOL.W + 1.2], 0, [0, -0.6, 0], { material: conc });
  for (const sz of [-1, 1]) kit.box(trough, [27, POOL.H + 0.6, 0.6], 0, [0, -0.6, sz * (POOL.W / 2 + 0.3)], { material: conc });
  for (const sx of [-1, 1]) kit.box(trough, [0.6, POOL.H + 0.6, POOL.W + 1.2], 0, [sx * 13.2, -0.6, 0], { material: conc });
  kit.box(trough, [26, 0.05, POOL.W - 0.1], 0x7fa9b8, [0, 1.6, 0], { roughness: 0.3 });
  const trSwim = [0, 1].map(n => { const p = kit.person(trough, [0, 1.25, -1 + n * 2], 1); p.rotation.z = -Math.PI / 2; return p; });
  const boring = kit.bubble(scene, 'Boring…', [0, 0, 0], 1.3);

  // steel + glass version
  const glassV = new THREE.Group(); scene.add(glassV);
  const gl = kit.mat(0x9fd4c8, { unique: true, transparent: true, opacity: 0.35, roughness: 0.1 });
  kit.box(glassV, [15, 0.3, POOL.W], 0, [0, 0, 0], { material: gl });
  for (const sz of [-1, 1]) kit.box(glassV, [15, POOL.H, 0.1], 0, [0, 0, sz * POOL.W / 2], { material: gl });
  const frame = [];
  for (let x = -7.5; x <= 7.51; x += 1.5) for (const sz of [-1, 1]) frame.push(kit.box(glassV, [0.22, POOL.H + 0.2, 0.22], 0x3f454c, [x, -0.1, sz * POOL.W / 2]));
  for (const sz of [-1, 1]) for (const y of [-0.15, POOL.H]) frame.push(kit.box(glassV, [15.2, 0.25, 0.25], 0x3f454c, [0, y, sz * POOL.W / 2]));
  for (let x = -7.5; x <= 7.51; x += 1.5) frame.push(kit.box(glassV, [0.2, 0.3, POOL.W], 0x3f454c, [x, -0.3, 0]));
  glassV.position.set(0, PY, PZ);

  // labels
  const dim35 = beam(scene, 0.25, 0xffffff, kit); setRod(dim35, [0, 0.1, PZ + 4], [0, PY, PZ + 4]);
  const lbl35 = kit.label(scene, '35 m', [0, 22, PZ + 4], 4.2);
  const dim15 = beam(scene, 0.12, 0xffffff, kit); setRod(dim15, [-GX, PY - 2.2, PZ + 3], [GX, PY - 2.2, PZ + 3]);
  const lbl15 = kit.label(scene, '15 m', [0, PY - 4.3, PZ + 3], 2.4);
  const lbl25 = kit.label(scene, '< 25 mm', [GX + 1.0, PY + 5.4, PZ + 3.4], 1.5, { color: '#ffd54a' });
  const lbl50 = kit.label(scene, '50 t', [0, 0, 0], 4.5);
  const lbl10 = kit.label(scene, '10 BEARINGS', [GX + 2.5, PY + 3.3, PZ + 4], 0.8, { color: '#ffb066' });
  const lblL = kit.label(scene, '148,000 L', [0, RIM + 6.6, PZ], 2.6);
  const lbl3x = kit.label(scene, 'WATER = 3× POOL', [0, RIM + 2.6, PZ], 1.5, { color: '#bfe8ff' });
  const title = kit.label(scene, 'SKY POOL', [0, RIM + 22, PZ], 9);
  const sub = kit.label(scene, 'Embassy Gardens · London', [0, RIM + 13.5, PZ], 3.4);
  [dim35, lbl35, dim15, lbl15, lbl25, lbl50, lbl10, lblL, lbl3x, title, sub, boring].forEach(o => (o.visible = false));

  // wind streaks
  const windM = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.7 });
  const winds = []; const rw = rng(12);
  for (let n = 0; n < 34; n++) { const m = kit.box(scene, [5 + rw() * 5, 0.12, 0.12], 0, [0, 0, 0], { material: windM }); m.castShadow = false; winds.push({ m, y: 18 + rw() * 32, z: -12 + rw() * 30, x0: rw() * 160, v: 28 + rw() * 14 }); }

  // traffic, walkers, boats
  const cars = [];
  for (const [lz, d] of [[31, 1], [37, -1], [-85, 1], [-91, -1]]) for (let n = 0; n < 10; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 3 + (d > 0 ? 0 : 1)) % 7]), lz, d, x0: n * 53 + (d > 0 ? 0 : 21), v: 12 + (n % 3) * 2 });
  const walkers = [], rwk = rng(21);
  for (let n = 0; n < 70; n++) {
    const along = n < 40;   // through the gap (along z) or across the front (along x)
    walkers.push({ p: kit.person(scene, [0, 0, 0]), along, x: along ? -5.5 + rwk() * 11 : -60 + rwk() * 120, z: along ? -60 + rwk() * 90 : 14 + rwk() * 12, v: (rwk() < 0.5 ? -1 : 1) * (1.1 + rwk() * 0.6), ph: rwk() * 6 });
  }
  const lookers = [];
  for (let n = 0; n < 9; n++) lookers.push(kit.person(scene, [-4 + (n % 3) * 3.2 + rwk(), 0, 4 + Math.floor(n / 3) * 3.4 + rwk()]));
  const boats = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [14, 2, 4.4], [0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][n], [0, -0.8, 0]);
    kit.box(g, [6, 2.2, 3.6], 0xf4f1ea, [-1, 1.2, 0]);
    boats.push({ g, z: -160 - n * 40, v: [7, -6, 9, -8][n], x0: n * 140 });
  }

  // mobile crane (London lift)
  const crane = mobileCrane(kit, scene, [-3, 52]);
  crane.setVisible(false);

  // Gus
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const nope = kit.bubble(scene, 'Nope.', [0, 0, 0], 0.9); nope.visible = false;

  // ---------------- Colorado: factory, mesas, road ----------------
  const CX = 1500, CZ = 0;
  kit.plane(scene, [800, 800], 0xd39467, [CX, -0.04, CZ]);
  const rm = rng(33);
  for (let n = 0; n < 22; n++) { const a = rm() * Math.PI * 2, r = 110 + rm() * 260; mesa(kit, scene, [CX + Math.cos(a) * r, CZ - 60 - Math.abs(Math.sin(a)) * r], 20 + rm() * 35, 25 + rm() * 45, [0xb5603a, 0xa8553a, 0xc06c45][n % 3]); }
  for (let n = 0; n < 140; n++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 + rm() * 0.6, 0), kit.mat(0x8f9d6e)); b.position.set(CX - 200 + rm() * 400, 0.3, CZ + 14 + rm() * 80); b.castShadow = true; scene.add(b); }
  kit.plane(scene, [800, 9], 0x55534f, [CX, 0.03, CZ + 30]);
  for (let x = CX - 390; x < CX + 390; x += 8) kit.box(scene, [3.5, 0.04, 0.25], 0xf2c14e, [x, 0.04, CZ + 30]);
  // factory shed (open front so we can see in)
  const shed = new THREE.Group(); shed.position.set(CX, 0, CZ); scene.add(shed);
  const shedM = kit.mat(0xe4e7ea);
  kit.box(shed, [52, 14, 0.6], 0, [0, 0, -15], { material: shedM });
  for (const sx of [-1, 1]) kit.box(shed, [0.6, 14, 30], 0, [sx * 26, 0, 0], { material: shedM });
  const roof = kit.box(shed, [53, 0.6, 31], 0x9aa1a8, [0, 14, 0]); roof.castShadow = false;
  for (let x = -24; x <= 24; x += 8) kit.box(shed, [0.5, 14, 0.5], 0x7d848b, [x, 0, 14.6]);
  kit.box(shed, [50, 0.2, 28], 0x5d656e, [0, 0, 0]);
  for (const x of [-5, -2, 1, 4]) for (const z of [-1.8, 1.8]) kit.box(shed, [0.8, 1.2, 0.8], 0x3a3f47, [x + 0.5, 0, z]);   // jig stands
  kit.box(shed, [44, 0.8, 0.8], 0xf2b632, [0, 11, -6]); kit.box(shed, [44, 0.8, 0.8], 0xf2b632, [0, 11, 6]);
  const gantry = kit.box(shed, [0.8, 0.8, 13], 0xf2b632, [0, 11.4, 0]);
  for (let x = -20; x <= 20; x += 10) kit.box(shed, [6, 2.4, 3], [0x7d6a55, 0x55606b][Math.abs(x / 10) % 2], [x, 0, -11]);
  { const rf = rng(77);
    for (let x = -24; x <= 24; x += 2.2) for (let k = 0; k < 3; k++) kit.box(shed, [1.8, 0.9 + rf() * 1.4, 1.2], [0xc4ebff, 0x7d848b, 0xf2b632, 0x55606b][Math.floor(rf() * 4)], [x, k * 2.6, -13.8], { roughness: 0.4 });
    for (let x = -24; x <= 24; x += 2.2) kit.box(shed, [0.15, 7.8, 0.15], 0x3a3f47, [x - 1.1, 0, -13.2]);
    for (let z = -12; z <= 12; z += 2.4) for (const sx of [-1, 1]) kit.box(shed, [1.0, 1 + rf() * 2.5, 1.8], [0x7d848b, 0x9aa4ad, 0xe86a5c][Math.floor(rf() * 3)], [sx * 24.6, 0, z]);
    for (const z of [-4, 4]) kit.box(shed, [46, 0.03, 0.25], 0xf2c14e, [0, 0.2, z]); }
  const sign = kit.label(scene, 'COLORADO', [CX, 18.5, CZ + 15], 4); sign.visible = false;
  const workers = kit.crowd(shed, 9, [-14, 4, 14, 10], 0, 9);
  const truck = lowLoader(kit, scene);
  const lblLabels = [kit.label(scene, '18 cm', [CX - 3, 1.2 + POOL.H + 1.0, CZ + 2.6], 0.75), kit.label(scene, '36 cm', [CX + 3, 0.45, CZ + 2.9], 0.75)];
  lblLabels.forEach(l => (l.visible = false));

  // ---------------- the Atlantic ----------------
  const SX = -1500, SZ = 0;
  kit.water(scene, [900, 900], [SX, -0.6, SZ]);
  const ship = cargoShip(kit, scene, rng(8)); ship.position.set(SX, 0, SZ);
  const capM = kit.mat(0xf4fbff);
  const caps = [], rc = rng(44);
  for (let n = 0; n < 420; n++) {
    const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.5 + rc() * 0.9, 0), capM);
    m.scale.y = 0.25; scene.add(m); caps.push({ m, x0: rc() * 220, z: SZ - 50 + rc() * 100, ph: rc() * 6 });
  }
  const wake = kit.box(scene, [60, 0.05, 10], 0xe8f4fa, [SX - 60, -0.5, SZ]); wake.castShadow = false;

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); sun.target.updateMatrixWorld(); };
  const swayAmp = t => (t >= T0(11) && t < T0(15) + 0.4 ? 0.02 * prog(t, T0(11), 0.6) * (1 - prog(t, T0(15), 0.4)) : 0);
  const truckX = t => CX - 6 + (t - T0(7)) * 9;
  const liftY = t => (t < T0(10) ? lerp(52, 42, prog(t, T0(9) + 0.5, D(9) - 0.5, ease.inOut)) : lerp(42, PY, prog(t, T0(10), D(10) - 0.7, ease.out)));
  const tLand = T0(10) + D(10) - 0.7;

  // ---------------- timeline ----------------
  on(t => {
    const loc = t >= T0(5) && t < T0(8) ? 'co' : t >= T0(8) && t < T0(9) ? 'sea' : 'ldn';
    focusSun(loc === 'co' ? CX : loc === 'sea' ? SX : 0, 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // traffic & life
    cars.forEach(c => { const x = -260 + (((c.x0 + c.v * t * c.d) % 520) + 520) % 520; c.g.position.set(x, 0, c.lz); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; });
    walkers.forEach(w => {
      if (w.along) w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + w.ph)) * 0.08, -60 + ((((w.z + 60) + w.v * t) % 90) + 90) % 90);
      else w.p.position.set(-60 + ((((w.x + 60) + w.v * t) % 120) + 120) % 120, Math.abs(Math.sin(t * 8 + w.ph)) * 0.08, w.z);
    });
    boats.forEach(b => { const x = -400 + (((b.x0 + b.v * t) % 800) + 800) % 800; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });

    // tower sway (out of phase)
    const A = swayAmp(t), sA = A * Math.sin(t * 2.4), sB = A * Math.sin(t * 2.4 + 2.4);
    towerA.rotation.z = -sA; towerB.rotation.z = -sB;
    const rigid = t >= T0(12) && t < T0(13);
    const dxA = ROOF * sA, dxB = ROOF * sB;
    const lx = rigid ? (dxA + dxB) / 2 : 0, lrot = rigid ? (dxB - dxA) * 0.03 + Math.sin(t * 31) * 0.004 : 0;

    // trough S1-S3
    const tr = t >= T0(1) && t < T0(4);
    trough.visible = tr;
    if (tr) { const k = prog(t, T0(1) + 0.3, 0.9, ease.in); trough.position.set(0, PY + 26 * (1 - k), PZ); trough.rotation.z = (1 - k) * 0.05; }
    trSwim.forEach((p, n) => { p.position.x = -8 + n * 7 + Math.sin(t * 1.3 + n) * 2.5; p.position.y = 1.5 + Math.sin(t * 5 + n) * 0.05; });
    vis(boring, t, T0(3) + 0.3, T0(4)); if (boring.visible) { boring.position.set(trSwim[0].position.x + 0.6, PY + 3.4, PZ - 1); pop(boring, t, T0(3) + 0.3); }

    // glass + steel version S4 -> acrylic
    const tAcr = at(/acrylic/i, T0(4), T0(4) + 2.6);
    glassV.visible = t >= T0(4) && t < tAcr + 0.35;
    const fk = 1 - prog(t, tAcr - 0.3, 0.5);
    frame.forEach(f => f.scale.set(Math.max(0.01, fk), Math.max(0.01, fk), Math.max(0.01, fk)));
    gl.opacity = 0.35 * (glassV.visible ? 1 : 0);

    // tubs (London, from S4)
    tubs.visible = t >= T0(4); tubs.position.x = lx; tubs.rotation.z = lrot;

    // ---- the pool's journey ----
    const pg = pool.group;
    let spread = 0, onShow = true;
    pg.rotation.set(0, 0, 0); pg.scale.setScalar(1);
    if (t < tAcr - 0.2) onShow = false;
    else if (t < T0(5)) { pg.position.set(0, PY, PZ); pg.scale.set(1, Math.max(0.01, prog(t, tAcr - 0.2, 0.5, ease.back)), 1); }
    else if (t < T0(7)) { pg.position.set(CX + 0.5, 1.2, CZ); spread = 1 - prog(t, T0(5) + 0.2, 2.4, ease.inOut); }
    else if (t < T0(8)) { pg.position.set(truckX(t) - 1.5, 1.6, CZ + 30); }
    else if (t < T0(9)) { pg.position.set(SX + 2, 3.0 + Math.sin(t * 1.4) * 0.15, SZ); pg.rotation.x = Math.sin(t * 1.1) * 0.03; }
    else if (t < tLand) { const y = liftY(t); pg.position.set(Math.sin(t * 1.7) * 0.25 * (1 - prog(t, tLand - 1, 1)), y, PZ); pg.rotation.y = Math.sin(t * 0.9) * 0.04 * (1 - prog(t, tLand - 1, 1)); }
    else { pg.position.set(lx, PY, PZ); pg.rotation.z = lrot; }
    pg.visible = onShow;
    pool.segs.forEach((s, i) => (s.position.x = s.userData.x0 + (i - 2) * 2.6 * spread));
    // seams glow as they close, then vanish
    pool.seamM.opacity = t >= T0(5) && t < T0(7) ? 0.9 * prog(t, T0(5) + 1.8, 0.6) * (1 - prog(t, T0(6) + 3.0, 1.2)) : 0;
    pool.seams.forEach(m => (m.visible = pool.seamM.opacity > 0.01));
    // stress
    const red = rigid ? prog(t, T0(12) + 0.2, 0.5) : 0;
    pool.acr.color.setHex(0xd6f2ff).lerp(new THREE.Color(0xff5a4a), red); pool.acr.opacity = 0.32 + 0.25 * red;
    pool.cracks.forEach(c => { c.visible = rigid && t > T0(12) + 0.4 + c.userData.k * 0.09; });
    // swimmers (after the fill)
    swimmers.forEach(s => { s.p.visible = t >= T0(17) && pg.visible; s.p.position.set(-6 + ((s.ph * 3 + s.v * t) % 12), 1.25 + Math.sin(t * 5 + s.ph) * 0.06, s.z); });

    // crane
    const cOn = t >= T0(9) && t < T0(11);
    crane.setVisible(cOn);
    if (cOn) {
      const p = pg.position, hookP = [p.x, Math.max(p.y + POOL.H + 4.5, p.y + 7.6), p.z];
      const corners = [[-7, 1], [7, 1], [-7, -1], [7, -1]].map(([x, s]) => [p.x + x, p.y + POOL.H, p.z + s * 2.3]);
      crane.aim([p.x, Math.max(58, hookP[1] + 4), p.z], hookP, corners);
    }

    // water fill S15-S16
    const fill = prog(t, T0(15) + 0.3, D(16) + D(15) - 0.6, ease.linear);
    water.visible = fill > 0.01; water.scale.y = Math.max(0.01, fill); water.position.x = lx;
    const pouring = t >= T0(15) + 0.2 && t < T0(17) - 0.2;
    pour.visible = pouring; pour.scale.set(1, RIM + 1.2 - (PY + 0.4 + 1.2 * fill), 1);
    pour.position.set(-GX - 4, (RIM + 1.2 + PY + 0.4 + 1.2 * fill) / 2, PZ);
    hose.visible = hoseB.visible = t >= T0(15) && t < T0(17);

    // bearings glow S13-S14
    bearM.emissiveIntensity = t >= T0(13) && t < T0(15) ? 0.3 + 0.9 * Math.max(0, Math.sin((t - T0(13)) * 5)) : 0;

    // wind
    winds.forEach(w => { w.m.visible = t >= T0(11) && t < T0(15); w.m.position.set(-80 + (((w.x0 + w.v * t) % 160) + 160) % 160, w.y, w.z); });

    // Colorado
    workers.forEach((p, n) => { p.position.x = -14 + ((n * 5 + t * 1.6) % 28); });
    gantry.position.x = Math.sin(t * 0.8) * 14;
    truck.visible = t >= T0(5) && t < T0(8);
    truck.position.set(t < T0(7) ? CX - 6 : truckX(t), 0, CZ + 30);
    vis(sign, t, T0(7), T0(8)); if (sign.visible) pop(sign, t, T0(7) + 0.2);
    lblLabels.forEach((l, n) => { const a = at(n ? /^36/ : /^18/, T0(6), T0(6) + 1 + n * 1.5); showLbl(l, t, a, T0(7)); });

    // sea
    caps.forEach(c => { const x = SX - 110 + (((c.x0 - t * 14) % 220) + 220) % 220; c.m.position.set(x, -0.5 + Math.sin(t * 2 + c.ph) * 0.2, c.z); c.m.rotation.y = c.ph + t * 0.5; });
    ship.rotation.x = Math.sin(t * 1.1) * 0.03; ship.position.y = Math.sin(t * 1.4) * 0.15;

    // labels in London
    vis(dim35, t, 0.5, T0(1));
    if (dim35.visible) dim35.scale.y = Math.max(0.01, PY * prog(t, 0.5, 1.4, ease.out));
    showLbl(lbl35, t, at(/^35/, 0, 1.5) ?? 1.5, T0(1));
    vis(dim15, t, at(/^15/, T0(9), T0(9) + 1.5), T0(10));
    showLbl(lbl15, t, at(/^15/, T0(9), T0(9) + 1.5), T0(10));
    showLbl(lbl25, t, at(/^25/, T0(9), T0(9) + 3.5), T0(10));
    lbl50.position.set(pg.position.x, pg.position.y + POOL.H + 7.5 + 1.5, PZ); showLbl(lbl50, t, at(/^50/, T0(10), T0(10) + 1.4), T0(11));
    showLbl(lbl10, t, at(/^10$|^10/, T0(14), T0(14) + 0.8), T0(15));
    showLbl(lblL, t, at(/^148/, T0(16), T0(16) + 1.5), T0(17));
    showLbl(lbl3x, t, at(/three/i, T0(16), T0(16) + 3.5), T0(17));
    showLbl(title, t, T0(19) + 0.5, T0(20));
    showLbl(sub, t, T0(19) + 1.0, T0(20));

    // lookers on the street point up S18
    lookers.forEach((p, n) => { p.visible = t >= T0(18) && t < T0(19); p.rotation.x = -0.25; p.position.y = Math.abs(Math.sin(t * 3 + n)) * 0.1; });

    // Gus
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const u = t - T0(17);
      if (u < 1.2) { const k = ease.out(clamp(u / 1.2)); gus.position.set(lerp(-6, 2.5, k), RIM + lerp(7, 0, k), PZ + POOL.W / 2 - 0.09 + lerp(6, 0, k)); gus.rotation.set(0, 0, 0); gus.userData.flap(t, k < 0.97); }
      else if (u < 2.8) { gus.position.set(2.5, RIM, PZ + POOL.W / 2 - 0.09); gus.rotation.set(0, Math.PI / 2, 0); gus.rotateZ(-0.55 * prog(t, T0(17) + 1.3, 0.4) * (1 - prog(t, T0(17) + 2.5, 0.3))); gus.userData.flap(t, false); }
      else {
        const k = clamp((u - 2.8) / Math.max(0.6, D(17) - 2.9));
        const path = [[2.5, RIM, PZ + POOL.W / 2 - 0.09], [GX + 4.8, RIM, PZ + POOL.W / 2 + 0.1], ...stairs.slice().reverse().map(s => [s[0], s[1] + 0.02, s[2]])];
        const f = k * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), r = f - i;
        const a = path[i], b = path[i + 1];
        gus.position.set(lerp(a[0], b[0], r), lerp(a[1], b[1], r) + Math.abs(Math.sin(r * Math.PI)) * 0.35, lerp(a[2], b[2], r));
        gus.rotation.set(0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), 0); gus.userData.flap(t, false);
      }
    } else if (t >= T0(20)) {
      gOn = true; const k = prog(t, T0(20), 1.0, ease.out);
      gus.position.set(lerp(-4, -1, k), RIM + lerp(5, 0, k), PZ + POOL.W / 2 - 0.09); gus.rotation.set(0, -0.4 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
    nope.position.set(2.7, RIM + 1.3, PZ + POOL.W / 2); showLbl(nope, t, T0(17) + 1.7, T0(17) + 3.6);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, from: { pos: [-4, 2.0, 58], look: [1, 6, 18] }, to: { pos: [5, 31, 20], look: [0, 35, -2] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [-20, 30, 44], look: [0, PY + 1, PZ] }, to: { pos: [-9, 36, 28], look: [0, PY + 1, PZ] }, drift: 0.3 })
    .add({ t0: T0(3), from: { pos: [-17, RIM + 6, PZ + 14], look: [-7, PY + 1.6, PZ] }, to: { pos: [1, RIM + 1.6, PZ + 7], look: [-5, PY + 1.2, PZ] }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(4), orbit: { center: [0, PY, PZ], radius: 21, radius2: 14, height: 5, height2: 2, a0: -1.0, a1: 0.7, lookY: 1.4 }, push: 0, drift: 0 })
    .add({ t0: T0(5), orbit: { center: [CX + 0.5, 2.2, CZ], radius: 14, radius2: 9, height: 5, height2: 3, a0: 1.05, a1: -0.75, lookY: 0.4 }, push: 0, drift: 0 })
    .add({ t0: T0(7), from: { pos: [truckX(T0(7)) + 26, 3, CZ + 40], look: [truckX(T0(7)) + 2, 2.5, CZ + 29] }, to: { pos: [truckX(T1(7)) - 14, 4.5, CZ + 44], look: [truckX(T1(7)) + 1, 2.5, CZ + 29] }, push: 0, drift: 0.2 })
    .add({ t0: T0(8), from: { pos: [SX + 34, 7, SZ + 19], look: [SX + 4, 4, SZ] }, to: { pos: [SX - 14, 9, SZ + 17], look: [SX, 4, SZ] }, drift: 0.2 })
    .add({ t0: T0(9), from: { pos: [21, PY - 4, PZ + 24], look: [0, PY + 3, PZ] }, to: { pos: [5, PY + 4, PZ + 14], look: [0, PY + 3.5, PZ] }, drift: 0.5 })
    .add({ t0: T0(10), from: { pos: [-30, 12, 66], look: [0, 33, 12] }, to: { pos: [-20, 24, 50], look: [0, 37, 4] }, push: 0.05, drift: 0.15 })
    .add({ t0: T0(11), from: { pos: [48, 24, 70], look: [0, 30, 0] }, to: { pos: [16, PY + 4, PZ + 24], look: [0, PY + 1.5, PZ] }, drift: 0.2 })
    .add({ t0: T0(13), from: { pos: [GX - 9, PY + 5, PZ + 15], look: [GX + 2.5, PY + 0.2, PZ] }, to: { pos: [GX - 0.5, PY + 1.3, PZ + 8], look: [GX + 2.8, PY + 0.1, PZ] }, push: 0.05, drift: 0.35 })
    .add({ t0: T0(15), orbit: { center: [0, PY, PZ], radius: 23, radius2: 15, height: 7, height2: 3, a0: 1.0, a1: -0.9, lookY: 3.6 }, push: 0, drift: 0 })
    .add({ t0: T0(17), from: { pos: [-1.5, RIM + 1.9, PZ + 7.5], look: [2.5, RIM + 0.2, PZ + 2.5] }, to: { pos: [GX + 1, RIM + 2.6, PZ + 11], look: [GX + 4, RIM - 0.8, PZ + 2.8] }, push: 0, drift: 0.4 })
    .add({ t0: T0(18), from: { pos: [-8, 1.6, PZ + 21], look: [0, PY, PZ] }, to: { pos: [6, 2.4, PZ + 5], look: [-1, PY + 1, PZ] }, push: 0, drift: 0.3 })
    .add({ t0: T0(19), from: { pos: [-60, 22, 75], look: [0, RIM + 6, 0] }, to: { pos: [-30, 34, 48], look: [0, RIM + 8, 0] }, ease: ease.inOut, push: 0.05, drift: 0.3 })
    .add({ t0: T0(20), from: { pos: [-9, RIM + 3.2, PZ + 10], look: [-1, RIM + 0.5, PZ + 2] }, to: { pos: [3, RIM + 1.6, PZ + 6], look: [-1, RIM + 0.5, PZ + 2] }, push: 0, drift: 0.7 });

  dir.punch([at(/^35/, 0), T0(2), T0(5), at(/^18/, T0(6)), at(/^36/, T0(6)), at(/^15/, T0(9)), at(/^25/, T0(9)), at(/^50/, T0(10)), T0(12) + 0.4, T0(13), at(/^10/, T0(14)), T0(15), at(/^148/, T0(16)), T0(17) + 1.7, T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^35/, 0), at(/^18/, T0(6)), at(/^36/, T0(6)), at(/^15/, T0(9)), at(/^25/, T0(9)), at(/^50/, T0(10)), at(/^10/, T0(14)), at(/^148/, T0(16)), T0(3) + 0.3, T0(17) + 1.7, T0(19) + 0.5]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.2, type: 'thud' }, { t: tLand, type: 'thud' }, { t: T0(14) + 0.5, type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`sky-pool: shots ${dir.shots.length}, acrylic at ${tAcrLog(at, T0)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
function tAcrLog(at, T0) { return (at(/acrylic/i, T0(4), T0(4) + 2.6)).toFixed(2); }
