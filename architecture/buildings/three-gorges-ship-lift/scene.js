// Three Gorges Ship Lift: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { makeLib, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const IN = (t, i, j = i) => t >= T0(i) && t < (S[j + 1] ? T0(j + 1) : 1e9);
  const U = (t, i, j = i) => clamp((t - T0(i)) / ((S[j + 1] ? T0(j + 1) : timing.duration) - T0(i)));
  const L = makeLib(THREE, kit, P);
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  // ---------------- key dimensions (metres) ----------------
  const UP = 113;                       // reservoir level above the river below
  const TW = 146;                       // tower height
  const PY = 149;                       // pulley axle height
  const DAMX0 = -80, DAMX1 = -64, CREST = 122;
  const LZ = 230, LHW = 17, LX0 = -64, CL = 58;   // lock flight: centre z, half width, start x, chamber length
  const lo = i => UP - 22.6 * (i + 1), hi = i => UP - 22.6 * i;

  // ---------------- landscape ----------------
  kit.water(scene, [2200, 2400], [1036, 0, 0]);                                   // river below the dam (x > -64)
  kit.water(scene, [1600, 2400], [DAMX0 - 800, UP, 0]);                           // reservoir
  const rock = 0x9c9a86, green = 0x7fa868, greenD = 0x6b9a5a;
  // gorge walls: left (z<-200) high mountain above the dam, low bank with a town downstream
  kit.box(scene, [700, 150, 420], greenD, [DAMX1 - 330, 0, -410]);
  kit.box(scene, [1100, 8, 230], 0xcfc6ae, [500, 0, -315]);
  const town = new THREE.Group(); town.position.y = 8; scene.add(town);
  kit.city(town, [90, -400, 640, -250], { seed: 4, minH: 6, maxH: 34, cell: 22, fill: 0.75 });
  kit.box(scene, [1100, 0.4, 10], 0x55595e, [500, 8, -222]);                       // riverside road
  const rT = rng(9);
  for (let i = 0; i < 70; i++) kit.tree(scene, [-40 + rT() * 640, 8, -206 - rT() * 30 - (i % 3) * 14], 1.6 + rT() * 1.4);
  const cars = [];
  for (let n = 0; n < 16; n++) cars.push({ c: kit.car(scene, [0, 8.2, n % 2 ? -219.5 : -224.5], P.cars[n % P.cars.length], n % 2 ? 0 : Math.PI), x0: n * 61, v: n % 2 ? 13 : -11 });
  on(t => cars.forEach(o => (o.c.position.x = -40 + (((o.x0 + o.v * t) % 660) + 660) % 660)));
  const viewers = kit.crowd(scene, 26, [-30, -214, 30, -208], 8, 21);
  kit.box(scene, [70, 0.6, 12], 0xe8e2d6, [0, 8, -211]);                          // viewing terrace
  // far hills
  const rH = rng(31), hillMat = kit.mat(green), hillMat2 = kit.mat(greenD);
  const hill = (x, z, r, h) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), rH() > 0.5 ? hillMat : hillMat2); m.scale.set(r, h, r * (0.8 + rH() * 0.4)); m.position.set(x, -h * 0.15, z); m.castShadow = m.receiveShadow = true; scene.add(m); };
  for (let i = 0; i < 22; i++) hill(-900 + i * 110, -760 - rH() * 160, 160 + rH() * 120, 160 + rH() * 160);
  for (let i = 0; i < 22; i++) hill(-900 + i * 110, 780 + rH() * 160, 160 + rH() * 120, 150 + rH() * 160);
  for (let i = 0; i < 10; i++) hill(-1100 - rH() * 200, -600 + i * 130, 200, 220 + rH() * 120);

  // ---------------- the dam (x -80..-64), with the ship-lift notch at z -9..9 ----------------
  const damC = 0xd9d4cb;
  kit.box(scene, [16, CREST, 191], damC, [(DAMX0 + DAMX1) / 2, 0, -104.5]);
  kit.box(scene, [16, CREST, 121], damC, [(DAMX0 + DAMX1) / 2, 0, 69.5]);
  kit.box(scene, [16, 104, 18], damC, [(DAMX0 + DAMX1) / 2, 0, 0]);
  const piers = [];
  for (let z = -196; z < 128; z += 12) if (Math.abs(z) > 14) piers.push([3, CREST + 3, 3.4, DAMX1 + 1.2, 0, z]);
  L.boxes(scene, piers, 0xc9c3b8);
  const damBands = []; for (let y = 20; y < CREST; y += 20) damBands.push([1.2, 1, 191, DAMX1 + 0.3, y, -104.5], [1.2, 1, 121, DAMX1 + 0.3, y, 69.5]);
  L.boxes(scene, damBands, 0xb9b3a8, { cast: false });
  kit.box(scene, [16, 1.5, 184], 0x6b6f73, [(DAMX0 + DAMX1) / 2, CREST, -104]); kit.box(scene, [16, 1.5, 116], 0x6b6f73, [(DAMX0 + DAMX1) / 2, CREST, 70]);     // crest road (open over the notch)
  const damCars = [];
  for (let n = 0; n < 10; n++) damCars.push({ c: kit.car(scene, [n % 2 ? -69.5 : -74.5, CREST + 1.5, 0], P.cars[(n + 3) % P.cars.length], n % 2 ? -Math.PI / 2 : Math.PI / 2), z0: n * 19, v: n % 2 ? 7 : -6 });
  on(t => damCars.forEach(o => (o.c.position.z = -196 + (((o.z0 + o.v * t) % 180) + 180) % 180)));
  const upCanal = kit.box(scene, [12, 9, 18], 0, [DAMX0 + 6, 104, 0], { material: kit.mat(P.water, { roughness: 0.35, metalness: 0.1 }) });
  const upGate = kit.box(scene, [2.4, 12, 18.6], 0x5b6670, [-66.5, 105, 0]);       // upper head gate (lifts to open)
  const upGateBeam = kit.box(scene, [4, 3, 24], 0x3f4a53, [-66.5, 148, 0]);
  for (const s of [1, -1]) kit.box(scene, [4, 47, 3], 0x3f4a53, [-66.5, 104, s * 10.5]);

  // ---------------- lock staircase (z = LZ) ----------------
  const lockWater = [], lockGates = [];
  const ridgeC = 0x8fa07a;
  for (let i = 0; i < 5; i++) {
    const x0 = LX0 + i * CL, xc = x0 + CL / 2, fl = lo(i) - 5, top = hi(i) + 3;
    kit.box(scene, [CL, Math.max(0.5, fl), 2 * LHW], 0x9e9a8c, [xc, 0, LZ]);                    // bed
    for (const s of [1, -1]) {
      kit.box(scene, [CL, top, 4], 0xd4cfc4, [xc, 0, LZ + s * (LHW + 2)]);                       // chamber walls
      kit.box(scene, [CL, top - 6, 90], ridgeC, [xc, 0, LZ + s * (LHW + 49)]);                     // rock ridge
    }
    const wm = kit.mat(P.water, { roughness: 0.35, metalness: 0.1, unique: true });
    const w = kit.box(scene, [CL - 1, 1, 2 * LHW - 0.2], 0, [xc, 0, LZ], { material: wm });
    lockWater.push({ m: w, fl });
    // mitre gates at the downstream end of chamber i
    const gx = x0 + CL, leaves = [];
    for (const s of [1, -1]) {
      const piv = new THREE.Group(); piv.position.set(gx, lo(i + 0) - 27.6 + 0.01, LZ + s * LHW); scene.add(piv);
      const hgt = hi(i) + 2 - (lo(i) - 27.6);
      kit.box(piv, [1.6, hgt, LHW], 0x8a96a0, [0, 0, -s * LHW / 2]);
      piv.userData.s = s; leaves.push(piv);
    }
    lockGates.push(leaves);
    const rails = []; for (let x = x0 + 2; x < x0 + CL; x += 3) for (const s of [1, -1]) rails.push([0.2, 1.1, 0.2, x, top, LZ + s * (LHW + 0.4)]);
    L.boxes(scene, rails, 0xf0f0f0, { cast: false });
  }
  // upper gate of the flight
  kit.box(scene, [16, 4, 2 * LHW], 0x4a5560, [DAMX0 + 8, UP - 30, LZ]);
  for (const s of [1, -1]) kit.box(scene, [16 + 0, UP + 6, 60], ridgeC, [(DAMX0 + DAMX1) / 2, 0, LZ + s * (LHW + 30)]);
  kit.box(scene, [16, UP - 1, 2 * LHW], damC, [(DAMX0 + DAMX1) / 2, 0, LZ]);
  kit.box(scene, [16, 0.2, 2 * LHW], 0, [(DAMX0 + DAMX1) / 2, UP - 0.6, LZ], { material: kit.mat(P.water, { roughness: 0.35, metalness: 0.1 }) });
  for (let i = 0; i < 40; i++) { const x = LX0 + rT() * 5 * CL, ci = clamp(Math.floor((x - LX0) / CL), 0, 4), sd = rT() > 0.5 ? 1 : -1; kit.tree(scene, [x, hi(ci) - 3, LZ + sd * (LHW + (sd > 0 ? 62 : 10) + rT() * (sd > 0 ? 30 : 70))], 2 + rT() * 1.5); }
  const lockShips = [];
  for (let i = 0; i < 5; i++) { const sh = L.ship(i % 2 ? 'cargo' : 'small'); sh.scale.setScalar(0.62); scene.add(sh); lockShips.push(sh); }
  const climber = L.ship('cargo'); climber.scale.setScalar(0.62); scene.add(climber);
  const queue = [0, 1, 2].map(n => { const s = L.ship(n % 2 ? 'small' : 'cargo'); s.scale.setScalar(0.62); scene.add(s); return s; });
  const clockG = L.clock(scene, 10); clockG.visible = false;
  const lblHours = kit.label(scene, 'HOURS…', [0, 0, 0], 8); lblHours.visible = false;

  // ---------------- ship lift: four towers ----------------
  const towerMat = kit.mat(0xe3ded4, { unique: true, transparent: true });
  const bandMat = kit.mat(0xc2bcb0, { unique: true, transparent: true });
  const lift = new THREE.Group(); scene.add(lift);
  const towers = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const g = new THREE.Group(); g.position.set(sx * 34, -2, sz * 23); lift.add(g);
    kit.box(g, [52, TW + 2, 18], 0, [0, 0, 0], { material: towerMat });
    const bands = [];
    for (let y = 10; y < TW; y += 12) { bands.push([52.4, 1.2, 18.4, 0, y, 0]); }
    for (let x = -22; x <= 22; x += 11) bands.push([1.4, TW + 2, 18.6, x, 0, 0]);
    L.boxes(g, bands, 0, { material: bandMat, cast: false });
    const top = []; for (let x = -25; x <= 25; x += 2.5) top.push([0.25, 1.4, 0.25, x, TW + 2, sz * 8.8]);
    for (let z = -8.5; z <= 8.5; z += 2.5) top.push([0.25, 1.4, 0.25, sx * 25.8, TW + 2, z]);
    L.boxes(g, top, 0xf0f0f0, { cast: false });
    L.boxes(g, [[52, 0.25, 0.25, 0, TW + 3.3, sz * 8.8], [0.25, 0.25, 18, sx * 25.8, TW + 3.3, 0]], 0xf0f0f0, { cast: false });
    towers.push(g);
  }
  // racks (inner gap faces x = ±8) and nut columns
  const rackBars = [], teeth = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    rackBars.push([0.6, TW, 2.4, sx * 7.7, 0, sz * 17]);
    for (let y = 0.6; y < TW; y += 1.2) teeth.push([0.6, 0.5, 2.4, sx * 7.1, y, sz * 17]);
    rackBars.push([1.0, TW, 7, sx * 7.5, 0, sz * 25], [2.5, TW, 1, sx * 6.75, 0, sz * 29]);
  }
  L.boxes(lift, rackBars, 0x4b535b);
  L.boxes(lift, teeth, 0x6c757e, { cast: false });
  const nutRibs = new THREE.InstancedMesh(L.unitBox, kit.mat(0x7b858e), 4 * Math.floor(TW / 0.9));
  { let n = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const sx of [1, -1]) for (const sz of [1, -1]) for (let y = 0.5; y < TW; y += 0.9) { e.set(0.2, 0, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(sx * 6.75, y, sz * 25), q, new THREE.Vector3(0.6, 0.28, 6.6)); nutRibs.setMatrixAt(n++, m4); }
    nutRibs.count = n; }
  lift.add(nutRibs);
  // pulleys on the tower tops + rope runs
  const ropeX = []; for (const sx of [1, -1]) for (let i = 0; i < 12; i++) ropeX.push(sx * (12 + i * 4));
  const pulleys = [];
  const pulGeo = new THREE.CylinderGeometry(3, 3, 1.2, 14), pulMat = kit.mat(0x59626b, { metalness: 0.3, roughness: 0.5 });
  const spokeMat = kit.mat(0xf2b632);
  for (const x of ropeX) for (const sz of [1, -1]) {
    const g = new THREE.Group(); g.position.set(x, PY, sz * 15.5); lift.add(g);
    const w = new THREE.Mesh(pulGeo, pulMat); w.rotation.z = Math.PI / 2; w.castShadow = true; g.add(w);
    kit.box(g, [1.4, 0.7, 5.6], 0, [0, 0, 0], { center: true, material: spokeMat });
    kit.box(lift, [0.8, 3.2, 0.8], 0x3f4a53, [x + 0.9, TW, sz * 15.5]);
    pulleys.push(g);
  }
  const ropeGeo = new THREE.CylinderGeometry(0.16, 0.16, 1, 5);
  const ropes = new THREE.InstancedMesh(ropeGeo, kit.mat(0x2b2f33), ropeX.length * 4); lift.add(ropes);
  const cwMat = kit.mat(0xe0743a, { unique: true });
  const cws = new THREE.InstancedMesh(L.unitBox, cwMat, ropeX.length * 2); lift.add(cws);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  function setRopes(ty) {
    let n = 0, c = 0; const cwTop = 140 - ty;
    for (const x of ropeX) for (const sz of [1, -1]) {
      const a = ty + 2, b = PY;                        // tank side
      _m4.compose(_v.set(x, (a + b) / 2, sz * 12.5), _q.identity(), _s.set(1, b - a, 1)); ropes.setMatrixAt(n++, _m4);
      _m4.compose(_v.set(x, (cwTop + b) / 2, sz * 18.5), _q.identity(), _s.set(1, b - cwTop, 1)); ropes.setMatrixAt(n++, _m4);
      _m4.compose(_v.set(x, cwTop - 5, sz * 18.5), _q.identity(), _s.set(3.4, 10, 6)); cws.setMatrixAt(c++, _m4);
    }
    ropes.instanceMatrix.needsUpdate = true; cws.instanceMatrix.needsUpdate = true;
    pulleys.forEach(p => (p.rotation.x = -ty / 3 * Math.sign(p.position.z)));
  }
  // lower head + approach channel
  for (const s of [1, -1]) { kit.box(lift, [6, 26, 4], 0xcfc9bd, [67, -2, s * 12]); L.boxes(lift, [[160, 3, 2, 150, -1, s * 14]], 0xd4cfc4); }
  kit.box(lift, [6, 3, 28], 0xb9b3a8, [67, 24, 0]);
  const loGate = kit.box(lift, [2, 7, 18.6], 0x5b6670, [66, -4.5, 0]);
  const bollards = []; for (let x = 76; x < 230; x += 9) for (const s of [1, -1]) bollards.push([0.8, 1.2, 0.8, x, 2, s * 14]);
  L.boxes(lift, bollards, 0xf2b632, { cast: false });

  // ---------------- the tank (group origin = its water surface) ----------------
  const tank = new THREE.Group(); lift.add(tank);
  const steel = 0x7f8a94, steelD = 0x5d6770;
  kit.box(tank, [124, 3, 22], steelD, [0, -6.5, 0]);
  const wallFar = kit.box(tank, [124, 8.5, 2], steel, [0, -6.5, -10]);
  const wallNearMat = kit.mat(steel, { unique: true, transparent: true });
  const wallNear = kit.box(tank, [124, 8.5, 2], 0, [0, -6.5, 10], { material: wallNearMat });
  const ribsN = [], ribsF = [];
  for (let x = -60; x <= 60; x += 4) { ribsF.push([0.6, 8.5, 0.6, x, -6.5, -11.3]); ribsN.push([0.6, 8.5, 0.6, x, -6.5, 11.3]); }
  L.boxes(tank, ribsF, 0x6b757e); const ribNear = L.boxes(tank, ribsN, 0x6b757e);
  const trail = []; for (let x = -60; x <= 60; x += 2) for (const s of [1, -1]) trail.push([0.15, 1.1, 0.15, x, 2, s * 10.5]);
  L.boxes(tank, trail, 0xffd25a, { cast: false });
  L.boxes(tank, [[124, 0.15, 0.15, 0, 3.1, 10.5], [124, 0.15, 0.15, 0, 3.1, -10.5]], 0xffd25a, { cast: false });
  const tankWaterMat = kit.mat(0x5aa7cc, { roughness: 0.3, metalness: 0.1, unique: true, transparent: true, opacity: 0.92 });
  const tankWater = kit.box(tank, [120, 3.5, 18], 0, [0, -3.5, 0], { material: tankWaterMat });
  const gates = [-1, 1].map(s => { const g = kit.box(tank, [2, 6.6, 18], 0xe8a23a, [s * 61, -3.6, 0]); g.userData.y0 = g.position.y; return g; });
  for (const s of [1, -1]) for (const z of [1, -1]) kit.box(tank, [3, 12, 2], steelD, [s * 61, -6.5, z * 10]);
  for (const s of [1, -1]) kit.box(tank, [3, 1.6, 22], steelD, [s * 61, 5.5, 0]);
  // drive brackets, pinions, safety screws (one per corner of the gap)
  const pinions = [], screws = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    kit.box(tank, [3, 4, 8], steelD, [sx * 4.6, -4, sz * 15]);
    const pg = new THREE.Group(); pg.position.set(sx * 4.6, -2, sz * 17.4); tank.add(pg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.6, 16), kit.mat(0x3d454d, { metalness: 0.3 })); wheel.rotation.x = Math.PI / 2; pg.add(wheel);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; const tth = kit.box(pg, [0.55, 0.7, 1.6], 0xd8483a, [Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0], { center: true }); tth.rotation.z = a; }
    kit.box(pg, [0.6, 3.6, 1.8], 0xf2b632, [0, 0, 0], { center: true });
    pg.userData.sx = sx; pinions.push(pg);
    kit.box(tank, [2, 1.6, 15], steelD, [sx * 4.8, 2, sz * 18]);
    const sc = L.screw(tank, 1.3, 12); sc.position.set(sx * 4.8, -8, sz * 25); screws.push(sc);
    kit.box(tank, [3.4, 1.4, 3.4], steelD, [sx * 4.8, 3.6, sz * 25]);
  }
  const screwMat = screws[0].children[0].material;

  // ---------------- ships ----------------
  const cruise = L.ship('cruise'); scene.add(cruise);
  const cargo = L.ship('cargo'); scene.add(cargo);
  const tug = L.ship('small'); scene.add(tug);
  const hookShip = L.ship('cruise'); scene.add(hookShip);

  // ---------------- overlays + props for beats ----------------
  const dimMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 });
  const dim113 = kit.rod(scene, [DAMX1 + 3.5, 0.5, -45], [DAMX1 + 3.5, UP, -45], 1.6, 0, { material: dimMat });
  const tick113 = [0.5, UP].map(y => kit.box(scene, [1, 1, 12], 0xffffff, [DAMX1 + 3.5, y - 0.5, -45]));
  const lbl113 = kit.label(scene, '113 m', [DAMX1 + 6, UP + 26, -50], 38);
  const dimA = kit.rod(scene, [-62, 0, 0], [62, 0, 0], 0.5, 0, { material: dimMat });
  dimA.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0));
  const dimB = kit.rod(scene, [0, 0, -11], [0, 0, 11], 0.5, 0, { material: dimMat });
  dimB.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
  const lbl120 = kit.label(scene, '120 m', [0, 0, 0], 9);
  const lbl18 = kit.label(scene, '18 m', [0, 0, 0], 8);
  const lbl3000 = kit.label(scene, '3,000 t SHIP', [0, 0, 0], 8);
  const lbl15500 = kit.label(scene, '≈ 15,500 t', [0, 0, 0], 12, { color: '#ffd9cf' });
  const lbl256 = kit.label(scene, '256 ROPES', [0, 0, 0], 16);
  const lbl400 = kit.label(scene, 'MOTORS: ≈ 400 t', [0, 0, 0], 2.6);
  const qBubble = kit.bubble(scene, 'Heavier?', [0, 0, 0], 13);
  const lblSpill = kit.label(scene, "= SHIP'S WEIGHT", [0, 0, 0], 8);
  const spillMat = kit.mat(0xc4ecff, { roughness: 0.3, unique: true, transparent: true, opacity: 0.9 });
  const spill = kit.box(scene, [1, 1, 1], 0, [0, 0, 0], { material: spillMat, center: true }); spill.castShadow = false;
  const dialG = L.dial(scene, 13); dialG.visible = false;
  const lblSame = kit.label(scene, 'SAME WEIGHT', [0, 0, 0], 6);
  const lblLocked = kit.label(scene, 'LOCKED', [0, 0, 0], 3.2, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl8 = kit.label(scene, 'CLIMB ≈ 8 MIN', [0, 0, 0], 12);
  const lbl40 = kit.label(scene, 'TRIP ≈ 40 MIN', [0, 0, 0], 16);
  const title = kit.label(scene, 'THREE GORGES SHIP LIFT', [0, 0, 0], 34);
  const sub = kit.label(scene, 'Yangtze River · China', [0, 0, 0], 17);
  const gus = kit.pigeon(scene, 3.6); gus.visible = false;
  const pals = [0, 1].map(() => kit.pigeon(scene, 2.2)); pals.forEach(p => (p.visible = false));
  const brag = kit.bubble(scene, 'Flew it myself!', [0, 0, 0], 1.9);
  const huh = kit.bubble(scene, 'Sure…', [0, 0, 0], 2.6);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.7);
  const overlays = [lbl113, lblHours, lbl120, lbl18, lbl3000, lbl15500, lbl256, lbl400, qBubble, lblSpill, lblSame, lblLocked, lbl8, lbl40, title, sub, brag, huh, next];
  overlays.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const placeShip = (sh, x, y, z, ry = 0) => { sh.visible = true; sh.position.set(x, y, z); sh.rotation.y = ry; };
  const wake = (sh, on) => (sh.userData.wake.visible = on);
  const bob = (sh, t, k = 1) => { sh.rotation.z = Math.sin(t * 1.7) * 0.012 * k; sh.rotation.x = Math.sin(t * 1.3) * 0.01 * k; };

  // tank height per beat
  function tankY(t) {
    if (t < T0(6)) return 0;
    if (IN(t, 6)) return 6 * prog(t, T0(6) + D(6) * 0.75, D(6) * 0.4, ease.in);
    if (IN(t, 7)) return lerp(26, 40, U(t, 7));
    if (IN(t, 8)) return lerp(44, 50, U(t, 8));
    if (IN(t, 9, 10)) return lerp(12, 104, prog(t, T0(10), D(10) + 0.4, ease.inOut));
    if (IN(t, 11)) return lerp(58, 68, U(t, 11));
    if (IN(t, 12)) return 0;
    if (IN(t, 13, 15)) return UP;
    if (IN(t, 16)) return 70 + 9 * prog(t, T0(16), D(16) * 0.55, ease.out);
    if (IN(t, 17)) return lerp(62, UP, prog(t, T0(17), D(17) * 0.62, ease.inOut));
    if (IN(t, 18)) return lerp(14, UP, prog(t, T0(18), D(18) * 0.45, ease.inOut));
    return lerp(UP, 4, prog(t, T0(19) + 0.6, timing.duration - T0(19) - 0.6, ease.inOut));
  }

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.2, 1.4));
    const ty = tankY(t);
    const liftOn = t >= T0(4);
    // S4 towers rise
    const grow = t < T0(4) ? 0 : prog(t, T0(4) + 0.1, D(4) * 0.8, ease.out);
    lift.visible = liftOn; lift.scale.y = Math.max(0.001, grow);
    tank.position.y = ty + (IN(t, 8) ? Math.sin(t * 38) * 0.35 * (1 - U(t, 8) * 0.5) : 0) + (IN(t, 16) && t > T0(16) + D(16) * 0.55 ? -0.4 * prog(t, T0(16) + D(16) * 0.55, 0.15) : 0);
    setRopes(ty);
    // ghost towers: S10 (rope cutaway), S13-15 (Archimedes cutaway)
    const ghost = IN(t, 9, 10) ? prog(t, T0(10), 0.5) : IN(t, 13, 15) ? 1 : 0;
    towerMat.opacity = 1 - 0.85 * ghost; bandMat.opacity = 1 - 0.85 * ghost; towerMat.depthWrite = bandMat.depthWrite = ghost < 0.5;
    cws.visible = ghost > 0.2;
    const cut = IN(t, 13, 15) ? 1 : 0;
    wallNear.visible = !cut; ribNear.visible = !cut;
    tankWaterMat.opacity = cut ? 0.72 : 0.92;
    // pinions + screws turn with the tank (stop when locked in S16)
    pinions.forEach(p => (p.rotation.z = -ty / 2.2 * p.userData.sx));
    const locked = IN(t, 16) && t > T0(16) + D(16) * 0.55;
    screws.forEach(s => (s.rotation.y = ty * 1.4));
    screwMat.color.setHex(locked && Math.sin((t - T0(16)) * 18) > -0.3 ? 0xe8402f : 0x9aa3ab);

    // gates: tank ends (s=-1 upstream, +1 downstream) + heads
    let gDown = 0, gUp = 0;
    if (IN(t, 4, 6)) gDown = 1 - prog(t, T0(6) + D(6) * 0.55, D(6) * 0.2);
    if (IN(t, 4)) gDown = prog(t, T0(4) + D(4) * 0.7, 0.6);
    if (IN(t, 12)) gDown = 1;
    if (IN(t, 13, 15)) gUp = 1;
    if (IN(t, 18)) gUp = prog(t, T0(18) + D(18) * 0.48, 0.5);
    if (t >= T0(19)) gUp = 1 - prog(t, T0(19), 0.5);
    gates[0].position.y = gates[0].userData.y0 - 7.5 * gUp; gates[1].position.y = gates[1].userData.y0 - 7.5 * gDown;
    upGate.position.y = 105 + 31 * gUp; loGate.position.y = -4.5 - 8 * gDown;
    loGate.visible = ty < 2;

    // ---- ships ----
    [cruise, cargo, tug, hookShip, climber, ...lockShips, ...queue].forEach(s => (s.visible = false));
    // S0 hook: cruise ship heading for the dam
    if (t < T0(1)) { placeShip(hookShip, 300 - 14 * t, 0, 4, 0); wake(hookShip, true); bob(hookShip, t); }
    // S1-S3 lock flight
    if (IN(t, 1, 3)) {
      lockShips.forEach((s, i) => { if (i === 4 || (IN(t, 2, 3) && (i === 3 || i === 2))) return; placeShip(s, LX0 + i * CL + CL / 2 + 2, (i % 2 ? hi(i) : lo(i)), LZ, 0); wake(s, false); bob(s, t); });
      queue.forEach((s, n) => { placeShip(s, LX0 + 5 * CL + 40 + n * 42, 0, LZ + (n % 2 ? 6 : -6), 0); wake(s, false); bob(s, t + n); });
    }
    // lock water levels + gates
    const lv = [0, 1, 2, 3, 4].map(i => Math.max(0.4, i % 2 ? hi(i) : lo(i)));
    const gOpen = [0, 0, 0, 0, 0];
    if (IN(t, 1)) { lockShips[4].visible = true; placeShip(lockShips[4], LX0 + 4 * CL + CL / 2 + lerp(30, 0, U(t, 1)), lo(4), LZ, 0); wake(lockShips[4], true); gOpen[4] = 1 - U(t, 1); }
    if (IN(t, 2, 3)) {
      // climber: chamber 4 -> 3 -> 2, time-lapse
      const u = U(t, 2, 3), seg = [0.0, 0.3, 0.42, 0.72, 0.84, 1.0];
      const f4 = prog(u, seg[0], seg[1] - seg[0], ease.inOut), m43 = prog(u, seg[1], seg[2] - seg[1]), f3 = prog(u, seg[2], seg[3] - seg[2], ease.inOut), m32 = prog(u, seg[3], seg[4] - seg[3]), f2 = prog(u, seg[4], seg[5] - seg[4], ease.inOut);
      lv[4] = lerp(0.4, hi(4), f4); lv[3] = lerp(lo(3), hi(3), f3); lv[2] = lerp(lo(2), lerp(lo(2), hi(2), 0.6), f2);
      const cx = (i) => LX0 + i * CL + CL / 2;
      let x, y;
      if (u < seg[1]) { x = cx(4); y = lv[4]; } else if (u < seg[2]) { x = lerp(cx(4), cx(3), m43); y = hi(4); } else if (u < seg[3]) { x = cx(3); y = lv[3]; } else if (u < seg[4]) { x = lerp(cx(3), cx(2), m32); y = hi(3); } else { x = cx(2); y = lv[2]; }
      placeShip(climber, x, y, LZ, 0); wake(climber, (u > seg[1] && u < seg[2]) || (u > seg[3] && u < seg[4])); bob(climber, t);
      gOpen[3] = Math.sin(clamp((u - seg[1] + 0.02) / (seg[2] - seg[1] + 0.04)) * Math.PI);
      gOpen[2] = Math.sin(clamp((u - seg[3] + 0.02) / (seg[4] - seg[3] + 0.04)) * Math.PI);
    }
    lockWater.forEach(({ m, fl }, i) => { const h = Math.max(0.5, lv[i] - fl); m.scale.y = h; m.position.y = fl + h / 2; });
    lockGates.forEach((leaves, i) => leaves.forEach(p => (p.rotation.y = p.userData.s * -1.35 * gOpen[i])));
    clockG.visible = IN(t, 2, 3);
    if (clockG.visible) { const c = climber.position, kc = prog(t, T0(2), 0.55, ease.back); clockG.position.set(c.x - 16, c.y + 18, LZ - 2); clockG.lookAt(c.x + 30, c.y + 44, LZ + 37); clockG.rotateZ((1 - kc) * Math.PI * 2); kit.popScale(clockG, kc); clockG.userData.set(Math.pow(U(t, 2, 3), 1.3) * 3.2); }
    show(lblHours, t, T0(3) + 0.3, T0(4)); lblHours.position.set(climber.position.x - 12, climber.position.y + 16, LZ - 30);

    // S4-S6: cruise ship arrives and floats into the tank
    if (IN(t, 4, 6)) {
      const k = IN(t, 6) ? prog(t, T0(6) - 0.3, D(6) * 0.6, ease.out) : 0;
      const x0 = IN(t, 4) ? lerp(300, 250, U(t, 4)) : IN(t, 5) ? lerp(200, 185, U(t, 5)) : lerp(185, 0, k);
      placeShip(cruise, x0, ty, 0, 0); wake(cruise, k < 0.95 && x0 > 66); bob(cruise, t, x0 > 62 ? 1 : 0.2);
    }
    if (IN(t, 7, 8) || IN(t, 9, 11) || IN(t, 16, 17)) { placeShip(cruise, -6, ty + tank.position.y - ty, 0, 0); wake(cruise, false); }
    // S12: queue of different ships at the lower approach
    if (IN(t, 12)) {
      const u = U(t, 12);
      placeShip(tug, 105 - 10 * u, 0, 0, 0); placeShip(cargo, 170 - 8 * u, 0, 0, 0); placeShip(cruise, 262 - 6 * u, 0, 0, 0);
      [tug, cargo, cruise].forEach((s, n) => { wake(s, true); bob(s, t + n); });
    }
    show(qBubble, t, T0(12) + 0.5, T0(13)); qBubble.position.set(112, 30, 0);
    // S13-S15: Archimedes at the top. A ship enters from the reservoir, its own weight of water spills out
    if (IN(t, 13, 15)) {
      const k = prog(t, T0(13), (T0(15) - T0(13)) * 0.8, ease.out);
      const x = lerp(-200, -4, k);
      placeShip(cruise, x, UP, 0, Math.PI); wake(cruise, k < 0.97); bob(cruise, t, x < -62 ? 1 : 0.3);
      if (IN(t, 15)) { const s2 = prog(t, T0(15) + 0.4, D(15) * 0.8, ease.inOut); cruise.position.x = lerp(-4, -150, s2); }
      // spilled water: volume follows how much of the hull is inside the tank
      const inside = clamp((x + 62 + 44) / 88);
      const sv = IN(t, 15) ? 1 : inside, flow = IN(t, 15) ? 1 : prog(t, T0(14), D(14), ease.inOut);
      spill.visible = sv > 0.02 && !IN(t, 15);
      spill.scale.set(10 + 18 * sv, 3 + 10 * sv * (1 - flow * 0.4), 17);
      spill.position.set(-80 - 10 * sv - 22 * flow, UP + 1.5 + 5 * sv * (1 - flow * 0.4), 0);
    } else spill.visible = false;
    show(lblSpill, t, T0(14) + 1.2, T0(15)); lblSpill.position.set(spill.position.x, UP + 24, 0);
    dialG.visible = IN(t, 15);
    if (dialG.visible) { kit.popScale(dialG, prog(t, T0(15), 0.4, ease.back)); dialG.position.set(-14, UP + 14, 36); dialG.lookAt(18, 131, 84); dialG.userData.set(0.62 + Math.sin(t * 9) * 0.008); }
    show(lblSame, t, T0(15) + 0.5, T0(16)); lblSame.position.set(-14, UP + 34, 36);

    // S7 labels
    dimA.visible = dimB.visible = IN(t, 7);
    if (IN(t, 7)) { dimA.position.set(-62, ty + 7, -14); kit.growRod(dimA, prog(t, T0(7) + 0.2, 0.9)); dimB.position.set(66, ty + 7, -11); kit.growRod(dimB, prog(t, T0(7) + 2.0, 0.6)); }
    show(lbl120, t, T0(7) + 0.5, T0(8)); lbl120.position.set(-20, ty + 22, -8);
    show(lbl18, t, T0(7) + 2.2, T0(8)); lbl18.position.set(70, ty + 12, 0);
    show(lbl3000, t, T0(7) + 3.4, T0(8)); lbl3000.position.set(-6, ty + 52, 0);
    show(lbl15500, t, T0(8) + 2.0, T0(9)); lbl15500.position.set(62, ty + 12, 0);
    show(lbl256, t, T0(10) + 0.8, T0(11)); lbl256.position.set(0, 142, 0);
    show(lbl400, t, T0(11) + 0.6, T0(12)); lbl400.position.set(2, tank.position.y + 6.2, 24);
    show(lblLocked, t, T0(16) + D(16) * 0.58, T0(17)); lblLocked.position.set(1.6, tank.position.y + 7.5, 25);
    show(lbl8, t, T0(18) + 0.3, T0(18) + D(18) * 0.55); lbl8.position.set(-40, tank.position.y + 40, 0);
    show(lbl40, t, T0(18) + D(18) * 0.58, T0(19)); lbl40.position.set(-110, UP + 45, 0);
    show(title, t, T0(19) + 0.5, 1e9); title.position.set(-10, 240, 0);
    show(sub, t, T0(19) + 1.0, 1e9); sub.position.set(-10, 212, 0);

    // S0 dimension line
    const g113 = prog(t, 1.2, 2.4, ease.out);
    dim113.visible = t < T0(1); kit.growRod(dim113, t < T0(1) ? g113 : 0);
    tick113.forEach((m, n) => (m.visible = t < T0(1) && g113 > (n ? 0.98 : 0.02)));
    show(lbl113, t, 3.0, T0(1));

    // S17 Gus rides the bow, brags at the top
    gus.visible = false; pals.forEach(p => (p.visible = false)); gus.scale.setScalar(IN(t, 17) ? 2.6 : 4.6);
    if (IN(t, 17)) {
      placeShip(cruise, -6, tank.position.y, 0, 0); wake(cruise, false);
      gus.visible = true; gus.position.set(-6 - 45, tank.position.y + 2.0, 0); gus.rotation.y = Math.PI + 0.75 + 0.2 * Math.sin(t * 1.5); gus.userData.flap(t, false);
      gus.rotation.z = 0; gus.position.y += Math.abs(Math.sin(t * 3)) * 0.15;
      pals.forEach((p, n) => { p.visible = true; p.position.set(-66.5, 117.1, n ? -5 : 5); p.rotation.y = Math.PI * 0.0 + (n ? 0.5 : -0.5); p.userData.flap(t, false); });
    }
    show(brag, t, T0(17) + D(17) * 0.6, T0(18)); brag.position.set(-51 + 0.45 * 2.4, tank.position.y + 1.2, -0.89 * 2.4);
    show(huh, t, T0(17) + D(17) * 0.85, T0(18)); huh.position.set(-66.5, 124, 5);
    // S18 finale: ship sails out at the top
    if (IN(t, 18)) {
      const k = prog(t, T0(18) + D(18) * 0.55, D(18) * 0.5, ease.in);
      placeShip(cruise, lerp(-6, -120, k), tank.position.y, 0, 0); wake(cruise, k > 0.05); bob(cruise, t, k);
    }
    if (t >= T0(19)) { placeShip(cruise, -120 - (t - T0(19)) * 12, UP, 0, 0); wake(cruise, true); bob(cruise, t); }
    // S19-S20 Gus flies to the tower top
    const perch = gusP;
    if (t >= T0(19) + 1.2) {
      gus.visible = true; const k = prog(t, T0(19) + 1.0, (T0(20) - 0.15) - (T0(19) + 1.0), ease.out);
      gus.position.set(lerp(150, perch[0], k), lerp(185, perch[1], k), lerp(130, perch[2], k));
      gus.rotation.y = lerp(-2.2, 0.3, k) + (k > 0.99 ? Math.sin((t - T0(20)) * 4) * 0.45 : 0);
      gus.userData.flap(t, true);
    }
    next.position.set(perch[0] + gR[0] * 4.2, perch[1] + 3.8, perch[2] + gR[2] * 4.2);
    show(next, t, T0(20) + 0.6, 1e9);

    // S5 glint: crowds
    viewers.forEach((p, n) => (p.position.y = 8 + Math.abs(Math.sin(t * 6 + n)) * 0.15));
    focusSun(t < T0(1) ? 150 : IN(t, 1, 3) ? 100 : 0, IN(t, 1, 3) ? LZ : 0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(THREE, new Director(camera));
  const ty = t => tankY(t);
  const gusP = [57.5, TW + 1.45, 31.8], gD = [0.5, 0, 0.86], gR = [0.86, 0, -0.5];
  dir.follow(0, (t, u) => {
    const sx = 300 - 14 * t, k = ease.inOut(clamp((t - 2.0) / 3.3));
    return { pos: [322 - 27 * t, lerp(6.5, 46, k), lerp(21, 78, k)], look: [lerp(sx - 22, -64, k), lerp(5, 92, k), lerp(4, -16, k)] };
  });
  dir.add({ t0: T0(1), from: { pos: [270, 46, LZ + 30], look: [170, 30, LZ] }, to: { pos: [150, 70, LZ + 40], look: [40, 80, LZ - 6] }, ease: ease.linear, push: 0, drift: 0 });
  dir.follow(T0(2), (t, u) => { const c = climber.position; const k = ease.out(u); return { pos: [c.x + lerp(105, 18, k), c.y + lerp(72, 50, k), LZ + lerp(62, 32, k)], look: [c.x - 8, c.y + 2, LZ - 4] }; });
  dir.add({ t0: T0(4), from: { pos: [175, 20, 98], look: [20, 36, 0] }, to: { pos: [130, 84, 88], look: [0, 92, 0] }, ease: ease.linear, push: 0, drift: 0 });
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(124, 80, k), lerp(14, 28, k), lerp(10, 2, k)], look: [lerp(55, -20, k), lerp(0, 2, k), 0] }; });
  dir.follow(T0(7), (t, u) => { const y = ty(t); return { pos: [lerp(140, 84, u), y + lerp(34, 46, u), lerp(7, -3, u)], look: [lerp(-20, -6, u), y, 0] }; });
  dir.add({ t0: T0(8), from: { pos: [126, 4, 32], look: [30, 46, 0] }, to: { pos: [84, 10, 8], look: [30, 52, 0] }, ease: ease.linear, push: 0, drift: 0 });
  dir.add({ t0: T0(9), from: { pos: [44, 159, 2], look: [30, PY, 15] }, to: { pos: [22, 155, 3], look: [36, PY, 15] }, ease: ease.linear, push: 0, drift: 0 });
  dir.add({ t0: T0(10), from: { pos: [-48, 84, 104], look: [0, 76, 0] }, to: { pos: [58, 92, 100], look: [0, 78, 0] }, ease: ease.linear, push: 0, drift: 0 });
  dir.follow(T0(11), (t, u) => { const y = ty(t); return { pos: [lerp(-6, -1, u), y + lerp(7, 3, u), lerp(44, 36, u)], look: [5, y + 0.5, 19] }; });
  dir.add({ t0: T0(12), from: { pos: [300, 9, 30], look: [200, 5, 0] }, to: { pos: [140, 16, 34], look: [30, 10, 0] }, ease: ease.linear, push: 0, drift: 0 });
  dir.add({ t0: T0(13), from: { pos: [-60, 156, 100], look: [-62, 112, 0] }, to: { pos: [14, 146, 86], look: [-20, 112, 0] }, ease: ease.linear, push: 0, drift: 0 });
  dir.follow(T0(16), (t, u) => { const y = tank.position.y; return { pos: [lerp(3, -1, u), y + lerp(-5, 1, u), lerp(46, 38, u)], look: [-4.8, y, 25] }; });
  dir.follow(T0(17), (t, u) => { const y = tank.position.y; return { pos: [lerp(-43, -49, u), y + lerp(6.5, 5.5, u), lerp(10, 8, u)], look: [-56, y + lerp(4, 5, u), 0] }; });
  dir.follow(T0(18), (t, u) => { const y = tank.position.y; return { pos: [lerp(160, 92, u), y + lerp(34, 26, u), lerp(5, 2, u)], look: [lerp(-30, -90, u), y + 4, 0] }; });
  dir.add({ t0: T0(19), from: { pos: [300, 112, 275], look: [-20, 100, 0] }, to: { pos: [185, 160, 185], look: [0, 128, 0] }, ease: ease.linear, push: 0, drift: 0 });
  dir.follow(T0(20), (t, uu) => { const u = 0.3 * uu + 0.7 * ease.out(uu), d = lerp(26, 21, u), lat = lerp(-20, 10, u), lo = lerp(11, -3, u), ly = gusP[1] + 2.76 + 0.24 * 0.9326 * d;
    return { pos: [gusP[0] + gD[0] * d + gR[0] * lat, ly + 0.2 * d, gusP[2] + gD[2] * d + gR[2] * lat], look: [gusP[0] + gR[0] * lo, ly, gusP[2] + gR[2] * lo] }; });

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => re.test(w.w) && w.s >= after) || {}).s;
  dir.punch([T0(2), T0(5), T0(9), T0(13), at(/^113/), at(/^120/), at(/^3,?000/), at(/^15/), at(/^256/), at(/^400/), at(/^40/, T0(18)), T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sfx
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [3.0, T0(3) + 0.3, T0(7) + 0.5, T0(7) + 2.2, T0(7) + 3.4, T0(8) + 2.0, T0(10) + 0.8, T0(11) + 0.6, T0(12) + 0.5, T0(14) + 1.2, T0(15) + 0.5, T0(17) + D(17) * 0.6, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + D(6) * 0.7, type: 'thud' }, { t: T0(16) + D(16) * 0.55, type: 'thud' }, { t: T0(13), type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // labels draw on top; warn when a visible overlay touches the caption band (42-58% of frame height)
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const baseApply = dir.apply.bind(dir), _p = new THREE.Vector3();
  dir.apply = t => {
    const i = baseApply(t); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    overlays.forEach(o => {
      if (!o.visible) return; o.updateMatrixWorld();
      const c = o.center, h = o.scale.y;
      const yb = _p.setFromMatrixPosition(o.matrixWorld).addScaledVector(up, -c.y * h).project(camera).y;
      const yt = _p.setFromMatrixPosition(o.matrixWorld).addScaledVector(up, (1 - c.y) * h).project(camera).y;
      const top = (1 - yt) / 2, bot = (1 - yb) / 2;
      if (bot > 0.42 && top < 0.58 && top > -0.2 && bot < 1.2) console.error(`BAND t=${t.toFixed(2)} ${o.material.map.image ? '' : ''}#${overlays.indexOf(o)} ${(top * 100).toFixed(0)}-${(bot * 100).toFixed(0)}%`);
    });
    return i;
  };
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
