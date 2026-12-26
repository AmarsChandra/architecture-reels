// Kintai Bridge (Iwakuni) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Bridge runs along x, the Nishiki River flows toward -z. Normal water y = 0, banks y = BANK, arches spring at PT.
import { BANK, PT, C, PX, XC, ABUT, LINES, NL, HALF_W, deckY, deckD, buildSpan, pier, spindleGeo, instSet, house, castle, boat, hud, qaCheck } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  renderer.localClippingEnabled = true;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const world = new THREE.Group(); scene.add(world);
  const r0 = rng(11);
  const hookClear = (x, z, m = 10) => { const ax = -150, az = 40, bx = -80, bz = 14, dx = bx - ax, dz = bz - az; const u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - u * dx, z - az - u * dz) > m; };

  // ---------------- water level ----------------
  const waterY = t => {
    if (t >= T0(2) && t < T0(4)) return 1.0 * prog(t, T0(2), 0.9) + 1.7 * prog(t, T0(3), 1.0);
    if (t >= T0(10) && t < T0(11)) return 3.4 * prog(t, T0(10) + 0.1, 1.2);
    if (t >= T0(13) + 2.0 && t < T0(14)) return 4.0 * prog(t, T0(13) + 2.0, 1.2);
    return 0;
  };
  const floodK = t => clamp(waterY(t) / 2.5);

  // ---------------- landscape ----------------
  const waterMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.35, metalness: 0.1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; world.add(water);
  const cWater = new THREE.Color(P.water), cFlood = new THREE.Color(0x9b9a78);
  for (const s of [-1, 1]) {
    kit.box(world, [400, BANK + 4, 1400], P.ground, [s * 289, -4, 0]);
    kit.box(world, [1.2, BANK + 4, 1400], 0xb3a994, [s * 89.4, -4, 0]);                // stone revetment
    kit.box(world, [5.6, PT + 3, 7], 0xa9a190, [s * 89.2, -3, 0]);                      // abutment
    const ramp = kit.box(world, [8, 0.5, 5.2], 0xb9a98c, [s * 95, BANK + 0.3, 0], { center: true }); ramp.rotation.z = s * -Math.atan((PT + 0.7 - BANK) / 8) * 0.9;
    kit.box(world, [300, 0.05, 6], 0xcdb68e, [s * 250, BANK, 0]);                        // road
  }
  for (let i = 0; i < 6; i++) kit.box(world, [36, 0.05, 30], i % 2 ? 0x9ccf7a : 0xb5d685, [-120 - (i % 3) * 40, BANK, i < 3 ? 60 : -60]);
  // left bank: old town and castle hill
  const rH = rng(21), houses = [];
  for (let i = 0; i < 70; i++) {
    const s = i % 3 === 0 ? 1 : -1;
    const x = s < 0 ? -(97 + rH() * 60) : 97 + rH() * 45, z = s < 0 ? (rH() - 0.5) * 180 : 8 + rH() * 90;
    if (Math.abs(z) < 7 || !hookClear(x, z, 7)) continue;
    houses.push(house(kit, world, [x, BANK, z], 5 + rH() * 4, 4 + rH() * 3, 2.8 + rH() * 1.4, rH() < 0.5 ? 0 : Math.PI / 2));
  }
  const streetFolk = [];
  { const dx = 70 / 74.67, dz = -26 / 74.67, nx = 0.348, nz = 0.937;
    for (let s_ = 3; s_ <= 56; s_ += 6.2) for (const side of [-1, 1]) { const x = -150 + dx * s_ + nx * side * 7.6, z = 40 + dz * s_ + nz * side * 7.6; houses.push(house(kit, world, [x, BANK, z], 5.5 + rH() * 2, 5 + rH() * 1.5, 3.0 + rH() * 1.2, Math.atan2(-dz, dx))); }
    for (let n = 0; n < 16; n++) { const s_ = 2 + rH() * 58, off = (rH() < 0.5 ? -1 : 1) * (1.4 + rH() * 0.9); const p = kit.person(world, [-150 + dx * s_ + nx * off, BANK, 40 + dz * s_ + nz * off]); streetFolk.push({ p, s_, off, v: (rH() < 0.5 ? -1 : 1) * (1 + rH()) }); }
    kit.box(world, [5, 0.05, 80], 0xcdb68e, [-150 + dx * 30, BANK, 40 + dz * 30]).rotation.y = Math.atan2(dx, dz); }
  const hillM = kit.mat(0x7fae5f);
  const castleHill = new THREE.Mesh(new THREE.ConeGeometry(70, 55, 9), hillM); castleHill.position.set(-210, BANK + 27.5, -150); world.add(castleHill);
  castle(kit, world, [-210, BANK + 50, -150], 0.9);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(110 + r0() * 60, 70 + r0() * 50, 7), kit.mat(i % 2 ? 0x8ab47a : 0x9cc28a)); m.position.set(-400 + i * 170, BANK + 40, -420 - r0() * 80); world.add(m); }
  // right bank: forest hill (grows in S18)
  const fHill = new THREE.Mesh(new THREE.ConeGeometry(75, 34, 10), kit.mat(0x9fbf76)); fHill.position.set(175, BANK + 17, -115); world.add(fHill);
  const hillY = (x, z) => BANK + Math.max(0, 34 * (1 - Math.hypot(x - 175, z + 115) / 75));
  const forest = [];
  for (let i = 0; i < 150; i++) { const a = r0() * Math.PI * 2, rr = 8 + r0() * 62; const x = 175 + Math.cos(a) * rr, z = -115 + Math.sin(a) * rr; if (x < 104) continue; const tr = kit.tree(world, [x, hillY(x, z) - 0.3, z], 2.0 + r0() * 1.4); forest.push({ tr, s: tr.scale.x, d: rr }); }
  const trees = [];
  for (let i = 0; i < 90; i++) { const s = r0() < 0.5 ? -1 : 1, x = s * (93 + r0() * 90), z = (r0() - 0.5) * 260; if (Math.abs(z) < 8 || (s > 0 && z < -35) || !hookClear(x, z, 9)) continue; trees.push(kit.tree(world, [x, BANK, z], 1.3 + r0() * 1.2)); }

  // ripples drifting downstream (instanced)
  const ripItems = []; for (let i = 0; i < 1000; i++) ripItems.push({ p: V3(-87 + r0() * 174, 0.03, 0), q: new THREE.Quaternion(), s: V3(0.35 + r0() * 0.4, 0.04, 2.2 + r0() * 3.2), z0: r0() * 160, v: 0.7 + r0() * 0.8 });
  const RIP = instSet(kit, world, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xe9f5fb, { roughness: 0.4 }), ripItems); RIP.mesh.castShadow = false;
  // floating debris logs during floods
  const logs = []; for (let i = 0; i < 44; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 4 + r0() * 3, 7), kit.mat(0x6e4f33)); m.rotation.z = Math.PI / 2; m.castShadow = true; world.add(m); logs.push({ m, x: -85 + r0() * 170, z0: r0() * 90, sp: r0() * 2 }); }

  const surge = []; for (let i = 0; i < 70; i++) { const m = kit.box(world, [2 + r0() * 2, 0.5 + r0() * 0.6, 1 + r0()], 0xf4f1e6, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; surge.push({ m, x: -88 + i * 2.5 + r0(), ph: r0() * 6 }); }
  // ---------------- people, boats ----------------
  const bankCrowd = [];
  for (let n = 0; n < 30; n++) { const s = n % 2 ? -1 : 1; const p = kit.person(world, [s * (91 + r0() * 6), BANK, -5 + r0() * 10]); bankCrowd.push(p); }
  const boats = [boat(kit, world), boat(kit, world, 0x8a6240), boat(kit, world, 0x6f4c30)];
  const boatPath = [[-55, 34, -2.2], [-42, -22, 2.5], [-68, 52, -2.0]];

  // ---------------- naive trestle ----------------
  const trestle = [];
  for (let i = 0; i < 29; i++) {
    const x = -84 + i * 6, g = new THREE.Group(); g.position.set(x, 0, 0); world.add(g);
    const legs = new THREE.Group(); g.add(legs);
    for (const z of [-2.1, 2.1]) { kit.box(legs, [0.32, 6.2, 0.32], 0x8a6040, [0, -3, z]); }
    const brace = kit.box(legs, [0.18, 0.18, 4.4], 0x7a5434, [0, 1.6, 0]);
    const deck = kit.box(g, [6.0, 0.25, 4.8], 0xb88a5a, [3, 3.2, 0]);
    trestle.push({ g, legs, deck, i, v: 1.6 + r0() * 1.6, spin: (r0() - 0.5) * 1.6, ta: Math.abs(i - 14) * 0.05 + r0() * 0.35 });
  }

  // ---------------- piers ----------------
  const piers1 = PX.map(x => pier(kit, world, x));
  const piers2 = PX.map((x, i) => pier(kit, world, x, { halfW: 2.9, halfL: 7.4, colors: [0x9f978a, 0x8b8477], courses: 7 }));
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4);
  piers2[1].g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = [cutPlane]; o.material.side = THREE.DoubleSide; } });
  const core = new THREE.Mesh(spindleGeo(1.5, 4.0, PT - 0.4 + 3), kit.mat(0x8f969c, { roughness: 0.95 })); core.position.set(PX[1], -3, 0); core.castShadow = true; world.add(core);
  const rebar = []; for (let k = 0; k < 7; k++) { const z = -3 + k, w = 1.1 * Math.pow(Math.max(0, 1 - (z / 4) ** 2), 0.85); for (const s of [-1, 1]) rebar.push(kit.rod(world, [PX[1] + s * w, -3, z], [PX[1] + s * w, PT - 0.2, z], 0.06, 0x5b4a3c)); }
  // stone paving around the new piers (instanced)
  const pave = [];
  for (const xp of PX) for (let x = -7; x <= 7; x += 1.3) for (let z = -12; z <= 12; z += 1.3) {
    const e = (x / 7) ** 2 + (z / 12) ** 2; if (e > 1) continue;
    const lw = 2.9 * Math.pow(Math.max(0, 1 - (z / 7.4) ** 2), 0.85); if (Math.abs(z) < 7.6 && Math.abs(x) < lw + 0.5) continue;
    pave.push({ p: V3(xp + x + (r0() - 0.5) * 0.2, 0.08, z + (r0() - 0.5) * 0.2), q: new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), (r0() - 0.5) * 0.3), s: V3(1.15, 0.22, 1.15), e: Math.sqrt(e) });
  }
  const PAVE = instSet(kit, world, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xa59d8d), pave);
  // flying stones (S11)
  const flyStones = []; for (let i = 0; i < 14; i++) { const m = kit.box(world, [1.6, 1.0, 1.3], 0x9f978a, [0, 0, 0], { center: true }); flyStones.push({ m, from: V3((i % 2 ? -1 : 1) * 95, BANK + 2, (r0() - 0.5) * 20), to: V3(PX[i % 4] + (r0() - 0.5) * 2, PT - 1, (r0() - 0.5) * 6), ta: i * 0.04 }); flyStones[i].from = flyStones[i].to.clone().add(V3((r0() - 0.5) * 6, 13, 5)); }

  // flow streaks splitting around the piers (S4)
  const streaks = [];
  for (const xp of PX) for (let i = 0; i < 26; i++) { const m = kit.box(world, [0.16, 0.06, 2.2], 0xf4fbff, [0, 0, 0]); m.castShadow = false; streaks.push({ m, xp, off: 0.2 + r0() * 3.0, side: i % 2 ? 1 : -1, ph: r0() }); }

  // ---------------- the single log (S5) ----------------
  const logL = new THREE.Group(), logR = new THREE.Group(); logL.position.set(PX[1], PT + 0.35, 0); logR.position.set(PX[2], PT + 0.35, 0); world.add(logL, logR);
  for (const [g, s] of [[logL, 1], [logR, -1]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, C, 9), kit.mat(0x8a6544)); m.rotation.z = Math.PI / 2; m.position.x = s * C / 2; m.castShadow = true; g.add(m); }
  const splinters = []; for (let i = 0; i < 10; i++) { const m = kit.box(world, [0.12, 0.12, 0.9], 0xd9b88a, [0, 0, 0], { center: true }); m.visible = false; splinters.push({ m, vx: (r0() - 0.5) * 5, vy: 2 + r0() * 4, vz: (r0() - 0.5) * 5, sp: r0() * 9 }); }
  const dimM = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.5 });
  const dim35 = kit.rod(world, [PX[1], PT + 2.6, 3.2], [PX[2], PT + 2.6, 3.2], 0.16, 0, { material: dimM });
  const dimTicks = [kit.rod(world, [PX[1], PT + 1.8, 3.2], [PX[1], PT + 3.4, 3.2], 0.12, 0, { material: dimM }), kit.rod(world, [PX[2], PT + 1.8, 3.2], [PX[2], PT + 3.4, 3.2], 0.12, 0, { material: dimM })];

  // ---------------- the arch spans ----------------
  const spans = XC.map(xc => buildSpan(kit, world, xc));
  // path length (orange, along the deck) vs straight line (white) for S16
  const pathM = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const pathRods = []; { let px = -ABUT, py = deckY(px) + 1.6; for (let x = -ABUT + 1.5; x <= ABUT + 0.01; x += 1.5) { const y = deckY(x) + 1.6; pathRods.push(kit.rod(world, [px, py, 0], [x, y, 0], 0.16, 0, { material: pathM })); px = x; py = y; } }
  const straightRod = kit.rod(world, [-ABUT, PT + 0.3, 3.3], [ABUT, PT + 0.3, 3.3], 0.2, 0xffffff, { material: kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 }) });

  // walkers on the deck
  const walkers = [];
  for (let n = 0; n < 34; n++) { const p = kit.person(world, [0, 0, 0]); p.visible = false; walkers.push({ p, x0: -ABUT + r0() * 2 * ABUT, z: (r0() < 0.5 ? -1 : 1) * (0.4 + r0() * 1.6), v: (r0() < 0.5 ? -1 : 1) * (1.2 + r0() * 0.5), ph: r0() * 6 }); }
  // rain
  const rain = []; for (let i = 0; i < 240; i++) { const m = kit.box(world, [0.03, 1.3, 0.03], 0xdfe9f2, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; const a = r0() * 6.283, rr = 7 + r0() * 26; rain.push({ m, o: V3(Math.cos(a) * rr, r0() * 30, Math.sin(a) * rr), v: 25 + r0() * 10 }); }

  // Gus gag props (S17)
  const GX = -11.0, GZ = 1.0, GY = deckY(GX);
  const slot = kit.box(world, [0.8, 0.05, 1.2], 0x2a1d12, [GX, GY - 0.02, GZ]); slot.visible = false;
  const carp = new THREE.Group(); carp.position.set(GX - 1.5, GY, GZ + 0.3); world.add(carp); kit.person(carp, [0, 0, 0]);
  kit.box(carp, [0.5, 0.14, 0.5], 0x3b4a6b, [0, 1.62, 0]);   // headband/cap
  const mallet = new THREE.Group(); mallet.position.set(0.25, 1.25, 0); carp.add(mallet);
  kit.box(mallet, [0.08, 1.1, 0.08], 0x6b4a2c, [0, 0, 0]);
  kit.box(mallet, [0.36, 0.36, 0.6], 0x8a6040, [0, 1.1, 0], { center: true });
  carp.visible = false;
  const feathers = []; for (let i = 0; i < 16; i++) { const m = kit.box(world, [0.08, 0.02, 0.28], i % 2 ? 0xe8ecf2 : 0x8d95a3, [0, 0, 0], { center: true }); m.visible = false; feathers.push({ m, vx: (r0() - 0.5) * 3, vy: 1 + r0() * 2.5, vz: (r0() - 0.5) * 3, sp: r0() * 8 }); }
  const gus = kit.pigeon(world, 1); gus.visible = false;
  const GPX = -C + 0.4 + 1.45 * 12, GF = V3(GPX, deckD(C - Math.abs(GPX)) + 1.0, HALF_W - 0.1);   // final perch: crown railing post, camera side
  // forest log + carpenters (S18)
  const bigLog = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 7, 10), kit.mat(0x8a6040)); bigLog.castShadow = true; world.add(bigLog); bigLog.visible = false;
  const carpenters = [kit.person(world, [113, BANK, -36]), kit.person(world, [116, BANK, -33.5]), kit.person(world, [111, BANK, -32])];
  const pile = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 6, 9), kit.mat(0x8a6040)); m.rotation.x = Math.PI / 2; m.position.set(118 + (i % 4) * 1.1 + (i >= 4 ? 0.55 : 0) - (i >= 7 ? 0 : 0), BANK + 0.55 + (i >= 4 ? 0.95 : 0) + (i >= 7 ? 0.95 : 0), -30); m.castShadow = true; world.add(m); pile.push(m); }
  for (let i = 0; i < 10; i++) kit.box(world, [14, 0.06, 10], i % 2 ? 0x8fc46a : 0xa9d27d, [100 + (i % 2) * 16, BANK, -12 - Math.floor(i / 2) * 12]); carpenters.forEach(c => (c.visible = false));

  // ---------------- labels ----------------
  const H = hud(camera);
  const hudL = (txt, t0, t1, y, frac, o) => { const s = kit.label(world, txt, [0, 0, 0], 1, o); s.userData.txt = txt; return H.add(s, t0, t1, y, frac); };
  hudL('IWAKUNI, JAPAN', 0.6, T0(1), 0.84, 0.07);
  hudL('4 SPINDLE PIERS', T0(4) + 1.4, T0(5), 0.12, 0.08);
  hudL('≈ 35 m', T0(5) + 0.9, T0(6), 0.13, 0.1);
  const layerN = []; for (let n = 1; n <= NL; n++) layerN.push(hudL(n === NL ? '11 LAYERS' : `LAYER ${n}`, 1e9, 1e9, 0.13, 0.09));
  hudL('WEDGES', T0(8) + 0.25, T0(8) + 1.6, 0.13, 0.085);
  hudL('METAL BANDS', T0(8) + 1.6, T0(9), 0.13, 0.085);
  hudL('5 BEAM LINES', T0(9) + 0.6, T0(10), 0.13, 0.085);
  hudL('STONE PAVING', T0(12) + 1.3, T0(13), 0.13, 0.085);
  const yearN = []; for (let n = 0; n <= 276; n += 12) yearN.push(hudL(`${Math.min(n, 276)} YEARS`, 1e9, 1e9, 0.13, 0.09)); yearN.push(hudL('276 YEARS', 1e9, 1e9, 0.13, 0.09));
  hudL('CONCRETE CORE', T0(14) + 0.9, T0(14) + 3.4, 0.84, 0.075);
  hudL('210 m OVER THE HUMPS', T0(16) + 0.9, T0(17), 0.1, 0.065, { color: '#ffd2bf' });
  hudL('193 m STRAIGHT', T0(16) + 3.4, T0(17), 0.25, 0.065);
  hudL('KINTAI BRIDGE', T0(19) + 0.5, END + 1, 0.12, 0.11);
  hudL('Iwakuni, Japan · since 1673', T0(19) + 1.0, END + 1, 0.27, 0.055);
  const nextB = kit.bubble(world, 'Next?', [0, 0, 0], 0.75); nextB.userData.txt = 'Next'; nextB.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const wash = (j, t) => {   // span washed away: returns transform offsets or null
    const order = [3, 1, 0, 2, 4][j];
    for (const [t0, tEnd] of [[T0(10) + 1.3, T0(11)], [T0(13) + 2.9, T0(14)]]) {
      const st = t0 + order * 0.22; if (t < st || t >= tEnd) continue;
      const u = t - st;
      return { dy: -Math.min(5.5, 3.2 * u * u), dz: -(3 * u + 2.2 * u * u), rz: (j < 2 ? 1 : j > 2 ? -1 : 0.6) * 0.22 * Math.min(1, u), ry: 0.12 * u * (j % 2 ? 1 : -1) };
    }
    return null;
  };
  const hiddenSpans = t => (t >= T0(11) && t < T0(12) + 2.9) || (t >= T0(14) && t < T0(14) + 0.9);
  const dpv = new THREE.Vector3(), dqv = new THREE.Quaternion();

  // ---------------- timeline ----------------
  on(t => {
    const goldK = prog(t, T0(19) - 0.3, 1.6); setGolden(goldK);
    const storm = t >= T0(13) + 1.9 && t < T0(14) ? prog(t, T0(13) + 1.9, 0.8) : 0;
    if (goldK < 1e-3) { hemi.intensity = 1.5 - 0.75 * storm; sun.intensity = 2.6 - 1.5 * storm; }
    const wy = waterY(t), fk = floodK(t); water.position.y = wy; waterMat.color.copy(cWater).lerp(cFlood, fk);
    const flow = 1.6 + fk * 4;
    RIP.all(r => { const z = 70 - (((r.z0 + r.v * flow * t * 2.4) % 160) + 160) % 160; dpv.set(0, wy, z - r.p.z); return { dp: dpv }; });
    logs.forEach(l => { l.m.visible = fk > 0.3; if (!l.m.visible) return; const z = 50 - (((l.z0 + 9 * t) % 90) + 90) % 90; l.m.position.set(l.x, wy + 0.15, z); l.m.rotation.y = l.sp + t * 0.4; });
    trees.forEach((tr, i) => (tr.rotation.z = storm * Math.sin(t * 7 + i) * 0.18));

    surge.forEach(f => { const u = t - T0(3); f.m.visible = u > -0.6 && u < 1.6; if (!f.m.visible) return; f.m.position.set(f.x, wy + 0.3 + Math.abs(Math.sin(t * 6 + f.ph)) * 0.5, 14 - 16 * (u + 0.6) + Math.sin(f.ph) * 1.2); f.m.rotation.y = f.ph; });
    // S0 crowd + boats
    streetFolk.forEach((f, n) => { f.p.visible = t < T0(2); const s_ = 2 + ((((f.s_ - 2) + f.v * t) % 50) + 50) % 50; f.p.position.set(-150 + 70 / 74.67 * s_ + 0.348 * f.off, BANK + Math.abs(Math.sin(t * 8 + n)) * 0.1, 40 - 26 / 74.67 * s_ + 0.937 * f.off); });
    bankCrowd.forEach((p, n) => { p.visible = t < T0(4); p.position.y = BANK + Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    boats.forEach((b, n) => { const [x, z0, v] = boatPath[n]; b.visible = t < T0(1) + 1; b.position.set(x, wy + Math.sin(t * 2 + n) * 0.08, z0 + v * t * 2.5); b.rotation.y = v > 0 ? -Math.PI / 2 : Math.PI / 2; b.userData.pole.rotation.z = Math.sin(t * 1.8 + n) * 0.2; });

    // S1-S3 trestle
    trestle.forEach(tr => {
      tr.g.visible = t >= T0(1) && t < T0(4);
      if (!tr.g.visible) return;
      const ka = prog(t, T0(1) + 0.1 + tr.i * 0.14, 0.35, ease.out), kd = prog(t, T0(1) + 0.4 + tr.i * 0.14, 0.35, ease.out);
      tr.legs.position.y = -6 * (1 - ka); tr.legs.visible = ka > 0.01;
      tr.deck.visible = kd > 0.01; tr.deck.position.z = (1 - kd) * 14;
      const u = t - (T0(3) + 0.45 + tr.ta);
      if (u > 0) { tr.g.position.set(-84 + tr.i * 6 + Math.sin(u * 2 + tr.i) * 0.6, wy - 3.0 + Math.sin(u * 4 + tr.i) * 0.15, -(tr.v * u + 0.7 * u * u)); tr.g.rotation.set(Math.min(0.5, u * 0.5), tr.spin * u, Math.sin(u * 3 + tr.i) * 0.12); }
      else { tr.g.position.set(-84 + tr.i * 6, 0, 0); tr.g.rotation.set(0, 0, t > T0(3) ? Math.sin(t * 30 + tr.i) * 0.02 : 0); }
    });

    // piers v1 (S4-S10) and v2 (S12+)
    piers1.forEach((pr, n) => {
      pr.g.visible = t >= T0(4) && t < T0(12) + 0.2;
      if (!pr.g.visible) return;
      pr.list.forEach((m, i) => { const c = i >> 1, k = prog(t, T0(4) + 0.15 + n * 0.3 + c * 0.09, 0.35, ease.out); m.visible = k > 0.01; m.userData.y0 ??= m.position.y; m.position.y = m.userData.y0 - (1 - k) * 5; });
      const tilt = (n === 1 || n === 2) && t >= T0(10) ? prog(t, T0(10) + 0.9, 1.6, ease.in) : 0;
      pr.g.rotation.z = (n === 1 ? 1 : -1) * 0.32 * tilt; pr.g.position.y = -2.5 * tilt; pr.g.rotation.x = 0.15 * tilt;
    });
    piers2.forEach((pr, n) => {
      pr.g.visible = t >= T0(12);
      if (!pr.g.visible) return;
      pr.list.forEach((m, i) => { const c = i >> 1, k = prog(t, T0(12) + 0.05 + n * 0.18 + c * 0.07, 0.3, ease.out); m.visible = k > 0.01; m.userData.y0 ??= m.position.y; m.position.y = m.userData.y0 - (1 - k) * 5; });
    });
    cutPlane.constant = t >= T0(14) && t < T0(15) ? lerp(8, 0.05, prog(t, T0(14) + 0.15, 0.9)) : 1e4;
    core.visible = t >= T0(14) && t < T0(15); rebar.forEach(r => (r.visible = core.visible));
    PAVE.all(p => ({ s: t >= T0(12) ? prog(t, T0(12) + 1.1 + p.e * 1.4, 0.3, ease.back) : 0 }));
    flyStones.forEach(f => { const k = prog(t, T0(11) + f.ta, 0.7, ease.in); f.m.visible = t >= T0(11) && t < T0(12) + 0.35 && k < 0.999; if (!f.m.visible) return; f.m.position.copy(f.from).lerp(f.to, k);  f.m.rotation.set(k * 5, k * 3, 0); });
    // S4 streaks
    const stOn = t >= T0(4) + 1.4 && t < T0(5);
    streaks.forEach(s => { s.m.visible = stOn; if (!stOn) return; const z = 14 - ((s.ph * 28 + t * 7) % 28); const lw = Math.abs(z) < 6.6 ? 2.4 * Math.pow(1 - (z / 6.6) ** 2, 0.85) : 0; s.m.position.set(s.xp + s.side * (lw + s.off), wy + 0.06, z); s.m.rotation.y = Math.abs(z) < 6.6 ? -s.side * Math.atan(2.4 * 2 * z / 43.6 * 0.85) : 0; });

    // S5 log + dimension
    const logOn = t >= T0(5) + 0.2 && t < T0(6);
    logL.visible = logR.visible = logOn;
    if (logOn) {
      const drop = prog(t, T0(5) + 0.2, 0.7, ease.out), sag = prog(t, T0(5) + 1.6, 1.8, ease.in) * 0.07, snapT = T0(5) + 3.5;
      const fall = t > snapT ? prog(t, snapT, 0.9, ease.in) : 0;
      const yy = PT + 0.35 + (1 - drop) * 8 - fall * 4;
      logL.position.y = logR.position.y = yy;
      logL.rotation.z = -(sag + fall * 0.55) + (t < snapT && t > T0(5) + 2.4 ? Math.sin(t * 40) * 0.006 : 0); logR.rotation.z = sag + fall * 0.55;
    }
    splinters.forEach(s => { const u = t - (T0(5) + 3.5); s.m.visible = u > 0 && u < 1.4 && t < T0(6); if (!s.m.visible) return; s.m.position.set(s.vx * u, PT + 0.3 - C * 0.07 + s.vy * u - 4.9 * u * u, s.vz * u); s.m.rotation.set(s.sp * u, s.sp * u * 0.6, 0); });
    kit.growRod(dim35, t >= T0(5) && t < T0(6) ? prog(t, T0(5) + 0.4, 0.8) : 0);
    dimTicks.forEach(r => kit.growRod(r, t >= T0(5) + 0.4 && t < T0(6) ? 1 : 0));

    // spans
    const hid = hiddenSpans(t);
    spans.forEach((sp, j) => {
      sp.g.visible = t >= T0(6) && !hid;
      if (!sp.g.visible) return;
      const w = wash(j, t);
      const back = t >= T0(12) + 2.9 && t < T0(13) ? 1 - prog(t, T0(12) + 2.9 + j * 0.12, 0.7, ease.out) : 0;
      sp.g.position.set(XC[j], w ? w.dy : back * 16, w ? w.dz : 0);
      sp.g.rotation.set(0, w ? w.ry : 0, w ? w.rz : 0);
      const R2 = t >= T0(14);                     // fast rebuild after the typhoon
      const lineK = z => (z === 0 || R2 || t >= T0(12)) ? 1 : prog(t, T0(9) + 0.15 + (Math.abs(z) - 1) * 0.45, 0.8, ease.out);
      const lineOn = z => z === 0 || R2 || t >= T0(9) + 0.15 + (Math.abs(z) - 1) * 0.45;
      const lz = z => (1 - lineK(z)) * Math.sign(z) * (Math.abs(z) === 1 ? 8 : 14);
      sp.B.all(b => {
        if (!lineOn(b.z)) return { s: 0 };
        const p = R2 ? prog(t, T0(14) + 0.9 + (b.k - 1) * 0.11 + Math.abs(b.z) * 0.04, 0.3, ease.out) : b.z === 0 ? prog(t, T0(6) + 0.3 + (b.k - 1) * 0.36, 0.34, ease.out) : 1;
        if (p < 0.01) return { s: 0 };
        if (b.side === 0) dpv.set(0, (1 - p) * 4, lz(b.z)); else dpv.copy(b.dir).multiplyScalar(-(1 - p) * b.len * 0.9).setZ(lz(b.z));
        return { dp: dpv };
      });
      sp.Wd.all(b => {
        if (!lineOn(b.z)) return { s: 0 };
        const p = R2 ? prog(t, T0(14) + 2.3, 0.3) : b.z === 0 ? prog(t, T0(8) + 0.2 + (b.k - 2) * 0.12, 0.25, ease.out) : 1;
        if (p < 0.01) return { s: 0 };
        dpv.set(0, (1 - p) * 1.4, lz(b.z)); return { dp: dpv };
      });
      sp.Bd.all(b => {
        if (!lineOn(b.z)) return { s: 0 };
        const p = R2 ? prog(t, T0(14) + 2.4, 0.3) : b.z === 0 ? prog(t, T0(8) + 1.6 + (b.k - 1) * 0.1, 0.3, ease.out) : 1;
        if (p < 0.01) return { s: 0 };
        dpv.set(0, 0, lz(b.z)); return { dp: dpv, s: lerp(2.6, 1, p) };
      });
      const tX = R2 ? T0(14) + 2.5 : T0(9) + 1.5, tD = R2 ? T0(14) + 2.8 : T0(9) + 2.0, tR = R2 ? T0(14) + 3.3 : T0(9) + 3.0;
      sp.X.all((c, i) => { const p = prog(t, tX + i * 0.05, 0.3, ease.out); if (p < 0.01) return { s: 0 }; dpv.set(0, (1 - p) * 4, 0); return { dp: dpv }; });
      sp.D.all(c => { const p = prog(t, tD + (C - Math.abs(c.x)) * 0.035, 0.25, ease.back); return { s: p < 0.01 ? 0 : p }; });
      sp.Po.all(c => ({ s: prog(t, tR + (c.x + C) * 0.012, 0.25, ease.back) || 0 }));
      sp.Ra.all(c => ({ s: prog(t, tR + 0.3 + (c.x + C) * 0.012, 0.25, ease.out) || 0 }));
    });

    // layer counter (S6-S7)
    const lc = t >= T0(6) + 0.3 && t < T0(8) ? clamp(Math.floor((t - T0(6) - 0.3) / 0.36) + 1, 1, NL) : 0;
    layerN.forEach((it, n) => { it.t0 = lc === n + 1 ? -1 : 1e9; it.t1 = 1e9; });
    // years counter (S13)
    const yk = t >= T0(13) + 0.1 && t < T0(14) ? prog(t, T0(13) + 0.1, 1.9, ease.inOut) : -1;
    const yi = yk < 0 ? -1 : (yk >= 1 ? yearN.length - 1 : Math.min(yearN.length - 2, Math.floor(yk * (yearN.length - 1))));
    yearN.forEach((it, n) => { it.t0 = n === yi ? -1 : 1e9; it.t1 = 1e9; });

    // path vs straight (S16)
    pathRods.forEach((r, n) => kit.growRod(r, t >= T0(16) + 0.5 && t < T0(17) ? clamp((t - T0(16) - 0.5) * 50 / 2.2 - n) : 0));
    kit.growRod(straightRod, t >= T0(16) + 3.0 && t < T0(17) ? prog(t, T0(16) + 3.0, 0.9) : 0);

    // walkers
    const timeLapse = t >= T0(13) && t < T0(13) + 2.0;
    const wOn = timeLapse || (t >= T0(15) && t < T0(17)) || t >= T0(19);
    walkers.forEach((w, n) => {
      w.p.visible = wOn && !hid; if (!w.p.visible) return;
      const tt = timeLapse ? t * 14 : t;
      const x = -ABUT + ((((w.x0 + ABUT) + w.v * tt) % (2 * ABUT)) + 2 * ABUT) % (2 * ABUT);
      if (t >= T0(19) && Math.abs(x - GF.x) < 9) { w.p.visible = false; return; }
      w.p.position.set(x, deckY(x) + Math.abs(Math.sin(t * 8 + w.ph)) * 0.08, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
    });
    // rain
    rain.forEach(r => { r.m.visible = storm > 0.05; if (!r.m.visible) return; const yy = ((r.o.y - r.v * t) % 30 + 30) % 30; r.m.position.set(camera.position.x + r.o.x, camera.position.y - 12 + yy, camera.position.z + r.o.z); r.m.rotation.z = 0.25; });

    // Gus gag (S17)
    let gusOn = false;
    const gOn = t >= T0(17) && t < T0(18); slot.visible = carp.visible = gOn;
    if (gOn) {
      gusOn = true; const u = t - T0(17); gus.scale.setScalar(0.9);
      const land = prog(t, T0(17), 0.8, ease.out), squeeze = prog(t, T0(17) + 0.9, 0.8, ease.inOut);
      const hitT = 2.15, launch = u > hitT ? u - hitT : 0;
      gus.position.set(GX + lerp(-4, 0, land), GY + lerp(5, 0, land) - 0.42 * squeeze * (launch ? 0 : 1) + (launch ? 7 * launch - 4.9 * launch * launch * 0.6 : 0) + (u > 0.9 && u < hitT ? Math.sin(u * 18) * 0.05 : 0), GZ + lerp(3, 0, land) + launch * 0.8);
      gus.rotation.set(launch ? launch * 3 : 0, 0.9 + (u > 0.9 && u < hitT ? Math.sin(u * 9) * 0.3 : 0), launch ? -launch * 4 : 0);
      gus.scale.set(0.9 * (1 - 0.15 * squeeze * (launch ? 0 : 1)), 0.9, 0.9);
      gus.userData.flap(t, u < 0.8 || launch > 0);
      const swing = u < 1.1 ? 0 : u < 1.9 ? 1.4 * prog(t, T0(17) + 1.1, 0.8, ease.out) : u < hitT ? lerp(1.4, -1.75, prog(t, T0(17) + 1.9, hitT - 1.9, ease.in)) : -1.75 + 0.15 * Math.sin((u - hitT) * 14) * Math.exp(-(u - hitT) * 3);
      mallet.rotation.z = -swing; carp.rotation.y = 0;
    }
    feathers.forEach(f => { const u = t - (T0(17) + 2.15); f.m.visible = u > 0 && t < T0(18); if (!f.m.visible) return; f.m.position.set(GX + f.vx * u, GY + 0.5 + f.vy * u - 1.2 * u * u + Math.sin(u * 6 + f.sp) * 0.1, GZ + f.vz * u); f.m.rotation.set(f.sp * u, u * 3, Math.sin(u * 5 + f.sp)); });
    // final perch (S20)
    if (t >= T0(20) - 0.4) {
      gusOn = true; const k = prog(t, T0(20) - 0.4, 1.3, ease.out);
      gus.scale.setScalar(1.0);
      gus.position.set(GF.x + lerp(-7, 0, k), GF.y + lerp(4, 0, k), GF.z + lerp(5, 0, k));
      gus.rotation.set(0, -0.75 + Math.sin(t * 2.2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    nextB.visible = t >= T0(20) + 1.0; if (nextB.visible) pop(nextB, t, T0(20) + 1.0);

    // S18 forest + log
    forest.forEach(f => { const k = t >= T0(18) ? 0.3 + 0.7 * prog(t, T0(18) + 0.05 + (70 - f.d) / 70 * 2.2, 0.6, ease.back) : 0; f.tr.visible = k > 0.01; f.tr.scale.setScalar(f.s * Math.max(0.01, k)); });
    const fOn = t >= T0(18) && t < T0(19); bigLog.visible = fOn; carpenters.forEach((c, n) => { c.visible = fOn; c.position.y = BANK + Math.abs(Math.sin(t * 5 + n)) * 0.1; });
    if (fOn) { const k = prog(t, T0(18) + 2.6, 1.9, ease.out); const x = lerp(134, 121, k), z = lerp(-68, -36, k); bigLog.position.set(x, Math.max(BANK, hillY(x, z)) + 0.7, z); bigLog.rotation.set(Math.PI / 2, 0, -0.5); bigLog.rotateY(-k * 14); }
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const g = V3(GX, GY, GZ);
  dir.add({ t0: 0, from: { pos: [-150, 8.6, 40], look: [-128, 6.4, 31.8] }, to: { pos: [-80, 7.4, 14], look: [-50, 2, 2] }, ease: ease.linear, push: 0, drift: 0.05 })
    .add({ t0: T0(1), from: { pos: [-82, 6.5, 12], look: [-70, 2.5, 0] }, to: { pos: [-12, 6.5, 12], look: [0, 2.5, 0] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(2), from: { pos: [-9, 5.2, 11], look: [-2, 2.8, 0] }, to: { pos: [-4, 5.0, 8], look: [3, 2.8, 0] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(3), from: { pos: [8, 7, -9], look: [0, 3, 3] }, to: { pos: [-6, 6.2, -19], look: [-1, 3, -6] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(4), from: { pos: [-68, 8, 13], look: [-52.65, 3, 0] }, to: { pos: [6, 8, 12], look: [17.55, 3, 0] }, ease: ease.linear, push: 0.05, drift: 0.1 })
    .add({ t0: T0(5), from: { pos: [-24, 9.5, 12], look: [-6, 5.5, 0] }, to: { pos: [-4, 8.5, 10], look: [5, 5, 0] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(6), from: { pos: [-36, 13, 22], look: [-17.5, 6.5, 0] }, to: { pos: [-24, 9.5, 9], look: [-17.5, 7, 0] }, ease: ease.out, push: 0, drift: 0.1 })
    .add({ t0: T0(7), from: { pos: [-24, 9.5, 6.5], look: [-15, 8, 0] }, to: { pos: [-4, 14.5, 7.5], look: [-3, 11.5, 0] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(8), from: { pos: [-12.5, 10.5, 4.2], look: [-14.5, 8.6, 0] }, to: { pos: [-4.5, 13.4, 4.6], look: [-8, 11, 0] }, ease: ease.linear, push: 0, drift: 0.6 })
    .add({ t0: T0(9), from: { pos: [-26, 17, 16], look: [-12, 9, 0] }, to: { pos: [2, 16, 17], look: [4, 10, 0] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(10), from: { pos: [-30, 12, 20], look: [-8, 6, 0] }, to: { pos: [8, 10.5, 22], look: [6, 3, -10] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(11), orbit: { center: [-17.55, 2, 0], radius: 19, radius2: 15, height: 10, height2: 8, a0: -1.1, a1: 0.9, lookY: 2.5 }, push: 0, drift: 0 })
    .add({ t0: T0(13), from: { pos: [52, 12, 16], look: [26, 8, 0] }, to: { pos: [14, 11, 18], look: [0, 7, -4] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(14), from: { pos: [PX[1] + 9, 7, 14], look: [PX[1], 3.5, 0] }, to: { pos: [PX[1] - 9, 11, 13], look: [PX[1], 7, 0] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(15), from: { pos: [-52, 11.5, 10], look: [-40, 9, 0] }, to: { pos: [-8, 15, 11], look: [4, 11, 0] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(17), from: { pos: [g.x + 2.9, g.y + 2.7, g.z - 2.6], look: [g.x - 0.3, g.y + 0.6, g.z] }, to: { pos: [g.x + 1.9, g.y + 2.6, g.z - 2.1], look: [g.x - 0.3, g.y + 1.7, g.z + 0.3] }, push: 0, drift: 0.3 })
    .add({ t0: T0(18), from: { pos: [110, 15, -38], look: [150, 18, -85] }, to: { pos: [136, 25, -58], look: [175, 30, -112] }, ease: ease.linear, push: 0, drift: 0.4 })
    .add({ t0: T0(19), from: { pos: [-60, 18, 60], look: [0, 6, 0] }, to: { pos: [10, 12, 14], look: [0, 9, 0] }, push: 0, drift: 0.2 });
  const W_ = words || [];
  const at = re => (W_.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(11), T0(15), at(/^35/), at(/^11$/), at(/^276/), at(/^210/), at(/^193/), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  const popH = (t, t0) => prog(t, t0 < 0 ? -10 : t0, 0.4, ease.back);
  const inside = (p, t) => {
    if (Math.abs(p.x) > 89 && p.y < BANK + 0.6) return 'bank';
    for (const xp of PX) if (t >= T0(4) && Math.abs(p.x - xp) < 3.3 && Math.abs(p.z) < 7.8 && p.y < PT + 0.5) return 'pier';
    if (t >= T0(6) && Math.abs(p.x) < ABUT && Math.abs(p.z) < 3.0 && p.y > PT - 1.2 && p.y < deckY(p.x) + 1.4) return 'span';
    return null;
  };
  const qa = qaCheck(scene, camera, waterY, inside);
  const base = dir.apply.bind(dir);
  // final shot (S19-S20): one continuous move, a golden glide that ends closing in on Gus (below the caption band)
  const endPos = new THREE.CatmullRomCurve3([V3(-34, 10, 20), V3(-12, 12.5, 14), GF.clone().add(V3(4.2, 2.1, 5.2)), GF.clone().add(V3(2.9, 1.9, 3.7))]);
  const endLook = new THREE.CatmullRomCurve3([V3(0, 7, 0), V3(0, 9, 0), GF.clone().add(V3(0, 2.0, 0)), GF.clone().add(V3(0, 1.95, 0))]);
  const kt = [T0(19), T0(20) - 0.5, T0(20) + 0.9, END];
  const endU = t => { for (let k = 0; k < 3; k++) if (t < kt[k + 1] || k === 2) { const l = clamp((t - kt[k]) / (kt[k + 1] - kt[k])); return (k + (k === 2 ? l : ease.smooth(l) * 0.7 + l * 0.3)) / 3; } };
  dir.apply = t => {
    const i = base(t);
    if (t >= T0(19)) { const u = endU(t); camera.position.copy(endPos.getPoint(u)); camera.lookAt(endLook.getPoint(u)); }
    if (nextB.visible) { camera.updateMatrixWorld(); const rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); nextB.position.copy(gus.position).addScaledVector(rt, 0.7).add(V3(0, 0.6, 0)); }
    H.place(t, popH); qa(t); return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(4) + 1.4, T0(5) + 0.9, T0(8) + 0.25, T0(8) + 1.6, T0(9) + 0.6, T0(12) + 1.3, T0(14) + 0.9, T0(16) + 0.9, T0(16) + 3.4, T0(19) + 0.5, T0(20) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < NL; k++) sfx.push({ t: T0(6) + 0.3 + k * 0.36 + 0.3, type: 'thud' });
  PX.forEach((x, n) => sfx.push({ t: T0(4) + 0.4 + n * 0.3, type: 'thud' }));
  sfx.push({ t: T0(5) + 3.5, type: 'thud' }, { t: T0(17) + 2.15, type: 'thud' }, { t: T0(7) + 3.9, type: 'ding' }, { t: T0(13) + 2.0, type: 'ding' }, { t: T0(10) + 1.3, type: 'thud' }, { t: T0(13) + 2.9, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
