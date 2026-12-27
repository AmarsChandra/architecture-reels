// Hanging Houses of Cuenca: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { FLOOR, BZ, WEST, terrain, houses, trees, mountains, hangingHouse, swallow, arrow, withFollow, hud, faceX, shrubs, height } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  scene.fog.near = 380; scene.fog.far = 1500;

  // ---------------- world ----------------
  terrain(scene);
  mountains(scene, 7);
  kit.water(scene, [16, 2400], [52, FLOOR + 0.45, 0]);
  kit.water(scene, [22, 2400], [WEST - 44, -67.6, 0]);
  const streaks = [], rS = rng(3);
  for (let n = 0; n < 46; n++) { const m = kit.box(scene, [0.35, 0.06, 3 + rS() * 4], 0xeaf5fb, [46 + rS() * 12, FLOOR + 0.5, 0]); m.castShadow = false; streaks.push({ m, z0: rS() * 360, v: 5 + rS() * 4 }); }
  on(t => streaks.forEach(s => (s.m.position.z = -180 + ((s.z0 + s.v * t) % 360))));

  // trees on the gorge floor and talus, poplars by the river
  const rT = rng(9), tl = [];
  for (let n = 0; n < 420; n++) {
    const z = -400 + rT() * 800, x = 24 + rT() * 62; if (Math.abs(x - 52) < 9) continue;
    tl.push([x, FLOOR, z, 1.3 + rT() * 1.2, rT() < 0.45 ? 1 : 0]);
  }
  for (let n = 0; n < 200; n++) { const z = -400 + rT() * 800, x = 115 + rT() * 200; tl.push([x, 8 + 0.02 * (x - 106), z, 1.2 + rT(), 0]); }
  trees(scene, tl);
  // shrubs on the cliff faces and talus (texture for the close shots)
  const rSh = rng(31), sl = [];
  for (let n = 0; n < 2600; n++) {
    const z = -260 + rSh() * 520, side = rSh();
    let x;
    if (side < 0.55) x = 0.6 + rSh() * 21; else if (side < 0.8) x = 86 + rSh() * 19; else x = WEST - 1 - rSh() * 17;
    if (side < 0.55 && Math.abs(z) < 62 && x < 3.5 && rSh() < 0.7) continue;
    if (Math.abs(z - BZ) < 4 && x > 40 && x < 64) continue;
    sl.push([x, height(x, z) - 0.2, z, 0.5 + rSh() * 0.9]);
  }
  shrubs(scene, sl);

  // ---------------- town ----------------
  const lanesX = [-45, -95, -150], lanesZ = [-150, BZ, 80, 150];
  const rH = rng(21), main = [], rimMid = [], rimSide = [];
  const inLane = (x, z) => lanesX.some(l => Math.abs(x - l) < 6) || lanesZ.some(l => Math.abs(z - l) < 6.5);
  for (let x = -202; x <= -18; x += 9.4) for (let z = -330; z <= 330; z += 9.1) {
    if (inLane(x, z)) continue;
    main.push([x + (rH() - 0.5), 0, z, 7.6 + rH() * 1.2, 6.5 + Math.pow(rH(), 1.6) * 9, 7.8 + rH() * 0.9]);
  }
  for (let z = -330; z <= 330; z += 9.6) {
    if (lanesZ.some(l => Math.abs(z - l) < 6.5)) continue;
    const hs = [-9.6, 0, z, 8.6, 9 + rH() * 4, 8.8];
    if (Math.abs(z) < 17) rimMid.push(hs); else if (Math.abs(z) < 62) rimSide.push(hs); else main.push(hs);
  }
  houses(scene, main);
  const gMid = houses(scene, rimMid), gSide = houses(scene, rimSide);
  // east rim houses + a long building where the footbridge lands
  const east = [], rE = rng(5);
  for (let x = 116; x < 190; x += 10) for (let z = -170; z < 40; z += 10) if (rE() < 0.5) east.push([x, 8 + 0.02 * (x - 106), z, 8, 6 + rE() * 6, 8]);
  houses(scene, east);
  kit.box(scene, [16, 16, 46], 0xe9dfcb, [120, 6, BZ + 4]);
  kit.box(scene, [17, 1, 47], 0xb85c3a, [120, 22, BZ + 4]);

  // rim railings at the lane ends
  for (const z of [80, BZ]) kit.box(scene, [0.15, 1.1, 10], 0x5a4a3a, [-0.6, 0, z]);

  // people: lane z = 80 (walk along x) and lane x = -45 (walk along z)
  const walkers = [];
  for (let n = 0; n < 34; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), lane: 'z', x0: n * 37 % 100, v: (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.2), off: ((n * 13) % 9) - 4.5 });
  for (let n = 0; n < 30; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), lane: 'x', x0: n * 53 % 300, v: (n % 2 ? 1 : -1) * (1.2 + (n % 4) * 0.25), off: ((n * 7) % 8) - 4 });
  on(t => walkers.forEach(w => {
    if (w.lane === 'z') { const x = -100 + (((w.x0 + w.v * t) % 96) + 96) % 96; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, 80 + w.off); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; }
    else { const z = -150 + (((w.x0 + w.v * t) % 300) + 300) % 300; w.p.position.set(-45 + w.off, Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, z); }
  }));
  // a delivery van crawling along lane z = 80
  const van = new THREE.Group(); scene.add(van);
  kit.box(van, [4.4, 2.2, 2], 0xf2eee3, [0, 0.4, 0]); kit.box(van, [1.4, 1.2, 1.9], 0x2d3a46, [1.6, 1.4, 0]);
  on(t => van.position.set(-110 + ((t * 4) % 90), 0, 77));

  // swallows circling in the gorge
  const birds = [], rB = rng(44);
  for (let n = 0; n < 130; n++) birds.push({ g: swallow(scene), cx: 8 + rB() * 34, cz: -70 + rB() * 140, cy: -38 + rB() * 56, r: 4 + rB() * 20, w: (rB() < 0.5 ? -1 : 1) * (0.5 + rB() * 0.6), a0: rB() * 6.3 });
  on(t => birds.forEach(b => {
    const a = b.a0 + b.w * t; b.g.position.set(b.cx + Math.cos(a) * b.r, b.cy + Math.sin(t * 1.3 + b.a0) * 2, b.cz + Math.sin(a) * b.r);
    b.g.rotation.y = -a - (b.w > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI; b.g.userData.flap(t + b.a0);
  }));

  // ---------------- the hanging houses ----------------
  const M = {
    stone: [kit.mat(0xd7c8ad, { unique: true }), kit.mat(0xcbbb9e, { unique: true }), kit.mat(0xe0d3ba, { unique: true })],
    wall: kit.mat(0xf3eee2, { unique: true }), wood: kit.mat(0x5e3f26, { unique: true }), beam: kit.mat(0x7a5232, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 0 }),
    inner: kit.mat(0xe7a25a, { unique: true, emissive: 0xe7a25a, emissiveIntensity: 0.25 }), win: kit.mat(0x3d4550, { unique: true }),
    glow: kit.mat(0x4a5360, { unique: true, emissive: 0xffc061, emissiveIntensity: 0 }),
  };
  const xrayMats = [...M.stone, M.wall, M.win, M.glow];
  const HH = [-10.8, 0, 10.8].map(z => hangingHouse(kit, scene, { z, M }));
  const row = [-54, -43.2, -32.4, -21.6, 21.6, 32.4, 43.2].map((z, n) => ({ z, h: hangingHouse(kit, scene, { z, M, up: z === 32.4 ? 4 : 2 + (n % 2), down: 3 }) }));
  row.forEach(r => (r.h.g.visible = false));
  const tall = row.find(r => r.z === 32.4).h;

  // residents leaning out of windows (S8)
  const leaners = [];
  HH.forEach((h, n) => [0, 1, 2].forEach(f => { if ((n + f) % 2) return; const p = kit.person(scene, [h.FX + 0.35, h.FH * f + 0.4, h.g.position.z + (f - 1) * 2.9], 0.9); p.visible = false; leaners.push(p); }));
  const moreRoom = kit.bubble(scene, 'More room!', [3.2, 12.4, 4], 1.5); moreRoom.visible = false;

  // ---------------- props for single beats ----------------
  // S2-S3: the "one more house"
  const pivot = new THREE.Group(); scene.add(pivot);
  const nh = new THREE.Group(); pivot.add(nh);
  kit.box(nh, [7, 8, 7], 0xe8c37e, [0, 0, 0]); kit.box(nh, [7.1, 0.9, 7.1], 0x4d5560, [0, 3.2, 0]);
  const nhRoof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3, 4).rotateY(Math.PI / 4), kit.mat(0xc0623b)); nhRoof.position.y = 9.5; nhRoof.castShadow = true; nh.add(nhRoof);
  pivot.visible = false;

  // S4: ghost of "up, then out" + arrows
  const ghostMat = kit.mat(0x8fd0ff, { unique: true, transparent: true, opacity: 0.55, emissive: 0x5fb8ff, emissiveIntensity: 0.7 });
  ghostMat.depthWrite = false;
  const ghost = new THREE.Group(); scene.add(ghost);
  const gUp = kit.box(ghost, [9, 10, 9.6], 0, [-4.5, 0, 0], { material: ghostMat });
  const gOut = kit.box(ghost, [4, 10, 9.6], 0, [2, 0, 0], { material: ghostMat });
  const gDown = kit.box(ghost, [2, 12, 9.6], 0, [1, -12, 0], { material: ghostMat });
  ghost.visible = false;
  const arUp = arrow(kit, scene, 0xff6b3d, 0.45), arOut = arrow(kit, scene, 0xff6b3d, 0.45);

  // S5: pebbles trickling down the face
  const pebbles = [], rP = rng(12);
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25 + rP() * 0.25, 0), kit.mat(0xbfa98a)); m.castShadow = true; scene.add(m); pebbles.push({ m, z: -5 + rP() * 10, ph: rP() * 1.4, y0: -1 - rP() * 12 }); }

  // S9-S10: seesaw arrows on the near house (z = 10.8, top floor)
  const NH = HH[2], nz = NH.g.position.z + 4.3, fy = NH.FH * 2;
  const arDown = arrow(kit, scene, 0xe8402f, 0.35), arLift = arrow(kit, scene, 0x3fbf6a, 0.35);
  const fulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 3), kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 }));
  fulcrum.position.set(NH.FX, fy - 1.1, nz); scene.add(fulcrum); fulcrum.visible = false;

  // S14: iron footbridge (two spans, one central pier), deck at rim level
  const bridge = new THREE.Group(); scene.add(bridge);
  const iron = kit.mat(0x8a3b2c, { unique: true }), bparts = [];
  const PX = 52, X0 = -0.5, X1 = 104.5;
  const pierStone = kit.box(bridge, [7, 30, 7], 0xcbbb9e, [PX, FLOOR - 1, BZ]);
  const pierIron = new THREE.Group(); bridge.add(pierIron);
  for (const [dx, dz] of [[-2.6, -2.2], [2.6, -2.2], [-2.6, 2.2], [2.6, 2.2]]) kit.rod(pierIron, [PX + dx, FLOOR + 29, BZ + dz], [PX + dx * 0.45, -4, BZ + dz * 0.8], 0.28, 0, { material: iron });
  for (let y = FLOOR + 33; y < -6; y += 7) {
    const k = (y - (FLOOR + 29)) / (-4 - (FLOOR + 29)), w = lerp(2.6, 1.2, k), w2 = lerp(2.6, 1.2, Math.min(1, k + 7 / 75));
    for (const dz of [-2, 2]) { kit.rod(pierIron, [PX - w, y, BZ + dz], [PX + w2, y + 7, BZ + dz], 0.13, 0, { material: iron }); kit.rod(pierIron, [PX + w, y, BZ + dz], [PX - w2, y + 7, BZ + dz], 0.13, 0, { material: iron }); }
  }
  const panel = 3.5;
  for (let x = X0; x < X1 - 0.1; x += panel) {
    const g = new THREE.Group(); bridge.add(g); g.userData.x = x;
    for (const dz of [-1.7, 1.7]) {
      kit.rod(g, [x, -4, BZ + dz], [x + panel, -4, BZ + dz], 0.16, 0, { material: iron });
      kit.rod(g, [x, -0.3, BZ + dz], [x + panel, -0.3, BZ + dz], 0.16, 0, { material: iron });
      kit.rod(g, [x, -4, BZ + dz], [x, -0.3, BZ + dz], 0.11, 0, { material: iron });
      kit.rod(g, [x, -4, BZ + dz], [x + panel, -0.3, BZ + dz], 0.09, 0, { material: iron });
      kit.rod(g, [x, -0.3, BZ + dz], [x + panel, -4, BZ + dz], 0.09, 0, { material: iron });
      kit.box(g, [panel, 0.08, 0.08], 0x5a2a20, [x + panel / 2, 0.95, BZ + dz]);
      kit.box(g, [0.08, 1.0, 0.08], 0x5a2a20, [x, 0, BZ + dz]);
    }
    kit.box(g, [panel, 0.2, 3.4], 0x9a7a55, [x + panel / 2, -0.3, BZ]);
    bparts.push(g);
  }
  bridge.visible = false;
  const bwalk = [];
  for (let n = 0; n < 12; n++) bwalk.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 9, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.2), dz: n % 2 ? 0.7 : -0.7 });

  // swallows darting past the camera during the hook
  const flock = [], rF = rng(77);
  for (let n = 0; n < 10; n++) { const g = swallow(scene); g.scale.setScalar(1.3); flock.push({ g, d: 6 + rF() * 8, v: 0.8 + rF() * 0.8, ph: n / 10, dir: n % 2 ? -1 : 1, h: -1.3 + (n / 9) * 1.8 }); }

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const GH = HH[2], gRail = { x: GH.FX + 2.3, y: GH.FH * 2 + 1.16, z: GH.g.position.z + 2.4 };
  const nope = kit.bubble(scene, 'Nope!', [GH.FX - 0.4, gRail.y + 2.6, gRail.z], 1.2); nope.visible = false;
  const next = kit.bubble(scene, 'Next?', [gRail.x + 1.1, gRail.y + 1.45, gRail.z], 0.9); next.visible = false;

  // HUD labels: [sprite, t0, t1, yFrac, hFrac]
  const L = (txt, a, b, y = 0.22, h = 0.042, o = {}) => { const s = kit.label(scene, txt, [0, 0, 0], 1, o); s.visible = false; return { s, a, b, y, h }; };
  const W = words || [];
  const at = (re, from = 0) => (W.find(w => w.s >= from && re.test(w.w)) || {}).s;
  const t14 = at(/14|fourteenth/i, T0(12)) ?? T0(12) + 2.5, t7 = at(/seven|^7/i, T0(12)) ?? T0(12) + 3.8;
  const t3 = at(/three|^3/i, T0(13)) ?? T0(13) + 0.6, t1902 = at(/1902|nineteen/i, T0(14)) ?? T0(14) + 1.3, t1996 = at(/1996|nineteen/i, T0(15)) ?? T0(15) + 0.2;
  const floorLbls = [1, 2, 3, 4, 5, 6, 7].map(n => L(`${n} FLOOR${n > 1 ? 'S' : ''}`, 0, 0, 0.3, 0.038));
  const huds = [
    L('CUENCA, SPAIN', T0(1) + 0.3, T1(1)),
    L('NO LAND LEFT', T0(3) + 1.0, T1(3), 0.22, 0.045, { color: '#ffd84a' }),
    L('UP, THEN OUT', T0(4) + 1.8, T1(4)),
    L('SHEER LIMESTONE', T0(5) + 0.6, T1(5)),
    L('ROOTED IN ROCK', T0(6) + 1.0, T1(6)),
    L('LIGHT TIMBER FRAME', T0(7) + 0.8, T1(7), 0.2, 0.038),
    L('COUNTERWEIGHT', T0(9) + 2.6, T1(9), 0.2, 0.042, { color: '#ffb347' }),
    L('BALCONIES OVER THE VOID', T0(10) + 2.0, T1(10), 0.2, 0.034),
    L('14TH CENTURY', t14, T1(12), 0.2, 0.045),
    L('3 SURVIVE', t3, T1(13), 0.2, 0.05),
    L('1902', t1902, T1(14), 0.2, 0.07),
    L('WORLD HERITAGE', t1996, T1(15), 0.18, 0.042),
    L('1996', t1996 + 0.4, T1(15), 0.27, 0.05),
    L('HANGING HOUSES', T0(16) + 0.5, T1(16) + 0.1, 0.2, 0.05),
    L('Cuenca · Spain', T0(16) + 1.1, T1(16) + 0.1, 0.285, 0.032),
  ];
  floorLbls.forEach((l, n) => { l.a = t7 - 1.6 + n * 0.2; l.b = n < 6 ? t7 - 1.4 + n * 0.2 : T1(12); });
  huds.push(...floorLbls);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const sy = (g, k) => { g.visible = k > 0.002; g.scale.set(1, Math.max(0.002, k), 1); };
  const setHouse = (h, st) => {      // st: {course, frame, infill, beam, bal} each 0..1 progress
    h.courses.forEach((c, k) => { const kk = clamp(st.course * h.down - (h.down - 1 - k)); c.visible = kk > 0.01; c.scale.set(1, Math.max(0.01, kk), 1); });
    h.floors.forEach((f, k) => {
      const fk = clamp(st.frame * h.up - k); f.frame.visible = fk > 0.01; f.frame.scale.set(1, Math.max(0.01, fk), 1);
      const ik = clamp(st.infill * h.up - k); f.infill.visible = ik > 0.01; f.infill.scale.set(1, Math.max(0.01, ease.back(ik)), 1);
    });
    h.beams.forEach((b, k) => { const bk = clamp(st.beam * h.up - k * 0.5); b.visible = bk > 0.01; b.position.x = lerp(-4.6, 0, ease.out(bk)); });
    h.balconies.forEach((b, k) => { const bk = clamp(st.bal * h.up - k * 0.6); b.visible = bk > 0.01; b.scale.set(Math.max(0.01, ease.out(bk)), 1, 1); });
    h.roof.visible = st.infill > 0.98; h.roof.scale.setScalar(h.roof.visible ? 1 : 0.01);
  };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));

    // rim houses: the middle plots give way to the hanging houses from S4; the side plots swap with the old row in S12-S13
    gMid.visible = t < T0(4);
    const sideK = t < T0(12) ? 1 : t < T0(13) + 1.0 ? 0 : prog(t, T0(13) + 1.0, 0.6, ease.back);
    sy(gSide, sideK);

    // S2-S3 the extra house
    pivot.visible = t >= T0(2) && t < T0(4);
    if (pivot.visible) {
      if (t < T0(3)) {
        const u = (t - T0(2)) / D(2), pts = [[-95, 48, 70], [-62, 24, 58], [-36, 24, 46], [-16, 22, 44], [-8, 16, 42]];
        const seg = Math.min(3.999, u * 4), i = Math.floor(seg), f = seg - i, A = pts[i], B = pts[i + 1];
        pivot.position.set(0, 0, 0); pivot.rotation.z = 0;
        nh.position.set(lerp(A[0], B[0], f), lerp(A[1], B[1], f) + Math.sin(f * Math.PI) * 7, lerp(A[2], B[2], f));
        nh.rotation.y = Math.sin(t * 3) * 0.3;
      } else {
        const k = prog(t, T0(3), 1.0, ease.out);
        pivot.position.set(0, 0, 42); nh.rotation.y = 0;
        nh.position.set(lerp(-8, -1.2, k), lerp(16, 0, prog(t, T0(3), 0.5, ease.in)), 0);
        pivot.rotation.z = t > T0(3) + 1.0 ? -0.05 - 0.07 * Math.abs(Math.sin((t - T0(3) - 1.0) * 4.2)) - 0.04 * prog(t, T0(3) + 2.5, 1.5) : 0;
      }
    }

    // S4 ghost + arrows
    const gOn = t >= T0(4) && t < T0(5);
    ghost.visible = gOn;
    const ku = prog(t, T0(4) + 0.5, 0.9, ease.out), ko = prog(t, T0(4) + 1.6, 0.9, ease.out);
    gUp.scale.y = Math.max(0.01, ku); gOut.scale.y = Math.max(0.01, ko); gOut.scale.x = Math.max(0.01, ko); gOut.position.x = lerp(0.5, 2, ko);
    gDown.scale.y = Math.max(0.01, ko); gDown.visible = ko > 0.02;
    ghostMat.opacity = 0.5 + 0.1 * Math.sin(t * 6);
    arUp.userData.set([-12, 0.5, 0], [-12, 15, 0], gOn ? prog(t, T0(4) + 0.4, 0.7) : 0);
    arOut.userData.set([-2, 12.5, 0], [12, 12.5, 0], gOn ? prog(t, T0(4) + 1.5, 0.7) : 0);

    // S5 pebbles
    pebbles.forEach(p => {
      const on5 = t >= T0(5) && t < T0(6); p.m.visible = on5; if (!on5) return;
      const u = ((t - T0(5) + p.ph) % 1.4) / 1.4, y = p.y0 - 46 * u * u;
      p.m.position.set(faceX(y) + 0.6 + u * 1.5, y, p.z); p.m.rotation.set(t * 5, t * 3, 0);
    });

    // the three houses: build in S6-S10
    const st = {
      course: prog(t, T0(6) + 0.3, D(6) - 0.6, ease.linear),
      frame: prog(t, T0(7) + 0.1, D(7) * 0.55, ease.linear),
      infill: prog(t, T0(7) + D(7) * 0.4, D(7) * 0.55, ease.linear),
      beam: prog(t, T0(9) + 0.4, 1.8, ease.linear),
      bal: prog(t, T0(10) + 0.5, D(10) - 1.2, ease.linear),
    };
    HH.forEach(h => { h.g.visible = t >= T0(6); setHouse(h, st); });
    // inner walls drop onto the beam tails (S9), visible while x-rayed
    const xr = t >= T0(9) ? prog(t, T0(9), 0.5) * (1 - prog(t, T0(10) + 2.6, 0.8)) : 0;
    HH.forEach(h => h.inner.forEach((w, k) => { w.visible = xr > 0.05; w.position.y = h.FH * k + 2.5 * (1 - prog(t, T0(9) + 2.2 + k * 0.25, 0.5, ease.in)); }));
    xrayMats.forEach(m => { if (m.transparent !== xr > 0) m.needsUpdate = true; m.transparent = xr > 0; m.opacity = 1 - 0.82 * xr; m.depthWrite = xr < 0.5; });
    M.beam.emissiveIntensity = 0.6 * xr;
    arDown.userData.set([-5.3, fy + 7.5, nz], [-5.3, fy + 3.3, nz], t >= T0(10) && t < T1(10) ? prog(t, T0(10) + 0.3, 0.5) : 0);
    arLift.userData.set([5.4, fy - 4.2, nz], [5.4, fy - 0.6, nz], t >= T0(10) && t < T1(10) ? prog(t, T0(10) + 0.8, 0.5) : 0);
    fulcrum.visible = t >= T0(10) && t < T0(10) + 2.9;

    // S8 residents + bubble
    leaners.forEach((p, n) => { vis(p, t, T0(8) + 0.2 + n * 0.25, T0(9)); if (p.visible) { pop(p, t, T0(8) + 0.2 + n * 0.25); p.position.x = HH[0].FX + 0.35 + 0.25 * Math.sin(t * 5 + n); } });
    vis(moreRoom, t, T0(8) + 1.0, T0(9)); if (moreRoom.visible) pop(moreRoom, t, T0(8) + 1.0);

    // S12-S13 the old row: rises along the rim, then most of it is lost
    row.forEach((r, n) => {
      const a = T0(12) + 0.2 + Math.abs(r.z) / 60 * 1.2, k = prog(t, a, 0.7, ease.back) * (1 - prog(t, T0(13) + 0.6 + n * 0.08, 0.5, ease.in));
      r.h.g.visible = t >= a && k > 0.01; if (r.h.g.visible) { r.h.g.scale.set(1, Math.max(0.01, k), 1); setHouse(r.h, { course: 1, frame: 1, infill: 1, beam: 1, bal: 1 }); }
    });
    M.glow.emissiveIntensity = t >= T0(13) ? 1.4 * prog(t, T0(13) + 1.6, 0.8) : 0;

    // S14 bridge
    bridge.visible = t >= T0(14);
    sy(pierStone, prog(t, T0(14) + 0.1, 0.6, ease.out)); pierStone.position.y = FLOOR - 1 + 15 * pierStone.scale.y;
    sy(pierIron, prog(t, T0(14) + 0.5, 0.7, ease.out)); pierIron.position.y = (FLOOR + 29) * (1 - pierIron.scale.y);
    bparts.forEach(g => { const k = prog(t, T0(14) + 0.8 + (g.userData.x / 105) * 2.4, 0.35, ease.back); g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); });
    bwalk.forEach(w => { w.p.visible = t >= T0(14) + 3.2; const x = 2 + (((w.x0 + w.v * t) % 100) + 100) % 100; w.p.position.set(x, -0.2, BZ + w.dz); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });

    // Gus: gag in S11, final perch from S17
    let gOnS = false;
    if (t >= T0(11) - 0.2 && t < T0(12)) {
      gOnS = true; const u = t - T0(11);
      gus.scale.setScalar(1);
      if (u < 1.0) { const k = ease.out(clamp((u + 0.2) / 1.2)); gus.position.set(lerp(18, gRail.x, k), lerp(16, gRail.y, k), lerp(26, gRail.z, k)); gus.rotation.set(0, -0.4, 0); gus.userData.flap(t, k < 0.97); }
      else if (u < 2.6) { const k = prog(t, T0(11) + 1.0, 0.6); gus.position.set(gRail.x, gRail.y, gRail.z); gus.rotation.set(0, -0.4, -0.55 * k + Math.sin(u * 16) * 0.12 * k); gus.userData.flap(t, u > 2.0); }
      else { const k = prog(t, T0(11) + 2.6, 0.7, ease.out); gus.position.set(lerp(gRail.x, GH.FX + 0.45, k), lerp(gRail.y, GH.FH * 2 + 0.16, Math.min(1, k * 1.4)) + Math.sin(k * Math.PI) * 0.8, gRail.z); gus.rotation.set(0, -0.4, 0.25 * k);
        gus.position.x += k > 0.98 ? Math.sin(t * 40) * 0.04 : 0; gus.scale.set(1 - 0.12 * k, 1, 1); gus.userData.flap(t, k < 0.6); }
    } else if (t >= T0(17) - 0.05) {
      gOnS = true; gus.scale.setScalar(1);
      const k = prog(t, T0(17) - 0.05, 0.9, ease.out);
      gus.position.set(lerp(gRail.x + 5, gRail.x, k), lerp(gRail.y + 3, gRail.y, k), gRail.z); gus.rotation.set(0, -0.55 + Math.sin(t * 2.2) * 0.12 * (k > 0.98), 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOnS;
    vis(nope, t, T0(11) + 3.0, T0(12)); if (nope.visible) pop(nope, t, T0(11) + 3.0);
    vis(next, t, T0(17) + 0.9, 1e9); if (next.visible) pop(next, t, T0(17) + 0.9);

    // camera now, so HUD labels can be placed in screen space
    dir.apply(t);
    flock.forEach(f => {
      f.g.visible = t < 3.3; if (!f.g.visible) return;
      camera.updateMatrixWorld(); const fw = new THREE.Vector3(); camera.getWorldDirection(fw);
      const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const u = ((t * f.v + f.ph) % 1);
      f.g.position.copy(camera.position).addScaledVector(fw, f.d).addScaledVector(r, lerp(-1, 1, u) * f.d * 0.75 * f.dir).addScaledVector(up, f.h * f.d + Math.sin(t * 7 + f.ph * 9) * 0.3);
      f.g.lookAt(camera.position.clone().addScaledVector(r, f.dir * 100)); f.g.rotateY(-Math.PI / 2); f.g.userData.flap(t * 1.3 + f.ph * 5);
    });
    huds.forEach(l => {
      l.s.visible = t >= l.a && t < l.b; if (!l.s.visible) return;
      const k = hud(camera, l.s, l.y, l.h), p = prog(t, l.a, 0.4, ease.back);
      l.s.scale.copy(l.s.userData.baseScale).multiplyScalar(k * Math.max(0.001, p));
    });
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { drift: 0.4 }));
  const nzc = NH.g.position.z;
  dir.follow(0, t => {
      if (t < 3.0) {                       // fast low skim over the packed roofs, looking down
        const k = t / 3.0, x = lerp(-165, -18, k), z = lerp(112, 58, k), y = 25.5 + Math.sin(t * 3.1) * 0.8;
        return { pos: [x, y, z], look: [x + 15, y - 17, z - 8 + Math.sin(t * 2.2) * 4] };
      }
      const k = clamp((t - 3.0) / (T0(1) - 3.0)), x = lerp(-18, 26, k), z = lerp(58, 34, k), y = lerp(25.5, -6, ease.in(k));
      return { pos: [x, y, z], look: [x + lerp(15, 22, k), y - lerp(17, 32, k), z - lerp(8, 45, k)] };
    })
    .add({ t0: T0(1), from: { pos: [-86, 2.0, 80.5], look: [-50, 2.6, 80] }, to: { pos: [-30, 2.2, 80.5], look: [8, 0, 80] }, push: 0, drift: 0.05 })
    .add({ t0: T0(2), from: { pos: [-128, 58, 128], look: [-48, 14, 50] }, to: { pos: [-84, 42, 98], look: [-30, 12, 46] } })
    .add({ t0: T0(3), orbit: { center: [0, 0, 42], radius: 28, radius2: 15, height: -12, height2: -2, a0: 1.25, a1: 0.35, lookY: 3 }, push: 0, drift: 0 })
    .add({ t0: T0(4), orbit: { center: [-1, 0, 0], radius: 36, radius2: 21, height: 3, height2: 8, a0: 0.55, a1: 1.35, lookY: 3 }, push: 0, drift: 0 })
    .add({ t0: T0(5), from: { pos: [13, -36, 19], look: [0.5, -22, 0] }, to: { pos: [5, -7, 8], look: [0.5, -8, 0] }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(6), from: { pos: [21, -28, 27], look: [0, -16, 0] }, to: { pos: [12, 6, 14], look: [0, -1, 0] }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 32, radius2: 17, height: 5, height2: 10, a0: 0.75, a1: 1.95, lookY: 5 }, push: 0, drift: 0 })
    .add({ t0: T0(9), orbit: { center: [-1.5, 0, nzc - 1], radius: 25, radius2: 15, height: 10, height2: 6, a0: 0.95, a1: 0.3, lookY: 4.5 }, push: 0, drift: 0 })
    .add({ t0: T0(10), from: { pos: [19, -15, nzc + 19], look: [3, 3, nzc - 4] }, to: { pos: [10, -5, nzc + 8], look: [3, 4.5, nzc - 4] }, push: 0.04, drift: 0.55 })
    .add({ t0: T0(11), orbit: { center: [gRail.x - 0.5, gRail.y, gRail.z], radius: 9, radius2: 6.5, height: 1.9, height2: 2.4, a0: 1.3, a1: 0.45, lookY: 1.4 }, push: 0, drift: 0 })
    .add({ t0: T0(12), from: { pos: [72, 4, 92], look: [0, 3, 40] }, to: { pos: [62, 10, -8], look: [0, 4, 8] }, push: 0, drift: 0.1 })
    .add({ t0: T0(13), from: { pos: [56, 6, 52], look: [0, 3, 0] }, to: { pos: [24, 5, 13], look: [0, 3, 0] }, drift: 0.6 })
    .add({ t0: T0(14), from: { pos: [96, -60, 0], look: [48, -24, -70] }, to: { pos: [70, -12, -40], look: [45, -8, -70] }, drift: 0.5 })
    .add({ t0: T0(15), from: { pos: [70, 12, 54], look: [-40, -10, -10] }, to: { pos: [130, 95, 120], look: [-60, -10, -20] }, push: 0, drift: 0.15 })
    .add({ t0: T0(16), from: { pos: [50, 2, -54], look: [0, 4, 0] }, to: { pos: [22, 7, -24], look: [0, 4, 2] }, push: 0, drift: 0.35 })
    .follow(T0(17), (t, u) => {
      const k = ease.cruise(u), a = lerp(-0.2, 0.65, k), d = lerp(10.2, 8.6, k);
      return { pos: [gRail.x + Math.sin(a) * d, gRail.y + lerp(3.7, 3.3, k), gRail.z + Math.cos(a) * d], look: [gRail.x + 0.3, gRail.y + 0.6 + 2.8, gRail.z] };
    });
  dir.punch([T0(3) + 1.0, T0(4), T0(9) + 2.6, t14, t7, t3, t1902, t1996, T0(16) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.filter(l => l.a > 0 && !floorLbls.includes(l)).forEach(l => sfx.push({ t: l.a, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.5, type: 'thud' }, { t: T0(9) + 2.3, type: 'thud' }, { t: T0(11) + 3.0, type: 'pop' }, { t: T0(13) + 1.6, type: 'ding' }, { t: T0(14) + 3.2, type: 'ding' }, { t: T0(17) + 0.9, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
