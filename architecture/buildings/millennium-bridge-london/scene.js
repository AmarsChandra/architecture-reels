// Millennium Bridge (London): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Bridge along X: north bank (domed cathedral) at -X, south bank (power station gallery) at +X. The Thames runs along Z.
import { sea, chop, rippleTexture, withFollow, setRod, mergeGeos, rodMatrix, boxMatrix, mergedRods, mergedBoxes, curveTube, bandCheck } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const NS_ = S.length;
  const T0 = i => S[Math.min(i, NS_ - 1)].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const tw = (re, i, fb) => { const w = W.find(x => x.s >= T0(i) - 0.05 && x.s < T1(i) && re.test(x.w)); return w ? w.s : fb; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showAt = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (name, text, h, opts) => { const s = kit.label(scene, text, [0, 0, 0], h, opts); s.userData.name = name; s.visible = false; return s; };
  const B = (name, text, h) => { const s = kit.bubble(scene, text, [0, 0, 0], h); s.userData.name = name; s.visible = false; return s; };
  scene.fog.near = 420; scene.fog.far = 1700;

  // ---------------- geometry constants ----------------
  const XN = -162, P1 = -81, P2 = 63, XS = 171;        // abutments and river piers: 81 m / 144 m / 108 m spans
  const DY = 10;                                        // walking surface
  const BANK_N = -150, BANK_S = 158, GY = 4;            // embankment walls, bank ground level
  const DW = 4;                                         // deck width
  const NSEG = 42, SL = (XS - XN) / NSEG;
  const CZ = [2.45, 2.65, 2.85, 3.05];                  // four cables per side
  const cableY = x => {
    const par = (a, b, ya, yb, sag) => { const u = (x - a) / (b - a); return lerp(ya, yb, u) - 4 * sag * u * (1 - u); };
    if (x < P1) return par(XN, P1, DY - 0.6, DY + 1.4, 0.9);
    if (x < P2) return par(P1, P2, DY + 1.4, DY + 1.4, 2.3);
    return par(P2, XS, DY + 1.4, DY - 0.6, 1.2);
  };
  const shape = x => x < P1 ? 0.35 * Math.sin(Math.PI * clamp((x - XN) / (P1 - XN))) : x < P2 ? Math.sin(Math.PI * (x - P1) / (P2 - P1)) : 0.45 * Math.sin(Math.PI * clamp((x - P2) / (XS - P2)));
  const FS = 0.9;                                       // sway frequency (Hz)

  const world = new THREE.Group(); scene.add(world);
  const WATER = 0x6f8f98;
  const seaMesh = sea(scene, WATER);
  const chopM = chop(scene, 0x7598a0, 260, 64); chopM.position.set(-110, -0.35, 150);

  // ---------------- banks, embankments, city ----------------
  const stoneM = kit.mat(0xcfc6b4), paveM = kit.mat(0xd8d2c4), grassM = kit.mat(0x9cc27a);
  kit.box(world, [1400, GY + 0.6, 3000], 0, [BANK_N - 700, -0.6, 0], { material: paveM });
  kit.box(world, [1400, GY + 0.6, 3000], 0, [BANK_S + 700, -0.6, 0], { material: paveM });
  kit.box(world, [1.2, GY + 1.6, 3000], 0, [BANK_N - 0.6, -0.6, 0], { material: stoneM });
  kit.box(world, [1.2, GY + 1.6, 3000], 0, [BANK_S + 0.6, -0.6, 0], { material: stoneM });
  // embankment trees, lamps and walkers
  const rT = rng(9);
  for (let z = -700; z < 700; z += 12) {
    if (Math.abs(z) < 8) continue;
    kit.tree(world, [BANK_N - 9, GY, z + rT() * 3], 2.2 + rT() * 0.8);
    kit.tree(world, [BANK_S + 9, GY, z + rT() * 3], 2.2 + rT() * 0.8);
  }
  { const lamps = []; for (let z = -600; z < 600; z += 6) { if (Math.abs(z) < 6) continue; for (const x of [BANK_N - 2.2, BANK_S + 2.2]) lamps.push([[x, GY, z], [x, GY + 4.2, z]]); }
    world.add(mergedRods(lamps, 0.08, kit.mat(0x2f3a40)));
    const heads = []; for (let z = -600; z < 600; z += 6) { if (Math.abs(z) < 6) continue; for (const x of [BANK_N - 2.2, BANK_S + 2.2]) heads.push([[0.5, 0.35, 0.5], [x, GY + 4.3, z], 0]); }
    world.add(mergedBoxes(heads, kit.mat(0xf6e7b0, { emissive: 0x6a5a20 }))); }
  { const av = rng(77);
    for (let z = 44; z < 470; z += 7) { kit.tree(world, [BANK_N - 7.5, GY, z], 3.4 + av() * 0.6); kit.tree(world, [BANK_N - 13, GY, z + 3.5], 3.0 + av() * 0.6); }
    const pv = []; for (let z = 40; z < 470; z += 1.6) pv.push([[11, 0.04, 0.22], [BANK_N - 7, GY + 0.01, z], 0]);
    for (let z = 46; z < 470; z += 9) pv.push([[0.6, 0.5, 1.8], [BANK_N - 4.2, GY, z], 0], [[0.15, 0.6, 1.8], [BANK_N - 4.55, GY + 0.5, z], 0]);
    world.add(mergedBoxes(pv, kit.mat(0x8f8778)));
    const bol = []; for (let z = 41; z < 470; z += 2.5) bol.push([[BANK_N - 0.9, GY, z], [BANK_N - 0.9, GY + 1.0, z]]); world.add(mergedRods(bol, 0.12, kit.mat(0x2f3a40))); }
  const hookWalkers = []; for (let n = 0; n < 70; n++) hookWalkers.push({ p: kit.person(world, [BANK_N - 2.8 - (n % 4) * 1.1, GY, 60 + n * 5.7], 1), z0: 60 + n * 5.7, v: n % 2 ? 1.2 : -1.3, x: BANK_N - 2.8 - (n % 4) * 1.1 });
  const bankWalkers = []; for (let n = 0; n < 60; n++) bankWalkers.push({ p: kit.person(world, [0, 0, 0], 1), z0: (n * 53) % 600 - 300, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3), x: (n % 2 ? BANK_N - 4 - (n % 5) : BANK_S + 4 + (n % 5)) });
  // city blocks on both banks (kept clear of the landmarks and the bridge approach)
  for (const [x0, x1] of [[-760, -200], [210, 760]]) for (const [z0, z1] of [[-700, -14], [14, 700]]) {
    kit.city(world, [x0, z0, x1, z1], { seed: Math.abs(x0 * 3 + z0), minH: 10, maxH: 38, cell: 22, fill: 0.55 });
  }
  // keep a clear square around the cathedral and the gallery: cover the city there with plazas
  kit.box(world, [170, 0.3, 240], 0, [-520, GY - 0.05, 0], { material: paveM });
  kit.box(world, [120, 0.3, 260], 0, [300, GY - 0.05, 0], { material: paveM });

  // ---------------- great domed cathedral (north, on the bridge axis) ----------------
  const CATH = new THREE.Group(); CATH.position.set(-520, GY, 0); world.add(CATH);
  { const sM = kit.mat(0xe6dcc6), sM2 = kit.mat(0xd6cbb2), leadM = kit.mat(0x8f9aa0);
    kit.box(CATH, [150, 1, 150], 0, [0, -0.6, 0], { material: paveM });
    kit.box(CATH, [34, 28, 150], 0, [0, 0, 0], { material: sM });          // nave along Z
    kit.box(CATH, [76, 26, 32], 0, [0, 0, 0], { material: sM });           // transepts along X
    kit.box(CATH, [36, 2, 152], 0, [0, 28, 0], { material: sM2 });
    for (const z of [-70, -58]) for (const x of [-12, 12]) { const tw0 = kit.box(CATH, [9, 46, 9], 0, [x, 0, z - 14], { material: sM }); }
    for (const x of [-12, 12]) { const cap = new THREE.Mesh(new THREE.ConeGeometry(4.5, 14, 8), leadM); cap.position.set(x, 53, -84); CATH.add(cap); }
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, 18, 32), sM); drum.position.y = 37; drum.castShadow = true; CATH.add(drum);
    const cols = []; for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; cols.push([[Math.cos(a) * 21, 28, Math.sin(a) * 21], [Math.cos(a) * 21, 44, Math.sin(a) * 21]]); }
    CATH.add(mergedRods(cols, 0.8, sM));
    const drum2 = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 8, 32), sM2); drum2.position.y = 50; CATH.add(drum2);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), leadM); dome.scale.y = 1.35; dome.position.y = 54; dome.castShadow = true; CATH.add(dome);
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 9, 12), sM); lan.position.y = 80; CATH.add(lan);
    const lanTop = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6, 12), leadM); lanTop.position.y = 87; CATH.add(lanTop);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), kit.mat(0xe8c15a, { metalness: 0.4, roughness: 0.4 })); ball.position.y = 91; CATH.add(ball);
    for (let n = 0; n < 40; n++) kit.tree(CATH, [-60 + (n % 10) * 13, 0, 80 + Math.floor(n / 10) * 8], 2.4); }

  // ---------------- old power station turned gallery (south) ----------------
  const GAL = new THREE.Group(); GAL.position.set(300, GY, 0); world.add(GAL);
  { const brM = kit.mat(0x9a6a50), brM2 = kit.mat(0x7f5440);
    kit.box(GAL, [46, 34, 180], 0, [0, 0, 0], { material: brM });
    kit.box(GAL, [48, 2, 182], 0, [0, 34, 0], { material: brM2 });
    kit.box(GAL, [16, 4, 120], 0x9fb7c4, [0, 36, 0]);                    // glass roof box
    const ch = kit.box(GAL, [16, 99, 16], 0, [-23, 0, 0], { material: brM }); ch.castShadow = true;
    kit.box(GAL, [17, 3, 17], 0x8fb0bd, [-23, 99, 0]);
    const slits = []; for (let z = -80; z < 80; z += 7) slits.push([[0.4, 22, 2.2], [-23.2, 6, z], 0]);
    for (let y = 12; y < 92; y += 6) slits.push([[0.4, 3.5, 1.6], [-31.2, y, 0], 0]);
    GAL.add(mergedBoxes(slits, kit.mat(0x5b3a2c)));
    for (let n = 0; n < 30; n++) kit.tree(GAL, [-40 - (n % 3) * 7, 0, -70 + Math.floor(n / 3) * 15], 2.2); }

  // ---------------- boats ----------------
  const boats = [];
  const mkBoat = (len, hull, top) => { const g = new THREE.Group(); world.add(g);
    kit.box(g, [len * 0.28, 1.6, len], hull, [0, -0.9, 0]); kit.box(g, [len * 0.29, 0.25, len + 0.05], 0xf4f1ea, [0, 0.5, 0]);
    kit.box(g, [len * 0.24, 2.2, len * 0.62], top, [0, 0.7, -len * 0.05]); kit.box(g, [len * 0.25, 0.3, len * 0.64], 0x2d3a46, [0, 2.9, -len * 0.05]);
    const win = []; for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) win.push([[0.1, 0.9, len * 0.05], [s * len * 0.12, 1.3, k * len * 0.065], 0]); g.add(mergedBoxes(win, kit.mat(0x8fb8d6))); return g; };
  [[-60, 1, 0.1, 34], [30, -1, 0.5, 28], [100, 1, 0.75, 30], [-110, -1, 0.3, 24]].forEach(([x, dirn, ph, len], n) => boats.push({ g: mkBoat(len, [0x2c3e50, 0x7a2f2f, 0x2f5d7c, 0x3d4a3a][n], [0xf4f1ea, 0xe9e2d4, 0xf2c14e, 0xe9e2d4][n]), x, dirn, ph }));
  // moored boats along the north bank (hook detail)
  { const hc = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1];
    for (let z = 30, n = 0; z < 520; z += 14, n++) { const b = new THREE.Group(); b.position.set(BANK_N + 5 + (n % 2) * 1.2, -0.2, z); world.add(b);
      kit.box(b, [3.4, 1.4, 11], hc[n % 6], [0, -0.6, 0]); kit.box(b, [2.6, 1.8, 5], 0xf4f1ea, [0, 0.8, -1]); kit.box(b, [2.7, 0.25, 5.1], 0x2d3a46, [0, 2.6, -1]); kit.rod(b, [0, 1, 4], [0, 6, 4], 0.08, 0xdddddd); } }
  const gulls = [];
  for (let n = 0; n < 8; n++) { const g = new THREE.Group(); world.add(g); kit.box(g, [0.9, 0.26, 0.3], 0xffffff, [0, 0, 0], { center: true });
    const ws = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.14; g.add(pv); kit.box(pv, [0.4, 0.05, 1.0], 0xe9edf0, [0, 0, s * 0.5], { center: true }); pv.userData.s = s; return pv; }); gulls.push({ g, ws }); }

  // ---------------- piers and abutments (final bridge) ----------------
  const concM = kit.mat(0xd0cabe), steelM = kit.mat(0xb7bec4, { metalness: 0.35, roughness: 0.45 });
  const brightM = kit.mat(0xe4e8ea, { metalness: 0.4, roughness: 0.35 });
  const piers = [P1, P2].map(x => { const g = new THREE.Group(); g.position.set(x, 0, 0); world.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, DY - 2.2, 6), concM); body.scale.z = 0.55; body.position.y = (DY - 2.2) / 2 - 0.8; body.castShadow = true; g.add(body);
    // Y arms carrying the cables out beside the deck
    const arms = []; for (const s of [-1, 1]) { arms.push([[0, DY - 3.2, 0], [0, DY - 1.6, s * 1.6]], [[0, DY - 1.6, s * 1.6], [0, DY + 1.4, s * 2.75]]); }
    g.add(mergedRods(arms, 0.3, steelM));
    return g; });
  for (const [x, s] of [[XN, -1], [XS, 1]]) { kit.box(world, [12, DY - GY + 0.2, 10], 0, [x + s * 4, GY - 0.1, 0], { material: concM }); kit.box(world, [12.2, 0.3, 10.2], 0x9aa1a6, [x + s * 4, DY, 0]); }

  // ---------------- final bridge: deck segments (each a group so it can sway) ----------------
  const deckM = kit.mat(0xd9dde0, { metalness: 0.3, roughness: 0.5 }), fasciaM = kit.mat(0xc7ccd0, { metalness: 0.3, roughness: 0.4 });
  const cableM = kit.mat(0xa9b0b6, { metalness: 0.5, roughness: 0.35 }), dampM = kit.mat(0xf2a33a), tmdM = kit.mat(0x40474e);
  const segs = [];
  for (let i = 0; i < NSEG; i++) {
    const x0 = XN + i * SL, x1 = x0 + SL, xc = (x0 + x1) / 2;
    const g = new THREE.Group(); g.position.set(xc, 0, 0); world.add(g);
    const bx = [], rods = [], brs = [];
    bx.push([[SL - 0.04, 0.22, DW], [0, DY - 0.11, 0], 0]);                                   // aluminium deck
    for (let k = 0; k < 8; k++) bx.push([[0.06, 0.04, DW - 0.2], [-SL / 2 + (k + 0.5) * SL / 8, DY + 0.01, 0], 0]);
    for (const s of [-1, 1]) {
      bx.push([[SL - 0.04, 0.42, 0.12], [0, DY - 0.32, s * (DW / 2 + 0.06)], 0]);             // fascia
      for (let k = 0; k < 4; k++) rods.push([[-SL / 2 + (k + 0.5) * SL / 4, DY, s * 1.95], [-SL / 2 + (k + 0.5) * SL / 4, DY + 1.1, s * 1.95]]);
      brs.push([[SL - 0.02, 0.08, 0.14], [0, DY + 1.1, s * 1.95], 0]);
      for (const z of CZ) rods.push([[x0 - xc, cableY(x0) + (z - 2.75) * 0.25, s * z], [x1 - xc, cableY(x1) + (z - 2.75) * 0.25, s * z]]);
    }
    // transverse arm at the segment start, clamped to the cables and carrying the deck
    const ya = Math.min(cableY(x0), DY - 0.5);
    bx.push([[0.35, 0.3, 6.4], [-SL / 2 + 0.2, ya - 0.15, 0], 0]);
    if (cableY(x0) > DY - 0.3) for (const s of [-1, 1]) rods.push([[-SL / 2 + 0.2, DY - 0.5, s * 2.85], [-SL / 2 + 0.2, cableY(x0), s * 2.85]]);
    const m1 = new THREE.Mesh(mergeGeos(bx.map(([sz, p, rz]) => [new THREE.BoxGeometry(1, 1, 1), boxMatrix(sz, p, rz)])), deckM); m1.castShadow = m1.receiveShadow = true; g.add(m1);
    const m2 = mergedRods(rods.filter(r => Math.abs(r[0][2]) > 2.2 || r[0][1] < DY - 0.4), 0.075, cableM); g.add(m2);
    const m3 = mergedRods(rods.filter(r => Math.abs(r[0][2]) <= 2.2 && r[0][1] >= DY - 0.4), 0.035, brightM); g.add(m3);
    const m4 = mergedBoxes(brs, brightM); g.add(m4);
    // under-deck dampers (shown from S13)
    const damp = new THREE.Group(); g.add(damp); damp.visible = false;
    const vd = [];
    if (i % 2 === 0 && i > 0 && i < NSEG - 1) for (const s of [-1, 1]) {
      const A = V(-SL / 2 + 0.4, DY - 0.75, s * 1.6), Bp = V(SL / 2 - 0.4, DY - 0.75, -s * 0.2);
      const body = kit.rod(damp, [0, 0, 0], [0, 1, 0], 0.16, 0, { material: dampM }); const rod = kit.rod(damp, [0, 0, 0], [0, 1, 0], 0.07, 0, { material: brightM });
      vd.push({ body, rod, A, B: Bp });
    }
    const tm = [];
    if (i % 2 === 1 && i > 1 && i < NSEG - 2) for (const s of [-1, 1]) {
      const mass = kit.box(damp, [0.9, 0.6, 0.9], 0, [0, 0, s * 1.1], { material: tmdM, center: true });
      const spring = new THREE.Group(); damp.add(spring); spring.position.set(0, DY - 0.25, s * 1.1);
      for (let k = 0; k < 6; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 14), kit.mat(0xf2c14e)); r.rotation.x = Math.PI / 2; r.position.y = -k * 0.12; spring.add(r); }
      tm.push({ mass, spring, s });
    }
    g.visible = false;
    segs.push({ g, i, x0, x1, xc, damp, vd, tm });
  }
  const sway = { A: 0, B: 0 };
  const swayZ = (x, t) => sway.A * shape(x) * Math.sin(2 * Math.PI * FS * t);
  const bounceY = (x, t) => sway.B * shape(x) * Math.sin(2 * Math.PI * 1.7 * t);

  // ---------------- naive bridge: tall towers + high cables ----------------
  const TH = 52;
  const naiveY = x => {
    if (x < P1) return lerp(DY + 0.5, TH, ((x - XN) / (P1 - XN)) ** 1.6);
    if (x < P2) { const u = (x - P1) / (P2 - P1); return DY + 2 + (TH - DY - 2) * (2 * u - 1) ** 2; }
    return lerp(TH, DY + 0.5, ((x - P2) / (XS - P2)) ** 0.62);
  };
  const towers = [P1, P2].map(x => { const g = new THREE.Group(); g.position.set(x, 0, 0); world.add(g);
    for (const s of [-1, 1]) kit.box(g, [2.2, TH, 2.2], 0, [0, 0, s * 3.4], { material: kit.mat(0xb9b3a6) });
    for (const y of [DY - 1.5, 30, TH - 2]) kit.box(g, [1.6, 1.6, 6.8], 0, [0, y, 0], { material: kit.mat(0xa59f92) });
    g.visible = false; return g; });
  const KSTEPS = 7;
  const naiveCables = [];
  for (let k = 0; k < KSTEPS; k++) {
    const f = k / (KSTEPS - 1);
    const pair = [-1, 1].map(s => { const pts = []; for (let x = XN; x <= XS + 0.01; x += 3) pts.push([x, lerp(naiveY(x), cableY(x), f), s * lerp(3.4, 2.75, f)]); const m = curveTube(pts, lerp(0.45, 0.22, f), cableM, 240); world.add(m); m.visible = false; return m; });
    naiveCables.push(pair);
  }
  const hangerList = []; for (let x = XN + 6; x < XS - 4; x += 6) { if (Math.abs(x - P1) < 3 || Math.abs(x - P2) < 3) continue; for (const s of [-1, 1]) hangerList.push([[x, DY, s * 3.4], [x, naiveY(x), s * 3.4]]); }
  const hangers = mergedRods(hangerList, 0.06, kit.mat(0x8d959c)); world.add(hangers); hangers.visible = false;
  const lblBlock = L('lblBlock', 'VIEW BLOCKED!', 1, { color: '#ffb02e' });
  const warns = [0, 1].map(n => L('warn' + n, '!', 1, { color: '#ff4a2e', stroke: '#ffffff' }));

  // ---------------- labels ----------------
  const lblSag = L('lblSag', 'SAG: 2.3 m', 1);
  const lblSpan = L('lblSpan', 'ACROSS 144 m', 1);
  const sagRod = kit.rod(world, [0, 0, 0], [0, 1, 0], 0.3, 0, { material: kit.mat(0xffd23f, { emissive: 0xffd23f, emissiveIntensity: 0.7 }) }); sagRod.visible = false;
  const sagRef = kit.rod(world, [0, 0, 0], [0, 1, 0], 0.16, 0, { material: kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }) }); sagRef.visible = false;
  const glint = kit.box(world, [5, 0.16, 0.24], 0xffffff, [0, 0, 0], { center: true, emissive: 0xfff4d0, emissiveIntensity: 1.6 }); glint.castShadow = false; glint.visible = false;
  const glint2 = glint.clone(); world.add(glint2); glint2.visible = false;
  const lblBlade = L('lblBlade', 'BLADE OF LIGHT', 1);
  const lblTon = L('lblTon', '≈ 2,000 TONNES', 1);
  const arrowM = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.8 });
  const tArrows = []; for (let n = 0; n < 48; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.4, 8), arrowM); m.visible = false; world.add(m); tArrows.push({ m, s: n % 2 ? 1 : -1, ph: (n >> 1) / 24 }); }
  const lbl90 = L('lbl90', '90,000 PEOPLE', 1);
  const lbl7 = L('lbl7', 'UP TO 7 cm', 1);
  const lblEx = L('lblEx', '(exaggerated)', 1);
  const lblWind = L('lblWind', 'NOT THE WIND...', 1);
  const lblPeople = L('lblPeople', "IT'S THE PEOPLE!", 1, { color: '#ffd23f' });
  const lblWobbly = L('lblWobbly', 'THE WOBBLY BRIDGE', 1, { color: '#ffd23f' });
  const lblClosed = L('lblClosed', 'CLOSED', 1, { color: '#ff6b3d' });
  const lbl37 = L('lbl37', '37 VISCOUS DAMPERS', 1);
  const lbl52 = L('lbl52', '52 TUNED MASS DAMPERS', 1);
  const lbl2002 = L('lbl2002', 'REOPENED 2002', 1);
  const lblSteady = L('lblSteady', 'STEADY EVER SINCE', 1);
  const title = L('title', 'MILLENNIUM BRIDGE', 1);
  const sub = L('sub', 'London · 2000', 1);

  // barriers at both ends (S11)
  const barriers = [XN + 12, XS - 2].map((x, n) => { const g = new THREE.Group(); world.add(g); g.position.set(x, DY, 0);
    for (let k = 0; k < 5; k++) kit.box(g, [0.25, 1.0, 0.8], k % 2 ? 0xffffff : 0xff6b3d, [0, 0.1, -1.6 + k * 0.8]);
    kit.box(g, [0.3, 0.12, 4], 0x333333, [0, 0, 0]); g.visible = false; return g; });

  // ---------------- crowd on the deck ----------------
  const NC = 300, crowd = [];
  const rC = rng(31);
  for (let n = 0; n < NC; n++) {
    const p = kit.person(world, [0, 0, 0], 0.95 + rC() * 0.12);
    const dirn = rC() < 0.5 ? 1 : -1, lane = dirn * (0.35 + rC() * 1.25);
    crowd.push({ p, dirn, lane, x0: rC() * (XS - XN), v: 1.0 + rC() * 0.5, ph: rC() * 6.28, k: rC() });
    p.visible = false;
  }

  // ---------------- studio: walkers falling into step (S9-S10) ----------------
  const SX = 4000, STU = new THREE.Group(); STU.position.set(SX, 0, 0); scene.add(STU);
  { kit.box(STU, [2400, 1, 2400], 0x9fb4c0, [0, -1, 0]);
    const grid = []; for (let k = -60; k <= 60; k++) { grid.push([[2400, 0.04, 0.3], [0, 0.02, k * 8], 0], [[0.3, 0.04, 2400], [k * 8, 0.02, 0], 0]); }
    STU.add(mergedBoxes(grid, kit.mat(0x8aa1ae))); }
  const SDY = 3;
  const slab = new THREE.Group(); STU.add(slab);
  { const sb = [[[90, 0.3, DW], [0, SDY - 0.15, 0], 0]]; for (let x = -45; x < 45; x += 1) sb.push([[0.06, 0.05, DW - 0.2], [x, SDY + 0.01, 0], 0]);
    for (const s of [-1, 1]) sb.push([[90, 0.5, 0.14], [0, SDY - 0.35, s * (DW / 2 + 0.07)], 0]);
    slab.add(mergedBoxes(sb, deckM));
    const rails = []; for (let x = -45; x < 45; x += 2) for (const s of [-1, 1]) rails.push([[x, SDY, s * 1.95], [x, SDY + 1.1, s * 1.95]]);
    slab.add(mergedRods(rails, 0.04, brightM));
    slab.add(mergedBoxes([-1, 1].map(s => [[90, 0.08, 0.14], [0, SDY + 1.1, s * 1.95], 0]), brightM));
    const cab = []; for (const s of [-1, 1]) for (const z of CZ) cab.push([[-45, SDY - 0.6, s * z], [45, SDY - 0.6, s * z]]); slab.add(mergedRods(cab, 0.075, cableM));
    const piersS = []; for (let x = -44; x <= 44; x += 8) piersS.push([[0.35, 0.3, 6.4], [x, SDY - 0.75, 0], 0]); slab.add(mergedBoxes(piersS, deckM));
    for (let x = -40; x <= 40; x += 20) kit.box(STU, [0.8, SDY - 0.9, 0.8], 0x8a949c, [x, 0, 0]); }
  const walkerCols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xff8a5c, 0x3a3f47];
  const walkers = [];
  const pushM = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.6 });
  const wpos = [[0, -0.9], [0, 0.9], [-2.2, 0], [-4.2, -1.0], [-4.4, 0.9], [-6.6, -0.2], [-8.6, 0.8], [-8.4, -1.1], [-10.8, 0]];
  wpos.forEach(([dx, z], n) => {
    const g = new THREE.Group(); slab.add(g);
    const col = walkerCols[n % walkerCols.length];
    const torso = kit.box(g, [0.34, 0.62, 0.44], col, [0, 1.12, 0], { center: true });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), kit.mat(0xe2b48f)); head.position.y = 1.62; head.castShadow = true; g.add(head);
    const legs = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(0, 0.84, s * 0.12); g.add(pv); kit.box(pv, [0.16, 0.84, 0.16], 0x2d3a46, [0, -0.42, 0], { center: true }); kit.box(pv, [0.28, 0.1, 0.16], 0x1a1a1a, [0.06, -0.82, 0], { center: true }); pv.userData.s = s; return pv; });
    const arms = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(0, 1.38, s * 0.27); g.add(pv); kit.box(pv, [0.12, 0.56, 0.12], col, [0, -0.28, 0], { center: true }); pv.userData.s = s; return pv; });
    const arrow = new THREE.Group(); slab.add(arrow); { const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), pushM); c.rotation.x = Math.PI / 2; c.position.z = 0.45; arrow.add(c); const sh = kit.box(arrow, [0.12, 0.06, 0.5], 0, [0, 0, 0.0], { center: true, material: pushM }); }
    walkers.push({ g, legs, arms, arrow, dx, z, ph0: (n * 2.39) % 6.28, torso });
  });
  const ring = new THREE.Group(); STU.add(ring);
  { const tor = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.16, 8, 48, Math.PI * 1.65), kit.mat(0xffd23f, { emissive: 0xffb000, emissiveIntensity: 0.6 })); ring.add(tor);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 10), kit.mat(0xffd23f, { emissive: 0xffb000, emissiveIntensity: 0.6 })); const a = Math.PI * 1.65; head.position.set(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0); head.rotation.z = a; ring.add(head); }
  ring.visible = false;
  const swayArrow = new THREE.Group(); slab.add(swayArrow);
  { const m = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }); kit.box(swayArrow, [0.2, 0.1, 5.2], 0, [0, 0, 0], { center: true, material: m });
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 8), m); c.rotation.x = s * Math.PI / 2; c.position.z = s * 2.9; swayArrow.add(c); } }
  const lblStance = L('lblStance', 'WIDER STANCE', 1);
  const lblStep = L('lblStep', 'FALLING INTO STEP', 1);
  const lblLoop = L('lblLoop', 'FEEDBACK LOOP', 1, { color: '#ffd23f' });
  const lblMore = L('lblMore', 'MORE SWAY → MORE STEPS', 1);

  // ---------------- studio: car shock absorber (S12) ----------------
  const CX = -4000, CAR = new THREE.Group(); CAR.position.set(CX, 0, 0); scene.add(CAR);
  { kit.box(CAR, [2400, 1, 2400], 0x9cc27a, [0, -1, 0]);
    kit.box(CAR, [2400, 0.1, 7], 0x5e6268, [0, -0.05, 0]);
    const dash = []; for (let x = -600; x < 600; x += 6) dash.push([[3, 0.03, 0.18], [x, 0.06, 0], 0]); CAR.add(mergedBoxes(dash, kit.mat(0xf1efe8)));
    for (let x = -400; x < 400; x += 9) { kit.tree(CAR, [x, 0, -8 - (Math.abs(x) % 5)], 2.4); kit.tree(CAR, [x + 4, 0, 9 + (Math.abs(x) % 4)], 2.2); }
     }
  const BUMPS = []; for (let x = -200; x < 400; x += 7) BUMPS.push(x);
  const bumpH = x => { let h = 0; for (const b of BUMPS) { const d = (x - b) / 0.9; if (Math.abs(d) < 1) h = Math.max(h, 0.22 * Math.cos(d * Math.PI / 2) ** 2); } return h; };
  { const bm = []; for (const b of BUMPS) bm.push([[1.4, 0.18, 6.6], [b, 0, -0.0], 0]); const mm = mergedBoxes(bm, kit.mat(0xf2c14e)); CAR.add(mm); }
  const car = new THREE.Group(); CAR.add(car);
  const carBody = new THREE.Group(); car.add(carBody);
  kit.box(carBody, [4.2, 0.8, 1.8], 0x4f8fd6, [0, 0, 0]); kit.box(carBody, [2.3, 0.7, 1.6], 0x4f8fd6, [-0.2, 0.8, 0]); kit.box(carBody, [2.35, 0.45, 1.62], 0x2d3a46, [-0.2, 0.9, 0]);
  const wheels = [[1.3, 1], [-1.3, 1], [1.3, -1], [-1.3, -1]].map(([dx, s]) => { const w = new THREE.Group(); car.add(w); w.position.set(dx, 0.38, s * 0.95);
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 14), kit.mat(0x222222)); tyre.rotation.x = Math.PI / 2; w.add(tyre);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 8), kit.mat(0xcfd4d8)); hub.rotation.x = Math.PI / 2; w.add(hub);
    kit.box(w, [0.3, 0.06, 0.33], 0x888888, [0, 0, 0], { center: true }); return { w, dx, s }; });
  const shocks = wheels.map(({ dx, s }) => { const sp = new THREE.Group(); car.add(sp); for (let k = 0; k < 7; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 12), kit.mat(0xf2c14e)); r.rotation.x = Math.PI / 2; r.position.y = k / 6; sp.add(r); }
    const dBody = kit.rod(car, [0, 0, 0], [0, 1, 0], 0.07, 0, { material: dampM }); const dRod = kit.rod(car, [0, 0, 0], [0, 1, 0], 0.035, 0, { material: brightM }); return { sp, dBody, dRod, dx, s }; });
  const lblShock = L('lblShock', 'SHOCK ABSORBER', 1);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  const jelly = new THREE.Group(); gus.add(jelly); jelly.position.set(-0.12, 1.02, 0);
  { const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.05, 20), kit.mat(0xffffff)); jelly.add(plate);
    const jw = new THREE.Group(); jw.name = 'wob'; jelly.add(jw);
    const jm = kit.mat(0xff4f7a, { emissive: 0x7a1030, emissiveIntensity: 0.5, roughness: 0.25 });
    const j1 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.32, 10), jm); j1.position.y = 0.18; jw.add(j1);
    const j2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.22, 10), jm); j2.position.y = 0.45; jw.add(j2);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), kit.mat(0xc81e2e)); ch.position.y = 0.61; jw.add(ch); }
  const bubSteady = B('bubSteady', 'Rock steady!', 0.5);
  const bubMe = B('bubMe', "Oh. It's me.", 0.5);
  const bubNext = B('bubNext', 'Next?', 0.42);

  // ---------------- camera shots (all follow-functions so labels can sit camera-relative) ----------------
  const shots = [];
  const camRel = (c, d, up, side = 0) => { const p = V(...c.pos), f = V(...c.look).sub(p).normalize(), r = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), uu = new THREE.Vector3().crossVectors(r, f); return p.addScaledVector(f, d).addScaledVector(uu, up).addScaledVector(r, side); };
  const camAt = t => { let s = shots[0], k = 0; for (let n = 0; n < shots.length; n++) if (shots[n].t0 <= t) { s = shots[n]; k = n; } const t1 = shots[k + 1] ? shots[k + 1].t0 : END + 0.5; return { ...s.fn(t, clamp((t - s.t0) / (t1 - s.t0))), fov: s.fov ?? 50 }; };
  // place a label at fraction `fy` of frame height from the top, `d` m in front of the camera, `h` = fraction of frame height
  const HF = fov => Math.tan(fov * Math.PI / 360) * 16 / 9;
  const placeLbl = (o, t, fy, hFrac = 0.045, d = 20, fx = 0) => { const c = camAt(t), hh = d * HF(c.fov); o.position.copy(camRel(c, d, (1 - 2 * fy) * hh, fx * hh * 9 / 16 * 2)); const b = o.userData.baseScale || (o.userData.baseScale = o.scale.clone()); const k = (2 * hh * hFrac) / b.y; b.multiplyScalar(k); o.userData.baseScale = b; };
  const fixLbl = (o, fy, hFrac) => { o.userData.fy = fy; o.userData.hf = hFrac; };
  const lblSlots = new Map();
  const slot = (o, fy, hFrac = 0.04) => lblSlots.set(o, { fy, hFrac });
  slot(lblBlock, 0.2, 0.072); slot(lblSag, 0.2, 0.072); slot(lblSpan, 0.28, 0.054); slot(lblBlade, 0.22, 0.072); slot(lblTon, 0.2, 0.072); slot(lbl90, 0.2, 0.072); slot(lbl7, 0.18, 0.072); slot(lblEx, 0.25, 0.045);
  slot(lblWind, 0.2, 0.072); slot(lblPeople, 0.28, 0.072); slot(lblStance, 0.18, 0.072); slot(lblStep, 0.26, 0.072); slot(lblLoop, 0.18, 0.072); slot(lblMore, 0.26, 0.058); slot(lblWobbly, 0.2, 0.072); slot(lblClosed, 0.28, 0.063);
  slot(lblShock, 0.2, 0.072); slot(lbl37, 0.2, 0.065); slot(lbl52, 0.2, 0.061); slot(lbl2002, 0.18, 0.072); slot(lblSteady, 0.26, 0.058); slot(title, 0.16, 0.1); slot(sub, 0.25, 0.054);
  const placeSlots = t => { for (const [o, s] of lblSlots) { if (!o.visible) continue; const c = camAt(t), d = 20, hh = d * HF(c.fov); o.position.copy(camRel(c, d, (1 - 2 * s.fy) * hh)); const base = o.userData.base0 || (o.userData.base0 = o.scale.clone().divideScalar(o.scale.y)); const target = 2 * hh * s.hFrac; const k = o.scale.y / (o.userData.baseScale.y || 1); o.userData.baseScale = base.clone().multiplyScalar(target); o.scale.copy(o.userData.baseScale).multiplyScalar(k); } };

  // ---------------- final-shot geometry ----------------
  const GX = -118, GS = 0.62;
  const GZ = 1.95, GYF = DY + 1.14;
  const gusFinal = V(GX, GYF, GZ);
  const finCam = u => { const a = lerp(1.15, 0.12, u), d = lerp(4.7, 4.55, u); const cx = GX + Math.cos(a) * d, cz = GZ + Math.sin(a) * d; const ly = GYF + 0.62 * GS + 0.31 * d; return { pos: [cx, ly + 0.05, cz], look: [GX - Math.cos(a) * 0.6, ly - 0.1, GZ - Math.sin(a) * 0.6] }; };

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const gusWalk = t => V(lerp(-14, -6.5, clamp((t - T0(15)) / D(15))), DY, 0.5);

  on(t => {
    const inStu = t >= T0(9) && t < T0(11), inCar = t >= T0(12) && t < T0(13);
    const studio = inStu || inCar;
    seaMesh.visible = !studio; world.visible = !studio; STU.visible = inStu; CAR.visible = inCar;
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    const c = camAt(t);
    focusSun(inStu ? SX : inCar ? CX + car.position.x : c.look[0], inStu || inCar ? 0 : c.look[2]);
    rippleTexture().offset.set(t * 0.02, -t * 0.05);
    chopM.visible = false; if (chopM.visible) chopM.userData.update(t, 0.7);

    hookWalkers.forEach(w => { w.p.visible = t < T0(1) + 0.1; if (w.p.visible) w.p.position.set(w.x, GY + Math.abs(Math.sin(t * 8 + w.z0)) * 0.05, w.z0 + w.v * t); });
    bankWalkers.forEach(w => { w.p.position.set(w.x, GY + Math.abs(Math.sin(t * 8 + w.z0)) * 0.05, ((w.z0 + w.v * t + 300) % 600 + 600) % 600 - 300); });
    boats.forEach(b => { const z = ((b.ph * 1200 + t * 7) % 1200) - 600; b.g.position.set(b.x, 0, b.dirn * z); b.g.rotation.y = b.dirn > 0 ? 0 : Math.PI; b.g.rotation.z = 0.015 * Math.sin(t * 1.3 + b.x); });
    if (t < T0(1)) boats[3].g.position.set(-128, 0, 250 - t * 9);
    gulls.forEach((g, n) => { const a = t * 0.6 + n * 0.8; const cx = t < T0(1) ? -125 : c.look[0]; g.g.position.set(cx + Math.cos(a) * (14 + n * 3), 18 + n * 1.2 + Math.sin(t * 1.3 + n) * 1.2, (t < T0(1) ? 200 - t * 25 : c.look[2]) + Math.sin(a) * (12 + n * 3)); g.g.rotation.y = -a; g.ws.forEach(w => (w.rotation.x = Math.sin(t * 9 + n) * 0.6 * w.userData.s)); });

    // --- naive bridge (S1-S3) ---
    const naiveOn = t >= T0(1) && t < T0(4);
    const tk = t < T0(3) ? prog(t, T0(1) + 0.1, 1.6, ease.out) : 1 - prog(t, T0(3) + 0.3, 2.4, ease.inOut);
    towers.forEach(g => { g.visible = naiveOn && tk > 0.01; g.scale.y = Math.max(0.01, tk); });
    const fk = t < T0(3) ? 0 : prog(t, T0(3) + 0.3, 2.4, ease.inOut);
    const cableShow = t >= T0(1) + 0.9;
    const ki = t >= T0(4) ? KSTEPS - 1 : Math.round(fk * (KSTEPS - 1));
    naiveCables.forEach((pair, k) => pair.forEach(m => (m.visible = cableShow && naiveOn && k === ki)));
    hangers.visible = naiveOn && t >= T0(1) + 1.6 && fk < 0.15;
    // deck: slides across in S1 then stays
    const deckK = t < T0(1) ? 0 : prog(t, T0(1) + 1.2, 2.2, ease.linear);
    sway.A = t < T0(7) ? 0 : t < T0(8) ? 0.75 * prog(t, T0(7) + 0.2, 2.2, ease.inOut) : t < T0(11) ? 0.75 * (1 - prog(t, T0(11) + 0.5, 2.5)) : t < T0(13) ? 0 : t < T0(14) ? 0.7 * (1 - prog(t, T0(13) + 1.0, D(13) - 1.2, ease.inOut)) : 0;
    if (t >= T0(11) && t < T0(12)) sway.A = 0.75 * (1 - prog(t, T0(11) + 0.4, 2.6));
    sway.B = t >= T0(14) && t < T0(15) ? 0.45 * (1 - prog(t, T0(14) + 1.2, D(14) - 1.2, ease.inOut)) : 0;
    const fullCables = t >= T0(4);
    segs.forEach(s => {
      s.g.visible = deckK * NSEG > s.i;
      s.g.children[1].visible = fullCables;            // final cables only after flattening
      s.g.position.z = swayZ(s.xc, t); s.g.position.y = bounceY(s.xc, t);
      s.damp.visible = t >= T0(13) && t < T0(15);
      if (s.damp.visible) {
        const zr = swayZ(s.xc, t) / Math.max(0.05, Math.abs(shape(s.xc)) + 0.05);
        s.vd.forEach(d => { const k = 0.5 + 0.5 * Math.sin(2 * Math.PI * FS * t); const mid = d.A.clone().lerp(d.B, 0.45 + 0.15 * k * (sway.A > 0.02 ? 1 : 0.1)); setRod(d.body, d.A, mid.clone().lerp(d.A, 0.15)); setRod(d.rod, mid.clone().lerp(d.A, 0.2), d.B); });
        s.tm.forEach(m => { const y = DY - 1.3 - 0.25 * Math.sin(2 * Math.PI * 1.7 * t + 1.6) * (0.3 + 0.7 * sway.B / 0.45); m.mass.position.y = y; const len = (DY - 0.25) - (y + 0.3); m.spring.scale.y = Math.max(0.2, len / 0.72); });
      }
    });
    piers.forEach(p => (p.visible = true));

    // --- sag dimension (S3) ---
    { const onS = t >= T0(3) + 1.6 && t < T0(4); sagRod.visible = sagRef.visible = onS;
      if (onS) { const xm = (P1 + P2) / 2, k = prog(t, T0(3) + 1.6, 0.6, ease.out); setRod(sagRod, V(xm, cableY(xm), 3.3), V(xm, lerp(cableY(xm), DY + 1.4, k) + 0.01, 3.3)); sagRef.position.set(P1, DY + 1.4, 3.3); setRod(sagRef, V(P1, DY + 1.4, 3.3), V(lerp(P1, P2, k) + 0.01, DY + 1.4, 3.3)); } }
    // --- glint (S4) ---
    { const onG = t >= T0(4) && t < T0(5); glint.visible = glint2.visible = onG;
      if (onG) { const x = lerp(-90, 60, prog(t, T0(4), D(4) + 0.2, ease.linear)); glint.position.set(x, DY + 1.1 + bounceY(x, t), 1.95); glint2.position.set(x - 3, cableY(x - 3), 2.85); glint2.rotation.z = Math.atan2(cableY(x - 2) - cableY(x - 4), 2); } }
    // --- tension arrows (S5) ---
    tArrows.forEach(a => { a.m.visible = t >= T0(5) + 0.4 && t < T0(6); if (!a.m.visible) return; const u = (a.ph + (t - T0(5)) * 0.35) % 1; const x = lerp(-20, XN + 1, u); const y = cableY(x), yn = cableY(x - 1); a.m.position.set(x, y + 0.05, a.s * 2.75); a.m.rotation.set(0, 0, Math.PI / 2 + Math.atan2(y - yn, 1) * -1); });

    // --- crowd ---
    const L2 = (XS - XN) / 2;
    let fill = 0, frac = 1;
    if (t >= T0(6) && t < T0(9)) fill = t < T0(7) ? prog(t, T0(6) + 0.2, D(6) - 0.2, ease.out) : 1;
    else if (t >= T0(11) && t < T0(12)) fill = -prog(t, T0(11) + 0.6, 2.6);
    else if (t >= T0(13) && t < T0(15)) fill = 1;
    else if (t >= T0(15) && t < T0(18)) { fill = 1; frac = t < T0(16) ? 0.35 : 0.7; }
    else if (t >= T0(18)) { fill = 1; frac = 0.25; }
    crowd.forEach(o => {
      const span = XS - XN; const s = ((o.x0 + o.dirn * o.v * t) % span + span) % span; const x = XN + s;
      const de = Math.min(x - XN, XS - x);
      let vis = fill !== 0 && o.k < frac;
      if (fill > 0 && fill < 1) vis = vis && de < fill * L2 * 1.05;
      if (fill < 0) vis = vis && de < (1 + fill) * L2 * 1.02 && (1 + fill) > 0.02;
      if (t >= T0(15) && t < T0(16) && Math.abs(x + 10) < 7 && Math.abs(o.lane - 0.5) < 0.8) vis = false;   // room for Gus
      if (t >= T0(18) && x > GX - 3 && x < GX + 7) vis = false;
      o.p.visible = vis && world.visible; if (!o.p.visible) return;
      const z = o.lane + swayZ(x, t);
      o.p.position.set(x, DY + bounceY(x, t) + Math.abs(Math.sin(t * 6.2 + o.ph)) * 0.05, z);
      o.p.rotation.set(-0.35 * sway.A * shape(x) * Math.cos(2 * Math.PI * FS * t), o.dirn > 0 ? 0 : Math.PI, 0);
    });
    barriers.forEach(b => { b.visible = t >= T0(11) + 1.0 && t < T0(13); if (b.visible) b.scale.setScalar(prog(t, T0(11) + 1.0, 0.5, ease.back) + 0.001); });

    // --- studio walkers (S9-S10) ---
    if (inStu) {
      const ts = t - T0(9);
      const syncK = prog(t, T0(9) + 1.4, 2.6, ease.inOut), widen = prog(t, T0(9) + 0.4, 1.4, ease.inOut);
      const amp = lerp(0.12, 0.38, prog(t, T0(9) + 1.5, 2.5)) + 0.3 * prog(t, T0(10) + 0.3, D(10) - 0.6, ease.in);
      const dph = 2 * Math.PI * FS * t;
      slab.position.z = amp * Math.sin(dph);
      const xw = -ts * 1.25;
      walkers.forEach(w => {
        const ph = dph + lerp(w.ph0, 0, syncK);
        w.g.position.set(xw + w.dx, SDY, w.z + 0.07 * Math.sin(ph));
        w.g.rotation.set(0.1 * Math.sin(ph), Math.PI, 0);
        const spread = lerp(0.04, 0.2, widen);
        w.legs.forEach(l => { l.rotation.z = 0.5 * Math.sin(ph) * l.userData.s; l.rotation.x = -spread * l.userData.s; });
        w.arms.forEach(a => { a.rotation.z = -0.4 * Math.sin(ph) * a.userData.s; a.rotation.x = -0.12 * a.userData.s; });
        const push = Math.cos(ph);
        w.arrow.visible = t >= T0(9) + 1.0; w.arrow.position.set(xw + w.dx, SDY + 0.08, w.z + Math.sign(push) * 0.35); w.arrow.rotation.y = push > 0 ? 0 : Math.PI; w.arrow.scale.setScalar(0.4 + 0.8 * Math.abs(push));
      });
      swayArrow.position.set(xw + 3.5, SDY + 0.06, 0); swayArrow.scale.set(1, 1, 0.5 + amp * 1.3);
      ring.visible = t >= T0(10) + 0.3; if (ring.visible) { const rk = prog(t, T0(10) + 0.3, 0.5, ease.back); ring.scale.setScalar(Math.max(0.01, rk)); ring.position.set(xw - 4, SDY + 3.6, 0); ring.scale.multiplyScalar(0.6); ring.rotation.set(0, Math.PI / 2 + 0.5, -t * 3.2); }
    }

    // --- car (S12) ---
    if (inCar) {
      const tc = t - T0(12); const xc = -30 + tc * 6.5; car.position.set(xc, 0, 0);
      const bodyY = 1.25 + 0.6 * (bumpH(xc + 1.3) * 0.4 + bumpH(xc - 1.3) * 0.4) + 0.04 * Math.sin(tc * 9) * Math.exp(-((xc + 30) % 7) * 0.6);
      carBody.position.y = bodyY; carBody.rotation.z = 0.08 * (bumpH(xc + 1.3) - bumpH(xc - 1.3));
      wheels.forEach(w => { w.w.position.y = 0.38 + bumpH(xc + w.dx); w.w.rotation.z = -tc * 6.5 / 0.38; });
      shocks.forEach(s => { const wy = 0.38 + bumpH(xc + s.dx), top = bodyY - 0.05, z = s.s * 0.62; s.sp.position.set(s.dx - 0.05, wy + 0.1, z); s.sp.scale.y = Math.max(0.1, top - wy - 0.1); setRod(s.dBody, V(s.dx + 0.12, wy + 0.05, z), V(s.dx + 0.12, (wy + top) / 2 + 0.05, z)); setRod(s.dRod, V(s.dx + 0.12, (wy + top) / 2, z), V(s.dx + 0.12, top, z)); });
    }

    // --- labels ---
    showAt(lblBlock, t, T0(2) + 1.0, T0(3));
    warns.forEach((w, n) => { showAt(w, t, T0(2) + 1.4 + n * 0.3, T0(3)); w.position.set(n ? P2 : P1, TH + 6, 0); w.scale.copy(w.userData.baseScale || w.scale); });
    showAt(lblSag, t, tw(/two|2/i, 3, T0(3) + 2.0) ?? T0(3) + 2.0, T0(4));
    showAt(lblSpan, t, (tw(/main|span/i, 3, T0(3) + 3.6)), T0(4));
    showAt(lblBlade, t, tw(/blade/i, 4, T0(4) + 2.6), T0(5));
    showAt(lblTon, t, tw(/thousand|2,000|tonnes|tons/i, 5, T0(5) + 3.0), T0(6));
    showAt(lbl90, t, tw(/ninety|90/i, 6, T0(6) + 2.4), T0(7));
    showAt(lbl7, t, tw(/seven|7/i, 7, T0(7) + 2.6), T0(8));
    showAt(lblEx, t, tw(/seven|7/i, 7, T0(7) + 2.6) + 0.3, T0(8));
    showAt(lblWind, t, T0(8) + 0.5, T0(9));
    showAt(lblPeople, t, tw(/people/i, 8, T0(8) + 2.2), T0(9));
    showAt(lblStance, t, tw(/stance|widen/i, 9, T0(9) + 1.4), T0(10));
    showAt(lblStep, t, tw(/step|time/i, 9, T0(9) + 2.8), T0(10));
    showAt(lblLoop, t, T0(10) + 0.4, T0(11));
    showAt(lblMore, t, tw(/more/i, 10, T0(10) + 2.6), T0(11));
    showAt(lblWobbly, t, tw(/wobbly/i, 11, T0(11) + 3.2), T0(12));
    if (lblWobbly.visible) lblWobbly.material.rotation = 0.12 * Math.sin(t * 12);
    showAt(lblClosed, t, tw(/closes/i, 11, T0(11) + 1.0), T0(12));
    showAt(lblShock, t, tw(/shock/i, 12, T0(12) + 1.8), T0(13));
    showAt(lbl37, t, tw(/thirty|37/i, 13, T0(13) + 1.0), T0(14));
    showAt(lbl52, t, tw(/fifty|52/i, 14, T0(14) + 0.4), T0(15));
    showAt(lbl2002, t, tw(/two|2002/i, 16, T0(16) + 1.6), T0(17));
    showAt(lblSteady, t, tw(/steady/i, 16, T0(16) + 3.2), T0(17));
    showAt(title, t, T0(17) + 0.5, T0(18));
    showAt(sub, t, T0(17) + 1.0, T0(18));
    placeSlots(t);

    // --- Gus ---
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; gus.scale.setScalar(0.8); jelly.visible = true;
      const p = gusWalk(t), u = t - T0(15), ph = u * 2 * Math.PI * 2.2;
      gus.position.set(p.x, p.y + 0.04 * Math.abs(Math.sin(ph)), p.z);
      gus.rotation.set(0.16 * Math.sin(ph), 0, 0); gus.userData.flap(t, false);
      const wob = jelly.getObjectByName('wob'); wob.rotation.set(0.35 * Math.sin(ph - 0.8), 0, 0.1 * Math.sin(ph * 0.5)); wob.scale.set(1 + 0.06 * Math.sin(ph * 2), 1 - 0.08 * Math.sin(ph * 2), 1 + 0.06 * Math.sin(ph * 2));
    } else if (t >= T0(18) - 0.05) {
      gOn = true; jelly.visible = false; gus.scale.setScalar(GS);
      const u = clamp((t - T0(18)) / (END - T0(18))), fc = finCam(u);
      const k = prog(t, T0(18) - 0.05, 0.6, ease.out);
      gus.position.set(gusFinal.x - lerp(2.5, 0, k), gusFinal.y + lerp(2.2, 0, k) + (k > 0.98 ? 0.05 * Math.abs(Math.sin(t * 7)) : 0), gusFinal.z);
      const dx = fc.pos[0] - gusFinal.x, dz = fc.pos[2] - gusFinal.z;
      gus.rotation.set(0, Math.atan2(-dz, dx) + 0.4 + 0.08 * Math.sin(t * 2.2) * (k > 0.98), 0);
      { const tf = t - T0(18); gus.userData.flap(t, k < 0.98 || (tf > 1.3 && tf < 1.9) || (tf > 2.6 && tf < 3.0)); }
      const side = V(-dz, 0, dx).normalize();
      bubNext.position.set(gusFinal.x - side.x * 0.9 * GS, GYF + 0.5 * GS, gusFinal.z - side.z * 0.9 * GS);
    }
    gus.visible = gOn;
    { const p = gusWalk(t); bubSteady.position.set(p.x + 0.4, DY + 2.05, p.z - 0.3); bubMe.position.copy(bubSteady.position); }
    showAt(bubSteady, t, T0(15) + 0.6, tw(/waddle/i, 15, T0(15) + 3.2));
    showAt(bubMe, t, tw(/waddle/i, 15, T0(15) + 3.2) + 0.3, T0(16));
    showAt(bubNext, t, T0(18) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.2 }));
  const F = (t0, fn, fov) => { shots.push({ t0, fn, fov }); dir.follow(t0, fn, fov); };
  // S0 hook: skim low along the north bank past moored boats, trees and lamps
  F(0, (t, u) => { const z = lerp(430, 175, u), up = ease.in(clamp((u - 0.62) / 0.38)); return { pos: [BANK_N - 5.6 + 9 * up, GY + lerp(2.0, 13, up), z], look: [BANK_N - 4.6 + lerp(0, 40, up), GY + lerp(1.6, 6, up), z - 30] }; }, 62);
  // S1 naive towers rise
  F(T0(1), (t, u) => { const a = lerp(-0.2, 0.9, u), r = lerp(70, 58, u); return { pos: [P1 + Math.sin(a) * r, lerp(12, 34, u), Math.cos(a) * r], look: [lerp(P1, -10, u), lerp(18, 24, u), 0] }; });
  // S2 from the south bank: past the chimney, then the towers sit in front of the dome
  F(T0(2), (t, u) => ({ pos: [lerp(262, 150, u), lerp(70, 22, ease.inOut(u)), lerp(-30, 8, u)], look: [lerp(260, -250, ease.inOut(Math.min(1, u * 1.4))), lerp(60, 34, u), 0] }), 42);
  // S3 towers sink, cables flatten
  F(T0(3), (t, u) => ({ pos: [lerp(P1 - 22, P1 - 10, u), lerp(30, 15, u), lerp(20, 11, u)], look: [lerp(P1 + 15, P1 + 55, u), lerp(24, DY + 1, ease.inOut(u)), 0] }));
  // S4 low glide along the deck edge
  F(T0(4), (t, u) => { const x = lerp(-70, -25, u); return { pos: [x, DY + 1.3, 3.6], look: [x + 22, DY + 0.4, -0.6] }; }, 54);
  // S5 tension into the abutment
  F(T0(5), (t, u) => ({ pos: [lerp(-92, -116, u), DY + 1.5, 6.2], look: [lerp(-124, -150, u), DY - 0.2, 2.0] }));
  // S6 crowds pour on
  F(T0(6), (t, u) => ({ pos: [lerp(-120, -80, u), DY + lerp(18, 12, u), lerp(34, 26, u)], look: [lerp(-80, -30, u), DY, 0] }));
  // S7 sway seen down the deck axis
  F(T0(7), (t, u) => ({ pos: [lerp(96, 86, u), DY + lerp(12, 9, u), lerp(6, 3, u)], look: [lerp(0, -10, u), DY, 0] }), 46);
  // S8 among the crowd
  F(T0(8), (t, u) => { const x = lerp(-24, -16, u); return { pos: [x, DY + 2.1, 3.6], look: [x + 10, DY + 1.0, swayZ(x + 10, t) * 0.4] }; }, 54);
  // S9-S10 studio: walkers fall into step (camera retreats in front of them, then rises)
  F(T0(9), (t, u) => { const ts = t - T0(9), xw = -ts * 1.25 + SX; const k = prog(t, T0(10), D(10), ease.inOut); const a = lerp(0.45, -0.7, ease.inOut(u)), r = lerp(9.5, 13, k);
    return { pos: [xw - Math.cos(a) * r, SDY + lerp(2.2, 7.5, k), Math.sin(a) * r], look: [xw - 4, SDY + lerp(1.0, 1.6, k), 0] }; }, 54);
  // S11 closed: down the empty deck from the north end
  F(T0(11), (t, u) => ({ pos: [lerp(XN + 1, XN + 5, u), DY + lerp(3.0, 2.3, u), lerp(1.4, 0.8, u)], look: [XN + 60, DY + 0.8, 0] }));
  // S12 car shock absorber
  F(T0(12), (t, u) => { const xc = CX - 30 + (t - T0(12)) * 6.5; return { pos: [xc + lerp(3.4, 1.4, u), 1.35, lerp(5.6, 5.0, u)], look: [xc + 0.5, 1.1, 0] }; }, 54);
  // S13-S14 under the deck: dampers
  F(T0(13), (t, u) => { const x = lerp(-34, 4, u); return { pos: [x, DY - lerp(2.6, 2.2, u), -3.9 + 0.6 * u], look: [x + 9, DY - 0.7, 0.4] }; }, 54);
  // S15 Gus with the jelly
  F(T0(15), (t, u) => { const g = gusWalk(t); return { pos: [g.x + lerp(1.6, 0.6, u), DY + 1.55, g.z + lerp(4.2, 3.4, u)], look: [g.x - 0.1, DY + 0.75, g.z] }; }, 50);
  // S16 steady deck, golden crowd
  F(T0(16), (t, u) => { const x = lerp(-70, -40, u); return { pos: [x, DY + 2.8, 6], look: [x + 18, DY + 1.0, 0] }; });
  // S17 reveal: fly along the bridge toward the dome
  F(T0(17), (t, u) => ({ pos: [lerp(78, 12, u), lerp(17, 13.5, u), lerp(11, 7.5, u)], look: [lerp(-120, -170, u), lerp(15, 16, u), -2] }), 52);
  // S18 Gus facing camera, camera glides alongside
  F(T0(18), (t, u) => finCam(u), 50);

  if (DEBUG) { const bc = bandCheck(THREE, scene, camera, 'mb'); const base = dir.apply.bind(dir); dir.apply = t => { const i = base(t); bc(t); return i; }; }

  // punch-zooms on punchlines and numbers (none in the final shot)
  dir.punch([tw(/two|2/i, 3), tw(/blade/i, 4), tw(/thousand|2,000|tonnes|tons/i, 5), tw(/ninety|90/i, 6), tw(/seven|7/i, 7), tw(/people/i, 8), tw(/wobbly/i, 11), tw(/thirty|37/i, 13), tw(/fifty|52/i, 14), tw(/waddle/i, 15), tw(/two|2002/i, 16), T0(17) + 0.5]
    .filter(x => x != null && x < T0(18) - 1).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 1.0, tw(/two|2/i, 3, T0(3) + 2), tw(/blade/i, 4, T0(4) + 2.6), tw(/thousand|2,000|tonnes|tons/i, 5, T0(5) + 3), tw(/ninety|90/i, 6, T0(6) + 2.4), tw(/seven|7/i, 7, T0(7) + 2.6),
    tw(/people/i, 8, T0(8) + 2.2), tw(/stance|widen/i, 9, T0(9) + 1.4), T0(10) + 0.4, tw(/wobbly/i, 11, T0(11) + 3.2), tw(/shock/i, 12, T0(12) + 1.8), tw(/thirty|37/i, 13, T0(13) + 1),
    tw(/fifty|52/i, 14, T0(14) + 0.4), T0(15) + 0.6, tw(/two|2002/i, 16, T0(16) + 1.6), T0(17) + 0.5, T0(18) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.7, type: 'thud' }, { t: T0(11) + 1.0, type: 'thud' }, { t: tw(/waddle/i, 15, T0(15) + 3.2) + 0.3, type: 'ding' }, { t: T0(17) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`millennium: ${segs.length} deck segments, ${crowd.length} people, ${walkers.length} studio walkers`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
