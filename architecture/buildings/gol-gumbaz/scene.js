// Gol Gumbaz — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HI, HO, CH, SY, RI, RO, RH, TR, TS, PL, instBoxes, archRingGeo, squareRingGeo, cornerGapGeo, domeShell, tower,
  cityBlocks, rickshaw, bus, arcGeo, blockTex, cofferTex, tileTex, ribTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, renderer, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const W = words || [];
  const atw = (i, re) => (W.find(w => w.s >= T0(i) - 0.05 && w.s <= T1(i) + 0.2 && re.test(w.w.toLowerCase())) || {}).s;
  const sc = (o, k) => o.scale.setScalar(Math.max(0.001, k));
  const mesh = (parent, geo, m, [x, y, z] = [0, 0, 0], cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  const Y = y => y + PL;                         // monument-relative height -> world height

  // ---------------- section cut (front half of the hall removed for the inside beats) ----------------
  renderer.localClippingEnabled = true;
  const secPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4);     // keeps z <= constant
  const cmat = (color, o = {}) => { const m = kit.mat(color, { unique: true, ...o }); m.clippingPlanes = [secPlane]; m.side = THREE.DoubleSide; return m; };

  // ---------------- land, gardens, roads, Bijapur ----------------
  kit.plane(scene, [3000, 3000], 0xd9c9a8, [0, -0.02, 0]);
  kit.plane(scene, [176, 176], 0x9ccf7a, [0, 0.02, 0]);                    // lawns around the monument
  const paths = [];
  for (const [w, d] of [[8, 176], [176, 8]]) paths.push({ p: [0, 0.05, 0], s: [w, 0.06, d] });
  for (const s of [-1, 1]) { paths.push({ p: [s * 60, 0.05, 0], s: [4, 0.06, 176] }); paths.push({ p: [0, 0.05, s * 60], s: [176, 0.06, 4] }); }
  instBoxes(scene, kit.mat(0xe8dcc4, { unique: true }), paths, false);
  const RD = 100;                                                           // ring road around the garden
  kit.plane(scene, [700, 14], 0x8f8a82, [0, 0.04, RD]);
  kit.plane(scene, [700, 14], 0x8f8a82, [0, 0.04, -RD]);
  kit.plane(scene, [14, 700], 0x8f8a82, [RD, 0.045, 0]);
  kit.plane(scene, [14, 700], 0x8f8a82, [-RD, 0.045, 0]);
  const dash = [];
  for (let x = -340; x < 340; x += 8) { dash.push({ p: [x, 0.08, RD], s: [3.5, 0.04, 0.3] }); dash.push({ p: [x, 0.08, -RD], s: [3.5, 0.04, 0.3] }); dash.push({ p: [RD, 0.08, x], s: [0.3, 0.04, 3.5] }); }
  instBoxes(scene, kit.mat(0xf6f2e8, { unique: true }), dash, false);
  // garden wall + trees
  for (const s of [-1, 1]) { kit.box(scene, [180, 1.6, 1], 0xd8c4a0, [0, 0, s * 90]); kit.box(scene, [1, 1.6, 180], 0xd8c4a0, [s * 90, 0, 0]); }
  const rT = rng(21);
  for (let n = 0; n < 34; n++) for (const s of [-1, 1]) {
    kit.tree(scene, [-84 + n * 5.1, 0, s * 84], 1.6 + rT() * 0.6);
    kit.tree(scene, [s * 84, 0, -84 + n * 5.1], 1.6 + rT() * 0.6);
  }
  for (let n = 0; n < 40; n++) { const a = n / 40 * Math.PI * 2; kit.tree(scene, [Math.sin(a) * 66, 0, Math.cos(a) * 66], 1.3 + rT() * 0.5); }
  // houses (skip the garden, roads)
  const skip = (x, z) => (Math.abs(x) < RD + 10 && Math.abs(z) < RD + 10);
  cityBlocks(scene, kit, rng, { x0: -420, z0: -420, x1: 420, z1: 420, cell: 15, seed: 9, skip });
  // street stalls along the front road (close to the hook camera)
  const rS = rng(33);
  for (let x = -260; x < 60; x += 8) {
    if (rS() < 0.35) continue;
    const g = new THREE.Group(); g.position.set(x + rS() * 3, 0, RD + 10.5); scene.add(g);
    kit.box(g, [4.2, 1.0, 2.2], 0x8a6a4a, [0, 0, 0]);
    kit.box(g, [4.6, 0.2, 2.8], [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xff8fb0][Math.floor(rS() * 5)], [0, 2.6, 0.3]);
    for (const dx of [-2.1, 2.1]) kit.box(g, [0.15, 2.6, 0.15], 0x5a3d28, [dx, 0, 1.2]);
    for (let k = 0; k < 4; k++) kit.box(g, [0.7, 0.5, 0.7], [0xf2c14e, 0xe86a5c, 0x9ccf7a, 0xff8a2b][k], [-1.4 + k * 0.95, 1.0, 0]);
  }

  // traffic: rickshaws, cars, buses
  const lanes = [{ z: RD - 3, v: 8 }, { z: RD + 3, v: -7 }, { x: RD - 3, v: 8 }, { x: RD + 3, v: -8 }, { z: -RD - 3, v: 7 }];
  const vehicles = [], rV = rng(4);
  lanes.forEach((L, li) => {
    for (let n = 0; n < 16; n++) {
      const rot = L.z != null ? (L.v > 0 ? 0 : Math.PI) : (L.v > 0 ? -Math.PI / 2 : Math.PI / 2);
      const kind = rV(), g = kind < 0.6 ? rickshaw(scene, kit, [0xf2c14e, 0x6cc3a0, 0xf2c14e][n % 3]) : kind < 0.9 ? kit.car(scene, [0, 0, 0], P.cars[(n + li) % P.cars.length]) : bus(scene, kit, [0xe86a5c, 0x4f8fd6][n % 2]);
      g.rotation.y = rot;
      vehicles.push({ g, L, d0: n * 42 + rV() * 18, v: L.v * (0.85 + rV() * 0.35) });
    }
  });
  const walkers = [], rW = rng(8);
  for (let n = 0; n < 90; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), side: n % 3, d0: rW() * 700, v: (rW() < 0.5 ? -1 : 1) * (1.2 + rW() * 0.6), off: rW() * 1.5 });
  // visitors strolling in the garden
  const strollers = [];
  for (let n = 0; n < 40; n++) strollers.push({ p: kit.person(scene, [0, 0, 0]), r: 40 + (n % 5) * 6, a0: n * 0.61, v: (n % 2 ? 1 : -1) * (0.025 + (n % 4) * 0.006) });
  on(t => {
    vehicles.forEach(o => {
      const d = -340 + (((o.d0 + o.v * t) % 680) + 680) % 680;
      if (o.L.z != null) o.g.position.set(d, 0, o.L.z); else o.g.position.set(o.L.x, 0, d);
    });
    walkers.forEach((w, n) => {
      const d = -340 + (((w.d0 + w.v * t) % 680) + 680) % 680, bob = Math.abs(Math.sin(t * 8 + n)) * 0.1;
      if (w.side === 0) w.p.position.set(d, bob, RD - 8.2 - w.off * 0.3);
      else if (w.side === 1) w.p.position.set(d, bob, RD + 8.2 + w.off * 0.3);
      else w.p.position.set(RD - 8.2 - w.off * 0.3, bob, d);
    });
    strollers.forEach((s, n) => { const a = s.a0 + s.v * t; s.p.position.set(Math.sin(a) * s.r, Math.abs(Math.sin(t * 7 + n)) * 0.08, Math.cos(a) * s.r); });
  });

  // ---------------- the monument (group at plinth height) ----------------
  kit.box(scene, [62, PL, 62], 0xcbb894, [0, 0, 0]);                       // plinth
  kit.box(scene, [16, PL * 0.5, 8], 0xcbb894, [0, 0, 34]);                 // steps
  const mon = new THREE.Group(); mon.position.y = PL; scene.add(mon);

  const wallMat = cmat(0x9d9384), wallDark = cmat(0x5f564c), wallLite = cmat(0xc4b9a6);
  const tex = (m, t, rx, ry) => { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(rx, ry); m.map = tt; m.needsUpdate = true; return m; };
  const BT = blockTex(7);
  tex(wallMat, BT, 5, 4); tex(wallLite, blockTex(11, 2, 6), 4, 1);
  const walls = [];
  for (const [ax, s] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) {
    const piv = new THREE.Group(); mon.add(piv);
    const inner = new THREE.Group(); piv.add(inner);
    if (ax === 'x') { piv.position.set(s * HO, 0, 0); inner.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; }
    else { piv.position.set(0, 0, s * HO); inner.rotation.y = s > 0 ? 0 : Math.PI; }
    // inner frame: outer face at z=0 facing +z, wall runs along x, interior at -z
    kit.box(inner, [2 * HO, CH, HO - HI], 0, [0, 0, -(HO - HI) / 2], { material: wallMat });
    // three big arched recesses, central one taller
    for (const [x, w, h] of [[-13, 9, 18], [0, 11, 22], [13, 9, 18]]) {
      kit.box(inner, [w, h, 0.3], 0, [x, 3, 0.1], { material: wallDark });
      const top = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.3, 16, 1, false, 0, Math.PI), wallDark); top.rotation.x = Math.PI / 2; top.rotation.y = Math.PI / 2; top.position.set(x, 3 + h, 0.1); inner.add(top);
      kit.box(inner, [w + 1.6, 0.8, 0.5], 0, [x, 2.4, 0.25], { material: wallLite });
    }
    kit.box(inner, [2 * HO + 1.6, 1.6, 1.6], 0, [0, CH - 3.2, 0.4], { material: wallLite });      // deep cornice
    for (let x = -HO + 1.5; x < HO - 1; x += 3) kit.box(inner, [0.6, 1.2, 0.6], 0, [x, CH - 4.4, 0.9], { material: wallMat }); // brackets
    kit.box(inner, [2 * HO, 2.4, 1], 0, [0, CH, -0.5], { material: wallMat });                       // parapet
    for (let x = -HO + 2; x < HO - 1; x += 2.6) kit.box(inner, [1.3, 1.4, 0.2], 0, [x, CH + 0.4, 0.05], { material: wallDark });
    walls.push({ piv, ax, s });
  }

  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(2 * HI, 2 * HI), kit.mat(0xffffff, { unique: true }));
  hallFloor.rotation.x = -Math.PI / 2; hallFloor.position.y = 0.04; hallFloor.receiveShadow = true; mon.add(hallFloor);
  { const t = tileTex(); t.repeat.set(12, 12); hallFloor.material.map = t; }
  // eight intersecting arches: two squares rotated against each other, feet on the walls
  const aw = HI * Math.tan(Math.PI / 8);
  const V = [[aw, HI], [HI, aw], [HI, -aw], [aw, -HI], [-aw, -HI], [-HI, -aw], [-HI, aw], [-aw, HI]].map(([x, z]) => V3(x, 0, z));
  const archMat = tex(cmat(0xb7a78c), blockTex(3, 2, 8), 0.12, 0.25), pierMat = tex(cmat(0xa89a82), BT, 1, 3);
  const arches = [], floorLines = [];
  const lineMat = kit.mat(0xffc23a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.9 });
  for (let k = 0; k < 8; k++) {
    const A = V[k], B = V[(k + 2) % 8], M = A.clone().add(B).multiplyScalar(0.5), hs = A.distanceTo(B) / 2;
    const ang = -Math.atan2(B.z - A.z, B.x - A.x);
    const piv = new THREE.Group(); piv.position.set(M.x, SY, M.z); piv.rotation.y = ang; mon.add(piv);
    mesh(piv, archRingGeo(hs - 1.4, hs + 0.5, 2.2), archMat);
    arches.push(piv);
    const ln = new THREE.Group(); ln.position.set(M.x, 0.12, M.z); ln.rotation.y = ang; mon.add(ln);
    kit.box(ln, [2 * hs, 0.08, 0.6], 0, [0, 0, 0], { material: lineMat });
    floorLines.push(ln);
  }
  const piers = V.map(p => { const d = p.clone().setY(0).normalize(); const b = kit.box(mon, [2.4, SY, 2.4], 0, [p.x - Math.sign(p.x) * (Math.abs(p.x) > HI - 0.1 ? 1.2 : 0), 0, p.z - Math.sign(p.z) * (Math.abs(p.z) > HI - 0.1 ? 1.2 : 0)], { material: pierMat }); return b; });

  // pendentive masses (corners filled), platform slab, glowing ring
  const pendMat = tex(cmat(0xc9b99c, { emissive: 0xff9a2a, emissiveIntensity: 0 }), BT, 0.12, 0.12);
  const pend = new THREE.Group(); pend.position.y = CH - 1.6; mon.add(pend);
  mesh(pend, squareRingGeo(HI, RH, 7.6), pendMat, [0, -7.6, 0]);
  const plat = mesh(mon, squareRingGeo(HI + 0.01, RH, 1.6), tex(cmat(0xd8ccb4), blockTex(5, 2, 8), 0.1, 0.5), [0, CH - 1.6, 0]);
  const ringMat = kit.mat(0xffd27a, { unique: true, emissive: 0xffb43a, emissiveIntensity: 0 });
  ringMat.clippingPlanes = [secPlane];
  const ring = mesh(mon, new THREE.TorusGeometry(RH + 0.2, 0.45, 6, 72), ringMat, [0, CH + 0.1, 0], false); ring.rotation.x = Math.PI / 2;

  // gallery railing + posts
  const railMat = cmat(0x6b5a48);
  const gallery = new THREE.Group(); mon.add(gallery);
  const rail = mesh(gallery, new THREE.TorusGeometry(RH + 0.3, 0.09, 4, 96), railMat, [0, CH + 1.1, 0], false); rail.rotation.x = Math.PI / 2;
  for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; mesh(gallery, new THREE.BoxGeometry(0.12, 1.1, 0.12), railMat, [(RH + 0.3) * Math.sin(a), CH + 0.55, (RH + 0.3) * Math.cos(a)], false); }
  const gpos = (a, r, dy = 0) => V3(r * Math.sin(a), CH + dy, r * Math.cos(a));
  const galPeople = [];
  for (let n = 0; n < 12; n++) galPeople.push({ p: kit.person(mon, [0, 0, 0]), a0: Math.PI / 2 + 0.45 + n * 0.2, v: (n % 2 ? 1 : -1) * 0.02, r: 16.6 + (n % 3) * 0.55 });

  // dome
  const domeOut = tex(cmat(0xe2ddd2), ribTex(), 32, 6), domeIn = tex(cmat(0xd8cdb8), cofferTex(), 28, 7), domeCut = cmat(0xb59f80);
  domeOut.transparent = true; domeIn.transparent = true; domeCut.transparent = true;
  const dome = new THREE.Group(); dome.position.y = CH; mon.add(dome);
  domeShell(dome, RO, RI, domeOut, domeIn, domeCut);
  const petals = [];
  for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; petals.push({ p: [(RO + 0.2) * Math.sin(a), 0.9, (RO + 0.2) * Math.cos(a)], s: [1.4, 1.8, 0.6], r: a }); }
  const petalM = instBoxes(dome, domeCut, petals);
  mesh(dome, new THREE.CylinderGeometry(0.5, 0.9, 2.4, 8), kit.mat(0xc9a64a), [0, RO + 1.0, 0]);
  mesh(dome, new THREE.SphereGeometry(0.8, 12, 8), kit.mat(0xc9a64a), [0, RO + 2.6, 0]);
  const FIN = RO + 3.4;                                                      // top of the finial (dome-relative)

  // corner towers
  const towerMat = kit.mat(0x9d9384, { unique: true }), bandMat = kit.mat(0xc4b9a6, { unique: true }), capMat = kit.mat(0xe2ddd2, { unique: true });
  const frontMat = kit.mat(0x9d9384, { unique: true, transparent: true }), frontBand = kit.mat(0xc4b9a6, { unique: true, transparent: true });
  const towers = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz], n) => {
    const tw = tower(mon, kit, n === 0 ? frontMat : towerMat, n === 0 ? frontBand : bandMat, capMat, 7);
    tw.g.position.set(sx * HO, 0, sz * HO); return tw;
  });
  // the spiral staircase inside the front-right tower
  const steps = [];
  for (let k = 0; k < 150; k++) { const a = k * 0.42, y = k * (7 * TS / 150); steps.push({ p: [HO + 2.2 * Math.sin(a), y + 0.15, HO + 2.2 * Math.cos(a)], s: [2.4, 0.3, 1.1], r: a + Math.PI / 2 }); }
  const stair = new THREE.Group(); mon.add(stair);
  const stairM = instBoxes(stair, kit.mat(0xffc23a, { unique: true, emissive: 0xff9a00, emissiveIntensity: 0.35 }), steps);
  kit.box(stair, [0.8, 7 * TS, 0.8], 0x6b5a48, [HO, 0, HO]);
  const climber = kit.person(mon, [0, 0, 0], 1.0);

  // tomb platform (only in the mausoleum beat)
  const tomb = new THREE.Group(); mon.add(tomb);
  kit.box(tomb, [11, 1.2, 11], 0xd8ccb4, [0, 0, 0]);
  kit.box(tomb, [13, 0.4, 13], 0xc9b99c, [0, 0, 0]);
  for (const [x, z, s] of [[0, 0, 1.15], [-3, -2.6, 0.85], [3, -2.6, 0.85], [-3, 2.6, 0.85], [3, 2.6, 0.85]]) {
    kit.box(tomb, [1.4 * s, 0.9 * s, 3 * s], 0xf3ede0, [x, 1.2, z]);
    kit.box(tomb, [1.0 * s, 0.4 * s, 2.6 * s], 0xe9e2d4, [x, 1.2 + 0.9 * s, z]);
  }
  const tombVisitors = [];
  for (let n = 0; n < 12; n++) tombVisitors.push({ p: kit.person(mon, [0, 0, 0]), a0: n * 0.52, r: 9 + (n % 3) * 1.6, v: 0.06 * (n % 2 ? 1 : -1) });

  // tennis courts for the floor-area beat (shown at 0.82 scale so six fit the floor plan)
  const courts = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); mon.add(g);
    const cw = 23.77 * 0.82, cd = 10.97 * 0.82;
    kit.box(g, [cw, 0.15, cd], 0x5aa86a, [0, 0, 0]);
    for (const [w, d, x, z] of [[cw, 0.2, 0, cd / 2 - 0.1], [cw, 0.2, 0, -cd / 2 + 0.1], [0.2, cd, cw / 2 - 0.1, 0], [0.2, cd, -cw / 2 + 0.1, 0], [cw * 0.55, 0.15, 0, 0]]) kit.box(g, [w, 0.04, d], 0xffffff, [x, 0.15, z]);
    kit.box(g, [0.15, 0.9, cd], 0xf6f2e8, [0, 0.15, 0]);
    g.userData.home = V3(n % 2 ? 10.2 : -10.2, 0.1, (Math.floor(n / 2) - 1) * 9.4);
    courts.push(g);
  }

  // naive-beat corner gaps
  const gapMat = kit.mat(0xff3b1f, { unique: true, emissive: 0xff2a00, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 }); gapMat.side = THREE.DoubleSide;
  const gaps = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => mesh(mon, cornerGapGeo(sx, sz, HI, RI), gapMat, [0, CH - 0.4, 0], false));

  // hook ghost: wireframe cube + dome, phantom columns
  const ghostMat = new THREE.LineBasicMaterial({ color: 0xff6b3d, transparent: true, opacity: 0.85, fog: false });
  const ghost = new THREE.Group(); mon.add(ghost);
  const gb = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * HO, CH, 2 * HO)), ghostMat); gb.position.y = CH / 2; ghost.add(gb);
  const gd = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(RO, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2)), ghostMat); gd.position.y = CH; ghost.add(gd);
  const colMat = kit.mat(0xff3b1f, { unique: true, emissive: 0xff2a00, emissiveIntensity: 0.6 });
  const ghostCols = [[-8, -8], [8, -8], [-8, 8], [8, 8]].map(([x, z]) => mesh(mon, new THREE.CylinderGeometry(1.1, 1.1, CH, 10), colMat, [x, CH / 2, z]));
  const builders = kit.crowd(mon, 26, [-26, -26, 26, 26], 0, 5);

  // arrows (dome push / weight leaning in)
  const arrowMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const inMat = kit.mat(0x3fa0ff, { unique: true, emissive: 0x2f8fff, emissiveIntensity: 0.5 });
  const mkArrow = (m, L = 7) => { const g = new THREE.Group(); mon.add(g); mesh(g, new THREE.CylinderGeometry(0.7, 0.7, L, 8), m, [0, L / 2, 0], false); mesh(g, new THREE.ConeGeometry(1.8, 3.2, 8), m, [0, L + 1.6, 0], false); return g; };
  const up = V3(0, 1, 0);
  const aim = (g, p, d) => { g.position.copy(p); g.quaternion.setFromUnitVectors(up, d.clone().normalize()); };
  const outA = [[1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7]].map(([x, z]) => ({ g: mkArrow(arrowMat), p: V3(x * (RO - 1), CH + 5, z * (RO - 1)), d: V3(x, 0, z) }));
  const inA = [[1, -1], [-1, -1]].map(([x, z]) => ({ g: mkArrow(inMat, 6), p: V3(x * 14.5, 22, z * 14.5), d: V3(-x, -0.9, -z) }))
    .concat([[1, 0], [-1, 0]].map(([x]) => ({ g: mkArrow(inMat, 6), p: V3(x * 17.5, 22, -4), d: V3(-x, -0.7, 0) })));

  // sound ripples (whisper beat + Gus beat)
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0x5ff0ff, transparent: true, opacity: 0.95, fog: false, depthWrite: false });
  const mkPulse = () => { const g = new THREE.Group(); g.position.y = CH; mon.add(g); for (const [r, dy] of [[RI - 0.4, 1.2], [RI - 0.5, 2.6], [RI - 0.7, 4.0]]) { const m = new THREE.Mesh(arcGeo(r, 0.45, 0.42), pulseMat); m.rotation.x = -Math.PI / 2; m.position.y = dy; m.renderOrder = 5; g.add(m); } return g; };
  const pulses = [0, 1, 2, 3].map(mkPulse);
  const setPulse = (g, a, k) => { g.visible = k > 0.02; g.rotation.y = a - Math.PI / 2 - 0.21; g.scale.set(1, Math.max(0.05, k), 1); };

  // speaker + listener on the gallery
  const aS = Math.PI / 2 + 0.3, aL = 3 * Math.PI / 2 - 0.3;
  const speaker = kit.person(mon, [0, 0, 0], 1.1), listener = kit.person(mon, [0, 0, 0], 1.1);
  speaker.position.copy(gpos(aS, 17.6)); listener.position.copy(gpos(aL, 17.6));

  // Gus
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const GP = gpos(Math.PI, RH + 0.3, 1.15); GP.y += PL;                        // on the rail, back of the gallery (world)

  // ---------------- labels ----------------
  const L = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const B = (txt, p, h) => { const s = kit.bubble(scene, txt, p, h); s.visible = false; return s; };
  const red = { color: '#ff4a2e', stroke: '#ffffff' };
  const lblNoCol = L('NO COLUMNS', [0, Y(CH + RO + 8), 0], 7, red);
  const lblGap = L('THIN AIR!', [HI * 0.6, Y(CH + 5), HI * 0.6], 4.2, red);
  const lbl8 = L('8 ARCHES', [0, Y(CH + 4), -6], 4.6);
  const lblPend = L('PENDENTIVES', [-12, Y(CH + 6), -12], 4.2);
  const lbl44 = L('44 m', [0, Y(CH + 8), 0], 6);
  const lblThick = L('3.5 m THICK', [0, Y(CH + RO + 6), 0], 5.2);
  const lblPush = L('PUSH!', [0, Y(CH + RO + 7), 0], 7, red);
  const lblLean = L('WEIGHT LEANS IN', [0, Y(CH + 9), -12], 4, { color: '#bfe3ff', stroke: '#0b2a4a' });
  const lbl7 = L('7 STOREYS', [HO, Y(7 * TS + 9), HO], 5);
  const lblGal = L('WHISPERING GALLERY', [0, Y(CH + 7.5), -13], 3.4);
  const bPsst = B('psst…', [speaker.position.x, Y(CH + 3.3), speaker.position.z], 2.6);
  const bHeard = B('Heard that!', [listener.position.x, Y(CH + 3.3), listener.position.z], 2.6);
  const lblEcho = L('ECHO… ECHO… ECHO…', [0, Y(CH + 9), -14], 3);
  const bCoo = [B('coo.', [GP.x + 0.6, GP.y + 2.0, GP.z], 1.5), B('COO!', [GP.x + 0.6, GP.y + 2.0, GP.z], 1.7), B('COO!!', [GP.x + 0.6, GP.y + 2.0, GP.z], 1.9), B('…coo?', [GP.x + 0.6, GP.y + 2.0, GP.z], 1.6)];
  const lbl1700 = L('≈ 1,700 m²', [0, Y(26), 0], 5.5);
  const lblCourts = L('6+ TENNIS COURTS', [0, Y(14), 0], 4.4);
  const lblTomb = L('MAUSOLEUM', [0, Y(7), 0], 1.9);
  const title = L('GOL GUMBAZ', [0, Y(CH + RO + 18), 0], 13);
  const sub = L('Bijapur · India', [0, Y(CH + RO + 6.5), 0], 6.5);
  const bNext = B('Next?', [0, 0, 0], 1.6);

  // ---------------- timeline ----------------
  const tLand = T0(1) + 1.7, tLower = T0(7) + 0.2;
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.4));
    const section = t >= T0(4) && t < T0(18);
    secPlane.constant = section ? 0 : 1e4;

    // S0 hook: ghost + phantom columns that vanish
    ghost.visible = t < T0(1) + 0.4; ghostMat.opacity = 0.85 * (1 - prog(t, T0(1), 0.4));
    ghostCols.forEach((c, n) => { const k = prog(t, 1.4 + n * 0.15, 0.4, ease.back) * (1 - prog(t, 3.0, 0.6, ease.in)); c.visible = k > 0.01; c.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); });
    vis(lblNoCol, t, 2.9, T0(1)); if (lblNoCol.visible) pop(lblNoCol, t, 2.9);
    builders.forEach((p, n) => { p.visible = t < T0(4); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -26 + (((x0 + 26) + t * (1.6 + (n % 4) * 0.4)) % 52); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });

    // S1 walls rise
    const rise = prog(t, T0(1) + 0.1, 1.4, ease.out);
    walls.forEach(w => {
      w.piv.visible = t >= T0(1); w.piv.scale.y = Math.max(0.001, rise);
      // S8: lean outward, S10: pulled back
      const lean = t >= T0(8) && t < T0(10) + 1.2 ? 0.075 * prog(t, T0(8) + 0.4, 1.2, ease.out) * (1 - prog(t, T0(10) + 0.2, 1.0)) + 0.01 * Math.sin(t * 14) * (t < T0(10) ? prog(t, T0(8) + 0.4, 0.5) : 0) : 0;
      if (w.ax === 'x') w.piv.rotation.z = -w.s * lean; else w.piv.rotation.x = w.s * lean;
    });

    // dome: drop on walls (S1), x-ray (S3), lifted away (S4), lowered back (S7), spreads (S8)
    let dy = 0, dvis = t >= T0(1) + 0.6;
    if (t < tLand) dy = 70 * (1 - prog(t, T0(1) + 0.6, tLand - T0(1) - 0.6, ease.in));
    else if (t >= T0(4) && t < tLower) { dy = 80 * prog(t, T0(4), 0.7, ease.in); dvis = t < T0(4) + 0.7; }
    else if (t >= tLower) dy = 55 * (1 - prog(t, tLower, 1.6, ease.out));
    dome.visible = dvis; dome.position.y = CH + dy;
    const spread = t >= T0(8) && t < T0(10) + 1.2 ? 0.04 * prog(t, T0(8) + 0.4, 1.2, ease.out) * (1 - prog(t, T0(10) + 0.2, 1.0)) : 0;
    dome.scale.set(1 + spread, 1 - spread * 1.5, 1 + spread);
    const xr = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.5) : 0;
    for (const m of [domeOut, domeIn, domeCut]) { m.opacity = 1 - 0.75 * xr; m.depthWrite = xr < 0.5; m.transparent = xr > 0; }
    gaps.forEach(g => { g.visible = t >= T0(3) + 0.3 && t < T0(4) + 0.3; });
    gapMat.emissiveIntensity = 0.6 + 0.6 * Math.abs(Math.sin(t * 6));
    vis(lblGap, t, T0(3) + 0.8, T0(4)); if (lblGap.visible) pop(lblGap, t, T0(3) + 0.8);

    // S5 arches: floor squares drawn, then arches rise one by one
    floorLines.forEach((ln, k) => { const ta = T0(4) + 0.15 + (k % 2) * 0.5 + Math.floor(k / 2) * 0.08; ln.visible = t >= ta && t < T0(7); ln.scale.x = Math.max(0.001, prog(t, ta, 0.5, ease.out)); });
    arches.forEach((a, k) => { const ta = T0(5) + 0.5 + k * 0.3; const s = prog(t, ta, 0.6, ease.back); a.visible = t >= ta; a.scale.set(1, Math.max(0.001, s), 1); });
    piers.forEach((p, k) => { const ta = T0(5) + 0.3 + k * 0.14; p.visible = t >= ta; p.scale.y = Math.max(0.001, prog(t, ta, 0.5, ease.out)); });
    lineMat.emissiveIntensity = 0.6 + 0.4 * Math.sin(t * 8);
    vis(lbl8, t, T0(5) + 2.6, T0(6)); if (lbl8.visible) pop(lbl8, t, T0(5) + 2.6);

    // S6 pendentives grow down from the platform, ring glows
    const pk = prog(t, T0(6) + 0.2, 2.0, ease.out);
    pend.visible = t >= T0(6) + 0.2; pend.scale.y = Math.max(0.001, pk);
    plat.visible = t >= T0(6) + 0.1; plat.scale.set(1, Math.max(0.001, prog(t, T0(6) + 0.1, 0.6, ease.out)), 1);
    ring.visible = t >= T0(6) + 2.4 && t < T0(8);
    ringMat.emissiveIntensity = ring.visible ? 1.2 + 0.8 * Math.sin((t - T0(6)) * 6) : 0;
    vis(lblPend, t, T0(6) + 1.0, T0(7)); if (lblPend.visible) pop(lblPend, t, T0(6) + 1.0);

    // S7 size labels
    const t44 = atw(7, /^44|^forty/) ?? T0(7) + 1.4, t35 = atw(7, /^three/) ?? T0(7) + 3.3;
    vis(lbl44, t, t44, T0(8)); if (lbl44.visible) pop(lbl44, t, t44);
    vis(lblThick, t, t35, T0(8)); if (lblThick.visible) pop(lblThick, t, t35);

    // S8 push arrows, S10 inward arrows + glowing masses
    outA.forEach((a, n) => { a.g.visible = t >= T0(8) + 0.3 && t < T0(9); if (a.g.visible) { const k = prog(t, T0(8) + 0.3 + n * 0.1, 0.4, ease.back); aim(a.g, a.p.clone().addScaledVector(a.d, 1.5 * Math.sin(t * 9)), a.d); a.g.scale.setScalar(Math.max(0.01, k)); } });
    vis(lblPush, t, T0(8) + 0.6, T0(9)); if (lblPush.visible) pop(lblPush, t, T0(8) + 0.6);
    inA.forEach((a, n) => { a.g.visible = t >= T0(10) + 0.3 && t < T0(11); if (a.g.visible) { const k = prog(t, T0(10) + 0.3 + n * 0.15, 0.4, ease.back); aim(a.g, a.p.clone().addScaledVector(a.d.clone().normalize(), -1.2 + 1.2 * Math.sin(t * 7)), a.d); a.g.scale.setScalar(Math.max(0.01, k)); } });
    pendMat.emissiveIntensity = t >= T0(9) && t < T0(11) ? 0.25 + 0.25 * Math.sin(t * 7) : 0;
    vis(lblLean, t, T0(10) + 1.0, T0(11)); if (lblLean.visible) pop(lblLean, t, T0(10) + 1.0);

    // S11 towers rise storey by storey; front tower is see-through with its staircase
    towers.forEach((tw, n) => {
      tw.storeys.forEach((s, k) => { const ta = T0(11) + 0.2 + k * 0.32 + n * 0.05; s.visible = t >= ta; const kk = prog(t, ta, 0.35, ease.out); s.position.y = k * TS + 6 * (1 - kk); });
      const tc = T0(11) + 0.2 + 7 * 0.32 + n * 0.05; tw.cap.visible = t >= tc; sc(tw.cap, prog(t, tc, 0.4, ease.back));
    });
    const xt = t >= T0(11) + 1.0 && t < T0(12) ? prog(t, T0(11) + 1.0, 0.5) : 0;
    frontMat.opacity = frontBand.opacity = 1 - 0.7 * xt; frontMat.depthWrite = frontBand.depthWrite = xt < 0.5;
    stair.visible = xt > 0.1; stairM.count = Math.floor(150 * prog(t, T0(11) + 1.0, 2.2, ease.linear));
    climber.visible = stair.visible;
    if (climber.visible) { const k = clamp((t - T0(11) - 1.2) / 3.5) * 110, a = k * 0.42; climber.position.set(HO + 2.0 * Math.sin(a), k * (7 * TS / 150) + 0.3, HO + 2.0 * Math.cos(a)); }
    vis(lbl7, t, (atw(11, /^seven/) ?? T0(11) + 2.9), T0(12)); if (lbl7.visible) pop(lbl7, t, atw(11, /^seven/) ?? T0(11) + 2.9);

    // S13 gallery + visitors
    gallery.visible = t >= T0(13) + 0.3; gallery.scale.set(1, Math.max(0.001, prog(t, T0(13) + 0.3, 0.6, ease.back)), 1);
    galPeople.forEach((g, n) => { g.p.visible = t >= T0(13) + 1.0 + n * 0.08 && t < T0(16); const a = g.a0 + g.v * (t - T0(13)); g.p.position.copy(gpos(a, g.r, Math.abs(Math.sin(t * 7 + n)) * 0.08)); });
    vis(lblGal, t, T0(13) + 1.6, T0(14)); if (lblGal.visible) pop(lblGal, t, T0(13) + 1.6);

    // S14 whisper: ripples run around the back of the gallery and bounce back and forth, fading
    speaker.visible = listener.visible = t >= T0(13) + 1.0 && t < T0(15);
    const tw0 = T0(14) + 0.9, pass = 0.75;
    let pi = 0;
    pulses.forEach(p => (p.visible = false));
    if (t >= tw0 && t < T0(15)) {
      const k = (t - tw0) / pass, leg = Math.floor(k), f = k - leg;
      const a = leg % 2 === 0 ? lerp(aS, aL, f) : lerp(aL, aS, f);
      setPulse(pulses[pi++], a, Math.max(0.3, 1 - leg * 0.12));
      if (f > 0.25) setPulse(pulses[pi++], leg % 2 === 0 ? lerp(aS, aL, f - 0.25) : lerp(aL, aS, f - 0.25), Math.max(0.1, 0.6 - leg * 0.12));
    }
    vis(bPsst, t, T0(14) + 0.4, T0(14) + 2.2); if (bPsst.visible) pop(bPsst, t, T0(14) + 0.4);
    vis(bHeard, t, T0(14) + 2.3, T0(14) + 3.6); if (bHeard.visible) pop(bHeard, t, T0(14) + 2.3);
    vis(lblEcho, t, T0(14) + 3.7, T0(15)); if (lblEcho.visible) pop(lblEcho, t, T0(14) + 3.7);
    listener.rotation.z = t > T0(14) + 1.6 && t < T0(15) ? Math.sin(t * 12) * 0.06 : 0;

    // S15 Gus coos and is heckled by his own echo (ripples go out both ways, come back)
    if (t >= T0(15) + 0.9 && t < T0(16)) {
      const k = (t - T0(15) - 0.9) / 1.1, leg = Math.floor(k), f = k - leg, sw = leg % 2 === 0 ? f : 1 - f;
      setPulse(pulses[2], Math.PI + sw * 1.4, Math.max(0.2, 1 - leg * 0.2));
      setPulse(pulses[3], Math.PI - sw * 1.4, Math.max(0.2, 1 - leg * 0.2));
    }
    const cooT = [T0(15) + 0.4, T0(15) + 1.6, T0(15) + 2.7, T0(15) + 3.8];
    bCoo.forEach((b, n) => { vis(b, t, cooT[n], n < 3 ? cooT[n + 1] - 0.1 : T0(16)); if (b.visible) pop(b, t, cooT[n], 0.3); });

    // S16 courts drop onto the open floor
    courts.forEach((c, n) => { const ta = T0(16) + 1.0 + n * 0.35; c.visible = t >= ta && t < T0(17); const k = prog(t, ta, 0.5, ease.out); c.position.copy(c.userData.home); c.position.y += 18 * (1 - k); c.rotation.y = (1 - k) * 0.8; });
    const t17 = atw(16, /^1|^seventeen/) ?? T0(16) + 2.5, t6 = atw(16, /^six/) ?? T0(16) + 4.9;
    vis(lbl1700, t, t17, T0(17)); if (lbl1700.visible) pop(lbl1700, t, t17);
    vis(lblCourts, t, t6, T0(17)); if (lblCourts.visible) pop(lblCourts, t, t6);

    // S17 mausoleum platform, quiet visitors
    tomb.visible = t >= T0(17);
    tombVisitors.forEach((v, n) => { v.p.visible = t >= T0(17); const a = v.a0 + v.v * (t - T0(17)); v.p.position.set(Math.sin(a) * v.r, Math.abs(Math.sin(t * 5 + n)) * 0.05, Math.cos(a) * v.r); });
    vis(lblTomb, t, T0(17) + 1.2, T0(18)); if (lblTomb.visible) pop(lblTomb, t, T0(17) + 1.2);

    // S18-S19 titles, Gus on the finial
    vis(title, t, T0(18) + 0.5, T0(19)); if (title.visible) pop(title, t, T0(18) + 0.5);
    vis(sub, t, T0(18) + 1.0, T0(19)); if (sub.visible) pop(sub, t, T0(18) + 1.0);

    let gusOn = false;
    if (t >= T0(15) - 0.4 && t < T0(16)) {
      gusOn = true; const k = prog(t, T0(15) - 0.4, 0.9, ease.out);
      gus.position.set(GP.x + lerp(9, 0, k), GP.y + lerp(7, 0, k), GP.z + lerp(10, 0, k));
      const startle = cooT.slice(1).some(c => t > c && t < c + 0.35);
      if (startle) gus.position.y += 0.5 * Math.sin((t % 0.35) / 0.35 * Math.PI);
      gus.rotation.y = -Math.PI / 2 + (startle ? Math.sin(t * 30) * 0.5 : Math.sin(t * 2) * 0.15);
      gus.userData.flap(t, k < 0.98 || startle);
    } else if (t >= T0(19) - 0.2) {
      gusOn = true; const top = V3(0, Y(CH + FIN), 0); const k = prog(t, T0(19) - 0.2, 1.2, ease.out);
      gus.position.set(top.x + lerp(-14, 0, k), top.y + lerp(10, 0, k), top.z + lerp(12, 0, k));
      gus.rotation.y = -Math.PI / 2 + 0.4 + Math.sin(t * 2.4) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
      bNext.position.set(0.6, top.y + 2.3, 0);
    }
    gus.visible = gusOn;
    vis(bNext, t, T0(19) + 1.0, 1e9); if (bNext.visible) pop(bNext, t, T0(19) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  // occluders outside the hall (trees, houses, towers, stalls) for framing checks
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && o.material && !o.material.clippingPlanes?.length && o.geometry?.type !== 'PlaneGeometry') occ.push(o); });
  const clear = (pos, look) => { const p = [...pos]; for (let k = 0; k < 12 && !kit.isClear(occ, p, look, 3); k++) p[1] += 3; return p; };

  const c = { x: 0, z: 0 };
  dir.add({ t0: 0, from: { pos: [-118, 3.2, 104], look: [-78, 2.6, 99] }, to: { pos: [-26, 30, 86], look: [0, Y(22), 0] }, ease: ease.linear, push: 0, drift: 0.2 })                  // S0 hook street
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 92, radius2: 66, height: 22, height2: 46, a0: 1.25, a1: 0.05, lookY: Y(24) }, push: 0 })                                          // S1 build
    .add({ t0: T0(2), from: { pos: [44, Y(CH + 16), 46], look: [14, Y(CH), 14] }, to: { pos: [10, Y(CH + 46), 30], look: [3, Y(CH - 2), 3] }, push: 0.05 })                              // S2-S3 gaps
    .add({ t0: T0(4), from: { pos: [-4, Y(30), 40], look: [0, Y(1), -4] }, to: { pos: [20, Y(20), 36], look: [0, Y(13), -6] }, push: 0.1, drift: 0.6 })                                    // S4-S5 arches
    .add({ t0: T0(6), from: { pos: [24, Y(20), 30], look: [-6, Y(27), -8] }, to: { pos: [-10, Y(40), 22], look: [0, Y(30), -6] }, push: 0.1, drift: 0.6 })                                              // S6 pendentives
    .add({ t0: T0(7), from: { pos: [-34, Y(36), 84], look: [0, Y(44), 0] }, to: { pos: [30, Y(40), 60], look: [0, Y(46), 0] }, push: 0.1, drift: 0.4 })                                              // S7 dome size
    .add({ t0: T0(8), from: { pos: [66, Y(22), 70], look: [0, Y(28), 0] }, to: { pos: [26, Y(36), 50], look: [0, Y(30), 0] }, push: 0.12, drift: 0.7 })                                                 // S8 push
    .add({ t0: T0(9), from: { pos: [-8, Y(16), 34], look: [-8, Y(29), -12] }, to: { pos: [16, Y(22), 40], look: [0, Y(28), -8] }, push: 0.1, drift: 0.6 })                                             // S9-S10 lean in
    .add({ t0: T0(11), from: { pos: clear([58, Y(8), 62], [HO, Y(18), HO]), look: [HO, Y(18), HO] }, to: { pos: clear([42, Y(44), 52], [HO, Y(38), HO]), look: [HO, Y(38), HO] }, push: 0.05 }) // S11 towers
    .add({ t0: T0(12), from: { pos: [0, Y(8), 32], look: [0, Y(28), -10] }, to: { pos: [8, Y(CH + 6), 10], look: [-3, Y(CH + 1.5), -14] }, push: 0.1, drift: 0.7 })                           // S12-S13 up to gallery
    .add({ t0: T0(14), from: { pos: [-6, Y(CH + 18), 26], look: [0, Y(CH + 1), -9] }, to: { pos: [8, Y(CH + 11), 16], look: [0, Y(CH + 1), -9] }, push: 0.1, drift: 0.55 })                                  // S14 whisper
    .add({ t0: T0(15), from: { pos: [GP.x + 6, GP.y + 3.6, GP.z + 10], look: [GP.x, GP.y + 1.2, GP.z] }, to: { pos: [GP.x + 2, GP.y + 1.8, GP.z + 5.5], look: [GP.x, GP.y + 1.2, GP.z] }, push: 0.05, drift: 0.6 }) // S15 Gus
    .add({ t0: T0(16), from: { pos: [0, Y(64), 50], look: [0, Y(0), -2] }, to: { pos: [26, Y(44), 34], look: [0, Y(0), 0] }, push: 0.1, drift: 0.5 })                                                  // S16 courts
    .add({ t0: T0(17), orbit: { center: [0, Y(0), 0], radius: 22, radius2: 15, height: 4, height2: 10, a0: -0.95, a1: 0.95, lookY: 2.5 }, push: 0 })                                          // S17 tomb
    .add({ t0: T0(18), from: { pos: clear([-104, Y(24), 112], [0, Y(46), 0]), look: [0, Y(46), 0] }, to: { pos: clear([-58, Y(40), 72], [0, Y(52), 0]), look: [0, Y(52), 0] }, ease: ease.inOut, push: 0 }) // S18 hero
    .add({ t0: T0(19), from: { pos: [15, Y(CH + FIN + 4), 19], look: [0, Y(CH + FIN), 0] }, to: { pos: [5, Y(CH + FIN + 1.5), 8], look: [0, Y(CH + FIN + 0.8), 0] }, push: 0.1, drift: 1.1 }); // S19 Gus on top

  const punches = [T0(2), T0(4), T0(9), T0(12), atw(7, /^44|^forty/), atw(7, /^three/), atw(5, /^eight/), atw(11, /^seven/), atw(16, /^1|^seventeen/), atw(16, /^six/), T0(15) + 1.6, T0(15) + 2.7, T0(18) + 0.5];
  dir.punch(punches.filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, 2.9, T0(3) + 0.8, T0(5) + 2.6, T0(6) + 1.0, atw(7, /^44|^forty/) ?? T0(7) + 1.4, T0(8) + 0.6, T0(10) + 1.0, T0(13) + 1.6, T0(14) + 0.4, T0(14) + 2.3, T0(15) + 0.4, T0(15) + 1.6, T0(15) + 2.7, T0(17) + 1.2, T0(18) + 0.5, T0(19) + 1.0]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tLand, type: 'thud' }, { t: tLower + 1.2, type: 'thud' }, { t: T0(6) + 2.4, type: 'ding' }, { t: T0(10) + 0.3, type: 'ding' }, { t: T0(11) + 2.6, type: 'thud' });
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(16) + 1.0 + k * 0.35 + 0.5, type: 'thud' });

  // labels and bubbles always draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
