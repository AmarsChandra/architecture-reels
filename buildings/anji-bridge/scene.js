// Anji (Zhaozhou) Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Bridge runs along x, river flows along -z. Water normally at y = -3, banks at y = BANK.
import { BANK, W, NR, NB, archFrom, extradosY, deckFn, bodyGeometry, holeInfo, monoGeometry, voussoirs, cramps, rails, oxCart, horse, house, hud, qaCheck } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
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

  // ---------------- landscape ----------------
  const water = kit.water(world, [3000, 3000], [0, -3, 0]);
  for (const s of [-1, 1]) {
    kit.box(world, [400, 8.2, 1400], P.ground, [s * 221, -6, 0]);
    kit.box(world, [0.6, 8.2, 1400], 0xb9ae99, [s * 21.1, -6, 0]);                       // stone revetment
    kit.box(world, [400, 0.04, 7.5], 0xcdb68e, [s * 221, BANK, 0]);                       // road
    for (let f = 0; f < 8; f++) kit.box(world, [36, 0.05, 30], f % 2 ? 0x9ccf7a : 0xb5d685, [s * (60 + (f % 4) * 40), BANK, (f < 4 ? 1 : -1) * 34]);
  }
  const rT = rng(5);
  for (let i = 0; i < 90; i++) { const s = rT() < 0.5 ? -1 : 1, x = s * (24 + rT() * 150), z = (rT() - 0.5) * 300; if (Math.abs(z) < 9) continue; kit.tree(world, [x, BANK, z], 1.1 + rT() * 1.2); }
  // reeds at the water's edge
  const reedM = kit.mat(0x7fa650);
  const reedGeo = new THREE.ConeGeometry(0.12, 1.6, 4);
  const reeds = [];
  for (let i = 0; i < 260; i++) {
    const s = i % 2 ? -1 : 1, z = -120 + rT() * 240; if (Math.abs(z) < 6) continue;
    const m = new THREE.Mesh(reedGeo, reedM); m.position.set(s * (20.4 - rT() * 0.6), -2.4, z); m.scale.y = 0.8 + rT() * 0.8; world.add(m); reeds.push(m);
  }
  // villages on both banks
  const rH = rng(21);
  for (let i = 0; i < 46; i++) {
    const s = i % 2 ? -1 : 1, x = s * (44 + rH() * 110), z = (rH() < 0.5 ? 1 : -1) * (11 + rH() * 70);
    house(kit, world, [x, z], 5 + rH() * 4, 4 + rH() * 2, 2.6 + rH() * 1.2, (rH() < 0.5 ? 0 : Math.PI / 2));
  }
  // town wall + gate tower far on the left bank (Zhao County)
  kit.box(world, [4, 7, 160], 0xb8a88c, [-175, BANK, 0]);
  kit.box(world, [10, 10, 10], 0xa8987c, [-175, BANK, 0]);
  const gateRoof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), kit.mat(0x4d535c)); gateRoof.rotation.y = Math.PI / 4; gateRoof.scale.set(14, 4, 14); gateRoof.position.set(-175, BANK + 12, 0); world.add(gateRoof);

  // ripples drifting downstream (-z)
  const rip = [], ripM = kit.mat(0xe9f5fb, { roughness: 0.4 });
  for (let i = 0; i < 320; i++) { const m = kit.box(world, [0.2 + rT() * 0.25, 0.03, 1.5 + rT() * 2.5], 0, [0, 0, 0], { material: ripM }); m.castShadow = false; rip.push({ m, x: -19.5 + rT() * 39, z0: rT() * 300, v: 0.8 + rT() * 0.8 }); }

  // ---------------- the two bridges ----------------
  const SEMI = archFrom(37.02, 18.51), SEG = archFrom(37.02, 7.23);
  const ydSemi = deckFn(17.6), ydSeg = deckFn(7.0);
  const stoneMat = kit.mat(0xd2c9b6, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });

  // half-circle bridge (naive)
  const semiG = new THREE.Group(); world.add(semiG);
  const semiArch = voussoirs(kit, semiG, SEMI);
  const semiClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
  const semiMat = kit.mat(0xd2c9b6, { unique: true }); semiMat.clippingPlanes = [semiClip];
  const semiBody = new THREE.Mesh(bodyGeometry(SEMI, ydSemi), semiMat); semiBody.castShadow = semiBody.receiveShadow = true; semiG.add(semiBody);
  const semiRails = rails(kit, semiG, ydSemi);

  // segmental bridge
  const segG = new THREE.Group(); world.add(segG);
  const segArch = voussoirs(kit, segG, SEG);
  const HOLES = [{ xc: -15.4, s: 3.8 }, { xc: -10.9, s: 2.85 }, { xc: 10.9, s: 2.85 }, { xc: 15.4, s: 3.8 }];
  const bodies = [0, 1, 2, 3, 4].map(k => { const m = new THREE.Mesh(bodyGeometry(SEG, ydSeg, HOLES.slice(0, k)), stoneMat); m.castShadow = m.receiveShadow = true; m.visible = false; segG.add(m); return m; });
  const segRails = rails(kit, segG, ydSeg);
  const holeI = HOLES.map(h => holeInfo(SEG, ydSeg, h));
  // decorative arch-ring trims around the open holes
  const trims = new THREE.Group(); segG.add(trims); trims.visible = false;
  holeI.forEach(h => { for (const z of [W / 2 + 0.03, -W / 2 - 0.03]) { const r = (h.b - h.a) / 2, xc = (h.a + h.b) / 2; for (let i = 0; i < 9; i++) { const th = Math.PI * (i + 0.5) / 9; const b = kit.box(trims, [0.38, 0.5, 0.08], 0xe4dccb, [xc + (r + 0.25) * Math.cos(th), h.ys + (h.ry + 0.25) * Math.sin(th), z], { center: true }); b.rotation.z = th - Math.PI / 2; } } });
  const mono = new THREE.Mesh(monoGeometry(SEG), kit.mat(0xbdb4a2)); mono.castShadow = true; segG.add(mono); mono.visible = false;
  const CR = cramps(kit, segG, SEG, [1.0, 1.2, 1.4, 1.5708, 1.74, 1.94, 2.14]);
  // crack on the monolithic arch
  const crackM = kit.mat(0x2a1a12, { unique: true, emissive: 0xff3b1f, emissiveIntensity: 0.9 });
  const crack = [];
  { const r8 = rng(8); let p = null; const th = 1.68;
    for (let k = 0; k <= 12; k++) { const z = W / 2 + 0.02 - (W + 0.04) * k / 12, tt = th + (r8() - 0.5) * 0.03; const q = V3((SEG.Ro + 0.03) * Math.cos(tt), SEG.cy + (SEG.Ro + 0.03) * Math.sin(tt), z); if (p) crack.push(kit.rod(segG, p.toArray(), q.toArray(), 0.09, 0, { material: crackM })); p = q; }
    p = null; for (let k = 0; k <= 6; k++) { const rr = SEG.Ro + 0.02 - (SEG.Ro - SEG.R + 0.04) * k / 6, tt = th + (k % 2 ? 0.012 : -0.008); const q = V3(rr * Math.cos(tt), SEG.cy + rr * Math.sin(tt), W / 2 + 0.03); if (p) crack.push(kit.rod(segG, p.toArray(), q.toArray(), 0.08, 0, { material: crackM })); p = q; } }
  crack.forEach(c => kit.growRod(c, 0));

  // ghost circles for the "slice of a bigger circle" beat
  const ghostM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false, fog: false });
  const ghost = new THREE.Mesh(new THREE.TorusGeometry(SEG.R + 0.5, 0.22, 6, 180), ghostM); ghost.position.set(0, SEG.cy, W / 2 + 0.5); ghost.renderOrder = 5; world.add(ghost); ghost.visible = false;
  const sliceM = new THREE.MeshBasicMaterial({ color: 0xff6b3d, depthTest: false, fog: false });
  const slice = new THREE.Mesh(new THREE.TorusGeometry(SEG.R + 0.5, 0.45, 6, 80, Math.PI - 2 * SEG.th0), sliceM); slice.rotation.z = SEG.th0; slice.position.copy(ghost.position); slice.renderOrder = 6; world.add(slice); slice.visible = false;

  // dimension rods
  const dimM = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.5 });
  const dimSpan = kit.rod(world, [-18.5, -1.6, W / 2 + 0.6], [18.5, -1.6, W / 2 + 0.6], 0.16, 0, { material: dimM });
  const dimH = kit.rod(world, [0, -2.5, W / 2 + 0.6], [0, 16.0, W / 2 + 0.6], 0.16, 0, { material: dimM });
  const dim7 = kit.rod(world, [0, -2.5, W / 2 + 0.6], [0, SEG.R + SEG.cy, W / 2 + 0.6], 0.16, 0, { material: dimM });
  [dimSpan, dimH, dim7].forEach(r => kit.growRod(r, 0));

  // weight arrows over the solid shoulders
  const arrows = [];
  for (const x of [-15, -10.5, 10.5, 15]) { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 8), dimM); c.rotation.z = Math.PI; g.add(c); kit.box(g, [0.5, 2.2, 0.5], 0, [0, 0.8, 0], { material: dimM }); g.position.set(x, 0, W / 2 + 1.2); g.visible = false; world.add(g); arrows.push(g); }

  // flood pile-up against the upstream (+z) face, and flow streaks through the openings
  const pileM = kit.mat(P.water, { unique: true, roughness: 0.35, transparent: true, opacity: 0.92 });
  const pile = kit.box(world, [40, 1, 5], 0, [0, 0, W / 2 + 2.6], { material: pileM }); pile.visible = false; pile.castShadow = false;
  const foam = []; for (let i = 0; i < 40; i++) { const m = kit.box(world, [0.6 + rT(), 0.12, 0.6 + rT()], 0xf4fbff, [0, 0, 0]); m.castShadow = false; m.visible = false; foam.push({ m, x: -19 + rT() * 38, ph: rT() * 6 }); }
  const streakM = kit.mat(0xf2fbff, { roughness: 0.3 });
  const streaks = [];
  for (let i = 0; i < 220; i++) {
    const k = i % 5;                    // 0-3 holes, 4 under the main arch
    const m = kit.box(world, [0.2, 0.12, 2.8], 0, [0, 0, 0], { material: streakM }); m.castShadow = false; m.visible = false;
    streaks.push({ m, k, u: rT(), v: rT(), ph: rT() });
  }

  // debris from punching the holes
  const debris = [];
  HOLES.forEach((h, hk) => { const hi = holeI[hk]; for (let i = 0; i < 24; i++) { const m = kit.box(world, [0.5 + rT() * 0.5, 0.4 + rT() * 0.4, 0.5 + rT() * 0.4], 0xcfc5b0, [0, 0, 0], { center: true }); m.visible = false; debris.push({ m, hk, x: lerp(hi.a, hi.b, rT()), y: lerp(hi.ys - 0.8, hi.top, rT()), vx: (rT() - 0.5) * 6, vz: 5 + rT() * 6, vy: 2 + rT() * 4, sp: rT() * 8 }); } });

  const chunks = [];
  for (let i = 0; i < 18; i++) { const m = kit.box(world, [0.5 + rT() * 0.5, 0.4 + rT() * 0.3, 0.5 + rT() * 0.4], 0xb3aa98, [0, 0, 0], { center: true }); m.visible = false; chunks.push({ m, z: -W / 2 + rT() * W, ta: rT() * 1.2, vx: (rT() - 0.5) * 3, sp: rT() * 6 }); }
  // ---------------- people and traffic ----------------
  const queue = [];
  for (let n = 0; n < 6; n++) { const c = oxCart(kit, world, [0xd9b45a, 0xb98a5a, 0xe2d1a0][n % 3]); c.position.set(-28 - n * 7.2, BANK, -1.4); queue.push(c); }
  const villagers = [];
  for (let n = 0; n < 26; n++) villagers.push({ p: kit.person(world, [0, 0, 0]), x0: -70 + rT() * 46, z: 2.4 + rT() * 2.4, v: (rT() < 0.5 ? -1 : 1) * (0.8 + rT()) });
  // ferry raft
  const ferry = new THREE.Group(); world.add(ferry);
  kit.box(ferry, [6, 0.5, 4], 0x8a6a4a, [0, -3.2, 0]);
  const fcart = oxCart(kit, ferry); fcart.position.set(-1.5, -2.7, 0); fcart.scale.setScalar(0.8);
  const fman = kit.person(ferry, [2.4, -2.7, 1.4]); const pole = kit.rod(ferry, [2.6, -4, 1.6], [3.4, 1.5, 1.8], 0.06, 0x5a3b25);

  const cartA = oxCart(kit, world); cartA.visible = false;             // the struggling / easy cart
  const traffic = [];
  for (let n = 0; n < 4; n++) { const c = oxCart(kit, world, [0xd9b45a, 0xb98a5a, 0xe2d1a0, 0xc9a06a][n]); c.visible = false; traffic.push({ o: c, kind: 'cart', x0: -40 + n * 22, v: n % 2 ? -2.2 : 2.4, z: n % 2 ? -2.3 : 2.3 }); }
  for (let n = 0; n < 2; n++) { const h = horse(kit, world, n ? 0xd8d0c4 : 0x8b5e3c); h.visible = false; traffic.push({ o: h, kind: 'horse', x0: -10 + n * 30, v: n ? -4.5 : 4.2, z: n ? -0.8 : 0.9 }); }
  for (let n = 0; n < 12; n++) { const p = kit.person(world, [0, 0, 0]); p.visible = false; traffic.push({ o: p, kind: 'walk', x0: -36 + rT() * 70, v: (rT() < 0.5 ? -1 : 1) * (1.1 + rT() * 0.6), z: (rT() < 0.5 ? -1 : 1) * (3.2 + rT() * 0.8) }); }
  // soldiers for "eight wars"
  const soldiers = [];
  for (let n = 0; n < 16; n++) { const g = new THREE.Group(); kit.person(g, [0, 0, 0]); kit.rod(g, [0.3, 0, 0], [0.3, 2.6, 0], 0.04, 0x5a3b25); if (n % 4 === 0) kit.box(g, [0.05, 0.6, 0.9], 0xc8302a, [0.3, 1.9, 0.45]); g.visible = false; world.add(g); soldiers.push({ g, x0: -44 - (n >> 1) * 1.6, z: n % 2 ? 0.8 : -0.8 }); }

  // stele credited to Li Chun
  const stele = new THREE.Group(); stele.position.set(-30, BANK, 8.5); world.add(stele);
  kit.box(stele, [2.2, 0.7, 1.4], 0x9c9488, [0, 0, 0]);
  kit.box(stele, [1.5, 3.2, 0.4], 0xa9a194, [0, 0.7, 0]);
  kit.box(stele, [1.7, 0.45, 0.5], 0x8f877b, [0, 3.9, 0]);
  for (let k = 0; k < 4; k++) kit.box(stele, [0.12, 2.2, 0.03], 0x5d564d, [-0.45 + k * 0.3, 1.2, 0.21]);
  const visitors = [kit.person(world, [-27.6, BANK, 10.6]), kit.person(world, [-32.2, BANK, 10.9], 0.8)];

  // Gus and the cramp
  const gus = kit.pigeon(world, 0.8); gus.visible = false;
  const GF = V3(1.7, ydSeg(1.7) + 1.37, W / 2 - 0.2);   // Gus's final perch: a parapet post cap near the crown
  const GX = -7, GZ = 3.0, GY = ydSeg(GX);
  const bigCramp = kit.box(world, [0.25, 0.1, 0.9], 0x2b2f35, [GX + 0.15, GY + 0.0, GZ]); bigCramp.visible = false;
  const worker = kit.person(world, [GX - 2.4, GY, GZ + 0.4]); worker.visible = false;
  const tool = kit.rod(world, [GX - 2.0, GY + 0.8, GZ + 0.4], [GX - 1.6, GY + 2.0, GZ + 0.4], 0.05, 0x5a3b25); tool.visible = false;

  // ---------------- labels ----------------
  const L = (txt, h = 4, o) => { const s = kit.label(world, txt, [0, 0, 0], h, o); s.userData.txt = txt; s.visible = false; return s; };
  const lbl37 = L('37 m', 3.6), lbl18 = L('18.5 m', 3.6), lbl7 = L('≈ 7 m', 2.0);
  const lblStuck = kit.bubble(world, 'Too steep!', [0, 0, 0], 2.2); lblStuck.userData.txt = 'Too steep'; lblStuck.visible = false;
  const lblHelp = kit.bubble(world, 'Need a cart?', [0, 0, 0], 1.1); lblHelp.userData.txt = 'Need a cart'; lblHelp.visible = false;
  const H = hud(camera);
  const hudL = (txt, t0, t1, y, frac, o) => { const s = kit.label(world, txt, [0, 0, 0], 1, o); s.userData.txt = txt; return H.add(s, t0, t1, y, frac); };
  hudL('+16% FLOOD ROOM', T0(10) + 2.0, T1(10) + 0.1, 0.12, 0.085);
  const ringNums = []; for (let n = 1; n <= NR; n++) ringNums.push(hudL(n === 1 ? '1 RING' : `${n} RINGS`, 1e9, 1e9, 0.13, 0.09));
  hudL('IRON CRAMPS', T0(14) + 0.4, T0(14) + 2.6, 0.12, 0.08);
  hudL('LI CHUN', T0(18) + 0.4, T1(18) + 0.1, 0.13, 0.11);
  hudL('credited designer · Sui dynasty', T0(18) + 0.9, T1(18) + 0.1, 0.86, 0.06);
  hudL('10 MAJOR FLOODS', T0(19) + 1.8, T0(20), 0.1, 0.075);
  hudL('8 WARS', T0(19) + 2.6, T0(20), 0.22, 0.075);
  hudL('ANJI BRIDGE', T0(20) + 0.5, END + 1, 0.12, 0.12);
  hudL('Zhao County, Hebei · c. 605 AD', T0(20) + 1.0, END + 1, 0.25, 0.055);
  const nextB = kit.bubble(world, 'Next?', [0, 0, 0], 0.75); nextB.userData.txt = 'Next'; nextB.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const onDeck = (o, x, z, yd, dir = 1) => { const y = yd(x), s = (yd(x + 0.3) - yd(x - 0.3)) / 0.6; o.position.set(x, y, z); o.rotation.set(0, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.atan(s) : -Math.atan(s)); };
  const swapT = T0(4) + Math.min(2.0, D(4) - 0.4);
  const waterY = t => {
    if (t >= T0(7) && t < T0(11)) return -3 + 4.4 * prog(t, T0(7), 1.6, ease.inOut) + (t >= T0(10) ? 0.4 * prog(t, T0(10), 1) : 0);
    if (t >= T0(15) + 0.5 && t < T0(17)) return -3 + 3.6 * prog(t, T0(15) + 0.5, 1.5);
    if (t >= T0(19) && t < T0(20)) return -3 + 4.0 * (0.5 - 0.5 * Math.cos((t - T0(19)) * 2.2));
    return -3;
  };
  const vous = (api, fn) => { for (let r = 0; r < NR; r++) for (let b = 0; b < NB; b++) api.set(r, b, fn(r, b)); api.commit(); };

  // ---------------- timeline ----------------
  let lastSemi = -1, lastSeg = -1;
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    const wy = waterY(t); water.position.y = wy;
    rip.forEach(r => { const v = r.v * (wy > -2 ? 4 : 1.6); const z = 150 - (((r.z0 + v * t * 2) % 300) + 300) % 300; r.m.position.set(r.x, wy + 0.02, z); });
    reeds.forEach((m, i) => (m.rotation.z = Math.sin(t * 2.2 + i) * 0.12));
    // earthquake shake in the finale
    const quake = t >= T0(19) + 3.2 && t < T0(20) ? Math.sin(clamp((t - T0(19) - 3.2) / 1.8) * Math.PI) : 0;
    world.position.set(Math.sin(t * 41) * 0.25 * quake, Math.sin(t * 53) * 0.12 * quake, Math.cos(t * 37) * 0.2 * quake);

    // S0 queue, villagers, ferry
    queue.forEach((c, n) => { c.visible = t < T0(4); c.userData.anim(t + n, 0.25); });
    villagers.forEach((w, n) => { w.p.visible = t < T0(4); const x = -70 + ((((w.x0 + 70) + w.v * t) % 46) + 46) % 46; w.p.position.set(x, BANK + Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    ferry.visible = t < T0(1);
    ferry.position.set(lerp(-16, 12, prog(t, 0, T0(1) + 1, ease.linear)), wy + 3, 0.5 + Math.sin(t * 1.3) * 0.3); ferry.rotation.y = Math.sin(t * 0.9) * 0.06;
    pole.rotation.z = Math.sin(t * 1.6) * 0.25; fcart.userData.anim(t, 0.1);

    // half-circle bridge build (S1) and squash (S4)
    semiG.visible = t >= T0(1) && t < swapT;
    if (semiG.visible) {
      const bt0 = T0(1) + 0.1, bdur = D(1) * 0.55;
      const key = Math.round(t * 60);
      if (key !== lastSemi) { lastSemi = key; vous(semiArch, (r, b) => { const o = Math.min(b, NB - 1 - b) / 21, ta = bt0 + o * bdur + (r % 4) * 0.02; const k = prog(t, ta, 0.35, ease.out); return { s: k > 0.01 ? 1 : 0, dy: (1 - k) * 6 }; }); }
      // fill starts only once the last voussoir has landed, and is revealed bottom-up by a clip plane (never overlaps the arch)
      const archDone = bt0 + bdur + 0.06 + 0.35;
      const bk = prog(t, archDone, Math.max(0.4, T1(1) - archDone - 0.05), ease.out);
      semiBody.visible = bk > 0.01; semiClip.constant = t < T0(2) ? lerp(-3.5, 19.5, bk) : 1e4; semiRails.visible = bk > 0.95;
      const sq = lerp(1, 0.4, prog(t, T0(4) + 0.5, swapT - T0(4) - 0.5, ease.inOut));
      semiG.scale.y = sq; semiG.position.y = -2.5 * (1 - sq);
    }
    // segmental bridge
    segG.visible = t >= swapT;
    stoneMat.emissiveIntensity = t >= T0(6) && t < T0(8) ? 0.35 + 0.25 * Math.sin((t - T0(6)) * 7) : 0;
    if (segG.visible) {
      const hk = t < T0(9) ? 0 : HOLES.filter((h, k) => t >= T0(9) + 0.35 + k * 0.55).length;
      const bodyOff = t >= T0(11) && t < T0(15);
      bodies.forEach((m, k) => (m.visible = !bodyOff && k === (t >= T0(15) ? 4 : hk)));
      segRails.visible = !bodyOff; trims.visible = !bodyOff && (t >= T0(15) || hk === 4);
      if (!bodyOff && t >= T0(9)) trims.children.forEach((b, i) => { const hole = Math.floor(i / 18); b.visible = t >= T0(15) || hole < hk; });
      const monoOn = t >= T0(11) && t < T0(12) + 0.15; mono.visible = monoOn;
      crack.forEach((c, n) => kit.growRod(c, monoOn ? clamp((t - T0(11) - 0.8 - n * 0.12) / 0.15) : 0));
      if (monoOn) mono.position.x = t > T0(11) + 1.9 ? Math.sin(t * 50) * 0.09 : 0;
      // rings: hidden under mono, fly apart (S12), slide back one by one (S13), one ring swapped (S14)
      const key = Math.round(t * 60);
      if (key !== lastSeg) {
        lastSeg = key;
        vous(segArch, (r, b) => {
          if (monoOn && t < T0(12)) return { s: 0 };
          if (t >= T0(12) && t < T0(13)) { const k = prog(t, T0(12), D(12) + 0.1, ease.in); return { dz: (r - 13.5) * 2.2 * k + (r - 13.5) * 0.05, dy: k * 2 * Math.sin(r), s: 1 - k * 0.3 }; }
          if (t >= T0(13) && t < T0(14)) { const ta = T0(13) + 0.1 + r * (D(13) * 0.75 / NR); const k = prog(t, ta, 0.4, ease.out); return { dz: (1 - k) * 40, dy: (1 - k) * 3, s: k > 0.01 ? 1 : 0 }; }
          if (r === NR - 1 && t >= T0(14) + 2.0 && t < T0(15)) { const out = prog(t, T0(14) + 2.0, 0.7) - prog(t, T0(14) + 3.0, 0.8, ease.out); return { dz: out * 3.2, dy: out * 0.6 }; }
          return {};
        });
        const fresh = t >= T0(14) + 2.7;
        for (let b = 0; b < NB; b++) segArch.color(NR - 1, b, fresh ? 0xf1ead8 : (t >= T0(14) + 1.4 && t < T0(15) ? 0xa88f7c : (b % 2 ? 0xc5bba6 : 0xdcd3c0)), fresh ? 1 : 0.97);
        CR.list.forEach((c, i) => { const ta = T0(14) + 0.3 + (c.j / NR) * 1.2 + (i % 7) * 0.03; let s = t >= T0(14) ? prog(t, ta, 0.3, ease.back) : 0; if (t >= T0(15)) s = 0; if (c.j >= NR - 1 && t >= T0(14) + 2.0 && t < T0(14) + 3.0) s = 0; CR.set(i, s); }); CR.commit();
      }
    }
    // ghost circle (S4)
    vis(ghost, t, T0(4) + 0.1, T0(5)); if (ghost.visible) { pop(ghost, t, T0(4) + 0.1, 0.6); ghostM.opacity = 0.85; }
    vis(slice, t, swapT - 0.2, T0(5) + 0.8); if (slice.visible) sliceM.color.setHex(0xff6b3d);
    // dimension rods + labels
    kit.growRod(dimSpan, t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 0.3, 0.8) : 0);
    kit.growRod(dimH, t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 1.6, 0.9) : 0);
    kit.growRod(dim7, t >= T0(5) && t < T0(6) ? prog(t, T0(5) + 0.3, 0.8) : 0);
    lbl37.position.set(-7, -0.2, W / 2 + 0.8); vis(lbl37, t, T0(3) + 0.6, T0(4)); if (lbl37.visible) pop(lbl37, t, T0(3) + 0.6);
    lbl18.position.set(4.4, 16.8, W / 2 + 0.8); vis(lbl18, t, T0(3) + 2.2, T0(4)); if (lbl18.visible) pop(lbl18, t, T0(3) + 2.2);
    lbl7.position.set(2.6, 11.2, W / 2 + 0.8); vis(lbl7, t, T0(5) + 0.9, T0(6)); if (lbl7.visible) pop(lbl7, t, T0(5) + 0.9);

    // cart A: struggles on the hump (S2-S3), rolls easily (S5)
    cartA.visible = (t >= T0(2) && t < T0(4)) || (t >= T0(5) && t < T0(6));
    if (t >= T0(2) && t < T0(4)) {
      const k = (t - T0(2)); const x = -33 + Math.min(k * 3.2, 13) - Math.max(0, Math.sin((k - 3.5) * 2.4)) * 2.2 * (k > 3.5 ? 1 : 0);
      onDeck(cartA, x, 1.6, ydSemi); cartA.userData.anim(t, 1.6); cartA.userData.inner.position.y = Math.abs(Math.sin(t * 13)) * 0.06;
    } else if (cartA.visible) { const x = lerp(-38, 22, prog(t, T0(5), D(5) + 0.1, ease.linear)); onDeck(cartA, x, 1.6, ydSeg); cartA.userData.anim(t, 1); cartA.userData.inner.position.y = 0; }
    lblStuck.position.copy(cartA.position).add(V3(1.0, 4.6, 0.5)); vis(lblStuck, t, T0(3) + 3.4, T0(4)); if (lblStuck.visible) pop(lblStuck, t, T0(3) + 3.4);

    // S6 weight arrows; S7 flood pile
    arrows.forEach((a, n) => { a.visible = t >= T0(6) + 0.6 + n * 0.15 && t < T0(7) + 0.5; a.position.y = ydSeg(a.position.x) + 2.6 + Math.abs(Math.sin(t * 5 + n)) * 0.8; });
    const pk = t >= T0(7) && t < T0(8) ? prog(t, T0(7) + 0.3, 1.6, ease.out) : 0;
    pile.visible = pk > 0.01; pile.scale.y = Math.max(0.01, (2.4 + Math.sin(t * 3) * 0.2) * pk); pile.position.y = wy + 0.02;
    foam.forEach(f => { f.m.visible = pile.visible; f.m.position.set(f.x, wy + pile.scale.y + 0.05 + Math.abs(Math.sin(t * 4 + f.ph)) * 0.3, W / 2 + 0.6 + (f.ph % 1) * 4); });
    if (t >= T0(7) && t < T0(8)) segG.position.set(Math.sin(t * 30) * 0.06 * pk, 0, Math.sin(t * 23) * 0.04 * pk); else segG.position.set(0, 0, 0);

    chunks.forEach(c => { const u = t - (T0(11) + 1.9 + c.ta); c.m.visible = u >= 0 && t < T0(12) && mono.visible; if (!c.m.visible) return; const th = 1.68; c.m.position.set((SEG.R) * Math.cos(th) + c.vx * u, SEG.cy + SEG.R * Math.sin(th) - 0.3 - 4.9 * u * u, c.z); c.m.rotation.set(c.sp * u, 0, c.sp * u); });
    // S9 debris from the holes
    debris.forEach(d => { const ta = T0(9) + 0.35 + d.hk * 0.55, u = t - ta; d.m.visible = u >= 0 && u < 2.2 && t < T0(10) + 0.5; if (!d.m.visible) return; d.m.position.set(d.x + d.vx * u, d.y + d.vy * u - 4.9 * u * u, W / 2 + 0.3 + d.vz * u); d.m.rotation.set(d.sp * u, d.sp * u * 0.7, 0); });
    // flow streaks through the openings (S10, S16)
    const flow = (t >= T0(10) && t < T0(11)) || (t >= T0(15) + 1 && t < T0(17));
    streaks.forEach(s => {
      s.m.visible = flow; if (!flow) return;
      const z = 12 - ((s.ph * 24 + t * 9) % 24);
      if (s.k < 4) { const h = holeI[s.k]; const x = lerp(h.a + 0.3, h.b - 0.3, s.u); const yb = h.yb(x); const ytop = Math.min(wy, h.ys + h.ry * 0.6); if (ytop < yb + 0.1) { s.m.visible = false; return; } s.m.position.set(x, lerp(yb + 0.1, ytop, s.v), z); }
      else s.m.position.set(lerp(-17, 17, s.u), wy + 0.05, z);
    });

    // traffic on the finished bridge (S15-S16, S20-S21)
    const tOn = (t >= T0(15) && t < T0(17)) || t >= T0(20);
    traffic.forEach((c, n) => {
      c.o.visible = tOn && !(c.kind === 'walk' && Math.abs(c.z) > 3 && false); if (!c.o.visible) return;
      // final shot: one horse walks in from the far left only, the other stays off the bridge (never behind Gus)
      if (c.kind === 'horse' && t >= T0(20)) { if (c.v < 0) { c.o.visible = false; return; } onDeck(c.o, -47 + c.v * (t - T0(20)), c.z, ydSeg, c.v); c.o.userData.anim(t, 1); return; }
      const xw = tt => -40 + ((((c.x0 + 40) + c.v * tt) % 80) + 80) % 80;
      const x = xw(t);
      if (c.kind === 'walk' && t >= T0(20)) {   // keep walkers whose path crosses Gus's perch out of the final shot
        const a = xw(T0(20)), b = xw(END), lo = GF.x - 5, hi = GF.x + 6;
        if ((a > lo && a < hi) || (b > lo && b < hi) || (Math.sign(a - GF.x) !== Math.sign(b - GF.x) && Math.abs(a - b) < 40)) { c.o.visible = false; return; }
      }
      onDeck(c.o, x, c.z, ydSeg, c.v);
      if (c.kind === 'walk') { c.o.rotation.z = 0; c.o.position.y += Math.abs(Math.sin(t * 8 + n)) * 0.08; } else c.o.userData.anim(t, 1);
    });
    // soldiers (S19)
    soldiers.forEach((s, n) => { s.g.visible = t >= T0(19) + 2.2 && t < T0(20); if (!s.g.visible) return; const x = s.x0 + (t - T0(19) - 2.2) * 5.5; onDeck(s.g, x, s.z, ydSeg); s.g.rotation.z = 0; s.g.position.y += Math.abs(Math.sin(t * 10 + n)) * 0.12; });

    stele.visible = t >= T0(15); visitors.forEach(v => (v.visible = stele.visible));
    // Gus gag (S17): grabs a cramp, flaps like mad, goes nowhere
    let gusOn = false;
    bigCramp.visible = t >= T0(17) - 0.05 && t < T0(18);
    worker.visible = tool.visible = bigCramp.visible;
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true; gus.scale.setScalar(0.8); const u = t - T0(17);
      const land = prog(t, T0(17), 0.9, ease.out);
      const strain = u > 1.0 ? Math.abs(Math.sin(u * 9)) * 0.28 : 0;
      gus.position.set(GX + lerp(-6, 0, land), GY + 0.08 + lerp(5, 0, land) + strain, GZ + lerp(4, 0, land));
      gus.rotation.set(0, 0.8 + (u > 1 ? Math.sin(u * 4) * 0.25 : 0), u > 1 ? -0.25 - strain * 0.4 : 0);
      gus.userData.flap(t * (u > 1 ? 1.5 : 1), true);
      bigCramp.position.y = GY + 0.05 + (u > 1 ? strain * 0.06 : 0);
      tool.rotation.z = Math.sin(t * 3) * 0.1;
    } else if (t >= T0(21) - 0.2) {
      gusOn = true; const k = prog(t, T0(21) - 0.2, 1.4, ease.out); const px = GF.x, py = GF.y, pz = GF.z;
      gus.scale.setScalar(1.2);
      gus.position.set(px + lerp(-10, 0, k), py + lerp(3.5, 0, k), pz + lerp(6, 0, k)); gus.rotation.set(0, -0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    lblHelp.position.set(GX - 2.4, GY + 2.4, GZ + 0.4); vis(lblHelp, t, T0(17) + 2.4, T0(18)); if (lblHelp.visible) pop(lblHelp, t, T0(17) + 2.4);
    nextB.position.copy(gus.position).add(V3(1.1, 0.6, -1.05)); vis(nextB, t, T0(21) + 1.3, 1e9); if (nextB.visible) pop(nextB, t, T0(21) + 1.3);

    // ring counter HUD (S13)
    const rc = t >= T0(13) && t < T0(14) ? clamp(Math.floor((t - T0(13) - 0.1) / (D(13) * 0.75 / NR)) + 1, 0, NR) : 0;
    ringNums.forEach((s, n) => { const on_ = rc === n + 1; const h = H.items.find(i => i.spr === s); h.t0 = on_ ? -1 : 1e9; h.t1 = on_ ? 1e9 : 1e9; });
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const g = V3(GX, GY, GZ);
  dir.add({ t0: 0, from: { pos: [-76, 3.6, 7.2], look: [-62, 3.0, -1] }, to: { pos: [-25, 4.4, 8.2], look: [2, 0, 1] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [-34, 6, 30], look: [0, 6, 0] }, to: { pos: [22, 13, 36], look: [0, 8, 0] }, push: 0.1, drift: 0.2 })
    .add({ t0: T0(2), from: { pos: [-42, 6.5, 15], look: [-24, 6, 0] }, to: { pos: [-6, 10, 40], look: [-3, 8, 0] }, push: 0, drift: 0.15 })
    .add({ t0: T0(4), from: { pos: [-34, 7, 62], look: [0, -11, 0] }, to: { pos: [30, 4.5, 58], look: [0, -11, 0] }, push: 0.05, drift: 0.1 })
    .add({ t0: T0(5), from: { pos: [-34, 7.5, 17], look: [-24, 4.5, 0] }, to: { pos: [16, 11, 19], look: [14, 6.5, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(6), from: { pos: [-32, 9, 18], look: [-12, 3, 0] }, to: { pos: [16, 13, 25], look: [5, 2, 0] }, ease: ease.linear, push: 0.05, drift: 0.2 })
    .add({ t0: T0(7), from: { pos: [-20, 6.5, 17], look: [-9, 2.5, W / 2] }, to: { pos: [10, 7, 16], look: [20, 2.5, W / 2] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(8), from: { pos: [-3, 5.5, 15], look: [-13, 3, W / 2] }, to: { pos: [2, 9, 30], look: [0, 3, 0] }, ease: k => 0.6 * k + 0.4 * k * k * (3 - 2 * k), push: 0, drift: 0.3 })
    .add({ t0: T0(9), from: { pos: [-19, 8, 20], look: [-14, 3, W / 2] }, to: { pos: [14, 8.5, 21], look: [17, 3, W / 2] }, ease: ease.linear, push: 0, drift: 0.08 })
    .add({ t0: T0(10), from: { pos: [-19, 4.6, 14], look: [-10, 2.5, 0] }, to: { pos: [9, 4.8, 15], look: [20, 2.5, 0] }, push: 0, drift: 0.1 })
    .add({ t0: T0(11), from: { pos: [22, 10, 15], look: [0, 5, 0] }, to: { pos: [-11, 8, 14], look: [0, 5, 0] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(12), from: { pos: [32, 15, 36], look: [0, 2, 0] }, to: { pos: [-24, 11, 32], look: [0, 2.5, 0] }, push: 0.05, drift: 0.15 })
    .add({ t0: T0(14), from: { pos: [-9, 11, 10], look: [-3, 5.6, 0] }, to: { pos: [6, 9.8, 13], look: [2, 5.4, 2] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(15), from: { pos: [-36, 6.5, 11], look: [-22, 3.5, 0] }, to: { pos: [14, 10.5, 14], look: [24, 4, 0] }, push: 0, drift: 0.1 })
    .add({ t0: T0(17), from: { pos: [g.x + 4.5, g.y + 1.7, g.z - 5.5], look: [g.x - 0.6, g.y + 0.7, g.z] }, to: { pos: [g.x + 1.7, g.y + 1.1, g.z - 3.2], look: [g.x - 0.8, g.y + 0.7, g.z] }, push: 0, drift: 0.4 })
    .add({ t0: T0(18), from: { pos: [-23, 5.5, 18], look: [-30, 4.2, 8.5] }, to: { pos: [-35, 5.0, 16], look: [-30, 4.4, 8.5] }, push: 0.05, drift: 0.1 })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 44, radius2: 33, height: 15, height2: 9, a0: 2.65, a1: 3.65, lookY: 3 }, push: 0 })
    .add({ t0: T0(20), from: { pos: [-40, 9, 32], look: [0, 4, 0] }, to: { pos: [7.5, 10.4, 10.5], look: [1.6, 8.6, W / 2 - 0.2] }, push: 0, drift: 0.3 });
  const W_ = words || [];
  const at = re => (W_.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(8), T0(12), at(/^37/), at(/^18/), at(/^7$/), at(/^16/), at(/^28/), at(/^10$/), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD placement + QA checks wrap the director
  const popH = (t, t0) => prog(t, t0 < 0 ? -10 : t0, 0.4, ease.back);
  const inside = p => {
    if (Math.abs(p.x) > 21.2 && p.y < BANK + 0.5) return true;
    if (Math.abs(p.x) < 34 && Math.abs(p.z) < W / 2 + 0.4 && p.y > -4) {
      const top = semiG.visible ? -2.5 + (ydSemi(p.x) + 2.5) * semiG.scale.y : segG.visible ? ydSeg(p.x) : -99;
      return p.y < top + (semiG.visible ? 1.4 : 0.9);
    }
    return false;
  };
  const qa = qaCheck(scene, camera, waterY, inside);
  const base = dir.apply.bind(dir);
  // final shot (S20-S21): one continuous move, a hero glide that ends closing in on Gus (low in frame, below the caption band)
  const endPos = new THREE.CatmullRomCurve3([V3(-30, 6.5, 21), V3(-6, 9.5, 17), GF.clone().add(V3(8.2, 2.3, 8.6)), GF.clone().add(V3(5.0, 2.0, 5.3))]);
  const endLook = new THREE.CatmullRomCurve3([V3(-12, 4, 0), V3(2, 7, 3), GF.clone().add(V3(0, 2.7, 0)), GF.clone().add(V3(0, 2.6, 0))]);
  const kt = [T0(20), T0(21) - 0.6, T0(21) + 1.0, END];
  const endU = t => { for (let k = 0; k < 3; k++) if (t < kt[k + 1] || k === 2) { const l = clamp((t - kt[k]) / (kt[k + 1] - kt[k])); return (k + (k === 2 ? l : ease.smooth(l) * 0.7 + l * 0.3)) / 3; } };
  dir.apply = t => {
    const i = base(t);
    if (t >= T0(20)) { const u = endU(t); camera.position.copy(endPos.getPoint(u)); camera.lookAt(endLook.getPoint(u)); }
    H.place(t, popH); qa(t); return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.6, T0(3) + 2.2, T0(5) + 0.9, T0(10) + 2.0, T0(14) + 0.4, T0(17) + 2.4, T0(18) + 0.4, T0(19) + 1.8, T0(19) + 2.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  HOLES.forEach((h, k) => sfx.push({ t: T0(9) + 0.35 + k * 0.55, type: 'thud' }));
  sfx.push({ t: T0(11) + 0.8, type: 'thud' }, { t: T1(13) - 0.3, type: 'ding' }, { t: T0(14) + 3.6, type: 'ding' }, { t: T0(19) + 3.2, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`anji: semi R=${SEMI.R.toFixed(2)} seg R=${SEG.R.toFixed(2)} cy=${SEG.cy.toFixed(2)} holes top/deck ${holeI.map((h, k) => h.top.toFixed(2) + '/' + ydSeg(HOLES[k].xc).toFixed(2)).join(' ')}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
