// Hagia Sophia — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { R, AY, BY, WH, DY, H1, H2, PW, instBoxes, pendentiveGeo, cornerGapGeo, archRingGeo, tympanumGeo, capGeo, capRadius,
  cityBlocks, cart, ship, minaret, withFollow, liveLabel, aimRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : 1e9);
  const W = words || [];
  const atw = (i, re) => (W.find(w => w.s >= T0(i) - 0.05 && w.s <= T1(i) + 0.2 && re.test(w.w.toLowerCase())) || {}).s;
  const hide = (...os) => os.forEach(o => (o.visible = false));
  const sc = (o, k) => o.scale.setScalar(Math.max(0.001, k));
  const mesh = (parent, geo, m, [x, y, z] = [0, 0, 0], cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };

  // ---------------- land, sea, streets ----------------
  kit.water(scene, [4000, 4000], [0, -0.5, 0]);
  const LAND = { x0: -900, x1: 260, z0: -900, z1: 330 };
  kit.plane(scene, [LAND.x1 - LAND.x0, LAND.z1 - LAND.z0], 0xdccdb0, [(LAND.x0 + LAND.x1) / 2, 0, (LAND.z0 + LAND.z1) / 2]);
  kit.box(scene, [LAND.x1 - LAND.x0, 2.2, 3], 0xcdbb98, [(LAND.x0 + LAND.x1) / 2, -0.6, LAND.z1]);     // sea walls
  kit.box(scene, [3, 2.2, LAND.z1 - LAND.z0], 0xcdbb98, [LAND.x1, -0.6, (LAND.z0 + LAND.z1) / 2]);
  const PZ = { x: 95, z: 80 };                                                                       // plaza around the church
  kit.plane(scene, [PZ.x * 2, PZ.z * 2], 0xe8dcc4, [0, 0.03, 0]);
  const SZ = 95, SX = 120;                                                                           // hook street (E-W) + N-S street
  kit.plane(scene, [LAND.x1 - LAND.x0, 18], 0x9a9184, [(LAND.x0 + LAND.x1) / 2, 0.05, SZ]);
  kit.plane(scene, [16, LAND.z1 - LAND.z0], 0x9a9184, [SX, 0.05, (LAND.z0 + LAND.z1) / 2]);
  const pj = [];
  for (let x = -PZ.x + 5; x < PZ.x; x += 5) pj.push({ p: [x, 0.06, 0], s: [0.14, 0.03, PZ.z * 2] });
  for (let z = -PZ.z + 5; z < PZ.z; z += 5) pj.push({ p: [0, 0.06, z], s: [PZ.x * 2, 0.03, 0.14] });
  instBoxes(scene, kit.mat(0xd3c5a8, { unique: true }), pj, false);
  const skip = (x, z) => (Math.abs(x) < PZ.x + 4 && Math.abs(z) < PZ.z + 4) || Math.abs(z - SZ) < 9.5 || Math.abs(x - SX) < 9 || x > LAND.x1 - 8 || z > LAND.z1 - 8;
  cityBlocks(scene, kit, rng, { x0: -560, z0: -460, x1: 260, z1: 330, cell: 16, seed: 9, skip });
  const rT = rng(21);
  for (let n = 0; n < 26; n++) kit.tree(scene, [-PZ.x + 4 + rT() * 8, 0, -PZ.z + 6 + n * 6], 1.2 + rT() * 0.5);
  for (let n = 0; n < 26; n++) kit.tree(scene, [PZ.x - 4 - rT() * 8, 0, -PZ.z + 6 + n * 6], 1.2 + rT() * 0.5);
  // market stalls along the hook street (colourful awnings, close to the camera)
  const rS = rng(33);
  for (let x = -300; x < -100; x += 9) for (const s of [-1, 1]) {
    if (rS() < 0.3) continue;
    const g = new THREE.Group(); g.position.set(x + rS() * 3, 0, SZ + s * 7.2); scene.add(g);
    kit.box(g, [4.5, 1.0, 2.2], 0x8a6a4a, [0, 0, 0]);
    kit.box(g, [4.8, 0.2, 2.8], [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xffffff][Math.floor(rS() * 5)], [0, 2.6, -s * 0.3]);
    for (const dx of [-2.2, 2.2]) kit.box(g, [0.15, 2.6, 0.15], 0x5a3d28, [dx, 0, -s * 1.2]);
    for (let k = 0; k < 4; k++) kit.box(g, [0.7, 0.5, 0.7], [0xf2c14e, 0xe86a5c, 0x9ccf7a, 0xd99a74][k], [-1.5 + k, 1.0, 0]);
  }

  // traffic: ox carts in Byzantine times, cars from S18 on
  const lanes = [{ z: SZ - 2.6, v: 7 }, { z: SZ + 2.6, v: -6 }, { x: SX - 2.4, v: 7 }, { x: SX + 2.4, v: -7 }];
  const vehicles = [], rV = rng(4);
  lanes.forEach((L, li) => {
    for (let n = 0; n < 18; n++) {
      const rot = L.z != null ? (L.v > 0 ? 0 : Math.PI) : (L.v > 0 ? -Math.PI / 2 : Math.PI / 2);
      const c = cart(scene, kit, [0x8a5a3a, 0x9c6b45, 0x7a4b30][n % 3]); c.rotation.y = rot;
      kit.person(c, [-1.6, 1.2, 0], 0.9);
      const car = kit.car(scene, [0, 0, 0], P.cars[(n + li) % P.cars.length], rot);
      vehicles.push({ c, car, L, d0: n * 44 + rV() * 20, v: L.v * (0.9 + rV() * 0.25) });
    }
  });
  const walkers = [], rW = rng(8);
  for (let n = 0; n < 110; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), side: n % 4, d0: rW() * 900, v: (rW() < 0.5 ? -1 : 1) * (1.3 + rW() * 0.6), off: rW() * 2 });
  on(t => {
    const modern = t >= T0(18);
    vehicles.forEach((o, n) => {
      const d = -450 + (((o.d0 + o.v * t) % 700) + 700) % 700;
      for (const g of [o.c, o.car]) { if (o.L.z != null) g.position.set(d, 0, o.L.z); else g.position.set(o.L.x, 0, d * 0.9 + 30); }
      o.c.visible = !modern; o.car.visible = modern;
      if (!modern) o.c.userData.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 8 + n + k * 1.7) * 0.4));
    });
    walkers.forEach((w, n) => {
      const d = -450 + (((w.d0 + w.v * t) % 700) + 700) % 700, bob = Math.abs(Math.sin(t * 8 + n)) * 0.1;
      if (w.side === 0) w.p.position.set(d, bob, SZ - 5.8 - w.off * 0.3);
      else if (w.side === 1) w.p.position.set(d, bob, SZ + 5.8 + w.off * 0.3);
      else if (w.side === 2) w.p.position.set(SX - 6 - w.off * 0.3, bob, d * 0.9 + 30);
      else w.p.position.set(SX + 6 + w.off * 0.3, bob, d * 0.9 + 30);
    });
  });
  // ships on the Marmara (south) and the Bosphorus (east)
  const ships = [], rB = rng(14);
  for (let n = 0; n < 14; n++) {
    const s = ship(scene, kit, [0x6b4a2f, 0x7d5636, 0x5a3d28][n % 3], [0xf4ecd8, 0xe8c9a0, 0xf6f2e8][n % 3]);
    ships.push({ s, east: n % 2 === 0, lane: n % 2 === 0 ? 300 + rB() * 160 : 370 + rB() * 180, d0: rB() * 900, v: (rB() < 0.5 ? -1 : 1) * (5 + rB() * 4) });
  }
  on(t => ships.forEach((o, n) => {
    const d = -500 + (((o.d0 + o.v * t) % 1000) + 1000) % 1000;
    if (o.east) { o.s.position.set(o.lane, 0, d); o.s.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { o.s.position.set(d, 0, o.lane); o.s.rotation.y = o.v > 0 ? 0 : Math.PI; }
    o.s.rotation.z = Math.sin(t * 1.3 + n) * 0.04;
  }));

  // ---------------- S0: the plot, builders, ghost dome ----------------
  const plot = new THREE.Group(); scene.add(plot);
  for (let k = 0; k < 24; k++) { const sx = k < 12 ? -1 : 1, q = (k % 12) / 11; kit.box(plot, [0.35, 1.4, 0.35], 0xb07a45, [k % 2 ? sx * (R + PW) : lerp(-R - PW, R + PW, q), 0, k % 2 ? lerp(-R - PW, R + PW, q) : sx * (R + PW)]); }
  const builders = kit.crowd(plot, 26, [-30, -30, 30, 30], 0, 5);
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0xff6b3d, wireframe: true, transparent: true, opacity: 0.6, fog: false });
  const ghost = new THREE.Group(); scene.add(ghost);
  mesh(ghost, new THREE.SphereGeometry(R + 3, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), ghostMat, [0, 0, 0], false);
  const lblDome = kit.label(scene, 'ONE GIANT DOME', [0, BY + R + 8, 0], 8);
  const lbl6 = kit.label(scene, 'UNDER 6 YEARS', [0, BY + R + 8, 0], 8);

  // ---------------- S1-S3: the naive square hall ----------------
  const stone = kit.mat(0xe2cdb0, { unique: true }), stoneD = kit.mat(0xd1b48f, { unique: true });
  const hall = new THREE.Group(); scene.add(hall);
  for (const [w, d, x, z] of [[2 * R + 2, 2, 0, R + 1], [2 * R + 2, 2, 0, -R - 1], [2, 2 * R + 2, R + 1, 0], [2, 2 * R + 2, -R - 1, 0]]) {
    kit.box(hall, [w, BY, d], 0, [x, 0, z], { material: stone });
    for (let y = 6; y < BY - 4; y += 9) kit.box(hall, [w + 0.2, 0.8, d + 0.2], 0, [x, y, z], { material: stoneD });
  }
  const gapMat = kit.mat(0xff3b1f, { unique: true, emissive: 0xff2a00, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });
  gapMat.side = THREE.DoubleSide;
  const gaps = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => mesh(scene, cornerGapGeo(sx, sz), gapMat, [0, BY + 0.25, 0], false));
  const lblGap = kit.label(scene, 'THIN AIR!', [R * 0.75, BY + 3, R * 0.75], 3.6, { color: '#ff4a2e', stroke: '#ffffff' });

  // ---------------- S4: piers, arches, pendentives ----------------
  const core = new THREE.Group(); scene.add(core);
  const piers = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => {
    const piv = new THREE.Group(); piv.position.set(sx * (R + PW / 2), 0, sz * (R + PW / 2)); core.add(piv);
    kit.box(piv, [PW, AY, PW], 0, [0, 0, 0], { material: stone });
    kit.box(piv, [PW + 0.6, 1.2, PW + 0.6], 0, [0, AY - 1.2, 0], { material: stoneD });
    kit.box(piv, [PW + 0.6, 1.0, PW + 0.6], 0, [0, 0, 0], { material: stoneD });
    piv.userData = { sx, sz }; return piv;
  });
  const archMat = kit.mat(0xc98d5e, { unique: true });          // brick arches
  const arches = [0, 1, 2, 3].map(k => {
    const a = k * Math.PI / 2;                                    // side normal direction: (sin a, cos a)
    const piv = new THREE.Group(); piv.rotation.y = a; core.add(piv);
    const inner = new THREE.Group(); inner.position.set(0, AY, R); piv.add(inner);
    mesh(inner, archRingGeo(R, R + 1.6, PW), archMat);
    piv.userData = { a }; return { piv, inner };
  });
  const pendMat = kit.mat(0xe9d6b8, { unique: true }); pendMat.side = THREE.DoubleSide;
  const pend = mesh(core, pendentiveGeo(), pendMat, [0, 0, 0]);
  const pendGlow = kit.mat(0xffd27a, { unique: true, emissive: 0xffb43a, emissiveIntensity: 0 }); pendGlow.side = THREE.DoubleSide;

  // drum / window ring (solid at first, 40 windows from S10) + ledge
  const drum = new THREE.Group(); drum.position.y = BY; scene.add(drum);
  const drumMat = kit.mat(0xe2cdb0, { unique: true }); drumMat.side = THREE.DoubleSide;
  const drumSolid = mesh(drum, new THREE.CylinderGeometry(R + 0.6, R + 0.6, WH, 40, 1, true), drumMat, [0, WH / 2, 0]);
  const ledge = mesh(drum, new THREE.CylinderGeometry(R + 2.2, R + 2.2, 0.5, 40), stoneD, [0, 0.25, 0]);
  const NW = 40, winPiers = [], panes = [];
  const paneOff = kit.mat(0xe2cdb0, { unique: true }), paneOn = new THREE.MeshBasicMaterial({ color: 0xffc23a, fog: false });
  for (let k = 0; k < NW; k++) {
    const a = (k / NW) * Math.PI * 2, b = ((k + 0.5) / NW) * Math.PI * 2;
    winPiers.push({ p: [(R + 0.6) * Math.sin(a), WH / 2 + 0.25, (R + 0.6) * Math.cos(a)], s: [1.1, WH, 1.9], r: a });
    const pn = new THREE.Mesh(new THREE.BoxGeometry(1.25, WH - 0.9, 0.3), paneOff); pn.position.set((R + 0.4) * Math.sin(b), WH / 2 + 0.1, (R + 0.4) * Math.cos(b)); pn.rotation.y = b; drum.add(pn); panes.push(pn);
  }
  const winPierMesh = instBoxes(drum, stone, winPiers);
  const lbl40 = liveLabel(scene, [0, DY + H1 + 5, 0], 5.5, { maxChars: 3 });
  // the one closed window (Gus gag): faces +z, on the camera side
  const GUSK = 0, gb = ((GUSK + 0.5) / NW) * Math.PI * 2;
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(1.4, WH - 0.7, 0.35), kit.mat(0x7a4b30)); shutter.position.set((R + 0.75) * Math.sin(gb), WH / 2 + 0.1, (R + 0.75) * Math.cos(gb)); shutter.rotation.y = gb; drum.add(shutter);
  const GW = V3((R + 1.0) * Math.sin(gb), BY + WH / 2 + 0.1, (R + 1.0) * Math.cos(gb));   // window centre (world)

  // ---------------- domes ----------------
  const domeOut = kit.mat(0x9aa3ab, { unique: true });           // lead-grey roof
  const gold = kit.mat(0xd9b04f, { unique: true, emissive: 0xc8952e, emissiveIntensity: 0.85, metalness: 0.2, roughness: 0.5 }); gold.side = THREE.BackSide;
  // first, shallow dome in 8 wedges (so it can break apart)
  const dome1 = new THREE.Group(); dome1.position.y = DY; scene.add(dome1);
  const wedges = [];
  for (let i = 0; i < 8; i++) {
    const piv = new THREE.Group(); dome1.add(piv);
    mesh(piv, capGeo(H1, 0.7, i * Math.PI / 4, Math.PI / 4, 8), domeOut);
    mesh(piv, capGeo(H1, 0, i * Math.PI / 4, Math.PI / 4, 8), gold, [0, -0.05, 0], false);
    const mid = (i + 0.5) * Math.PI / 4; piv.userData = { dx: Math.sin(mid), dz: Math.cos(mid), i };
    wedges.push(piv);
  }
  // rebuilt, steeper dome with 40 ribs
  const dome2 = new THREE.Group(); dome2.position.y = DY; scene.add(dome2);
  mesh(dome2, capGeo(H2, 0.7, 0, Math.PI * 2, 48), domeOut);
  mesh(dome2, capGeo(H2, 0, 0, Math.PI * 2, 48), gold, [0, -0.05, 0], false);
  const Rs2 = capRadius(H2), ribMat = kit.mat(0xd7dbde, { unique: true });
  const ribs = [];
  for (let k = 0; k < NW; k++) {
    const a = (k / NW) * Math.PI * 2, th0 = Math.acos((Rs2 - H2) / Rs2);
    const g = new THREE.Group(); g.rotation.y = a; g.position.y = H2 - Rs2; dome2.add(g);
    const rb = new THREE.Mesh(new THREE.TorusGeometry(Rs2 + 0.75, 0.28, 4, 10, th0 - 0.04), ribMat);
    rb.rotation.z = Math.PI / 2 - th0 + 0.02; rb.rotation.y = -Math.PI / 2; g.add(rb); ribs.push(g);
  }
  const lblSteep = kit.label(scene, 'TALLER + STEEPER', [0, DY + H2 + 10, 0], 5.2);

  // push arrows (S6-S8 outward, S13 downward)
  const arrowMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.35 });
  const mkArrow = () => { const g = new THREE.Group(); scene.add(g); const sh = mesh(g, new THREE.CylinderGeometry(0.7, 0.7, 7, 8), arrowMat, [0, 3.5, 0], false); const hd = mesh(g, new THREE.ConeGeometry(1.8, 3.2, 8), arrowMat, [0, 8.6, 0], false); return g; };
  const outArrows = [0, 1, 2, 3].map(k => mkArrow());
  const downArrows = [0, 1, 2, 3].map(k => mkArrow());
  const lblPush = kit.label(scene, 'PUSH!', [0, DY + H1 + 10, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' });
  const rod31 = kit.rod(scene, [-R, DY + 0.6, R + 3], [R, DY + 0.6, R + 3], 0.35, 0xe8402f);
  const lbl31 = kit.label(scene, '31 m', [0, DY + 5, R + 3], 4.4);

  // ---------------- S8: half domes, buttresses, aisles, tympana, narthex ----------------
  const semi = [1, -1].map(s => {
    const g = new THREE.Group(); scene.add(g);
    const inner = new THREE.Group(); inner.position.set(s * R, 0, 0); g.add(inner);
    const m = kit.mat(0x9aa3ab, { unique: true }); m.side = THREE.DoubleSide;
    mesh(inner, new THREE.SphereGeometry(R + 0.6, 24, 8, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI / 2), m, [0, AY, 0]);
    const g2 = kit.mat(0xd9b04f, { unique: true, emissive: 0xb88a2a, emissiveIntensity: 0.3 }); g2.side = THREE.BackSide;
    mesh(inner, new THREE.SphereGeometry(R, 24, 8, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI / 2), g2, [0, AY - 0.05, 0], false);
    const wm = kit.mat(0xe2cdb0, { unique: true }); wm.side = THREE.DoubleSide;
    mesh(inner, new THREE.CylinderGeometry(R + 0.6, R + 0.6, AY, 24, 1, true, s > 0 ? 0 : Math.PI, Math.PI), wm, [0, AY / 2, 0]);
    for (const y of [8, 16]) mesh(inner, new THREE.CylinderGeometry(R + 0.9, R + 0.9, 0.8, 24, 1, true, s > 0 ? 0 : Math.PI, Math.PI), stoneD, [0, y, 0]);
    g.userData.s = s; return g;
  });
  const outer = new THREE.Group(); scene.add(outer);          // aisles + galleries + narthex + tympana
  const aisleH = 20;
  const aisles = [1, -1].map(s => { const g = new THREE.Group(); outer.add(g); kit.box(g, [4 * R, aisleH, 16], 0, [0, 0, s * (R + 8.5)], { material: stone });
    for (const y of [5, 12.5]) for (let x = -2 * R + 3; x < 2 * R; x += 4.2) kit.box(g, [1.6, 3.2, 16.3], 0x5d6a77, [x, y, s * (R + 8.5)]);
    kit.box(g, [4 * R + 1, 1.2, 17], 0x9aa3ab, [0, aisleH, s * (R + 8.5)]); return g; });
  const narthex = new THREE.Group(); outer.add(narthex);
  kit.box(narthex, [12, 18, 2 * R + 34], 0, [-2 * R - 6, 0, 0], { material: stone });
  kit.box(narthex, [13, 1.2, 2 * R + 35], 0x9aa3ab, [-2 * R - 6, 18, 0]);
  for (let z = -R - 14; z <= R + 14; z += 5) kit.box(narthex, [12.3, 5, 2], 0x5d6a77, [-2 * R - 6, 4, z]);
  const tymps = [1, -1].map(s => { const g = new THREE.Group(); outer.add(g);
    const m = mesh(g, tympanumGeo(R, 1.2), stone, [0, AY, s * (R + 1.8)]); m.position.z -= 0.6;
    for (let r = 0; r < 2; r++) for (let k = -3; k <= 3; k++) kit.box(g, [1.6, 3.4, 1.6], 0x5d6a77, [k * 3.6, AY + 2 + r * 5, s * (R + 1.8)]);
    return g; });
  const buttresses = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const g = new THREE.Group(); g.position.set(sx * (R + PW / 2), 0, sz * (R + 14)); scene.add(g);
    kit.box(g, [7, AY + 10, 14], 0, [0, 0, 0], { material: stoneD });
    kit.box(g, [7.6, 1.2, 14.6], 0x9aa3ab, [0, AY + 10, 0]);
    buttresses.push(g);
  }
  const lblHalf = kit.label(scene, 'HALF DOMES', [2 * R - 2, AY + R + 6, 0], 6);
  const lblButt = kit.label(scene, 'BUTTRESSES', [0, AY + 22, R + 20], 6);

  // ---------------- S11: the dome floats on light, hung from a golden chain ----------------
  const floor = mesh(scene, new THREE.CylinderGeometry(R + 10, R + 10, 0.2, 32), kit.mat(0xcfc3ae), [0, 0.1, 0], false);
  const chain = new THREE.Group(); scene.add(chain);
  const chainMat = kit.mat(0xf2c14e, { unique: true, emissive: 0xd99a1a, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.35 });
  for (let k = 0; k < 60; k++) { const l = mesh(chain, new THREE.TorusGeometry(0.9, 0.26, 6, 12), chainMat, [0, 1.1 + k * 1.75, 0], false); l.rotation.y = k % 2 ? Math.PI / 2 : 0; }
  const glowRing = mesh(scene, new THREE.CylinderGeometry(R + 0.2, R + 0.2, 2.4, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.0, side: THREE.DoubleSide, fog: false, depthWrite: false }), [0, DY + 1.2, 0], false);
  const lblChain = kit.label(scene, 'FLOATING?', [0, DY + H1 + 6, 0], 5);

  // ---------------- S12: collapse dust ----------------
  const dustMat = kit.mat(0xcbbfa8, { unique: true, transparent: true, opacity: 0.8 });
  const dust = [], rD = rng(55);
  for (let n = 0; n < 26; n++) { const m = mesh(scene, new THREE.IcosahedronGeometry(1, 0), dustMat, [0, 0, 0], false); m.userData = { a: rD() * 6.28, r: 2 + rD() * 12, up: 4 + rD() * 18, s: 2 + rD() * 4 }; dust.push(m); }
  const lblCrash = kit.label(scene, 'CRASH!', [0, DY + 4, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' });

  // ---------------- S14-S15: masons' brick wall (thick mortar), in the south plaza ----------------
  const WZ = 58, WX = -12, NC = 9, NB = 12, BL = 1.8, BH = 0.55, MH = 0.5, WT = 1.6;
  const wallG = new THREE.Group(); wallG.position.set(WX, 0, WZ); scene.add(wallG);
  const brickMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(BL - 0.08, BH, WT), kit.mat(0xb8643c, { unique: true }), NC * NB);
  const mortMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(NB * BL + 0.4, MH, WT - 0.1), kit.mat(0xf1e9d8, { unique: true }), NC);
  for (const m of [brickMesh, mortMesh]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; wallG.add(m); }
  const masons = [0, 1, 2, 3].map(k => kit.person(wallG, [-4 + k * 6.5, 0, 2.4 + (k % 2) * 0.8], 1));
  const trowels = masons.map(p => { const tr = kit.box(p, [0.5, 0.08, 0.3], 0x777777, [0.45, 1.1, 0.2]); return tr; });
  const lblMortar = kit.label(scene, 'MORTAR ≈ BRICK', [WX + NB * BL / 2, NC * (BH + MH) + 1.8, WZ], 2.0);
  const yardStack = []; for (let k = 0; k < 6; k++) yardStack.push(kit.box(wallG, [BL * 2, BH, WT * 1.4], 0xb8643c, [-6, k * BH, 0.5]));
  const dw = new THREE.Object3D();
  const setWall = (sway, build) => {
    for (let c = 0; c < NC; c++) {
      const y0 = c * (BH + MH), off = sway * Math.sin(Math.PI * c / (NC * 1.6)) * (c / NC);
      const shown = c < build;
      dw.rotation.set(0, 0, 0);
      dw.position.set(NB * BL / 2 + off, y0 + MH / 2, 0); dw.scale.set(1, shown ? 1 : 0.001, 1); dw.updateMatrix(); mortMesh.setMatrixAt(c, dw.matrix);
      for (let b = 0; b < NB; b++) {
        dw.position.set(b * BL + (c % 2 ? BL / 2 : 0) + off, y0 + MH + BH / 2, 0); dw.scale.set(1, shown ? 1 : 0.001, 1); dw.updateMatrix(); brickMesh.setMatrixAt(c * NB + b, dw.matrix);
      }
    }
    brickMesh.instanceMatrix.needsUpdate = true; mortMesh.instanceMatrix.needsUpdate = true;
  };

  // ---------------- S17-S18: minarets, counters, tourists ----------------
  const minarets = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => { const g = minaret(scene, kit, 58); g.position.set(sx * (2 * R + 12), 0, sz * (R + 24)); return g; });
  const lblBig = kit.label(scene, 'BIGGEST CATHEDRAL', [0, DY + H2 + 29, 0], 7);
  const lbl1000 = liveLabel(scene, [0, DY + H2 + 11, 0], 7, { maxChars: 10 });
  const lbl4 = kit.label(scene, '4 MINARETS', [0, DY + H2 + 14, 0], 7);
  const lbl1500 = kit.label(scene, '~1500 YEARS', [0, DY + H2 + 14, 0], 7);
  const tourists = [], rP = rng(12);
  for (let n = 0; n < 120; n++) tourists.push({ p: kit.person(scene, [0, 0, 0]), x: -PZ.x + 8 + rP() * (2 * PZ.x - 16), z: R + 36 + rP() * 18, a: rP() * 6.28, sp: 0.6 + rP() * 0.8 });

  // ---------------- finale ----------------
  const title = kit.label(scene, 'HAGIA SOPHIA', [0, DY + H2 + 49, 0], 18);
  const sub = kit.label(scene, 'Istanbul · 537 AD', [0, DY + H2 + 18, 0], 8);
  const gus = kit.pigeon(scene, 1.8); gus.visible = false;
  const bonk = kit.label(scene, 'BONK!', [0, 0, 0], 1.3, { color: '#ff4a2e', stroke: '#ffffff' });
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0);
  const stars = [0, 1, 2].map(k => mesh(scene, new THREE.OctahedronGeometry(0.28, 0), kit.mat(0xffd23a, { unique: true, emissive: 0xffc400, emissiveIntensity: 0.8 }), [0, 0, 0], false));

  hide(lblDome, lbl6, lblGap, lbl40, lblSteep, lblPush, rod31, lbl31, lblHalf, lblButt, lblChain, lblCrash, lblMortar, lblBig, lbl1000, lbl4, lbl1500, title, sub, bonk, next);

  // ---------------- timeline ----------------
  const sunBase = V3(120, 200, 140);
  on(t => {
    const g = prog(t, T0(19) - 0.3, 1.6);
    setGolden(g);
    let sunI = 2.6, hemiK = 1;
    if (inS(t, 11)) { hemiK = 1.25; }
    sun.intensity = sunI; hemi.intensity = (1.5 - 0.5 * g) * hemiK;
    const focus = inS(t, 0) ? V3(-120, 0, SZ) : inS(t, 14, 15) ? V3(0, 0, WZ) : V3(0, 0, 0);
    sun.target.position.copy(focus); sun.position.set(focus.x + 120 + 120 * g, 200 - 140 * g, focus.z + 140); sun.target.updateMatrixWorld();

    // S0 plot + ghost dome + builders
    plot.visible = t < T0(4);
    builders.forEach((p, n) => { p.position.set(Math.sin(t * 0.6 + n) * (8 + n % 5 * 3.5), Math.abs(Math.sin(t * 7 + n)) * 0.1, Math.cos(t * 0.45 + n * 2) * (8 + n % 4 * 4)); p.visible = t < T0(1) || (Math.abs(p.position.x) > R + 2 || Math.abs(p.position.z) > R + 2); });
    ghost.visible = t < T0(1) + 0.4;
    if (ghost.visible) { const k = prog(t, 1.4, 0.8, ease.back); ghost.scale.setScalar(Math.max(0.01, k)); ghost.position.y = BY * k; ghost.rotation.y = t * 0.4; ghostMat.opacity = 0.6 * (1 - prog(t, T0(1), 0.4)); }
    const t6 = atw(0, /^six/) ?? T0(0) + 4;
    vis(lblDome, t, 2.6, t6); if (lblDome.visible) pop(lblDome, t, 2.6);
    vis(lbl6, t, t6, T0(1)); if (lbl6.visible) pop(lbl6, t, t6);

    // S1-S4 naive hall: rises, then sinks away as the piers come up
    const hallUp = prog(t, T0(1) + 0.1, 1.2, ease.out), hallDown = prog(t, T0(4) + 0.2, 1.4, ease.in);
    hall.visible = t >= T0(1) && hallDown < 0.99;
    hall.scale.y = Math.max(0.001, hallUp * (1 - hallDown));
    // corner gaps glow (S3 into S4 until the pendentives close them)
    const gapK = inS(t, 3) ? 0.55 + 0.45 * Math.sin((t - T0(3)) * 9) : inS(t, 4) ? 1 - prog(t, T0(4) + 3.0, 1.4) : 0;
    gaps.forEach(m => { m.visible = gapK > 0.02; m.scale.setScalar(Math.max(0.01, inS(t, 3) ? prog(t, T0(3) + 0.3, 0.5, ease.back) : 1)); });
    gapMat.opacity = 0.85 * clamp(gapK); gapMat.emissiveIntensity = 0.4 + 0.8 * clamp(gapK);
    vis(lblGap, t, T0(3) + 0.8, T0(4)); if (lblGap.visible) pop(lblGap, t, T0(3) + 0.8);

    // S4 piers rise, arches swing up, pendentives fill the corners
    core.visible = t >= T0(4);
    piers.forEach((p, k) => { const kk = prog(t, T0(4) + 0.2 + k * 0.15, 1.0, ease.out); p.scale.set(1, Math.max(0.001, kk), 1); });
    const tArch = atw(4, /^swing/) ?? T0(4) + 2.0;
    arches.forEach((a, k) => { const kk = prog(t, tArch + k * 0.18, 0.8, ease.back); a.inner.rotation.x = -(1 - kk) * Math.PI / 2; a.inner.visible = kk > 0.001; });
    const tFill = atw(4, /^fill/) ?? T0(4) + 3.4;
    const pk = prog(t, tFill, 1.1, ease.out);
    pend.visible = pk > 0.001; pend.scale.set(1, 1, 1); pend.position.y = -(1 - pk) * 14; pend.material = inS(t, 4) && pk < 1 ? pendGlow : pendMat;
    pendGlow.emissiveIntensity = 0.5 * Math.sin(pk * Math.PI);

    // drum + ledge rise in S5
    const dk = prog(t, T0(5), 0.6, ease.out);
    drum.visible = t >= T0(5); drum.scale.y = Math.max(0.001, dk);
    // S10 windows: solid ring gives way, panes light up one by one
    const tw40 = T0(10) + 0.5, nOpen = t < tw40 ? 0 : Math.min(NW, 1 + Math.floor((NW - 1) * prog(t, tw40, Math.max(1.2, D(10) - 0.9), ease.linear)));
    drumSolid.visible = t < tw40;
    winPierMesh.visible = t >= tw40;
    panes.forEach((m, k) => { const order = (k - GUSK + NW + 20) % NW; const open = t >= tw40 && order < nOpen; m.material = open ? paneOn : paneOff; m.visible = t >= tw40; m.scale.setScalar(open && order === nOpen - 1 ? 1.25 : 1); });
    shutter.visible = t >= T0(16) && t < T0(17);
    vis(lbl40, t, tw40, T0(11)); if (lbl40.visible) { lbl40.userData.set(String(nOpen)); pop(lbl40, t, tw40); }

    // dome 1: drops onto the hall (S1), wobbles (S2-S3), hovers (S4), lands on the ring (S5), crashes (S12)
    const drop = prog(t, T0(1) + 1.3, 0.7, ease.in);
    dome1.visible = t >= T0(1) + 1.3 && t < T0(12) + 3.6;
    let dy = -WH + 30 * (1 - drop), rx = 0, rz = 0;
    if (inS(t, 2, 3)) { rx = Math.sin(t * 7) * 0.035; rz = Math.cos(t * 5.3) * 0.035; dy -= inS(t, 3) ? 0.8 * prog(t, T0(3), 1.5) : 0; }
    if (inS(t, 4)) { dy = lerp(-WH - 0.8, 12, prog(t, T0(4), 0.9, ease.out)); rx = Math.sin(t * 2) * 0.02; }
    if (t >= T0(5)) dy = lerp(12, 0, prog(t, T0(5) + 0.4, 0.8, ease.in));
    if (inS(t, 6)) { dy += Math.abs(Math.sin((t - T0(6)) * 9)) * 0.25; }
    if (inS(t, 11)) { dy += 2.2 * prog(t, T0(11) + 0.3, 1.2, ease.inOut) + Math.sin(t * 2) * 0.3 * prog(t, T0(11) + 0.3, 1.2); }
    dome1.position.y = DY + dy; dome1.rotation.set(rx, 0, rz);
    // collapse
    const shake12 = inS(t, 12) ? prog(t, T0(12) + 0.3, 1.0) : 0;
    const tFall = atw(12, /^crash/) ?? T0(12) + 3.0;
    wedges.forEach((w, i) => {
      const k = prog(t, tFall - 0.55 + (i % 3) * 0.1, 1.1, ease.in), u = w.userData;
      w.position.set(-u.dx * 3 * k, -DY * 0.92 * k + (inS(t, 12) ? Math.sin(t * 40 + i) * 0.15 * shake12 : 0), -u.dz * 3 * k);
      w.rotation.set(u.dz * 1.1 * k, 0, -u.dx * 1.1 * k);
    });
    dust.forEach(m => { const k = prog(t, tFall + 0.05, 1.4, ease.out), u = m.userData; m.visible = t >= tFall + 0.05 && t < T0(13) + 0.6; m.position.set(u.r * Math.sin(u.a) * (0.5 + k), BY - 6 + u.up * k, u.r * Math.cos(u.a) * (0.5 + k)); m.scale.setScalar(Math.max(0.01, u.s * (0.4 + k))); });
    dustMat.opacity = 0.85 * (1 - prog(t, T0(13), 0.6));
    vis(lblCrash, t, tFall + 0.1, T0(13)); if (lblCrash.visible) pop(lblCrash, t, tFall + 0.1);

    // dome 2: rebuilt taller from S13 (grows up from the ring), ribs pop
    const d2 = prog(t, T0(13) + 0.3, 1.4, ease.out);
    dome2.visible = t >= T0(13) + 0.3; dome2.scale.set(1, Math.max(0.001, d2), 1);
    ribs.forEach((r, k) => { r.visible = t >= T0(13) + 1.2 + k * 0.03; });
    vis(lblSteep, t, T0(13) + 1.4, T0(14)); if (lblSteep.visible) pop(lblSteep, t, T0(13) + 1.4);

    // S6-S8 outward push arrows; S13 downward arrows
    const burst = inS(t, 6, 7) ? prog(t, T0(6) + 0.3, 1.4) : inS(t, 8) ? 1 - prog(t, T0(8) + 0.3, 1.2) : 0;
    outArrows.forEach((a, k) => {
      const ang = k * Math.PI / 2 + Math.PI / 4; a.visible = burst > 0.02;
      const wob = Math.sin(t * 9 + k) * 0.6;
      a.position.set(Math.sin(ang) * (R + 3 + burst * 3 + wob), DY + 1.5, Math.cos(ang) * (R + 3 + burst * 3 + wob));
      a.rotation.set(0, 0, 0); a.rotateY(ang); a.rotateX(Math.PI / 2); a.scale.setScalar(Math.max(0.01, burst));
    });
    piers.forEach(p => { const u = p.userData, tilt = burst * 0.035 * (1 + 0.3 * Math.sin(t * 8)); p.rotation.set(u.sz * tilt, 0, -u.sx * tilt); });
    arches.forEach(a => { a.inner.position.z = R + burst * 1.2; });
    vis(lblPush, t, T0(6) + 0.6, T0(7)); if (lblPush.visible) pop(lblPush, t, T0(6) + 0.6);
    const dA = inS(t, 13) ? prog(t, T0(13) + 1.6, 0.6, ease.back) : 0;
    downArrows.forEach((a, k) => { const ang = k * Math.PI / 2; a.visible = dA > 0.01; a.position.set(Math.sin(ang) * (R - 2), DY + H2 + 6 - ((t * 4) % 2), Math.cos(ang) * (R - 2)); a.rotation.set(Math.PI, 0, 0); a.scale.setScalar(Math.max(0.01, dA * 0.8)); });

    // S5 dimension
    const t31 = atw(5, /^thirty|^31/) ?? T0(5) + 1.8;
    vis(rod31, t, t31, T0(6)); vis(lbl31, t, t31, T0(6)); if (lbl31.visible) pop(lbl31, t, t31);

    // S8 half domes slide in, then buttresses + aisles rise
    const tHalf = atw(8, /^half/) ?? T0(8) + 0.6, tButt = atw(8, /^buttress/) ?? T0(8) + 3.0;
    semi.forEach((g, k) => { const kk = prog(t, tHalf - 0.3 + k * 0.2, 1.0, ease.out); g.visible = t >= tHalf - 0.3; g.position.x = g.userData.s * 70 * (1 - kk); g.position.y = 10 * Math.sin(kk * Math.PI); });
    const bk = prog(t, tButt - 0.4, 1.1, ease.out);
    outer.visible = t >= tButt - 0.4; outer.scale.y = Math.max(0.001, bk);
    buttresses.forEach((b, k) => { const kk = prog(t, tButt - 0.2 + k * 0.12, 0.8, ease.back); b.visible = kk > 0.001; b.scale.y = Math.max(0.001, kk); });
    vis(lblHalf, t, tHalf + 0.5, tButt); if (lblHalf.visible) pop(lblHalf, t, tHalf + 0.5);
    vis(lblButt, t, tButt + 0.3, T0(9)); if (lblButt.visible) pop(lblButt, t, tButt + 0.3);

    // S11 interior life
    const fl = inS(t, 11) ? prog(t, T0(11) + 0.3, 1.2, ease.inOut) : 0;
    chain.visible = fl > 0; chain.position.set(0, DY + H1 + 2.2 * fl + Math.sin(t * 2) * 0.3 * fl, 0); chain.scale.y = Math.max(0.001, fl); chain.rotation.y = t * 0.4;
    glowRing.visible = fl > 0; glowRing.material.opacity = 0.55 * fl;
    vis(lblChain, t, T0(11) + 1.6, T0(12)); if (lblChain.visible) { lblChain.position.y = DY + H1 + 8 + 2.2 * fl; pop(lblChain, t, T0(11) + 1.6); }
    floor.visible = t >= T0(9);

    // S14-S15 brick wall: courses go up, then the wall flexes
    wallG.visible = inS(t, 14, 15);
    if (wallG.visible) {
      const build = NC * prog(t, T0(14) - 0.2, D(14) + 0.9, ease.linear) + 0.5;
      const sway = inS(t, 15) ? 1.3 * Math.sin((t - T0(15)) * 5.5) * prog(t, T0(15) + 1.2, 0.6) : 0;
      setWall(sway, build);
      masons.forEach((m, k) => { m.position.x = -4 + k * 6.5 + Math.sin(t * 1.5 + k) * 1.2; trowels[k].rotation.x = Math.sin(t * 10 + k) * 0.6; });
      wallG.position.x = WX + (inS(t, 15) ? Math.sin((t - T0(15)) * 11) * 0.12 * prog(t, T0(15) + 1.2, 0.6) : 0);
    }
    const tm = atw(15, /^thick/) ?? T0(15) + 1.2;
    vis(lblMortar, t, tm, T0(16)); if (lblMortar.visible) pop(lblMortar, t, tm);

    // S16 Gus bonks the closed window; S19-S20 Gus on the crown
    let gusOn = false;
    const tB = T0(16) + 2.1;
    if (inS(t, 16)) {
      gusOn = true;
      const out = V3(GW.x - 16, GW.y + 7, GW.z + 20), nrm = V3(Math.sin(gb), 0, Math.cos(gb));
      if (t < tB) { const k = prog(t, T0(16), tB - T0(16), ease.in); gus.position.copy(out.clone().lerp(GW.clone().addScaledVector(nrm, 0.9), k)); gus.lookAt(GW.x, GW.y, GW.z); gus.rotateY(-Math.PI / 2); gus.userData.flap(t, true); gus.rotation.z = 0; }
      else { const k = prog(t, tB, 0.8, ease.in); gus.position.copy(GW.clone().addScaledVector(nrm, lerp(0.9, 1.6, k))); gus.position.y = lerp(GW.y, BY + 0.55, k); gus.rotation.set(0, gb - Math.PI / 2, lerp(0, -1.3, prog(t, tB, 0.3))); gus.userData.flap(t, false); }
    } else if (t >= T0(19) + 1.6) {
      gusOn = true; const k = prog(t, T0(19) + 1.6, 1.8, ease.out), top = DY + H2 + 0.7;
      gus.position.set(lerp(-34, 0.4, k), top + lerp(26, 0, k), lerp(30, 0.8, k)); gus.rotation.set(0, -0.9 + (k > 0.98 ? Math.sin(t * 2.5) * 0.3 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    vis(bonk, t, tB, T0(17)); if (bonk.visible) { bonk.position.set(GW.x + 2.2 * Math.sin(gb) + 2.2, GW.y + 2.6, GW.z + 2.2 * Math.cos(gb)); pop(bonk, t, tB); }
    stars.forEach((s, k) => { s.visible = inS(t, 16) && t > tB + 0.5; const a = t * 5 + k * 2.1; s.position.set(gus.position.x + Math.cos(a) * 0.9, gus.position.y + 1.4, gus.position.z + Math.sin(a) * 0.9); s.rotation.y = t * 6; });
    vis(next, t, T0(20) + 0.5, 1e9); if (next.visible) { next.position.set(1.2, DY + H2 + 3.8, 1.4); pop(next, t, T0(20) + 0.5); }

    // S17 counters; S18 minarets rise + 1500
    const t1000 = atw(17, /^thousand|^1000|^1,000/) ?? T0(17) + 3.5;
    vis(lblBig, t, T0(17) + 0.6, T0(18)); if (lblBig.visible) pop(lblBig, t, T0(17) + 0.6);
    vis(lbl1000, t, T0(17) + 1.2, T0(18)); if (lbl1000.visible) { const n = Math.round(1000 * prog(t, T0(17) + 1.2, Math.max(0.8, t1000 - T0(17) - 0.9), ease.out)); lbl1000.userData.set(`${n} YEARS`); pop(lbl1000, t, T0(17) + 1.2); }
    const tMin = atw(18, /^four|^4/) ?? T0(18) + 1.2, t1500 = atw(18, /^fifteen|^1500|^1,500/) ?? T0(18) + 3.2;
    minarets.forEach((m, k) => { const kk = prog(t, tMin - 0.6 + k * 0.2, 0.9, ease.back); m.visible = kk > 0.001; m.scale.set(1, Math.max(0.001, kk), 1); });
    vis(lbl4, t, tMin, t1500 - 0.1); if (lbl4.visible) pop(lbl4, t, tMin);
    vis(lbl1500, t, t1500, T0(19)); if (lbl1500.visible) pop(lbl1500, t, t1500);
    tourists.forEach((q, n) => { q.p.visible = t >= T0(17); const x = q.x + Math.sin(t * 0.25 * q.sp + q.a) * 6, z = q.z + Math.cos(t * 0.2 * q.sp + q.a * 1.3) * 4; q.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.08, z); });

    // S19 title
    vis(title, t, T0(19) + 0.5, T0(19) + 2.7); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(19) + 2.7); if (sub.visible) pop(sub, t, T0(19) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const shake = (t, amp) => [Math.sin(t * 31) * amp, Math.cos(t * 27) * amp * 0.7, Math.sin(t * 23 + 1) * amp];
  // S0 hook: low and fast down the market street, then swing to the empty plot
  dir.follow(0, (t, u) => {
    const x = lerp(-300, -70, ease.out(u)), w = ease.smooth(clamp((u - 0.5) / 0.5));
    const pos = [x, 3.2 + 12 * w, SZ - 22 * w];
    const lk = V3(x + 40, 3, SZ).lerp(V3(0, 30, 0), w);
    return { pos, look: [lk.x, lk.y, lk.z] };
  });
  dir.add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 100, radius2: 78, height: 22, height2: 52, a0: 0.75, a1: -0.15, lookY: 26 }, push: 0 })                     // S1 hall + dome drop
    .follow(T0(2), (t, u) => { const s = shake(t, 0.25); return { pos: [R + 22 - u * 6 + s[0], BY + 14 - u * 3 + s[1], R + 26 - u * 8], look: [R * 0.6, BY, R * 0.6] }; })    // S2 push in on a corner
    .follow(T0(3), (t, u) => { const a = lerp(0.35, 1.25, u); return { pos: [Math.sin(a) * 30, BY + 34 - u * 6, Math.cos(a) * 30], look: [0, BY, 0] }; })                // S3 top-down on the gaps
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 72, radius2: 56, height: 12, height2: 46, a0: 2.2, a1: 0.9, lookY: 26 }, push: 0 })                             // S4 piers, arches, pendentives
    .add({ t0: T0(5), from: { pos: [48, DY + 4, 52], look: [0, DY, 0] }, to: { pos: [30, DY + 14, 40], look: [0, DY + 2, 0] }, drift: 0.3 })                                 // S5 ring + dome
    .follow(T0(6), (t, u) => { const a = lerp(-0.4, 0.6, u), r = lerp(60, 44, u), sk = inS(t, 6) ? 0.5 * prog(t, T0(6) + 0.3, 0.6) : 0.25, s = shake(t, sk); return { pos: [Math.sin(a) * r + s[0], DY - 4 + u * 4 + s[1], Math.cos(a) * r + s[2]], look: [0, DY - 6, 0] }; })   // S6-S7 push
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 120, radius2: 92, height: 30, height2: 48, a0: 1.05, a1: 0.25, lookY: 22 }, push: 0 })                         // S8 half domes, buttresses
    .follow(T0(9), (t, u) => {                                                                                                                                             // S9-S10 rise to the window ring, circle it
      const k9 = clamp((t - T0(9)) / (T0(10) - T0(9) + 0.6)), a = lerp(0.75, 0.1, ease.inOut(clamp((t - T0(9)) / (T0(11) - T0(9))))) ;
      const r = lerp(48, 30, ease.out(k9)), y = lerp(14, DY + 3, ease.out(k9));
      return { pos: [Math.sin(a) * r, y + 2 * ease.out(k9), Math.cos(a) * r], look: [0, lerp(AY, BY + 4, ease.out(k9)), 0] };
    })
    .follow(T0(11), (t, u) => { const a = lerp(0.55, 0.05, u), r = lerp(44, 30, u); return { pos: [Math.sin(a) * r, lerp(DY - 2, DY + 4, u), Math.cos(a) * r], look: [0, lerp(DY + 3, DY + 16, ease.inOut(u)), 0] }; })   // S11 golden chain: tilt up from the glowing ring
    .follow(T0(12), (t, u) => { const sk = 0.15 + 0.6 * prog(t, T0(12) + 0.3, 1.0), s = shake(t, sk); const a = lerp(0.9, 0.5, u); return { pos: [Math.sin(a) * lerp(64, 52, u) + s[0], lerp(DY + 6, DY + 12, u) + s[1], Math.cos(a) * lerp(64, 52, u) + s[2]], look: [0, DY - 4, 0] }; })   // S12 collapse
    .add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 62, radius2: 50, height: 40, height2: 58, a0: -0.6, a1: 0.5, lookY: DY + 4 }, push: 0 })                       // S13 rebuilt dome
    .follow(T0(14), (t, u) => {                                                                                                                                            // S14-S15 masons' wall
      const k = clamp((t - T0(14)) / (T1(15) - T0(14)));
      const x = lerp(WX - 6, WX + NB * BL + 4, ease.inOut(k));
      return { pos: [x, lerp(2.5, 8, k), WZ + lerp(5, 15, ease.inOut(k))], look: [lerp(x + 5, WX + NB * BL / 2, k), lerp(2.5, 4.5, k), WZ] };
    })
    .follow(T0(16), (t, u) => { const n = V3(Math.sin(gb), 0, Math.cos(gb)), side = V3(Math.cos(gb), 0, -Math.sin(gb)); const p = GW.clone().addScaledVector(n, lerp(15, 8, u)).addScaledVector(side, lerp(9, 5, u)); p.y = GW.y + lerp(7, 4, u); const lk = GW.clone().addScaledVector(n, 1.2); lk.y = lerp(GW.y + 1, BY + 0.8, prog(t, tBonk(), 0.8)); return { pos: [p.x, p.y, p.z], look: [lk.x, lk.y, lk.z] }; })   // S16 Gus
    .add({ t0: T0(17), from: { pos: [-150, 34, 150], look: [0, 30, 0] }, to: { pos: [-75, 62, 110], look: [0, 36, 0] }, drift: 0.2 })                                      // S17 rooftops, biggest
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 118, radius2: 92, height: 10, height2: 34, a0: -0.25, a1: 0.65, lookY: 32 }, push: 0 })                        // S18 minarets, tourists
    .add({ t0: T0(19), from: { pos: [95, 22, 150], look: [0, 40, 0] }, to: { pos: [9, DY + H2 + 6, 14], look: [0, DY + H2 + 1.5, 0] }, ease: ease.inOut, push: 0, drift: 0.3 }); // S19-S20 hero -> Gus
  function tBonk() { return T0(16) + 2.1; }

  dir.punch([T0(2), T0(7), T0(9), T0(14), atw(0, /^six/), atw(5, /^thirty|^31/), atw(10, /^forty|^40/), atw(12, /^twenty|^20/), atw(12, /^crash/), tBonk(), atw(17, /^thousand|^1000|^1,000/), atw(18, /^four|^4/), atw(18, /^fifteen|^1500|^1,500/), T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.6, T0(3) + 0.8, T0(6) + 0.6, T0(13) + 1.4, T0(15) + 1.2, T0(17) + 0.6, T0(19) + 0.5, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 2.0, type: 'thud' }, { t: T0(5) + 1.2, type: 'thud' }, { t: T0(10) + 0.5, type: 'ding' }, { t: T0(16) + 2.1, type: 'thud' }, { t: T0(13) + 1.7, type: 'ding' });
  const tf = atw(12, /^crash/) ?? T0(12) + 3.0; sfx.push({ t: tf + 0.1, type: 'thud' });

  // labels and bubbles always draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
