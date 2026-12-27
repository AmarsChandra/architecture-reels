// Meteora — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: main pillar P0 at the origin (top y = H), its "net face" points +z (th = 0); the town sits on the plain at z > 45.
// Winch tower on the +z rim, net hangs at z = netZ. Climber line th = TH_C (-x side of the front), staircase th 1.0..2.0 (+x side).
import { makePillar, buildRidge, bx, pyrRoof, gableRoof, house, church, ropeNet, ladder, textSprite } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const TH_C = -0.42;

  const M = {
    wall: kit.mat(0xefe8da), tile: kit.mat(0xb5532f), door: kit.mat(0x6b4a2e), win: kit.mat(0x2f3a44),
    stone: kit.mat(0xcdbfa6), brick: kit.mat(0xa4573a), metal: kit.mat(0x8a7a4a, { metalness: 0.5, roughness: 0.4 }),
    wood: kit.mat(0x7a5434), woodL: kit.mat(0x9a7350), rope: kit.mat(0xc9ad7a),
    netFill: kit.mat(0xb89a68, { transparent: true, opacity: 0.45 }), towerStone: kit.mat(0xd8ccb4),
  };

  // ---------------- landscape ----------------
  kit.plane(scene, [2400, 2400], 0xa9c27f, [0, 0, 0]);
  const fields = new THREE.Group(); scene.add(fields);
  const rF = rng(3);
  for (let i = 0; i < 70; i++) {
    const x = -500 + rF() * 1000, z = 60 + rF() * 420; if (Math.abs(x) < 170 && z < 175) continue;
    const m = kit.plane(fields, [30 + rF() * 50, 20 + rF() * 40], [0x9cc06e, 0xc8c07a, 0x8fb36a, 0xb7a86f][i % 4], [x, 0.03, z]); m.rotation.z = rF() * 0.6;
  }
  buildRidge(scene);
  kit.box(scene, [1400, 0.12, 7], 0x6b6f75, [0, 0.02, 44]);                       // road
  for (let x = -600; x < 600; x += 9) kit.box(scene, [4, 0.02, 0.25], 0xf2efe6, [x, 0.14, 44]);

  // pillars
  const P0 = makePillar(scene, { x: 0, z: 0, R0: 20, H: 110, taper: 0.05, seed: 1.3 });
  const H = P0.H;
  const OTHERS = [[-62, -30, 16, 125, 2.1], [58, -38, 17, 118, 3.3], [-118, 12, 14, 92, 4.2], [112, 8, 15, 100, 5.1], [-40, -100, 18, 140, 6.3],
    [42, -112, 16, 128, 7.7], [-150, -70, 17, 120, 8.1], [150, -80, 18, 135, 9.4], [0, -170, 20, 150, 10.2], [-200, 20, 13, 80, 11.5], [205, 35, 12, 75, 12.1],
    [95, -175, 17, 140, 13.3], [-100, -185, 18, 145, 14.4], [-250, -140, 22, 160, 15.5], [250, -150, 22, 155, 16.6], [-190, -230, 20, 170, 17.7], [190, -240, 20, 165, 18.8]];
  const pillars = [P0, ...OTHERS.map(([x, z, R0, h, seed]) => makePillar(scene, { x, z, R0, H: h, seed, taper: 0.07 }))];

  // net geometry: hang the net clear of the bulgiest part of the front face
  let maxR = 0; for (let y = 0; y <= H; y += 1) for (const th of [-0.2, -0.1, 0, 0.1, 0.2]) maxR = Math.max(maxR, P0.r(th, y) * Math.cos(th));
  const rimZ = P0.r(0, H), netZ = maxR + 4.2;

  // shrubs and hermit caves on the pillars
  const shrubMat = kit.mat(0x6f8f4f), caveMat = kit.mat(0x2e2a27);
  const rS = rng(31);
  const shrubGeo = new THREE.IcosahedronGeometry(1, 0);
  pillars.forEach((pl, n) => {
    for (let k = 0; k < (n === 0 ? 70 : 18); k++) {
      const th = rS() * Math.PI * 2, y = 3 + rS() * (pl.H - 6);
      if (n === 0 && Math.abs(th) < 0.28) continue;                                // keep the net lane clean
      const p = pl.at(th, y, 0.3), s = 0.7 + rS() * 1.3;
      const m = new THREE.Mesh(shrubGeo, shrubMat); m.position.copy(p); m.scale.set(s * 1.4, s * 0.8, s * 1.4); m.castShadow = true; scene.add(m);
    }
    for (let k = 0; k < (n === 0 ? 10 : 3); k++) {
      const th = rS() * Math.PI * 2, y = 15 + rS() * (pl.H - 30);
      if (n === 0 && (Math.abs(th) < 0.3 || Math.abs(th + 0.42) < 0.2)) continue;
      const p = pl.at(th, y, -0.2); const c = kit.box(scene, [2.2, 2.6, 1.2], 0, [p.x, p.y, p.z], { material: caveMat }); c.rotation.y = th;
    }
    // summit shrubs
    for (let k = 0; k < 8; k++) { const a = rS() * 6.28, d = rS() * 0.8 * pl.R0; const m = new THREE.Mesh(shrubGeo, shrubMat); m.position.set(pl.x + Math.sin(a) * d, pl.topY(Math.sin(a) * d, Math.cos(a) * d) + 0.3, pl.z + Math.cos(a) * d); m.scale.set(1.5, 0.8, 1.5); scene.add(m); if (n === 0) m.visible = false; }
  });
  // summit trees + garden on the main pillar (kept off the building footprints)
  for (const [x, z] of [[-14, -12], [-9, -14], [4, -15], [9, -13], [-17, 8], [-12, 12], [14, 10], [16, -1], [-4, 15], [-18, -3]]) { const tr = kit.tree(scene, [x, P0.topY(x, z) - 0.2, z], 1.3); }
  for (let i = 0; i < 5; i++) kit.box(scene, [5, 0.25, 0.9], 0x6f9a4a, [-6 + 0, P0.topY(-6, 9) - 0.05, 7.5 + i * 1.3]);
  // scree at the foot
  const screeMat = new THREE.MeshStandardMaterial({ color: 0x9a9184, flatShading: true, roughness: 1 });
  for (let k = 0; k < 60; k++) { const th = rS() * 6.28; const p = P0.at(th, 0, 1 + rS() * 6); const m = new THREE.Mesh(shrubGeo, screeMat); m.position.set(p.x, 0.3, p.z); m.scale.setScalar(0.8 + rS() * 1.6); m.rotation.set(rS() * 3, rS() * 3, 0); m.castShadow = true; scene.add(m); }

  // town (Kalambaka-like village) in front of the pillars
  const solids = [];                                                               // for the camera-collision check
  const town = new THREE.Group(); scene.add(town);
  const rH = rng(21);
  for (let n = 0; n < 150; n++) {
    const x = -170 + rH() * 340, z = 52 + rH() * 120;
    if (Math.abs(x + 40) < 14 && z < 100) continue;                                // a gap for the hook flight
    const w = 5 + rH() * 4, d = 4.5 + rH() * 3, h = 3 + rH() * 3.5;
    solids.push(house(town, M, [x, z], w, d, h, (rH() - 0.5) * 0.4));
  }
  const rT = rng(9);
  for (let i = 0; i < 160; i++) { const x = -220 + rT() * 440, z = 22 + rT() * 160; if (Math.abs(x + 40) < 10 && z < 100) continue; if (Math.hypot(x, z) < 30) continue; kit.tree(scene, [x, 0, z], 1.1 + rT() * 1.1); }
  for (let i = 0; i < 90; i++) { const a = rT() * 6.28, d = 26 + rT() * 30; const x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 20 && Math.abs(x) < 8) continue; if (Math.abs(Math.atan2(x, z) - TH_C) < 0.7 || Math.abs(Math.atan2(x, z) - 1.0) < 0.35) continue; solids.push(kit.tree(scene, [x, 0, z], 1.2 + rT() * 1.2)); }
  // traffic + people
  const cars = [];
  for (let n = 0; n < 16; n++) { const dirn = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), z: dirn > 0 ? 42.5 : 45.5, v: dirn * (10 + (n % 4) * 2), x0: n * 41 }); }
  on(t => cars.forEach(c => { const x = -300 + (((c.x0 + c.v * t) % 600) + 600) % 600; c.g.position.set(x, 0.1, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  const walkers = [];
  for (let n = 0; n < 50; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: 48.5 + (n % 3) * 0.7, v: (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.15), x0: n * 11.3 });
  on(t => walkers.forEach((h, n) => { const x = -150 + (((h.x0 + h.v * t) % 300) + 300) % 300; h.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, h.z); h.p.rotation.y = h.v > 0 ? Math.PI / 2 : -Math.PI / 2; }));

  // birds circling the pillars
  const birdMat = kit.mat(0x2b2f36), birds = [];
  for (let n = 0; n < 18; n++) {
    const g = new THREE.Group(); scene.add(g);
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 1.1), birdMat), wr = wl.clone(); wl.position.z = 0.55; wr.position.z = -0.55;
    const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(wl); pr.add(wr); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 0.22), birdMat), pl, pr);
    birds.push({ g, pl, pr, r: 30 + (n % 5) * 7, y: 40 + (n % 7) * 11, w: (n % 2 ? 1 : -1) * (0.3 + (n % 3) * 0.07), a0: n * 0.9 });
  }
  on(t => birds.forEach(b => { const a = b.a0 + b.w * t; b.g.position.set(Math.sin(a) * b.r, b.y + Math.sin(t * 0.8 + b.a0) * 3, Math.cos(a) * b.r); b.g.rotation.y = a + (b.w > 0 ? 0 : Math.PI); const f = Math.sin(t * 14 + b.a0) * 0.7; b.pl.rotation.x = f; b.pr.rotation.x = -f; }));

  const redMat = kit.mat(0x9b2d2d), tourMats = [0x4f8fd6, 0xe86a5c, 0xf2c14e, 0x6cc3a0, 0xffffff].map(c => kit.mat(c));
  const tinted = (mat, p = [0, 0, 0]) => { const g = kit.person(scene, p); g.children.forEach(c => (c.material = mat)); return g; };

  // ---------------- naive version: staircase up the +x side ----------------
  const NST = 120, steps = [];
  const stepGeo = new THREE.BoxGeometry(2.0, 0.5, 3.0), stepMat = kit.mat(0xa89a84);
  const stairTh = s => 1.0 + s * 1.0, stairY = s => 0.4 + s * (H - 0.4);
  for (let i = 0; i < NST; i++) {
    const s = i / (NST - 1), th = stairTh(s), p = P0.at(th, stairY(s), 1.1);
    const m = new THREE.Mesh(stepGeo, stepMat); m.position.copy(p); m.rotation.y = th; m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m);
    steps.push({ m, s, p: p.clone(), th });
  }
  const stairAt = (s, off = 1.6) => { s = clamp(s); return P0.at(stairTh(s), stairY(s) + 0.25, off); };
  const workers = [0, 1].map(() => kit.person(scene, [0, 0, 0]));
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd27a }), sparks = [];
  for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), sparkMat); m.visible = false; scene.add(m); sparks.push(m); }
  const raiders = [];
  for (let n = 0; n < 7; n++) { const p = tinted(redMat); const sp = kit.rod(p, [0.25, 0.4, 0], [0.25, 2.6, 0], 0.04, 0x6b4a2e); raiders.push({ p, n }); p.visible = false; }
  const tourists = [];
  for (let n = 0; n < 14; n++) { const p = tinted(tourMats[n % 5]); p.visible = false; tourists.push({ p, n }); }

  // ---------------- climber, pegs, ladders (front face, th = TH_C) ----------------
  const pegs = [];
  for (let y = 2; y < H - 1; y += 2.2) { const a = P0.at(TH_C, y, -0.3), b = P0.at(TH_C, y + 0.25, 0.9); const m = kit.rod(scene, a.toArray(), b.toArray(), 0.07, 0, { material: M.woodL }); m.visible = false; pegs.push({ m, y }); }
  const LADL = 6.6, ladders = [];
  for (let y0 = 0; y0 < H; y0 += LADL - 0.4) { const L = ladder(scene, M, LADL, 0.9); L.visible = false; ladders.push({ g: L, y0 }); }
  const placeLadder = (L, y) => { const p = P0.at(TH_C, y + LADL / 2, 0.75); L.position.set(p.x, y, p.z); L.rotation.set(0, TH_C, 0); };
  const climber = kit.person(scene, [0, 0, 0]);
  const hammer = new THREE.Group(); scene.add(hammer); kit.box(hammer, [0.1, 0.9, 0.1], 0x7a5434, [0, 0, 0]); kit.box(hammer, [0.45, 0.22, 0.22], 0x55595f, [0, 0.85, 0]);
  // S7 beam carrier at the foot
  const carrierL = ladder(scene, M, LADL, 0.9); carrierL.visible = false;
  const carrier = kit.person(scene, [0, 0, 0]); carrier.visible = false;
  const beam = kit.box(scene, [0.5, 0.5, 11], 0, [0, 0, 0], { material: M.woodL, center: true }); beam.visible = false;

  // ---------------- winch tower on the +z rim ----------------
  const tower = new THREE.Group(); scene.add(tower); tower.visible = false;
  const twZ0 = rimZ - 7, twZ1 = rimZ - 0.5, floorY = H + 9;
  bx(tower, [7, floorY - (H - 4), twZ1 - twZ0], M.towerStone, [0, H - 4, (twZ0 + twZ1) / 2]);
  for (let i = 0; i < 3; i++) bx(tower, [0.7, 1.1, 0.12], M.win, [-1.8 + i * 1.8, H + 5, twZ1 + 0.02]);
  const roomZ0 = twZ0, roomZ1 = netZ + 2.6, roomW = 8.4, roomCz = (roomZ0 + roomZ1) / 2;
  bx(tower, [roomW, 0.5, netZ - 1.9 - roomZ0], M.wood, [0, floorY, (roomZ0 + netZ - 1.9) / 2]);           // floor (gap = hatch)
  bx(tower, [roomW, 0.5, 0.9], M.wood, [0, floorY, netZ + 2.15]);
  for (const s of [-1, 1]) bx(tower, [0.6, 0.5, roomZ1 - roomZ0], M.wood, [s * (roomW / 2 - 0.3), floorY, roomCz]);
  for (const s of [-1, 1]) for (const z of [roomZ0 + 0.3, twZ1, roomZ1 - 0.3]) bx(tower, [0.35, 3.4, 0.35], M.wood, [s * (roomW / 2 - 0.3), floorY + 0.5, z]);
  for (const s of [-1, 1]) bx(tower, [0.15, 0.15, roomZ1 - roomZ0], M.wood, [s * (roomW / 2 - 0.3), floorY + 1.5, roomCz]);
  for (const s of [-1, 1]) { const st = kit.rod(tower, [s * 3.6, H + 2.5, twZ1 - 0.2], [s * 3.6, floorY, roomZ1 - 0.6], 0.22, 0, { material: M.wood, shadow: true }); }
  const roofH = 3.0, roofY = floorY + 3.9;
  const roof = gableRoof(tower, roomZ1 - roomZ0 + 0.4, roomW + 0.4, roofH, M.tile, [0, roofY, roomCz]); roof.rotation.y = Math.PI / 2;
  // winch drum with capstan spokes
  const drumZ = twZ0 + 2.6, drumY = floorY + 1.6;
  const winch = new THREE.Group(); winch.position.set(0, drumY, drumZ); tower.add(winch);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 4.6, 12), M.woodL); drum.rotation.z = Math.PI / 2; drum.castShadow = true; winch.add(drum);
  const ropeWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.4, 12), M.rope); ropeWrap.rotation.z = Math.PI / 2; winch.add(ropeWrap);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const sp = kit.box(winch, [0.18, 3.4, 0.18], 0, [s * 2.0, 0, 0], { material: M.wood, center: true }); sp.rotation.x = k * Math.PI / 4; }
  for (const s of [-1, 1]) bx(tower, [0.4, 1.6, 0.4], M.wood, [s * 2.6, floorY + 0.25, drumZ]);
  const pulleyY = floorY + 3.3;
  bx(tower, [roomW - 0.6, 0.35, 0.35], M.wood, [0, pulleyY + 0.2, netZ]);
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 12), M.metal); pulley.rotation.z = Math.PI / 2; pulley.position.set(0, pulleyY, netZ); tower.add(pulley);
  kit.rod(tower, [0, drumY + 0.85, drumZ], [0, pulleyY + 0.5, netZ], 0.07, 0, { material: M.rope });
  const monks = [-1, 1].map(s => { const p = kit.person(tower, [s * 3.3, floorY + 0.25, drumZ - 0.4]); return p; });
  const towerTopY = roofY + roofH;

  // ---------------- the net ----------------
  const net = ropeNet(scene, M, 2.4);
  const netRope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 6), M.rope); netRope.geometry.translate(0, -0.5, 0); scene.add(netRope);
  const loadStones = [], loadGeo = new THREE.BoxGeometry(1.1, 0.8, 0.8);
  for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(loadGeo, M.stone); m.position.set(Math.cos(k) * 0.9, -2.6 + (k % 2) * 0.8, Math.sin(k * 1.7) * 0.9); m.rotation.y = k; m.castShadow = true; net.add(m); loadStones.push(m); }
  const loadBeam = kit.box(net, [0.4, 0.4, 5.2], 0, [0.4, -1.1, 0], { material: M.woodL, center: true }); loadBeam.rotation.x = 0.35;
  const loadTiles = kit.box(net, [1.3, 0.5, 1.0], 0, [-0.8, -1.7, 0.4], { material: M.tile, center: true });
  const passenger = kit.person(net, [0.7, -2.1, 0.5], 0.95); passenger.visible = false;
  const frays = [];
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 4), M.rope); scene.add(m); m.visible = false; frays.push(m); }
  const placeNet = y => { net.position.set(0, y, netZ); netRope.position.set(0, pulleyY, netZ); netRope.scale.y = Math.max(0.1, pulleyY - y - 0.2); };

  // ---------------- summit: pile, church, cells with balconies ----------------
  const pile = [];
  for (let k = 0; k < 40; k++) {
    const x = 2 + (k % 5) * 1.3, z = 2 + Math.floor(k / 5) % 3 * 1.1, lvl = Math.floor(k / 15);
    const m = kit.box(scene, k % 5 === 4 ? [4.6, 0.4, 0.4] : [1.1, 0.8, 0.9], 0, [x, P0.topY(x, z) + lvl * 0.8, z], { material: k % 5 === 4 ? M.woodL : k % 7 === 3 ? M.tile : M.stone }); m.visible = false; pile.push(m);
  }
  const ch = church(scene, M, [-2, P0.topY(-2, -5) - 0.2, -5], 0.95, 0.2); ch.visible = false;
  const cells = [];
  const cellBlock = (x0, x1, z0, z1, side) => {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    bx(g, [x1 - x0, 12, z1 - z0], M.wall, [(x0 + x1) / 2, H - 4, (z0 + z1) / 2]);
    gableRoof(g, z1 - z0, x1 - x0, 2.2, M.tile, [(x0 + x1) / 2, H + 8, (z0 + z1) / 2]).rotation.y = Math.PI / 2;
    const n = Math.round((z1 - z0) / 2.6);
    for (let i = 0; i < n; i++) bx(g, [0.12, 1.0, 0.7], M.win, [side > 0 ? x1 + 0.02 : x0 - 0.02, H + 4.5, z0 + 1.3 + i * 2.6]);
    cells.push(g); return g;
  };
  cellBlock(7, 15.5, -9, 5, 1); cellBlock(-16, -8, -6, 4, -1);
  const balconies = [];
  const mkBalcony = (z, side, y) => {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    const th = side > 0 ? Math.PI / 2 : -Math.PI / 2, rim = P0.r(Math.atan2(side * 15, z), H);
    const xOut = side * (rim + 3.2);
    bx(g, [5.6, 2.8, 3.0], M.woodL, [0, 0, 0]); gableRoof(g, 3.0, 5.6, 1.1, M.tile, [0, 2.8, 0]).rotation.y = Math.PI / 2;
    bx(g, [0.1, 1.0, 2.0], M.win, [side * 2.82, 1.3, 0]);
    for (const dz of [-1.2, 1.2]) { const st = kit.rod(g, [-side * 2.5, -3.2, dz], [side * 2.3, 0, dz], 0.16, 0, { material: M.wood, shadow: true }); }
    g.userData = { x0: side * 11, x1: xOut - side * 2.8 + side * 2.8, y, z, side };
    balconies.push(g); return g;
  };
  [-6.5, -1.5, 3.2].forEach(z => mkBalcony(z, 1, H + 3.2)); [-3.5, 1.5].forEach(z => mkBalcony(z, -1, H + 3.2));
  const summitMonks = [];
  for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0]); p.visible = false; summitMonks.push({ p, n }); }

  // monasteries on the other pillars (S16)
  const minis = [];
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13].forEach((pi, n) => {
    const pl = pillars[pi], g = new THREE.Group(); g.position.set(pl.x, pl.topY(0, 0) - 1.2, pl.z); g.rotation.y = n * 1.3; scene.add(g);
    const s = pl.R0 / 20 * 1.35;
    church(g, M, [0, 0, -2 * s], 0.7 * s, 0);
    bx(g, [6 * s, 7, 12 * s], M.wall, [7 * s, -3, 1 * s]); gableRoof(g, 12 * s, 6 * s, 1.8, M.tile, [7 * s, 4, 1 * s]).rotation.y = Math.PI / 2;
    bx(g, [5 * s, 9, 5 * s], M.towerStone, [-8 * s, -3, 3 * s]); pyrRoof(g, 5 * s, 5 * s, 2.2, M.tile, [-8 * s, 6, 3 * s]);
    g.visible = false; minis.push(g);
  });
  // final steps for S17 reuse the stair meshes

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const armY = roofY - 0.45;
  bx(tower, [0.4, 0.4, 3.9], M.wood, [0, armY - 0.2, roomZ1 + 0.75]);
  const gusRoof = V3(0, armY + 0.2, roomZ1 + 2.3);

  // ---------------- labels ----------------
  const L = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const lbl300 = L('~300 m', [0, H + 22, 0], 7);
  const lblWinch = L('HAND WINCH', [0, floorY + 7.3, drumZ], 1.5);
  const counter = textSprite(scene, '22 YEARS', [0, H + 19, 0], 4.5); counter.visible = false;
  const lblDays = L('20 DAYS', [0, H + 19, 0], 4.5);
  const lblFree = L('FREE RIDE', [0, 0, 0], 1.1);
  const lblBreak = L('NEW ROPE? WHEN IT BREAKS', [0, 0, 0], 0.9);
  const lbl24 = L('24 MONASTERIES', [0, 152, -80], 13);
  const lbl1920 = L('1920s', [0, 0, 0], 6);
  const title = L('METEORA', [0, H + 40, 0], 13);
  const sub = L('Thessaly, Greece', [0, H + 30, 0], 5);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.6); nextB.visible = false;

  const dirRef = {};
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  sun.target.position.set(0, 50, -20);

  // net schedule (y of the knot) per sentence
  const NET_TOP = floorY - 1.0;
  const netY = t => {
    if (t < T0(10)) return NET_TOP;
    if (t < T0(11)) return lerp(4.2, NET_TOP, clamp((t - T0(10)) / D(10)));
    if (t < T0(12)) return NET_TOP;
    if (t < T0(13)) return lerp(36, 76, clamp((t - T0(12)) / (T0(13) - T0(12))));
    if (t < T0(14)) return lerp(74, 90, clamp((t - T0(13)) / (T0(14) - T0(13))));
    return NET_TOP;
  };
  const climbY = t => t < T0(5) ? 0 : t < T0(6) ? lerp(22, 72, (t - T0(5)) / D(5)) : H;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    show(lbl300, t, 1.6, T1(0) + 0.1);

    // S1-S4 stairs: carved (S1, slowly in S3), raiders climb (S3), crumble (S4); back as real steps in S17
    const carved = t < T0(1) ? 0 : t < T0(3) ? 0.45 * prog(t, T0(1) + 0.1, D(1), ease.out) : t < T0(4) ? 0.45 + 0.15 * (t - T0(3)) / D(3) : 0;
    const crumble = t >= T0(4) && t < T0(5) ? (t - T0(4)) / D(4) : 0;
    const real = t >= T0(17) ? prog(t, T0(17), 2.4, ease.linear) : 0;
    steps.forEach(st => {
      let vis = false, dy = 0;
      if (t >= T0(1) && t < T0(4)) vis = st.s <= carved;
      else if (crumble > 0) { const k = clamp(crumble * 1.8 - (1 - st.s) * 0.8); vis = k < 1; dy = -18 * k * k; }
      else if (t >= T0(17)) vis = st.s <= real;
      st.m.visible = vis; if (vis) { st.m.position.set(st.p.x, st.p.y + dy, st.p.z); st.m.rotation.x = dy * 0.05; }
    });
    workers.forEach((w, n) => {
      w.visible = t >= T0(1) && t < T0(4) && carved > 0.02;
      if (!w.visible) return; const p = stairAt(carved - 0.008 - n * 0.012); w.position.copy(p); w.position.y += Math.abs(Math.sin(t * 9 + n)) * 0.1; w.rotation.y = stairTh(carved) + Math.PI;
    });
    sparks.forEach((m, n) => {
      m.visible = t >= T0(1) && t < T0(4) && carved > 0.02; if (!m.visible) return;
      const u = (t * 2.2 + n / sparks.length) % 1, p = stairAt(carved + 0.004, 1.4);
      m.position.set(p.x + Math.sin(n * 2.3) * u * 1.5, p.y + 0.8 + u * 1.2 - u * u * 2, p.z + Math.cos(n * 1.7) * u * 1.5);
    });
    raiders.forEach(r => {
      r.p.visible = t >= T0(2) && t < T0(4); if (!r.p.visible) return;
      const s = -0.03 + (t - T0(2)) * 0.05 - r.n * 0.016;
      let p; if (s < 0) { const a = stairAt(0, 1.6); p = a.clone().add(V3(Math.sin(1.0) * -s * 200, 0, Math.cos(1.0) * -s * 200)); p.y = 0.1; } else p = stairAt(s);
      r.p.position.copy(p); r.p.position.y += Math.abs(Math.sin(t * 8 + r.n)) * 0.12; r.p.rotation.y = 1.0;
    });

    // S5-S6 climber: pegs + ladders, then pulls the ladders up
    const cy = climbY(t);
    const climbing = t >= T0(5) && t < T0(7);
    pegs.forEach(pg => { pg.m.visible = climbing && (t < T0(6) ? pg.y < cy + 2.4 : true) || (t >= T0(7) && t < T0(8) && pg.y < 12); });
    const lift = t >= T0(6) ? prog(t, T0(6) + 0.6, 3.4, ease.inOut) * H : 0;
    ladders.forEach(Lr => {
      let y = Lr.y0 + lift;
      Lr.g.visible = climbing && (t < T0(6) ? Lr.y0 + LADL < cy + 2.5 : y + LADL < H + 1.5);
      if (Lr.g.visible) placeLadder(Lr.g, y);
    });
    climber.visible = climbing;
    if (climbing) {
      if (t < T0(6)) {
        const p = P0.at(TH_C, cy, 1.35); climber.position.copy(p); climber.rotation.set(0, TH_C, 0);
        hammer.visible = true; const ph = (t * 5) % 1; const hp = P0.at(TH_C + 0.03, cy + 2.2, 1.0);
        hammer.position.copy(hp); hammer.rotation.set(0, TH_C, 0.4 + Math.sin(ph * Math.PI) * 1.2);
      } else {
        const p = P0.at(TH_C, H, -2.0); climber.position.set(p.x, P0.topY(p.x, p.z), p.z); climber.rotation.set(-0.25 * Math.sin(t * 6), TH_C, 0); hammer.visible = false;
      }
    } else hammer.visible = false;

    // S7 the beam won't go up the ladder
    const s7 = t >= T0(7) && t < T0(8);
    carrierL.visible = carrier.visible = beam.visible = s7;
    if (s7) {
      placeLadder(carrierL, 0); const k = (t - T0(7)) / D(7);
      carrierL.rotation.z = Math.sin(t * 9) * 0.03 * (1 + k * 3);
      const cp = P0.at(TH_C, 2.2 + k * 1.2, 1.4); carrier.position.copy(cp); carrier.rotation.set(0, TH_C, Math.sin(t * 7) * 0.12);
      beam.position.set(cp.x + Math.cos(TH_C) * 0.0, cp.y + 1.6, cp.z); beam.rotation.set(-0.9 - 0.55 * Math.sin(t * 3.2) * (0.4 + k), TH_C, Math.sin(t * 5) * 0.25);
    }

    // S8+ tower and winch
    tower.visible = t >= T0(8);
    if (tower.visible) { const k = prog(t, T0(8) + 0.05, 0.55, ease.back); tower.scale.set(1, Math.max(0.01, k), 1); }
    const nY = netY(t);
    let spin = 0; { const dt = 0.02; spin = (netY(t + dt) - netY(t - dt)) / (2 * dt); }
    const winchOn = (t >= T0(9) && t < T0(10));
    winch.rotation.x = -(t >= T0(10) ? nY : 0) / 0.85 - (winchOn ? (t - T0(9)) * 3.2 : t >= T0(10) ? D(9) * 3.2 : 0);
    monks.forEach((m, n) => { m.position.y = floorY + 0.25 + Math.abs(Math.sin(t * 6 + n * 1.5)) * ((winchOn || Math.abs(spin) > 0.5) ? 0.18 : 0); m.rotation.x = (winchOn || Math.abs(spin) > 0.5) ? Math.sin(t * 6 + n * 1.5) * 0.25 : 0; });
    show(lblWinch, t, T0(9) + 1.0, T0(10));

    // net
    const netVis = t >= T0(9);
    net.visible = netRope.visible = netVis;
    if (netVis) { placeNet(nY); net.rotation.y = Math.sin(t * 1.3) * 0.25; net.rotation.z = Math.sin(t * 2.1) * 0.05; }
    const loaded = t >= T0(10) && t < T0(11) ? 1 : t >= T0(12) && t < T0(13) ? 2 : t >= T0(13) && t < T0(14) ? 3 : 0;
    loadStones.forEach((m, k) => { m.visible = loaded === 1; if (m.visible) kit.popScale(m, prog(t, T0(10) + k * 0.1, 0.3, ease.back)); });
    loadTiles.visible = loaded === 1; loadBeam.visible = loaded === 1 || loaded === 2;
    passenger.visible = loaded === 3;
    frays.forEach((m, k) => {
      m.visible = loaded === 3 && t > T0(13) + 1.6; if (!m.visible) return;
      const a = k / frays.length * Math.PI * 2, tw = Math.sin(t * 11 + k) * 0.15;
      m.position.set(Math.cos(a) * 0.2, nY + 3.6, netZ + Math.sin(a) * 0.2); m.rotation.set(Math.sin(a) * (0.9 + tw), 0, -Math.cos(a) * (0.9 + tw));
    });

    // S11 pile grows for "22 years", then the church snaps together in "20 days"
    const s11 = t >= T0(11) && t < T0(12);
    const pileK = s11 ? prog(t, T0(11) + 0.2, 2.6, ease.linear) : 0, chT = T0(11) + 3.2;
    pile.forEach((m, k) => { m.visible = s11 && k / pile.length < pileK && t < chT + 0.8; });
    counter.visible = s11 && t < chT; if (counter.visible) { pop(counter, t, T0(11) + 0.2); counter.userData.set(`${Math.max(1, Math.round(22 * pileK))} YEARS`); }
    show(lblDays, t, chT + 0.3, T0(12));
    ch.visible = t >= chT;
    ch.userData.parts.forEach((p, n) => { const ta = chT + n * 0.22; p.visible = t >= ta; if (p.visible) p.position.y = 14 * (1 - prog(t, ta, 0.4, ease.out)); });

    // S12 Gus rides the net; S19 Gus on the tower roof
    let gOn = false;
    if (t >= T0(12) && t < T0(13)) {
      gOn = true; gus.scale.setScalar(0.85);
      gus.position.set(0.35, nY - 0.45, netZ + 1.6); gus.rotation.set(0, 0.9 + Math.sin(t * 1.6) * 0.35, 0); gus.userData.flap(t, false);
    } else if (t >= T0(18) + 1.4) {
      gOn = true; gus.scale.setScalar(1.25); const k = prog(t, T0(18) + 1.4, 1.4, ease.out);
      gus.position.set(lerp(18, gusRoof.x, k), lerp(H + 30, gusRoof.y, k), lerp(netZ + 20, gusRoof.z, k)); gus.rotation.set(0, -0.38 + (k > 0.98 ? Math.sin(t * 2.2) * 0.25 : 0), k > 0.98 ? Math.sin(t * 5) * 0.08 : 0); gus.userData.flap(t, k < 0.98);
      if (t >= T0(19) && dirRef.d) { dirRef.d.apply(t); const c = camera.position; gus.rotation.y = -Math.atan2(c.z - gus.position.z, c.x - gus.position.x) + Math.sin(t * 2.6) * 0.3; gus.rotation.z = Math.sin(t * 7) * 0.12; gus.position.y += Math.abs(Math.sin(t * 3.5)) * 0.1; gus.userData.flap(t, t < T0(19) + 0.7 || (t * 1.3) % 1 < 0.3); }
    }
    gus.visible = gOn;
    lblFree.position.set(0.4, nY + 1.35, netZ + 1.6); show(lblFree, t, T0(12) + 1.4, T0(13));
    lblBreak.position.set(0, nY + 4.7, netZ + 0.9); show(lblBreak, t, T0(13) + 2.2, T0(14));
    if (t >= T0(19) && dirRef.d) {
      camera.updateMatrixWorld(); const rgt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const head = gus.position.clone().add(V3(0, 1.1, 0)); nextB.position.copy(head).addScaledVector(rgt, 0.6).add(V3(0, 0.2, 0));
    }
    show(nextB, t, T0(19) + 0.4, 1e9);

    // S15 cells and balconies; monks on the summit
    cells.forEach(c => (c.visible = t >= T0(14)));
    balconies.forEach((b, n) => {
      b.visible = t >= T0(14); if (!b.visible) return;
      const U = b.userData, k = prog(t, T0(15) + 0.3 + n * 0.45, 0.9, ease.out);
      const xOut = U.side * (P0.r(Math.atan2(U.side * 15, U.z), H) + 0.6);
      b.position.set(lerp(U.side * 12.5, xOut, k), U.y, U.z);
    });
    summitMonks.forEach(m => { m.p.visible = t >= T0(14); if (!m.p.visible) return; const a = m.n * 1.05 + t * 0.15, d = 6 + (m.n % 2) * 2, x = Math.sin(a) * d, z = 4 + Math.cos(a) * d * 0.5; m.p.position.set(x, P0.topY(x, z), z); m.p.rotation.y = a + Math.PI / 2; });
    // summit shrubs once the summit is "home"

    // S16 monasteries pop onto the other pillars
    minis.forEach((g, n) => { const ta = T0(16) + 0.2 + n * 0.22; g.visible = t >= ta; if (g.visible) g.scale.setScalar(Math.max(0.01, prog(t, ta, 0.45, ease.back))); });
    show(lbl24, t, T0(16) + 3.2, T0(17));

    // S17 tourists on the real steps
    const camS = lerp(0.06, 0.68, clamp((t - T0(17)) / (T0(18) - T0(17))));
    { const lp = stairAt(camS + 0.02, 5); lbl1920.position.set(lp.x, lp.y + 5.0, lp.z); }
    tourists.forEach(tr => { tr.p.visible = t >= T0(17); if (!tr.p.visible) return; const s = clamp(camS + 0.06 - tr.n * 0.012, 0, 1); if (s <= 0.01 || s > real) { tr.p.visible = false; return; } const p = stairAt(s); tr.p.position.copy(p); tr.p.position.y += Math.abs(Math.sin(t * 8 + tr.n)) * 0.1; tr.p.rotation.y = stairTh(s) + Math.PI / 2; });
    show(lbl1920, t, T0(17) + 1.0, T0(18));

    show(title, t, T0(18) + 0.4, T0(19)); show(sub, t, T0(18) + 0.9, T0(19));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera); dirRef.d = dir;
  const st = (s, off) => stairAt(s, off).toArray();
  const look = (s, dy = 0) => { const p = stairAt(s, 1.6); return [p.x, p.y + dy, p.z]; };
  const C = (th, y, off) => P0.at(th, y, off).toArray();
  const g = gusRoof;
  dir.add({ t0: 0, from: { pos: [-62, 5, 92], look: [-30, 2, 40] }, to: { pos: [18, 52, 74], look: [0, 112, 0] }, ease: ease.linear, push: 0, drift: 0.1 })                 // S0 hook: over roofs, up the pillar
    .add({ t0: T0(1), orbit: { center: [P0.at(1.15, 25, 0).x, 25, P0.at(1.15, 25, 0).z], radius: 40, radius2: 28, height: 0, height2: 14, a0: 2.45, a1: 1.45, lookY: 4 }, push: 0 })   // S1 steps carved
    .add({ t0: T0(2), from: { pos: C(0.45, 5, 15), look: look(0.0, 0) }, to: { pos: C(1.4, 33, 11), look: look(0.28, 0) }, ease: ease.linear, push: 0, drift: 0.4 })          // S2-3 raiders climb
    .add({ t0: T0(4), orbit: { center: [P0.at(1.5, 40, 0).x, 40, P0.at(1.5, 40, 0).z], radius: 70, height: 10, a0: 1.75, a1: 1.3, lookY: 5 }, push: 0.05 })                       // S4 stairs crumble
    .add({ t0: T0(5), from: { pos: C(TH_C + 0.75, 24, 12), look: C(TH_C, 23, 1) }, to: { pos: C(TH_C - 0.35, 74, 10), look: C(TH_C, 72.5, 1) }, ease: ease.linear, push: 0, drift: 0.2 }) // S5 pegs + ladders
    .add({ t0: T0(6), from: { pos: C(TH_C - 0.38, H + 9, 14), look: C(TH_C, H - 32, 1) }, to: { pos: C(TH_C + 0.32, H + 3, 8), look: C(TH_C, H - 6, 1) }, ease: ease.linear, push: 0, drift: 0.3 }) // S6 ladders up
    .add({ t0: T0(7), orbit: { center: C(TH_C, 4.5, 1.5), radius: 13, radius2: 9, height: 2.5, height2: 1.5, a0: TH_C + 1.0, a1: TH_C - 0.6, lookY: 0.5 }, push: 0 })                // S7 beam vs ladder
    .add({ t0: T0(8), orbit: { center: [0, floorY + 1.5, (twZ0 + netZ) / 2], radius: 19, radius2: 15.5, height: 3, height2: 1.5, a0: 1.05, a1: 0.3, lookY: 0 }, push: 0 })       // S8-9 tower + winch
    .add({ t0: T0(10), from: { pos: [9.5, 7, netZ + 1.5], look: [0, 3.2, netZ] }, to: { pos: [9.5, NET_TOP + 2.5, netZ + 1.5], look: [0, NET_TOP - 1.5, netZ] }, ease: ease.linear, push: 0, drift: 0.1 }) // S10 net rises
    .add({ t0: T0(11), orbit: { center: [0, H + 4, -1], radius: 32, radius2: 25, height: 12, height2: 8, a0: 2.3, a1: 1.4, lookY: 2 }, push: 0 })                      // S11 pile + church
    .add({ t0: T0(12), from: { pos: [6.0, 37.6, netZ + 5.5], look: [0, 35.2, netZ + 0.8] }, to: { pos: [6.0, 77.6, netZ + 5.5], look: [0, 75.2, netZ + 0.8] }, ease: ease.linear, push: 0, drift: 0.22 }) // S12 Gus rides
    .add({ t0: T0(13), from: { pos: [-9.5, 76.6, netZ + 4.5], look: [0, 75.2, netZ] }, to: { pos: [-7.0, 92.6, netZ + 7.0], look: [0, 91.2, netZ] }, ease: ease.linear, push: 0, drift: 0.3 }) // S13 passenger + fraying rope
    .add({ t0: T0(14), orbit: { center: [21, H + 4, -1.5], radius: 46, radius2: 13, height: 24, height2: 4, a0: 0.15, a1: 1.95, lookY: 0 }, push: 0 })   // S14-15 balconies
    .add({ t0: T0(16), from: { pos: [-170, 132, 58], look: [-60, 100, -100] }, to: { pos: [110, 138, 72], look: [40, 102, -100] }, ease: ease.linear, push: 0, drift: 0.05 })                       // S16 monasteries everywhere
    .add({ t0: T0(17), from: { pos: st(0.02, 15), look: look(0.06, 1) }, to: { pos: st(0.62, 15), look: look(0.68, 1) }, ease: ease.linear, push: 0, drift: 0.15 })         // S17 steps + tourists
    .add({ t0: T0(18), orbit: { center: [0, H, 0], radius: 85, radius2: 62, height: 8, height2: 20, a0: 0.95, a1: 0.35, lookY: 14 }, push: 0 })                               // S18 hero
    .add({ t0: T0(19), from: { pos: [g.x + 8.8, g.y + 1.2, g.z - 3.3], look: [g.x, g.y - 0.85, g.z] }, to: { pos: [g.x + 5.68, g.y + 0.8, g.z + 6.45], look: [g.x, g.y - 0.6, g.z] }, ease: k => 0.6 * ease.out(k) + 0.4 * k, push: 0, drift: 0 }); // S19 Gus

  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([at(/^300/), T0(2), T0(4), T0(8), at(/^22/), at(/^20$/), T0(12) + 1.4, at(/break/i), at(/^24/), at(/^1920/), T0(18) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sfx
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.6, T0(9) + 1.0, T0(11) + 0.2, T0(11) + 3.5, T0(12) + 1.4, T0(13) + 2.2, T0(16) + 3.2, T0(17) + 1.0, T0(18) + 0.4, T0(19) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(5) + 0.4 + i * 0.75, type: 'thud' });
  for (let i = 0; i < 5; i++) sfx.push({ t: T0(11) + 3.2 + i * 0.22 + 0.35, type: 'thud' });
  sfx.push({ t: T0(4) + 0.1, type: 'thud' }, { t: T0(8) + 0.3, type: 'thud' }, { t: T0(11) + 3.4, type: 'ding' }, { t: T0(16) + 3.2, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------- framing / collision checks ----------
  scene.updateMatrixWorld(true);
  const occ = [P0.mesh]; [tower, ch, ...cells].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const wasVis = [tower, ch, ...cells].map(o => o.visible); [tower, ch, ...cells].forEach(o => (o.visible = true)); tower.scale.set(1, 1, 1); scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => { if (s.orbit) return; for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 1.0)) console.error(`shot ${i} blocked: ${e.pos.map(v => v.toFixed(1))}`); });
  const boxes = []; [tower, ch, ...cells, ...balconies, ...solids].forEach(o => { const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) boxes.push(b.expandByScalar(0.6)); });
  [tower, ch, ...cells].forEach((o, i) => (o.visible = wasVis[i]));
  const bad = new Map();
  for (let t = 0; t < timing.duration; t += 0.05) {
    dir.apply(t); const c = camera.position;
    let why = null;
    if (c.y < 1.2) why = 'ground';
    for (const pl of pillars) { const dx = c.x - pl.x, dz = c.z - pl.z, th = Math.atan2(dx, dz), r = pl.radiusAt(th, c.y); if (r > 0 && Math.hypot(dx, dz) < r + 1.5) why = `pillar@${pl.x},${pl.z}`; }
    for (const b of boxes) if (b.containsPoint(c)) why = 'solid';
    if (why) { const k = Math.floor(t * 2) / 2; if (!bad.has(k)) bad.set(k, why); }
  }
  if (bad.size) console.error('camera collisions: ' + [...bad].map(([k, v]) => `${k}s ${v}`).join(' | '));
  console.error(`meteora: rimZ ${rimZ.toFixed(1)} netZ ${netZ.toFixed(1)} maxR ${maxR.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
