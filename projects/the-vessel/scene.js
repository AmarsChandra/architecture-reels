// The Vessel (Hudson Yards) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, 1 unit ≈ 1 m. The Vessel stands at the origin on the Hudson Yards plaza deck,
// which spans a rail yard (pit below the deck). Hudson River to the west (x < -170).
// Side stages far away: an Indian stepwell (z = +1400) and the Italian steel shop (z = -1400).
import { withFollow, instBoxes, cab, train, stairGeo, cheekGeo, flight } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const polar = (r, a, y = 0) => V3(r * Math.cos(a), y, r * Math.sin(a));

  // ---------------- ground, river, streets ----------------
  const ASPH = 0x5f6368, WALK = 0xd6d2ca;
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  kit.water(scene, [1500, 3600], [-920, -0.8, 0]);
  pl(scene, -170, -1100, -70, 1100, 0, WALK); pl(scene, 70, -1100, 1100, 1100, 0, WALK);
  pl(scene, -70, -1100, 70, -60, 0, WALK); pl(scene, -70, 60, 70, 1100, 0, WALK);
  kit.box(scene, [6, 1.2, 2200], 0xbfb8aa, [-173, -1.2, 0]);                     // river bulkhead
  pl(scene, 74, -1100, 86, 1100, 0.05, ASPH);                                     // 10th Ave
  pl(scene, -170, 64, 1100, 76, 0.05, ASPH); pl(scene, -170, -76, 1100, -64, 0.05, ASPH);  // 30th / 33rd St
  pl(scene, -162, -1100, -146, 1100, 0.05, ASPH);                                 // West Side Highway
  const dash = [];
  for (let z = -600; z < 600; z += 9) dash.push({ p: [80, 0.07, z], s: [0.25, 0.02, 4] }, { p: [-154, 0.07, z], s: [0.25, 0.02, 4] });
  for (let x = -160; x < 600; x += 9) dash.push({ p: [x, 0.07, 70], s: [4, 0.02, 0.25] }, { p: [x, 0.07, -70], s: [4, 0.02, 0.25] });
  instBoxes(scene, kit.mat(0xf2c14e), dash, false);

  // ---------------- plaza deck over the rail yard ----------------
  const deckMat = kit.mat(0xddd6ca, { unique: true, transparent: true });
  const deck = kit.box(scene, [140, 1.2, 120], 0, [0, -1.2, 0], { material: deckMat });
  const paveMat = kit.mat(0xcbc3b5, { unique: true });
  const pave = [];
  for (let k = -6; k <= 6; k++) pave.push({ p: [k * 10, 0.02, 0], s: [0.35, 0.04, 118] }, { p: [0, 0.02, k * 9], s: [138, 0.04, 0.35] });
  const paveM = instBoxes(scene, paveMat, pave, false);
  // rail yard pit
  const yard = new THREE.Group(); scene.add(yard);
  kit.box(yard, [140, 0.5, 120], 0x8d8176, [0, -12.5, 0]);
  for (const [s, p] of [[[140, 11, 1], [0, -12, -60]], [[140, 11, 1], [0, -12, 60]], [[1, 11, 120], [-70, -12, 0]], [[1, 11, 120], [70, -12, 0]]]) kit.box(yard, s, 0x7c7f84, p);
  const TR = [...Array(30)].map((_, i) => -58 + i * 4);
  const ballast = [], rails = [];
  TR.forEach(z => { ballast.push({ p: [0, -11.95, z], s: [140, 0.1, 2.8] }); rails.push({ p: [0, -11.8, z - 0.72], s: [140, 0.2, 0.15] }, { p: [0, -11.8, z + 0.72], s: [140, 0.2, 0.15] }); });
  instBoxes(yard, kit.mat(0x6e655c), ballast, false); instBoxes(yard, kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 }), rails, false);
  for (let x = -55; x <= 55; x += 22) for (const z of [-42, -18, 6, 30, 50]) kit.box(yard, [1.4, 10.8, 1.4], 0x9a9fa5, [x, -12, z + 2]);
  const trains = [];
  [[1, 11], [3, -13], [5, 12], [7, -10], [9, 10], [11, -14], [13, -12], [15, 13], [16, 14], [18, -11], [20, -10], [22, 12], [23, 12], [25, -13], [26, -14], [28, 9]].forEach(([ti, v], n) => {
    const g = train(kit, yard, 4, { color: 0xc9ced4, stripe: [0x2f6db5, 0xe8702a][n % 2] });
    g.position.set(0, -12, TR[ti]); g.rotation.y = v > 0 ? 0 : Math.PI; trains.push({ g, v, x0: (n * 97) % 380 });
  });
  on(t => trains.forEach(tr => { const span = 380, x = -190 + (((tr.x0 + tr.v * t) % span) + span) % span; tr.g.position.x = tr.v > 0 ? x : -x; }));

  // ---------------- Hudson Yards towers + city ----------------
  const glassM = kit.mat(0x8fb8d6, { roughness: 0.25, metalness: 0.2 }), mullM = kit.mat(0x5f7d96, { roughness: 0.3 });
  const towerBox = [], bands = [];
  for (const [cx, cz, w, d, h] of [[-25, -112, 40, 40, 140], [35, -118, 36, 36, 178], [128, -25, 40, 44, 158], [128, 48, 36, 36, 112], [-60, -170, 30, 30, 95], [210, -110, 40, 40, 120]]) {
    towerBox.push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 4; y < h - 1; y += 4) bands.push({ p: [cx, y, cz], s: [w + 0.3, 0.9, d + 0.3] });
    for (let x = -w / 2 + 3; x < w / 2; x += 6) bands.push({ p: [cx + x, h / 2, cz + d / 2 + 0.2], s: [0.5, h, 0.3] }, { p: [cx + x, h / 2, cz - d / 2 - 0.2], s: [0.5, h, 0.3] });
  }
  instBoxes(scene, glassM, towerBox); instBoxes(scene, mullM, bands, false);
  kit.city(scene, [150, -520, 620, 520], { seed: 31, minH: 10, maxH: 90, cell: 30, fill: 0.75 });
  kit.city(scene, [-140, -560, 140, -190], { seed: 32, minH: 10, maxH: 80, cell: 30, fill: 0.7 });
  kit.city(scene, [-50, 100, 140, 520], { seed: 33, minH: 8, maxH: 55, cell: 30, fill: 0.7 });
  // the High Line (elevated park) along x = -100
  const hl = new THREE.Group(); scene.add(hl);
  kit.box(hl, [9, 1, 700], 0x8a8d90, [-100, 6, -150]); kit.box(hl, [6, 0.3, 700], P.grass, [-100, 7, -150]);
  for (let z = -490; z < 200; z += 20) kit.box(hl, [1, 6, 1], 0x6c7074, [-100, 0, z]);
  for (let z = -480; z < 190; z += 14) kit.tree(hl, [-98 + (z % 28 ? 2 : -2), 7.1, z], 0.8);
  const hlWalkers = [...Array(30)].map((_, n) => ({ p: kit.person(hl, [-100, 7.2, 0]), z0: -480 + n * 23, v: n % 2 ? 1.3 : -1.1, x: -101.5 + (n % 3) }));
  on(t => hlWalkers.forEach(w => { w.p.position.set(w.x, 7.2, -490 + (((w.z0 + 490 + w.v * t) % 680) + 680) % 680); }));

  // traffic
  const cars = [];
  const lane = (axis, fixed, dir, n, seed, len = 900, off = -450) => {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const isCab = r() < 0.55, g = isCab ? cab(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[Math.floor(r() * P.cars.length)]);
      cars.push({ g, axis, fixed, dir, s0: r() * len, v: 9 + r() * 5, len, off });
    }
  };
  lane('z', 77, 1, 9, 1); lane('z', 83, -1, 9, 2); lane('x', 67, 1, 10, 3); lane('x', 73, -1, 10, 4);
  lane('x', -67, 1, 8, 5); lane('x', -73, -1, 8, 6); lane('z', -158, 1, 10, 7); lane('z', -150, -1, 10, 8);
  on(t => cars.forEach(c => {
    const s = c.off + ((((c.s0 + c.v * t) % c.len) + c.len) % c.len), u = c.dir > 0 ? s : -s;
    if (c.axis === 'z') { c.g.position.set(c.fixed, 0, u); c.g.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { c.g.position.set(u, 0, c.fixed); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }
  }));

  // river boats
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3.4, 1.6, 10], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]);
    kit.box(g, [2.8, 1.8, 4], 0xf4f1ea, [0, 1, 1]);
    const wk = kit.box(g, [2.4, 0.05, 16], 0xe8f4fa, [0, -0.7, 12]); wk.castShadow = false;
    boats.push({ g, x: [-235, -280, -320, -250, -300, -350][n], v: [8, -6, 7, -9, 5, -7][n], z0: n * 140 });
  }
  on(t => boats.forEach(b => { const z = -400 + (((b.z0 + b.v * t) % 800) + 800) % 800; b.g.position.set(b.x, 0, b.v > 0 ? -z : z); b.g.rotation.y = b.v > 0 ? Math.PI : 0; }));

  // plaza: planters with trees, walkers on circular paths
  const rT = rng(9);
  const blockedSector = a => { const aa = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return aa > 0.45 && aa < 2.45; };
  for (let n = 0; n < 34; n++) {
    const a = rT() * Math.PI * 2, r = 40 + rT() * 16; if (blockedSector(a)) continue;
    const p = polar(r, a); if (Math.abs(p.x) > 64 || Math.abs(p.z) > 55) continue;
    kit.box(scene, [4, 0.8, 4], 0xbdb3a3, [p.x, 0, p.z]); kit.tree(scene, [p.x, 0.8, p.z], 1.3 + rT() * 0.5);
  }
  const walkers = [];
  for (let n = 0; n < 120; n++) {
    const R = 28 + rT() * 28, a0 = rT() * 6.28, v = (rT() < 0.5 ? 1 : -1) * (1.1 + rT() * 0.6) / R;
    walkers.push({ p: kit.person(scene, [0, 0, 0]), R, a0, v });
  }
  on(t => walkers.forEach((w, n) => {
    const a = w.a0 + w.v * t, p = polar(w.R, a);
    const inside = Math.abs(p.x) < 66 && Math.abs(p.z) < 58;
    w.p.visible = inside; w.p.position.set(p.x, Math.abs(Math.sin(t * 8 + n)) * 0.08, p.z); w.p.rotation.y = -a + (w.v > 0 ? 0 : Math.PI);
  }));

  // ---------------- shared stair parts ----------------
  const stepGeo = stairGeo(10), stepGeoLong = stairGeo(60, 0.03), cheek = cheekGeo(0.3, 0.2), cheekLong = cheekGeo(0.06, 0.04);
  const stepMat = kit.mat(0xd8d2c6, { unique: true });
  const COPPER = new THREE.Color(0xc8743f), VERDI = new THREE.Color(0x5ea98e);
  const copperMat = new THREE.MeshStandardMaterial({ color: COPPER.clone(), metalness: 0.55, roughness: 0.32, emissive: 0x3a1a08, emissiveIntensity: 0.35 });

  // ---------------- the Vessel lattice ----------------
  const VT = 45, R0 = 7.5, R1 = 23, M = 8, NL = 10, dA = 2 * Math.PI / M;
  const rOf = y => R0 + (R1 - R0) * y / VT;
  const levelsFor = tanA => { const ys = [0]; let y = 0; for (let k = 0; k < NL - 1; k++) { const r = rOf(y); y += tanA * 2 * r * Math.sin(dA / 4) * 1.02; ys.push(y); } return ys; };
  let lo = 0.2, hi = 3; for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (levelsFor(m)[NL - 1] > VT) hi = m; else lo = m; }
  const LY = levelsFor((lo + hi) / 2);
  const nodes = LY.map((y, k) => [...Array(M)].map((_, j) => { const a = (j + 0.5 * (k % 2)) * dA; return { k, j, a, pos: polar(rOf(y), a, y + 0.3) }; }));
  const lattice = new THREE.Group(); scene.add(lattice);
  const flights = [], pads = [];
  for (let k = 0; k < NL - 1; k++) for (let j = 0; j < M; j++) for (const jj of (k % 2 === 0 ? [j, j - 1] : [j, j + 1])) {
    const B = nodes[k + 1][(jj + M) % M], A = nodes[k][j];
    const f = flight(THREE, lattice, A.pos, B.pos, { width: 1.7, stepGeo, cheek, stepMat, cheekMat: copperMat });
    flights.push({ g: f, k, A, B });
  }
  nodes.forEach(row => row.forEach(n => {
    const g = new THREE.Group(); g.position.copy(n.pos); g.rotation.y = -n.a; lattice.add(g);
    kit.box(g, [2.4, 0.7, 2.4], 0, [0, -0.7, 0], { material: copperMat }); kit.box(g, [2.2, 0.06, 2.2], 0, [0, -0.04, 0], { material: stepMat });
    kit.box(g, [0.2, 1.1, 2.4], 0, [1.2, -0.1, 0], { material: copperMat });
    pads.push({ g, k: n.k, n });
  }));
  // top ring walkway linking the top landings
  const top = nodes[NL - 1];
  for (let j = 0; j < M; j++) {
    const A = top[j].pos, B = top[(j + 1) % M].pos, c = A.clone().add(B).multiplyScalar(0.5), len = A.distanceTo(B);
    const g = new THREE.Group(); g.position.copy(c); g.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x); lattice.add(g);
    kit.box(g, [len, 0.7, 2.2], 0, [0, -0.7, 0], { material: copperMat }); kit.box(g, [len, 0.06, 2.0], 0, [0, -0.04, 0], { material: stepMat });
    kit.box(g, [len, 1.1, 0.2], 0, [0, -0.1, 1.15], { material: copperMat }); kit.box(g, [len, 1.1, 0.2], 0, [0, -0.1, -1.15], { material: copperMat });
    pads.push({ g, k: NL - 1 });
  }
  const latticeMeshes = []; lattice.traverse(o => o.isMesh && latticeMeshes.push(o));
  // the flight the crane brings in (top level, facing the crane)
  const CRANE = [46, 32], craneAng = Math.atan2(CRANE[1], CRANE[0]);
  const angDiff = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const liftF = flights.filter(f => f.k === NL - 2).sort((a, b) => angDiff(a.B.a, craneAng) - angDiff(b.B.a, craneAng))[0];
  const liftHome = liftF.g.position.clone(), liftStage = V3(34, 0.4, 44);
  const cr = kit.crane(scene, CRANE, 64, 56); cr.group.visible = false;

  // climbers: random upward routes through the lattice
  const rC = rng(154), climbers = [];
  for (let n = 0; n < 40; n++) {
    let j = Math.floor(rC() * M); const path = [];
    for (let k = 0; k < NL - 1; k++) { const opts = k % 2 === 0 ? [j, j - 1] : [j, j + 1]; const jj = (opts[rC() < 0.5 ? 0 : 1] + M) % M; path.push([nodes[k][j].pos, nodes[k + 1][jj].pos]); j = jj; }
    climbers.push({ p: kit.person(scene, [0, 0, 0], 0.95), path, ph: rC() * 9, sp: 0.32 + rC() * 0.12, side: (rC() - 0.5) * 0.8 });
  }
  const placeClimber = (c, t) => {
    const s = (c.ph + t * c.sp) % 10; const i = Math.min(NL - 2, Math.floor(s)), f = s >= NL - 1 ? 1 : s - i;
    const [A, B] = c.path[i]; const p = A.clone().lerp(B, f);
    const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
    p.x += -dz / L * c.side; p.z += dx / L * c.side;
    c.p.position.set(p.x, p.y + 0.05, p.z); c.p.rotation.y = -Math.atan2(dz, dx);
  };

  // ---------------- elevator on a curved track ----------------
  const PHI = 2.25 * dA;                                           // between landings, facing south-ish
  const rr = y => rOf(y) + 2.7 + 2.4 * Math.sin(Math.PI * y / VT);
  const railPt = (y, off = 0) => polar(rr(y), PHI + off / Math.max(1, rr(y)), y);
  const lift = new THREE.Group(); scene.add(lift);
  const railMat = kit.mat(0xb8bec4, { metalness: 0.5, roughness: 0.4 });
  for (const off of [-0.8, 0.8]) for (let s = 0; s < 18; s++) {
    const a = railPt(s / 18 * VT, off), b = railPt((s + 1) / 18 * VT + 0.4, off);
    kit.rod(lift, [a.x, a.y, a.z], [b.x, b.y, b.z], 0.12, 0, { material: railMat });
  }
  const topB = railPt(VT), ringB = polar(R1 - 0.6, PHI, VT + 0.3);
  { const g = new THREE.Group(); const c = topB.clone().add(ringB).multiplyScalar(0.5); g.position.copy(c); g.rotation.y = -PHI; lift.add(g);
    kit.box(g, [topB.distanceTo(ringB) + 2, 0.5, 2.4], 0, [0, -0.5, 0], { material: copperMat }); }
  const cabG = new THREE.Group(); scene.add(cabG);
  const glassMat = kit.mat(0x9fd0ea, { unique: true, transparent: true, opacity: 0.4, roughness: 0.1 });
  kit.box(cabG, [2.6, 0.3, 2.6], 0, [0, 0, 0], { material: copperMat });
  kit.box(cabG, [2.6, 0.3, 2.6], 0, [0, 2.9, 0], { material: copperMat });
  const glassBox = kit.box(cabG, [2.5, 2.6, 2.5], 0, [0, 0.3, 0], { material: glassMat }); glassBox.castShadow = false;
  for (const [x, z] of [[-1.25, -1.25], [1.25, -1.25], [-1.25, 1.25], [1.25, 1.25]]) kit.box(cabG, [0.15, 2.9, 0.15], 0x2d3238, [x, 0, z]);
  const cabAt = u => { const y = clamp(u) * VT, p = railPt(y); const out = polar(1.5, PHI); return V3(p.x + out.x, y + 0.2, p.z + out.z); };
  cabG.rotation.y = -PHI;
  // wheelchair user
  const chair = new THREE.Group(); scene.add(chair);
  kit.box(chair, [0.9, 0.12, 0.8], 0x2d3238, [0, 0.55, 0]); kit.box(chair, [0.12, 0.8, 0.8], 0x2d3238, [-0.45, 0.6, 0]);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 18), kit.mat(0x222222)); w.position.set(-0.1, 0.55, s * 0.47); chair.add(w); }
  const rider = kit.person(chair, [0, 0.2, 0], 0.85); rider.children[0].scale.y = 0.75;
  const chairHome = polar(15.5, PHI, 0);

  // ---------------- props for early beats ----------------
  // S0: the empty spot
  const ring = new THREE.Mesh(new THREE.TorusGeometry(11, 0.35, 8, 48), kit.mat(P.accent, { emissive: P.accent, emissiveIntensity: 0.5 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; scene.add(ring);
  const qLbl = kit.label(scene, '?', [0, 10, 0], 10);
  // S1-S3: one straight staircase + a queue
  const SA = V3(-24, 0, 0), SB = V3(16, 30, 0);
  const bigStair = new THREE.Group(); bigStair.position.copy(SA); scene.add(bigStair);
  flight(THREE, bigStair, V3(0, 0, 0), SB.clone().sub(SA), { width: 4, stepGeo: stepGeoLong, cheek: cheekLong, stepMat, cheekMat: kit.mat(0xb9b3a8) });
  for (const f of [0.25, 0.5, 0.75]) kit.box(bigStair, [1.4, 40 * f * 0.75 - 1, 1.4], 0x9a9fa5, [40 * f, 0, 0]);
  kit.box(bigStair, [5, 0.6, 6], 0xb9b3a8, [40, 29.7, 0]);
  const queue = [...Array(44)].map(() => kit.person(scene, [0, 0, 0]));
  const svP = SA.clone().lerp(SB, 0.55); const sameView = kit.bubble(scene, 'Same view…', [svP.x, svP.y + 2.4, 0.4], 3.0);

  // S4-S5: stepwell stage
  const SW = V3(0, 0, 1400);
  const swG = new THREE.Group(); swG.position.copy(SW); scene.add(swG);
  const SAND = 0xe3c99a, STONE = 0xc9a27a;
  for (const [x0, z0, x1, z1] of [[-400, -300, -22, 300], [22, -300, 400, 300], [-22, -300, 22, -22], [-22, 22, 22, 300]]) pl(scene, SW.x + x0, SW.z + z0, SW.x + x1, SW.z + z1, 0, SAND);
  const well = new THREE.Group(); swG.add(well);
  const NT = 6, step = 2.6;
  const sideOf = q => 44 - q * 5.6;
  const wellStairs = [];
  for (let q = 0; q < NT; q++) {
    const s0 = sideOf(q), s1 = sideOf(q + 1), th = (s0 - s1) / 2, y = -q * step, h = y + 20;
    kit.box(well, [s0, h, th], STONE, [0, -20, -(s0 - th) / 2]); kit.box(well, [s0, h, th], STONE, [0, -20, (s0 - th) / 2]);
    kit.box(well, [th, h, s1], STONE, [-(s0 - th) / 2, -20, 0]); kit.box(well, [th, h, s1], STONE, [(s0 - th) / 2, -20, 0]);
    // zigzag flights on the next terrace down, against each wall face
    const yA = -(q + 1) * step, half = s1 / 2, inner = half - 1.0;
    for (let side = 0; side < 4; side++) for (let x = -half + 4; x < half - 6; x += 7) {
      const dirSgn = ((Math.floor((x + half) / 7) + q) % 2) ? 1 : -1;
      const a = x + (dirSgn > 0 ? 0 : 4.2), b = x + (dirSgn > 0 ? 4.2 : 0);
      const rot = (p) => { const [u, v] = p; return side === 0 ? V3(u, 0, -v) : side === 1 ? V3(u, 0, v) : side === 2 ? V3(-v, 0, u) : V3(v, 0, u); };
      const A = rot([a, inner]); A.y = yA + 0.2; const B = rot([b, inner]); B.y = yA + step;
      wellStairs.push(flight(THREE, well, A, B, { width: 1.4, stepGeo, cheek, stepMat: kit.mat(0xd9b88c), cheekMat: kit.mat(STONE), cheeks: false }));
    }
  }
  kit.box(well, [sideOf(NT), 0.3, sideOf(NT)], 0x5f9fb8, [0, -NT * step - 0.4, 0], { roughness: 0.3 });
  kit.box(well, [sideOf(NT), 2, sideOf(NT)], STONE, [0, -NT * step - 2.5, 0]);
  const swPeople = kit.crowd(swG, 26, [-40, -40, 40, 40], 0, 21).filter(p => Math.max(Math.abs(p.position.x), Math.abs(p.position.z)) > 24 || (p.visible = false));
  const rW = rng(4);
  for (let n = 0; n < 30; n++) { const a = rW() * 6.28, r = 40 + rW() * 60; kit.tree(swG, [Math.cos(a) * r, 0, Math.sin(a) * r], 1.2 + rW()); }
  for (let n = 0; n < 6; n++) { const a = n * 1.05 + 0.4, r = 55 + n * 6; kit.box(swG, [8, 4, 6], 0xd9a97a, [Math.cos(a) * r, 0, Math.sin(a) * r]); kit.box(swG, [8.6, 0.6, 6.6], 0xb07a4f, [Math.cos(a) * r, 4, Math.sin(a) * r]); }
  const swLbl = kit.label(scene, 'STEPWELL', [SW.x, 9, SW.z], 5);

  // S6: copper bowl that drops onto the plaza and flares
  const bowlGeo = new THREE.CylinderGeometry(R1, R0, VT, 48, 1, true); bowlGeo.translate(0, VT / 2, 0);
  const bowlBase = bowlGeo.attributes.position.array.slice();
  const bowlMat = new THREE.MeshStandardMaterial({ color: 0xc8743f, metalness: 0.4, roughness: 0.4, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const bowl = new THREE.Mesh(bowlGeo, bowlMat); bowl.castShadow = true; scene.add(bowl);
  const bowlRings = [];
  for (let q = 1; q < 9; q++) { const y = q * VT / 9, m = new THREE.Mesh(new THREE.TorusGeometry(rOf(y) + 0.1, 0.25, 6, 48), kit.mat(0x8a4a22)); m.rotation.x = Math.PI / 2; m.position.y = y; m.userData.y = y; bowl.add(m); bowlRings.push(m); }
  const setFlare = k => {
    const pos = bowlGeo.attributes.position, f = lerp(R0 / R1, 1, k);
    for (let i = 0; i < pos.count; i++) { const y = bowlBase[i * 3 + 1], s = y > 1 ? f : 1; pos.setXYZ(i, bowlBase[i * 3] * s, y, bowlBase[i * 3 + 2] * s); }
    pos.needsUpdate = true; bowlGeo.computeVertexNormals();
    bowlRings.forEach(m => { const fy = m.userData.y / VT, r = lerp(R0, lerp(R0, R1, k), fy); m.scale.setScalar(r / (rOf(m.userData.y) + 0.1)); });
  };
  const dimMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const dimBase = kit.rod(scene, [-R0, 0.8, R0 + 1.5], [R0, 0.8, R0 + 1.5], 0.18, 0, { material: dimMat });
  const dimTop = kit.rod(scene, [-R1, VT + 1.2, 0], [R1, VT + 1.2, 0], 0.25, 0, { material: dimMat });
  const lbl50 = kit.label(scene, '50 FT', [0, 4.2, R0 + 2], 3.6);
  const lbl150 = kit.label(scene, '150 FT', [0, VT + 5.5, 0], 5.5);
  // S7 counters
  const lbl154 = kit.label(scene, '154 FLIGHTS', [0, VT + 12, 0], 6.5);
  const lbl80 = kit.label(scene, '80 LANDINGS', [0, VT + 12, 0], 6.5);
  // S8
  const lbl30 = kit.label(scene, '30 LIVE TRACKS', [0, 6, 34], 3.6);

  // ---------------- Italian steel shop (S9-S10, S13) ----------------
  const FZ = V3(0, 0, -1400);
  const fac = new THREE.Group(); fac.position.copy(FZ); scene.add(fac);
  pl(scene, -400, FZ.z - 300, 400, FZ.z + 300, 0, 0xcfcac0);
  kit.box(fac, [130, 0.3, 50], 0x9aa1a8, [0, 0, 0]);
  kit.box(fac, [130, 0.6, 50], 0x8d9399, [0, 18, 0]);
  for (let x = -65; x <= 65; x += 13) for (const z of [-25, 25]) kit.box(fac, [0.9, 18, 0.9], 0x6d747b, [x, 0, z]);
  kit.box(fac, [130, 18, 0.6], 0xb8bec4, [0, 0, -25]);
  for (let x = -60; x <= 60; x += 30) kit.box(fac, [2, 1.4, 48], 0xf2b632, [x, 16, 0]);            // gantry beams
  const facWorkers = kit.crowd(fac, 14, [-60, -18, 60, 18], 0.15, 12);
  // the dog-bone piece on a turntable
  const DB = V3(-32, 0, 4);
  const turn = new THREE.Group(); turn.position.copy(DB); fac.add(turn);
  const tt = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.6, 32), kit.mat(0x555b61)); tt.position.y = 0.6; turn.add(tt);
  const dog = new THREE.Group(); dog.position.y = 1.2; turn.add(dog);
  const makeDogBone = (parent, steelMat, sMat) => {
    const A = V3(-3.6, 1.0, 0), B = V3(3.6, 6.2, 0);
    flight(THREE, parent, A, B, { width: 1.7, stepGeo, cheek, stepMat: sMat, cheekMat: steelMat });
    for (const p of [A, B]) { kit.box(parent, [2.6, 0.7, 2.6], 0, [p.x + (p === A ? -1.1 : 1.1), p.y - 0.7, 0], { material: steelMat }); kit.box(parent, [2.4, 0.06, 2.4], 0, [p.x + (p === A ? -1.1 : 1.1), p.y - 0.04, 0], { material: sMat }); }
    kit.box(parent, [0.6, 1.0, 0.6], 0x555b61, [-4.7, 0, 0]); kit.box(parent, [0.6, 5.5, 0.6], 0x555b61, [4.7, 0, 0]);
  };
  const rawSteel = kit.mat(0x8e959c, { metalness: 0.6, roughness: 0.4 });
  makeDogBone(dog, copperMat, stepMat);
  for (const [x, z, r] of [[-56, -12, 0.3], [-10, -14, -0.4], [-54, 14, 2.6]]) { const g = new THREE.Group(); g.position.set(x, 0.3, z); g.rotation.y = r; fac.add(g); makeDogBone(g, rawSteel, rawSteel); }
  const sparks = [...Array(16)].map(() => kit.box(fac, [0.12, 0.12, 0.12], 0xffd36b, [0, 0, 0], { emissive: 0xffb020, emissiveIntensity: 2.5 }));
  const welders = [kit.person(fac, [DB.x - 3, 0.3, DB.z + 3.2]), kit.person(fac, [DB.x + 4, 0.3, DB.z + 3.4])];
  const lblDog = kit.label(scene, 'DOG BONE', [FZ.x + DB.x, 10.5, FZ.z + DB.z], 3.0);
  // vacuum coating chamber + conveyor
  const CH = V3(30, 0, 4);
  const chamber = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 18, 24), kit.mat(0xa7adb3, { metalness: 0.6, roughness: 0.35 }));
  chamber.rotation.z = Math.PI / 2; chamber.position.set(CH.x, 6, CH.z); chamber.castShadow = true; fac.add(chamber);
  for (const dx of [-9.2, 9.2]) { const d = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.5, 8, 24), kit.mat(0x5d636a)); d.rotation.y = Math.PI / 2; d.position.set(CH.x + dx, 6, CH.z); fac.add(d); }
  for (const dx of [-6, 0, 6]) kit.box(fac, [1.2, 1.2, 1.4], 0xe86a5c, [CH.x + dx, 11.4, CH.z]);
  kit.box(fac, [56, 1.2, 3.6], 0x3f4347, [CH.x, 0.3, CH.z]);
  for (const dx of [-26, -14, 14, 26]) kit.box(fac, [0.6, 1, 3], 0x555b61, [CH.x + dx, 0.3, CH.z]);
  const shiny = new THREE.MeshStandardMaterial({ color: 0xe08a4f, metalness: 0.45, roughness: 0.25, emissive: 0x6a3210, emissiveIntensity: 0.6 });
  const panels = [...Array(9)].map(() => { const raw = kit.box(fac, [3.4, 0.5, 2.6], 0, [0, 0, 0], { material: rawSteel }); const cu = kit.box(fac, [3.4, 0.5, 2.6], 0, [0, 0, 0], { material: shiny }); return { raw, cu }; });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xffb36b, emissive: 0xff8a2b, emissiveIntensity: 1 });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(5.3, 24), glowMat); glow.rotation.y = Math.PI / 2; glow.position.set(CH.x + 9.3, 6, CH.z); fac.add(glow);
  const vacWorkers = [...Array(6)].map((_, n) => kit.person(fac, [CH.x + 12 + n * 2.5, 0.3, CH.z + (n % 2 ? 3.2 : -3.2)]));
  const lblVac = kit.label(scene, 'VACUUM CHAMBER', [FZ.x + CH.x + 6, 13.5, FZ.z + CH.z], 3.2);

  // ---------------- ship on the Hudson (S11) ----------------
  const ship = new THREE.Group(); scene.add(ship);
  kit.box(ship, [13, 5, 70], 0x2f3e55, [0, -3, 0]); kit.box(ship, [13.2, 0.8, 70.2], 0xe86a5c, [0, -1.2, 0]);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 5, 3, 1), kit.mat(0x2f3e55)); bow.rotation.y = Math.PI / 6; bow.scale.set(1, 1, 1.4); bow.position.set(0, -0.5, -36); ship.add(bow);
  kit.box(ship, [11, 8, 8], 0xf4f1ea, [0, 2, 30]); kit.box(ship, [11.4, 1.4, 8.4], 0x2a3440, [0, 8.5, 30]);
  for (let n = 0; n < 6; n++) { const g = new THREE.Group(); g.position.set(n % 2 ? 2.2 : -2.2, 2, -24 + n * 8); g.scale.setScalar(0.75); ship.add(g); makeDogBone(g, copperMat, stepMat); }
  const wake = kit.box(ship, [10, 0.05, 40], 0xe8f4fa, [0, -0.72, 52]); wake.castShadow = false;
  const SHX = -215, shipZ = t => 118 - 3.2 * (t - T0(11));
  const lbl6 = kit.label(scene, '6 LOADS', [0, 0, 0], 4.5), lbl15 = kit.label(scene, '15 DAYS AT SEA', [0, 0, 0], 4.5);

  // ---------------- S12 rain ----------------
  const rainMat = kit.mat(0xd8ecf7, { unique: true, transparent: true, opacity: 0.6, emissive: 0x8fb8d6, emissiveIntensity: 0.4 });
  const rR = rng(12), rain = [...Array(260)].map(() => { const m = kit.box(scene, [0.06, 1.8, 0.06], 0, [0, 0, 0], { material: rainMat }); m.castShadow = false; const a = rR() * 6.28, r = 6 + rR() * 40; return { m, x: Math.cos(a) * r, z: Math.sin(a) * r, y0: rR() * 60 }; });

  // ---------------- Gus + top-ring climbers ----------------
  const gus = kit.pigeon(scene, 1.25); gus.visible = false;
  const ringPt = a => { // point on the top walkway polyline at angle a
    const j = Math.floor((a / dA) - 0.5), a0 = (j + 0.5) * dA, f = (a - a0) / dA;
    const A = polar(R1, a0, VT + 0.3), B = polar(R1, a0 + dA, VT + 0.3); return A.lerp(B, f);
  };
  const tired = [2.85, 3.15, 3.45, 3.75].map(m => { const p = kit.person(scene, [0, 0, 0]); const q = ringPt(m * dA); p.position.copy(q); p.rotation.y = -m * dA; p.userData.m = m; return p; });
  const showOff = kit.bubble(scene, 'Show-off!', [0, 0, 0], 2.6);
  const umm = kit.bubble(scene, 'Um…?', [0, 0, 0], 2.4);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4);
  // S18 labels
  const lbl16 = kit.label(scene, '16 STORIES', [0, 0, 0], 5), lbl2500 = kit.label(scene, '≈ 2,500 STEPS', [0, 0, 0], 5);
  // titles
  const title = kit.label(scene, 'VESSEL', [0, VT + 36, 0], 18), sub = kit.label(scene, 'New York · 2019', [0, VT + 16, 0], 7);

  [qLbl, sameView, swLbl, lbl50, lbl150, lbl154, lbl80, lbl30, lblDog, lblVac, lbl6, lbl15, showOff, umm, nextB, lbl16, lbl2500, title, sub].forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const scaleIn = (o, k) => { const s = Math.max(0.001, k); o.scale.setScalar(s); o.visible = k > 0.001; };

  // word cues
  const w50 = at(/^50/, T0(6), T0(6) + 2.7), w150 = at(/^150/, T0(6), T0(6) + 4.4), w154 = at(/^154/, T0(7), T0(7) + 0.7), w80 = at(/^80/, T0(7), T0(7) + 2.5);
  const w30 = at(/^30/, T0(8), T0(8) + 2.2), w6 = at(/^(six|6)/i, T0(11), T0(11) + 2.5), w15 = at(/^15/, T0(11), T0(11) + 3.5);
  const w16 = at(/^16/, T0(18), T0(18) + 1.7), w2500 = at(/^2/, w16 + 0.3, T0(18) + 3.3);

  // S18 camera: sweeps out across the top rim toward the Hudson
  const cam18 = u => { const a = lerp(2.55, 3.35, u), r = lerp(9, 27, u); const pos = polar(r, a, VT + 5 + 4 * u); const look = polar(220, a + 0.15, 4); return { pos, look }; };

  // ---------------- timeline ----------------
  on(t => {
    const zone = t >= T0(4) && t < T0(6) ? 'sw' : (t >= T0(9) && t < T0(11)) || (t >= T0(13) && t < T0(14)) ? 'fac' : 'main';
    focusSun(zone === 'main' ? 0 : 0, zone === 'sw' ? SW.z : zone === 'fac' ? FZ.z : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S0 the empty spot
    ring.visible = t < T0(1) + 0.6; ring.scale.setScalar(1 + 0.06 * Math.sin(t * 6));
    show(qLbl, t, 0.35, T0(1));

    // S1-S3 big stair + queue
    const stOn = t >= T0(1) && t < T0(4);
    bigStair.visible = stOn; if (stOn) { const k = prog(t, T0(1) + 0.1, 1.5, ease.out); bigStair.scale.set(1, Math.max(0.01, k), 1); }
    queue.forEach((p, n) => {
      p.visible = t >= T0(1) + 1.2 && t < T0(4);
      if (!p.visible) return;
      const s = n - ((t - T0(1)) * 0.55) % 1;                    // shuffle forward one place per ~2 s
      if (s < 26) { const f = clamp(1 - s / 26); const q = SA.clone().lerp(SB, f); p.position.set(q.x, q.y + 0.1, 0.6 * ((n % 2) - 0.5)); p.rotation.y = 0; }
      else { p.position.set(SA.x - (s - 26) * 1.3, 0, 0.5 * ((n % 2) - 0.5)); p.rotation.y = 0; }
      p.position.y += Math.abs(Math.sin(t * 7 + n)) * 0.08;
    });
    show(sameView, t, T0(3) + 0.5, T0(4));

    // S4-S5 stepwell; lifts out on S5
    swLbl.visible = false; show(swLbl, t, T0(4) + 0.7, T0(5));
    const lift5 = prog(t, T0(5) - 0.05, 1.4, ease.out);
    well.position.y = 14 * lift5; well.rotation.y = 0.5 * lift5;
    swPeople.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; p.rotation.y = t * 0.3 + n; });

    // S6 bowl drops in + flares; fades into the lattice on S7
    const bowlOn = t >= T0(6) && t < T0(7) + 1.4;
    bowl.visible = bowlOn;
    if (bowlOn) {
      const drop = prog(t, T0(6), 1.0, ease.out); bowl.position.y = 40 * (1 - drop);
      setFlare(prog(t, w50 + 0.4, w150 - w50 + 0.4, ease.inOut));
      const fade = prog(t, T0(7), 1.3); bowlMat.opacity = 0.85 * (1 - fade); bowlRings.forEach(m => (m.visible = fade < 0.5));
    }
    dimBase.visible = t >= w50 && t < T0(7); dimTop.visible = t >= w150 && t < T0(7);
    if (dimBase.visible) kit.growRod(dimBase, prog(t, w50, 0.4)); if (dimTop.visible) kit.growRod(dimTop, prog(t, w150, 0.4));
    show(lbl50, t, w50, T0(7)); show(lbl150, t, w150, T0(7));

    // S7+ lattice pops in level by level
    const latOn = t >= T0(7);
    lattice.visible = latOn; lift.visible = latOn;
    flights.forEach(f => {
      if (f === liftF) return;
      const k = prog(t, T0(7) + 0.15 + f.k * 0.42, 0.45, ease.back); scaleIn(f.g, latOn ? k : 0);
    });
    pads.forEach(p => scaleIn(p.g, latOn ? prog(t, T0(7) + 0.1 + p.k * 0.42, 0.4, ease.back) : 0));
    show(lbl154, t, w154, w80); show(lbl80, t, w80, T1(7) + 0.1);
    climbers.forEach((c, n) => { c.p.visible = t >= T0(7) + 2.5 && !(t >= T0(17) && t < T0(18) + 0.01 && false); if (c.p.visible) placeClimber(c, t); });

    // crane flight: sits on the plaza until the crane lifts it in S11
    cr.group.visible = t >= T0(10) && t < T0(12);
    if (t < T0(11) + 1.6) { liftF.g.position.copy(latOn ? liftStage : liftHome); scaleIn(liftF.g, latOn ? 1 : 0); }
    else {
      const k = prog(t, T0(11) + 1.6, D(11) - 1.8, ease.inOut), up = 60;
      const a = clamp(k * 3), b = clamp(k * 3 - 1), c = clamp(k * 3 - 2);
      const p = liftStage.clone(); p.y = lerp(liftStage.y, up, a);
      p.x = lerp(liftStage.x, liftHome.x, b); p.z = lerp(liftStage.z, liftHome.z, b); if (c > 0) p.y = lerp(up, liftHome.y, c);
      liftF.g.position.copy(p); scaleIn(liftF.g, 1);
    }
    if (cr.group.visible) { const p = liftF.g.position; cr.aim(p.x, p.y + 3, p.z); }

    // S8 x-ray deck
    const xr = t >= T0(8) && t < T0(9) ? prog(t, T0(8), 0.5) : 0;
    deckMat.opacity = 1 - 0.78 * xr; deckMat.depthWrite = xr < 0.5; paveM.visible = xr < 0.5;
    show(lbl30, t, w30, T0(9));

    // S9-S10 factory: sparks + spin
    sparks.forEach((s, n) => {
      const ph = (t * 3.1 + n * 0.173) % 1; s.visible = t >= T0(9) && t < T0(11) && ph < 0.8;
      s.position.set(DB.x + 0.2 + Math.cos(n * 2.4) * ph * 2.4, 1.2 + 3.2 + ph * 1.8 - ph * ph * 4, DB.z + 1.4 + Math.sin(n * 2.4) * ph * 2.4);
    });
    turn.rotation.y = t >= T0(10) ? (t - T0(10)) * 1.7 : 0.4;
    welders.forEach((w, n) => (w.rotation.y = Math.sin(t * 3 + n) * 0.3));
    facWorkers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -60 + (((x0 + 60) + t * (1.6 + (n % 3) * 0.4)) % 120); });
    show(lblDog, t, T0(10) + 0.4, T0(11));

    // S11 ship + labels
    ship.visible = t < T0(12); ship.position.set(SHX, 0, shipZ(Math.max(t, T0(11) - 3)));
    ship.rotation.z = Math.sin(t * 1.3) * 0.015;
    lbl6.position.set(SHX, 16, shipZ(t) + 4); lbl15.position.set(SHX, 16, shipZ(t) + 4);
    show(lbl6, t, w6, w15); show(lbl15, t, w15, T0(11) + 5.6);

    // S12 green + rain
    const green = t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 0.25, 1.6) : 0;
    copperMat.color.copy(COPPER).lerp(VERDI, green); copperMat.emissiveIntensity = 0.35 * (1 - green);
    rain.forEach(r => { r.m.visible = t >= T0(12) && t < T0(13); if (r.m.visible) r.m.position.set(r.x, 60 - ((r.y0 + t * 34) % 60), r.z); });

    // S13 vacuum chamber conveyor
    panels.forEach((p, n) => {
      const x = CH.x - 27 + (((t - T0(13)) * 12 + n * 6) % 54 + 54) % 54, inCh = x > CH.x - 9 && x < CH.x + 9;
      p.raw.position.set(x, 1.5, CH.z); p.cu.position.set(x, 1.5, CH.z);
      p.raw.visible = x <= CH.x - 9 + 0.01 || (inCh && false); p.cu.visible = x >= CH.x + 9;
    });
    show(lblVac, t, T0(13) + 0.4, T0(14));
    glowMat.emissiveIntensity = 0.6 + 0.8 * Math.abs(Math.sin(t * 5));
    vacWorkers.forEach((w, n) => { w.position.x = CH.x + 12 + ((n * 2.5 + t * 1.5) % 15); w.rotation.y = t + n; });

    // S14-S17 wheelchair, elevator, Gus
    const cu = t < T0(16) ? 0 : prog(t, T0(16) + 0.2, D(16) + 0.2, ease.inOut);
    const cp = cabAt(cu); cabG.position.copy(cp); cabG.visible = t >= T0(15) - 0.01 || t < T0(14) && t >= T0(7);
    if (t >= T0(15) - 0.01 && t < T0(15) + 0.5) pop(cabG, t, T0(15)); else cabG.scale.setScalar(1);
    chair.visible = t >= T0(14) && t < T0(17);
    const into = prog(t, T0(15) + 0.2, 1.0, ease.inOut);
    if (t < T0(16)) { const p = chairHome.clone().lerp(V3(cp.x, 0, cp.z), into); chair.position.set(p.x, cp.y * into, p.z); }
    else chair.position.set(cp.x, cp.y + 0.3, cp.z);
    chair.rotation.y = -PHI + Math.PI;                               // facing the Vessel
    umm.position.set(chair.position.x + 0.4, chair.position.y + 2.4, chair.position.z); show(umm, t, T0(14) + 0.6, T0(15));

    let gOn = false; const gp = new THREE.Vector3();
    if (t >= T0(16) - 0.3 && t < T0(17)) {             // Gus flies onto the cab roof and rides up
      gOn = true; const k = prog(t, T0(16) - 0.3, 0.8, ease.out);
      gp.set(cp.x + lerp(-6, 0, k), cp.y + 3.05 + lerp(5, 0, k), cp.z + lerp(4, 0, k)); gus.rotation.y = -PHI - Math.PI / 2; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(17) && t < T0(18)) {            // struts along the top ring past the tired climbers
      gOn = true; const u = t - T0(17);
      const hop = prog(u, 0, 0.6, ease.out);
      const a = lerp(PHI, 3.95 * dA, clamp((u - 0.6) / (D(17) - 0.4)));
      const q = ringPt(a), from = cabAt(1).add(V3(0, 3.05, 0));
      if (u < 0.6) gp.copy(from.lerp(ringPt(PHI), hop)).add(V3(0, Math.sin(hop * Math.PI) * 1.5, 0)); else gp.copy(q);
      gp.y += Math.abs(Math.sin(u * 9)) * 0.12;
      gus.rotation.y = -a - Math.PI / 2; gus.rotation.z = Math.sin(u * 9) * 0.12; gus.userData.flap(t, u < 0.6);
    } else if (t >= T0(19) + 0.6) {                    // lands on the top ring for the outro
      gOn = true; const k = prog(t, T0(19) + 0.6, 1.4, ease.out); const q = ringPt(1.75 * dA);
      gp.set(q.x + lerp(-20, 0, k), q.y + lerp(16, 0, k), q.z + lerp(14, 0, k)); gus.rotation.y = -1.75 * dA + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.rotation.z = 0; gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn; gus.position.copy(gp);
    tired.forEach((p, n) => { p.visible = t >= T0(17) && t < T0(19); p.rotation.z = 0.35 + Math.sin(t * 5 + n) * 0.08; p.rotation.x = Math.sin(t * 5 + n) * 0.05; });
    { const p = tired[1].position; showOff.position.set(p.x, p.y + 2.3, p.z); } show(showOff, t, T0(17) + 1.5, T0(18));

    // S18 labels on the view side
    const c18 = cam18(clamp((t - T0(18)) / (T0(19) - T0(18)))); const fw = c18.look.clone().sub(c18.pos).normalize();
    const lp = c18.pos.clone().addScaledVector(fw, 24); lp.y += 6.5;
    lbl16.position.copy(lp); lbl2500.position.copy(lp);
    show(lbl16, t, w16, w2500); show(lbl2500, t, w2500, T0(19));

    // S19-S20 titles
    show(title, t, T0(19) + 0.6, T0(20)); show(sub, t, T0(19) + 1.1, T0(20));
    { const q = ringPt(1.75 * dA); nextB.position.set(q.x + 0.3, q.y + 2.0, q.z + 0.3); } show(nextB, t, T0(20) + 0.7, 1e9);
  });

  // keep labels on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const cw = (name, from, to) => { if (!kit.isClear(latticeMeshes, from, to, 1.0)) console.error(`the-vessel: shot ${name} view blocked`); };
  const swx = SW.x, swz = SW.z, fx = FZ.x, fz = FZ.z;
  const lh = liftHome;
  dir.add({ t0: 0, from: { pos: [74, 3.2, 84], look: [26, 2.5, 34] }, to: { pos: [20, 7, 30], look: [0, 6, 0] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(1), from: { pos: [-62, 6, 44], look: [-6, 8, 0] }, to: { pos: [-40, 30, 52], look: [4, 18, 0] } })
    .add({ t0: T0(2), from: { pos: [-34, 3.5, 13], look: [-18, 4, 0] }, to: { pos: [-4, 22, 15], look: [8, 22, 0] }, push: 0.05 })
    .add({ t0: T0(4), from: { pos: [swx + 46, 24, swz + 50], look: [swx, -6, swz] }, to: { pos: [swx + 8, -4, swz + 11], look: [swx - 6, -13, swz - 6] }, push: 0.05, drift: 0.4 })
    .add({ t0: T0(5), from: { pos: [swx + 62, 30, swz + 70], look: [swx, 0, swz] }, to: { pos: [swx + 56, 36, swz + 60], look: [swx, 8, swz] }, push: 0 })
    .add({ t0: T0(6), from: { pos: [8, 8, 70], look: [0, 18, 0] }, to: { pos: [34, 30, 62], look: [0, 25, 0] }, push: 0.06 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 68, radius2: 56, height: 22, height2: 46, a0: 0.35, a1: -1.25, lookY: 26 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-30, 15, 58], look: [-12, -12, 18] }, to: { pos: [26, 11, 56], look: [16, -12, 20] }, push: 0.04 })
    .add({ t0: T0(9), orbit: { center: [fx + DB.x, 0, fz + DB.z], radius: 13, radius2: 15.5, height: 6, height2: 9.5, a0: 0.4, a1: 2.2, lookY: 4.5 }, push: 0, drift: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 36, radius2: 30, height: 12, height2: 24, a0: 2.4, a1: 1.85, lookY: 20 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [fx + CH.x + 8, 0, fz + CH.z], radius: 22, radius2: 17, height: 9, height2: 11, a0: 0.5, a1: 1.9, lookY: 5 }, push: 0, drift: 0 });
  dir.follow(T0(11), (t, u) => {
    const z = shipZ(t), k = ease.inOut(clamp((u - 0.5) / 0.5)), lp = liftF.g.position;
    const sp = V3(SHX + 24 - 6 * u, 8 + 2 * u, z + 30 - 8 * u), sl = V3(SHX, 3, z);
    const cp = V3(lp.x - 14, lp.y + 16, lp.z + 58), cl = V3(lp.x, lp.y, lp.z);
    return { pos: sp.lerp(cp, k).toArray(), look: sl.lerp(cl, k).toArray() };
  });
  const chA = chairHome, out = polar(1, PHI), tan = polar(1, PHI + Math.PI / 2);
  const c14a = [chA.x + out.x * 9 + tan.x * 3, 2.4, chA.z + out.z * 9 + tan.z * 3], c14b = [chA.x + out.x * 5.5 + tan.x * 1.5, 3.4, chA.z + out.z * 5.5 + tan.z * 1.5];
  cw('S14', c14a, [chA.x, 1.2, chA.z]);
  dir.add({ t0: T0(14), from: { pos: c14a, look: [chA.x - out.x * 3, 1.6, chA.z - out.z * 3] }, to: { pos: c14b, look: [chA.x - out.x * 4, 3, chA.z - out.z * 4] }, push: 0 });
  dir.follow(T0(15), (t, u) => {
    const c = cabAt(t < T0(16) ? 0 : prog(t, T0(16) + 0.2, D(16) + 0.2, ease.inOut)), a = PHI + lerp(0.5, 0.3, u), d = lerp(15, 13, u);
    const p = polar(rr(c.y) + d, a, c.y + 3 + 2 * u);
    return { pos: [p.x, p.y, p.z], look: [c.x, c.y + 2, c.z] };
  });
  dir.follow(T0(17), (t, u) => {
    const ga = lerp(PHI, 3.95 * dA, clamp((t - T0(17) - 0.6) / (D(17) - 0.4)));
    const p = polar(R1 + 9, ga + 0.08 + 0.12 * (1 - u), VT + 6), q = ringPt(ga);
    return { pos: [p.x, p.y, p.z], look: [q.x, q.y + 0.9, q.z] };
  });
  cw('S17', polar(R1 + 9, PHI + 0.2, VT + 4.5).toArray(), ringPt(PHI).toArray());
  dir.follow(T0(18), (t, u) => { const c = cam18(u); return { pos: c.pos.toArray(), look: c.look.toArray() }; });
  dir.add({ t0: T0(19), from: { pos: [-130, 30, 120], look: [0, 26, 0] }, to: (() => { const q = ringPt(1.75 * dA); const o = polar(9, 1.75 * dA); return { pos: [q.x + o.x, q.y + 4, q.z + o.z], look: [q.x, q.y + 1, q.z] }; })(), ease: ease.inOut, push: 0, drift: 0.35 });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(5), T0(9), T0(12), w50, w150, w154, w80, w30, w6, w15, w16, w2500, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.35, T0(3) + 0.5, T0(4) + 0.7, w50, w150, w154, w80, w30, T0(10) + 0.4, w6, w15, T0(13) + 0.4, T0(14) + 0.6, w16, w2500, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 1.0, type: 'thud' }, { t: T1(11) - 0.3, type: 'thud' }, { t: T0(9), type: 'ding' }, { t: T0(16), type: 'ding' }, { t: T0(17) + 1.5, type: 'pop' }, { t: T0(20) + 0.7, type: 'pop' });

  console.error(`the-vessel: ${flights.length} flights, ${nodes.flat().length} landings, levels ${LY.map(y => y.toFixed(1)).join(',')}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
