// LEGO House (Billund, BIG) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Architecture only: plain white tiled blocks, coloured roof terraces, a plain 2x4 keystone with 8 round skylights.
import { tileTexture, tiledBoxGeo, house, stairs, pathPoint } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);

  // ---------------- town of Billund ----------------
  kit.plane(scene, [3000, 3000], P.grass, [0, -0.05, 0]);
  kit.plane(scene, [520, 520], 0xd9d2c3, [0, -0.02, 0]);                     // town ground
  const ROADZ = -52, ROADX = 64;
  kit.plane(scene, [3000, 11], 0x5d6166, [0, 0.0, ROADZ]);
  kit.plane(scene, [11, 3000], 0x5d6166, [ROADX, 0.01, 0]);
  for (let x = -260; x < 260; x += 8) kit.box(scene, [3.5, 0.03, 0.3], 0xf4f1ea, [x, 0.02, ROADZ]);
  for (let z = -260; z < 260; z += 8) kit.box(scene, [0.3, 0.03, 3.5], 0xf4f1ea, [ROADX, 0.03, z]);
  kit.plane(scene, [96, 86], 0xcbc5ba, [0, 0.03, 0]);                         // the lot / later the paved square
  const lotGrass = [kit.plane(scene, [40, 34], 0xa9d488, [-22, 0.05, 18]), kit.plane(scene, [36, 30], 0xa9d488, [24, 0.05, -20])];
  const houses = [], rH = rng(17);
  const walls = [0xb5533c, 0xc0623f, 0xe3c27a, 0xeee8dc, 0xa94a36, 0xd9d1c0];
  for (let x = -230; x < 230; x += 17) for (let z = -230; z < 230; z += 15) {
    const cx = x + (rH() - 0.5) * 3, cz = z + (rH() - 0.5) * 3;
    if (Math.abs(cx) < 56 && cz > -47 && cz < 50) continue;                   // the lot
    if (Math.abs(cz - ROADZ) < 11 || Math.abs(cx - ROADX) < 12) continue;     // roads
    if (cx < -50 && cx > -130 && Math.abs(cz) < 30) continue;               // pedestrian street into the west entrance
    if (rH() < 0.12) { kit.tree(scene, [cx, 0, cz], 1.3 + rH()); continue; }
    houses.push(house(kit, scene, [cx, cz], { w: 10 + rH() * 4, d: 7 + rH() * 2, h: 3.8 + rH() * 2.2, rot: rH() < 0.5 ? 0 : Math.PI / 2,
      wall: walls[Math.floor(rH() * walls.length)], roof: rH() < 0.6 ? 0x3d4047 : 0x9c3b2c }));
  }
  for (let x = -220; x < 220; x += 14) if (Math.abs(x) > 6) kit.tree(scene, [x, 0, ROADZ + 8.5], 0.9);   // street trees (north verge)
  // the neighbour who complains in S11
  const neighbour = kit.person(scene, [-4, 0, -61], 1.0);
  const tooLoud = kit.bubble(scene, 'My eyes!', [-4, 2.4, -61], 2.0); tooLoud.visible = false;

  // cars
  const cars = [];
  for (let n = 0; n < 16; n++) {
    const alongX = n < 11, dirn = n % 2 ? 1 : -1;
    const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    cars.push({ c, alongX, dirn, s0: n * 47, v: 11 + (n % 4) * 2 });
  }
  on(t => cars.forEach(k => {
    const s = -260 + (((k.s0 + k.v * t * k.dirn) % 520) + 520) % 520;
    if (k.alongX) { k.c.position.set(s, 0, ROADZ + (k.dirn > 0 ? -2.6 : 2.6)); k.c.rotation.y = k.dirn > 0 ? 0 : Math.PI; }
    else { k.c.position.set(ROADX + (k.dirn > 0 ? 2.6 : -2.6), 0, s); k.c.rotation.y = k.dirn > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  // hook: one car right past the lens
  const hookCar = kit.car(scene, [0, 0, 0], 0xe86a5c, Math.PI);
  on(t => { hookCar.visible = t < T0(1); hookCar.position.set(lerp(-20, -110, t / 5), 0, ROADZ + 2.6); });

  // ---------------- the building: 21 blocks + keystone ----------------
  const LV = [0, 5.5, 10.5, 15.5], LH = [5.5, 5, 5, 5];
  const B = [ // [x0, x1, z0, z1, level]
    [-30, -12, -30, -4, 0], [-30, -12, 4, 24, 0], [12, 32, -26, -6, 0], [12, 30, 2, 28, 0], [-10, 8, -32, -14, 0], [-8, 10, 14, 30, 0],
    [-24, 0, -20, -2, 1], [0, 22, -16, 4, 1], [-20, -2, 6, 26, 1], [4, 26, 8, 22, 1], [-38, -24, -12, 10, 1], [22, 38, -30, -10, 1],
    [-16, 6, -12, 8, 2], [6, 24, -2, 16, 2], [-28, -10, 10, 24, 2], [10, 28, -24, -8, 2], [-12, 4, -28, -14, 2],
    [-10, 8, -8, 8, 3], [8, 22, 2, 16, 3], [-24, -10, -22, -8, 3], [10, 24, -18, -2, 3],
  ];
  const tex = tileTexture();
  const wallMat = () => new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.42, metalness: 0.0 });
  const bldg = new THREE.Group(); scene.add(bldg);
  const blocks = B.map(([x0, x1, z0, z1, L], i) => {
    const w = x1 - x0, d = z1 - z0, h = LH[L];
    const g = new THREE.Group(); bldg.add(g);
    const m = new THREE.Mesh(tiledBoxGeo(w, h, d), wallMat()); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.9 });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.3, d - 0.6), roofMat); roof.position.y = h + 0.15; roof.receiveShadow = true; g.add(roof);
    const fx = (x0 + x1) / 2, fz = (z0 + z1) / 2;
    g.position.set(fx, LV[L], fz);
    return { i, g, mesh: m, roof, roofMat, L, w, h, d, x0, x1, z0, z1, fx, fz, top: LV[L] + h };
  });
  // glass shopfronts on the ground blocks facing the square
  const glassMat = kit.mat(0x8fb8d6, { roughness: 0.15, metalness: 0.3, unique: true });
  const shop = new THREE.Group(); bldg.add(shop);
  kit.box(shop, [0.2, 3.8, 22], 0, [-11.85, 0.3, -17], { material: glassMat });
  kit.box(shop, [0.2, 3.8, 16], 0, [-11.85, 0.3, 14], { material: glassMat });
  kit.box(shop, [0.2, 3.8, 16], 0, [11.85, 0.3, -16], { material: glassMat });
  kit.box(shop, [0.2, 3.8, 22], 0, [11.85, 0.3, 15], { material: glassMat });
  kit.box(shop, [14, 3.8, 0.2], 0, [-1, 0.3, -13.85], { material: glassMat });
  kit.box(shop, [14, 3.8, 0.2], 0, [1, 0.3, 13.85], { material: glassMat });
  // café tables in the square
  const props = new THREE.Group(); bldg.add(props);
  for (const [x, z] of [[-7, -8], [-4, -9], [6, 8], [8, 6], [-7, 9], [7, -9]]) { kit.box(props, [1.2, 0.9, 1.2], 0xf2c14e, [x, 0.03, z]); }

  // keystone: plain 2x4 proportioned block with 8 round skylights (no markings)
  const KX = -1, KZ = 0, KW = 16, KD = 8, KH = 4, KY = 20.5;
  const key = new THREE.Group(); scene.add(key);
  const keyMat = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.42, transparent: true, opacity: 1 });
  const keyMesh = new THREE.Mesh(tiledBoxGeo(KW, KH, KD), keyMat); keyMesh.position.y = KH / 2; keyMesh.castShadow = keyMesh.receiveShadow = true; key.add(keyMesh);
  const skyMat = new THREE.MeshStandardMaterial({ color: 0xbfe0f2, roughness: 0.1, metalness: 0.2, emissive: 0xfff0c0, emissiveIntensity: 0 });
  const rimMat = kit.mat(0xf6f4ef);
  const skylights = [], beams = [];
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0, depthWrite: false });
  for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) {
    const x = (a - 1.5) * (KW / 4), z = (b - 0.5) * (KD / 2);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.7, 28), rimMat); rim.position.set(x, KH + 0.35, z); rim.castShadow = true; key.add(rim);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.75, 28), skyMat); gl.position.set(x, KH + 0.36, z); key.add(gl);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.6, KH - 0.1, 20, 1, true), beamMat); beam.position.set(x, KH / 2, z); key.add(beam);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(1.55, 24), beamMat); spot.rotation.x = -Math.PI / 2; spot.position.set(x, 0.05, z); key.add(spot);
    skylights.push({ x, z, gl }); beams.push(beam, spot);
  }
  key.position.set(KX, KY, KZ);

  // terraces: pick the 9 blocks with the most exposed roof
  const covers = (b, x, z) => blocks.some(o => o.L === b.L + 1 && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) ||
    (b.L === 3 && x > KX - KW / 2 && x < KX + KW / 2 && z > KZ - KD / 2 && z < KZ + KD / 2);
  blocks.forEach(b => {
    b.free = [];
    for (let x = b.x0 + 1.5; x < b.x1 - 1; x += 2) for (let z = b.z0 + 1.5; z < b.z1 - 1; z += 2) if (!covers(b, x, z)) b.free.push([x, z]);
  });
  const terr = blocks.slice().sort((a, b) => b.free.length - a.free.length).slice(0, 9).sort((a, b) => a.top - b.top || a.fx - b.fx);
  const TCOL = [0xe5483b, 0xf5c533, 0x3f7fd9, 0x56b45a, 0xf08a2c, 0x4fc3e0, 0xe5483b, 0x9b6fd1, 0xf5c533];
  const kids = [], playthings = [], rK = rng(9);
  terr.forEach((b, n) => {
    b.tcol = new THREE.Color(TCOL[n]);
    const grp = new THREE.Group(); scene.add(grp); grp.visible = false; b.play = grp;
    const pts = b.free.slice().sort(() => rK() - 0.5).slice(0, 7);
    pts.forEach(([x, z], k) => {
      if (k % 3 === 0) { const p = kit.person(grp, [x, b.top + 0.3, z], 0.7); kids.push({ p, y0: b.top + 0.3, ph: rK() * 6 }); }
      else if (k % 3 === 1) { const m = kit.box(grp, [0.5, 2.2, 0.5], TCOL[(n + 2) % 9], [x, b.top + 0.3, z]); playthings.push(m); kit.box(grp, [2.6, 0.25, 0.5], TCOL[(n + 4) % 9], [x + 1, b.top + 2.4, z]); }
      else { const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), kit.mat(TCOL[(n + 3) % 9])); ball.position.set(x, b.top + 0.9, z); ball.castShadow = true; grp.add(ball); kids.push({ p: ball, y0: b.top + 0.9, ph: rK() * 6, ball: true }); }
    });
  });

  // giant steps (white tiled), three flights
  const stepMat = wallMat();
  const flights = [
    stairs(kit, scene, stepMat, { axis: 'z', from: -46, to: -32, y0: 0, y1: 5.5, width: 14, center: -1, n: 6 }),
    stairs(kit, scene, stepMat, { axis: 'x', from: 52, to: 38, y0: 0, y1: 10.5, width: 14, center: -21, n: 10 }),
    stairs(kit, scene, stepMat, { axis: 'z', from: -30, to: -24, y0: 10.5, y1: 15.5, width: 6, center: 25, n: 5 }),
  ];
  const allSteps = flights.flat(); allSteps.forEach(s => (s.userData.sy = s.scale.y));

  // the "one big box" (blank, no tiles) and its cracks
  const bigMat = kit.mat(0xf4f2ee, { unique: true, roughness: 0.7 });
  const big = kit.box(scene, [76, 20.5, 62], 0, [0, 0, -1], { material: bigMat });
  const cracks = [];
  const crackPts = [[[-12, 0, -32.1], [-12, 5.5, -32.1], [-24, 5.5, -32.1], [-24, 10.5, -32.1], [-12, 10.5, -32.1], [-12, 15.5, -32.1], [-24, 15.5, -32.1]],
    [[10, 0, -32.1], [10, 5.5, -32.1], [22, 5.5, -32.1], [22, 10.5, -32.1], [10, 10.5, -32.1], [10, 15.5, -32.1], [24, 15.5, -32.1], [24, 20.5, -32.1]],
    [[-38.1, 0, -4], [-38.1, 5.5, -4], [-38.1, 5.5, 10], [-38.1, 10.5, 10], [-38.1, 10.5, 24]]];
  crackPts.forEach(pl => { for (let k = 0; k < pl.length - 1; k++) cracks.push(kit.rod(scene, pl[k], pl[k + 1], 0.22, 0x2b2b2b)); });

  // ---------------- people ----------------
  const R = rng(4);
  const crossPaths = [[[-50, 0, -45], [48, 0, 42]], [[-48, 0, 40], [50, 0, -44]], [[0, 0, -46], [0, 0, 46]], [[-52, 0, 0], [52, 0, 0]]];
  const detour = [[-42, 0, -36], [42, 0, -36], [42, 0, 34], [-42, 0, 34], [-42, 0, -36]];
  const through = [[[-70, 0, 0], [-40, 0, 0], [-12, 0, 1], [12, 0, -2], [42, 0, -2], [70, 0, -2]], [[11, 0, -48], [11, 0, -14], [3, 0, 0], [11, 0, 14], [11, 0, 46]], [[-60, 0, -40], [-36, 0, -36], [-20, 0, 0], [-6, 0, 10], [-4, 0, 40]]];
  const climbs = [[[-1, 0, -52], [-1, 0, -46], [-1, 5.5, -32], [2, 5.5, -27]], [[56, 0, -24], [52, 0, -24], [38, 10.5, -24], [27, 10.5, -28], [25, 10.5, -30], [25, 15.5, -24], [20, 15.5, -21]], [[-4, 0, -52], [-4, 0, -46], [-4, 5.5, -32], [-6, 5.5, -30]], [[56, 0, -17], [52, 0, -17], [38, 10.5, -17], [33, 10.5, -14]]];
  const walkers = [];
  for (let n = 0; n < 90; n++) {
    const p = kit.person(scene, [0, 0, 0], 1.0);
    walkers.push({ p, n, off: R() * 300, v: 1.3 + R() * 0.6, cross: crossPaths[n % crossPaths.length], thr: through[n % through.length], cl: climbs[n % climbs.length], dx: (R() - 0.5) * 3, dz: (R() - 0.5) * 3 });
  }
  const sidewalk = [];
  for (let n = 0; n < 14; n++) { const p = kit.person(scene, [0, 0, 0]); sidewalk.push({ p, x0: -120 + n * 19, v: (n % 2 ? 1 : -1) * (1.4 + (n % 3) * 0.3), z: n % 2 ? -45.5 : -58.5 }); }

  // ---------------- labels ----------------
  const lbl21 = kit.label(scene, '21 BLOCKS', [0, 33, -1], 6.5);
  const lbl2000 = kit.label(scene, '2,000 m² SQUARE', [-20, 3.0, 0], 1.9);
  const lblFree = kit.label(scene, 'NO TICKET NEEDED', [24, 3.4, -1.5], 1.5);
  const lbl9 = kit.label(scene, '9 TERRACES', [8, 24, -30], 4.2);
  const lblTile = kit.label(scene, '2×4 TILES', [22, 7.6, -27], 1.6);
  const lblKey = kit.label(scene, 'KEYSTONE', [KX, KY + 10.5, KZ], 3.2);
  const lbl8 = kit.label(scene, '8 SKYLIGHTS', [KX, KY + 9.5, KZ], 2.6);
  const lbl12 = kit.label(scene, '12,000 m²', [0, 40, -1], 9);
  const title = kit.label(scene, 'LEGO HOUSE', [0, 44, -1], 16);
  const sub = kit.label(scene, 'Billund · BIG · 2017', [0, 26, -1], 6);
  const gusB = kit.bubble(scene, 'Whoa!', [0, 0, 0], 1.6);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6);
  const LBL = [lbl21, lbl2000, lblFree, lbl9, lblTile, lblKey, lbl8, lbl12, title, sub, gusB, next, tooLoud];
  LBL.forEach(o => (o.visible = false));

  // Gus
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const GS = skylights[6], GP = new THREE.Vector3(KX + GS.x + 1.2, KY + KH + 0.05, KZ + GS.z - 2.6);
  const SKY = skylights[7];   // +x, +z skylight
  const skyW = new THREE.Vector3(KX + SKY.x, KY + KH + 0.72, KZ + SKY.z);

  // ---------------- timeline ----------------
  const blockStart = i => T0(5) + 0.25 + i * 0.19;
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    lotGrass.forEach(g => (g.visible = t < T0(1) + 0.6));

    // S1 big box slams down, S4 shakes + cracks, gone at S5
    const slam = prog(t, T0(1) + 0.35, 0.45, ease.in);
    big.visible = t >= T0(1) + 0.35 && t < T0(5) + 0.15;
    const shake = t >= T0(4) ? Math.sin(t * 60) * 0.9 * prog(t, T0(4), 0.3) : 0;
    big.position.set(shake, 60 * (1 - slam), -1);
    const cr = prog(t, T0(4) + 0.05, 0.7, ease.out);
    cracks.forEach((c, n) => kit.growRod(c, t >= T0(4) && t < T0(5) + 0.15 ? clamp(cr * 1.5 - n * 0.04) : 0));

    // S5 blocks drop + slide; levels >= 1 sit one storey low until the S6 lift
    const lift = prog(t, T0(6) + 0.2, 1.6, ease.inOut);
    blocks.forEach((b, i) => {
      const ts = blockStart(i), drop = prog(t, ts, 0.4, ease.in), slide = prog(t, ts + 0.4, 0.4, ease.out);
      b.g.visible = t >= ts;
      const low = b.L >= 1 ? -5.5 * (1 - lift) : 0;
      const sx = (i % 2 ? 1 : -1) * 7 * (1 - slide);
      b.g.position.set(b.fx + sx, LV[b.L] + low + 34 * (1 - drop), b.fz);
      // roofs: white -> gravel (S8) -> colour terraces (S10)
      const gravel = t >= T0(8) && t < T0(10) + 0.3;
      if (b.tcol) {
        const k = prog(t, T0(10) + 0.3 + terr.indexOf(b) * 0.35, 0.3);
        b.roofMat.color.setHex(gravel ? 0x8f8d88 : 0xf1efe9).lerp(b.tcol, t >= T0(10) ? k : 0);
        b.play.visible = t >= T0(10) + 0.5 + terr.indexOf(b) * 0.35;
      } else b.roofMat.color.setHex(gravel ? 0x8f8d88 : 0xf1efe9);
      // S11 colour shout
      const shout = t >= T0(11) && t < T0(12) + 0.25;
      if (shout) b.mesh.material.color.setHSL(((i * 0.137 + t * 1.8) % 1), 0.95, 0.55); else b.mesh.material.color.setHex(0xffffff);
    });
    shop.visible = props.visible = t >= T0(6);
    kids.forEach(k => { k.p.position.y = k.y0 + Math.abs(Math.sin(t * (k.ball ? 4 : 6) + k.ph)) * (k.ball ? 1.4 : 0.35); });
    // stairs grow (S10)
    allSteps.forEach((s, n) => { const k = prog(t, T0(10) + 0.2 + n * 0.09, 0.35, ease.back); s.visible = t >= T0(10) + 0.2 + n * 0.09; s.scale.y = Math.max(0.01, s.userData.sy * k); });

    // keystone (S15)
    const kd = prog(t, T0(15) + 0.9, 0.6, ease.in);
    key.visible = t >= T0(15) + 0.4;
    key.position.set(KX, KY + 40 * (1 - kd), KZ);
    const glow = t >= T0(16) ? prog(t, T0(16) + 0.2, 0.8) : 0;
    skyMat.emissiveIntensity = glow * (0.9 + 0.25 * Math.sin(t * 5));
    const xr = t >= T0(16) && t < T0(17) ? prog(t, T0(16) + 0.6, 0.6) : 0;
    keyMat.opacity = 1 - 0.68 * xr; keyMat.depthWrite = xr < 0.5;
    beamMat.opacity = 0.55 * xr;

    // people
    walkers.forEach(w => {
      let pt, vis = true;
      if (t < T0(1) + 0.5) pt = pathPoint(w.cross, w.off + w.v * t);
      else if (t < T0(6) + 0.6) pt = pathPoint(detour, w.off + w.v * 1.4 * t, 'loop');
      else if (t >= T0(10) + 1.2 && w.n % 3 === 0) pt = pathPoint(w.cl, w.off * 0.2 + w.v * (t - T0(10)) * 1.6);
      else pt = pathPoint(w.thr, w.off + w.v * 1.6 * t);
      if (t >= T0(1) + 0.5 && t < T0(6) + 0.6 && w.n % 2) vis = false;
      w.p.visible = vis && t < T0(19) + 4;
      w.p.position.set(pt.p[0] + w.dx * (pt.p[1] > 0 ? 0.3 : 1), pt.p[1] + Math.abs(Math.sin(t * 8 + w.n)) * 0.1, pt.p[2] + w.dz * (pt.p[1] > 0 ? 0.3 : 1));
    });
    sidewalk.forEach(s => { s.p.position.set(-140 + (((s.x0 + 140) + s.v * t) % 280 + 280) % 280, 0, s.z); });

    // labels
    vis(lbl21, t, T0(5) + 0.6, T0(6)); if (lbl21.visible) pop(lbl21, t, T0(5) + 0.6);
    vis(lbl2000, t, T0(6) + 1.5, T0(7)); if (lbl2000.visible) pop(lbl2000, t, T0(6) + 1.5);
    vis(lblFree, t, T0(7) + 1.4, T0(8)); if (lblFree.visible) { pop(lblFree, t, T0(7) + 1.4); }
    vis(lbl9, t, T0(10) + 0.6, T0(11)); if (lbl9.visible) pop(lbl9, t, T0(10) + 0.6);
    vis(tooLoud, t, T0(11) + 0.8, T0(12)); if (tooLoud.visible) pop(tooLoud, t, T0(11) + 0.8);
    neighbour.rotation.z = t >= T0(11) + 0.6 && t < T0(12) ? Math.sin(t * 14) * 0.08 : 0;
    vis(lblTile, t, T0(12) + 1.0, T0(13)); if (lblTile.visible) pop(lblTile, t, T0(12) + 1.0);
    vis(lblKey, t, T0(15) + 1.7, T0(16)); if (lblKey.visible) pop(lblKey, t, T0(15) + 1.7);
    vis(lbl8, t, T0(16) + 0.4, T0(17)); if (lbl8.visible) pop(lbl8, t, T0(16) + 0.4);
    vis(lbl12, t, T0(18) + 1.0, T0(19)); if (lbl12.visible) pop(lbl12, t, T0(18) + 1.0);
    vis(title, t, T0(19) + 0.6, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.1);

    // Gus: lands on a skylight (S17), slides off the glass; sits on the keystone at the end (S20)
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const tl = T0(17) + 1.3;
      if (t < tl) {
        const k = prog(t, T0(17), 1.3, ease.out);
        gus.position.set(skyW.x + lerp(-14, 0, k), skyW.y + lerp(9, 0, k), skyW.z + lerp(10, 0, k)); gus.rotation.set(0, -0.6, 0); gus.userData.flap(t, k < 0.97);
      } else {
        const k = prog(t, tl + 0.5, 1.1, ease.in);
        const wob = t < tl + 0.5 ? Math.sin((t - tl) * 30) * 0.25 : 0;
        gus.rotation.set(wob, -0.6 + k * 1.2, -0.5 * k);
        gus.position.set(skyW.x + k * 3.2, skyW.y - (k > 0.5 ? (k - 0.5) * 2 * 1.4 : 0), skyW.z + k * 2.6);
        gus.userData.flap(t, k > 0.6);
      }
    } else if (t >= T0(19) + 1.2) {
      gOn = true; const k = prog(t, T0(19) + 1.2, 1.4, ease.out);
      const p = GP;
      gus.position.set(p.x + lerp(20, 0, k), p.y + lerp(14, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 5)) * 0.35 : 0), p.z + lerp(-16, 0, k)); gus.rotation.set(0, 2.2 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    gusB.position.set(skyW.x - 0.5, skyW.y + 2.3, skyW.z); vis(gusB, t, T0(17) + 1.9, T0(18)); if (gusB.visible) pop(gusB, t, T0(17) + 1.9);
    next.position.set(gus.position.x - 0.4, gus.position.y + 2.4, gus.position.z); vis(next, t, T0(20) + 0.5, 1e9); if (next.visible) pop(next, t, T0(20) + 0.5);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const sk = skyW;
  dir.add({ t0: 0, from: { pos: [-112, 2.2, -55.5], look: [-80, 2.2, -44] }, to: { pos: [-38, 4.5, -62], look: [-6, 3, -22] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(1), from: { pos: [74, 30, -106], look: [0, 8, -4] }, to: { pos: [50, 21, -84], look: [0, 10, -4] } })
    .add({ t0: T0(2), from: { pos: [16, 4, -58], look: [2, 6, -33] }, to: { pos: [-58, 2.6, -46], look: [-34, 3, -34] }, ease: ease.inOut, push: 0.05, drift: 0.1 })
    .add({ t0: T0(4), orbit: { center: [0, 0, -1], radius: 92, radius2: 108, height: 34, height2: 50, a0: Math.PI + 0.75, a1: Math.PI - 0.55, lookY: 10 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-92, 9, -20], look: [-10, 3, 0] }, to: { pos: [-44, 2.8, -1], look: [0, 2.6, 0] }, push: 0.05, drift: 0.15 })
    .add({ t0: T0(7), from: { pos: [-50, 1.9, 3], look: [-20, 1.7, 0] }, to: { pos: [4, 1.9, 2], look: [36, 1.7, -2] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(8), from: { pos: [-62, 27, -54], look: [-14, 13, -10] }, to: { pos: [-26, 26, -40], look: [2, 15, -6] } })
    .add({ t0: T0(10), from: { pos: [6, 12, -82], look: [2, 6, -34] }, to: { pos: [44, 24, -66], look: [20, 10, -22] } })
    .add({ t0: T0(11), from: { pos: [-28, 5, -78], look: [0, 10, -20] }, to: { pos: [16, 7, -79], look: [0, 10, -20] }, drift: 0.1 })
    .add({ t0: T0(12), from: { pos: [12, 3.6, -36], look: [17, 4, -26] }, to: { pos: [30, 6.5, -38.5], look: [33, 6.5, -29] }, push: 0.02, drift: 0.08 })
    .add({ t0: T0(13), from: { pos: [-2, 2, -64], look: [0, 6, -32] }, to: { pos: [12, 44, -72], look: [2, 16, -10] }, ease: ease.inOut })
    .add({ t0: T0(15), orbit: { center: [KX, KY, KZ], radius: 36, radius2: 24, height: 11, height2: 7, a0: 2.5, a1: 1.15, lookY: 2.5 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [KX, KY, KZ], radius: 26, radius2: 18, height: 15, height2: 9, a0: 0.4, a1: 2.0, lookY: 2.5 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [sk.x + 12, sk.y + 5, sk.z + 11], look: [sk.x, sk.y + 0.6, sk.z] }, to: { pos: [sk.x + 6, sk.y + 1.6, sk.z + 5.5], look: [sk.x + 1.5, sk.y, sk.z + 1] }, push: 0, drift: 0.7 })
    .add({ t0: T0(18), orbit: { center: [0, 0, -1], radius: 125, radius2: 88, height: 62, height2: 38, a0: Math.PI + 0.9, a1: Math.PI + 0.1, lookY: 9 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [0, 0, -1], radius: 90, radius2: 72, height: 30, height2: 18, a0: Math.PI + 1.45, a1: Math.PI + 0.15, lookY: 22 }, push: 0 })
    .add({ t0: T0(20), orbit: { center: [GP.x, GP.y, GP.z], radius: 11, radius2: 5.5, height: 5, height2: 1.8, a0: Math.PI * 0.75 - 0.9, a1: Math.PI * 0.75 + 0.9, lookY: 1.1 }, push: 0, drift: 0 });

  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), T0(9), T0(14), at(/^21/), at(/^2$/), at(/^9/), at(/^8/), at(/^12/), T0(15) + 1.5, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.8, type: 'thud' }, { t: T0(15) + 1.5, type: 'thud' }, { t: T0(16) + 0.3, type: 'ding' });
  [T0(5) + 0.6, T0(6) + 1.5, T0(7) + 1.4, T0(10) + 0.6, T0(11) + 0.8, T0(12) + 1.0, T0(15) + 1.7, T0(16) + 0.4, T0(17) + 1.9, T0(18) + 1.0, T0(19) + 0.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: are the shots' look targets visible in the finished state?
  const occ = []; [bldg, key].forEach(o => o.traverse(x => x.isMesh && occ.push(x))); allSteps.forEach(s => occ.push(s));
  const update = t => updaters.forEach(f => f(t));
  for (let i = 0; i < dir.shots.length; i++) {
    const s = dir.shots[i], t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : timing.duration;
    if (s.t0 < T0(6)) continue;
    for (const u of [0.1, 0.5, 0.95]) {
      const tt = lerp(s.t0, t1, u); update(tt); dir.apply(tt); scene.updateMatrixWorld(true);
      const look = s.orbit ? [s.orbit.center[0], s.orbit.center[1] + (s.orbit.lookY ?? 0), s.orbit.center[2]] : new THREE.Vector3(...s.from.look).lerp(new THREE.Vector3(...s.to.look), u).toArray();
      if (!kit.isClear(occ.filter(m => m.visible && m.parent.visible), camera.position.toArray(), look, 7)) console.error(`BLOCKED shot ${i} @${tt.toFixed(1)}`);
    }
  }
  console.error(`lego-house: ${blocks.length} blocks, ${terr.length} terraces, ${allSteps.length} steps, ${houses.length} houses`);
  return { director: dir, update, sfx };
}
