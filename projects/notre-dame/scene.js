// Notre-Dame de Paris — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HV, SP, RIDGE, NZ, NW, AZ, CZ, X0, X1, BL, XB, TX0, TX1, TXC, TZ, ISL, BANK, instBoxes, instSegs, gableGeo, archHalves, parisBlocks, alongPath, arrow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const STONE = 0xe8dcc0, STONE2 = 0xd8cba9, LEAD = 0x7d8b98, GLASS = 0x3f6fa8, OAK = 0xb07a45;

  // ---------------- world: Seine, Île de la Cité, quays, Paris ----------------
  kit.water(scene, [2400, 2400], [0, -4, 0]);
  const quayC = 0xd9cdb0;
  kit.box(scene, [ISL.x1 - ISL.x0, 8, 2 * ISL.z], quayC, [(ISL.x0 + ISL.x1) / 2, -8, 0]);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(ISL.z, ISL.z, 8, 24, 1, false, 0, Math.PI), kit.mat(quayC)); tip.position.set(ISL.x1, -4, 0); tip.receiveShadow = true; scene.add(tip);
  kit.plane(scene, [ISL.x1 - ISL.x0 - 4, 2 * ISL.z - 4], 0xe6dcc8, [(ISL.x0 + ISL.x1) / 2, 0.01, 0]);
  for (const s of [1, -1]) kit.box(scene, [2400, 8, 700], quayC, [0, -8, s * (BANK + 350)]);
  kit.plane(scene, [2400, 600], 0xe4dac6, [0, 0.01, 420]); kit.plane(scene, [2400, 600], 0xe4dac6, [0, 0.01, -420]);
  // parvis paving + garden behind the apse
  kit.plane(scene, [76, 96], 0xf1ead9, [-102, 0.03, 0]);
  const joints = [];
  for (let x = -138; x < -64; x += 6) joints.push({ p: [x, 0.05, 0], s: [0.18, 0.03, 96] });
  for (let z = -46; z < 48; z += 6) joints.push({ p: [-102, 0.05, z], s: [76, 0.03, 0.18] });
  instBoxes(scene, M(0xd6ccb5), joints, false);
  kit.plane(scene, [70, 90], 0xa8cf86, [105, 0.03, 0]);
  // roads with traffic: bank quays (z ±115) and island quays (z ±46)
  for (const z of [115, -115]) kit.plane(scene, [2400, 14], 0x8a8d90, [0, 0.04, z]);
  for (const z of [46, -46]) kit.plane(scene, [ISL.x1 - ISL.x0, 7], 0x8a8d90, [(ISL.x0 + ISL.x1) / 2, 0.04, z]);
  const dash = [];
  for (let x = -1100; x < 1100; x += 12) for (const z of [115, -115]) dash.push({ p: [x, 0.06, z], s: [5, 0.03, 0.35] });
  instBoxes(scene, M(0xf4f2ec), dash, false);
  const cars = [], rC = rng(9);
  for (let n = 0; n < 44; n++) {
    const z = [111.5, 118.5, -111.5, -118.5][n % 4], v = (n % 2 ? -1 : 1) * (11 + rC() * 5);
    cars.push({ g: kit.car(scene, [0, 0, z], P.cars[n % P.cars.length], v > 0 ? 0 : Math.PI), v, x0: rC() * 1400, span: 1400, off: -700 });
  }
  for (let n = 0; n < 12; n++) {
    const z = n % 2 ? 44.5 : -47.5, v = (n % 2 ? 1 : -1) * (8 + rC() * 3);
    cars.push({ g: kit.car(scene, [0, 0, z], P.cars[(n + 3) % P.cars.length], v > 0 ? 0 : Math.PI), v, x0: rC() * 430, span: 430, off: -300 });
  }
  on(t => cars.forEach(c => { c.g.position.x = c.off + (((c.x0 + c.v * t) % c.span) + c.span) % c.span; }));
  // bridges + cars crossing the Petit Pont
  const bridgeM = M(0xddd2b8);
  for (const [x, s] of [[-125, 1], [-55, 1], [75, 1], [-205, -1], [-110, -1], [125, -1]]) {
    kit.box(scene, [14, 1.4, BANK - ISL.z + 4], 0, [x, -1.2, s * (ISL.z + BANK) / 2], { material: bridgeM });
    for (const f of [0.33, 0.66]) kit.box(scene, [10, 4, 5], 0, [x, -4.6, s * lerp(ISL.z, BANK, f)], { material: bridgeM });
    for (const side of [-1, 1]) kit.box(scene, [0.5, 1.1, BANK - ISL.z + 4], 0, [x + side * 6.8, 0.2, s * (ISL.z + BANK) / 2], { material: M(0xcfc3a6) });
  }
  const bcars = [];
  for (let n = 0; n < 4; n++) bcars.push({ g: kit.car(scene, [n % 2 ? -127.5 : -122.5, 0.2, 0], P.cars[(n * 2 + 1) % 7], n % 2 ? -Math.PI / 2 : Math.PI / 2), v: n % 2 ? 6 : -6, z0: n * 20 });
  on(t => bcars.forEach(c => { c.g.position.z = 50 + (((c.z0 + c.v * t) % 60) + 60) % 60; }));
  // tour boats on both arms
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [24, 2, 6], 0xf4f1ea, [0, -4.4, 0]); kit.box(g, [16, 2.2, 5], 0x7fb5d6, [-1, -2.4, 0], { roughness: 0.3 });
    kit.box(g, [3, 1.2, 4], 0xe86a5c, [-11, -2.2, 0]);
    boats.push({ g, z: [68, 92, 74, 88, -70, -90, -64, -96][n], v: [6, -5, 7, -6, 5, -7, 6, -5][n], x0: n * 190 });
  }
  on(t => boats.forEach(b => { b.g.position.set(-700 + (((b.x0 + b.v * t) % 1400) + 1400) % 1400, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // trees along the quays and in the gardens
  const rT = rng(17);
  for (let x = -600; x < 600; x += 13) for (const z of [108, -108]) kit.tree(scene, [x + rT() * 3, 0, z], 1.6 + rT() * 0.5);
  for (let x = -300; x < 135; x += 11) for (const z of [51, -51]) if (x < -150 || x > -60) kit.tree(scene, [x + rT() * 2, 0, z], 1.5 + rT() * 0.4);
  for (let k = 0; k < 22; k++) kit.tree(scene, [78 + rT() * 55, 0, -38 + rT() * 76], 1.7 + rT() * 0.6);
  // Paris all around + the west half of the island
  parisBlocks(scene, kit, rng, { x0: -700, z0: 126, x1: 700, z1: 480, seed: 3 });
  parisBlocks(scene, kit, rng, { x0: -700, z0: -480, x1: 700, z1: -126, seed: 4 });
  parisBlocks(scene, kit, rng, { x0: -318, z0: -40, x1: -150, z1: 40, cell: 28, seed: 5 });
  // people on the parvis and quays
  const crowd = kit.crowd(scene, 70, [-136, -40, -70, 40], 0, 11);
  const crowdBase = crowd.map(p => p.position.clone());
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: (n % 2 ? 1 : -1) * (104 + (n % 3)), v: (n % 4 < 2 ? 1 : -1) * (1.3 + (n % 5) * 0.12), x0: n * 31 });
  on(t => {
    crowd.forEach((p, i) => { const b = crowdBase[i]; p.position.set(b.x + Math.sin(t * 0.5 + i) * 2.2, 0, b.z + Math.cos(t * 0.4 + i * 1.7) * 1.6); p.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.08; });
    walkers.forEach(w => { w.p.position.set(-400 + (((w.x0 + w.v * t) % 800) + 800) % 800, Math.abs(Math.sin(t * 6 + w.x0)) * 0.08, w.z); });
  });
  const lbl1163 = kit.label(scene, '1163', [-20, 30, 20], 16, { color: '#ffd54a' }); lbl1163.visible = false;
  on(t => { vis(lbl1163, t, 1.6, T0(1)); if (lbl1163.visible) pop(lbl1163, t, 1.6); });

  // ---------------- the naive version: a thick Romanesque church ----------------
  const rom = new THREE.Group(); scene.add(rom);
  const romM = M(0xd9c7a2), darkM = M(0x3e3329), floorM = M(0x5a4a3a);
  kit.box(rom, [106, 18, 3], 0, [-3, 0, 14.5], { material: romM }); kit.box(rom, [106, 18, 3], 0, [-3, 0, -14.5], { material: romM });
  kit.box(rom, [3, 18, 32], 0, [-54.5, 0, 0], { material: romM }); kit.box(rom, [3, 18, 32], 0, [48.5, 0, 0], { material: romM });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 106, 14, 1, false, 0, Math.PI), M(0xa8735a));
  barrel.rotation.z = Math.PI / 2; barrel.scale.x = 0.45; barrel.position.set(-3, 18, 0); barrel.castShadow = true; rom.add(barrel);
  kit.box(rom, [16, 12, 16], 0, [TXC, 18, 0], { material: romM });
  const tr = new THREE.Mesh(new THREE.ConeGeometry(11.3, 8, 4), M(0xa8735a)); tr.rotation.y = Math.PI / 4; tr.position.set(TXC, 34, 0); tr.castShadow = true; rom.add(tr);
  // buttress strips + tiny slit windows + small round portal
  const strips = [], slits = [];
  for (let x = -50; x <= 46; x += 8) for (const s of [1, -1]) { strips.push({ p: [x, 8, s * 16.5], s: [2, 16, 1] }); }
  for (let x = -46; x <= 42; x += 8) for (const s of [1, -1]) slits.push({ p: [x, 10, s * 16.05], s: [0.9, 2.8, 0.3] });
  instBoxes(rom, romM, strips); instBoxes(rom, M(0x2a2622), slits, false);
  kit.box(rom, [0.4, 7, 5], 0x3a2a22, [-56.1, 0, 0]);
  // dark interior: liners, floor, ceiling, light shafts and candle people
  kit.box(rom, [100, 18, 0.2], 0, [-3, 0, 12.9], { material: darkM }); kit.box(rom, [100, 18, 0.2], 0, [-3, 0, -12.9], { material: darkM });
  kit.box(rom, [0.2, 18, 26], 0, [-52.9, 0, 0], { material: darkM }); kit.box(rom, [0.2, 18, 26], 0, [46.9, 0, 0], { material: darkM });
  kit.box(rom, [100, 0.3, 26], 0, [-3, 17.6, 0], { material: darkM }); kit.box(rom, [100, 0.1, 26], 0, [-3, 0.02, 0], { material: floorM });
  const shaftM = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.4, depthWrite: false });
  for (let x = -46; x <= 42; x += 8) { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 12, 0.5), shaftM); sh.position.set(x + 1, 5, 9); sh.rotation.x = -0.55; rom.add(sh); }
  const ipier = [];
  for (let x = -46; x <= 42; x += 8) for (const s of [1, -1]) ipier.push({ p: [x, 9, s * 6.5], s: [2.2, 18, 2.2] });
  instBoxes(rom, M(0xb09a76), ipier);
  const pools = []; for (let x = -46; x <= 42; x += 8) pools.push({ p: [x + 1, 0.1, 5], s: [2.2, 0.05, 3] }, { p: [x + 1, 0.1, -5], s: [2.2, 0.05, 3] });
  instBoxes(rom, M(0xffe7a8, { emissive: 0xffd77a, emissiveIntensity: 0.8 }), pools, false);
  const candleM = M(0xffb347, { emissive: 0xffa020, emissiveIntensity: 2 });
  const romPeople = [];
  for (let k = 0; k < 14; k++) {
    const p = kit.person(rom, [-44 + k * 5.5, 0.1, (k % 3 - 1) * 4]); romPeople.push(p);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), candleM); c.position.set(0.35, 1.15, 0); p.add(c);
  }
  const caveB = kit.bubble(scene, 'Who turned off the sun?', [12, 2.7, 0], 1.5); caveB.visible = false;
  on(t => {
    const up = prog(t, T0(1) + 0.1, 1.6, ease.out), down = prog(t, T0(4), 1.1, ease.in);
    rom.visible = t >= T0(1) && t < T0(4) + 1.1;
    rom.scale.y = Math.max(0.001, up * (1 - down));
    romPeople.forEach((p, i) => { p.position.x = -44 + i * 5.5 + Math.sin(t * 0.8 + i) * 1.2 - (t - T0(3)) * 1.4; p.position.y = 0.1 + Math.abs(Math.sin(t * 6 + i)) * 0.1; });
    { const q = romPeople[11].position; caveB.position.set(q.x, 2.7, q.z); }
    vis(caveB, t, T0(3) + 1.2, T0(4)); if (caveB.visible) pop(caveB, t, T0(3) + 1.2);
  });

  // ---------------- the Gothic skeleton: piers, rib vaults ----------------
  const goth = new THREE.Group(); scene.add(goth);
  const stoneM = M(STONE), stone2M = M(STONE2);
  const sides = [1, -1].map(s => { const g = new THREE.Group(); g.position.z = s * NZ; goth.add(g); return { s, g }; });
  const pierList = [];
  for (const x of XB) for (const s of [1, -1]) pierList.push({ p: [x, HV / 2, s * NZ], s: [1.8, HV, 1.8] });
  const piers = instBoxes(goth, stoneM, pierList);
  // ribs: transverse + two diagonals per bay, both halves grow springer -> crown, bay by bay (west to east)
  const ribSegs = [], ribPaths = [];
  for (let b = 0; b < XB.length - 1; b++) {
    const x0 = XB[b], x1 = XB[b + 1], xm = (x0 + x1) / 2;
    const arches = [[V3(x0, SP, -NZ), V3(x0, SP, NZ)], [V3(x0, SP, -NZ), V3(x1, SP, NZ)], [V3(x0, SP, NZ), V3(x1, SP, -NZ)]];
    if (b === XB.length - 2) arches.push([V3(x1, SP, -NZ), V3(x1, SP, NZ)]);
    arches.forEach(([A, B], ai) => {
      const [L, R] = archHalves(A, B, HV - 0.6 - SP, 5);
      for (const half of [L, R]) {
        for (let k = 0; k < half.length - 1; k++) ribSegs.push({ a: half[k], b: half[k + 1], w: 0.55, key: b + k / 5 * 0.95 });
        if (ai > 0) ribPaths.push([...half].reverse().concat([V3(half[0].x, 0.5, half[0].z)]));
      }
    });
  }
  ribSegs.sort((p, q) => p.key - q.key);
  const ribM = M(0xf3ead6);
  const ribs = instSegs(goth, ribM, ribSegs, false);
  const ribKeys = ribSegs.map(s => s.key);
  // nave walls per side (lean together in S7): arcade arches, triforium band, clerestory glass, cornice
  const glassM = M(GLASS, { emissive: 0x2a5fa0, emissiveIntensity: 0.35, roughness: 0.25 });
  const panels = [];
  for (const { s, g } of sides) {
    const loc = z => z - s * NZ;
    const band = kit.box(g, [X1 - X0, 5, 1.4], 0, [(X0 + X1) / 2, 11, loc(s * NZ)], { material: stone2M });
    const corn = kit.box(g, [X1 - X0 + 1, 2.2, 1.8], 0, [(X0 + X1) / 2, HV - 2.2, loc(s * NZ)], { material: stoneM });
    const arcade = [], mull = [];
    for (let b = 0; b < XB.length - 1; b++) {
      const x0 = XB[b], x1 = XB[b + 1];
      const [L, R] = archHalves(V3(x0 + 0.9, 7, loc(s * NZ)), V3(x1 - 0.9, 7, loc(s * NZ)), 4, 4);
      for (const h of [L, R]) for (let k = 0; k < h.length - 1; k++) arcade.push({ a: h[k], b: h[k + 1], w: 0.7, h: 1.2 });
      if (x0 >= TX0 - 2 && x1 <= TX1 + 2) continue;
      const pg = new THREE.Group(); pg.position.set((x0 + x1) / 2, 16, loc(s * NZ) + s * 0.4); g.add(pg);
      kit.box(pg, [BL - 2.4, 14.4, 0.3], 0, [0, 0, 0], { material: glassM });
      kit.box(pg, [0.35, 14.4, 0.5], 0, [0, 0, 0], { material: stoneM });
      kit.box(pg, [BL - 2.4, 0.35, 0.5], 0, [0, 7.4, 0], { material: stoneM });
      for (const dx of [-1.6, 1.6]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.9, 12), M(0xd9b84a, { emissive: 0xc98a20, emissiveIntensity: 0.4 })); c.position.set(dx, 11.2, s * 0.2); if (s < 0) c.rotation.y = Math.PI; pg.add(c); }
      panels.push({ g: pg, x: x0 });
    }
    instSegs(g, stoneM, arcade);
    sides.find(o => o.s === s).fixed = [band, corn];
  }
  // pulses of load running down the ribs into the piers (S5)
  const pulseM = M(0xffa53a, { emissive: 0xff8a1a, emissiveIntensity: 1.6 });
  const pulses = ribPaths.filter((_, i) => i % 2 === 0).slice(0, 24).map((p, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), pulseM); goth.add(m); return { m, p, o: (i % 4) * 0.25 }; });
  // outward thrust arrows (S6) along the springing line
  const arrows = [];
  for (const x of [-38, -22, 26, 42]) for (const s of [1, -1]) { const a = arrow(kit, scene, 0xe8402f, 7); a.scale.setScalar(1.5); a.position.set(x, SP + 1, s * (NW + 0.5)); if (s < 0) a.rotation.y = Math.PI; a.visible = false; arrows.push({ a, s }); }
  const workers = kit.crowd(scene, 8, [-72, 8, -62, 22], 0, 41);
  on(t => {
    goth.visible = t >= T0(4);
    const pk = prog(t, T0(4) + 0.1, 1.0, ease.out);
    piers.scale.y = Math.max(0.001, pk); piers.visible = t >= T0(4);
    const rk = prog(t, T0(4) + 0.9, 3.2, ease.linear) * (XB.length - 1);
    let n = 0; while (n < ribKeys.length && ribKeys[n] < rk) n++;
    ribs.count = n; ribs.visible = n > 0;
    // walls + glass in S5, growing bottom-up bay by bay
    const wk = t - T0(5) - 0.6;
    panels.forEach((p, i) => { const k = clamp((wk - i * 0.09) / 0.5); p.g.visible = k > 0.001; p.g.scale.y = Math.max(0.001, ease.out(k)); });
    sides.forEach(o => o.fixed.forEach(m => (m.visible = t >= T0(5) + 0.4)));
    // pulses
    const pOn = t >= T0(5) + 0.2 && t < T0(6) + 0.4;
    pulses.forEach(q => { q.m.visible = pOn; if (pOn) q.m.position.copy(alongPath(q.p, ((t - T0(5)) * 0.55 + q.o) % 1)); });
    // thrust arrows
    arrows.forEach(({ a }, i) => { const on_ = t >= T0(6) + 0.5 && t < T0(8); a.visible = on_; if (on_) { const k = prog(t, T0(6) + 0.5 + (i % 4) * 0.1, 0.4, ease.back); a.scale.setScalar(Math.max(0.001, k) * 1.5); a.children.forEach(c => (c.position.z = c.userData.z0 ?? (c.userData.z0 = c.position.z))); a.position.z = Math.sign(a.position.z) * (NW + 0.5 + Math.abs(Math.sin(t * 5 + i)) * 1.2); } });
    // the lean (S7) and snap back (S8)
    const lean = prog(t, T0(7) + 0.2, 2.4, ease.inOut) * (1 - prog(t, T0(8), 0.35, ease.out));
    sides.forEach(({ s, g }) => (g.rotation.x = s * (lean * 0.16 + (lean > 0.05 ? Math.sin(t * 30) * 0.004 : 0))));
    workers.forEach((p, i) => (p.visible = t >= T0(4) && t < T0(10)));
  });

  // ---------------- aisles + flying buttresses (S9) ----------------
  const aisles = new THREE.Group(); scene.add(aisles);
  const awin = [];
  for (const s of [1, -1]) {
    kit.box(aisles, [X1 - X0, 11, 0.9], 0, [(X0 + X1) / 2, 0, s * AZ], { material: stone2M });
    const r = kit.box(aisles, [X1 - X0, 0.7, 13.4], 0, [(X0 + X1) / 2, 12.6, s * (NW + AZ) / 2], { material: M(LEAD) }); r.rotation.x = s * 0.31;
    for (let b = 0; b < XB.length - 1; b++) awin.push({ p: [(XB[b] + XB[b + 1]) / 2, 5.5, s * (AZ + 0.4)], s: [3.2, 6, 0.3] });
  }
  instBoxes(aisles, glassM, awin, false);
  const amb = new THREE.Mesh(new THREE.CylinderGeometry(AZ, AZ, 11, 14, 1, false, 0, Math.PI), stone2M); amb.position.set(X1, 5.5, 0); amb.castShadow = amb.receiveShadow = true; aisles.add(amb);
  const apse = new THREE.Mesh(new THREE.CylinderGeometry(NW, NW, HV, 12, 1, false, 0, Math.PI), stoneM); apse.position.set(X1, HV / 2, 0); apse.castShadow = true; goth.add(apse);
  const bxs = XB.filter(x => x > X0 && (x < TX0 - 1 || x > TX1 + 1));
  const butt = [];
  const pinM = M(0xf0e6cf), gargM = M(0xb5a98e);
  for (const s of [1, -1]) bxs.forEach((x, i) => {
    const g = new THREE.Group(); g.position.set(x, 0, s * CZ); g.rotation.y = s > 0 ? Math.PI : 0; scene.add(g);
    const post = new THREE.Group(); g.add(post);
    kit.box(post, [2.4, 24, 4], 0, [0, 0, 0], { material: stoneM });
    kit.box(post, [3, 1, 4.6], 0, [0, 24, 0], { material: pinM });
    const pin = new THREE.Mesh(new THREE.ConeGeometry(1.5, 7, 4), pinM); pin.rotation.y = Math.PI / 4; pin.position.y = 28.5; pin.castShadow = true; post.add(pin);
    const fly = new THREE.Group(); fly.position.z = 2; g.add(fly);
    const L = CZ - 2 - NW, pts = [];
    for (let k = 0; k <= 6; k++) { const th = k / 6 * Math.PI / 2; pts.push(V3(0, 18 + 8.6 * Math.sin(th), L - L * Math.cos(th))); }
    for (let k = 0; k < 6; k++) kit.rod(fly, pts[k].toArray(), pts[k + 1].toArray(), 0.5, 0, { material: stoneM, shadow: true });
    kit.rod(fly, [0, 24.2, 0], [0, 29.6, L], 0.55, 0, { material: stoneM, shadow: true });
    for (const f of [0.3, 0.55, 0.8]) { const a = pts[Math.round(f * 6)]; kit.rod(fly, a.toArray(), [0, 24.2 + 5.4 * (a.z / L), a.z], 0.2, 0, { material: pinM }); }
    // gargoyle on the outer face of the pier
    const gar = new THREE.Group(); gar.position.set(0, 21.2, -2); post.add(gar);
    kit.box(gar, [0.9, 0.8, 3.2], 0, [0, -0.4, -1.4], { material: gargM });
    kit.box(gar, [1.2, 1.1, 1.2], 0, [0, -0.35, -3.3], { material: gargM });
    kit.box(gar, [1.0, 0.3, 1.0], 0x5a4f40, [0, -0.75, -3.6]);
    for (const e of [-0.4, 0.4]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 4), gargM); ear.position.set(e, 0.95, -3.1); gar.add(ear); }
    for (const e of [-1, 1]) { const w = kit.box(gar, [1.6, 0.15, 1.1], 0, [e * 0.9, 0.1, -1.2], { material: gargM }); w.rotation.z = e * 0.5; }
    gar.visible = false;
    butt.push({ g, post, fly, gar, s, x, i, mouth: null });
  });
  const lbl15 = kit.label(scene, '15 m', [-2, 33.5, 15], 3.2, { color: '#ffd54a' }); lbl15.visible = false;
  on(t => {
    const ak = prog(t, T0(8) + 0.2, 0.7, ease.out);
    aisles.visible = t >= T0(8) + 0.2; aisles.scale.y = Math.max(0.001, ak);
    butt.forEach(b => {
      const t0 = T0(9) + 0.15 + b.i * 0.42;
      const pk = prog(t, t0, 0.5, ease.out), fk = prog(t, t0 + 0.4, 0.6, ease.out);
      b.post.visible = pk > 0.001; b.post.scale.y = Math.max(0.001, pk);
      b.fly.visible = fk > 0.001; b.fly.scale.z = Math.max(0.001, fk);
    });
    vis(lbl15, t, T0(9) + 3.2, T0(10)); if (lbl15.visible) pop(lbl15, t, T0(9) + 3.2);
  });

  // ---------------- transept, roofs, west front (S10) and rose windows (S11) ----------------
  const upper = new THREE.Group(); scene.add(upper);
  const roofMat = new THREE.MeshStandardMaterial({ color: LEAD, roughness: 0.6, metalness: 0.15, transparent: true, opacity: 1, emissive: 0xff5a10, emissiveIntensity: 0 });
  const roofs = new THREE.Group(); upper.add(roofs);
  const nroof = new THREE.Mesh(gableGeo(), roofMat); nroof.scale.set(X1 - X0, RIDGE - HV, 2 * NW + 0.6); nroof.position.set((X0 + X1) / 2, HV, 0); roofs.add(nroof);
  const troof = new THREE.Mesh(gableGeo(), roofMat); troof.rotation.y = Math.PI / 2; troof.scale.set(2 * TZ, RIDGE - HV, TX1 - TX0 + 0.6); troof.position.set(TXC, HV, 0); roofs.add(troof);
  const aroof = new THREE.Mesh(new THREE.ConeGeometry(NW + 0.3, RIDGE - HV, 12, 1, false, 0, Math.PI), roofMat); aroof.position.set(X1, (HV + RIDGE) / 2, 0); roofs.add(aroof);
  roofs.children.forEach(m => (m.castShadow = m.receiveShadow = true));
  const trans = new THREE.Group(); upper.add(trans);
  const twin = [];
  for (const s of [1, -1]) {
    kit.box(trans, [TX1 - TX0, HV, TZ - NW], 0, [TXC, 0, s * (TZ + NW) / 2], { material: stoneM });
    for (const x of [TX0 - 0.15, TX1 + 0.15]) twin.push({ p: [x, 22, s * 15], s: [0.3, 12, 4] });
    for (const dx of [-1, 1]) kit.box(trans, [1.6, HV + 4, 1.6], 0, [TXC + dx * 6.4, 0, s * TZ], { material: pinM });
    kit.box(trans, [8, 9, 0.6], 0x3a2a22, [TXC, 0, s * (TZ + 0.1)]);
  }
  instBoxes(trans, glassM, twin, false);
  // west front
  const front = new THREE.Group(); upper.add(front);
  const FX = -62;
  kit.box(front, [12, 43, 40], 0, [-56, 0, 0], { material: stoneM });
  for (const [z, w, h] of [[0, 7, 11], [-12.5, 5.5, 9.5], [12.5, 5.5, 9.5]]) {
    kit.box(front, [0.8, h, w], 0x3a2a22, [FX - 0.1, 0, z]);
    const tri = new THREE.Mesh(new THREE.ConeGeometry(w * 0.62, 3.2, 4), stone2M); tri.rotation.y = Math.PI / 4; tri.scale.set(0.2, 1, 1); tri.position.set(FX - 0.2, h + 1.6, z); front.add(tri);
  }
  const kings = [];
  for (let z = -18; z <= 18; z += 1.6) kings.push({ p: [FX - 0.4, 19.3, z], s: [0.6, 2.4, 0.9] });
  instBoxes(front, stone2M, kings);
  kit.box(front, [0.9, 0.5, 40], 0, [FX - 0.3, 17.8, 0], { material: pinM }); kit.box(front, [0.9, 0.5, 40], 0, [FX - 0.3, 21, 0], { material: pinM });
  const wrose = new THREE.Mesh(new THREE.CircleGeometry(4.85, 28), M(0x26386a, { emissive: 0x1a3a8a, emissiveIntensity: 0.5 })); wrose.rotation.y = -Math.PI / 2; wrose.position.set(FX - 0.15, 28, 0); front.add(wrose);
  const wring = new THREE.Mesh(new THREE.TorusGeometry(4.85, 0.4, 6, 28), pinM); wring.rotation.y = -Math.PI / 2; wring.position.set(FX - 0.2, 28, 0); front.add(wring);
  const cols = [];
  for (let z = -18; z <= 18; z += 1.3) cols.push({ p: [FX - 0.4, 39, z], s: [0.35, 6, 0.35] });
  instBoxes(front, pinM, cols);
  kit.box(front, [1.2, 0.6, 40.6], 0, [FX - 0.2, 42.4, 0], { material: pinM });
  // towers (grow in S17)
  const towers = new THREE.Group(); towers.position.y = 43; upper.add(towers);
  for (const s of [1, -1]) {
    kit.box(towers, [12, 26, 12], 0, [-56, 0, s * 14], { material: stoneM });
    for (const dz of [-2.5, 2.5]) { kit.box(towers, [0.5, 15, 1.8], 0x3a2a22, [FX - 0.05, 5, s * 14 + dz]); kit.box(towers, [1.8, 15, 0.5], 0x3a2a22, [-56 + dz, 5, s * 14 + s * 6.05]); }
    for (let k = -5; k <= 5; k += 1) { kit.box(towers, [0.4, 1.6, 0.4], 0, [FX + 0.3, 26, s * 14 + k], { material: pinM }); kit.box(towers, [0.4, 1.6, 0.4], 0, [-50.3, 26, s * 14 + k], { material: pinM }); }
    kit.box(towers, [12.6, 0.5, 12.6], 0, [-56, 27.5, s * 14], { material: pinM });
  }
  // rose windows at both transept ends
  const roses = [];
  const roseCols = [0xc8323c, 0x2f5fc0, 0xe0b33a, 0x2f5fc0, 0x8a3fb0, 0x2f5fc0];
  for (const s of [1, -1]) {
    const g = new THREE.Group(); g.position.set(TXC, 22, s * (TZ + 0.35)); if (s < 0) g.rotation.y = Math.PI; upper.add(g);
    const back = new THREE.Mesh(new THREE.CircleGeometry(6.55, 40), M(0x1c2850, { emissive: 0x0a1430, emissiveIntensity: 0.6 })); g.add(back);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.55, 0.5, 6, 40), pinM); g.add(ring);
    const petals = [];
    const centre = new THREE.Mesh(new THREE.CircleGeometry(1.3, 20), M(0xf2c14e, { emissive: 0xffb020, emissiveIntensity: 0.9 })); centre.position.z = 0.05; g.add(centre); petals.push(centre);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, c = roseCols[k % 6]; const m = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), M(c, { emissive: c, emissiveIntensity: 0.8 })); m.position.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0.06); g.add(m); petals.push(m); }
    for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * Math.PI * 2, c = roseCols[(k + 2) % 6]; const m = new THREE.Mesh(new THREE.CircleGeometry(0.68, 12), M(c, { emissive: c, emissiveIntensity: 0.8 })); m.position.set(Math.cos(a) * 5.35, Math.sin(a) * 5.35, 0.06); g.add(m); petals.push(m); }
    const spokes = new THREE.Group(); g.add(spokes);
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, b = kit.box(spokes, [0.18, 4.4, 0.2], 0, [0, 0, 0.1], { material: pinM, center: true }); b.position.set(Math.cos(a) * 4.3, Math.sin(a) * 4.3, 0.1); b.rotation.z = a - Math.PI / 2; }
    const inner = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.22, 6, 28), pinM); inner.position.z = 0.1; g.add(inner);
    petals.forEach(p => (p.userData.baseScale = p.scale.clone()));
    roses.push({ g, petals, spokes, s });
  }
  const dimRod = kit.rod(scene, [TXC - 6.55, 22, TZ + 1.4], [TXC + 6.55, 22, TZ + 1.4], 0.14, 0xffd54a, { emissive: 0xffd54a, emissiveIntensity: 0.6 }); dimRod.visible = false;
  const lbl13 = kit.label(scene, '13 m', [TXC, 13.4, TZ + 1.6], 2.6, { color: '#ffd54a' }); lbl13.visible = false;
  on(t => {
    const uk = prog(t, T0(10) - 0.1, 0.9, ease.out);
    upper.visible = t >= T0(10) - 0.1;
    trans.scale.y = Math.max(0.001, uk); front.scale.y = Math.max(0.001, uk);
    roses.forEach(r => (r.g.visible = uk > 0.98));
    // towers rise in S17; hidden before
    const tk = prog(t, T0(17) + 0.3, 1.5, ease.out);
    towers.visible = tk > 0.001; towers.scale.y = Math.max(0.001, tk);
    roses.forEach(r => {
      r.petals.forEach((p, i) => kit.popScale(p, prog(t, T0(11) + 0.15 + i * 0.065, 0.3, ease.back)));
      r.spokes.visible = t >= T0(11) + 0.1;
    });
    dimRod.visible = t >= T0(11) + 2.3 && t < T0(12); if (dimRod.visible) kit.growRod(dimRod, prog(t, T0(11) + 2.3, 0.5, ease.out));
    vis(lbl13, t, T0(11) + 2.5, T0(12)); if (lbl13.visible) pop(lbl13, t, T0(11) + 2.5);
  });

  // ---------------- rain (S12-S15), gargoyle jets (S14-S15) ----------------
  const NR = 700, rr = rng(31), drops = [];
  for (let i = 0; i < NR; i++) drops.push({ x: -95 + rr() * 190, z: -60 + rr() * 120, y0: rr() * 80 });
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 2.6, 0.1), new THREE.MeshBasicMaterial({ color: 0xeef6fc, transparent: true, opacity: 0.75, depthWrite: false }), NR);
  rain.frustumCulled = false; scene.add(rain);
  const wets = [];
  const wetM = new THREE.MeshStandardMaterial({ color: 0x55606a, transparent: true, opacity: 0.45, depthWrite: false });
  for (const s of [1, -1]) for (let b = 0; b < XB.length - 1; b += 1) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1), wetM); m.position.set(XB[b] + 2 + (b % 3), 11, s * (AZ + 0.62)); if (s < 0) m.rotation.y = Math.PI; m.visible = false; scene.add(m); wets.push({ m, b }); }
  const NJ = 10, jets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 6, 5), new THREE.MeshStandardMaterial({ color: 0xa9d6f0, roughness: 0.2 }), butt.length * NJ);
  jets.frustumCulled = false; scene.add(jets);
  const dm = new THREE.Object3D();
  // Gus's gargoyle: south side, x = -26
  const gusB = butt.find(b => b.s > 0 && b.x === -26);
  scene.updateMatrixWorld(true);
  butt.forEach(b => { b.mouth = b.gar.localToWorld(V3(0, -0.5, -4.0)); b.out = b.s; });
  const tBlast = at(/^downpour/i, T0(15), T0(15) + 3.6) - 0.15;
  on(t => {
    const rOn = t >= T0(12) && t < T0(16);
    rain.visible = rOn;
    const rk = rOn ? prog(t, T0(12), 0.6) : 0;
    hemi.intensity = t < T0(19) ? 1.5 - 0.45 * rk : hemi.intensity;
    if (rOn) {
      drops.forEach((d, i) => { const y = ((d.y0 - t * 34) % 80 + 80) % 80; dm.position.set(d.x + y * 0.08, y, d.z); dm.rotation.set(0, 0, 0.08); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); });
      rain.instanceMatrix.needsUpdate = true;
    }
    wets.forEach(w => { const k = prog(t, T0(12) + 0.8 + w.b * 0.1, 1.6, ease.out); w.m.visible = rOn && k > 0.01; w.m.scale.y = Math.max(0.01, k * 10); w.m.position.y = 11 - k * 5; });
    // gargoyles pop out, then spit
    butt.forEach(b => {
      const t0 = T0(14) + 0.25 + (b.i + (b.s < 0 ? 0.5 : 0)) * 0.12;
      const k = prog(t, t0, 0.35, ease.back);
      b.gar.visible = t >= t0; b.gar.scale.setScalar(Math.max(0.001, k));
    });
    let n = 0;
    butt.forEach(b => {
      const t0 = T0(14) + 0.7 + (b.i + (b.s < 0 ? 0.5 : 0)) * 0.12;
      const isGus = b === gusB, start = isGus ? tBlast : t0, power = isGus ? 1.8 : 1;
      for (let j = 0; j < NJ; j++) {
        const tau = ((t - start) * 1.0 + j / NJ) % 1.4;
        const live = t >= start && t < T0(16) && (t - start) >= j / NJ * 0.3;
        if (live) { dm.position.set(b.mouth.x, b.mouth.y - 4.9 * tau * tau, b.mouth.z + b.out * tau * 6.5 * power); dm.scale.setScalar(power); }
        else { dm.position.set(0, -100, 0); dm.scale.setScalar(0.001); }
        dm.rotation.set(0, 0, 0); dm.updateMatrix(); jets.setMatrixAt(n++, dm.matrix);
      }
    });
    jets.instanceMatrix.needsUpdate = true; jets.visible = t >= T0(14) && t < T0(16);
  });

  // ---------------- Gus the pigeon ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const zzz = kit.bubble(scene, 'Zzz…', [0, 0, 0], 1.3); zzz.visible = false;
  const splashM = M(0xbfe3f5, { emissive: 0x6fb3d2, emissiveIntensity: 0.3 });
  const splash = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), splashM); m.visible = false; scene.add(m); return m; });
  const drip = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), splashM); m.visible = false; scene.add(m); return m; });
  const SPIRE_TOP = V3(TXC - 0.4, 94.45, 0);
  on(t => {
    let gOn = false; const gm = gusB.mouth;
    const seat = V3(gm.x, gm.y + 1.25, gm.z - 0.7);
    if (t >= T0(15) && t < T0(16)) {
      gOn = true;
      if (t < tBlast) {
        const k = prog(t, T0(15), 1.1, ease.out);
        gus.position.set(seat.x + lerp(-14, 0, k), seat.y + lerp(9, 0, k), seat.z + lerp(10, 0, k));
        gus.rotation.set(0, -Math.PI / 2 + lerp(0.6, 0, k), 0); gus.userData.flap(t, k < 0.98);
        if (k >= 0.98) { gus.position.y = seat.y - 0.05 * Math.sin(t * 2.5) ** 2; gus.rotation.z = -0.15; }
      } else {
        const u = t - tBlast;
        gus.position.set(seat.x + Math.sin(u * 3) * 0.8, seat.y + 4 * u - 6 * u * u, seat.z + 13 * u);
        gus.rotation.set(u * 9, -Math.PI / 2, u * 6); gus.userData.flap(t, true);
      }
    }
    gus.visible = gOn;
    zzz.position.set(seat.x - 0.4, seat.y + 1.6, seat.z);
    vis(zzz, t, T0(15) + 1.3, tBlast); if (zzz.visible) pop(zzz, t, T0(15) + 1.3);
    splash.forEach((m, i) => { const u = t - tBlast; m.visible = u > 0 && u < 0.9 && t < T0(16); if (m.visible) { const a = i / 14 * Math.PI * 2; m.position.set(seat.x + Math.cos(a) * u * 4, seat.y + Math.sin(a) * u * 3 + 2 * u - 5 * u * u, seat.z + 2 + u * 6); } });
    // final: Gus lands on the spire tip, still dripping
    if (t >= T0(20) + 0.1) {
      const k = prog(t, T0(20) + 0.1, 1.3, ease.out);
      gus.visible = true; gus.rotation.set(0, lerp(1.8, 0.9, k) + (k > 0.98 ? Math.sin(t * 2) * 0.15 : 0), 0);
      gus.position.set(SPIRE_TOP.x + lerp(26, -0.2, k), SPIRE_TOP.y + 1.05 + lerp(14, 0, k), SPIRE_TOP.z + lerp(22, 0, k)); gus.userData.flap(t, k < 0.98);
      drip.forEach((m, i) => { const u = ((t * 0.9 + i / 6) % 1); m.visible = k > 0.9; m.position.set(gus.position.x - 0.2 + (i % 3) * 0.2, gus.position.y + 0.4 - u * 3, gus.position.z + (i % 2 - 0.5) * 0.4); });
    } else drip.forEach(m => (m.visible = false));
  });

  // ---------------- the forest: oak roof frame (S16), spire (S17), fire + rebuild (S18) ----------------
  const trussSegs = [];
  for (let x = X0 + 0.8; x < X1; x += 1.6) {
    const a = V3(x, HV + 0.3, -NW), b = V3(x, HV + 0.3, NW), c = V3(x, RIDGE - 0.4, 0);
    trussSegs.push({ a, b, w: 0.35 }, { a, b: c, w: 0.35 }, { a: b, b: c, w: 0.35 }, { a: V3(x, HV + 0.3, 0), b: c, w: 0.3 }, { a: V3(x, 38, -3.6), b: V3(x, 38, 3.6), w: 0.25 });
  }
  for (const z of [0, -3.6, 3.6]) trussSegs.push({ a: V3(X0, z ? 38 : RIDGE - 0.4, z), b: V3(X1, z ? 38 : RIDGE - 0.4, z), w: 0.3 });
  const oakM = M(OAK), charM = M(0x2a211c);
  const truss = instSegs(scene, oakM, trussSegs, false); truss.visible = false;
  const truss2 = instSegs(scene, M(0xd9a86a), trussSegs, false); truss2.visible = false;
  const nTr = trussSegs.length;
  const lblOak = kit.label(scene, 'UP TO 1,000 OAKS', [-14, 52, 0], 4.2, { color: '#ffd54a' }); lblOak.visible = false;
  // spire
  const spire = new THREE.Group(); spire.position.set(TXC, RIDGE - 1, 0); scene.add(spire);
  const spireM = new THREE.MeshStandardMaterial({ color: 0x6c7a87, roughness: 0.55, metalness: 0.2, emissive: 0xff5a10, emissiveIntensity: 0 });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.6, 9, 8), spireM); drum.position.y = 4.5; spire.add(drum);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(3.1, 43, 8), spireM); cone.position.y = 9 + 21.5; spire.add(cone);
  [drum, cone].forEach(m => (m.castShadow = true));
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; const st = kit.box(spire, [0.7, 1.9, 0.7], 0x5f9c86, [Math.cos(a) * 4.6, -0.5 - (k % 2) * 1.5, Math.sin(a) * 4.6]); }
  const rooster = new THREE.Group(); rooster.position.set(-0.4, 52, 0); spire.add(rooster);
  kit.box(rooster, [0.12, 1.6, 0.12], 0x8f7a3a, [0, -0.4, 0]); kit.box(rooster, [0.9, 0.7, 0.3], 0xd9a63a, [0, 1.1, 0], { metalness: 0.6, roughness: 0.3 });
  const lbl69 = kit.label(scene, '69 m', [-56, 76, 0], 8, { color: '#ffd54a' }); lbl69.visible = false;
  const lbl96 = kit.label(scene, '96 m', [TXC + 16, 90, 0], 9, { color: '#ffd54a' }); lbl96.visible = false;
  // fire
  const flameM = M(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 1.8 }), flameM2 = M(0xffd34a, { emissive: 0xffc020, emissiveIntensity: 1.8 });
  const flames = [];
  for (let k = 0; k < 16; k++) { const x = X0 + 4 + k * 6; const g = new THREE.Group(); g.position.set(x, RIDGE - 3, (k % 3 - 1) * 2); scene.add(g); const a = new THREE.Mesh(new THREE.ConeGeometry(2.4, 9, 6), flameM); a.position.y = 4.5; g.add(a); const b = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5.5, 6), flameM2); b.position.y = 3; g.add(b); g.visible = false; flames.push(g); }
  const smokeM = new THREE.MeshStandardMaterial({ color: 0x5b5753, transparent: true, opacity: 0.55, depthWrite: false });
  const smoke = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + (i % 3), 0), smokeM); m.visible = false; scene.add(m); return m; });
  const lbl2019 = kit.label(scene, '2019', [TXC, 68, 0], 10, { color: '#ff8a4a' }); lbl2019.visible = false;
  const lbl2024 = kit.label(scene, 'REOPENED 2024', [TXC, 68, 0], 8, { color: '#ffd54a' }); lbl2024.visible = false;
  on(t => {
    const T16 = T0(16), T18 = T0(18);
    roofs.visible = t >= T0(10) - 0.1;
    roofs.scale.y = Math.max(0.001, prog(t, T0(10) - 0.1, 0.9, ease.out));
    // x-ray
    const xr = t >= T16 && t < T0(17) ? prog(t, T16 + 0.1, 0.5) * (1 - prog(t, T0(17) - 0.4, 0.4)) : 0;
    let op = 1 - 0.82 * xr;
    // fire: roof burns away then returns
    const fireK = prog(t, T18, 1.0), gone = prog(t, T18 + 1.7, 0.6), back = prog(t, T18 + 4.0, 0.6);
    if (t >= T18) op = Math.max(0, 1 - gone) * (t < T18 + 4.0 ? 1 : 0) + back;
    roofMat.opacity = clamp(op); roofMat.depthWrite = roofMat.opacity > 0.95;
    roofs.visible = roofs.visible && roofMat.opacity > 0.01;
    const burning = t >= T18 && t < T18 + 3.6;
    roofMat.emissiveIntensity = burning ? fireK * (0.7 + 0.3 * Math.sin(t * 17)) * (1 - prog(t, T18 + 3.0, 0.5)) : 0;
    // oak frame
    const gk = prog(t, T16 + 0.4, 3.0, ease.linear);
    truss.visible = (t >= T16 + 0.4 && t < T0(17)) || (t >= T18 + 1.5 && t < T18 + 2.9);
    truss.count = t < T18 ? Math.max(1, Math.round(gk * nTr)) : nTr;
    truss.material = t >= T18 ? charM : oakM;
    const rk = prog(t, T18 + 2.9, 1.3, ease.linear);
    truss2.visible = t >= T18 + 2.9 && t < T18 + 4.6; truss2.count = Math.max(1, Math.round(rk * nTr));
    vis(lblOak, t, T16 + 1.6, T0(17)); if (lblOak.visible) pop(lblOak, t, T16 + 1.6);
    // spire: grows in S17, falls in S18, regrows
    const sk = prog(t, T0(17) + 2.6, 1.4, ease.out), fall = prog(t, T18 + 1.2, 0.9, ease.in), regrow = prog(t, T18 + 4.1, 1.0, ease.out);
    let sy = t < T18 ? sk : (t < T18 + 2.2 ? 1 : regrow);
    spire.visible = sy > 0.001 && !(t >= T18 + 2.1 && t < T18 + 4.1);
    spire.scale.y = Math.max(0.001, sy);
    spire.rotation.z = t >= T18 && t < T18 + 2.2 ? fall * 1.2 : 0; spire.position.y = RIDGE - 1 - (t >= T18 && t < T18 + 2.2 ? fall * 18 : 0);
    spireM.emissiveIntensity = burning ? 0.6 * fireK : 0;
    flames.forEach((f, i) => { f.visible = t >= T18 + 0.2 + i * 0.04 && t < T18 + 3.2; if (f.visible) { f.scale.set(1, 0.6 + 0.6 * Math.abs(Math.sin(t * 11 + i * 1.7)), 1); f.scale.multiplyScalar(prog(t, T18 + 0.2 + i * 0.04, 0.4, ease.out) * (1 - prog(t, T18 + 2.7, 0.5))); } });
    smoke.forEach((m, i) => { const u = ((t - T18) * 0.5 + i / 16) % 1; m.visible = t >= T18 + 0.3 && t < T18 + 3.4; if (m.visible) { m.position.set(X0 + 8 + (i % 8) * 11 + u * 20, RIDGE + 4 + u * 40, (i % 3 - 1) * 4 - u * 10); m.scale.setScalar(0.6 + u * 1.6); m.rotation.y = t + i; } });
    vis(lbl2019, t, T18 + 0.5, T18 + 2.8); if (lbl2019.visible) pop(lbl2019, t, T18 + 0.5);
    vis(lbl2024, t, T18 + 4.3, T0(19)); if (lbl2024.visible) pop(lbl2024, t, T18 + 4.3);
    vis(lbl69, t, T0(17) + 1.3, T0(17) + 2.7); if (lbl69.visible) pop(lbl69, t, T0(17) + 1.3);
    vis(lbl96, t, at(/^96/, T0(17), T0(17) + 4.9) - 0.1, T0(18)); if (lbl96.visible) pop(lbl96, t, at(/^96/, T0(17), T0(17) + 4.9) - 0.1);
  });

  // ---------------- finale: golden hour + title ----------------
  const title = kit.label(scene, 'NOTRE-DAME DE PARIS', [-10, 124, 0], 22); title.visible = false;
  on(t => {
    setGolden(prog(t, T0(19) - 0.2, 1.4));
    if (t >= T0(19)) hemi.intensity = 1.5 - 0.5 * prog(t, T0(19) - 0.2, 1.4);
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const gm = gusB.mouth;
  dir.add({ t0: 0, from: { pos: [-330, 6, 98], look: [-290, 3, 116] }, to: { pos: [-105, 11, 86], look: [-10, 14, 8] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 86, radius2: 64, height: 15, height2: 10, a0: -1.4, a1: -0.4, lookY: 9 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [8, 13, 50], look: [-10, 10, 16] }, to: { pos: [-8, 9, 25], look: [-10, 10, 16] }, push: 0.05, drift: 0.3 })
    .add({ t0: T0(3), from: { pos: [-52, 3.2, 2.2], look: [10, 4, 0] }, to: { pos: [-6, 5, -1.5], look: [40, 6, -1] }, push: 0, drift: 0.12 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 100, radius2: 78, height: 72, height2: 52, a0: -0.7, a1: 0.15, lookY: 18 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [-44, 64, 24], look: [-18, 20, 0] }, to: { pos: [-14, 58, 20], look: [-2, 18, 0] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(6), from: { pos: [-64, 30, 34], look: [-18, 25, 0] }, to: { pos: [-72, 40, -32], look: [-14, 22, 0] }, drift: 0.3 })
    .add({ t0: T0(8), from: { pos: [-75, 44, 62], look: [-40, 20, 8] }, to: { pos: [42, 34, 56], look: [30, 20, 4] }, ease: ease.inOut, push: 0, drift: 0.1 })
    .add({ t0: T0(10), from: { pos: [50, 34, 92], look: [12, 26, 18] }, to: { pos: [14, 22, 46], look: [TXC, 21, TZ] }, push: 0, drift: 0.15 })
    .add({ t0: T0(12), from: { pos: [54, 12, 60], look: [0, 26, 0] }, to: { pos: [26, 22, 42], look: [-10, 28, 0] }, drift: 0.3 })
    .add({ t0: T0(14), from: { pos: [-58, 26, 44], look: [-34, 20, 24] }, to: { pos: [-14, 24, 40], look: [-4, 20, 24] }, push: 0, drift: 0.15 })
    .add({ t0: T0(15), from: { pos: [gm.x + 9, gm.y + 4, gm.z + 9], look: [gm.x, gm.y + 0.6, gm.z] }, to: { pos: [gm.x + 4.5, gm.y + 2, gm.z + 6.5], look: [gm.x, gm.y + 0.8, gm.z + 1] }, push: 0, drift: 0.35 })
    .add({ t0: T0(16), from: { pos: [-82, 62, 44], look: [-22, 38, 0] }, to: { pos: [8, 56, 38], look: [18, 38, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(17), from: { pos: [-112, 16, 64], look: [-40, 46, 0] }, to: { pos: [-112, 50, 108], look: [-8, 60, 0] }, push: 0.04, drift: 0.25 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 125, radius2: 108, height: 46, height2: 58, a0: 0.25, a1: 1.05, lookY: 40 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [-10, 0, 0], radius: 215, radius2: 180, height: 24, height2: 50, a0: -1.05, a1: -0.55, lookY: 52 }, push: 0 })
    .add({ t0: T0(20), orbit: { center: [TXC - 0.4, 95, 0], radius: 12, radius2: 6.5, height: 3.2, height2: 1.2, a0: 0.25, a1: 1.35, lookY: 1.0 }, push: 0 });
  dir.punch([at(/^1163/), T0(2), at(/^banana/i, T0(7)), T0(8), at(/^15/, T0(9)), at(/^13/, T0(11)), T0(13), tBlast, at(/^1$/, T0(16)), at(/^69/, T0(17)), at(/^96/, T0(17)), at(/^2019/, T0(18)), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.6, T0(3) + 1.2, T0(7) + 1.4, T0(9) + 3.2, T0(11) + 2.5, T0(15) + 1.3, T0(16) + 1.6, T0(17) + 1.3, at(/^96/, T0(17), T0(17) + 4.9) - 0.1, T0(18) + 0.5, T0(18) + 4.3, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 10; i++) sfx.push({ t: T0(9) + 0.15 + i * 0.42, type: 'pop' });
  sfx.push({ t: T0(1) + 0.3, type: 'thud' }, { t: T0(4) + 0.2, type: 'thud' }, { t: T0(8) + 0.1, type: 'thud' }, { t: T0(10), type: 'thud' }, { t: T0(17) + 0.4, type: 'thud' }, { t: T0(18) + 1.9, type: 'thud' });
  sfx.push({ t: T0(8), type: 'ding' }, { t: T0(13), type: 'ding' }, { t: tBlast, type: 'pop' }, { t: T0(20) + 1.3, type: 'pop' }, { t: T0(19) + 0.5, type: 'ding' });

  // ---------------- framing checks ----------------
  const occ = []; [goth, aisles, upper].forEach(g => g.traverse(o => o.isMesh && !o.isInstancedMesh && occ.push(o)));
  butt.forEach(b => b.g.traverse(o => o.isMesh && occ.push(o)));
  [[[gm.x + 4.5, gm.y + 2, gm.z + 6.5], [gm.x, gm.y + 0.8, gm.z], 'S15'], [[14, 22, 46], [TXC, 22, TZ + 0.4], 'S11']].forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b)) console.error('blocked shot', n); });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
