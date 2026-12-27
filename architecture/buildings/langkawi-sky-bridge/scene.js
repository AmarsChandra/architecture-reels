// Langkawi Sky Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { XE, PEAK_A, PEAK_B, PEAK_TOP, PAD, TIP, deckP, deckT, deckN, height, terrain, forest, withFollow, setRod, unitRod, gondola, helicopter, mixer, craneTruck } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.3 && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  scene.fog.near = 320; scene.fog.far = 1100;

  // ---------------- world ----------------
  kit.water(scene, [6000, 6000], [0, -330, 0]);
  terrain(scene);

  // cable car line: base station on the lower slope -> top station on peak A
  const ROPE_A = V(-420, height(-420, 40) + 12, 40), ROPE_B = V(-82, 21, -4);
  const ropeDir = ROPE_B.clone().sub(ROPE_A).normalize();
  const ropeSide = V(-ropeDir.z, 0, ropeDir.x).normalize();
  const ropeAt = (k, side = 0) => ROPE_A.clone().lerp(ROPE_B, k).addScaledVector(ropeSide, side);
  const distToRopeXZ = (x, z) => {
    const ax = ROPE_A.x, az = ROPE_A.z, bx = ROPE_B.x - ax, bz = ROPE_B.z - az;
    const k = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz));
    return Math.hypot(x - ax - bx * k, z - az - bz * k);
  };
  // road for the trucks (dead-ends at the foot of the slope)
  const ROAD0 = V(-520, 0, 175), ROAD1 = V(-452, 0, 92);
  const distToSeg = (x, z, A, B) => { const bx = B.x - A.x, bz = B.z - A.z, k = clamp(((x - A.x) * bx + (z - A.z) * bz) / (bx * bx + bz * bz)); return Math.hypot(x - A.x - bx * k, z - A.z - bz * k); };
  const distToDeck = (x, z) => { let m = 1e9; for (let u = 0; u <= 1.001; u += 0.02) { const p = deckP(u); m = Math.min(m, Math.hypot(x - p.x, z - p.z)); } return m; };
  const HELI = V(-470, 0, 150);

  // rainforest
  const rT = rng(31), trees = [];
  for (let x = -520; x <= 520; x += 6.5) for (let z = -420; z <= 520; z += 6.5) {
    const px = x + (rT() - 0.5) * 5, pz = z + (rT() - 0.5) * 5, r = Math.hypot(px, pz);
    if (r > 560 && rT() < 0.6) continue;
    const y = height(px, pz), gx = height(px + 2, pz) - height(px - 2, pz), gz = height(px, pz + 2) - height(px, pz - 2);
    if (Math.hypot(gx, gz) / 4 > 2.6) continue;
    if (Math.hypot(px - PEAK_A[0], pz - PEAK_A[1]) < 20 || Math.hypot(px - PEAK_B[0], pz - PEAK_B[1]) < 16) continue;
    if (Math.hypot(px - PAD[0], pz - PAD[2]) < 15) continue;
    if (distToRopeXZ(px, pz) < 12) continue;
    if (distToSeg(px, pz, ROAD0, ROAD1) < 9 || Math.hypot(px - HELI.x, pz - HELI.z) < 26) continue;
    if (y > -24 && distToDeck(px, pz) < 16) continue;
    const s = 2.0 + rT() * 1.7;
    trees.push([px, y, pz, s]);
  }
  forest(scene, trees);
  // tree lookup grid for the camera guard
  const grid = new Map(), gk = (x, z) => `${Math.floor(x / 10)},${Math.floor(z / 10)}`;
  trees.forEach(tr => { const k = gk(tr[0], tr[2]); (grid.get(k) || grid.set(k, []).get(k)).push(tr); });

  // ropes, towers, stations, gondolas
  const ropeMat = kit.mat(0x333333);
  for (const sd of [-2.5, 2.5]) kit.rod(scene, ropeAt(0, sd).toArray(), ropeAt(1, sd).toArray(), 0.12, 0, { material: ropeMat });
  for (const k of [0.3, 0.62]) {
    const p = ropeAt(k), gy = height(p.x, p.z);
    kit.box(scene, [2.2, p.y + 1.5 - gy, 2.2], 0x8e959c, [p.x, gy, p.z]);
    const arm = kit.box(scene, [1.2, 1.0, 7.5], 0x8e959c, [p.x, p.y + 0.6, p.z]); arm.rotation.y = Math.atan2(ropeDir.x, ropeDir.z);
  }
  const station = (pos, rotY) => {
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY; scene.add(g);
    kit.box(g, [16, 14, 12], 0xf1ede4, [0, -6, 0]);
    kit.box(g, [16.2, 2.2, 12.2], 0x2d3a46, [0, 4.4, 0], { roughness: 0.3 });
    kit.box(g, [18, 1, 14], 0xc8553d, [0, 8, 0]);
    return g;
  };
  station(V(-91, 13, -4), Math.atan2(-ropeDir.z, ropeDir.x));
  station(V(ROPE_A.x - 8, ROPE_A.y - 6, ROPE_A.z), Math.atan2(-ropeDir.z, ropeDir.x));
  const topCrowd = kit.crowd(scene, 14, [-88, 2, -76, 8], PEAK_TOP, 4);
  const yawRope = Math.atan2(-ropeDir.z, ropeDir.x);
  const gondolas = [];
  const GC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1];
  for (let n = 0; n < 12; n++) { const g = gondola(kit, scene, GC[n % GC.length]); g.rotation.y = yawRope; gondolas.push({ g, k0: n / 12, side: n % 2 ? 2.5 : -2.5 }); }
  const hero = gondola(kit, scene, 0xe86a5c); hero.rotation.y = yawRope;
  const heroK = t => t < T0(1) ? lerp(0.74, 0.93, t / T0(1)) : lerp(0.93, 0.995, prog(t, T0(1), 3, ease.out));

  // ---------------- S1: trucks on the dead-end road ----------------
  const truckA = mixer(kit, scene), truckB = craneTruck(kit, scene);
  const roadDir = ROAD1.clone().sub(ROAD0).setY(0).normalize(), roadYaw = Math.atan2(-roadDir.z, roadDir.x);
  for (let k = 0; k <= 1.001; k += 0.04) {
    const p = ROAD0.clone().lerp(ROAD1, k); const b = kit.box(scene, [8, 0.6, 7], 0x6b6258, [p.x, height(p.x, p.z) - 0.4, p.z]); b.rotation.y = roadYaw;
  }
  const barrier = kit.box(scene, [0.5, 1.4, 7], 0xd33f2f, [ROAD1.x + roadDir.x * 4, height(ROAD1.x, ROAD1.z), ROAD1.z + roadDir.z * 4]); barrier.rotation.y = roadYaw;
  const roadPos = k => { const p = ROAD0.clone().lerp(ROAD1, k); p.y = height(p.x, p.z); return p; };
  const lbl660 = kit.label(scene, '660 m UP', [0, 0, 0], 1); lbl660.visible = false;
  const lblNoRoad = kit.label(scene, '✕ NO ROAD UP', [0, 0, 0], 4.2, { color: '#ff5a3c', stroke: '#ffffff' }); lblNoRoad.visible = false;

  // ---------------- S2-S4: straight bridge on piers ----------------
  const piers = [];
  for (const x of [-40, -20, 0, 20, 40]) { const gy = height(x, 0); const m = kit.box(scene, [3.2, -1.2 - gy, 3.2], P.concrete, [x, gy, 0]); m.userData.gy = gy; piers.push(m); }
  const straightDeck = new THREE.Group(); scene.add(straightDeck);
  kit.box(straightDeck, [124, 1.2, 3.4], 0xc9c3b8, [0, -1.2, 0]);
  for (const s of [-1.6, 1.6]) kit.box(straightDeck, [124, 1.0, 0.15], 0xe9e5dc, [0, 0, s]);
  const dimLine = kit.rod(scene, [4, height(0, 0), 4], [4, -1.2, 4], 0.25, 0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.6 });
  const lbl100 = kit.label(scene, '≈ 100 m', [9, -40, 6], 4.2);
  const warnPier = kit.label(scene, '!', [0, -8, 3], 6, { color: '#ff4a2e', stroke: '#ffffff' });
  [dimLine, lbl100, warnPier].forEach(o => (o.visible = false));

  // ---------------- S5-S6: suspension option ----------------
  const susp = new THREE.Group(); scene.add(susp);
  const TX = 64, TH = 26;
  for (const s of [-1, 1]) for (const zz of [-2, 2]) kit.box(susp, [1.4, TH + 2, 1.4], 0x8e959c, [s * TX, -2, zz]);
  const sag = x => 3 + (TH - 3) * (x / TX) ** 2;
  for (const zz of [-2, 2]) {
    for (let x = -TX; x < TX; x += 8) kit.rod(susp, [x, sag(x), zz], [x + 8, sag(x + 8), zz], 0.35, 0x8e959c);
    for (let x = -TX + 8; x < TX; x += 8) kit.rod(susp, [x, 0, zz], [x, sag(x), zz], 0.08, 0x8e959c);
    for (const s of [-1, 1]) kit.rod(susp, [s * TX, TH, zz], [s * 100, 6, zz * 2], 0.35, 0x8e959c);
  }
  susp.visible = false;
  const anchors = [-1, 1].map(s => { const g = kit.box(scene, [26, 16, 22], 0xa9a196, [s * 102, 0, 0]); g.userData.s = s; g.visible = false; return g; });
  const lblNoRoom = kit.label(scene, 'NO ROOM!', [0, 0, 0], 5, { color: '#ff5a3c', stroke: '#ffffff' }); lblNoRoom.visible = false;

  // ---------------- S7-S9: pad, pylon, cables, ghost deck ----------------
  const pad = kit.box(scene, [12, 2.5, 12], P.concrete, [PAD[0], PAD[1] - 2, PAD[2]]); pad.visible = false;
  const PYL = 81.5, pylon = new THREE.Group(); pylon.position.set(...PAD); scene.add(pylon);
  const pylMat = kit.mat(0xeef0f2, { roughness: 0.5, metalness: 0.2 });
  const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.7, PYL, 10).translate(0, PYL / 2, 0), pylMat); pm.castShadow = true; pylon.add(pm);
  kit.box(pylon, [2.6, 2.2, 2.6], 0xd9d4cb, [0, PYL - 1.2, 0]);
  const qFinal = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...TIP).sub(V(...PAD)).normalize());
  const qFlat = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(1, 0.12, -0.15).normalize());
  pylon.visible = false;
  const lbl82 = kit.label(scene, '82 m', [0, 0, 0], 7); lbl82.visible = false;

  const HU = [0.2, 0.4, 0.6, 0.8];
  const hangs = HU.flatMap(u => [-2.1, 2.1].map(s => deckP(u).addScaledVector(deckN(u), s).setY(-0.4)));
  const cableMat = kit.mat(0x30343a, { unique: true, emissive: P.cable, emissiveIntensity: 0 });
  const cables = hangs.map(h => { const m = unitRod(kit, scene, 0.18, 0, { material: cableMat }); m.visible = false; m.userData.h = h; return m; });
  const lbl8 = kit.label(scene, '8 CABLES', [0, 0, 0], 7); lbl8.visible = false;

  // deck: 5 segments of 25 m, each built from short pieces along the curve
  const NSEG = 5, PER = 8;
  const floorMat = kit.mat(0x9a8f80), glassMat = kit.mat(0x9fd3ee, { unique: true, transparent: true, opacity: 0.28, roughness: 0.1 });
  const segs = [];
  for (let k = 0; k < NSEG; k++) {
    const g = new THREE.Group(), uc = (k + 0.5) / NSEG, C = deckP(uc); g.position.copy(C); scene.add(g);
    const floors = [];
    for (let j = 0; j < PER; j++) {
      const u0 = (k + j / PER) / NSEG, u1 = (k + (j + 1) / PER) / NSEG, um = (u0 + u1) / 2;
      const p = deckP(um).sub(C), len = deckP(u0).distanceTo(deckP(u1)) + 0.05, tg = deckT(um), yaw = Math.atan2(-tg.z, tg.x);
      const piece = new THREE.Group(); piece.position.copy(p); piece.rotation.y = yaw; g.add(piece);
      const f = kit.box(piece, [len, 0.22, 1.9], 0, [0, -0.22, 0], { material: floorMat }); floors.push(f);
      for (const s of [-1, 1]) {
        kit.box(piece, [len, 0.6, 0.22], 0x6d747b, [0, -0.85, s * 1.0]);
        kit.box(piece, [0.08, 1.1, 0.08], 0x6d747b, [-len / 2, 0, s * 1.0]);
        kit.box(piece, [len, 0.09, 0.09], 0x6d747b, [0, 1.08, s * 1.0]);
        kit.box(piece, [len, 0.05, 0.05], 0x6d747b, [0, 0.55, s * 1.0]);
      }
      if (HU.some(h => Math.abs(h - um) < 0.5 / (NSEG * PER))) kit.box(piece, [0.35, 0.35, 4.6], 0x6d747b, [0, -0.6, 0]);
    }
    segs.push({ g, C, floors, k });
  }
  for (const s of [-1, 1]) { const e = deckP(s < 0 ? 0 : 1); kit.box(scene, [6, 0.5, 6], 0x9a8f80, [e.x + s * 2.5, -0.7, e.z]); kit.box(scene, [1, 6, 1], 0x6d747b, [e.x + s * 2.5, -6.5, e.z]); }
  const ghost = new THREE.Group(); scene.add(ghost);
  const ghostMat = kit.mat(0x7fd0ff, { unique: true, transparent: true, opacity: 0.45, emissive: 0x3aa0ff, emissiveIntensity: 0.5 });
  for (let j = 0; j < 40; j++) {
    const u0 = j / 40, u1 = (j + 1) / 40, um = (u0 + u1) / 2, p = deckP(um), tg = deckT(um);
    const b = kit.box(ghost, [deckP(u0).distanceTo(deckP(u1)) + 0.05, 0.4, 2.0], 0, [p.x, -0.4, p.z], { material: ghostMat }); b.rotation.y = Math.atan2(-tg.z, tg.x);
  }
  ghost.visible = false;

  // ---------------- S10-S13: helicopter delivery ----------------
  const padY = Math.max(...[-14, 0, 14].flatMap(dx => [-14, 0, 14].map(dz => height(HELI.x + dx, HELI.z + dz)))) + 0.3;
  kit.box(scene, [34, 22, 30], 0xb8b2a6, [HELI.x, padY - 22, HELI.z]);
  const yard = new THREE.Group(); scene.add(yard);   // pieces waiting at the foot of the mountain
  const yardPieces = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); g.position.set(HELI.x - 10 + n * 6.5, padY, HELI.z + 8); yard.add(g);
    kit.box(g, [12, 0.5, 2], 0x9a8f80, [0, 0.6, 0]); kit.box(g, [12, 0.6, 0.22], 0x6d747b, [0, 0, 1]); kit.box(g, [12, 0.6, 0.22], 0x6d747b, [0, 0, -1]);
    g.rotation.y = Math.PI / 2; yardPieces.push(g);
  }
  const yardCrew = kit.crowd(scene, 8, [HELI.x - 12, HELI.z - 6, HELI.x + 12, HELI.z + 14], padY, 12);
  const heli = helicopter(kit, scene);
  const sling = unitRod(kit, scene, 0.1, 0x222222); sling.visible = false;
  const SEG_C = segs[2];
  const segStart = V(HELI.x + 9, padY + 0.8, HELI.z - 4);
  const heliPath = new THREE.CatmullRomCurve3([V(HELI.x + 9, padY + 14, HELI.z - 4), V(-330, -70, 120), V(-200, 10, 80), V(-110, 58, 40), V(-30, 60, 16), SEG_C.C.clone().setY(52)]);
  const workers = [];
  for (let n = 0; n < 6; n++) { const u = [0.12, 0.2, 0.3, 0.68, 0.76, 0.86][n]; const p = deckP(u).addScaledVector(deckN(u), n % 2 ? 0.5 : -0.5); const w = kit.person(scene, p.toArray()); w.userData.u = u; w.visible = false; workers.push(w); }
  const lbl12 = kit.label(scene, '12 MONTHS', [0, 12, 12], 5.5); lbl12.visible = false;

  // ---------------- S15-S19: walkers, Gus, glass, titles ----------------
  const walkers = [];
  const rW = rng(9);
  for (let n = 0; n < 34; n++) { const w = kit.person(scene, [0, 0, 0]); w.visible = false; walkers.push({ w, u0: rW(), v: (rW() < 0.5 ? -1 : 1) * (0.009 + rW() * 0.006), off: (rW() - 0.5) * 1.2 }); }
  const lbl125 = kit.label(scene, '125 m', [0, 9, 16], 1); lbl125.visible = false;
  const gus = kit.pigeon(scene, 1.8); gus.visible = false;
  const bubIdea = kit.bubble(scene, 'My idea.', [0, 0, 0], 2.6); bubIdea.visible = false;
  const glassFans = [];
  for (let n = 0; n < 7; n++) { const u = 0.43 + n * 0.022; const p = deckP(u).addScaledVector(deckN(u), (n % 2 ? 0.45 : -0.45)); const w = kit.person(scene, p.toArray()); w.visible = false; glassFans.push(w); }
  const title = kit.label(scene, 'LANGKAWI SKY BRIDGE', [0, 0, 0], 1, {}); title.visible = false;
  const sub = kit.label(scene, 'Malaysia · 2005', [0, 0, 0], 1, {}); sub.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.7); bubNext.visible = false;
  const GUS_U = 0.3;
  const gusRail = deckP(GUS_U).addScaledVector(deckN(GUS_U), 1.0).setY(1.13);

  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    if (t < T0(2)) focusSun(t < T0(1) ? -200 : -440, t < T0(1) ? 20 : 110);
    else if (t >= T0(10) && t < T0(12)) focusSun(HELI.x, HELI.z);
    else if (t >= T0(12) && t < T0(12) + 2.4) focusSun(-250, 80);
    else focusSun(0, 5);

    // cable car
    gondolas.forEach(o => { const k = ((o.k0 + t * 0.012) % 1); const p = ropeAt(k, o.side); o.g.position.copy(p); o.g.visible = k > 0.02 && k < 0.98 && Math.abs(k - heroK(t)) > 0.04; });
    hero.position.copy(ropeAt(heroK(t), 2.5)); hero.rotation.z = Math.sin(t * 2.2) * 0.03;
    topCrowd.forEach((p, n) => (p.position.y = PEAK_TOP + Math.abs(Math.sin(t * 7 + n)) * 0.12));

    const n660 = at(/^660/) ?? 1.8;
    vis(lbl660, t, n660, T0(1)); lbl660.userData.popK = lbl660.visible ? prog(t, n660, 0.45, ease.back) : 0;
    // S1 trucks crawl to the end of the road
    const kT = 0.25 + 0.75 * prog(t, T0(1) - 0.2, 3.6, ease.out);
    const pa = roadPos(Math.min(1, kT)), pb = roadPos(Math.max(0, kT - 0.16));
    truckA.position.copy(pa).addScaledVector(V(roadDir.z, 0, -roadDir.x), -1.8); truckA.rotation.y = roadYaw;
    truckB.position.copy(pb).addScaledVector(V(roadDir.z, 0, -roadDir.x), 1.8); truckB.rotation.y = roadYaw;
    truckA.userData.drum.rotation.x = t * 3;
    truckB.userData.boom.rotation.z = 0.15 + 0.25 * prog(t, T0(1) + 3.2, 1.5) * Math.abs(Math.sin(t * 2.5));
    lblNoRoad.position.copy(ROAD1).setY(height(ROAD1.x, ROAD1.z) + 9); lblNoRoad.userData.home = lblNoRoad.position.clone();
    vis(lblNoRoad, t, T0(1) + 3.4, T0(2)); if (lblNoRoad.visible) pop(lblNoRoad, t, T0(1) + 3.4);

    // S2 piers rise, deck slams; S3-S4 warning + 100 m; S5 they go
    const pierOn = t >= T0(2) && t < T0(5) + 0.6;
    piers.forEach((m, n) => { const g = prog(t, T0(2) + 0.1 + n * 0.18, 0.9, ease.out) * (1 - prog(t, T0(5), 0.6, ease.in)); m.visible = pierOn && g > 0.01; m.scale.y = Math.max(0.01, g); m.position.y = m.userData.gy + (m.geometry.parameters.height * m.scale.y) / 2; });
    const slam = prog(t, T0(2) + 1.3, 0.5, ease.in);
    straightDeck.visible = t >= T0(2) + 1.3 && t < T0(7);
    straightDeck.position.y = t < T0(5) ? 40 * (1 - slam) : 1.2 * prog(t, T0(5), 0.6);
    vis(warnPier, t, T0(3), T0(4)); if (warnPier.visible) pop(warnPier, t, T0(3));
    const n100 = at(/^100/, T0(4)) ?? T0(4) + 1.5;
    vis(dimLine, t, T0(4), T0(5)); if (dimLine.visible) kit.growRod(dimLine, prog(t, T0(4), 1.2, ease.out));
    vis(lbl100, t, n100, T0(5)); if (lbl100.visible) pop(lbl100, t, n100);

    // S5-S6 suspension towers + anchors
    susp.visible = t >= T0(5) && t < T0(7); if (susp.visible) susp.scale.y = Math.max(0.01, prog(t, T0(5), 0.9, ease.out));
    anchors.forEach((a, n) => {
      const ta = T0(6) + 0.5 + n * 0.7, k = prog(t, ta, 0.55, ease.in);
      a.visible = t >= ta && t < T0(7);
      const gy = height(a.userData.s * 102, 0);
      a.position.y = gy - 3 + 60 * (1 - k);
      a.rotation.z = t > ta + 0.55 ? -a.userData.s * Math.max(0, Math.sin((t - ta - 0.55) * 5)) * 0.07 * (1 + 0.6 * prog(t, ta + 2, 2)) : 0;
      if (t > ta + 0.55) a.position.x = a.userData.s * (102 + 2.5 * prog(t, ta + 1.8, 2.2));
    });
    lblNoRoom.position.set(102, height(102, 0) + 20, 0); lblNoRoom.userData.home = lblNoRoom.position.clone();
    vis(lblNoRoom, t, T0(6) + 2.6, T0(7)); if (lblNoRoom.visible) pop(lblNoRoom, t, T0(6) + 2.6);

    // S7-S8 pad + pylon tipping up
    pad.visible = t >= T0(7); if (t < T0(7) + 0.6) kit.popScale(pad, prog(t, T0(7), 0.5, ease.back));
    pylon.visible = t >= T0(7) + 0.3;
    const tip = prog(t, T0(8) + 0.4, 3.2, ease.inOut);
    pylon.quaternion.copy(qFlat).slerp(qFinal, tip);
    if (t >= T0(7) + 0.3 && t < T0(8) + 0.4) kit.popScale(pylon, prog(t, T0(7) + 0.3, 0.6, ease.back)); else if (pylon.visible) pylon.scale.setScalar(1);
    const n82 = at(/^82/, T0(8)) ?? T0(8) + 2;
    lbl82.position.set(TIP[0] + 9, TIP[1] - 30, TIP[2] - 4); lbl82.userData.home = lbl82.position.clone();
    vis(lbl82, t, n82, T0(9)); if (lbl82.visible) pop(lbl82, t, n82);

    // S9 cables + ghost deck
    const tipW = V(...TIP);
    cables.forEach((c, n) => {
      const g = prog(t, T0(9) + 0.2 + n * 0.12, 0.7, ease.out);
      c.visible = t >= T0(9) + 0.2 + n * 0.12;
      if (c.visible) setRod(c, tipW, tipW.clone().lerp(c.userData.h, g));
    });
    cableMat.emissiveIntensity = 1.4 * Math.max(0, Math.sin(clamp((t - (T0(9) + 2.0)) / 0.7) * Math.PI));
    ghost.visible = t >= T0(9) && t < T0(12); if (ghost.visible) ghost.position.y = -8 * (1 - prog(t, T0(9) + 0.8, 1.6, ease.out));
    const n8 = at(/^eight/i, T0(9)) ?? T0(9) + 0.8;
    lbl8.position.set(26, 16, 12); lbl8.userData.home = lbl8.position.clone();
    vis(lbl8, t, n8, T0(10)); if (lbl8.visible) pop(lbl8, t, n8);

    // S10-S13 segments: yard -> helicopter -> bridge
    yard.visible = t >= T0(10) && t < T0(12) + 1.2;
    yardCrew.forEach((p, n) => { p.visible = yard.visible; p.position.x = HELI.x - 12 + ((n * 5 + t * 1.6) % 24); });
    segs.forEach(s => { s.g.visible = t >= T0(12) && (s !== SEG_C); s.g.position.copy(s.C); s.g.rotation.set(0, 0, 0); });
    heli.visible = t >= T0(10) && t < T0(14);
    const rotorSpin = t < T0(11) ? 0.4 : 0.4 + 40 * prog(t, T0(11), 1.0, ease.in);
    heli.userData.rotor.rotation.y = t < T0(11) ? (t - T0(10)) * 0.4 : (t - T0(11)) * rotorSpin; heli.userData.tail.rotation.z = t * 30;
    let hp, segP;
    if (t < T0(12)) {
      hp = V(HELI.x + 9, padY + 3.6, HELI.z - 4); segP = segStart.clone(); heli.rotation.set(0, 0.4, 0);
    } else if (t < T0(13)) {
      const k = prog(t, T0(12), D(12) + 0.1, ease.inOut);
      hp = heliPath.getPointAt(k);
      const tg = heliPath.getTangentAt(Math.min(0.99, k));
      heli.rotation.set(0, Math.atan2(-tg.z, tg.x), -0.18 * Math.sin(Math.PI * k));
      const swing = Math.sin(t * 2.4) * 1.2 * (1 - k);
      segP = hp.clone().add(V(swing, -14 * prog(t, T0(12), 0.8, ease.out) - 0.8, 0));
      if (k < 0.08) segP.lerp(segStart, 1 - k / 0.08);
    } else {
      const k = prog(t, T0(13), 2.4, ease.inOut), away = prog(t, T0(13) + 2.4, 1.6, ease.in);
      const top = SEG_C.C.clone().setY(52 - 14.8);
      segP = top.lerp(SEG_C.C, k);
      hp = segP.clone().add(V(0, 14.8, 0)); hp.add(V(30 * away, 25 * away, -10 * away));
      heli.rotation.set(0, 0, 0.12 * away);
    }
    heli.position.copy(hp);
    SEG_C.g.visible = t >= T0(10) && (t >= T0(12) || true);
    if (t < T0(10)) SEG_C.g.visible = false;
    SEG_C.g.position.copy(segP);
    SEG_C.g.rotation.set(0, t < T0(13) ? 0.3 * Math.sin(t * 0.9) * (t >= T0(12) ? 1 : 0) + (t < T0(12) ? Math.PI / 2 : 0) : 0, 0);
    const holdSling = t >= T0(12) && t < T0(13) + 2.4;
    sling.visible = holdSling; if (holdSling) setRod(sling, segP, hp.clone().add(V(0, -1.5, 0)));
    workers.forEach((w, n) => { w.visible = t >= T0(13) && t < T0(15); const u = w.userData.u + Math.sin(t * 1.3 + n) * 0.004; w.position.copy(deckP(u).addScaledVector(deckN(u), n % 2 ? 0.5 : -0.5)); w.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; });
    const n12 = at(/^12/, T0(13)) ?? T0(13) + 2.5;
    lbl12.position.set(0, 14, 10); lbl12.userData.home = lbl12.position.clone();
    vis(lbl12, t, n12, T0(14)); if (lbl12.visible) pop(lbl12, t, n12);

    // walkers on the finished deck
    walkers.forEach((o, n) => {
      const u = ((o.u0 + o.v * t) % 1 + 1) % 1, uu = 0.03 + 0.94 * u;
      o.w.visible = t >= T0(14) && !(t >= T0(17) && t < T0(18) && uu > 0.4 && uu < 0.62);
      o.w.position.copy(deckP(uu).addScaledVector(deckN(uu), o.off)); o.w.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.08;
    });
    const n125 = at(/^125/, T0(15)) ?? T0(15) + 2.5;
    vis(lbl125, t, n125, T0(16)); lbl125.userData.popK = lbl125.visible ? prog(t, n125, 0.45, ease.back) : 0;

    // S17 glass panels in the middle segment
    SEG_C.floors.forEach((f, j) => { f.material = t >= T0(17) + 0.3 + j * 0.12 ? glassMat : floorMat; });
    glassFans.forEach((w, n) => { w.visible = t >= T0(17) && t < T0(18); w.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.12; });

    // Gus: pylon tip (S16), handrail (S19)
    gus.visible = false;
    if (t >= T0(16) && t < T0(17)) {
      gus.visible = true; const k = prog(t, T0(16), 1.5, ease.out);
      gus.position.set(TIP[0] + lerp(-26, 0, k), TIP[1] + 1.2 + lerp(14, 0, k), TIP[2] + lerp(16, 0, k));
      gus.rotation.y = 0.9 + (k > 0.98 ? Math.sin(t * 3) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
      gus.rotation.z = k > 0.98 ? 0.15 + Math.sin(t * 6) * 0.04 : 0;     // chest out
    } else if (t >= T0(19)) {
      gus.visible = true; const k = prog(t, T0(19), 0.9, ease.out);
      gus.position.copy(gusRail).addScaledVector(deckT(GUS_U), lerp(4, 0, k)).add(V(0, lerp(3, 0, k), 0));
      gus.rotation.set(0, Math.atan2(-deckT(GUS_U).z, deckT(GUS_U).x) + Math.PI + Math.sin(t * 2.5) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    bubIdea.userData.home = V(TIP[0] + 0.8, TIP[1] + 4.6, TIP[2] + 0.5);
    vis(bubIdea, t, T0(16) + 2.0, T0(17)); if (bubIdea.visible) pop(bubIdea, t, T0(16) + 2.0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const tipW = V(...TIP), mid = deckP(0.5);
  const canopy = (x, z) => Math.max(height(x, z), height(x + 8, z), height(x - 8, z), height(x, z + 8), height(x, z - 8)) + 17;
  // S0 hook: skim the canopy up the cable-car line, gondola just ahead, then lift to reveal the gap
  const fwdR = ropeDir.clone().setY(0).normalize();
  dir.follow(0, (t, u) => {
    const g = hero.position.clone().add(V(0, -5, 0));
    const a = lerp(-0.25, 1.75, u), R = lerp(12, 10, u);
    const pos = g.clone().addScaledVector(fwdR, -Math.cos(a) * R).addScaledVector(ropeSide, -Math.sin(a) * R).add(V(0, lerp(4.5, 2.5, u), 0));
    const look = g.clone().add(V(0, -1.5, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S1: down at the road end, trucks crawl up, gondolas overhead, mountain behind
  dir.follow(T0(1), (t, u) => {
    const kT = 0.25 + 0.75 * prog(t, T0(1) - 0.2, 3.6, ease.out);
    const a = roadPos(Math.max(0, kT - 0.42 + 0.1 * u)).addScaledVector(V(roadDir.z, 0, -roadDir.x), 4).add(V(0, 6.5 + 3 * u, 0));
    const look = roadPos(1).add(V(0, 5 + 12 * ease.smooth(u), 0)).addScaledVector(roadDir, 20);
    return { pos: a.toArray(), look: look.toArray() };
  });
  // S2 piers + straight deck
  dir.add({ t0: T0(2), from: { pos: [70, -20, 120], look: [0, -30, 0] }, to: { pos: [30, -8, 88], look: [0, -18, 0] }, drift: 0.25 });
  // S3-S4: from the deck down a pier to the jungle floor
  dir.follow(T0(3), (t, u) => {
    const k = ease.cruise(u);
    return { pos: [lerp(10, 18, k), lerp(4, -58, k), lerp(16, 26, k)], look: [lerp(0, -4, k), lerp(-6, -78, k), lerp(0, 2, k)] };
  });
  // S5 suspension option: wide arc
  dir.add({ t0: T0(5), orbit: { center: [0, -2, 0], radius: 105, radius2: 80, height: 14, height2: 24, a0: 0.75, a1: 0.05, lookY: 6 }, push: 0 });
  // S6 anchors on the tiny summit of peak B
  dir.add({ t0: T0(6), orbit: { center: [102, 6, 0], radius: 50, radius2: 32, height: 22, height2: 12, a0: 1.25, a1: -0.15, lookY: 4 }, push: 0 });
  // S7-S8: push to the pad, then rise with the pylon
  dir.follow(T0(7), (t, u) => {
    const k = ease.cruise(u);
    const pos = V(lerp(30, 52, k), lerp(-42, 0, k), lerp(72, 96, k));
    const look = V(lerp(0, 0, k), lerp(-52, -12, k), lerp(-10, -2, k));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S9 cables + ghost deck
  dir.add({ t0: T0(9), from: { pos: [-58, 26, 82], look: [0, 4, 8] }, to: { pos: [-18, 14, 60], look: [0, 6, 8] }, drift: 0.3 });
  // S10-S11 the yard at the foot of the mountain, helicopter waiting
  dir.follow(T0(10), (t, u) => {
    const k = ease.cruise(u);
    const pos = V(HELI.x + lerp(-26, 6, k), padY + lerp(4, 6, k), HELI.z + lerp(30, 22, k));
    const look = V(HELI.x + lerp(0, 9, k), padY + lerp(2, 5, k), HELI.z + lerp(4, -4, k));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S12 fly with the helicopter up the mountain
  dir.follow(T0(12), (t, u) => {
    const h = heli.position, k = prog(t, T0(12), D(12) + 0.1, ease.inOut), tg = heliPath.getTangentAt(Math.min(0.99, k)).setY(0).normalize();
    const side = V(-tg.z, 0, tg.x);
    const pos = h.clone().addScaledVector(side, -30).addScaledVector(tg, -10).add(V(0, -4, 0));
    pos.y = Math.max(pos.y, canopy(pos.x, pos.z));
    return { pos: pos.toArray(), look: h.clone().add(V(0, -9, 0)).toArray() };
  });
  // S13 segment lowered into the gap
  dir.add({ t0: T0(13), orbit: { center: [mid.x, 4, mid.z], radius: 58, radius2: 40, height: 22, height2: 10, a0: 0.75, a1: 0.05, lookY: 4 }, push: 0 });
  // S14-S15 under the deck, then up beside the walkers
  dir.follow(T0(14), (t, u) => {
    const uu = lerp(0.12, 0.62, u), up = prog(t, T0(15) - 0.2, 1.4, ease.inOut);
    const p = deckP(uu), n = deckN(uu);
    const pos = p.clone().addScaledVector(n, lerp(2.5, 7.5, up)).add(V(0, lerp(-6, 2.6, up), 0));
    const look = deckP(Math.min(1, uu + 0.1)).add(V(0, lerp(-1, 0.6, up), 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S16 Gus on the pylon tip
  dir.add({ t0: T0(16), orbit: { center: TIP, radius: 17, radius2: 9, height: 4, height2: 2.2, a0: 1.9, a1: 0.9, lookY: 1.6 }, push: 0 });
  // S17 look down through the glass
  dir.follow(T0(17), (t, u) => {
    const uu = lerp(0.43, 0.555, u), p = deckP(uu);
    const k = ease.cruise(u);
    const pos = p.clone().addScaledVector(deckN(uu), lerp(3.4, 1.2, k)).add(V(0, lerp(9.5, 4.6, k), 0));
    const look = deckP(uu + lerp(0.06, 0.035, k)).addScaledVector(deckN(uu), lerp(-1.5, 0.6, k)).add(V(0, -6, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S18 golden-hour hero
  dir.add({ t0: T0(18), from: { pos: [-78, 24, 100], look: [0, 0, 6] }, to: { pos: [-36, 8, 58], look: [0, 3, 6] }, push: 0, drift: 0.4 });
  // S19 move in alongside Gus on the handrail; he sits low in frame (≈ 70% height)
  dir.follow(T0(19), (t, u) => {
    const k = ease.cruise(u), tg = deckT(GUS_U), n = deckN(GUS_U);
    const pos = gusRail.clone().addScaledVector(n, lerp(10, 7.5, k)).addScaledVector(tg, lerp(-4.5, -1, k)).add(V(0, lerp(6.5, 5.4, k), 0));
    const g = gusRail.clone().add(V(0, 1.0, 0));
    const dv = g.clone().sub(pos).normalize(), ax = dv.clone().cross(V(0, 1, 0)).normalize();
    dv.applyAxisAngle(ax, 0.3);
    const look = pos.clone().addScaledVector(dv, 10);
    return { pos: pos.toArray(), look: look.toArray() };
  });

  // punches on the punchlines and numbers
  dir.punch([T0(3), T0(7), T0(11), T0(14), at(/^660/), at(/^100/, T0(4)), at(/^82/, T0(8)), at(/^eight/i, T0(9)), at(/^12/, T0(13)), at(/^125/, T0(15)), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- post-camera: HUD titles, caption-band guard, camera collision log ----------------
  const fwd = new THREE.Vector3(), upV = new THREE.Vector3(), rightV = new THREE.Vector3();
  const hud = (o, fy, hFrac) => {     // place sprite at screen height fraction fy (0 top), hFrac of frame height
    const d = 20, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.getWorldDirection(fwd); upV.setFromMatrixColumn(camera.matrixWorld, 1);
    o.position.copy(camera.position).addScaledVector(fwd, d).addScaledVector(upV, (1 - 2 * fy) * half);
    const b = o.userData.hudBase || (o.userData.hudBase = o.scale.x / o.scale.y);
    const h = 2 * half * hFrac * (o.userData.popK ?? 1); o.scale.set(Math.max(1e-3, h * b), Math.max(1e-3, h), 1);
  };
  const BAND = 0.2;   // NDC half-height kept clear (42-58% of frame plus margin)
  const v = new THREE.Vector3();
  const collide = new Set();
  dir.post.push(t => {
    // titles
    const tk = t < T0(18) + 0.5 ? 0 : prog(t, T0(18) + 0.5, 0.45, ease.back), sk = t < T0(18) + 1.0 ? 0 : prog(t, T0(18) + 1.0, 0.45, ease.back);
    title.visible = tk > 0.001 && t < T0(19); sub.visible = sk > 0.001 && t < T0(19);
    title.userData.popK = tk; sub.userData.popK = sk;
    if (lbl660.visible) hud(lbl660, 0.8, 0.15);
    if (lbl125.visible) hud(lbl125, 0.2, 0.15);
    if (title.visible) hud(title, 0.14, 0.13); if (sub.visible) hud(sub, 0.27, 0.08);
    // Next? bubble beside Gus's head (final shot)
    if (t >= T0(19) + 0.6) {
      const hpos = gus.position.clone().add(V(0, 2.1, 0));
      rightV.setFromMatrixColumn(camera.matrixWorld, 0);
      bubNext.position.copy(hpos).addScaledVector(rightV, 1.2).add(V(0, 0.2, 0)); bubNext.userData.home = bubNext.position.clone();
      bubNext.visible = true; pop(bubNext, t, T0(19) + 0.6);
    } else bubNext.visible = false;
    // keep world labels out of the caption band
    camera.getWorldDirection(fwd); upV.setFromMatrixColumn(camera.matrixWorld, 1);
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10 || o === title || o === sub || o === lbl660 || o === lbl125) return;
      if (!o.userData.home) o.userData.home = o.position.clone();
      o.position.copy(o.userData.home); o.updateMatrixWorld();
      v.copy(o.position).sub(camera.position); const d = v.dot(fwd); if (d <= 0.5) return;
      const half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const ndc = o.position.clone().project(camera);
      const hN = o.scale.y / half, bottom = ndc.y - o.center.y * hN, top = bottom + hN;
      if (o.userData.side == null) o.userData.side = (ndc.y - (o.center.y - 0.5) * hN) >= 0 ? 1 : -1;   // sticky: never flip sides
      if (o.userData.side > 0 ? bottom > BAND : top < -BAND) return;
      const dy = o.userData.side > 0 ? (BAND - bottom) : (-BAND - top);
      o.position.addScaledVector(upV, dy * half);
    });
    // camera collision log (terrain, trees, bridge, pylon)
    const c = camera.position, gh = height(c.x, c.z); let why = '';
    if (c.y < gh + 2.5) why = 'terrain';
    for (const tr of grid.get(gk(c.x, c.z)) || []) { const s = tr[3]; if (Math.hypot(c.x - tr[0], c.z - tr[2]) < 2.2 * s && c.y < tr[1] + 4.6 * s) why = 'tree'; }
    if (t >= T0(9) && distToDeck(c.x, c.z) < 2.6 && c.y > -2 && c.y < 1.6) why = 'deck';
    if (t >= T0(8)) { const A = V(...PAD), B = tipW, ab = B.clone().sub(A), kq = clamp(c.clone().sub(A).dot(ab) / ab.lengthSq()); if (A.clone().addScaledVector(ab, kq).distanceTo(c) < 3) why = 'pylon'; }
    if (t >= T0(9)) for (const cb of cables) { if (!cb.visible) continue; const A = tipW, ab = cb.userData.h.clone().sub(A), kq = clamp(c.clone().sub(A).dot(ab) / ab.lengthSq()); if (A.clone().addScaledVector(ab, kq).distanceTo(c) < 1.6) why = 'cable'; }
    if (why) { const s = Math.floor(t * 4) / 4; if (!collide.has(s)) { collide.add(s); console.error(`CAMERA IN ${why} at t=${t.toFixed(2)}`); } }
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^660/), T0(1) + 3.4, n100(), T0(6) + 2.6, at(/^82/, T0(8)), at(/^eight/i, T0(9)), at(/^12/, T0(13)), at(/^125/, T0(15)), T0(16) + 2.0, T0(18) + 0.5, T0(19) + 0.6].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.8, type: 'thud' }, { t: T0(6) + 1.05, type: 'thud' }, { t: T0(6) + 1.75, type: 'thud' }, { t: T0(8) + 3.6, type: 'thud' }, { t: T0(9) + 2.2, type: 'ding' }, { t: T0(13) + 2.4, type: 'thud' }, { t: T0(17) + 0.6, type: 'ding' });
  function n100() { return at(/^100/, T0(4)); }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  // rope clearance sanity
  let minC = 1e9; for (let k = 0; k <= 1; k += 0.01) { const p = ropeAt(k); minC = Math.min(minC, p.y - 5 - height(p.x, p.z)); }
  console.error(`langkawi: ${trees.length} trees, rope min clearance ${minC.toFixed(1)} m`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
