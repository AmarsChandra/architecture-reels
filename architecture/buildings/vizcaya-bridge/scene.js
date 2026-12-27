// Vizcaya Bridge (Portugalete - Getxo) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// River runs along z (sea at -z, Bilbao upriver at +z). Portugalete = west bank (x < -QX), Getxo = east bank (x > QX).
import { withFollow, beams, boxes, towerSegs, trussSegs, rowHouses, ship, rowboat, ferry, flecks } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;

  // ---------------- layout (metres) ----------------
  const WY = -2.5;                 // water surface
  const QX = 76;                   // quay edges at x = ±QX
  const TX = 80, TZ = 6.5, TH = 51; // tower legs at (±TX, ±TZ), 51 m tall
  const GY = 41.5, GH = 3.5;       // girder bottom / depth -> walkway at ~45 m
  const DOCK = 70;                 // gondola docks at x = ±DOCK

  // ---------------- world ----------------
  kit.water(scene, [3000, 3000], [0, WY, 0]);
  kit.box(scene, [1500, 6, 3000], P.ground, [-QX - 750, -6, 0]);
  kit.box(scene, [1500, 6, 3000], P.ground, [QX + 750, -6, 0]);
  // quay walls (stone strip) and promenade paving
  for (const s of [-1, 1]) {
    kit.box(scene, [1.2, 3.2, 3000], 0xb9b1a3, [s * (QX + 0.4), -3.1, 0]);
    kit.box(scene, [19, 0.12, 3000], 0xd8cdb8, [s * (QX + 9.5), 0, 0]);
    kit.box(scene, [0.4, 1.0, 3000], 0x3a3f47, [s * (QX + 0.6), 0, 0]);   // railing
  }
  const rC = rng(31);
  // quay row houses facing the river, with a plaza gap at the bridge (|z| < 16)
  for (const s of [-1, 1]) {
    rowHouses(scene, kit, rC, { x: s * 95, z0: -420, z1: -16, side: -s });
    rowHouses(scene, kit, rC, { x: s * 95, z0: 16, z1: 420, side: -s });
  }
  // city blocks behind: blocks near the bridge axis are separate meshes (the ramp beat swallows them)
  const strip = [], far = [];
  const bCols = [P.building, P.buildingAlt, 0xe8d9c0, 0xf1e4cf, 0xd8b9a0];
  for (const s of [-1, 1]) for (let x = 112; x < 640; x += 22) for (let z = -420; z < 420; z += 22) {
    if (x < 175 && Math.abs(z + 11) < 30) continue;                     // plaza with the stay anchors
    if (rC() > 0.82) continue;
    const w = 13 + rC() * 6, d = 13 + rC() * 6, h = 10 + Math.pow(rC(), 2) * 26, col = bCols[Math.floor(rC() * bCols.length)];
    const cx = s * (x + 11), cz = z + 11;
    if (Math.abs(cz) < 26 && x < 600) strip.push({ m: kit.box(scene, [w, h, d], col, [cx, 0, cz]), x: Math.abs(cx), s, roof: kit.box(scene, [w + 0.6, 1, d + 0.6], 0xb5553f, [cx, h, cz]) });
    else far.push({ p: [cx, h / 2, cz], s: [w, h, d], col });
  }
  for (const col of bCols) { const l = far.filter(b => b.col === col); boxes(scene, kit.mat(col), l); }
  boxes(scene, kit.mat(0xb5553f), far.map(b => ({ p: [b.p[0], b.s[1] + 0.5, b.p[2]], s: [b.s[0] + 0.6, 1, b.s[2] + 0.6] })));
  // window bands on the far blocks (adds detail at mid distance)
  const fw = [];
  far.forEach(b => { for (let y = 3.5; y < b.s[1] - 1; y += 3.4) fw.push({ p: [b.p[0], y, b.p[2]], s: [b.s[0] + 0.1, 1.1, b.s[2] + 0.1] }); });
  boxes(scene, kit.mat(0x6d8ea8, { roughness: 0.4 }), fw, false);
  // promenade trees, lamps, benches
  for (const s of [-1, 1]) for (let z = -400; z < 400; z += 12) {
    if (Math.abs(z) < 16) continue;
    kit.tree(scene, [s * 90, 0, z + rC() * 3], 1.1 + rC() * 0.4);
    if ((z / 12) % 2 === 0) { kit.box(scene, [0.25, 5, 0.25], 0x2b2b2b, [s * (QX + 3), 0, z + 6]); kit.box(scene, [0.8, 0.5, 0.8], 0xf3ede2, [s * (QX + 3), 5, z + 6]); }
  }
  // walkers on both promenades
  const walkers = [];
  for (let n = 0; n < 110; n++) { const s = n % 2 ? 1 : -1; walkers.push({ p: kit.person(scene, [0, 0, 0]), s, x: s * (QX + 4 + rC() * 9), z0: -300 + rC() * 600, v: (rC() < 0.5 ? -1 : 1) * (1.1 + rC() * 0.6) }); }
  on(t => walkers.forEach((w, n) => { const z = -300 + (((w.z0 + 300 + w.v * t) % 600) + 600) % 600; w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + n)) * 0.08, z); }));
  // traffic on the street behind the houses
  const cars = [];
  for (let n = 0; n < 40; n++) { const s = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], Math.PI / 2 * (n % 4 < 2 ? 1 : -1)), s, z0: n * 37 % 800, v: (n % 4 < 2 ? 1 : -1) * 9 }); }
  on(t => cars.forEach(c => { const z = -400 + (((c.z0 + c.v * t) % 800) + 800) % 800; c.g.position.set(c.s * (104 + (c.v > 0 ? 1.5 : -1.5)), 0, z); }));
  kit.box(scene, [10, 0.1, 3000], 0x5b6168, [-104, 0, 0]); kit.box(scene, [10, 0.1, 3000], 0x5b6168, [104, 0, 0]);
  // hills behind both towns
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(120 + k * 15, 0), kit.mat(0x8fb377)); h.position.set(s * (720 + k * 40), -60, -500 + k * 200); h.scale.y = 0.55; scene.add(h); }

  // river flecks
  const fl = flecks(scene, kit, rng(9), 1400, [-QX + 3, QX - 3, -520, 320], WY + 0.05);
  let flowOff = 0, lastT = 0;
  on(t => { const dt = Math.max(0, t - lastT); lastT = t; const sp = t >= T0(7) && t < T0(8) ? 14 : 3.5; flowOff = t * 3.5 + (t > T0(7) ? 10.5 * (Math.min(t, T0(8)) - T0(7)) : 0); fl.userData.update(t, flowOff); });

  // ---------------- ships ----------------
  const ships = [];
  for (let n = 0; n < 4; n++) { const sh = ship(kit, [0x2e3a48, 0x6b2f2a, 0x24443c, 0x2e3a48][n]); sh.g.position.y = WY - 0.3 + 0.2; scene.add(sh.g); ships.push(sh); }
  // ship lane positions as functions of time (x, z); hidden when null
  const shipAt = (n, t) => {
    if (t < T0(2)) return [[-12, -40 + 6 * t], [14, -95 + 6 * t], [-16, -150 + 6 * t], [20, -205 + 6 * t]][n];   // S0-S1 convoy
    if (n === 0 && t >= T0(3) && t < T0(5)) return [-4, lerp(-62, 26, (t - T0(3)) / (T1(4) - T0(3)))];           // S3-S4 crash
    if (n === 1 && t >= T0(10) && t < T0(11)) return [6, lerp(-46, 6, (t - T0(10)) / D(10))];                     // S10 under span
    if (t >= T0(18) && t < T0(20)) return [[-14, -150 + 7 * (t - T0(18))], [16, 60 - 6 * (t - T0(18))], null, null][n];
    if (t >= T0(20)) return [[-14, -40 + 5 * (t - T0(20))], null, null, [18, 120 - 5 * (t - T0(20))]][n];
    return null;
  };
  // ---------------- rowing boats (S1) ----------------
  const rboats = [], rR = rng(77);
  for (let n = 0; n < 34; n++) { const b = rowboat(kit, P.cars[n % P.cars.length]); b.position.y = WY + 0.3; scene.add(b); rboats.push({ b, x0: -66 + rR() * 132, z: -70 + rR() * 120, v: (rR() < 0.5 ? -1 : 1) * (2 + rR() * 1.5), ph: rR() * 6 }); }

  // ---------------- naive bridges ----------------
  const low = new THREE.Group(); scene.add(low);
  const lowHalves = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * QX, 0, 0); low.add(g);
    kit.box(g, [QX, 1.6, 12], 0xc9c2b6, [-s * QX / 2, 2, 0]); kit.box(g, [QX, 1, 0.3], 0x3a3f47, [-s * QX / 2, 3.6, 5.8]); kit.box(g, [QX, 1, 0.3], 0x3a3f47, [-s * QX / 2, 3.6, -5.8]); return g; });
  const lowPiers = [-38, 0, 38].map(x => kit.box(low, [3, 6, 8], 0xb9b1a3, [x, -4, 0]));
  const lowCars = []; for (let n = 0; n < 8; n++) lowCars.push(kit.car(low, [0, 3.6, n % 2 ? 2.5 : -2.5], P.cars[n % 7], n % 2 ? Math.PI : 0));
  // high bridge + ramps (S5-S6)
  const high = new THREE.Group(); scene.add(high);
  const hiDeck = kit.box(high, [2 * QX + 10, 2.4, 12], 0xc9c2b6, [0, 0, 0]);
  const hiPiers = [-QX - 2, -38, 0, 38, QX + 2].map(x => kit.box(high, [3, 1, 6], 0xb9b1a3, [x, WY, 0]));
  const RL = 560;  // ramp length (1:12)
  const ramps = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * (QX + 5), 0, 0); high.add(g);
    const slope = Math.atan2(44, RL);
    const deck = kit.box(g, [RL, 2.4, 16], 0xf2c14e, [0, 0, 0], { center: true }); deck.position.set(s * RL / 2, 22, 0); deck.rotation.z = -s * slope;
    const cols = []; for (let k = 1; k < 18; k++) { const x = k * RL / 18, h = 44 * (1 - x / RL); cols.push(kit.box(g, [2, h, 2], 0xb9b1a3, [s * x, 0, 0])); }
    return { g, deck, cols }; });
  const ferryG = ferry(kit); scene.add(ferryG); ferryG.position.y = WY;
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 3.2); whoa.visible = false;

  // ---------------- the transporter bridge ----------------
  const steel = kit.mat(0xa34a3a, { roughness: 0.7 });   // painted red-oxide lattice
  const towers = [];
  for (const s of [-1, 1]) for (const zs of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * TX, 0, zs * TZ); scene.add(g);
    beams(g, steel, towerSegs(TH, 6, 2.4, 14, 0.32));
    kit.box(g, [7, 1.2, 7], 0xb9b1a3, [0, 0, 0]);
    towers.push(g);
  }
  // cross beams joining each pair at girder level and at the top
  const towerTops = new THREE.Group(); scene.add(towerTops);
  for (const s of [-1, 1]) { beams(towerTops, steel, [[V3(s * TX, TH - 1, -TZ), V3(s * TX, TH - 1, TZ), 1.2], [V3(s * TX, GY + GH, -TZ), V3(s * TX, GY + GH, TZ), 1.2], [V3(s * TX, TH - 1, -TZ), V3(s * TX, GY + GH, TZ), 0.5], [V3(s * TX, TH - 1, TZ), V3(s * TX, GY + GH, -TZ), 0.5]]); }
  // girder: two halves growing from each tower to mid-river
  const girderHalves = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * TX, 0, 0); scene.add(g);
    beams(g, steel, trussSegs(0, -s * TX, GY, GH, 5.2, 20, 0.3).map(([A, B, th]) => [A, B, th]));
    kit.box(g, [TX, 0.3, 4.6], 0x7d6a55, [-s * TX / 2, GY + GH + 0.1, 0]);              // walkway
    kit.box(g, [TX, 0.9, 0.12], 0x3a3f47, [-s * TX / 2, GY + GH + 0.4, 2.3]); kit.box(g, [TX, 0.9, 0.12], 0x3a3f47, [-s * TX / 2, GY + GH + 0.4, -2.3]);
    kit.box(g, [TX, 0.35, 0.35], 0x3a3f47, [-s * TX / 2, GY - 0.4, 1.6]); kit.box(g, [TX, 0.35, 0.35], 0x3a3f47, [-s * TX / 2, GY - 0.4, -1.6]);   // rails
    return g; });
  // twisted steel ropes: stays from tower tops to the girder + back stays to anchors in the plazas
  const ropeMat = kit.mat(0x30343a, { unique: true, emissive: 0xffb347, emissiveIntensity: 0, roughness: 0.5 });
  const ropes = [];
  for (const s of [-1, 1]) for (const zs of [-1, 1]) {
    const top = [s * TX, TH, zs * TZ];
    for (let k = 1; k <= 6; k++) ropes.push(kit.rod(scene, top, [s * (TX - k * 11.5), GY + GH, zs * 2.5], 0.16, 0, { material: ropeMat }));
    ropes.push(kit.rod(scene, top, [s * 150, 0.5, zs * TZ * 1.6], 0.22, 0, { material: ropeMat }));
    ropes.push(kit.rod(scene, top, [s * 138, 0.5, zs * TZ * 1.6], 0.22, 0, { material: ropeMat }));
  }
  for (const s of [-1, 1]) for (const zs of [-1, 1]) kit.box(scene, [5, 2, 4], 0xb9b1a3, [s * 144, 0, zs * TZ * 1.6]);   // anchor blocks
  // dimension line for 45 m
  const dim = new THREE.Group(); scene.add(dim);
  kit.rod(dim, [-58, WY, 9], [-58, GY + GH, 9], 0.5, 0xffffff);
  kit.box(dim, [3, 0.25, 0.25], 0xffffff, [-58, WY, 9]); kit.box(dim, [3, 0.25, 0.25], 0xffffff, [-58, GY + GH, 9]);
  const lbl45 = kit.label(scene, '45 m', [-50, GY + GH + 6, 9], 6); lbl45.visible = false;

  // carrier = trolley + hanging cables + gondola (moves along x)
  const carrier = new THREE.Group(); scene.add(carrier);
  const trolley = new THREE.Group(); trolley.position.y = GY - 1.2; carrier.add(trolley);
  kit.box(trolley, [16, 1.4, 4.2], 0x3a3f47, [0, -1.4, 0]);
  const wheels = [];
  for (let k = 0; k < 9; k++) for (const z of [-1.6, 1.6]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), kit.mat(0x22262b)); w.rotation.x = Math.PI / 2; w.position.set(-7 + k * 1.75, 0.3, z); trolley.add(w); wheels.push(w); }
  const GDY = 0.2;  // gondola deck height
  const gond = new THREE.Group(); gond.position.y = GDY; carrier.add(gond);
  kit.box(gond, [12, 0.7, 19], 0x5b6168, [0, -0.7, 0]);
  kit.box(gond, [11.6, 0.1, 18.6], 0x9aa1a8, [0, 0, 0]);
  for (const zs of [-1, 1]) {
    kit.box(gond, [11, 3, 3.2], 0xe8e1d4, [0, 0, zs * 7.7]);
    kit.box(gond, [11.2, 0.3, 3.4], 0x7d1f1a, [0, 3, zs * 7.7]);
    for (let k = 0; k < 6; k++) kit.box(gond, [1.1, 1.0, 3.3], 0x2f3d4c, [-4.6 + k * 1.84, 1.5, zs * 7.7]);
  }
  const frameMat = kit.mat(0x3a3f47);
  for (const x of [-6, 6]) for (const z of [-9.3, 9.3]) kit.box(gond, [0.3, 5, 0.3], 0, [x, 0, z], { material: frameMat });
  for (const z of [-9.3, 9.3]) kit.box(gond, [12.2, 0.3, 0.3], 0, [0, 5, z], { material: frameMat });
  for (const x of [-6, 6]) kit.box(gond, [0.3, 0.3, 18.9], 0, [x, 5, 0], { material: frameMat });
  for (const x of [-6, 6]) for (const z of [-5.8, 5.8]) kit.box(gond, [0.15, 1.1, 0.15], 0, [x, 0, z], { material: frameMat });
  kit.box(gond, [0.12, 0.12, 12], 0, [6, 1.1, 0], { material: frameMat }); kit.box(gond, [0.12, 0.12, 12], 0, [-6, 1.1, 0], { material: frameMat });
  // hanging cables (web) from trolley to gondola frame
  const hang = [], hangMat = kit.mat(0x2b2b2b);
  const tY = GY - 3.0, fY = GDY + 5;
  for (let k = 0; k < 8; k++) { const xt = -7 + k * 2, xb = -6 + (k % 4) * 4; for (const zs of [-1, 1]) hang.push(kit.rod(carrier, [xt, tY, zs * 1.6], [xb, fY, zs * 9.3], 0.07, 0, { material: hangMat })); }
  for (const x of [-6, -2, 2, 6]) for (const zs of [-1, 1]) hang.push(kit.rod(carrier, [x, tY, zs * 1.6], [-x, fY, zs * 9.3], 0.06, 0, { material: hangMat }));
  // passengers + cars on the gondola (local coords)
  const gPeople = [];
  for (let n = 0; n < 26; n++) { const zs = n % 2 ? 1 : -1; gPeople.push(kit.person(gond, [-5 + (n % 13) * 0.8, 0, zs * (5.4 + (n % 3) * 0.1)], 0.95)); }
  const gCars = [];
  for (let n = 0; n < 6; n++) gCars.push({ g: kit.car(gond, [0, 0, 0], P.cars[(n + 2) % 7], 0), slot: [n % 2 ? 2.6 : -2.6, 0, (Math.floor(n / 2) - 1) * 3.2] });
  const attendant = kit.person(gond, [5.0, 0, 2.4], 1.0);
  const ticket = kit.bubble(scene, 'Ticket?', [0, 0, 0], 1.7); ticket.visible = false;
  // queue on the Portugalete side + crowd that boards
  const queue = []; for (let n = 0; n < 6; n++) queue.push(kit.car(scene, [-QX - 12 - n * 5.5, 0, n % 2 ? 2.6 : -2.6], P.cars[(n + 4) % 7], 0));
  const boarders = kit.crowd(scene, 30, [-QX - 14, -6, -QX - 3, 6], 0, 21);
  // labels
  const lblLoad = kit.label(scene, '6 CARS + 200 PEOPLE', [-DOCK, 14, 0], 4.2); lblLoad.visible = false;
  const lblRope = kit.label(scene, 'TWISTED STEEL ROPES', [-TX + 14, TH + 3, 0], 4.4); lblRope.visible = false;
  const lbl160 = kit.label(scene, '160 m', [0, 33, 0], 6); lbl160.visible = false;
  const timers = []; for (let k = 0; k <= 9; k++) { const l = kit.label(scene, `${k * 10} s`, [0, 0, 0], 3.6, { color: '#ffd84a' }); l.visible = false; timers.push(l); }
  const lbl1893 = kit.label(scene, '1893', [0, TH + 30, 0], 16); lbl1893.visible = false;
  const lblFirst = kit.label(scene, 'FIRST OF ITS KIND', [0, TH, 0], 11); lblFirst.visible = false;
  const lbl1941 = kit.label(scene, 'REBUILT 1941', [0, TH + 30, 0], 16); lbl1941.visible = false;
  const lblDaily = kit.label(scene, 'STILL RUNNING', [0, TH, 0], 11); lblDaily.visible = false;
  const title = kit.label(scene, 'VIZCAYA BRIDGE', [0, TH + 34, 0], 13); title.visible = false;
  const sub = kit.label(scene, 'Portugalete · Getxo · 1893', [0, TH + 11, 0], 7); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); next.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const GUSX = -22;   // where Gus stands on the walkway at the end

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // gondola position along x
  const gX = t => {
    if (t < T0(12)) return lerp(-DOCK, -24, prog(t, T0(11) + 2.4, T1(11) - T0(11) - 2.4, ease.inOut));
    if (t < T0(15)) return -DOCK;
    if (t < T0(17)) return lerp(-DOCK, DOCK, prog(t, T0(15) + 0.3, T1(16) - T0(15) - 0.3, ease.cruise));
    if (t < T0(18)) return lerp(-32, 22, (t - T0(17)) / D(17));
    if (t < T0(20)) return -DOCK * Math.cos((t - T0(18)) / (T0(20) - T0(18)) * Math.PI * 1.4);
    return lerp(-44, 6, (t - T0(20)) / (timing.duration - T0(20)));
  };

  // ---------------- timeline ----------------
  on(t => {
    focusSun(t >= T0(6) && t < T0(7) ? -260 : 0, 0);
    setGolden(prog(t, T0(20) - 0.2, 1.4));

    // ships
    ships.forEach((sh, n) => {
      const p = shipAt(n, t); sh.g.visible = !!p; if (!p) return;
      sh.g.position.x = p[0]; sh.g.position.z = p[1]; sh.g.rotation.y = (n === 1 && t >= T0(18)) || (n === 3 && t >= T0(20)) ? Math.PI : 0;
      sh.g.rotation.z = Math.sin(t * 1.3 + n) * 0.02;
      sh.masts.forEach((m, k) => {
        if (n === 0 && t >= T0(3) && t < T0(5)) {
          const mz = p[1] + m.position.z;                         // mast world z: snaps when it reaches the deck face
          const tc = T0(3) + ((-6 - m.position.z) - (-62)) / (88 / (T1(4) - T0(3)));
          m.rotation.x = -1.45 * prog(t, tc, 0.55, ease.in); m.visible = true;
        } else { m.rotation.x = 0; }
      });
    });
    // rowing boats S1 (also a few in S0)
    rboats.forEach((r, n) => {
      const on1 = t < T0(2);
      r.b.visible = on1; if (!on1) return;
      const x = -66 + (((r.x0 + 66 + r.v * t) % 132) + 132) % 132;
      r.b.position.set(x, WY + 0.3 + Math.sin(t * 2 + r.ph) * 0.08, r.z); r.b.rotation.y = r.v > 0 ? Math.PI / 2 : -Math.PI / 2; r.b.userData.row(t + r.ph);
    });

    // low bridge S2-S4
    const lowOn = t >= T0(2) && t < T0(5);
    low.visible = lowOn;
    lowHalves.forEach(g => (g.scale.x = Math.max(0.001, prog(t, T0(2) - 0.5, 1.9, ease.out))));
    lowPiers.forEach((p, k) => (p.scale.y = Math.max(0.001, prog(t, T0(2) + 0.1 + k * 0.15, 0.6, ease.out))));
    lowCars.forEach((c, n) => { c.visible = t > T0(2) + 0.7; const v = n % 2 ? -1 : 1; c.position.x = -70 + (((n * 23 + v * (t - T0(2)) * 14) % 140) + 140) % 140; });
    // high bridge S5-S6
    const hiOn = t >= T0(5) && t < T0(7);
    high.visible = hiOn;
    const lift = prog(t, T0(5) + 0.15, 1.5, ease.inOut), deckY = lerp(2, GY + 1, lift);
    hiDeck.position.y = deckY;
    hiPiers.forEach(p => { p.scale.y = Math.max(0.01, deckY - WY); p.position.y = WY + p.scale.y / 2; });
    const rampK = prog(t, T0(6) + 0.3, D(6) * 0.75, ease.inOut);
    ramps.forEach(r => { r.g.visible = t >= T0(6); r.g.scale.x = Math.max(0.001, rampK); });
    strip.forEach(b => { const frontX = QX + 5 + rampK * RL; const gone = t >= T0(6) && t < T0(7) && b.x < frontX && Math.abs(b.m.position.z) < 20;
      const k = gone ? prog(t, T0(6) + 0.3 + (b.x - QX) / RL * D(6) * 0.75, 0.35, ease.in) : 0; b.m.scale.y = Math.max(0.01, 1 - k); b.roof.visible = k < 0.5; });
    // ferry S7
    ferryG.visible = t >= T0(7) && t < T0(8);
    if (ferryG.visible) { const k = (t - T0(7)) / D(7); ferryG.position.set(lerp(-60, 55, k), WY + Math.sin(t * 3) * 0.15, lerp(2, -58, k * k)); ferryG.rotation.y = 0.25 + k * 0.5 + Math.sin(t * 2.2) * 0.12; ferryG.rotation.z = Math.sin(t * 2.6) * 0.06; }
    const fp = ferryG.position; whoa.position.set(fp.x - 2, 9, fp.z); showPop(whoa, t, T0(7) + 1.4, T0(8));

    // transporter bridge from S8
    towers.forEach((g, n) => { g.visible = t >= T0(8); g.scale.y = Math.max(0.001, prog(t, T0(8) - 0.25 + n * 0.1, 1.0, ease.out)); });
    towerTops.visible = t >= T0(8) + 1.0;
    girderHalves.forEach(g => { g.visible = t >= T0(9); g.scale.x = Math.max(0.001, prog(t, T0(9) + 0.2, 1.8, ease.inOut)); });
    dim.visible = t >= T0(9) + 1.8 && t < T0(10); showPop(lbl45, t, T0(9) + 2.0, T0(10));
    // ropes: hidden until S14 grows them, glow, then stay
    const rg = prog(t, T0(14) + 0.2, 2.2, ease.out);
    ropes.forEach((r, n) => kit.growRod(r, t < T0(13) ? 0 : t < T0(14) ? 0 : clamp(rg * 1.5 - (n % 8) * 0.06)));
    ropeMat.emissiveIntensity = t >= T0(14) && t < T0(15) + 0.3 ? 1.4 * Math.max(0, Math.sin(clamp((t - T0(14) - 1.6) / 2.4) * Math.PI)) : 0;
    showPop(lblRope, t, T0(14) + 0.8, T0(15));

    // carrier
    carrier.visible = t >= T0(11);
    carrier.position.x = gX(t);
    const tIn = prog(t, T0(11), 0.6, ease.out);
    trolley.scale.set(Math.max(0.01, tIn), 1, 1);
    const hk = prog(t, T0(11) + 0.5, 1.2, ease.out);
    hang.forEach(h => { const L0 = h.userData.len; h.scale.y = Math.max(1e-3, L0 * (t < T0(12) ? hk : 1)); h.visible = t >= T0(11) + 0.5; });
    gond.visible = t >= T0(11) + 1.4; if (gond.visible && t < T0(12)) kit.popScale(gond, prog(t, T0(11) + 1.4, 0.5, ease.back));
    else if (gond.visible) gond.scale.set(1, 1, 1);
    const vx = gX(t + 0.05) - gX(t); wheels.forEach(w => (w.rotation.y = 0)); wheels.forEach(w => (w.rotation.z = -gX(t) / 0.45));
    gond.rotation.z = clamp(-vx * 0.25, -0.03, 0.03);
    // loading S12: cars drive on, crowd walks aboard
    gCars.forEach((c, n) => {
      const ta = T0(12) + 0.3 + n * 0.45, k = prog(t, ta, 1.1, ease.out);
      c.g.visible = t >= T0(12) && (t < T0(12) + 0.01 ? false : true) && (t >= ta || t >= T0(13));
      if (t < T0(13)) c.g.position.set(lerp(-26, c.slot[0], k), 0, c.slot[2]); else c.g.position.set(c.slot[0], 0, c.slot[2]);
    });
    queue.forEach((q, n) => { q.visible = t >= T0(12) && t < T0(13); q.position.x = -QX - 12 - n * 5.5 + (t - T0(12)) * 4; });
    gPeople.forEach((p, n) => (p.visible = t >= T0(12) + 0.4 + n * 0.08 || t >= T0(13)));
    boarders.forEach((p, n) => { p.visible = t >= T0(12) && t < T0(13); if (p.visible) { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + (t - T0(12)) * 2.2; p.position.y = Math.abs(Math.sin(t * 9 + n)) * 0.1; } });
    showPop(lblLoad, t, T0(12) + 0.5, T0(13));

    // crossing S15-S16 labels
    showPop(lbl160, t, (at(/160|hundred/, T0(16)) ?? T0(16) + 0.8), T0(17));
    const tk = clamp((t - (T0(16) + 1.5)) / (T1(16) - T0(16) - 1.6));
    const ti = t >= T0(16) + 1.5 && t < T0(17) ? Math.min(9, Math.floor(tk * 9.99)) : -1;
    timers.forEach((l, k) => { l.visible = k === ti; l.position.set(carrier.position.x + 4, 8, -10); });

    // S17 Gus gag
    const gp = carrier.position;
    let gusOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true; gus.scale.setScalar(1.0);
      const k = prog(t, T0(17), 1.3, ease.out);
      gus.position.set(gp.x + lerp(-14, 5.9, k), GDY + lerp(16, 1.15, k), lerp(16, 4.9, k));
      gus.rotation.y = k < 0.98 ? -0.3 : (t > T0(17) + 3.2 ? Math.PI * 0.85 : 0.3 + Math.sin(t * 3) * 0.2);
      gus.userData.flap(t, k < 0.98);
    }
    attendant.rotation.y = 0;
    ticket.position.set(gp.x + 5.0, GDY + 2.3, 2.2); showPop(ticket, t, T0(17) + 1.9, T0(18));
    // S20-S21 Gus on the walkway
    if (t >= T0(20) + 2.6) {
      gusOn = true; gus.scale.setScalar(1.4);
      const k = prog(t, T0(20) + 2.6, 1.2, ease.out);
      gus.position.set(GUSX + lerp(-20, 0, k), GY + GH + 1.0 + lerp(12, 0, k), lerp(-10, 2.3, k));
      gus.rotation.y = k < 0.98 ? 0.4 : 0.35 + Math.sin(t * 2.2) * 0.25;
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    { const fa = lerp(0.95, 0.15, ease.cruise(clamp((t - T0(21)) / (timing.duration - T0(21))))); next.position.set(GUSX + Math.cos(fa) * 1.5, GY + GH + 1.75, 2.3 - Math.sin(fa) * 1.5); } showPop(next, t, T0(21) + 0.6, 1e9);

    // S18-S19 dates
    showPop(lbl1893, t, (at(/1893|eighteen/, T0(18)) ?? T0(18) + 1.2), T0(19));
    showPop(lblFirst, t, T0(18) + 2.6, T0(19));
    showPop(lbl1941, t, (at(/1941|nineteen/, T0(19)) ?? T0(19) + 0.5), T0(20));
    showPop(lblDaily, t, T0(19) + 1.8, T0(20));
    // titles
    showPop(title, t, T0(20) + 0.5, T0(21));
    showPop(sub, t, T0(20) + 1.1, T0(21));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
    dir
    // S0 hook: sweep along the convoy's rigging, Getxo houses behind
    .follow(0, (t, u) => { const z = -40 + 6 * t, cz = z - 28 + 24 * ease.cruise(u); return { pos: [2.5 - 3.5 * u, 7.5 + 3.5 * u, cz], look: [-15, 12, z + 2 + 10 * u] }; })
    // S1 rowing boats from the Portugalete quay
    .add({ t0: T0(1), from: { pos: [-QX + 10, 8, -50], look: [-10, -1, -16] }, to: { pos: [-QX + 14, 6.5, 4], look: [0, -1, 26] }, push: 0.05, drift: 0.2 })
    // S2 low bridge grows (from the Getxo promenade)
    .add({ t0: T0(2), from: { pos: [62, 7, -12], look: [10, 2.5, 0] }, to: { pos: [22, 6, -10], look: [-32, 3, 0] }, push: 0, drift: 0.12 })
    // S3-S4 ship meets the deck
    .add({ t0: T0(3), from: { pos: [30, 10, -3], look: [-4, 10, -34] }, to: { pos: [24, 8.5, -12], look: [-4, 8, -8] }, push: 0.04, drift: 0.1 })
    // S5 deck lifts
    .add({ t0: T0(5), from: { pos: [45, 6, -55], look: [0, 14, 0] }, to: { pos: [35, 26, -48], look: [-5, 30, 0] }, push: 0.05 })
    // S6 ramps swallow Portugalete
    .add({ t0: T0(6), from: { pos: [-QX + 10, 95, -110], look: [-QX - 70, 28, 0] }, to: { pos: [-QX - 330, 85, -110], look: [-QX - 440, 6, 0] }, push: 0, drift: 0.08 })
    // S7 ferry fights the current
    .follow(T0(7), (t, u) => { const p = ferryG.position; return { pos: [p.x - 20 + 10 * u, 13 - 3 * u, p.z + 26 - 4 * u], look: [p.x + 4, 1, p.z - 4] }; })
    // S8-S9 towers rise + span joins
    .add({ t0: T0(8), from: { pos: [-54, 6, -26], look: [-TX, 22, -6] }, to: { pos: [-20, 22, -72], look: [-40, 28, 0] }, push: 0.04, drift: 0.1 })
    // S10 ship under the span (from the Getxo bank, up angle with Portugalete behind)
    .add({ t0: T0(10), from: { pos: [QX + 18, 18, -40], look: [0, 22, 0] }, to: { pos: [QX + 10, 24, -22], look: [-10, 26, 6] }, push: 0.05 })
    // S11 trolley, cables, gondola
    .add({ t0: T0(11), from: { pos: [-DOCK + 18, GY - 4, -22], look: [-DOCK, GY - 3, 0] }, to: { pos: [-30, 10, -42], look: [-34, 8, 0] }, ease: ease.inOut, push: 0, drift: 0.1 })
    // S12 loading at Portugalete
    .add({ t0: T0(12), from: { pos: [-38, 11, -28], look: [-DOCK - 2, 2, 0] }, to: { pos: [-46, 8, -18], look: [-DOCK - 4, 2, 0] }, push: 0.05, drift: 0.25 })
    // S13-S14 rope anchor at the tower top, then the ropes grow
    .add({ t0: T0(13), from: { pos: [-TX + 14, TH + 4, -18], look: [-TX, TH - 2, -TZ] }, to: { pos: [-TX + 50, TH + 14, -62], look: [-TX + 20, GY, 0] }, ease: ease.inOut, push: 0, drift: 0.12 })
    // S15-S16 the crossing
    .follow(T0(15), (t, u) => { const x = carrier.position.x; return { pos: [x - 22 + 6 * u, 14 + 6 * u, -36 + 6 * u], look: [x + 6, 17, 0] }; })
    // S17 Gus on the gondola
    .follow(T0(17), (t, u) => { const x = carrier.position.x; return { pos: [x + 13 - 4 * u, 3.6 - 0.2 * u, 9 - 2 * u], look: [x + 5.6, 1.9, 3.8] }; })
    // S18-S19 orbit the whole bridge
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 170, radius2: 150, height: 62, height2: 55, a0: -2.75, a1: -2.0, lookY: 30 }, push: 0, drift: 0 })
    // S20 golden reveal
    .add({ t0: T0(20), from: { pos: [-40, 12, -175], look: [0, 30, 0] }, to: { pos: [-26, 30, -125], look: [0, 36, 0] }, ease: ease.inOut, push: 0, drift: 0.15 })
    // S21 Gus on the walkway: camera pushes toward him
    .follow(T0(21), (t, u) => {
      const G = V3(GUSX, GY + GH + 2.1, 2.3), k = ease.cruise(clamp((t - T0(21)) / (timing.duration - T0(21))));
      const ang = lerp(0.95, 0.15, k), r = lerp(9.5, 6.0, k);
      const C = V3(GUSX + Math.sin(ang) * r, G.y + lerp(7.5, 4.4, k), 2.3 + Math.cos(ang) * r);
      const d = G.clone().sub(C).normalize(); const yaw = Math.atan2(d.x, d.z) - 0.06, pit = Math.asin(d.y) + 0.2;
      return { pos: C.toArray(), look: [C.x + Math.sin(yaw) * Math.cos(pit) * 10, C.y + Math.sin(pit) * 10, C.z + Math.cos(yaw) * Math.cos(pit) * 10] }; });

  dir.punch([T0(3), at(/mast/, T0(4)), T0(8), at(/45|forty/, T0(9)), at(/ferry/, T0(11)), at(/^6|six/i, T0(12)), at(/200|hundred/, T0(12)), T0(13), at(/160|hundred/, T0(16)), at(/90|ninety/, T0(16)), at(/1893|eighteen/, T0(18)), at(/1941|nineteen/, T0(19)), T0(20) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(9) + 2.0, T0(12) + 0.5, T0(14) + 0.8, T0(20) + 0.5, T0(17) + 1.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.0, type: 'thud' }, { t: T0(9) + 2.0, type: 'ding' }, { t: T0(14) + 2.8, type: 'ding' }, { t: T0(8) + 0.6, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
